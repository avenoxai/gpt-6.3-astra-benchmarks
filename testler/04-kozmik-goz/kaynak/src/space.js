import * as T from '../node_modules/three/build/three.module.js';
import {ease} from './choreography.js';

export function randomStream(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
const meshVert=`
varying vec3 world, normalW, localPos;
void main(){
  localPos=position;world=(modelMatrix*vec4(position,1.)).xyz;
  normalW=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const starsVert=`
attribute vec4 tint;
uniform float time, cloud, scalePx, focus;
varying vec3 light;
varying float glint;
void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*v;
  float depth=-v.z;
  float size=clamp((cloud>.5?18.:44.)/depth,.24,3.4);
  float r=tint.w*(.54+.46*size)*scalePx;
  glint=step(12.,tint.w);
  float falloff=1.-smoothstep(.08,.68,abs(1./depth-.033));
  float intensity=(.9+.10*sin(time*2.+position.x*30.))*falloff;
  float blur=clamp((2.-depth)*5.,0.,12.)*scalePx;
  gl_PointSize=max(2.,r+blur);
  light=tint.xyz*intensity*min(1.,pow(r/gl_PointSize,1.7));
}`;
const starsFrag=`
varying vec3 light;
varying float glint;
void main(){
  vec2 p=gl_PointCoord-.5;
  float d=length(p);
  float a=exp(-85.*d*d)+.09*exp(-18.*d*d);
  if(glint>.5){
    a=exp(-1200.*d*d)+.068*exp(-105.*d*d)+.017*exp(-18.*d*d);
    a+=.089*exp(-min(abs(p.x),abs(p.y))*144.-d*8.);
  }
  gl_FragColor=vec4(light*a*(1.-smoothstep(.36,.5,d)),1.);
}`;
export function buildSpace(source,common,quad) {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(52,16/9,.025,530);
  const rng=randomStream(58132);
  const normal=()=>Math.sqrt(-2*Math.log(.000001+.99999*rng()))*Math.sin(6.283185*rng());
  const mat=(shader,props={},extras={})=>new T.ShaderMaterial({
    vertexShader:meshVert,fragmentShader:source.noise+source[shader],uniforms:{...common,...props},...extras
  });
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),mat('sky',{basis:{value:camera.matrixWorld},origin:{value:camera.position},tanFov:{value:Math.tan(26*Math.PI/180)}},
  {vertexShader:quad,depthWrite:false,depthTest:false}));
  sky.frustumCulled=false;sky.renderOrder=-5;scene.add(sky);
  const starGroup=new T.Group();starGroup.position.set(2.7,1.05,-18);
  scene.add(starGroup);
  const localEye=new T.Vector3();
  const disc=new T.Mesh(new T.PlaneGeometry(3,3),mat('disc',{localEye:{value:localEye}},
    {transparent:true,premultipliedAlpha:true,depthWrite:false}));
  disc.scale.setScalar(12);disc.renderOrder=-3;starGroup.add(disc);
  function points(N,cloud){
    const positions=[],attrs=[];
    for(let i=0;i<N;i++){
      const a=rng()*6.283185,brightness=rng(),hue=rng();
      const light=hue<.13?[1,.57,.29]:hue<.67?[.42,.68,1]:[.91,.92,1];
      let power=.08+rng()**3*.75, diameter=2.3+3.3*rng();
      if(cloud){
        const r=.018+1.05*rng()**1.1;
        const theta=(i%2)*Math.PI+.72+2.94*Math.log(r+.16)+normal()*(.16+.19*r)+(i%4===0?a:0);
        positions.push(12*r*Math.cos(theta),12*r*Math.sin(theta),(.072+.245*rng())*normal());
        power*=2.6*(1-r*.9)*(.18+.82*brightness);
        diameter=2.5+rng()**4*4.9;
        if(brightness>.997){diameter=9+rng()*12;power*=5;}
        if(r<.37){light[0]=1;light[1]=.66;light[2]=.45;}
      }else{
        const z=i<N*.1?-9+rng()*50:9+rng()*130;
        const spread=Math.max(2.5,z+12);
        positions.push((rng()-.5)*2.46*spread,(rng()-.5)*1.48*spread,-z);
        if(brightness>.954){power=.73+2.5*rng();diameter=5+4*rng();}
        if(brightness>.9972){diameter=22+55*rng()**3;power=2.+5.*rng();}
        if(i<N*.1){diameter*=1.16;power*=.75;}
      }
      attrs.push(...light.map(x=>x*power),diameter);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('tint',new T.Float32BufferAttribute(attrs,4));
    const m=new T.ShaderMaterial({vertexShader:starsVert,fragmentShader:starsFrag,uniforms:{...common,cloud:{value:+cloud}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const mesh=new T.Points(geo,m);mesh.renderOrder=cloud?-2:-4;
    (cloud?starGroup:scene).add(mesh);
  }
  points(53500,false);points(122000,true);
  const sun={value:starGroup.position};
  const ringInv={value:new T.Matrix3()};
  function globe(x,y,z,radius,kind){
    const body=new T.Mesh(new T.SphereGeometry(radius,144,96));
    body.position.set(x,y,z);
    body.rotation.z=.37;
    const center={value:body.position};
    body.material=mat('planet',{sun,center,kind:{value:kind},ringInv});
    scene.add(body);
    if(!kind){
      const ring=new T.Mesh(new T.RingGeometry(1.24,2.7,312),mat('rings',{center,sun},
        {side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}));
      ring.position.copy(body.position);
      ring.rotation.set(1.36,.0,.39,'ZXY');
      ring.rotation.x=-1.80;
      ring.scale.setScalar(radius);
      ring.updateMatrixWorld();
      ringInv.value.setFromMatrix4(ring.matrixWorld).invert();
      const normalMatrix=new T.Matrix3().set(1,0,0,0,0,1,0,1,0);
      ringInv.value.premultiply(normalMatrix);
      scene.add(ring);
    }
  }
  globe(-2.41,-1.25,-4.53,.94,0);
  globe(3.35,.21,-2.62,.235,1);
  globe(-2.21,1.47,-6.6,.118,1);
  globe(1.79,-1.11,.05,.067,1);

  return { scene,camera, update(t){
    const a=ease(0,8.9,t),b=ease(4.6,10.2,t);
    const d=t<8.6?t:8.6+1.64*Math.tanh((t-8.6)/1.64);
    camera.position.set(-.24+1.68*a-.48*Math.sin(.86*t),-.03+.61*a-.15*Math.sin(.72*t),.46*d+.043*d*d+9.2*b+.27*Math.sin(.52*t));
    camera.lookAt(.22+.49*a+.1*d+.96*b,.09+.88*a,-18);
    camera.rotateZ(-.096+.366*a-.08*b+.025*Math.sin(t*.56));
    camera.updateMatrixWorld();
    starGroup.rotation.set(.99-.14*a,.11,.31+.06*a+.006*t,'ZXY');
    starGroup.updateMatrixWorld();
    localEye.copy(camera.position);disc.worldToLocal(localEye);
  }};
}

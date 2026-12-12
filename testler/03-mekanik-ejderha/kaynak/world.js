import * as T from 'three';
import {v,PI,TAU,sin,cos,mix,max,min,pow,sqrt,exp,ramp,bell,rand,series,group,face,mesh,oval,disc,cube,ring,cable,rod,align,tusk,shell,gear,dial,rivets,hub,fuse,surface,metal,black,iron,steel,gold,trim,bronze,pearl,bone,lacquer,jade,light,amber,hot} from './workshop.js';

function studio(scene,renderer){
  const w=512,h=w/2,data=new Float32Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    let p=(j/h-.5)*PI,t=(i/w-.5)*TAU,x=cos(p)*cos(t),y=sin(p),z=cos(p)*sin(t);
    let a=(i+w*j)*4,u=max(0,y),sun=pow(max(0,-.663*x+.501*y-.556*z),65)*7,soft=pow(max(0,.787*x+.598*y+.15*z),18)*2.3;
    let strip=(exp(-(((y-.11)/.058)**2))*max(0,z)+exp(-(((x+.83)/.042)**2))*ramp(0,.23,y))*2;
    data[a]=.087+.47*u+sun+soft*.73+strip;
    data[a+1]=.11+.68*u+sun*.71+soft*.82+strip*.86;
    data[a+2]=.157+.84*u+sun*.35+soft+strip*.66;data[a+3]=1
  }
  const env=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
  const pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromEquirectangular(env).texture;scene.environmentIntensity=.85;
  pmrem.dispose();env.dispose();
  const sky=new T.HemisphereLight(0xb4e7ff,0x766658,.8);scene.add(sky);
  const key=new T.DirectionalLight(0xffecd0,3.45);key.position.set(7,13,8);scene.add(key);
  key.castShadow=true;key.shadow.mapSize.setScalar(2048);
  Object.assign(key.shadow.camera,{top:8.4,bottom:-8.4,left:-9.1,right:9.1,near:.7,far:39});
  key.target.position.set(0,2,0);scene.add(key.target);key.shadow.normalBias=.012;key.shadow.bias=-.00019;key.shadow.radius=2;
  let rim=new T.DirectionalLight(0xffb96d,5.85);rim.position.set(-8,6,-11);scene.add(rim);
  let bounce=new T.DirectionalLight(0x96d6fb,1.39);bounce.position.set(-9,1.5,2);scene.add(bounce);
  const blue=new T.Color(0x243e57),fog=new T.Color(0xabc7cf);
  return s=>{
    scene.fog.color.copy(fog).lerp(blue,s.eclipse);
    rim.intensity=5.85-4.05*s.eclipse;
    key.intensity=3.45-1.585*s.eclipse;
    bounce.intensity=1.39+.952*s.eclipse;
    scene.environmentIntensity=.85-.429*s.eclipse
  }
}

function skybox(scene){
  const night={value:0};
  const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:{value:0},night},
    vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`varying vec3 dir; uniform float time,night;
      float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float fbm(vec2 p){float t=0.,a=.55;for(int i=0;i<6;i++){t+=noise(p)*a;p=mat2(1.9,.785,-.785,1.9)*p;a*=.51;}return t;}
      void main(){
        vec3 w=normalize(dir),s=normalize(vec3(-.855,.283,-.61));
        float h=max(w.y,0.),k=max(dot(w,s),0.);
        vec2 pos=w.xz/(.12+abs(w.y))*1.84;pos.y+=time*.017;
        float c=fbm(pos+fbm(pos*1.41)*.48);
        vec3 mist=vec3(.743,.824,.86)+vec3(.82,.369,.076)*pow(k,6.);
        vec3 sky=mix(mist,vec3(.034,.147,.232),smoothstep(-.062,.596,h));
        sky=mix(sky,vec3(.91,.901,.819)+vec3(.97,.47,.233)*pow(k,3.),smoothstep(.496,.827,c)*.81*smoothstep(.012,.171,h));
        sky+=vec3(1.15,.646,.25)*pow(k,19.)+vec3(4.,2.76,1.522)*pow(k,222.);
        sky+=vec3(3.,2.5,2.)*smoothstep(.99838,.99846,k);
        sky=mix(sky,vec3(.226,.426,.501),smoothstep(.05,.46,-w.y));
        vec3 dusk=vec3(.012,.047,.097)*(.33+.63*c+.42*h)+vec3(.017,.074,.105)*(1.-h);
        dusk+=vec3(.154,.094,.041)*pow(k,33.)+vec3(.098,.082,.055)*smoothstep(.99838,.99846,k);
        sky=mix(sky,dusk,night);
        gl_FragColor=vec4(sky,1.);
      }`});
  const sky=mesh(scene,new T.SphereGeometry(130,48,24),skyMat);sky.renderOrder=-5;sky.frustumCulled=false;
  // Separate noisy ridgelines give tracking parallax above the cloud layer.
  for(let j=0;j<4;j++){
    let vs=[],ix=[],uv=[],N=1600,R=43+j*18,phase=rand()*9;
    for(let i=0;i<=N;i++){
      let a=i*TAU/N;
      let y=3.2+j*2.43+sin(a*13+phase)*2.788+sin(a*22+phase)*2.809+sin(a*57)*1.15+sin(a*122+phase)*.65+rand()*.79;
      y+=pow(max(0,cos(a*9+phase)),8)*(3.39+j*2.75);
      y-=5*(1-ramp(0,.52,Math.abs(sin(a))));
      for(let k=0;k<7;k++){
        vs.push(R*sin(a),mix(-29,y,k/6),R*cos(a));uv.push(k/6,a);
        let z=i*7+k;if(i&&k)ix.push(z-8,z-1,z,z,z-7,z-8)
      }
    }
    let mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{far:{value:j/3},night},
      vertexShader:`varying vec3 world;varying float a;void main(){world=position;a=uv.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 world;varying float a;uniform float far,night;
      void main(){vec3 mist=mix(vec3(.377,.584,.644),vec3(1.15,.893,.634),pow(max(0.,cos(a-4.05)),5.));
        vec3 rock=mix(vec3(.071,.187,.239),mist,.175+far*.466);
        float h=world.y+.85*sin(a*19.);
        vec3 c=mix(mist,rock,smoothstep(-6.+8.*far,8.+13.*far,h));
        gl_FragColor=vec4(mix(c,c*vec3(.044,.097,.157),night),1.);
      }`});
    mesh(scene,surface(vs,ix,uv),mat)
  }
  return s=>{skyMat.uniforms.time.value=s.t;night.value=s.eclipse}
}

function platform(scene){
  let ground=face(scene,[0,-.011,0],[0,1,0]),rock=metal(0x172831,.42,.616);
  const N=512,px=new Uint8Array(N*N*4);
  for(let i=0;i<N*N;i++){
    let k=rand()*81+160+rand()*14;px.set([k,k,k,255],i*4)
  }
  let noise=new T.DataTexture(px,N,N);noise.needsUpdate=true;noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.repeat.set(6,6);noise.minFilter=T.LinearMipMapLinearFilter;noise.magFilter=T.LinearFilter;noise.generateMipmaps=true;
  rock.map=noise;rock.roughnessMap=noise;rock.bumpMap=noise;rock.bumpScale=.018;
  disc(ground,black,[0,0,-.907],5.921,1.589,144);
  disc(ground,rock,[0,0,-.096],6.126,.184,192);
  disc(ground,bronze,[0,0,-.214],6.108,.132,156);
  for(let r of [1.6,1.66,2.88,3.025,3.98,4.055,4.842,5.09,5.32,5.53,5.89,6.04]){
    ring(ground,r>5.76?gold:bronze,[0,0,-.004],r,r>5.76?.026:.013,160)
  }
  const etch=group(ground);
  dial(etch,gold,0,5.291,240,.016,.167,10);dial(etch,bronze,0,3.94,96,.015,.159,4);
  for(let i=0;i<36;i++){
    let a=i*TAU/36;
    let C=(r,o,z)=>[r*cos(a+o),r*sin(a+o),z];
    rod(etch,black,C(1.69,0,0),C(4.84,0,0),.011);
    rod(etch,gold,C(4.845,0,0),C(5.08,0,0),.02);
    for(let d of [-1,1])rod(etch,bronze,C(4.842,0,0),C(4.078,.086*d,0),.015);
    disc(etch,black,C(5.70,0,-.019),.102,.055,10);
    disc(etch,gold,C(5.70,0,.004),.067,.023,6);
    if(i%3===0)cube(etch,bronze,C(5.93,0,-.665),.491,.474,1.235).rotation.z=a
  }
  fuse(etch);
  const track=group(ground);
  for(let i=0;i<24;i++)ring(track,amber,[0,0,.003],5.421,.014,18,.184).rotation.z=TAU*i/24;
  fuse(track);
  for(let j=0;j<2;j++){
    let r=6.01-.29*j;
    disc(ground,iron,[0,0,-.601-j*.584],r,.432,96);ring(ground,gold,[0,0,-.531-j*.61],r,.065,114)
  }
  // Soft contact occlusion is independent of the key light's direction.
  const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(.002,.004,.007,.86*pow(max(0.,1.-dot(p,p)),3.));}`});
  let shadows=[];
  for(let [x,y,w,h] of [[0,0,3.1,4.23],[1,-1.62,.81,1.11],[-1,-1.18,.81,1.11],[1.163,1.46,.82,1.24],[-1.163,1.46,.82,1.24],[3.64,1.825,1.15,3.07],[1.35,4.06,2.45,1.31]]){
    let b=mesh(ground,new T.PlaneGeometry(2,2),shade,[x,y,.021]);b.scale.set(w,h,1);shadows.push(b)
  }
  let pillars=group(scene),cliff=metal(0x1c3945,.14,.73);
  for(let i=0;i<42;i++){
    const a=i/42*TAU+rand()*.09,r=31+rand()*14,x=r*sin(a),z=r*cos(a),h=rand()**2*10-2.1,R=1+rand()*2;
    rod(pillars,cliff,[x,-22,z],[x,h,z],R*1.58,R*.37,7);
    for(let j=0;j<5;j++){
      const X=x+(rand()-.5)*2.7*R,Z=z+(rand()-.5)*2.7*R;
      rod(pillars,cliff,[X,-18,Z],[X,h-rand()*4,Z],R*.781,R*.213,6)
    }
    if(i%3===1){
      for(let j=0;j<3;j++){
        let y=h+1.23*j;
        rod(pillars,cliff,[x,y-.17,z],[x,y+.05,z],.886-.118*j,.816-.118*j,8);
        rod(pillars,bronze,[x,y+.05,z],[x,y+.13,z],.804-.118*j,.775-.118*j,8)
      }
      rod(pillars,cliff,[x,h,z],[x,h+4.2,z],.622,.316,8);
      rod(pillars,gold,[x,h+4.12,z],[x,h+4.36,z],.466,.466,8);
      rod(pillars,cliff,[x,h+4.36,z],[x,h+7,z],.36,.021,8)
    }
  }
  fuse(pillars);pillars.children.forEach(o=>o.castShadow=false);
  // A low bank of moving mist below the astrolabe, dissolving the feet of the pinnacles.
  const veil=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{clock:{value:0},night:{value:0}},
    vertexShader:`varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:`uniform float clock,night;varying vec3 world;
    float h(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+1.),f.x),f.y);}
    void main(){
      vec2 p=world.xz*vec2(.191,.276)+vec2(.034*clock,world.y*.33);
      float a=.5*n(p)+.25*n(p*2.6)+.125*n(5.1*p)+.062*n(11.*p);
      float mask=smoothstep(6.,15.,length(world.xz));
      gl_FragColor=vec4(mix(vec3(.359,.561,.64),vec3(.91,.85,.751),a)*mix(vec3(1.),vec3(.041,.087,.154),night),mask*(.15+.627*smoothstep(.2,.74,a)));
    }`});
  for(let k=0;k<5;k++){
    let sheet=mesh(scene,new T.PlaneGeometry(140,140),veil,[0,-6.46+k*1.106,0]);sheet.rotation.x=-PI/2
  }
  return s=>{
    veil.uniforms.clock.value=s.t;veil.uniforms.night.value=s.eclipse;track.rotation.z=.03*s.t+s.spread*.498;
    for(let j=1;j<=2;j++)shadows[j].scale.set(.81*(1-s.rise*.98),1.11*(1-s.rise*.98),1)
  }
}
function dust(scene){
  const coords=[];for(let j=0;j<1240;j++)coords.push(rand()*36-18,rand()*18-4,rand()*34-18);
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  let m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0},res:{value:1}},vertexShader:`uniform float time,res;varying float k;
  void main(){vec3 p=position;float w=sin(p.z*179.+p.x*281.);
  p+=vec3(.53*sin(time*.38+p.y),.7*cos(time*.61+p.z)+.16*time,.45*sin(time*.74+p.x));
  vec4 eye=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;
  k=(.55+.43*sin(w*41.+time*2.5))*smoothstep(1.,5.,-eye.z);
  gl_PointSize=clamp((23.+w*18.)*res/max(.3,-eye.z),1.,11.);}`,
  fragmentShader:`varying float k;void main(){float w=max(0.,1.-length(gl_PointCoord*2.-1.));gl_FragColor=vec4(1.,.684,.258,k*w*w);}`});
  scene.add(new T.Points(geo,m));
  return s=>{m.uniforms.time.value=s.t;m.uniforms.res.value=s.height/1080}
}
export function world(scene,renderer){
  scene.fog=new T.Fog(0xabc7cf,21.8,48);
  let layers=[studio(scene,renderer),skybox(scene),platform(scene),dust(scene)];
  return s=>layers.forEach(fn=>fn(s))
}

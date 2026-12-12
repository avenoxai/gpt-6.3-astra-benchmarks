import * as T from 'three';
import {v,point,PI,TAU,sin,cos,mix,max,min,pow,sqrt,exp,abs,ramp,bell,rand,series,group,face,mesh,oval,disc,cube,ring,cable,rod,align,tusk,shell,gear,dial,rivets,hub,fuse,surface,metal,black,iron,steel,gold,trim,bronze,pearl,bone,lacquer,jade,light,amber,hot,sun} from './workshop.js';

function aura(parent,color){
  let n=128,pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let r=Math.hypot(x/n-.5,y/n-.5)*2,f=max(0,1-r);
    pixels.set([255,255,255,Math.round(255*(f**2*.38+f**7*.62))],(y*n+x)*4)
  }
  let tex=new T.DataTexture(pixels,n,n);tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  let mat=new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,color,blending:T.AdditiveBlending});
  let sprite=new T.Sprite(mat);parent.add(sprite);return sprite
}

// Two lobes cut from a fan. Each radius is also a vein on the gilded wing.
function butterflyWing(){
  let vs=[],ix=[],uv=[];
  for(let l=0;l<2;l++){
    let offset=vs.length/3,n=42,m=9;
    for(let i=0;i<=n;i++){
      let u=i/n,A=l?mix(.13,1.368,u):mix(-1.021,.147,u),
        R=l?.641+.053*sin(9*PI*u)-.41*u**5+.241*bell(u,.781,.054):
            .35+.748*sin(PI*pow(u,.641)*.91)**.72+.049*sin(u*PI*9);
      for(let k=0;k<=m;k++){
        let r=k/m;
        vs.push(.017+cos(A)*R*r,.073*sin(r*PI)+.063*l,sin(A)*R*r+(l?.073:-.067));
        uv.push(u+l,r);
        let b=offset+i*(m+1)+k;if(i*k)ix.push(b-m-2,b-1,b,b-m-2,b,b-m-1)
      }
    }
  }
  return surface(vs,ix,uv)
}
function swarm(scene,count){
  const wing=butterflyWing();
  const enamel=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
    varying vec2 p;varying float f;void main(){p=uv;vec4 wp=instanceMatrix*vec4(position,1.);
    f=abs(normalize(instanceMatrix[0].xyz).y);gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader:`varying vec2 p;varying float f;
    void main(){
      float u=fract(p.x),r=p.y,t=fract(5.*u+.029*sin(r*3.14159));
      float edge=min(t,1.-t)*r;
      vec3 body=vec3(.119,.034,.007);
      vec3 amber=mix(vec3(1.43,.154,.017),vec3(2.84,1.418,.157),r);
      amber*=.77+.44*f;
      vec3 c=mix(body,amber,smoothstep(.027,.082,edge)*smoothstep(.12,.21,r)*(1.-smoothstep(.801,.87,r)));
      if(length(vec2((t-.5)*.54,r-.745))<.074)c=vec3(.102,.302,.273);
      if(length(vec2((t-.5)*.46,r-.735))<.041)c=vec3(.42,2.,1.7);
      if(abs(r-.92)<.024||r>.975 || abs(r-.35)<.015)c=vec3(2.07,1.172,.262);
      if(min(u,1.-u)<.018)c=body;
      gl_FragColor=vec4(c,1.);
    }`});
  function inst(geom,mat,N){
    const o=new T.InstancedMesh(geom,mat,N);o.frustumCulled=false;
    scene.add(o);return o
  }
  const wings=inst(wing,enamel,2*count),bodies=inst(new T.SphereGeometry(1,9,7),bronze,count);
  const o=new T.Object3D(),b=new T.Object3D();o.add(b);
  const hero=group(scene);
  oval(hero,trim,[0,.012,-.161],.091,.08,.084);
  for(let d of [-1,1]){
    let cord=[[.04*d,.027,-.18],[.084*d,.138,-.242],[.187*d,.191,-.313]];
    cable(hero,bronze,cord,.012,7);oval(hero,trim,cord[2],.028);
    for(let j of [-1,0,1])cable(hero,gold,[[.026*d,.01,j*.103],[.099*d,-.024,j*.1],[.117*d,-.083,j*.148]],.009,5)
  }
  fuse(hero);
  const config=series(count,(_,i)=>({phase:TAU*rand(),speed:rand()*.628+.781,r:rand()**.58,ang:TAU*rand(),z:rand(),size:.06+rand()**2*.216,delay:rand()*.43,drift:rand()*2-1}));
  return (s,head,star,center)=>{
    const {a,t}=s,age=a-8.039;
    wings.visible=bodies.visible=hero.visible=age>=0&&age<15;
    if(!hero.visible)return;
    let landing=point(head,[0,.293,1.344]);
    let settle=ramp(4.19,5.97,age),morph=ramp(2.03,4.57,age);
    for(let j=0;j<count;j++){
      const k=config[j],q=max(0,age-k.delay*(j===0?0:1)),phase=k.ang+.5*q+.211*sin(q*2+k.phase);
      const radius=(1-exp(-1.81*q))*k.r*4.366+q*1.284;
      const r=(.119+radius)*(.882+.188*sin(q*2.16+k.phase));
      let x=center.x+cos(phase)*r+.759*q,y=center.y+sin(phase)*r*.736-.91*q+.21*sin(11*q+k.phase),z=center.z+q*(1.621+2.36*k.drift)+k.z*r*.611;
      let size=k.size*ramp(0,.297,q)*(1-ramp(3.141+k.z*.64,5.06+k.z*.63,q));
      let roll=.48*cos(q*4+k.phase),yaw=-phase-.455,pitch=.65*sin(q*2.41+k.phase),flap=.217+.924*sin(q*22.75*k.speed+k.phase);
      if(j===0){
        // The returning individual passes through the flock, brakes and folds.
        let track=v(1.54+cos(age*1.623)*2.251,5.86+.749*sin(age*2.34),6.151+.473*sin(age*1.61));
        let perch=landing.clone().add(v(.863,1.328,.327));
        track.lerp(perch,morph);
        track.lerp(landing,settle);
        track.y+=.068*sin(11*age)*(1-settle)+.033;
        let pos=center.clone().lerp(track,ramp(0,2.18,age));
        x=pos.x;y=pos.y;z=pos.z;
        size=.407*ramp(0,.467,age)*(1-ramp(9.56,10.45,age));
        let rest=ramp(5.696,6.283,age)*(1-ramp(8.21,8.851,age));
        flap=mix(.417+.761*sin(age*25),.932+.199*cos(age*6.51),rest);
        roll*=1-settle;pitch=mix(pitch,.076,settle);yaw=mix(yaw,.459,settle);
        if(age>8.34){let f=max(0,age-8.34);y+=.782*f*f;z+=.96*f;x+=1.4*f}
      }
      o.position.set(x,y,z);o.rotation.set(pitch,yaw,roll,'YXZ');o.scale.setScalar(size);o.updateMatrixWorld(true);
      if(!j){hero.position.copy(o.position);hero.quaternion.copy(o.quaternion);hero.scale.copy(o.scale)}
      for(let d of [0,1]){
        b.scale.set(d?-1:1,1,1);b.rotation.set(0,0,d?-flap:flap);b.updateMatrixWorld(true);
        wings.setMatrixAt(j*2+d,b.matrixWorld)
      }
      b.rotation.set(0,0,0);b.scale.set(.067,.069,.304);b.updateMatrixWorld(true);
      bodies.setMatrixAt(j,b.matrixWorld)
    }
    wings.instanceMatrix.needsUpdate=bodies.instanceMatrix.needsUpdate=true
  }
}

export function miracle(scene,head){
  const sphere=group(scene),shells=[],glint=hot(8.6,4.47,.948);
  oval(sphere,glint,[0,0,0],.727);
  for(let j=0;j<5;j++){
    let track=group(sphere);
    ring(track,j%2?amber:glint,[0,0,0],.922+.12*j,.019,80,TAU*.903);
    oval(track,glint,[.922+.12*j,0,0],.071);
    shells.push(fuse(track))
  }
  const aura1=aura(sphere,new T.Color(7,1.85,.073)),ray=aura(sphere,new T.Color(12,6,1.8));
  aura1.scale.setScalar(7.7);ray.scale.set(14,.371,1);
  const lantern=new T.PointLight(0xff9f2b,0,11,1.59);scene.add(lantern);
  const burst=group(scene),ripple=ring(burst,new T.MeshBasicMaterial({color:new T.Color(4.7,1.86,.249),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),[0,0,0],1,.004,196);
  let cp=aura(burst,new T.Color(8.7,3.169,.424)),fleet=swarm(scene,171);
  let particles=series(1480,()=>[rand(),rand(),rand(),rand()]);
  let pts=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(particles.length*3),3);
  let sizes=new T.BufferAttribute(new Float32Array(particles.length),1);
  pts.setAttribute('position',xyz);pts.setAttribute('diam',sizes);
  const embers=new T.Points(pts,new T.ShaderMaterial({blending:T.AdditiveBlending,depthWrite:false,transparent:true,
    uniforms:{res:{value:1}},vertexShader:`uniform float res;attribute float diam;varying float alpha;
      void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=max(1.,res*diam/max(1.,-q.z));alpha=clamp(diam*.019,0.,1.);}`,
    fragmentShader:`varying float alpha;
      void main(){float d=max(0.,1.-length(gl_PointCoord*2.-1.));gl_FragColor=vec4(5.36,2.253,.23,alpha*d*d);}`}));
  embers.frustumCulled=false;scene.add(embers);
  const impact=v(-1.403,6.918,6.58);
  return (s,camera)=>{
    const {t,a,open}=s;
    const charge=ramp(5.69,7.161,a),thrust=ramp(7.266,8.051,a),flash=bell(a,8.096,.116);
    const age=max(0,a-8.035);
    let born=point(head,[0,-.412-.272*charge,.638+1.56*charge]);
    let center=born.lerp(impact,thrust);
    const scale=(.153*open+.477*charge)*(1+.071*sin(17*t))*(1-ramp(8.015,8.259,a));
    sphere.visible=scale>.0001;
    sphere.position.copy(center);sphere.scale.setScalar(scale);
    lantern.position.copy(center);lantern.intensity=scale*18+flash*51;
    shells.forEach((g,i)=>g.rotation.set(i*1.13+t*2.7,i*1.37+1.75*t,t*3.8+i*2.65));
    burst.position.copy(impact);burst.quaternion.copy(camera.quaternion);burst.visible=a>7.778&&age<1.23;
    cp.scale.setScalar(7.2+age*14);cp.material.opacity=flash*.891;
    ripple.scale.setScalar(.06+age*7.39);ripple.material.opacity=ramp(0,.061,age)*(1-ramp(.078,1.17,age))**3;
    embers.visible=a>5.448&&a<13.64;
    if(embers.visible){
      embers.material.uniforms.res.value=s.height/1080;
      particles.forEach(([u,r,h,j],i)=>{
        let x,y,z,D,theta=u*TAU;
        if(a<8.035){
          let k=(h+t*(.536+.424*r))%1,range=(1-k)**1.28*(1.187+j*2.6);
          theta+=4.867*k+t*.84;
          x=center.x+range*cos(theta);y=center.y+range*sin(theta);z=center.z+(r-.5)*range*1.54;
          D=(28+102*j*j)*sin(PI*k)*charge*(1-ramp(7.415,8.029,a))
        }else{
          let r1=(1-exp(-1.514*age))*(1+7.81*r)+age*.83;
          x=impact.x+r1*cos(theta)+age*.293;y=impact.y+r1*sin(theta)*.74-.862*age-.257*age*age;z=impact.z+r1*(h-.5)*2;
          D=(37+138*j*j)*(.678+.322*sin(t*12+139*h))*(1-ramp(.529+2.21*h,2.94+2.68*h,age))
        }
        xyz.setXYZ(i,x,y,z);sizes.setX(i,D)
      });
      xyz.needsUpdate=sizes.needsUpdate=true
    }
    fleet(s,head,sphere,impact)
  }
}

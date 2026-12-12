import * as T from 'three';
import {sfc,wing} from './art.js';
import {actorAt} from './flight.js';
import {offset,S} from './measure.js';
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function butterfly(texture){
 const b=new T.Group(),pair=[];
 const wingMaterial=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{ink:{value:texture},beat:{value:0}},
 vertexShader:`uniform float beat; varying vec2 st; varying float light; void main(){
  st=uv;vec3 q=position;
  q.y+=.073*sin(beat+st.y*3.+st.x*1.57)*st.x-.15*q.x*q.x;
  q.z+=.05*cos(beat)*st.x;
  light=.915+.31*sin(beat+st.y*1.57)+.119*st.x;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 }`,
 fragmentShader:`uniform sampler2D ink; varying vec2 st;varying float light;void main(){
  vec4 c=texture2D(ink,st);
  if(c.a<.45)discard;
  float scales=fract(52.982*fract(dot(floor(st*800.),vec2(.06711056,.00583715))));
  float ridges=sin(217.*atan(st.y-.5,st.x)+sin(13.*st.x+7.*st.y));
  float pigment=light*(.83+.29*scales+.048*ridges);
  gl_FragColor=vec4(c.rgb*vec3(2.58,2.23,1.39)*pigment+vec3(.009,.004,.006),1.);
 }`});
 function blob(x,y,z,w,h,d,c){
 const obj=new T.Mesh(new T.SphereGeometry(1,20,12),new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color(c)}},
  vertexShader:`varying vec3 norm;void main(){norm=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 tint;varying vec3 norm;void main(){
   vec3 n=normalize(norm);
   float l=max(0.,dot(n,normalize(vec3(-.6,.64,.4))));
   gl_FragColor=vec4(tint*(.4+l)+vec3(1.,.46,.158)*(.36*pow(1.-abs(n.z),3.)+.142*pow(l,7.)),1.);
  }`
 }));
 obj.position.set(x,y,z);obj.scale.set(w,h,d);b.add(obj);return obj;
 }
 blob(0,.015,.097,.054,.051,.367,0x221016);
 blob(0,.012,-.189,.068,.055,.128,0x130e17);blob(0,.028,-.303,.057,.054,.067,0x361b19);
 for(let i=0;i<7;i++)blob(0,.015,.01+.061*i,.056-.0017*i,.054-.0017*i,.0036,0xf9a03f);
 for(let s of [-1,1]){
 const geo=new T.PlaneGeometry(1.06,1.124,26,18);geo.rotateX(-Math.PI*.5);geo.translate(.49,0,-.01);
 const mesh=new T.Mesh(geo,wingMaterial);mesh.scale.x=s;pair.push(mesh);b.add(mesh);
 const wire=new T.CatmullRomCurve3([vec(s*.018,.04,-.304),vec(s*.061,.064,-.396),vec(s*.158,.08,-.516),vec(s*.188,.092,-.593)]);
 b.add(new T.Mesh(new T.TubeGeometry(wire,16,.006,6),new T.MeshBasicMaterial({color:0x221016})));
 blob(s*.188,.092,-.593,.013,.013,.023,0xffab56);
 for(let j of [-1,1])for(let i=0;i<4;i++)blob(s*.046,.01+j*.039,-.257+i*.047,.012,.011,.014,0xffdda5);
 blob(s*.035,.029,-.332,.027,.027,.035,0x131521);
 blob(s*.047,.008,-.35,.009,.009,.009,0xffcd8b);
 }
 b.fly=(a,base,factor)=>{
  b.position.copy(a.position).sub(base).multiplyScalar(factor);
  b.scale.setScalar(a.s*factor);
  b.rotation.set(a.tilt,a.yaw,a.bank,'YXZ');
  let w=.23+.771*Math.sin(a.phase)+.121*Math.cos(2*a.phase);
  pair[0].rotation.z=w;pair[1].rotation.z=-w;wingMaterial.uniforms.beat.value=a.phase;
 }
 return b;
}
function flecks(count,trail){
 const rand=sfc(618),geo=new T.BufferGeometry(),arr=new Float32Array(count*3),vars=new Float32Array(count*3);
 for(let i=0;i<count;i++){
 arr.set([rand()*9.8-4.9,rand()*5.86,rand()*7.91-3.99],i*3);vars.set([rand(),rand(),rand()],i*3)}
 geo.setAttribute('position',new T.BufferAttribute(arr,3));geo.setAttribute('rnd',new T.BufferAttribute(vars,3));
 const uniforms={time:{value:0},height:{value:1},scale:{value:1}};
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec3 rnd;uniform float time,height,scale;varying float intensity;
 void main(){
  vec3 q=position;
  `+(trail?'':`q+=vec3(.094*sin(time*.46+12.*rnd.x),.166*sin(time*.55+12.*rnd.y),.113*cos(time*.5+20.*rnd.z));`)+`
  vec4 view=modelViewMatrix*vec4(q,1.);
  gl_Position=projectionMatrix*view;
  float r=height*scale*(.003+.013*rnd.x*rnd.x)/max(.001,-view.z);
  intensity=(.38+.62*abs(sin(time*1.97+63.*rnd.z)))*min(1.,r*.32)*`+(trail?'rnd.y*1.96':'.5')+`;
  gl_PointSize=clamp(r,1.7,37.);
 }`,
 fragmentShader:`varying float intensity;
 void main(){
 float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
 float a=exp(-4.*r*r)*.36+exp(-29.*r*r)*2.;
 gl_FragColor=vec4(vec3(1.,.673,.275)*intensity*a,1.);
 }`});
 const p=new T.Points(geo,mat);p.frustumCulled=false;
 p.update=(t,h,scale)=>{uniforms.time.value=t;uniforms.height.value=h;uniforms.scale.value=scale};
 return p;
}
export function actors(scene){
 const paint=wing(),b=butterfly(paint),large=butterfly(paint),trail=flecks(162,true),dust=Array.from({length:5},()=>flecks(512,false));
 scene.add(b,large,trail,...dust);
 const pos=trail.geometry.attributes.position,att=trail.geometry.attributes.rnd;
 const rand=sfc(267),turb=Array.from({length:pos.count},()=>[rand(),rand(),rand()]);
 return (t,base,factor,level,h,hover,night)=>{
 const hold=(a,rate)=>{
   a.phase+=rate*hover;a.position.y+=a.s*.21*Math.sin(hover*2.5);
   a.bank+=.088*Math.sin(hover*1.791);return a;
 };
 b.visible=trail.visible=!night;
 const a=hold(actorAt(t),14);b.fly(a,base,factor);
 large.visible=t>11.4 && !night;
 if(large.visible)large.fly(hold(actorAt(t,true),4.2),base,factor);
 for(let i=0;i<pos.count;i++){
 let [u,v,w]=turb[i],dt=((t*.79+i/pos.count)%1);
 const k=actorAt(t-dt*1.228);
 const q=k.position.sub(base).multiplyScalar(factor);let r=factor*k.s;
 q.x+=(u-.5)*r*(1.6+dt*.4);q.y+=((v-.5)*.9-dt*.64)*r;q.z+=(w-.5)*r;
 pos.setXYZ(i,q.x,q.y,q.z);
 att.setY(i,dt*(1-dt)**2*4.3);
 }
 pos.needsUpdate=true;att.needsUpdate=true;trail.update(t,h,a.s*factor*3.);
 dust.forEach((d,i)=>{
 let l=Math.floor(level)+i-2;d.position.fromArray(offset(l)).sub(base).multiplyScalar(factor);d.scale.setScalar(factor*S**l);d.update(t+hover,h,d.scale.x);
 });
 }
}

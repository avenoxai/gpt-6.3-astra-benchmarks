import * as T from 'three';
import {V,X,Y,Z,sub,add,mul,ss,cl,rad,pi,eq,sun,moon,earthR,BODIES,LY,AU,H,PC,MW,galX,galY,galZ,frame} from './core';
let seed=1790279;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),gauss=()=>Math.sqrt(-2*Math.log(.0000001+rnd()))*Math.cos(rnd()*6.283185),tau=pi*2,randomV=()=>V(gauss(),gauss(),gauss()),randUnit=()=>randomV().normalize(),warm=V(1,.64,.32),blue=V(.34,.63,1),cold=V(.22,.43,.89);
const tone=(c,s)=>mul(c,s);
const vertex=`uniform vec3 eye;uniform float ft,opacity,mode,ref;
attribute vec3 tint;attribute float width;varying vec3 light;
void main(){
 vec3 rel=position-eye;vec3 p=mat3(viewMatrix)*rel;
 float d=length(rel);vec4 clip=projectionMatrix*vec4(p,1.);
 gl_Position=vec4(clip.xy,0.,clip.w);
 float screenScale=ft/1273.;float s=width*screenScale;
 float gain=opacity;
 if(mode==0.){
   float mag=width+5.*log(max(.0000001,d/10.))*.4342945;
   float br=clamp((8.76-mag)*.152,0.,2.7);
   s=(2.27+br*2.31+br*br*3.58)*screenScale;gain*=pow(br,.78)*1.87;
 }else if(mode==1.){
   float fac=ref/max(ref*.26,d);
   s*=clamp(pow(fac,.41),.38,4.5);
   gain*=clamp(fac*.60,.0,1.4)*smoothstep(.0,.027,d/ref);
 }else if(mode==2.){
   s=ft*width/d;gain*=smoothstep(0.,.036,d/ref)*(1.-smoothstep(1.5,5.,d/ref));
   gain*=min(1.,s*s/5.);
   s=min(s,174.*screenScale);
 }else if(mode==3.){
   float ratio=d/ref;
   gain*=smoothstep(.008,.024,ratio)*(1.-smoothstep(1.,3.,ratio));
   s*=clamp(.65/sqrt(ratio),.54,3.);
 }
 gl_PointSize=clamp(s,1.15,220.);
 light=tint*gain*min(1.,s*s/1.32);
 if(p.z>=0.||length(light)<.001)gl_Position=vec4(3.,3.,3.,1.);
}`;
const fragment=`varying vec3 light;
void main(){vec2 xy=gl_PointCoord-.5;float q=dot(xy,xy);if(q>.25)discard;
 float g=(exp(-17.*q)-.0145);
 gl_FragColor=vec4(light*g,1.);}`;
export function space(renderer,camera){
 const layers=[];
 let pos=[],tint=[],width=[];
 function push(v,c,s){pos.push(v.x,v.y,v.z);tint.push(c.x,c.y,c.z);width.push(s)}
 function layer(origin,unit,mode,ref,env,dark=false){
  let geo=new T.BufferGeometry();for(let [k,a,i] of [['position',pos,3],['tint',tint,3],['width',width,1]])geo.setAttribute(k,new T.Float32BufferAttribute(a,i));
  let mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,depthWrite:false,depthTest:false,uniforms:{eye:{value:V()},mode:{value:mode},ref:{value:ref},ft:{value:0},opacity:{value:1}},transparent:true,blending:dark?T.CustomBlending:T.AdditiveBlending,...dark?{blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcColorFactor,blendEquation:T.AddEquation}:{}});
  let obj=new T.Points(geo,mat);obj.frustumCulled=false;layers.push({obj,origin,unit,env});pos=[];tint=[];width=[];
 }
 function web(R,count,N,base,fine){
  const nodes=[V()];while(nodes.length<count){let u=V(rnd()*2-1,rnd()*2-1,rnd()*2-1);if(u.lengthSq()<.97)nodes.push(u)}
  const links=[];
  for(let i=0;i<nodes.length;i++){
   let u=nodes[i],ranks=nodes.map((v,k)=>[u.distanceToSquared(v),k]).sort((a,b)=>a[0]-b[0]);
   for(let j=1;j<=3+(i%4==0);j++){
    let k=ranks[j][1];if(k<i&&j>1)continue;let w=nodes[k],len=u.distanceTo(w);
    links.push([u,w,mul(randomV(),len*.095),mul(randomV(),len*.041),len,rnd(),rnd()*15]);
   }
  }
  const fog=[];
  for(let i=0;i<N;i++){
   let [a,b,c,e,len,h,s]=links[(rnd()*links.length)|0],u=rnd(),t=(1-Math.cos(pi*u))*.5;
   let sp= Math.sin(t*pi),f= .3+.7*sp,th=(rnd()**3*.13+.004)*f*(.67+.32*Math.cos(t*19+s));
   let x=a.clone().lerp(b,t).addScaledVector(c,sp).addScaledVector(e,Math.sin(2*pi*t)).addScaledVector(c,.076*Math.sin(19*t)).addScaledVector(e,.067*Math.sin(40*t)).addScaledVector(randomV(),len*th);
   let dist=x.length();if(dist>1||dist<fine)continue;
   let l=.45+.61*rnd(),isCore=sp<.17;
   let color=cold.clone().lerp(V(1,.51,.19),cl(.02+h*.53+(1-sp)*.45+.18*Math.sin(t*21+s)));
   if(rnd()<.09)color=blue.clone();
   let flux=.5+.5*Math.cos(t*56+s+2*Math.sin(t*25));
   if(i%4==0)fog.push([x,tone(color,.10*l*(.59+flux)),len*(.048+.097*rnd())]);
   if(i%41==0)push(x,tone(V(1,.77,.5),l*1.32),1.7+rnd()*2.3);
   else push(x,tone(color,(isCore?.27:.68)*l*(.59+flux)),1.08+1.72*rnd());
  }
  for(let a of nodes.slice(1)){
    if(a.length()<fine)continue;
    let c=V(1,.57,.21).lerp(blue,rnd()*.58);let l=.25+rnd();
    push(a,tone(c,l*1.47),3.4);fog.push([a,tone(c,l*.35),.026]);fog.push([a,tone(c,l*.089),.071]);
  }
  layer(V(),R*LY,3,1,base);for(let v of fog)push(...v);layer(V(),R*LY,2,1,base);
 }
 web(46e9,635,275000,p=>.77*ss(24.61,26.46,p),.054);
 web(4.2e9,476,149000,p=>.91*ss(23.65,25.3,p)*(1-ss(26.15,26.93,p)),.055);
 web(3.92e8,407,133000,p=>.91*ss(22.37,24.29,p)*(1-ss(25.19,25.85,p)),.021);
 function galaxy(origin,R,ax,ay,num,isMW){
  const x=mul(ax,R),y=mul(ay,R),z=mul(ax.clone().cross(ay).normalize(),R);
  const arms=(r,ang,thick)=>mul(x,r*Math.cos(ang)).addScaledVector(y,r*Math.sin(ang)).addScaledVector(z,gauss()*thick);
  const arm=(r,i)=>Math.log(.083+r)*3.25+.092*Math.sin(r*19+i*3.78)+.033*Math.sin(45*r+i*2.9)+i*pi*.5+.98+.17*Math.cos(12*r+i*2.7);
  const env=(p)=>isMW?(.135+.865*ss(16.5,20.92,p))*(1-ss(21.56,22.42,p)):ss(20.68,21.93,p)*(1-ss(22.88,23.81,p));
  const fog=[],dust=[];
  for(let i=0;i<num;i++){
    let a=rnd(),r=.069+Math.pow(rnd(),.84)*.945,rndA=rnd()*tau,ang=arm(r,i%4),l=.45+.55*rnd(),w=rnd();
    let u,c,sz;
    if(a<.143){
      let len=(rnd()**1.41)*.185;
      u=mul(x,gauss()*len*1.55).addScaledVector(y,gauss()*len*.73).addScaledVector(z,gauss()*len*.53);
      c=V(1,.71,.38).lerp(V(1,.94,.84),rnd()*.72);sz=.9+rnd()*1.69;
    }else{
      if(a<.36)ang=rndA;else ang+=gauss()*(.069+.122*rnd()+.017/r);
      u=arms(r,ang,.009+(1-r)*.018);
      c=(a<.36?V(1,.68,.41):V(.26,.51,1)).lerp(V(.96,.89,.84),rnd()*.86);
      if(a>.96)c=V(1,.27,.46);
      sz=.85+1.76*w*w;
      if(i%7==0)fog.push([u,tone(c,(.008+.016*rnd())*(1.16-r*.74)),R*(.022+rnd()*.085)]);
      if(i%10==0)dust.push([arms(r,arm(r,i%4)+.17+gauss()*.078,.008),V(.14,.23,.3),R*(.022+rnd()*.058)]);
    }
    let bright=(rnd()<.008?3.1:.64)*l*(a<.143?.13:1.06-r*.52);
    push(u,tone(c,bright),sz);
  }
  for(let i=0;i<num/250;i++){
   let r=.145+.80*rnd(),ang=arm(r,i%4)+gauss()*.083,c=rnd()<.28?V(1,.24,.37):V(.31,.66,1),u=arms(r,ang,.014);
   fog.push([u,tone(c,.136),R*(.025+rnd()*.04)]);
   for(let j=0;j<19;j++)push(u.clone().addScaledVector(randomV(),R*.008),tone(c,.45),1.4+rnd()*1.6);
  }
  layer(origin,LY,1,R*2,env);
  for(let a of fog)push(...a);
  for(let i=0;i<90;i++)push(mul(randomV(),R*.035),V(.024,.016,.008),R*(.12+rnd()*.68));
  layer(origin,LY,2,R*2,env);
  for(let a of dust)push(...a);layer(origin,LY,2,R*2,p=>env(p)*.125,true);
 }
 const radec=(ra,de,d)=>add(sun,mul(eq(V(Math.cos(ra*rad)*Math.cos(de*rad),Math.sin(ra*rad)*Math.cos(de*rad),Math.sin(de*rad))),d*LY));
 galaxy(radec(10.685,41.269,2.5e6),87500,X, V(0,.31,.951).normalize(),49000,false);
 galaxy(radec(23.46,30.66,2.73e6),30000,Y, V(.61,0,.79).normalize(),11000,false);
 for(let i=0;i<425;i++){
  let u=mul(randUnit(),3.7e6+(rnd()**1.4)*43e6),size=(.19+rnd())*48500,axis=randUnit(),axis2=randUnit();
  for(let j=0;j<105;j++){
   let c=V(.66,.76,1).lerp(V(1,.62,.31),rnd());
   let l=(.1+rnd()**2)*size;
   push(u.clone().addScaledVector(axis,gauss()*l).addScaledVector(axis2,gauss()*l*.56),tone(c,.088),l*1.75);
  }
  push(u,V(.74,.61,.53),size*3.39);
 }
 layer(V(),LY,2,15e6,p=>ss(21.5,22.9,p)*(1-ss(23.55,24.29,p)));
 galaxy(MW,50000,galX,galY,205000,true);
 const raw=Float32Array.from([]),cat=new Float32Array(Uint8Array.from(atob(CATALOG),c=>c.charCodeAt(0)).buffer);
 for(let i=0;i<cat.length;i+=5){let v=eq(V(cat[i],cat[i+1],cat[i+2])),bv=cat[i+4],c=V(.54,.72,1).lerp(V(1,.95,.85),cl((bv+.22)*1.32)).lerp(V(1,.50,.19),cl((bv-.55)*.74));push(v,c,cat[i+3])}
 layer(sun,PC,0,1,p=>(.68+.73*ss(8.6,14.5,p))*(1-ss(19.45,20.78,p)));
 const rings=[];
 for(let o of BODIES.slice(3).concat(BODIES[0])){
  let rel=sub(o.p,sun),vel=frame(V(...EPH[o.id].slice(3))).multiplyScalar(1000),normal=rel.clone().cross(vel).normalize(),dist=rel.length(),xx=rel.clone().normalize(),yy=normal.clone().cross(xx),mu=1.32712440018e20;
  let ecc=vel.clone().cross(rel.clone().cross(vel)).divideScalar(mu).sub(xx),a=dist*(1+xx.dot(ecc))/AU;
  let arr=[];for(let k=0;k<=512;k++){let an=tau*k/512,u=mul(xx,Math.cos(an)).addScaledVector(yy,Math.sin(an));arr.push(...u.multiplyScalar(a/(1+u.dot(ecc))).toArray())}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));
  let l=new T.Line(g,new T.LineBasicMaterial({color:new T.Color(.62,.48,.25),transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));l.frustumCulled=false;rings.push(l);
 }
 for(let i=0;i<37700;i++){let a=rnd()*tau,r=(i%2?2.67+.32*gauss():41+4*gauss());push(V(Math.cos(a)*r,gauss()*.044*r,Math.sin(a)*r),tone(i%2?warm:blue,.08+rnd()*.46),.78+rnd()*.91)}
 layer(sun,AU,3,26,(p,m)=>m?ss(11.16,11.95,p)*(1-ss(13.05,13.99,p)):0);
 return (a,size,ft,mark)=>{
 for(let {obj,origin,unit,env} of layers){let opacity=env(a.p,mark);if(opacity<.0005)continue;let u=obj.material.uniforms;u.eye.value.copy(a.cam).sub(origin).divideScalar(unit);u.ft.value=ft*size.y;u.opacity.value=opacity;renderer.render(obj,camera)}
 let w=mark?.32*ss(11.12,11.91,a.p)*(1-ss(12.98,13.96,a.p)):0;
 if(w>0)for(let l of rings){l.position.copy(sun).sub(a.cam).divideScalar(AU);l.material.opacity=w;renderer.render(l,camera)}
 }
}
import EPH from './eph.json';

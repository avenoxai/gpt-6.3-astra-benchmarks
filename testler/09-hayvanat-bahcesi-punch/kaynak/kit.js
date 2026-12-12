import * as T from 'three';
export const V=(...a)=>new T.Vector3(...a), C=c=>new T.Color(c),{sin:S,cos:K,PI,exp:E}=Math,TAU=2*PI;
export const mix=(a,b,f)=>a+(b-a)*f, sat=x=>Math.max(0,Math.min(1,x)),u=(t,a,b)=>sat((t-a)/(b-a)),sm=x=>(3-2*sat(x))*sat(x)**2,ss=(t,a,b)=>sm(u(t,a,b));
let seed=93;export function resetSeed(i){seed=i}
export function rand(a=0,b=1){seed=(1664525*seed+1013904223)>>>0;return mix(a,b,seed/4294967296)}
export const pick=arr=>arr[Math.floor(rand()*arr.length)],range=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}, polar=(x,z,d,a)=>[x+d*S(a),z+d*K(a)];
export function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const shapes={d:new T.DodecahedronGeometry(1),i:new T.IcosahedronGeometry(1),b:new T.BoxGeometry(2,2,2),o:new T.IcosahedronGeometry(1,1),s:new T.IcosahedronGeometry(1,2),c:new T.CylinderGeometry(1,1,2,9),f:new T.CylinderGeometry(.57,1,2,8),p:new T.CylinderGeometry(0,1,2,8),h:new T.CylinderGeometry(1,1,2,40),t:new T.CylinderGeometry(.82,1,2,32)};
function leaf(){
 const p=[],pt=(x,s)=>[x,(1.7*x-2*x*x)-.17*S(PI*x)*Math.abs(s),s*(.08+.92*S(PI*x)**.7)];
 for(let i=0;i<6;i++){let a=i/6,b=(i+1)/6;for(let d of [-1,1])p.push(...pt(a,0),...pt(b,0),...pt(a,d),...pt(b,0),...pt(b,d),...pt(a,d))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;
}
shapes.l=leaf();
const materials=new Map();
export function mat(c){if(c?.isMaterial)return c;if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.85}));return materials.get(c)}
export function m(p,type,col,x,y,z,w=1,h=w,d=w,ax=0,ay=0,az=0){
 const ob=new T.Mesh(shapes[type]||type,mat(col));ob.scale.set(w,h,d);ob.position.set(x,y,z);ob.rotation.set(ax,ay,az);ob.receiveShadow=true;ob.castShadow=true;p.add(ob);return ob;
}
export function rod(p,a,b,r,c,r2=r,n=8){
 let v=V(...b).sub(V(...a)),mid=V(...a).add(V(...b)).multiplyScalar(.5);
 let obj=m(p,new T.CylinderGeometry(r2,r,v.length(),n),c,...mid.toArray());obj.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return obj;
}
export function stamp(w,h,fn){
 const can=document.createElement('canvas');can.width=w;can.height=h;fn(can.getContext('2d'),w,h);
 let tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
export function pack(dst){
 const bins={},tr=new T.Object3D(),et=new T.Euler(0,0,0,'YXZ');
 const add=(type,c,x,y,z,w,h=w,d=w,ax=0,ay=0,az=0)=>{
 tr.position.set(x,y,z);tr.scale.set(w,h,d);tr.rotation.copy(et.set(ax,ay,az));tr.updateMatrix();
 (bins[type]||=[]).push([tr.matrix.clone(),C(c)]);
 };
 const branch=(a,b,r,c,type='f',depth=r)=>{
 let v=V(...b).sub(V(...a));tr.position.copy(V(...b)).add(V(...a)).multiplyScalar(.5);tr.scale.set(r,v.length()/2,depth);tr.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());tr.updateMatrix();(bins[type]||=[]).push([tr.matrix.clone(),C(c)]);
 };
 const seal=(casts=true)=>{
 for(let key of Object.keys(bins)){
 let parts=bins[key],ob=new T.InstancedMesh(shapes[key],new T.MeshStandardMaterial({flatShading:true,roughness:1,side:key==='l'?T.DoubleSide:T.FrontSide}),parts.length);
 parts.forEach(([a,b],i)=>{ob.setMatrixAt(i,a);ob.setColorAt(i,b)});ob.castShadow=casts;ob.receiveShadow=true;dst.add(ob);delete bins[key];
 }};
 return {add,branch,seal};
}
export function forest(batch){
 const {add:A,branch:B}=batch, leaves=['#67ab42','#348e4f','#9abd3b','#227456','#217957','#51a044'],colors=['#44935b','#216e55','#1c6655','#68a443','#9cba3c','#338f66'],wood='#73452e';
 function palm(x,y,z,h){
 let arc=rand(-.28,.28)*h;
 range(8,i=>{let t=i/8,f=(i+1)/8;B([x+arc*t*t,y+h*t,z],[x+arc*f*f,y+h*(f+.007),z],h*.045*(1-.45*t),i%2?'#965329':'#70442a','c')});
 x+=arc;y+=h;
 range(15,i=>{let a=i*2.4,s=rand(.39,.6)*h;A('l',pick(leaves),x,y,z,s,s*rand(.6,1.15),h*rand(.052,.085),rand(-.1,.1),a,(i/15-.35)*1.1)});
 range(4,i=>A('d','#9f6928',x+.05*h*S(i*1.6),y-h*.035,z+.05*h*K(i*1.6),h*.047));
 }
 function tree(x,y,z,h,blossom=false){
 let c=pick(colors),a=rand(-1,1),trunk=blossom?'#542f35':wood;
 B([x,y-.2,z],[x+h*.1*a,y+h*.67,z],.076*h,trunk);
 range(blossom?10:6,i=>{
 let theta=i*2.4+a,dist=i?(blossom?.56:.38)*rand(.56,1):0,[xx,zz]=polar(x,z,h*dist,theta),yy=y+h*(rand(.88,.98)-.48*dist);
 B([x+h*.067*a,y+.46*h,z],[xx,yy,zz],.04*h,trunk);
 const s=rand(.22,.36)*h;
 A('d',blossom?pick(['#d84a62','#f48a91','#ffb88e','#f5948c','#ffbeb2']):C(c).multiplyScalar(rand(.7,1.27)),xx,yy,zz,s*1.34,s*(blossom?.68:.5),s,0,theta,.07);
 if(blossom)range(5,j=>A('i',pick(['#ffafa8','#f98384','#ffd7c8','#e5627c']),xx+rand(-s,s),yy+rand(-.5*s,.6*s),zz+rand(-s,s),s*rand(.3,.58)));
 });
 }
 function shrub(x,y,z,h){range(9,i=>A('l',pick(colors),x,y,z,h*rand(.5,1.25),h*.72,h*rand(.1,.22),0,i*2.4,rand(.32,1.62)))}
 function grass(x,y,z,h,bloom=false){
 range(4,i=>{let a=rand(0,TAU),d=h*rand(.24,.8);B([x,y-.025,z],[x+d*S(a),y+h*rand(.46,1.45),z+d*K(a)],h*rand(.064,.13),pick(['#94b535','#adbb39','#6f9c32','#458048']),'p',.046*h)});
 if(bloom){B([x,y,z],[x,y+h,z],h*.033,'#427d4b','c');A('d',pick(['#ffe18c','#fff4c5','#ff8734','#f84d44','#ffffd8']),x,y+h,z,.21*h,.19*h,.18*h)}
 }
 return {palm,tree,shrub,grass}
}
export const glowMap=stamp(128,128,(ctx,w,h)=>{let g=ctx.createRadialGradient(64,64,0,64,64,64);for(const [i,a] of [[0,1],[.11,.72],[.28,.3],[.53,.1],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+a+')');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)});
export function glow(parent,x,y,z,s,col,opacity=.55){
 const sp=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity}));
 parent.add(sp);sp.position.set(x,y,z);sp.scale.setScalar(s);return sp;
}
export function dust(p,n,d,h,tint,scale){
 let pts=[];range(n,i=>{let s=rand(.2,1)*scale,sp=glow(p,0,0,0,6*s,tint,.4),o=m(p,'i',new T.MeshBasicMaterial({color:tint}),0,0,0,.38*s);o.castShadow=false;pts.push([o,sp,rand(-d,d),rand(0,h),rand(-d,d),rand(0,TAU)])});
 return t=>pts.forEach(([o,sp,x,y,z,a])=>{o.position.set(x+.35*S(t+a),y+.23*S(t*.6+a*3),z+.47*K(a-.8*t));sp.position.copy(o.position);sp.material.opacity=.26+.24*S(t*1.7+a)})
}

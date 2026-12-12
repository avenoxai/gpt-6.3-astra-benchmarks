import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
export const V=(x,y,z)=>new T.Vector3(x,y,z), Y=V(0,1,0), PI=Math.PI, tau=2*PI
export function group(p,...v){const g=new T.Group(); if(p)p.add(g);if(v.length)g.position.set(...v);return g}
let seed=6787
export function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
export const mat=(color,roughness=.52,metalness=.22,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,...extra})
export function texture(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h; fn(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const soft=texture(128,128,(c,w,h)=>{let a=c.createRadialGradient(64,64,0,64,64,64);for(let [x,b] of [[0,1],[.5,.54],[1,0]])a.addColorStop(x,'rgba(255,255,255,'+b+')');c.fillStyle=a;c.fillRect(0,0,w,h)})
const shade=new T.MeshBasicMaterial({color:0x080f1a,map:soft,transparent:true,opacity:.83,depthWrite:false})
const ref=new Map()
export function obj(p,g,m,x=0,y=0,z=0){
 if(typeof m!=='object'){if(!ref.has(m))ref.set(m,mat(m));m=ref.get(m)}
 let b=new T.Mesh(g,m);p.add(b);b.position.set(x,y,z)
 b.castShadow=!m.transparent;b.receiveShadow=!m.transparent
 return b
}
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,24,16),plane=new T.PlaneGeometry()
export function box(p,m,x,y,z,w,h,d){let a=obj(p,cube,m,x,y,z);a.scale.set(w,h,d);return a}
export function oval(p,m,x,y,z,w,h,d){let a=obj(p,ball,m,x,y,z);a.scale.set(w,h,d);return a}
export function decal(p,m,x,y,z,w,h){let a=obj(p,plane,m,x,y,z);a.scale.set(w,h,1);a.castShadow=false;return a}
export function shadow(p,x,z,w,d,y=.028){let a=decal(p,shade,x,y,z,w,d);a.rotation.x=-PI/2;return a}
const cylinders={}
export function cyl(p,m,x,y,z,r,h,n=12){let a=obj(p,cylinders[n]??=new T.CylinderGeometry(1,1,1,n),m,x,y,z);a.scale.set(r,h,r);return a}
export function rod(p,m,a,b,r,n=8){a=V(...a);b=V(...b);let v=b.clone().sub(a),c=cyl(p,m,...a.lerp(b,.5).toArray(),r,v.length(),n);c.quaternion.setFromUnitVectors(Y,v.normalize());return c}
export function tube(p,m,pts,r,closed=false,n=6){
 let curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)),closed)
 return obj(p,new T.TubeGeometry(curve,Math.max(12,pts.length*2),r,n,closed),m)
}
export function geom(v,ix,uv){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv||new Float32Array(v.length/3*2),2))
 if(ix)g.setIndex(ix);g.computeVertexNormals();return g
}
export function patch(p,m,...pts){
 let ix=[];for(let i=1;i<pts.length-1;i++)ix.push(0,i,i+1)
 return obj(p,geom(pts.flat(),ix),m)
}
// Stations run from nose to tail. A rounded rectangle exponent gives the underside its chine.
export function loft(p,m,stations,n=40){
 let v=[],ix=[],uv=[]
 for(let i=0;i<stations.length;i++){
 let [z,w,h,y=0,e=1,x=0]=stations[i],shape=u=>Math.sign(u)*Math.pow(Math.abs(u),e)
 for(let j=0;j<n;j++){
 let a=j*tau/n;v.push(x+w*shape(Math.cos(a)),y+h*shape(Math.sin(a)),z);uv.push(i/(stations.length-1),j/n)
 if(i){let a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}
 }}
 return obj(p,geom(v,ix,uv),m)
}
export function seal(p,m,z,w,h,y,e=1,x=0){loft(p,m,[[z,w,h,y,e,x],[z,.0001,.0001,y,e,x]])}
export function band(p,m,s,r=.012){
 let [z,w,h,y=0,e=1,x=0]=s,pts=[]
 for(let j=0;j<40;j++){let a=j*tau/40,q=u=>Math.sign(u)*Math.pow(Math.abs(u),e)
 pts.push([x+w*q(Math.cos(a)),y+h*q(Math.sin(a)),z])}
 return tube(p,m,pts,r,true)
}
export function label(str,color='#fff',font='bold 154px Arial',stroke=false){
 let map=texture(512,192,c=>{c.font=font;c.textBaseline='middle';c.textAlign='center';c.fillStyle=color;c.strokeStyle=color;c.lineWidth=5;stroke?c.strokeText(str,256,106,495):c.fillText(str,256,106,495)})
 return mat(0xffffff,.55,.13,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
}
// Batch solid parts by finish. Static local coordinates keep the flight path independent of geometry.
export function bake(p){
 p.updateWorldMatrix(true,true);let inv=p.matrixWorld.clone().invert(),batches=new Map()
 p.traverse(a=>{if(!a.isMesh)return
 let m=a.material,k=(!m.map&&!m.transparent&&!m.emissive?.getHex())?m.type+','+m.roughness+','+m.metalness+','+m.side:m
 if(!batches.has(k))batches.set(k,[])
 let g=a.geometry.index?a.geometry.clone():a.geometry.clone()
 if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
 if(typeof k==='string'){
 let c=new Float32Array(g.attributes.position.count*3)
 for(let i=0;i<c.length;i+=3)m.color.toArray(c,i)
 g.setAttribute('color',new T.BufferAttribute(c,3))}
 g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,a.matrixWorld))
 batches.get(k).push({g,m})
 })
 p.clear()
 for(let [key,b] of batches){
 let g=mergeGeometries(b.map(i=>i.g)),m=b[0].m
 if(typeof key==='string'){m=m.clone();m.color.set(0xffffff);m.vertexColors=true}
 obj(p,g,m)
 }
 return p
}

// Repeating panel skins. Project in the baked object's own tangent planes, including its bevels.
export function patina(model,size,scale){
 const tex=texture(1024,1024,(c,w,h)=>{
 c.fillStyle='#fcfcfc';c.fillRect(0,0,w,h)
 for(let i=0;i<4;i++){
 let y=256*i,x=0
 while(x<1024){
 let d=[192,256,384,448][Math.floor(rand()*4)]
 c.fillStyle='rgba(25,25,25,'+(rand()*.082)+')'
 c.fillRect(x,y,d,256)
 c.strokeStyle='#acacac';c.lineWidth=1.39;c.strokeRect(x,y,d,256)
 for(let s of [6,250])for(let j=6;j<d;j+=16){
 c.fillStyle='#888';c.fillRect(x+j,y+s,2.45,2.45)
 c.fillStyle='#fff';c.fillRect(x+j,y+s+2,2.45,1)}
 if(rand()>.55){
 c.beginPath();c.roundRect(x+34,y+64,94,125,12);c.stroke()
 for(let j=0;j<5;j++)c.fillRect(x+54+j*8,y+68,4,4)}
 x+=d
 }}
 for(let i=0;i<9700;i++){
 let x=rand()*w,y=rand()*h
 c.fillStyle='rgba(22,22,20,'+(.023*rand())+')'
 c.fillRect(x,y,rand()*56,rand()*9)}
 let im=c.getImageData(0,0,w,h)
 for(let i=0;i<im.data.length;i+=4){
 let n=rand()*16-7
 for(let j=0;j<3;j++)im.data[i+j]+=n}
 c.putImageData(im,0,0)
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 model.traverse(m=>{
 if(!m.isMesh||m.material.map||!m.material.vertexColors||m.material.metalness>.73)return
 let g=m.geometry,a=g.attributes.position,n=g.attributes.normal
 const uv=g.attributes.uv
 for(let i=0;i<a.count;i++){
 let x=a.getX(i),y=a.getY(i),z=a.getZ(i)
 uv.setXY(i,(z+.27*x)/size,(x*.742+y*.907)/size)
 }
 m.material.map=tex;m.material.bumpMap=tex;m.material.bumpScale=scale
 })
}

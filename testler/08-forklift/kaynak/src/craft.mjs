import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
export {T}
let seed=7527
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rng=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)]
export const V=(...v)=>new T.Vector3(...v),pi=Math.PI
export const M={},A={}
let materials=new Map(),geos=new Map()
export const mat=(color,roughness=.62,metalness=0,props={})=>new T.MeshStandardMaterial({color,roughness,metalness,...props})
export const basic=(color,props={})=>new T.MeshBasicMaterial({color,...props})
export function set(g,x,y,z){g.position.set(x,y,z);return g}
export function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);return set(g,x,y,z)}
export function mesh(p,geo,m,x=0,y=0,z=0){
 if(!m.isMaterial){if(!materials.has(m))materials.set(m,mat(m));m=materials.get(m)}
 let o=new T.Mesh(geo,m)
 o.castShadow=o.receiveShadow=!m.isMeshBasicMaterial&&!m.transparent
 p.add(o);return set(o,x,y,z)
}
const cube=new T.BoxGeometry(),sheet=new T.PlaneGeometry()
export function box(p,m,x,y,z,w,h,d,bevel=0){
 let key=[w,h,d,bevel].join()
 if(bevel&&!geos.has(key))geos.set(key,new RoundedBoxGeometry(w,h,d,bevel>.02?3:1,bevel))
 let b=mesh(p,bevel?geos.get(key):cube,m,x,y,z)
 if(!bevel)b.scale.set(w,h,d)
 return b
}
export function plane(p,m,x,y,z,w,h,ry=0,rx=0){
 const o=mesh(p,sheet,m,x,y,z);o.rotation.order='YXZ';o.rotation.set(rx,ry,0);o.scale.set(w,h,1);o.castShadow=false;return o
}
export function cy(p,m,x,y,z,r,h,axis='y',n=16){
 let key='c'+n
 if(!geos.has(key))geos.set(key,new T.CylinderGeometry(1,1,1,n))
 let o=mesh(p,geos.get(key),m,x,y,z);o.scale.set(r,h,r)
 if(axis==='x')o.rotation.z=pi/2
 if(axis==='z')o.rotation.x=pi/2
 return o
}
export function tor(p,m,x,y,z,r,t,axis='y',n=48){
 let o=mesh(p,new T.TorusGeometry(r,t,10,n),m,x,y,z)
 if(axis==='x')o.rotation.y=pi/2
 if(axis==='y')o.rotation.x=pi/2
 return o
}
export function rod(p,m,a,b,r,n=10){
 const va=V(...a),vb=V(...b),l=vb.clone().sub(va)
 let o=cy(p,m,...va.lerp(vb,.5).toArray(),r,l.length(),'y',n)
 o.quaternion.setFromUnitVectors(V(0,1,0),l.normalize());return o
}
export function hose(p,m,pts,r,n=30){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),n,r,8,false),m)
}
// Collapse rigid sets by geometry, sharing instance colours across plain paint.
const flat=mat(0xffffff)
export function batch(g,cast=true) {
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),sets=new Map()
 g.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,k=m.isMeshStandardMaterial&&!m.map&&!m.bumpMap&&!m.normalMap&&!m.transparent&&!m.metalness&&!m.emissive.getHex()&&m.roughness===.62?flat:m
  const key=o.geometry.id+'-'+k.id
  if(!sets.has(key))sets.set(key,{k,geo:o.geometry,parts:[]})
  sets.get(key).parts.push(o)
 })
 g.clear()
 for(let {k,geo,parts} of sets.values()){
  const o=new T.InstancedMesh(geo,k,parts.length)
  parts.forEach((p,i)=>{
   o.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,p.matrixWorld))
   if(k===flat)o.setColorAt(i,p.material.color)
  })
  o.castShadow=cast&&parts[0].castShadow;o.receiveShadow=parts[0].receiveShadow
  g.add(o)
 }
 return g
}
export function canvas(w,h,draw,data=false){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c)
 if(!data)t.colorSpace=T.SRGBColorSpace
 t.anisotropy=6;return t
}
export function sign(txt,bg='#e9e7d9',ink='#151919',ratio=3,size=.77){
 const tx=canvas(512,Math.round(512/ratio),(c,w,h)=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='900 '+Math.round(h*size)+'px Arial'
  c.fillText(txt,w/2,h*.54,w*.91)
 })
 return mat(0xffffff,.58,0,{map:tx})
}
export function code(c,x,y,w,h){
 c.fillStyle='#191816'
 for(let i=0;i<w-2;){let a=rng(.8,w/45+1);c.fillRect(x+i,y,a,h);i+=a+rng(.6,w/50+1)}
}
export function tag(c,x,y,w,h,id){
 c.save();c.translate(x,y);c.scale(w/260,h/185)
 c.fillStyle='#f8f7ee';c.fillRect(0,0,260,185)
 c.fillStyle='#24262a';c.font='bold 27px Arial';c.fillText('NORD   /   '+id,12,34)
 c.fillRect(12,43,236,3);c.font='bold 13px monospace';c.fillText('INBOUND    04    1228-38',12,62)
 code(c,12,74,232,45)
 c.fillText('SSCC  00 438 9926 8102 004',12,136)
 c.font='bold 23px monospace';c.fillText('TR   34    PLT  008',12,169)
 c.restore()
}
function noise(c,w,h,level){
 let im=c.getImageData(0,0,w,h),d=im.data
 for(let i=0;i<d.length;i+=4){
  let v=rng(-level,level)
  d[i]+=v;d[i+1]+=v;d[i+2]+=v
 }
 c.putImageData(im,0,0)
}
function carton(c,x,y,w,h,base,hero){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 c.fillStyle=base;c.fillRect(x,y,w,h)
 let grad=c.createLinearGradient(x,y,x+w,y)
 for(const [v,col] of [[0,'#29170399'],[.018,'#200c0125'],[.04,'#ffffff0a'],[.93,'#29150209'],[.97,'#ffffff22'],[1,'#231602aa']])grad.addColorStop(v,col)
 c.fillStyle=grad;c.fillRect(x,y,w,h)
 c.fillStyle='#41220216';for(let i=1;i<w;i+=hero?4:2)c.fillRect(x+i,y,.8,h)
 c.strokeStyle='#14090277';c.lineWidth=hero?6:2;c.strokeRect(x,y,w,h)
 for(let j=0;j<11;j++){
   c.beginPath();c.moveTo(x+rng(0,w),y+rng(0,h));c.lineTo(x+w,y+rng(.2,.9)*h)
   c.strokeStyle='#4e27050a';c.lineWidth=rng(1,3);c.stroke()
 }
 c.fillStyle='#f6db983e';c.fillRect(x+w*.406,y,w*.15,h*.21)
 c.fillStyle='#3a271be0'
 c.font='bold '+Math.floor(h*.12)+'px Arial'
 c.fillText('↑↑  ◇',x+w*.072,y+h*.84,w*.25)
 c.fillRect(x+w*.072,y+h*.867,w*.23,h*.011)
 if(hero||rand()<.43)tag(c,x+.57*w,y+.33*h,w*.355,h*.34,pick(['44B','2C','41B','2C']))
 if(hero){
  c.font='bold 31px Arial';c.fillStyle='#473522';c.fillText('nordform',26,76)
  c.font='bold 14px monospace';c.fillText('F 34 / PACK 6',26,102)
  code(c,310,302,147,43)
  c.fillStyle='#49372acc';c.fillText('044 / 08    15 kg',311,362)
 }
 c.restore()
}
export function stackMat(i){
 const tx=canvas(512,512,(c,w,h)=>{
  const colors=['#b59169','#ad8456','#d2b992','#c39461','#bdb6a5','#e6e1d0','#d7cdad','#937450','#d9a371','#a89b82','#a69d7e','#65777a']
  const base=colors[i%12]
  let rows=i===5?1:2+i%5,cols=i===8?1:2+i%3
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
   const a=k*w/cols,b=j*h/rows
   carton(c,a,b,w/cols+.5,h/rows+.5,base)
   c.fillStyle='rgba(40,25,11,'+rng(0,.21)+')';c.fillRect(a,b,w/cols,h/rows)
  }
  for(let j=0;j<135;j++){
   let y=rng(0,512);c.strokeStyle='rgba(237,244,247,'+rng(.02,.23)+')';c.lineWidth=rng(.4,2.2)
   c.beginPath();c.moveTo(0,y);c.lineTo(512,y+rng(-8,8));c.stroke()
  }
  if(i%3===0){c.fillStyle='#173436be';c.fillRect(82,0,7,h);c.fillRect(421,0,7,h)}
  tag(c,80+i*8,130,100,74,'C0'+i)
  let g=c.createLinearGradient(0,0,0,512)
  for(let [y,a] of [[0,.52],[.24,.07],[.48,0],[.9,.04],[1,.59]])g.addColorStop(y,'rgba(23,16,8,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,512,512)
  noise(c,w,h,10)
 })
 return mat(0xf5f1ec,.56,.035,{map:tx,bumpMap:tx,bumpScale:.003})
}
export async function assets(scene){
 const read=async name=>new T.TextureLoader().loadAsync(window.file[name])
 let [diff,norm,rough,wood,hdr]=await Promise.all(['diff','nor_gl','rough'].map(x=>read('concrete_floor_'+x+'_2k.jpg')).concat([read('rough_wood_diff_1k.jpg'),new HDRLoader().loadAsync(window.file['hangar_interior_1k.hdr'])]))
 hdr.mapping=T.EquirectangularReflectionMapping;scene.environment=hdr;scene.environmentIntensity=.49;scene.environmentRotation.y=1.35
 for(let t of [diff,norm,rough,wood]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8}
 wood.colorSpace=diff.colorSpace=T.SRGBColorSpace
 wood.repeat.set(.76,.22)
 Object.assign(A,{wood,diff,norm,rough})
 const scratches=canvas(1024,1024,(c,w,h)=>{
   c.fillStyle='#f5f3f0';c.fillRect(0,0,w,h)
   for(let i=0;i<5500;i++){
     let x=rand()*w,y=rand()*h,l=10*rand()**4
     c.strokeStyle='rgba(48,43,38,'+rng(.08,.68)+')';c.lineWidth=rng(.6,3.8)
     c.beginPath();c.moveTo(x,y);c.lineTo(x+l*4,y+rng(-l,l));c.stroke()
   }
   noise(c,w,h,11)
 })
 const paint=(color,r=.37,m=.31)=>mat(color,r,m,{map:scratches,bumpMap:scratches,bumpScale:.00064})
 Object.assign(M,{paint,black:paint(0x181d20,.49,.32),grey:paint(0x363e41,.4,.69),steel:paint(0x687073,.34,.78),yellow:paint(0xe99415,.31,.34),red:paint(0xca3d16),chrome:mat(0xc1ccce,.16,.93),rubber:paint(0x202121,.8,0),wood:mat(0xffefdc,.83,0,{map:wood,bumpMap:wood,bumpScale:.006}),oak:mat(0xcda87e,.78,0,{map:wood,bumpMap:wood,bumpScale:.006}),label:mat(0xffffff,.48,0,{map:canvas(512,370,(c)=>tag(c,0,0,512,370,'B-07'))}),cartons:['#ba8957','#b88554','#c79764','#cb9969','#ac804f'].map(base=>{
  const map=canvas(512,384,(c,w,h)=>{carton(c,0,0,w,h,base,true);noise(c,w,h,12)})
  return mat(0xffffff,.68,0,{map,bumpMap:map,bumpScale:.001})
 })})
 const sm=canvas(128,128,c=>{
  let gr=c.createRadialGradient(64,64,1,64,64,64);gr.addColorStop(0,'#151009ff');gr.addColorStop(.5,'#130e09a0');gr.addColorStop(1,'#120e0700');c.fillStyle=gr;c.fillRect(0,0,128,128)
 })
 M.ao=[.26,.5,.82].map(opacity=>basic(0x382e22,{map:sm,transparent:true,opacity,depthWrite:false,fog:true}))
}
export function shade(p,x,y,z,w,d,i=1){
 let o=plane(p,M.ao[i],x,y,z,w,d,0,-pi/2);o.renderOrder=1;return o
}

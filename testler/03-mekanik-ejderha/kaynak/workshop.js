// Parts use +Z as the longitudinal axis, +Y as the dorsal axis.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const {PI,sin,cos,pow,sqrt,max,min,abs,exp}=Math, TAU=PI*2;
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const vec=a=>a.isVector3?a.clone():v(...a);
export const mix=(a,b,t)=>a+(b-a)*t, sat=x=>min(1,max(x,0));
export function ramp(l,h,x){let u=sat((x-l)/(h-l));return u*u*(3-2*u)}
export const bell=(t,c,w)=>exp(-(((t-c)/w)**2));
export const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
let seed=47463;
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const point=(g,a)=>g.localToWorld(vec(a));
export function place(p,o,a){p.add(o);o.position.copy(vec(a));return o}
export function group(p,a=[0,0,0]){return place(p,new T.Group(),a)}
export function metal(c,m,r){return new T.MeshStandardMaterial({color:c,metalness:m,roughness:r})}
export const black=metal(0x10161d,.63,.33), iron=metal(0x304554,.86,.29), steel=metal(0x91a3af,.87,.23),
  gold=metal(0xe79739,.84,.265), trim=metal(0xffcd73,.79,.22), bronze=metal(0x854025,.8,.36),
  pearl=metal(0xf1e5c7,.35,.265), bone=metal(0xfff1d6,.49,.23), lacquer=metal(0x80151b,.48,.25),
  jade=metal(0x15525a,.78,.23);
export const hot=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)});
export const light=hot(.17,3.5,3.3),amber=hot(4.7,1.3,.11),sun=hot(8,4,1),ink=hot(.003,.008,.012);
export function mesh(p,geo,m,a=[0,0,0]){
  let o=place(p,new T.Mesh(geo,m),a);o.castShadow=o.receiveShadow=!!m.isMeshStandardMaterial;return o
}
const one=new T.SphereGeometry(1,24,16),block=new T.BoxGeometry(),pin=new T.CylinderGeometry(1,1,1,12);
export const oval=(p,m,a,x,y=x,z=x)=>{const o=mesh(p,one,m,a);o.scale.set(x,y,z);return o};
export function cube(p,m,a,x,y,z){const o=mesh(p,block,m,a);o.scale.set(x,y,z);return o}
const Y=v(0,1),Z=v(0,0,1),X=v(1);
export function align(o,from,to,axis=Y){
  const a=vec(from),b=vec(to),d=b.clone().sub(a),l=d.length();
  o.position.lerpVectors(a,b,.5);if(l>.00001)o.quaternion.setFromUnitVectors(axis,d.normalize());
  o.scale.y=l;return o
}
export function rod(p,m,a,b,r,R=r,n=12){
  const obj=mesh(p,(r===R&&n===12)?pin:new T.CylinderGeometry(R/r,1,1,n),m);
  obj.scale.set(r,1,r);return align(obj,a,b)
}
export const disc=(p,m,a,r,d,n=48)=>{let o=mesh(p,new T.CylinderGeometry(r,r,d,n),m,a);o.rotation.x=PI/2;return o};
export const ring=(p,m,a,r,d,n=64,arc=TAU)=>mesh(p,new T.TorusGeometry(r,d,8,n,arc),m,a);
export function cable(p,m,pts,r,n=16){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)),n,r,8,false),m)
}
// Ridged curved blades with a lozenge or elliptical cross section.
export function tusk(p,m,pts,radii,aspect=1,sides=9,axis=X){
  let path=new T.CatmullRomCurve3(pts.map(vec)),steps=(pts.length-1)*4,vs=[],ix=[];
  for(let i=0;i<=steps;i++){
    let t=i/steps,P=path.getPoint(t),D=path.getTangent(t),A=axis.clone().cross(D).normalize(),B=D.clone().cross(A).normalize();
    let k=t*(radii.length-1),j=min(radii.length-2,Math.floor(k)),r=max(.0001,mix(radii[j],radii[j+1],k-j));
    for(let s=0;s<sides;s++){
      let a=s/sides*TAU,u=P.clone().addScaledVector(B,r*cos(a)).addScaledVector(A,r*aspect*sin(a));
      vs.push(...u.toArray());let h=i*sides+s,e=i*sides+(s+1)%sides;
      if(i)ix.push(h-sides,h,e-sides,e-sides,h,e)
    }
  }
  return mesh(p,surface(vs,ix),m)
}
export function surface(vs,ix,uv=null){
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(ix);
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
// An armoured shell loft, stations [z, half beam, bottom, ridge, shoulder].
export function shell(p,m,stations,bevel=.025){
  let vs=[],ix=[],N=10;
  stations.forEach(([z,w,b,t,c=(t+b)*.5],i)=>{
    let f=min(bevel,w*.2,(t-b)*.18);
    [[0,t],[w*.68,t-(t-c)*.23],[w,c+f],[w,c-f],[w*.77,b+f],[0,b],[-w*.77,b+f],[-w,c-f],[-w,c+f],[-w*.68,t-(t-c)*.23]].forEach(([x,y],j)=>{
      vs.push(x,y,z);let a=i*N+j,h=i*N+(j+1)%N;if(i)ix.push(a-N,a,h-N,h-N,a,h)
    })
  });
  let end=(stations.length-1)*N;
  for(let i=1;i<N-1;i++)ix.push(0,i,i+1,end,end+i+1,end+i);
  let g=surface(vs,ix).toNonIndexed();g.computeVertexNormals();return mesh(p,g,m)
}
export function panel(p,m,points,z,depth,b=.01){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));shape.closePath();
  return mesh(p,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:b>0,bevelSegments:2,bevelThickness:b,bevelSize:b,curveSegments:8}),m,[0,0,z])
}
export function gear(p,m,a,r,teeth,d,inner=.68){
  let sh=new T.Shape();
  for(let i=0;i<teeth;i++)for(let [u,f] of [[0,.915],[.2,.915],[.295,1],[.67,1],[.765,.915]]){
    let t=(i+u)*TAU/teeth;sh[i===0&&u===0?'moveTo':'lineTo'](r*f*cos(t),r*f*sin(t))
  }
  sh.closePath();let hole=new T.Path();hole.absarc(0,0,r*inner,0,TAU,true);sh.holes.push(hole);
  let obj=group(p,a),b=min(.0035,r*.007);
  mesh(obj,new T.ExtrudeGeometry(sh,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:36}),m);
  return obj
}
export function dial(p,m,z,r,n,w,l,skip=5){
  for(let i=0;i<n;i++){
    const a=TAU*i/n,f=(i%skip===0?1:.53),d=r-l*f/2;
    cube(p,m,[d*cos(a),d*sin(a),z],l*f,w*(f===1?1.6:1),w*.7).rotation.z=a
  }
}
export function rivets(p,r,z,size,n,m=trim,offset=0){
  for(let j=0;j<n;j++){
    const a=offset+j*TAU/n,x=r*cos(a),y=r*sin(a);
    disc(p,black,[x,y,z],size*1.28,size*.4,12);
    disc(p,m,[x,y,z+size*.3],size,size*.65,6).rotation.y=a;
    if(size>.011)cube(p,black,[x,y,z+size*.64],size*1.3,size*.2,size*.07).rotation.z=a+.7
  }
}
// Batch rigid children only, leaving all articulation pivots live.
export function fuse(p){
  let by=new Map();
  for(let o of p.children.slice()){
    if(!o.isMesh||o.material.isShaderMaterial||o.material.transparent)continue;
    if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o)
  }
  for(let [m,objects] of by){
    if(objects.length<2)continue;
    let geos=objects.map(o=>{
      o.updateMatrix();let g=o.geometry.clone().applyMatrix4(o.matrix);g.deleteAttribute('uv');
      if(!g.index)g.setIndex(series(g.attributes.position.count,i=>i));
      p.remove(o);return g
    });
    mesh(p,mergeGeometries(geos),m)
  }
  return p
}
export const face=(p,a,normal)=>{let g=group(p,a);g.quaternion.setFromUnitVectors(Z,vec(normal).normalize());return g};
export function hub(p,rad,detail=false){
  const h=group(p);h.scale.setScalar(rad);
  disc(h,black,[0,0,0],1,.31);disc(h,bronze,[0,0,.15],.94,.10);
  ring(h,trim,[0,0,.21],.91,.037);disc(h,iron,[0,0,.21],.81,.075);
  ring(h,gold,[0,0,.24],.66,.032);disc(h,black,[0,0,.28],.58,.055);
  ring(h,light,[0,0,.30],.495,.022);disc(h,gold,[0,0,.325],.38,.14,10);
  disc(h,jade,[0,0,.405],.28,.06,12);disc(h,trim,[0,0,.46],.11,.085,6);
  rivets(h,.775,.25,.049,detail?12:6);
  if(detail){dial(h,trim,.308,.636,48,.015,.073);ring(h,bronze,[0,0,.43],.21,.025)}
  return fuse(h)
}
export function strut(p,a,b,r,m=pearl){
  let g=group(p),d=vec(b).sub(vec(a)).normalize(),pos=f=>vec(a).lerp(vec(b),f);
  rod(g,iron,a,b,r*.63,r*.55,16);
  for(let [s,e,u,U,M] of [[.08,.135,1,1,gold],[.14,.6,.97,.78,m],[.6,.68,.8,.73,bronze],[.67,.7,.79,.79,trim],[.7,.92,.52,.52,steel],[.89,.95,.69,.7,gold]])
    rod(g,M,pos(s),pos(e),r*u,r*U,12);
  let side=d.clone().cross(X).normalize().multiplyScalar(r*.65);
  for(let s of [-1,1])rod(g,gold,pos(.06).addScaledVector(side,s),pos(.91).addScaledVector(side,s),r*.095);
  return fuse(g)
}

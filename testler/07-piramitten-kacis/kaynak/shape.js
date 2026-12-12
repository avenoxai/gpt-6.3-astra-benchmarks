import {T,scene,mat,PI,TAU,vec,rr,sin,cos} from './engine.js'
export const stone=0xb89067, tile=0xe7bf82, ivory=0xffdf9c, dark=0x292b36,lapis=0x174559,verd=0x1a8588,brass=0xb66b23,gold=0xffb639,fire=0xffac37,cyan=0x50ffed,coal=0x171526,red=0xb5291e
export function group(parent=scene,x=0,y=0,z=0){let o=new T.Group;parent.add(o);o.position.set(x,y,z);return o}
export function mesh(par,geo,c,x=0,y=0,z=0,k=0){
 let m=new T.Mesh(geo,mat);par.add(m);m.position.set(x,y,z);
 let a=new Float32Array(geo.attributes.position.count*4);for(let i=0;i<a.length;i+=4){a[i]=(c>>16)/255;a[i+1]=((c>>8)&255)/255;a[i+2]=(c&255)/255;a[i+3]=k}
 geo.setAttribute('tint',new T.BufferAttribute(a,4));return m
}
export function triangles(par,ar,c,k=0,x=0,y=0,z=0){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ar,3));g.computeVertexNormals();return mesh(par,g,c,x,y,z,k)
}
export function bake(o){
 o.updateWorldMatrix(true,true);let inv=o.matrixWorld.clone().invert(),mats=[],len=0;
 o.traverse(m=>{if(m.isMesh){mats.push(m);len+=m.geometry.index?.count??m.geometry.attributes.position.count}})
 let pos=new Float32Array(len*3),ns=new Float32Array(len*3),color=new Float32Array(len*4),l=0,p=vec(),n=vec()
 for(let m of mats){let g=m.geometry,a=g.attributes,idx=g.index?.array,mat4=inv.clone().multiply(m.matrixWorld),mat3=new T.Matrix3().getNormalMatrix(mat4)
 let count=idx?.length??a.position.count;
 for(let i=0;i<count;i++){
 let j=idx?idx[i]:i;
 p.fromBufferAttribute(a.position,j).applyMatrix4(mat4).toArray(pos,l*3);n.fromBufferAttribute(a.normal,j).applyMatrix3(mat3).normalize().toArray(ns,l*3)
 for(let q=0;q<4;q++)color[l*4+q]=a.tint.array[j*4+q]
 l++}}
 o.clear();let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(ns,3));g.setAttribute('tint',new T.BufferAttribute(color,4));o.add(new T.Mesh(g,mat));return o
}
export function box(par,x,y,z,w,h,d,c,e=0,k=0){
 if(!e)return mesh(par,new T.BoxGeometry(w,h,d),c,x,y,z,k)
 let a=w*.5,b=h*.5,f=d*.5;e=Math.min(a*.91,b*.91,f*.91,e)
 let l=a-e,m=b-e,n=f-e,ar=[]
 function quad(A,B,C,D){ar.push(...A,...B,...C,...C,...D,...A)}
 for(let i of [-1,1]){
 quad([i*a,-m,-n],[i*a,m,-n],[i*a,m,n],[i*a,-m,n])
 quad([-l,i*b,-n],[l,i*b,-n],[l,i*b,n],[-l,i*b,n])
 quad([-l,-m,i*f],[l,-m,i*f],[l,m,i*f],[-l,m,i*f])
 for(let j of [-1,1]){
 quad([i*a,j*m,-n],[i*l,j*b,-n],[i*l,j*b,n],[i*a,j*m,n])
 quad([i*a,-m,j*n],[i*l,-m,j*f],[i*l,m,j*f],[i*a,m,j*n])
 quad([-l,i*b,j*n],[-l,i*m,j*f],[l,i*m,j*f],[l,i*b,j*n])
 for(let k of [-1,1])ar.push(i*a,j*m,k*n,i*l,j*b,k*n,i*l,j*m,k*f)
 }}
 return triangles(par,ar,c,k,x,y,z)
}
export function cyl(p,x,y,z,r,h,c,k=0,N=16,rb=r){return mesh(p,new T.CylinderGeometry(r,rb,h,N),c,x,y,z,k)}
export function ball(p,x,y,z,a,b,d,c,k=0,N=16){let m=mesh(p,new T.SphereGeometry(1,N,Math.max(5,Math.floor(N*.66))),c,x,y,z,k);m.scale.set(a,b,d);return m}
export function ring(p,x,y,z,r,d,c,k=1,N=40){return mesh(p,new T.TorusGeometry(r,d,6,N),c,x,y,z,k)}
export function face(p,x,y,z,r,h,c,k=0,N=24){let o=cyl(p,x,y,z,r,h,c,k,N);o.rotation.x=PI/2;return o}
export function bar(p,a,b,r,c,k=0,r2=r,N=10){
 let v=vec(...b).sub(vec(...a)),m=cyl(p,0,0,0,r2,v.length(),c,k,N,r);m.position.set(...a).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(vec(0,1,0),v.normalize());return m
}
export function spin(parent,n,action,offset=0){for(let i=0;i<n;i++){let g=group(parent);g.rotation.z=i/n*TAU+offset;action(g,i)}}
export function loft(p,c,k,rows,N=16){
 let ar=[],ind=[],g=new T.BufferGeometry()
 for(let i=0;i<rows.length;i++){
 let [y,w,d,z=0,x=0]=rows[i]
 for(let j=0;j<N;j++){let a=j*TAU/N;ar.push(x+w*sin(a),y,z+d*cos(a))
 let q=i*N+j,t=i*N+(j+1)%N;if(i)ind.push(q-N,t-N,q,q,t-N,t)}
 }
 for(let j=2,l=ar.length/3-N;j<N;j++)ind.push(0,j,j-1,l,l+j-1,l+j)
 g.setAttribute('position',new T.Float32BufferAttribute(ar,3));g.setIndex(ind);g.computeVertexNormals();return mesh(p,g,c,0,0,0,k)
}
export function seal(p,x,y,z,r,lit=true){
 let g=group(p,x,y,z);g.scale.setScalar(r)
 face(g,0,0,0,1,.14,brass,1,36);face(g,0,0,.07,.926,.06,lapis,0,36)
 ring(g,0,0,.12,.923,.037,gold);ring(g,0,0,.119,.6,.024,gold)
 spin(g,16,(o,i)=>{box(o,0,.745,.125,i%2?.06:.11,i%2?.15:.29,.062,i%2?gold:ivory,.012,1);if(i%2===0)box(o,0,.425,.14,.092,.17,.07,gold,.015,1).rotation.z=PI/4})
 face(g,0,0,.145,.335,.08,lit?fire:brass,lit?3:1);ring(g,0,0,.18,.332,.045,gold);ball(g,0,0,.21,.218,.218,.075,lit?0xffe17f:verd,lit?3:1)
 return g
}

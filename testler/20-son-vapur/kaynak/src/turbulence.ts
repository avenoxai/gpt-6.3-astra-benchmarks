import * as T from 'three'
import {random,clip} from './route'

let field:T.DataTexture|undefined
// Seamless gradient noise. The high frequencies occupy separate channels and mip-filter away in the distance.
export function turbulence(){
 if(field)return field
 const size=512,r=random(25612)
 const gradients=new Float32Array(256*2)
 for(let i=0;i<256;i++){
  const a=r()*Math.PI*2;gradients[2*i]=Math.cos(a);gradients[2*i+1]=Math.sin(a)
 }
 const table=Uint8Array.from({length:512},()=>Math.floor(r()*256))
 const val=(x:number,y:number,dx:number,dy:number)=>{
   const index=table[x+table[y]]*2
   return gradients[index]*dx+gradients[index+1]*dy
 }
 function layer(x:number,y:number,k:number,offset:number){
  const m=k-1,a=x*k+offset,b=y*k+offset*2.4
  const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j
  const sx=u*u*u*(u*(u*6-15)+10),sy=v*v*v*(v*(v*6-15)+10)
  return (val(i&m,j&m,u,v)*(1-sx)+val((i+1)&m,j&m,u-1,v)*sx)*(1-sy)
   +(val(i&m,(j+1)&m,u,v-1)*(1-sx)+val((i+1)&m,(j+1)&m,u-1,v-1)*sx)*sy
 }
 const data=new Uint8Array(size*size*4)
 const normalize=(x:number)=>Math.round(255*clip(.5+x*.87))
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=x/size,b=y/size,idx=(x+y*size)*4
  const n0=layer(a,b,4,4.1),n1=layer(a,b,8,5.27),n2=layer(a,b,16,17.3)
  const n3=layer(a,b,32,7.1),n4=layer(a,b,64,8.4),n5=layer(a,b,128,7.6),n6=layer(a,b,256,1.2)
  const base=n0+n1*.59+n2*.36+n3*.21+n4*.12+n5*.07+n6*.034
  data[idx]=normalize(base)
  data[idx+1]=normalize(n1+n2*.68+n3*.42+n4*.25+n5*.13+n6*.065)
  data[idx+2]=normalize((Math.abs(n1)-.17)+(Math.abs(n2)-.17)*.86+(Math.abs(n3)-.17)*.64+(Math.abs(n4)-.17)*.36+(Math.abs(n5)-.17)*.18)
  data[idx+3]=normalize(n3+n4*.6+n5*.33+n6*.16)
 }
 field=new T.DataTexture(data,size,size,T.RGBAFormat)
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.minFilter=T.LinearMipmapLinearFilter;field.magFilter=T.LinearFilter;field.generateMipmaps=true
 field.anisotropy=4;field.needsUpdate=true
 return field
}

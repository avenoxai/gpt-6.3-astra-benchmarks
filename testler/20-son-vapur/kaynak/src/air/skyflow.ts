import * as T from 'three'
import {wind,center} from '../route'

// Two cross-sections of the same wind field as the hull. Linearly sampled in
// world metres. Byte precision is ample here (~0.08 m/s) and needs no extension.
const n=512,start=-320,step=6
export function skyflow(){
 const rgba=new Uint8Array(n*8)
 const middle=Array.from({length:n},(_,i)=>{
  const s=start+i*step
  return .5*(center(s)+center(s,true))
 })
 const field=new T.DataTexture(rgba,n,2,T.RGBAFormat)
 field.magFilter=field.minFilter=T.LinearFilter
 for(let i=0;i<n;i++)for(const row of [0,1]){
  const k=(row*n+i)*4
  rgba[k+2]=Math.round((middle[i]+160)*.83)
  rgba[k+3]=255
 }
 const update=(t:number)=>{
  for(let i=0;i<n;i++)for(const row of [0,1]){
   const k=(row*n+i)*4,s=start+i*step
   const air=wind(middle[i]+(row?12:-12),s,t-.82)
   rgba[k]=Math.round(127.5+air.x*12.75)
   rgba[k+1]=Math.round(127.5+air.z*12.75)
  }
  field.needsUpdate=true
 }
 return {field,update}
}
export const currents=`
 uniform sampler2D strata;
 vec2 medium(vec2 p){
   float u=(-p.y+320.+3.)/(512.*6.);
   vec3 a=textureLod(strata,vec2(u,.25),0.).xyz;
   vec2 b=textureLod(strata,vec2(u,.75),0.).xy;
   float split=a.z*(255./.83)-160.;
   float outer=smoothstep(-12.,12.,p.x-split);
   return mix(a.xy,b,outer)*20.-10.;
 }
 vec4 stream(vec2 p,vec2 v,float t,float scale,float span,float speed){
   float u=fract(t/span);
   vec2 travel=v*span*speed;
   vec2 axis=vec2(1.,.78);
   vec2 next=p-travel*(u-.5);
   vec2 prev=p-travel*(fract(u+.5)-.5);
   vec4 a=texture2D(field,(next*axis)/scale);
   vec4 b=texture2D(field,(prev*axis)/scale+vec2(.38,.13));
   return mix(b,a,.5-.5*cos(6.283185*u));
 }`

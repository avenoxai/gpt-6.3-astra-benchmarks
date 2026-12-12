// Independent quadrature check of finite-resolution deflections. Use the
// real root at closest approach for escaping rays, and substitute t² at
// the square root singularity. This check runs on the CPU only.
import {orbits} from './geo.js'
const bc=Math.sqrt(27), tex=orbits().image.data
function reference(b){
 const escape=b>bc
 let low=0,high=1/3
 for(let j=0;j<65;j++){
   let u=.5*(low+high)
   if(u*u*(1-2*u)>1/(b*b))high=u
   else low=u
 }
 const u=escape?low:.5,n=16384
 let result=0
 for(let j=0;j<n;j++){
  const t=(j+.5)/n
  if(escape){
   const v=u*(1-t*t)
   const poly=(u+v)-2*(u*u+u*v+v*v)
   result+=4*Math.sqrt(u/poly)
  }else{
   const v=t*u
   result-=u/Math.sqrt(1/(b*b)-v*v*(1-2*v))
  }
 }
 return result/n
}
function lookup(b){
 const x=(b<bc?.25*(1-Math.cbrt(1-b/bc)):.25+.75*Math.cbrt((b-bc)/90))*1535
 const i=Math.floor(x),q=x-i
 return (1-q)*tex[i*2+1]+q*tex[i*2+3]
}
const probes=[2,3,4.6,4.95,5,5.1,5.18,5.21,5.3,5.5,6,7.4,8,9.3,11,15.2,18,20,26,30,40]
let worst=0
for(const b of probes){
 const a=lookup(b),r=reference(b),e=Math.abs(a-r)
 if(Math.sign(a)!==Math.sign(r))throw Error('Ray classification error')
 worst=Math.max(e,worst)
 console.log(b.toFixed(3),a.toFixed(7),r.toFixed(7),e.toExponential(3))
}
console.log(probes.length,'rays, max absolute sweep angle error (radians):',worst)
if(worst>.001)process.exitCode=1

// Schwarzschild null rays. M=G=c=1. A row is a light ray followed from
// infinity up to its apsis (escape) or horizon (capture). The outgoing
// branch is the reverse of the incoming branch. Redistribute samples to
// resolve the logarithmic winding extremely close to the critical impact.
import * as THREE from "three";
export function orbits(){
 const N=1536,L=1024, critical=Math.sqrt(27), step=10/(L-1)
 const data=new Float32Array(N*L*2)
 for(let i=0;i<N;i++){
   const z=i/(N-1)
   const b=critical + (z<.25?-critical*Math.pow(1-z*4,3):90*Math.pow((z-.25)/.75,3))
   let u=0,v=1/Math.max(.0001,b), end=0
   for(let j=0;j<L;j++){
     const p=2*(i+j*N)
     data[p]=u
     if(end)continue
     // 4th-order Runge-Kutta for u'' = 3u^2 - u
     const a=u*(3*u-1), k=v+step*.5*a, q=u+step*.5*v
     const c=q*(3*q-1), l=v+step*.5*c, s=u+step*.5*k
     const d=s*(3*s-1), m=v+step*d, r=u+step*l
     const e=r*(3*r-1)
     const un=u+step/6*(v+2*k+2*l+m),vn=v+step/6*(a+2*c+2*d+e)
     if(vn<=0 && b>critical) end=2*(j+v/(v-vn))*step
     if(un>=.5 && b<=critical) end=-(j+(.5-u)/(un-u))*step
     u=Math.min(un,.5);v=vn
   }
   for(let j=0;j<L;j++)data[2*(i+j*N)+1]=end|| (b>critical?20:-10)
 }
 const tex=new THREE.DataTexture(data,N,L,THREE.RGFormat,THREE.FloatType)
 tex.minFilter=tex.magFilter=THREE.LinearFilter
 tex.needsUpdate=true
 return tex
}

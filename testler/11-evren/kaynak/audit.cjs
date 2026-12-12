const c=require('./core.cjs'),assert=require('node:assert/strict');
let radii=c.BODIES.map(o=>o.r),ms=c.moon.length(),es=c.sun.length(),vals=[['Moon/Earth diameter',radii[1]/radii[0],.2727],['Earth-Moon / Earth diameter',ms/(2*c.earthR),28.236],['Sun/Earth diameter',radii[2]/radii[0],109.20],['Sun-Earth / AU',es/c.AU,1.0015],['light seconds',es/299792458,499.76],['horizon diameter / Milky Way diameter',c.H*2/(100000*c.LY),920000]];
for(let [k,v,r] of vals){console.log(k,v);assert(Math.abs(v/r-1)<.001)}
let samples=[],mind=radii.map(()=>Infinity),dt=0,pi=Math.PI;for(let i=0;i<=2400;i++){
 let t=i/60,a=c.path(t);assert(Math.abs(c.timeOf(a.p)-t)<1e-7);let b=samples.at(-1);if(b){assert(a.p>b.p);let speed=180/pi*60*a.ax[0].angleTo(b.ax[0]);dt=Math.max(dt,speed);if(speed>185)console.log('fast',t,speed)}
 mind=mind.map((m,j)=>Math.min(m,a.cam.distanceTo(c.BODIES[j].p)/radii[j]));samples.push(a)
}
for(let i=2400;i>=0;i--){let p=c.path(c.timeOf(samples[i].p));assert(p.cam.distanceTo(samples[i].cam)/p.cam.length()<.00000001)}
assert(Math.min(...mind)>1);console.log('closest camera in radii',mind,'peak deg/s',dt);
for(let i=0;i<10;i++){let o=c.BODIES[i];for(let k of [3.48,1e3,1e5,1e3,3.48]){let a=c.path(c.timeOf(Math.log10(k*o.r)),i);assert(Math.abs(a.cam.distanceTo(o.p)/(k*o.r)-1)<1e-8)}}
console.log('all good');

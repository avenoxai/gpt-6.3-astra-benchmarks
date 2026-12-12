// Riemann zeta on the critical line in the complex plane. Projected at runtime.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const c=createCanvas(2800,2800),ctx=c.getContext('2d')
ctx.fillStyle='#000';ctx.fillRect(0,0,2800,2800)
const N=180,coefs=[]
// Euler accelerated Dirichlet eta series, binomial weights.
let line=[1]
for(let i=0;i<N;i++){
 for(let j=0;j<=i;j++){coefs[j]=(coefs[j]||0)+.5*line[j]}
 line=Array.from({length:i+2},(_,j)=>.5*((line[j-1]||0)+(line[j]||0)))
}
function z(t){
 let re=0,im=0
 for(let n=1;n<=N;n++){
  let a=-t*Math.log(n),k=coefs[n-1]*(n%2?1:-1)/Math.sqrt(n)
  re+=k*Math.cos(a);im+=k*Math.sin(a)
 }
 let d=1-Math.SQRT2*Math.cos(t*Math.LN2),e=Math.SQRT2*Math.sin(t*Math.LN2)
 return [(re*d+im*e)/(d*d+e*e),(im*d-re*e)/(d*d+e*e)]
}
console.log('rho_1',z(14.1347251417347))
ctx.lineWidth=3.3;ctx.globalCompositeOperation='lighter'
for(let s=0;s<12;s++){
 ctx.beginPath();ctx.strokeStyle=['#ffdf9c','#ffd767','#bd653a','#a65736','#aa3e13'][Math.min(4,s)]
 for(let k=0;k<=2000;k++){
  let [x,y]=z(6+s*7+k*0.0035);ctx.lineTo(992+353*x,1400-353*y)
 }
 ctx.stroke()
}
fs.writeFileSync('01-kurgu/tip/trace.png',c.encodeSync('png'))

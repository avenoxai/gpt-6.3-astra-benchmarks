import {artwork,grain} from './surfaces'

export function saloon(i:number){
 return artwork(384,576,(q,w,h,r)=>{
  const shade=['#efa965','#ffe9b2','#db9d62'][i]
  const u=[.59,.29,.75][i]*w
  const top=q.createRadialGradient(u,114,0,u,208,432)
  top.addColorStop(0,'#fff4c9');top.addColorStop(.31,shade);top.addColorStop(1,'#804729')
  q.fillStyle=top;q.fillRect(0,0,w,h)
  // Reflected architrave, pendant, seat backs and a fretted crest rail.
  q.fillStyle='#a26736'
  q.fillRect(0,0,w,33);q.fillRect(u-2,31,4,87)
  q.beginPath();q.moveTo(u-19,98);q.lineTo(u+19,98)
  q.lineTo(u+29,125);q.bezierCurveTo(u+26,136,u-26,136,u-29,125)
  q.closePath();q.fillStyle='#fff0be';q.fill()
  q.beginPath();q.arc(u,126,10,0,Math.PI*2);q.fill()
  q.fillStyle='#ad6639'
  q.fillRect(0,361,w,215)
  for(let x=3;x<w;x+=17){
   q.fillStyle='rgba(65,22,15,.42)';q.fillRect(x,363,3,215)
   q.fillStyle='rgba(255,205,112,.33)';q.fillRect(x+4,367,3,215)
  }
  q.fillStyle='#854622';q.fillRect(0,346,w,22)
  q.fillStyle='#d49961';q.fillRect(0,352,w,3)
  for(let j=0;j<2;j++){
   const x=j*263-77+i*31
   q.save();q.translate(x,422+i*31-j*42);q.rotate(.018*i+.019)
   q.fillStyle='#6f3722';q.beginPath();q.roundRect(0,0,221,250,18);q.fill()
   q.fillStyle='#402627';q.beginPath();q.roundRect(15,14,191,213,12);q.fill()
   for(let a=0;a<7;a++){
    q.fillStyle='#6c3225';q.beginPath();q.roundRect(17+a*26,18,23,198,9);q.fill()
   }
   q.restore()
  }
  for(const side of [-1,1]){
   q.save()
   if(side<0){q.translate(w,0);q.scale(-1,1)}
   const sizes=[[.46,.29],[.18,.29],[.65,.44]][i]
   const spread=sizes[side===1?0:1]*w
   const tie=h*(.61+.17*r())
   const end=(v:number)=>spread*(.42+.62*Math.min(1,Math.abs(v-tie)/(h*.62))**1.18)
   q.beginPath();q.moveTo(0,0)
   for(let y=0;y<=h;y+=2)q.lineTo(end(y),y)
   q.lineTo(0,h);q.closePath();q.fillStyle='#472120';q.fill()
   const count=64
   for(let j=0;j<count;j++){
    const k=(count-j)/count
    q.lineWidth=spread/count+.9
    q.beginPath()
    const phase=18*k+side+Math.PI*i
    for(let y=0;y<=h;y+=2){
     const x=end(y)*k+Math.sin(phase+.005*y)*1.9
     q.lineTo(x,y)
    }
    const intensity=Math.cos(phase*1.83)*.5+.5
    const color=128-35*i*.36+24*intensity
    q.strokeStyle='rgb('+color+','+(43+45*intensity)+','+(31+20*intensity)+')';q.stroke()
   }
   q.fillStyle='#ba7642';q.fillRect(0,tie-8,end(tie)+4,18)
   q.fillStyle='#e5b66d';q.fillRect(0,tie-6,end(tie)+4,2)
   q.fillRect(0,tie+7,end(tie)+4,2)
   q.restore()
  }
  const edge=q.createLinearGradient(0,0,w,0)
  for(const v of [0,.05,.17,.63,.96,1]){
   edge.addColorStop(v,'rgba(19,15,17,'+(.05+.66*(2*Math.abs(v-.5))**15)+')')
  }
  q.fillStyle=edge;q.fillRect(0,0,w,h);grain(q,w,h,r,11)
 },false)
}

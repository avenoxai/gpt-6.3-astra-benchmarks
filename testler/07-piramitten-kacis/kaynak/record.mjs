import * as S from './sim.mjs';
import fs from 'node:fs';
let {F,L,D,J,V}=S,p=S.fresh(),actions=[],last=-1;
let marks=[17.88,31.9,45.8,57.85,71.25,100.7,115.56,145.9,161.25];
for(let i=0;i<4800;i++){
 let {s,x,t,idx}=p;
 let k=F;
 if(t>11.25&&t<14.5||t>19.96&&t<24.38)k=0;
 let goal= s<11?0:s<30.6?-1.56:s<42?1.14:s<56.7?2.22:s<68?-1.07:s<97?0:s<110?-.71:s<122?-1.94:t<24.3?x:s<159.5?3.28:s<168?-.99:s<188?0:t<33?-3.6:t<35.8?4.3:-3;
 if(Math.abs(goal-x-Math.sign(p.vx)*p.vx*p.vx/(s>=189?28:72))>.081)k|=x<goal?D:L;
 if(s>=marks[0]){marks.shift();k|=J}
 if(last!==k){actions.push([i,k]);last=k}
 let prev=p.idx; S.simulate(p,k)
 if(p.idx!==prev||p.fail||i%120===0)console.log(p.t.toFixed(3),p.idx,p.s.toFixed(2),p.x.toFixed(2),p.y.toFixed(2),p.vs.toFixed(2))
 if(p.fail)break;
}
console.log(p.win,p.fail,actions.length)
if(p.win&&!p.fail){fs.writeFileSync('replay.json',JSON.stringify(actions));fs.writeFileSync('events.json',JSON.stringify(p.events))}

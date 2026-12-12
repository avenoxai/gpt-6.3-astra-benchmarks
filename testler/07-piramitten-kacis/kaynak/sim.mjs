// World units are metres. Course distance s points down the negative Z axis.
export const DT=1/120, V=7.6, R=84, pitch=Math.asin(.4), slope=Math.tan(pitch), EXIT=189, TOP=51.5, G=23;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)), mix=(a,b,t)=>a+(b-a)*t;
export function smooth(a,b,x){let f=clamp((x-a)/(b-a));return f*f*(3-2*f)}
export const turn=t=>smooth(11.08,14.62,t), gap=t=>mix(5.8,1.66,smooth(5,28,t))-1.66*smooth(29.19,31.94,t)
export const rising=t=>smooth(19.94,24.84,t);
export const water=t=>mix(-17,12.9,smooth(14.9,20,t))+27.4*rising(t)
export const raft=t=>({x:-1.9+4.9*Math.sin((t-19.62)*.462),s:124.7+18.3*rising(t),h:14.2+27.4*rising(t)})
export const slabs=[[-12,19,0,13,0,0],[23,33,-1.8,4,.28,0],[37.2,46.8,1.38,3.9,0,0],[51,58.8,2.42,3.7,.48,0],[63,72.3,-1.16,4.1,.12,0],[76.55,81.2,0,5,0,0],[80.7,86.5,0,6.4,0,0],[84,101.6,0,5.1,0,slope],[105.15,116.6,-.5,4.1,(105.15-R)*slope,slope],[0,0,0,6,0,0],[151,162.2,3.35,5.2,41.6,.20],[166,189,0,6.8,44.6,.3],[189,393,0,42,TOP,-.76]];
export const drop=(i,t)=>i>0&&i<6?Math.min(54,Math.max(0,t-slabs[i][1]/V+(i===5?.055:.269))**2*6.6):0;
export function deck(i,t){
 let [a,b,x,w,y,k]=slabs[i]; if(i===9){let p=raft(t);a=p.s-4.1;b=p.s+4.1;x=p.x;y=p.h}
 if(i<6)y-=drop(i,t);
 return {a,b,x,w,y,k}
}
export const fresh=()=>({s:0,x:0,y:0,vs:V,vx:0,vy:0,idx:0,t:0,n:0,phase:0,coyote:0,caught:false,fail:0,win:false,air:0,land:-2,take:-2,buf:0,prev:false,lean:0,dist:0,events:[]})
export const F=1,B=2,L=4,D=8,J=16;
export function simulate(p,keys){
 let t=p.n++*DT;p.t=p.n*DT;
 if(p.fail){p.fail+=DT;p.y-=p.fail*DT*18;return}
 const sound=(k,a=1)=>p.events.push([p.t,k,a]);
 let vx=((!!(keys&D))-(!!(keys&L))),vs=((!!(keys&F))-(!!(keys&B)));
 if(keys&J&&!p.prev)p.buf=.115;else p.buf-=DT;p.prev=!!(keys&J);
 if(p.idx>=0)p.coyote=.077;else p.coyote-=DT;
 let pre=p.idx,sk=pre>=0?slabs[pre][5]:0, slide=p.s>=EXIT;
 if(pre===9){let a=raft(t),b=raft(p.t);p.x+=b.x-a.x;p.s+=b.s-a.s;p.y+=b.h-a.h}
 p.vx+=clamp(vx*(slide?8.2:5.6)-p.vx,-DT*(slide?14:36),DT*(slide?14:36));
 p.lean+=(vx-p.lean)*DT*5;
 if(slide){p.vs=clamp(p.vs+DT*2.8,7.6,26);p.win=true}
 else p.vs+=clamp(vs*V-p.vs,-DT*40,DT*40);
 if(p.buf>0&&p.coyote>0&&!slide){
 p.vy=9.48+Math.max(0,p.vs*sk*.85);p.coyote=p.buf=0;p.idx=-1;p.take=p.t;sound("jump")
 }
 p.x+=p.vx*DT;p.s=Math.max(-10,p.s+p.vs*DT);
 if(p.s>=R-.002&&t<14.58){p.s=R;p.vs=0}
 if(p.s>=181&&p.s<EXIT){let room=gap(p.t)-.23;if(Math.abs(p.x)>room){if(room<0||p.s>181.15&&Math.abs(p.x)>room+.1)p.fail=.001;else{p.s=181;p.vs=0}}}
 if(p.s>=EXIT)p.x=clamp(p.x,-15,15)
 let oldY=p.y;p.vy-=G*DT;p.y+=p.vy*DT;p.idx=-1;
 for(let i=0;i<slabs.length;i++){
  if(i>=7&&i<=8&&t<14.53||i===6&&t>=14.56&&p.s>=R)continue;
  let d=deck(i,p.t);if(p.s<d.a-.075||p.s>d.b+.075||Math.abs(p.x-d.x)>d.w*.5+.075)continue;
  let y=d.y+clamp(p.s-d.a,0,d.b-d.a)*d.k;
  if((p.y<=y+.002&&oldY>=y-.18&&p.vy<1.5)||(i===pre&&p.take!=p.t&&Math.abs(y-p.y)<.32)||(i===12&&p.win)){
    if(pre===-1&&p.air>.12){p.land=p.t;sound("land",clamp(-p.vy/9,.55,1.45))}
    p.y=y;p.vy=0;p.idx=i;break;
  }
 }
 if(p.idx===-1)p.air+=DT;else p.air=0;
 let move=Math.hypot(p.vs,p.vx);p.dist+=move*DT;
 let old=Math.floor(p.phase/Math.PI);
 if(!slide&&p.idx>=0)p.phase+=move*DT*Math.PI/2.06;
 if(old!==Math.floor(p.phase/Math.PI))sound('step',old%2?.95:.85)
 if(!p.caught&&Math.abs(p.s-7.5)<.88&&Math.abs(p.x)<1.18&&p.y<.92){p.caught=true;sound("disk")}
 if((p.s>10&&!p.caught)||(!p.win&&(p.y<-3||p.s>108&&p.y<water(t)-.66||p.air>1.15||t>32))){p.fail=.001;sound('fail')}
 if(slide&&t<33&&pre!==12&&p.idx===12)sound('slide')
}

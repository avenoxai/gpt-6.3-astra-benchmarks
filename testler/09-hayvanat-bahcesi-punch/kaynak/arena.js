import * as T from 'three';
import {m,C,V,S,K,PI,TAU,rand,pick,range,pack,polar,mix,group,forest,ss,glow,dust,rod,stamp} from './kit.js';
import {mountains,water,butterfly,waterfall,lodge,rail} from './scenery.js';
import {makeDuel} from './duel.js';
export function arena(s){
 const act=makeDuel(s),b=pack(s),{tree,shrub,palm,grass}=forest(b),A=b.add;
 mountains(s,58);
 const sea=water(s,-.85),cascade=waterfall(s,-7,-.83,-23,10.5,4.7);
 let dirt=stamp(2048,2048,(ctx,w,h)=>{
 let g=ctx.createRadialGradient(1000,1120,40,1024,1024,1024);
 [[0,'#edba74'],[.36,'#d49b5e'],[.58,'#be8754'],[.75,'#b39c42'],[.82,'#7a9139'],[1,'#537539']].forEach(([a,c])=>g.addColorStop(a,c));ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 for(let i=0;i<45000;i++){
 let x=rand(0,w),y=rand(0,h),r=rand(1,4)*((i<500)?17:1);
 ctx.fillStyle=pick(['#5b2d25','#fff1b6','#ded559']);ctx.globalAlpha=i<500?.03:rand(.025,.18);
 ctx.beginPath();ctx.ellipse(x,y,r,r*rand(.2,.6),rand(-.67,.67),0,TAU);ctx.fill();
 }
 });
 let ground=new T.Mesh(new T.CircleGeometry(14.7,72),new T.MeshStandardMaterial({map:dirt,roughness:1}));
 ground.rotation.x=-PI/2;ground.receiveShadow=true;s.add(ground);
 A('h','#864631',0,-.81,0,14.66,.8,14.66);
 range(88,i=>{
 let a=i/88*TAU,[x,z]=polar(0,0,rand(13.8,14.6),a),h=rand(.5,2.7);
 A('d',pick(['#854939','#633e36','#9f5b40','#bd7752']),x,-.45,z,rand(.64,1.85),h,1.2,.22,a,.16);
 if(i%4===0)palm(x-.4,0,z,rand(4.5,8));else if(i%3===0)tree(x,-.83,z,rand(3,7));
 });
 range(80,i=>{
 let a=rand(0,TAU),[x,z]=polar(0,0,rand(22,42),a),h=rand(4,14);
 if(z<0&&x>-18&&x<2)return;
 A('d',pick(['#72534c','#694939','#835047']),x,-1,z,7,h*.5,6);
 tree(x,h*.26,z,h*.72)
 });
 range(138,i=>{let [x,z]=polar(0,0,rand(10.9,13.2),i*2.4);shrub(x,-.032,z,rand(.41,1.5))});
 range(1230,i=>{let [x,z]=polar(0,0,rand(8.92,12.86),i*2.4);grass(x,0,z,rand(.13,.67),i%6===0)});
 range(840,i=>{let [x,z]=polar(0,0,rand(1.4,11),rand(0,TAU)),r=rand(.018,.106)*(Math.abs(z)<1.8?.48:1);
 A('i',pick(['#c79464','#b77a48','#df9f5b','#f6cc83']),x,.002,z,r,r*.35,r*.64,0,i)});
 rail(b,0,0,1.35,16.5,72);rail(b,0,0,1.35,18.9,72);
 for(let i=0;i<114;i++){let a=i*TAU/114,[x,z]=polar(0,0,17.65,a);A('b','#94512f',x,1.2,z,.531,.16,1.41,0,a);if(i%4===0)A('c','#703d26',x,-.16,z,.31,1.43,.31)}
 for(let a of [-2,-1.25,.47,2.35]){let [x,z]=polar(0,0,18,a);lodge(b,x,0,z,6.6)}
 b.seal();
 const mote=dust(s,106,10,5,'#ffca66',.033),fly=butterfly(s,.45);
 return t=>{
 act(Math.max(20,t));mote(t);cascade(t);sea(t);
 let f=ss(t,39.5,43.95);
 fly(t,1.28*S(t*1.64)*f,6.8-3.92*f+.23*S(t*4),-1+5*f,2.65+S(t*3)*.77);
 let light=ss(t,38.2,43.6);
 s.userData.key.intensity=3.35+light*2.15;
 };
}

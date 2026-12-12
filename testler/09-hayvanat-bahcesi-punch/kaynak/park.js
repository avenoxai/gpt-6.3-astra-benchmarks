import * as T from 'three';
import {m,C,V,S,K,PI,TAU,rand,pick,range,pack,polar,mix,group,forest,ss,glow,dust,rod,stamp,u} from './kit.js';
import {mountains,water,waterfall,lodge,rail} from './scenery.js';
import {makeGiraffes} from './giraffe.js';
import {makeFlamingos} from './flamingos.js';
function entrance(s,b){
 let {add:A,branch:B}=b;
 // Carved teak entry with copper and brass inlays, double-sided medallions.
 for(let sign of [-1,1]){
 let x=sign*6.94;
 for(let j of [-1,1]){
 A('c','#5a3227',x+.46*j,4.2,32,.51,4.5,.51);
 for(let y of [.72,1.23,1.51,5.68,6.22,8.72])A('c','#faba4f',x+.46*j,y,32,.56,.087,.56)
 }
 A('b','#844128',x,4.5,32,1.09,1.03,.68);
 A('c','#24705a',x,9.04,32,1.64,.22,1.64);A('p','#ee6436',x,9.97,32,2.18,.88,2.18);
 A('p','#feb336',x,10.46,32,1.06,.5,1.06);A('d','#ffd153',x,11.13,32,.255);
 A('c','#c37731',x,4.5,32.71,.95,.11,.95,PI/2);
 A('c','#19695d',x,4.5,32.84,.84,.1,.84,PI/2);
 A('o','#ffdc89',x,4.28,32.96,.41,.29,.054);
 for(let k=0;k<4;k++){let v=(k-1.5)*.59;A('o','#ffdc89',x+.61*S(v),4.32+.64*K(v),32.96,.124,.195,.053,0,0,-v)}
 B([x,4.95,32],[sign*3.9,7.21,32],.295,'#703d23','c')
 }
 A('b','#633826',0,7.95,32,6.68,1.5,.42);
 for(let i=0;i<2;i++)A('b','#f6b744',0,6.54+i*2.82,32.44,6.46,.105,.15);
 A('b','#174b44',0,8,32.46,6.48,1.265,.08);
 A('b','#0f544f',0,9.7,32,7.28,.18,1.07);
 for(let i=0;i<25;i++)A('c',i%2?'#228a78':'#287e72',-6.96+i*.58,9.92,32,.307,1.14,.307,PI/2);
 const logo=stamp(2048,384,(g,w,h)=>{
 g.fillStyle='#17534d';g.fillRect(0,0,w,h);
 g.fillStyle='#ffdc83';g.textAlign='center';g.font='900 259px Avenir Next, Arial Black, sans-serif';g.letterSpacing='12px';
 g.shadowColor='#072e2b';g.shadowBlur=2;g.shadowOffsetY=11;g.fillText('AVENOX ZOO',1030,281,1850);
 });
 let sign=new T.Mesh(new T.PlaneGeometry(12.58,2.37),new T.MeshBasicMaterial({map:logo}));s.add(sign);sign.position.set(0,8,32.57);
 range(101,i=>{
 let z=85-i*.64;
 A('b',i%2?'#bd7744':'#cc8b52',0,.29,z,3.76,.15,.316);
 if(i%5===0)for(let sign of [-1,1]){
 let x=3.67*sign;A('c','#6b3d2e',x,.24,z,.185,1.39,.185);
 A('c','#f7af43',x,1.43,z,.194,.09,.194);
 if(i%10===0)A('o','#fff0aa',x,1.76,z,.239)
 }
 });
 for(let sign of [-1,1])for(let y of [.82,1.29])A('b','#985129',3.65*sign,y,53,.07,.067,32)
}
function cable(s,b){
 let cs=[];
 for(let z of [-14,18]){
 let tall=z===18?14:20;
 for(let sign of [-1,1]){
 let x=sign*42;
 for(let m of [-1,1])b.branch([x+1.65*m,0,z],[x,tall+1,z],.39,'#733e25');
 b.add('b','#533731',x,tall,z,1.5,.27,1.16);b.add('p','#f5b42f',x,tall+1,z,2.05,.86,2.05)
 }
 for(let d=0;d<32;d++){let x=d*84/32-42,n=x+84/32;b.branch([x,tall-3+3*(x/42)**2,z],[n,tall-3+3*(n/42)**2,z],.052,'#293d44','c')}
 range(5,i=>{
 let o=group(s),paint=['#e2492f','#f6a828','#1e8f71','#d34c27','#f59324'][i];
 m(o,'b','#264c5a',0,-1.85,0,1.06,.79,.8);m(o,'b',paint,0,-2.47,0,1.12,.3,.88);m(o,'b',paint,0,-1.04,0,1.13,.149,.91);
 m(o,'c','#24282b',0,-.47,0,.081,.56,.08);m(o,'b','#ffa632',0,-1.86,.83,.058,.8,.05);
 cs.push([o,i,z,tall])
 })
 }
 return t=>cs.forEach(([o,i,z,h])=>{let x=((i*16.8+t*1.61+3.24)%84)-42;o.position.set(x,h-3+3*(x/42)**2,z);o.rotation.z=.064*S(t+i)})
}
function flock(s){
 let birds=[];range(14,i=>{
 let o=group(s),wings=[];
 let c=pick(['#ed4e20','#23a9cf','#fdbc31','#f8452d']),j=i*.87;
 m(o,'o',c,0,0,0,.18,.2,.63);m(o,'o',c,0,.16,-.49,.223,.22,.22);
 m(o,'d','#342019',0,.11,-.74,.102,.14,.18,.43);
 m(o,'p','#2756a3',0,-.12,.69,.131,.68,.15,1.71);
 for(let k of [-1,1]){
 let w=group(o);wings.push(w);
 m(w,'d',c,k*.51,0,0,.63,.078,.285,0,-k*.17);
 range(6,n=>{m(w,'i',n<2?'#e7a822':'#124d84',k*(1.21-.106*n),0,.04+n*.123,.5-n*.038,.048,.094,0,-k*(.21+n*.096))});
 }
 birds.push([o,wings,rand(-1,1),rand(-1,1),rand(-1,1)]);
 });
 return t=>birds.forEach(([o,w,x,y,z],i)=>{
 let f=u(t,0,6);
 o.position.set(20+x*10-7*t,29+4*y-5.6*t+.7*t*t,73+z*7-10*t);
 o.rotation.y=.59+.48*f;o.rotation.x=-.13+.11*S(t*4+i);
 w[0].rotation.z=-.13-.64*S(i+t*15);w[1].rotation.z=-w[0].rotation.z
 });
}
export function park(s){
 const b=pack(s),{tree,palm,shrub,grass}=forest(b),A=b.add;
 mountains(s,117);s.fog.density=.0079;let sea=water(s,-.28);
 function island(x,z,r,h,col){
 A('t','#d69a51',x,h-1.02,z,r*1.17,.98,r*1.17);
 A('h','#ffda89',x,h-.31,z,r*.993,.245,r*.993);
 A('h',col,x,h-.102,z,r*.949,.102,r*.949);
 }
 island(-19,0,17,0,'#b1bb4a');island(.04,28,11,.38,'#87a546');
 island(0,11,8,.16,'#b9b654');island(1,-9,8,.16,'#76953b');
 for(let sign of [-1,1]){
 let x=15*sign;island(x,32,6.5,.32,'#7baf42');lodge(b,x,.35,32,6);
 for(let j=0;j<9;j++){let [xx,zz]=polar(x,32,rand(4.2,6),2.4*j);palm(xx,0,zz,rand(3.1,6))}
 }
 let casc=waterfall(s,-15,-.28,-28,16,6.2),casc2=waterfall(s,25,-.28,-23,13,6.7);
 for(let [x,z,r] of [[-45,17,14],[-28,28,9],[-39,-16,12],[36,29,13],[44,4,14],[42,-15,12],[5,-40,26],[61,37,12],[-49,55,17],[-5,-62,24]]){
 island(x,z,r,.18,'#418d46');
 for(let i=0;i<26;i++){let [xx,zz]=polar(x,z,rand(.7,r*.98),rand(0,TAU));(i%3?tree:palm)(xx,0,zz,rand(3,11))}
 lodge(b,x,0,z,rand(8,14));
 }
 rail(b,-19,0,0,15.2,46,.13);
 range(55,i=>{
 let a=i*2.4,[x,z]=polar(-19,0,rand(12.26,15.3),a);
 if(z>5&&x>-21&&x<-4)return;
 if(i%4===0)palm(x,0,z,rand(4.5,8.3));else if(i%3===0)tree(x,0,z,rand(4.3,10.1));else shrub(x,0,z,rand(1,2));
 A('d','#a27354',x,0,z,rand(.5,2.12),rand(.5,1.4),1.3,0,a,.1)
 });
 tree(-24,0,-1,6.3);tree(-10,0,-5.1,5.2);
 range(1350,i=>{let a=rand(0,TAU),[x,z]=polar(-19,0,rand(1,15.5),a);
 grass(x,0,z,rand(.083,.46),i%8===0);if(i%14===0)A('d','#c8a65a',x,0,z,.5,.035,.53)
 });
 range(320,i=>{let [x,z]=polar(0,28,rand(5.5,9.97),rand(0,TAU));if(Math.abs(x)>4.5)shrub(x,.37,z,rand(.42,1.41))});
 for(let sign of [-1,1]){palm(sign*8.78,.31,28,8.83);palm(sign*6.4,.37,24,6.52)}
 // Walkways along the flamingo lagoon
 rail(b,18,3,.55,18.5,73);
 for(let i=0;i<140;i++){
 let a=i*TAU/140,[x,z]=polar(18,3,19.26,a);
 A('b',i%2?'#b56a35':'#d18b50',x,.37,z,.443,.2,.95,0,a);
 if(i%5===0)A('c','#613424',x,-.17,z,.19,.69,.19)
 }
 range(102,i=>{let a=rand(0,TAU),[x,z]=polar(18,3,rand(15.2,17.86),a);A('d','#797453',x,-.47,z,.81,rand(.28,1.12),.7,.2,a);shrub(x,-.4,z,rand(.6,1.4))});
 entrance(s,b);let car=cable(s,b);b.seal();
 // The boardwalk forks just past the entrance.
 let path=new T.CatmullRomCurve3([V(0,.44,23),V(0,.42,19),V(-.6,.32,15.5),V(-2.4,.26,12),V(-4.9,.24,9.8),V(-8.1,.2,9)]);
 let trail=pack(s);
 range(51,i=>{let p=path.getPointAt(i/51),d=path.getTangentAt(i/51);trail.add('b',i%2?'#d78c4b':'#eda65e',p.x,p.y-.115,p.z,2.31,.103,.232,0,Math.atan2(d.x,d.z))});
 trail.seal();
 let birds=flock(s),giraffes=makeGiraffes(group(s,-19,0,0)),flockFn=makeFlamingos(group(s,18,-.28,3));
 return t=>{sea(t);car(t);birds(t);casc(t);casc2(t);giraffes(Math.max(t,6));flockFn(Math.max(t,11))}
}

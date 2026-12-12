import * as T from 'three';
import {C,V,S,K,TAU,rand,pick,range,pack,polar,mix,group,forest,ss,glow,dust,rod,m} from './kit.js';
import {mountains,water,butterfly} from './scenery.js';
import {makePunch} from './punch.js';
export function ending(s){
 let update=makePunch(s),pond=water(s,-.44,true),b=pack(s),{tree,grass,shrub}=forest(b);
 mountains(s,24,true);
 let A=b.add;
 A('t','#916052',0,-.38,.31,2.65,.37,2.13);
 A('h','#af7760',0,-.073,.31,2.15,.073,1.82);
 for(let sign of [-1,1]){range(13,i=>{
 let x=sign*rand(2.6,11),z=rand(-10,-2.7);A('d','#402839',x,-.81,z,1.8,.87,1.38);
 if(i%2)tree(x,-.33,z,rand(2.7,6.7),true)
 });}
 tree(-2.25,-.24,-.8,4.28,true);tree(3.35,-.3,-.45,4.9,true);
 range(300,i=>{
 let a=rand(0,TAU),r=rand(1.15,2.05),[x,z]=polar(0,0,r,a);
 if(z>.25&&Math.abs(x)<.86)return;
 grass(x,-.025,z,rand(.07,.34),i%3===0);
 if(i%10===0)shrub(x,-.065,z,rand(.14,.39));
 });
 range(100,i=>{let [x,z]=polar(0,0,rand(.65,2.1),rand(0,TAU));A('o',pick(['#efa69d','#ffb89e','#f97472','#fee7d7']),x,.012,z,.043,.011,.024,0,i)});
 b.seal(false);
 let petals=[],lanterns=[];
 range(100,i=>{let o=m(s,'d',pick(['#f78376','#ffd4b8','#ffc4b1']),0,0,0,.04,.007,.024);o.castShadow=false;
 petals.push([o,rand(-5,5),rand(0,6),rand(-5.5,-.5),rand(.24,.7)])});
 let motes=dust(s,78,3.4,3.9,'#ffdb7c',.019);
 range(29,i=>{
 let x=rand(-11,11),z=rand(-13,-3),o=group(s,x,0,z);
 let w=rand(.09,.19);
 m(o,'c','#562c2b',0,0,0,w*1.47,w*.16,w*1.47);
 m(o,'c',new T.MeshBasicMaterial({color:C('#ffbc6f').multiplyScalar(2.4)}),0,w,0,w,w,w);
 m(o,'c','#b5522e',0,w*2,0,w*1.1,w*.11,w*1.1);
 glow(o,0,w,0,w*8,'#ffa13d',.86);lanterns.push([o,x,z]);
 });
 return t=>{update(t);pond(t);motes(t);
 lanterns.forEach(([o,x,z],i)=>{o.position.set(x+.34*S(t*.33+i),-.412+.023*S(t*2+i),z+.17*K(t+i));o.rotation.z=.08*S(i+t)})
 petals.forEach(([o,x,y,z,a],i)=>{o.position.set(x+.57*S(z+t*a)+.18*K(3*t*a+y),6-((y+t*a)%6),z+.36*K(i+t));o.rotation.set(a*t*2,i+t*.72,t*.65+i)});
 }
}

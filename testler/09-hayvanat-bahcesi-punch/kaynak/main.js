import {park} from "./park.js";import {parkCamera} from "./angles.js";
import {arena} from "./arena.js";import {duelCamera} from "./angles.js";
import * as T from 'three';
import {S,K,V,mix,ss,u,sm,resetSeed} from './kit.js';
import {world,lens} from './lens.js';
import {ending} from './ending.js';
const render=lens(),cam=new T.PerspectiveCamera(44,16/9,.045,325);
let worlds=[],makers=[park,arena,ending];
function shoot(t,s,update){
 let v,l,angle=39,roll=0,blur=6,shine=.56,expo=.84;
 function shot(eye,look,fov,bank=0,dof=6,glow=.6,exp=.87){v=V(...eye);l=V(...look);angle=fov;roll=bank;blur=dof;shine=glow;expo=exp}
 function fly(eyes,looks,f,fov,bank=0,dof=0,glow=.56,exp=.87){
 const spline=arr=>new T.CatmullRomCurve3(arr.map(p=>V(...p))).getPoint(f).toArray();
 shot(spline(eyes),spline(looks),fov,bank,dof,glow,exp)
 }
 if(t<16)parkCamera(t,shot,fly);
 if(t>=16&&t<44)duelCamera(t,shot,fly);
 if(t>=44){
 let a=ss(t,44,53.3),b=ss(t,52.6,58.1),d=(t-44);
 let x=.79*(1-a)-.33*a+.69*b;
 shot([x,1.36-.19*a+.12*b,4.46-1.99*a+1.50*b],[.01+.76*ss(t,52.5,56.95),.735+.26*a-.22*b,.3],32.2-.55*a+1.4*b,0,15+4*a,.87,.87);
 }
 cam.position.copy(v);cam.near=t>=44?.018:.055;cam.fov=angle;cam.updateProjectionMatrix();cam.lookAt(l);cam.rotateZ(roll);cam.updateMatrixWorld();
 s.userData.sky.position.copy(cam.position);
 render(s,cam,t,v.distanceTo(l),blur,shine,expo)
}
window.draw=t=>{
 let k=t>=44?2:t>=16?1:0;
 if(!worlds[k]){resetSeed(93+31*k);let s=world(k);worlds[k]=[s,makers[k](s)]}
 let [s,fn]=worlds[k];fn(t);shoot(t,s,fn)
};

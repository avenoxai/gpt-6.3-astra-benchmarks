import * as T from 'three';
import eph from './eph.json';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),X=V(1),Y=V(0,1),Z=V(0,0,1),pi=Math.PI,rad=pi/180,cl=x=>Math.max(0,Math.min(1,x)),ss=(a,b,x)=>{let u=cl((x-a)/(b-a));return u*u*(3-2*u)},mul=(v,s)=>v.clone().multiplyScalar(s),add=(v,w)=>v.clone().add(w),sub=(v,w)=>v.clone().sub(w),log=Math.log10;
export const LY=9460730472580800,AU=149597870700,H=46e9*LY,PC=AU*648000/pi;
const ecl=i=>V(...eph[i]).multiplyScalar(1000),s0=ecl(399).normalize().negate(),ex=Y.clone().cross(s0);ex.crossVectors(Z,s0).normalize();const ey=s0.clone().cross(ex);
export const frame=v=>V(v.dot(ex),v.dot(ey),v.dot(s0)),eq=v=>frame(v.clone().applyAxisAngle(X,-23.43928*rad));
export const galX=eq(V(-.05487556,-.8734371,-.483835)),galY=eq(V(.49410943,-.44482963,.74698224)),galZ=eq(V(-.86766615,-.1980764,.45598378));
export const loc=i=>frame((i==10?V():ecl(i)).sub(ecl(399)));
export const sun=loc(10),moon=loc(301),MW=add(sun,mul(galX,26000*LY)),earthR=6371008.4;
export const BODIES=[[399,'Dünya',earthR/1000,'earth_daymap'],[301,'Ay',1737.4,'moon'],[10,'Güneş',695700,null],[199,'Merkür',2439.4,'mercury'],[299,'Venüs',6051.8,'venus_atmosphere'],[499,'Mars',3389.5,'mars'],[599,'Jüpiter',69911,'jupiter'],[699,'Satürn',58232,'saturn'],[799,'Uranüs',25362,'uranus'],[899,'Neptün',24622,'neptune']].map(([id,name,r,map])=>({id,name,r:r*1000,p:loc(id),map}));
export const ground=V(-.59,.78,-.22).normalize(),start=mul(ground,earthR+410000),B0=V(-.226,.044,-.974).normalize();
export const axes=(b,up=Y,roll=0)=>{let x=up.clone().cross(b).normalize().applyAxisAngle(b,roll),y=b.clone().cross(x).normalize();return [x,y,b]};
export const basis=(x,y,b)=>new T.Matrix4().makeBasis(x,y,b);
export const suit=axes(B0,Y,-.24);
export const tracks=[[0,.435],[1.2,.73],[2.75,3.55],[4.55,92],[5.3,605],[6.8,580000],[8.65,16.9e6],[10,9e7],[11.12,3.40e8],[11.85,moon.z-2e6],[12.48,moon.z+4e6],[13,moon.z+25e6],[14,6e9],[15.15,sun.z-12e9],[15.85,sun.z-1.1e9],[16.58,sun.z+1.9e9],[17.25,sun.z+15e9],[18.7,7.4e11],[20.35,7e12],[22.15,5e15],[24.65,2e18],[26.8,1.55e20],[28.9,1.72e21],[30.8,3.7e22],[32.85,3.8e24],[35.25,5e25],[37.25,5e26],[39.25,1.44e27],[40,1.53e27]].map(([t,d])=>[t,log(d)]);
const slope=i=>(tracks[i+1][1]-tracks[i][1])/(tracks[i+1][0]-tracks[i][0]),tan=i=>i==0?slope(0)*.6:i==tracks.length-1?.012:2/(1/slope(i)+1/slope(i-1));
export function power(t){let i=0;while(i<tracks.length-2&&t>tracks[i+1][0])i++;const [a,l]=tracks[i],[b,h]=tracks[i+1],x=cl((t-a)/(b-a));return l+(h-l)*x*x*(3-2*x)+(b-a)*x*(1-x)*((1-x)*tan(i)-x*tan(i+1))}
export function timeOf(p){let a=0,b=40;for(let i=0;i<42;i++){let t=(a+b)*.5;if(power(t)<p)a=t;else b=t}return (a+b)*.5}
const blend=(v,w,u)=>v.clone().lerp(w,u).normalize();
const dir=(ang,h)=>V(Math.sin(ang)*Math.cos(h),Math.sin(h),Math.cos(ang)*Math.cos(h));
export function path(t,focus=-1,yaw=0,pitch=0,custom=null){
 let p=power(t),d=10**p,b,cam,roll=0,target=V();
 if(focus>=0){
  let o=BODIES[focus];target=o.p;let l=sub(sun,target).normalize();if(o.id==10)l=Z;
  b=custom?custom.clone():l.clone().applyAxisAngle(Y,.83).applyAxisAngle(X,-.26);d=Math.max(o.r*1.025,d);cam=add(target,mul(b,d));
 }else if(t<=10.75){
  let az=-pi+.228+.105*Math.sin(t*.93)+1.24*ss(5.82,8.24,t)+1.68*ss(7.4,11.2,t),h=.044+.085*Math.sin(.73*t)+.74*ss(5.9,8.15,t)-.79*ss(7.1,10.99,t);
  b=dir(az,h);let tang=ss(1,3.3,t);target=add(start,mul(suit[1],-.68*tang));target.addScaledVector(suit[0],-7*ss(2.9,4.6,t));target.multiplyScalar(1-ss(7.68,9.3,t));
  cam=add(target,mul(b,d));roll=-.12+.46*ss(0,5,t)-.58*ss(5,9.8,t);
  let k=ss(9.05,10.75,t);cam.lerp(V(moon.x+5.65e6,moon.y+.6e6,d),k);b=blend(b,cam.clone().normalize(),k);
 }else if(t<17.65){
  let u=ss(13,15,t),m=moon.z,a=sun.z,near=t<14,body=near?moon:sun;
  let impact=near?5.65e6:2.48e9;cam=V((moon.x+5.65e6)*(1-u)-2.48e9*u,(moon.y+.6e6)*(1-u)+.34e9*u,d);
  let dz=d-body.z,sw=near?ss(11.23,12.25,t)*(1-ss(12.54,13.85,t)):ss(15.16,16.24,t)*(1-ss(16.6,17.86,t));
  let side=(near?1:-1)*Math.atan2(impact,.12*impact+.5*(dz+Math.hypot(dz,.38*impact)));let normal=cam.clone().normalize();
  b=blend(normal,dir(side,Math.atan2(cam.y-body.y,Math.hypot(impact,dz))),sw);
  roll=-.24+.46*ss(10.8,13.6,t)-.49*ss(13.65,17.65,t);
  let move=ss(17,17.65,t);cam.lerp(add(sun,mul(dir(-.48,.27),d-a)),move);b=blend(b,dir(-.48,.27),move);
 }else{
  let f=ss(17.65,19.9,t),g=ss(19.25,24.9,t),ang=-.48+1.69*f+1.58*g,h=.27+.48*f-.88*g;
  b=dir(ang,h);let band=mul(galX,-1).addScaledVector(galY,.82-.89*ss(20.7,25.2,t)).addScaledVector(galZ,.048).normalize();b=blend(b,band,ss(19.94,22.16,t));let galaxy=ss(24.2,28.5,t),revolve=ss(25,31.5,t);
  let galaxyB=mul(galZ, .065+.88*galaxy).addScaledVector(galX,-Math.cos(revolve*2.01)).addScaledVector(galY,Math.sin(revolve*2.01)).normalize();
  b=blend(b,galaxyB,ss(22.7,25.7,t));b.applyAxisAngle(Y,1.73*ss(29,39.99,t)).applyAxisAngle(X,.6*ss(30,39.99,t));
  target=sun.clone().lerp(MW,ss(26.52,28.93,t)).lerp(V(),ss(29,32,t));
  cam=add(target,mul(b,d-sun.z*(1-ss(17.65,19.6,t))));
  roll=-.27+.52*ss(17.65,22,t)-.84*ss(22,29,t)+.64*ss(28.8,39.99,t);
 }
 if(yaw||pitch){let a=axes(b);let offset=sub(cam,target);let q=new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(new T.Quaternion().setFromAxisAngle(a[0],pitch));b.applyQuaternion(q);cam=add(target,offset.applyQuaternion(q))}
 let ax=axes(b,Y,roll),dist=cam.distanceTo(target);return {p,t,cam,b,ax,rot:basis(...ax),dist,target}
}

// Authoring geometry and baking indirect light. All dimensions are in room units.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {S,Y,Z} from './src/measure.js';
const PI=Math.PI, tau=PI*2, R=PI/2, {sin,cos}=Math;
let seed=37;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pick=a=>a[Math.floor(rand()*a.length)];
const vec=(...p)=>new T.Vector3(...p),mat=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
let M=mat(0,0,0),lod=0; const V=[],I=[[],[],[]],cache=new Map();
function group(x,y,z,ry,fn,rz=0,rx=0){let m=M;M=M.clone().multiply(mat(x,y,z,rx,ry,rz));fn();M=m}
function detail(n,fn){let old=lod;lod=Math.max(lod,n);fn();lod=old}
function emit(g,x,y,z,c,t=0,rx=0,ry=0,rz=0){
 g.applyMatrix4(M.clone().multiply(mat(x,y,z,rx,ry,rz)));
 let {position:p,normal:n,uv:u}=g.attributes,k=V.length/12,col=new T.Color(c),ix=I[lod];
 for(let i=0;i<p.count;i++)V.push(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),col.r,col.g,col.b,u?u.getX(i):0,u?u.getY(i):0,t);
 if(g.index)for(let i of g.index.array)ix.push(k+i);
 else for(let i=0;i<p.count;i++)ix.push(k+i);
}
const seg=n=>Math.max(1,Math.ceil(n/.20));
function box(x,y,z,w,h,d,c,t=0,r=0,fine=0){
 const b=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d,...[w,h,d].map(n=>fine?Math.ceil(n/fine):lod?1:seg(n)));
 emit(b,x,y,z,c,t);
}
function cyl(x,y,z,a,b,h,c,t=0,n=24,rx=0,rz=0){emit(new T.CylinderGeometry(a,b,h,n,lod?1:seg(h)),x,y,z,c,t,rx,0,rz)}
function ball(x,y,z,w,h,d,c,t=0,n=16){emit(new T.SphereGeometry(1,n,Math.round(n*.63)).scale(w,h,d),x,y,z,c,t)}
function tor(x,y,z,r,wire,c,t=2,arc=tau,rx=0,rz=0,n=64){emit(new T.TorusGeometry(r,wire,8,n,arc),x,y,z,c,t,rx,0,rz)}
function rod(a,b,r,c,t=2,n=10,top=r){
 const p=vec(...a),q=vec(...b),dir=q.clone().sub(p),mid=p.lerp(q,.5);
 let g=new T.CylinderGeometry(top,r,dir.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.normalize()));
 emit(g,mid.x,mid.y,mid.z,c,t);
}
function curve(a,r,c,t=2,n=20){emit(new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p=>vec(...p))),n,r,7),0,0,0,c,t)}
function turn(x,y,z,profile,c,t=1,n=28){emit(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n),x,y,z,c,t)}
function panel(x,y,z,w,h,c,t,ry=0,rx=0){emit(new T.PlaneGeometry(w,h,Math.ceil(w/.10),Math.ceil(h/.10)),x,y,z,c,t,rx,ry)}
function frame(x,y,z,w,h,b,d,c,t=1){
 for(let s of [-1,1]){box(x+s*(w-b)/2,y,z,b,h,d,c,t);box(x,y+s*(h-b)/2,z,w-b*2,b,d,c,t)}
}
const dark=0x321820,wood=0x793520,oak=0xac572e,ebony=0x201820,gold=0xe8a64e,pale=0xffd87c,bronze=0x9d5323,teal=0x0a5460,deep=0x11323b,ink=0x0a2030,jade=0x178082,ivory=0xffe2a5,red=0xb32a1b;
const palette=[0x9d3922,0xa4642f,0x364745,0x11232f,0x0b6c67,0x7e221e,0x635449,0xae8145,0x6b3d31,0x304350,0x244439,0x943525,0x571b27,0x50413d,0x1e4859];
const both=fn=>{for(let s of [-1,1])fn(s)};
function star(x,y,z,r,c=pale,points=4){
 let sh=new T.Shape();for(let i=0;i<points*2;i++){let a=i*PI/points,d=i%2?.27*r:r;sh[i?'lineTo':'moveTo'](sin(a)*d,cos(a)*d)}
 emit(new T.ShapeGeometry(sh),x,y,z,c,2)
}
// Framed parquet floor, the rug and its knotted fringe.
box(0,-.075,0,10,.15,8,0xa35a30,11,0,.1);
panel(0,.016,.46,6.16,5.48,0xffffff,5,0,-R);
detail(2,()=>{for(let i=-68;i<=68;i++)both(s=>rod([i*.044,.016,.46+s*2.74],[i*.044+rand()*.022,.012,.46+s*(2.81+.05*rand())],.011,0xe7b579,0,5))});
box(0,6.08,0,10,.16,8,deep,10);
for(let i=-3;i<=3;i++){box(0,5.93,i*1.04,9.95,.15,.17,wood,1);box(0,5.843,i*1.04,9.95,.025,.082,bronze,2)}
// Back gallery and its clock.
box(0,3,-4.08,10,6,.16,teal,4,0,.12);
function trimWall(ww){
 for(let [y,h,d,c,t] of [[.1,.2,.15,wood,1],[.23,.04,.18,gold,2],[1.19,.14,.1,wood,1],[1.28,.035,.13,gold,2],[5.58,.04,.12,gold,2],[5.68,.14,.18,wood,1],[5.82,.15,.26,oak,1],[5.92,.05,.37,gold,2],[5.97,.06,.46,wood,1]]) box(0,y,d/2,ww,h,d,c,t);
}
group(0,0,-4,0,()=>{trimWall(10);
 box(0,.66,.028,10,1.32,.056,deep,10);
 detail(1,()=>{for(let x=-4.5;x<5;x++)frame(x,.69,.067,.86,.71,.028,.035,bronze,2)});
 for(let x of [-4.74,-2.09,2.09,4.74]){
 box(x,2.91,.102,.22,5.42,.204,wood,1);box(x,3,.21,.08,5.35,.035,gold,2);
 for(let y of [1.34,5.43])box(x,y,.16,.32,.18,.32,oak,1)}
 both(s=>{frame(3.41*s,3.44,.04,2.34,3.91,.053,.055,gold,2);frame(3.41*s,3.44,.036,2.15,3.72,.02,.034,pale,2)});
});
function clock(){
 cyl(0,0,.11,1.18,1.18,.22,wood,1,72,R);
 cyl(0,0,.24,1.098,1.098,.11,gold,2,72,R);
 cyl(0,0,.302,1.02,1.02,.04,ink,10,72,R);
 tor(0,0,.24,1.16,.06,bronze);tor(0,0,.29,1.067,.054,pale);
 emit(new T.CircleGeometry(1.005,96),0,0,.329,0xffffff,6);
 tor(0,0,.343,.783,.018,gold);tor(0,0,.347,.55,.012,pale);
 detail(1,()=>{for(let i=0;i<60;i++){let a=tau*i/60;group(.906*sin(a),.906*cos(a),.36,0,()=>{
 if(i%5===0){star(0,0,0,.092,pale);ball(0,0,.012,.024,.024,.02,ivory,9,8)}
 else box(0,0,0,.014,.068,.025,gold,2)},-a)}
 for(let i=0;i<48;i++){let a=tau*i/48;ball(1.119*sin(a),1.119*cos(a),.275,.024,.024,.024,pale,2,7)}
 });
 for(let [a,h] of [[1.04,.56],[-.91,.76]])group(0,0,.39,0,()=>{rod([0,-.13,0],[0,h,0],.05,pale,2,10,.013);star(0,h-.105,.012,.085,pale)},a);
 ball(0,0,.438,.103,.103,.056,gold,2);
}
group(0,4.404,-4,0,clock);
// A stepped, gilded proscenium around the open face of every room.
function column(x,z,h,r){
 turn(x,0,z,[[.01,0],[r*1.45,0],[r*1.45,.28],[r*1.24,.32],[r*1.24,.43],[r,.48],[r*.91,h-.58],[r*1.25,h-.44],[r*1.25,h-.34],[r*1.52,h-.30],[r*1.52,h],[.01,h]],wood);
 for(let y of [.32,.48,h-.59,h-.4,h-.26])cyl(x,y,z,1.34*r,1.34*r,.048,gold,2,24);
 detail(1,()=>{for(let i=0;i<12;i++)rod([x+r*sin(i*PI/6),.51,z+r*cos(i*PI/6)],[x+r*.91*sin(i*PI/6),h-.61,z+r*.91*cos(i*PI/6)],.013,pale,2,6)});
}
both(s=>column(4.54*s,3.68,5.66,.235));
box(0,5.748,3.76,10,.508,.48,wood,1);
box(0,5.753,4.018,10.18,.37,.07,deep,10);
box(0,5.753,3.5,10,.37,.05,deep,10);
for(let y of [5.54,5.945])box(0,y,3.75,10.14,.08,.7,gold,2);
for(let y of [.048,.145])box(0,y,3.987,10,.077,.119,y<.09?gold:oak,y<.09?2:1);
both(s=>{
 box(s*4.8,2.8,3.865,.46,5.6,.27,deep,10);box(s*4.86,2.9,4.03,.09,5.78,.11,gold,2);
 for(let side of [-1,1]){
 group(0,0,side>0?4.064:3.445,side>0?0:PI,()=>{
 for(let i=0;i<=7;i++)star((i+.5)*.594*s,5.75,0,i%2?.079:.148,gold);
 tor(s*3.1,4.3,-.23,1.162,.081,wood,1,R,0,s>0?0:R,28);
 tor(s*3.1,4.3,-.184,1.144,.032,gold,2,R,0,s>0?0:R,28);
 tor(s*3.1,4.3,-.218,1.30,.038,gold,2,R,0,s>0?0:R,28);
 star(s*4.067,5.266,-.175,.173,pale,8);
 })
 }
});
star(0,5.746,4.071,.174,ivory,8);star(0,5.746,3.433,.174,ivory,8);
// Amber afternoon through three round-headed, fanlight windows on the left.
group(-5,0,0,R,()=>{
 trimWall(8);box(0,.627,0,8,1.254,.12,teal,10);box(0,5.46,0,8,1.08,.13,teal,4);
 for(let x of [-3.86,-1.3,1.3,3.86]){box(x,3,0,.43,6,.22,teal,10);box(x,3,.127,.24,5.2,.075,wood,1);box(x,3,.174,.076,5,.032,gold,2)}
 for(let x of [-2.59,0,2.59]){
 panel(x,3.02,-.164,2.53,4.32,0xffffff,7);
 box(x,1.32,.15,2.38,.121,.41,oak,1);box(x,1.4,.19,2.43,.05,.41,gold,2);
 tor(x,3.852,.053,1.087,.105,wood,1,PI);tor(x,3.852,.135,1.038,.036,gold,2,PI);
 for(let a=1;a<8;a++)rod([x,3.85,.04],[x+1.065*cos(a*PI/8),3.85+1.065*sin(a*PI/8),.04],.03,bronze);
 tor(x,3.85,.04,.405,.039,gold,2,PI);
 for(let i=-2;i<=2;i++)box(x+i*.54,2.62,.055,Math.abs(i)==2?.189:.044,2.56,.131,i?wood:bronze,1);
 for(let y of [2.21,3.05,3.85])box(x,y,.061,2.22,y>3.8?.115:.051,.136,wood,1);
 }
});
box(5.065,3,0,.13,6,8,deep,10);
// Stable occluder for the smaller room resting on the desk (bake only, see below).
I.push([]);detail(3,()=>box(0,Y+3*S,Z,10*S,6*S,8*S,deep,10));
// The workbench and its brass hardware.
box(0,1.012,Z,5.34,.16,3.202,wood,1,0,.082);
box(0,1.094,Z,5.38,.04,3.24,pale,2);
box(0,1.135,Z,5.42,.05,3.275,oak,1,0,.08);
box(0,.803,-.868,4.61,.297,.125,wood,1);
both(s=>{
 for(let z of [-1.091,-3.53]){
 turn(s*2.21,0,z,[[0,0],[.16,0],[.166,.072],[.093,.147],[.083,.421],[.132,.51],[.134,.577],[.096,.627],[.17,.674],[.17,.95]],oak);
 for(let y of [.118,.603,.702])cyl(s*2.21,y,z,.139,.139,.038,gold,2)}
});
for(let x of [-1.5,0,1.5]){
 box(x,.801,-.78,1.43,.239,.084,oak,1,.017);
 frame(x,.801,-.733,1.34,.185,.017,.02,gold,2);
 ball(x,.801,-.68,.072,.068,.065,gold,2);
}
function pile(x,y,z,w,n){
 for(let i=0;i<n;i++){
 const h=.053+rand()*.082,d=.63*w;
 group(x+rand()*.05,y,z,rand()*.61-.31,()=>{
 const c=pick(palette);box(0,h/2,0,w,h,d,c,1);
 box(0,h/2,.014,w*.973,h*.688,d,ivory,13);box(-w*.473,h/2,.017,.066,h,d+.025,c,0,.01);
 });y+=h+.004;
 }
 return y;
}
pile(-2.259,Y,-1.14,.567,4);pile(2.288,Y,-1.124,.54,2);
pile(-2.64,.02,-.45,.808,6);pile(-2.22,.02,-.193,.661,2);
function lamp(x,y,z,r=1){
 group(x,y,z,0,()=>{
 const p=[[0,0],[.31,0],[.324,.07],[.266,.127],[.14,.181],[.11,.23],[.138,.271],[.078,.331],[.041,.404],[.042,1.029],[.13,1.14],[.164,1.301],[.097,1.413],[.026,1.45]];
 turn(0,0,0,p.map(([w,h])=>[w*r,h*r]),gold,2);
 for(let h of [.26,.38,.982,1.05,1.71])ball(0,h*r,0,.076*r,.063*r,.076*r,bronze,2);
 ball(0,1.364*r,0,.215*r,.27*r,.215*r,ivory,9);
 let g=new T.CylinderGeometry(.31*r,.566*r,.67*r,96,6,true);
 let pos=g.attributes.position; for(let i=0;i<pos.count;i++)if((i%97)%2){pos.setX(i,pos.getX(i)*1.057);pos.setZ(i,pos.getZ(i)*1.057)}
 g.computeVertexNormals();emit(g,0,1.37*r,0,ivory,8);
 for(let h of [1.035,1.71])tor(0,h*r,0,(h<1.1?.585:.32)*r,.025*r,bronze,2,tau,R);
 rod([.244*r,1.17*r,.2*r],[.244*r,.82*r,.2*r],.009,gold);
 ball(.244*r,.81*r,.20*r,.031,.055,.031,pale,2);
 });
}
// Matching lights either side of the model.
both(s=>lamp(s*2.375,Y,-1.973,.94));
function shelf(x,y,z,w,h,rows){
 box(x,y+h/2,z-.214,w,h,.1,dark,1);
 for(let i of [-1,1]){box(x+i*w/2,y+h/2,z,.11,h,.52,wood,1);box(x+i*w/2,y+h/2,z+.279,.073,h,.069,oak,1)}
 for(let i=0;i<=rows;i++){
 const a=y+i*h/rows; box(x,a,z,w,.085,.56,wood,1);box(x,a+.018,z+.29,w,.027,.029,bronze,2);
 if(i===rows)break;
 const bookH=h/rows-.096;
 let left=x-w/2+.071;
 while(left<x+w/2-.159){
 let spine=.061+rand()*.112,hh=bookH*(.536+rand()*.437),d=.19+rand()*.144,co=pick(palette),lz=z+.248-rand()*.066,xx=left+spine/2;
 detail(1,()=>box(xx,a+.044+hh/2,lz-d/2,spine,hh,d,co,0));
 detail(2,()=>{let m=rand()>.18?gold:pick(palette);
 for(let k of [.143,.835])box(xx,a+.044+hh*k,lz+.002,spine*.91,.015,.007,m,2);
 if(rand()>.4)box(xx,a+.044+hh*.65,lz+.004,spine*.69,hh*.142,.008,m,2);
 });
 left+=spine+.008;
 }
 }
}
group(4.728,0,0,-R,()=>{
 for(let x of [-2.91,-.976,.976,2.91]){
 shelf(x,.919,0,1.91,4.414,7);
 box(x,.451,.04,1.881,.87,.605,wood,1);
 both(s=>{let xx=x+s*.467;frame(xx,.477,.35,.829,.647,.039,.033,oak);ball(xx-s*.288,.63,.418,.052,.052,.048,gold,2,10)});
 }
 trimWall(8);
 box(0,5.388,.045,7.92,.128,.75,oak,1);
 box(0,5.46,.043,7.91,.045,.774,gold,2);
 // sliding ladder
 group(-.26,0,.359,0,()=>{
 both(s=>{rod([s*.335,.05,1.117],[s*.335,4.9,0],.048,oak,1);ball(s*.335,4.915,0,.074,.074,.074,gold,2,10)});
 for(let i=0;i<12;i++)box(0,.23+i*.403,1.081-i*.093,.69,.053,.11,oak,1);
 rod([-3.82,4.783,.012],[3.79,4.783,.012],.046,gold)
 })
});
both(s=>shelf(s*3.373,.238,-3.683,2.149,5.05,8));
// Tufted vermilion wingback chairs.
function chair(x,z,a){
 group(x,0,z,a,()=>{
 let fabric=0xbb361d,edge=0xf68b46;
 both(s=>{
 for(let zz of [-.511,.507]){rod([.64*s,.01,zz],[.571*s,.41,zz],.056,wood,1,12,.093);cyl(.64*s,.069,zz,.067,.064,.12,gold,2)}
 });
 box(0,.415,0,1.404,.32,1.307,fabric,3,.133);
 box(0,.644,.056,1.218,.283,1.14,0xcf4523,3,.111);
 group(0,1.136,-.555,0,()=>{
 box(0,0,0,1.423,1.57,.346,fabric,3,.168);
 ball(0,.636,0,.7,.244,.169,fabric,3,28);
 for(let i=-2;i<=2;i++){
 ball(i*.228,.134,.157,.143,.564-.018*i*i,.082,0xb32a1c,3,14);
 for(let h of [-.096,.292])ball(i*.228,h,.236,.027,.027,.019,gold,2,9)}
 },0,-.153);
 both(s=>{
 box(s*.67,.781,0,.293,.682,1.388,fabric,3,.135);
 box(s*.65,1.339,-.474,.285,.925,.52,fabric,3,.141);
 cyl(s*.679,1.045,0,.195,.189,1.383,fabric,3,20,R);
 tor(s*.679,1.045,.697,.146,.012,edge,3,tau,0,0,24);
 ball(s*.679,1.045,.711,.048,.048,.026,gold,2,12);
 });
 box(0,.655,.632,1.094,.021,.02,edge,3);
 })
}
chair(3.01,-.935,-.837);chair(-3.394,2.205,2.191);
function sideTable(x,z){
 cyl(x,.828,z,.549,.515,.105,oak,1,40);cyl(x,.856,z,.557,.557,.023,gold,2,44);
 turn(x,0,z,[[0,0],[.392,.014],[.354,.085],[.154,.14],[.075,.23],[.113,.48],[.05,.563],[.161,.717],[.262,.8]],wood);
 lamp(x,.885,z,1.17);
}
sideTable(3.381,1.632);sideTable(-3.614,-.922);
pile(2.686,.036,1.843,.65,4);pile(2.527,.036,2.137,.48,2);
// Curved, split palm fronds. Each leaf is an actual ridged surface.
function palm(x,z,r){
 group(x,0,z,0,()=>{
 const prof=[[.01,0],[.274,0],[.34,.042],[.35,.148],[.398,.22],[.439,.643],[.468,.7],[.468,.761],[.401,.76],[.35,.617],[.01,.617]];
 turn(0,0,0,prof.map(p=>p.map(q=>q*r)),jade,10);
 for(let y of [.166,.635,.74])tor(0,y*r,0,(y<.2?.354:y<.7?.437:.463)*r,.021*r,gold,2,tau,R);
 for(let j=0;j<24;j++){
 let angle=j*2.399+rand()*.16, len=(j<10?.763:1.25)+rand()*.513,span=(j<10?.694:.27)+rand()*.335;
 let col=pick([0x317550,0x588c39,0x498633,0x144e3e,0x49905c,0x436222]);
 group(0,.61*r,0,angle,()=>{
 const pt=(t,b)=>[r*(.06+span*t*t),r*(len*(1.43*t-.43*t*t)-.444*Math.pow(t,5)+.06*Math.abs(b)),r*(b*.17*Math.pow(Math.max(0,sin(PI*t)),.77)+.084*t)];
 let vs=[],ix=[];
 for(let i=0;i<=12;i++){let t=i/12;
 for(let k of [-1,0,1])vs.push(...pt(t,k));
 if(i)for(let q of [0,1]){let a=(i-1)*3+q;ix.push(a,a+1,a+3,a+3,a+1,a+4)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(ix);g.computeVertexNormals();emit(g,0,0,0,col,12);
 detail(2,()=>curve(Array.from({length:8},(_,i)=>pt(i/7,0)),.006*r,0xa9b553,0,10));
 })
 }
 })
}
palm(-3.452,-2.461,1.25);palm(3.816,3.08,1.064);palm(-3.875,.56,.883);
// Hanging brass orreries at the two corners.
function planets(x,y,z,r){
 rod([x,y,z],[x,5.94,z],.011,bronze);
 ball(x,y,z,r,r,r,0xffae48,9,28);
 for(let i=0;i<3;i++)tor(x,y,z,r*(1.36+.36*i),.016,gold,2,tau,1.161+i*.87,i*.4);
 group(x,y,z,0,()=>{tor(0,0,0,r*2.93,.017,pale,2,tau,R);
 ball(2.93*r,0,0,r*.458,r*.458,r*.458,teal,10);ball(-2.93*r,0,0,r*.274,r*.274,r*.274,pale,2);},.411);
}
planets(-2.661,4.161,.641,.289);planets(3.01,3.767,1.974,.223);
// Round platform and a globe beside the workbench.
group(-2.99,0,.861,0,()=>{
 cyl(0,.768,0,.484,.484,.084,wood,1,36);
 both(s=>both(t=>rod([s*.3,.04,t*.3],[s*.21,.738,t*.21],.033,gold)));
 cyl(0,.857,0,.328,.291,.117,bronze,2,30);
 ball(0,1.428,0,.434,.434,.434,0x0c6671,10,32);
 tor(0,1.428,0,.521,.037,gold);
 group(0,1.428,0,0,()=>{
 for(let a=-2;a<=2;a++)tor(0,a*.151,0,Math.sqrt(.434**2-(a*.151)**2),.007,gold,2,tau,R);
 for(let i=0;i<7;i++)group(0,0,0,PI*i/7,()=>tor(0,0,0,.437,.007,gold));
 rod([0,-.558,0],[0,.558,0],.029,gold)
 },.46)
});
const lengths=I.map(i=>i.length),nv=V.length/12,ni=lengths.reduce((a,b)=>a+b);
console.log(nv,'vertices',lengths.map(i=>i/3),'triangles');
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
fs.writeFileSync('tmp/mesh',Buffer.concat([bytes(new Uint32Array([nv,ni,ni])),bytes(new Float32Array(V)),...I.map(i=>bytes(new Uint32Array(i)))]));
fs.writeFileSync('assets/model.bin',Buffer.concat([bytes(new Uint32Array([nv,...lengths.slice(0,3)])),bytes(new Float32Array(V)),...I.slice(0,3).map(i=>bytes(new Uint32Array(i)))]));
execFileSync('clang++',['-O3','-ffast-math','-std=c++17','-mcpu=native','bake.cpp','-o','tmp/bake']);
execFileSync('tmp/bake',[process.argv[2]||'112']);

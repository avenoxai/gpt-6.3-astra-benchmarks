import {T,scene,cam,u,PI,TAU,vec,rand,rr,sin,cos,abs,smooth,clamp,mix} from './engine.js'
import {stone,tile,ivory,dark,lapis,verd,brass,gold,fire,cyan,coal,red,group,mesh,triangles,bake,box,cyl,ball,ring,face,bar,spin,loft,seal} from './shape.js'
import {V,R,pitch,slope,EXIT,TOP,turn,rising,gap,raft,water,drop,slabs} from './sim.mjs'
export const hall=group(),first=group(hall,0,0,-R),wall=group(hall,0,0,-R),tower=group(hall),door=group(hall),deckObjs=[],gates=[],wheels=[],falls=[]
let colors=[0xa48060,0xca9e71,0xe2b781,0xd3a77a,0xbf9064,0xbd956e],rock=()=>colors[Math.floor(rand()*6)]
function path(g,w,len,id){
 let n=Math.ceil(len/1.65),a=len/n,wide=id===0?6:w>5?3:2,step=w/wide;
 box(g,0,-.98,0,w-.22,1.25,len-.13,lapis,.145)
 box(g,0,-.565,0,w+.07,.26,len+.012,brass,.044,1)
 box(g,0,-.41,0,w+.105,.095,len+.02,verd,.02)
 box(g,0,-1.59,0,w-.48,.24,len-.39,stone,.081)
 for(let j=0;j<n;j++){
 let z=-len*.5+(j+.5)*a
 for(let i=0;i<wide;i++)box(g,(i+.5-wide/2)*step,-.189,z,step-.015,.378,a-.026,rock(),.046)
 for(let d of [-1,1]){
 box(g,d*(w*.5-.214),.004,z,.254,.02,a-.015,lapis)
 box(g,d*(w*.5-.209),.018,z,.08,.014,a-.13,(j+1)%3?gold:fire,0,(j+1)%3?1:3)
 box(g,d*(w*.5-.412),.009,z,.045,.018,a-.07,brass,0,1)
 box(g,d*w*.5,-.96,z,.13,.53,.54,brass,.038,1).rotation.x=.785
 }
 }
 for(let d of [-1,1]){
 box(g,0,-.153,d*(len/2+.016),w-.16,.112,.058,fire,.015,3)
 box(g,0,.012,d*(len/2-.12),w-.4,.022,.076,gold,0,1)
 }
 if(id!==0&&id!==6){
 for(let j=0;j<len-1;j+=4.4){let z=len/2-.88-j
 for(let d of [-1,1]){let m=box(g,d*.242,.021,z,.566,.019,.082,gold,0,1);m.rotation.y=-d*.49}
 box(g,0,.023,z-.43,.19,.022,.19,fire,0,3).rotation.y=.785}
 }
 if(id===9){
 let s=seal(g,0,.02,0,2.19);s.rotation.x=-PI/2;s.scale.z=.086;
 for(let d of [-1,1]){
 for(let i=0;i<9;i++){
 let f=group(g,d*(w/2-.1),-.49,-3+i*.68);f.rotation.y=-d*.41
 box(f,d*(.58+.078*i),0,0,1.5+i*.14,.45,.58,i%2?verd:lapis,.086)
 box(f,d*(1.3+.14*i),0,0,.34,.47,.595,gold,.06,1)
 }
 box(g,d*2.92,.19,0,.2,.4,len-.3,brass,.065,1)
 }
 }
 return bake(g)
}
for(let [id,[a,b,x,w,y,k]] of slabs.entries()){
 if(id===12)break;
 let g=id<6?group(first,x,y,R-(a+b)*.5):id===6?group(hall,0,0,-82.4):id<=8?group(wall,x,0,-((a+b)*.5-R)/cos(pitch)):group(tower,x,y+k*(b-a)*.5,-(a+b)*.5)
 if(id>9)g.rotation.x=Math.atan(k)
 path(g,w,id===9?8.2:id===6?3.55:(b-a)*Math.hypot(1,k),id)
 deckObjs.push(g)
}
const plinth=group(first,.79,0,R-7.55)
for(let [h,w,y,c] of [[.19,.76,.095,stone],[.11,.67,.22,gold],[.68,.51,.61,lapis],[.06,.56,.87,brass],[.13,.66,1,stone],[.06,.69,1.1,gold]])box(plinth,0,y,0,w,h,w,c,.044,c===gold?1:0)
bake(plinth)
function flutedColumn(){
 let g=group()
 cyl(g,0,1.2,0,1.84,27.7,stone,0,16,2.15)
 for(let i=0;i<16;i++){
 let f=group(g);f.rotation.y=i*TAU/16
 box(f,0,2,1.957,.206,12,.14,i%2?lapis:brass,.058,i%2?0:1).rotation.x=-.011
 for(let j=0;j<3;j++)box(f,0,9.6+j*.61,1.93,.32,.36,.095,j===1?gold:verd,.02,1).rotation.z=PI/4
 }
 for(let [y,r,h,c] of [[-6,2.26,.48,lapis],[-5.65,2.22,.14,gold],[-4.28,2.18,.8,lapis],[8.7,2.09,.31,brass],[11.5,2.03,.15,gold],[12.3,2.15,1,lapis],[13,2.4,.22,brass],[14.9,3.2,.46,gold]]){
 cyl(g,0,y,0,r,h,c,c===gold||c===brass?1:0,24)
 }
 cyl(g,0,14,0,3.08,1.61,verd,0,24,2.21)
 box(g,0,15.85,0,6.8,1.54,6.8,stone,.21)
 return bake(g)
}
function jackal(){
 let g=group(),q=0x22303b
 box(g,0,-2,0,6,4.5,5,stone,.21)
 box(g,0,.18,0,6.25,.4,5.25,brass,.13,1)
 box(g,0,2.5,-.75,4,4,3.4,lapis,.25)
 loft(g,q,0,[[.4,1.7,1.32],[3.7,1.56,1.26],[4.4,1.32,.96],[6.9,2.1,1.23],[7.7,1.81,.94],[7.93,.62,.68]],10)
 for(let d of [-1,1]){
  box(g,d*1.04,2,1.26,1.42,3.72,1.56,q,.3)
  box(g,d*1.04,.72,1.89,1.63,.75,1.8,q,.178)
  bar(g,[d*2,7,.1],[d*2.09,4.7,.48],.69,q,0,.56)
  bar(g,[d*2.09,4.7,.48],[d*1.18,4.13,1.76],.56,q,0,.49)
  bar(g,[d*2.03,6.4,.16],[d*2.036,6.09,.214],.73,gold,1)
  ball(g,d*1.18,4.12,1.76,.58,.48,.72,q)
  box(g,d*1.4,8.52,-.19,.66,3.67,1.47,lapis,.17).rotation.z=d*.226
  for(let j=0;j<7;j++)box(g,d*(1.61-j*.068),7.42+j*.298,.589,.64,.097,.115,gold,0,1).rotation.z=d*.226
  loft(g,q,0,[[10,.55,.6,.0,d*.84],[11.26,.47,.46,-.14,d*1.03],[13.56,.022,.036,-.46,d*1.41]],6)
  bar(g,[d*.5,9.93,1.01],[d*1.116,10.12,.88],.092,fire,3)
 }
 for(let j=0;j<5;j++){let m=cyl(g,0,7.09+j*.19,.15,1.79-j*.21,.28,j%2?verd:gold,1,20);m.scale.z=.76;m.rotation.x=.31}
 face(g,0,6.6,1.51,.52,.2,gold,1);face(g,0,6.61,1.68,.32,.18,cyan,3)
 loft(g,q,0,[[7.64,.81,.72],[9.05,1.21,1.16],[10.03,1.47,1.32],[10.87,1.14,.88],[11.25,.67,.71]],10)
 box(g,0,9.32,1.59,1.27,.94,2.59,q,.258).rotation.x=.134
 box(g,0,9.16,2.81,1.1,.61,.4,coal,.1)
 cyl(g,0,10.44,0,1.44,.19,gold,1)
 return bake(g)
}
const column=flutedColumn(),guard=jackal();scene.remove(column,guard)
function place(p,src,x,y,z,ry=0,k=1){let g=src.clone();p.add(g);g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(k);return g}
let tomb=group(first)
for(let d of [-1,1]){
 for(let i=-2;i<8;i++){
 let z=R-i*12
 place(first,column,d*12.8,-.5,z)
 place(first,column,d*23,-1,z-4,0,1.77)
 if(i<7){
 place(first,guard,d*8.92,-1.21,z-4.25,-d*1.02,.81)
 box(tomb,d*10,-5,z-4.25,6.7,4,6.1,stone,.145)
 falls.push([d*6.4,-11,-i*12-5,29,2.35])
 }
 for(let j=0;j<12;j++)box(tomb,d*30.5,-10+j*3.25,z+(j%2)*6,5.5,3.243,11.95,rock(),.152)
 }
 box(tomb,d*12.8,17,40,6.2,2.8,119,stone,.22)
 box(tomb,d*9.7,16.8,40,.27,.39,118,gold,.04,1)
 box(tomb,d*23.5,28,40,24,4.3,124,lapis,.34)
 for(let i=0;i<11;i++){
 let g=group(tomb,d*6,-2.6+rr(-1,1),82-i*8.38);g.rotation.set(rr(-.3,.3),rr(-.2,.2),rr(-.45,.45))
 box(g,0,-3,0,3,5,6.75,stone,.16)
 box(g,0,-.34,0,3.15,.4,7.1,lapis,.12)
 }
}
box(tomb,0,4,110,72,56,4,lapis,.32)
box(tomb,0,-11.55,49,68,.92,134,0xce8952,0,4)
bake(tomb)
let wheelFace=group(wall,0,-2.12,-17.75);wheelFace.rotation.x=-PI/2
const base=group(wheelFace)
for(let d of [-1,1]){
 for(let i=0;i<10;i++){
 box(base,d*(20+rr(0,.45)),-16+i*3.59,-3,36,3.586,4,rock(),.105)
 }
 box(base,d*16,-24,-6,36,14,8,dark,.3)
 for(let i=0;i<4;i++)box(base,d*(22.4+i*3.52),0,-.14,2.92,42,2.3,i%2?stone:lapis,.14)
}
face(base,0,0,-1,18.46,.91,lapis,0,80)
ring(base,0,0,-.51,18.2,.28,gold,1,88)
spin(base,48,(g,i)=>{box(g,0,17.19,0,1.91,1.71,1,i%2?stone:tile,.13);box(g,0,17.19,.59,.21,1.12,.12,lapis,.016)})
bake(base)
for(let [i,r] of [15.92,12.94,9.36,5.8].entries()){
 let g=group(wheelFace,0,0,.09+i*.18);wheels.push(g);
 ring(g,0,0,0,r,.124,gold,1,88)
 ring(g,0,0,0,r-2.18,.22,brass,1,88)
 ring(g,0,0,0,r-.33,.054,i%2?fire:cyan,3,96)
 let num=i===0?48:i===1?36:24;
 spin(g,num,(q,j)=>{
 box(q,0,r-1.29,-.19,(r-1.43)*TAU/num-.055,1.87,.54,j%4===0?brass:i%2?lapis:dark,.072)
 box(q,0,r-1.33,.14,.18,.81,.16,j%3?gold:fire,.038,j%3?1:3).rotation.z=j%2?.65:-.65
 if(!(j%4))box(q,0,r-1.18,.16,.56,.57,.145,gold,.059,1).rotation.z=PI/4
 })
 bake(g)
}
for(let d of [-1,1]){
 let rail=group(wall)
 for(let i=0;i<18;i++){
 box(rail,d*3.41,-.67,-1-i*2,.96,1.32,1.95,i%2?lapis:brass,.097)
 box(rail,d*3.42,.024,-1-i*2,.26,.045,1.43,gold,0,1)
 }
 box(rail,d*4.12,-.69,-17.9,.18,.17,35.6,fire,0,3)
 place(rail,guard,d*9.66,-.52,-26,-d*.32,.73)
 bake(rail)
}
const lock=group(wall,0,.15,-4.76);lock.rotation.x=-PI/2
bake(seal(lock,0,0,0,2.1))
const shaft=group(tower)
for(let d of [-1,1]){
 for(let i=0;i<6;i++){
 let z=-110-13*i;
 place(tower,column,17*d,23,z,0,2.18)
 place(tower,guard,12.6*d,19,z,-d*1.26,1.52)
 falls.push([d*8.9,3,z-4.3,57,2.65])
 for(let j=0;j<12;j++)box(shaft,24*d,j*5.24,z+(j%2)*5,3,5.22,12.9,rock(),.14)
 for(let j=1;j<=4;j++){
 box(shaft,d*20,j*12.4,z,4,1.8,13,lapis,.07)
 box(shaft,d*17.89,j*12.4,z,.31,.31,13,fire,.04,3)
 }
 }
 for(let j=0;j<5;j++){
 let h=15+j*7.3
 box(shaft,15*d,h,-156,17,6.84,4.61,lapis,.32)
 box(shaft,15*d,h+3.53,-156,17.4,.24,4.83,gold,.04,1)
 }
}
for(let j=0;j<4;j++){
 let h=14+j*7.54,g=group(tower,0,h,-151.4);
 box(g,0,0,0,12,7.35,3.42,stone,.28);box(g,0,-3.45,1.7,12.51,.31,.34,brass,.04,1)
 let r=seal(g,0,0,1.89,3.16);bake(g)
}
bake(shaft)
let skylight=group(tower)
for(let d of [-1,1]){
 for(let j=0;j<11;j++){
 let z=-106-j*7
 box(skylight,14*d,60,z,23,3,6.94,lapis,.16)
 box(skylight,2.81*d,58.6,z,1,1,6.98,brass,.16,1)
 box(skylight,0,60,z,5,.38,7.002,0xffd282,0,3)
 if(j%2===0)box(skylight,0,58.1,z,28,1.3,.99,stone,.16)
 }
}
bake(skylight)
let arch=group(door,0,49,-184)
for(let d of [-1,1]){
 let q=group(arch)
 for(let i=0;i<9;i++){
 box(q,d*20,-19+4.44*i,0,33,4.43,5.92,rock(),.14)
 box(q,d*6,-19+4.44*i,3.2,2.2,4.42,.82,lapis,.094)
 box(q,d*6,-19+4.44*i,3.66,1.1,1.1,.14,gold,.05,1).rotation.z=PI/4
 }
 place(q,guard,d*9.38,-6,6,-d*.25,1.1)
 bake(q)
 let m=group(arch);gates.push(m)
 box(m,d*3.4,0,0,6.8,24,5.8,lapis,.23)
 box(m,d*.21,0,3,.41,24,.4,gold,.062,1)
 box(m,d*.04,0,3.24,.094,24,.16,fire,0,3)
 for(let j=0;j<17;j++)box(m,d*1.09,-11+j*1.43,3.04,.72,.72,.14,gold,.046,1).rotation.z=PI*.25
 bake(m)
}
let canopy=group(arch)
box(canopy,0,12,0,37,9,6.84,stone,.18)
box(canopy,0,7.36,0,34,.43,7,brass,.1,1)
seal(canopy,0,11,3.64,3.23)
box(canopy,0,-7.3,1,23,12,6.45,lapis,.12)
bake(canopy)
export const flood=group(tower)
let meshSand=mesh(flood,new T.PlaneGeometry(48,86,55,80),0xf2ac62,0,0,-140,4)
meshSand.rotation.x=-PI/2
const sandP=meshSand.geometry.attributes.position
export function interiors(p){
 let t=p.t,k=turn(t);wall.position.z=-R-.52*(1-k)
 hall.visible=p.s<195.4;first.visible=t<18.9;wall.visible=p.s<151;tower.visible=t>6.9;door.visible=t>7;
 first.rotation.x=-(PI/2-pitch)*k;wall.rotation.x=PI/2-(PI/2-pitch)*k
 lock.position.y=.19-1.12*smooth(12.9,14.4,t)
 for(let [i,w] of wheels.entries())w.rotation.z=(i%2?1:-1)*(.042*t+(1.24+i*.42)*k);
 for(let i=1;i<6;i++){let g=deckObjs[i],h=drop(i,t);g.position.y=slabs[i][4]-h;g.rotation.z=h*(i%2?1:-1)*.084;g.rotation.x=h*.075;g.visible=h<14}
 let a=raft(t),q=deckObjs[9];q.position.set(a.x,a.h,-a.s)
 gates[0].position.x=-gap(t);gates[1].position.x=gap(t)
 flood.position.y=water(t);u.sandY.value=water(t);
 if(t>14&&t<31){
 for(let i=0;i<sandP.count;i++){let x=sandP.getX(i),y=sandP.getY(i);sandP.setZ(i,.16*sin(x*1.41+t*3+sin(y))+.21*sin(y*.8+t*1.61+x*.39)+.06*sin(x*2-y*5+t*6))}
 sandP.needsUpdate=true;meshSand.geometry.computeVertexNormals()
 }
}

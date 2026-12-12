import {T,scene,cam,u,PI,TAU,vec,rand,rr,sin,cos,abs,smooth,clamp,mix,mat} from './engine.js'
import {stone,tile,ivory,dark,lapis,verd,brass,gold,fire,cyan,coal,red,group,mesh,triangles,bake,box,cyl,ball,ring,face,bar,spin,loft,seal} from './shape.js'
import {EXIT,TOP} from './sim.mjs'
const world=group(),monument=group(world,0,0,-166),baseY=TOP-(393-189)*.76,peak=TOP+.76*23,baseR=227,grade=-Math.atan(.76),factor=Math.hypot(.76,1)
let rocks=[0xe6a95e,0xffc782,0xda9657,0xeaad69,0xd69b57,0xf2c282]
const pick=()=>rocks[~~rr(0,rocks.length)]
const cap=group(monument)
function pyramidFace(p,front){
 let q=group(p,0,peak,0);q.rotation.x=grade
 for(let i=0;i<45;i++){
 let a=i*baseR/45,b=(i+1)*baseR/45
 let color=i<3?gold:i===3||i===4?lapis:pick(),kind=i<3?1:0;
 if(front&&i<=4)continue
 triangles(q,[-a,-.12,-a*factor,a,-.12,-a*factor,b,-.12,-b*factor,-a,-.12,-a*factor,b,-.12,-b*factor,-b,-.12,-b*factor],color,kind)
 for(let d of [-1,1]){
 let l=front?6.2:0;
 if(a<=l)continue
 let span=a-l,count=Math.ceil(span/11)
 for(let j=0;j<count;j++){
 box(q,d*(l+(j+.5)*span/count),-.42,-(a+b)*factor*.5,span/count-.09,.85,(b-a)*factor-.102,i<3?gold:i<5?lapis:pick(),.106,kind)
 }
 }
 if(!front||a>35)for(let d of [-1,1]){
 let w=front?7.8:0
 if(a>w)box(q,(a+w)/2*d,.061,-a*factor,a-w,.23,.33,i%5?stone:brass,.068,i%5?0:1)
 }
 }
 let g=group(q)
 for(let d of [-1,1]){
 bar(g,[0,0,0],[d*baseR,.13,-baseR*factor],1.19,brass,1,2.65,6)
 bar(g,[0,.9,0],[d*(baseR-5.4),1,-baseR*factor],.59,lapis,0,1.35,6)
 }
 if(front){
 for(let d of [-1,1]){
 for(let j=0;j<36;j++){
 let z=-(28+j*7.055);
 box(g,d*8.6,.064,z,1.92,.48,6.96,lapis,.073)
 box(g,d*8.6,.309,z,.51,.086,6.74,brass,.02,1)
 if(j%3===0)box(g,d*8.6,.36,z,.96,.116,.96,fire,.03,3).rotation.y=PI/4
 }
 for(let j=0;j<9;j++){
 let z=-(42+j*25.7),h=3.26+j*.71
 let pole=group(g,d*(12+j*.65),0,z)
 box(pole,0,h*.48,0,2.39,h,2.39,lapis,.105)
 box(pole,0,h*.86,0,2.51,.46,2.51,gold,.06,1)
 cyl(pole,0,h+1.18,0,.01,2.58,gold,1,4,1.74).rotation.y=PI/4
 box(pole,0,.35*h,1.249,.32,h*.56,.11,fire,0,3)
 }
 }
 }
 let emblem=group(q,0,.291,-151);emblem.rotation.x=-PI/2
 for(let d of [-1,1]){
 for(let i=0;i<15;i++){
 let h=i*2.72+2.75,dx=27+i*3.75
 let f=group(emblem,d*dx,27-h*.81,0)
 f.rotation.z=-d*(.35+i*.017)
 box(f,0,0,0,3.67,h+9,.67,lapis,.19)
 box(f,0,0,.25,.72,h+4,.3,gold,.08,1)
 }
 bar(emblem,[d*25,32,1],[d*95,9,1],2.36,brass,1,1.07)
 }
 if(!front)seal(emblem,0,0,1,34)
 else{
 for(let d of [-1,1])for(let i=0;i<20;i++){
 let a=.33+i*(PI-.66)/19,b=group(emblem,d*37*sin(a),37*cos(a),1)
 b.rotation.z=-d*a
 box(b,0,0,0,4.62,9,1,lapis,.24)
 box(b,0,0,.64,2.3,7,.44,i%3?gold:fire,.142,6)
 }
 }
 bake(q)
}
for(let i=0;i<4;i++){let p=group(monument);p.rotation.y=i*PI/2;pyramidFace(p,i===0)}
const road=group(monument,0,TOP,-23);road.rotation.x=grade
for(let i=0;i<93;i++){
 let z=-(i+.5)*2.76
 for(let j=0;j<6;j++){
 box(road,(j-2.5)*2.57,-.246,z,2.551,.492,2.738,pick(),.044)
 }
 for(let d of [-1,1]){
 box(road,d*6.96,.009,z,.35,.027,2.76,brass,0,6)
 if(i%4===0)box(road,d*5.9,.014,z,.65,.03,.65,lapis).rotation.y=.785
 }
}
bake(road)
const apex=group(cap,0,peak,0);apex.rotation.x=grade
for(let i=0;i<5;i++){
 let a=i*4.68,b=a+4.68;
 triangles(apex,[-a,0,-a*factor,a,0,-a*factor,b,0,-b*factor,-a,0,-a*factor,b,0,-b*factor,-b,0,-b*factor],i<3?gold:lapis,i<3?1:0)
 box(apex,0,.04,-b*factor,2*b,.41,.64,brass,.12,1)
}
box(cap,0,TOP+3,-23.36,10,6.28,1.3,lapis,.27)
box(cap,0,TOP+3,-24,3.2,6.2,.5,fire,.16,3)
bake(cap)
let land=group(world,0,baseY,0)
function elevation(x,z){
 let v=sin(x*.018+sin(z*.016)*1.3)*9+cos(z*.024+x*.016)*5+sin(x*.032+z*.048)*2+7
 let d=bed(x,z);
 let far=smooth(655,1200,Math.hypot(x,z+166)),height=(v+10*sin(x*.009+z*.012))*smooth(233,368,Math.max(abs(x),abs(z+166)))+far*(63+32*sin(x*.013)*cos(z*.02)+13*sin(x*.023+z*.014)+6*cos(z*.056+x*.069))-2
 return mix(-14,height,smooth(23,57,d))
}
let plane=mesh(land,new T.PlaneGeometry(3250,3250,365,365),0xf2b468,0,0,0,4);plane.rotation.x=-PI/2
const a=plane.geometry.attributes.position
for(let i=0;i<a.count;i++)a.setZ(i,elevation(a.getX(i),-a.getY(i)))
plane.geometry.computeVertexNormals()
let city=group(land)
function littlePyramid(x,z,w,h){
 let g=group(city,x,elevation(x,z)-7,z)
 cyl(g,0,h/2,0,.1,h,stone,0,4,w*Math.SQRT2).rotation.y=PI/4
 cyl(g,0,h*.922,0,.04,h*.165,gold,1,4,w*Math.SQRT2*.166).rotation.y=PI/4
 for(let d of [-1,1]){
 bar(g,[0,h,.1],[d*w,0,-w],.54,brass,1,1.24)
 }
}
for(let [x,z,w,h] of [[-288,-650,94,98],[275,-677,152,145],[479,-448,76,84],[402,166,113,118],[77,388,164,162],[-387,271,81,90],[-595,-321,131,128],[-624,83,97,95]])littlePyramid(x,z,w,h)
for(let d of [-1,1]){
 for(let i=0;i<15;i++){
 let z=-412-i*14,h=i%4===0?39:22
 let ob=group(city,d*26,1,z)
 box(ob,0,1,0,10,4,10,stone,.19)
 cyl(ob,0,h*.5,0,2.35,h,lapis,0,4,4.51).rotation.y=PI/4
 cyl(ob,0,h+3,0,0,6,gold,1,4,2.38).rotation.y=PI/4
 box(ob,0,h-1,0,3.67,1,3.67,gold,.12,1)
 }
}
function bankX(x){return -594-42*sin(x*.008)-8*cos(x*.018)}
function bed(x,z){return Math.abs(z-bankX(x))}
let river=mesh(land,new T.PlaneGeometry(2100,106,190,13),0x238e9e,0,-6.5,0,5);
let pts=river.geometry.attributes.position
for(let j=0;j<pts.count;j++){
 let x=pts.getX(j),d=pts.getY(j)
 pts.setXYZ(j,x,-6.5+.09*sin(x*.51+d*3),bankX(x)+d)
}
river.geometry.computeVertexNormals()
let grove=group(land)
function palm(x,z,H){
 let p=group(grove,x,elevation(x,z)-2,z),tx=rr(-2,2),tz=rr(-2,2)
 bar(p,[0,-2,0],[tx,H,tz],.49,0x714327,0,.26,6)
 for(let j=0;j<8;j++){
 let a=j*.785,r=H*.413,dy=rr(-.24,.18)*H,u=cos(a),v=sin(a)
 triangles(p,[tx,H,tz, tx+r*.55*u-.74*v,H+1.44,tz+r*.55*v+.74*u, tx+r*u,H+dy,tz+r*v, tx+r*u,H+dy,tz+r*v, tx+r*.56*u+.74*v,H+1.26,tz+r*.56*v-.74*u, tx,H,tz],j%2?0x21604c:0x508249)
 }
}
for(let i=0;i<286;i++){
 let x=rr(-735,710),z=bankX(x)+rr(38,88)*(i%2?1:-1)
 palm(x,z,rr(10,20))
}
for(let i=0;i<106;i++){
 let x=rr(-442,392),z=rr(-548,170)
 if(abs(x)<252&&abs(z+166)<249||abs(x)<40)continue
 palm(x,z,rr(12,18))
}
bake(grove)
for(let i=0;i<148;i++){
 let x=rr(-720,720),z=rr(-831,428)
 if(abs(x)<263&&abs(z+166)<253||bed(x,z)<91||abs(x)<42||x>85&&z<-509||x<-185&&x>-383&&z<-573||abs(x)>495&&abs(z)<408)continue;
 let y=elevation(x,z),h=rr(7,25),w=rr(18,48),d=rr(16,32)
 let temple=group(city,x,y,z)
 box(temple,0,-9,0,w+4,19,d+4,stone)
 box(temple,0,h*.33,0,w-4,h*1.28,d-4,pick())
 box(temple,0,h,0,w+2,2.24,d+1,brass)
 box(temple,0,h+1.67,0,w,1.22,d,pick())
 if(i%4===0){
 cyl(temple,0,h+4,0,w*.244,4,lapis,0,16)
 ball(temple,0,h+5,0,w*.239,w*.211,w*.239,i%8===0?brass:verd,1,12)
 }
 for(let d1 of [-1,1]){
 for(let k=-2;k<=2;k++){
 let l=k*w*.187
 cyl(temple,l,h*.42,d1*d*.49,1.07,h*1.07,ivory,0,7,1.34)
 box(temple,l,h*.36,d1*(d/2-1.8),w*.078,h*.7,.55,lapis)
 }
 box(temple,d1*(w*.5-1.65),h*.36,0,.65,h*.74,d*.38,lapis)
 }
}
bake(city)
const birds=[]
for(let j=0;j<42;j++){
 let g=group(land,rr(-210,220),rr(120,244),rr(-656,-344)),wings=[]
 for(let d of [-1,1]){
 let w=group(g);triangles(w,[0,0,0,d*.7,.14,.07,d*1.18,.02,.45,0,0,0,d*.63,.08,.38,d*1.18,.02,.45],dark);wings.push(w)
 }
 g.scale.setScalar(rr(1.51,3.6));birds.push({g,wings,x:g.position.x})
}
export function exterior(p){
 world.visible=p.s>124;cap.visible=p.s>198
 for(let [i,{g,wings,x}] of birds.entries()){
 g.position.x=x+12*(p.t-35);wings[0].rotation.z=-(wings[1].rotation.z=.42*sin(p.t*6.3+i*7))
 }
}

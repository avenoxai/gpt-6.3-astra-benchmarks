import * as T from './three.module.js'
import {PI,tau,V,group,mat,texture,box,oval,rod,tube,cyl,patch,geom,decal,shadow,label,bake,rand,obj,patina} from './form.js'
import {exhibit} from './planes.js'
const steel=0x929da3,gray=0x717e87,white=0xe2dfd3,black=0x111e2a,dark=0x34434f,red=0xc73626,gold=0xf7a625
const DECK=19
const hull=[[-161,.5],[-146,7],[-119,13],[-90,17],[-50,19],[42,20],[99,19],[131,17],[151,14]]
// Waterline to flight deck, with asymmetric overhangs.
const plan=[[-15,-161],[13,-161],[21,-134],[26,-88],[33,-68],[33,-46],[29,-42],[29,-13],[34,-8],[34,22],[30,26],[30,92],[32,98],[32,119],[23,142],[21,154],[-22,154],[-23,132],[-29,123],[-29,86],[-35,83],[-35,56],[-42,49],[-42,3],[-34,-8],[-33,-56],[-27,-62],[-24,-114]]
function surface(){
 let map=texture(1536,6144,(c,w,h)=>{
 c.fillStyle='#485159';c.fillRect(0,0,w,h)
 c.save();c.scale(w/80,h/320);c.translate(44,162)
 function line(x,z,X,Z,color,b=.12,d=[]){
 c.beginPath();c.setLineDash(d);c.strokeStyle=color;c.lineWidth=b;c.moveTo(x,z);c.lineTo(X,Z);c.stroke()}
 for(let i=-42;i<36;i+=3.8)for(let j=-162;j<163;j+=12.5){
 c.fillStyle=rand()>.5?'rgba(0,0,0,.04)':'rgba(255,255,255,.021)';c.fillRect(i,j,3.8,12.5)
 c.strokeStyle='#343c4399';c.lineWidth=.034;c.strokeRect(i,j,3.8,12.5)}
 for(let i=0;i<19000;i++){let x=rand()*80-44,z=rand()*320-162;line(x,z,x+.006,z+1+rand()*6,'#0f1e2911',.02+rand()*.091)}
 const chalk='#dbd7c8',amber='#efb444',rust='#bf4935'
 function edge(x,z,X,Z){
 line(x,z,X,Z,'#26313a',.83);line(x,z,X,Z,chalk,.72);line(x,z,X,Z,rust,.43,[2,1.4])}
 for(let i=0;i<plan.length;i++){let [x,z]=plan[i],[X,Z]=plan[(i+1)%plan.length]
 edge(x*.965,z*.983,X*.965,Z*.983)}
 c.save();c.rotate(-.126)
 for(let s of [-1,1]){
 line(-9+12*s,-80,-9+12*s,159,chalk,.324)
 line(-9+11.56*s,-80,-9+11.56*s,159,chalk,.107)}
 line(-9,-80,-9,158,'#23242b',.939)
 line(-9,-80,-9,158,amber,.361)
 line(-9,-80,-9,158,chalk,.22,[1.7,1.34])
 for(let i=0;i<580;i++){
 let x=-9+(rand()-.5)*12,z=-60+rand()*215
 line(x,z,x+rand()*.5-.25,z+rand()*21,'#171e2521',.06+rand()*.29)}
 for(let i=0;i<10;i++)line(-18+i*2,126,-18+i*2,131,chalk,.71)
 c.restore()
 for(let x of [-11,8]){
 for(let s of [-1,1]){
 line(x+s*.32,-151,x+s*.32,-37,'#1e262e',.206)
 line(x+s*.205,-150,x+s*.205,-37,'#acaa9d',.073)
 }
 line(x,-151,x,-37,amber,.156,[3,2])
 line(x-5,-36,x+5,-36,chalk,.33)}
 for(let z of [-112,-84,-58,-12,31,64,107]){
 line(10,z,28,z,amber,.167,[.5,.26]);line(10,z,10,z+16,chalk,.23)}
 c.fillStyle='#ece2cf';c.font='bold 14px Arial';c.textAlign='center';c.fillText('82',-.5,-131,18)
 for(let x=-40;x<35;x+=2.76)for(let z=-161;z<157;z+=2.733){
 c.fillStyle='#22282d';c.beginPath();c.arc(x,z,.142,0,tau);c.fill();c.fillStyle='#838787';c.fillRect(x-.083,z-.037,.166,.074)}
 c.restore()
 let im=c.getImageData(0,0,w,h),a=im.data
 for(let i=0;i<a.length;i+=4){let offset=(rand()-.5)*32+(rand()-.5)*15
 if(a[i]>120&&rand()<.19)offset-=79
 for(let j=0;j<3;j++)a[i+j]+=offset}
 c.putImageData(im,0,0)
 })
 return mat(0xffffff,.78,.18,{map,bumpMap:map,bumpScale:.079})
}
function railing(g,x,y,z,X,Z,r=.05){
 let n=Math.ceil(Math.hypot(X-x,Z-z)/2.15)
 for(let i=0;i<=n;i++){let t=i/n;cyl(g,gray,x+t*(X-x),y+.514,z+t*(Z-z),r,1.028,5)}
 for(let h of [.46,1])rod(g,steel,[x,y+h,z],[X,y+h,Z],r,5)
}
function bridge(base){
 let g=group(base,22.7,DECK,6)
 shadow(g,0,0,24,59)
 const win=mat(0x162a35,.172,.58,{envMapIntensity:1.4})
 box(g,steel,0,7,0,10.6,14,31)
 for(let s of [-1,1]){
 for(let k=0;k<4;k++){
 let x=-4+k*2.56
 box(g,gray,x,4.66,15.585,.163,9.318,.261)
 box(g,dark,x+.65,6.21,15.613,.904,.859,.197)
 box(g,steel,x+.643,6.19,15.74,.784,.64,.088)
 box(g,dark,x+.61,1.82,15.553,1.288,2.938,.112)
 box(g,gray,x+.61,1.798,15.68,1.085,2.654,.154)
 oval(g,black,x+.61,2.604,15.778,.229,.211,.042)
 }
 for(let k=0;k<14;k++)box(g,dark,s*5.321,8.075,k*2.11-14,.188,.561,1.199)
 for(let k=0;k<8;k++){let z=-14+.234*k;rod(g,gray,[s*5.482,0,z],[s*5.482,8.81,z],.064)}
 for(let k=0;k<7;k++){let z=-12.1+k*4.053
 box(g,gray,s*5.413,.876,z,.351,1.651,1.685)
 box(g,white,s*5.612,1.084,z,.071,.538,1.298)
 box(g,red,s*5.646,1.094,z,.041,.196,1.221)}
 }
 box(g,steel,0,4.715,16.18,11,.273,1.393);railing(g,-5.5,4.89,16.74,5.5,16.74)
 box(g,gray,.93,10,3,8.3,20,20.41)
 box(g,steel,1,16.3,-5,10,14,11)
 for(let [y,x,z,w,d] of [[9,0,1,13,36],[13,0,4,14.8,28],[17,-1,-6,15.9,22],[21,-1.3,-5,16.6,20.7],[25,-1,-5.8,14.2,18.6]]){
 box(g,gray,x,y-.351,z,w-.72,.82,d-.6);box(g,steel,x,y,z,w,.421,d);box(g,dark,x,y+.273,z,w,.13,d)
 for(let s of [-1,1]){
 railing(g,x+s*w/2,y+.31,z-d/2,x+s*w/2,z+d/2)
 railing(g,x-w/2,y+.31,z+s*d/2,x+w/2,z+s*d/2)
 for(let k=-d/2+1;k<d/2;k+=2.02)rod(g,gray,[x+s*3.2,y-2,z+k],[x+s*(w*.5-.622),y-.15,z+k],.127)
 }
 if(y>=13){
 box(g,steel,x,y-1.862,z,w-2.57,3.32,d-2.93)
 box(g,win,x,y-1.565,z,w-2.12,1.753,d-2.542)
 for(let s of [-1,1]){
 for(let i=-w/2+1.04;i<w/2-.94;i+=1.284)box(g,steel,x+i,y-1.544,z+s*(d/2-1.266),.115,2.013,.144)
 for(let i=-d/2+1.31;i<d/2-1;i+=1.414)box(g,steel,x+s*(w/2-1.06),y-1.544,z+i,.141,2.013,.128)}
 }}
 for(let s of [-1,1]){
 let a=decal(g,label('82','#f1ebdd','900 189px Arial'),s*5.34,5.021,-6,13.3,6.87);a.rotation.y=s*PI/2
 for(let j=0;j<4;j++){
 box(g,gray,s*5.39,4.67,3+j*2.84,.23,5.4,2.44)
 for(let i=0;i<11;i++)box(g,dark,s*5.52,2.39+i*.421,3+j*2.84,.2,.165,2.16)}
 for(let k=0;k<3;k++)cyl(g,gray,s*(1.64+k),24,10.3,1,14,14)
 }
 for(let [x,z,h,w] of [[-4,-10,25,1.48],[4,-11,25,1.04],[-5,2,25,1.16],[3,1,25,2],[-3,16,13,1.76],[4,15,13,1.4]]){
 cyl(g,steel,x,h+1,z,w*.645,2.11);oval(g,white,x,h+2.33,z,w,w*1.05,w)}
 for(let [x,z,y,H] of [[0,-4,25,21],[0,11,19,23]]){
 for(let s of [-1,1])for(let f of [-1,1]){
 let at=k=>[x+s*(2.41-k*1.94),y+k*H,z+f*(2.131-k*1.68)]
 rod(g,gray,at(0),at(1),.18)
 for(let i=0;i<6;i++){
 let a=at(i/6),b=at((i+1)/6)
 b[0]=2*x-b[0];rod(g,steel,a,b,.076)
 b[0]=2*x-b[0];b[2]=2*z-b[2];rod(g,steel,a,b,.084)}
 }
 for(let i=0;i<4;i++){
 let a=y+H*(.338+.193*i),w=6-i*.844
 box(g,dark,x,a,z,w*2,.34,3.21)
 for(let s of [-1,1]){cyl(g,gray,x+s*w*.874,a+1.8,z,.067,3.61);oval(g,white,x+s*w*.874,a+.681,z,.357,.428,.357)}
 railing(g,x-w,a,z+1.5,x+w,z+1.5)
 }
 cyl(g,gray,x,y+H,z,.163,11)
 for(let n=0;n<3;n++)box(g,n===2?red:white,x,y+H+3+n*.864,z,.239,.822,.243)
 }
 for(let j=0;j<20;j++){let x=rand()*10-5,z=rand()*14-13;cyl(g,gray,x,26.75,z,.046,rand()*9+4,6)}
}
function tractor(){
 let g=group(),yellow=0xffa724
 shadow(g,0,0,3.31,5.61)
 box(g,dark,0,.469,0,1.966,.485,3.96);box(g,yellow,0,.879,0,2.056,.641,3.713)
 box(g,yellow,.583,1.381,.33,.858,.47,2.55)
 box(g,black,-.424,1.55,.672,.593,.695,.13);box(g,black,-.424,1.244,.337,.6,.163,.644)
 for(let s of [-1,1])for(let k of [-1,1]){
 cyl(g,black,s*.937,.403,k*1.262,.41,.318,18).rotation.z=PI/2
 cyl(g,steel,s*1.11,.403,k*1.262,.216,.046,12).rotation.z=PI/2
 box(g,white,s*.671,.94,k*1.866,.358,.155,.03)}
 for(let i=0;i<5;i++)box(g,dark,1.029,1.24,.62+i*.133,.042,.373,.07)
 cyl(g,red,.596,1.723,1.112,.135,.23)
 box(g,dark,0,.58,-2,2.076,.19,.18)
 box(g,gray,0,.432,2.18,.39,.168,.54)
 box(g,dark,0,.978,-1.868,.821,.367,.051)
 for(let j=0;j<7;j++)box(g,gray,(j-3)*.103,.99,-1.906,.041,.32,.03)
 for(let s of [-1,1]){
 box(g,white,s*1.023,.98,0,.056,.137,3.451)
 box(g,black,s*.756,.913,1.847,.337,.245,.12)
 box(g,red,s*.757,.915,1.921,.23,.14,.045)
 for(let j=0;j<3;j++)box(g,dark,s*(.527+j*.172),.717,-2.083,.092,.267,.033).rotation.z=.482
 for(let k of [-1,1]){
 let hub=cyl(g,black,s*1.144,.403,k*1.262,.091,.069);hub.rotation.z=PI/2
 for(let j=0;j<6;j++){let a=j*PI/3
 cyl(g,dark,s*1.146,.403+.154*Math.sin(a),k*1.262+.154*Math.cos(a),.025,.037,6).rotation.z=PI/2}
 box(g,gray,s*.941,1.208,k*1.262,.269,.067,1.086)}
 }
 rod(g,dark,[-.477,1.13,-.869],[-.477,1.603,-.547],.047)
 obj(g,new T.TorusGeometry(.205,.027,6,20),black,-.477,1.592,-.532).rotation.x=-1.06
 for(let j=0;j<4;j++)box(g,0xd5881b,1.054,.824,-.43+j*.273,.022,.216,.118)
 return bake(g)
}
export function carrier(){
 let ship=group(),g=group(ship)
 const outline=hull.map(([z,w])=>[w,z]).concat(hull.slice().reverse().map(([z,w])=>[-w,z]))
 const edge=([x,z],y)=>[x*(y<0?.89:1)+Math.sign(x)*Math.max(0,y)*.236,y,z-y*.144]
 for(let i=0;i<outline.length;i++){
 let a=outline[i],b=outline[(i+1)%outline.length]
 for(let [m,y,h] of [[0x56292a,-8,-1.23],[0x1d2c36,-1.23,1.11],[0x637381,1.11,8],[0x7b8994,8,16.8]]){
 patch(g,m,edge(a,y),edge(b,y),edge(b,h),edge(a,h))}
 for(let k=0;k<Math.abs(b[1]-a[1])*1.2;k++){
 let t=rand(),c=a.map((u,j)=>u*(1-t)+b[j]*t),d=[c[0]+Math.sign(c[0])*.07,c[1]],e=[d[0],d[1]+rand()*.235]
 let h=6+rand()*9
 patch(g,[0x6c7980,0x707b81,0x78858d,0x576670][k%4],edge(d,h),edge(e,h),edge(e,h-rand()*5-1))}
 }
 for(let i=0;i<plan.length;i++){
 let a=plan[i],b=plan[(i+1)%plan.length],mid=[(a[0]+b[0])*.5,(a[1]+b[1])*.5]
 let cut=([x,z],y,r)=>[r*x,y,r*z]
 for(let [y,h,r,u,m] of [[19,17.8,1,1,steel],[17.8,15.9,1,.99,dark],[15.9,8,.99,.585,gray]]){
 patch(g,m,cut(a,y,r),cut(a,h,u),cut(b,h,u),cut(b,y,r))}
 let R=1.021
 railing(g,a[0]*R,17.16,a[1]*R,b[0]*R,b[1]*R,.067)
 patch(g,gray,cut(a,17.07,.998),cut(b,17.07,.998),cut(b,17.07,R),cut(a,17.07,R))
 let count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3.22)
 for(let j=0;j<count;j++){
 let t=(j+.5)/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
 rod(g,steel,[x,16.17,z],[x*.618,8.63,z*.612],.193,5)
 box(g,j%4===0?gold:white,x,18.43,z,.292,.237,.362)}
 }
 let top=new T.ShapeGeometry(new T.Shape(plan.map(([x,z])=>new T.Vector2(x,-z))))
 top.rotateX(-PI/2)
 for(let i=0;i<top.attributes.uv.count;i++)top.attributes.uv.setXY(i,(44+top.attributes.position.getX(i))/80,1-(162+top.attributes.position.getZ(i))/320)
 obj(g,top,surface(),0,DECK,0)
 for(let s of [-1,1]){
 for(let [z,x,l] of [[-70,23,24],[-20,26,32],[31,26,31],[76,26,33],[108,24,19]]){
 let u=group(g,x*s,11.45,z)
 box(u,gray,0,0,0,4.49,6.23,l+1.32)
 box(u,black,s*2.27,.57,0,.19,4.852,l-.4)
 for(let j=-l/2+.98;j<l/2;j+=2.281){
 box(u,steel,s*2.55,.543,j,.714,5.388,.328)
 box(u,dark,s*2.496,-2.86,j,1.66,.493,2.385)}
 railing(u,s*3.33,-2.63,-l/2,s*3.33,l/2)
 for(let j=0;j<l/3;j++){
 cyl(u,white,s*3.06,-1.621,(j-l/6)*2.3,.495,1.932,10).rotation.x=PI/2
 for(let k of [-1,1])cyl(u,gray,s*3.06,-1.621,(j-l/6)*2.3+k*.63,.515,.156,10).rotation.x=PI/2}
 }
 for(let [x,z] of [[21,-108],[33,-48],[35,67],[29,118],[19,144]]){
 let u=group(g,s*x,15,z)
 box(u,steel,0,-.56,0,6.01,.831,8.642)
 box(u,gray,-s,0,0,2.965,2.575,6.41)
 cyl(u,steel,s,1.32,0,1.183,2.67);oval(u,white,s,2.727,0,1.326,1.495,1.326)
 railing(u,s*2.868,0,-4.173,s*2.868,4.173)
 rod(u,steel,[-s*2,-7,0],[s*2,-.45,0],.544)
 }
 }
 box(g,gray,0,9.86,149,31,11,6)
 box(g,steel,0,14.61,152.95,33,.29,3.21)
 railing(g,-16.5,14.81,154.39,16.5,154.39)
 for(let j=-15;j<=15;j+=1.3){
 box(g,black,j,15.76,153.01,.84,.81,.23)
 box(g,steel,j,15.76,152.65,1.1,1.85,.69)
 rod(g,gray,[j,14.48,154.28],[j,12.146,151.7],.098)
 }
 for(let s of [-1,1]){
 box(g,steel,s*12,8,152.338,5.55,.29,2.087)
 box(g,dark,s*12,10.726,152.03,4.79,4.61,.451)
 railing(g,s*9.36,8.154,153.27,s*14.72,153.27)
 for(let j=0;j<7;j++)box(g,gray,s*12,8.56+j*.531,152.342,4.57,.381,.208)
 for(let j=0;j<9;j++)cyl(g,steel,s*(10.2+j*.512),6,152.647,.195,2.951,8)
 }
 box(g,black,0,10.48,152.25,17.74,6.812,.78)
 for(let i=-2;i<=2;i++)box(g,steel,i*3.843,10.5,152.781,.51,7.215,.606)
 box(g,steel,0,6.624,153.38,24,.5,4.188);railing(g,-12,6.87,155.44,12,155.44)
 bridge(g)
 // Festival staff watching the aircraft. Staggered poses give the eye a human measure of the deck.
 for(let [x,z,coat] of [[15,27,red],[14.1,28.1,0xff6c18],[11,34,white],[-14,102,gold],[-12.76,103.1,gold],[22,74,0xff6424],[23.3,73.6,gold],[18,-73,white],[-20,-25,gold],[-21,-26,red]]){
 let b=group(g,x,DECK,z)
 b.rotation.y=1.38+rand()*.81
 shadow(b,0,0,1.17,1.062)
 let fabric=0x212c36
 oval(b,coat,0,1.181,0,.268,.383,.162)
 cyl(b,coat,0,1.156,0,.199,.484)
 for(let s of [-1,1]){
 let foot=[s*.165,.101,s*.073],knee=[s*.137,.5,-.029]
 rod(b,fabric,[s*.115,.969,.014],knee,.116);rod(b,fabric,knee,foot,.098)
 oval(b,black,foot[0],.089,foot[2]-.049,.105,.095,.165)
 oval(b,coat,s*.207,1.367,0,.109,.111,.119)
 rod(b,coat,[s*.218,1.35,0],[s*.306,1.156,-.14],.084)
 rod(b,fabric,[s*.306,1.156,-.14],[s*.16,1.531,-.238],.072)
 rod(b,white,[s*.14,1.424,.119],[s*.112,1.004,.122],.024)
 oval(b,black,s*.143,1.58,-.239,.063,.063,.079)
 oval(b,black,s*.144,1.592,.01,.054,.09,.069)
 }
 cyl(b,black,0,1.449,0,.084,.185)
 oval(b,0xa97155,0,1.598,-.01,.134,.161,.139)
 oval(b,white,0,1.687,0,.161,.116,.184)
 box(b,black,0,1.596,-.218,.281,.095,.153)
 }
 bake(g);patina(g,19,.039)
 const cat=exhibit(true),hornet=exhibit(false),tow=tractor()
 let serials=[0,0]
 function park(prototype,x,z,angle){
 let a=prototype.clone();ship.add(a)
 if(prototype!==tow){
 let cat=prototype!==hornet, num=String((cat?114:208)+serials[+cat]++)
 let mark=label(num,'#233345','bold 177px Arial')
 let patches=a.children.filter(o=>o.material.transparent&&o.material.map&&o.material.map.image.width===512)
 if(patches.length)patches[0].material=mark
 }
 a.position.set(x,DECK,z);a.rotation.y=angle*PI/180}
 for(let [j,x,z,r] of [
 [1,18,117,84],[1,18,101,84],[1,18,85,87],[0,19,64,106],[0,19,49,106],
 [0,-17,132,-55],[0,-18,114,-55],[1,-22,66,-59],[1,-27,41,-58],[1,-27,23,-58],[1,-27,5,-58],
 [0,19,-23,68],[0,19,-39,68],[0,19,-55,68],[1,-20,-39,-51],[1,-19,-57,-53],[0,12,-95,57],[0,11,-110,57]
 ])park(j?cat:hornet,x,z,r)
 for(let [x,z,r] of [[10,130,30],[23,76,4],[13,32,33],[10,24,-14],[-22,98,-15],[-15,-22,66],[21,-69,25],[15,-78,-64],[-23,85,4],[23,133,30]])park(tow,x,z,r)
 return ship
}

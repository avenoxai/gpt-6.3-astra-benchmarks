import {T,scene,cam,u,PI,TAU,vec,rr,sin,cos,abs,sqrt,smooth,clamp,mix} from './engine.js'
import {stone,tile,ivory,dark,lapis,verd,brass,gold,fire,cyan,coal,red,group,mesh,triangles,bake,box,cyl,ball,ring,face,bar,spin,loft,seal} from './shape.js'
import {V,R,pitch,slope,EXIT,TOP,turn,rising,gap,raft,water,drop,slabs} from './sim.mjs'
const skin=0xb8673d,cloth=0xf5dfae,cloak=0xe42815,leather=0x572a1a,boot=0x3b2020,blue=0x163147
const actor=group(),trunk=group(actor),chest=group(trunk),neck=group(trunk,0,.58,-.008),mask=group(neck),pelvis=group(actor),parts=[],cloths=[];
const disk=bake(seal(scene,0,0,0,.235))
loft(chest,cloth,2,[[-.08,.175,.124],[.062,.151,.116],[.204,.168,.125],[.378,.245,.163,-.022],[.489,.229,.128],[.548,.094,.084]],20)
loft(chest,blue,2,[[.116,.175,.128],[.19,.18,.129],[.28,.204,.147,-.01]])
for(let d of [-1,1]){
 bar(chest,[d*.158,.5,.081],[-d*.119,.15,.122],.033,leather,2)
 bar(chest,[d*.158,.5,-.101],[-d*.119,.15,-.144],.034,leather,2)
 ball(chest,d*.23,.466,0,.136,.096,.172,brass,1)
 ball(chest,d*.225,.495,0,.145,.073,.169,gold,1)
 bar(chest,[d*.048,.496,-.14],[d*.229,.48,-.123],.024,gold,1)
 box(chest,d*.127,.378,-.163,.069,.082,.026,gold,.008,1).rotation.z=-.65*d
}
for(let i=0;i<4;i++){
 let m=ball(chest,0,.482+i*.032,-.022,.235-i*.017,.066,.181,cloak,2);m.rotation.z=(i%2?1:-1)*.136
}
bake(chest)
ball(mask,0,.126,0,.151,.181,.157,skin,5)
loft(mask,cloak,2,[[-.064,.139,.127,.042],[.041,.188,.172,.02],[.193,.195,.193,.017],[.276,.164,.147,.01],[.323,.103,.12,.028],[.341,.056,.06,.036]],24)
ball(mask,0,.14,-.125,.153,.134,.084,boot,5)
ball(mask,0,.154,-.144,.136,.11,.083,skin,5)
for(let d of [-1,1]){
 let x=d*.059
 ball(mask,x,.158,-.219,.037,.013,.012,ivory,5)
 ball(mask,x-d*.005,.158,-.228,.014,.015,.007,coal,5)
 bar(mask,[x-d*.035,.18,-.223],[x+d*.04,.191,-.203],.011,coal,2,.006)
 ball(mask,d*.14,.139,-.125,.04,.134,.077,cloak,2).rotation.z=d*.14
 ring(mask,d*.165,.063,-.084,.039,.008,gold,1,16)
 ball(mask,d*.169,.016,-.084,.014,.024,.014,cyan,1)
}
ball(mask,0,.071,-.13,.159,.076,.106,0x862318,2)
ball(mask,0,.03,-.073,.187,.069,.162,red,2).rotation.z=.137
for(let i=0;i<3;i++){
 let m=ball(mask,0,.244+i*.027,.007,.196-.013*i,.052,.209-i*.017,i===0?0xbd2113:cloak,2);m.rotation.z=i===1?.23:-.141
}
let hood=ring(mask,0,.226,.001,.193,.011,gold,1);hood.rotation.x=PI/2-.076;hood.scale.y=1.1
box(mask,0,.223,-.217,.066,.066,.021,gold,.009,1).rotation.z=PI/4
ball(mask,0,.224,-.231,.019,.022,.011,verd,1)
bake(mask)
ball(pelvis,0,0,0,.201,.134,.152,blue,2)
for(let j=0;j<3;j++){
 loft(pelvis,j===1?leather:gold,j===1?2:1,[[.008+.05*j,.189,.141],[.008+.05*j+(j===1?.053:.024),.195,.146]])
}
box(pelvis,0,.068,-.148,.147,.104,.042,brass,.015,1)
box(pelvis,0,.068,-.171,.062,.062,.032,verd,.008,1).rotation.z=.785
for(let d of [-1,1]){
 box(pelvis,d*.184,.01,.05,.099,.152,.14,leather,.019,2)
 box(pelvis,d*.192,.04,.12,.102,.072,.034,brass,.01,1)
}
bake(pelvis)
for(let d of [-1,1]){
 let a=group(actor),b=group(actor),shoe=group(actor),arm=group(actor),bracer=group(actor),hand=group(actor);
 loft(a,blue,2,[[-.046,.094,.098],[.04,.121,.122],[.225,.113,.115],[.36,.111,.107],[.427,.072,.074],[.478,.064,.062]])
 loft(a,blue,2,[[.014,.135,.137],[.159,.14,.142],[.21,.127,.132]])
 for(let i=0;i<3;i++)cyl(a,0,.16+i*.018,0,.141-i*.004,.012,i===1?blue:gold,1)
 loft(b,boot,2,[[-.056,.074,.074],[.069,.078,.081],[.14,.082,.087],[.328,.055,.057],[.442,.06,.062]])
 for(let i=0;i<5;i++)cyl(b,0,.113+i*.059,0,.088-i*.006,.025,i%2===0?leather:brass,i%2===0?2:1).rotation.x=.135
 ball(b,0,.016,-.062,.072,.086,.043,brass,1)
 loft(shoe,boot,2,[[-.083,.079,.155,-.057],[-.016,.08,.151,-.064],[.011,.073,.086],[.064,.059,.063]])
 loft(shoe,0x211819,2,[[-.103,.082,.158,-.055],[-.078,.084,.164,-.055]])
 box(shoe,0,-.038,-.173,.148,.062,.092,brass,.021,1)
 loft(arm,skin,5,[[-.04,.069,.069],[.04,.076,.076],[.173,.067,.065],[.292,.052,.05]])
 cyl(arm,0,.093,0,.083,.138,cloth,2,14,.104)
 cyl(arm,0,.166,0,.084,.032,gold,1);cyl(arm,0,.219,0,.072,.035,brass,1)
 loft(bracer,skin,5,[[-.036,.052,.047],[.078,.063,.063],[.277,.039,.042]])
 cyl(bracer,0,.167,0,.051,.18,lapis,2,12,.068)
 for(let i=0;i<4;i++)cyl(bracer,0,.078+i*.057,0,.071-i*.005,i===1?.012:.027,gold,1)
 ball(hand,0,0,0,.053,.067,.051,leather,2)
 for(let i=0;i<4;i++)ball(hand,.028*d,-.039,-.038+i*.024,.027,.037,.014,skin,5,8)
 ball(hand,-d*.032,.004,-.046,.021,.043,.021,skin,5)
 for(let g of [a,b,shoe,arm,bracer,hand])bake(g)
 parts.push({d,a,b,shoe,arm,bracer,hand})
}
const axis=vec(0,1,0)
function connect(m,a,b,l){
 let u=b.clone().sub(a);m.position.copy(a);m.scale.y=u.length()/l;m.quaternion.setFromUnitVectors(axis,u.normalize())
}
function joint(a,b,pole,l,r){
 let axis=b.clone().sub(a),dist=Math.max(axis.length(),.001);axis.normalize()
 let x=(l*l-r*r+dist*dist)/(2*dist);
 return a.clone().addScaledVector(axis,x).addScaledVector(pole.addScaledVector(axis,-pole.dot(axis)).normalize(),sqrt(Math.max(0,l*l-x*x)))
}
function fabric(type,d,col,w,ln){
 let N=25,M=6,geo=new T.PlaneGeometry(1,1,M-1,N-1),m=mesh(actor,geo,col,0,0,0,2)
 m.frustumCulled=false;cloths.push({type,d,w,ln,geo,N,M})
}
fabric(1,-1,cloak,.21,1.58);fabric(1,1,0xb72112,.102,1.26);fabric(2,-1,cloth,.193,.58);fabric(2,1,cloth,.19,.64)
export function pose(p){
 let {s,x,y,t,phase,idx}=p,
 slide=smooth(188.8,192.1,s),stand=smooth(82,84,s)*(1-smooth(14.36,15,t)),ride=smooth(19.88,20.21,t)*(1-smooth(24.15,24.56,t)),
 jump=smooth(0,.139,p.air)*(idx===-1?1-.91*smooth(4.81,9.26,-p.vy):0),land=smooth(0,.064,t-p.land)*(1-smooth(.064,.263,t-p.land)),reach=smooth(.38,.93,t)*(1-smooth(1.04,1.45,t)),
 run=clamp(Math.hypot(p.vs,p.vx)/6)*(1-slide)*(1-jump),k=idx>=0?slabs[idx][5]:0,
 lean=p.lean,wind=run+.34*jump+1.21*slide+.51*ride+.27*stand,
 breath=sin(t*4),arc=clamp(p.air/.82),bob=.934-.046*cos(2*phase-1.26)*run+.014*breath-.134*land-(.172+.046*sin(t*4))*stand-(.121+.054*sin(t*3))*ride-.425*slide-.052*reach-.058*jump;
 actor.position.set(x,y,-s);actor.rotation.y=-Math.atan2(p.vx,Math.max(3,p.vs))*.61+slide*.77+ride*.41;u.hero.value.copy(actor.position)
 let twist=sin(phase+.64)*run;
 pelvis.position.set(-.032*twist,bob,0);pelvis.rotation.set(.052,twist*.16,-.063*twist)
 trunk.position.set(-.023*twist,bob,0)
 trunk.rotation.set(-.12-.19*run-.185*jump+.146*slide-.14*land-.29*stand-.19*reach,-twist*.303-reach*.43+.3*stand-.46*slide,-.176*lean+(.11+.107*sin(3.6*t))*ride-.37*slide)
 neck.rotation.set(.071+.07*run+.32*stand+.122*ride,-.71*reach+.186*twist-.44*ride-.5*slide+.14*stand+.23*ride*cos(t*3),.025*breath)
 trunk.updateMatrix()
 for(let {a,b,shoe,d,arm,bracer,hand} of parts){
 let z=((phase/TAU+(d>0?.5:0))%1),q=clamp((z-.243)/.757),stride=z<.243?mix(-.493,.508,z/.243):.508+.219*sin(q*TAU)-1.001*smooth(.14,.98,q),
 rise=.54*powArc(q), foot=vec(d*.134,.105+rise,-d*.12)
 foot.z=mix(foot.z,stride,run);foot.y=.105+rise*run-foot.z*k
 foot.lerp(vec(d*.24,.106,d*.29),stand).lerp(vec(d*.22,.108,-d*.245),ride)
 foot.lerp(vec(d*.194,d===-1?.42+.214*sin(arc*PI):.22+.271*sin(arc*PI),d===-1?-.51+.57*arc:.67-.19*arc),jump)
 foot.lerp(vec(d*.246,d===1?-.38:.035,d===1?-.68:-.29),slide)
 let hip=vec(d*.111,bob-.012,0);hip.z=-d*twist*.028;
 let knee=joint(hip,foot,vec(d*.2,0,-1),.463,.46)
 connect(a,hip,knee,.465);connect(b,knee,foot,.448)
 shoe.position.copy(foot);shoe.rotation.set(Math.atan(k)-rise*1.62*run-jump*(d===1?1.1:.25)+slide*.4,d*-.047,0)
 let shoulder=vec(.221*d,.433,0).applyMatrix4(trunk.matrix)
 let swing=d*cos(phase-.66)*run,goal=shoulder.clone().add(vec(d*(.089+.04*run),-.53+.247*run-.164*swing,-.07-.203*run+.338*swing))
 goal.lerp(vec(d*(.42+.23*sin(arc*PI)),bob+.24+d*.143+.239*cos(arc*PI),d*(.412-.381*arc)),jump)
 goal.lerp(vec(d*(.56+.042*sin(5*t)),bob+.162+.06*sin(4.6*t+d)+.36*stand*(d>0?1:.2),d*.217-.47*stand),stand*.92+ride*.82)
 goal.lerp(vec(d*.56+.028,bob+.065-d*.295,d>0?.22:-.41),slide)
 if(d===1)goal.lerp(vec(.575,1.32,clamp(s-7.45,-.42,.38)),reach)
 let el=joint(shoulder,goal,vec(d*.34,-.45,1),.312,.296)
 connect(arm,shoulder,el,.299);connect(bracer,el,goal,.29)
 hand.position.copy(goal);hand.quaternion.copy(bracer.quaternion)
 }
 for(let {type,d,w,ln,geo,N,M} of cloths){
 let pos=geo.attributes.position,base=type===1?vec(.107*d,.54,.11).applyMatrix4(trunk.matrix):vec(.119*d,bob+.076,.129)
 for(let i=0;i<N;i++){
 let r=i/(N-1),wave=sin(r*6.8-t*9+d)*(.033+.04*r),tail=type===1?1:0
 let X=base.x+d*r*(tail?.39:.073)+r*(sin(t*5-5*r)*.081-.21*lean*r)
 let Y=base.y+(tail?(-.115-.41*(1-wind)-.19*r)*r+wave*r+.63*slide*r:-r*.58+.186*r*wind+.35*slide*r+sin(phase+d*1.5)*.044*r)
 let Z=base.z+ln*r*(tail?.38+.62*wind:.19+.55*wind)+.082*sin(r*PI)
 for(let j=0;j<M;j++){
 let f=j/(M-1)-.5,fold=.031*cos(f*7+r*4+t*4)
 pos.setXYZ(i*M+j,X+w*f*(1-r*.16),Y+fold+f*sin(r*6-t*6)*.081,Z+fold*.56-abs(f)*.034)
 }}
 pos.needsUpdate=true;geo.computeVertexNormals()
 }
 disk.position.set(.79,1.501+.044*sin(t*5),-7.55)
 let grip=parts[1].hand.position.clone().applyMatrix4(new T.Matrix4().makeRotationY(actor.rotation.y)).add(actor.position)
 let back=vec(0,.301,.189).applyMatrix4(trunk.matrix).applyAxisAngle(axis,actor.rotation.y).add(actor.position)
 if(p.caught){
 let pull=smooth(.93,1.45,t);disk.position.lerp(grip,smooth(.88,1,t)).lerp(back,pull);disk.position.x+=.18*sin(PI*pull)
 disk.position.y+=.185*sin(PI*pull)
 disk.quaternion.copy(actor.quaternion).multiply(trunk.quaternion)
 disk.rotateY(1.21*(1-pull))
 }else disk.rotation.set(0,1.23,.37*t)
 disk.scale.setScalar(mix(.31,.227,smooth(.94,1.46,t)));u.spark.value=.92*Math.exp(-(((t-1.08)*5)**2))
}
function powArc(q){return Math.pow(Math.max(0,sin(PI*Math.pow(q,.754))),1.36)}

import {T,M,A,mat,basic,rand,rng,pick,group,V,set,mesh,box,cy,tor,rod,hose,batch,pi,sign,canvas,shade,plane} from './craft.mjs'
import {deck,clamp} from './sim.mjs'
const sides=[-1,1]
function tire(p,x,z,r,w){
 const pivot=group(p,x,r,z),wheel=group(pivot),s=Math.sign(x),{rubber,black,grey,chrome,steel,yellow}=M
 const pts=[[.50,-.92],[.76,-1],[.924,-.99],[.983,-.85],[.997,-.67],[.997,.67],[.983,.85],[.924,.99],[.76,1],[.50,.92],[.48,-.92]].map(([a,b])=>new T.Vector2(r*a,w*b/2))
 mesh(wheel,new T.LatheGeometry(pts,64),rubber).rotation.z=pi/2
 for(let n of sides){
   tor(wheel,0x191c1b,n*w*.497,0,0,r*.82,.004,'x')
   tor(wheel,grey,n*w*.485,0,0,r*.55,.011,'x')
   tor(wheel,0x111313,n*w*.22,0,0,r*.984,.006,'x')
 }
 for(let j=0;j<24;j++){
   const a=j*pi/12
   const b=box(wheel,0x282927,s*w*.504,.906*r*Math.cos(a),.906*r*Math.sin(a),.002,.003,.014)
   b.rotation.x=a
 }
 for(let i=0;i<44;i++){
  let an=2*pi*i/44
  for(let n of sides){
   const tread=group(wheel,n*w*.216,Math.cos(an)*r*.993,Math.sin(an)*r*.993);tread.rotation.x=an
   box(tread,0x252524,0,0,0,w*.42,.006,r*.107).rotation.y=n*.275
  }
 }
 cy(wheel,black,0,0,0,r*.545,w*.911,'x',48)
 cy(wheel,steel,s*w*.398,0,0,r*.47,w*.11,'x',40)
 cy(wheel,grey,s*w*.446,0,0,r*.351,.032,'x',32)
 cy(wheel,black,s*w*.462,0,0,r*.21,.046,'x',32)
 cy(wheel,yellow,s*w*.53,0,0,r*.138,.027,'x',24)
 for(let i=0;i<8;i++) cy(wheel,chrome,s*w*.536,Math.cos(i*pi/4)*r*.302,Math.sin(i*pi/4)*r*.302,.012,.024,'x',6)
 batch(wheel)
 return {pivot,wheel,r,x,z}
}
function safety(p,x,y,z,w,h,a=0){
 let m=basic(0xffffff,{map:canvas(512,80,(c,w,h)=>{
   c.fillStyle='#f8ab12';c.fillRect(0,0,w,h);c.fillStyle='#191c1b'
   c.transform(1,0,-.7,1,0,0);for(let i=0;i<610;i+=80)c.fillRect(i,0,40,h)
 })})
 return plane(p,m,x,y,z,w,h,a)
}
function body(p){
 const {black,grey,yellow,red,chrome,steel,rubber}=M
 box(p,black,0,.31,.81,1.14,.38,1.72,.09)
 box(p,grey,0,.21,.86,1.18,.13,1.02,.028)
 box(p,yellow,0,.705,1.095,1.20,.57,1.12,.085)
 box(p,black,0,.993,1.045,1.19,.084,.87,.033)
 // cast counterweight with inset grille
 box(p,yellow,0,.785,1.64,1.31,.69,.88,.184)
 box(p,yellow,0,.404,1.893,1.173,.49,.39,.115)
 box(p,black,0,.401,2.064,.722,.22,.069,.036)
 for(let i=0;i<5;i++)box(p,grey,0,.332+i*.034,2.105,.68,.011,.018,.004)
 box(p,grey,0,1.107,1.61,1.19,.12,.756,.042)
 box(p,black,0,1.023,2.032,1.115,.17,.09,.037)
 plane(p,sign('NORD','#d98d16','#191c1e',3.8,.84),0,.789,2.083,.586,.154)
 safety(p,0,.588,2.081,.762,.062)
 cy(p,black,0,.23,2.091,.064,.05,'z')
 cy(p,steel,0,.23,2.12,.03,.018,'z')
 box(p,rubber,0,.437,.349,1.056,.085,.861,.015)
 const panel=sign('E 25   /   04','#212527','#faf4de',5,.65)
 const lamp=mat(0xfe3513,.24,.16,{emissive:0xcd0a03,emissiveIntensity:.66})
 for(let s of sides){
  box(p,yellow,s*.504,.722,-.01,.32,.11,.735,.039)
  box(p,black,s*.504,.661,-.01,.33,.056,.661,.014)
  box(p,grey,s*.587,.315,.636,.144,.14,.64,.024)
  for(let j=0;j<11;j++)box(p,steel,s*.631,.391,.392+j*.047,.088,.009,.023)
  box(p,yellow,s*.575,.602,1.073,.144,.46,.43,.028)
  box(p,black,s*.61,.994,1.044,.086,.064,.66,.009)
  box(p,black,s*.605,.883,1.087,.12,.158,.569,.013)
  plane(p,panel,s*.668,.89,1.087,.504,.11,s*pi/2)
  for(let j=0;j<5;j++)box(p,black,s*.651,.482+j*.051,1.021,.009,.019,.204,.004)
  for(let j=0;j<4;j++)cy(p,steel,s*.657,.761,j*.091+.929,.009,.021,'x',6)
  for(let j=0;j<4;j++)box(p,black,s*.654,.73+j*.044,1.646,.01,.017,.213,.004)
  box(p,black,s*.539,.802,.318,.09,.235,.293,.021)
  box(p,grey,s*.527,.743,.283,.104,.054,.442,.013)
  box(p,black,s*.531,1.712,1.368,.104,1.146,.119,.013).rotation.x=-.054
  box(p,grey,s*.53,1.45,.037,.082,1.64,.105,.012).rotation.x=.092
  box(p,black,s*.537,2.259,.716,.116,.09,1.563,.021)
  box(p,black,s*.551,1.32,1.44,.071,.40,.068,.01)
  box(p,lamp,s*.433,1.027,2.086,.185,.086,.026,.01)
  for(let i=1;i<7;i++)box(p,red,s*.433,1.027,2.096+i*.0001,.175,.004,.009).position.y=.99+i*.011
  box(p,0xf7c997,s*.276,1.024,2.08,.093,.074,.015)
  for(let j=0;j<4;j++)cy(p,steel,s*.649,.478+j*.087,1.212,.011,.008,'x',6)
  hose(p,grey,[[s*.538,.91,-.03],[s*.556,1.01,.128],[s*.556,1.351,.15],[s*.538,1.462,.039]],.021)
  box(p,black,s*.496,2.119,.027,.203,.128,.162,.02)
  box(p,mat(0xeaf9ff,.26,.08,{emissive:0xd9edff,emissiveIntensity:3}),s*.496,2.119,-.059,.159,.087,.02,.009)
  box(p,black,s*.685,1.886,.18,.041,.264,.142,.015).rotation.y=s*-.6
  rod(p,grey,[s*.534,1.916,.08],[s*.695,1.945,.2],.013)
 }
 // cab controls
 box(p,black,0,.854,.037,.805,.328,.226,.045)
 box(p,black,.362,.87,.243,.285,.244,.184,.032)
 box(p,rubber,.353,.989,.275,.24,.058,.16,.018)
 for(let x of [.261,.342,.423])cy(p,rubber,x,1.024,.284,.034,.09)
 box(p,black,-.225,.67,.061,.239,.52,.271,.041)
 box(p,grey,0,1.033,.063,.906,.137,.306,.033)
 box(p,rubber,0,1.132,.972,.701,.198,.586,.073)
 box(p,rubber,0,1.425,1.238,.707,.616,.184,.083).rotation.x=.126
 for(let s of sides)box(p,black,s*.324,1.461,1.174,.103,.556,.22,.05).rotation.x=.126
 for(let i=0;i<7;i++)box(p,0x232526,0,1.238+i*.061,1.124+i*.008,.475,.049,.024,.009)
 box(p,black,0,1.816,1.333,.401,.207,.154,.053)
 const column=group(p,-.207,1.014,.096)
 column.rotation.x=.58
 cy(column,black,0,.184,0,.06,.424)
 cy(column,grey,0,.368,0,.077,.086)
 plane(p,sign(' 12.4   ▰▰▰▱ ','#0e222a','#7bded5',3),.127,1.106,.136,.247,.086,0,-1.08)
 for(let j=0;j<3;j++){
  const x=.262+j*.081
  rod(p,chrome,[x,.858,.225],[x,1.253-j*.042,.371],.012)
  box(p,j===0?yellow:black,x,1.24-j*.042,.371,.06,.104,.061,.025)
  box(p,rubber,j*.173-.25,.53,.237,.114,.045,.146,.012).rotation.x=.49
 }
 for(let i=0;i<8;i++)box(p,grey,(i-3.5)*.132,2.277,.72,.062,.051,1.461,.009)
 for(let z of [-.026,1.45])box(p,black,0,2.24,z,1.137,.119,.111,.011)
 cy(p,black,.391,2.348,1.358,.091,.065)
 cy(p,mat(0xe8800b,.2,.24,{emissive:0xfc6500,emissiveIntensity:1.2}),.391,2.432,1.358,.067,.13,'y',24)
 safety(p,0,2.244,1.509,.71,.059)
}
function forkBlade(p,x){
 let pts=[[0,0],[-1.025,0],[-1.15,.027],[-1.15,.041],[-1.02,.045],[0,.045]]
 let path=new T.Shape(pts.map(([z,y])=>new T.Vector2(-z,y)))
 let blade=mesh(p,new T.ExtrudeGeometry(path,{depth:.104,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2}),M.steel,x-.052,0,-.17)
 blade.rotation.y=pi/2
 box(p,M.grey,x,.379,-.137,.112,.756,.066,.009)
 box(p,M.black,x,.758,-.084,.124,.053,.135,.009)
 cy(p,M.chrome,x,.812,-.062,.019,.065)
}
export function forklift(scene){
 const truck=group(scene),fixed=group(truck),{black,grey,yellow,chrome,steel,rubber}=M
 body(fixed);batch(fixed)
 const wheels=[],mast=group(truck,0,.25,-.45),stage=group(mast),rail=group(mast),car=group(mast),chains=[],pipes=[]
 for(let s of sides){
  wheels.push(tire(truck,s*.518,0,.349,.262),tire(truck,s*.501,1.53,.262,.20))
  for(let z of [0,1.53])shade(truck,s*.51,.006,z,.55,.68,2)
  box(rail,grey,s*.432,1.003,.067,.109,2.272,.124,.009)
  for(let z of [.004,.128])box(rail,black,s*.436,1.003,z,.155,2.284,.03,.005)
  box(stage,grey,s*.331,1.014,.056,.079,2.236,.096,.008)
  box(stage,steel,s*.323,1.014,-.006,.083,2.236,.018,.004)
  box(stage,black,s*.336,1.014,.11,.128,2.236,.026)
  for(let j=0;j<14;j++){
    const u=.068+.146*j
    box(rail,steel,s*.492,u,-.016,.01,.024,.002)
    box(rail,0x14171a,s*.436,u,.126,.019,.048,.008)
   }
   for(let y of [.136,.462,.956,1.65,2.01]){
     cy(stage,steel,s*.387,y,.061,.032,.033,'x',22)
     cy(stage,chrome,s*.406,y,.061,.014,.026,'x',6)
   }
   cy(rail,black,s*.211,.594,.081,.065,1.38)
  cy(rail,steel,s*.211,1.27,.081,.071,.072)
  cy(stage,chrome,s*.211,1.376,.081,.039,1.354)
  cy(stage,grey,s*.224,2.038,.024,.084,.096,'x',28)
  cy(stage,chrome,s*.224,2.038,.024,.043,.11,'x')
  for(let y of [.19,.696]){
   cy(car,steel,s*.379,y,-.012,.075,.133,'x',24)
   cy(car,chrome,s*.458,y,-.012,.027,.033,'x',6)
   box(car,grey,s*.394,y,-.054,.176,.199,.052,.007)
  }
  box(car,black,s*.552,.563,-.081,.052,.988,.061,.009)
  forkBlade(car,s*.303)
  const chain=group(mast,s*.217,0,-.066)
  cy(chain,black,0,-1.35,0,.012,2.7)
  for(let i=0;i<84;i++){
   for(let a of sides)box(chain,steel,a*.013,-i*.032,0,.004,.028,.016)
   cy(chain,grey,0,-i*.032+.01,0,.006,.036,'x',8)
  }
  batch(chain);chains.push(chain)
  for(let j=0;j<2;j++){
   let x=s*(.275-.033*j)
   const curve=new T.CatmullRomCurve3([V(x,0,0),V(x,1,0),V(x,2,0)])
   const pipe=mesh(mast,new T.TubeGeometry(curve,30,.012,7,false),rubber)
   pipes.push({pipe,x,j})
   cy(car,steel,x,.55,.055+j*.032,.018,.067,'y',6)
  }
  hose(rail,rubber,[[s*.31,.11,.14],[s*.276,.405,.17],[s*.284,.94,.151],[s*.273,1.225,.19],[s*.251,1.271,.082]],.014)
  for(let y of [.12,.79,1.6,2.02])cy(rail,steel,s*.521,y,.066,.021,.026,'x',6)
 }
 for(let y of [.044,2.091])box(rail,black,0,y,.078,.94,.102,.097,.01)
 box(stage,grey,0,2.088,.055,.736,.089,.123,.008)
 for(let y of [.143,.703,1.038])box(car,grey,0,y,-.062,1.16,y===1.038?.051:.105,.079,.008)
 for(let j=-3;j<=3;j++)box(car,black,j*.138,.87,-.057,.022,.292,.042,.004)
 for(let j=-9;j<=9;j++)box(car,steel,j*.059,.761,-.058,.028,.009,.073)
 batch(stage);batch(rail);batch(car)
 const badge=sign('⚠   2.5 t','#e9b236','#121c22',3.26,.78)
 for(let s of sides){
   plane(mast,badge,s*.438,1.652,.151,.096,.035)
   plane(mast,badge,s*.438,1.737,-.013,.092,.032,pi)
 }
 const steering=group(truck,-.207,1.386,.34);steering.rotation.x=.58
 const rim=group(steering)
 tor(rim,rubber,0,0,0,.169,.019)
 cy(rim,black,0,0,0,.058,.057)
 for(let j=0;j<3;j++){let el=group(rim);el.rotation.y=j*pi*2/3;box(el,grey,0,0,.092,.036,.016,.134,.006)}
 cy(rim,black,.169,.047,0,.026,.073)
 const beacon=basic(0xffae26);beacon.color.multiplyScalar(4)
 const bloom=canvas(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   for(let [k,col] of [[0,'white'],[.127,'#ffffffa0'],[.5,'#ffffff19'],[1,'#ffffff00']])g.addColorStop(k,col)
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const spot=(x,y,z,w,color)=>{
   let obj=new T.Sprite(new T.SpriteMaterial({color,map:bloom,opacity:.45,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
   truck.add(obj);set(obj,x,y,z);obj.scale.set(w,w*.84,1);return obj
 }
 for(let s of sides)spot(s*.496,2.117,-.088,.59,0xd8f2ff)
 const warning=spot(.391,2.442,1.358,.856,0xff8821);warning.material.depthTest=true
 cy(truck,beacon,.391,2.431,1.358,.069,.064)
 shade(truck,0,.004,.812,2.7,3.61,1);shade(truck,0,.005,.67,1.75,2.86,2)
 const shadows=sides.map(x=>shade(truck,x*.303,.004,-1.156,.24,1.57,1))
 for(let shadow of shadows)shadow.material=shadow.material.clone()
 const chainMask=new T.Plane(V(0,1,0),0)
 const lowerChain=mat(0x37383b,.45,.53,{clippingPlanes:[chainMask]})
 for(const ch of chains)ch.traverse(o=>{if(o.isMesh)o.material=lowerChain})
 function update(s){
  set(truck,s.x,0,s.z);truck.rotation.y=s.a
  mast.rotation.x=s.t;stage.position.y=s.h*.504;car.position.y=s.h-.25
  steering.children[0].rotation.y=s.steer*3.25
  for(let {pivot,wheel,r,x,z} of wheels){
   pivot.rotation.y=z?-Math.atan(Math.tan(s.steer)/(1+x*Math.tan(s.steer)/1.53)):0
   wheel.rotation.x=-(s.dist+x*s.a)/r
  }
  chainMask.constant=-(s.h+.42)
  for(let ch of chains)ch.position.y=2.035+s.h*.504+((s.h*.496)%.032)
  for(let {pipe,x,j} of pipes){
    const top=1.698+s.h*.50+j*.042,bot=s.h+.311,z=.055+j*.032
    let geo=new T.TubeGeometry(new T.CatmullRomCurve3([V(x,bot,z),V(x,bot+(top-bot)*.72,z),V(x,top,z+.012),V(x,top+.097,z+.105),V(x,top,z+.181),V(x,.902,z+.181),V(x,.17,z+.164)]),30,.011,7,false)
    const old=pipe.geometry
    for(let k of ['position','normal']){old.attributes[k].copyArray(geo.attributes[k].array);old.attributes[k].needsUpdate=true}
    old.computeBoundingSphere()
  }
  beacon.color.set(0xff9118).multiplyScalar(1.9+6*Math.pow(Math.max(Math.cos(s.time*7),0),4))
  warning.material.opacity=.16+.51*Math.pow(Math.max(Math.cos(s.time*7),0),4)
  for(let o of shadows)o.material.opacity=.55*clamp(1-s.h/.23,0,1)
 }
 return {truck,update}
}

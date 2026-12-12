import * as THREE from 'three'

// The arena. Both rigs are built in sagittal coordinates, facing +Z.
export function makeDuel(scene) {
 const V=(...p)=>new THREE.Vector3(...p), {sin,cos,PI,exp,sqrt,max,min,abs,pow}=Math, TAU=PI*2;
 let seed=183194;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const group=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();p.add(g);g.position.set(x,y,z);return g}
 const stage=group(scene);stage.name='Karşılaşma'
 const a=group(stage),b=group(stage),chest=group(a),gFace=group(a),spine=group(b),lFace=group(b),gJaw=group(gFace),lJaw=group(lFace);
 const fur=new THREE.MeshStandardMaterial({flatShading:true,vertexColors:true,roughness:.9});
 const data=new Map(),geo=[0,1,2].map(i=>new THREE.IcosahedronGeometry(1,i));
 geo.push(new THREE.ConeGeometry(1,2,7).toNonIndexed(),new THREE.CylinderGeometry(1,1,2,8).toNonIndexed());
 const up=V(0,1,0);
 function solid(p,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,k=1,taper=0){
  if(!data.has(p))data.set(p,{pos:[],rgb:[]});
  const {pos,rgb}=data.get(p),m=new THREE.Matrix4().compose(V(x,y,z),rx?.isQuaternion?rx:new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(w,h,d)),q=geo[k].attributes.position,C=new THREE.Color(c),u=V();
  let lum=1;
  for(let n=0;n<q.count;n++){
    if(n%3===0)lum=.93+rand()*.13
    u.fromBufferAttribute(q,n);u.x*=1+taper*u.y;u.z*=1+taper*u.y;u.applyMatrix4(m)
    pos.push(u.x,u.y,u.z);rgb.push(C.r*lum,C.g*lum,C.b*lum)
  }
 }
 function between(p,c,A,B,r,r2=r,k=1,taper=0,len=1){
  const u=V(...A),v=V(...B),mid=u.clone().lerp(v,.5),axis=v.clone().sub(u);
  solid(p,c,...mid.toArray(),r,axis.length()*.5*len,r2,new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()),0,0,k,taper)
 }
 function spike(p,c,A,B,r,d=r){between(p,c,A,B,r,d,3)}
 function limb(p,c,r,top=.9,bottom=.66){
   const g=group(p);
   solid(g,c,0,.5,0,r,.744,r*.98,0,0,0,2,(bottom-top)*.7)
   solid(g,c,0,.87,0,r*bottom,.307,r*bottom,0,0,0,1,-.09)
   solid(g,c,0,.12,0,r*top,.312,r*top,0,0,0,1,.12)
   return (A,B)=>{g.position.copy(A);const dir=B.clone().sub(A);g.scale.y=dir.length();g.quaternion.setFromUnitVectors(up,dir.normalize())}
 }
 const warm=0xffecc7,ivory=0xfff6d5,ink=0x160f17,gum=0x5c1d27,pink=0xb54b50;
 const G=0x34394a,Gd=0x222331,Gh=0x52576a,Gs=0x747989,skin=0x4a424b,nose=0x272331;
 // Silverback. Keel, folded deltoids, heavy cheek ruffs, paired brow ridges.
 solid(chest,G,0,-.25,-.11,.82,.98,.6,-.14,0,0,2,.19)
 solid(chest,Gh,0,.19,-.29,1.02,.86,.6,.3,0,0,2,-.14)
 solid(chest,Gs,0,.11,-.52,.8,.68,.37,.21)
 solid(chest,Gd,0,-.22,.28,.76,.81,.36,.21)
 solid(chest,G,0,.45,.06,.72,.64,.57)
 solid(chest,Gd,0,-.88,-.25,.66,.5,.53)
 const black=0x0e0b12,amber=0xe58e30
 solid(gFace,Gd,0,.06,-.05,.55,.62,.51,-.12,0,0,2)
 solid(gFace,G,0,.28,-.13,.47,.47,.41,-.23,0,0,2)
 solid(gFace,Gh,0,.45,-.14,.32,.296,.29,-.14)
 for(let i=-2;i<=2;i++)spike(gFace,Gh,[i*.09,.59,.08],[i*.093,.702+.115*cos(i*.71),-.2],.12)
 solid(gFace,skin,0,.11,.27,.48,.38,.26)
 solid(gFace,ink,0,.11,.41,.406,.187,.15)
 solid(gFace,Gd,0,-.11,.44,.35,.243,.25)
 solid(gFace,skin,0,-.108,.495,.32,.195,.239,-.17,0,0,2)
 solid(gFace,nose,0,.005,.645,.236,.13,.126,-.14,0,0,2)
 solid(gFace,black,0,-.243,.5,.29,.069,.201)
 solid(gFace,ink,0,-.304,.363,.219,.179,.114)
 solid(gFace,nose,0,-.232,.592,.23,.043,.112)
 gJaw.position.set(0,-.177,.294)
 solid(gJaw,skin,0,-.118,.198,.3,.146,.243)
 solid(gJaw,ink,0,-.052,.22,.278,.081,.222)
 solid(gJaw,pink,0,-.012,.234,.191,.061,.147)
 const ga=[],gl=[]
 for(const s of [-1,1]){
  solid(chest,G,s*.382,.102,.391,.587,.457,.307,.12,-s*.2,s*.18,2)
  solid(chest,Gh,s*.79,.36,.02,.6,.49,.48,0,0,-s*.27)
  solid(gFace,Gd,s*.514,.015,.027,.15,.195,.122,.18,s*.28)
  solid(gFace,skin,s*.535,.026,.092,.09,.107,.075)
  solid(gFace,G,s*.393,-.103,.18,.186,.3,.217,-.1,s*.2,-s*.24)
  for(let j=0;j<3;j++)spike(gFace,G,[s*(.32+.055*j),-.021,.255-.094*j],[s*(.43+.06*j),-.42+.034*j,.251-.147*j],.143)
  solid(gFace,amber,s*.193,.111,.523,.084,.062,.047,0,0,.21*s,2)
  solid(gFace,black,s*.185,.115,.553,.048,.052,.029)
  solid(gFace,0xffffff,s*.171,.135,.578,.014,.014,.008)
  solid(gFace,Gd,s*.214,.227,.445,.264,.096,.154,.04,s*.19,s*.25,2)
  solid(gFace,G,s*.226,.29,.39,.25,.083,.111,.01,s*.14,s*.22)
  solid(gFace,black,s*.103,.012,.746,.063,.041,.022,-.1,.26*s,-.42*s)
  for(let j=0;j<3;j++)solid(gFace,warm,s*(.026+j*.049),-.252,.645-j*.012,.034,.042,.047)
  spike(gFace,ivory,[s*.188,-.245,.596],[s*.176,-.345,.647],.045)
  spike(gJaw,ivory,[s*.201,-.075,.293],[s*.189,.051,.32],.04)
  const hand=group(a),foot=group(a),shoulder=group(a),elbow=group(a)
  ga.push({s,hand,shoulder,elbow,arm:limb(a,G,.406),fore:limb(a,Gd,.35,1,.55)})
  gl.push({s,foot,thigh:limb(a,G,.376),calf:limb(a,Gd,.24)})
  solid(shoulder,G,0,0,0,.515,.551,.507,0,0,0,2)
  solid(shoulder,Gh,.026*s,.172,-.033,.477,.426,.462)
  for(let j=0;j<4;j++)spike(shoulder,j%2?G:Gh,[s*(.26+.072*sin(j)),.158,-.31+j*.185],[s*(.44+.092*sin(j)),-.49+.11*cos(j),-.42+.19*j],.186)
  solid(elbow,Gd,0,0,0,.362,.376,.363)
  solid(hand,Gd,0,.074,0,.29,.27,.314)
  solid(hand,skin,0,-.024,.053,.293,.236,.27)
  solid(foot,nose,0,.013,.031,.237,.18,.418)
  for(let j=0;j<4;j++){
   const x=s*(j-1.5)
   solid(hand,skin,x*.119,-.119,.17-.025*x*x,.094,.146,.143,.08,0,-.02*x)
   solid(hand,nose,x*.119,-.184,.242-.022*x*x,.065,.055,.046)
   solid(foot,skin,x*.102,-.041,.31-.041*x*s,.076,.096,.148)
  }
  solid(hand,skin,-s*.222,-.038,.22,.115,.171,.113,.5,0,s*.4)
 }
 // Lion: double-layered russet mane, cheek fans, whisker roots and articulated jaw.
 const gold=0xe89a3e,clay=0xc46829,buff=0xf9bc60,milk=0xffda92,
 rust=0x994320,umber=0x63291e,red=0xc15b24,tea=0x451c19;
 solid(spine,gold,0,0,0,.492,.543,1.339,0,0,0,2)
 solid(spine,gold,0,.02,.443,.545,.632,.877,0,0,0,2)
 solid(spine,gold,0,.028,-.829,.474,.538,.617,0,0,0,2)
 solid(spine,milk,0,-.245,.089,.419,.349,.998)
 solid(spine,clay,0,.333,-.16,.302,.178,1.009)
 solid(spine,rust,0,.18,.853,.655,.77,.597,-.3,0,0,2)
 solid(lFace,umber,0,-.057,-.24,.808,.88,.628,.23,0,0,2)
 for(let j=0;j<2;j++)for(let i=0;i<19;i++){
  const u=(i+j*.53)*TAU/19,dx=sin(u),dy=cos(u),rad=.865+rand()*.145-j*.14;
  const c=([umber,rust,tea,rust][i%4]),f=j?.15:-.18;
  const end=[dx*rad,dy*rad-.157-.13*max(0,-dy),f-.44-.18*rand()]
  between(lFace,j?[rust,red,rust,clay][i%4]:c,[dx*.386,dy*.397-.046,f+.088],end,.208,.21,1,-.47,1.44)
  spike(lFace,j?rust:c,[dx*.621,dy*.63-.097,f-.096],[end[0]*1.09,end[1]*1.06-.065,end[2]-.067],.171)
 }
 solid(lFace,gold,0,.05,.048,.556,.609,.532,.11,0,0,2)
 solid(lFace,buff,0,.142,.228,.454,.456,.386,-.16,0,0,2)
 solid(lFace,gold,0,.028,.455,.204,.318,.271,-.51,0,0,2)
 solid(lFace,ink,0,-.197,.532,.302,.097,.297)
 lJaw.position.set(0,-.122,.254)
 solid(lJaw,warm,0,-.14,.308,.259,.131,.294,-.029,0,0,2)
 solid(lJaw,gum,0,-.091,.28,.253,.094,.31)
 solid(lJaw,pink,0,-.052,.308,.174,.064,.194)
 solid(lFace,gum,0,-.304,.348,.222,.242,.163)
 const legs=[]
 for(const s of [-1,1]){
  solid(lFace,tea,s*.494,.467,.019,.197,.233,.15,0,s*.52,-s*.3)
  solid(lFace,clay,s*.506,.468,.079,.154,.177,.128,0,s*.49,-s*.3)
  solid(lFace,umber,s*.512,.457,.125,.117,.129,.101,0,s*.48,-s*.3)
  solid(lFace,gold,s*.361,-.01,.21,.239,.352,.29,.27,s*.29,.24*s)
  for(let j=0;j<3;j++)spike(lFace,j===2?milk:buff,[s*.356,.085-j*.118,.281],[s*(.673-.041*j),-.135-j*.16,.195],.15)
  solid(lFace,milk,s*.235,.091,.514,.151,.126,.087,0,s*.37,s*.28)
  solid(lFace,tea,s*.236,.115,.548,.14,.086,.07,0,s*.38,s*.23,2)
  solid(lFace,0xffc752,s*.23,.12,.584,.082,.065,.051,0,s*.37,s*.22,2)
  solid(lFace,ink,s*.222,.12,.616,.043,.057,.029)
  solid(lFace,0xffffff,s*.201,.15,.641,.013,.014,.01)
  solid(lFace,clay,s*.246,.247,.485,.23,.099,.15,.03,s*.319,s*.355,2)
  solid(lFace,gold,s*.215,.3,.444,.231,.107,.154,0,s*.22,s*.35)
  solid(lFace,warm,s*.148,-.11,.631,.206,.163,.219,.1,s*.207,s*.15,2)
  solid(lFace,ink,s*.095,-.023,.831,.05,.028,.02,0,.2*s,.31*s)
  for(let j=0;j<3;j++){
    const x=.214+(j%2)*.043,y=-.12+.03*j
    solid(lFace,clay,s*x,y,.831-.019*(j%2),.013,.012,.011)
    spike(lFace,warm,[s*x,y,.811-.016*(j%2)],[s*(.63+.021*j),-.24+.073*j,.904-.112*j],.008)
  }
  spike(lFace,ivory,[s*.209,-.18,.658],[s*.178,-.41,.698],.059)
  spike(lJaw,ivory,[s*.156,-.113,.522],[s*.177,.044,.518],.044)
  for(let j=0;j<3;j++)solid(lFace,warm,s*(.027+j*.046),-.241,.729-j*.01,.032,.048,.041)
  for(const f of [-1,1]){
    const paw=group(b),hip=group(b)
    legs.push({s,f,hip,paw,upper:limb(b,gold,f>0?.225:.252),lower:limb(b,gold,.148),wrist:limb(b,buff,.111)})
    solid(hip,gold,0,0,0,.249,.484,.371,f*.105,0,0,2)
    solid(paw,buff,0,0,.052,.169,.126,.234)
    for(let j=-1;j<=1;j++)solid(paw,milk,j*.094,-.026,.183-.027*j*j,.071,.085,.119)
  }
 }
 solid(lFace,ink,0,.004,.783,.171,.095,.083,.041,0,0,1,.49)
 const nTail=16,nRing=8,tailGeo=new THREE.BufferGeometry(),tailPos=new THREE.Float32BufferAttribute(new Float32Array((nTail+1)*nRing*3),3)
 const tailIndex=[]
 for(let j=0;j<nTail;j++)for(let i=0;i<nRing;i++){
   const p=j*nRing+i,q=j*nRing+(i+1)%nRing
   tailIndex.push(p,q,q+nRing,q+nRing,p+nRing,p)
 }
 tailGeo.setAttribute('position',tailPos);tailGeo.setIndex(tailIndex)
 const tailMesh=new THREE.Mesh(tailGeo,new THREE.MeshStandardMaterial({color:gold,flatShading:true,side:THREE.DoubleSide}))
 tailMesh.frustumCulled=false;tailMesh.castShadow=tailMesh.receiveShadow=true;b.add(tailMesh)
 const tuft=group(b);solid(tuft,umber,0,.02,0,.116,.233,.106,0,0,0,1,-.27);spike(tuft,rust,[0,.041,0],[0,.307,-.176],.089)
 for(const [p,{pos,rgb}] of data){
   const g=new THREE.BufferGeometry()
   g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.computeVertexNormals()
   const mesh=new THREE.Mesh(g,fur);mesh.castShadow=mesh.receiveShadow=true;p.add(mesh)
 }
 data.clear()
 // Hand-keyed blocking. Hermite tangents preserve ground speed across the run.
 const gate=x=>max(0,min(1,x)),smooth=(l,h,t)=>{let x=gate((t-l)/(h-l));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
 const band=(t,A,B,C,D)=>smooth(A,B,t)*(1-smooth(C,D,t)),peak=(t,c,w)=>exp(-((t-c)*(t-c))/(w*w));
 function track(t,points){
   let i=0;while(i+2<points.length&&points[i+1][0]<t)i++
   const a=points[i],b=points[i+1],p=points[max(0,i-1)],n=points[min(points.length-1,i+2)],d=b[0]-a[0],r=gate((t-a[0])/d)
   function tangent(v,w){return v*w<=0?0:2*v*w/(v+w)}
   return a.slice(1).map((v,k)=>{
    k++;const speed=(b[k]-v)/d,l=tangent((v-p[k])/(a[0]-p[0]||1),speed),h=tangent(speed,(n[k]-b[k])/(n[0]-b[0]||1));
    return mix(v,b[k],r*r*(3-2*r))+r*(1-r)*d*(l*(1-r)-h*r)
   })
 }
 const blocking=[
 // t    gx      gz    lx    lz
  [20, -6.8,   0,    7,     0],
  [26.7,-6.8,  0,    7,     0],
  [27.4,-6.42, .1,   6.71, -.1],
  [28.7,-4.32, .14,  4.75, -.13],
  [29.6,-2.4,  .09,  2.98, -.08],
  [30.04,-1.72,.0,  2.26,  0],
  [30.9,-2.98,-.81, 3.72, .74],
  [31.55,-2.95,-1.0,3.62, 1.02],
  [32.1,-2.46,-.89,3.21, .97],
  [32.84,-1.23,-.85,1.8, .97],
  [33.2,-1.05,-1.18,1.59,1.14],
  [33.94,-2.05,-.53,2.63,.23],
  [34.84,-3.43,1.26,4.1,-1.32],
  [35.51,-3.36,1.46,4.08,-1.43],
  [36.18,-2.73,.96,3.63,-.82],
  [36.99,-1.64,.06,2.22,-.12],
  [37.14,-1.73,.00,2.28,-.13],
  [38.13,-3.96,-.31,4.19,.44],
  [39.4,-4.42,0,4.79,0],
  [44,-4.42,0,4.79,0]
 ]
 function radial(){
   const N=64,px=new Uint8Array(N*N*4)
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const r=((x-31.5)**2+(y-31.5)**2)/1024;
    px.set([255,255,255,Math.round(255*pow(max(0,1-r),3))],4*(y*N+x))
   }
   const map=new THREE.DataTexture(px,N,N);map.magFilter=map.minFilter=THREE.LinearFilter;map.needsUpdate=true;return map
 }
 const fade=radial()
 const shade=(w,d,alpha=.62)=>{
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:fade,color:0x341808,opacity:alpha,polygonOffset:true,polygonOffsetFactor:-1}))
  m.rotation.order='YXZ';m.rotation.x=-PI/2;stage.add(m);return m
 }
 const gs=shade(5.6,4.7),ls=shade(3.7,8.8)
 for(const q of [...gl,...ga,...legs])q.shadow=shade(.97,1.32,.82)
 const soft=(m,p,yaw,f)=>{m.position.set(p.x,.024,p.z);m.rotation.y=yaw;m.material.opacity=f}
 function touch(q,r,o){
   const p=r.position.clone().applyQuaternion(o.quaternion).add(o.position)
   soft(q.shadow,p,o.rotation.y,.81*gate(1.29-p.y*2.25))
 }
 const lift=(t,start,end,h)=>{const u=gate((t-start)/(end-start));return 4*h*u*(1-u)}
 function update(t){
  stage.visible=true;
  const [gx,gz,lx,lz]=track(t,blocking),angle=Math.atan2(lx-gx,lz-gz),ready=smooth(23.75,26.8,t),relax=smooth(39.44,42,t)
  const dash=band(t,26.73,27.44,29.24,29.63),back=band(t,30.74,31,31.38,31.79),flank=band(t,31.49,32.17,35.02,35.55),dash2=band(t,35.56,35.88,36.19,36.5),brake=band(t,38.03,38.32,38.82,39.44)
  const gait=dash+back*.57+flank*.84+dash2+brake*.62,step=TAU*(t-27)*1.14;
  const hit=peak(t,30,.23),hit2=peak(t,37,.26),shove=hit+hit2,smash=peak(t,30.16,.115)+peak(t,37.21,.12)
  const jump=lift(t,29.3,30.87,1.15)+lift(t,36.25,38.12,1.48),flight=band(t,29.25,29.69,30.36,30.94)+band(t,36.13,36.64,37.54,38.14)
  const land=peak(t,30.92,.162)+peak(t,38.18,.208),load=peak(t,29.22,.18)+peak(t,36.19,.191)+peak(t,26.83,.26);
  const graze=band(t,32.05,32.75,33.39,33.92),swipe=peak(t,32.85,.256),dodge=peak(t,32.96,.455),open=band(t,20.17,20.79,23.16,24.16);
  const roar=band(t,22.29,22.62,23.39,23.85),growl=band(t,24.43,24.88,25.94,26.51);
  const low=ready*(1-relax)*(1-flight*.84)*(1-.52*flank),breath=sin(t*3.58)
  const windup=peak(t,29.62,.225)+peak(t,36.52,.287),throwback=peak(t,30.42,.315)+peak(t,37.55,.364);
  const counter=peak(t,37.145,.242),turn=peak(t,37.521,.349),tuck=peak(t,36.841,.412)
  const gy=lift(t,29.45,30.78,.34)+lift(t,36.43,38,.56),recoil=throwback+smash*.44
  const drum=band(t,20.7,21,23,23.17)*pow(.5+.5*cos(TAU*(t-21)/.375),4)
  a.position.set(gx,gy,gz);a.rotation.y=angle-.326*(1-ready)-.341*relax+.488*graze-.07*recoil+.13*gait*sin(step)-.233*counter-.118*turn;
  const cy=1.976-.562*low+.079*open+.051*breath+.065*gait*cos(step*2)-.186*load-.177*land+.174*flight-.376*dodge+.078*drum
  const cz=.033+.418*low+.203*dodge-.19*recoil-.092*open;
  chest.position.set(0,cy,cz)
  chest.rotation.set(.043+.435*low-.168*roar-.331*recoil+.219*dodge,.161*open*cos((t-21)*TAU/.75)+.333*swipe-.279*counter+.084*tuck,.064*gait*sin(step)+.217*dodge+.146*counter)
  const headY=cy+.735-.164*low+.099*roar-.108*dodge-.11*recoil
  gFace.position.set(.058*open*sin(t*6)-.117*dodge,headY,cz+.645+.122*low-.147*recoil-.066*roar)
  gFace.rotation.set(.027*sin(t*4.9)-.262*roar+.126*low-.19*recoil-.416*relax+.076*drum,.071*sin(t*2.63)-.09*open-.326*graze+.186*counter-.198*relax,.042*sin(t*2)-.11*swipe)
  gJaw.rotation.x=.017+.022*breath+.067*drum+roar*(.767+.03*sin(t*40))+.32*shove+.143*gait
  for(const q of gl){
    const {s,foot}=q,phase=step+(s>0?0:PI)
    const hip=V(.363*s,1.123-.266*low-.18*dodge+.054*gait*sin(phase)-.12*load-.116*land,-.29-.136*low)
    const toe=V(s*(.529+.144*low),.156+.34*gait*max(0,sin(phase))+.198*flight*(1+s*.48)+.159*tuck*(1-s),-.184+.201*s-.486*low+gait*.389*cos(phase)-.346*flight+.261*tuck*(1-s))
    const knee=hip.clone().lerp(toe,.472).add(V(s*.088,.032,.277+.226*low+.126*load+.177*land))
    q.thigh(hip,knee);q.calf(knee,toe);foot.position.copy(toe);foot.rotation.set(.19*flight,.208*s,.03*s);touch(q,foot,a)
  }
  for(const q of ga){
   const {s,hand,shoulder,elbow}=q,phase=step+(s>0?PI:0);
   const shoulderPos=V(s*1.012,.261,.018).applyQuaternion(chest.quaternion).add(chest.position);
   const beat=(.5+.5*cos((t-21)*TAU/.75+(s===1?PI:0)))
   const end=V(s*(1.066+.177*low),.267+.013*(1-low)+.536*gait*max(0,sin(phase))+.08*land,.691+.124*s+.62*low+gait*.536*cos(phase))
   end.lerp(V(s*(1.276-.973*beat),2.185+.275*(1-beat)+.05*breath,1.48-.636*beat),open)
   const strike=band(t,29.27,29.74,30.32,30.86)+band(t,36.21,36.69,37.56,38.11)
   end.lerp(V(s*(.76+.611*windup-.24*shove),2.125+.407*windup+.19*hit2-.353*recoil+s*(.15+.196*hit2),1.28-.608*windup+.847*shove-.639*recoil+s*.16*hit2),strike)
   if(s===-1){
    end.lerp(V(-.946,1.49,1.97),swipe)
    end.lerp(V(-1.074,1.348,1.195),tuck)
   }
   else {end.lerp(V(1.356,.304,.887),dodge);end.lerp(V(.327,2.468,2.026),counter)}
   const out=shoulderPos.clone().lerp(end,.49).add(V(s*(.268+.452*open+.236*windup),-.512*open-.352*strike,-.225-.176*low+.208*open))
   shoulder.position.copy(shoulderPos);hand.position.copy(end);elbow.position.copy(out)
   hand.rotation.set(-.81*strike-.55*open,.408*s*open+.12*s,s*.347*open)
   q.arm(shoulderPos,out);q.fore(out,end);touch(q,hand,a)
  }
  b.position.set(lx,jump,lz)
  b.rotation.y=angle-PI+.271*(1-smooth(25.85,27.12,t))+.313*relax+.493*graze-.298*turn
  const sy=1.131+.039*sin(4*t)+.094*cos(step*2+.31)*gait-.263*load-.261*land-.071*swipe+.109*growl;
  spine.position.y=sy
  spine.rotation.set(-.16*growl+.108*load+.075*gait*cos(step)-.108*flight-.325*recoil-.085*hit2-.225*turn-.084*swipe,.071*gait*sin(step),-.147*recoil-.184*hit2-.447*turn)
  const neck=V(.036*sin(t*2.1),.486+.163*growl+.079*relax-.076*gait-.143*flight,1.379-.183*growl-.059*relax).applyQuaternion(spine.quaternion).add(spine.position)
  lFace.position.copy(neck)
  lFace.rotation.set(-.04-.292*growl+.167*load+.158*gait+.184*shove-.131*recoil-.368*relax+.038*sin(t*4.1),.077*sin(t*2.03)-.074*growl-.293*graze+.267*turn+.233*relax,.044*sin(t*2.67)-.205*swipe+.186*recoil-.585*turn)
  lJaw.rotation.x=.041+.026*breath+growl*(.776+.042*sin(t*42))+.291*gait+.524*flight+.309*swipe
  for(const q of legs){
   const {s,f,paw,hip}=q,front=f===1,phase=step*1.17+(s===1?PI:0)+(front?0:PI*.78)
   const top=V(.317*s,0,.834*f).applyQuaternion(spine.quaternion).add(spine.position)
   const toe=V(s*(.32+.128*load+.134*land),.114+.32*gait*max(0,sin(phase)),.857*f+.145*s+.537*gait*cos(phase)+.18*f*land)
   if(front){
    toe.lerp(V(s*(.389+.195*windup),.782+.191*s+.156*shove+.278*recoil+.312*hit2*s-.402*turn*s,2.035+.21*shove-.69*recoil),flight)
    if(s===-1)toe.lerp(V(-1.22,1.585,2.02),swipe)
   }else toe.lerp(V(s*.311,.441+.177*s-.291*turn*(1-s),-1.814+.236*s+.198*recoil+.138*turn*(1+s)),flight)
   const joint=top.clone().lerp(toe,.456).add(V(.017*s,.017,(front?-.198:.361)*(1-.633*flight)+.079*cos(phase)*gait))
   const wrist=top.clone().lerp(toe,.808).add(V(0,.012,(front?.015:-.212)*(1-.75*flight)))
   hip.position.copy(top);hip.rotation.x=-.264*flight-.3*gait*cos(phase)
   q.upper(top,joint);q.lower(joint,wrist);q.wrist(wrist,toe)
   paw.position.copy(toe);paw.rotation.set((front?.516:1.11)*flight,.091*s,0);touch(q,paw,b)
  }
  let prev=V(0,.176,-1.169).applyQuaternion(spine.quaternion).add(spine.position)
  for(let i=0;i<=nTail;i++){
   const u=i/nTail,theta=-1.018+.792*flight+.35*growl+2.811*pow(u,1.9)+.195*sin(t*5.2-u*4)
   const dir=V(.44*sin(t*3.41-u*3.11),sin(theta),-cos(theta)).normalize()
   if(i>0){prev.addScaledVector(dir,1.69/nTail);prev.y=max(.139,prev.y)}
   const x=V(1,0,0).cross(dir).normalize(),y=dir.clone().cross(x).normalize(),r=.078-.037*u
   for(let j=0;j<nRing;j++){
    const phase=TAU*j/nRing,v=prev.clone().addScaledVector(x,r*cos(phase)).addScaledVector(y,r*sin(phase))
    tailPos.setXYZ(i*nRing+j,v.x,v.y,v.z)
   }
   if(i===nTail)tuft.quaternion.setFromUnitVectors(up,dir)
  }
  tailPos.needsUpdate=true;tailGeo.computeVertexNormals()
  tuft.position.copy(prev)
  soft(gs,a.position,a.rotation.y,.61-.416*gy);soft(ls,b.position,b.rotation.y,.649-.264*jump)
  effects(t)
 }
 // Low sun caught in sand kicked up by each landing. A single particle pool, sampled by age.
 const clouds=Array.from({length:78},()=>{
   const o=new THREE.Sprite(new THREE.SpriteMaterial({map:fade,transparent:true,depthWrite:false,color:rand()>.5?0xffcf84:0xf8a755}))
   stage.add(o);return o
 })
 const chips=new THREE.InstancedMesh(geo[0],new THREE.MeshStandardMaterial({color:0xe2a259,flatShading:true}),320)
 chips.frustumCulled=false;stage.add(chips)
 const bits=[],tmp=new THREE.Object3D()
 function burst(time,x,y,z,n,str){
  for(let j=0;j<n;j++){
   const phase=rand()*TAU,v=(1+rand()*3.2)*str,dust=j%4===0;
   bits.push({when:time+rand()*.106,x,y,z,vx:cos(phase)*v,vz:sin(phase)*v,vy:(1+rand()*4.5)*str,r:(.018+rand()*.038)*str,life:.84+rand()*.68,dust,str})
  }
 }
 for(let i=0;i<7;i++){
   const t=27.4+i*.303,[x,z,x2,z2]=track(t,blocking)
   burst(t,x-.19,.04,z,12,.55);burst(t+.08,x2+.29,.04,z2,12,.45)
 }
 for(const t of [29.28,30.89,32.68,33.63,34.91,36.26,38.1]){
  const [x,z,x2,z2]=track(t,blocking),s=t===38.1||t===30.89?1.06:.68
  burst(t,x,.053,z,60,s);burst(t,x2,.053,z2,60,s)
 }
 for(const [t,y] of [[29.97,2.26],[36.96,2.61]])burst(t,.21,y,.017,52,.81)
 function effects(t){
  let dn=0,cn=0
  for(const p of bits){
    const u=t-p.when;if(u<0||u>p.life)continue
    if(p.dust){
      const ob=clouds[dn++];if(!ob)continue;
      const f=u/p.life,vel=.497*(1-exp(-2.91*u)),w=(.551+f*3.7)*p.str;
      ob.position.set(p.x+p.vx*vel+.51*u,p.y+p.vy*.31*vel,p.z+p.vz*vel);ob.visible=true;ob.scale.set(w,w*.77,1)
      ob.material.opacity=(p.y>1?.24:.455)*smooth(0,.091,u)*(1-f)*(1-f)
    }else{
      const h=p.y+p.vy*u-6.44*u*u
      if(h<0||cn>=320)continue;
      tmp.position.set(p.x+p.vx*u,h,p.z+p.vz*u);tmp.rotation.set(p.vx+u*11,p.vy-u*7,p.vz+u*8)
      tmp.scale.set(p.r,p.r*.773,p.r*1.29);tmp.updateMatrix();chips.setMatrixAt(cn++,tmp.matrix)
    }
  }
  chips.count=cn;chips.instanceMatrix.needsUpdate=true;for(let i=dn;i<clouds.length;i++)clouds[i].visible=false
 }
 Object.assign(update,{gorilla:a,lion:b,gFace,lFace,stage})
 update(20);return update
}

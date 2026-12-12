import {T,M,A,mat,basic,rand,rng,pick,group,V,set,mesh,box,cy,tor,rod,hose,batch,pi,sign,canvas,shade,plane,stackMat,code} from './craft.mjs'
import {deck,racks,extras,pillars,guards,goal,clamp} from './sim.mjs'
const sides=[-1,1]
function skid(p,hi=true){
 let b=hi?.003:0
 for(let x of [-.548,0,.548]){
  box(p,M.oak,x,.0115,0,.122,.023,1.2,b)
  for(let z of [-.524,0,.524]){
   box(p,pick([M.wood,M.oak]),x,.0795,z,.122,.113,.151,b)
   if(hi&&z!==0){
    plane(p,sign('EPAL','#997955','#47331e',2.57),x,.083,z+Math.sign(z)*.076,.081,.032,z===0||z>0?0:pi)
   }
  }
 }
 for(let i=0;i<8;i++){
   let z=(i-3.5)*.151
   box(p,i%2?M.wood:M.oak,0,.151,z,1.219,.03,.14,b)
   if(hi)for(let x of [-.548,0,.548])for(let k of sides)cy(p,M.grey,x+.025*k,.166,z,.004,.002)
 }
}
function filmWrap(p){
 const bands=canvas(512,1024,(c,w,h)=>{
  c.fillStyle='#777';c.fillRect(0,0,w,h)
  for(let i=0;i<780;i++){
    let y=rand()*h
    c.strokeStyle=rand()>.5?'rgba(255,255,255,'+rng(.05,.47)+')':'rgba(32,32,32,'+rng(.04,.39)+')'
    c.lineWidth=rng(.3,2.5);c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(w*.6,y+rng(-10,10),w,y+rng(-18,18));c.stroke()
  }
  for(let i=0;i<5;i++){
    c.fillStyle='#ddd';c.fillRect(0,43+186*i,w,3)
  }
 },true)
 const film=mat(0xcadce0,.24,.24,{transparent:true,opacity:.17,depthWrite:false,bumpMap:bands,bumpScale:.00043})
 film.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    float edge=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.7);
    float wrinkles=texture2D(bumpMap,vBumpMapUv).r;
    diffuseColor.a=clamp(0.033+edge*.48+max(0.,wrinkles-.4)*.63+min(.12,length(totalSpecular)*.19),.035,.8);
    outgoingLight=min(vec3(2.65),outgoingLight+totalSpecular*.55);
    #include <opaque_fragment>`)
 }
 let o=box(p,film,0,.866,0,1.186,1.45,1.167,.044);o.castShadow=false
 const pos=o.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const k=1+.003*Math.sin(y*9+x*2+z)+.007*Math.sin(y*14)
  pos.setXYZ(i,x*k,y+.005*Math.sin(z*9),z*k)
 }
 const ribbon=mat(0xf5f9fa,.24,.18,{opacity:.066,transparent:true,depthWrite:false,bumpMap:bands,bumpScale:.00021})
 for(let i=0;i<5;i++){
  let strip=box(p,ribbon,0,.311+.27*i,0,1.198,.291,1.18,.034);strip.rotation.z=rng(-.022,.022);strip.rotation.x=rng(-.025,.025);strip.castShadow=false
 }
}
export function freight(scene){
 let load=group(scene),base=group(load)
 skid(base)
 for(let row=0;row<3;row++)for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   let o=box(base,pick(M.cartons),(i-.5)*.58+.002*row,.166+.234+row*.469,(j-.5)*.577,.578,.469,.574,.009+rand()*.004)
   o.rotation.y=rng(-.009,.009)
   const pos=o.geometry.attributes.position
   if((row+j+i)%3===1)o.rotation.y+=pi/2
   box(base,0xb79971,(i-.5)*.58,.166+.469+row*.469,(j-.5)*.577,.071,.0014,.567)
 }
 for(let s of sides){
  for(let x of [-.407,.407])box(base,0x325251,x,.876,s*.581,.018,1.413,.003)
  box(base,0x375655,s*.407,1.577,0,.018,.004,1.165)
  plane(base,M.label,.073,1.32,s*.59,.338,.24,s>0?0:pi)
  plane(base,M.label,s*.588,.904,-.133,.34,.247,s*pi/2)
 }
 batch(base)
 filmWrap(load)
 const oc=shade(scene,0,.005,0,2.18,2.18,2),secondary=shade(scene,0,.006,0,1.63,1.65,2)
 for(let o of [oc,secondary])o.material=o.material.clone()
 return {load,update(s){
  const l=s.load
  set(load,l.x,l.y,l.z);load.rotation.order='YXZ';load.rotation.set(l.t,l.a,0)
  const onShelf=Math.abs(l.z+12)<.62&&Math.abs(l.x-2.8)<.69&&l.y>=deck
  for(let o of [oc,secondary]){o.position.x=l.x;o.position.z=l.z;o.position.y=onShelf?deck+.006:.005;o.material.opacity=.82*clamp(1-(l.y-o.position.y)/(o===oc?.68:.09),0,1)}
 }}
}
export function warehouse(scene){
 const staticGeo=group(scene),store=group(staticGeo),far=group(scene),lamps=group(scene)
 const blue=M.paint(0x164a6a,.51,.54),orange=M.paint(0xe85714,.5,.36),post=M.paint(0x697373,.58,.56),wall=0xb3b7b3
 const inventory=Array.from({length:12},(_,i)=>stackMat(i))
 const rackTag=sign('3500 KG','#f2d55e','#1d2022',3.8,.57)
 const bar=mat(0xffffff,.6,0,{map:canvas(256,56,(c,w,h)=>{
   c.fillStyle='#eeebda';c.fillRect(0,0,w,h);code(c,12,7,126,43)
   c.font='bold 31px monospace';c.fillText('L 04',154,39)
 })})
 function stock(p,x,y,z,full=false){
   let a=rng(1.08,1.246),b=rng(.74,1.562),c=rng(1.035,1.162)
   let stack=group(p,x,y,z);stack.rotation.y=rng(-.031,.031)
   if(full)skid(stack,false)
   else {
    box(stack,M.oak,0,.105,0,1.218,.046,1.18)
    for(let i of [-1,0,1])box(stack,M.oak,.525*i,.046,0,.136,.092,1.143)
   }
   let off=full?.166:.128
   box(stack,pick(inventory),0,b/2+off,0,a,b,c)
   if(full)shade(stack,0,.004,0,2.15,2.15,2)
 }
 let index=0
 for(let r of racks){
  let local=r.slot>=0||Math.abs(r.x)<8
  let bay=group(local?store:far,r.x,0,r.z);bay.rotation.y=r.a
  for(let i=0;i<=r.n;i++){
    let xx=(i-r.n/2)*2.94
    for(let s of sides){
     box(bay,blue,xx,4.06,s*.557,.104,8.12,.106)
     box(bay,0x20343f,xx,.033,s*.557,.181,.066,.205)
     if(local) {
       for(let k=0;k<54;k++)box(bay,0x13212b,xx,.51+k*.14,s*.612,.022,.047,.006)
       for(let j=1;j<=4;j++)for(let v of [-.108,-.032])cy(bay,M.steel,xx,j*deck+v,s*.637,.014,.018,'z',6)
     }
    }
    for(let k=0;k<8;k++)box(bay,blue,xx,.583+k*.965,0,.052,.056,1.431).rotation.x=k%2?.73:-.73
    if(i===r.n)break
    let cx=xx+1.47
    for(let j=0;j<4;j++){
     let y=j*deck
     for(let s of sides){
       box(bay,orange,cx,y+deck-.073,s*.574,2.884,.146,.096)
       if(local){
        box(bay,0x8b380e,cx,y+deck-.109,s*.623,2.84,.009,.004)
        box(bay,0xff8a3f,cx,y+deck-.021,s*.624,2.84,.009,.004)
        for(let f of sides){
         box(bay,orange,cx+f*1.416,y+deck-.068,s*.612,.124,.258,.035)
         plane(bay,bar,cx+.701*f,y+deck-.074,s*.629,.267,.061,s===1?0:pi)
        }
        plane(bay,rackTag,cx+1.15,y+deck-.069,s*.63,.208,.064,s===1?0:pi)
       }
     }
     if(j<3)box(bay,M.oak,cx,y+deck-.035,0,2.84,.07,1.085)
     if(r.slot===i&&j===1)continue
     for(let f of sides)if(rand()>.079||j===0||r.slot===i)stock(bay,cx+f*.692,y,0,local&&j<2&&Math.abs(cx)<9)
    }
    if(r.slot===i){
     box(bay,blue,cx,2.57,-.69,2.8,.114,.052)
     for(let a of [-1,1]){
      box(bay,M.yellow,cx+a*.687,deck+.006,0,.053,.012,1.16)
      box(bay,M.yellow,cx+a*.687,deck-.073,.63,.065,.144,.01)
     }
     plane(bay,sign('B-07','#ffbd16','#171d23',3.8),cx,deck-.078,.639,.47,.152)
     plane(bay,sign('B   /   07','#194458','#e6eff3',3.2),cx,4.07,.677,1.17,.39)
    }
  }
  // Endcap aisle locators
  if(Math.abs(r.a)>1&&Math.abs(r.a)<2){
   let end=r.n*1.47,side=Math.sign(r.a)
   const board=sign('A  '+String(++index).padStart(2,'0'),'#153d52','#f8f2e7',1.65)
   for(let dir of sides){
    box(bay,0xcdd1c7,end*dir,3.588,0,.109,.633,1.048)
    plane(bay,board,end*dir+.058*dir,3.588,0,.99,.581,dir*pi/2)
   }
  }
  if(local)for(let k=0;k<r.n;k++)shade(bay,(k+.5-r.n/2)*2.94,.003,0,5.7,2.99,1)
 }
 for(let o of guards){
   box(store,M.yellow,o.x,.227,o.z,.255,.454,.25)
   for(let y of [.147,.325])box(store,0x24272a,o.x,y,o.z,.258,.071,.253)
 }
 for(let [x,z] of extras)stock(store,x,0,z,true)
 for(let {x,z} of pillars){
  box(store,post,x,5.5,z,.295,11,.173)
  for(let f of sides)box(store,post,x,5.5,z+f*.17,.452,11,.058)
  box(store,0xdeb441,x,.52,z,.57,1.04,.553)
  for(let i=0;i<3;i++)box(store,0x181b1c,x,.16+i*.344,z,.574,.102,.557)
  shade(store,x,.003,z,1.95,1.95,2)
 }
 const lit=basic(0xe5faff);lit.color.multiplyScalar(6.4)
 const outside=basic(0xe2f3ff);outside.color.multiplyScalar(4.6)
 const glazing=basic(0xd4e6ef);glazing.color.multiplyScalar(2.64)
 // trusses, cable trays, sprinkler mains and fluted roof
 box(far,0x8b9291,0,11.14,-1,44,.32,50)
 for(let i=-50;i<=50;i++)box(far,0x687474,i*.43,10.976,-1,.089,.105,49)
 for(let z=-24;z<=22;z+=5.5){
  box(far,post,0,10.75,z,44,.177,.214);box(far,post,0,9.57,z,44,.15,.17)
  for(let j=-13;j<=13;j++)box(far,post,1.622*j,10.16,z,.103,1.957,.116).rotation.z=(j%2?1:-1)*.954
  cy(far,0x963528,0,9.28,z+.48,.043,44,'x')
  for(let x=-20;x<=20;x+=4)cy(far,0xac5044,x,9.23,z+.48,.027,.163)
 }
 for(let x=-20;x<=20;x+=5){
  box(far,0x5d6668,x,9.23,-2,.094,.08,48)
  cy(far,0x747979,x+.216,9.15,-2,.03,48,'z')
  for(let z=-22;z<22;z+=5.6){
   for(let d of sides)cy(far,0x333a40,x,9.76,z+d*.736,.011,1.78)
   box(far,0xbcbcb6,x,8.874,z,.424,.136,2.416)
   for(let a of sides)box(lamps,lit,x+a*.085,8.801,z,.119,.044,2.324)
  }
 }
 for(let s of sides){
  box(far,wall,21.5*s,5.5,-1,.3,11,48)
  if(s<0)box(far,wall,0,5.5,-25.3,44,11,.22)
  else {
   box(far,wall,0,8,22.8,44,6,.22)
   box(lamps,outside,0,7,43,87,22,.1)
   box(far,0xbac1c1,0,-.29,33,58,.38,26)
   for(let n=-14;n<=14;n++){
    let x=n*2.25
    box(far,0x96a6aa,x,1.85,34,2.24,3.75,.42)
    box(far,0x647888,x,3.51,34,2.26,.16,.51)
    box(far,0xb9c6c7,x,2.7,33.71,2.04,.625,.16)
    box(far,0xa7afb1,x,1.25,33.7,.11,2.5,.12)
   }
   for(let x of [-8,2.4,12]){
    box(far,0xc7cac2,x,1.77,29,2.58,2.88,6.8)
    for(let y of [.43,2.98]) box(far,0x526174,x,y,25.55,2.65,.127,.133)
    for(let dx of [-1.2,-.7,0,.7,1.2])box(far,0x818989,x+dx,1.72,25.55,.04,2.49,.075)
    for(let dx of [-.91,.91])cy(far,0x2b3234,x+dx,.37,26.9,.38,.55,'x',20)
   }
   for(let x of [-3,7,-12]){cy(far,0x6c7578,x,3.8,31,.073,7.61);box(far,0x95a3aa,x,7.57,31,.63,.17,.37)}
  }
  for(let i=-22;i<=21;i++){
    box(far,0x969f9e,21.32*s,5.5,i,.089,11,.071)
    if(i%3===0){
     box(lamps,glazing,21.244*s,8.132,i,.081,2.19,2.88)
     box(far,post,21.167*s,8.132,i,.066,.061,2.89)
     box(far,post,21.164*s,8.132,i,.063,2.19,.076)
    }
  }
 }
 for(let i=-4;i<=4;i++){
   let x=i*4.69,z=22.29
   for(let a of sides){
    box(store,wall,x+a*2.172,2.51,22.68,.72,5.05,.25)
    box(store,0x303437,x+a*1.937,2.52,z,.276,5.061,.63)
    box(store,0x8a9498,x+a*1.893,2.37,z-.34,.057,4.74,.078)
    for(let k=0;k<8;k++)cy(store,M.steel,x+a*1.938,.362+k*.603,z-.34,.023,.043,'z',6)
   }
   box(store,0x373b3e,x,4.871,z,4.18,.481,.61)
   box(store,post,x-2.183,1.46,z-.295,.185,.394,.156)
   cy(store,M.red,x-2.183,1.465,z-.398,.046,.064,'z')
   cy(store,post,x-2.183,3.562,z-.26,.018,3.91)
   if(i===0||i===-2||i===3){
     box(store,0x686f70,x,4.527,z-.214,3.631,.224,.14)
     box(store,0x656f74,x,.059,z-.463,3.623,.118,.116)
     for(let f of sides)box(store,0x4e534f,x+1.783*f,2.391,z-.466,.1,4.58,.229)
   }else{
     box(store,0x979c9a,x,2.304,z-.352,3.682,4.61,.145)
     for(let j=0;j<11;j++)box(store,0x555f61,x,j*.412,z-.434,3.65,.021,.035)
     for(let k=-1;k<=1;k++)box(lamps,glazing,x+k*1.061,1.83,z-.478,.873,.292,.074)
   }
   plane(store,sign('D  '+String(12+i),'#1f373e','#ffffff',2.1),x,5.75,z-.29,1.63,.796,pi)
   for(let v of sides){
    cy(store,M.yellow,x+v*1.988,.495,z-.944,.095,.99)
    cy(store,0x232422,x+v*1.988,.776,z-.944,.097,.131)
   }
 }
 batch(staticGeo);batch(far,false);batch(lamps,false)
 const soft=canvas(128,128,c=>{
   let fade=c.createRadialGradient(64,64,0,64,64,64)
   for(let [k,col] of [[0,'#fff'],[.08,'#ffffffb0'],[.3,'#ffffff2d'],[.7,'#ffffff08'],[1,'#ffffff00']])fade.addColorStop(k,col)
   c.fillStyle=fade;c.fillRect(0,0,128,128)
 })
 const halo=new T.SpriteMaterial({color:0xddeeff,map:soft,transparent:true,depthWrite:false,opacity:.46,blending:T.AdditiveBlending})
 for(let x=-15;x<=15;x+=5)for(let z=-16.4;z<21;z+=5.6){
   let haze=new T.Sprite(halo);haze.scale.set(3.22,1.9,1);set(haze,x,8.74,z);scene.add(haze)
 }
}

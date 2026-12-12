import * as T from './three.module.js'
import {PI,tau,V,group,mat,texture,box,oval,rod,tube,cyl,patch,loft,seal,band,decal,shadow,label,bake,rand,obj,patina} from './form.js'
const salt=mat(0xeeeae1,.32,.39), ink=mat(0x102c47,.28,.48), blue=mat(0x047897,.29,.4), red=mat(0xff4a14,.31,.32), honey=mat(0xffac39,.36,.33)
const glass=mat(0x786456,.093,.72,{transparent:true,opacity:.81,envMapIntensity:2.65,side:T.FrontSide})
const black=0x0b111b, dark=0x223241, joint=0x535965, ti=mat(0x807b72,.36,.82), chrome=mat(0xbabbba,.24,.83)
const seam=0x697681,gray=0x98a4ab,lit=0xc1c6c8
const emblem=mat(0xffffff,.37,.18,{map:texture(256,256,c=>{
 c.fillStyle='#082942';c.beginPath();c.arc(128,128,126,0,tau);c.fill()
 c.fillStyle='#ff6526';c.beginPath();c.arc(128,128,100,0,tau);c.fill()
 c.fillStyle='#fff6db';c.beginPath();c.moveTo(12,153);c.lineTo(120,109);c.lineTo(158,42);c.lineTo(147,117);c.lineTo(237,154);c.lineTo(134,139);c.lineTo(112,176);c.lineTo(105,135);c.fill()
}),alphaTest:.55})
const number=label('07','#fff7dd','italic 900 188px Arial'),serial=label('M I S T R A L','#fff6e5','bold 100px Arial'),darkID=label('07','#192c43','bold 188px Arial')
function canopy(p,z,y,len,w,h,two=false,hero=false){
 let g=group(p,0,y,z),base=hero?ink:dark
 let sect=[[-1,.01,.01],[-.84,.57,.49],[-.63,.83,.8],[-.36,.99,.98],[-.07,1,1],[.28,.95,.92],[.56,.78,.74],[.8,.57,.48],[1,.13,.05]]
 let skin=sect.map(([k,a,b])=>[len*k,w*a,h*b,0])
 loft(g,base,skin.map(([z,a])=>[z,a+.055,.14,-.062]))
 loft(g,glass,skin,48)
 for(let n of (two?[3,5]:[5])){
 let [z,x,r]=skin[n];band(g,black,[z,x+.005,r+.008],.033)
 band(g,hero?red:gray,[z+.025,x+.01,r+.01],.017)}
 for(let s of [-1,1])tube(g,base,skin.map(([z,a])=>[s*a,0,z]),.058)
 for(let k of (two?[-.51,.15]:[-.19])){
 let b=group(g,0,0,len*k)
 box(b,black,0,.24,.21,.49,.55,.19)
 box(b,0x5a5848,0,.28,.19,.37,.48,.22)
 if(hero){
 oval(b,ink,0,.23,-.015,.255,.21,.16)
 oval(b,salt,0,.47,-.04,.156,.181,.175)
 oval(b,black,0,.494,-.117,.155,.12,.122)
 box(b,red,0,.633,-.027,.077,.03,.17)
 for(let s of [-1,1])rod(b,0xa19367,[s*.07,.35,-.12],[s*.2,.14,-.16],.025)
 }}
 if(hero){oval(g,black,0,.12,-len*.64,.3,.26,.36);for(let s of [-1,1])box(g,red,s*.39,-.045,-.25,.1,.05,.62)}
}
function nozzle(p,z,x,y,r,hero=false){
 let g=group(p,x,y,z);g.scale.setScalar(r)
 let n=hero?52:24
 loft(g,ti,[[-1.52,1.05,1.05],[-1.3,1.04,1.04],[-1.28,.97,.97],[-1,.97,.97],[-.95,1,1],[0,.83,.83],[.01,.76,.76]],n)
 loft(g,black,[[.01,.76,.76],[-1,.69,.69]],n)
 seal(g,black,-.98,.71,.71,0)
 for(let k of [-1.25,-1,-.86,-.08])band(g,k===-1?chrome:dark,[k,k<-.4?1:.85,k<-.4?1:.85],.035)
 if(hero){
 for(let i=0;i<24;i++){
 let a=tau*i/24
 let b=group(g);b.rotation.z=a
 patch(b,[ti,0x705f55,0x575659,0x92816e][i%4],[-.12,.993,-.94],[.12,.993,-.94],[.092,.827,0],[-.092,.827,0])
 rod(b,black,[.124,1,-.94],[.103,.832,0],.014)
 rod(b,ti,[.074,.75,0],[.084,.66,-.9],.016)
 }
 let glow=mat(0x37190e,.72,.15,{emissive:0xef4816,emissiveIntensity:.58})
 for(let k of [.56,.44,.28])band(g,glow,[-.86,k,k],.031)
 oval(g,0x38252a,0,0,-.86,.28,.28,.14)
 }
}
function fin(p,s,x,y,z,H,L,style,lean=0){
 let g=group(p,x,y,z);g.rotation.z=-s*lean
 let root=style===0?ink:style===1?0x182432:0x284763
 let vs=[[0,0],[.51,.92],[.59,1],[.923,1],[.89,.19],[1,0]]
 let pt=([u,v],j)=>[j*(.092-.057*v),v*H,u*L]
 for(let j of [-1,1]){
 patch(g,root,...vs.map(q=>pt(q,j)))
 for(let i=0;i<vs.length;i++){
 let a=vs[i],b=vs[(i+1)%vs.length]; if(j>0)patch(g,root,pt(a,j),pt(b,j),pt(b,-j),pt(a,-j))}
 let over=(m,v,r=.005)=>patch(g,m,...v.map(([a,b])=>[j*(.092-.057*b+r),H*b,L*a]))
 let accent=style===0?red:style===1?honey:blue
 over(accent,[[.51,.92],[.59,1],[.923,1],[.919,.92]])
 over(style===0?salt:lit,[[.2,.355],[.174,.302],[.898,.464],[.899,.54]])
 over(accent,[[.172,.302],[.111,.19],[.893,.371],[.899,.464]])
 over(style===0?blue:gray,[[.11,.19],[.069,.12],[.895,.33],[.893,.371]])
 rod(g,black,pt([.787,.18],j),pt([.83,.918],j),.013)
 let b=decal(g,style===0?number:emblem,j*.076,H*.716,L*.685,style===0?L*.426:.95,style===0?H*.294:.95);b.rotation.y=j*PI/2
 if(style===0){let l=decal(g,serial,j*.1,H*.16,L*.599,L*.46,.36);l.rotation.y=j*PI/2}
 }
 oval(g,root,0,.04,L*.48,.22,.32,L*.59)
}
function wing(p,s,x,y,span,lead,tip,chord,end,m,main=false){
 let at=(u,v,h=0)=>[s*(x+span*u),y+h,lead+(tip-lead)*u+v*(chord+(end-chord)*u)]
 let cs=[[0,0],[1,0],[1,1],[0,1]],h=u=>-.21+.142*u
 patch(p,m,...cs.map(([u,v])=>at(u,v)))
 patch(p,m,...cs.map(([u,v])=>at(u,v,h(u))))
 for(let i=0;i<4;i++){
 let [u,v]=cs[i],[a,b]=cs[(i+1)%4]
 patch(p,i===0?chrome:m,at(u,v),at(a,b),at(a,b,h(a)),at(u,v,h(u)))}
 let stripe=(color,v)=>patch(p,color,...v.map(q=>at(...q,color===ink?.003:.009)))
 if(main){
 stripe(ink,[[0,0],[1,0],[1,.35],[0,.71]])
 stripe(blue,[[0,.715],[1,.355],[1,.435],[0,.783]])
 stripe(red,[[0,.035],[1,.08],[1,.224],[0,.488]])
 stripe(honey,[[0,.495],[1,.23],[1,.261],[0,.551]])
 stripe(red,[[.845,.448],[1,.445],[1,.996],[.93,.996]])
 let a=decal(p,emblem,...at(.55,.70,.022),.84,.84);a.rotation.x=-PI/2
 }else stripe(seam,[[0,.009],[1,.009],[1,.066],[0,.033]])
 for(let v of [.14,.82,.984])rod(p,main?dark:seam,at(0,v,.009),at(1,v,.009),.009)
 for(let u of [.29,.72,.91])rod(p,seam,at(u,.14,.008),at(u,.99,.008),.007)
 if(main){
 for(let i=0;i<5;i++)for(let k=0;k<19;k++){
 let a=at(.088+.187*i,.08+k*.047,.011);cyl(p,0x9d9d8e,...a,.012,.006,5)}
 for(let u of [.38,.78])oval(p,ink,...at(u,.88,-.09),.063,.098,.53)
 box(p,ink,...at(1,.49,-.016),.084,.114,end+.12)
 oval(p,mat(s<0?0xe93220:0x06eea8,.25,.1,{emissive:s<0?0xff1813:0x00ffaa,emissiveIntensity:2.8}),...at(1,.34,.02),.056,.064,.125)
 }
 return at
}
export function falcon(){
 let p=group()
 let hull=[[-7.9,.009,.009,-.19],[-7.4,.164,.157,-.168],[-6.75,.337,.31,-.108],[-5.98,.498,.446,-.053],[-5.42,.57,.503,-.024],[-4.4,.633,.58,.005],[-3.38,.733,.671,.008],[-2.03,.795,.726,.016],[-1.1,.838,.77,.005],[-.25,.93,.88,-.064],[.9,1.015,.97,-.076],[2.18,1.026,1.014,-.08],[3.55,1.003,1,-.088],[4.68,.916,.937,-.1],[5.63,.818,.812,-.095],[5.93,.808,.802,-.095]]
 loft(p,ink,hull.slice(0,5),64);loft(p,salt,hull.slice(4),64)
 band(p,honey,hull[4],.029);band(p,red,hull[3],.022)
 for(let k of [5,7,8,10,12,13,14,15])band(p,k===14?ink:seam,hull[k],k===14?.066:.01)
 let inlet=[[-3.46,.672,.397,-.783,.74],[-3.22,.746,.462,-.806,.79],[-2.6,.783,.491,-.786,.78],[-1.6,.838,.546,-.718,.8],[.5,.89,.67,-.43],[2.7,.78,.57,-.46]]
 loft(p,salt,inlet);seal(p,black,...inlet[0]);band(p,ink,inlet[0],.059);band(p,red,inlet[1],.024)
 box(p,dark,0,-.463,-3.28,1.19,.06,.59)
 loft(p,ink,[[-5.49,.05,.01,.461],[-4.74,.464,.24,.42],[-3.28,.62,.31,.446],[-1.2,.653,.348,.527],[1,.49,.314,.719],[3.69,.363,.18,.815],[5.52,.226,.09,.7]])
 canopy(p,-3.273,.527,2.09,.566,.81,false,true)
 for(let s of [-1,1]){
 let a=wing(p,s,.745,.145,4.41,-1.76,1.81,5.09,1.247,salt,true)
 let b=wing(p,s,.69,.048,2.435,3.568,5.69,3.43,1.438,ink)
 patch(p,red,b(.15,.08,.01),b(1,.122,.01),b(1,.63,.01),b(.15,.29,.01))
 patch(p,salt,b(.16,.346,.01),b(1,.727,.01),b(1,.95,.01),b(.16,.455,.01))
 let rails=[[-4.68,.056,.04,.1,1,.56],[-3.75,.23,.09,.105,1,.68],[-2.84,.436,.121,.088,1,.707],[-1.35,.61,.202,.02,.78,.869],[.1,.62,.195,.003,.66,.956],[3.13,.51,.217,-.028,.64,.992],[5.42,.387,.197,-.063,.52,1.029],[6.414,.284,.097,-.066,.65,1.048],[6.5,.02,.01,-.068,1,1.04]]
 for(let row of rails)row[5]*=s
 loft(p,salt,rails);for(let i of [2,4,5,6])band(p,seam,rails[i],.011)
 tube(p,red,rails.slice(0,-1).map(([z,w,h,y,e,x])=>[x+s*w,y,z]),.044)
 tube(p,ink,rails.slice(0,-1).map(([z,w,h,y,e,x])=>[x+s*w*.81,y+h*.6,z]),.051)
 tube(p,red,hull.slice(4,-1).map(([z,w,h,y])=>[s*w*.714,y+h*.706,z]),.049)
 for(let i=0;i<7;i++)box(p,black,s*1.18,.193,1.742+i*.076,.223,.016,.034)
 for(let z of [-1.95,.485,3.15,4.04]){let k=z<0?.87:1.047
 box(p,ti,s*k,z<0?.28:.234,z,.089,.084,.333)}
 for(let i=0;i<10;i++)box(p,ti,s*.922,-.181,4.33+.042*i,.076,.24,.018)
 for(let i=0;i<5;i++)box(p,black,s*.706,-.591,-3.05+.098*i,.038,.093,.058)
 let d=decal(p,darkID,s*.615,.295,-4.59,.71,.285);d.rotation.y=s*PI/2
 for(let i=0;i<4;i++){let l=decal(p,serial,s*.766,.237,-2.87+i*.104,.196,.06);l.rotation.y=s*PI/2}
 patch(p,ink,[s*.68,-.64,2.52],[s*1.11,-1.489,4.22],[s*1.126,-1.516,4.82],[s*.754,-.579,4.6])
 patch(p,red,[s*1.11,-1.489,4.22],[s*1.126,-1.516,4.82],[s*1.036,-1.32,4.807])
 }
 fin(p,1,0,.735,1.006,3.575,5.168,0)
 nozzle(p,7.05,0,-.095,.788,true)
 bake(p);patina(p,3.76,.003);return p
}

// Two static festival exhibits, with separate silhouettes and individual wheel contact patches.
export function exhibit(cat,number=0){
 const plane=group(),p=group(plane,0,2.38,0),paint=cat?lit:gray,trim=cat?honey:blue
 let shape=cat?[[-9.55,.012,.014,-.34],[-8.8,.36,.335,-.221],[-7.46,.592,.552,-.09],[-6.89,.651,.612,-.04],[-5.82,.73,.716],[-4.33,.783,.78],[-2.63,.91,.873],[-1.7,1.09,.89],[0,1.23,.852],[1.13,1.35,.727],[3.76,1.265,.56],[6,1.112,.35],[7.59,.667,.19],[8.42,.04,.02]]:
 [[-8.55,.01,.01,-.31],[-7.94,.263,.249,-.25],[-6.79,.546,.552,-.124],[-5.54,.617,.64,-.011],[-4.47,.693,.692],[-3.11,.761,.769],[-1.85,.823,.817],[-.19,1.085,.888],[1.65,1.22,.827],[3.35,1.1,.751],[5.2,.91,.649],[6.67,.815,.505],[7.21,.02,.01]]
 loft(p,cat?0x515963:0xa8aba9,shape.slice(0,3),32)
 loft(p,paint,shape.slice(2),32)
 for(let k of [2,3,5,6,8,10,11])band(p,seam,shape[k],.017)
 let z=cat?-4.59:-4.24
 loft(p,dark,[[z-2.46,.05,.05,.526],[z-1.79,.502,.204,.51],[z,.61,.26,.569],[z+1.9,.63,.22,.718],[z+3.74,.281,.11,.814]])
 canopy(p,z,.72,cat?2.22:1.62,.594,cat?.829:.746,cat)
 const id=label(String((cat?114:208)+number),'#233345','bold 177px Arial')
 for(let s of [-1,1]){
 let x=cat?1.57:.84,front=cat?-3.62:-2.41,mid=cat?1.69:1.05
 let nac=[[front,.676,.521,-.395,.36,s*mid],[front+.252,.708,.58,-.383,.38,s*mid],[.44,.778,.742,-.327,.55,s*mid],[2.89,.79,.795,-.21,.79,s*x],[5.21,.759,.758,-.147,1,s*x],[cat?7.34:6.86,.684,.68,-.12,1,s*x]]
 loft(p,paint,nac,24);seal(p,black,...nac[0]);band(p,dark,nac[0],.041)
 for(let i of [2,3,4])band(p,seam,nac[i],.016)
 nozzle(p,cat?8.22:7.71,s*x,-.115,.661)
 let spread=cat?5.36:5.91
 let at=cat?wing(p,s,1.766,.409,3.594,-1.315,6.227,5.56,1.488,paint):wing(p,s,1.15,.329,4.76,-1.55,1.312,5.221,1.58,paint)
 patch(p,trim,at(.894,0,.017),at(1,0,.017),at(1,1,.017),at(.894,1,.017))
 let a=decal(p,emblem,...at(.616,.568,.038),1.244,1.244);a.rotation.x=-PI/2
 if(cat){loft(p,paint,[[-4.6,.07,.042,.22,1,s*.613],[-2,.826,.172,.25,.67,s*1.228],[-.936,1.177,.218,.257,.6,s*1.609],[.69,1.654,.239,.227,.75,s*1.695],[2.262,1.27,.183,.24,1,s*1.55],[4.1,.687,.101,.296,1,s*1.577]],20)}
 else{loft(p,paint,[[-5,.135,.056,.138,1,s*.552],[-3,.358,.112,.196,1,s*.747],[-1,.814,.164,.19,1,s*1.035],[.376,.842,.187,.138,1,s*1.113],[2.641,.64,.198,.136,1,s*1.28],[5.313,.36,.123,.096,1,s*1.44],[7.178,.057,.038,.031,1,s*1.433]],20)}
 fin(p,s,cat?1.736:1.302,.397,cat?2.462:1.975,cat?3.543:3.097,cat?4.597:4.195,cat?1:2,cat?.102:.347)
 wing(p,s,cat?1.91:1.35,.069,cat?2.62:2.33,3.796,6.541,4.584,1.712,paint)
 // Small inspection covers, paint breaks, vents and festival markings
 let nacX=s*(mid+.738)
 for(let j=0;j<11;j++)box(p,joint,nacX,-.252,front+.58+j*.092,.047,.24,.031)
 for(let k of [3.92,4.42,5.12]){
 let lat=cat?1.57:.84
 let R=.77
 let zz=k+(cat?0:.28)
 band(p,0x777e80,[zz,R,R,-.159,.965,s*lat],.012)}
 for(let j=0;j<3;j++){
 box(p,0xe8ab51,s*(mid+.715),-.471,front+.52+j*.18,.04,.093,.124)}
 let sign=decal(p,emblem,s*(mid+.782),-.33,-.28,.661,.661);sign.rotation.y=s*PI/2
 let code=decal(p,id,s*(cat?.695:.637),.026,cat?-6.464:-5.59,.926,.403);code.rotation.y=s*PI/2
 tube(p,trim,shape.slice(2,7).map(([z,w,h,y=0])=>[s*w*.882,y+h*.48,z]),.061)
 for(let i=0;i<7;i++)box(p,joint,s*(cat?1.712:1.144),cat?.483:.38,-.571+i*.119,.344,.015,.038)
 }
 shadow(plane,0,1,13,21);shadow(plane,0,1,5,17);shadow(plane,0,-4,3.5,10)
 for(let s of [0,1,-1]){
 let x=s*(cat?2.135:1.702),z=s?1.167:cat?-5.809:-5.021,r=s?.425:.317
 rod(plane,chrome,[x*.76,1.95,z-.536],[x,r,z],.101)
 rod(plane,lit,[x*.94,1.671,z+.672],[x,r+.122,z-.062],.057)
 box(plane,paint,x*.772,1.358,z-.327,.114,.669,.658)
 rod(plane,dark,[x*.76,1.89,z-.44],[x,.618,z-.07],.036)
 for(let j=0;j<4;j++)cyl(plane,gray,x*(1-.03*j),r+.091+j*.131,z-.052-j*.047,.126,.043)
 rod(plane,gray,[x*.95,.62,z],[x*.81,.97,z+.41],.043)
 rod(plane,gray,[x*.81,.97,z+.41],[x*.84,1.38,z-.138],.041)
 for(let k of (s?[.084*s]:[.136,-.136])){
 let a=cyl(plane,black,x+k,r,z,r,.214,20);a.rotation.z=PI/2
 a=cyl(plane,lit,x+k,r,z,r*.578,.228,20);a.rotation.z=PI/2
 a=cyl(plane,dark,x+k,r,z,r*.24,.242,16);a.rotation.z=PI/2}
 shadow(plane,x,z,1.48,2.16,.052)
 for(let k of [-1,1])box(plane,0xffab14,x,.093,z+k*r,.581,.186,.207)
 }
 bake(plane);patina(plane,4.88,.006);return plane
}

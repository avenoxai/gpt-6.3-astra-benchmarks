const paws=[]
for(let s of [-1,1])for(let front of [true,false]){
 let limb=patch(dragon,skin,30,54,null,2,3.4),sinew=patch(dragon,browM,14,35),pad=group(dragon),toes=[]
 let haunch=orb(dragon,skin,V(),1,1,1),fore=front?1:-1
 orb(pad,skin,V(0,.86,0),1.99,1.04,2.03)
 for(let j=0;j<7;j++)blade(pad,armor,V(1.68*sin(j*.8),1.23,1.23*cos(j*.8)),.64,.68,1.14,-.46,j*.8,.1)
 bake(pad)
 for(let i=-1;i<=2;i++){
 let d=i-.5,finger=group(pad),reach=1-.16*abs(d)
 finger.position.set(d*1.05,.7,.94-.32*abs(d));finger.scale.set(.89,.88,reach)
 finger.rotation.y=d*.293+s*.039
 horn(finger,skin,[V(0,.19,-.68),V(0,.19,.65),V(0,.37,1.5),V(0,-.028,2.47),V(0,.05,2.88)],[.37,.77,.69,.64,.26],Y,.093,1.12)
 horn(finger,claw,[V(0,-.073,2.07),V(0,.29,2.72),V(.024,.08,3.51),V(-.132,-.76,4.14)],[.49,.57,.4,.018],Y,.129,1.12)
 for(let j=0;j<4;j++)blade(finger,armor,V(0,.71+.18*sin(j*1.42),.21+.64*j),.61,.68,.62,.39-.22*j)
 bake(finger);toes.push(finger)
 }
 if(front&&s===1)paws.push(pad)
 anatomy.push((t,{up,crouch,spring,flying,shoulderY,hipY,lunge,breath})=>{
 let y=front?shoulderY:hipY,k=front?1:.82,z=front?9:-7,step=front?.0:.45,release=S(23.95+step,25.32+step,t),fly=S(24.2+step,27.59+step,t)
 let grip=pulse(20.24+.13*s,22.72,24.07+step,24.86+step,t)
 let ankle=V(s*(6.38+(.26*sin(t*1.06)+.59)*fly),-.08+release*(2.82+fly*(y-5.72)),z+1.11*s+mix(-4.68*max(0,min(t-23.66,.48+step))**2,-8.36-1.09*sin(phase(t-.63)),fly))
 pad.position.copy(ankle);pad.rotation.x=release*(1.18+1.21*fly)
 pad.rotation.y=.16*s
 toes.forEach((toe,i)=>{toe.rotation.x=-.036+.11*grip+.46*release+.029*sin(t*3.79+i)*grip;toe.rotation.y=(i-1.5)*(.31-.12*grip-.079*release)+.05*s})
 let root=V(s*3.76,y+.95,z-2*fore+lunge),
 elbow=V(s*(7.17+1.16*crouch-1.55*fly),y*.73+.35+fly*1.71,z-fore*(3.33+1.98*crouch)+lunge-3.73*fly),
 joint=plus(ankle,0,2.23+fly,fore*(-1.85+fly*1.6)+fly*2.44)
 if(!front)elbow.z-=2.02
 haunch.position.copy(vec(root,elbow,.46));haunch.scale.set(3.05-.31*k+.46*crouch,4.37+.24*breath,3.45+.21*crouch);haunch.rotation.x=.44*fore+.66*fly
 let a=[root,vec(root,elbow,.62),elbow,vec(elbow,joint,.39),joint,plus(ankle,0,1.12,0),plus(ankle,0,.85,0)]
 dendrite(limb.geometry,a,[2.05,3.25+.34*crouch,2.22,2.07,1.32,1.56,.56],X,.088,[1,1.04,1.06,.82,1,1,1])
 dendrite(sinew.geometry,a.map((p,i)=>plus(p,s*[1.8,2.58,2.01,1.58,1.23,.88,.45][i],0,-.36*fore)),[.23,.94,.75,.57,.28,.22,.02],X,.07,.59)
 })
}
const numF=6
for(let s of [-1,1]){
 let arm=patch(dragon,skin,32,60,null,2,6),knuckle=patch(dragon,crest,19,19),flex=patch(dragon,browM,16,39),webs=[],fingers=[],lines=[]
 for(let k=0;k<numF;k++){
 webs.push(patch(dragon,wing,21,37))
 fingers.push(patch(dragon,k===0?armor:wingTendon,14,36,null,1,4))
 let a=[];for(let j=0;j<3;j++)a.push(patch(dragon,veinM,5,30))
 lines.push(a)
 }
 let armWeb=patch(dragon,wing,24,48)
 anatomy.push((t,{up,lunge,crouch,shoulderY,shrug,flying,breath,spring})=>{
 let u=t-(s<0?.47:0),open=S(4.63,10.69,u),spread=S(6.07,11.51,u),first=S(23.11,24.31,u+.25*(1-s)),
 amp=1-.74*S(33.21,36.8,t),roll=.047*s*sin(t*1.09)
 function wave(delay){
 let a=t-delay-.054*s
 return mix(.23+.107*sin(t*1.1+delay+s*.25)+.65*S(20.61+delay,23.97+delay,u),.728*cos(phase(a))*amp+.086, S(23.86,24.88,a))+roll
 }
 let root=V(3.42*s,shoulderY+2.69+shrug,4.89+lunge),
 elbow=plus(root,s*(3.13+10.98*open),3.14+11.86*sin(wave(.013))*open+1.96*crouch,-12.37+5.51*open),
 wrist=plus(elbow,s*(.46+17.89*cos(wave(.21))*open),5.03+13.87*sin(wave(.24))*open+3.94*sin(open*PI),11.72+2.8*open-3.48*flying),
 hip=V(3.12*s,8.9+up*.68,-8.45),
 peak=plus(wrist,s*1.83,2.01,2.97)
 let path=[root,vec(root,elbow,.37),elbow,vec(elbow,wrist,.31),vec(elbow,wrist,.76),wrist,plus(wrist,s*.78,.13,.23)]
 dendrite(arm.geometry,path,[3.26,3.12+.42*crouch,1.97,1.66,1.13,1.29,.49],Y,.067,[1,1.17,1.13,.94,.92,.78,.81])
 dendrite(knuckle.geometry,[wrist,vec(wrist,peak,.56),peak,plus(peak,0,-.24,.67)],[.94,.53,.17,.014],X,.081)
 dendrite(flex.geometry,path.map((p,i)=>plus(p,.1*s,[1.2,2.93,1.81,1.27,.76,.81,0][i],-.12)),[1.2,1.34,.86,.71,.51,.34,.11],Z,.083,.47)
 let sheets=[]
 for(let k=0;k<numF;k++){
 let a=[.23,-.21,-.632,-1.063,-1.51,-1.94][k],len=[43,40.5,38.4,36.1,34.74,33.56][k]
 let f=S(.08*k,.61+.076*k,spread),pts=[]
 for(let i=0;i<=37;i++){
 let l=i/37,waveY=wave(.29+.46*l+.047*k),theta=mix(-1.42-.059*k,a-.28*l+.07*sin(l*PI),f)
 let angle=waveY-.112-.241*l+.104*cos(k*.81+t*.65)-.048*k-.15*spring
 let pt=plus(wrist,s*len*l*cos(theta)*mix(.77,cos(angle),f),len*l*mix(-.283-.017*k+.062*sin(5*l),sin(angle)*(.99-.067*k),f)+sin(l*PI)*mix(-.83,2.84,f),len*l*sin(theta)*mix(.96,.932,f)-l*l*1.67)
 let floorY=1.62+1.21*sin(l*PI)-(dragon.position.y-cap)*.69-8*S(25,26.21,t)
 pt.y+=Math.log1p(exp(floorY-pt.y))*(1-S(25,26.54,t))
 pts.push(pt)
 }
 sheets.push(pts)
 dendrite(fingers[k].geometry,pts,pts.map((p,i)=>(k===0?1.26:.84)*(1-.89*(i/37))*(.83+.26*pow(abs(cos(i/37*PI*3)),12))),Y,.127,.87)
 }
 sheets.push(sheets[5].map((p,i)=>vec(wrist,hip,i/37)))
 for(let k=0;k<numF;k++){
 let tendons=[[],[],[]],A=sheets[k],B=sheets[k+1]
 webs[k].geometry.update((a,v,i,j)=>{
 let p=vec(A[j],B[j],a),loft=sin(PI*a)*v
 p.lerp(wrist,loft*(.047+.136*spread)*v**5);p.z+=loft*(1.26+2.19*spread)*v**4
 p.y+=loft*((.42+1.54*spread)*sin(v*PI+.31)+.63*spread*(1-v)+.56*cos(phase(t-.65)-v*1.47)*v)+.146*sin(PI*a*6)*sin(v*5.74+tmWave(t,k))*(1.21-.71*spread)*v
 if(i===4||i===10||i===17)tendons[i===4?0:i===10?1:2].push(p)
 return p
 })
 tendons.forEach((pts,j)=>dendrite(lines[k][j].geometry,pts,pts.map((p,i)=>.078-.068*i/37),Y,.05))
 }
 armWeb.geometry.update((a,v)=>{let p=curve([root,elbow,wrist],a*2),b=vec(hip,wrist,a)
 return plus(vec(p,b,v),0,1.21*sin(PI*v)*sin(a*PI),0)})
 })
}
function tmWave(t,k){return t*2.8+k*1.934}


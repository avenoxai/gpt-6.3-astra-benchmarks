const land=group(),town=group(),rock=mat(0x444951,5),rockB=mat(0x373d43,5),barren=mat(0x645b4f,5),sand=mat(0x897765,5),wood=mat(0x634638,6),beam=mat(0x423736,6),lime=mat(0xb7a794,5),roof=mat(0x59443d,6),amber=mat(0xffbd61,7),red=mat(0x984733,6),sail=mat(0xc8b79b,6),rail=mat(0x302929,6),stoneM=mat(0x695f54,5)
const cube=(p,m,x,y,z,w,h,d,ax=0,ay=0,az=0)=>{let o=orb(p,m,V(x,y,z),w,h,d,ax,boxG);o.rotation.set(ax,ay,az);return o}
function beamBetween(p,m,a,b,w){
 let o=orb(p,m,vec(a,b,.5),w,a.distanceTo(b),w,0,boxG)
 o.quaternion.setFromUnitVectors(Y,unit(b.clone().sub(a)));return o
}
function cliff(x,y,z,w,d,rough=.18,m=rock,segments=15,h=11,capRadius=.65){
 let r=R(0,80),lut=[],dx=R(-.17,.17),dz=R(-.2,.2)
 for(let i=0;i<segments;i++)lut.push(R(1-rough,1+rough))
 patch(land,m,segments,h,(u,v,i,j)=>{
 let a=u*TAU,k=lut[i%segments],l=.039*cos(j*1.7+r+a*5)+.058*sin(a*8+v*6+r)+.06*sin(a*5+v*2+r),e=pow(v,3.8),f=(1.13-.29*v+l+rough*.29*sin(i%segments+j*8.1+r))*k*mix(1,capRadius,S(.77,.99,v))
 if(j==h)f=0
 let yy=j===h?y:-6+(y+6)*min(1,v*1.05)+y*rough*.74*sin(a*3+v*3+r)+.047*y*sin(v*5+a*5+r)
 return V(x+w*(f*cos(a)+dx*(1-v)),yy,z+d*(f*sin(a)+dz*(1-v)))
 })
}
cliff(0,25.93,-4,15.95,25.62,.084,rock,44,19,.91)
cliff(-5,23.1,-33,17,38,.18,rockB,28,13,.8)
for(let j=0;j<98;j++){
 let a=j*2.4,r=R(.79,1.14),z=R(-64,12)
 if(j<48)cliff(13*cos(a)*r,R(12,26)-4*r,18*sin(a)*r-2,R(2,6),R(2,6),.17,j%4?rock:rockB,9,10,.73)
 else cliff((j%2?1:-1)*R(10,19),R(6,23),z-12,R(2,6),R(2,6),.24,j%2?rock:rockB,9,9)
}
patch(land,barren,84,112,(u,v)=>{
 let a=u*TAU,f=v**.7,x=14*f*cos(a),z=-4+22*f*sin(a),y=cap-.22+.096*sin(1.68*x+z*2.11)+.07*sin(z*3.6)+.15*cos(x-.71*z)+R(-.058,.058)-2.27*S(.887,1,f)
 return V(x,y,z)
})
for(let i=0;i<265;i++){
 let q=R(-2.4,2.4),r=R(23,38)
 cliff(cos(q)*r,R(.24,6.06),sin(q)*r*1.28-13,R(1.1,6),R(1.2,6),.25,i%4?rock:rockB,7,5)
}

// Wind-eroded headlands behind the cove
function ridgeNoise(a,r){
 return .38*sin(a*3+.7*r)+.21*sin(a*7+1.1*r)+.127*cos(a*13+.51*r)+.1*sin(a*24+r)+.059*sin(a*48+1.143*r)+.046*cos(a*79+.36*r)+.033*sin(a*132+.56*r)
}
for(let i=0;i<2;i++){
 patch(land,rockB,640,24,(u,v,j,k)=>{
 let a=-PI*1.02+u*PI*1.32,r=451+158*i+66*sin(5*a+i)+89*v+47*ridgeNoise(a*2,7*v+33*i)
 let y=(26+23*i+31*ridgeNoise(2*a,1.55*i)+16*ridgeNoise(7*a,i*6))*S(0,.13,u)*S(1,.84,u)
 return V(cos(a)*r, -4+v*y+R(-2,2)*v,sin(a)*r)
 })
}
function stack(x,z,h,w){
 let r=R(0,7),skew=R(-.5,.5)
 patch(land,rockB,46,29,(u,v,i,j)=>{
 let a=u*TAU,rs=ridgeNoise(a,r+v*1.9),rw=1.06-.45*v-.48*S(.58,1,v),cap=S(.91,1,v)
 let f=(rw+.27*rs+.049*sin(a*19+3*v+r)+.03*sin(a*8+29*v)+.038*R(-1,1))*(1-cap)
 let y=-3+(h+3)*v+(1-cap)*(2.4*ridgeNoise(3*a,r+v*6)+3*rs)
 return V(x+w*(f*cos(a)+skew*v),y,z+w*(.84*f*sin(a)-.23*v))
 })
}
for(let [x,z,h,r] of [[-204,52,45,24],[-255,94,22,17],[155,-140,45,24],[184,272,31,13],[-399,347,26,10],[-526,471,92,38],[109,544,63,26]]){
 stack(x,z,h,r)
 for(let i=0;i<6;i++)stack(x+R(-1.2,1.2)*r,z+R(-r,r),h*R(.14,.79),r*R(.18,.78))
}
bake(land)
let chips=instances(scene,new T.IcosahedronGeometry(1,0),rockB,1400)
for(let i=0;i<1400;i++){let a=R(0,TAU),r=sqrt(R()),w=R(.04,.69)*r;inst(chips,i,V(13*r*cos(a),cap-.212+R(-.12,.18)-2*S(.89,1,r),-4+21*r*sin(a)),w,.37*w,w*.87,R(-.26,.26),R(0,6),R(-.41,.41))}
let quay=group(town)
for(let i=0;i<3;i++){
 let x=25+i*9
 for(let j=-6;j<100;j++){
 let z=j*.48
 cube(quay,wood,x,1.34+R(-.024,.024),z,R(3.22,3.36),.19,.45,0,R(-.013,.013))
 if(j%7===0)for(let s of [-1,1])cube(quay,beam,x+1.61*s,.16,z,.24,R(3.26,4.3),.26,0,.13,.036*s)
 }
}
cube(quay,beam,34,1,10,28,.85,5)
cube(quay,beam,34,1,34,28,.85,3)
for(let i=0;i<16;i++){
 let x=22+(i%4)*6,z=-17+floor(i/4)*6.38
 let h=R(3.28,5.13),w=R(3.64,5.17)
 cube(quay,beam,x,.63,z,5.66,2.06,6.42)
 cube(quay,i%3?stoneM:lime,x,1.47+h/2,z,w,h,5.33)
 for(let s of [-1,1]){
 cube(quay,roof,x+s*w*.25,2.09+h,z,w*.67,.29,5.9,0,0,-s*.56)
 cube(quay,wood,x+s*w*.44,1.5+h/2,z+2.715,.21,h,.2)
 for(let j=0;j<2;j++)cube(quay,(i+j)%3===1?amber:dark,x+s*w*.23,2.43+h*.43*j,z+2.679,.58,.81,.09)
 }
 cube(quay,stoneM,x+1,3+h,z-.43,.78,2.3,.68)
}
bake(quay)
function cyl(p,m,x,y,z,r,R,h,n=18){
 return patch(p,m,n,3,(u,v)=>V(x+mix(r,R,v)*sin(u*TAU),y+v*h,z+mix(r,R,v)*cos(u*TAU)))
}
function beacon(x,z,size){
 let b=group(town);b.position.set(x,0,z);b.scale.setScalar(size)
 cyl(b,rockB,0,-2,0,5.8,4,5,12);cyl(b,stoneM,0,3,0,3.49,2.26,14,20)
 for(let y of [3,4,8,12,16,16.47]){let r=3.98-y*.093;cyl(b,beam,0,y,0,r,r+.1,.37,20)}
 cyl(b,beam,0,16.87,0,3.39,3.4,.47)
 cyl(b,amber,0,17.5,0,1.46,1.46,2.17)
 cyl(b,roof,0,19.76,0,2.8,.055,3.06)
 for(let i=0;i<16;i++){
 let a=i*PI/8
 cube(b,rail,3.27*cos(a),17.86,3.27*sin(a),.105,1.32,.1)
 if(i%2===0)cube(b,beam,1.49*cos(a),18.62,1.49*sin(a),.26,2.89,.27)
 if(i%4===0)cube(b,dark,2.69*cos(a),11.6,2.69*sin(a),.59,1.74,.52)
 }
 cyl(b,beam,0,18.47,0,3.38,3.38,.12)
 cube(b,rail,0,22,0,.15,6,.15)
 bake(b);flag(b,V(0,24.9,0),3.82,1.13,red)
}
const cloth=[],boats=[]
function flag(parent,p,w,h,m,rot=0){
 let g=patch(parent,m,22,7);g.position.copy(p);g.rotation.y=rot;cloth.push([g,w,h])
}
beacon(30.4,20.4,.82);
for(let i=0;i<13;i++){
 let boat=group(town),h=R(5.58,9.09),x=[29.4,38.4,47.32,52.68][i%4],z=11.41+floor(i/4)*12.15+R(-2,2)
 if(i===4)continue
 boat.position.set(x,0,z);boat.rotation.y=R(-.29,.31)
 patch(boat,i%3?wood:beam,24,10,(u,v)=>{let a=u*TAU;return V(sin(a)*(.37+.89*v),-.63+v*1.65+.45*cos(a)**4,cos(a)*(2.71+1.48*v))})
 cube(boat,beam,0,h*.5,0,.141,h,.177)
 cube(boat,wood,0,.71,0,1.55,.13,5.92)
 cube(boat,beam,0,h-.67,0,4,.12,.11,0,.2,.22)
 for(let s of [-1,1])beamBetween(boat,rail,V(0,h-.12,0),V(0,1,s*3.87),.044)
 if(i%3===2)patch(boat,i%2?red:sail,12,14,(u,v)=>V((u-.5)*3.93,1.56+v*(h-2.21)+.94*(u-.5),.88*sin(PI*u)-u*.56+.24*sin(v*PI)))
 bake(boat);flag(boat,V(0,h,0),1.74,.45,i%2?red:sail)
 boats.push([boat,h,x,z])
}
function seabird(){
 let b=group(),w=[]
 orb(b,sail,V(),.112,.13,.44);orb(b,sail,V(0,.077,.345),.106,.12,.139);orb(b,claw,V(0,.057,.49),.039,.032,.143)
 for(let s of [-1,1]){
 let g=patch(b,sail,16,5);w.push([s,g])
 }
 bake(b)
 return [b,w]
}
let gulls=Array.from({length:23},seabird)
function harbor(t,state){
 let wind=un.wind.value=pulse(24.63,25.68,26.7,28.39,t)
 for(let [g,w,h] of cloth)g.geometry.update((u,v)=>V(w*u,-h*(v+.15*u+.079*sin(7*u-t*5)+.13*sin(8*t)*wind*u),w*u*(.128+.113*wind)*sin(8*u-6*t-13*wind+.64*v)))
 for(let [b,h,x,z] of boats){b.position.y=.095*sin(t*1.56+x*.13-z*.4)+.38*wind*sin(z+t*4);b.rotation.z=.087*sin(t*1.84+h)-wind*.21;b.rotation.x=.044*sin(t*1.2+x)-wind*.054}
 gulls.forEach((item,i)=>{
 let [g,w]=item;let v=t*1.9+i*.14
 if(i===0) {
 let a=t-13.465
 g.position.copy(head.localToWorld(plus(EYE,3.22+.44*a,.35-.86*a,-.13+6.37*a)));g.rotation.set(0,head.rotation.y,.24)
 g.visible=t>11.6&&t<15.9
 }else{
 let a=t*.17+18.54*i,r=37+i*.77
 g.position.set(r*cos(a)+4,10+i*.97+2.6*sin(a*3)+15*S(24,28,t),18+sin(a)*r+37*S(24,32,t))
 g.rotation.y=-a;g.rotation.z=.44*cos(a)
 }
 for(let [s,o] of w)o.geometry.update((u,v)=>V(s*u*1.02,.32*sin(PI*u)+.44*u**1.3*sin(v*.2+t*10.91+i*73)*(.54+.45*cos(i+t*1.42)),(.51-v)*(.39-.32*u**3)-.24*u**4+.09*sin(PI*u)))
 })
}


const cap=26,spine=patch(dragon,skin,56,160,null,6,14),dewlap=patch(dragon,throat,24,92,null,2.2,8)
let ridges=instances(dragon,scaleBlade,armor,1800),edges=instances(dragon,scaleBlade,edgeM,1000)
let sailG=grid(12,15,(u,v)=>V(.26*cos(TAU*u)*(1-v),v*(1.43-.49*v)+sin(TAU*u)*.045,-1.83*v+sin(TAU*u)*.66*(1-v)**.73))
let spines=instances(dragon,sailG,claw,100)
let orients=new T.Matrix4(),stripeSeeds=[];
for(let i=0;i<2000;i++)stripeSeeds.push(R(.85,1.15))
function travel(t){
 let a=max(0,t-23.66),b=max(0,a-2.12),z=4.68*min(a,2.12)**2+b*19.84+4.9*(b-2+2*exp(-b*.5))
 let x=-.74*max(0,t-27)**2
 let y=cap+11.45*S(23.89,26.07,t)+b*2.15+9*S(27.6,33,t)+1.48*sin(b*1.72)*S(0,2,b)
 return V(x,y,z)
}
function phase(t){let dt=t-24.3;return dt*1.78-.018*dt*dt}
function pose(t){
 let wake=S(2,7.48,t),lift=S(4.4,11,t),roar=pulse(15.34,17.33,18.75,20.37,t),crouch=pulse(20,23.48,23.55,24.54,t),spring=pulse(23.6,24.89,25.06,26.91,t),flying=S(24.03,26.9,t),
 breath=.32*sin(t*1.36-.8)+.78*pulse(1.2,3.68,4.05,5.78,t)+.77*pulse(14.85,16.52,16.67,17.76,t),inflation=.42*breath+.84*roar,
 up=.95*wake+lift*1.54-2.48*crouch+spring*2.25+1.56*flying+.48*breath,
 bank=-.18*S(26,29,t)+.49*S(29,33.4,t)-.29*S(34.1,39,t),
 hipY=8.47+up*.67,shoulderY=8.15+up,headY=4.62+1.34*breath+10.97*lift+4.25*roar-7.1*crouch+3.54*spring-3.66*flying+.24*sin(t*2.5),
 headX=4.56*(1-lift)+1.4*sin(t*.53+.7)+1.9*pulse(10,12,14.61,17,t),
 headZ=21.4+1.36*crouch-2.14*roar+2.61*flying,
 lunge=-1.34*crouch+2.05*spring,shrug=.44*breath+1.09*S(5.35,9,t)+1.51*crouch+.69*cos(phase(t))*flying;
 let origin=travel(t);dragon.position.copy(origin);un.origin.value.copy(plus(origin,0,8,0))
 dragon.rotation.set(-.106*spring+.047*sin(phase(t))*flying,-.077*max(0,t-27)*.71,bank,'YXZ')
 let A=[]
 for(let i=0;i<=8;i++){
 let f=1-i/8,tau=t-1.79*f,g=S(24.12,26.27,tau)
 A.push(V(f*(12.7*sin(f*5.49+.43*tau)*(1-g)+g*(6.4*sin(tau*1.41)+28*bank)),mix(hipY,1.92+.85*sin(f*4+tau),f**.62)+f*g*(4.4+3.33*sin(phase(tau)))+f*(travel(tau).y-origin.y)*.64,-9-52*f+f*4.59*(1-g)))
 }
 A.push(V(-.39*sin(.85*t),9.1+up*.76,-2.8+lunge*.3),V(.19*cos(t),shoulderY,3.69+lunge*.72),V(.23*sin(t*.69),shoulderY+.86+shrug*.5,8+lunge),
 V(headX*.33,mix(shoulderY,headY,.49)+1.94+roar*1.64,12+lunge),V(headX*.75,headY+.39+1.12*roar,16.9+lunge),
 V(headX,headY,headZ+lunge))
 let widths=[.062,.78,1.15,1.4,1.62,1.98,2.42,3.5,4.89,5.67,6.44+.57*breath,5.37+.33*breath,3.76+.17*inflation,3.02,2.6],
 heights=[.093,.84,1.29,1.66,1.93,2.12,2.63,3.89,5.29,6.28,7.04+inflation,6.14+inflation,4.23+inflation,3.73+inflation,2.24]
 function vertebra(e){
 let o=curve(A,e),z=unit(curve(A,e+.025).sub(curve(A,e-.025))),x=unit(Y.clone().cross(z)),y=unit(z.clone().cross(x))
 return {o,x,y,z,w:spline(widths,e),h:spline(heights,e)}
 }
 function point(B,a,extra=0){
 let {o,x,y,z,w,h}=B,c=cos(a),s=sin(a),b=1+.018*cos(a*8+o.z*.98)+.017*sin(a*13-o.z*.66)+.032*c*sin(t*1.37-o.z*.22)
 return o.clone().addScaledVector(x,(w*b+extra)*s).addScaledVector(y,(h*b+extra)*c)
 }
 let B
 spine.geometry.update((u,v,i,j)=>{if(!i)B=vertebra(v*14);return point(B,u*TAU)})
 dewlap.geometry.update((u,v,i,j)=>{if(!i)B=vertebra(6+7.94*v);return point(B,PI+(u-.5)*1.66,.046+.136*sin(v*196)+inflation*v**3*.95)})
 let n=0,m=0,k=0
 for(let i=0;i<73;i++){
 let f=i/73,e=.32+13.52*f,B=vertebra(e),r=.58+.52*S(.04,.59,f),b=1-.26*S(.76,1,f)
 let count=Math.ceil(3.45*B.w**.74)
 for(let j=-count;j<=count;j++){
 let a=(j+(i%2)*.5)*2.18/count,cs=cos(a),sn=sin(a),normal=unit(B.y.clone().multiplyScalar(cs).addScaledVector(B.x,sn)),
 x=unit(normal.clone().cross(B.z)),l=stripeSeeds[n+m],p=point(B,a,-.077)
 D.position.copy(p);D.quaternion.setFromRotationMatrix(orients.makeBasis(x,normal,B.z))
 D.rotateX(.027+.11*l+.051*sin(i*9+j*8));D.rotateY(-.31*sn+.43*(l-1))
 D.scale.set(1.63*B.w/count*l,.73*r*l*b,(1.17-.32*S(.7,.97,f))*l)
 D.updateMatrix()
 if((i*5+j*2)%7<2 && m<999)edges.setMatrixAt(m++,D.matrix);else ridges.setMatrixAt(n++,D.matrix)
 }
 if(i%2===1||i>44){
 D.position.copy(point(B,0,-.32));D.quaternion.setFromRotationMatrix(orients.makeBasis(B.x,B.y,B.z));D.rotateX(-.085+.24*sin(i*5));
 D.scale.set(1.59*r,r*(1+1.56*S(.36,.84,f)+.22*sin(i*19)),1.29*r);D.updateMatrix();spines.setMatrixAt(k++,D.matrix)
 }
 }
 ridges.count=n;edges.count=m;spines.count=k;for(let g of [ridges,edges,spines])g.instanceMatrix.needsUpdate=true
 head.position.copy(A[14]);head.rotation.set(.139+.235*(1-wake)+.059*sin(t*1.05)-.36*roar-.23*spring-.095*flying,.62*(1-lift)-.145*sin(t*.83)+.085*S(12,14,t),-.11+.123*lift+.083*sin(t*1.56),'YXZ')
 jaw.rotation.x=.026+.022*breath+.443*roar+.018*sin(t*22)*roar+.072*spring
 let state={t,wake,lift,roar,crouch,spring,flying,breath,inflation,up,bank,hipY,shoulderY,lunge,shrug,origin,A,vertebra,point}
 for(let f of anatomy)f(t,state)
 return state
}
for(let s of [-1,1]){
 let keel=patch(dragon,wing,14,44,null,1,1),barb=patch(dragon,claw,12,40)
 anatomy.push((t,{vertebra})=>{
 let samples=[]
 keel.geometry.update((u,v,i,j)=>{
 if(i===0){let B=vertebra(v*2.07),w=sin(v*PI)**.65
 samples[j]=[B, B.o.clone().addScaledVector(B.x,s*(B.w+9.44*w*(1-v))).addScaledVector(B.y,w*(.26+s*.51+sin(t-v*3))).addScaledVector(B.z,-14.82*w*(1-v)**1.46)]
 }
 let [B,Q]=samples[j];return vec(B.o,Q,u).addScaledVector(B.y,.31*sin(PI*u))
 })
 dendrite(barb.geometry,samples.map(a=>a[1]),samples.map((a,i)=>.037+.22*sin(PI*i/44)),Y,.089)
 })
}


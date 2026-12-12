const vaporM=shader(`
varying float opacity;varying vec3 tint;
void main(){
 vec2 p=U-.5;float q=sat(1.-4.*dot(p,p));
 float d=fb(U*6.+vec2(tm*.19,tm*.1)+P.xy*.09);
 gl_FragColor=vec4(tint,opacity*pow(q,2.)*ss(.18,.76,d));
}`,{},`
attribute vec3 tintA;attribute float alpha;
varying vec3 P,N,L,tint;varying vec2 U;varying float opacity;
void main(){vec4 a=instanceMatrix[3];P=a.xyz;
 vec4 v=viewMatrix*a;v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
 U=uv;opacity=alpha*smoothstep(2.,19.,-v.z);tint=tintA;gl_Position=projectionMatrix*v;}`)
vaporM.depthWrite=false;vaporM.transparent=true;vaporM.forceSinglePass=true
let mist=layer(instances(scene,new T.PlaneGeometry(1,1),vaporM,245),1)
let alpha=new T.InstancedBufferAttribute(new Float32Array(245),1),tints=new T.InstancedBufferAttribute(new Float32Array(245*3),3)
mist.geometry.setAttribute("alpha",alpha);mist.geometry.setAttribute("tintA",tints)
let ash=layer(instances(scene,new T.IcosahedronGeometry(1,0),rockB,390),1),drops=layer(instances(scene,new T.TetrahedronGeometry(.79),mat(0xb0ced3,7),1980),1)
const scud=Array.from({length:2100},()=>Array.from({length:8},()=>R()))
function particles(t,state){
 let k=0;
 function puff(p,a,b,d,r=.68,g=.749,h=.79){
 if(d<=.001)return
 inst(mist,k,p,a,b,1);alpha.setX(k,d);tints.setXYZ(k,r,g,h);k++
 }
 for(let i=0;i<77;i++){let [a,b,c,d,e]=scud[i],pos=V(a*392-202+t*1.35,b*14,c*263-127)
 puff(pos,44+72*d,8+e*18,.17+.18*d)}
 for(let i=0;i<43;i++){
 let [a,b,c,d,e]=scud[i+100],p=V(850*a-546+t*1.37,3+b*15,1050*c-376)
 if(abs(p.x)>72||p.z< -72||p.z>440)puff(p,232+136*e,31+23*d,.39,.64,.71,.766)
 }
 for(let i=0;i<23;i++){
 let [a,b,c,d,e]=scud[i],v=(a+t*.47)%1
 let p=head.localToWorld(V((i%2?1:-1)*(2.05+3*v+d),.73-v*2.58+v*b*4,7.77+v*11))
 puff(p,1+7*v,1+5*v,sin(PI*v)*.137*(pulse(1.05,2.6,4.45,5.72,t)+pulse(15.1,16.3,19.63,20.49,t)))
 }
 for(let i=0;i<127;i++){
 let [a,b,c,d,e,f,g]=scud[230+i],u=t-23.76-b*1.35-(i>59?1:0),v=clamp(u/3.32),z=TAU*a,r=6+u*(4+8*c)
 if(i<60)puff(V(r*cos(z),26+v*9*e,5+r*sin(z)+14*v),6+v*24,4+v*16,sin(PI*v)*.63,.51,.477,.446)
 else puff(V((r+21)*cos(z)+4,v*13*e,17+(r+21)*sin(z)),7+v*31,6+v*24,sin(PI*v)*.76,.76,.83,.84)
 }
 mist.count=k;mist.instanceMatrix.needsUpdate=alpha.needsUpdate=tints.needsUpdate=true
 ash.visible=t>21.4&&t<28.31;drops.visible=t>24.79&&t<30
 for(let g of [ash,drops])if(g.visible){
 let spray=g===drops
 for(let i=0;i<g.count;i++){
 let [a,b,c,d,e,f,h,j]=scud[i],grip=i<64&&!spray,u=max(0,t-(spray?24.81:grip?21.58:23.78)-1.49*b),angle=a*TAU,r=(spray?22:grip?1.7:4)+c*(grip?1.48:9)+u*(spray?18:grip?1:4)*(e+.29)
 let p=V(r*cos(angle)+(grip?6.2:0),(spray?0:25.91)+u*((grip?2:spray?16:11)*d-4.9*u),r*sin(angle)+(grip?11:9)+u*f*4),w=u>0&&u<3.3?(spray?.09:grip?.088:.26)*(.21+j):.0001
 inst(g,i,p,w,w*(spray?2.7:.467),w*1.06,u*a*4.24,h*6,u*3.75*d)
 }
 g.instanceMatrix.needsUpdate=true
 }
}
const cuts=[0,5.75,11.75,15.75,20,23.75,29,34.25,40]
function cinematography(t,state){
 let j=cuts.findIndex(v=>v>t)-1;if(j<0)j=7
 let u=clamp((t-cuts[j])/(cuts[j+1]-cuts[j])),s=S(0,1,u),e=.51*u+.49*s,O=state.origin,H=head.getWorldPosition(V()),eye=head.localToWorld(EYE.clone()),C=plus(O,0,11,3),p,q,f,bl,roll=0
 switch(j){
 case 0:
 p=vec(V(47.33,1.91,59.96),V(44.9,4.51,46.81),u)
 q=vec(V(21,5.48,15),V(5.1,30.75,12.11),e)
 f=43-1*u;bl=1.87;break
 case 1:
 p=vec(V(60,7,79),V(35,9.9,129),u)
 q=vec(V(8,29,8),V(1,34,4),e)
 f=40+2*u;bl=1.09;break
 case 2:
 p=head.localToWorld(plus(EYE,9.8-3.81*u,.02+.67*u,3.59-2.93*u))
 q=head.localToWorld(plus(EYE,.26,.18,.44-.78*e))
 f=26-3*u;bl=6.4;roll=.045;break
 case 3:
 p=vec(V(25,34.69,52.39),V(32.75,31.02,43.27),u)
 q=vec(H,C,.124);f=34+1.63*e;bl=2.68;break
 case 4:
 p=vec(V(13.06,27.62,21.6),V(17.12,28.06,22.49),u)
 q=vec(V(6,27.13,11.47),V(4,32.64,8.24),e)
 f=33+13*e;bl=3.07;break
 case 5:
 p=vec(V(27,8,122),V(114,14,143),e)
 q=vec(plus(C,0,8,1),plus(C,0,3,1),e)
 f=49+1.36*u;bl=1.43;break
 case 6:
 p=plus(C,106+3*u,-11+33*u,66-111*u)
 q=vec(C,H,.32)
 f=41+3.25*e;bl=.96;break
 case 7:
 p=plus(C,77+51*u,22-37*u,-99-92*u)
 q=plus(C,-8,-2+17*u,6)
 f=41.53-11.31*u;bl=.86;break
 }
 let shake=.00108+.0026*state.roar+.0051*pulse(24.63,25.44,25.63,27.11,t)
 let d=p.distanceTo(q)
 p.x+=d*shake*(sin(2.34*t)+.21*sin(17.64*t))
 p.y+=d*shake*(.84*sin(1.79*t)+.21*sin(25.16*t))
 cam.position.copy(p);cam.lookAt(q);cam.rotateZ(roll+.0015*sin(t*2.78));cam.fov=f;cam.updateProjectionMatrix()
 un.focus.value=j===2?p.distanceTo(eye)-.69:d;un.aperture.value=bl
}
let prev,orbit=false,controls=filming?null:new OrbitControls(cam,renderer.domElement)
let focusMode=0
function focusPoint(state){
 return focusMode===1?head.getWorldPosition(V()):focusMode===2?paws[0].getWorldPosition(V()):plus(state.origin,0,10,1)
}
function frame(t){
 un.tm.value=t;let state=pose(t);dragon.updateMatrixWorld(true);harbor(t,state);particles(t,state)
 if(orbit){
 let target=focusPoint(state),delta=target.clone().sub(prev||target);cam.position.add(delta);controls.target.add(delta);controls.update()
 un.focus.value=cam.position.distanceTo(controls.target);un.aperture.value=0
 }else cinematography(t,state)
 prev=focusPoint(state)
 draw();return state
}


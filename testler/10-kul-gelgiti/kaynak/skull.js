const dragon=group(),head=group(dragon),jaw=group(head),anatomy=[];
let skin=mat(0x3b494f,1),throat=mat(0x787064,1),armor=mat(0x374349,2),edgeM=mat(0x596065,2),browM=mat(0x414e53,2),crest=mat(0xffe3b3,3),dark=mat(0x12171b,8),gums=mat(0x47262a,8),lip=mat(0x292227,8),tongue=mat(0x783b38,8),claw=mat(0xd4b892,3),wing=mat(0x62727f,4),wingTendon=mat(0x494643,1),veinM=mat(0x483e39,9)
const scaleBlade=grid(8,9,(u,v)=>{
 let a=u*TAU,w=(.56+.56*sin(PI*(.05+.95*v)))*(1-.82*v**4),
 y=.19*sin(v*2.6)+w*(.3*sin(a)+.125*max(0,sin(a))**12)
 return V(w*cos(a),y,.68-1.78*v)
})
function blade(p,m,pos,w,h,l,rx=0,ry=0,rz=0){let o=orb(p,m,pos,w,h,l,rx,scaleBlade);o.rotation.set(rx,ry,rz,'YXZ');return o}
const iris=shader(`
void main(){
 vec3 E=normalize(cameraPosition-P),A=normalize(N);
 vec2 a=vec2(L.z,L.y),p=a-birdEye.xy;
 float r=length(p),ang=atan(p.y,p.x);
 vec2 q=vec2(ang*36.+sin(ang*13.)*.8+r*1.72,r*7.);
 float fibres=fb(q+1.97*fb(q*.29)),crack=fb(q*vec2(2.,3.)+3.*fibres);
 vec3 c=mix(vec3(.215,.084,.021),vec3(1.02,.639,.17),ss(.28,.76,fibres+.17*crack-.16*r));
 c+=vec3(.19,.28,.15)*ss(.48,.73,r);
 c*=.72+.39*ss(.4,-.6,a.y);
 float pupil=abs(p.x)*4.9+pow(abs(p.y)*1.45,1.81);
 c+=vec3(.28,.19,.04)*ss(.17,.0,abs(pupil-.71));
 c=mix(vec3(.017,.023,.02),c,ss(.60,.65,pupil)*ss(.83,.64,r));
 c*=.37+.63*ss(.68,.034,a.y); c*=.81+.27*fb(a*48.);
 vec3 re=reflect(-E,A);float fres=pow(1.-sat(dot(A,E)),2.);
 vec3 spec=vec3(.61,.78,.94)*ss(.26,.74,re.y+.16*fb(re.xz*13.));
 spec+=vec3(1.,.93,.77)*ss(.105,.036,length(a-vec2(.218,.277)));
 c+=spec*(.33+.75*fres)+vec3(.78,.59,.31)*ss(.031,.018,length(a-vec2(.09,.218)));
 c+=vec3(.25,.34,.37)*fres;
 gl_FragColor=vec4(mix(c,air(-E),haze(P,length(cameraPosition-P))),1.);
}`)
let EYE=V(3.065,.73,2.05)
function mask(p,m,Zs,W,hi,lo,res=68){
 let n=Zs.length-1
 return patch(p,m,64,res,(u,v)=>{
 let t=v*n,a=u*TAU,b=sin(a),x=cos(a),flow=1+.023*sin(a*7+t*2)+.009*sin(a*13+t*.7);
 return V(Math.sign(x)*pow(abs(x),.77)*spline(W,t)*flow,mix(spline(lo,t),spline(hi,t),.5+.5*Math.sign(b)*pow(abs(b),.78))*flow,spline(Zs,t)+.055*sin(11*a+t*1.7))
 },3,2.25)
}
mask(head,skin,[-4.6,-3,-1,.7,2,3.2,4.45,6,7.52,8.52,8.93],[.08,2.55,3.44,3.59,3.05,2.82,2.42,2.1,2.18,1.54,.04],[.12,2.39,2.94,2.62,2.28,1.74,1.27,1.13,1.45,.96,.14],[-.11,-1.46,-1.81,-1.47,-1.01,-.87,-.96,-.64,-.68,-.91,-.68])
mask(jaw,skin,[-2.44,-1,1,3,5.4,7.5,8.41,8.65],[.1,2.44,2.95,2.54,2.04,1.95,1.15,.015],[-1.1,-1.01,-1.11,-.99,-.96,-.94,-.83,-1.12],[-1.2,-2.32,-2.72,-2.34,-1.99,-1.95,-1.82,-1.3],42)
orb(jaw,gums,V(0,-1.07,3.55),2.42,.39,4.97,-.008)
orb(jaw,tongue,V(0,-.87,3.67),1.52,.37,4.11,.012)
orb(head,lip,V(0,-.76,3.68),2.35,.37,4.71,-.01)
orb(head,dark,V(0,-1.77,.28),2.68,1.47,1.74)
for(let s of [-1,1]){
 let G=group(head),J=group(jaw);G.scale.x=J.scale.x=s
 let eye=orb(G,iris,EYE,.78,.89,.94,0,new T.SphereGeometry(1,72,48))
 eye.frustumCulled=false;let lids=[-1,1].map(d=>patch(G,skin,52,12,null,1,.35))
 let tears=[-1,1].map(d=>patch(G,lip,8,52,null,1,1))
 function lidpoint(u,d,b,w){
 let a=(u-.5)*PI, z=sin(a),j=cos(a),angle=mix(-.041+.68*d*b*(.93+.11*z)-.19*z,d*1.91,w)
 return plus(EYE,.835*j*cos(angle),.94*j*sin(angle)-.12*z,1.045*z)
 }
 anatomy.push(t=>{
 let b=(.51+.47*S(11.32,12.5,t))*(1-pulse(13.95,14.106,14.13,14.51,t)-pulse(22.47,22.78,23.12,23.68,t))
 for(let [i,d] of [-1,1].entries()){
 lids[i].geometry.update((u,v)=>lidpoint(u,d,b,v))
 dendrite(tears[i].geometry,Array.from({length:22},(_,j)=>lidpoint(j/21,d,b,0)),Array(22).fill(.049),X,.11)
 }
 un.birdEye.value.set(-.208+.38*S(12.52,14.09,t)-.18*S(15.04,15.29,t),.033+.068*sin(t*1.6)-.137*S(15.08,15.34,t),0)
 })
 horn(G,browM,[V(2.21,1.14,4.53),V(2.99,1.41,3.12),V(3.49,1.94,1.61),V(3.23,2.32,.11),V(3.68,2.22,-1.92),V(4.08,2.45,-3.65)],[.13,.4,.62,.83,.56,.015],Y,.14,.84,32,43,1,1.75)
 horn(G,armor,[V(2.58,.37,3.63),V(3.28,-.06,2.26),V(3.67,.18,.88),V(3.94,.55,-.47),V(4.6,1.11,-2.68)],[.07,.27,.49,.62,.015],Y,.135,1,24,38)
 for(let j=0;j<3;j++){
 let y=.01-.74*j,z=.06+.49*j
 horn(G,j===2?claw:edgeM,[V(2.26,y,z+2.62),V(3.23,y,z+.33),V(3.84,y-.16,z-1.67),V(4.96,y-.15+.22*j,z-4.9+j*.49)],[.12,.73,.63,.012],Y,.136,.86,20,30)
 }
 let major=[V(1.62,1.92,1.38),V(2.32,2.76,-.35),V(2.92,3.82,-2.41),V(3.81,4.36,-5.72),V(4.63,4.78,-8.37),V(4.95,5.46,-10.41),V(4.72,6.064,-11.51)]
 horn(G,crest,major,[.58,1.16,1.03,.71,.421,.176,.009],Y,.084,[1,1.28,1.32,1.37,1.19,1,.85],42,100)
 for(let j=0;j<8;j++){
 let t=1.1+.246*j,r=1.14-.082*j
 horn(G,j<3?armor:claw,[curve(major,t-.31),curve(major,t),curve(major,t+.13)],[r,.087+r,r*.82],Y,.136,1.34,22,6)
 }
 horn(G,crest,[V(2.81,1.64,-.75),V(3.88,2.07,-2.08),V(5.12,2.28,-4.25),V(5.89,2.65,-6.9)],[.62,.71,.4,.017],Y,.126,.75,20,32)
 horn(G,edgeM,[V(.74,.81,7.32),V(1.32,1.5,6.65),V(1.29,1.44,4.91),V(1.21,2.13,2.3),V(1.59,2.77,.32),V(1.38,3.76,-1.91)],[.075,.28,.32,.51,.75,.02],Y,.18,1.1,24,36)
 let vent=orb(G,dark,V(1.97,.77,7.23),.193,.372,.71,.37);vent.rotation.z=.49
 horn(G,armor,[V(1.56,.89,8.2),V(1.95,1.2,7.63),V(1.86,1.22,6.92),V(1.91,.57,6.28),V(1.86,.37,5.93)],[.04,.21,.28,.19,.01],X,.12)
 for(let i=0;i<22;i++){
 let q=i/21,z=.63+q*7.68,x=spline([2.94,2.83,2.37,2.06,1.91,1.33],q*5)
 let h=R(.32,.76)+(i==5||i==18?.76:0)
 horn(G,crest,[V(x-.17,-.54,z),V(x,-.88,z),V(x-.13,-.82-h,z-.12)],[.196,.155,.006],Z,.06,1,9,7)
 if(i%2===0)horn(J,claw,[V(x-.125,-1.37,z+.17),V(x-.13,-.95,z+.17),V(x-.2,-.57,z+.13)],[.138,.141,.008],Z,.05,1,8,6)
 }
 for(let i=0;i<18;i++){
 let z=2.91+i*.276,a=(z-2.91)/4.72,x=spline([2.76,2.51,2.2,2.07,2.14],4*a)
 for(let j=0;j<3;j++)blade(G,j%2?skin:browM,V(x-.15*j,.05+.32*j-.32*a,z+R(-.08,.08)),.23,.44,R(.24,.48),-.18,-.19,-1.38+.22*j)
 }
 for(let i=0;i<13;i++){
 let z=-1+i*.65,a=i/12,x=spline([2.25,2.8,2.52,2.24,1.87],4*a)
 blade(J,i%3===0?edgeM:armor,V(x,-1.63+.16*a,z),.59,.74,.88-.36*a,-.23,-.17,-1.86)
 }
 for(let i=0;i<24;i++){
 let a=TAU*i/24,y=.66+1.17*sin(a),z=2.06+1.45*cos(a)
 blade(G,armor,V(3.22-.38*cos(a),y,z),.27,.35,.46,.5*sin(a),-.11,-1.53+.42*sin(a))
 }
 bake(G);bake(J)
}
for(let i=0;i<9;i++)blade(head,armor,V(0,spline([2.85,2.66,1.48,1.12,1.37],i/2),-.79+i*1.03),1.33-.078*i,.83,1.37,-.14)
bake(head);bake(jaw)


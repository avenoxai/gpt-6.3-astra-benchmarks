import * as T from 'three';
import {v,point,PI,TAU,sin,cos,mix,max,sqrt,ramp,bell,series,group,face,mesh,oval,disc,cube,ring,cable,rod,align,tusk,shell,gear,hub,fuse,surface,black,iron,steel,gold,trim,bronze,pearl,bone,lacquer,jade,light,amber} from './workshop.js';
// From outboard spar to trailing tendon, in the right hand half-space.
const folded=[[2.53,3.15,-5.07],[2.29,2.28,-4.72],[2.151,1.46,-4.143],[1.934,1.13,-3.316],[1.62,1.186,-2.644],[1.306,1.577,-1.825]];
const spread=[[9.86,7.27,-.603],[9.146,4.92,-.872],[7.88,3.219,-1.045],[6.249,2.128,-1.27],[4.29,1.661,-1.629],[2.57,1.372,-1.92]];
function sail(parent,k){
  const n=18,h=26,vs=[],ix=[],uv=[];
  for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
    vs.push(0,0,0);uv.push(i/n,j/h);let b=j*(n+1)+i;
    if(i*j)ix.push(b-n-2,b-1,b,b-n-2,b,b-n-1)
  }
  const geo=surface(vs,ix,uv);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{power:{value:0},id:{value:k}},
  vertexShader:`varying vec2 p;varying vec3 wp;
  void main(){p=uv;vec4 W=modelMatrix*vec4(position,1.);wp=W.xyz;gl_Position=projectionMatrix*viewMatrix*W;}`,
  fragmentShader:`varying vec2 p;varying vec3 wp;uniform float power,id;
  float ink(float v,float w){return 1.-smoothstep(w,w+fwidth(v)*1.35,abs(v));}
  void main(){
    float x=p.x,y=p.y,mid=sin(x*3.14159),s=min(x,1.-x)*y;
    vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
    float light=abs(dot(N,normalize(vec3(-.42,.64,-.73))));
    float rib=.72+.25*pow(abs(sin(x*31.416)),.5);
    float filament=.07*sin(x*754.+y*2.)+.033*sin(498.*y);
    float field=smoothstep(.0,.19,s)*(.41+.59*light)*(.74+.45*y)*rib*(1.+filament);
    vec3 col=mix(vec3(.043,.004,.011),vec3(.68,.057,.013),field);
    col+=power*field*vec3(.96,.168,.012);
    col*=.53+.47*smoothstep(.01,.12,1.-y);
    float band=ink(y-.93,.0035)+ink(y-.958,.006)+ink(s-.031,.004);
    float spine=ink(x-.5,.005)*smoothstep(.26,.32,y);
    float arch=ink(y-.866+.132*mid,.004)+ink(y-.85+.132*mid,.0015);
    float diamond=ink(abs(x-.5)*.49+abs(y-.733)-.071,.006);
    col=mix(col,vec3(1.04,.45,.068)*(.51+.45*light+power),clamp(band+arch+diamond+spine*.42,0.,1.)*smoothstep(.11,.17,y));
    gl_FragColor=vec4(col,1.);
  }`});
  let cloth=mesh(parent,geo,mat);cloth.frustumCulled=false;
  return (P,A,B,s)=>{
    let attr=geo.attributes.position;
    mat.uniforms.power.value=s.power;
    for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
      let u=i/n,f=j/h,lobe=sin(PI*u),r=f*(1-(.048+.064*s.spread)*lobe*f*f);
      let p=P.clone().lerp(A.clone().lerp(B,u),r);
      p.y+=sin(PI*r)*(.33+.375*s.spread)*(1-k*.176);
      p.z+=sin(PI*r)*(.21+.24*s.spread)*(.8-.69*lobe)+.081*lobe*f*sin(3.1*s.t-4*f+k);
      attr.setXYZ(j*(n+1)+i,p.x,p.y,p.z)
    }
    attr.needsUpdate=true
  }
}
function mainBone(g,r){
  let b=group(g);
  rod(b,black,[0,-.5,0],[0,.5,0],r*.7,r*.45);
  for(let [m,a,c,r0,r1] of [[bronze,-.47,-.397,.85,1.18],[trim,-.395,-.37,1.25,1.25],[pearl,-.37,.223,1.19,.75],[gold,.21,.258,.85,.85],[steel,.25,.441,.64,.61],[gold,.427,.49,.85,.89]])
    rod(b,m,[0,a,0],[0,c,0],r*r0,r*r1,10);
  for(let d of [-1,1]){
    rod(b,gold,[0,-.43,r*d*1.05],[0,.446,r*d*.791],r*.143);
    for(let j=0;j<6;j++)rod(b,bronze,[0,-.212+j*.067,r*d*.934],[0,-.19+j*.067,r*d*.934],r*.19)
  }
  return fuse(b)
}
export function buildWing(scene,torso,d){
  const g=group(scene);g.scale.x=d;
  const arm=mainBone(g,.187),fore=mainBone(g,.169);
  const root=group(g),elbow=group(g),palm=group(g);
  for(let [obj,r] of [[root,.33],[elbow,.29],[palm,.398]]){
    hub(obj,r,true);
    let rev=group(obj);rev.rotation.y=PI;hub(rev,r*.84)
  }
  let spur=group(palm);
  tusk(spur,trim,[[0,0,0],[-.105,.32,.126],[-.26,.58,.21],[-.366,.759,.438]],[.18,.115,.061,0],1,8);
  tusk(spur,pearl,[[0,0,0],[.17,.235,0],[.266,.53,-.075],[.29,.758,-.14]],[.145,.135,.074,0],1,8);
  fuse(spur);
  const ribs=folded.map((_,k)=>{
    let a=group(g),b=group(g),r=k===0?.142:.081;
    rod(a,iron,[0,-.5,0],[0,.5,0],r*1.13,r*.68);
    rod(a,gold,[0,-.493,r*.559],[0,.5,r*.491],r*.611,r*.42);
    rod(a,k===0?pearl:gold,[0,-.286,0],[0,.374,0],r*1.17,r*.78);
    for(let j of [-.342,-.306,.387,.425])rod(a,trim,[0,j,0],[0,j+.022,0],r*(1-j*.48),r*(1-j*.48));
    rod(b,iron,[0,-.5,0],[0,.36,0],r*.886,r*.242);
    rod(b,trim,[0,-.49,r*.54],[0,.374,r*.257],r*.34,r*.124);
    rod(b,gold,[0,.265,0],[0,.577,0],r*.682,.001,7);
    return [fuse(a),fuse(b),oval(g,gold,[0,0,0],r*1.137)]
  });
  let fabric=series(5,i=>sail(g,i)),piston=rod(g,steel,[0,0,0],[0,1,0],.061),ram=rod(g,bronze,[0,0,0],[0,1,0],.091);
  return s=>{
    let {t,a,spread:q,rise,crouch,power}=s;
    const beat=bell(a,4.98,.48)*.649-bell(a,5.88,.46)*1.17+.38*bell(a,6.75,.56)-bell(a,8.33,.46)*1.11+.56*bell(a,9.42,.63);
    let idle=.127*sin(t*2-.16*d),elev=.12*idle+beat;
    let A=point(torso,[.73,.621,.2]);A.x=Math.abs(A.x);
    let B=v(1.328+1.34*q,3.412+.55*rise-.54*crouch+.779*q+idle*.57+elev*.47,-1.791+.752*q);
    let P=v(2.081+2.466*q,4.852+2.39*q+1.045*rise+elev+idle-.831*crouch,-.641+1.497*q-.54*rise);
    let ends=folded.map((c,k)=>{
      let f=ramp(3.56+.072*k,5.857+.034*k,a)*(1-ramp(9.174+.045*k,12.073+.063*k,a));
      let e=v(...c).lerp(v(...spread[k]),f);
      let weight=1-.142*k;
      e.y+=weight*(.28*cos(t*2-.261*k)+elev*(1.4+f*.5)+.114*d*cos(t*1.38))-.376*crouch+.16*rise;
      e.x+=weight*(.09*sin(t*2.3)+.167*d*sin(t*1.742)*q);
      e.z+=weight*(q*.591*sin(t*2.355)-elev*.422);return e
    });
    for(let i=0;i<5;i++)fabric[i](P,ends[i],ends[i+1],s);
    ribs.forEach(([a,b,bolt],k)=>{
      let E=ends[k],mid=P.clone().lerp(E,.479);
      mid.y+=(.33+.375*q)*(1-Math.min(k,4)*.176);mid.z+=(.21+.24*q)*.8;
      align(a,P,mid);align(b,mid,E);bolt.position.copy(mid)
    });
    align(arm,A,B);align(fore,B,P);root.position.copy(A);palm.position.copy(P);elbow.position.copy(B);
    let L=A.clone().lerp(B,.61),H=B.clone().lerp(P,.4);align(piston,L,H);align(ram,L,L.clone().lerp(H,.61));
    palm.rotation.y=-1.03+q*.913;palm.rotation.z=-.084*beat+.058*sin(t*2);
    elbow.rotation.y=-1.071+q*.73
  }
}

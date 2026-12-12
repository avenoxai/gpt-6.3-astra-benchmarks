import * as T from 'three';
import {v,point,PI,TAU,sin,cos,mix,max,sqrt,ramp,bell,series,group,face,mesh,oval,disc,cube,ring,cable,rod,align,tusk,shell,gear,dial,rivets,hub,strut,fuse,black,iron,steel,gold,trim,bronze,pearl,bone,lacquer,jade,light,amber,hot} from './workshop.js';
import {buildHead} from './head.js';
import {buildWing} from './wings.js';

function vertebra(parent,tail,i){
  const g=group(parent),vent=hot(.012,.28,.33);
  disc(g,black,[0,0,0],.79,.86,20);
  ring(g,steel,[0,0,-.315],.749,.058,24);
  ring(g,vent,[0,0,.321],.786,.031,28);
  shell(g,bronze,[[-.635,.75,.11,.831],[-.15,.968,-.221,.957],[.19,.821,-.325,.858],[.342,.48,-.191,.644]]);
  shell(g,tail&&i%4===2?jade:pearl,[[-.67,.71,.181,.845],[-.199,.988,-.127,.996],[.196,.831,-.264,.89],[.338,.495,-.174,.705]]);
  shell(g,iron,[[-.46,.39,-.94,-.46],[-.196,.76,-.925,-.37],[.25,.59,-.85,-.415],[.42,.163,-.826,-.551]]);
  for(const d of [-1,1]){
    tusk(g,gold,[[d*.673,-.41,.277],[d*.932,-.21,-.136],[d*.964,.062,-.58],[d*.819,.208,-.884]],[.045,.083,.043,0],1.12,6);
    rod(g,bronze,[d*.801,-.12,.306],[d*.89,-.095,-.336],.065);
    rod(g,vent,[d*.825,-.11,.267],[d*.924,-.097,-.298],.032);
    rod(g,trim,[d*.513,-.66,.14],[d*.614,-.684,-.254],.031);
    let bolt=face(g,[d*.92,.154,-.15],[d,0,0]);disc(bolt,bronze,[0,0,0],.149,.102,10);
    disc(bolt,trim,[0,0,.068],.094,.061,6);fuse(bolt)
  }
  let height=tail?.55:mix(.49,.93,sin(i*.25));
  tusk(g,lacquer,[[0,.826,.072],[0,1.055,-.113],[0,1+height*.75,-.531],[0,1+height,-.921]],[.176,.147,.087,.001],1.65,6);
  tusk(g,gold,[[0,.926,.197],[0,1.124,.047],[0,1+height*.81,-.431],[0,1+height,-.93]],[.067,.052,.04,0],1.25,6);
  fuse(g);
  return {g,vent}
}
function spine(root,count,isTail){
  const links=series(count,i=>vertebra(root,isTail,i));
  return (path,s)=>{
    let points=path.getSpacedPoints(count);
    links.forEach(({g,vent},i)=>{
      let f=(i+.5)/count,P=points[i],Q=points[i+1],r=isTail?.638*(1-f)**.82+.072:.76-.26*sin(f*2.48);
      g.position.lerpVectors(P,Q,.5);g.lookAt(isTail?P:Q);g.scale.set(r,r,P.distanceTo(Q)*1.26);
      let phase=(isTail?1+f*2:1-f),w=bell(s.a,1.04+phase*1.32,.31)+.52*s.power+bell(s.a,7.95+phase*.43,.29);
      vent.color.setRGB(.008+w*.45,.19+4.7*w,.21+4.3*w)
    })
  }
}
function leg(scene,torso,d,back){
  const anchor=group(torso,[d*(back?.806:.784),back?.013:-.032,back?-1.474:.65]);
  const hip=face(anchor,[0,0,0],[d,0,0]);hub(hip,back?.534:.442,true);
  const knee=face(scene,[0,0,0],[d,0,0]),heel=face(scene,[0,0,0],[d,0,0]);
  hub(knee,back?.327:.284);hub(heel,.195);
  const upper=group(scene),lower=group(scene),wrist=group(scene);
  // Telescopic bones. Scale only along local Y.
  for(let [g,r,m] of [[upper,back?.372:.281,pearl],[lower,back?.227:.207,iron],[wrist,.155,gold]]){
    rod(g,iron,[0,-.5,0],[0,.5,0],r*.77,r*.65);
    for(let [y,Y,w,W,M] of [[-.43,-.35,1,1.165,gold],[-.34,.149,1.16,.891,m],[.13,.24,.946,.946,bronze],[.226,.268,.979,.979,trim],[.26,.46,.64,.64,steel]])
      rod(g,M,[0,y,0],[0,Y,0],r*w,r*W,12);
    for(let k of [-1,1])rod(g,trim,[d*.59*r,-.4,k*.836*r],[d*.55*r,.39,k*.536*r],r*.097);
    fuse(g)
  }
  let piston=rod(scene,steel,[0,0,0],[1,0,0],.064),sleeve=rod(scene,bronze,[0,0,0],[1,0,0],.102);
  const foot=group(scene);
  oval(foot,black,[0,.18,.023],.305,.182,.364);
  shell(foot,pearl,[[-.28,.12,.131,.251],[-.092,.264,.119,.421],[.21,.343,.06,.318],[.405,.183,.065,.181]]);
  let digits=[];
  for(let k=-1;k<=1;k++){
    let toe=group(foot,[.219*k,.155,.161]);toe.rotation.y=.268*k;
    rod(toe,iron,[0,.031,0],[0,.012,.311],.122,.096);
    rod(toe,trim,[0,.031,.149],[0,.015,.214],.119);
    tusk(toe,gold,[[0,.018,.245],[0,.017,.401],[0,-.016,.512],[0,-.139,.654]],[.119,.101,.066,.003],1,7);
    digits.push(fuse(toe))
  }
  tusk(foot,trim,[[0,.163,-.153],[0,.149,-.305],[0,.029,-.444]],[.105,.081,.005],1,7);
  fuse(foot);
  return s=>{
    const {a,t,rise,crouch}=s;
    let lift=back?0:ramp(4.27+.126*d,5.92+.126*d,a)*(1-ramp(9.38+.102*d,11.12+.102*d,a));
    let A=point(anchor,[0,0,0]);
    foot.position.set(d*(back?1.142:1.049)+d*lift*.29, .006+lift*(1.86+.181*d+.151*sin(t*3.52)),(back?-1.486:1.434+.22*d)+lift*(.861+.174*cos(3*t)));
    foot.rotation.set(lift*(.863+.13*sin(t*4)),d*(.16+lift*.24),-.27*d*lift);
    digits.forEach((g,j)=>g.rotation.x=(.281+.203*sin(t*4.25-.35*j))*lift);
    let D=point(foot,[0,.281,-.098]),C=D.clone().add(v(.012*d,.489-.11*crouch+.035*rise,back?-.641:-.137-lift*.353));
    let B=A.clone().lerp(C,.477).add(v(d*(.241+.138*crouch),.067+.076*crouch, (back?1:-1)*(.538+.235*crouch-.12*lift)));
    knee.position.copy(B);heel.position.copy(C);
    align(upper,A,B);align(lower,B,C);align(wrist,C,D);
    let J=A.clone().lerp(B,.38).add(v(-.2*d,0,0)),K=B.clone().lerp(C,.71).add(v(-.177*d,0,0));
    align(piston,J,K);align(sleeve,J,J.clone().lerp(K,.53))
  }
}
export function dragon(scene){
  const torso=group(scene),skull=buildHead(scene),head=skull.head;
  const neck=spine(scene,11,false),tail=spine(scene,22,true);
  const tip=group(scene);
  for(let d of [-1,0,1]){
    let C=[[0,0,.18],[.141*d,.064,-.203],[.215*d,.186,-.506],[.15*d,.27,-.771-Number(!d)*.31]];
    tusk(tip,d?gold:lacquer,C,[.06,.082,.054,0],1.23,7)
  }
  fuse(tip);
  oval(torso,black,[0,0,-.413],.898,.986,1.91);
  for(let i=0;i<8;i++){
    let z=-1.92+i*.38,r=.702+.281*sin((i+.162)*.382);
    ring(torso,iron,[0,0,z],r*.893,.122,28);
    ring(torso,gold,[0,0,z+.132],r*.931,.034,32);
    shell(torso,i%3===1?jade:pearl,[[z-.307,.569*r,.58*r,1.09*r],[z,.849*r,.18*r,1.176*r],[z+.28,.69*r,.086*r,1.021*r]]);
    for(let d of [-1,1]){
      tusk(torso,bronze,[[d*.414*r,.88*r,z-.309],[d*.979*r,.083*r,z-.196],[d*.756*r,-.677*r,z+.034],[d*.175*r,-1.046*r,z+.41]],[.161,.135,.105,.049],1.25,8,v(0,0,1))
    }
  }
  let legs=[],wings=[],wheels=[];
  for(let d of [-1,1]){
    for(let back of [false,true])legs.push(leg(scene,torso,d,back));
    let axle=face(torso,[.976*d,.287,.066],[d,.05,.09]);
    hub(axle,.532,true);
    let wheel=gear(axle,gold,[0,0,.145],.667,32,.085,.802);
    dial(wheel,iron,.232,.598,32,.018,.046);
    wheels.push(fuse(wheel));wings.push(buildWing(scene,torso,d))
  }
  fuse(torso);
  function update(s){
    const {a,t,rise,crouch,look,up,power,launch,burst}=s;
    let breath=.077*sin(t*2.37)+.015*cos(t*4.74),pitch=.56*rise-.14*crouch;
    torso.rotation.x=-pitch;
    torso.position.set(.058*sin(t*1.63),1.983+breath-.389*crouch+1.59*sin(pitch)+.19*rise,-.448-.287*rise+.145*crouch);
    const tilt=bell(a,.935,.486)-.76*bell(a,2.24,.614)+.681*bell(a,13.43,.49);
    head.position.set(.27*sin(t*1.18-.35)+.55*look+.215*tilt-.245*rise,3.62+breath*1.4+.081*cos(t*2.74)+.31*up-1.323*crouch+2.31*rise+.342*launch-.34*burst+.217*tilt,3.138+.113*sin(1.54*t)+.445*crouch-.991*rise+.624*burst+.305*bell(a,12.5,1.8));
    head.rotation.order='YXZ';head.rotation.set(.142-.093*up+.051*sin(t*2.12)+.084*crouch-.286*rise-.311*launch+.147*burst,.39*look+.113*cos(t*1.46)-.236*rise-.131*tilt,.07*sin(t*1.76)+.277*tilt-.048*rise);
    let base=point(torso,[0,.213,.664]),end=point(head,[0,-.125,-.37]);
    let curve=new T.CatmullRomCurve3([base,point(torso,[0,.436,1.263]),
      v(.194*sin(t*1.75)+look*.162,mix(base.y,end.y,.553)-.152*crouch,1.731-.309*rise),
      end.clone().add(v(-.163*look,-.141-.14*rise,-.574)),end]);
    neck(curve,s);
    let swing=.65*sin(t*1.343-.5);
    let path=new T.CatmullRomCurve3([point(torso,[0,-.038,-1.492]),point(torso,[0,.104,-2.288]),
      v(.31+.19*sin(t),1.276+breath*.7,-3.702),v(1.77+.261*sin(t*1.3),.609+.307*rise,-4.346),
      v(3.467+swing*.36,.391+.47*power,-3.527),v(3.914+swing*.42,.34+.67*rise,-1.514+.339*sin(t)),
      v(3.322+swing,.488+.278*cos(2.05*t)+1.21*rise,.177+.682*cos(1.15*t))]);
    tail(path,s);tip.position.copy(path.getPoint(1));tip.lookAt(path.getPoint(.91));
    skull.update(s);legs.forEach(fn=>fn(s));wings.forEach(fn=>fn(s));
    wheels.forEach((o,i)=>o.rotation.z=(1-2*i)*(t*.14+s.spread*2.07+rise+.13*sin(t*2.31)))
  }
  return {head,torso,update}
}

import * as T from 'three';
import {v,PI,TAU,sin,cos,mix,ramp,bell,group,face,mesh,oval,disc,cube,ring,cable,rod,tusk,shell,panel,gear,dial,rivets,hub,fuse,black,iron,steel,gold,trim,bronze,pearl,bone,lacquer,jade,light,amber,ink,hot} from './workshop.js';

function iris(root,side) {
  const housing=group(root);
  // Each bearing sits outboard of the temple. The local Z axis is optical.
  disc(housing,black,[0,0,-.058],.359,.165);
  ring(housing,bronze,[0,0,0],.347,.032);
  disc(housing,iron,[0,0,.022],.334,.044);
  ring(housing,trim,[0,0,.049],.323,.009);
  disc(housing,black,[0,0,.043],.29,.02);
  rivets(housing,.307,.046,.0108,16,trim,.1);
  const escapement=gear(housing,gold,[0,0,.052],.283,52,.022,.846);
  fuse(escapement);
  const pinions=[];
  for(let k=0;k<3;k++){
    const a=PI*.12+TAU*k/3, g=gear(housing,trim,[.333*cos(a),.333*sin(a),.056],.064,12,.023,.53);
    disc(g,bronze,[0,0,.006],.036,.017);
    for(let j=0;j<3;j++){let t=TAU*j/3;disc(g,black,[.022*cos(t),.022*sin(t),.016],.009,.004,12)}
    disc(g,steel,[0,0,.02],.013,.025,6);pinions.push(fuse(g));
  }
  ring(housing,steel,[0,0,.066],.231,.009);
  ring(housing,light,[0,0,.058],.219,.0035);
  disc(housing,jade,[0,0,.046],.215,.012);
  const eye=group(housing,[0,0,.055]);
  const glass=new T.ShaderMaterial({
    uniforms:{size:{value:1},energy:{value:1}},
    vertexShader:`varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 u;uniform float size,energy;
    void main(){
      vec2 q=u;float r=length(q),a=atan(q.y,q.x);
      float bars=pow(abs(cos(119.*a+.8*cos(43.*a)+sin(8.*r+17.*a))),5.);
      float waves=sin(61.*a+4.*r+2.*sin(29.*a))*.14+.14*sin(153.*a);
      vec3 fire=mix(vec3(.004,.18,.26),vec3(.11,1.66,1.47),clamp((1.-r)*1.4+.33*bars+waves,0.,1.));
      fire+=vec3(.55,.94,.6)*pow(1.-r,2.)+vec3(.16,.7,.8)*bars;
      float pupil=pow(abs(q.x)/(.165*size),.82)+pow(abs(q.y)/.72,1.46);
      fire+=vec3(.82,1.4,.65)*exp(-11.*abs(pupil-1.));
      vec3 col=mix(vec3(.002,.009,.013),fire*energy,smoothstep(.98,1.045,pupil));
      col*=1.-.89*smoothstep(.66,1.,r);
      col+=vec3(.14,.31,.44)*smoothstep(.29,.88,q.y);
      gl_FragColor=vec4(col,1.);
    }`
  });
  mesh(eye,new T.CircleGeometry(.205,96),glass);
  oval(eye,hot(2.8,3.2,3.4),[-.05,.077,.007],.024,.011,.006).rotation.z=.62;
  oval(eye,hot(.65,1.7,1.8),[-.021,.094,.006],.005);
  const blades=[];
  for(let j=0;j<12;j++){
    let g=group(housing,[0,0,.069+j*.00087]);g.rotation.z=j*TAU/12;
    let pivot=group(g,[.207,0,0]);
    // Tangential vanes, changing the diameter of a dodecagonal opening.
    panel(pivot,j%2===0?iron:jade,[[.008,.022],[-.037,.018],[-.079,-.081],[-.066,-.156],[-.028,-.123],[.012,-.03]],0,.0006,.00055);
    rod(pivot,trim,[-.037,.018,.0016],[-.079,-.081,.0016],.0016);
    disc(pivot,gold,[0,0,.003],.008,.005,12);blades.push(pivot)
  }
  // The bezel hides the tails of the moving leaves throughout their arc.
  mesh(housing,new T.RingGeometry(.207,.258,96),iron,[0,0,.09]);
  ring(housing,gold,[0,0,.093],.212,.008);
  ring(housing,bronze,[0,0,.092],.256,.003);
  dial(housing,trim,.092,.25,72,.00184,.018,6);
  rivets(housing,.233,.097,.005,12,trim,0);
  ring(housing,black,[0,0,.087],.226,.005);
  fuse(housing);
  return (s)=>{
    const {t,a,blink,look,up,power}=s;
    let tick=Math.floor(t*2)+ramp(.86,1,t*2%1);
    let twist=.09*t+.118*tick+.86*ramp(.07,.47,a)-.36*ramp(.83,1.22,a)+1.86*power;
    escapement.rotation.z=side*twist;
    pinions.forEach((g,i)=>g.rotation.z=-escapement.rotation.z*52/12+i*.1);
    const hunt=bell(t,1.37,.27)+bell(a,.64,.31)+bell(a,13.2,.3);
    blades.forEach(b=>b.rotation.z=.32-.28*hunt-.22*power-1.38*blink+.03*sin(t*3));
    eye.position.x=side*(.012*sin(t*1.8)-.027*look-.033*ramp(.67,.77,t)+.022*ramp(1.61,1.72,t));
    eye.position.y=.012*up+.008*cos(t*2.35);
    glass.uniforms.size.value=1.06-.6*hunt+.19*cos(t*4.3);
    glass.uniforms.energy.value=(.72+.2*sin(3*t)+power*1.13)*(1-blink*.97)
  }
}

export function buildHead(scene){
  const head=group(scene),sides=[],eyes=[];
  // Skull, forehead carapace and bridge of the long shovel-shaped muzzle.
  oval(head,black,[0,-.081,-.092],.675,.517,.758);
  shell(head,iron,[[-.68,.33,-.37,.25],[-.35,.69,-.47,.52],[.31,.68,-.35,.5],[.95,.435,-.267,.21],[1.54,.385,-.23,.16],[1.76,.265,-.15,.07]]);
  shell(head,pearl,[[-.81,.23,.15,.57],[-.44,.61,.25,.7],[.07,.6,.26,.646],[.54,.49,.061,.419],[.95,.26,.047,.24],[1.12,.08,.09,.173]]);
  shell(head,gold,[[-.64,.094,.636,.69],[-.32,.123,.64,.737],[.08,.095,.594,.668],[.5,.049,.4,.464],[.88,.004,.234,.272]]);
  shell(head,bronze,[[.55,.38,-.175,.173],[1.32,.4,-.186,.202],[1.66,.434,-.189,.236],[1.81,.3,-.158,.125]]);
  shell(head,bone,[[.65,.373,-.117,.203],[1.06,.39,-.141,.221],[1.44,.46,-.147,.274],[1.69,.45,-.143,.288],[1.83,.314,-.108,.158]]);
  tusk(head,trim,[[0,.19,1.34],[0,.275,1.52],[0,.45,1.58],[0,.505,1.54]],[.108,.097,.036,0],1.05,7);
  const seal=face(head,[0,.565,.39],[0,.815,.58]);
  seal.scale.y=1.38;
  disc(seal,bronze,[0,0,0],.136,.043,8);
  disc(seal,trim,[0,0,.025],.121,.024,8);
  disc(seal,jade,[0,0,.04],.098,.021,8);
  panel(seal,light,[[0,-.072],[.038,0],[0,.072],[-.038,0]],.053,.007,.002);fuse(seal);
  const jaw=group(head,[0,-.258,.03]);
  shell(jaw,iron,[[-.34,.35,-.266,.09],[.03,.59,-.361,.046],[.55,.51,-.235,-.062],[1.31,.386,-.2,-.034],[1.68,.34,-.125,.022]]);
  shell(jaw,pearl,[[-.19,.24,-.39,-.26],[.34,.46,-.388,-.18],[.98,.364,-.269,-.136],[1.48,.401,-.264,-.1],[1.74,.279,-.152,.016]]);
  shell(jaw,lacquer,[[.12,.421,-.17,.048],[.7,.418,-.186,-.031],[1.55,.34,-.143,-.02],[1.72,.202,-.094,.037]]);
  ring(head,bronze,[0,-.251,.613],.238,.038);
  disc(head,black,[0,-.251,.616],.233,.066);
  ring(head,amber,[0,-.251,.659],.154,.013);
  for(let side of [-1,1]){
    let g=group(head);g.scale.x=side;
    const mount=face(g,[.707,.086,.343],[.89,.09,.46]);eyes.push(iris(mount,side));
    if(side===1)head.eye=mount;
    // Sloping brows, nose vents and swept cheeks.
    tusk(g,bronze,[[.505,.183,.878],[.69,.341,.571],[.721,.46,.131],[.79,.565,-.307],[.996,.674,-.84]],[.023,.107,.15,.114,0],.84,6);
    tusk(g,pearl,[[.487,.18,.892],[.636,.361,.55],[.68,.502,.076],[.746,.635,-.33],[.97,.697,-.835]],[.016,.133,.164,.125,0],.76,6);
    tusk(g,trim,[[.5,.158,.846],[.785,.303,.539],[.861,.466,.112],[.878,.55,-.296],[.99,.676,-.839]],[.006,.022,.026,.017,0],1,6);
    tusk(g,pearl,[[.442,-.155,1.32],[.491,-.065,.84],[.61,-.197,.557],[.754,-.257,.106],[.92,-.213,-.399],[1.08,-.129,-.913]],[0,.079,.102,.138,.073,0],1.08,6);
    cable(g,gold,[[.409,-.136,1.63],[.479,-.141,1.23],[.551,-.163,.782],[.665,-.271,.53],[.84,-.363,.14],[1.049,-.176,-.77]],.024);
    let nose=face(g,[.36,.134,1.597],[.78,.69,.26]);nose.scale.set(.73,1.48,1);nose.rotateZ(-.35);
    disc(nose,bronze,[0,0,0],.115,.026);disc(nose,black,[0,0,.015],.094,.015);ring(nose,trim,[0,0,.026],.103,.011,32);
    for(let i=-1;i<=1;i++)cube(nose,iron,[0,i*.039,.028],.15,.013,.013);
    fuse(nose);
    for(let j=0;j<4;j++){
      let z=1.32-j*.13,x=.433-j*.002;
      rod(g,bronze,[x,-.07,z],[x,.067,z-.073],.02);
      rod(g,black,[x+.01,-.052,z],[x+.01,.056,z-.065],.011)
    }
    tusk(g,bronze,[[.174,.56,.211],[.208,.468,.509],[.203,.36,.741],[.138,.213,1.011]],[.011,.017,.017,0],1,6);
    tusk(g,trim,[[.385,.53,-.37],[.369,.512,.241],[.3,.418,.58],[.133,.217,1.071]],[.015,.018,.015,0],1,6);
    tusk(g,iron,[[.306,-.065,1.821],[.428,-.119,1.63],[.465,-.126,1.364],[.521,-.119,.86]],[.021,.027,.033,.012],1,6);
    rod(g,gold,[.319,-.038,1.814],[.03,-.016,1.837],.012);
    for(let j=0;j<5;j++){
      let z=1.539-j*.175;oval(g,bronze,[.447+.021*j,-.115,z],.027)
    }
    let hinge=face(g,[.63,-.325,-.03],[1,0,.12]);hub(hinge,.225);
    for(let i=0;i<9;i++){
      const z=.513+.139*i,x=.463-.097*i/8,h=i===1?.269:(i===7?.18:.095+.02*cos(i));
      tusk(g,i===1||i===7?trim:bone,[[x,-.18,z],[x,-.211,z+.003],[x-.025,-.19-h,z-.055]],[.058,.052,0],1,8);
      if(i%2===0)rod(jaw,trim,[side*(x-.03),-.11,z+.063],[side*(x-.056),.017,z+.092],.049,.003)
    }
    cable(jaw,gold,[[side*.24,-.115,1.735],[side*.404,-.153,1.44],[side*.378,-.172,1.06],[side*.471,-.273,.44],[side*.54,-.19,.153]],.031);
    // Multi-piece crown horns, chased into bronze shoes.
    let ctrl=[[.392,.377,-.263],[.59,.68,-.763],[.72,.86,-1.383],[.89,1.103,-1.945],[1.09,1.492,-2.325]];
    tusk(g,iron,ctrl,[.263,.226,.147,.071,0],1.1,11);
    let horn=new T.CatmullRomCurve3(ctrl.map(a=>v(...a)));
    for(let i=0;i<14;i++){
      let u=.035+i*.058,rad=.304*(1-u)**.836;
      rod(g,i%3===0?trim:gold,horn.getPoint(u),horn.getPoint(u+(i<3?.05:.011)),rad*1.032,rad,12)
    }
    tusk(g,trim,[horn.getPoint(.765),horn.getPoint(.895),horn.getPoint(1)],[.078,.036,0],1,9);
    tusk(g,gold,[[.57,.223,-.276],[.843,.241,-.701],[1.225,.296,-1.292],[1.46,.534,-1.664]],[.166,.144,.082,0],1,7);
    const ear=group(g,[.684,-.021,-.168]);
    for(let i=0;i<3;i++){
      const P=[[0,-.08*i,0],[.275,-.03-i*.14,-.355],[.56,-.02-i*.24,-.78+i*.09],[.83-i*.067,.13-.395*i,-1.165+i*.139]];
      tusk(ear,i===0?lacquer:iron,P,[.053,.094,.068,0],1.87,6);
      tusk(ear,gold,P.map(([x,y,z],j)=>[x+.07*sin(PI*j/3),y+.069*sin(PI*j/3),z]),[.017,.024,.018,0],1,6)
    }
    // Paired feelers read the air just ahead of the fangs.
    const whisk=group(g,[.41,-.024,1.421]);
    oval(whisk,gold,[0,0,0],.088);
    tusk(whisk,trim,[[0,0,0],[.306,.016,.1],[.608,.018,.032],[.841,-.016,-.36],[1.085,-.141,-.852],[1.363,-.098,-1.175]],[.037,.03,.023,.016,.012,.002],1,8);
    sides.push({ear:fuse(ear),whisk:fuse(whisk)});fuse(g)
  }
  fuse(jaw);fuse(head);
  return {head,jaw,update(s){
    const {a,t,power,open,blink}=s;
    eyes.forEach(fn=>fn(s));
    jaw.rotation.x=-.037+.014*cos(t*2.9)+.76*open+.037*power*sin(13*t);
    for(let [i,{ear,whisk}] of sides.entries()){
      ear.rotation.y=-.06-.106*sin(t*2+i)-.36*bell(a,.65,.23)-.43*power+.18*blink;
      ear.rotation.x=.092*sin(t*2.23-.46*i)+.18*bell(a,13.1,.53);
      whisk.rotation.x=.043*cos(t*2.41+.4*i)-.121*open+.161*bell(a,12.84,.33);
      whisk.rotation.y=.033*sin(3*t)-.16*open;
    }
  }}
}

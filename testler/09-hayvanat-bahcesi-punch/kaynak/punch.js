import * as THREE from 'three';

// Punch and his little orange friend. Distances are in local stage units.
export function makePunch(scene){
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z), up=vec(0,1,0), V=a=>vec(...a);
  const group=(p,x=0,y=0,z=0)=>{const o=new THREE.Group();p.add(o);o.position.set(x,y,z);return o};
  const stage=group(scene);stage.name='Punch';
  let seed=323523;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sin=Math.sin, cos=Math.cos, pi=Math.PI, tau=pi*2;
  const surfaces=new Map(), shapes=new Map();
  function surface(color){
    if(typeof color!=='string')return color;
    if(!surfaces.has(color))surfaces.set(color,new THREE.MeshStandardMaterial({color,flatShading:true,roughness:.92}));
    return surfaces.get(color)
  }
  function mesh(p,g,c,x=0,y=0,z=0){
    const o=new THREE.Mesh(g,surface(c));o.position.set(x,y,z);p.add(o);
    o.castShadow=o.receiveShadow=!o.material.isMeshBasicMaterial;return o
  }
  function shape(d){
    if(!shapes.has(d))shapes.set(d,new THREE.IcosahedronGeometry(1,d));
    return shapes.get(d)
  }
  function egg(p,c,x,y,z,a,b,d,l=3,rz=0){
    const o=mesh(p,shape(l),c,x,y,z);o.scale.set(a,b,d);o.rotation.z=rz;return o
  }
  function line(p,c,r,...points){
    const crv=new THREE.CatmullRomCurve3(points.map(V));
    return mesh(p,new THREE.TubeGeometry(crv,points.length*4,r,7,false),c)
  }
  function span(o,a,b,over=.035){
    const v=b.clone().sub(a);o.position.lerpVectors(a,b,.5);
    o.scale.y=v.length()*.5+over;o.quaternion.setFromUnitVectors(up,v.normalize());return o
  }
  function limb(p,c,a,b,r,over=.035){
    return span(egg(p,c,0,0,0,r,1,r),V(a),V(b),over)
  }
  // Tiny broad-tipped layered tufts follow the tangent and the normal of each coat.
  function fleece(parent,origin,radii,colors,count,len,flow){
    const ps=[],cs=[], at=V(origin), size=V(radii);
    for(let i=0;i<count;i++){
      const h=2*rand()-1, phi=tau*rand(), w=Math.sqrt(1-h*h);
      const n=vec(w*cos(phi),h,w*sin(phi));
      if(flow===1 && n.z>.60 && n.y<.64 && Math.abs(n.x)<.71)continue;
      if(flow===2 && n.z>.60)continue;
      const P=n.clone().multiply(size).add(at);
      const dir=vec(n.x*.86+.28*(rand()-.5),n.y>.65?.4:-.8,n.z*.5-.35);
      dir.addScaledVector(n,-dir.dot(n)).normalize();
      const b=dir.clone().cross(n).normalize();
      const f=len*(.35+rand()*.65), color=new THREE.Color(colors[Math.floor(rand()*colors.length)]);
      const A=P.clone().addScaledVector(n,-f*.16).addScaledVector(b,f*.28);
      const B=P.clone().addScaledVector(n,-f*.16).addScaledVector(b,-f*.28);
      const C=P.clone().addScaledVector(n,f*.23).addScaledVector(dir,f*.28);
      const D=P.clone().addScaledVector(n,f*(.22+.24*rand())).addScaledVector(dir,f*.84);
      for(const v of [A,C,D,C,B,D,B,A,D,A,B,C]){
        ps.push(v.x,v.y,v.z);cs.push(color.r,color.g,color.b)
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));geo.computeVertexNormals();
    const o=mesh(parent,geo,new THREE.MeshStandardMaterial({flatShading:true,roughness:1,vertexColors:true,side:THREE.DoubleSide}));
    o.castShadow=false
  }
  const dark='#332826', coat='#776254',silver='#a58d73',cream='#dec3a1',skin='#e89b77',pink='#eeaf8c',rose='#b25a4f';
  const burnt='#bd4818',ginger='#e4641e',flame='#ff8531', toast='#f9ba79',flax='#ffcf90',stitched='#56291a';
  const eyes=new THREE.MeshStandardMaterial({color:'#22120f',roughness:.19,metalness:.08});
  const shine=new THREE.MeshBasicMaterial({color:'#fff8e8',toneMapped:false});
  const torso=group(stage,-.09,.48,-.04);
  egg(torso,coat,0,0,0,.314,.439,.279,5,-.11);
  egg(torso,silver,0,.016,.055,.3,.387,.25,4);
  egg(torso,cream,.025,.03,.14,.249,.32,.178,3);
  fleece(torso,[0,0,0],[.315,.44,.28],[coat,'#9b8775','#876f5f'],780,.055,0);
  const head=group(stage,-.08,1.095,.06), lids=[],gazes=[],brows=[];
  egg(head,'#705542',0,.012,0,.382,.37,.331,6);
  egg(head,'#90725b',0,-.034,.047,.383,.322,.298,5);
  fleece(head,[0,.012,0],[.385,.372,.335],['#6a503d','#816553','#997b61','#785e4b'],2450,.059,1);
  for(const s of [-1,1]){
    // Broad cupped ears with the inner helix turning back into the cheek.
    const ear=group(head,s*.359,-.012,.019);ear.rotation.set(.01,s*.32,s*-.07);
    egg(ear,'#79503e',s*.01,0,0,.123,.15,.077,4);
    egg(ear,skin,s*.014,-.001,.019,.113,.137,.072,4);
    egg(ear,'#be6354',s*.011,.004,.041,.085,.106,.061,3);
    egg(ear,'#8f453a',s*.001,-.011,.058,.06,.064,.048,3);
    line(ear,pink,.012,[s*.018,-.058,.109],[s*.054,.009,.098],[s*.039,.06,.093],[-s*.015,.062,.087]);
    egg(ear,pink,s*.001,-.044,.088,.037,.035,.024,2);
    egg(head,silver,s*.216,-.069,.13,.146,.208,.173,4,-s*.27);
    egg(head,cream,s*.174,-.087,.173,.147,.195,.153,4,-s*.42);
    // Heart-shaped nude skin around the eyes.
    egg(head,'#ecad86',s*.103,.010,.242,.174,.216,.119,5,-s*.13);
    egg(head,'#f4b88e',s*.102,.016,.265,.156,.187,.099,4,-s*.13);
    egg(head,'#ed9678',s*.165,-.082,.295,.086,.06,.039,3,s*.18);
    const orbit=group(head,s*.120,.013,.361);orbit.rotation.y=s*.28;
    const brow=group(orbit,0,.112,-.015);brows.push({brow,s});
    egg(brow,'#af6852',0,0,0,.062,.013,.011,2,-s*.16);
    const lid=group(orbit);lids.push(lid);
    egg(lid,'#bf7259',0,0,-.013,.1,.095,.035,4);
    egg(lid,dark,0,0,.001,.088,.084,.038,5);
    const gaze=group(lid);gazes.push(gaze);
    egg(gaze,eyes,0,0,.01,.081,.077,.044,6);
    egg(gaze,'#93501f',0,-.009,.021,.067,.062,.036,5);
    egg(gaze,'#ba7134',0,-.018,.029,.058,.052,.03,5);
    egg(gaze,eyes,0,.001,.032,.054,.06,.034,5);
    egg(gaze,'#110f10',0,.002,.038,.049,.056,.03,4);
    egg(gaze,shine,-.023,.032,.063,.016,.015,.008,3);
    egg(gaze,shine,.028,-.023,.062,.006,.006,.004,2);
    // Animated resting-lid contour, visible once the irises have closed.
    const closed=group(orbit,0,-.012,.007);lid.userData.sleep=closed;
    line(closed,'#462520',.006,[-.079,.014,-.013],[-.04,-.006,.006],[0,-.013,.009],[.045,-.004,.005],[.079,.014,-.013]);
  }
  egg(head,pink,0,-.126,.291,.168,.153,.117,5);
  egg(head,'#f5b994',0,-.175,.302,.134,.102,.111,4);
  egg(head,'#e99c77',0,-.113,.353,.134,.082,.072,5);
  egg(head,'#ce7b5c',0,-.073,.392,.078,.044,.043,4);
  for(const s of [-1,1]){
    egg(head,'#7f392d',s*.032,-.083,.431,.014,.008,.006,2,-s*.36);
    for(let i=0;i<3;i++)egg(head,'#cc7d61',s*(.072+.014*i),-.127+.009*(i%2),.413-i*.005,.003,.003,.002,1);
  }
  line(head,'#a3594c',.003,[0,-.12,.426],[0,-.145,.421],[0,-.166,.412]);
  line(head,'#75352d',.005,[-.066,-.165,.394],[-.032,-.171,.408],[0,-.17,.413],[.028,-.171,.41],[.066,-.165,.394]);
  // Seated legs, palms and curved toes.
  egg(stage,coat,-.095,.18,-.085,.285,.183,.25,4);
  for(const s of [-1,1]){
    const x=-.09+s*.26;
    limb(stage,coat,[x-s*.11,.24,.009],[x,.318,.226],.154,.079);
    limb(stage,'#8c7564',[x,.292,.237],[x+s*.046,.086,.347],.105,.062);
    const sole=group(stage,x+s*.047,.074,.38);sole.rotation.set(-.26,s*.25,-s*.17);
    egg(sole,'#ba7f62',0,0,.042,.087,.077,.123,3);
    for(let j=0;j<5;j++){
      const x=s*(j-2)*.033;
      egg(sole,j?'#df9978':'#e5a182',x,.005,.127-j*.008,j===0?.026:.021,.037,.056,2);
      egg(sole,'#ffd0ab',x,.027,.16-j*.008,.013,.013,.017,2)
    }
  }
  const toy=group(stage), plush=group(toy);
  egg(plush,ginger,0,-.296,0,.217,.278,.175,5,-.18);
  egg(plush,flame,-.012,-.313,.018,.207,.254,.177,4,-.18);
  fleece(plush,[0,-.296,0],[.219,.277,.18],[ginger,burnt,flame],850,.041,2);
  const toyHead=group(toy);toyHead.rotation.y=-.11;
  egg(toyHead,burnt,0,0,0,.264,.256,.226,5);
  egg(toyHead,ginger,0,.007,.012,.262,.251,.223,5);
  fleece(toyHead,[0,.007,.012],[.265,.253,.224],[flame,ginger,'#fc7623','#d55919'],1660,.05,2);
  egg(toyHead,toast,0,.011,.156,.197,.151,.092,5);
  egg(toyHead,flax,0,.017,.163,.183,.136,.093,5);
  for(const s of [-1,1]){
    egg(toyHead,ginger,s*.229,-.007,.063,.072,.086,.044,3);
    egg(toyHead,toast,s*.248,-.013,.08,.045,.057,.034,3);
    egg(toyHead,stitched,s*.091,.035,.24,.026,.03,.015,4);
    egg(toyHead,shine,s*.091-.006,.044,.254,.005,.005,.003,2);
  }
  egg(toyHead,'#edaa67',0,-.082,.207,.177,.127,.09,4);
  egg(toyHead,toast,0,-.078,.216,.171,.118,.089,5);
  egg(toyHead,'#eb994d',0,-.006,.272,.061,.033,.025,3);
  for(const s of [-1,1])egg(toyHead,'#7c3920',s*.022,-.006,.294,.012,.008,.005,2,-s*.34);
  line(toyHead,stitched,.0055,[-.088,-.063,.294],[-.046,-.081,.303],[0,-.088,.306],[.046,-.081,.303],[.088,-.063,.294]);
  for(let i=-5;i<=5;i++){
    const x=i*.021,y=-.181+.028*(i/5)**2;
    egg(toyHead,'#c17e43',x,y,.258,.006,.0025,.003,1)
  }
  let toyArm;
  for(const s of [-1,1]){
    const reach=group(plush,.164*s,-.209,-.026);
    reach.rotation.z=s*(s<0?1.02:.38);
    if(s>0)toyArm=reach;
    line(reach,ginger,.067,[0,0,0],[s*.025,-.16,.03],[s*.016,-.29,.087],[-.044*s,-.405,.132]);
    egg(reach,toast,-.042*s,-.411,.13,.078,.088,.064,3,-.16*s);
    egg(reach,toast,-.094*s,-.382,.15,.034,.047,.039,2);
    limb(plush,ginger,[s*.102,-.416,.016],[s*.123,-.529,.157],.084,.052);
    egg(plush,toast,s*.133,-.517,.198,.083,.07,.082,3)
  }
  const arms=[];
  for(const s of [-1,1]){
    const arm=egg(stage,coat,0,0,0,.113,1,.101);
    const fore=egg(stage,'#907662',0,0,0,.093,1,.088);
    const elbow=egg(stage,'#87705b',0,0,0,.101,.107,.1);
    const hand=group(stage);
    egg(hand,'#d89471',0,0,0,.072,.079,.048,4);
    for(let j=0;j<4;j++){
      const y=(1.5-j)*.032;
      const len=.119-.011*Math.abs(j-1.3);
      line(hand,'#ecab83',.016,[-s*.028,y,.006],[-s*.078,y-.006,.014],[-s*len,y-.013,-.003]);
      egg(hand,'#e5a17d',-s*len,y-.013,-.005,.018,.016,.019,2);
      egg(hand,'#ffe0c8',-s*len*.935,y-.012,.011,.012,.01,.006,2)
    }
    egg(hand,'#edae84',-s*.016,.075,.002,.045,.024,.026,2,-s*.6);
    arms.push({s,arm,fore,elbow,hand})
  }
  for(let i=0;i<13;i++){
    const o=mesh(stage,new THREE.CircleGeometry(1,42),new THREE.MeshBasicMaterial({transparent:true,opacity:.046,color:'#291c1d',depthWrite:false}),0,.005+i*.0001,.12);
    o.rotation.x=-pi/2;o.scale.set(.375+i*.025,.28+i*.024,1)
  }
  const smooth=(a,b,x)=>{let v=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return v*v*(3-2*v)};
  const puff=(x,d,w)=>Math.exp(-((x-d)**2)/w);
  function update(t){
    const b=sin(t*2.13), hug=smooth(48.25,51.48,t), rest=smooth(50,53.6,t), glance=smooth(47.3,49.5,t);
    const air=.009*b, squeeze=.014*puff(t,51.65,.27), peek=puff(t,46.68,1.08);
    torso.scale.y=1+air*.8;torso.position.y=.48+air*.47;
    head.position.set(-.097+.023*hug-.028*rest,1.095+.021*peek-.018*rest+air,.06+.014*rest);
    head.rotation.set(-.07-.087*peek+.285*glance-.099*rest+.014*b,.08+.22*glance-.245*rest+.024*sin(t*1.31),.048-.39*rest+.02*sin(t*1.9));
    const shut=Math.max(smooth(50.29,51.3,t),puff(t,45.56,.005),puff(t,48.13,.007));
    for(const o of lids){
      o.scale.y=1-.99*shut;o.position.y=-.012*shut;o.visible=shut<.919;o.userData.sleep.visible=!o.visible
    }
    for(const o of gazes)o.position.set(-.004+.006*glance,.002+peek*.003-.01*glance,0);
    for(const {brow,s} of brows)brow.rotation.z=-s*(.14+.07*peek-.31*rest);
    toy.position.set(.314+.028*hug-squeeze,.602+.19*hug+air*.65,.413-.057*hug);
    toy.rotation.set(-.018+.057*rest,-.05*rest,-.18+.082*hug-.013*b);
    toyArm.rotation.x=-.59*(1-hug)-.09*hug;
    plush.rotation.z=-.017*b-.04*rest;
    toyHead.rotation.z=.045*sin(t*1.54)*(1-hug)+.11*rest;
    for(const {s,arm,fore,elbow,hand} of arms){
      const A=vec(-.09+s*.219,.724+air,.021);
      const E=s<0?vec(-.36+.053*hug,.424+.081*hug,.318):vec(.435+.032*hug,.418+.078*hug,.092);
      const H=s<0?vec(.061+.077*hug,.378+.137*hug,.546-.029*hug):vec(.565+.018*hug,.455+.212*hug,.473-.052*hug);
      H.y+=air*.65;E.y+=air*.4;
      span(arm,A,E,.062);span(fore,E,H,.052);
      elbow.position.copy(E);hand.position.copy(H);
      hand.rotation.set(s<0?.09:-.08,s<0?-.34:.95,s<0?.11+.19*hug:-.27)
    }
  }
  update(44);
  return update
}

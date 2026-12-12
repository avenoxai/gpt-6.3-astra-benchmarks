import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {suit,V,axes,basis,start,sub,mul,sun,X,Y,Z,pi,ss} from './core';
import {noise} from './light';
export function human(renderer,camera,maps){
 const scene=new T.Scene(),base=new T.Group();scene.add(base);base.quaternion.setFromRotationMatrix(basis(...suit));
 const group=parent=>{let g=new T.Group();parent.add(g);return g};
 const body=group(base),sta=group(base),geoBall=new T.SphereGeometry(1,38,26),geoBox=new T.BoxGeometry(1,1,1),geoPipe=new T.CylinderGeometry(1,1,1,24);
 const mat=(r,g,b,shininess=16,shine=.15)=>new T.MeshPhongMaterial({color:new T.Color(r,g,b),specular:new T.Color(shine,shine*.91,shine*.75),shininess});
 const ivory=mat(.77,.78,.78),paper=mat(.98,.975,.94),gray=mat(.27,.293,.32),silver=mat(.59,.62,.65,42,.57),charcoal=mat(.035,.039,.047),black=mat(.009,.012,.018),orange=mat(.97,.174,.024),gold=mat(.95,.46,.08,64,.9),cloth=mat(.54,.56,.59),cobalt=mat(.027,.063,.158,50,.52),led=new T.MeshBasicMaterial({color:new T.Color(.23,1.2,1.6)});
 function create(g,geo,m,x=0,y=0,z=0,w=1,h=1,d=1){
  let o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o
 }
 const ball=(g,m,x,y,z,w,h,d)=>create(g,geoBall,m,x,y,z,w,h,d),box=(g,m,x,y,z,w,h,d,r=0)=>r?create(g,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z):create(g,geoBox,m,x,y,z,w,h,d);
 const ring=(g,m,x,y,z,r,t)=>create(g,new T.TorusGeometry(r,t,10,70),m,x,y,z);
 function tube(g,m,a,b,r){let o=create(g,geoPipe,m,...a.clone().lerp(b,.5).toArray(),r,a.distanceTo(b),r);o.quaternion.setFromUnitVectors(Y,sub(b,a).normalize());return o}
 function cable(g,m,pts,r){let path=new T.CatmullRomCurve3(pts.map(a=>V(...a)));return create(g,new T.TubeGeometry(path,86,r,9),m)}
 const helmet=group(body);helmet.rotation.y=-.12;
 ball(helmet,ivory,0,0,-.015,.197,.207,.199);
 for(let i=0;i<4;i++)ring(helmet,[cloth,paper,black,gold][i],0,0,.055+i*.011,.174-i*.003,[.024,.019,.016,.009][i]).scale.y=1.049;
 const visor=new T.ShaderMaterial({vertexShader:`varying vec3 norm,pt;void main(){norm=normalize(mat3(modelMatrix)*normal);pt=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,fragmentShader:noise+`
 varying vec3 norm,pt;uniform sampler2D clouds;
 void main(){
  vec3 n=normalize(norm),v=normalize(-pt),a=reflect(-v,n);
  float fr=pow(1.-clamp(dot(n,v),0.,1.),2.);
  vec3 s=normalize(vec3(.55,.52,-.72));
  float d=length(a-s);
  float l=dot(a,normalize(vec3(.61,-.78,.09)))+.03;
  float u=atan(a.x,-a.z);
  vec2 uv=vec2(u*.36+.19,.57+a.y*.31);
  float cloud=texture2D(clouds,uv).r;
  float h=smoothstep(-.06,.0,l);
  vec3 c=mix(vec3(.026,.013,.009)+vec3(.17,.065,.009)*exp(-d*2.3),
    mix(vec3(.28,.074,.009),vec3(1.09,.62,.13),cloud)*(.59+.46*a.y),h);
  c+=vec3(1.4,.72,.15)*(.21*exp(-abs(l)*9.)+.71*exp(-abs(l)*69.));
  c+=vec3(1.,.53,.13)*(.17/(.046+d)+1.8*exp(-d*49.));
  vec2 p=mat2(.89,.46,-.46,.89)*vec2(u,a.y);
  float panel=step(.14,abs(p.x-.18))*step(abs(p.x-.18),.97)*step(abs(p.y+.1),.17);
  c*=1.-.91*panel*step(.1,fract(p.x*16.))*step(.09,fract(p.y*39.));
  c*=1.-.87*step(abs(p.y+.1),.011)*step(abs(p.x-.18),1.26);
  c+=vec3(.97,.59,.21)*fr*.43+vec3(.78,.91,1.)*.085*pow(abs(a.z),12.);
  c+=vec3(1.,.7,.36)*.031*n3(a*322.);
  gl_FragColor=vec4(c,1.);
 }`,uniforms:{clouds:{value:maps.earth_clouds}}});
 ball(helmet,visor,0,0,.056,.168,.176,.16);
 for(let h of [-1,1]){
  box(helmet,ivory,h*.187,.038,-.01,.065,.124,.179,.027);
  ball(helmet,charcoal,h*.188,.064,.078,.028,.028,.016);
  ball(helmet,h>0?led:silver,h*.188,.064,.085,.022,.022,.012);
  for(let j=0;j<7;j++)box(helmet,gray,h*.217,.047-j*.009,-.03,.004,.004,.065);
  for(let i=0;i<6;i++)ball(helmet,silver,h*.178*Math.cos((i-2.5)*.32),.186*Math.sin((i-2.5)*.32),.092,.004,.004,.004);
 }
 for(let i=0;i<6;i++)ring(body,[charcoal,silver,ivory,gray,charcoal,silver][i],0,-.163-i*.013,-.006,.163+(i%2)*.01,.015).rotation.x=pi/2;
 box(body,cloth,0,-.485,-.189,.51,.69,.254,.045);box(body,ivory,0,-.413,-.209,.52,.758,.255,.055);
 box(body,ivory,0,-.486,0,.447,.567,.32,.098);ball(body,cloth,0,-.753,0,.232,.175,.162);
 box(body,gray,0,-.388,.163,.335,.218,.104,.023);box(body,paper,0,-.39,.197,.321,.203,.069,.016);
 box(body,black,0,-.36,.234,.238,.069,.008);box(body,cobalt,-.04,-.36,.239,.136,.056,.005);
 for(let j=0;j<7;j++){box(body,j%3?gray:orange,-.122+j*.041,-.448,.238,.021,.025,.012);box(body,led,-.091+j*.028,-.36,.242,.011,.004,.003)}
 box(body,charcoal,0,-.683,0,.484,.084,.365,.023);box(body,silver,0,-.68,.178,.16,.073,.03,.012);
 for(let side of [-1,1]){
  let p=V(.219*side,-.32,-.008),q=side<0?V(-.49,-.477,.099):V(.458,-.448,.046),e=side<0?V(-.592,-.267,.25):V(.634,-.565,.13);
  ball(body,paper,...p.toArray(),.112,.12,.115);
  function sleeve(a,b,r,mark){
   let n=sub(b,a).normalize(),g=group(body);g.position.copy(a);g.quaternion.setFromUnitVectors(Y,n);let l=a.distanceTo(b);
   tube(g,cloth,V(),V(0,l),r*.88);
   for(let i=0;i<13;i++){let t=i/12,rr=r*(.904+.071*Math.cos(i*4)+.12*Math.sin(t*pi));let b=ball(g,i==8&&mark?orange:i%4==1?ivory:paper,0,l*t,0,rr,.049,rr);b.rotation.z=.13*Math.cos(i*3)}
   for(let i=0;i<3;i++)tube(g,[gray,silver,charcoal][i],V(0,l-.04+.015*i),V(0,l-.026+.015*i),r*1.032);
  }
  sleeve(p,q,.089,true);sleeve(q,e,.076,false);let hand=group(body);hand.position.copy(e);hand.quaternion.setFromUnitVectors(Y,sub(e,q).normalize());
  ball(hand,paper,0,.057,0,.061,.075,.041);
  for(let j=0;j<4;j++){let x=(j-1.5)*.025,y=.132-Math.abs(j-1.5)*.01;ball(hand,ivory,x,y,0,.015,.048,.018);ball(hand,gray,x,y+.037,-.009,.014,.017,.015)}
  ball(hand,ivory,-.06*side,.069,.02,.027,.054,.026).rotation.z=side*.53;
  let hip=V(side*.117,-.78),knee=V(side*.165,-1.146,side*.14+.045),foot=V(side*.221,-1.492,side*.19-.096);
  sleeve(hip,knee,.114,false);sleeve(knee,foot,.095,true);
  box(body,paper,foot.x,foot.y-.044,foot.z+.052,.184,.17,.295,.049);
  box(body,gray,foot.x,foot.y-.123,foot.z+.052,.191,.046,.303,.019);
  for(let j=0;j<10;j++)box(body,charcoal,foot.x,foot.y-.15,foot.z-.07+j*.028,.18,.017,.017);
  let u=side*.116;ring(body,gray,u,-.559,.158,.047,.011);ball(body,silver,u,-.559,.162,.04,.04,.034);
  cable(body,orange,[[u,-.56,.183],[side*.17,-.71,.219],[side*.318,-.714,.048],[side*.266,-.62,-.19]],.016);
 }
 cable(base,silver,[[-.2,-.68,0],[-.88,-1.04,.03],[-1.8,-.58,-.74],[-3.9,-1.3,-2.3],[-5,-.75,-5],[-8,0,-6]],.012);
 cable(base,orange,[[-.2,-.69,0],[-.88,-1.07,.03],[-1.8,-.65,-.74],[-3.9,-1.45,-2.3],[-5,-.85,-5],[-8,0,-6]],.019);
 sta.position.set(-11,1,-9);sta.rotation.set(-.18,.38,.29);
 const panelMat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 st;void main(){vec2 f=st*vec2(14.,51.);float cell=step(.084,fract(f.x))*step(.07,fract(f.y));float g=abs(st.y-.54);vec3 c=mix(vec3(.34,.22,.1),vec3(.026,.064,.151),cell);c+=vec3(.14,.24,.45)*exp(-g*5.);c+=vec3(.65,.28,.04)*exp(-abs(st.y-.27)*31.);gl_FragColor=vec4(c,1.);}`});
 let panels=new T.InstancedMesh(geoBox,panelMat,16);sta.add(panels);let ind=0;
 for(let side of [-1,1]){
  for(let j=0;j<4;j++){
   let x=side*(9+j*5);
   for(let h of [-1,1]){
    panels.setMatrixAt(ind++,new T.Matrix4().compose(V(x,h*11,0),new T.Quaternion().setFromAxisAngle(Y,.49),V(4.35,18.5,.042)));
    tube(sta,gold,V(x,0),V(x,h*20.35),.088);
    for(let j=-1;j<=1;j+=2)tube(sta,silver,V(x+j*1.935,1.67*h,-j*1.017),V(x+j*1.935,20.21*h,-j*1.017),.043);
   }
  }
  for(let y of [-.66,.66])tube(sta,ivory,V(0,y),V(26*side,y),.14);
  for(let j=0;j<25;j++)tube(sta,silver,V(j*side,.66*(j%2?1:-1)),V((j+1)*side,.66*(j%2?-1:1)),.082);
 }
 for(let j=-2;j<=2;j++){let y=j*4.14;tube(sta,j==1?gold:ivory,V(0,y-1.9),V(0,y+1.9),1.54);for(let k of [-1,1])ring(sta,charcoal,0,y+1.89*k,0,1.52,.165).rotation.x=pi*.5}
 tube(sta,gray,V(0,0,0),V(0,0,5),1.63);ball(sta,ivory,0,0,5,1.61,1.61,.62);ring(sta,gold,0,0,5.52,.9,.126);ball(sta,cobalt,0,0,5.62,.87,.87,.17);
 const key=new T.DirectionalLight(new T.Color(1,.82,.57),2.91);key.position.copy(sub(sun,start).normalize());scene.add(key);
 let fill=new T.DirectionalLight(new T.Color(.52,.71,1),1.72);fill.position.copy(start).normalize().negate();scene.add(fill);
 scene.add(new T.HemisphereLight(new T.Color(.59,.72,1),new T.Color(.23,.31,.44),.75));
 return a=>{if(a.cam.distanceTo(start)>3e5)return;base.position.copy(start).sub(a.cam);camera.near=.02;camera.far=5e5;camera.updateProjectionMatrix();renderer.clearDepth();renderer.render(scene,camera);camera.near=.000001;camera.far=1e9;camera.updateProjectionMatrix()}
}

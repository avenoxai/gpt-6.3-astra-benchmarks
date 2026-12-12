import * as T from 'three';
import { m, rod, group, V, S, K, ss } from './kit.js';

// Reticulated patches, sampled in bind space so they stay put as the neck turns.
function nettedCoat() {
  const skin=new T.MeshStandardMaterial({flatShading:true,roughness:.94,color:'#ffcd74'});
  skin.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 bindPos; varying vec3 furSpace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n furSpace=bindPos;');
    shader.fragmentShader=`
    varying vec3 furSpace;
    vec3 giraffeHash(vec3 p){
      p=fract(p*vec3(.1031,.103,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.xxy+p.yxx)*p.zyx);
    }
    vec3 giraffeCoat(vec3 xyz,vec3 col){
      vec3 v=xyz*vec3(3.1,3.3,3.1);
      v+=.055*sin(v.zxy*3.+sin(v.yzx*2.));
      vec3 whole=floor(v),frac=fract(v);
      float d=8.,e=8.,id=0.;
      for(int dx=-1;dx<2;dx++)for(int dy=-1;dy<2;dy++)for(int dz=-1;dz<2;dz++){
        vec3 offset=vec3(float(dx),float(dy),float(dz));
        vec3 random=giraffeHash(whole+offset);
        vec3 r=offset+.5+.68*(random-.5)-frac;
        float d2=dot(r,r);
        if(d2<d){e=d;d=d2;id=random.z;}
        else e=min(e,d2);
      }
      float m=smoothstep(.085,.115,sqrt(e)-sqrt(d));
      float h=smoothstep(.68,1.46,xyz.y);
      vec3 base=mix(vec3(1.,.78,.45),col,h);
      vec3 brown=mix(vec3(.285,.070,.019),vec3(.465,.151,.035),id);
      return mix(base,brown,h*m);
    }`+'\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=giraffeCoat(furSpace,diffuseColor.rgb);');
  };
  return skin
}

export function makeGiraffes(scene){
  const skin=nettedCoat(), cream='#ffdda0',amber='#ffb64f',dark='#49221d',brown='#954226',rust='#be6026';
  const pupil=new T.MeshStandardMaterial({color:'#241815',roughness:.2});
  const sparkle=new T.MeshBasicMaterial({color:'#fffcec'});
  let family=group(scene);family.name='Giraffes';
  const make=(x,z,s,yaw,id)=>{
    const g=group(family,x,0,z);g.rotation.y=yaw;g.scale.setScalar(s);
    const E=(p,c,x,y,z,w,h,d,a=0)=>m(p,'s',c,x,y,z,w,h,d,0,0,a);
    const tube=(p,c,r,...points)=>{
      let o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),16,r,7),new T.MeshStandardMaterial({flatShading:true,color:c}));
      p.add(o);o.castShadow=o.receiveShadow=true;return o
    }
    // Long slim legs, high hocks, pale stockings & split hooves.
    for(const side of [-1,1])for(const front of [-1,1]){
      let z=.233*side, h=front<0;
      const a=[front*.572,2.02,z], b=[h?-.42:.586,1.51,z], c=[h?-.702:.59,.94,z+side*.018], d=[front*.703+side*.093,.226,z+side*.042];
      E(g,skin,...a,.34,.503,.263,h?-.24:.095);
      rod(g,a,b,.225,skin,.141,12);
      rod(g,b,c,.144,skin,.072,10);
      E(g,skin,...b,.149,.173,.136);
      E(g,skin,...c,.101,.126,.094);
      rod(g,c,d,.07,cream,.054);
      E(g,cream,...d,.078,.095,.079);
      rod(g,d,[d[0]+.034,.083,d[2]],.064,cream,.087);
      for (const i of [-1,1])rod(g,[d[0]+.049,.001,d[2]+i*.042],[d[0]+.032,.144,d[2]+i*.037],.083,dark,.064,7).scale.z=.58
    }
    E(g,skin,-.06,2.032,0,1.036,.578,.46,.083);
    E(g,skin,.437,2.145,0,.61,.61,.468,.15);
    E(g,skin,-.647,2.027,0,.491,.487,.44);
    E(g,cream,-.018,1.704,0,.607,.268,.336,.01);
    const neck=group(g,.596,2.273,0);
    neck.rotation.z=-.267;
    rod(neck,[0,-.03,0],[0,2.20,0],.376,skin,.176,14);
    // A raised ridge of short bristles down the back of the neck.
    for(let i=0;i<25;i++){
      const h=i*.085+.071, r=.362-.089*h;
      m(neck,'p',i%3?brown:dark,-r-.028,h,0,.075,.109+.02*K(i*1.4),.08,0,0,1.17);
    }
    const skull=group(neck,0,2.135,0);skull.rotation.z=.267;
    E(skull,skin,0,.055,0,.329,.312,.293);
    E(skull,amber,.104,.116,0,.288,.242,.243,-.41);
    E(skull,amber,.277,-.007,0,.39,.199,.204,-.36);
    E(skull,cream,.271,-.153,0,.356,.156,.206,-.208);
    const jaw=group(skull,.158,-.185,0);
    E(jaw,cream,.283,-.065,0,.269,.086,.184,-.081);
    E(skull,'#bf7949',.516,-.128,0,.245,.155,.219,-.089);
    E(skull,'#db9460',.575,-.098,0,.187,.124,.209,-.16);
    E(skull,'#b26331',.254,.158,0,.107,.121,.113,-.42);
    const ears=[],eyes=[];
    for(const j of [-1,1]){
      // Ossicones with velvet caps.
      rod(skull,[-.06,.23,j*.127],[-.107,.5,j*.157],.081,amber,.047,9);
      E(skull,dark,-.109,.50,j*.158,.076,.074,.072);
      E(skull,brown,-.108,.476,j*.156,.069,.07,.069);
      const ear=group(skull,-.16,.143,j*.202);ears.push([ear,j]);
      E(ear,amber,-.025,0,j*.173,.067,.106,.227);
      E(ear,cream,.014,.007,j*.183,.052,.079,.187);
      E(ear,'#d3825b',.031,.013,j*.185,.04,.055,.149);
      const rim=group(skull,.181,.123,j*.20);
      rim.rotation.y=j*.88;
      E(rim,cream,0,0,j*.006,.115,.112,.059,-.047);
      const eye=group(rim);eyes.push(eye);
      E(eye,dark,.002,.01,j*.037,.095,.09,.057);
      E(eye,'#85411a',.011,.006,j*.042,.077,.078,.057);
      E(eye,pupil,.017,.009,j*.061,.062,.07,.048);
      E(eye,sparkle,.037,.041,j*.102,.019,.017,.012);
      E(eye,sparkle,-.016,-.009,j*.101,.007,.007,.008);
      tube(eye,dark,.009,[-.104,.042,j*.041],[-.059,.087,j*.058],[.024,.094,j*.055],[.077,.066,j*.04]);
      for(let q=0;q<3;q++)rod(eye,[-.079+q*.015,.062+q*.009,j*.054],[-.115+q*.022,.098+q*.014,j*.077],.008,dark,.001,5);
      E(skull,brown,.096,.245,j*.195,.117,.028,.038,-.115);
      const nose=group(skull,.656,-.065,j*.153);
      nose.rotation.y=j*.599;
      E(nose,'#8a452e',0,0,j*.022,.078,.041,.021,.38);
      E(nose,'#512920',0,-.004,j*.029,.056,.026,.017,.38);
      for(let q=0;q<4;q++)E(skull,'#b67540',.489+q*.027,-.137+.015*S(q*2.6),j*.216,.006,.008,.006);
    }
    tube(skull,dark,.011,[.427,-.198,-.196],[.536,-.227,-.17],[.682,-.237,-.089],[.70,-.235,0],[.682,-.237,.089],[.536,-.227,.17],[.427,-.198,.196]);
    const tail=group(g,-1.,2.178,0);
    tube(tail,rust,.034,[0,0,0],[-.184,-.141,0],[-.233,-.371,.02],[-.351,-.747,.011]);
    E(tail,dark,-.373,-.846,.012,.083,.182,.074,-.267);
    for(let i=-1;i<=1;i++)rod(tail,[-.381,-.844,.027*i],[-.439+.044*i,-1.085+.057*K(i*2),.034*i],.05,brown,.004,6);
    // Local coordinates recorded once before posing.
    g.updateWorldMatrix(true,true);
    const inv=g.matrixWorld.clone().invert();
    g.traverse(obj=>{
      if(obj.material!==skin)return;
      obj.geometry=obj.geometry.clone();
      const attr=obj.geometry.attributes.position.clone();
      attr.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld));
      for(let i=0;i<attr.count;i++)attr.setZ(i,attr.getZ(i)+id*3.63);
      obj.geometry.setAttribute('bindPos',attr)
    });
    return t=>{
      const t1=t+id*2.83;
      const look=ss(t,6.65,10.98),sniff=Math.exp(-((t-9.38)**2)/.458);
      const follow=id===0;
      neck.rotation.order='YXZ';
      neck.rotation.y=follow?-.47*look:.344*S(t1*.69);
      neck.rotation.z=follow?-.271-.132*sniff+.022*K(t*2.08):-.426-.364*S(t1*.81);
      neck.rotation.x=follow?.044*S(t*1.32):.061*S(t1*1.26);
      skull.rotation.order='YXZ';
      skull.rotation.y=follow?-.064-.96*look+.026*S(t*2.08):.342*S(t1*1.293);
      skull.rotation.z=follow?.122-.12*look-.05*sniff+.054*S(t*3)+.066*sniff*S(t*11):.307+.18*S(t1*2);
      skull.rotation.x=follow?.023-.245*look+.024*S(t*2.8):.155*S(t1*1.29);
      tail.rotation.x=.635*S(t1*3.1)+.28*S(t1*6.72);
      tail.rotation.z=-.13+.137*S(t1*3.26);
      jaw.rotation.z=.012-.109*(.5+.5*S(t1*5.88));
      for(const [ear,j] of ears){
        ear.rotation.x=-j*(.413+.126*S(t1*4+j)+.221*Math.pow(.5+.5*S(t1*10.9+j),9));
        ear.rotation.y=-j*(.263+.164*K(t1*3.58+j))
      }
      const close=(t0)=>Math.exp(-((t1-t0)**2)/.0036);
      for(const eye of eyes)eye.scale.y=1-.965*Math.max(close(7.38),close(9.855),close(12.57),close(14.93));
    }
  };
  const poses=[make(0,0,1,-.674,0),make(-4.6,-4.5,.599,-.395,1),make(3.7,-7,.947,-2.557,2)];
  const update=t=>{for(const pose of poses)pose(t)};
  update(6);return update
}

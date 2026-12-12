import * as T from 'three';
import {m,V,S,K,PI,TAU,pack,mix,group,ss,glowMap} from './kit.js';

export function makeFlamingos(scene) {
  const flock=group(scene), fns=[];
  flock.name='Flamingos';
  const chalk='#fff3df',pearl='#ffcfbf',coral='#fa5a69',rose='#ff939b',rubi='#e63759',ink='#2d2134',coal='#1f192b';
  const delay=(d)=>Math.max(0,d);
  const flyX=(d)=>d<0?0:d<1?2*d*d:4*(d-.5);
  let seed=13605;
  const R=(a,b)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ringGeo=new T.RingGeometry(.955,1,48);
  const dew=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:'#e2fcff'}),1500);
  const splash=new T.Object3D();
  dew.frustumCulled=false;flock.add(dew);
  const ring=(x,z)=>{
    const o=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:'#dcfffa',transparent:true,depthWrite:false,opacity:.52,side:T.DoubleSide}));
    o.position.set(x,.021,z);o.rotation.x=-PI/2;flock.add(o);return o
  };
  function wake(x,z,time,k){
    const r=ring(x,z);
    const drops=Array.from({length:21},()=>{
      const angle=R(0,TAU),v=R(.18,1.3),vy=R(1.2,3.1);
      return [v*K(angle)-.75,vy,v*S(angle),R(.012,.036)]
    });
    fns.push(t=>{
      const d=t-time;r.visible=d>=0 && d<1.45;
      if(!r.visible)return;
      r.scale.setScalar(.065+.82*d*k);r.material.opacity=.79*(1-ss(d,0,1.45));
      if(d>.73)return;
      for(const [dx,dy,dz,radius] of drops){
        const h=(dy-4.9*d)*d;
        if(h<0)continue;
        splash.position.set(x+dx*d*k,.023+h*k,z+dz*d*k);
        const radiusNow=radius*k*ss(d,0,.057)*(1-.6*ss(d,.24,.59));
        splash.scale.set(radiusNow,radiusNow*(1+.32*Math.abs(dy-9.8*d)),radiusNow);
        splash.rotation.z=-.55*dx;splash.updateMatrix();dew.setMatrixAt(dew.count++,splash.matrix)
      }
    })
  }
  function bird(x,z,start,s=1,rot=0,high=3.22){
    const stand=start>60,os=R(0,TAU), main=z===0;
    const body=group(flock);body.scale.setScalar(s);body.rotation.y=rot;
    const batch=pack(body),A=batch.add;
    A('s',rose,-.02,0,0,.447,.214,.207);
    A('s',pearl,.07,-.04,0,.353,.182,.197);
    A('s',rose,.22,.021,0,.184,.17,.174);
    for(let i=-2;i<=2;i++)A('o',i%2?pearl:rose,-.4,.018,i*.045,.216,.062,.061,0,i*.09,.103);
    batch.seal();
    const head=group(body);
    const features=pack(head),F=features.add;
    F('s',pearl,.016,0,0,.14,.116,.111);
    F('s',rose,-.04,.025,0,.094,.095,.103);
    F('s',chalk,.094,-.005,0,.098,.085,.093);
    F('s','#ffa2a2',.169,-.039,0,.126,.065,.069,0,0,-.26);
    F('s',ink,.255,-.107,0,.103,.06,.055,0,0,-.95);
    F('o',coal,.288,-.163,0,.038,.068,.041,0,0,-.34);
    for(const j of [-1,1]){
      F('s',rubi,.073,.016,j*.082,.047,.046,.026);
      F('s','#fcdc6d',.074,.018,j*.095,.036,.035,.02);
      F('s',coal,.08,.018,j*.108,.025,.026,.015);
      F('o',chalk,.083,.028,j*.121,.008,.008,.006);
      F('o',ink,.195,-.052,j*.061,.046,.006,.005,0,0,-.375);
    }
    features.seal();
    // Sweep rings around an animated neck centerline using its planar normal.
    const n=28,w=10,buf=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((n+1)*w*3),3);
    const idx=[],colors=[];
    for(let i=0;i<=n;i++)for(let j=0;j<w;j++){
      const c=new T.Color(rose).lerp(new T.Color(pearl),.5+.5*K(j*TAU/w));colors.push(c.r,c.g,c.b);
      if(i<n){
        const a=i*w+j,b=i*w+(j+1)%w;
        idx.push(a,b,a+w,b,b+w,a+w)
      }
    }
    buf.setIndex(idx);buf.setAttribute('position',pos);buf.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const snake=new T.Mesh(buf,new T.MeshStandardMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide}));
    snake.castShadow=snake.receiveShadow=true;snake.frustumCulled=false;body.add(snake);
    const spans=[];
    for(const side of [-1,1]){
      const root=group(body,.075,.053,side*.11),tip=group(root,-.048,.004,side*.506);
      const inner=pack(root),outer=pack(tip);
      for(let i=0;i<10;i++){
        let t=i/9;
        inner.add('o',i%2?ink:coal,-.215+.043*t,-.016,side*(.063+.444*t),.308-.057*t,.031,.08,0,.047*side,0);
        inner.add('s',i%2?coral:rubi,-.018,.012,side*(.016+.499*t),.263-.082*t,.054,.092,0,.07*side,0);
        inner.add('o',i%2?rose:coral,.036,.043,side*(.07+.438*t),.16-.033*t,.038,.065,0,.13*side,0);
      }
      inner.seal();
      for(let i=0;i<11;i++){
        const t=i/10, a=.09+t*1.34;
        outer.add('o',i%2?coal:ink,-.181*K(a)-.027,-.004,side*(.045+.379*S(a)),.277+.021*t,.022,.079,0,side*a,0);
        outer.add('o',i%2?rubi:coral,-.065+.064*t,.021,side*(.028+.291*t),.167-.119*t,.034,.074,0,side*(.14+t*.49),0);
      }
      outer.seal();
      const leg=group(body,-.078,-.096,side*.056);
      const thigh=m(leg,'c','#db4567',0,0,0,.021,.26,.021);
      const knee=m(leg,'o',rubi,0,0,0,.033,.044,.032);
      const shin=m(leg,'c','#fc7482',0,0,0,.016,.24,.016);
      const foot=group(leg);
      for(const i of [-1,0,1])m(foot,'o',rubi,.064,0,.023*i,.084,.012,.014,0,-i*.32);
      spans.push({side,root,tip,thigh,knee,shin,foot});
    }
    // Footfall events leave water rings fixed in world space.
    const homeRing=ring(x,z);
    const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glowMap,color:'#132a40',transparent:true,depthWrite:false,opacity:.59}));
    shade.rotation.x=-PI/2;flock.add(shade);
    if(!stand)for(let j=0;j<6;j++){
      const a=.035+j*.192;
      wake(x+(flyX(a)-.116-.215*ss(a,0,.81))*K(rot),z-flyX(a)*S(rot)+(j%2?-.076:.076),start+a,s)
    }
    function segment(o,ax,ay,bx,by){
      o.position.set((ax+bx)*.5,(ay+by)*.5,0);
      o.rotation.z=Math.atan2(ax-bx,by-ay);o.scale.y=Math.hypot(ax-bx,ay-by)*.51
    }
    fns.push(t=>{
      const d=t-start,run=ss(d,-.27,.38),spread=ss(d,-.325,.296),up=ss(d,.7,4.68),flight=ss(d,.72,1.55);
      const phase=main?0:.39*S(os),flap=d*12.7+phase-.44*delay(d-1.08);
      const nod=.048*S(t*2.48+os), stretch=ss(d,-.18,1.36);
      body.position.set(x+flyX(d)*K(rot),s*(.913+.021*S(2.7*t+os)+spread*(.017*S(d*17)+.074*S(flap-.62)))+up*high,z-flyX(d)*S(rot));
      shade.position.set(body.position.x+.18,.009,body.position.z-.09);
      shade.scale.set((2.69+.78*stretch)*s,(1.43+.99*spread)*s,1);
      shade.material.opacity=.59-.493*up;
      homeRing.visible=d<.5;
      if(homeRing.visible){
        homeRing.scale.setScalar(.225+.082*S(t*2.21+os));
        homeRing.material.opacity=.34*(1-ss(d,-.4,.5));
      }
      const dx=mix(.35+nod,1.176,stretch),dy=mix(.853+nod,.154+.041*S(flap-.28),stretch);
      head.position.set(dx,dy,0);head.rotation.z=mix(.082*S(t*2.74+os),.113+.055*S(flap),stretch);
      head.rotation.y=(1-stretch)*.237*S(t*1.87+os);
      const curve=new T.CatmullRomCurve3([V(.231,.024,0),V(mix(.367,.445,stretch),mix(.199,.064,stretch),0),V(mix(.246,.664,stretch),mix(.441,.09,stretch),0),V(mix(.147+nod,.888,stretch),mix(.634+nod,.132,stretch),0),V(dx-.077,dy-.047,0),V(dx,dy,0)]);
      const pts=curve.getPoints(n);
      for(let i=0;i<=n;i++){
        const p=pts[i],u=pts[Math.min(n,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
        const r=.054+.065*(1-ss(i,0,8))+.019*ss(i,22,28);
        for(let j=0;j<w;j++){
          const a=j*TAU/w,q=r*K(a);
          pos.setXYZ(i*w+j,p.x-u.y*q,p.y+u.x*q,r*S(a))
        }
      }
      pos.needsUpdate=true;
      for(const {side,root,tip,thigh,knee,shin,foot} of spans){
        const a=flap+.028*side;
        root.rotation.order='YXZ';
        root.rotation.y=side*mix(-1.283,-.123+.16*K(a),spread);
        root.rotation.x=side*mix(.022,-.127-1.037*S(a),spread);
        root.rotation.z=mix(.079,.152+.128*K(a),spread);
        tip.rotation.order='YXZ';
        tip.rotation.x=side*mix(-.12,.473*K(a)-.247*S(a)+.214,spread);
        tip.rotation.y=side*mix(-2.86,-.13+.085*S(a),spread);
        tip.visible=spread>.09;
        tip.scale.setScalar(Math.max(.001,ss(spread,.09,.69)));
        const q=TAU*d/.384+side*PI*.5, stride=.34*run*S(q);
        let fx=mix(-.039+stride,-1.065-.037*side,flight),fy=mix(-.87+.247*run*Math.max(0,K(q)),-.087+.029*side,flight);
        const joint=mix(.193,.061,flight);
        const kx=fx*.5+fy*joint,ky=fy*.5-fx*joint;
        segment(thigh,0,0,kx,ky);knee.position.set(kx,ky,0);segment(shin,kx,ky,fx,fy);
        foot.position.set(fx,fy,0);foot.rotation.z=-3.02*flight-.52*run*(1-flight)*S(q);
      }
    })
  }
  bird(-7,0,11.5);
  for(const params of [[-5,-2.33,11.33,.92,.025,3.78],[-8.65,-2.16,11.8,.953,-.029,3.51],[-2.52,-4.7,11.19,.935,.076,3.95],[-6.84,-4.8,11.52,1.03,-.04,2.42],[-10.94,-4.49,11.89,.89,-.109,4.81],[-4.2,-7.11,11.12,.874,.057,2.97],[-8.17,-7.01,11.44,1.04,.07,4.65],[-11.37,-7.4,11.96,.89,.011,3.96],[-2.04,-9.4,11.24,.97,.226,4.52],[-6,-10,11.03,.93,.14,3.53]])bird(...params);
  for(let i=0;i<11;i++)bird(-11.4+i*2.12,R(-12,-8.34),100,R(.82,1.09),R(-.65,.65)+(i%3?0:PI));
  const update=t=>{dew.count=0;for(const fn of fns)fn(t);dew.instanceMatrix.needsUpdate=true};update(11);return update
}

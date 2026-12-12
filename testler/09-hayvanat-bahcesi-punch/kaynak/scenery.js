import * as T from 'three';
import {m,C,V,S,K,PI,TAU,rand,pick,range,pack,polar,mix,group,forest,ss,glow,dust,rod,stamp} from './kit.js';
export function water(s,y,evening=false){
 let tim={value:0};
 let sea=new T.Mesh(new T.PlaneGeometry(380,380),new T.ShaderMaterial({uniforms:{time:tim,evening:{value:+evening},haze:{value:s.fog.color}},
 vertexShader:`varying vec3 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 v;uniform vec3 haze;uniform float time,evening;
 float hash(vec2 p){return fract(sin(dot(p,vec2(13.453,72.914)))*1438.453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 q=v-cameraPosition;float d=length(q);q/=d;vec2 p=v.xz;
 float ripple=n(p*vec2(1.,5.)+vec2(time*.28,time*.55))+n(p*vec2(2.4,11.)-time*.5)*.48;
 float z=1.-abs(q.y);float spec=exp(-abs(q.x-.34)*9.)*z;
 vec3 col=mix(vec3(.008,.24,.29),vec3(.017,.58,.58),n(p*.18)*.7+sin(p.y*.32+time)*.1);col+=.12*ripple;
 col=mix(col,vec3(.33,.13,.245)+vec3(.48,.18,.04)*z+vec3(.15,.08,.08)*ripple,evening);
 col+=mix(vec3(.33,.73,.74),vec3(1.,.55,.17),evening)*(z*z*.41+smoothstep(1.09,1.26,ripple)*(.8+1.8*spec)+spec*pow(ripple,5.)*2.4*evening);
 col=mix(col,haze,1.-exp(-d*d*mix(.000143,.00057,evening)));gl_FragColor=vec4(col,1.);}`}));
 sea.rotation.x=-PI/2;sea.position.y=y;s.add(sea);return t=>tim.value=t;
}
export function mountains(s,rad,night=false){
 let batch=pack(s),A=batch.add;
 range(84,i=>{
 let a=rand(-PI,PI),r=rad*rand(.88,1.6),[x,z]=polar(0,0,r,a),h=rad*rand(.14,.45)*(night?.43:1);
 if(night&&Math.abs(x/r)<.52)h*=.24;
 let c=pick(night?['#635274','#775873','#85526a']:['#216862','#588474','#366574','#407070']);
 A('d',c,x,-.1*h,z,rad*.21,h,.19*rad,0,a,.24);
 if(!night){A('d','#447349',x-.1*h,h*.64,z,h*.62,h*.19,h*.4,0,a,-.1);
 range(5,j=>A('i',c,x+rand(-.6,.6)*h,0,z+rand(-.45,.45)*h,h*.34,h*rand(.7,1.18),h*.4,0,a,.13))}
 });
 batch.seal(false);
 if(!night){
 let c=pack(s);range(27,i=>{let [x,z]=polar(0,0,rand(73,125),rand(0,TAU)),y=rand(21,46)+(rad>100&&z>45?36:0);range(8,j=>c.add('o','#fff5de',x+j*3,y+rand(-1,1),z+rand(-3,3),rand(4,9),rand(1,4),4))});c.seal(false);
 }
}
export function waterfall(s,x,y,z,h,w){
 let b=pack(s),plants=forest(b);
 for(let k of [-1,1])range(10,i=>{
 let d=rand(.56,2.4),ht=h*rand(.78,1.31),xx=x+k*d*w,zz=z-rand(0,w*.9),size=rand(.3,.56)*w;
 b.add('f',pick(['#675a54','#75604d','#6f5446','#554a48']),xx,y+ht*.47,zz,size,ht*.55,size,0,rand(-1,1),k*.077);
 b.add('d','#548033',xx,y+ht,zz,size,.16*ht,size);if(i%3===0)plants.tree(xx,y+ht,zz,rand(.33,.6)*h);
 });
 b.add('b','#8e654d',x,y+h*.46,z-w*.4,w,.54*h,w*.33);
 b.seal();
 let wave=group(s,x,y,z),fall=[];
 range(33,i=>{
 let xx=(i/32-.5)*w,zz=rand(-.15,.1)*w;
 let obj=m(wave,'c',pick(['#c1faf1','#81d4e3','#ade6eb','#e8fcf1']),xx,h*.5,zz,w*.044,h*.507,w*.045,.0);obj.castShadow=false;
 let spl=m(wave,'o','#e6ffff',xx,0,zz+.27,w*.1,w*.17,w*.19);spl.castShadow=false;
 let trail=m(wave,'i',new T.MeshBasicMaterial({color:'#e8fff9'}),xx,0,zz+w*.046,.047,rand(.5,1.65),.035);trail.castShadow=false;
 fall.push([spl,trail,rand()]);
 });
 return t=>fall.forEach(([o,l,a])=>{o.position.y=.14*w*S(t*3+a*103);l.position.y=h*(1-((t*(1.2+a*.3)+a*6)%1)**1.6)})
}
export function rail(b,x,z,y,r,n,skip=0){
 let last=null;
 range(n+1,i=>{let a=i*TAU/n,[xx,zz]=polar(x,z,r,a);
 if(a<skip||TAU-a<skip){last=null;return}
 b.add('c','#703d2b',xx,y+.53,zz,.107,.68,.107);
 b.add('c','#dfa461',xx,y+1.12,zz,.127,.06,.127);
 if(last)for(let q of [.42,.97])b.branch([xx,y+q,zz],[last[0],y+q,last[1]],.056,'#b07044','c');
 last=[xx,zz]})
}
export function lodge(b,x,y,z,h){
 const A=b.add;let r=.42*h;
 A('c','#633926',x,y+h*.74,z,r,.08*h,r);
 A('c','#e0ad5c',x,y+h*.81,z,r*1.03,.027*h,r*1.03);
 range(8,i=>{let [xx,zz]=polar(x,z,r*.81,i*PI*.25);
 A('c','#784534',xx,y+.57*h,zz,h*.02,.57*h,h*.02);A('c','#ec9f47',xx,y+.88*h,zz,h*.026,.042*h,h*.026)});
 for(let j=0;j<3;j++)A('p',j===0?'#24383c':j===1?'#dd6735':'#ffad48',x,y+h*(1.32+j*.048),z,r*(1.43-.108*j),h*.21,r*(1.43-.108*j));
 A('p','#ffe58a',x,y+h*1.68,z,.052*h,.28*h,.052*h);
}
export function butterfly(p,size){
 let root=group(p),wings=[];
 let body=m(root,'o','#3b1911',0,0,0,.05,.052,.36);
 for(let sign of [-1,1]){
 let wing=group(root);
 for(let [x,z,d] of [[.43,-.22,.4],[.31,.21,.29]]){
 m(wing,'o','#8a3c24',sign*x,0,z,d,.026,d*.79,0,.51*sign);
 m(wing,'o','#ffad1f',sign*x*.91,.012,z,d*.9,.028,d*.7,0,.51*sign);
 m(wing,'o','#fff498',sign*x*.73,.031,z,d*.57,.016,d*.42,0,.51*sign);
 }
 wings.push(wing)}
 glow(root,0,.06,0,2.5,'#ffaf28',.42);root.scale.setScalar(size);
 return (t,x,y,z,a)=>{root.position.set(x,y,z);root.rotation.y=a;wings[0].rotation.z=-.45-.75*S(29*t);wings[1].rotation.z=-wings[0].rotation.z}
}

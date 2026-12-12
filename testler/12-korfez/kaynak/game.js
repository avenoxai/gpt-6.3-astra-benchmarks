import * as T from 'three';
const $=id=>document.getElementById(id), pi=Math.PI, tau=pi*2,{sin,cos,abs,min,max,exp,sqrt,floor,round,atan2,hypot}=Math,clamp=(x,l,h)=>max(l,min(h,x)),mix=(a,b,k)=>a+(b-a)*k,sat=x=>clamp(x,0,1),ease=(a,b,t)=>mix(a,b,1-exp(-t)),mod=(a,b)=>((a%b)+b)%b;
let seed=2734;
function rand(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return mix(a,b,seed/4294967296)}
const pick=a=>a[floor(rand(0,a.length))],rgb=h=>[(h>>16)/255,((h>>8)&255)/255,(h&255)/255],tint=(h,b=1)=> (typeof h==='number'?rgb(h):h).map(x=>x*b), add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],unit=a=>scale(a,1/(hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const canvas=$('view'),gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
if(!gl){$('wait').textContent='WebGL 2 destekli bir tarayıcı gerekli.';throw Error('WebGL2')}
const gfx=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false}),scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.055,520),mirror=cam.clone(),postScene=new T.Scene(),flatCam=new T.Camera();
gfx.autoClear=true;gfx.setClearColor(0x000000);
const hdr=gl.getExtension('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
function target(depth=true,mip=false){return new T.WebGLRenderTarget(16,16,{depthBuffer:depth,type:hdr,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter,generateMipmaps:mip})}
const env=target(true,true),frame=target(),bloom0=target(false),bloom1=target(false),bloom2=target(false),bloom3=target(false);
const val=value=>({value}),vec=(...a)=>new T.Vector3(...a);
function paint(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function tex(ctx){let t=new T.CanvasTexture(ctx.canvas);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t}
function noiseTex(){
 const n=512,ctx=paint(n,n),im=ctx.createImageData(n,n),data=im.data;
 for(let i=0;i<data.length;i+=4){data[i]=rand(0,256);data[i+1]=rand(0,256);data[i+2]=rand(0,256);data[i+3]=255}
 ctx.putImageData(im,0,0);return tex(ctx)
}
function facade(){
 const c=paint(1024,1024);
 for(let y=0;y<32;y++){
 let level=rand()<.24?.04:rand(.25,1.05),warm=rand(),base=pick(['#132237','#142939','#222334','#133243']);
 for(let x=0;x<32;x++){
 const i=x*32,j=y*32;
 c.fillStyle=base;c.fillRect(i,j,32,32);c.fillStyle='#060f1e';c.fillRect(i+1,j+1,31,29);
 const lit=rand()<.53,light=rand()<warm?pick(['#ffc186','#ffdfa8','#fef0d5']):pick(['#83dcff','#b7f4ff','#75b2ce','#e8f9ff']);
 c.fillStyle=lit?light:base;c.globalAlpha=lit?level*rand(.26,1):rand(.25,.85);c.fillRect(i+2,j+3,29,24);
 c.fillStyle='#061325';c.globalAlpha*=rand(.28,.88);c.fillRect(i+2,j+rand(6,15),28,16);
 if(rand()<.5)for(let a=0;a<3;a++)c.fillRect(i+rand(1,24),j+rand(11,19),rand(4,10),10);
 if(rand()<.6)for(let z=3;z<17;z+=3)c.fillRect(i+2,j+z,29,1.2);
 c.fillRect(i+15,j+1,1.5,27);c.globalAlpha=1;
 if(lit&&level>.2&&rand()<.33){c.fillStyle=light;c.fillRect(i+4,j+4,24,1.5)}
 }}
 return tex(c)
}
const sign=paint(2048,2048),rects={},ink=(id,x,y,w,h,fn)=>{
 rects[id]=[(x+2)/2048,1-(y+h-2)/2048,(x+w-2)/2048,1-(y+2)/2048];
 sign.save();sign.translate(x,y);sign.beginPath();sign.rect(0,0,w,h);sign.clip();sign.textAlign='center';sign.textBaseline='middle';fn(sign,w,h);sign.restore()
};
function text(c,s,x,y,size,col,bold=800,maxw=1900,italic=''){
 c.fillStyle=col;c.font=italic+' '+bold+' '+size+'px Arial, sans-serif';c.fillText(s,x,y,maxw)
}
const signs=[['OTEL','#ff3716','★★★★'],['RÜYA','#3cecff','1974'],['CAZ','#fe4889','CANLI'],['İN Cİ'.replace(' ',''),'#ffc76a','PALA'],['PASAJ','#37ffb7','24'],['KENT','#ff6020','PLAZA'],['SİNEMA','#ff368e','★'],['SAHİL','#4f96ff','BLOK']];
signs.forEach(([msg,col,sub],i)=>ink(i,i*128,0,128,640,(c,w,h)=>{
 c.fillStyle=['#770c06','#012639','#381022','#492011','#022726','#471101','#59102a','#051d43'][i];c.fillRect(0,0,w,h);
 c.shadowColor=col;c.shadowBlur=13;c.lineWidth=5;c.strokeStyle=col;c.strokeRect(6,6,w-12,h-12);c.strokeRect(14,14,w-28,h-28);
 let k=493/msg.length;for(let j=0;j<msg.length;j++){let a=msg[j],y=55+(j+.5)*k;text(c,a,64,y,min(k,113),col,900,90);text(c,a,64,y,min(k,113),'#fff1cc',500,79)}
 text(c,sub,64,h-55,26,col,800,97);
}));
const stores=[['GECE  BÜFESİ','#ffcc79'],['M A V İ   /   24','#6cefff'],['KARAKÖY','#f65635'],['VAPUR   İSKELESİ','#a8ffeb'],['AY  PLAK','#fea1ce'],['P A L A S','#ffda82'],['SÜMER  BANK','#a0cdff'],['KÖZ   LOKANTASI','#ff7919'],['İSOT','#ffc28e'],['KÖŞE  ECZANESİ','#ff3644'],['S T Ü D Y O   9','#e1c3ff'],['L O D O S','#5efbff'],['O T O P A R K   ↗','#9dbdff'],['DURU • OPTİK','#5cfff4'],['BİLET  GİŞESİ','#fc764c'],['KADIKÖY','#ffe7d6']];
stores.forEach(([s,col],i)=>ink('s'+i,1024+(i%2)*512,floor(i/2)*80,512,80,(c,w,h)=>{
 c.fillStyle='#081122';c.fillRect(0,0,w,h);c.fillStyle=col;c.globalAlpha=.15;c.fillRect(0,0,w,h);c.globalAlpha=1;c.fillRect(0,3,w,2);c.fillRect(0,h-6,w,2);c.shadowBlur=9;c.shadowColor=col;text(c,s,256,44,51,col,750,458)
}));
for(let j=0;j<4;j++)ink('ad'+j,(j%2)*1024,640+floor(j/2)*512,1024,512,(c,w,h)=>{
 let fg=['#46fff9','#ff6238','#ffc181','#ffc2f4'][j],bg=['#024369','#780e17','#361444','#470f52'][j],g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,bg);g.addColorStop(1,'#091124');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.save();c.translate(725,237);c.rotate(-.35);c.shadowColor=fg;c.shadowBlur=14;
 if(j%2===0){
 c.fillStyle=fg;c.beginPath();c.arc(0,0,192,0,tau);c.fill();c.shadowBlur=0;c.fillStyle=bg;c.beginPath();c.arc(-55,-39,169,0,tau);c.fill();
 for(let i=0;i<33;i++){c.strokeStyle=fg;c.lineWidth=i%4?2:6;c.beginPath();for(let x=-420;x<470;x+=4)c.lineTo(x,70+i*6+sin(x*.014+i*.05)*64+cos(x*.032-i*.05)*24);c.stroke()}
 }else{
 c.lineWidth=8;c.strokeStyle=fg;
 for(let i=0;i<26;i++){c.beginPath();c.ellipse(0,0,100+i*6,47+i*5,.082*i,0,tau);c.stroke()}
 }
 c.restore();c.textAlign='left';text(c,['YAKAMOZ','KIZIL','HİLÂL','YÖRÜNGE'][j],53,241,113,'#fff3df',900,477,'italic');
 text(c,['S E S   F E S T İ V A L İ','G E C E   K U L Ü B Ü','F İ L M   G Ü N L E R İ','S A N A T   M E R K E Z İ'][j],62,341,27,fg,700,410);
 text(c,'27   /   09     +     K Ö R F E Z',62,80,21,fg,650);c.fillStyle=fg;c.fillRect(58,286,415,5);c.fillRect(60,427,82,8);
 c.fillStyle='#0003';for(let y=0;y<512;y+=4)c.fillRect(0,y,1024,1)
});
['Boğaz Köprüsü','Rıhtım','Sahil Yolu','Avrasya','Körfez','Karaköy'].forEach((s,i)=>ink('dir'+i,(i%3)*512,1664+floor(i/3)*176,512,176,(c,w,h)=>{
 c.fillStyle=i%2?'#103679':'#005949';c.fillRect(0,0,w,h);c.strokeStyle='#e9fff9';c.lineWidth=6;c.strokeRect(7,7,w-14,h-14);text(c,s,215,96,56,'#f4ffeb',660,366);text(c,i%2?'↗':'↑',452,92,92,'#fff',550,80)
}));
ink('plate',1536,1664,512,118,(c,w,h)=>{
 c.fillStyle='#d7eaff';c.fillRect(0,0,w,h);c.fillStyle='#123e9d';c.fillRect(0,0,50,h);text(c,'TR',25,93,25,'#fff');text(c,'34 YGT 27',280,65,95,'#121523',650,425)
});
ink('logo',1536,1782,512,80,(c,w,h)=>{c.fillStyle='#040812';c.fillRect(0,0,w,h);text(c,'A   R   A   S',256,41,66,'#b2cddd',580,462,'italic')});
ink('check',1536,1862,512,154,(c,w,h)=>{c.fillStyle='#080e1f';c.fillRect(0,0,w,h);text(c,'K Ö R F E Z',256,83,74,'#efffff',930,392,'italic');for(let i=0;i<5;i++){c.fillStyle=i%2?'#ff4d28':'#ffb557';c.fillRect(5,i*32,25,30);c.fillRect(482,i*32,25,30)}});
const U={atlas:val(tex(sign)),windows:val(facade()),noiseMap:val(noiseTex()),wet:val(env.texture),clockT:val(0),lamp:val(new T.Vector4()),ride:val(vec()),motion:val(0),traffic:val(Array.from({length:10},()=>new T.Vector4())),lights:val(Array.from({length:12},()=>new T.Vector4())),lightCol:val(Array.from({length:12},()=>vec())),pixel:val(1),night:val(0)};
const path=new T.CatmullRomCurve3([[0,0],[0,-88],[26,-192],[38,-309],[-22,-436],[-19,-550],[82,-630],[248,-635],[418,-622],[549,-602],[651,-549],[658,-443],[582,-360],[457,-334],[413,-238],[489,-127],[542,-27],[463,110],[292,183],[134,177],[31,110]].map(([x,z])=>vec(x,0,z)),true,'centripetal');
path.arcLengthDivisions=4500;path.updateArcLengths();
const LEN=path.getLength(),N=round(LEN*2),D=LEN/N,table=[];
for(let i=0;i<N;i++){let p=path.getPointAt(i/N);table.push({x:p.x,z:p.z})}
for(let i=0;i<N;i++){let a=table[mod(i-1,N)],b=table[(i+1)%N],p=table[i];p.a=atan2(a.x-b.x,a.z-b.z)}
function road(s,l=0){let u=mod(s/D,N),i=floor(u),f=u-i,p=table[i],q=table[(i+1)%N],d=q.a-p.a,a=p.a+f*(abs(d)>pi?d-Math.sign(d)*tau:d);return {x:mix(p.x,q.x,f)+l*cos(a),z:mix(p.z,q.z,f)-l*sin(a),a,s}}
function at(p,x,y,z=0){return [p.x+x*cos(p.a)+z*sin(p.a),y,p.z+z*cos(p.a)-x*sin(p.a)]}
function bend(s,d){let a=road(s+d).a-road(s).a;return atan2(sin(a),cos(a))}
const sections=[0,.134,.252,.427,.545,.68,.825,.924,1].map(n=>n*LEN),region=s=>sections.findIndex(m=>m>mod(s,LEN))-1;
const areas=['RIHTIM','YOKUŞ','BOĞAZ KÖPRÜSÜ','TERSANE','AVRASYA TÜNELİ','SAHİL YOLU','PASAJ','KARAKÖY'];
const fogGL=`
uniform float clockT,night;
uniform sampler2D noiseMap;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 air(vec3 rd){
 float y=max(rd.y,0.);
 vec3 c=mix(vec3(.18,.316,.45),vec3(.032,.057,.142),smoothstep(-.1,.72,y));
 c+=vec3(.13,.042,.075)*pow(max(.0,dot(normalize(vec3(-.32,.11,-1.)),rd)),5.);
 return c*(1.-night*.8);
}
vec3 mist(vec3 c,vec3 p){
 vec3 d=p-cameraPosition;
 float dst=length(d);
 float f=exp(-dst*(.0068+night*.0045)-dst*dst*.000014);
 return mix(air(d/dst),c,f);
}
`;
function mat(v,f,params={}){return new T.ShaderMaterial({uniforms:U,vertexShader:v,fragmentShader:f,side:T.DoubleSide,...params})}
const skyMat=mat(`
varying vec3 dir;
void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,fogGL+`
varying vec3 dir;
void main(){
 vec3 d=normalize(dir); vec2 p=d.xz*.055/(max(d.y,0.)+.07);
 float n=texture2D(noiseMap,p*.12+clockT*.0008).r*.4+texture2D(noiseMap,p*.4).g*.2+texture2D(noiseMap,p*1.36).r*.07;
 gl_FragColor=vec4(air(d)+(n-.33)*.083*smoothstep(.08,.45,d.y),1.);
}`,{depthWrite:false});
const sky=new T.Mesh(new T.BoxGeometry(2,2,2),skyMat);sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);
const vert=`
attribute vec3 col;attribute float kind;
varying vec2 v;varying vec3 c,p,n,loc;varying float k;
void main(){
 v=uv;k=kind;c=col;loc=position;
 vec4 pos=modelMatrix*vec4(position,1.);
 p=pos.xyz;n=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*pos;
}`;
const vary=`varying vec2 v;varying vec3 c,p,n,loc;varying float k;`;
const common=`uniform sampler2D atlas,windows;
uniform vec4 lamp; uniform vec3 ride;
uniform float motion;`;
const worldMat=mat(vert,fogGL+vary+common+`
void main(){
 vec3 N=normalize(n),d=p-cameraPosition;float dist=length(d);
 float side=abs(dot(N,vec3(.48,.93,-.19)));
 vec3 color=c;
 if(k<.5){
 color*=.55+side*.57;
 color+=.014*texture2D(noiseMap,p.xy*.056+p.z*.034).r;
 }else if(k<1.5){
 vec3 w=texture2D(windows,v).rgb;
 color=(w*c+vec3(.016,.028,.038))*(.72+side*.38);
 color+=vec3(.035,.064,.099)*pow(1.-abs(dot(N,normalize(d))),3.);
 }else if(k<2.5){
 color*=1.0;
 }else if(k<3.5){color*=texture2D(atlas,v).rgb;}
 else if(k<4.5){
 vec3 r=reflect(normalize(d),N);color*=.7+abs(r.y)*.3;
 color+=vec3(.19,.25,.29)*pow(1.-abs(dot(N,normalize(d))),4.);
 }else if(k<5.5){
 vec3 w=texture2D(windows,v).rgb;
 color*=w*1.3+vec3(.24,.22,.21);
 color+=.038*vec3(.5,.75,1.)*sin(v.y*70.);
 }
 if((k<1.5 || k>3.5)&&dist<80.){
 vec2 r=p.xz-lamp.xy;
 float a=dot(lamp.zw,r),b=abs(dot(vec2(lamp.w,-lamp.z),r));
 color+=vec3(.31,.38,.39)*smoothstep(0.,3.,a)*(1.-smoothstep(5.,28.,a))*(1.-smoothstep(1.,3.5+max(a,0.)*.31,b))*(1.-smoothstep(1.,5.,p.y));
 }
 gl_FragColor=vec4(mist(max(color,0.),p),1.);
}`);
const autoMat=mat(vert,fogGL+vary+common+`
uniform vec4 lights[12];uniform vec3 lightCol[12];
vec3 envColor(vec3 r,vec3 pos,float rough){
 float y=r.y;
 vec2 dir=normalize(r.xz+.00001);
 float lane=atan(dir.x,dir.y)*.15915+.5;
 vec2 uv=vec2(lane*2.5+dot(pos.xz,vec2(.005,.002)),y*.52+pos.y*.012);
 vec3 windowsC=texture2D(windows,uv,rough).rgb;
 vec3 e=vec3(.035,.048,.075)+vec3(.1,.145,.22)*smoothstep(-.25,.68,y);
 e+=smoothstep(.35,.99,y)*vec3(.14,.22,.34);
 e+=windowsC*(1.-smoothstep(.37,.95,y))*.62*smoothstep(-.14,.15,y);
 e+=vec3(.1,.16,.22)*pow(max(0.,1.-abs(y-.08)),12.);
 e*=1.-night*.65;
 return e;
}
void main(){
 vec3 eye=normalize(cameraPosition-p),N=normalize(n);
 if(dot(N,eye)<0.) N=-N;
 vec3 color=c;
 if(k<1.5 || (k>3.5&&k<4.5)){
 bool glass=k>.5&&k<1.5;
 float flake=texture2D(noiseMap,loc.xz*1.53+loc.y*.67).g;
 vec2 bead=(loc.xz+loc.y*vec2(.78,1.21))*93.;
 vec2 cell=floor(bead),b=fract(bead)-.5;float h=hash(cell);
 float drop=(1.-smoothstep(.07,.21,length(b)))*step(.76,h);
 N=normalize(N+vec3(b.x,.02,b.y)*drop*2.);
 vec3 r=reflect(-eye,N);
 float fres=pow(1.-clamp(dot(N,eye),0.,1.),3.);
 vec3 en=envColor(r,p,glass?.4:1.15);
 vec3 shine=vec3(0.);
 for(int i=0;i<12;i++){
 vec3 l=lights[i].xyz-p;float dist=length(l);
 vec3 ld=l/max(dist,.01);
 float sharp=lights[i].w;
 float spec=max(0.,dot(normalize(vec3(r.x,r.y*sharp,r.z)),normalize(vec3(ld.x,ld.y*sharp,ld.z))));
 shine+=lightCol[i]*(pow(spec,99.)*.82+pow(spec,9.)*.19+max(dot(ld,N),0.)*.072)/(1.+dist*dist*.0055);
 }
 if(glass){
 color=c+(.38+.5*fres)*en+shine*.46;
 }else{
 color=c*(.27+.5*abs(N.y)+.16*max(0.,N.x))*(1.-.41*night)+en*(.19+fres*.68)+shine*(.43+fres*.56+c*.54);
 color+=.024*(flake-.5)+drop*.086;
 if(k>3.5)color=en*.95+shine+c*.28;
 }
 }else if(k>2.5&&k<3.5){color*=texture2D(atlas,v).rgb;}
 else if(k>4.5&&k<5.5){color*=.55+.4*abs(N.y);color+=vec3(.038,.05,.08)*pow(1.-abs(dot(eye,N)),2.);}
 else if(k>5.5&&k<6.5){vec2 g=v*vec2(70.,12.);g.x+=floor(mod(g.y,2.))*.5;color*=.3+smoothstep(.29,.43,length(fract(g)-.5));}
 gl_FragColor=vec4(mist(max(color,0.),p),1.);
}`);
const glowMat=mat(`
attribute vec3 col;attribute float kind;
varying vec2 v;varying vec3 c;varying float k;
void main(){
 vec4 wp=modelMatrix*vec4(position,1.);
 vec4 q=viewMatrix*wp;float d=length(q.xyz);
 k=kind;v=(uv-.5)*2.;
 if(k>0.){ q.xy+=v*kind*vec2(1.,normal.y);q.z+=min(.12,d*.04);}
 c=col*exp(-.011*d);
 gl_Position=projectionMatrix*q;
}`,`varying vec2 v;varying vec3 c;varying float k;
void main(){
 float r=length(v),a;
 if(k>0.){
 a=pow(max(0.,1.-r),3.)*.54+exp(-r*16.)*.55;
 }else{
 float y=v.y*.5+.5;a=pow(max(0.,1.-abs(v.x)),1.8)*pow(y,1.6)*smoothstep(.0,.08,1.-y);
 }
 gl_FragColor=vec4(c*a,1.);
}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true});
const groundMat=mat(vert,fogGL+vary+common+`
uniform mat4 projectionMatrix;uniform sampler2D wet;uniform vec4 traffic[10];
float stripe(float d,float w){float aa=max(.006,min(.12,fwidth(d)*.62));return 1.-smoothstep(w-aa,w+aa,abs(d));}
float wave(vec2 a,float ti){
 vec2 cell=floor(a);float ph=hash(cell);float t=fract(ph+ti);
 vec2 delta=fract(a)-.3-vec2(.4*ph,.4*hash(cell+9.));
 return sin((length(delta)-t*.33)*75.)*exp(-abs(length(delta)-t*.32)*34.)*(1.-t)*step(.57,ph);
}
void main(){
 vec2 uv=v;float x=abs(uv.x);float s=uv.y;
 vec3 E=cameraPosition-p;
 float dist=length(E);float farFade=1.-smoothstep(36.,110.,dist);
 vec2 q=p.xz;
 vec4 grain=texture2D(noiseMap,q*.41);
 vec3 grit=texture2D(noiseMap,uv*vec2(.135,.055)).rgb;
 vec3 cr=texture2D(noiseMap,uv*vec2(.034,.016)).rgb;
 float island=texture2D(noiseMap,q*.0025).r*.52+texture2D(noiseMap,q*.011).b*.28+cr.r*.15+grit.r*.05;
 float tire=1.-smoothstep(.11,.55,abs(mod(x-.26,1.92)-.96));
 float pool=smoothstep(.52,.63,island+.08*(1.-tire));
 float rough=clamp(.88-.63*pool+.6*(cr.g-.5)+.46*(grain.r-.5)-.14*tire,.056,1.);
 vec2 ndc=gl_FragCoord.xy;
 vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
 vec2 tc=clip.xy/clip.w*vec2(.5,-.5)+.5;
 float splash=(wave(q*1.27,clockT*1.61)+wave(q*2.35,clockT*2.08))*(1.-night)*farFade;
 vec2 bump=(grain.rg-.5)*.67+(grit.gr-.5)*.69+(cr.bg-.5)*.39+splash*.45;
 bump*=mix(.35,1.,farFade);
 tc+=bump*vec2(.021,.119)*(rough*.92+.08);
 float mip=rough*2.1;
 vec2 bl=vec2(.001,.038)*rough;
 vec3 refl=textureLod(wet,tc,mip).rgb*.38+(textureLod(wet,tc+bl,mip+.55).rgb+textureLod(wet,tc-bl,mip+.55).rgb)*.22+(textureLod(wet,tc+bl*2.3,mip+1.).rgb+textureLod(wet,tc-bl*2.3,mip+1.).rgb)*.09;
 float fres=pow(1.-abs(E.y)/dist,3.);
 float dash=1.-smoothstep(1.52,1.63,abs(mod(s+4.,9.)-4.5));
 float crosswalk=step(0.,k-.5)*(1.-smoothstep(2.25,2.35,abs(k-4.)));
 float line=max(stripe(x-4.18,.082)*dash,stripe(x-8.14,.11));
 line=max(line,stripe(x-8.44,.036));
 float yellow=stripe(abs(x-.15),.053);
 if(k>.01){
 line*=step(6.4,k);line=max(line,crosswalk*stripe(mod(x+.1,1.18)-.59,.36)*step(x,8.));
 line=max(line,stripe(k-7.3,.18)*step(x,8.1)*step(0.,uv.x));
 }
 float concrete=step(8.65,x);
 float wear=clamp(.65+grain.g*.53-grit.g*.32+.17*cr.b,0.,1.);
 vec3 base=vec3(.039,.05,.072)+vec3(.036,.04,.049)*concrete;
 vec3 paint=wear*(yellow*vec3(.72,.43,.082)+line*vec3(.54,.64,.71));
 float lampD=abs(mod(s+12.,24.)-12.);
 float light=exp(-.055*lampD*lampD-.13*pow(abs(x-6.),2.));
 base+=vec3(.14,.095,.055)*light;
 vec3 shine=vec3(0.);
 float shadow=1.;
 vec2 delta=p.xz-lamp.xy;
 float f=dot(lamp.zw,delta),b=dot(vec2(-lamp.w,lamp.z),delta);
 float beam=1.-smoothstep(.65+max(f,0.)*.14,1.7+max(f,0.)*.34,abs(abs(b)-.79));
 beam*=smoothstep(1.91,3.6,f)*(1.-smoothstep(9.,36.,f));
 vec3 lampC=vec3(.24,.37,.46)*beam;
 float under=length(vec2(max(0.,abs(b)-.83),max(0.,abs(f)-1.73)));
 shadow*=smoothstep(.0,.9,under)*.96+.04;
 float tail=exp(-abs(abs(b)-.76)*2.2)*smoothstep(1.6,2.45,-f)*exp(-abs(f+2.)*.44);
 shine+=vec3(1.,.026,.006)*tail*(.39+ride.y*.52);
 for(int i=0;i<10;i++){
 vec4 t=traffic[i];vec2 r=p.xz-t.xy;
 if(dot(r,r)>550.) continue;
 float z=dot(r,t.zw),a=abs(dot(r,vec2(t.w,-t.z)));
 float d=length(vec2(max(0.,a-.82),max(0.,abs(z)-1.6)));
 shadow*=smoothstep(0.,.9,d)*.97+.03;
 shine+=vec3(.52,.034,.012)*exp(-abs(a-.67)*2.1-abs(z+2.)*.42);
 lampC+=vec3(.25,.31,.36)*smoothstep(1.7,2.6,z)*(1.-smoothstep(4.,19.,z))*(1.-smoothstep(1.,2.6+.16*z,a));
 }
 base+=(.064*(grain.g-.5)+.056*(grit.r-.5)+.024*(cr.r-.5));
 base+=lampC*(.85+.62*(grain.r-.5));
 base+=paint*(.71+lampC*2.+.42*light);
 vec3 color=base*(1.-pool*.31)+shine*wear+refl*(.46+.49*fres-.44*rough)*(.72+.42*wear);
 color+=splash*vec3(.09,.119,.145);
 color*=shadow;
 gl_FragColor=vec4(mist(max(color,vec3(.002)),p),1.);
}`);
const defaultUV=[0,0,1,1],O={x:0,z:0,a:0};
class Geo{
 constructor(){this.p=[];this.n=[];this.c=[];this.k=[];this.u=[];this.idx=[];this.set(O)}
 set(p){this.o=p;this.ca=cos(p.a);this.sa=sin(p.a);return this}
 tr(a){return [a[0]*this.ca+a[2]*this.sa+this.o.x,a[1],a[2]*this.ca-a[0]*this.sa+this.o.z]}
 Q(a,b,d,e,col,k=0,uv=defaultUV,n=null){
 let i=this.p.length/3,fc=typeof col==='number'?rgb(col):col;
 if(!n){let no=unit(cross(sub(b,a),sub(e,a)));n=[no,no,no,no]}
 for(let j=0;j<4;j++){
 let p=[a,b,d,e][j],l=n[j];this.p.push(...this.tr(p));this.n.push(l[0]*this.ca+l[2]*this.sa,l[1],l[2]*this.ca-l[0]*this.sa);
 this.c.push(...fc);this.k.push(Array.isArray(k)?k[j]:k)
 }
 this.u.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);this.idx.push(i,i+1,i+2,i,i+2,i+3);return this
 }
 box(x,y,z,w,h,d,c,k=0){
 let l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,s=z-d*.5;
 let A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f],E=[l,b,s],F=[r,b,s],G=[r,t,s],H=[l,t,s];
 this.Q(A,B,C,D,c,k);this.Q(F,E,H,G,c,k);this.Q(E,A,D,H,c,k);this.Q(B,F,G,C,c,k);this.Q(D,C,G,H,c,k);this.Q(E,F,B,A,c,k);return this
 }
 face(x,y,z,w,h,a,c,k=0,uv=defaultUV){
 let d=cos(a)*w*.5,q=-sin(a)*w*.5,l=x-d,r=x+d,b=y-h*.5,t=y+h*.5;
 return this.Q([l,b,z-q],[r,b,z+q],[r,t,z+q],[l,t,z-q],c,k,uv)
 }
 line(a,b,r,c,k=0,n=5,r2=r){
 let d=unit(sub(b,a)),x=unit(cross(d,abs(d[1])>.95?[1,0,0]:[0,1,0])),y=cross(x,d),last=x;
 for(let i=1;i<=n;i++){
 let next=add(scale(x,cos(tau*i/n)),scale(y,sin(tau*i/n)));
 this.Q(add(a,scale(last,r)),add(a,scale(next,r)),add(b,scale(next,r2)),add(b,scale(last,r2)),c,k,defaultUV,[last,next,next,last]);last=next
 }return this
 }
 halo(x,y,z,r,color,h=1){
 let a=[x,y,z],n=[0,h,0];return this.Q(a,a,a,a,color,r,defaultUV,[n,n,n,n])
 }
 mesh(material,parent=scene){
 if(!this.p.length)return;
 const g=new T.BufferGeometry();
 for(let [attr,a,size] of [['position',this.p,3],['normal',this.n,3],['col',this.c,3],['kind',this.k,1],['uv',this.u,2]])g.setAttribute(attr,new T.Float32BufferAttribute(a,size));
 g.setIndex(this.idx);g.computeBoundingSphere();
 let m=new T.Mesh(g,material);parent.add(m);return m
 }
}
const lampList=[],lamps=(p,x,y,z,col,shape=1)=>lampList.push([...at(p,x,y,z),shape,col]);
const metal=0x38475b,coal=0x111928,blue=[.08,1.39,1.83],gold=[2.65,1.46,.62],red=[2.7,.113,.046],ice=[1.69,2.12,2.4];
function cityBlock(g,h,s,side,w,depth,height,offset,hero=-1,far=false){
 let p=road(s,side*(offset+depth/2));p.a+=side<0?pi*.5:-pi*.5;
 g.set(p);h.set(p);
 let z=depth*.5,X=w*.5,H=height,floorH=far?0:5.6;
 let tintC=pick([0x142237,0x18273b,0x262734,0x182535,0x231f30,0x192232]),wc=tint(pick([0xcfdeff,0xffdbd9,0xa1d9ff,0xe1fbff]),rand(.62,1.65));
 let u=rand(0,1),v=rand(0,1),uv=[u,v,u+w*.014,v+H*.0099],uv2=[u,v,u+depth*.014,v+H*.0099];
 g.face(0,H/2+floorH*.5,z,w,H-floorH,0,wc,1,uv);
 for(let e of [-1,1])g.face(e*X,H/2+floorH*.5,0,depth,H-floorH,e*pi*.5,wc,1,uv2);
 g.face(0,H/2+floorH*.5,-z,w,H-floorH,pi,wc,1,uv);
 g.box(0,H,0,w+.26,.68,depth+.26,tintC);
 let neon=pick([blue,red,gold,[1.33,.095,.4],[.43,.69,1.67]]);
 if(rand()<.65){
 g.box(0,H+1.65,0,w*.65,3.3,depth*.74,tintC);
 g.box(0,H+3.42,0,w*.65,.18,depth*.74,neon,2);
 if(rand()<.38){g.line([0,H,0],[0,H+11,0],.13,metal,0,4);g.box(0,H+11,0,.4,.35,.4,red,2);h.halo(0,H+11,0,2.3,[1,.06,.013])}
 }
 if(far){if(rand()<.43)g.box(X,H*.5,z,.2,H,.2,neon,2);return}
 let trim=rand()<.48;
 for(let i=-X;i<X+.1;i+=w/(trim?6:3))g.box(i,(H+floorH)*.5,z,.32,H-floorH,.4,tintC);
 for(let yy=floorH;yy<H;yy+=trim?9:4){
 g.box(0,yy,z,w+.25,.38,.8,tintC);
 if(!trim){for(let e of [-1,1])g.box(e*X,yy,0,.55,.31,depth,tintC)}
 }
 if(trim){g.box(X-.47,H*.5+3,z+.24,.09,H-6,.16,neon,2);g.box(X-.71,H*.5+3,z+.24,.04,H-6,.16,neon,2)}
 g.box(0,2.66,0,w,5.42,depth-.09,coal);
 let num=round(w/8);
 for(let j=0;j<num;j++){
 let wid=w/num,dx=-X+wid*(j+.5),sh=floor(rand(0,16));
 let lCol=tint(pick([0xff9859,0xffc680,0x55e9fc,0x88bdde,0xeb7853,0xfbe1b7]),rand(.66,1.43));
 g.face(dx,2.11,z,wid,3.86,0,lCol,5,[rand(),rand(),rand()+.19,rand()+.04]);
 g.face(dx,4.62,z+.43,wid-.12,1.18,0,[1.67,1.67,1.67],3,rects['s'+sh]);
 g.box(dx,5.43,z+.3,wid,.26,1,tintC);
 g.box(dx,3.83,z+.45,wid,.16,1.23,tintC);
 g.box(dx,3.68,z+.54,wid,.075,.07,tint(lCol,1.6),2);
 for(let t=-2;t<=2;t++)g.box(dx+t*wid*.25,2,z+.08,t===-2?.42:.091,3.75,.26,coal);
 g.box(dx,.53,z+.14,wid,.48,.42,metal);
 if(rand()<.49){
 let aw=pick([0x812322,0x106477,0x5d2548]);g.Q([dx-wid/2,3.09,z+1.7],[dx+wid/2,3.09,z+1.7],[dx+wid/2,3.88,z+.43],[dx-wid/2,3.88,z+.43],aw);g.box(dx,2.97,z+1.65,wid,.26,.1,aw)
 }
 if(j===0)lamps(p,dx,3,z,lCol,.35)
 }
 if(hero===-2|| (hero===-1&&rand()<.41)){
 let ad=hero===-2?0:floor(rand(0,4)),wid=min(18,w*.91),y=7+wid/4;
 g.box(0,y,z+.65,wid+.54,wid*.5+.57,.56,coal);g.face(0,y,z+1,wid,wid*.5,0,[1.53,1.56,1.64],3,rects['ad'+ad]);
 g.box(0,y-wid*.25-.24,z+1,wid,.11,.13,neon,2);h.halo(0,y,z+1.2,wid*.9,tint(neon,.16));
 lamps(p,0,y,z+1,tint(neon,1.2),.66)
 }
 if(hero>=0||rand()<.57){
 let sh=hero>=0?hero:floor(rand(0,8)),col=[[2.6,.23,.04],blue,[2.4,.2,.78],gold,[.15,1.9,1.3],red,[2.25,.16,.89],blue][sh],hh=s===24?9.25:hero>=0?14:rand(5.8,11.9),ww=hh*.2,dy=hh/2+rand(4.7,s===24?5.06:6.3),x0=side*(s===24?4.35:X-1.52);
 for(let e of [-1,1])g.box(x0,dy+e*hh*.38,z+1.8,.25,.31,4,metal);
 g.box(x0,dy,z+2.4,.68,hh+.32,ww+.14,coal);
 g.face(x0+side*.36,dy,z+2.4,ww,hh,side*pi*.5,[1.94,1.93,1.95],3,rects[sh]);
 g.box(x0,dy,z+2.52+ww/2,.45,hh,.12,col,2);
 h.halo(x0+side*.43,dy,z+2.4,ww*2,tint(col,.27),1.8);lamps(p,x0,dy-2,z+3,tint(col,1.26),.24);
 }
 if(rand()<.55){
 let dx=rand(-X+1,X-1);for(let i=0;i<3;i++){
 g.box(dx,7+i*3.2,z+.72,1.98,.93,.59,metal);g.face(dx,7+i*3.2,z+1.04,1.6,.58,0,coal);
 }}
}
function post(g,h,s,e,tunnel=false){
 let p=road(s);g.set(p);h.set(p);
 let x=9.29*e,col=tunnel?gold:e===1?[1.95,2.37,2.64]:[2.8,1.61,.68];
 if(!tunnel){
 g.line([x,0,0],[x,7.85,0],.122,metal,4,6,.077);g.line([x,7.8,0],[x-e*.76,8.59,0],.085,metal,4);g.line([x-e*.76,8.59,0],[x-e*3.31,8.79,0],.087,metal,4);
 g.box(x,1,0,.33,2,.33,coal);g.box(x,1.8,0,.36,.19,.36,0xe9ba54);
 }
 let y=tunnel?6.37:8.59; x=e*6.22;
 g.box(x,y+.1,0,1.67,.24,.54,metal);g.box(x,y-.06,0,1.34,.09,.42,tint(col,1.64),2);
 h.halo(x,y-.18,0,3.8,tint(col,.39));h.halo(x,y-.17,0,4.5,tint(col,.42),.12);
 h.Q([x-4,.05,0],[x+4,.05,0],[x+.81,y,0],[x-.81,y,0],tint(col,.061),-1);
 lamps(p,x,y,0,tint(col,1.16));
}
function crossing(g,h,s){
 let p=road(s);g.set(p);h.set(p);
 for(let e of [-1,1]){
 let x=e*9.6;
 g.line([x,0,0],[x,6.65,0],.1,metal,4);g.line([x,6.38,0],[x*.38,6.38,0],.093,metal,4);
 let q=x*.53;
 g.box(q,5.94,0,1.73,.58,.38,coal);
 for(let i=-1;i<=1;i++){let col=i===1?[.08,2.43,1.48]:[.17,.062,.04];g.line([q+i*.52,5.94,.17],[q+i*.52,5.94,.36],.206,coal,0,9);
 g.face(q+i*.52,5.94,.39,.31,.31,0,col,2);
 if(i===1)h.halo(q+i*.52,5.94,.42,1.8,tint(col,.65))}
 }
}
function arch(g,h,s,dir){
 g.set(road(s));h.set(road(s));
 for(let e of [-1,1]){
 for(let z of [-.4,.4])g.line([e*9.4,0,z],[e*9.4,7.6,z],.145,metal,4);
 g.box(0,6.9+e*.68,0,19,.155,.38,metal);
 }
 for(let j=-9;j<9;j++)g.line([j,6.9+(j%2===0?.64:-.64),.1],[j+1,6.9+(j%2===0?-.64:.64),.1],.048,metal,0,3);
 if(dir<0){
 g.box(0,7,.21,15,2.7,.55,coal);g.face(0,7,.52,8,2.53,0,[1.48,1.42,1.42],3,rects.check);
 for(let e of [-1,1])for(let i=0;i<3;i++)g.line([e*(4.6+i*.97),5.88,.57],[e*(5.35+i*.97),8.14,.57],.18,red,2);
 }else for(let i=0;i<2;i++){
 let x=-1.93+6.24*i;g.box(x,6.93,.17,6,2.13,.53,coal);g.face(x,6.93,.47,5.93,2.02,0,[1.21,1.43,1.4],3,rects['dir'+(dir+i)%6]);
 g.box(x,8.1,.77,1.23,.1,.17,ice,2);h.halo(x,8.1,.9,1.3,[.29,.51,.59])
 }
}
const chunkList=[],ground=new Geo(),dashLen=24,streetCross=[38,171,356,LEN*.49,LEN*.745,LEN*.88,LEN-108];
function createTown(){
 for(let i=0;i<N;i++){
 let s=i*D,a=road(s),b=road(s+D);
 let gap=t=>min(12,...streetCross.map(x=>abs(t-x)+4-4));
 let d=gap(s),e=gap(s+D);
 ground.Q(at(a,-9,.0),at(a,9,.0),at(b,9,.0),at(b,-9,.0),0,[d,d,e,e],[-9,s,9,s+D]);
 }
 let count=Math.ceil(LEN/96),chunk=LEN/count;
 for(let i=0;i<count;i++){
 let g=new Geo(),h=new Geo(),from=chunk*i,to=from+chunk;
 const each=(step,cb,offset=0)=>{for(let s=Math.ceil((from-offset)/step)*step+offset;s<to-.00001;s+=step)cb(s)};
 each(24,s=>{
 let id=region(s);
 if(id===4)return;
 if(!streetCross.some(x=>abs(x-s)<6)){post(g,h,s,1);post(g,h,s,-1)}
 if(id!==2 && !streetCross.some(x=>abs(s-x)<14)){
 for(let e of [-1,1]){
 let depth=rand(9,15),offset=rand(12.55,14.05),height=rand(18,61);
 let hero=-1;
 if(s===24){hero=e===1?0:1;height=e===1?54:72;offset=13.2}
 if(s===0&&e===-1)hero=-2;
 if(s===48&&e===1)hero=-2;
 if(s===72&&e===-1)hero=6;
 if(s===96&&e===1)hero=1;
 let width=23.7*clamp(1+bend(s-12,24)*e*.7,.51,1.17);
 if(id===5&&e===1&&s%96===0)continue;
 cityBlock(g,h,s,e,width,depth,height,offset,hero)
 }
 }
 });
 each(38,s=>{if(region(s)===2||region(s)===4)return;
 for(let e of [-1,1]){if(rand()<.24)continue;cityBlock(g,h,s,e,rand(19,36),25,rand(54,138),rand(33,71),-1,true)}},13);
 each(4,s=>{
 let reg=region(s),a=road(s),b=road(s+4.04),tunnel=reg===4,bridge=reg===2,inter=streetCross.some(x=>abs(x-s-2)<4);
 g.set(O);h.set(O);
 const wall=(x1,y1,x2,y2,c,k=0)=>g.Q(at(a,x1,y1),at(a,x2,y2),at(b,x2,y2),at(b,x1,y1),c,k);
 for(let e of [-1,1]){
 if(!inter){
 wall(e*8.68,-.01,e*8.68,.21,0x788590);
 wall(e*8.68,.21,e*9,.21,s%8?0x908a64:0x384250);
 wall(e*9,.21,e*19,.21,0x293344);
 }
 if(bridge){
 wall(e*9.6,0,e*9.6,1.12,metal);wall(e*9.6,1.13,e*9.6,1.21,e>0?blue:red,2);
 wall(e*9.61,1.24,e*9.61,1.5,coal);
 let v=at(a,e*9.6,.2);g.line(v,add(v,[0,1.32,0]),.08,metal);
 }else if(tunnel){
 wall(e*9.22,0,e*9.22,4.75,s%12?0x554439:0x493d3a);
 wall(e*9.22,4.75,e*6.72,7.21,0x372f2d);
 wall(e*6.72,7.21,0,7.21,0x1b171e);
 for(let y of [1,1.32,3.4])wall(e*9.16,y,e*9.16,y+.16,y<3?0xea5817:0x25202a,2);
 wall(e*3.5,7.15,e*3.83,7.15,s%16?gold:coal,2);
 g.line(at(a,e*9.12,.2),at(a,e*9.12,4.8),.08,coal);g.line(at(a,e*9.12,4.8),at(a,e*6.72,7.15),.08,coal);g.line(at(a,e*6.72,7.15),at(a,0,7.15),.08,coal);
 }else{
 if(!inter&&s%8===0){
 g.set(a);g.box(9.22*e,.68,0,.17,1.03,.17,metal);g.box(9.22*e,1.06,0,.184,.095,.184,gold,2);
 if(s%32===8){g.box(10.54*e,1.18,-2,1.1,1.94,.77,metal);g.face(10.54*e,1.25,-1.6,1,.79,0,[1.08,1.08,1.14],3,rects['ad'+floor(rand(0,4))])}
 g.set(O);
 }
 if(s%24===0){
 for(let w of [0,1])for(let j=0;j<4;j++){
 let wire=t=>at(road(s+t*24),e*(9.3+w*.25),7.62+w*.49-sin(pi*t)*.88);
 g.line(wire(j*.25),wire((j+1)*.25),.023,coal,0,3)
 }
 }
 }
 if(s%8===0&&bend(s-6,22)*e>.135){
 g.set(a);g.box(e*9.17,1.7,0,.96,1.14,.1,coal);
 for(let q of [-1,1])g.line([e*9.44,1.71+q*.42,.069],[e*8.93,1.71,.07],.091,[1.66,1.19,.19],2,4);g.set(O)
 }
 }
 if(tunnel&&s%12===0)for(let e of [-1,1])post(g,h,s,e,true);
 if(region(s-4)!==reg&&(tunnel||region(s-4)===4)){
 g.set(a);g.box(0,11,0,34,7.7,1.5,coal);g.box(0,7.35,0,19,.22,1.67,gold,2);
 for(let e of [-1,1])g.box(e*13.2,3.6,0,8,7.24,1.45,metal)
 }
 });
 for(let s of streetCross)if(s>=from&&s<to)crossing(g,h,s);
 for(let [s,id] of [[63,0],[sections[2]-25,2],[sections[3]+42,4],[sections[4]-20,2],[sections[6]+70,0],[LEN-14,-1]])if(s>=from&&s<to)arch(g,h,s,id);
 for(let k=0;k<2;k++){
 let span=(sections[3]-sections[2])/2,mid=sections[2]+span*(k+.5);if(mid<from||mid>=to)continue;
 let p=road(mid);g.set(p);h.set(p);
 for(let e of [-1,1]){
 g.line([e*11,-4,0],[e*6.2,43,0],1.46,0x496581,0,8,.92);
 g.line([e*10.2,0,1.09],[e*5.82,42.7,1.09],.174,e>0?blue:red,2);
 g.line([e*6.22,42,0],[e*6.22,46,0],.42,metal);
 h.halo(e*6.22,46,0,4,red);g.set(O);
 for(let j=-10;j<=10;j++){if(!j)continue;
 let start=at(p,e*(6.22+abs(j)*.067),42-abs(j)*.47);
 let end=at(road(mid+j*span*.048),e*10,1);
 g.line(start,end,.068,j%3===0?[.25,.76,1.34]:[.28,.41,.57],2,4)
 }
 g.set(p)
 }
 g.box(0,39.5,0,13.1,2,1.53,0x364b68);
 g.box(0,38.4,0,13.1,.11,1.65,ice,2);
 }
 let objs=[g.mesh(worldMat),h.mesh(glowMat)].filter(Boolean);
 chunkList.push({objs,s:(to+from)/2,mid:road((to+from)/2)})
 }
}
createTown();
const street=ground.mesh(groundMat);
const skyline=new Geo();
for(let i=0;i<60;i++){
 let s=rand(sections[2],sections[3]);cityBlock(skyline,new Geo(),s,pick([-1,1]),rand(10,40),20,rand(12,83),rand(124,218),-1,true)
}
skyline.mesh(worldMat);
// Parametric coupé
const player=new T.Group(),body=new T.Group(),wheels=[],rimParts=[],trim=0x0c1220,paintC=0x396992,glass=0x020812;
player.add(body);scene.add(player);
function surface(g,nu,nv,fn,col,kind=0){
 let a=[];
 for(let j=0;j<=nv;j++){
 let row=[],v=j/nv;
 for(let i=0;i<=nu;i++){
 let u=i/nu,du=.00045,dv=.00045;
 const p=fn(u,v),n=unit(cross(sub(fn(min(1,u+du),v),fn(max(0,u-du),v)),sub(fn(u,min(1,v+dv)),fn(u,max(0,v-dv)))));
 row.push([p,n]);if(i*j){let [A,B,C,D]=[a[i-1],a[i],row[i],row[i-1]];g.Q(A[0],B[0],C[0],D[0],col,kind,[(i-1)/nu,(j-1)/nv,u,v],[A[1],B[1],C[1],D[1]])}
 }
 a=row
 }
}
const stations=[
 [-2.25,.818,.56,.55],[-2.12,.949,.682,.66],[-1.9,.993,.767,.689],[-1.42,1.004,.874,.736],[-1.08,.962,.85,.788],[-.72,.938,.856,1.037],[-.26,.914,.853,1.285],[.12,.923,.858,1.335],[.55,.963,.887,1.328],[.89,1.002,.92,1.245],[1.37,1.065,.99,1.071],[1.7,1.055,.962,.971],[2,1.04,.925,.934],[2.15,.987,.91,.938]];
function loft(z,k){
 let i=0;while(i<stations.length-2&&stations[i+1][0]<z)i++;
 let a=stations[max(0,i-1)],b=stations[i],c=stations[i+1],d=stations[min(stations.length-1,i+2)],h=c[0]-b[0],t=sat((z-b[0])/h);
 return b[k]+(c[k]-b[k])*t*t*(3-2*t)+h*t*(1-t)*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0]))
}
function makeGT(){
 const g=new Geo(),fx=new Geo(),brake=new Geo(),wing=new Geo(),shell=new Geo();
 function roof(x,z){
 let y=loft(z,3),w=loft(z,1),shoulder=loft(z,2),diff=sat((y-shoulder)*2.6);
 return [x*w*(.811-.203*diff),y-x*x*(.019+.032*diff),z]
 }
 function belt(e,z){return [e*loft(z,1)*.867,loft(z,2)-.036,z]}
 for(let [a,b,c,k] of [[-2.25,-1.026,paintC,0],[-1.026,-.24,glass,1],[-.24,.663,paintC,0],[.663,1.639,glass,1],[1.639,2.15,paintC,0]]){
 let obj=b<=-1?shell:g;surface(obj,24,round((b-a)*29),(u,v)=>roof(u*2-1,mix(a,b,v)),c,k)
 }
 for(let e of [-1,1]){
 for(let [a,b,k] of [[-2.25,-.974,0],[-.974,.69,1],[.69,2.15,0]]){
 surface(b<=-.974?shell:g,8,round((b-a)*24),(u,v)=>{
 let z=mix(a,b,v),A=roof(e,z),B=belt(e,z);
 return [mix(A[0],B[0],u)+e*sin(pi*u)*.016,mix(A[1],B[1],u)+sin(pi*u)*.013,z]
 },k?glass:paintC,k)
 }
 for(let z of [-.94,.34,.689])g.line(belt(e,z),roof(e,z),z===.34?.029:.044,trim,5,7);
 for(let a=-1.02;a<1.61;a+=.04)g.line(roof(e,a),roof(e,a+.04),.012,trim,5,4);
 for(let i=-1;i<1;i+=.05)g.line(roof(i,1.633),roof(i+.05,1.633),.012,trim,5,4);
 let base=z=>{
 let d=min(abs(z-1.396),abs(z+1.38)),q=sat((.439-d)*35);
 return mix(.188,.351+sqrt(max(0,.425**2-d*d)),q)
 };
 function skin(u,v){
 let z=mix(-2.25,2.15,v),w=loft(z,1),y=loft(z,2),b=base(z);
 let angle=u*pi*.5,side=.867+.133*sin(min(1,u*2.3)*pi/2)-.035*u**4;
 return [e*w*side,mix(y-.036,b,.59*u+.41*(1-cos(angle)))+.051*sin(u*pi*3)*exp(-u*5),z]
 }
 surface(g,14,178,skin,paintC);
 for(let z of [-1.38,1.396]){
 for(let j=0;j<39;j++){
 let pt=(i,r=.422)=>{let a=mix(-.4,pi+.4,i/39),zz=z+r*cos(a);return [e*(loft(zz,1)*.976),.35+sin(a)*r,zz]};
 g.line(pt(j),pt(j+1),.018,0x070b10,5,4);
 g.Q(pt(j),pt(j+1),add(pt(j+1),[-e*.32,0,0]),add(pt(j),[-e*.32,0,0]),0x060810,5)
 }
 }
 g.box(e*.934,.177,.012,.099,.106,1.934,trim,5);
 g.line([e*.988,.208,-.947],[e*1.007,.193,.91],.019,paintC,4);
 g.line([e*.832,.846,-.606],[e*1.083,.936,-.665],.042,trim,5);
 g.box(e*1.139,.959,-.668,.264,.115,.161,paintC);g.box(e*1.14,.952,-.578,.212,.078,.011,metal,1);
 g.box(e*.955,.747,.351,.026,.047,.216,trim,5);
 for(let y of [.67,.71,.75])g.line([e*.987,y,-.954],[e*.979,y-.046,-.696],.016,trim,5);
 }
 for(let j=0;j<8;j++){let z=1.021+.072*j;for(let i=-10;i<10;i++){
 let pt=x=>add(roof(x/10,z),[0,.002,0]);g.line(pt(i),pt(i+1),.00185,0x3e4650,2,3)
 }}
 g.box(0,1.294,.771,.64,.035,.047,trim,5);brake.box(0,1.294,.8,.56,.019,.022,[3.6,.09,.02],2);
 // fascia, continuous lamp rails and diffuser
 const back=(x,y,d=0)=>[x,y,2.235-.085*(abs(x)/.99)**4+d];
 function strip(l,r,lo,hi,d1,d2,col,k=0,arc=0){
 surface(g,35,3,(u,v)=>{let x=mix(l,r,u);return back(x,mix(lo,hi,v)+arc*x*x,mix(d1,d2,v))},col,k)
 }
 strip(-.988,.988,.155,.942,-.136,-.087,trim,5);
 strip(-.992,.992,.854,.939,-.016,-.077,paintC,0,-.013);
 strip(-.996,.996,.681,.854,.002,.002,0x020309,1);
 strip(-1.013,1.013,.547,.687,.018,.009,paintC,0,.006);
 strip(-1.013,1.013,.43,.548,.026,.018,paintC);
 strip(-.985,.985,.295,.43,-.008,.026,paintC);
 strip(-.954,.954,.169,.304,-.018,-.009,0x0c121b,5);
 strip(-.959,.959,.834,.858,.022,.019,[2.95,.042,.01],2,-.01);
 strip(-.947,.947,.843,.851,.024,.024,[3.7,.43,.19],2,-.01);
 strip(-.944,.944,.796,.823,.018,.018,[1.04,.009,.005],2,-.01);
 strip(-.968,.968,.928,.951,-.054,-.042,trim,5,-.01);
 strip(-.967,.967,.943,.954,-.036,.013,paintC,0,-.01);
 g.face(0,.742,2.249,.482,.073,0,[1.13,1.2,1.25],3,rects.logo);
 g.box(0,.447,2.268,.641,.202,.052,trim,5);g.face(0,.445,2.297,.562,.134,0,[.97,.98,.95],3,rects.plate);
 g.box(0,.554,2.279,.53,.014,.029,0x192539,5);g.box(0,.543,2.288,.34,.007,.016,ice,2);
 for(let e of [-1,1]){
 for(let j=0;j<9;j++){
 let x=e*(.54+j*.047);
 let a=back(x-.016*e,.727+.012*j/9,.023),b=back(x+.021*e,.794,.023);g.line(a,b,.0135,[2.18,.034,.01],2,5);brake.line(add(a,[0,.001,.014]),add(b,[0,.001,.014]),.016,[4.15,.37,.082],2,6)
 }
 g.line(back(.945*e,.735,.016),back(.956*e,.833,.022),.018,red,2);
 g.line(back(.956*e,.832,.022),[e*1.03,.851,1.948],.018,[2.89,.034,.004],2);
 g.line([e*.62,.626,2.244],[e*.92,.612,2.209],.013,0x223450,5);
 let pt=(x,y)=>back(e*x,y,.037);
 g.Q(pt(.442,.38),pt(.905,.38),pt(.949,.525),pt(.388,.525),0x233040,6);
 for(let y of [.412,.464,.512])g.line(pt(.43,y),pt(.92,y),.009,trim,5);
 g.line(pt(.58,.343),pt(.885,.357),.012,[1.77,.06,.012],2,4);
 for(let j=0;j<2;j++){
 let x=e*(.665+j*.151);
 g.line([x,.229,2.133],[x,.229,2.288],.081,0x47516a,4,20,.077);
 g.line([x,.229,2.201],[x,.229,2.289],.067,0x02040a,5,20);
 g.face(x,.229,2.282,.107,.108,0,0x010208,5)
 }
 for(let i=0;i<3;i++)g.box(e*(.126+i*.179),.195,2.205,.026,.175,.222,trim,5);
 g.box(e*.994,.345,2.064,.084,.354,.207,paintC);
 g.box(e*.995,.183,2.035,.078,.082,.31,trim,5);
 fx.halo(.765*e,.805,2.305,.71,[1.29,.032,.009],.55);fx.halo(.76*e,.835,2.3,.97,[1.09,.013,.005],.069);
 fx.halo(.312*e,.847,2.31,.58,[.65,.008,.002],.18);
 }
 g.box(0,.367,-2.185,1.704,.393,.152,paintC);g.box(0,.28,-2.284,1.54,.201,.042,trim,6);
 for(let e of [-1,1]){
 g.line([e*.442,.533,-2.272],[e*.868,.61,-2.21],.047,ice,2);
 fx.halo(.748*e,.565,-2.29,1,[.69,.91,1.2],.43);
 fx.Q([e*1.68-3.04,.065,-16],[e*1.68+3.04,.065,-16],[e*.769+.31,.62,-2.29],[e*.769-.31,.62,-2.29],[.26,.42,.59],-1)
 }
 g.box(0,.225,0,1.69,.134,3.85,0x060a12,5);
 const main=g.mesh(autoMat,body),hood=shell.mesh(autoMat,body),tail=brake.mesh(autoMat,body),glows=fx.mesh(glowMat,body);
 const wheel=new Geo(),tire=0x09101b;
 function disk(x,r,c,k=5,seg=36){for(let i=0;i<seg;i++){
 let pt=(j,r)=>[x,.0+r*cos(j*tau/seg),r*sin(j*tau/seg)];
 wheel.Q(pt(i,.001),pt(i+1,.001),pt(i+1,r),pt(i,r),c,k)
 }}
 function circle(x,r,w,c,k){for(let i=0;i<36;i++){
 let pt=j=>[x,r*cos(j*tau/36),r*sin(j*tau/36)];
 wheel.line(pt(i),pt(i+1),w,c,k,4)
 }}
 wheel.line([-.147,0,0],[.111,0,0],.362,tire,5,44);
 wheel.line([.109,0,0],[.133,0,0],.362,tire,5,44,.324);disk(.133,.325,tire);disk(.135,.287,0x10151d);
 circle(.139,.276,.012,metal,4);disk(.14,.209,0x263446);disk(.151,.058,metal,4);
 for(let j=0;j<10;j++){
 let a=j*tau*.1;
 wheel.line([.167,.047*cos(a),.047*sin(a)],[.145,.271*cos(a+.18),.271*sin(a+.18)],.017,metal,4,5,.011)
 }
 for(let e of [-1,1])for(let z of [-1.38,1.396]){
 let pivot=new T.Group();player.add(pivot);pivot.position.set(e*(z>0?.902:.863),.363,z);
 let w=wheel.mesh(autoMat,pivot);w.scale.x=e;wheels.push({pivot,w,z,e})
 }
 return {main,hood,tail,glows}
}
const GT=makeGT();
// Road traffic
const fleet=[],models=[];
function carModel(type,color){
 let obj=new T.Group(),g=new Geo(),f=new Geo(),top=type===2?1.87:type===1?1.58:1.397,W=type===2?1:.913;
 let sl=type===2?1.97:1.84,back=type===2?1.85:type===1?1.53:1.03;
 let levels=[[.182,W*.91,-2,sl],[.38,W,-2.08,sl+.061],[.731,W,-2.027,sl+.044],[.924,W*.949,-1.29,sl],[.984,W*.932,-1.159,back+.383],[top-.084,W*.813,-.577,back],[top,W*.723,-.49,back-.128]];
 for(let i=1;i<levels.length;i++){
 let [b,w,l,r]=levels[i-1],[y,x,j,k]=levels[i],window=i===5;
 for(let e of [-1,1]){
 let c=window?glass:color,m=window?1:0;
 g.Q([e*w,b,l],[e*w,b,r],[e*x,y,k],[e*x,y,j],c,m);
 g.Q([-w,b,e===1?r:l],[w,b,e===1?r:l],[x,y,e===1?k:j],[-x,y,e===1?k:j],c,m);
 }
 }
 g.box(0,top-.04,(back-.61)/2,W*1.47,.08,back+.4,color);
 g.box(0,.236,0,W*1.72,.12,3.43,trim,5);g.box(0,.32,sl+.071,W*1.77,.138,.071,trim,5);
 g.box(0,.396,-2.079,1.46,.222,.076,trim,6);
 g.face(0,.48,sl+.084,.429,.102,0,[.9,.9,1.],3,rects.plate);
 g.face(0,.334,-2.122,.43,.102,pi,[.9,.9,1.1],3,rects.plate);
 for(let e of [-1,1]){
 g.line([e*W*.938,.911,.24],[e*W*.77,top,.24],.043,coal,5,4);
 g.box(e*W,1,-1.024,.207,.124,.119,color);
 for(let z of [-1.275,1.237]){
 g.line([e*.68,.33,z],[e*(W+.01),.33,z],.337,trim,5,13);
 for(let i=0;i<7;i++)g.line([e*(W+.03),.33,z],[e*(W+.03),.33+.239*cos(tau*i/7),z+.239*sin(tau*i/7)],.031,metal,4,3)
 }
 let x=e*W*.75;
 g.box(x,.689,sl+.057,.392,.158,.073,0x490814,5);
 g.box(x,.741,sl+.103,.376,.059,.017,[3.14,.056,.008],2);
 g.box(x,.658,sl+.103,.344,.031,.017,[1.92,.04,.008],2);
 g.box(x,.653,-2.063,.385,.112,.085,[2.81,3.11,3.68],2);
 f.halo(x,.718,sl+.145,1.16,[1.27,.041,.012],.73);f.halo(x,.715,sl+.143,1.7,[1.23,.053,.009],.087);
 f.halo(x,.653,-2.158,2.28,[.82,1.12,1.25]);f.halo(x,.661,-2.161,3.92,[.77,.93,1.2],.071);
 f.Q([x*2-2.5,.04,-12],[x*2+2.5,.04,-12],[x+.38,.68,-2.148],[x-.38,.68,-2.148],[.43,.59,.77],-1);
 }
 if(type===1){
 g.box(0,top+.089,0,.521,.182,.22,[1.31,.85,.226],2);g.box(0,.798,sl+.051,1.4,.052,.024,trim,5)
 }
 if(type===2)g.box(0,1.698,back+.12,.601,.037,.079,red,2);
 g.mesh(autoMat,obj);f.mesh(glowMat,obj);return obj
}
for(let [i,col] of [0x8f989c,0xf49917,0x465268,0x771319,0x233449,0x1c252c].entries())models.push(carModel(i<3?i:0,col));
function spawnCar(s,l,speed,m){
 let obj=models[m].clone();scene.add(obj);
 fleet.push({obj,start:s,s,l,speed,speed0:speed,d:0,hit:0})
}
spawnCar(29,6.02,12.7,1);spawnCar(58,2.34,17.8,4);spawnCar(24,-2.36,-15.8,0);spawnCar(52,-6.16,-17.8,2);spawnCar(79,-2.3,-13.4,1);
for(let lane=0;lane<4;lane++){
 let dir=lane<2?1:-1;
 for(let s=rand(112,166);s<LEN-62;s+=rand(110,211))spawnCar(s,(lane%2?6.12:2.21)*dir,dir*(lane%2?rand(10,14):rand(15,21)),floor(rand(0,models.length)))
}
const lanes=[2.21,6.12,-2.21,-6.12].map(l=>fleet.filter(c=>abs(c.l-l)<.45));
const close=[],distS=(a,b)=>mod(a-b+LEN/2,LEN)-LEN/2;
function trafficStep(dt,r){
 close.length=0;
 for(let lane of lanes){
 let dir=Math.sign(lane[0].speed0);
 for(let q of lane){
 let next=null,gap=24;
 for(let other of lane)if(q!==other){
 let d=dir*distS(other.s,q.s);if(d>0&&d<gap){gap=d;next=other}
 }
 if(next && gap<14)q.speed=dir*min(abs(q.speed),max(0,abs(next.speed)+(gap-9)*.89))
 }
 }
 for(let c of fleet){
 let dir=Math.sign(c.speed0);
 c.speed=ease(c.speed,c.speed0,dt*.8);
 c.s=mod(c.s+c.speed*dt,LEN);
 c.hit=max(0,c.hit-dt);c.d=distS(c.s,r);
 if(abs(c.d)<200)close.push(c);
 c.obj.visible=c.d>-29&&c.d<193;
 if(!c.obj.visible)continue;
 let p=road(c.s,c.l);c.x=p.x;c.z=p.z;c.a=p.a+(dir<0?pi:0);
 c.obj.position.set(p.x,0,p.z);c.obj.rotation.y=c.a
 }
 close.sort((a,b)=>abs(a.d)-abs(b.d));
 for(let i=0;i<10;i++){
 let t=U.traffic.value[i],c=close.filter(q=>q.obj.visible)[i];
 if(c)t.set(c.x,c.z,-sin(c.a),-cos(c.a));else t.set(1e3,1e3,0,1)
 }
}
// Moving rain and wheel spray
const rainCount=3200,rainData=new Float32Array(rainCount*6);
for(let i=0;i<rainCount;i++){let a=[rand(-23,23),rand(0,19),rand(-23,23)];rainData.set(a,i*6);rainData.set(a,i*6+3)}
const rainGeo=new T.BufferGeometry();rainGeo.setAttribute('position',new T.BufferAttribute(rainData,3));
const rainMat=mat(`
uniform float clockT,motion,night;
uniform vec4 lamp;
varying float strength;
void main(){
 vec3 q=position;
 float f=fract(q.x*21.782+q.z);
 vec3 span=vec3(46.,19.,46.);
 vec3 wp=mod(q+vec3(-1.95,-16.-6.*f,1.22)*clockT-cameraPosition+span*.5,span)-span*.5+cameraPosition;
 wp.y+=5.;
 vec3 r=wp-cameraPosition;
 float len=length(r);
 float tip=float(gl_VertexID%2);
 vec3 drift=vec3(-1.95,-16.-6.*f,1.22)-vec3(lamp.z,0.,lamp.w)*motion;
 vec4 eye=viewMatrix*vec4(wp+drift*(tip-.5)*(.011+.011*f),1.);
 gl_Position=projectionMatrix*eye;
 strength=(.022+.112*f*f)*(1.-smoothstep(14.,24.,len))*smoothstep(1.,4.,len)*smoothstep(.0,.1,wp.y)*(1.-night);
}`,`varying float strength;void main(){gl_FragColor=vec4(vec3(.61,.81,1.)*strength,1.);}`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false});
const rain=new T.LineSegments(rainGeo,rainMat);rain.frustumCulled=false;scene.add(rain);
let particle=new T.BufferGeometry(),prt=[];
for(let i=0;i<1140;i++)prt.push(rand(),rand(),rand());
particle.setAttribute('position',new T.Float32BufferAttribute(prt,3));
U.sources=val(Array.from({length:6},()=>new T.Vector4()));
const sprayMat=mat(`
uniform vec4 sources[6];uniform vec3 ride;uniform float clockT,pixel,night;varying vec4 shade;
void main(){
 int id=min(5,int(float(gl_VertexID)/190.));
 vec4 s=sources[id];
 float x=position.x,y=position.y,z=position.z,t=fract(y+clockT*(1.61+x*2.)),speed=min(1.,abs(s.w)*.041);
 float side=(x>.5?1.:-1.);
 vec2 dir=vec2(sin(s.z),cos(s.z))*sign(s.w);
 float distT=(1.41+abs(s.w)*.156*t);
 vec2 q=s.xy+dir*distT+vec2(dir.y,-dir.x)*side*(.82+t*(z*1.19+.15));
 vec4 eye=viewMatrix*vec4(q.x,.085+speed*t*(1.-t)*z*3.5,q.y,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp((.021+pow(x,5.)*.54)*pixel/max(.3,-eye.z),1.3,52.);
 shade=vec4(mix(vec3(.42,.54,.66),vec3(.941,.107,.025),.48*exp(-abs(distT-2.25)*.89)),(1.-t)*speed*(.18-.15*x)*(1.-night*.83));
}`,`varying vec4 shade;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(shade.rgb,shade.w*(1.-smoothstep(.03,.5,d)));}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
const spray=new T.Points(particle,sprayMat);spray.frustumCulled=false;scene.add(spray);
// Optics: low resolution light diffusion, lens streaks and wet glass
const fullV=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const passGeo=new T.PlaneGeometry(2,2);
const quad=new T.Mesh(passGeo);quad.frustumCulled=false;postScene.add(quad);
Object.assign(U,{src:val(frame.texture),blurAxis:val(new T.Vector2()),px:val(new T.Vector2()),rendered:val(frame.texture),fine:val(bloom1.texture),wide:val(bloom3.texture),cab:val(0),ratio:val(1)});
function pass(material,dest){
 quad.material=material;gfx.setRenderTarget(dest);gfx.render(postScene,flatCam)
}
const down=mat(fullV,`varying vec2 v;uniform sampler2D src;uniform vec2 px;
vec3 pickL(vec2 p){vec3 c=texture2D(src,p).rgb;float l=max(c.r,max(c.g,c.b));return c*smoothstep(.55,1.34,l);}
void main(){
 vec2 x=px*vec2(.92,.92),y=px*vec2(-.92,.92);
 gl_FragColor=vec4((pickL(v+x)+pickL(v-x)+pickL(v+y)+pickL(v-y))*.25,1.);
}`);
const blur=mat(fullV,`varying vec2 v;uniform sampler2D src;uniform vec2 blurAxis;
void main(){
 vec2 a=blurAxis*1.38,b=blurAxis*3.23,c=blurAxis*5.15;
 gl_FragColor=vec4(texture2D(src,v).rgb*.19+.243*(texture2D(src,v+a).rgb+texture2D(src,v-a).rgb)+.122*(texture2D(src,v+b).rgb+texture2D(src,v-b).rgb)+.04*(texture2D(src,v+c).rgb+texture2D(src,v-c).rgb),1.);
}`);
const finalMat=mat(fullV,fogGL+`
uniform sampler2D rendered,fine,wide;
uniform float cab,ratio,motion;
uniform vec2 px;varying vec2 v;
float lineDist(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length((p-a)-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
vec3 wiper(vec2 p,vec2 h,float a,float size){
 vec2 v0=p-h;
 float ang=atan(v0.y,v0.x);
 float r=length(v0)/size;
 float swept=smoothstep(.155,.179,r)*(1.-smoothstep(.911,.945,r))*smoothstep(.184,.2,ang)*(1.-smoothstep(2.53,2.55,ang));
 vec2 d=vec2(cos(a),sin(a))*size;
 float b=lineDist(p,h+d*.16,h+d*.94);
 float arm=lineDist(p,h,h+d*.49+vec2(0.,-.008));
 float edge=min(arm-.007,b-.011);
 float recent=abs(ang-a);
 float clear=swept*(.63+.36*exp(-recent*1.63));
 return vec3(clear,1.-smoothstep(-.001,.0012,edge),smoothstep(-.004,-.002,edge)*(1.-smoothstep(-.001,.0,edge))*.12);
}
vec3 drops(vec2 uv,float t,float freq,float amount){
 vec2 q=uv*freq;
 vec2 id=floor(q);
 float h=hash(id),j=hash(id+17.);
 vec2 x=fract(q)-vec2(.25+h*.5,.24+j*.52);
 float life=fract(h*99.+t*(.69+j*.39));
 x.y*=.75+h*.33;
 x.x+=.025*sin(x.y*25.+h*74.);
 float d=length(x);
 float r=(.05+.161*pow(j,3.))*smoothstep(.0,.18,life)*(1.-smoothstep(.71,1.,life));
 float mask=(1.-smoothstep(.75,1.,d/(.001+r)))*smoothstep(.0,.1,amount-h);
 return vec3(x/(r+.02)*mask,mask);
}
float luma(vec3 x){return dot(x,vec3(.29,.58,.13));}
vec3 aa(vec2 uv){
 vec3 C=texture2D(rendered,uv).rgb;
 vec3 L=texture2D(rendered,uv-vec2(px.x,0.)).rgb,R=texture2D(rendered,uv+vec2(px.x,0.)).rgb;
 vec3 T=texture2D(rendered,uv+vec2(0.,px.y)).rgb,B=texture2D(rendered,uv-vec2(0.,px.y)).rgb;
 vec2 slope=vec2(luma(T-B),luma(L-R));
 float edge=max(abs(slope.x),abs(slope.y));
 vec2 off=px*(slope/(edge+.001))*.55;
 vec3 along=.5*(texture2D(rendered,uv-off).rgb+texture2D(rendered,uv+off).rgb);
 return mix(C,along,smoothstep(.08,.4,edge)*.73);
}
void main(){
 vec2 q=v-.5;
 vec2 uv=v;
 vec2 p=q*vec2(ratio,1.)+vec2(0.,.5);
 vec3 drop=vec3(0.),wipe=vec3(0.);
 if(cab>.5){
 float a=.197+2.351*pow(max(.0,.5-.5*cos(clockT*5.3)),1.29);
 vec3 l=wiper(p,vec2(-.46,.176),a,.848),r=wiper(p,vec2(.206,.16),a,.81);
 wipe=max(l,r);
 float amount=(1.-wipe.x)*(.95-night*.77);
 drop=drops(p,clockT,19.,amount)+drops(p+1.,clockT,41.,amount*.9)+drops(p*.97,clockT*.95,83.,amount*.81);
 float speed=max(.0,abs(motion)-5.);
 drop+=drops(p-vec2(p.x*.034,.012)*clockT*.69,clockT,11.,amount*.48);
 uv+=drop.xy*vec2(.024,.048);
 }else{
 float amount=smoothstep(.29,.71,length(q*vec2(1.,.89)))*.51*(1.-night);
 if(amount>.02){drop=drops(p,clockT*.35,18.,amount)+drops(p+.7,clockT*.34,39.,amount*.8);uv+=drop.xy*vec2(.009,.016);}
 }
 vec2 ca=q*dot(q,q)*.0034;
 vec3 color=aa(uv);
 color.rb=mix(color.rb,vec2(texture2D(rendered,uv+ca).r,texture2D(rendered,uv-ca).b),smoothstep(.0,.29,dot(q,q))*.51);
 vec3 glow=texture2D(fine,uv).rgb*.35+texture2D(wide,uv).rgb*.51;
 if(abs(motion)>19.){
 vec2 vel=q*dot(q,q)*min(.10,(abs(motion)-19.)*.0025);
 vec3 trail=vec3(0.);
 for(int i=1;i<=5;i++)trail+=texture2D(rendered,uv-vel*(float(i)*.2)).rgb;
 color=mix(color,trail*.2,smoothstep(.13,.44,dot(q,q))*.71);
 }
 color+=glow;
 color*=1.+drop.y*.81;
 color+=vec3(.5,.72,.96)*pow(max(.0,dot(drop.xy,vec2(-.65,.75))),4.);
 if(cab>.5){color=color*vec3(.936,.962,.985)+vec3(.0045,.011,.015);color=mix(color,vec3(.012,.02,.03)+wipe.z,wipe.y);}
 color=max(vec3(0.),color-.013);
 color=mix(vec3(luma(color)),color,1.13);
 color=clamp(color,0.,10.);
 color=color*(1.105+.25*color)/(1.+.25*color+.29*color*color);
 color=mix(color,vec3(1.),smoothstep(.88,1.1,color)*.19);
 color*=1.04-.46*dot(q,q);
 color+=.026*(hash(gl_FragCoord.xy+floor(clockT*29.))-.5);
 gl_FragColor=vec4(color,1.);
}`);
function optics(){
 U.src.value=frame.texture;pass(down,bloom0);
 function diffuse(source,dest,x,y){
 U.src.value=source.texture;U.blurAxis.value.set(x/dest.width,y/dest.height);pass(blur,dest)
 }
 diffuse(bloom0,bloom1,1,.05);diffuse(bloom1,bloom0,.05,.82);
 diffuse(bloom0,bloom2,1.29,0);diffuse(bloom2,bloom3,0,1.14);
 U.fine.value=bloom0.texture;pass(finalMat,null)
}
const cockpit=paint(2,2),glassDash=cockpit.canvas;
glassDash.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:none;pointer-events:none';canvas.after(glassDash);
function drawCab(speed,rpm,gear,steer){
 let c=cockpit,w=c.canvas.width,h=c.canvas.height;
 c.clearRect(0,0,w,h);c.save();c.translate(w/2,h);c.scale(h/900,h/900);
 const W=450*w/h;
 const grad=(a,b,x,y,colors)=>{let g=c.createLinearGradient(a,b,x,y);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
 const shape=(color,...points)=>{c.beginPath();for(let p of points){if(p.length>2)c.bezierCurveTo(...p);else c.lineTo(...p)}c.closePath();c.fillStyle=color;c.fill()};
 const path2=(color,width,...points)=>{c.lineWidth=width;c.strokeStyle=color;c.beginPath();for(let p of points){if(p.length>2)c.bezierCurveTo(...p);else c.lineTo(...p)}c.stroke()};
 const arc=(x,y,r,a,b,col,line)=>{c.beginPath();c.strokeStyle=col;c.lineWidth=line;c.arc(x,y,r,a,b);c.stroke()};
 for(let e of [-1,1]){
 c.save();c.scale(e,1);
 shape(grad(W-140,-790,W,-510,['#050913','#213048','#060911']),[W-226,-900],[W,-900],[W,-226],[W-18,-266],[W-25,-591,W-132,-805,W-226,-900]);
 path2('#334355',3,[W-222,-900],[W-132,-805,W-25,-591,W-18,-266]);c.restore()
 }
 shape('#070911',[-W,-900],[W,-900],[W,-849],[0,-886],[-W,-849]);
 shape(grad(0,-292,0,-38,['#43546b','#111d2c','#080d14','#02040a']),[-W,0],[-W,-203],[-W*.67,-248,-354,-231,-242,-226],[-182,-268,182,-268,242,-226],[386,-237,W*.72,-247,W,-196],[W,0]);
 for(let s of [-1,1]){c.save();c.scale(s,1);
 path2('#41586b',4,[236,-161],[398,-186,W*.75,-168,W,-115]);
 path2('#1dc7cc',2,[236,-166],[398,-191,W*.75,-173,W,-120]);
 for(let k=0;k<6;k++)path2(k%2?'#213348':'#060911',4,[264,-135+k*6],[400,-153+k*6,W*.7,-143+k*6,W,-91+k*6]);
 c.restore()}
 shape(grad(0,-287,0,-165,['#405471','#0c1320','#05080f']),[-291,-159],[-215,-320,215,-320,291,-159],[201,0],[-201,0]);
 shape('#050811',[-226,-169],[-144,-263,144,-263,226,-169],[181,-42],[-181,-42]);
 for(let i=-1;i<=1;i++){
 let x=i*127,y=-141,r=i?51:76;
 arc(x,y,r,pi*.75,pi*2.25,'#253649',3.2);
 arc(x,y,r,pi*.75,pi*(.75+(i===0?rpm:i<0?.68:.4)*1.5),i>0?'#fe5034':'#70e6fc',3);
 for(let j=0;j<=36;j++){let a=pi*(.75+1.5*j/36);path2(j>30?'#f44726':'#a5bdd2',j%4===0?2:1,[x+(r-3)*cos(a),y+(r-3)*sin(a)],[x+(r-(j%4?6:11))*cos(a),y+(r-(j%4?6:11))*sin(a)])}
 }
 c.textAlign='center';c.textBaseline='middle';text(c,String(speed),0,-153,52,'#e5faff',600,110,'italic');text(c,'KM/H',0,-120,12,'#b9ccdf');text(c,gear,0,-96,20,'#ff6442');
 text(c,'03:17',-126,-146,19,'#deedff',500);text(c,'12°C',-126,-124,13,'#93abc5');text(c,'ARAS',126,-146,16,'#ddecff',900,68,'italic');text(c,'GT',127,-124,12,'#ff5635');
 c.translate(0,-17);c.rotate(steer*.89);c.lineCap='round';
 arc(0,0,263,0,tau,'#01040b',52);arc(0,0,264,0,tau,grad(-244,-265,184,-188,['#18283d','#090e18','#253447','#0a101e']),43);
 arc(0,0,280,pi,2*pi,'#414e60',2);arc(0,0,246,pi,2*pi,'#3a2631',2);
 arc(0,0,263,1.485*pi,1.515*pi,'#fb5836',44);
 for(let e of [-1,1]){c.save();c.scale(e,1);shape('#141e29',[44,-30],[244,-75],[267,-28],[70,82]);path2('#566277',3,[44,-30],[244,-75]);c.restore()}
 arc(0,0,78,0,tau,'#080e18',42);arc(0,0,91,0,tau,'#414a54',2);
 c.fillStyle='#080e18';c.beginPath();c.arc(0,0,67,0,tau);c.fill();
 text(c,'A R A S',0,-21,18,'#9ba6b8',700,112,'italic');c.restore()
}
// Synthesized drivetrain, rain, air loss and impacts
let ac,master,engine,filter,osc=[],roadNoise,rainSound,brakes,noiseBuffer,muted=false,paused=false;
function initSound(){
 if(ac){if(!document.hidden&&!paused&&!muted&&ac.state==='suspended')ac.resume().catch(()=>{});return}
 const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
 try{
 ac=new Ctx();master=ac.createGain();master.gain.value=muted?0:.45;master.connect(ac.destination);
 engine=ac.createGain();engine.gain.value=.08;filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=.86;filter.frequency.value=260;engine.connect(filter);filter.connect(master);
 for(let [ratio,level,type] of [[.5,.56,'sine'],[1,.52,'sawtooth'],[1.008,.41,'triangle'],[1.5,.18,'sawtooth'],[2,.32,'triangle'],[3,.16,'sine'],[4.01,.09,'triangle']]){
 let o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=46*ratio;g.gain.value=level;o.connect(g);g.connect(engine);o.start();osc.push([o,ratio])
 }
 noiseBuffer=ac.createBuffer(2,ac.sampleRate*3,ac.sampleRate);
 for(let j=0;j<2;j++){let a=noiseBuffer.getChannelData(j);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 function noise(freq,q,v){
 let g=ac.createGain(),b=ac.createBufferSource(),f=ac.createBiquadFilter();b.buffer=noiseBuffer;b.loop=true;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.value=v;b.connect(f);f.connect(g);g.connect(master);b.start();return g
 }
 roadNoise=noise(431,.83,.018);rainSound=noise(3150,.57,.078);brakes=noise(1350,2,0);
 ac.resume().catch(()=>{});
 }catch(e){ac=null}
}
function soundRun(){
 if(!ac)return;
 if(paused||muted||document.hidden){if(ac.state==='running')ac.suspend().catch(()=>{})}
 else ac.resume().catch(()=>{})
}
function impact(v){
 if(!ac||muted)return;
 let b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;b.buffer=noiseBuffer;f.type='lowpass';f.frequency.value=418;g.gain.setValueAtTime(.53+v*.37,t);g.gain.exponentialRampToValueAtTime(.0001,t+.41);b.connect(f);f.connect(g);g.connect(master);b.start();b.stop(t+.42)
}
let camMode=0;
function soundStep(v,rpm,pedal,sliding){
 if(!ac||ac.state!=='running'||muted)return;
 let t=ac.currentTime;
 for(let [o,m] of osc)o.frequency.setTargetAtTime((27+rpm*211)*m,t,.053);
 filter.frequency.setTargetAtTime(147+rpm*550+pedal*282,t,.05);
 engine.gain.setTargetAtTime(.092+.17*pedal+.048*rpm,t,.08);
 roadNoise.gain.setTargetAtTime(.025+.37*v,t,.13);
 rainSound.gain.setTargetAtTime((1.-U.night.value*.94)*((camMode===1?.044:.078)+v*.055),t,.14);
 brakes.gain.setTargetAtTime(sliding*.22,t,.048)
}
// Arc length integration, lateral tyre grip, suspension and lap timing
let car={},lap=1,lapTime=0,bestTime=0,started=false,toastTime=0,time=0,flashes=0,gear='N',rpm=.1,area=0,lapPenalty=0;
const recordKey='korfez.gt.lap2';try{bestTime=+localStorage.getItem(recordKey)||0}catch{}
const keys=new Set(),key=(...codes)=>codes.some(k=>keys.has(k)),pad=n=>String(n).padStart(2,'0');
const displayTime=t=>pad(floor(t/60))+':'+pad(floor(t%60))+'.'+pad(floor(t*100)%100);
function notify(html,t=2){$('toast').innerHTML=html;$('toast').classList.add('on');toastTime=t}
function restart(){
 car={s:0,x:2.43,v:0,vx:0,heading:0,steer:0,roll:0,pitch:0,heave:0,bump:0,gas:0,brake:0,spin:0,sliding:0,hold:0,safe:0,camX:2.43,camSide:-1.26,camTurn:0,camV:0};
 started=false;lapTime=lapPenalty=0;lap=1;area=0;flashes=0;rpm=.1;gear='N';
 for(let q of fleet){q.s=q.start;q.speed=q.speed0;q.hit=0;q.block=false}
 trafficStep(0,0);toastTime=0;$('toast').classList.remove('on');$('keys').style.opacity=1;
 if(paused)pause(false)
}
function finish(){
 const record=bestTime===0||lapTime<bestTime;
 if(record){
 bestTime=lapTime;try{localStorage.setItem(recordKey,String(bestTime))}catch{}
 }
 notify((record?'Yeni rekor':'Tur '+pad(lap))+' &nbsp; <b>'+displayTime(lapTime)+'</b>',4.2);
 lap++;lapTime=lapPenalty=0;car.s-=LEN
}
function collision(force,penalty,msg){
 let c=car;
 if(c.safe>0)return;
 c.safe=.88;flashes=.22+force*.29;c.bump=force;
 impact(force);lapPenalty+=penalty;lapTime+=penalty;
 notify(msg+' &nbsp; +'+penalty+' sn',1.27)
}
function step(dt){
 const c=car,up=key('KeyW','ArrowUp'),down=key('KeyS','ArrowDown'),steer=(key('KeyD','ArrowRight')?1:0)-(key('KeyA','ArrowLeft')?1:0),hand=key('Space');
 if(up||down)started=true;
 if(started)lapTime+=dt;
 c.safe=max(0,c.safe-dt);c.bump*=exp(-7*dt);flashes*=exp(-5*dt);
 if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').classList.remove('on')}
 let v=abs(c.v),old=c.v;
 c.steer=ease(c.steer,steer,dt*(steer===0?11.3:7.7));
 c.gas=ease(c.gas,up&&!down&&!hand?1:0,dt*12);
 c.brake=ease(c.brake,(down&&c.v>0||hand)?1:0,dt*21);
 let acc=0;
 if(up&&!down)acc=c.v<0?11:(7.55-.058*v)*c.gas;
 if(down){
 if(c.v>.05){acc=-11.7;c.hold=0}
 else {c.hold+=dt;acc=c.hold>.37?-4.1:0}
 }else c.hold=0;
 if(hand)acc=-Math.sign(c.v)*9.45;
 c.v+=acc*dt;
 if(old*c.v<0&&(hand||down&&old>0||up&&old<0))c.v=0;
 let resist=(.27+v*v*.00104+(!up&&!down?1.04:0)+abs(c.steer)*v*.023)*dt;
 c.v=clamp(Math.sign(c.v)*max(0,abs(c.v)-resist),-9,63);
 v=abs(c.v);
 let cur=bend(c.s-2.5,5)/5;
 let load=c.v*c.v*cur;
 let drift=Math.sign(load)*max(0,abs(load)-7.8);
 let goal=clamp(c.v*.349,-5.4,8.8)*c.steer+load*.028+drift*.179;
 if(hand)goal*=1.25;
 let lateral=clamp((goal-c.vx)*(hand?2.12:5.75),-14.8,14.8);
 c.vx+=lateral*dt;if(v<3)c.vx*=exp(-dt*(3-v)*3.7);
 c.sliding=sat((abs(lateral)+abs(load)*.31-9)/15+Number(hand)*.64)*sat(v/8);
 c.heading=ease(c.heading,(c.v<0?-1:1)*atan2(c.vx,v+3.4)*.88+c.steer*min(.117,v*.009)+Number(hand)*c.steer*sat(v*.14)*.19,dt*7.6);
 c.x+=c.vx*dt;c.s+=c.v*dt*max(.77,cos(c.heading))/clamp(1+cur*c.x,.76,1.25);
 if(c.s<-15){c.v=max(0,c.v);c.s=-15}
 if(abs(c.x)>7.48){
 c.x=Math.sign(c.x)*7.48;
 if(abs(c.vx)>1.4&&c.safe<=0){collision(.55,1,'Bariyer');c.v*=.73}
 c.vx=-Math.sign(c.x)*max(1.8,abs(c.vx)*.51);c.v*=exp(-dt*.8)
 }
 c.spin=mod(c.spin-c.v*dt/.362,tau);
 c.pitch=ease(c.pitch,clamp((c.v-old)/dt*.0039,-.045,.034),dt*6.76);
 c.roll=ease(c.roll,clamp((lateral-load)*.004,-.062,.062),dt*7);
 c.heave=(sin(c.s*1.17)*.0031+sin(c.s*.392)*.0072+sin(c.s*2.865)*.0017)*min(1,v*.1);
 let limits=[0,14.5,25.4,36.2,47.6,56,64],gi=1;while(gi<6&&v>limits[gi])gi++;
 gear=c.v<-.01?'R':v<.12&&!up?'N':String(gi);
 rpm=ease(rpm,(gi===1?.11:.62)+(gi===1?.87:.36)*(v-limits[gi-1])/(limits[gi]-limits[gi-1])+.01*sin(time*26),dt*16);
 if(c.s>=LEN)finish();
 area=region(max(0,c.s));
 trafficStep(started?dt:0,c.s);
 for(let q of close){
 let dx=c.x-q.l;
 if(q.block){
 if(abs(q.d)>8.4||abs(dx)>1.92){q.block=false}
 else if(q.d>0&&q.d<4.38&&abs(dx)<1.79){
 c.s-=4.38-q.d;c.v=min(c.v,q.speed);continue
 }
 }
 if(abs(q.d)>4.17||abs(dx)>1.84||q.hit>0||c.safe>0||!started)continue;
 if(q.d<0&&q.speed>0&&q.speed>c.v){
 q.speed=max(0,c.v*.75);q.s=c.s-4.36;continue
 }
 collision(sat(.23+abs(c.v-q.speed)*.017),2,'Çarpışma');
 q.hit=1.15;
 if(abs(dx)>1.19){c.v*=.78;c.vx=Math.sign(dx)*4;c.x=q.l+Math.sign(dx)*1.91}
 else if(q.speed>0&&q.d>=0){q.block=true;c.s-=4.43-q.d;c.v=min(c.v*.72,q.speed*.91);q.speed+=1.46}
 else{c.v*=.33;c.vx=(dx>=0?1:-1)*4.55}
 }
 c.camX=ease(c.camX,c.x,dt*6.3);c.camSide=ease(c.camSide,-1.26*(1-sat(v/13))-.16*c.steer,dt*2.8);
 c.camTurn=ease(c.camTurn,c.heading,dt*4.7);c.camV=ease(c.camV,v,dt*3.8);
}
function updateCamera(){
 const c=car,v=c.camV,pt=road(c.s,c.x),pose={...pt,a:pt.a-c.heading},shake=c.bump*.052*sin(time*83);
 player.position.set(pt.x,0,pt.z);player.rotation.y=pose.a;
 body.position.y=c.heave+shake;body.rotation.x=c.pitch;body.rotation.z=c.roll;
 GT.tail.visible=c.brake>.28;
 for(let {w,pivot,z} of wheels){pivot.rotation.y=z<0?-c.steer*.269:0;w.rotation.x=c.spin}
 let pos,focus,roll=0,fov=0;
 if(camMode===1){
 pos=at(pose,-.321,1.166+c.heave+shake,.003);
 focus=at(pose,-.32+sin(c.heading)*-4, .845,-21);
 fov=65+sat(v/55)*5;roll=c.roll*.6+shake*.42;
 }else{
 let hi=camMode===2;
 let back=hi?8.7:6.31+v*.009,up=hi?3.94:1.992+.29*sat(v*.034);
 let base=road(c.s,c.camX),cp={...base,a:pt.a-c.camTurn*.62};
 pos=at(cp,c.camSide*(hi?.25:1),up+c.heave*.54+shake,back);
 let offset=c.camSide*(hi?.25:1);
 focus=at(cp,(c.x-c.camX)*.66-offset*(hi?.56:1.53)+c.heading*2+sin(-bend(c.s,12))*1.36,hi?1.12:1.221+c.pitch*.75,-(hi?15:10.5));
 fov=(hi?57:53.4)+sat(v/57)*6.6;roll=c.roll*.18+shake*.27;
 }
 cam.position.fromArray(pos);cam.up.set(0,1,0);cam.lookAt(...focus);cam.rotateZ(roll);
 cam.fov=max(fov,2*180/pi*Math.atan(.587/cam.aspect));cam.updateProjectionMatrix();
 let d=vec(),up=vec(0,1,0).applyQuaternion(cam.quaternion);cam.getWorldDirection(d);
 mirror.fov=cam.fov;mirror.aspect=cam.aspect;mirror.updateProjectionMatrix();mirror.position.set(pos[0],-pos[1],pos[2]);
 mirror.up.set(-up.x,up.y,-up.z);mirror.lookAt(pos[0]+d.x,-pos[1]-d.y,pos[2]+d.z);
 U.cab.value=camMode===1?1:0;
 U.motion.value=c.v;U.ride.value.set(c.s,c.brake,c.x);U.lamp.value.set(pt.x,pt.z,-sin(pose.a),-cos(pose.a));
 let tunnel=sat((c.s-sections[4]+4)/10)*sat((sections[5]-c.s+4)/10);
 U.night.value=tunnel;
 U.sources.value[0].set(pt.x,pt.z,pose.a,c.v);
 let visible=close.filter(o=>o.obj.visible);
 for(let i=1;i<6;i++){
 let t=visible[i-1];if(t)U.sources.value[i].set(t.x,t.z,t.a,abs(t.speed));else U.sources.value[i].set(0,-1200,0,0)
 }
 for(let q of chunkList){
 let d=distS(q.s,c.s);
 let show=d>=-113&&d<368||hypot(q.mid.x-pt.x,q.mid.z-pt.z)<185;
 for(let o of q.objs)o.visible=show
 }
 const bright=[];
 for(let l of lampList){let dst=(pt.x-l[0])**2+(pt.z-l[2])**2;if(dst<65*65)bright.push([dst,l])}
 bright.sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<12;i++){
 let l=bright[i]?.[1];
 if(l){U.lights.value[i].set(...l.slice(0,4));U.lightCol.value[i].fromArray(l[4]).multiplyScalar(sat((56-sqrt(bright[i][0]))/25))}
 else{U.lights.value[i].set(0,1,0,1);U.lightCol.value[i].set(0,0,0)}
 }
}
const nav=$('map').getContext('2d'),guide=paint(380,250);
function mapPt(s){let p=road(s);return [110+p.x*.272,173+p.z*.198]}
function trackLine(ctx,start,end,col,w){
 ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();
 for(let a=start;a<end;a+=6)ctx.lineTo(...mapPt(a));
 ctx.lineTo(...mapPt(end));ctx.stroke()
}
trackLine(guide,0,LEN,'#030b1eab',16);trackLine(guide,0,LEN,'#d1dfebaa',7);
for(let n of sections){
 let [x,y]=mapPt(n);guide.fillStyle='#e6f6ff';guide.beginPath();guide.arc(x,y,4.9,0,tau);guide.fill()
}
let lastDraw=-1;
function ui(){
 const c=car,s=round(abs(c.v*3.6));
 $('speed').textContent=('00'+s).slice(-3);$('timer').textContent=displayTime(lapTime);
 $('gear').textContent=gear;$('bar').style.width=(rpm*100).toFixed(1)+'%';$('bar').style.background=rpm>.87?'#ff633e':'#deeff7';
 $('lapnum').textContent='TUR '+pad(lap);$('best').textContent=bestTime?'EN İYİ   '+displayTime(bestTime):'HEDEF   01:30.00';
 $('dist').textContent=((LEN-max(0,c.s))/1000).toFixed(2).replace('.',',')+' KM KALDI';
 $('zone').textContent=pad(area+1)+'   /   '+areas[area];
 $('keys').style.opacity=lap>1||lapTime>5?.0:1;
 $('edge').style.opacity=flashes;
 if(time-lastDraw>.05||c.s===0){
 lastDraw=time;nav.clearRect(0,0,380,250);nav.drawImage(guide.canvas,0,0);trackLine(nav,0,c.s,'#ff603e',9);
 let [x,y]=mapPt(c.s);nav.save();nav.translate(x,y);nav.rotate(-road(c.s).a+c.heading);
 nav.strokeStyle='#1c293a';nav.lineWidth=4;nav.fillStyle='#fff';nav.beginPath();nav.moveTo(0,-25);nav.lineTo(15,16);nav.lineTo(0,9);nav.lineTo(-15,16);nav.closePath();nav.stroke();nav.fill();nav.restore()
 }
 let driver=camMode===1;
 glassDash.style.display=driver?'block':'none';$('dial').style.visibility=driver?'hidden':'visible';
 if(driver)drawCab(s,rpm,gear,c.steer)
}
let quality=1,last=0,resizePending=true,raf=0,frames=0,delay=0,since=0;
function resize(){
 const w=innerWidth||1024,h=innerHeight||640;
 let dpr=min(devicePixelRatio||1,1.6,sqrt(2550000/(w*h)))*quality;
 let x=max(4,round(w*dpr/4)*4),y=max(4,round(h*dpr/4)*4);
 gfx.setSize(x,y,false);frame.setSize(x,y);env.setSize(round(x*.55),round(y*.55));
 for(let t of [bloom0,bloom1])t.setSize(round(x/4),round(y/4));
 for(let t of [bloom2,bloom3])t.setSize(round(x/9),round(y/9));
 U.px.value.set(1/x,1/y);U.pixel.value=y;U.ratio.value=cam.aspect=w/h;
 rainGeo.setDrawRange(0,round(rainCount*quality)*2);
 glassDash.width=min(1920,w*min(1.6,devicePixelRatio));glassDash.height=round(glassDash.width*h/w);
 resizePending=false
}
function draw(){
 if(resizePending)resize();
 U.clockT.value=time;updateCamera();
 street.visible=false;rain.visible=false;spray.visible=false;
 GT.main.visible=true;GT.glows.visible=true;for(let obj of wheels)obj.pivot.visible=true;
 gfx.setRenderTarget(env);gfx.render(scene,mirror);
 street.visible=true;rain.visible=true;spray.visible=true;
 if(camMode===1){GT.main.visible=false;GT.glows.visible=false;GT.tail.visible=false;for(let o of wheels)o.pivot.visible=false}
 gfx.setRenderTarget(frame);gfx.render(scene,cam);optics();ui()
}
function tick(t){
 raf=0;
 if(paused||document.hidden)return;
 let raw=last?max(.001,(t-last)/1000):.0167;last=t;
 let dt=min(.084,raw);time+=dt;
 let count=Math.ceil(dt*112);for(let i=0;i<count;i++)step(dt/count);
 soundStep(sat(abs(car.v)/56),rpm,car.gas,car.sliding);
 draw();
 if(!frames){$('wait').remove();$('hud').style.opacity=1}
 if(frames++>8&&raw<.24){
 delay+=raw;since++;
 if(delay>1.61||since>128){
 let avg=delay/since,old=quality;
 if(avg>.024)quality=max(.58,quality-(avg>.04?.19:.09));
 else if(avg<.018)quality=min(1,quality+.05);
 if(abs(quality-old)>.001)resizePending=true;
 delay=0;since=0
 }
 }
 schedule()
}
function schedule(){if(!raf&&!document.hidden&&!paused)raf=requestAnimationFrame(tick)}
function pause(value){
 paused=value;last=0;
 if(paused){keys.clear();cancelAnimationFrame(raf);raf=0}
 $('pause').style.display=paused?'grid':'none';soundRun();schedule()
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 keys.add(e.code);initSound();
 if(e.code==='KeyC'){camMode=(camMode+1)%3;notify(['Takip','Sürücü','Geniş açı'][camMode],1.12)}
 if(e.code==='KeyR'){restart();notify('Tur sıfırlandı',1)}
 if(e.code==='KeyM'){muted=!muted;if(master)master.gain.value=muted?0:.45;soundRun();notify(muted?'Ses kapalı':'Ses açık',1.12)}
 if(e.code==='KeyP'||e.code==='Escape')pause(!paused)
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('pointerdown',()=>{initSound();if(paused)pause(false)});
addEventListener('blur',()=>keys.clear());
addEventListener('resize',()=>{resizePending=true});
document.addEventListener('visibilitychange',()=>{
 last=0;keys.clear();soundRun();
 if(document.hidden){cancelAnimationFrame(raf);raf=0}else schedule()
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause(true)});
canvas.addEventListener('webglcontextrestored',()=>{resizePending=true;pause(false)});
restart();schedule();

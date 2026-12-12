const common=`
uniform float tm, wind, shadeDelta;
uniform vec3 sun,origin,birdEye;
uniform sampler2D noiseT,scaleT,shade;
uniform mat4 sunM;
varying vec3 P,N,L;
varying vec2 U;
float sat(float a){return clamp(a,0.,1.);}
float ss(float a,float b,float x){return smoothstep(0.,1.,sat((x-a)/(b-a)));}
float n(vec2 p){return texture2D(noiseT,p/512.).r;}
float fb(vec2 p){return .52*n(p)+.25*n(p*2.13)+.13*n(p*4.51)+.067*n(p*9.3)+.033*n(p*19.6);}
float stone(vec3 p){vec2 b=p.xz+p.y*vec2(.46,-.77);return .64*fb(b)+.36*fb(p.yx-.71*p.z);}
vec3 bump(vec3 nrm, float h) {
 vec3 a=dFdx(P),b=dFdy(P),x=cross(b,nrm),y=cross(nrm,a);float det=dot(a,x);
 vec3 grad=(dFdx(h)*x+dFdy(h)*y)*sign(det);
 return normalize(max(.00000001,abs(det))*nrm-grad);
}
float passage(vec3 p){
 float quayside=ss(21.,15.,p.y)*ss(-22.,8.,p.x)*ss(102.,69.,length(p.xz));
 float shade=ss(0.,15.,(tm-6.49)*25.-p.x+.29*p.z)*ss(25.7,23.5,tm);
 return quayside*shade;
}
float aoMap(vec3 p,vec3 nor){
 vec4 q=sunM*vec4(p+.072*nor+.048*sun,1.);vec3 a=.5+.5*q.xyz;
 float border=ss(.5,.46,max(abs(a.x-.5),abs(a.y-.5)));
 if(border<=0.)return 1.;
 float k=0.;
 for(int i=0;i<9;i++){
 vec2 d=vec2(float(i%3)-1.,float(i/3)-1.);
 k+=ss(-.00022,.00013,texture2D(shade,a.xy+shadeDelta*(d*1.05)).x-a.z);
 }
 return mix(1.,k/9.,border);
}
vec3 air(vec3 d){float s=max(dot(d,sun),0.);
 return mix(vec3(.468,.579,.648),vec3(.948,.736,.542),pow(s,5.)*.82)+vec3(.057,.041,.022)*pow(s,14.);
}
float haze(vec3 p,float dist){
 float l=exp(-max(0.,(cameraPosition.y+p.y)*.5-3.)*.033);
 float coast=ss(142.,515.,dist);
 float dawn=ss(6.8,1.0,tm)*ss(28.,58.,dist);
 return 1.-exp(-dist*(.00152+l*.0037+.00435*coast+dawn*.013)*(.86+.29*fb(p.xz*.032+tm*.134)));
}
`;
const vert=`
varying vec3 P,N,L;varying vec2 U;
void main(){
 vec4 pos=vec4(position,1.);vec3 norm=normal;
 #ifdef USE_INSTANCING
 pos=instanceMatrix*pos;
 mat3 im=mat3(instanceMatrix);
 norm=im*(norm/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
 #endif
 P=(modelMatrix*pos).xyz;N=normalize((vec4(normalMatrix*norm,0.)*viewMatrix).xyz);
 L=position;U=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`
function shader(fragmentShader,extras={},vertexShader=vert){return new T.ShaderMaterial({side:T.DoubleSide,vertexShader,fragmentShader:common+fragmentShader,uniforms:{...un,...extras}})}
const solid=`
uniform vec3 base;
void main(){
 vec3 V=normalize(cameraPosition-P),H=normalize(V+sun),A=normalize(N),C=base;
 if(dot(A,V)<0.)A=-A;
 float dist=length(cameraPosition-P),spec=.13,smoothness=24.,occ=1.,trans=0.,emission=0.;
 vec3 nn=A;
 #if KIND == 1 || KIND == 2
 vec4 sc=texture2D(scaleT,U);
 vec2 st=U*vec2(22.,18.);
 float fleck=fb(st*4.);
 float marble=fb(st*.54+vec2(.87*fleck));
 float chink=ss(.33,.8,sc.z);
 float h=.042*sc.z+.096*marble+.011*fleck;
 #if KIND == 2
 h=h*.34+.043*fb(vec2(st.x,st.y*.23)*1.8);
 #endif
 nn=bump(A,h);
 C=mix(C*.71,C*1.23+vec3(.01,.033,.036),ss(.25,.77,marble));
 C*=.57+.51*sc.z+.21*sc.w;
 occ=.58+.42*chink;
 C+=vec3(.23,.158,.093)*ss(.64,.84,fleck)*ss(.4,.8,marble);
 spec=.12+.31*marble;smoothness=53.;
 #elif KIND == 3
 vec2 st=U*vec2(76.,5.);float v=fb(st+fb(U*8.)*2.),r=fb(st.yx*vec2(11.,.23));
 nn=bump(A,.039*v+.023*r);
 C*=.42+.64*v+.18*r;
 C=mix(C*.39,C,ss(-.1,.64,U.y));
 spec=.19;
 #elif KIND == 4
 vec2 a=U*vec2(5.,11.);float f=fb(a*3.);
 float g=fb(vec2(a.x*4.,a.y*.58)+f*1.7),vein=ss(.072,0.,abs(g-.53));
 nn=bump(A,.11*f+.047*g);
 C*=.59+.76*f+.17*g-.24*vein;
 float edge=ss(.96,1.,U.y);
 C*=1.-.54*edge;
 trans=(.37+.49*f-.26*vein)*(1.-.69*edge);
 spec=.115;
 #elif KIND == 5
 vec3 q=L;float moss=stone(q*.23),m=stone(q*1.38),f=stone(q*7.2);
 nn=bump(A,.88*m+.14*f);
 C*=.23+.88*m+.42*f+.38*moss;
 C=mix(C,vec3(.25,.275,.17)*(.49+.91*m),ss(.64,.79,moss)*ss(.15,.9,A.y));
 C*=.56+.44*ss(-.2,2.,P.y+.2*f);spec=.08+.09*ss(3.,0.,P.y);
 #elif KIND == 6
 vec2 q=U*28.;float a=fb(q*vec2(1.,.26));C*=.62+.66*a;nn=bump(A,.085*a);spec=.052;
 #elif KIND == 7
 emission=1.;
 #elif KIND == 8
 vec2 q=U*22.;float a=fb(q);nn=bump(A,.023*a);C*=.66+.7*a;spec=.26;
 #elif KIND == 9
 vec2 q=U*vec2(97.,2.);float a=fb(q+fb(U*13.)*1.3);C*=.63+.65*a;nn=bump(A,.034*a);spec=.17;
 #endif
 float d=dot(nn,sun),lit=aoMap(P,A);
 float rim=pow(1.-sat(dot(nn,V)),3.);
 float skylight=sat(.51*nn.y+.5);
 vec3 light=vec3(.235,.295,.34)+vec3(.395,.48,.58)*skylight;
 light*=mix(.76,1.,lit);
 float eclipsed=passage(P);
 light*=1.-.55*eclipsed;lit*=1.-.94*eclipsed;
 #if KIND == 1 || KIND == 2 || KIND == 3 || KIND == 8
 light+=vec3(.246,.219,.179)*sat(dot(nn,normalize(vec3(.65,.61,.36))));
 #endif
 vec3 color=C*light*occ;
 color+=C*vec3(1.45,1.12,.75)*sat(.055+.945*d)*lit;
 float glossy=pow(sat(dot(nn,H)),smoothness)*lit;
 float sheen=pow(sat(dot(nn,normalize(V+vec3(-.1,.94,-.3)))),15.);
 color+=spec*occ*(vec3(1.,.89,.71)*glossy+vec3(.52,.74,.89)*(.45*sheen+rim*skylight*.86));
 color+=vec3(.92,.64,.37)*rim*lit*sat(.5+d)*.42;
 #if KIND == 1 || KIND == 2
 color+=vec3(.021,.093,.096)*occ*(1.-sat(dot(nn,V)))*(.5+.5*sin(U.y*24.+nn.x*4.));
 #elif KIND == 4
 color+=vec3(.55,.282,.18)*trans*lit*pow(sat(.15-dot(V,sun)),1.45);
 #endif
 #if KIND == 3
 color+=C*.195;
 #endif
 #if KIND == 1 || KIND == 2 || KIND == 4
 color+=vec3(.28,.189,.109)*pow(1.-sat(dot(A,V)),2.1)*sat(dot(A,sun)+.4)*occ;
 #endif
 color=mix(color,C,emission);
 float vapor=haze(P,dist);
 #if KIND == 5
 vapor=max(vapor,.959*ss(108.,423.,dist));
 #elif KIND == 1 || KIND == 2 || KIND == 3 || KIND == 4 || KIND == 8 || KIND == 9
 float silhouette=ss(30.,36.,tm)*ss(.59,1.,dot(-V,sun));
 color*=1.-.47*silhouette;vapor*=1.-.77*silhouette;
 #endif
 gl_FragColor=vec4(mix(color,air(-V),vapor),1.);
}
`
function mat(hex,k=0){let m=shader(solid,{base:{value:new T.Color(hex).convertLinearToSRGB()}});m.defines={KIND:k};return m}
let skyMat=shader(`
void main(){vec3 d=normalize(P-cameraPosition);float y=max(d.y,.0001),s=sat(dot(sun,d));
 vec2 p=vec2(d.x,d.z)*3.8/(.07+y)+tm*.031;
 float a=fb(p+1.7*fb(p*1.9)),b=fb(p*2.6+a*4.),h=a*.72+.28*b;
 float windowL=ss(.68,.993,s);
 float cloud=ss(.32,.61,h+.11-.29*windowL);
 vec3 sky=mix(vec3(.48,.614,.695),vec3(.14,.225,.32),ss(0.,.88,y));
 sky+=vec3(.42,.245,.106)*pow(s,7.);
 vec3 col=mix(vec3(.47,.549,.622),vec3(.118,.173,.24),ss(.15,.9,h+.1*y));
 col+=vec3(.72,.504,.314)*pow(s,6.)*ss(.76,.38,h);
 vec3 c=mix(sky,col,cloud);
 c+=vec3(1.,.78,.52)*(.28*pow(s,29.)+.54*pow(s,322.)+.78*ss(.99987,.99994,s));
 c=mix(air(d),c,ss(.008,.214,d.y));
 c+=vec3(.144,.114,.067)*pow(s,38.);
 c*=.998;
 gl_FragColor=vec4(c,1.);
}`)
let sky=layer(mesh(scene,new T.SphereGeometry(1600,40,20),skyMat),1);skyMat.depthWrite=false;sky.renderOrder=-4;
let seaShader=shader(`
void main(){
 vec3 V=normalize(cameraPosition-P),H=normalize(V+sun);float dist=length(cameraPosition-P);
 vec2 p=P.xz;float u=tm*.44,r=length(p-vec2(10.,24.));
 float swell=fb(p*vec2(.24,.52)-u*.36);
 float wave=fb(p*vec2(.77,2.86)+vec2(u*.61,swell-u));
 float small=fb(p*vec2(3.,11.)-vec2(0.,u*2.));
 float storm=ss(21.,.1,abs(r-(tm-24.7)*20.))*wind;
 float h=.42*swell+.062*wave+.014*small+.21*sin(.98*r-u*8.)*storm;
 vec3 norm=bump(vec3(0.,1.,0.),h);
 norm=normalize(mix(norm,vec3(0.,1.,0.),.78*ss(148.,572.,dist)));
 float f=pow(1.-sat(dot(V,norm)),3.);float lighting=aoMap(P,vec3(0.,1.,0.))*(1.-.9*passage(P));
 vec3 c=mix(vec3(.04,.126,.154),vec3(.127,.292,.325),swell)*(.51+.49*lighting);
 vec3 ref=reflect(-V,norm);
 c=mix(c,air(ref)*(.79+.21*lighting),f*.83);
 c+=vec3(1.,.786,.52)*lighting*pow(sat(dot(norm,H)),230.)*1.12;
 float wash=ss(31.,15.,length(p*vec2(1.,.73))+swell*8.)+storm*1.22;
 float foam=ss(.695,.9,wave*.48+.52*small+.17*wash);
 c*=1.-.48*passage(P);c=mix(c,vec3(.72,.84,.88),foam*(.56+.44*lighting));
 c=mix(c,air(-V),max(.68*haze(P,dist),ss(475.,930.,dist)));
 gl_FragColor=vec4(c,1.);
}`,{},vert.replace('P=(modelMatrix*pos).xyz;',`P=(modelMatrix*pos).xyz;
 float r=length(P.xz-vec2(10.,24.));
 P.y+=.14*sin(P.x*.57+P.z*.79-tm*1.57)+.092*sin(P.x*.79-P.z*1.3+tm*1.5)+.55*wind*sin(r*.87-tm*15.)*smoothstep(0.,1.,1.-abs(r-(tm-24.7)*20.)/18.);
`).replace('void main()', 'uniform float tm,wind;void main()'))
let ocean=layer(patch(scene,seaShader,326,356,(a,b)=>{a=a*2-1;b=b*2-1;return V(106*a+1290*a**9,0,74+175*b+1390*b**9)}),1)
cam.layers.enable(1)
const depthM=new T.MeshDepthMaterial({side:T.DoubleSide}), screen=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
const post=shader(`
uniform vec2 dims;
uniform sampler2D img,zMap;
uniform float focus,aperture;
float depth(vec2 x){return .19/(1.-texture2D(zMap,x).x*(1.-.19/2400.));}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 vec2 uv=U,px=1./dims,q=uv-.5;
 float z=depth(uv),blur=clamp(abs(1.-focus/z)*aperture,0.,11.);
 vec3 c=texture2D(img,uv).rgb;vec3 bloom=vec3(0.);
 float ao=0.,sum=1.;
 vec2 ray=vec2(.83,.56);float r=clamp(1150./z,4.,38.);
 for(int i=1;i<=12;i++){
 float u=float(i)/12.;vec2 d=ray*sqrt(u);
 float b=depth(uv+px*d*r);
 float dz=(z-b)/min(2.,.029*z);
 ao+=ss(.04*u,.39,dz)*ss(2.3,.58,dz);
 vec2 bUV=uv+px*d*max(.67,blur);
 float w=blur<.8? .21 : ss(.78,.99,depth(bUV)/z);
 c+=texture2D(img,bUV).rgb*w;sum+=w;
 vec3 a=texture2D(img,uv+px*ray*41.*u*u).rgb;
 bloom+=max(a-.725,0.);
 ray=mat2(-.737,.675,-.675,-.737)*ray;
 }
 c/=sum;c*=1.-.76*ao/12.*ss(222.,74.,z);c+=bloom*.056;
 c=(c-.37)*1.092+.37;
 c=pow(max(vec3(.0),c),vec3(.987,1.,1.011));
 c+=vec3(.017,.023,.032)*ss(.26,.0,c.g);
 c*=1.-.86*dot(q,q)*(.38+dot(q,q));
 c+=(hash(gl_FragCoord.xy+fract(tm*.73)*1197.)-.5)*.016;
 gl_FragColor=vec4(c,1.);
}`,{img:{value:buf.texture},zMap:{value:buf.depthTexture}},`varying vec3 P,N,L; varying vec2 U;void main(){U=uv;P=N=L=position;gl_Position=vec4(position.xy,0.,1.);}`)
mesh(screen,new T.PlaneGeometry(2,2),post)
function draw(){
 sky.position.copy(cam.position)
 let center=un.origin.value;
 smCam.position.copy(center).addScaledVector(sun,200);smCam.lookAt(center);smCam.updateMatrixWorld();
 un.sunM.value.multiplyMatrices(smCam.projectionMatrix,smCam.matrixWorldInverse)
 scene.overrideMaterial=depthM;renderer.setRenderTarget(shadow);renderer.render(scene,smCam);scene.overrideMaterial=null
 renderer.setRenderTarget(buf);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(screen,flatCam)
}


import * as T from 'three';
// HDR render, optical defocus from the resolved depth, then halation and print curve.
export function makeLens(renderer,width,height,film) {
  let screen=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.PlaneGeometry(2,2);
  let main=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples:film?4:2,depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)});
  const make=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});
  const sizes=[2,4,8,16,32],glows=sizes.map(n=>make(Math.ceil(width/n),Math.ceil(height/n)));
  const vertexShader=`varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  function pass(uniforms,frag){
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader:'varying vec2 p;\n'+frag,uniforms,depthTest:false,depthWrite:false});
    let q=new T.Mesh(quad,mat);q.frustumCulled=false;return q
  }
  let blur=pass({src:{value:null},texel:{value:new T.Vector2()},first:{value:true}},`
  uniform sampler2D src;uniform vec2 texel;uniform bool first;
  void main(){
    vec3 C=vec3(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec3 b=texture2D(src,p+vec2(float(x),float(y))*texel*1.23).rgb;
      if(first)b*=smoothstep(.98,2.12,max(b.r,max(b.g,b.b)));
      C+=b*float((x==0?2:1)*(y==0?2:1))*.0625;
    }
    gl_FragColor=vec4(C,1.);
  }`);
  const uniforms={src:{value:main.texture},dep:{value:main.depthTexture},res:{value:new T.Vector2(width,height)},focus:{value:0},aperture:{value:0},exposure:{value:1},clock:{value:0}};
  glows.forEach((rt,i)=>uniforms['glow'+i]={value:rt.texture});
  let final=pass(uniforms,`uniform sampler2D src,dep,glow0,glow1,glow2,glow3,glow4;
  uniform vec2 res;uniform float focus,aperture,exposure,clock;
  float depth(vec2 P){float d=texture2D(dep,P).x;return .05*180./(180.-d*179.95);}
  float rand(vec2 P){return fract(52.98204*fract(dot(P,vec2(.06711056,.00583715))));}
  vec3 curve(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){
    float z=depth(p),r=min(17.,abs(1.-focus/z)*aperture)*res.y/1080.;
    vec3 C=texture2D(src,p).rgb;
    if(r>.55){
      float n=1.,a=rand(gl_FragCoord.xy)*6.28;
      for(int i=0;i<32;i++){
        a+=2.39996;vec2 pt=p+vec2(cos(a),sin(a))*r*sqrt((float(i)+.5)/32.)/res;
        float zz=depth(pt);
        float w=smoothstep(.13,.61,abs(1.-focus/zz)*aperture/max(.001,r));
        if(zz>=z)w=1.;
        C+=texture2D(src,pt).rgb*w;n+=w;
      }
      C/=n;
    }
    vec3 bloom=texture2D(glow0,p).rgb*.088+texture2D(glow1,p).rgb*.091+texture2D(glow2,p).rgb*.082+texture2D(glow3,p).rgb*.081+texture2D(glow4,p).rgb*.11;
    C+=bloom*vec3(1.,.934,.831);
    vec2 uv=p-.5;
    C*=exposure*(1.-.77*dot(uv,uv));
    C=curve(C);C=pow(C,vec3(.45455));
    C=mix(C,vec3(.04,.061,.09),.042);
    C+=(rand(gl_FragCoord.xy+clock*31.)-.5)*.012;
    gl_FragColor=vec4(C,1.);
  }`);
  return {
    resize(w,h){main.setSize(w,h);glows.forEach((g,i)=>g.setSize(Math.ceil(w/sizes[i]),Math.ceil(h/sizes[i])));uniforms.res.value.set(w,h)},
    render(scene,camera,s){
      renderer.setRenderTarget(main);renderer.render(scene,camera);
      let prev=main,u=blur.material.uniforms;
      glows.forEach((rt,j)=>{
        u.src.value=prev.texture;u.first.value=j===0;u.texel.value.set(1/prev.width,1/prev.height);
        renderer.setRenderTarget(rt);renderer.render(blur,screen);prev=rt
      });
      uniforms.focus.value=s.focus;uniforms.aperture.value=s.aperture;
      uniforms.exposure.value=s.exposure;uniforms.clock.value=s.t;
      renderer.setRenderTarget(null);renderer.render(final,screen)
    }
  }
}

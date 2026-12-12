import * as T from "three"
// Invert the escaping null-ray branch at this camera radius. Directions
// on both sides of exact alignment are kept in a single continuous table.
function reverse(orbitTex){
 const N=4096, data=new Float32Array(N),angles=orbitTex.image.data
 const table=new T.DataTexture(data,N,1,T.RedFormat,T.FloatType)
 table.minFilter=table.magFilter=T.LinearFilter
 function update(dist){
  const fac=Math.sqrt(1-2/dist)/dist
  let p=0, prev=-100,slope=0
  for(let j=385;j<1536&&p<N;j++){
    const b=Math.sqrt(27)+90*((j/1535-.25)/.75)**3, y=b*fac
    if(y>=.992)break
    const dx=b/dist
    function g(t){return dx/Math.sqrt(1-dx*dx*t*t*(1-2*t/dist))}
    const start=.17392742*(g(.06943184)+g(.93056816))+.32607258*(g(.33000948)+g(.66999052))
    const z=Math.PI-angles[2*j+1]+start, value=y/Math.sqrt(1-y*y)
    while(p<N&&p*5/(N-1)-3.15<=z){
      const f=(p*5/(N-1)-3.15-prev)/(z-prev)
      data[p++]=slope+f*(value-slope)
    }
    prev=z;slope=value
  }
  while(p<N)data[p++]=5
  table.needsUpdate=true
 }
 return {table,update}
}
export function addSky(scene,uniforms,orbitTex){
 const {table,update}=reverse(orbitTex)
 const n=107000,position=new Float32Array(n*2*3),lum=new Float32Array(n*2*3)
 let seed=743900
 function rnd(){seed= Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 for(let i=0;i<n;i++){
   const a=rnd()*2*Math.PI,h=2*rnd()-1,r=Math.sqrt(1-h*h)
   const value=.013+.087*rnd()**4+2.2*rnd()**36
   const col=[[.56,.73,1],[.86,.91,1],[1,.7,.4],[1,.88,.77],[.41,.65,1]][Math.floor(rnd()*5)]
   for(let k=0;k<2;k++){
    const m=3*(i+k*n)
    position.set([(1+k)*r*Math.sin(a),(1+k)*h,(1+k)*r*Math.cos(a)],m);lum.set(col.map(x=>x*value),m)
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(position,3))
 geo.setAttribute('flux',new T.BufferAttribute(lum,3))
 const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.DstAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
 uniforms:{...uniforms,inverseRay:{value:table}},
 vertexShader:`
 uniform mat3 basis;
 uniform sampler2D inverseRay;
 uniform vec2 resolution,shift;
 uniform float vf;
 attribute vec3 flux;
 varying vec3 brightness;
 varying vec2 tangent;
 varying float stretch;
 void main(){
   vec3 dir=normalize(position)*basis;
   float order=dot(position,position)>2.?-1.:1.;
   float th=atan(length(dir.xy),-dir.z);
   float idx=((3.15+th*order)*819.+.5)/4096.;
   float s=texture2D(inverseRay,vec2(idx,.5)).r;
   vec2 radial=normalize(dir.xy);
   tangent=vec2(-radial.y,radial.x);
   vec2 clip=(radial*s*order-shift)/vf;
   clip.x*=resolution.y/resolution.x;
   gl_Position=vec4(clip,0.,1.);
   if((order>0.&&th>1.8)||th>3.1)gl_Position.x=3.;
   float mag=min(25.,s/max(.001,length(dir.xy)));
   stretch=min(5.,1.+.89*max(mag-1.,0.));
   brightness=flux*clamp(pow(mag,1.64),.0013,1.77);
   brightness*=1.-.975*smoothstep(.43,1.29,th);
   float size=clamp(resolution.y/1080.,.65,2.5);
   gl_PointSize=(6.5+6.*max(flux.b,flux.r)/2.2)*size*stretch;
 }`,
 fragmentShader:`
 varying vec3 brightness;
 varying vec2 tangent;
 varying float stretch;
 void main(){
   vec2 p=gl_PointCoord-vec2(.5);p.y=-p.y;
   vec2 k=vec2(dot(p,tangent),dot(p,vec2(-tangent.y,tangent.x))*stretch);
   float d=dot(k,k);
   gl_FragColor=vec4(brightness*(exp(-100.*d)+.05*exp(-22.*d)),0.);
 }`})
 const points=new T.Points(geo,mat)
 points.frustumCulled=false
 scene.add(points)
 return update
}

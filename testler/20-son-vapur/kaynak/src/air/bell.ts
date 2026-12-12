import * as T from 'three'
import {time,type State} from '../sim'
import {smooth,wind} from '../route'
import {turbulence} from '../turbulence'

// Light scattered by the column of mist above the physical pier flame.
// The rock line occludes the source, but the upper plume still catches
// its pulse. The crown bends with the sampled wind over the pier.
export function pierBell(scene:T.Scene,params:URLSearchParams){
 const variant=params.get('mistBell')
 const soft=variant!=='sharp',loose=soft&&variant!=='tower'
 const uniforms={age:{value:0},clock:{value:0},force:{value:1},field:{value:turbulence()},gust:{value:new T.Vector2()},subtle:{value:+soft},dusk:{value:+loose}}
 const mat=new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
  varying vec2 v;
  uniform float clock,subtle;
  uniform vec2 gust;
  void main(){
    float h=uv.y;
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
    vec3 p=vec3(5.45,5.7+57.*h,-1680.);
    p.xz+=gust*(h*h*1.1);
    float drift=sin(h*6.8+clock*1.9)+sin(h*4.7+clock*1.1);
    p.x+=h*drift*.64;
    p+=right*position.x*(7.4+17.*h);
    v=vec2(position.x,h);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`
  uniform float age,clock,force,subtle,dusk;
  varying vec2 v;
  uniform sampler2D field;
  void main(){
    float h=v.y;
    vec3 q=texture2D(field,vec2(.08*v.x+.004*clock,h*.15-.023*clock)).rgb;
    float rise=smoothstep(-.08,.19,age-.47*h);
    float fall=1.-smoothstep(.32+.36*h,1.78+.31*h,age);
    float x=abs(v.x+.22*h*(q.b-.5));
    float cone=exp(-8.3*x)*(1.23-h);
    float ray=exp(-32.*x)*(1.-h);
    float glint=exp(-13.*length(vec2(v.x,h*3.9)));
    float dust=.37+.69*q.r+.32*q.b;
    float energy=(cone*mix(.67,.48,subtle)+ray*mix(1.75,.34,subtle)+glint*3.45);
    float roll=texture2D(field,vec2(v.x*.22+.041*clock,h*.39-.027*clock)).g;
    float vapour=exp(-x*(4.9-2.6*h))*(.75+q.g)*(.49+roll*.63);
    float spark=exp(-26.*length(vec2(v.x*.74,h*2.96)));
    float flare=exp(-11.*x-31.*h);
    energy=mix(energy,.43*vapour+.11*ray+1.83*flare+1.6*spark,dusk);
    float brightness=energy*dust*rise*fall*(1.-smoothstep(.34,1.,h))*(1.-smoothstep(.6,.99,x));
    gl_FragColor=vec4(mix(vec3(1.,.57,.23),vec3(1.,.72,.34),q.g),brightness*force);
  }`
 })
 const pillar=new T.Mesh(new T.PlaneGeometry(2,1,1,28),mat)
 pillar.frustumCulled=false
 pillar.name='İskele çanı'
 scene.add(pillar)
 return (g:State)=>{
  const t=time(g),a=t-g.horn-113/60-.92
  const strength=smooth(975,1090,g.s)*(1-smooth(1598,1662,g.s))
  pillar.visible=variant!=='off'&&a>-.08&&a<2.1&&strength>.04&&g.arrival<0
  if(!pillar.visible)return
  const w=wind(5.45,1680,t-.4)
  uniforms.clock.value=t
  uniforms.gust.value.set(w.x,w.z)
  uniforms.age.value=a
  uniforms.force.value=strength*(.77+.33*smooth(210,580,1680-g.s))
 }
}

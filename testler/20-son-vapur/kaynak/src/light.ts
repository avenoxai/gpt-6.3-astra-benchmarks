import * as T from 'three'
import {clip,smooth} from './route'
import {type State,time,arch,echo,mist} from './sim'

type Scheme={
 key:number;power:number;sun:[number,number,number];fill:number;earth:number;fillPower:number;rim:number;rimPower:number;
 top:number;middle:number;horizon:number;low:number;high:number;disc:number;
 exposure:number;air:number;window:number;env:number
}
export const looks:Record<string,Scheme>={
 amber:{key:0xffb373,power:4.15,sun:[.66,.32,-1],fill:0xf5d5c6,earth:0x84739a,fillPower:1.28,rim:0xffe9e0,rimPower:.75,
 top:0x1b3468,middle:0xc36f77,horizon:0xe5ac7d,low:0x172943,high:0x785c75,disc:0xffc16e,
 exposure:.96,air:.0058,window:.65,env:.5},
 indigo:{key:0xf8ad7d,power:2.95,sun:[.77,.28,-1],fill:0x94bafe,earth:0x6469a3,fillPower:1.07,rim:0xffdbac,rimPower:1.04,
 top:0x08132f,middle:0x393f78,horizon:0xa67888,low:0x091738,high:0x405282,disc:0xffbc7a,
 exposure:1,air:.00525,window:.45,env:.42},
 jade:{key:0xffdbc3,power:2.87,sun:[-.7,.47,-1],fill:0x9fd1d5,earth:0x466984,fillPower:1.12,rim:0xb7ecff,rimPower:1.2,
 top:0x041e33,middle:0x207782,horizon:0xd7ab92,low:0x041634,high:0x3e717a,disc:0xffddaf,
 exposure:1,air:.0045,window:.5,env:.53}
}
const C=T.Color,V=T.Vector3
// Analytic dusk hemisphere and harbour lights. The same sky colours are used in the visible dome.
function panorama(look:Scheme){
 const width=512,height=256
 const data=new Float32Array(width*height*4)
 const top=new C(look.top),middle=new C(look.middle),low=new C(look.low),horizon=new C(look.horizon),sun=new C(look.disc)
 const accent=new C(),light=new V(...look.sun).normalize(),ray=new V(),col=new C(),warm=new C(0xffb367)
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const a=((i+.5)/width-.5)*Math.PI*2,b=((j+.5)/height-.5)*Math.PI
  const y=Math.sin(b)
  ray.set(Math.cos(b)*Math.cos(a),y,Math.cos(b)*Math.sin(a))
  col.copy(horizon).lerp(middle,smooth(0,.29,y)).lerp(top,smooth(.18,.84,y)).lerp(low,smooth(-.025,-.32,y))
  const r=1-ray.dot(light)
  col.add(accent.copy(sun).multiplyScalar(3.7*Math.exp(-r*19)+12*Math.exp(-r*320)+45*Math.exp(-r*2000)))
  if(y>-.11&&y<.07&&Math.sin(44*a)*Math.cos(17*a+y*22)>.61)col.add(accent.copy(warm).multiplyScalar(3.2))
  col.multiplyScalar(1.6);const idx=(j*width+i)*4
  col.toArray(data,idx);data[idx+3]=1
 }
 const tex=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType)
 tex.mapping=T.EquirectangularReflectionMapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
export function lighting(renderer:T.WebGLRenderer,scene:T.Scene,port:T.Group,ship:T.Group,params:URLSearchParams){
 const look=looks[params.get('look')||'indigo']||looks.indigo
 const cinematic=params.has('capture')||params.has('cinema')
 const sun=new T.DirectionalLight(look.key,look.power)
 const fill=new T.HemisphereLight(look.fill,look.earth,look.fillPower)
 const rim=new T.DirectionalLight(look.rim,look.rimPower)
 rim.position.set(-.38,.23,1)
 // Grade architectural paint and window values separately from the ship.
 const portColors=new Map<T.Material,number>()
 port.traverse(o=>{
  if(o instanceof T.InstancedMesh){
   const m=o.material
   if(m instanceof T.MeshBasicMaterial)portColors.set(m,look.window)
   if(m instanceof T.MeshStandardMaterial)portColors.set(m,.64)
  }
 })
 for(const [m,intensity] of portColors)if('color'in m)(m.color as T.Color).multiplyScalar(intensity)
 ship.traverse(o=>{
  if(o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial){
   const m=o.material
   if(!m.userData.lit&&m.color.r>.63&&m.color.g>.48&&m.emissive.getHex()===0){
    m.userData.lit=true;m.emissive.copy(m.color);m.emissiveIntensity=.17
   }
  }
 })
 scene.add(sun,sun.target,fill,rim)
 const fog=new T.FogExp2(look.horizon,look.air)
 scene.fog=fog;scene.environment=panorama(look);scene.environmentIntensity=look.env
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=look.exposure
 renderer.shadowMap.enabled=!params.has('flat')
 renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true
 const shadow=sun.shadow
 const size=cinematic?4096:2048
 shadow.mapSize.set(size,size);shadow.bias=-.00018;shadow.normalBias=.035;shadow.radius=2.1
 const area=cinematic?83:62
 Object.assign(shadow.camera,{left:-area,right:area,bottom:-area,top:area,near:5,far:385})
 shadow.camera.updateProjectionMatrix()
 const dir=new V(...look.sun).normalize()
 const basis=new V().crossVectors(new V(0,1,0),dir).normalize(),up=new V().crossVectors(dir,basis)
 const pos=new V(),fogDay=new C(look.horizon),fogNight=new C(0x625579),fogGrey=new C(0x617294)
 const step=2*area/size
 const uniforms={
  fogC:{value:fog.color},density:{value:look.air},zenith:{value:new C(look.top)},horizon:{value:new C(look.horizon)},band:{value:new C(look.middle)},
  sunDir:{value:dir.clone()},disc:{value:new C(look.disc)},seaLow:{value:new C(look.low)},seaHigh:{value:new C(look.high)},night:{value:0},fogAmount:{value:0}
 }
 function update(g:State){
  const u=arch(g),f=mist(g),p=echo(g),night=smooth(40,1670,g.s)
  uniforms.night.value=night;uniforms.fogAmount.value=f*(1-.78*p)
  fog.density=uniforms.density.value=look.air+f*(.033-.027*p)
  fog.color.copy(fogDay).lerp(fogNight,night).lerp(fogGrey,f*.92)
  sun.intensity=look.power*(1-night*.78)*(1-.55*u)*(1-.7*f)
  fill.intensity=look.fillPower*(1-.31*u)*(1-night*.12)
  rim.intensity=look.rimPower*(1-.38*u)*(1-night*.22)
  // Snap in light space so sub-texel ship motion does not crawl across the masonry.
  pos.set(g.x,5,-g.s-13)
  sun.target.position.copy(pos)
  for(const axis of [basis,up]){
   const d=pos.dot(axis)
   sun.target.position.addScaledVector(axis,Math.round(d/step)*step-d)
  }
  sun.position.copy(sun.target.position).addScaledVector(dir,180)
  uniforms.sunDir.value.copy(dir);uniforms.sunDir.value.y-=.144*night
  uniforms.sunDir.value.normalize()
 }
 return {uniforms,update,look,sun,fill,rim}
}

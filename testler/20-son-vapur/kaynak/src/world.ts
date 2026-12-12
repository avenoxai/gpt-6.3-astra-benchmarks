import {warmHull} from './air/seaMist'
import {anatomy} from './whale/anatomy'
import {shadow} from './whale/shadow'
import {pierBell} from './air/bell'
import {outerLife} from './air/outer'
import {currents} from './air/current'
import {pod} from './whale/pod'
import {underlight,bowWave} from './air/hullwater'
import {skerries} from './rocks'
import {createMooring} from './mooring'
import {lens} from './air/lens'
import {duration,openPose,filmPose} from './opening'
import {teaService} from './tea'
import {gulls} from './air/gulls'
import {plume} from './plume'
import {gameCamera} from './camera'
import {lanterns} from './lanterns'
import {createCity} from './city'
import {finish} from './finish'
import {createWake} from './wake'
import * as T from 'three'
import {createFerry} from './ferry'
import {createHarbour} from './harbour'
import {wind,smooth} from './route'
import {time,arch,echo,mist,type State} from './sim'
const {sin,cos,PI}=Math
const V=T.Vector3
import {lighting} from './light'
import {atmosphere} from './dome'
export async function createWorld(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('qa')})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,16/9,.06,8600)
 const ferry=createFerry(),port=createHarbour()
 const params=new URLSearchParams(location.search)
 const rig=lighting(renderer,scene,port.root,ferry.root,params)
 const env=atmosphere(scene,rig)
 scene.add(ferry.root,port.root)
 const mooring=createMooring(scene,ferry.root)
 const city=createCity(env.uniforms);scene.add(city.root)
 const reefs=skerries(scene)
 const rowing=outerLife(scene)
 const guide=lanterns(scene),signal=pierBell(scene,params)
 const specular=lens(renderer,scene,ferry.root,params)
 const seabirds=gulls(scene)
 const wake=createWake(scene,rig)
 const sheen=underlight(ferry.root),spray=bowWave(scene,params)
 const smoke=plume(scene,rig,ferry.stacks)
 const [tea,geo]=await Promise.all([teaService(renderer,scene,ferry.root,params),anatomy()])
 const shade=shadow(renderer,geo,camera)
 const fx=finish(renderer,scene,camera,params,rig.uniforms,shade.uniforms)
 const frame=gameCamera(camera,ferry,params)
 const flow=currents(scene,params)
 const kin=pod(geo,scene,rig.uniforms)
 warmHull(ferry.root,.533)
 // The first macro framing is entirely inside the wheelhouse. The tea mirror
 // still draws layer 0, and the sun builds the full harbour occlusion map.
 ferry.root.traverse(o=>o.layers.enable(1))
 scene.traverse(o=>{if(o instanceof T.Light)o.layers.enable(1)})
 rig.sun.shadow.camera.layers.enable(1)
 function resize(w:number,h:number){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
 function render(g:State,look=0,pitch=0,mode='play',posed?:number[]){
  const t=time(g),w=wind(g.x,g.s,t),u=arch(g),f=mist(g),pulse=echo(g)
  const docking=g.arrival<0?0:smooth(0,2,t-g.arrival)
  rig.update(g);flow(g,canvas.height)
  reefs(g);rowing(g)
  const b=ferry.root;b.position.set(g.x,.17*sin(1.8*t)+g.boost*.82,-g.s)
  b.rotation.set(.012*sin(t*1.4),-g.a,-g.spin*.17+.014*sin(t),'YXZ')
  const compression=mooring.update(g)
  ferry.update(t,g.v,g.r,g.a,w.x*cos(g.a)+w.z*sin(g.a),w.z*cos(g.a)-w.x*sin(g.a),compression)
  port.update(t,g.x,g.s,w.x,w.z,docking,g.hs,t-g.horn)
  city.update(t,g.x,g.s,w.x,w.z)
  guide(g);signal(g)
  seabirds(g)
  wake(g,canvas.height);sheen(g);spray(g,canvas.height)
  kin(g,canvas.height)
  const pose=mode==='glass'?filmPose(g,b,camera):g.n<0&&!posed?openPose(g,ferry.root,camera):frame(g,look,pitch,mode,posed)
  // Widen only the vertical field on tall windows. Free-camera lenses and
  // native 16:9 plates keep their recorded projection.
  if(!posed&&mode!=='glass'&&camera.aspect<1.34){
   const ratio=1.34/camera.aspect
   const portion=g.n<0?.46+.36*smooth(-3.1,0,t):.82
   const fov=2*Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.pow(ratio,portion))*180/Math.PI
   camera.fov=Math.min(fov,105)
   camera.updateProjectionMatrix()
   pose[7]=camera.fov
  }
  const macro=mode==='play'&&!posed&&g.n< -648&&camera.aspect>=1.7&&camera.aspect<=1.8
  camera.layers.set(macro?1:0)
  smoke(g,camera);env(g,camera,canvas.height)
  tea.update(g,camera,t+duration,!posed&&g.n>=0&&(g.cam||mode==='cabin'))
  specular(camera);shade.draw(g);fx.draw(tea.focus.value,w.x,w.z,t)
  return pose
 }
 return {render,expose:fx.expose,resize,renderer,scene,camera,ferry,tea}
}

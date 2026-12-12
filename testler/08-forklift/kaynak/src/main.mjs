import {T,assets} from './craft.mjs'
import {forklift} from './truck.mjs'
import {warehouse,freight} from './depot.mjs'
import {rig} from './light.mjs'
import {fresh,replay} from './sim.mjs'
import {shot} from './camera.mjs'
import {game} from './play.mjs'
async function init(){
 let cfg=new URLSearchParams(location.search),film=cfg.has('film')
 const scene=new T.Scene(),canvas=document.getElementById('canvas')
 await assets(scene)
 const view=rig(scene,canvas,film?+cfg.get('w'):innerWidth,film?+cfg.get('h'):innerHeight,film)
 const lift=forklift(scene),pallet=freight(scene)
 warehouse(scene)
 function update(s){lift.update(s);pallet.update(s)}
 const states=replay()
 function draw(i){
  const s=states[i];update(s)
  const [focus,iris]=shot(view.camera,s)
  view.render(i,focus,iris)
 }
 update(states[0]);shot(view.camera,states[0]);await view.warm()
 draw(0);view.renderer.getContext().finish()
 console.log('Frame',JSON.stringify(view.renderer.info.render))
 if(film){
  window.draw=draw;window.ready=true
 }else game({states,draw,view,update,canvas})
}
init().catch(e=>{console.error(e.stack);document.body.append(e.message);window.failure=e.stack})

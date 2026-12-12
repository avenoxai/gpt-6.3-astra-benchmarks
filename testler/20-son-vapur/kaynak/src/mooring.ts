import * as T from 'three'
import {time,type State} from './sim'
import {clip,smooth} from './route'
import {buffers,fairleads,warps} from './ship/berthGear'
import {hawser,hemp,type Fastening} from './ship/berthLine'

// All phases are reconstructed from the current tick. No render-time integration
// or global event cache: a film shot can begin at any point in the docking motion.
export function createMooring(scene:T.Scene,boat:T.Group){
  const fabric=hemp()
  fairleads(boat,fabric.fixed)
  const cushions=buffers(scene)
  const rack=new T.Group()
  rack.name='Palamarlar'
  scene.add(rack)
  const lines=warps.map(w=>{
    const line=hawser(fabric.free,new T.Vector3(...w.post),w.thickness,w.lag*14)
    rack.add(line.mesh)
    return {...w,...line}
  })
  const start=new T.Vector3()
  const phase:Fastening={cast:0,tension:0,snap:0,age:0}
  function update(g:State){
    const t=time(g)
    const atStart=g.s<2.4&&g.s> -2.4&&g.rescues===0&&g.checkpoint===0
    const atEnd=g.s>1659&&g.s<1688
    const age=g.arrival<0?t-g.arrival:g.child<0?Math.min(2.8,t-g.arrival):2.8+(t-g.child),bounce=t-(g.recoil??g.bump)
    const landing=atEnd&&g.arrival>=0&&age>=0&&age<6.3
    const bump=atEnd&&bounce>=0&&bounce<1.29&&g.s>=1669
    const close=1-smooth(5.7,8.23,Math.abs(g.x))
    const aligned=1-smooth(.341,.615,Math.abs(g.a))
    const slam=close*aligned*smooth(0,.078,bounce)*(1-smooth(.092,.47,bounce))
    const spring=bump?slam+.21*Math.exp(-4*bounce)*Math.sin(22*bounce):0
    const tension=landing?smooth(.412,.756,age)*(1-smooth(5.07,5.474,age)):0
    const quality=clip(g.quality/100)
    const shock=landing?smooth(.04,.272,age)*Math.exp(-3*Math.max(0,age-.276)):0
    // A side rub can precede a hard stop. Recover from the squeeze even while
    // the spring line is still aboard, independently of its launch timer.
    const lateral=atEnd?.94*smooth(.655,.798,g.x):0
    const pressure=clip(Math.max(spring,lateral,(.348-.119*quality)*tension+(.53-.24*quality)*shock))
    rack.visible=atStart||landing||(atEnd&&g.arrival<0)
    if(!rack.visible&&g.s>70&&(g.s<1590||g.s>1754)){
      cushions(g.s,boat,0)
      return 0
    }
    boat.updateWorldMatrix(true,false)
    cushions(g.s,boat,pressure)
    if(!rack.visible)return pressure
    let progress=Math.max(Math.abs(g.s),.727*Math.abs(g.v))
    if(atStart){
      for(const [x,s] of g.wake)progress=Math.max(progress,Math.abs(s),Math.abs(x))
      progress=Math.max(progress,Math.abs(g.a)*2.2)
    }
    for(const line of lines){
      const {side,lag}=line
      if(side<0&&!atStart||side>0&&!atEnd){line.mesh.visible=false;continue}
      if(side<0){
        const d=progress-lag
        phase.cast=1-clip((d-.04)/1.319)
        phase.tension=1-smooth(.024,.417,d)
        phase.snap=.7*smooth(0,.14,d)*(1-smooth(.185,.703,d))
        phase.age=d
      }else if(landing){
        // Brake just after crossing the landing line: keep the paid-out length.
        const lead=clip((g.s-1670.06)/5.21,0,.931)*(1-smooth(1,2,age))
        const k=age-lag+lead
        phase.cast=clip((k+.274)/.957)*(1-clip((k-5.076)/.972))
        phase.tension=smooth(.43,.729,k)*(1-smooth(5.055,5.467,k))
        phase.age=k-.683
        phase.snap=(.911-.45*quality)*smooth(-.15,.012,phase.age)*Math.exp(-4.3*Math.max(0,phase.age))
      }else if(bump){
        phase.cast=(1-clip((bounce-.124)/.944))*close*aligned
        phase.tension=1-smooth(.107,.467,bounce)
        phase.snap=Math.exp(-3.4*bounce)
        phase.age=bounce
      }else{
        // An approach carrying too much way pays out the spring before the stop.
        const eta=(g.s-1670)/Math.max(g.s<1670?2.375:5.21,g.v+.3)
        const k=eta+(.93-eta)*smooth(1673.14,1675,g.s)
        phase.cast=clip((k+.274-lag)/.957)*smooth(.005,.33,g.v)*close*aligned
        phase.tension=smooth(1674.23,1675,g.s)
        phase.snap=0
        phase.age=0
      }
      start.set(...line.exit).applyMatrix4(boat.matrixWorld)
      if(side>0){
        // After a sideways knock a fairlead can be momentarily abreast of a
        // bollard. Wait for the stern to swing clear before paying out a loop.
        const open=1-smooth(3.972,4.175,start.x)
        const able=1-smooth(.682,.775,g.x)
        const struck=g.bump>(g.recoil??g.bump)
        const delay=.09+lag*.172
        const clearance=struck?clip((t-g.bump-delay)/.747):1
        phase.cast=Math.min(phase.cast*open*able,clearance)
        phase.tension*=smooth(.53,.984,phase.cast)
      }
      line.draw(start,phase,t)
    }
    return pressure
  }
  return {update}
}

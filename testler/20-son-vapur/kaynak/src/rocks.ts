import * as T from 'three'
import {center,rocks,smooth} from './route'
import {mineral} from './air/rocks/mineral'
import {breezes} from './air/rocks/spray'
import {type State,time} from './sim'
import {formation} from './air/rocks/formation'

export function skerries(scene:T.Scene){
  const field=new T.Group()
  field.name='Sis geçidi • kayalıklar'
  scene.add(field)
  const spray=breezes()
  const shoals=rocks.map(([s,dx,r],i)=>{
    const x=center(s)+dx
    const {stone,chips,light}=formation(i,r,Math.sign(dx))
    const {material:mat,response}=mineral(light,Math.sign(dx))
    const root=new T.Group()
    root.position.set(x,0,-s)
    root.name='Kayalık '+(i+1)
    field.add(root)
    function make(geometry:T.BufferGeometry){
      const block=new T.Mesh(geometry,mat)
      block.castShadow=block.receiveShadow=true
      root.add(block)
      return block
    }
    make(stone)
    const crown=chips?make(chips):null
    const fog=spray.around(root,r)
    return {root,crown,s,x,i,response,fog}
  })
  return (g:State)=>{
    const t=time(g)
    field.visible=g.s>775&&g.s<1880
    if(!field.visible)return
    spray.ship.set(g.x,-g.s,Math.cos(g.a),Math.sin(g.a))
    spray.front.set(g.hx,-g.hs,(t-g.horn)*55,1-smooth(3.07,5.4,t-g.horn))
    const density=scene.fog instanceof T.FogExp2?scene.fog.density:.006
    for(const {root,crown,s,i,response,x,fog} of shoals){
      root.visible=Math.abs(g.s-s)<377
      if(!root.visible)continue
      const age=t-g.horn-Math.hypot(s-g.hs,x-g.hx)/55
      response.set(smooth(-.067,.24,age)*(1-smooth(1.2,3.21,age)),55*age,Math.atan2(g.hs-s,x-g.hx),response.w)
      fog(x,s,t,density,1-smooth(100,174,Math.abs(s-g.s)))
      if(crown)crown.position.y=.053*Math.sin(t*1.72+i)
    }
  }
}

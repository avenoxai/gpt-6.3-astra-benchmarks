import * as T from 'three'
import { craft,v } from './craft'
import { surfaces } from './surfaces'
import { promenade } from './promenade'
import { rigging } from './rig'
import { hull } from './hull'
import { bridge } from './bridge'

export function createFerry(){
  const root=new T.Group()
  root.name='Sefa • İstanbul'
  const eye=v(0,6.14,-3.86), porthole=v(3.11,1.28,-1.32)
  const b=craft(root,surfaces())
  const helm=bridge(b),fenders=hull(b)
  promenade(b)
  const {stacks,flag}=rigging(b)
  b.batch()
  function update(t:number,speed:number,rudder:number,heading:number,windX:number,windZ:number,dock:number){
    helm(speed,rudder,heading)
    fenders(t,dock)
    flag(t,speed,windX,windZ)
  }
  update(0,0,0,0,0,0,0)
  return {root,eye,stacks,porthole,update}
}

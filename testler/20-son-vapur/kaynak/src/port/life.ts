import {cafes} from './life/cafe'
import {departure} from './life/porter'
import * as T from 'three'
import {lacquer} from './life/workshop'
import {tram} from './life/tram'

export function harbourLife(root:T.Group,clock:T.Vector4){
  const mat=lacquer(clock)
  const cross=tram(root,mat)
  const attend=departure(root,mat)
  const street=cafes(root,mat,clock)
  function update(t:number,x:number,s:number){
    street.update(x,s)
    attend(t,x,s)
    cross(t,x,s)
  }
  return {cafe:street.cafe,update}
}

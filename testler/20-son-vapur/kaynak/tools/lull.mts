import {face} from './grid.mjs'
import {smooth} from '../src/route'
import {time,type State} from '../src/sim'
export function lull(g:State,id=0){
 const x=.37,z=-(g.childS??g.s),a=time(g)-g.child
 const u=smooth(1.26,4.6,a),inlet=1-smooth(-.38,2.52,a)

 if(id===2){
  return face([x-5.28+1.3*u+4.0*inlet,5.2+2.26*u+3.56*inlet,z+26.83-.24*u-6.73*inlet],
   [x-12.32+.74*u+.18*inlet,2.84+2.78*u-3.53*inlet,z+2.4+.31*inlet],41.5+3.7*inlet)
 }
 if(id===3){
  return face([x-4.45+.93*u-8.6*inlet,5.46+2.22*u-3.51*inlet,z+26.92-.74*u-5.3*inlet],
   [x-12.96+1.13*u-.74*inlet,2.83+2.73*u-2.2*inlet,z+2.28+1.72*inlet],40.42-3.6*inlet)
 }
 if(id===5){
  // Start at the lower saloon, in the wake. Show what is lifting the
  // cloud before following it, then leave space for the mother's entrance.
  const ebb=1-smooth(-.62,2.74,a)
  return face([x-5.34+1.46*u-5.49*ebb,5.36+2.22*u-2.67*ebb,z+27.66-.88*u-3.87*ebb],
   [x-12.52+.61*u-.87*ebb,2.76+2.86*u-1.61*ebb,z+2.34+1.03*ebb],40.57-2.19*ebb)
 }
 if(id===4){
  return face([x-6.2+2.2*u-1.8*inlet,5.35+2.22*u+2.21*inlet,z+27.7-.92*u-8.3*inlet],
   [x-12.42+.52*u-.52*inlet,2.75+2.92*u-2.34*inlet,z+2.35+2.4*inlet],40.5-3.52*inlet)
 }
 return face([x-6.2+2.2*u,5.35+2.22*u,z+27.7-.92*u],
             [x-12.42+.52*u,2.75+2.92*u,z+2.35],40.5)
}

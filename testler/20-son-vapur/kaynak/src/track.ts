import {duration} from './opening'
import {time,arch,mist,bearing,type State} from './sim'
import {wind,smooth} from './route'
import type {AudioFrame} from './sound'
import {adult,young} from './whale/motion'

export function audioFrame(g:State):AudioFrame{
 const t=time(g),w=wind(g.x,g.s,t),intro=t+duration
 const near=bearing(g)
 const to=(x:number,s:number)=>Math.sin(Math.atan2(x-g.x,s-g.s)-g.a)
 // Navigation always follows the ship's bow, even during a mouse glance.
 const far=to(5.45,1680)
 const fog=mist(g)
 const dock=g.arrival<0?-1:t-g.arrival,finale=g.mother<0?-1:t-g.mother
 const singer=finale>=0?adult(g):g.child>=0?young(g):null
 return {
  t:intro,intro:g.n<0?intro:-1,speed:g.v,rudder:g.r,wind:Math.hypot(w.x,w.z),boost:g.boost,
  arch:arch(g),fog,pan:Math.sin(near),behind:Math.cos(near)<0,beacon:far,
  since:g.n<0||dock>=0?1000:t-g.horn,range:Math.hypot(5.45-g.x,1680-g.s),
  voice:singer?to(singer.x,-singer.z):0,
  calf:g.child<0?-1:t-g.child,answer:g.call<0?-1:t-g.call,
  cue:g.cue,impact:g.impact,moored:dock>=0&&g.child<0,thrust:g.prev&2?-1:g.prev&1?1:0,
  dock,finale,channel:smooth(975,1090,g.s)*(1-smooth(1640,1670,g.s)),
  music:g.n<0?(intro<3.6?0:intro<8?.23:0):g.mother>=0&&g.v<3?0:.75
 }
}

import {glints} from './trail'
import {foam} from './foam'
import * as T from 'three'
import {time,type State} from '../sim'
import {turbulence} from '../turbulence'
import {physique} from './spine'
import {pattern,perfume} from './skin'
export function pod(geo:T.BufferGeometry,scene:T.Scene,sky:Record<string,T.IUniform>){
 const reunion={value:1000},answer={value:1000},clock={value:0},child={value:0},mother={value:0}
 const base={reunion,field:{value:turbulence()},enamel:{value:perfume()},...sky,t:clock}
 const little=physique(geo,pattern,{...base,answer,age:child,scale:{value:1.35}})
 const matriarch=physique(geo,pattern,{...base,answer:{value:1000},age:mother,scale:{value:10.15}})
 little.skin.name='Yankı';matriarch.skin.name='İki Işık'
 scene.add(little.skin,matriarch.skin)
 const small=foam(scene,little,false),high=foam(scene,matriarch,true)
 const childTail=glints(scene,little,false),motherTail=glints(scene,matriarch,true)
 return (g:State,height:number)=>{
  small(g,height);high(g,height)
  clock.value=time(g);child.value=clock.value-g.child;mother.value=clock.value-g.mother
  reunion.value=g.mother>=0?mother.value:1000
  answer.value=clock.value-(g.whistle??-1000)
  little.skin.visible=g.child>=0
  matriarch.skin.visible=g.mother>=0
  if(little.skin.visible)childTail(g,height,child.value)
  else childTail.hide()
  if(matriarch.skin.visible)motherTail(g,height,mother.value)
  else motherTail.hide()
 }
}

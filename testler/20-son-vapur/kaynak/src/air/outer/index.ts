import * as T from 'three'
import {smooth} from '../../route'
import {time,type State} from '../../sim'
import {turbulence} from '../../turbulence'
import {hull} from './boat'
import {floats} from './surface'
import {rower} from './rower'
import {contact} from './contact'

function paint(){
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68,metalness:.012})
 const clock={value:0}
 const crosswind={value:new T.Vector2()}
 material.onBeforeCompile=s=>{
  s.uniforms.grain={value:turbulence()}
  s.uniforms.flame=clock
  s.uniforms.cloth= crosswind
  s.vertexShader='uniform vec2 cloth; attribute vec2 finish; varying vec2 trim; varying vec3 boatPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    if(position.y>1.65 && position.y<2.09 && position.z>1.03 && abs(position.x)>.78){
     float flutter=sin(4.66*position.z-5.36*cloth.x)+.4*cos(8.32*position.z-3.09*cloth.x);
     float hem=(1.-smoothstep(1.8,2.06,position.y));
     transformed.x+=.007*hem*(cloth.y+flutter);
     transformed.y+=.013*hem*flutter;
    }
    trim=finish;boatPos=position;`)
  s.fragmentShader='uniform float flame; uniform sampler2D grain; varying vec2 trim; varying vec3 boatPos;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 st=vec2(boatPos.z*.024,boatPos.y*.52+boatPos.x*.15);
   vec4 grainColor=texture2D(grain,st);
   float wood=(grainColor.g-.5)*.29+(grainColor.r-.5)*.36;
   diffuseColor.rgb*=1.+wood*trim.y;
   diffuseColor.rgb*=.72+.28*smoothstep(.1,.77,boatPos.y);`)
   .replace('#include <opaque_fragment>',`
   vec3 toLamp=vec3(0.,1.8,1.15)-boatPos;
   float d2=dot(toLamp,toLamp);
   outgoingLight+=flame*(vec3(1.,.37,.065)*diffuseColor.rgb*1.48+vec3(.067,.013,.003))/(.32+d2);
   outgoingLight+=flame*trim.x*vColor.rgb;
   #include <opaque_fragment>`)
 }
 return {material,clock,crosswind}
}
// Returning toward the small headland north of Sukemerleri. Only the clock
// drives this crossing, never steering, score, arrival or camera choice.
export function outerLife(scene:T.Scene){
 const {material,clock,crosswind}=paint()
 const row=rower(),h=new T.Group(),float=floats(),mist=contact()
 h.name='Kıyı sandalı'
 const boat=new T.Mesh(hull(),material)
 boat.onBeforeRender=(_renderer,_scene,camera)=>{
  const geo=boat.geometry
  geo.setDrawRange(0,camera.position.distanceToSquared(h.position)>46*46?geo.userData.farCount:Infinity)
 }
 h.add(boat,new T.Mesh(row.geometry,material),mist.mesh)
 scene.add(h)
 const x0=130,s0=881,heading=-2.51,start=78,distance=11.65
 return (g:State)=>{
  const range=Math.hypot(g.x-x0,g.s-s0)
  h.visible=range<326
  if(!h.visible)return
  const t=time(g),phase=1.99*t+.15*Math.sin(.773*t)
  const progression=smooth(start,start+33,t)
  const drive=4*progression*(1-progression)
  const travel=distance*progression+.16*Math.sin(phase)*drive
  const x=x0+Math.sin(heading)*travel,s=s0+Math.cos(heading)*travel
  const a=heading+.03*Math.sin(t*.531)+.016*Math.cos(t*1.64)
  const wave=float(g,h,x,s,a,phase)
  crosswind.value.set(t,wave.gust)
  row.stroke(phase,drive,wave)
  mist.mesh.visible=range<211
  mist.update(g,drive,phase)
  clock.value=1+.042*Math.cos(t*12.8+.19*wave.gust)+.03*Math.sin(t*8.27)
 }
}

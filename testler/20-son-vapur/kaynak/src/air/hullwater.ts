import * as T from 'three'
import {random,smooth} from '../route'
import {time,type State} from '../sim'
import {turbulence} from '../turbulence'

// Dynamic, low-angle illumination from the two bright wakes. Project only onto the lower band.
export function underlight(root:T.Group){
 const light={value:new T.Vector4()}
 const field={value:turbulence()}
 const affected=new Set<T.Material>()
 root.traverse(obj=>{
  if(!(obj instanceof T.Mesh))return
  const mat=obj.material as T.MeshStandardMaterial
  if(!['Sac','Vişne çürüğü','Fildişi mine','Sarı döküm'].includes(mat.name)||affected.has(mat))return
  affected.add(mat)
  mat.onBeforeCompile=s=>{
   s.uniforms.dapple=field;s.uniforms.run=light
   s.vertexShader='varying vec3 plate; varying vec3 limit;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    plate=position;
    limit=(modelMatrix*vec4(position,1.)).xyz;
   `)
   s.fragmentShader='varying vec3 plate; varying vec3 limit;uniform vec4 run; uniform sampler2D dapple;\n'+s.fragmentShader
    .replace('#include <opaque_fragment>',`
    if(plate.y<2.13&&limit.y<2.85){
      float stern=smoothstep(4.,8.9,plate.z);
      float low=1.-smoothstep(.36,2.16,plate.y);
      float time=run.x;
      vec2 q=vec2(plate.z*.12-time*.23,plate.x*.163);
      vec4 waves=texture2D(dapple,q*.32+plate.y*.013);
      vec4 detail=texture2D(dapple,q*.67+.04*waves.rg+.071*plate.y);
      float wash=waves.g*.42+detail.r*.41+detail.b*.17;
      float flecks=pow(max(0.,1.-abs(.58-wash)*1.65),10.);
      float d=max(.0,limit.y-.23);
      float reflected=run.y*stern*(.43+.19*run.z)*exp(-1.87*d);
      float stream=exp(-abs(plate.y-.012+(wash-.5)*.25)*6.8);
      vec3 amber=vec3(1.,.374,.063)*(.052+.118*wash+.11*flecks+.069*stream);
      outgoingLight+=amber*reflected*low;
      float bow=1.-smoothstep(-10.,-4.9,plate.z);
      outgoingLight+=vec3(.021,.039,.090)*(.24+.36*run.y+bow*run.y)*low*(.37+.56*wash+.14*flecks);
      outgoingLight+=vec3(.096,.047,.021)*stream*run.y*bow;
    }
    #include <opaque_fragment>
    `)
  }
 })
 return (g:State)=>{
  const energy=smooth(.57,6.7,Math.abs(g.v))
  light.value.set(time(g),energy,g.boost,0)
 }
}

// An accelerated fan at the bow. Locate each impact in the history of the real hull,
// then let the particles travel independently in world space under drag and gravity.
export function bowWave(scene:T.Scene,params:URLSearchParams){
 const count=1840
 const geom=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const prop=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 geom.setAttribute('position',pos);geom.setAttribute('spray',prop)
 const seed=random(6342)
 const grains=Array.from({length:count},()=>[seed(),seed(),seed(),seed(),seed(),seed(),seed()])
 const uniforms={res:{value:1080},field:{value:turbulence()}}
 const sys=new T.Points(geom,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float res;
   attribute vec4 spray;
   varying vec4 grain;
   void main(){
     vec4 eye=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp(res*spray.x*projectionMatrix[1][1]/max(-eye.z,.24),1.,168.);
     grain=spray;
     grain.y*=smoothstep(1.72,4.23,-eye.z);
   }`,
  fragmentShader:`
   uniform sampler2D field;
   varying vec4 grain;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float r=length(p);
    vec4 n=texture2D(field,gl_PointCoord*.37+grain.ww);
    float a=1.-smoothstep(.03,.489,r+.16*(n.g-.5));
    float bright=grain.z;
    vec3 lit=mix(vec3(.134,.193,.344),vec3(.58,.58,.68),n.r);
    vec3 sun=vec3(1.83,.677,.143);
    vec3 col=mix(lit,sun,bright*.86);
    gl_FragColor=vec4(col,a*grain.y*(.46+.81*n.g));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 sys.name='Baş omuzluk • serpinti';sys.renderOrder=5;sys.frustumCulled=false
 scene.add(sys)
 return (g:State,height:number)=>{
  sys.visible=g.wake.length>=3&&g.v>1.8&&!params.has('dry')
  if(!sys.visible)return
  uniforms.res.value=height
  const power=smooth(1.8,9.63,g.v)
  const t=time(g),phase=g.n%5
  let n=0
  for(let i=0;i<count;i++){
   const [delay,a,b,c,d,e,h]=grains[i]
   const u=(t/(.72+.53*e)+delay)%1
   const since=u*(.72+.53*e)
   const f=1+(since*60-phase)/5
   const k=Math.floor(f),r=f-k
   if(k+1>=g.wake.length)continue
   const prev=k===0?[g.x,g.s,g.a,g.v]:g.wake[k-1],next=g.wake[k]
   const x=prev[0]+(next[0]-prev[0])*r,s=prev[1]+(next[1]-prev[1])*r
   const angle=prev[2]+Math.atan2(Math.sin(next[2]-prev[2]),Math.cos(next[2]-prev[2]))*r
   const sign=i%2===0?1:-1
   const spread=(1.3+(1-Math.exp(-5.71*since))*(1.83+a*.51)+2.17*since*(b+.11))*sign
   const trough=-11.436+.67*d-since*1.342
   const cs=Math.cos(angle),sn=Math.sin(angle)
   const fall=since*since*3.66
   const y=-.18+g.boost*.46+c*.17+since*(1.18+2.58*d*d)-fall
   const mask=smooth(.02,.19,u)*(1-smooth(.28,.97,u))*power
   if(y<-.8||mask<.005)continue
   const drop=h<.46
   pos.setXYZ(n,x+spread*cs-trough*sn,y,-s+spread*sn+trough*cs)
   prop.setXYZW(n,(drop?.012+.027*e:.093+.293*(a+u))*(.53+.57*power),mask*(drop?.35:.032),drop?.42+.57*e:.068*d,c)
   n++
  }
  pos.needsUpdate=prop.needsUpdate=true;geom.setDrawRange(0,n)
 }
}

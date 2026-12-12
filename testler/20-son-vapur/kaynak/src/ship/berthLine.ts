import * as T from 'three'
import {smooth} from '../route'

const TAU=2*Math.PI
const {sin,cos}=Math
const V=T.Vector3
const head=169,eye=65,total=head+eye,sides=18
const sin0=Array.from({length:sides+1},(_,i)=>sin(i*TAU/sides))
const cos0=Array.from({length:sides+1},(_,i)=>cos(i*TAU/sides))

// Braided hemp with a narrow tracer and short fibres. UVs run in metres along the cable.
export function hemp(){
  let yarn:T.Texture|null=null
  if(typeof document!=='undefined'){
    const w=384,h=192
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const c=canvas.getContext('2d')!,image=c.createImageData(w,h)
    const d=image.data
    let seed=77119
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const t=i/w,u=j/h
      const twist=TAU*(u+t*3)
      const ridge=Math.pow(.5+.5*cos(twist),.36)
      const grain=.049*cos(16*twist-TAU*t*3)+.031*sin(41*twist+TAU*t*11)
      const fleck=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5)*.216
      const mark=1-.31*Math.pow(.5+.5*cos(twist+2.6),44)
      const level=(.519+.458*ridge+fleck+grain)*mark
      const p=(j*w+i)*4
      d[p]=245*level;d[p+1]=191*level;d[p+2]=117*level;d[p+3]=255
    }
    c.putImageData(image,0,0)
    yarn=new T.CanvasTexture(canvas)
    yarn.wrapS=yarn.wrapT=T.RepeatWrapping
    yarn.colorSpace=T.SRGBColorSpace
    yarn.anisotropy=4
  }
  const m=new T.MeshStandardMaterial({map:yarn,bumpMap:yarn,bumpScale:.002,roughness:.821,
    emissiveMap:yarn,emissive:0xffc382,emissiveIntensity:.118,vertexColors:true})
  const free=m.clone()
  // The loose surface fibres catch the deck lights. Preserve that highlight when
  // the complete line is only two pixels across in the chase camera.
  free.onBeforeCompile=program=>{
    program.fragmentShader=program.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float scatter = smoothstep(8.,21.,vViewPosition.z);
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.13,.642,.223) * scatter;
    `)
  }
  m.name='Üç kollu kenevir'
  free.name='Üç kollu kenevir • palamar'
  return {fixed:m,free}
}

export type Fastening={
  // Cast phase. 0 on the vessel, 1 seated on the quay post.
  cast:number
  tension:number
  snap:number
  age:number
}

export function hawser(mat:T.Material,post:T.Vector3,r:number,phase:number){
  const shape=new T.BufferGeometry()
  const count=(total+1)*(sides+1)
  const position=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const normal=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const tint=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
  const index:number[]=[]
  for(let i=0;i<total;i++)for(let j=0;j<sides;j++){
    const a=i*(sides+1)+j,b=a+sides+1
    index.push(a,a+1,b,b,a+1,b+1)
  }
  shape.setIndex(index)
  for(const [k,v] of Object.entries({position,normal,color:tint,uv}))shape.setAttribute(k,v)
  const mesh=new T.Mesh(shape,mat)
  mesh.name='Palamar • '+(-post.z)
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.castShadow=mesh.receiveShadow=true
  const path=Array.from({length:total+1},()=>new V())
  const arc=new Float32Array(total+1)
  const tangent=new V(),frame=new V(),binormal=new V()
  const delta=new V(),forward=new V(),side=new V(),moving=new V(),knot=new V()
  const white=new T.Color(0xfff9d6),red=new T.Color(0xc53323),blue=new T.Color(0x274362)
  const twist=new T.Color()
  const bank=Math.sign(post.x)

  function draw(start:T.Vector3,p:Fastening,t:number){
    mesh.visible=p.cast>.004
    if(!mesh.visible)return
    // Local coordinates keep sub-centimetre detail stable at the far pier.
    mesh.position.copy(start)
    delta.copy(post).sub(start)
    forward.set(delta.x,0,delta.z).normalize()
    if(forward.lengthSq()<.1)forward.set(1,0,0)
    side.set(-forward.z,0,forward.x)
    const distance=delta.length()
    const traveling=smooth(.006,.741,p.cast)
    const raiseAt=.291+.178*smooth(.892,2.65,Math.hypot(delta.x,delta.z))
    const raised=smooth(.013,raiseAt,p.cast)*(1-smooth(.764,.999,p.cast))
    const flutter=Math.sin(Math.PI*traveling)
    const bloom=smooth(.029,.52,p.cast)
    const eyeRadius=(.242+.088*raised)*bloom
    const height=Math.max(3.946,post.y+.968)-start.y
    moving.copy(delta).multiplyScalar(traveling)
    moving.y=delta.y*traveling+(height-delta.y*traveling)*raised+.675*flutter
    // Guide the bight outboard of the handrail as it clears the aft fairlead.
    moving.addScaledVector(side,(.228-.327*traveling)*flutter*Math.sign(side.x*post.x))
    knot.copy(moving).addScaledVector(forward,-2.19*eyeRadius)
    knot.y-=.071*bloom
    const slack=1-p.tension
    const sag=Math.min(.35,distance*.034)*(.192+.995*slack)*traveling
    const lift=flutter*Math.min(1.04,distance*.137)
    for(let i=0;i<=head;i++){
      const s=i/head,k=.25*s+.75*s*s*(3-2*s),envelope=4*k*(1-k)
      const residual=.017*sin(t*3.8-k*4+phase)*slack
      const wave=p.snap*.15*sin(29*p.age-9*k+phase)
      const strand=path[i].copy(knot).multiplyScalar(k)
      strand.y+=envelope*(lift-sag+traveling*(residual+wave))
      strand.addScaledVector(side,envelope*traveling*(.037*slack*sin(t*2.4+phase)+wave*.38))
      // Lead around the roller, easing from the outboard tangent into the long span.
      const l=k*distance*traveling
      const turn=(1-smooth(.243,.856,l))*smooth(.21,.832,distance*traveling)*(1-k)
      strand.x+=bank*turn*(1-Math.exp(-l*18))*.089
      strand.z*=1-.975*turn*(1-smooth(0,.136,l))
    }
    // A spliced eye rises over the brass cap before settling against the shaft.
    for(let i=1;i<=eye;i++){
      const a=TAU*i/eye,x=cos(a),y=sin(a)
      path[head+i].copy(moving).addScaledVector(forward,-eyeRadius*x*(x>0?1+1.19*x:1))
        .addScaledVector(side,eyeRadius*y*Math.sqrt(1-.798*Math.max(x,0)**2))
      path[head+i].y+=-.071*bloom*Math.max(0,x)+.035*bloom*y+.19*flutter*y
    }
    // Keep the whipping clear of intermediate piles, especially under side slip.
    for(let i=0;i<=total;i++){
      const q=path[i],z=q.z+start.z
      const closest=6*Math.round(z/6)
      if(closest===post.z||Math.abs(z-closest)>1.92)continue
      const width=.522*(1-smooth(.11,1.92,Math.abs(z-closest)))
      const offset=Math.max(0,(q.x+start.x)*bank-(4.35-width))
      const ease=(1-smooth(3.63,4.23,q.y+start.y))*smooth(0,.12,i/head)
      q.x-=ease*offset*bank
    }
    for(let i=1;i<=total;i++)arc[i]=arc[i-1]+path[i].distanceTo(path[i-1])
    frame.set(0,1,0)
    const thickness=r*smooth(.004,.141,p.cast)*(1-.081*p.tension)
    for(let i=0;i<=total;i++){
      const q=path[i],length=arc[i]
      tangent.subVectors(path[Math.min(total,i+1)],path[Math.max(i-1,0)]).normalize()
      if(tangent.lengthSq()<.5)tangent.copy(forward)
      // Parallel transport. Rebuilding from the fairlead every tick also supports direct seeks.
      frame.addScaledVector(tangent,-frame.dot(tangent))
      if(frame.lengthSq()<.01)frame.copy(side).addScaledVector(tangent,-side.dot(tangent))
      frame.normalize()
      binormal.crossVectors(tangent,frame)
      const near=arc[head]-length
      // Two whipped sections with black end seizings. Colour and raised profile are
      // continuous in arc length, so the whipping cannot jump by a full ring.
      const distanceToEnd=near>.542&&length<.53
          ?Math.min(length-.218,.521-length):Math.min(.399-near,near+.039)
      const serving=smooth(-.027,.018,distanceToEnd)
      const seizing=1-smooth(.052,.076,distanceToEnd)
      const dye=twist.copy(white).lerp(red,serving).lerp(blue,seizing*serving)
      const radius=thickness*(1-.18*smooth(-.023,.09,-near)+serving*(.189+.038*sin(length*TAU/.034)))
      const pulse=length*TAU/.236
      for(let j=0;j<=sides;j++){
        const idx=i*(sides+1)+j,u=cos0[j],v=sin0[j]
        const coil=1+(1-serving)*.086*(cos(3*TAU*j/sides+pulse)-1)
        const x=u*frame.x+v*binormal.x,y=u*frame.y+v*binormal.y,z=u*frame.z+v*binormal.z
        position.setXYZ(idx,q.x+x*radius*coil,q.y+y*radius*coil,q.z+z*radius*coil)
        normal.setXYZ(idx,x,y,z)
        tint.setXYZ(idx,dye.r,dye.g,dye.b)
        uv.setXY(idx,j/sides,length/.236)
      }
    }
    position.needsUpdate=normal.needsUpdate=tint.needsUpdate=uv.needsUpdate=true
  }
  return {mesh,draw}
}

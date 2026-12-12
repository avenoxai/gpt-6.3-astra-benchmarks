import * as T from 'three'
import {wind,smooth,random} from '../route'
import {type Anchor,type Lights,PI,sin,cos} from './blocks'
import {lamps} from './surfaces'

function paintSilk(blue:boolean,signal:boolean){
  const tex=document.createElement('canvas')
  const scale=signal?2:1
  tex.width=1024*scale;tex.height=768*scale
  const g=tex.getContext('2d')!
  g.scale(scale,scale)
  const r=random(1993)
  const dye=signal?(blue?'#10b7aa':'#f4921a'):(blue?'#116373':'#b02c22')
  const ink=blue?'#112f46':'#6d1723'
  const light=signal?(blue?'#bbffe3':'#fff073'):(blue?'#9dddce':'#fe9953')
  const cream='#ffda94'
  g.fillStyle=dye;g.fillRect(0,0,1024,768)
  function circle(x:number,y:number,d:number,c:string){
    g.beginPath();g.arc(x,y,d,0,PI*2);g.fillStyle=c;g.fill()
  }
  for(let j=11;j>=0;j--){
    const x=270+52*j
    for(let i=-1;i<11;i++){
      const y=i*82+j%2*41
      circle(x,y,46,ink);circle(x,y,39,light);circle(x-8,y,36,dye)
      g.fillStyle=cream;g.fillRect(x+11,y-2,12,4)
    }
  }
  g.fillStyle=dye;g.fillRect(0,0,241,768)
  g.fillStyle=cream;g.fillRect(0,0,17,768)
  g.fillStyle=ink;g.fillRect(23,0,9,768)
  for(const y of [192,576]){
    g.beginPath();g.ellipse(219,y,59,147,0,-PI/2,PI/2)
    g.lineWidth=12;g.strokeStyle=cream;g.stroke()
    circle(130,y,91,ink);circle(130,y,78,cream);circle(130,y,61,light)
    circle(119,y,49,'#112234');circle(100,y+26,13,'#fff3cd')
    for(const a of [-1,1]){
      g.strokeStyle=cream;g.lineWidth=6
      g.beginPath();g.moveTo(720,y)
      g.quadraticCurveTo(872,y+a*59,1024,y+a*120);g.stroke()
      g.strokeStyle=ink;g.lineWidth=13
      g.beginPath();g.moveTo(735,y+a*22)
      g.quadraticCurveTo(857,y+a*99,1024,y+a*147);g.stroke()
    }
  }
  for(let x=0;x<1024;x+=4){
    g.fillStyle='rgba(255,238,209,'+(.015+r()*.11)+')';g.fillRect(x,0,1,768)
  }
  for(let y=0;y<768;y+=3){
    g.fillStyle='rgba(59,20,24,'+(.1*r()+.05)+')';g.fillRect(0,y,1024,1)
  }
  if(signal){
    // Hand-worked rings and two stitches at the mouth seam. Reuse the
    // same small bias between thread and dye at every scale.
    g.lineCap='round'
    function stitch(col:string,offset:number,weight:number){
      g.lineWidth=weight;g.strokeStyle=col
      for(const y of [192,576]){
        for(const radius of [85.1,96.4]){
          for(let k=0;k<84;k++){
            const a=(k+.07*r())*2*PI/84
            const rr=radius+(r()-.5)*.87
            g.beginPath();g.arc(130,y+offset,rr,a,a+.045+.008*r());g.stroke()
          }
        }
      }
      for(const x of [4.2,13,29])for(let j=1;j<768;j+=6){
        g.beginPath();g.moveTo(x-.3,j+offset);g.lineTo(x+.21,j+3.06+offset);g.stroke()
      }
    }
    stitch('rgba(38,12,10,.52)',.81,1.3)
    stitch('rgba(255,219,134,.83)',0,.94)
    for(const y of [192,576]){
      g.lineWidth=.59
      for(let i=0;i<410;i++){
        const a=r()*PI*2
        g.strokeStyle=i%3?'rgba(100,47,19,.23)':'rgba(246,218,114,.61)'
        const u=63+1.5*r(),v=66+11*r()
        g.beginPath();g.moveTo(130+u*sin(a),y+u*cos(a));g.lineTo(130+v*sin(a),y+v*cos(a));g.stroke()
      }
    }
  }
  const map=new T.CanvasTexture(tex)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// A tube left open at both ends. Narrowing the tail and splitting its distal edge
// lets the fin flaps move with less inertia than the main body.
function cloth(n=24,m=32){
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
  for(let i=0;i<=m;i++){
    const u=i/m
    const rear=smooth(.67,1,u)
    const radius=.4+.097*sin(PI*u*1.62)-.162*u
    for(let j=0;j<=n;j++){
      const a=2*PI*j/n
      const x=sin(a)*radius*(1-.71*rear)
      const y=cos(a)*(radius+.35*rear)
      const z=4.28*u+rear*(Math.abs(cos(a))-.42)*1.06
      xyz.push(x,y,z)
      uv.push(u,j/n)
      if(i<m&&j<n){
        const p=i*(n+1)+j
        indices.push(p,p+n+1,p+1,p+1,p+n+1,p+n+2)
      }
    }
  }
  // Three short guy ropes attach the open mouth to its pivot.
  for(let i=0;i<3;i++){
    const index=xyz.length/3
    const a=i*2*PI/3
    const x=.402*sin(a),y=.402*cos(a),dx=.012*cos(a),dy=-.012*sin(a)
    xyz.push(-dx,-dy,-.513,dx,dy,-.513,x+dx,y+dy,0,x-dx,y-dy,0)
    uv.push(.006,.0,.009,.0,.009,.07,.006,.07)
    indices.push(index,index+1,index+2,index,index+2,index+3)
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return shape
}

const fabric=cloth(),largeSilk=cloth(80,52)
const deform=`
  vec3 transformed=position;
  float phase=instanceMatrix[3].x*.51+instanceMatrix[3].z*.023;
  float v=max(0.,position.z*.228);
  float w=position.z*2.17-time*4.79-phase+signalScale*length(instanceMatrix[2].xyz);
  float q=.111*sin(w)+.073*sin(w*.42+time*.69);
  transformed.xy*=1.+.037*sin(w+position.y*8.)+.026*cos(dot(position.xy,vec2(17.,13.)));
  transformed.x+=max(position.z,0.)*q;
  transformed.y+=position.z*(.031*sin(w*.52-time*.31)-.049)+.073*sin(w*1.77)*v;
  transformed.z+=smoothstep(.59,1.,v)*position.y*.19*cos(w);
`
function streamer(root:T.Group,blue:boolean,list:Anchor[],signal=false){
  const items=list.filter(o=>o.kind===+blue+(signal?2:0))
  const map=paintSilk(blue,signal)
  const clothMat=new T.MeshLambertMaterial({
    map,side:T.DoubleSide,emissive:signal?0:blue?0x09202e:0x391209,emissiveIntensity:.54
  })
  const t={value:0}
  clothMat.onBeforeCompile=shader=>{
    shader.uniforms.time=t
    // Use one shader for both sizes. Delay the large silk's wave by its
    // stretched length and let some sky colour through its backlit weave.
    shader.uniforms.signalScale={value:+signal}
    const head='uniform float signalScale;\n'
    shader.fragmentShader=head+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        if(signalScale<.5&&!gl_FrontFacing)diffuseColor.rgb=vec3(.084,.02,.016)+diffuseColor.rgb*.025;
      `)
      .replace('#include <opaque_fragment>',`
        if(signalScale>.5){
          float fold=.77+.23*cos(vMapUv.y*6.283);
          float rib=sin(vMapUv.y*69.11504+vMapUv.x*7.6);
          float rim=1.-smoothstep(.0,.042,vMapUv.x);
          float warp=1.-smoothstep(.000061,.00074,fwidth(vMapUv.x));
          vec2 twill=vMapUv*vec2(760.,524.)*6.283185;
          float fibre=.48*cos(twill.x)+.38*cos(twill.y)+.14*cos(twill.x+twill.y);
          float glint=pow(.5+.5*sin(vMapUv.y*12.56637+.49*vMapUv.x+1.25),9.);
          outgoingLight+=diffuseColor.rgb*(.037*warp*fibre+.051*glint+.068*rim);
          outgoingLight+=.58*diffuseColor.rgb;
          outgoingLight*=gl_FrontFacing?(fold+.029*rib):.098;
        }
        #include <opaque_fragment>
      `)
    shader.vertexShader=head+'uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',deform)
  }
  const mesh=new T.InstancedMesh(signal?largeSilk:fabric,clothMat,items.length)
  mesh.name=signal?(blue?'Turkuaz tulum':'Altın tulum'):(blue?'Lacivert tulum':'Mercan tulum')
  mesh.frustumCulled=false
  root.add(mesh)
  return {items,t,mesh,signal}
}

function lampsGlow(root:T.Group,sites:Anchor[],clock:T.Vector4){
  const m=new T.ShaderMaterial({
    uniforms:{harbourClock:{value:clock}},
    depthWrite:false,blending:T.AdditiveBlending,transparent:true,
    vertexShader:lamps+`
    varying vec2 q;
    varying float brightness;
    void main(){
      vec3 lamp=instanceMatrix[3].xyz;
      vec4 eye=viewMatrix*vec4(lamp,1.);
      float k=instanceMatrix[0][0];
      // The bevel projects 0.43 radii. Keep the soft halo in front of
      // that edge in low shots, including when the eye looks up at it.
      eye.xyz+=normalize(-eye.xyz)*k*(lamp.z< -1590.?.60:.41);
      q=position.xy*2.;
      eye.xy+=q*2.91*k;
      float reach=length(eye.xyz);
      brightness=(lamp.z< -1590.?1.53:1.)*lampEnergy(lamp.z)*(1.-smoothstep(90.,212.,reach));
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:`
    varying vec2 q;
    varying float brightness;
    void main(){
      float d=length(q);
      float g=(.67*exp(-12.*d)+.073*exp(-3.*d)+.062*exp(-58.*abs(q.y)-6.*abs(q.x)))*(1.-smoothstep(.5,1.,d));
      gl_FragColor=vec4(1.,.49,.115,brightness*g);
    }`
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),m,sites.length)
  mesh.name='Gaz halesi'
  mesh.frustumCulled=false
  root.add(mesh)
  return mesh
}

export function motion(root:T.Group,list:Lights,clock:T.Vector4){
  const glares=lampsGlow(root,list.lamps,clock)
  const silk=[false,true].flatMap(signal=>[streamer(root,false,list.fish,signal),streamer(root,true,list.fish,signal)])
  const paper=new T.MeshLambertMaterial({emissive:0x842504,emissiveIntensity:.61})
  const bands=document.createElement('canvas')
  bands.width=192;bands.height=256
  const paperBrush=bands.getContext('2d')!
  paperBrush.fillStyle='#ffeed3'
  paperBrush.fillRect(0,0,192,256)
  for(let i=0;i<22;i++){
    paperBrush.fillStyle='rgba(86,25,13,.33)'
    paperBrush.fillRect(0,12*i,192,2)
  }
  for(const y of [32,219]){
    paperBrush.fillStyle='#632c19';paperBrush.fillRect(0,y,192,4)
    paperBrush.fillStyle='#ffbd79';paperBrush.fillRect(0,y+5,192,2)
  }
  paper.map=new T.CanvasTexture(bands)
  paper.map.colorSpace=T.SRGBColorSpace
  const lanternGeometry=new T.SphereGeometry(.2,14,12).scale(1,1.37,1).translate(0,-.385,0)
  const lanterns=new T.InstancedMesh(lanternGeometry,paper,list.strings.length)
  const stems=new T.InstancedMesh(new T.CylinderGeometry(.066,.063,.71,7).translate(0,-.35,0),new T.MeshStandardMaterial({color:0x493321,metalness:.4}),list.strings.length)
  lanterns.frustumCulled=stems.frustumCulled=false
  root.add(lanterns,stems)
  const bells=list.bells.map(item=>{
    const node=new T.Group()
    node.position.copy(item.at)
    node.scale.setScalar(item.scale)
    const glass=new T.Mesh(new T.SphereGeometry(.182,15,9,0,PI*2,0,1.92),
      new T.MeshStandardMaterial({roughness:.09,metalness:.32,transparent:true,color:0x5cb8c0,opacity:.68,depthWrite:false}))
    glass.position.y=-.48
    const line=new T.Mesh(new T.CylinderGeometry(.009,.011,.76,6),new T.MeshStandardMaterial({color:0x754b36}))
    line.position.y=-.379
    const ring=new T.Mesh(new T.TorusGeometry(.17,.013,5,16),new T.MeshStandardMaterial({color:0xce9155,roughness:.3,metalness:.71}))
    ring.rotation.x=PI/2;ring.position.y=-.54
    const slip=new T.Mesh(new T.BoxGeometry(.117,.409,.012),new T.MeshStandardMaterial({color:item.kind?0xe8a354:0xb84136}))
    slip.position.y=-.854
    node.add(glass,line,slip,ring);root.add(node)
    return {node,at:item.at}
  })
  const obj=new T.Object3D()
  const mat=new T.Matrix4(),c=new T.Color()
  return (t:number,x:number,s:number,wx:number,wz:number)=>{
    let n=0
    for(const o of list.lamps){
      if(Math.abs(o.at.z+s)>235||Math.abs(o.at.x-x)>235)continue
      glares.setMatrixAt(n++,mat.makeScale(o.scale,o.scale,o.scale).setPosition(o.at))
    }
    glares.count=n;glares.instanceMatrix.needsUpdate=true
    n=0
    for(const o of list.strings){
      if(Math.abs(o.at.z+s)>180||Math.abs(o.at.x-x)>180)continue
      const w=wind(o.at.x,-o.at.z,t-.175)
      const twist=.061+.017*sin(t*2.01+o.at.z*.71+o.at.x*.49)
      obj.rotation.set(-w.z*twist,0,w.x*twist)
      obj.position.copy(o.at);obj.scale.setScalar(o.scale);obj.updateMatrix()
      stems.setMatrixAt(n,obj.matrix);lanterns.setMatrixAt(n,obj.matrix)
      lanterns.setColorAt(n++,c.setHex(o.kind===1?0xffbe6a:0xb32d1a))
    }
    stems.count=lanterns.count=n
    stems.instanceMatrix.needsUpdate=lanterns.instanceMatrix.needsUpdate=true
    if(lanterns.instanceColor)lanterns.instanceColor.needsUpdate=true
    for(const {mesh,items,t:phase,signal} of silk){
      n=0
      phase.value=t
      for(const o of items){
        const d=Math.hypot(o.at.z+s,o.at.x-x)
        if(d>232)continue
        const w=wind(o.at.x,-o.at.z,t-.19)
        const near=signal?0:1-smooth(10,35,d)
        const u=w.x*(1-near)+wx*near,v=w.z*(1-near)+wz*near
        const a=Math.atan2(u,v)+.041*sin(t*3.3+o.at.z*.3)
        const taut=Math.min(1,Math.hypot(u,v)/6.7)
        const k=signal?o.scale*(1-smooth(177,232,d)):o.scale
        const length=(.84+.17*taut)*k
        obj.position.copy(o.at)
        obj.rotation.set((signal?.53:.27)*(1-taut)+.04*sin(2.1*t+o.at.z),a,.057*sin(1.77*t+o.at.z),'YXZ')
        if(signal)obj.translateZ(.513*length)
        else{
          obj.position.x+=.49*sin(a)*k
          obj.position.z+=.49*cos(a)*k
        }
        obj.scale.set(k,k,length);obj.updateMatrix()
        mesh.setMatrixAt(n++,obj.matrix)
      }
      mesh.visible=n>0;mesh.count=n;mesh.instanceMatrix.needsUpdate=n>0
    }
    for(const {node,at} of bells){
      node.visible=Math.abs(s+node.position.z)<109
      if(!node.visible)continue
      const breeze=wind(at.x,-at.z,t-.41)
      const phase=t*5+node.position.z
      const k=.045+.031*sin(phase)
      node.rotation.set(-breeze.z*k,.57*sin(phase*.51),breeze.x*k)
    }
  }
}

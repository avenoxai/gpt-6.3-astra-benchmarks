import * as T from 'three'
import { District, makeArch } from '../city/stone'
import { S } from './surfaces'
export const {PI,sin,cos}=Math
export const stone=0xcbb394, ash=0xba976e, wood=0x815337, mahogany=0x512c26, red=0xac3925
export const ink=0x252733, teal=0x196270, green=0x3b6352, gold=0xc38a42, porcelain=0xf1dbb8
export const arch=makeArch()
export const cube=new T.BoxGeometry()
export const disk=new T.CylinderGeometry(.5,.5,1,14)
const flat=new T.PlaneGeometry()
const oval=new T.TorusGeometry(.5,.103,5,11)
const binding=new T.TorusGeometry(.5,.074,6,24)
const spindle=new T.CylinderGeometry(.5,.5,1,24)
const lens=new T.CylinderGeometry(.46,.36,1,8)
const stalk=new T.CylinderGeometry(.5,.5,1,7)
const rock=new T.DodecahedronGeometry(.5)
const ivy=new T.OctahedronGeometry(.54)

export type Anchor={at:T.Vector3,scale:number,kind:number}
export type Lights={lamps:Anchor[],fish:Anchor[],bells:Anchor[],strings:Anchor[]}

export class Block extends District{
  private uv:number[][]=[[],[]]
  constructor(name:string,seed:number,readonly list:Lights){
    super(name,seed)
  }
  override stamp(g:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,glow=0,kind=0,rz=0,rx=0){
    super.stamp(g,c,x,y,z,w,h,d,yaw,glow,kind,rz,rx)
    const source=g.getAttribute('uv')
    const uv=this.uv[+this.nearby]
    if(source)for(let i=0;i<source.count;i++)uv.push(source.getX(i),source.getY(i))
    else for(let i=0;i<g.getAttribute('position').count;i++)uv.push(0,0)
  }
  mesh(m:T.Material,detail:boolean){
    const bucket=detail?this.detail:this.masses
    if(!bucket.xyz.length)return
    const shape=bucket.build()
    shape.setAttribute('archUV',new T.Float32BufferAttribute(this.uv[+detail],2))
    const mesh=new T.Mesh(shape,m)
    mesh.name=this.name+(detail?' • yakın':'')
    mesh.receiveShadow=true
    mesh.castShadow=!detail
    return mesh
  }
  at(x:number,y:number,z:number){
    return new T.Vector3(x,y,z).applyMatrix4(this.frame)
  }
  rod(x:number,y:number,z:number,r:number,h:number,c=ink,kind:number=S.iron){
    this.stamp(r>.278?spindle:stalk,c,x,y,z,r,h,r,0,0,kind)
  }
  ring(x:number,y:number,z:number,w:number,h:number,c=ink,yaw=0,rx=0,rope=false){
    this.stamp(rope?binding:oval,c,x,y,z,w,h,w,yaw,0,rope?S.rope:S.iron,0,rx)
  }
  glass(x:number,y:number,z:number,w:number,h:number,angle=0,energy?:number){
    const u=energy??(this.r()<.46?.0:.05+.72*this.r()**2)
    this.stamp(flat,this.pick([0xffbf68,0xe69852,0xe5b675,0xffdf97,0xe7cb9f]),x,y,z,w,h,1,angle,u,S.pane+.05+.91*this.r())
  }
  lamp(x:number,y:number,z:number,scale=1,last=false){
    const k=scale
    this.stamp(lens,0xffbd69,x,y,z,.61*k,.74*k,.61*k,0,last?5.6:3.19,S.gas)
    this.frustum(ink,x,y+.446*k,z,.86*k,.21*k,.86*k,.41,8,S.iron)
    this.rod(x,y-.392*k,z,.64*k,.10*k,ink)
    this.rod(x,y+.56*k,z,.23*k,.22*k,gold,S.brass)
    this.rod(x,y+.69*k,z,.096*k,.21*k,ink)
    if(scale>=1){
      this.rod(x,y+.359*k,z,.648*k,.054*k,gold,S.brass)
      this.rod(x,y-.331*k,z,.522*k,.061*k,gold,S.brass)
      this.frustum(ink,x,y-.485*k,z,.357*k,.108*k,.357*k,1.66,8,S.iron)
      this.rod(x,y+.613*k,z,.266*k,.05*k,0xd8a36c,S.brass)
    }
    this.list.lamps.push({at:this.at(x,y,z),kind:last?1:0,scale:k})
    const detail=this.nearby
    this.nearby=true
    for(let i=0;i<4;i++){
      const a=i*.5*PI+PI*.25
      this.rail(ink,[x+.226*k*cos(a),y-.37*k,z+.226*k*sin(a)],[x+.294*k*cos(a),y+(last?.348:.375)*k,z+.294*k*sin(a)],.049*k)
    }
    this.nearby=detail
  }
  lantern(x:number,y:number,z:number,floor=1.88,k=1,last=false){
    const h=y-floor
    this.rod(x,floor+h*.5,z,.141*k,h,ink)
    this.frustum(ink,x,floor+.39*k,z,.43*k,.78*k,.43*k,.64,8,S.iron)
    this.rod(x,floor+.79*k,z,.34*k,.096*k,gold,S.brass)
    this.frustum(gold,x,y-.581*k,z,.181*k,.321*k,.181*k,2.57,8,S.brass)
    this.lamp(x,y,z,k,last)
  }
  streamer(x:number,y:number,z:number,k=1,blue=false,floor=1.62){
    this.rod(x,.5*(y+floor)+.03,z,.093,y-floor+.14,ink)
    this.rod(x,y+.12,z,.127,.184,gold,S.brass)
    this.rod(x,y-1.1,z,.106,.112,gold,S.brass)
    this.list.fish.push({at:this.at(x,y,z),scale:k,kind:+blue})
  }
  string(start:number[],end:number[],drop:number,count:number,k=.7){
    const point=(u:number)=>start.map((v,j)=>v+(end[j]-v)*u-(j===1?4*u*(1-u)*drop:0))
    for(let i=0;i<count;i++){
      const a=point(i/count)
      this.rail(ink,a,point((i+1)/count),.027)
      if(i)this.list.strings.push({at:this.at(a[0],a[1],a[2]),scale:k,kind:i%3})
    }
  }
  bush(x:number,y:number,z:number,r:number){
    for(let j=0;j<6;j++){
      const c=this.pick([0x264738,0x4d5f36,0x5e6332,0x354533,0x284b40])
      this.stamp(ivy,c,x+(this.r()-.5)*r,y+this.r()*r*.48,z+(this.r()-.5)*r*.56,.72*r,r*.65,.64*r,this.r()*PI,0,S.leaf,this.r())
    }
  }
  basalt(x:number,y:number,z:number,w:number,h:number,d:number){
    this.stamp(rock,this.pick([0x343441,0x484652,0x373847,0x534642,0x4a4547]),x,y,z,w,h,d,this.r()*.28,0,S.rock,this.r()*.137-.06)
  }
  chain(x:number,y:number,z:number,span:number,drop:number,links=26){
    for(let i=0;i<=links;i++){
      const u=i/links
      const a=Math.atan2(4*drop*(2*u-1),span)
      this.stamp(oval,0x3b3331,x+span*u,y-drop*4*u*(1-u),z,span/links*1.28,.18,.29,0,0,S.iron,a,i%2?.89:-.32)
    }
  }
}

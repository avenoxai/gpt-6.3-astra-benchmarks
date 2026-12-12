import * as T from 'three'
import {Block,PI,sin,cos,ash,gold,ink,stone,porcelain,teal} from './blocks'
import {S} from './surfaces'

const knee=new T.SphereGeometry(.5,12,7)
const verditer=0x0b7480,amber=0xd98429,tar=0x392f2b

// Cylindrical strips wound onto the shaft, so chips, trim, and highlights wrap
// continuously around a marker viewed from the opposite side of the channel.
function spiral(width:number){
  const n=240,xyz:number[]=[],uv:number[]=[],ix:number[]=[]
  for(let i=0;i<=n;i++){
    const u=i/n,a=PI*2*8*u
    for(const side of [0,1]){
      xyz.push(sin(a+.25*PI),u+side*width,cos(a+.25*PI))
      uv.push(u*8,side)
    }
    const p=i*2
    if(i<n)ix.push(p,p+2,p+1,p+1,p+2,p+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}

const ivory=spiral(.042),line=spiral(.004)

// A few shallow flakes stand proud at the edge of the paint. Streaks run
// along the grain except at the two collars, where the shackle rubs across.
function flake(a:Block,height:number){
  const bare:number[]=[],rim:number[]=[]
  for(let i=0;i<141;i++){
    const angle=a.r()*PI*2
    const worn=i<60
    const h=worn?height-(i%2?4.228:0)+(a.r()-.5)*.61:3.86+a.r()*(height-4.11)
    const w=(.018+.038*a.r())*(worn?2.65:1)
    const span=(.016+.081*a.r())*(worn?.265:1)
    const point=(u:number,v:number)=>[.263*sin(angle+u*w),v*span+h,.263*cos(angle+u*w)]
    const l=point(-1,.51),b=point(.43,-.95),r=point(.68,-.53),t=point(.19,1.03)
    bare.push(...l,...b,...r,...l,...r,...t)
    rim.push(...l,...t,...point(-.7,1.21))
  }
  const decal=(vertices:number[],colour:number)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.scale(1,1/height,1)
    g.computeVertexNormals()
    const layer=a.nearby
    a.nearby=true
    a.stamp(g,colour,0,0,0,1,height,1,0,0,S.plank)
    a.nearby=layer
  }
  decal(rim,0x9c7957)
  decal(bare,0x38281e)
}

function weatherPost(a:Block,x:number,s:number,outer:boolean,height:number,scale:number){
  a.origin(x,s)
  const enamel=outer?verditer:amber
  const edge=outer?0x83dcc7:0xf6c361
  const deep=outer?0x123e49:0x763719
  const head=height+.628
  // A low stone seat, with the shrouds and mooring collars above cloud level.
  a.frustum(0x53433c,0,-2.781,0,3.716,8.21,3.716,.751,10,S.granite)
  a.frustum(ash,0,.982,0,2.966,1.269,2.966,.878,10,S.ashlar)
  a.frustum(stone,0,1.632,0,2.826,.225,2.826,1,10,S.keystone)
  a.frustum(teal,0,1.854,0,1.947,.367,1.947,.943,12,S.china)
  a.frustum(gold,0,2.063,0,1.885,.126,1.885,.8,12,S.brass)
  a.frustum(deep,0,2.821,0,1.084,1.493,1.084,.792,16,S.copper)
  a.rod(0,(head+3.545)*.5,0,.511,head-3.545,enamel,S.plank)
  const band=height-6.142
  a.stamp(ivory,porcelain,0,4.023,0,.261,band,.261,0,0,S.plank)
  a.stamp(line,edge,0,4.023+.049*band,0,.261,band,.261,0,0,S.plank)
  flake(a,height)
  for(const y of [2.187,3.373,3.77,height-1.362,height-.479,head]){
    a.rod(0,y,0,y<3.5?1.04:.628,.174,tar,S.iron)
    a.rod(0,y+.114,0,y<3.5?1.079:.669,.061,gold,S.brass)
  }
  for(let i=0;i<3;i++)a.ring(0,2.46+.169*i,0,1.151,1.151,ash,0,PI/2,true)
  for(let i=0;i<5;i++){
    const t=i*.4*PI
    a.rail(tar,[1.201*sin(t),1.697,1.201*cos(t)],[.278*sin(t),5.759,.278*cos(t)],.042)
    a.stamp(knee,gold,.674*sin(t),1.928,.674*cos(t),.142,.16,.142)
  }
  a.frustum(edge,0,head+.218,0,.86,.258,.86,.6,14,S.siding)
  a.rod(0,head+.53,0,.441,.419,deep,S.copper)
  a.lamp(0,head+1.162,0,1.12)
  a.stamp(knee,gold,0,head+2.13,0,.209,.283,.209,0,0,S.brass)
  const silk=(y:number,k:number)=>{
    a.rod(0,y,0,.667,.245,edge,S.siding)
    a.ring(0,y,0,.791,.791,gold,0,PI/2)
    a.list.fish.push({at:a.at(0,y,0),kind:outer?3:2,scale:k})
  }
  silk(height,scale)
  silk(height-4.228,scale*.635)
}

export function fork(a:Block){
  // Both footings sit in the gap between navigable lanes. Only the
  // eastern mast is beyond the wind divide at its own distance.
  weatherPost(a,3.75,418.65,false,19.48,2.78)
  weatherPost(a,42.8,453,true,20.4,2.96)
}

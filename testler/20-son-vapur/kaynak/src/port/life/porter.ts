import * as T from 'three'
import {smooth} from '../../route'
import {gold,PI,sin,cos} from '../blocks'
import {cat} from './cat'
import {Actor} from './workshop'

const coat=0x163845,navy=0x152636,skin=0xc87b51,cream=0xffebcb,brass=0xf2c263,scarf=0xca341d
const boots=0x322629,hair=0x492b29
function wool(a:Actor){
  // Double-breasted jacket, brass buttons and the red scarf of the launch crew.
  a.frustum(coat,0,.027,0,.492,.427,.358,.808,14)
  a.frustum(coat,0,.368,.005,.398,.366,.303,1.182,14)
  a.round(coat,0,.541,0,.47,.159,.289)
  for(const k of [-1,1]){
    for(let j=0;j<4;j++)a.round(brass,k*.079,.095+j*.105,.157,.033,.033,.022,0,0,.13)
    a.round(0x294f58,k*.127,.446,.141,.07,.235,.049,-k*.467)
    a.round(navy,k*.126,.092,.141,.128,.039,.038,k*.14)
    a.round(0xac712f,k*.173,.592,.011,.152,.042,.137)
  }
  a.tube(skin,0,.57,0,0,.732,0,.128)
  a.round(scarf,.002,.626,.012,.33,.122,.314)
  a.round(0xb62221,.045,.618,.143,.104,.087,.08)
  a.round(scarf,.103,.501,.179,.088,.229,.046,.45)
  a.round(cream,.131,.44,.18,.091,.019,.053,.45)
}

function face(a:Actor){
  a.round(skin,0,.003,.014,.199,.253,.203)
  a.round(skin,0,-.045,.053,.167,.148,.143)
  a.round(hair,0,.042,-.03,.225,.203,.202)
  a.round(skin,0,-.012,.122,.042,.08,.057,0,-.27)
  a.round(0x9e3d2c,0,-.073,.114,.075,.023,.018)
  for(const k of [-1,1]){
    a.round(skin,k*.101,-.014,.003,.034,.075,.048)
    a.round(hair,k*.089,.018,.045,.023,.089,.047,k*.098)
    a.round(hair,k*.042,.044,.106,.058,.013,.014,.17*k)
    a.round(0x3a2824,k*.04,.024,.108,.022,.014,.013)
    a.round(hair,k*.024,-.051,.126,.062,.025,.023,-k*.317)
  }
  a.round(boots,0,.089,.092,.236,.034,.204,0,.08)
  a.frustum(navy,0,.101,.004,.23,.065,.244,1.061,20)
  a.frustum(brass,0,.091,.004,.241,.013,.253,1,20)
  a.round(cream,0,.143,.009,.292,.107,.306,-.072,0,.128)
  a.round(gold,0,.128,.147,.055,.063,.024,0,0,.19)
}

function kerchief(a:Actor){
  // Folded square held by one corner. Rows of vertices share the same joint.
  const rows=22,cols=12,xyz:number[]=[],ix:number[]=[]
  for(let r=0;r<=rows;r++)for(let j=0;j<=cols;j++){
    const u=r/rows,v=j/cols
    const width=.036+.158*sin(PI*u*.88)+.074*u
    const x=width*(v-.5)
    const y=(.17+.32*v)*u-.24*u*u
    const z=.459*u+.041*cos(PI*3*v)*sin(PI*u)
    xyz.push(x,y,z)
    if(j&&r){
      const n=r*(cols+1)+j
      ix.push(n-1,n-cols-2,n,n,n-cols-2,n-cols-1)
    }
  }
  for(const reverse of [false,true]){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setIndex(reverse?ix.slice().reverse():ix)
    g.computeVertexNormals()
    const first=a.masses.finish.length
    a.stamp(g,0xfff4d9,0,0,0,1,1,1,0,.177)
    for(let i=0;i<xyz.length/3;i++)a.masses.finish[first+i*2+1]=Math.floor(i/(cols+1))/rows
    g.dispose()
  }
}

function keeper(mat:T.Material){
  const a=new Actor('İki Balık • uğurlayan')
  const feet=a.joint(null,0,0,0)
  for(const k of [-1,1]){
    const x=k*.145,z=k*.121
    a.tube(navy,x,.11,z,k*.119,.454,z*.58,.131)
    a.round(navy,k*.12,.48,z*.594,.16,.205,.169)
    a.tube(navy,k*.122,.468,z*.541,k*.087,.911,0,.169)
    a.round(boots,x,.081,z+.04,.154,.149,.303)
    a.round(0x161b27,x,.029,z+.049,.163,.064,.313)
  }
  const body=a.joint(feet,0,.917,0)
  wool(a)
  a.round(coat,.214,.526,.018,.144,.166,.194)
  a.tube(coat,.218,.531,.014,.277,.238,.075,.143)
  a.round(coat,.277,.238,.075,.143,.146,.145)
  a.tube(coat,.277,.247,.075,.188,.143,.184,.123)
  a.round(skin,.177,.128,.177,.094,.103,.091)
  const head=a.joint(body,0,.755,0)
  face(a)
  const shoulder=a.joint(body,-.208,.525,0)
  a.round(coat,-.012,.012,.006,.179,.187,.184)
  a.tube(coat,0,0,0,-.077,.283,.061,.148)
  const elbow=a.joint(shoulder,-.077,.283,.061)
  a.round(coat,0,0,0,.151,.155,.145)
  a.frustum(coat,0,.126,0,.141,.277,.156,.804,10)
  for(const y of [.183,.211])a.frustum(brass,0,y,0,.128,.019,.143,.985,12)
  a.tube(skin,0,.242,0,0,.308,0,.082)
  a.round(skin,0,.327,0,.106,.126,.094)
  a.round(skin,.036,.322,.045,.037,.087,.037)
  const scarf=a.joint(elbow,0,.346,.026)
  kerchief(a)
  const figure=a.skin(mat)
  figure.position.set(-6.35,1.9,7.2)
  figure.rotation.y=1.637
  return {figure,move:(t:number,x:number,s:number)=>{
    const phase=t*5.18+.207*sin(t*1.73)
    const look=smooth(0,28,s)
    const wave=.48+.52*smooth(-.71,.13,cos(t*1.29-2.47))
    body.rotation.set(.027+.016*sin(t*1.71),.082+.206*look,.024*sin(phase*.5))
    head.rotation.y=Math.min(.912,Math.atan2(x+6.35,-s-7.2)-1.63)*.803+.077*sin(t*1.7)
    head.rotation.x=-.146+.021*sin(t*1.8)
    shoulder.rotation.set(.221+.105*sin(phase),.203,.498+.28*sin(phase)*wave)
    elbow.rotation.z=-.46+.621*sin(phase-.27)*wave
    elbow.rotation.x=.291+.13*cos(phase)
    scarf.rotation.set(-.968+.191*sin(phase-1.7),.59*cos(phase-.67),1.093+.273*cos(phase))
  }}
}

function contact(){
  const xyz:number[]=[],colors:number[]=[],ix:number[]=[]
  function oval(x:number,y:number,z:number,w:number,h:number,density:number){
    const offset=xyz.length/3
    xyz.push(x,y,z);colors.push(1,1,1,density)
    for(let j=0;j<=24;j++){
      const a=PI*j/12
      xyz.push(x+cos(a)*w,y,z+sin(a)*h)
      colors.push(1,1,1,0)
      if(j)ix.push(offset,offset+j+1,offset+j)
    }
  }
  oval(-6.349,1.912,7.222,.445,.511,.32)
  for(const q of [-1,1])oval(-6.306+q*.113,1.914,7.19-q*.16,.226,.137,.74)
  oval(-4.35,3.776,12,.161,.159,.84)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  g.setIndex(ix)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,color:0x100f24,transparent:true,depthWrite:false}))
  mesh.name='İki Balık • taş gölgesi'
  return mesh
}

export function departure(root:T.Group,mat:T.Material){
  const attendant=keeper(mat)
  const tabby=cat(mat),shadow=contact()
  root.add(attendant.figure,tabby.figure,shadow)
  return (t:number,x:number,s:number)=>{
    const near=Math.hypot(x+6.35,s+7.2)<111
    attendant.figure.visible=tabby.figure.visible=shadow.visible=near
    if(!near)return
    attendant.move(t,x,s)
    tabby.move(t)
  }
}

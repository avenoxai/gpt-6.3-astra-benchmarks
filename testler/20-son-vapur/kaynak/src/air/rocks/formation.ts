import * as T from 'three'
import {random} from '../../route'

const V=T.Vector3
const {cos,sin,sqrt,ceil,pow,PI}=Math
type P=[number,number,number]
type Vertex={p:T.Vector3,n:T.Vector3,d:number}
type Bed=[x:number,z:number,floor:number,cap:number,across:number,along:number,tilt:number,shear:number,taper:number]
const shades=[0x4c5a71,0x404e66,0x3d5068,0x485971,0x3a455c,0x546178]
const oxide=[0x82594a,0x755046,0x634943,0x91644e]
const {abs,max,min}=Math
const TAU=2*PI

// Each outcrop has a different strike and fault shape. Coordinates are fractions of
// the collision radius, x faces out of the navigable channel, positive z faces upriver.
const profiles:Bed[][]=[
  [[-.14,-.07,.01,1.046,.52,.45,.43,.17,.44],[.44,.02,-.09,.84,.34,.59,.64,.13,.53],[-.19,.41,.08,.62,.33,.28,-.52,.15,.76]],
  [[-.15,-.16,.14,1.18,.46,.46,-.81,.12,.39],[.29,.25,-.1,.96,.42,.39,-.84,-.18,.54],[.5,-.21,.05,.7,.39,.47,-.91,-.02,.55]],
  [[.23,-.07,-.12,1.04,.49,.52,.26,-.21,.43],[-.41,-.11,.03,.96,.33,.59,.2,-.08,.32],[.44,.23,.02,.61,.5,.33,.84,-.17,.68]],
  [[.14,-.24,.06,1.142,.46,.4,.96,-.09,.46],[-.38,-.34,.03,.74,.39,.23,.58,.14,.6],[.426,.25,-.16,.943,.25,.28,.8,.035,.49],[-.06,.36,.06,.74,.22,.43,.62,-.1,.82]],
  [[-.19,.09,.09,1.062,.58,.45,-.34,.19,.67],[.39,-.22,.05,.92,.4,.43,-.28,.04,.76],[-.4,-.38,.05,.66,.21,.38,1.45,-.14,.52]],
  [[.21,-.13,.03,1.13,.37,.5,-.49,-.13,.48],[-.42,.08,.11,1.18,.29,.44,-.62,-.049,.41],[.42,.24,.12,.75,.31,.47,-.72,.17,.56]]
]

function accumulator(){
  const position:number[]=[],normal:number[]=[],color:number[]=[],finish:number[]=[]
  const a=new V(),b=new V(),fn=new V(),blend=new V()
  function vertex(p:T.Vector3,n:T.Vector3,c:T.Color,d:number,kind:number){
    position.push(p.x,p.y,p.z)
    normal.push(n.x,n.y,n.z)
    color.push(c.r*d,c.g*d,c.b*d)
    finish.push(kind)
  }
  function tri(p:Vertex,q:Vertex,r:Vertex,c:T.Color,illum:number){
    fn.crossVectors(a.subVectors(q.p,p.p),b.subVectors(r.p,p.p)).normalize()
    if(fn.lengthSq()<.1)return
    for(const v of [p,q,r]){
      blend.copy(fn).lerp(v.n,.337).normalize()
      vertex(v.p,blend,c,illum*v.d,0)
    }
  }
  function hardware(geo:T.BufferGeometry,x:number,y:number,z:number,tint:number,kind=1){
    const mesh=geo.index?geo.toNonIndexed():geo
    mesh.translate(x,y,z)
    const {position:p,normal:n}=mesh.attributes,c=new T.Color(tint)
    for(let i=0;i<p.count;i++)vertex(a.fromBufferAttribute(p,i),b.fromBufferAttribute(n,i),c,1,kind)
  }
  function finishBatch(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(position,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setAttribute('ore',new T.Float32BufferAttribute(finish,1))
    g.computeBoundingSphere()
    return g
  }
  return {tri,hardware,finishBatch}
}

export function formation(index:number,r:number,side:number){
  const body=accumulator(),split=accumulator()
  const rand=random(77341+index*9127),pick=(palette:number[])=>palette[Math.floor(rand()*palette.length)]
  const dx=side<0?-1:1
  const plate=profiles[index]
  // Unbroken rock near cloud level fills the simulator's disk. Above that, chips,
  // lenticular beds, deep joints and a few tilted spines build the skyline.
  function seam(spec:Bed,tint:number,n:number,style='normal'){
    const [cx,z0,y0,y1,rx,rz,yaw,slip,taper]=spec
    const x0=cx*dx
    const roof=style==='apex',foot=style==='foot',chip=style==='chip',loose=style==='loose'
    const pack=loose?split:body
    const c=new T.Color(tint)
    const depth=y1-y0
    const slope=(.07+.211*rand())*(rand()<.5?1:-1)
    const phase=rand()*TAU,phi=rand()*TAU
    const rings=foot?[0,.24,.61,.71,.811,.911,.962,1]:chip?[0,.34,.83,1]:[0,.124,.47,.7,.903,.957,1]
    const edges=Array.from({length:n},(_,i)=>{
      const a=TAU*(i+(rand()-.5)*.62)/n+phase,amp=.819+.273*rand()
      const r0=foot?.985+.013*rand():amp
      const signpow=(d:number)=>Math.sign(d)*pow(abs(d),.715)
      const u=foot?cos(a):signpow(cos(a)),v=foot?sin(a):signpow(sin(a))
      const x=rx*u*cos(yaw)-rz*v*sin(yaw),z=rx*u*sin(yaw)+rz*v*cos(yaw)
      const drift=.06*cos(a*2+phi)+.031*sin(3*a+phi)+.087*(rand()-.5)
      return {a,u,v,x,z,drift,r0,luminance:.795+.367*rand()}
    })
    const rows:Vertex[][]=[]
    function at(x:number,y:number,z:number){
      const radial=sqrt(x*x+z*z+.0000001)
      const scale=foot||radial<.846?1:(.846+.152*Math.tanh((radial-.846)/.152))/radial
      const py=(roof||loose)?min(1.52-.591/r,y):y
      return new V(x*r*scale,py*r,z*r*scale)
    }
    for(const [j,k] of rings.entries()){
      const ring:Vertex[]=[]
      for(const edge of edges){
        const {x,z,drift,r0,a}=edge
        let width=r0*(1-(1-taper)*pow(k,1.6))
        if(foot)width=r0*[.45,.76,.961,1,1,.855,.76,.656][j]
        else width*=1-.13*(j===0?1:0)+.126*sin(PI*k)+.084*cos(3*a+phi)*sin(PI*k)-.112*(k===1?1:0)
        const furrow=(!foot||k>.82)?.067*(rand()-.5):0
        const tilt=(x*slope+z*.18+depth*drift)*(roof?.125:foot?max(0,k-.79)*2.42:loose?.513:.88)
        const py=y0+k*depth+tilt*(.22+k*.78)+depth*furrow*sin(PI*k)
        const px=x0+dx*(x*(width+furrow)+slip*k)
        const pz=z0+z*(width+furrow)+.1*slip*k
        const norm=new V(x*dx,0,z).normalize()
        norm.y=k>.96?.57:k>.9?.32:k<.2?-.54:.11
        const d=(.591+.39*k+.14*(k>.93?1:0))*(.931+.14*rand())
        ring.push({p:at(px,py,pz),n:norm.normalize(),d})
      }
      rows.push(ring)
    }
    function facet(a:Vertex,b:Vertex,d:Vertex,l:number){
      if(dx>0)pack.tri(a,b,d,c,l)
      else pack.tri(a,d,b,c,l)
    }
    const pole=(top:boolean)=>({
      p:at(x0+(top?slip*dx:0),top?y1+.029*depth:y0,z0+(top?.1*slip:0)),
      n:new V(0,top?1:-1,0),d:top?1.23:.53
    })
    const top=pole(true),bot=pole(false),last=rows[rows.length-1]
    for(let i=0;i<n;i++){
      const l=(i+1)%n,lum=edges[i].luminance
      for(let j=1;j<rows.length;j++){
        const a=rows[j-1][i],b=rows[j][i],d=rows[j][l],e=rows[j-1][l]
        if(j%2===i%2){facet(a,b,d,lum);facet(a,d,e,lum)}
        else{facet(a,b,e,lum);facet(b,d,e,lum)}
      }
      facet(bot,rows[0][i],rows[0][l],.6)
      facet(top,last[l],last[i],1.11)
    }
  }
  seam([0,0,-1.65,.479,1,1,0,0,0],0x2e3b52,31,'foot')
  for(const bed of plate)seam(bed,pick(shades),11+ceil(rand()*4))
  const detached=index%2===0
  const crest=1.52-.72/r
  const base=detached?(index===0?1.017:1.094):crest
  const lean=[-.244,.177,-.098,-.16,-.179,.23][index]
  seam([lean,0,.392,base,.385,.392,.23,-lean,.407],pick(shades),13,'apex')
  if(detached){
    const crowns:Bed[]=[
      [-.054,.014,1.183,crest,.149,.152,.41,.069,.774],
      [.079,-.043,1.254,crest,.29,.114,.96,-.093,.591],
      [-.066,.017,1.26,crest,.239,.218,.41,.089,.591]
    ]
    seam(crowns[index/2],pick(oxide),9,'loose')
    for(let j=0;j<5;j++){
      const size=.014+.043*rand(),a=TAU*(j+.362*rand())/5
      const low=1.217+.148*rand()-.061*(index===0?1:0)
      seam([.338*cos(a),.304*sin(a),low,low+size*1.63,size,size*1.02,a,0,.677],pick(oxide),7,'loose')
    }
  }
  for(let i=0;i<21;i++){
    const a=TAU*(i+.41*rand())/21,d=.6+.159*rand(),w=.116+rand()*.138
    const up=.23+.37*rand()+.19*cos(a+index)
    seam([d*cos(a),d*sin(a),-.278,up,w,.22+rand()*.18,a,-.067*cos(a),.34+.58*rand()],pick(shades),7+ceil(rand()*2))
  }
  for(let i=0;i<36;i++){
    const a=TAU*rand(),d=.783+.099*rand(),w=.042+.088*rand()
    seam([d*cos(a),d*sin(a),-.092,.052+.19*rand(),w,.185*rand()+.081,a,-.062*cos(a),.42+.28*rand()],pick(shades),6,'chip')
  }
  // Outside the central face the same joint system produces different profiles:
  // a narrow inclined wall, the notch of a second stack and a toppled ledge.
  const broken:Bed[][]=[
    [[.42,-.19,.061,.957,.19,.38,.89,.194,.41],[.49,.3,.081,.812,.14,.23,.25,.15,.47]],
    [[.49,.1,.038,1.218,.264,.37,.66,.116,.42],[.51,.35,.071,.678,.262,.22,.47,.034,.41],[-.307,-.3,.126,1.043,.169,.25,-.64,.07,.44]],
    [[.35,-.41,.078,.72,.354,.21,.251,.16,.63],[-.34,-.03,.068,.941,.149,.21,.42,-.221,.35]],
    [[.63,.03,.019,1.24,.178,.226,.67,.06,.524],[.51,.074,.14,1.131,.111,.122,.31,.026,.58]],
    [[.444,.104,.21,1.038,.158,.364,.212,.165,.423],[-.439,-.174,.09,.715,.18,.274,-.35,-.074,.39]],
    [[-.374,-.13,.939,1.176,.39,.242,.069,.052,.763],[.46,.3,-.105,.792,.343,.313,.614,.063,.491]]
  ]
  for(const slab of broken[index])seam(slab,pick(shades),11,'apex')
  const seat:P=[-.627*dx*r,.555*r,.585*r]
  seam([-.556,.497,-.34,.543,.224,.26,2.13,-.054,.796],0x4a4857,10,'apex')
  beacon(body.hardware,seat)
  // Seat of the high echo lantern. The loose stone and its fitting move together.
  const seatTop=detached?split:body
  seatTop.hardware(new T.CylinderGeometry(.169,.27,.278,10),0,r*1.52-.685,0,0x30303d)
  return {stone:body.finishBatch(),chips:detached?split.finishBatch():null,light:new V(...seat).add(new V(0,1.06,0))}
}

function beacon(part:ReturnType<typeof accumulator>['hardware'],seat:P){
  const [x,y,z]=seat
  const iron=0x30303d,brass=0xb77442,oxide=0x9a3925
  const disc=(width:number,high:number,offset:number,col:number,glass=1,tip=width)=>{
    part(new T.CylinderGeometry(tip,width,high,14),x,y+offset,z,col,glass)
  }
  disc(.466,.86,-.324,iron,1,.366)
  disc(.392,.08,.132,brass)
  disc(.294,.058,.201,iron)
  disc(.229,.58,.43,oxide,1,.181)
  disc(.283,.104,.692,iron)
  disc(.325,.074,.774,brass)
  disc(.225,.54,1.061,0xfa321e,2)
  for(let i=0;i<4;i++){
    const a=i*PI*.5+.41
    part(new T.CylinderGeometry(.031,.031,.046,6),x+cos(a)*.334,y+.18,z+sin(a)*.334,iron)
    part(new T.CylinderGeometry(.023,.026,.48,6),x+cos(a)*.265,y+1.061,z+sin(a)*.265,iron)
    disc(.237,.041,.877+i*.119,0xff4122,2)
  }
  for(const j of [-1,1]){
    disc(.261,.015,1.061+j*.129,iron)
    disc(.328,.022,1.061+j*.289,brass)
  }
  disc(.337,.106,1.366,iron)
  disc(.329,.139,1.483,oxide,1,.09)
  disc(.058,.14,1.56,brass,1,.03)
  part(new T.TorusGeometry(.078,.017,6,12).rotateY(x>0?1:-1),x,y+1.683,z,brass)
}


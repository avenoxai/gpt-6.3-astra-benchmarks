import * as T from 'three'
import {PI,ink,mahogany,porcelain,teal,gold} from '../blocks'
import {Toy} from './workshop'

// Coordinates are relative to the centre of the cafe table. No additional
// chairs, and the heater sits in the existing terracotta base.
function service(){
  const a=new Toy('Kıyı kahveleri')
  const copper=0xd37e44,ebony=0x433026
  a.frustum(ebony,0,-.196,0,.181,.031,.181,.861,14)
  a.frustum(gold,0,-.06,0,.144,.021,.144,1,14)
  a.frustum(ebony,0,.016,0,.173,.029,.176,.85,12)
  a.frustum(copper,0,.069,0,.105,.096,.105,1.44,12)
  a.round(copper,0,.153,0,.223,.149,.223)
  a.frustum(gold,0,.217,0,.162,.035,.162,.737,16)
  a.round(copper,0,.263,0,.159,.099,.159)
  a.tube(ebony,0,.293,0,0,.326,0,.044)
  a.tube(copper,.04,.268,.019,.138,.314,.04,.033)
  a.tube(copper,.07,.163,0,.146,.182,0,.043)
  a.tube(ebony,.142,.189,0,.142,.142,0,.037)
  a.tube(ebony,-.04,.272,0,-.108,.286,0,.019)
  a.tube(ebony,-.112,.286,0,-.082,.234,0,.022)
  for(const k of [-1,1]){
    const x=k*.218,z=k*.101
    a.frustum(porcelain,x,-.205,z,.103,.019,.103,1.339,12)
    a.frustum(0x883420,x,-.173,z,.059,.044,.059,.75,12)
    a.frustum(0xac471e,x,-.128,z,.043,.051,.043,1.47,12)
    a.frustum(gold,x,-.101,z,.064,.007,.064,1,12)
  }
  // A newspaper hides the reader's hands, with the folded spine towards the sea.
  const coat=0x8b5133,complexion=0xba755d
  for(const side of [-1,1]){
    const sz=side*.113
    a.tube(ink,.727,-.49,sz,.435,-.491,sz,.144)
    a.tube(ink,.429,-.482,sz,.433,-.981,sz,.114)
    a.round(ebony,.365,-1.012,sz,.256,.091,.129)
    const sleeve=a.masses.finish.length
    a.tube(coat,.827,-.141,side*.15,.717,-.364,side*.194,.12)
    a.tube(coat,.714,-.364,side*.194,.547,-.081,side*.194,.104)
    for(let i=sleeve+1;i<a.masses.finish.length;i+=2)a.masses.finish[i]=2
    a.round(complexion,.539,-.041,side*.197,.102,.11,.063)
    a.box(porcelain,.471,.049,side*.13,.018,.341,.273,.38*side)
    a.box(mahogany,.471,.187,side*.13,.025,.024,.239,.38*side)
    for(let j=0;j<8;j++)a.box(0x826452,.471,.133-.029*j,side*.13,.025,.011,.206-j%3*.014,.38*side)
    a.box(gold,.488,.046,side*.236,.032,.328,.021)
  }
  const jacket=a.masses.finish.length
  a.round(coat,.814,-.296,0,.322,.594,.385,0,0)
  a.round(teal,.798,-.048,0,.31,.133,.346)
  for(let i=jacket+1;i<a.masses.finish.length;i+=2)a.masses.finish[i]=2
  const from=a.masses.finish.length
  a.round(complexion,.753,.065,0,.238,.247,.211)
  a.round(complexion,.634,.069,0,.062,.071,.04)
  a.round(ebony,.797,.131,0,.208,.17,.217)
  a.round(ink,.704,.165,0,.305,.083,.262,-.102)
  a.round(ink,.733,.213,0,.259,.117,.235)
  for(const side of [-1,1]){
    a.round(complexion,.746,.069,side*.102,.052,.066,.035)
    a.round(ink,.643,.094,side*.045,.013,.013,.022)
  }
  for(let i=from+1;i<a.masses.finish.length;i+=2)a.masses.finish[i]=1
  return a.masses.build()
}

// Steam is anchored at the spout. Its cross-section widens and fades before
// reaching the awning. The two strands drift at slightly different speeds.
function plume(clock:T.Vector4){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:{value:clock}},
    vertexShader:`
      varying vec2 st;
      varying float phase;
      void main(){
        st=uv;
        vec4 spout=instanceMatrix*vec4(.138,.314,.04,1.);
        phase=spout.x*.323;
        vec4 pos=modelViewMatrix*spout;
        pos.xy+=vec2(position.x*.654,uv.y*.78);
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float phase;
      uniform vec4 clock;
      void main(){
        float y=st.y,t=clock.x+phase;
        float w=18.*y-3.98*t;
        float curve=.042*sin(w*.69)+.047*sin(w*.377);
        float a=(st.x-.5)-(curve+.16*sin(t*.49))*y;
        float b=a+.067*sin(w*.55+.9);
        float x=a/(.031+y*.212),q=b/(.053+y*.092);
        float vapor=exp(-x*x)+.47*exp(-q*q);
        float fade=smoothstep(0.,.049,y)*(1.-smoothstep(.16,.962,y));
        gl_FragColor=vec4(vec3(.93,.83,.672),vapor*fade*(.229+.061*sin(w)));
      }`
  })
}

export function cafes(root:T.Group,mat:T.Material,clock:T.Vector4){
  const seats:T.Matrix4[]=[]
  const left=[9,29],right=[1,17,33],max=left.length+right.length
  const cups=new T.InstancedMesh(service(),mat,max)
  const steam=new T.InstancedMesh(new T.PlaneGeometry(),plume(clock),max)
  cups.name='Kıyı kahveleri • akşam gazetesi'
  steam.name='Kıyı kahveleri • semaver'
  cups.frustumCulled=steam.frustumCulled=false
  steam.instanceMatrix=cups.instanceMatrix
  cups.receiveShadow=true
  root.add(cups,steam)
  let previous=-1
  function cafe(frame:T.Matrix4,start:number,end:number,side:number,index:number){
    if(start<430)return
    if(!(side<0?left:right).includes(index))return
    const width=(end-start)/Math.abs(frame.elements[2])
    // Alternate along each bank without re-running the building RNG.
    const shift=side*.276*width
    const seat=frame.clone().multiply(new T.Matrix4().makeTranslation(shift,2.7515,-1.751))
    if((side<0)!==(index===17||index===29))seat.multiply(new T.Matrix4().makeRotationY(PI))
    seats.push(seat)
  }
  function update(x:number,s:number){
    let mask=0
    for(let i=0;i<seats.length;i++){
      const m=seats[i].elements
      const dx=x-m[12],dz=s+m[14]
      if(dx*dx+dz*dz<88*88)mask|=1<<i
    }
    if(mask===previous)return
    previous=mask
    let n=0
    for(let i=0;i<seats.length;i++)if(mask&(1<<i))cups.setMatrixAt(n++,seats[i])
    cups.count=steam.count=n
    cups.visible=steam.visible=n>0
    cups.instanceMatrix.needsUpdate=n>0
  }
  return {cafe,update}
}

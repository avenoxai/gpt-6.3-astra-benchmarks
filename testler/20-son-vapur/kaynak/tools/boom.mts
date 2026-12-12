import * as T from 'three'
import {center,rocks,berths,tangent} from '../src/route'
import {gameCamera} from '../src/camera'
import {state,step} from '../src/sim'
import fs from 'node:fs'
const [root='qa/r4/boom',style='near',path='qa/r4/lab-d/tide-inner-8.json']=process.argv.slice(2)
const {keys}=JSON.parse(fs.readFileSync(path,'utf8'))
const g=state(),c=new T.PerspectiveCamera(50,16/9,.06,1700),object=new T.Object3D()
const pose=gameCamera(c,{root:object,eye:new T.Vector3()},new URLSearchParams({cam:style}))
const {abs,hypot,sin,cos}=Math
const faults:Record<string,any>={},samples=[]
let n=0,short=Infinity,peak=0,cuts=0
const p=new T.Vector3(),prior=new T.Vector3()
for(const k of keys){
 step(g,k)
 if(g.s>=1800)break
 if(g.n%21)continue
 const base=p.set(g.x,4.3,-g.s).clone()
 for(const tilt of [-5,0,9]){
  for(let deg=-180;deg<=180;deg+=6){
   const b=pose(g,deg*Math.PI/180,tilt,'play')
   c.updateMatrixWorld()
   const len=c.position.distanceTo(base)
   const rate=deg>-180?prior.distanceTo(c.position):0
   prior.copy(c.position)
   peak=Math.max(rate,peak);n++
   short=Math.min(short,len)
   function add(f:string,amount:number){
    if(!faults[f])faults[f]={n:0,worst:0}
    const r=faults[f]
    r.n++
    if(amount>r.worst){r.worst=amount;r.s=g.s;r.frame=g.n;r.pose=b;r.look=deg;r.tilt=tilt}
   }
   if(len<18)add('close',18-len)
   if(rate>6)add('change',rate)
   for(const t of [.44,.58,.7,.84,.93,1]){
    p.copy(base).lerp(c.position,t)
    const x=p.x,s=-p.z,y=p.y
    if(s>1080&&s<1605)for(const [z,d,r] of rocks){
     const gap=hypot((x-center(z)-d)/r,(s-z)/r,Math.max(0,y-2)/(r*1.46))
     if(gap<1)add('stone',1-gap)
    }
    if(s>420&&s<950)for(const z of berths){
     const a=tangent(z),u=(x-center(z))*cos(a)-(s-z)*sin(a),v=(x-center(z))*sin(a)+(s-z)*cos(a)
     if(abs(v)<4.8&&abs(u)<21.){
      const high=4+12.75*Math.sqrt(Math.max(0,1-(u/(z<700?17.8:18.8))**2))
      if(y>high-.7)add('arch',y-high+.7)
     }
    }
    if(s> -14&&s<26&&x< -4)add('first',-4-x)
    if(s>1659&&s<1700&&x>4)add('last',x-4)
    if(s>425&&s<965&&abs(x-center(s))>16.85&&g.route===1)add('bank',abs(x-center(s))-16.85)
   }
   if(!tilt){
    let excess=0
    for(const [d,h] of [[-11,0],[11,0],[-8,6],[10,5],[0,11]]){
     const a=p.set(g.x+d*sin(g.a),h,-g.s-d*cos(g.a)).project(c)
     excess=Math.max(excess,abs(a.y)-1,abs(a.x)-1)
    }
    if(excess>0){cuts++;add('cut',excess)}
   }
  }
 }
}
fs.mkdirSync(root,{recursive:true})
fs.writeFileSync(root+'/'+style+'.json',JSON.stringify({n,short,peak,cuts,faults},null,1))
console.log(style,n,short.toFixed(2),peak.toFixed(2),'cuts',cuts)
for(const [k,v] of Object.entries(faults))console.log(k,v.n,v.frame,v.look,v.tilt,v.worst.toFixed(2))

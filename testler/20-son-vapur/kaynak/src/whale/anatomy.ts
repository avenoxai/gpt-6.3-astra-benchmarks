import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const names=['Body','Lip','Pectoral','Fluke','Dorsal','Knuckle','Orb','Gold','Pupil','Spark','Groove','Blowhole']

export async function anatomy(){
 const {scene}=await new GLTFLoader().loadAsync('./whale.glb')
 scene.updateMatrixWorld(true)
 const mesh=new T.BufferGeometry()
 const p:number[]=[],n:number[]=[],uv:number[]=[],id:number[]=[],index:number[]=[]
 scene.traverse(m=>{
  if(!(m instanceof T.Mesh))return
  const key=names.indexOf(m.material.name)
  if(key<0)throw new Error('Unknown material '+m.material.name)
  const offset=p.length/3
  const g:T.BufferGeometry=m.geometry.applyMatrix4(m.matrixWorld)
  for(const i of g.index!.array)index.push(i+offset)
  const a=g.attributes
  for(let i=0;i<a.position.count;i++){
   id.push(key);p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i))
   n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));uv.push(a.uv.getX(i),a.uv.getY(i))
  }
  g.dispose()
  m.material.dispose()
 })
 mesh.setAttribute('position',new T.Float32BufferAttribute(p,3))
 mesh.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.setAttribute('organ',new T.Float32BufferAttribute(id,1))
 mesh.setIndex(index)
 return mesh
}

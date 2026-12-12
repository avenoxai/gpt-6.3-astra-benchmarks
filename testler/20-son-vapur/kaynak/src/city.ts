import * as T from 'three'
import { cityMaterial,District,trimDistance } from './city/stone'
import { neighbourhood,viaduct } from './city/skyline'
import { lighthouse,lampMotion,waterfront } from './city/shore'
import { ridge } from './city/ridges'

export function createCity(sky:Record<string,T.IUniform>){
  const root=new T.Group()
  root.name='Yedi Tepe • Boğaziçi'
  const layers:{mesh:T.Mesh,x:number,s:number,r:number,range:number}[]=[]
  const breeze=new T.Vector3()
  const land=cityMaterial(false,breeze,sky),trim=cityMaterial(true,breeze,sky)
  function district(name:string,seed:number,build:(a:District)=>void){
    const a=new District(name,seed)
    build(a)
    for(const layer of [a.masses,a.detail]){
      if(!layer.xyz.length)continue
      const near=layer===a.detail
      const mesh=new T.Mesh(layer.build(),near?trim:land)
      mesh.name=name+(near?' • kepenkler':'')
      mesh.receiveShadow=true
      root.add(mesh)
      const {center,radius}=mesh.geometry.boundingSphere!
      layers.push({mesh,x:center.x,s:-center.z,r:radius,range:near?215:547})
    }
  }
  district('Kandilli',313,a=>{
    neighbourhood(a,-138,29,51,30,'dome',1.27)
    neighbourhood(a,-132,135,49,20,'houses',1.51)
    neighbourhood(a,-102,-67,42,16,'grove',1.5)
  })
  district('Poyraz',3452,a=>{
    neighbourhood(a,128,70,43,18,'houses',-1.41)
    neighbourhood(a,214,87,59,37,'dome',-1)
    neighbourhood(a,103,-64,45,27,'tower',-1.6)
  })
  district('Haliç',185,a=>{
    neighbourhood(a,-86,243,39,17,'tower',1.33)
    neighbourhood(a,-149,292,56,42,'houses',1.19)
    neighbourhood(a,-179,430,49,17,'grove',1.5)
    ridge(a,-114,374,1.16,108,19,3,true)
  })
  district('Nöbet',8342,a=>{
    neighbourhood(a,138,267,34,22,'dome',.24)
    neighbourhood(a,203,198,45,24,'houses',.87)
    neighbourhood(a,249,377,62,29,'grove',-.28)
    ridge(a,191,342,-.61,96,26,3)
    ridge(a,184,397,-.67,62,20,2,true)
  })
  district('Rüzgar Kapısı',8112,a=>{
    neighbourhood(a,31,528,37,21,'dome',.03)
    neighbourhood(a,42,632,45,17,'grove',-.13)
    ridge(a,38,475,-.03,51,11,2)
    ridge(a,71,540,.09,42,6,2)
  })
  district('Arnavutluk',6724,a=>{
    neighbourhood(a,-191,504,47,19,'houses',1.53)
    ridge(a,-191,603,1.16,129,22,3)
  })
  const beacon:[number,number]=[120,594]
  district('Kız Feneri',1843,a=>lighthouse(a,...beacon))
  const lighthouseFx=lampMotion(...beacon)
  root.add(lighthouseFx.lamp)
  district('Yalılar',6656,a=>{
    const stops=[546,575,605,637,668,698]
    stops.forEach((s,i)=>waterfront(a,s,1,i))
  })
  district('Yalı tepeleri',8206,a=>{
    neighbourhood(a,380,580,58,30,'grove',-1.39)
    neighbourhood(a,393,692,55,20,'houses',-1.44)
    neighbourhood(a,337,455,59,17,'grove',-1.32)
  })
  district('Sukemerleri',718,a=>{
    neighbourhood(a,115,711,32,25,'grove',1.55)
    neighbourhood(a,108,825,34,24,'tower',1.48)
    viaduct(a,116,768,1.57,5)
    neighbourhood(a,9,803,36,17,'houses',1.44)
  })
  district('Koru',2628,a=>{
    neighbourhood(a,380,803,41,23,'grove',-1.56)
    neighbourhood(a,419,904,57,38,'dome',-1)
    neighbourhood(a,269,977,43,14,'grove',-.71)
    ridge(a,368,1061,-.24,185,23,3,true)
  })
  district('Yokuş',84334,a=>{
    neighbourhood(a,-256,734,66,31,'tower',1.39)
    neighbourhood(a,-187,940,54,36,'dome',1.32)
  })
  district('Sis perdesi',6671,a=>{
    neighbourhood(a,-128,1087,44,21,'grove',1.29)
    neighbourhood(a,164,1108,47,15,'houses',-1.21)
  })
  district('Son ışık',6151,a=>{
    neighbourhood(a,-172,1510,39,15,'grove')
    neighbourhood(a,158,1584,41,12,'grove')
    neighbourhood(a,-188,1640,47,21,'tower',1.33)
  })
  function update(t:number,x:number,s:number,windX:number,windZ:number){
    breeze.set(windX,windZ,t)
    for(const layer of layers){
      const near=Math.hypot(x-layer.x,s-layer.s)
      const d=near-layer.r
      layer.mesh.visible=d<layer.range
      layer.mesh.receiveShadow=near<238
      if(layer.mesh.visible)trimDistance(layer.mesh.geometry,d)
    }
    lighthouseFx.animate(t,x,s,windX,windZ)
  }
  return {root,update}
}

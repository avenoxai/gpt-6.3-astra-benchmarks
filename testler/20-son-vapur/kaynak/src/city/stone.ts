import * as T from 'three'
import {skyColour} from '../dome'
import { random } from '../route'

/* A district is a single static draw per distance band. Bake geometry in world units
   rather than distributing a JS scene node for each individual window or tree. */
const box = new T.BoxGeometry()
const quad = new T.PlaneGeometry()
const rock = new T.OctahedronGeometry(.54,0)
const leaf = new T.IcosahedronGeometry(.54,0)
const radialCache = new Map<string,T.BufferGeometry>()
const tint = new T.Color()
const PI=Math.PI

function taper(top:number,segments:number) {
  const key=top+'-'+segments
  let geo=radialCache.get(key)
  if(!geo) {
    const adjust=segments===4?Math.SQRT1_2:.5
    geo=new T.CylinderGeometry(top*adjust,adjust,1,segments).rotateY(Math.PI/segments)
    radialCache.set(key,geo)
  }
  return geo
}
export function makeArch() {
  const shape=new T.Shape()
  for(let i=0;i<=16;i++){
    const a=i/16*PI
    if(!i) shape.moveTo(-1,0)
    else shape.lineTo(-Math.cos(a),Math.sin(a))
  }
  shape.lineTo(1,1.27)
  shape.lineTo(-1,1.27)
  shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
}

export class Layer {
  readonly xyz:number[]=[]
  readonly rgb:number[]=[]
  readonly indices:number[]=[]
  readonly detail:number[]=[]
  readonly trim:number[]=[]
  readonly finish:number[]=[]
  readonly normals:number[]=[]
  build(){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geom.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    geom.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geom.setAttribute('finish',new T.Float32BufferAttribute(this.finish,2))
    geom.userData.farCount=this.indices.length
    geom.userData.middleCount=this.indices.length+this.detail.length
    geom.setIndex(this.indices.concat(this.detail,this.trim))
    geom.computeBoundingSphere()
    return geom
  }
}

export function trimDistance(geometry:T.BufferGeometry,clearance:number){
  const {farCount,middleCount}=geometry.userData
  geometry.setDrawRange(0,clearance>295?farCount:clearance>123?middleCount:Infinity)
}

export class District {
  readonly r:()=>number
  readonly masses=new Layer()
  readonly detail=new Layer()
  readonly frame=new T.Matrix4()
  readonly part=new T.Object3D()
  readonly worldMatrix=new T.Matrix4()
  readonly tmpNormal=new T.Matrix3()
  readonly vec=new T.Vector3()
  nearby=false
  constructor(public name:string,seed:number){
    this.r=random(seed)
  }
  origin(x:number,s:number,yaw=0,y=0){
    this.frame.makeRotationY(yaw).setPosition(x,y,-s)
  }
  // Local z is the direction of the facade, +y is up, longitudinal route distance is -z.
  stamp(g:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,emission=0,texture=0,rz=0,rx=0){
    const bucket=this.nearby?this.detail:this.masses
    const a=g.getAttribute('position'), n=g.getAttribute('normal')
    const p=this.part,v=this.vec
    p.position.set(x,y,z)
    p.scale.set(w,h,d)
    p.rotation.set(rx,yaw,rz,'YXZ')
    p.updateMatrix()
    const m=this.worldMatrix.multiplyMatrices(this.frame,p.matrix)
    const normal=this.tmpNormal.getNormalMatrix(m)
    const base=bucket.xyz.length/3
    tint.setHex(c)
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(m)
      bucket.xyz.push(v.x,v.y,v.z)
      v.fromBufferAttribute(n,i).applyMatrix3(normal).normalize()
      bucket.normals.push(v.x,v.y,v.z)
      // Low bounce light under eaves and beneath the cloud line.
      const shade=emission>0?1:.92+.16*a.getY(i)+.08*v.y
      bucket.rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
      bucket.finish.push(emission,texture)
    }
    // Keep roof profiles, lit openings and wide structural elements at any range.
    // Index prefixes give the two coarser bands without allocating duplicate buffers.
    const radius=Math.max(w,h,d)
    const elevated=emission>0||texture>=8&&texture<9
    const fine=!elevated&&(radius<1.19||texture===3&&radius<2.67)
    const narrow=!elevated&&(radius<2.45||texture===3&&radius<4.8)
    const indices=fine?bucket.trim:narrow?bucket.detail:bucket.indices
    const ix=g.index
    if(ix)for(let j=0;j<ix.count;j++)indices.push(base+ix.getX(j))
    else for(let j=0;j<a.count;j++)indices.push(base+j)
  }
  box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rotation=0,kind=0){
    this.stamp(box,c,x,y,z,w,h,d,rotation,0,kind)
  }
  rail(c:number,from:number[],to:number[],width:number){
    const [a,b,d]=from,[x,y,z]=to
    const dx=x-a,dy=y-b,dz=z-d,u=Math.hypot(dx,dz)
    this.stamp(box,c,(x+a)/2,(y+b)/2,(z+d)/2,width,width,Math.hypot(u,dy),Math.atan2(dx,dz),0,0,0,-Math.atan2(dy,u))
  }
  frustum(c:number,x:number,y:number,z:number,w:number,h:number,d:number,top:number,segments=12,kind=0,yaw=0){
    this.stamp(taper(top,segments),c,x,y,z,w,h,d,yaw,0,kind)
  }
  rough(c:number,x:number,y:number,z:number,w:number,h:number,d:number,tree=false,angle=0){
    this.stamp(tree?leaf:rock,c,x,y,z,w,h,d,this.r()*PI,0,tree?3:1,angle)
  }
  pane(c:number,x:number,y:number,z:number,w:number,h:number,intensity:number,yaw=0){
    this.stamp(quad,c,x,y,z,w,h,1,yaw,intensity)
  }
  beacon(c:number,x:number,y:number,z:number,w:number,h:number,intensity:number){
    this.stamp(taper(1,14),c,x,y,z,w,h,w,0,intensity)
  }
  pick(set:number[]){return set[Math.floor(this.r()*set.length)]}
}

// 0 = painted trim, 1 = stone, 2 = clay tile, 3 = foliage, 4 = clapboard.
// A compact grain map stays stable under camera motion and uses hardware mip filtering.
export function cityMaterial(shortRange:boolean,breeze:T.Vector3,sky:Record<string,T.IUniform>){
  const noise=random(4073),data=new Uint8Array(256*256)
  for(let k=0;k<data.length;k++)data[k]=Math.floor(noise()*256)
  const grain=new T.DataTexture(data,256,256,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.magFilter=T.LinearFilter
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.generateMipmaps=true
  grain.needsUpdate=true
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=>shortRange?'shore':'skyline'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,sky)
    shader.uniforms.grain={value:grain}
    shader.uniforms.breeze={value:breeze}
    shader.vertexShader='uniform vec3 breeze; attribute vec2 finish; varying vec2 materialType; varying vec3 worldPos; varying vec3 faceDir;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      materialType = finish;
      worldPos = position;
      if(abs(finish.y-3.)<.25){
        float u=position.x*.15+position.z*.083;
        float mag=.010+.008*sin(u+breeze.z*.94)+.004*sin(2.31*u+breeze.z*1.66);
        transformed.xz += breeze.xy*mag;
      }
      faceDir = normal;`)
    shader.fragmentShader=skyColour+'\nuniform vec3 breeze; uniform sampler2D grain; varying vec2 materialType; varying vec3 worldPos; varying vec3 faceDir;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p = worldPos;
      vec3 n = normalize(faceDir);
      float cameraDist = length(p-cameraPosition);
      vec3 rank = abs(n);
      vec2 grainUV = rank.y>max(rank.x,rank.z) ? p.xz : (rank.x>rank.z?p.zy:p.xy);
      float blotches = texture2D(grain,grainUV*.00122).r;
      float details = texture2D(grain,grainUV*.021).r;
      float k = materialType.y;
      float albedo = .95 + (blotches-.5)*.3+(details-.5)*.24;
      if(k>.5){
        if(k<1.5){
          float wet = smoothstep(-1.,3.85,p.y+blotches*1.4);
          albedo *= (.51+.49*wet)*(.75+blotches*.47);
          float y = 1.68*p.y+.17*blotches;
          float wall = smoothstep(.26,.41,texture2D(grain,vec2(1.,.21)*grainUV*.0055).r);
          vec2 brick = vec2(p.x+p.z+floor(y)*.6,y);
          vec2 grid = abs(fract(brick+.5)-.5);
          float joint = 1.-smoothstep(.0,.054+fwidth(y),min(grid.x,grid.y));
          albedo *= (.83+wall*.2)-.16*joint*(1.-smoothstep(38.,172.,cameraDist));
          albedo *= 1.-.16*(1.-smoothstep(.01,.07+fwidth(y),abs(fract(y+.5)-.5)))*(1.-smoothstep(40.,140.,cameraDist));
        }else if(k<2.5){
          vec2 shingles = vec2(p.x+p.z,p.y*.74)*4.6;
          float seam = abs(fract(shingles.x+.5*floor(shingles.y))-.5);
          albedo *= .80+.22*smoothstep(0.,.1,seam)+.16*fract(shingles.y);
        }else if(k<3.5){
          float patches=texture2D(grain,grainUV*.0093).r;
          float twig=texture2D(grain,vec2(.86,1.2)*grainUV*.0165).r;
          float clump = (.47*patches+.28*details+.25*twig);
          float cover = smoothstep(.26,.82,clump);
          float edge=1.-abs(dot(n,normalize(cameraPosition-p)));
          albedo=(.68+1.09*cover)*(.86+.25*blotches)*(1.-.33*edge);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.038,.069,.048),.37);
          vec2 leafUV=(p.xy+.43*p.zz)*vec2(1.3,.8);
          float sunleaf=texture2D(grain,leafUV*.0129).r;
          float dapples=smoothstep(.40,.70,.56*sunleaf+.44*cover);
          diffuseColor.rgb += vec3(.037,.048,.015)*pow(cover,2.1)*max(n.y,.0);
          diffuseColor.rgb += vec3(.045,.043,.009)*dapples*(.29+.71*max(.0,n.x*.58+n.y*.38-n.z*.64));
        }else{
          float plank = p.y*5.4;
          albedo *= 1.-.38*(1.-smoothstep(.01,.12+fwidth(plank),fract(plank)))*(1.-smoothstep(55.,175.,cameraDist));
        }
      }
      diffuseColor.rgb *= albedo*(.68+.32*smoothstep(-2.,5.,p.y));`)
      .replace('#include <opaque_fragment>',`
      if(materialType.x>0.) outgoingLight=materialType.x*vColor.rgb;
      if(materialType.x>8.){
        float phase=materialType.x-9.;
        float gust=sin(.084*p.x+.14*p.z+1.61*breeze.z);
        float flutter=.94+.049*cos(12.8*breeze.z+phase)+.04*sin(8.7*breeze.z-2.7*phase);
        float spark=pow(max(0.,gust),4.);
        outgoingLight=vColor.rgb*flutter*(.92+spark*2.81);
      }
      #include <opaque_fragment>`)
      .replace('#include <fog_fragment>',`
      #ifdef USE_FOG
        float murk=smoothstep(.006,.015,fogDensity);
        float atmosphere = cameraDist * fogDensity * (.502+.498*murk);
        float falloff = 1.-exp(-atmosphere*atmosphere);
        float haze = mix(falloff,1.,smoothstep(394.,523.,cameraDist));
        float foot=1.-smoothstep(-2.,15.,p.y+blotches*2.);
        float closeup=(1.-smoothstep(260.,460.,cameraDist))*(1.-murk);
        float shelf=smoothstep(255.,410.,cameraDist)*(1.-smoothstep(430.,531.,cameraDist));
        vec3 air=fogColor*mix(vec3(1.),vec3(.64,.72,.99),foot*closeup);
        air*=1.-vec3(.112,.095,.05)*shelf*(1.-murk)*smoothstep(12.,33.,p.y);
        // Far towers collapse into the actual cloud colour behind them.
        // A constant fog colour otherwise leaves pink cutouts high in the sky.
        if(cameraDist>216.){
          vec3 viewRay=normalize(p-cameraPosition);
          vec3 skyAtPixel=skyRadiance(viewRay);
          float blend=smoothstep(216.,495.,cameraDist)*smoothstep(-.04,.062,viewRay.y);
          air=mix(air,skyAtPixel,blend);
          if(cameraDist>432.)air=mix(air,skyAtPixel,smoothstep(432.,523.,cameraDist));
        }
        gl_FragColor.rgb=mix(gl_FragColor.rgb,air,haze);
      #endif`)
  }
  return m
}

import { Frustum, Matrix4, type Camera, type Scene, type InstancedMesh, type Vector2, type Vector4 } from 'three'

/**
 * Conservative visibility of the lower houses + roofs only. The floor, points,
 * fog sheet and cloud surface retain their existing visibility. World z is -s.
 * Use the camera actually rendering this pass, after updateMatrixWorld().
 */
export interface Openings {
  rift: { value: Vector4 }
  rift2: { value: Vector4 }
  coverBias: { value: Vector2 }
}

// Padded around the two static InstancedMeshes in below.ts. The CPU test checks
// the generated bounds, including the tilted cone overhang, before any replay.
export const footprint = { left:-5100, right:4200, back:-5600, front:4100, top:-2000 }

const view = new Frustum()
const projection = new Matrix4()

function intersects(r:Vector4, bias:number, left:number, right:number, back:number, front:number) {
  // No transparent fragments outside the ellipse enlarged by 18.055 m on
  // the x semi-axis: 5.2 (dissolve) + 9 + 2.5 (billow, wisps) + 1.355
  // (fine.g). The shader measures both axes in units of the x semi-axis.
  if (!(r.w >= .002 && r.z > 0 && bias >= 0 && bias <= 17.5)) return true
  const ux = Math.max(left-r.x, r.x-right, 0) * r.w
  const uz = Math.max(back-r.y, r.y-front, 0) * r.z
  const edge = 1 + (19 - bias) * r.w
  if (ux*ux + uz*uz > edge*edge) return false
  // A second conservative reject for an opening behind or beside the camera.
  // Test the support of its entire padded elliptical cylinder, y=-8..4.
  for(const plane of view.planes) {
    const n=plane.normal
    const dx=n.x/r.w, dz=n.z/r.z
    const maxDistance = n.x*r.x+n.z*r.y + (n.y<0?-8:4)*n.y + plane.constant
                        + edge*Math.sqrt(dx*dx+dz*dz)
    if (maxDistance < -1) return false
  }
  return true
}

export function lowerBuildingsInView(eye:Camera, open:Openings, whale:boolean) {
  // Both whale openings have a different shape. Keep the whole lower world.
  if (whale || !('isPerspectiveCamera' in eye)) return true
  const e=eye.matrixWorld.elements, x=e[12], y=e[13], z=e[14]
  const b=footprint
  // Guard against a near-plane cut through the cloud sheet, a submerged
  // lens, a very high free camera or a viewpoint outside the static district.
  if (!(x>b.left && x<b.right && z>b.back && z<b.front && y>5 && y<60)) return true
  if (!('near' in eye) || typeof eye.near!=='number' || !(eye.near<=.2)) return true
  const p=eye.projectionMatrix.elements
  const nearRadius=eye.near*Math.sqrt(1+((1+Math.abs(p[8]))/p[0])**2+((1+Math.abs(p[9]))/p[5])**2)
  if (!(y-nearRadius>4)) return true
  // With no whale deformation, the surface before the wall term is
  // [-3.804,3.557]. The wall can depress it by another 3.9 m.
  // Intersect the entire bundle of eye-to-building rays with y=-8.
  // For all higher crossings the bundle is strictly inside this box.
  const k=(y+8)/(y-b.top)
  const left=x+(b.left-x)*k-1, right=x+(b.right-x)*k+1
  const back=z+(b.back-z)*k-1, front=z+(b.front-z)*k+1
  view.setFromProjectionMatrix(projection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  return intersects(open.rift.value,open.coverBias.value.x,left,right,back,front) ||
         intersects(open.rift2.value,open.coverBias.value.y,left,right,back,front)
}

// One instance per world, registered as the existing below.ts scene is built.
// Three r187 updates camera matrices before Scene.onBeforeRender and visits
// objects after it. A reflection therefore cannot inherit the main view's cull.
export function installLowerGate(scene:Scene, houses:InstancedMesh, roofs:InstancedMesh) {
  const previous=scene.onBeforeRender
  let active=false, whale=false, current:Openings|undefined
  scene.onBeforeRender=function(...args) {
    previous.apply(this,args)
    const eye=args[2]
    houses.visible=roofs.visible=active && (!current || lowerBuildingsInView(eye,current,whale))
  }
  return (open:boolean, hasWhale:boolean, openings:Openings) => {
    active=open
    whale=hasWhale
    current=openings
  }
}

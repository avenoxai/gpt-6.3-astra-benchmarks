import * as T from 'three'
import {wind} from '../../route'
import {turbulence} from '../../turbulence'

const common=`
 uniform vec4 ship;
 uniform vec4 air;
 uniform vec4 front;
 uniform vec2 flow;
 uniform float radius;
 uniform sampler2D field;
 varying vec3 at;
 varying vec4 layer;
 varying vec2 drift;
`
const vertex=common+`
 // Sample the same displacement field and lee shelter as the cloud deck.
 float swell(vec2 xz){
   vec2 tex=xz+vec2(-air.x*.23,air.x*.86)+vec2(4.*sin(xz.y*.021+air.x*.09),.44*cos(xz.x*.087+air.x*.38));
   vec4 a=textureLod(field,tex/121.,0.);
   vec4 b=textureLod(field,tex/59.+a.rg*.064,0.);
   vec2 d=xz-ship.xy;
   vec2 local=vec2(dot(d,ship.zw),dot(d,vec2(-ship.w,ship.z)));
   float nearField=smoothstep(8.,45.,length(local*vec2(1.,.52)));
   float wave=(a.r-.5)*3.8+(b.g-.5)*1.35+(b.b-.55)*.87;
   float way=smoothstep(0.,2.,abs(local.x))*exp(-.16*abs(local.x))*exp(-.125*abs(local.y));
   return -.38+mix(.12,1.,nearField)*wave+way*.46;
 }
 void main(){
   float v=position.y;
   vec2 ray=vec2(cos(position.x),sin(position.x));
   vec2 current=normalize(flow);
   float lee=dot(ray,current);
   float wake=smoothstep(.47,.96,lee);
   vec2 center=modelMatrix[3].xz;
   float seed=center.y*.136;
   float turn=air.x*.78+seed;
   float gust=.61*sin(3.*position.x-turn)+.39*sin(7.*position.x+turn*.73+.16);
   // Sample the foot on a ring. Loose billows break away from the side
   // and drift downwind on independent life cycles.
   float skirt=position.z;
   float side=dot(ray,vec2(-current.y,current.x));
   float span=radius*(.817+v*(.853+.68*wake))+.211*gust;
   float high=.127+.09*sin(position.x*4.-turn)*sin(3.14159*v);
   if(skirt>.5){
     float tag=skirt*2.399963+seed;
     float life=fract(air.x*(.187+.036*sin(tag*15.))+.72*tag);
     float a=tag+.188*sin(air.x*.93+tag);
     ray=vec2(cos(a),sin(a));
     lee=dot(ray,current);
     side=abs(dot(ray,vec2(-current.y,current.x)));
     drift=.32*current+1.22*(current-lee*ray);
     vec2 xz=center+radius*(.95+.18*life)*ray+life*(.59+.28*lee)*drift*2.9;
     float weight=.5+.49*sin(tag*7.);
     high=-.18+(.92+.87*weight)*life;
     float lift=swell(xz);
     vec2 size=vec2(2.83+weight*1.312,1.34+.75*weight)*(.657+life*.56);
     at=vec3(xz.x,lift+high,xz.y)+transpose(mat3(viewMatrix))*vec3(position.xy*size,0.);
     layer=vec4(position.xy,skirt,smoothstep(.0,.41,life)*(1.-smoothstep(.52,1.,life))*
       smoothstep(-.29,.47,at.y-lift)*(.45+.55*side));
   }else{
     vec2 xz=center+span*ray+current*max(.0,high)*.54;
     at=vec3(xz.x,swell(xz)+high,xz.y);
     layer=vec4(v,skirt,0.,side);
     drift=current*.27+1.45*(current-lee*ray);
   }
   gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
 }
`
const fragment=common+`
 void main(){
   float v=layer.x,skirt=layer.z;
   float age=air.x;
   float dist=length(cameraPosition-at);
   vec2 xz=at.xz;
   vec2 q=xz+.39*at.y+vec2(-age*.23,age*.86);
   vec4 phase=texture2D(field,.024*q);
   // The local phase wraps twice, offset by half a period, to avoid sliding seams.
   float t=age*.242;
   float f=fract(t),g=fract(t+.5);
   vec2 tc=(xz+vec2(-.33,.72)*at.y+phase.rg*1.574+q*.31)/22.;
   vec4 fog=mix(texture2D(field,tc-f*.233*drift),texture2D(field,tc-g*.233*drift),abs(2.*f-1.));
   vec4 lace=texture2D(field,.16*q+fog.rg*.226+vec2(.01,-.035)*age);
   float ripple=phase.b*.23+fog.g*.48+lace.b*.136+lace.g*.154;
   float energy=smoothstep(.32,.772,ripple);
   float sweep=exp(-abs(length(at.xz-front.xy)-front.z+.9*phase.g)*.82);
   float flash=sweep*front.w;
   vec3 mist=mix(vec3(.093,.149,.223),vec3(.397,.465,.654),energy);
   float alpha;
   if(skirt<.5){
     float foam=exp(-abs(v-.291+.26*(ripple-.5))*11.);
     float plume=smoothstep(.23,.776,abs(layer.w))*.39;
     alpha=(1.-smoothstep(.07,.926,v))*(.638-.32*energy+plume*energy*.21);
     mist=mix(vec3(.003,.005,.019),mist,energy*(.422*foam+.349*plume));
   }else{
     float rim=1.-smoothstep(.0,.92,length(layer.xy)+.216*(fog.r-.57));
     alpha=layer.w*rim*(.044+.47*energy);
   }
   mist+=vec3(.58,.776,.748)*flash;
   float haze=exp(-dist*dist*air.y*air.y*.86);
   gl_FragColor=vec4(mist,clamp(alpha*haze*air.z,0.,1.));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`

function skirt(){
  const pts=[],ix=[]
  for(let sheet=0;sheet<=48;sheet++){
    const columns=sheet===0?84:3,rows=sheet===0?9:4
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const a=pts.length/3,b=a+columns+1
      if(sheet===0)pts.push(i/columns*Math.PI*2,j/rows,0)
      else pts.push(i/columns*2-1,j/rows*2-1,sheet)
      if(j<rows&&i<columns)ix.push(a,b,a+1,a+1,b,b+1)
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  geom.setIndex(ix)
  geom.boundingSphere=new T.Sphere(new T.Vector3(),38)
  return geom
}
export function breezes(){
  const geo=skirt()
  const ship=new T.Vector4(),front=new T.Vector4()
  function around(parent:T.Group,r:number){
    const velocity=new T.Vector2()
    const air=new T.Vector4()
    const material=new T.ShaderMaterial({
      uniforms:{ship:{value:ship},air:{value:air},front:{value:front},flow:{value:velocity},
        radius:{value:r},field:{value:turbulence()}},
      vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:T.DoubleSide
    })
    material.forceSinglePass=true
    const column=new T.Mesh(geo,material)
    column.name='Köpük • rüzgaraltı'
    column.renderOrder=3.69
    parent.add(column)
    return (x:number,s:number,t:number,density:number,fade:number)=>{
      const w=wind(x,s,t-.894)
      column.visible=fade>.002
      air.set(t,density,fade,0)
      velocity.set(w.x,w.z)
    }
  }
  return {around,ship,front}
}

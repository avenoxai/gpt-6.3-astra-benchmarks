import {fissure} from './whale/breach'
import * as T from 'three'

// March along the *view ray* below the cloud deck. Near turbulence, narrow strands
// and the far city move at different apparent speeds as the camera clears the gunwale.
export function vapour(scene:T.Scene,uniforms:Record<string,T.IUniform>){
 const geo=new T.PlaneGeometry(2,2)
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   varying vec3 world;
   void main(){
    world=cameraPosition+vec3(position.x*1300.,-cameraPosition.y-1.52,position.y*1300.);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   varying vec3 world;uniform vec2 coverBias;uniform vec4 rift,rift2,companion,rupture;
   uniform float u,night,fogAmount,density;uniform vec3 fogC;uniform sampler2D field;uniform vec3 seaLow,seaHigh,sunDir,disc;
   ${fissure}
   float gap(vec2 xz,vec4 hole){
    float radius=1./hole.w;
    return (length((xz-hole.xy)*hole.wz)-1.)*radius;
   }
   float evaluate(vec3 p){
    vec2 shift=vec2(-u*.23,u*.86)+vec2(4.*sin(p.z*.021+u*.09),.44*cos(p.x*.087+u*.38));
    vec2 q=p.xz+shift;
    q+=vec2(p.y*.34,p.y*.7);
    vec4 n=textureLod(field,q*.009,0.);
    float a=gap(p.xz,rift)+coverBias.x;
    float b=gap(p.xz,rift2)+coverBias.y;
    float c=calfAt(p.xz);
    float d=cutAt(p.xz);
    float hole=min(min(a,b),min(c,d));
    float shelf=hole+(n.r-.51)*10.+(n.b-.5)*6.-abs(p.y)*.84;
    float mass=textureLod(field,q*.037+n.rg*.164,0.).g;
    float roll=mass*.55+n.g*.37+n.b*.22;
    float weight=smoothstep(-12.,2.,shelf+(roll-.5)*10.);
    return (.16+.78*smoothstep(.25,.79,roll))*weight;
   }
   void main(){
    vec3 v=normalize(world-cameraPosition);
    float len=distance(world,cameraPosition);
    if(len>430.)discard;
    float nearPlane=max(.03,-v.y);
    vec3 col=vec3(.0);float trans=1.;
    for(int i=0;i<9;i++){
     float q=float(i)/8.;
     float height=1.88+25.*q*q;
     vec3 p=cameraPosition+v*((cameraPosition.y+height)/nearPlane);
     float sampleD=evaluate(p);
     float absorb=1.-exp(-sampleD*(.78+q*.58));
     float light=mix(.15,.84,1.-q);
     vec3 cold=mix(seaLow,seaHigh,light)*(.51+.44*sampleD);
     float scatter=pow(max(.0,dot(sunDir,-v)),3.);
     vec3 l=cold+disc*scatter*.118*(1.-night*.71);
     col+=l*trans*absorb;trans*=1.-absorb;
    }
    vec2 distant=(cameraPosition+v*((cameraPosition.y+155.)/nearPlane)).xz;
    vec4 air=texture2D(field,distant*.00286+vec2(.002,.004)*u);
    float veil=.13+.69*smoothstep(.51,.82,air.g)*smoothstep(.21,.87,air.r);
    vec3 airCol=mix(seaHigh*.39,vec3(.084,.083,.19),air.r);
    float haze=1.-smoothstep(.0,.5,-v.y);
    veil=mix(veil,.84,haze);
    col+=trans*airCol*veil;
    trans*=1.-veil;
    // The gap sits behind the same fog column as its rim. Do not expose
    // the night-blue underside as a cutout when visibility drops.
    float hazeT=exp(-len*len*density*density*.8);
    vec3 color=mix(fogC,col/max(.001,1.-trans),hazeT);
    gl_FragColor=vec4(color,1.-trans*hazeT);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.renderOrder=3;mesh.frustumCulled=false
 scene.add(mesh)
 return mesh
}

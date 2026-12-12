export const vertex=`
 attribute vec4 particle;
 attribute vec4 variation;
 varying vec2 tex;
 varying float alpha;
 varying vec3 tint;
 varying vec4 age;
 varying vec2 eddy;
 varying vec3 throat;
 uniform float night,density;
 uniform vec3 fogC;
 uniform vec4 archFrame;
 void main(){
   vec3 world=instanceMatrix[3].xyz;
   vec4 pos=viewMatrix*vec4(world,1.);
   vec2 offset=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   pos.xy+=offset;
   gl_Position=projectionMatrix*pos;
   // Rotate the internal eddies, never the compressed outline. Carry each
   // fragment's actual position back into the local frame of the stone opening.
   tex=uv*2.-1.;
   age=variation;
   float c=cos(particle.x),s=sin(particle.x);
   eddy=mat2(c,s,-s,c)*tex;
   vec3 sampleAt=world+transpose(mat3(viewMatrix))*vec3(offset,0.);
   vec2 delta=sampleAt.xz-archFrame.xy;
   throat=vec3(dot(delta,archFrame.zw),sampleAt.y,dot(delta,vec2(-archFrame.w,archFrame.z)));
   float dist=length(pos.xyz);
   float veil=exp(-dist*dist*density*density);
   alpha=particle.y*veil*smoothstep(3.5,15.,dist);
   vec3 coal=mix(vec3(.054,.064,.11),vec3(.205,.163,.149),particle.z);
   vec3 water=mix(vec3(.348,.397,.482),vec3(.839,.756,.648),particle.z);
   tint=mix(coal,water,particle.w)*(1.-.376*night);
   tint=mix(tint,tint*vec3(.59,.637,.764)+vec3(.011,.006,.004),variation.w);
   tint=mix(fogC,tint,veil);
 }`
export const fragment=`
 uniform sampler2D field;
 uniform float archSpan;
 varying vec2 tex;
 varying vec2 eddy;
 varying float alpha;
 varying vec3 tint;
 varying vec4 age;
 varying vec3 throat;
 void main(){
   float r=dot(tex,tex);
   if(r>=1.||alpha<.00015)discard;
   float transmission=1.;
   if(archSpan>0.){
     float u=throat.x/archSpan;
     float gap=4.+12.5*sqrt(max(.0,1.-u*u))-throat.y;
     float clear=max(gap,abs(throat.z)-4.59);
     transmission=smoothstep(.0,.837,clear);
     if(transmission<.001)discard;
   }
   vec2 st=eddy*vec2(.216,.216-.063*age.x)+vec2(.179,.287)*age.y+vec2(.016,.029)*age.z;
   vec4 a=texture2D(field,st);
   vec4 b=texture2D(field,st*1.821+a.gr*.124);
   vec4 fine=texture2D(field,st*3.61+.138*b.rg+age.z*.032);
   float mass=.401*a.g+.322*b.g+.143*a.b+.134*fine.g;
   float flecks=smoothstep(.292,.801,mass+.212*(1.-r));
   float edge=1.-smoothstep(.01,.997,r+.27*(.479-a.g));
   float weight=alpha*edge*(.16+.84*flecks)*transmission;
   float shade=.566+.749*mass+.101*tex.y+.117*fine.b;
   gl_FragColor=vec4(tint*shade,weight);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`

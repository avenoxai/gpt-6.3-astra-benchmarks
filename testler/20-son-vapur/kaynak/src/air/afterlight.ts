// A lower bank than the daytime cirrus. Samples fan out from the eye,
// leaving a negative-space channel for the whale's silhouette.
export const afterlight=`
 vec3 evening(vec3 sky,vec3 ray,float distanceToSun,float warp){
   float nightAir=passage.x;
   if(nightAir<.001||ray.y<-.14)return sky;
   float h=ray.y,azure=passage.y;
   float glare=exp(-3.3*distanceToSun);
   float high=smoothstep(.036,.39,h);
   vec3 colour=sky*mix(vec3(.68,.83,.96),vec3(.37,.55,.74),azure);
   float faded=exp(-abs(h-.063)*8.8);
   vec3 edge=mix(vec3(.308,.098,.036),vec3(.064,.052,.096),azure);
   float silver=1.-smoothstep(.043,.046,distanceToSun);
   colour+=edge*(.32+1.86*glare)*faded;
   colour+=vec3(.7,.7,.89)*(.14*silver+glare*glare*.044);
   // Tiny points occupy stable angular cells. The cone at a pixel filters them at distance.
   vec2 grid=vec2(atan(ray.x,-ray.z),asin(clamp(h,-1.,1.)))*112.;
   vec2 cell=floor(grid);
   vec2 uv=fract(grid)-.5;
   float seed=hash(cell);
   uv+=vec2(hash(cell+1.),hash(cell-1.))*.42-.21;
   float intensity=.35+.65*hash(cell-16.);
   float point=exp(-dot(uv,uv)*154./intensity);
   float signal=(.27+.73*azure)*(.2+.8*high)*smoothstep(.976,.999,seed);
   colour+=signal*point*vec3(.62,.87,1.)*intensity*(.55+.22*sin(u*2.+93.*seed));
   if(h<.29){
     float trans=1.;
     vec3 mass=vec3(0.);
     for(int j=0;j<6;j++){
       float z=float(j);
       float depth=1.+z*.44;
       vec2 q=(cameraPosition.xz+ray.xz*399.*depth)*.00042+vec2(.00044,-.00081)*u;
       vec4 cloud=textureLod(highField,q,1.);
       vec4 filament=textureLod(highField,q*3.7+cloud.rg*.072,1.);
       float top=(.034+.141*cloud.r+.042*filament.g)/depth-.048;
       float altitude=h-top;
       float body=(1.-smoothstep(-.015,.021,altitude))*smoothstep(-.014,.061,h);
       float shade=smoothstep(.284,.661,cloud.r+.19*filament.b);
       float density=body*shade*(.37+.47*cloud.g);
       float rim=exp(-abs(altitude)*184.);
       vec3 mist=mix(fogC,vec3(.036,.049,.122),.47+.21*filament.r);
       vec3 ice=vec3(.12,.217,.329);
       mist+=mix(edge,ice,azure)*rim*(.18+.88*glare)*(.29+.77*filament.r);
       mass+=density*trans*mist;
       trans*=1.-density;
     }
     colour=colour*trans+mass;
   }
   return mix(sky,colour,nightAir*smoothstep(-.02,.073,h+.006*(warp-.5)));
 }`

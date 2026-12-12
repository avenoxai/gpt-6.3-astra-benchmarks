exec(open('upgrade.py').read().split("edit('skull.js'")[0])
p='coast.js'
s=open(p).read()
a=s.index('for(let i=0;i<164;i++)')
b=s.index('bake(land)',a)
s=s[:a]+'''
// Wind-eroded headlands behind the cove
function ridgeNoise(a,r){
 return .38*sin(a*3+.7*r)+.21*sin(a*7+1.1*r)+.127*cos(a*13+.51*r)+.1*sin(a*24+r)+.059*sin(a*48+1.143*r)+.046*cos(a*79+.36*r)+.033*sin(a*132+.56*r)
}
for(let i=0;i<2;i++){
 patch(land,rockB,640,24,(u,v,j,k)=>{
 let a=-PI*1.02+u*PI*1.32,r=451+158*i+66*sin(5*a+i)+89*v+47*ridgeNoise(a*2,7*v+33*i)
 let y=48+36*i+58*ridgeNoise(2*a,1.55*i)+26*ridgeNoise(7*a,i*6)
 return V(cos(a)*r, -4+v*y+R(-2,2)*v,sin(a)*r)
 })
}
function stack(x,z,h,w){
 let r=R(0,7),skew=R(-.5,.5)
 patch(land,rockB,78,46,(u,v,i,j)=>{
 let a=u*TAU,rs=ridgeNoise(a,r+v*1.9),rw=1.06-.45*v-.48*S(.58,1,v),cap=S(.91,1,v)
 let f=(rw+.27*rs+.049*sin(a*19+3*v+r)+.03*sin(a*8+29*v)+.038*R(-1,1))*(1-cap)
 let y=-3+(h+3)*v+(1-cap)*(2.4*ridgeNoise(3*a,r+v*6)+3*rs)
 return V(x+w*(f*cos(a)+skew*v),y,z+w*(.84*f*sin(a)-.23*v))
 })
}
for(let [x,z,h,r] of [[-204,52,45,24],[-255,94,22,17],[155,-140,45,24],[184,272,31,13],[-399,347,26,10],[-526,471,92,38],[109,544,63,26]]){
 stack(x,z,h,r)
 for(let i=0;i<6;i++)stack(x+R(-1.2,1.2)*r,z+R(-r,r),h*R(.14,.79),r*R(.18,.78))
}
'''+s[b:]
s=s.replace('78,46','46,29').replace('beacon(-255,94,1.48)','')
open(p,'w').write(s)
edit('light.js',[
 ('float coast=ss(102.,440.,dist);','float coast=ss(142.,515.,dist);'),
 ('float y=max(d.y,.0)','float y=max(d.y,.0001)'),
 ('vec3(.65,.43,.28)*pow(s,6.)','vec3(.42,.245,.106)*pow(s,7.)'),
 ('vec3(.84,.624,.394)*pow(s,5.)','vec3(.72,.504,.314)*pow(s,6.)'),
 ('c=mix(air(d)*1.025,c,ss(-.052,.19,y));','''c=mix(air(d),c,ss(.004,.152,d.y));
 c+=vec3(.192,.133,.078)*pow(s,38.);
 c*=.93;'''),
 ('float h=.42*swell','float h=.42*swell'),
 ('vec3 norm=bump(vec3(0.,1.,0.),h);','''vec3 norm=bump(vec3(0.,1.,0.),h);
 norm=normalize(mix(norm,vec3(0.,1.,0.),.78*ss(148.,572.,dist)));'''),
 ('gl_FragColor=vec4(mix(c,air(-V),haze(P,dist)),1.);','''c=mix(c,air(-V),max(haze(P,dist),ss(310.,630.,dist)));
 gl_FragColor=vec4(c,1.);'''),
 ('float ao=0.,sum=1.;','float ao=0.,sum=1.;'),
 ('c*=1.-.76*ao/12.','c*=1.-.76*ao/12.*ss(222.,74.,z)'),
 ('gl_FragColor=vec4(mix(color,air(-V),haze(P,dist)),1.);','''float vapor=haze(P,dist);
 #if KIND == 5
 vapor=max(vapor,.959*ss(108.,423.,dist));
 #elif KIND == 1 || KIND == 2 || KIND == 3 || KIND == 4 || KIND == 8 || KIND == 9
 float silhouette=ss(30.,36.,tm)*ss(.59,1.,dot(-V,sun));
 color*=1.-.47*silhouette;vapor*=1.-.77*silhouette;
 #endif
 gl_FragColor=vec4(mix(color,air(-V),vapor),1.);'''),
 ('vec3(.26,.233,.192)','vec3(.246,.219,.179)'),
 ('color+=C*.34','color+=C*.195'),
 ('vec3(.475,.592,.66)','vec3(.468,.579,.648)'),
 ('vec3(.99,.815,.605)','vec3(.948,.736,.542)'),
 ('vec3(.1,.068,.044)','vec3(.057,.041,.022)'),
 ('ss(-.052,.19,y)','ss(.0,.19,y)') if False else ('float wash=ss(26.,13.','float wash=ss(31.,15.')
])
edit('skull.js',[('ang*33.,r*4.','ang*36.+sin(ang*13.)*.8+r*1.72,r*7.'),('1.13,.698,.206','1.02,.639,.17'),('c*=.8+.39','c*=.72+.39'),('c*=.4+.6*ss(.86,.12,a.y);','c*=.37+.63*ss(.68,.034,a.y); c*=.81+.27*fb(a*48.);')])
edit('film.js',[
 ('V(21,6.29,15)','V(21,5.48,15)'),
 ('V(41,9.9,121)','V(35,9.9,129)'),
 ('V(44,9,112)','V(27,8,122)'),
 ('plus(C,0,4,1)','plus(C,0,8,1)'),
 ('47+2.46*u','49+1.36*u'),
 ('-8,-2+12*u,6','-8,-2+17*u,6'),
 ('a*348-198+t*1.52,b*14,c*203-107','a*392-202+t*1.35,b*14,c*263-127'),
 ('for(let i=0;i<23;i++){','''for(let i=0;i<43;i++){
 let [a,b,c,d,e]=scud[i+100],p=V(850*a-546+t*1.37,3+b*15,1050*c-376)
 if(abs(p.x)>72||p.z< -72||p.z>440)puff(p,245+136*e,39+33*d,.59,.64,.71,.766)
 }
 for(let i=0;i<23;i++){'''),
 ('4+v*17,3+v*14','6+v*24,4+v*16'),
 ('5+v*21,3+v*16','7+v*31,6+v*24')])
edit('spine.js',[
 ('headY=5.03+','headY=4.62+'),
 ('head.rotation.set(.139+','head.rotation.set(.139+.235*(1-wake)+'),
 ('w=sin(v*PI)**.83','w=sin(v*PI)**.65'),
 ('6.63*w*(1-v)','9.44*w*(1-v)'),
 ('-6.64*w*(1-v)','-14.82*w*(1-v)**1.46')])


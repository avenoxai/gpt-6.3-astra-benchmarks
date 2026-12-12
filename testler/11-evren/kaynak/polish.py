def patch(p,pairs):
 s=open(p).read()
 for a,b in pairs:
  if a not in s:print('missing',a)
  s=s.replace(a,b)
 open(p,'w').write(s)
patch('core.js',[('ss(4.45,7.9','ss(5.82,8.24'),('ss(4.6,7.5','ss(5.9,8.15'),('1.69*f+2.1*g','1.69*f+1.58*g'),('b=dir(ang,h);let galaxy=', '''b=dir(ang,h);let band=mul(galX,-1).addScaledVector(galY,.82-.89*ss(20.7,25.2,t)).addScaledVector(galZ,.048).normalize();b=blend(b,band,ss(19.94,22.16,t));let galaxy='''),(' .27+.57*galaxy',' .065+.88*galaxy'),('revolve*2.2','revolve*2.01'),('23.43928','23.43928')])
patch('light.js',[
('vec3(.024,.039,.07)','vec3(.076,.11,.172)'),('vec3(1.6,1.24,.9)','vec3(1.96,1.42,.9)'),
('ss(15.8,18.98','ss(14.21,18.65'),
('glow=f*(edge*','''float hot=length(normalize(off)-normalize(rot[0]*.752+rot[1]*.659));
  vec3 fire=vec3(1.,.57,.16)*(.074/(.028+hot))*(exp(-rim*76.)+.26*exp(-rim*10.));
  glow=f*(fire+edge*'''),
('vec3(.17,.45,.9)*(.18+.95','vec3(.17,.45,.9)*(.22+1.15'),
('smoothstep(-.54,.72','smoothstep(-.57,.58')])
patch('space.js',[
('8.15-mag','8.76-mag'),('1.35+br*br*3.67','2.27+br*2.31+br*br*3.58'),('gain*=br*1.54','gain*=pow(br,.78)*1.87'),
('(.50+.60*ss(8.6,14.5,p))','(.68+.73*ss(8.6,14.5,p))'),
('(.082+.918*ss(16.5,20.92,p))','(.135+.865*ss(16.5,20.92,p))'),
('arm=(r,i)=>Math.log(.083+r)*3.91+.08*Math.sin(r*23)+i*pi*.5+.98','arm=(r,i)=>Math.log(.083+r)*3.25+.092*Math.sin(r*19+i*3.78)+.033*Math.sin(45*r+i*2.9)+i*pi*.5+.98+.17*Math.cos(12*r+i*2.7)'),
('(.045+.087*rnd()+.014/r)','(.069+.122*rnd()+.017/r)'),('(.012+.026*rnd())','(.008+.016*rnd())'),('(.19,.27,.34)','(.14,.23,.3)'),('env(p)*.69','env(p)*.125'),
('a<.143?.41','a<.143?.13'),('V(.077,.049,.021)','V(.024,.016,.008)'),('(.09+rnd()*.56)','(.12+rnd()*.68)'),
('1.8e6+(rnd()**1.4)*44e6','3.7e6+(rnd()**1.4)*43e6'),('(.25+rnd())*79000','(.19+rnd())*48500'),('tone(c,.6),l*2.7','tone(c,.088),l*1.75'),('push(u,V(.96,.66,.43),size*6)','push(u,V(.74,.61,.53),size*3.39)'),
('15e6,p=>ss(20.95,22.7,p)','15e6,p=>ss(21.5,22.9,p)'),
('let l=.35+.65*rnd()','let l=.45+.61*rnd()'),('(.10+.21*rnd())','(.048+.097*rnd())'),('i%9==0','i%4==0'),
('tone(color,.036*l','tone(color,.10*l'),
('isCore?.39:.48','isCore?.27:.68'),
('.94+1.51*rnd()','1.08+1.72*rnd()'),('*.56),.035','*.35),.026'),('l*.16),.097','l*.089),.071'),
('th=(rnd()**3*.11+.006)','th=(rnd()**3*.13+.004)'),
('l*1.8),4.2','l*1.47),3.4')])
patch('main.js',[('BODIES[focus].r*3.48','BODIES[focus].r*(focus===7?4.89:3.48)'),('let goal=log(body.r*3.48)','let goal=log(body.r*(i===7?4.89:3.48))')])
patch('ui.html',[('@media(max-width:760px)','@media(max-width:1150px){#tip{display:none}}@media(max-width:760px)'),('footer{bottom:14px}','footer{bottom:14px}#ruler span:nth-child(2n){display:none}')])

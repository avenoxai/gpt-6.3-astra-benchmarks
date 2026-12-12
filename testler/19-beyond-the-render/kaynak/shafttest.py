from stage import *
def beams():
 for i,y in enumerate([-46,-36,-25,-15,-8]):
  dot=light('Parchment • shaft','SPOT',(-3.45,y,8.3),(.85,y-2.71,.33),(.77,.91,1.),8230)
  dot.data.spot_blend=.87;dot.data.spot_size=.29;dot.data.shadow_soft_size=.128
  for j in [-1,1]:
   glint=light('Tracery','SPOT',(-3.45,y+.24*j,8.3),(.85+.21*j,y-2.61+j*.63,.33),(.69,.86,1),5400)
   glint.data.spot_blend=.77;glint.data.spot_size=.064 if j==-1 else .11;glint.data.shadow_soft_size=.08
 rig=b.data.objects.get('Tracking bounce • no geometry')
 l=light('Loch | reflected fill','AREA',(1.2,1.25,-1.02),(0,.12,0),(.47,.72,1),58,1.32,rig)
 l.data.volume_factor=0
 l=light('Crown | cutout','AREA',(-.59,-.85,.65),(0,.2,.12),(.65,.9,1),26,.84,rig)
 l.data.volume_factor=0
 sc=b.context.scene;sc.view_settings.exposure+=.29
if __name__=='__main__':beams()

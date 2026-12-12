"""Narrow reflected sky in the flight feathers, visible during the frozen orbit."""
from stage import light,key,b
def build():
 rig=b.data.objects['RV.Corvus']
 rim=light('Selene | flight rim','AREA',(1.15,-.52,-.38),(.23,.01,.51),(.58,.76,1.),0,.43,rig)
 rim.data.shape='RECTANGLE';rim.data.size_y=.145
 for k,x in [(1068,0),(1069,23),(1090,37.8),(1104,51.),(1118,51.),(1134,32.),(1135,0)]:
  key(rim.data,'energy',k,x)
 return rim
if __name__=='__main__':build()

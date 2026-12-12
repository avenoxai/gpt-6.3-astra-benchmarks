"""Extra geometric plumage for macro shots, bound to the existing character."""
import bpy as b
import feather_detail
def apply(section):
 sc=b.context.scene
 ranges={'A':[(67,138),(259,324)],'C':[(721,804),(961,1020),(1069,1134)]}[section]
 ob=feather_detail.build()
 for lo,hi in ranges:
  for k,val in ((lo-1,True),(lo,False),(hi,False),(hi+1,True)):
   ob.hide_render=val;ob.keyframe_insert('hide_render',frame=k)
   ob.hide_viewport=val;ob.keyframe_insert('hide_viewport',frame=k)
 if section=='C':
  # Raise sampling during the shots at portrait distance. Cycles adaptation is retained.
  for lo,hi in ranges:
   for k,v in ((lo-1,20),(lo,40),(hi,40),(hi+1,20)):
    sc.cycles.samples=v;sc.cycles.keyframe_insert('samples',frame=k)
 sc.frame_set(sc.frame_start)
 return ob
if __name__=='__main__':
 o=apply(sec)

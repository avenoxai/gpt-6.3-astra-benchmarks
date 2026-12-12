"""Guard discontinuous camera boundaries from the shutter sampling across a cut."""
import bpy as b
def apply(sc):
 r=sc.render;keys=sorted(m.frame for m in sc.timeline_markers if m.camera)
 if not keys:return []
 ends=[k for i,first in enumerate(keys) for k in (first,(keys[i+1] if i+1<len(keys) else sc.frame_end+1)-1)]
 # On the fastest dolly out, ramp up motion blur as the angular speed decays.
 ramp={1316:.065,1317:.142,1318:.211,1319:.274,1320:.31} if 1315 in keys else {}
 # Shorter exposure for the eye, with continuous ramps from the surrounding movement.
 if 721 in keys:
  for a,z,amount in [(721,804,.157),(961,1020,.182)]:
   for k in range(a+1,z):
    u=min(1.,(k-a-1)/8,(z-k-1)/8)
    ramp[k]=.31+(amount-.31)*(u*u*(3-2*u))
 for k in sorted({u for p in ends for u in (p-1,p,p+1)}|set(ramp)):
  r.motion_blur_shutter=.009 if k in ends else ramp.get(k,.31)
  r.keyframe_insert('motion_blur_shutter',frame=k)
 for layer in sc.animation_data.action.layers:
  for strip in layer.strips:
   for bag in strip.channelbags:
    for fc in bag.fcurves:
     if fc.data_path=='render.motion_blur_shutter':
      for p in fc.keyframe_points:p.interpolation='CONSTANT'
      fc.update()
 sc.frame_set(sc.frame_start)
 sc['Shutter on camera boundaries']='0.009 frames only for incoming/outgoing frames. 0.31 elsewhere except the pullback at 1316-1319 and two deliberate eye exposures in IX and XII.'
 return ends
if __name__=='__main__':
 for scene in b.data.scenes:
  print('CUT GUARDS',scene.name,apply(scene))

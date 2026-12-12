"""8K editorial photographs from the animated scenes. Use only with src/reel --view.
Take a faster exposure to keep the iris, water and individual feather barbs clear in print.
Changes are made in memory. No key on the animated master is changed.
"""
def print_setup():
 assert a.size==7680 and a.open and not a.save
 if sec=='C':
  sc.cycles.adaptive_threshold=.013
  sc.cycles.adaptive_min_samples=12
 for layer in sc.animation_data.action.layers:
  for strip in layer.strips:
   for bag in strip.channelbags:
    for fc in bag.fcurves:
     if fc.data_path in ('cycles.samples','render.motion_blur_shutter'):fc.mute=True
 if sec=='C':sc.cycles.samples=128
 sc.render.motion_blur_shutter=.027 if sec=='C' else .048
 for k,stop,shift in [(771,6.3,.018),(1009,14,.002),(1076,7.1,.021)]:
  if sec!='C':break
  sc.frame_set(k)
  cam=sc.camera
  for layer in cam.data.animation_data.action.layers:
   for strip in layer.strips:
    for bag in strip.channelbags:
     for fc in bag.fcurves:
      if fc.data_path in ('dof.aperture_fstop','dof.focus_distance'):fc.mute=True
  depth=-(cam.matrix_world.inverted()@marks(tm(k))['eye.R']).z
  dof=cam.data.dof
  dof.aperture_fstop=stop;dof.focus_distance=depth+shift
  sc.frame_set(k)
  assert sc.cycles.samples==128 and abs(sc.render.motion_blur_shutter-.027)<.0001 and abs(dof.focus_distance-depth-shift)<.0001
  print('PRINT',k,dof.focus_distance,stop,flush=True)
print_setup()

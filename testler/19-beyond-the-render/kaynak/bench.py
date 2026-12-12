import bpy as b, time, math, json, os, random
from mathutils import Vector
from pathlib import Path
D=Path(__file__).resolve().parent.parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.world=b.data.worlds.new("Mist"); s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.05,.12,.2,1)
s.render.fps=24
s.render.resolution_percentage=100
s.render.use_persistent_data=True
s.render.image_settings.file_format="PNG"
s.render.image_settings.compression=18
p=b.context.preferences.addons['cycles'].preferences
p.compute_device_type='METAL';p.get_devices()
for dev in p.devices:dev.use=(dev.type=='METAL')
s.cycles.device='GPU';s.cycles.max_bounces=3;s.cycles.volume_bounces=0
s.cycles.use_denoising=True;s.cycles.use_adaptive_sampling=True
s.render.use_motion_blur=True;s.render.motion_blur_shutter=.33
s.render.engine='CYCLES'
def material(name,color,metal=0):
 m=b.data.materials.new(name);m.use_nodes=True; n=m.node_tree.nodes; sh=n.get('Principled BSDF')
 sh.inputs['Base Color'].default_value=(*color,1);sh.inputs['Metallic'].default_value=metal;sh.inputs['Roughness'].default_value=.24
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=63
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.31;bump.inputs['Distance'].default_value=.018
 m.node_tree.links.new(noise.outputs[0],bump.inputs['Height']);m.node_tree.links.new(bump.outputs[0],sh.inputs['Normal'])
 return m
def aim(o,target=(0,0,2)):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(2.1,-4.8,2.7));c=s.camera=b.context.object;aim(c);c.data.lens=53;c.data.dof.use_dof=True;c.data.dof.focus_distance=5.25;c.data.dof.aperture_fstop=2.8
b.ops.object.light_add(type='AREA',location=(-3,2,6));l=b.context.object;l.data.energy=1800;l.data.size=3;aim(l)
b.ops.object.light_add(type='AREA',location=(2,-1,5));l=b.context.object;l.data.energy=180;l.data.size=1;aim(l)
b.ops.mesh.primitive_plane_add(size=100);b.context.object.data.materials.append(material("Basalt",(.035,.05,.041)))
b.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=.7,location=(0,0,2));o=b.context.object;o.data.materials.append(material('Jet',(.008,.012,.022),.45));b.ops.object.shade_smooth()
b.ops.mesh.primitive_torus_add(major_radius=1.13,minor_radius=.018,location=(0,0,2));o=b.context.object;o.data.materials.append(material('Metal',(.88,.52,.12),.75))
for f in (1,14):
 o.rotation_euler=(1.02,.13*f,.08*f);o.keyframe_insert('rotation_euler',frame=f)
random.seed(47)
for k in range(400):
 q=o.copy();q.data=o.data;q.animation_data_clear();q.scale=(.4,.4,.4);q.location=(random.uniform(-8,8),random.uniform(2,20),random.uniform(-.1,8));q.rotation_euler=[random.random()*4 for i in range(3)];s.collection.objects.link(q)
b.ops.mesh.primitive_cube_add(size=30);o=b.context.object;m=b.data.materials.new('Fog');m.use_nodes=True;v=m.node_tree.nodes.new('ShaderNodeVolumeScatter');v.inputs['Density'].default_value=.012
out=m.node_tree.nodes.get('Material Output');m.node_tree.nodes.remove(m.node_tree.nodes.get('Principled BSDF'));m.node_tree.links.new(v.outputs[0],out.inputs['Volume']);o.data.materials.append(m)
for engine,sz,n in [('CYCLES',960,8),('BLENDER_EEVEE',960,16),('CYCLES',1920,12),('BLENDER_EEVEE',1920,32),('BLENDER_EEVEE',3840,24),('CYCLES',3840,10)]:
 s.render.engine=engine;s.render.resolution_x=sz;s.render.resolution_y=sz*9//16;s.cycles.samples=n;s.eevee.taa_render_samples=n
 for i in range(1,4):
  s.frame_set(i);s.render.filepath=str(D/f'tests/{engine}_{sz}_{i}.png')
  t=time.monotonic()
  try:b.ops.render.render(write_still=True)
  except Exception as e: print(repr(e));break
  record=dict(engine=engine,width=sz,samples=n,pass_n=i,time=round(time.monotonic()-t,3))
  with (D/'logs/bench.jsonl').open('a') as log:print(json.dumps(record),file=log)
  print('PROFILE',record,flush=True)

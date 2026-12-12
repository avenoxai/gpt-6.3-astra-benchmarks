"""Camera response, scattering and real stage lighting."""
from stage import *
def setup(width,engine,n,sec):
 sc=b.context.scene
 sc.render.engine=engine
 if engine=='CYCLES':
  p=b.context.preferences.addons['cycles'].preferences
  p.compute_device_type='METAL';p.get_devices()
  for dev in p.devices:dev.use=dev.type=='METAL'
  if not any(d.use for d in p.devices):raise RuntimeError('Metal GPU unavailable')
  sc.cycles.device='GPU'
 sc.cycles.samples=n;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.038
 sc.cycles.max_bounces=5;sc.cycles.volume_bounces=0;sc.cycles.diffuse_bounces=2
 sc.cycles.glossy_bounces=2;sc.cycles.transmission_bounces=3;sc.cycles.transparent_max_bounces=10
 sc.cycles.volume_step_rate=1.7;sc.cycles.sample_clamp_indirect=3;sc.cycles.use_denoising=True
 sc.eevee.shadow_pool_size='2048';sc.eevee.taa_render_samples=n;sc.eevee.volumetric_samples=64;sc.eevee.use_volumetric_shadows=True
 sc.render.resolution_x=width;sc.render.resolution_y=width*9//16;sc.render.resolution_percentage=100
 sc.render.use_motion_blur=True;sc.render.motion_blur_shutter=.31;sc.render.use_persistent_data=True
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB';sc.render.image_settings.color_depth='16' if width>=1920 else '8'
 sc.render.image_settings.compression=15
 sc.render.use_file_extension=True;sc.render.fps=24;sc.render.fps_base=1
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=0
 sc.render.compositor_device='GPU'
 sc.render.use_compositing=True
 tree=b.data.node_groups.new('CELLULOID | halation','CompositorNodeTree');sc.compositing_node_group=tree
 tree.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
 r=tree.nodes.new('CompositorNodeRLayers');r.location=(-320,90)
 glow=tree.nodes.new('CompositorNodeGlare');glow.location=(-20,90)
 for k,v in [('Type','Bloom'),('Quality','High'),('Threshold',1.38),('Strength',.21),('Size',.48),('Smoothness',.39)]:glow.inputs[k].default_value=v
 tree.links.new(r.outputs['Image'],glow.inputs['Image'])
 out=tree.nodes.new('NodeGroupOutput');out.location=(270,90);tree.links.new(glow.outputs['Image'],out.inputs[0])
 return sc
def node(tr,typ,x,y=0):
 n=tr.nodes.new('ShaderNode'+typ);n.location=(x,y);return n
def space(sec):
 sc=b.context.scene;world=sc.world=b.data.worlds.new('Negative | spectral falloff');world.use_nodes=True
 tr=world.node_tree;tr.nodes.clear();L=tr.links.new
 tex=node(tr,'TexCoord',-1240);space=node(tr,'VectorMath',-1030);space.operation='MULTIPLY';space.inputs[1].default_value=(1,1,3.9);L(tex.outputs['Normal'],space.inputs[0])
 noise=node(tr,'TexNoise',-824);noise.inputs['Scale'].default_value=1.2;noise.inputs['Detail'].default_value=5.7;noise.inputs['Roughness'].default_value=.59;noise.inputs['Distortion'].default_value=.21;L(space.outputs[0],noise.inputs['Vector'])
 sep=node(tr,'SeparateXYZ',-824,310);L(tex.outputs['Normal'],sep.inputs[0])
 m=node(tr,'Math',-620,340);m.operation='ADD';m.inputs[1].default_value=.1;L(sep.outputs[2],m.inputs[0])
 absn=node(tr,'Math',-430,350);absn.operation='ABSOLUTE';L(m.outputs[0],absn.inputs[0])
 f=node(tr,'Math',-235,290);f.operation='MULTIPLY_ADD';f.inputs[1].default_value=-.6;L(absn.outputs[0],f.inputs[0]);L(noise.outputs[0],f.inputs[2])
 cr=node(tr,'ValToRGB',-35,290);L(f.outputs[0],cr.inputs[0])
 cr.color_ramp.elements[0].position=.0;cr.color_ramp.elements[0].color=(.001,.0025,.005,1)
 cr.color_ramp.elements[1].position=.83;cr.color_ramp.elements[1].color=(.32,.49,.6,1)
 for v,c in [(.28,(.008,.018,.033)),(.48,(.028,.063,.099)),(.61,(.086,.171,.21))]:
  e=cr.color_ramp.elements.new(v);e.color=(*c,1)
 sky=node(tr,'Background',260,330);L(cr.outputs[0],sky.inputs[0]);sky.inputs[1].default_value={'A':.67,'B':.52,'C':.46,'D':.89}[sec]
 end=node(tr,'OutputWorld',970,260)
 if sec in 'AB':
  hd=node(tr,'TexEnvironment',-500,-225);hd.image=b.data.images.load(str(D/'assets/light/forest_slope_2k.hdr'));hd.image.pack()
  col=node(tr,'MixRGB',-10,-220);col.blend_type='MULTIPLY';col.inputs[0].default_value=1.;col.inputs[2].default_value=(.53,.8,.99,1);L(hd.outputs[0],col.inputs[1])
  amb=node(tr,'Background',260,-150);L(col.outputs[0],amb.inputs[0]);amb.inputs[1].default_value=.27 if sec=='A' else .21
  path=node(tr,'LightPath',220,60);mix=node(tr,'MixShader',690,260);L(path.outputs[0],mix.inputs[0]);L(amb.outputs[0],mix.inputs[1]);L(sky.outputs[0],mix.inputs[2]);L(mix.outputs[0],end.inputs[0])
 else:L(sky.outputs[0],end.inputs[0])
def stage_lights(root,sec):
 # lights move with the bird and are excluded from camera rays
 rig=obj("Tracking bounce • no geometry")
 con=rig.constraints.new('COPY_LOCATION');con.target=root
 h=1. if sec in 'AB' else 1.14
 l=light('Rim | high softbox','AREA',(-1.2,1.25,1.0),(0,0,0),(.58,.83,1),h*31,1.12,rig);l.data.volume_factor=0;l.data.shape='DISK';l.data.size_y=.36
 l=light('Eyelight | wet ivory','AREA',(.68,.93,.42),(0,.16,.06),(.89,.965,1),h*12,.46,rig);l.data.volume_factor=0;l.data.shape='DISK';l.data.size_y=.14
 l=light('Glide | dorsal edge','AREA',(1.48,-.64,.76),(0,-.1,0),(.54,.69,1),h*21,1.42,rig);l.data.volume_factor=0;l.data.shape='DISK';l.data.size_y=.29
 if sec in 'AB':
  light('Moon through firs','SUN',(-4,4,6),(0,0,0),(.69,.86,.98),2.1,.052)
  light('Exit strip','AREA',(-4,2,10),(0,-18,2),(.54,.84,1),830,10).data.volume_factor=.15
  for j,y in enumerate([-51,-38,-28,-17,-7]):
   l=light('Silver shaft %d'%j,'SPOT',(-5.2,y,15),(1.75,y-7,.05),(.72,.9,1),17300)
   l.data.spot_size=.31;l.data.spot_blend=.58;l.data.shadow_soft_size=.32
 else:
  light('Vault | hemisphere','SUN',(-2,-2,5),(0,0,0),(.6,.77,1),1.7,.3)
  l=light('Underwing | fresnel return','AREA',(.14,1.42,-1.45),(0,0,0),(.41,.61,.93),66,2.2,rig)
  l=light('Outline | blade','AREA',(-.25,-1.32,.06),(0,0,0),(.48,.83,1),92,.75,rig)
  l.data.shape='RECTANGLE';l.data.size_y=.18
  if sec=='C':
   g=light('Chrysos | pulse','POINT',(.13,.4,.017),(0,0,0),(1,.46,.089),.0,.115,rig)
   for t,v in [(30,0),(32,.36),(39,.22),(41.9,.38),(42,1.3),(44.45,2.8),(44.5,12),(44.7,.28),(47.26,.25),(47.55,1.2),(50,.31)]:key(g.data,'energy',fr(t),v)
 return rig
def fog(sec):
 if sec not in 'AB':return
 b.ops.mesh.primitive_cube_add(size=2,location=(0,-32,8.75));o=b.context.object;o.name='Aerosol | forest air';o.scale=(24.1,32,11.8)
 mat=b.data.materials.new('Aerosol | anisotropic');mat.use_nodes=True;tr=mat.node_tree;tr.nodes.clear()
 v=node(tr,'VolumeScatter',0);v.inputs['Color'].default_value=(.53,.69,.81,1);v.inputs['Anisotropy'].default_value=.43
 density=v.inputs['Density'];density.default_value=.023
 if sec=="A":
  for t,x in [(0,.023),(7,.021),(9.9,.015),(12,.023),(15,.019),(19,.0055)]:key(density,"default_value",fr(t),x)
 if sec=='B':
  for t,x in [(20,.023),(23.3,.016),(26,.004),(27.7,0)]:key(density,'default_value',fr(t),x)
 end=node(tr,'OutputMaterial',250);tr.links.new(v.outputs[0],end.inputs['Volume']);o.data.materials.append(mat)

"""Low-frequency light, atmospheric perspective, concentric 3D diffraction arcs."""
from stage import *
from optics import node
from weather import dust
def aura():
 # Atmosphere at the far side of the gate. Its radial falloff exists in 3D world space.
 m=b.data.materials.new('Afterglow | aureole');m.use_nodes=True;tr=m.node_tree
 tr.nodes.clear();L=tr.links.new
 tc=node(tr,'TexCoord',-1180);sep=node(tr,'VectorMath',-970);sep.operation='SUBTRACT';sep.inputs[1].default_value=(0,101.94,7.12);L(tc.outputs['Object'],sep.inputs[0])
 radial=node(tr,'VectorMath',-690);radial.operation='LENGTH';L(sep.outputs[0],radial.inputs[0])
 noise=node(tr,'TexNoise',-880,-300);noise.inputs['Detail'].default_value=6.2;noise.inputs['Roughness'].default_value=.68;noise.inputs['Scale'].default_value=11.6
 L(tc.outputs[0],noise.inputs[0])
 curve=node(tr,'ValToRGB',-457,174);r=curve.color_ramp;r.interpolation='EASE';r.elements[0].color=(.3,.103,.021,1);r.elements[1].position=.45;r.elements[1].color=(.004,.01,.016,1)
 div=node(tr,'Math',-670,228);div.operation='DIVIDE';div.inputs[1].default_value=92.;L(radial.outputs[1],div.inputs[0]);L(div.outputs[0],curve.inputs[0])
 for t,c in [(.047,(.16,.054,.012)),(.077,(.64,.33,.075)),(.093,(2.9,1.22,.235)),(.101,(1.02,.52,.13)),(.136,(.25,.18,.095)),(.215,(.046,.12,.152)),(.368,(.016,.035,.069))]:
  e=r.elements.new(t);e.color=(*c,1)
 col=node(tr,'MixRGB',-65,180);col.blend_type='MULTIPLY';col.inputs[0].default_value=.68;L(curve.outputs[0],col.inputs[1]);L(noise.outputs[0],col.inputs[2])
 em=node(tr,'Emission',228,145);L(col.outputs[0],em.inputs[0])
 for t,e in [(58.49,1.04),(59.4,2.18),(60,3.05)]:key(em.inputs[1],'default_value',fr(t),e)
 out=node(tr,'OutputMaterial',518,125);L(em.outputs[0],out.inputs[0])
 # A very shallow concave shell, not a composited sky plate.
 vv=[];ff=[];N=96
 for h in range(33):
  rr=(h+.0001)/32
  for j in range(N):
   a=tau*j/N;vv.append((rr*46*cos(a),100.4+1.7*(1-rr*rr),7.12+rr*46*sin(a)))
   if h:
    k=j+h*N;l=h*N+(j+1)%N;ff.append((k-N,k,l,l-N))
 o=mesh('Solar veil | from within',vv,ff,m);hide_outside(o,58.5,60.1)
def mist():
 rng=random.Random(910);g=rng.uniform;smoke=[]
 for j in range(24000):
  v=g(0,tau);r=g(24,84);h=6.18*sin(v*2+.2)+rng.gauss(-1,.072*r)
  smoke.append(((r*cos(v),25+r*sin(v),h),g(.008,.048)))
 dust('Arcadia | cool dust lane',smoke,matte('Sapphire belt',(.15,.68,.83),1.4))

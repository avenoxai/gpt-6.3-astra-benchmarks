"""Verify binding, visibility, and sampling without rendering."""
import bpy as b
from pathlib import Path
import json
sc=b.context.scene
macro=next(o for o in sc.objects if o.get('source')=='RV.coverts.v1')
assert macro.parent or len(macro.modifiers)
assert any(m.type=='ARMATURE' and m.object for m in macro.modifiers)
section='A' if sc.name.startswith('01') else 'C'
intervals={'A':[(67,138),(259,324)],'C':[(721,804),(961,1020),(1069,1134)]}[section]
tested={}
for a,z in intervals:
 for f in [a-1,a,a+1,(z+a)//2,z-1,z,z+1]:
  if f<sc.frame_start or f>sc.frame_end:continue
  sc.frame_set(f)
  v=any(i<=f<=j for i,j in intervals)
  assert not macro.hide_render==v,(f,v,macro.hide_render)
  assert not macro.hide_viewport==v
  if section=='C':assert sc.cycles.samples==(40 if v else 20),(f,sc.cycles.samples)
  tested[f]=[v,sc.cycles.samples if section=='C' else sc.eevee.taa_render_samples,round(sc.render.motion_blur_shutter,4)]
print('MACRO VERIFIED',section,tested)
D=Path(__file__).resolve().parents[1]
(D/'qa'/('portrait-'+section+'.json')).write_text(json.dumps(tested,indent=2))

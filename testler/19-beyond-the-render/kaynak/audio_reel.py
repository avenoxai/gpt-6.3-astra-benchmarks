import bpy as b,sys
from pathlib import Path
D=Path(__file__).resolve().parents[1];s=b.context.scene
ed=s.sequence_editor_create()
if not len(ed.strips):
 strip=ed.strips.new_sound('Score | Beyond the Render',str(D/'score/mix.wav'),1,1)
 s.render.use_sequencer=False
 b.ops.file.pack_all()
 print('Sound',strip.sound.name,'packed',bool(strip.sound.packed_file),strip.frame_final_end)
 assert strip.sound.packed_file
 b.ops.wm.save_as_mainfile(filepath=b.data.filepath)

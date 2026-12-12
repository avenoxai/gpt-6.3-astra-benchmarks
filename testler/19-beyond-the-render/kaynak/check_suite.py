"""Validate all source links, sound data and cut positions, then test the Blender mix."""
from pathlib import Path
import json,sys,csv
import bpy as b
D=Path(__file__).resolve().parents[1]
s=b.context.scene
ed=s.sequence_editor
q=D/'qa/suite';q.mkdir(parents=True,exist_ok=True)
strips=lambda name:sorted((p for p in ed.strips if p.type==name),key=lambda p:p.frame_final_start)
video=strips('MOVIE');sound=strips('SOUND')
shots=list(csv.DictReader((D/'qa/camera.csv').open()))
assert len(video)==len(shots)==19 and len(sound)==7 and len(ed.strips)==26
assert len(b.data.sounds)==7 and s.frame_start==1 and s.frame_end==1440 and s.render.fps==24
assert s.render.filepath.startswith('//renders/') and s.view_settings.view_transform=='Standard'
report={'cuts':[],'stems':[],'markers':[(m.frame,m.name) for m in s.timeline_markers]}
for shot,strip in zip(shots,video):
 assert strip.filepath.startswith('//') and Path(b.path.abspath(strip.filepath)).is_file()
 assert (strip.frame_final_start,strip.frame_final_end)==(int(shot['first']),int(shot['last'])+1)
 assert strip.channel==8 and not strip.mute
 report['cuts'].append((strip.name,strip.frame_final_start,strip.frame_final_end-1))
for strip in sound:
 snd=strip.sound
 assert strip.volume==1 and not strip.mute and strip.frame_final_start==1 and strip.frame_final_end==1441
 assert snd.filepath.startswith('//audio/') and snd.packed_file
 assert snd.packed_file.data==(D/'score/stems'/Path(snd.filepath).name).read_bytes()
 report['stems'].append((strip.channel,strip.name))
b.ops.sound.mixdown(filepath=str(q/'mix.wav'),check_existing=False,container='WAV',codec='PCM',format='S24',mixrate=48000,channels='STEREO',accuracy=256)
assert (q/'mix.wav').stat().st_size>=17280000
s.render.resolution_percentage=100;s.render.image_settings.color_depth='8'
for k in sorted({int(v[i]) for v in shots for i in ('first','last')}|{1009,1298,1389}):
 s.frame_set(k);s.render.filepath=str(q/f'cut_{k:04}.png')
 b.ops.render.render(write_still=True)
 assert Path(s.render.filepath).stat().st_size>1800
(q/'suite.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
print('VERIFIED',len(video),len(sound),len(report['markers']),len(list(q.glob('cut_*.png'))))

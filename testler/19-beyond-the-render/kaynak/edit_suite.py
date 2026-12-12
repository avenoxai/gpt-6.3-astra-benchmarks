"""Build the optional picture and seven-track sound edit.
blender -b --factory-startup --python-exit-code 1 -P src/edit_suite.py -- /path/to/folder/with/mov
No scene renders or external plug-ins required.
"""
import bpy as b
from pathlib import Path
import sys,csv
D=Path(__file__).resolve().parents[1]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
F=Path(args[0]).resolve() if args else D/'final'
film=F/'BEYOND THE RENDER - ProRes 4444 XQ.mov'
out=F/'Kurgu.blend'
if not film.is_file():raise FileNotFoundError(film)
if out.exists():raise FileExistsError(out)
shots=list(csv.DictReader((D/'qa/camera.csv').open()))
assert len(shots)==19
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.name='BEYOND THE RENDER | Kurgu'
s.frame_start=1;s.frame_end=1440
s.render.fps=24;s.render.fps_base=1
s.render.resolution_x=3840;s.render.resolution_y=2160;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_depth='16';s.render.image_settings.color_mode='RGB'
s.render.filepath='//renders/Kurgu/BTR_';s.render.use_sequencer=True
s.render.ffmpeg.audio_mixrate=48000;s.render.ffmpeg.audio_channels='STEREO'
s.view_settings.view_transform='Standard';s.view_settings.look='None'
s.sequencer_colorspace_settings.name='sRGB'
s.sync_mode='AUDIO_SYNC';s.use_audio=True;s.use_audio_scrub=False
ed=s.sequence_editor_create()
layers=sorted((D/'score/stems').glob('*.wav'))
assert len(layers)==7
audio=['Orkestra','Tema','Nabız','Kanatlar','Yağmur','Madde ve kopuş','Sürü']
for j,path in enumerate(layers):
 q=ed.strips.new_sound(f'{j+1:02}   '+audio[j],str(path),7-j,1)
 q.show_waveform=True;q.volume=1;q.pan=0;q.color_tag='COLOR_05' if j<3 else 'COLOR_04';q.select=False
 ed.channels[q.channel].name=audio[j]
 assert q.frame_final_start==1 and q.frame_final_end==1441
b.ops.file.pack_all()
for snd in b.data.sounds:
 assert snd.packed_file and snd.packed_file.data==Path(snd.filepath).read_bytes()
 snd.filepath='//audio/'+Path(snd.filepath).name
 assert snd.packed_file
titles=['Ormana giriş','Sol kanat','Sınır','Ufuk yok','Kadraj','Kil','Tel kafes','Dağılma','İskelet','Geri çekiş','Direniş','Gaga','Gerilim','Kopuş','İlk vuruş','Yörüngeler','İpek güvesi','Dalga','Uçuş']
ed.channels[8].name='Görüntü'
for j,shot in enumerate(shots):
 k=int(shot['first']);last=int(shot['last'])
 q=ed.strips.new_movie(f'{j+1:02}   '+titles[j],str(film),8,1)
 assert q.frame_duration==1440,(q.name,q.frame_duration)
 q.frame_offset_start=k-1;q.frame_offset_end=1440-last
 q.color_tag=['COLOR_04','COLOR_05','COLOR_02','COLOR_06'][sum(k>=cut for cut in (481,721,1201))]
 q.filepath='//'+film.name;q.select=j==0
 if j==0:ed.active_strip=q
 print('PLAN',q.name,q.frame_final_start,q.frame_final_end-1,flush=True)
 assert (q.frame_final_start,q.frame_final_end)==(k,last+1)
for k,t in [(1,'Orman'),(259,'Boşluk'),(481,'Çözülme'),(721,'Kontrol'),(1009,'Temas'),(1069,'Kopuş'),(1135,'Vuruş'),(1201,'Uyanış'),(1405,'Uçuş')]:
 s.timeline_markers.new(t,frame=k)
s.frame_set(1)
win=b.context.window
if win:
 for area in win.screen.areas:
  if area.type=='VIEW_3D':
   area.type='SEQUENCE_EDITOR';space=area.spaces.active;space.view_type='SEQUENCER_PREVIEW'
   space.show_region_ui=False
   for reg in area.regions:
    if reg.type in ('WINDOW','PREVIEW'):
     with b.context.temp_override(window=win,screen=win.screen,area=area,region=reg):
      fit=b.ops.sequencer.view_all if reg.type=='WINDOW' else b.ops.sequencer.view_all_preview
      if fit.poll():print('FIT',reg.type,fit())
note=b.data.texts.new('OKU | Kurgu')
note.write("""BEYOND THE RENDER    /    Before the Downbeat
3840 × 2160   •   24 fps   •   48 kHz

On dokuz planın kesme yerlerini ve yedi stereo ses katmanını burada değiştirebilirsin.
Görüntü için Kurgu.blend ile aynı klasörde BEYOND THE RENDER - ProRes 4444 XQ.mov dosyası gerekli.
Yedi ses kaydı gömülü. Filmin birleşik miksini ayrıca açarsan sesler iki kez duyulur.
Üstteki görüntü şeridinin hemen altında üç müzik katmanı, altta dört ses efekti katmanı bulunuyor.
Kanalları soldaki hoparlör düğmesiyle kapat. Bir ses şeridini seçip N tuşu ile ses düzeyini ayarla.
Zaman çizelgesinde hepsini görmek için View menüsünden Frame All komutunu kullan.
Üç boyutlu sahneleri düzenlemek için BEYOND THE RENDER.blend dosyasını aç.
""")
b.ops.wm.save_as_mainfile(filepath=str(out),compress=True,relative_remap=False)
print('SAVED',out,out.stat().st_size)

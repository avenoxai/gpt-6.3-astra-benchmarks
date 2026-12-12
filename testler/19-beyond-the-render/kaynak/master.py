"""Independent, packed .blend containing all four live 3D scenes and a real 24p edit."""
import bpy as b,os,sys,json
from pathlib import Path
D=Path(__file__).resolve().parents[1]
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.name='00 | BEYOND THE RENDER';s.frame_start=1;s.frame_end=1440
s.render.resolution_x=3840;s.render.resolution_y=2160;s.render.resolution_percentage=100
s.render.fps=24;s.render.fps_base=1;s.render.use_sequencer=True
s.render.filepath='//renders/Film/BTR_';s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='16'
# These are live 3D scene strips. Apply the view transform once, after linear composition.
s.sequencer_colorspace_settings.name='Linear Rec.709'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=0
ed=s.sequence_editor_create();ed.strips.new_sound('Before the Downbeat | final stereo',str(D/'score/mix.wav'),1,1)
scenes=[];names=['01_Canopy','02_Substrate','03_Ligature','04_Murmuration']
for j,name in enumerate(names):
 src=D/'projects'/(name+'.blend')
 with b.data.libraries.load(str(src),link=False) as (lib,local):
  assert len(lib.scenes)==1,(name,lib.scenes)
  local.scenes=lib.scenes
 sc=local.scenes[0];scenes.append(sc)
 if sc.sequence_editor:sc.sequence_editor_clear()
 sc.render.use_sequencer=False
 if sc.render.engine=='CYCLES':sc.render.use_persistent_data=False
 sc.render.filepath='//renders/'+name+'/BTR_'
 sc.frame_set(sc.frame_start)
 strip=ed.strips.new_scene(sc.name,sc,2,sc.frame_start)
 strip.scene_input='CAMERA'
 # Keep a shot's exposure attached to its strip even when it is moved to another time.
 assert sc.view_settings.view_transform==s.view_settings.view_transform and sc.view_settings.look==s.view_settings.look
 strip.color_multiply=2.0**sc.view_settings.exposure
 strip.color_tag=['COLOR_04','COLOR_05','COLOR_03','COLOR_06'][j]
 print(name,strip.frame_final_start,strip.frame_final_end,flush=True)
 assert (strip.frame_final_start,strip.frame_final_end)==(sc.frame_start,sc.frame_end+1)
 for m in sc.timeline_markers:s.timeline_markers.new(m.name,frame=m.frame)
 ed.active_strip=strip
ed.active_strip=next(q for q in ed.strips if q.channel==2 and q.frame_final_start==1)
# In the master, one stereo bus drives all scene strips. Each source reel is also separately playable.
readme=b.data.texts.new('OKU | READ ME')
readme.write("""BEYOND THE RENDER
3840 × 2160 • 24 fps • 1 ile 1440

00 filmi, diğer dört sahne kaynakları açar. Sağ üstteki sahne listesini kullan.
01 Canopy     1 ile 480       Orman / kadraj
02 Substrate  481 ile 720     Malzeme / geometri / parçacık
03 Ligature   721 ile 1200    Kontrol / kopuş
04 Murmuration 1201 ile 1440  İpek güvesi / sürü

Dört bölüm bu dosyanın içinde. Kaynak sahnenin kamerasına Numpad 0 ile geç.
Kamera seçimi zaman çizgisindeki işaretlerle değişir.
Kaynak sahneyi açınca 3B görünüm için Modeling çalışma alanını seç.
Ana kurgu için 00 sahnesine ve Layout çalışma alanına dön.
RV.Corvus kuşun kökü, RV.Tendons kanatları yöneten iskelettir.
Yeniden alınan görüntüler bu dosyanın yanındaki renders klasörüne kaydolur.
Ana kurguda altta miks, üstte doğrudan düzenlenebilir 3B sahneler var.
Kaynak pozlama değerleri şeritlerin Multiply ayarına işlendi. AgX ana kurguda bir kez uygulanır.
Bölümler arasındaki kesmeler 481, 721 ve 1201. Kırılma 1069, ilk serbest vuruş 1135.
Tam kalitede tek kare için ilgili 3B bölümü seç, kareye git ve F12 ile render et.
00 şerit önizlemesinde başlangıç anına bağlı hareket bulanıklığı değişebilir.
Birleşik kurgunun karelerini eşzamanlı almak için arşivdeki src/render_checkpoints.py betiği hazır.
Filmi gerçek zamanlı seyretmek için final klasöründeki MP4 dosyasını aç.
Dokular, ışık haritası ve miks bu dosyaya gömüldü. Otomatik Python çalıştırmak gerekmez.
""")
# Leave the nested reels on representative working poses. This also keeps the
# normal animated shutter active in quick VSE previews rather than a cut guard.
win=b.context.window
for sc,frame in zip(scenes,[97,542,828,1298]):
 if win:win.scene=sc
 sc.frame_set(frame)
 b.context.view_layer.update()
if win:win.scene=s
s.frame_set(1)
if win:
 win.scene=s
 for area in win.screen.areas:
  if area.type=='VIEW_3D':
   area.type='SEQUENCE_EDITOR';space=area.spaces.active;space.view_type='SEQUENCER_PREVIEW'
   space.show_region_ui=False
b.ops.file.pack_all()
# Already embedded. Keep optional unpacking paths beside this file even after moving it.
for media in [*b.data.images,*b.data.sounds]:
 if not media.packed_file:continue
 path='//packed/'+Path(media.filepath).name
 if hasattr(media,'filepath_raw'):media.filepath_raw=path
 else:media.filepath=path
 for pf in getattr(media,'packed_files',()):pf.filepath=path
 assert media.packed_file,media.name

b.ops.wm.save_as_mainfile(filepath=str(D/'projects'/'BEYOND THE RENDER.blend'),compress=True,relative_remap=False)

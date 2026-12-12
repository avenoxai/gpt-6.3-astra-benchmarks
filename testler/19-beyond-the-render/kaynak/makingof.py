"""A 42-second cut from the native rig, the turntable and the finished film.
Film remains free of text. The educational intertitles exist only in this extra."""
import subprocess as sp
from pathlib import Path
import os,sys,shutil
D=Path(__file__).resolve().parents[1];os.chdir(D)
W=D/'breakdown';F=D/'final'
E='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
if not Path(E).exists():E='ffmpeg'
def run(args):sp.run(list(map(str,args)),check=True)
base=[E,'-v','error','-xerror','-y','-hide_banner','-threads','6','-filter_threads','3','-filter_complex_threads','3']
ff=['-c:v','libx264','-preset','fast','-crf','14','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','iec61966-2-1','-r','24','-threads','8']
def turntable():
 # The rig and skin are independent 3D renders with the very same baked poses.
 dest=W/'corvus.mp4'
 a=W/'character'/'insert'/'clay'/'%04d.png';b=W/'character'/'insert'/'rig'/'%04d.png'
 c=W/'character'/'insert'/'studio'/'%04d.png'
 graph=("[0:v]format=gbrp[a];[1:v]format=gbrp[b];[2:v]format=gbrp[c];"
        "[a][b]blend=all_expr='if(lt(X/W,(T-1.16)/1.12),B,A)'[ab];"
        "[ab][c]blend=all_expr='if(lt(X/W,(T-3.19)/1.19),B,A)',"
        "scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p[out]")
 run(base+['-framerate','24','-i',a,'-framerate','24','-i',b,'-framerate','24','-i',c,'-filter_complex',graph,'-map','[out]','-frames:v','144']+ff+[dest])
def studio():
 (D/'previews').mkdir(exist_ok=True)
 source=W/'character'/'plates'/'studio'/'%04d.png'
 dest=D/'previews'/'Corvus.mp4'
 run(base+['-framerate','24','-i',source,'-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709','-frames:v','144']+ff+['-movflags','+faststart',dest])
def textfile(slug,body):
 path='breakdown/'+slug+'.txt';Path(path).write_text(body)
 return path
# start in film, number of frames, visual, label, accompanying note
shots=[
 (1,66,'open','BEYOND THE RENDER','Bir kuzgunun uçuşu'),
 (67,144,'model','Kuzgunun anatomisi','Ana modelde 204.240 köşe   /   12 kemik   /   15 bağlantı noktası'),
 (139,84,'lighting','Ormanı aydınlatmak','Aynı uçuşu önce ham modelde, sonra orman ışığında görüyoruz.'),
 (385,96,'forest','Kadrajın dışı','Ormanın sınırını ilk kameranın görüş açısı belirliyor.'),
 (481,96,'clay','Yüzeyi soymak','Islak kabuğun altından kil çıkıyor.'),
 (577,84,'wire','Tel kafes','Aynı ormanı bu kez üçgenlerin kenarları çiziyor.'),
 (661,60,'ash','Ormandan parçacığa','2.184.000 nokta   /   Geometry Nodes'),
 (729,72,'skeleton','Hareket eğrisi','Altın eklemler kanattaki kemikleri izliyor.'),
 (977,60,'bite','Bağlantı','İp, gaganın ucundaki hareketli noktaya bağlı.'),
 (1069,66,'time','Duran zaman','Kopuşun ardından 65 kare boyunca tam sessizlik.'),
 (1261,60,'latch','İlk kafes','Altın eğri kilide değince altı parçalı kafes açılıyor.'),
 (1321,120,'wave','Sürü','2.963 dünya   /   8.889 kırlangıç   /   24 Hz sürü simülasyonu')]
assert sum(q[1] for q in shots)==1008
def setting():
 # Both sources are renders from the exact same 84 animated camera poses.
 cmd=base+['-framerate','24','-start_number','139','-i',W/'canopy-uhd'/'%04d.png','-framerate','24','-start_number','139','-i','frames/edit/BTR_%04d.png']
 graph=("[0:v]format=gbrp[a];[1:v]scale=3840:2160:flags=lanczos,format=gbrp[b];[a][b]blend=all_expr='if(lt(X/W,(T-0.68)/1.56),B,A)',scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p[out]")
 run(cmd+['-filter_complex',graph,'-map','[out]','-frames:v','84']+ff+[W/'lighting.mp4'])
def picture(i,shot,test=False):
 start,count,name,title,desc=shot
 tile=W/(f'{i:02d}-'+name+'.mp4')
 if name=='model':inp=['-i',W/'corvus.mp4']
 elif name=='lighting':inp=['-i',W/'lighting.mp4']
 elif test:inp=['-framerate','24','-start_number','1','-i','frames/edit/BTR_%04d.png']
 else:inp=['-framerate','24','-start_number',str(start),'-i','frames/edit/BTR_%04d.png']
 head=textfile(name+'_title',title);body=textfile(name+'_desc',desc)
 def label(file,font,sz,color,x,y):
  return f"drawtext=fontfile='{font}':textfile='{file}':fontcolor={color}:fontsize={sz}:x={x}:y={y}"
 small='/System/Library/Fonts/SFNS.ttf';big='assets/type/CormorantGaramond.ttf'
 if not Path(small).exists():small=big
 # A dark editorial footer keeps the image free of overlay graphics.
 graph=['scale=3840:2160:flags=lanczos:out_color_matrix=bt709:out_range=limited','format=yuv420p',
  'drawbox=x=0:y=1884:w=iw:h=276:color=0x040C16@0.97:t=fill',
  'drawbox=x=168:y=1940:w=6:h=156:color=0xE3AC62:t=fill',
  label(head,big,96,'0xF1F1E9','228','1918'),label(body,small,48,'0xBECED2','234','2038'),
  label(textfile(name+'_idx',f'{i+1:02d}  /  {len(shots):02d}'),small,42,'0xDFB273','w-tw-168','2000')]
 run(base+inp+['-frames:v',str(count),'-vf',','.join(graph),'-an']+ff+[tile])
 assert int(sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',tile]))==count
 return tile
def audio():
 import makingmix
 makingmix.main(W/'making.wav',root=D)
def main():
 studio();turntable();setting();audio()
 if '--test' in sys.argv:
  picture(0,shots[0]);picture(1,shots[1]);picture(2,shots[2]);return
 tiles=[picture(i,shot) for i,shot in enumerate(shots)]
 (W/'reels.ffconcat').write_text('ffconcat version 1.0\n'+''.join("file '"+q.name+"'\n" for q in tiles))
 run(base+['-f','concat','-safe','1','-i',W/'reels.ffconcat','-i',W/'making.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','320k','-movflags','+faststart',F/'Yapim.mp4'])
if __name__=='__main__':main()

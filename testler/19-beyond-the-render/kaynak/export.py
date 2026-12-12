"""Lossless sources to mezzanine, viewing master and review copies.
All input frames are rendered natively in Blender, assembled as-is, without interpolation.
"""
from pathlib import Path
import json,subprocess as sp,os,sys,time,hashlib,shutil
from dispatch import D,render,check,good
os.chdir(D)
F=D/'final';F.mkdir(exist_ok=True);W=D/'frames'/'edit';W.mkdir(exist_ok=True,parents=True)
TITLE='BEYOND THE RENDER'
def link():
 for reel,(name,a,z,engine,quality) in render.items():
  for k in range(a,z+1):
   img=D/'frames'/reel/f'BTR_{k:04d}.png'
   dest=W/img.name
   if good(img):
    if not dest.is_symlink() and not dest.exists():dest.symlink_to(os.path.relpath(img,dest.parent))
    if not dest.samefile(img):raise Exception(dest)
def run(args):
 print(' '.join(map(str,args)),flush=True);sp.run(list(map(str,args)),check=True)
def code(kind='h264',a=1,z=1440):
 length=(z-a+1)/24;stamp=(a-1)/24
 names={'h264':F/(TITLE+'.mp4'),'prores':F/(TITLE+' - ProRes 4444 XQ.mov'),'proxy':D/'previews'/f'edit_{a}_{z}.mp4','hd':F/(TITLE+' - 1080p.mp4')}
 dest=names[kind];tmp=dest.with_suffix('.writing'+dest.suffix)
 for k in range(a,z+1):
  if not good(W/f'BTR_{k:04d}.png'):raise ValueError(f'Gap {k}')
 if dest.exists():raise FileExistsError(dest)
 src=W
 if kind=='proxy':
  src=D/'previews'/'spans'/f'{a}-{z}';src.mkdir(exist_ok=True,parents=True)
  for k in range(a,z+1):
   path=src/f'BTR_{k:04d}.png'
   if not path.exists():path.symlink_to(os.path.relpath(W/path.name,src))
 cmd=['ffmpeg','-hide_banner','-nostdin','-loglevel','warning','-xerror','-y','-threads','6','-framerate','24','-start_number',str(a),'-i',src/'BTR_%04d.png','-ss',str(stamp),'-i','score/mix.wav','-map','0:v','-map','1:a','-t',f'{length:.9f}','-map_metadata','-1','-metadata','title='+TITLE,'-metadata','artist=Avenox','-fps_mode','cfr','-r','24','-video_track_timescale','24000']
 sz={'proxy':'1280:720','hd':'1920:1080'}.get(kind,'3840:2160')
 filt='scale='+sz+':flags=lanczos+accurate_rnd+full_chroma_int:in_range=full:out_range=limited:out_color_matrix=bt709'
 cmd+=['-vf',filt,'-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','iec61966-2-1']
 if kind=='prores':
  cmd+=['-c:v','prores_ks','-profile:v','5','-pix_fmt','yuv444p10le','-alpha_bits','0','-threads','12','-c:a','pcm_s24le']
 else:
  cmd+=['-c:v','libx264','-preset','veryfast' if kind=='proxy' else 'slow','-crf',{'h264':'12','proxy':'17','hd':'16'}[kind],'-pix_fmt','yuv420p','-profile:v','high','-g','48','-threads','10','-c:a','aac','-b:a','320k']
 cmd+=['-ar','48000','-ac','2','-movflags','+faststart',tmp]
 run(cmd)
 info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',tmp]))
 video,audio=info['streams'][:2]
 assert video['avg_frame_rate']=='24/1' and int(video['nb_frames'])==z-a+1
 assert abs(float(video['duration'])-length)<1.e-5 and abs(float(audio['duration'])-length)<.001
 assert int(audio['sample_rate'])==48000 and int(audio['channels'])==2
 tmp.rename(dest)
 print('COMPLETE',dest,flush=True)
 return dest
if __name__=='__main__':
 link()
 if sys.argv[1]=='preview':code('proxy',int(sys.argv[2]),int(sys.argv[3]))
 elif sys.argv[1]=='index':pass
 else:
  for name in sys.argv[1:]:code(name)

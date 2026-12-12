#!/bin/zsh
set -eu
cd ~/Projects/punch-wild
mkdir -p film
python3 - <<'PY'
import subprocess, json, pathlib
with open('takes/plates.txt','w') as out:
 for name,n in zip('arrival savannah lagoon arena roar clash release home hug'.split(),[6,5,5,7,7,7,7,8,8]):
  stream=json.loads(subprocess.check_output('ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,duration,nb_frames -of json'.split()+['takes/'+name+'.mp4']))['streams'][0]
  assert (stream['width'],stream['height'],stream['r_frame_rate'],float(stream['duration']),int(stream['nb_frames']))==(1920,1080,'60/1',n,60*n),(name,stream)
  print("file '"+name+".mp4'",file=out)
  print(name,stream['nb_frames'])
PY
ffmpeg -nostdin -nostats -v error -y -i score/master.wav -ar 48000 -b:a 320k -codec:a aac takes/music.m4a
ffmpeg -n -nostdin -v error -f concat -safe 0 -i takes/plates.txt -i takes/music.m4a -map 0:v:0 -map 1:a:0 -c copy -metadata title="Avenox Zoo | Punch’ın anısına" -movflags +faststart "film/Avenox-Zoo-Punch.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate,duration,nb_frames,channels,sample_rate,start_time,color_space:format=duration,size -of json "film/Avenox-Zoo-Punch.mp4" | tee review/final.json
WIDTH=1920 node capture.mjs bundle

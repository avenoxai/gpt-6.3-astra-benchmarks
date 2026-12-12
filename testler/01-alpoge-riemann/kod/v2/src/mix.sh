#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
ffmpeg -y -loglevel error -i materyal/portre/cnn.mp4 -i v2/score/master.wav -i v2/fx/fx.wav -filter_complex "
[0:a]aformat=sample_rates=48000:channel_layouts=mono,highpass=f=115,lowpass=f=8200,equalizer=f=2400:t=q:w=1:g=1.6,volume=11.7dB,acompressor=threshold=0.23:ratio=3.5:attack=4:release=85:makeup=1.32,asplit=3[a][b][c];
[a]atrim=start=7.08:end=9.77,asetpts=PTS-STARTPTS,afade=t=in:d=0.09,afade=t=out:st=2.48:d=0.19[a0];
[b]atrim=start=15.1:end=16.588,asetpts=PTS-STARTPTS,afade=t=in:d=0.16,afade=t=out:st=1.439:d=0.045,adelay=3030:all=1[b0];
[c]atrim=start=15.285:end=16.189,asetpts=PTS-STARTPTS,afade=t=in:d=0.067,afade=t=out:st=0.867:d=0.033,lowpass=f=5150,aecho=0.94:0.98:85|148:0.20|0.12,volume=1.03,adelay=16440:all=1,afade=t=out:st=17.325:d=0.035[c0];
[1:a]volume='if(lt(t,2.49),0.52,if(lt(t,3.15),0.77,if(lt(t,4.56),0.34,1)))':eval=frame[m];
[2:a]volume='if(lt(t,4.56),0.52,0.69)':eval=frame[s];
[a0][b0][c0]amix=inputs=3:normalize=0,pan=stereo|FL=c0|FR=c0[v];
[m][v][s]amix=inputs=3:normalize=0,alimiter=limit=0.797:attack=3:release=61:level=false:latency=true,atrim=end=20[out]" -map '[out]' -ar 48000 -c:a pcm_s24le v2/score/film.wav

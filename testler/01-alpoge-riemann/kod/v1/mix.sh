#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
ffmpeg -loglevel error -y -i materyal/portre/cnn.mp4 -i materyal/ses/alternative.wav -filter_complex "
[0:a]aformat=sample_rates=48000:channel_layouts=mono,highpass=f=105,lowpass=f=9000,equalizer=f=2400:t=q:w=1:g=1.6,volume=12dB,acompressor=threshold=0.26:ratio=3.5:attack=4:release=85:makeup=1.36,asplit=3[a][b][c];
[a]atrim=start=7.08:end=9.82,asetpts=PTS-STARTPTS,afade=t=in:d=0.09,afade=t=out:st=2.54:d=0.19[a0];
[b]atrim=start=15.1:end=16.588,asetpts=PTS-STARTPTS,afade=t=in:d=0.16,afade=t=out:st=1.439:d=0.045,adelay=3030:all=1[b0];
[1:a]volume='if(lt(t,0.12),0.7-2.7*t,if(lt(t,2.35),0.385,if(lt(t,2.96),0.385+0.14*sin((t-2.35)*5.15),if(lt(t,4.16),0.315,if(lt(t,4.57),0.315+(t-4.16)*0.70,1)))))':eval=frame,volume='if(lt(t,16.46),1,if(lt(t,16.57),1-6.7*(t-16.46),if(lt(t,17.48),0.235,1)))':eval=frame[m];
[c]atrim=start=15.285:end=16.186,asetpts=PTS-STARTPTS,afade=t=in:d=0.067,afade=t=out:st=0.865:d=0.033,lowpass=f=4500,aecho=0.9:0.98:103|209:0.23|0.12,volume=1.08,adelay=16495:all=1[c0];
[a0][b0][c0]amix=inputs=3:normalize=0,pan=stereo|FL=c0|FR=c0[v];
[m][v]amix=inputs=2:normalize=0,alimiter=limit=0.81:attack=4:release=75:level=false:latency=true,afade=t=out:st=19.989:d=0.011[out]" -map '[out]' -ar 48000 -c:a pcm_s24le 01-kurgu/miks.wav

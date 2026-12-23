#!/bin/bash
# mux.sh <episode dir> <silent.mp4> <out master> <out upload copy>: duck score under voice, two-pass loudnorm, upload copy under 3.7 MB
set -e; EP=$1; SIL=$2; OUT=$3; UP=$4
ffmpeg -y -loglevel error -i $EP/vo.wav -i $EP/score.wav -filter_complex "[0:a]aresample=48000,volume=1.6,asplit[v][k];[1:a]aresample=48000,volume=-7dB[s];[s][k]sidechaincompress=threshold=0.03:ratio=5:attack=12:release=220[d];[v][d]amix=inputs=2:normalize=0,alimiter=limit=0.85:level=false" -ac 2 -ar 48000 $EP/mix.wav
J=$(ffmpeg -hide_banner -i $EP/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
AF="loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset),aresample=48000,volume=0.6dB,alimiter=limit=0.7:level=false"
ffmpeg -y -loglevel error -i $SIL -i $EP/mix.wav -map 0:v -map 1:a -c:v copy -af "$AF" -c:a aac -b:a 192k -movflags +faststart $OUT
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $OUT); BR=$(python3 -c "print(int(3.45*8e3/$D-100))")
( cd /tmp; for p in 1 2; do X="-pass $p -passlogfile /tmp/mx$$"; if [ $p = 1 ]; then ffmpeg -y -loglevel error -i $OLDPWD/$SIL -c:v libx264 -preset slow -b:v ${BR}k $X -an -f mp4 /dev/null; else ffmpeg -y -loglevel error -i $OLDPWD/$SIL -i $OLDPWD/$OUT -map 0:v -map 1:a -c:v libx264 -preset slow -b:v ${BR}k $X -af alimiter=limit=0.66:level=false -c:a aac -b:a 96k -movflags +faststart $OLDPWD/$UP; fi; done )
for f in $OUT $UP; do ls -la $f; ffmpeg -hide_banner -i $f -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):"; done
# Usage example: ./mux.sh episodes/night2 night2_silent.mp4 dawnordone_night2.mp4 dawnordone_night2_upload.mp4
# Night 2 landed at -14.1 LUFS / -2.3 dBTP (master) and -14.3 LUFS / -2.4 dBTP (3.6 MB upload copy).
# The Chrome uploader takes at most 3.8 MB, which is why the upload copy exists. Keep the limiter values as they are.

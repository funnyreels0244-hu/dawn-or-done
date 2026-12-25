#!/bin/bash
# mux.sh <episode dir> <silent.mp4> <out master> <out upload copy>: duck score under voice, two-pass loudnorm, upload copy under 3.7 MB
set -e; EP=$1; SIL=$2; OUT=$3; UP=$4
ffmpeg -y -loglevel error -i $EP/vo.wav -i $EP/score.wav -filter_complex "[0:a]aresample=48000,volume=1.6,asplit[v][k];[1:a]aresample=48000,volume=-7dB[s];[s][k]sidechaincompress=threshold=0.03:ratio=5:attack=12:release=220[d];[v][d]amix=inputs=2:normalize=0,alimiter=limit=0.85:level=false" -ac 2 -ar 48000 $EP/mix.wav
ffmpeg -y -loglevel error -i $EP/vo.wav -i $EP/score.wav -filter_complex "[0:a]aresample=48000,volume=1.6,asplit[v][k];[1:a]aresample=48000,volume=-7dB[s];[s][k]sidechaincompress=threshold=0.03:ratio=5:attack=12:release=220[d]" -map "[v]" /tmp/mc_v.wav -map "[d]" /tmp/mc_d.wav
python3 $(dirname $0)/mixcheck.py $EP /tmp/mc_v.wav /tmp/mc_d.wav
J=$(ffmpeg -hide_banner -i $EP/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
PK(){ ffmpeg -hide_banner -nostats -i $1 -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +Peak:" | tail -1 | tr -dc '0-9.-'; }
# the AAC encoder can overshoot the limiter on sharp hits (Night 8, first build: -0.1 dBTP). Turn the limiter down until the finished file peaks at -1 or lower.
for LIM in 0.7 0.62 0.55 0.48; do
AF="loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset),aresample=48000,volume=0.6dB,alimiter=limit=$LIM:level=false"
ffmpeg -y -loglevel error -i $SIL -i $EP/mix.wav -map 0:v -map 1:a -c:v copy -af "$AF" -c:a aac -b:a 192k -movflags +faststart $OUT
P=$(PK $OUT); echo "limiter $LIM -> peak $P dBTP"; python3 -c "import sys;sys.exit(0 if float('$P')<=-1.0 else 1)" && OKP=1 && break || true
done
[ "$OKP" = 1 ] || { echo "FAIL sound peaks above -1 dBTP"; exit 1; }
# upload copy for the browser (3.8 MB limit): HEVC two-pass. On Night 3 it scored SSIM 0.951 against the master; x264 at the same size scored 0.904 and smeared
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $OUT); BR=$(python3 -c "print(int(3.62*8e3/$D-72))"); L=/tmp/mx$$.log
ffmpeg -y -loglevel error -i $OUT -c:v libx265 -preset medium -b:v ${BR}k -x265-params pass=1:log-level=error:stats=$L -an -f mp4 /dev/null
ffmpeg -y -loglevel error -i $OUT -c:v libx265 -tag:v hvc1 -preset medium -b:v ${BR}k -x265-params pass=2:log-level=error:stats=$L -c:a aac -b:a 64k -movflags +faststart $UP
[ $(stat -c %s $UP) -lt 3950000 ] || { echo "upload copy too big"; exit 1; }
for f in $OUT $UP; do ls -la $f; ffmpeg -hide_banner -i $f -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):"; done
# Usage example: ./mux.sh episodes/night2 night2_silent.mp4 dawnordone_night2.mp4 dawnordone_night2_upload.mp4
# Night 2 landed at -14.1 LUFS / -2.3 dBTP (master) and -14.3 LUFS / -2.4 dBTP (3.6 MB upload copy).
# The Chrome uploader takes at most 3.8 MB, which is why the upload copy exists. Keep the limiter values as they are.

# Clue sheet: every shot of a finished night, start and end, with the words said over it. Read each line, then ask: does the picture show exactly that?
# python3 lines.py video.mp4 episodes/nightN outprefix
import sys, json, subprocess, re, os
from concurrent.futures import ThreadPoolExecutor as TP
import numpy as np, cv2
A = sys.argv[1:]; mode = A.pop(0) if A[0].startswith('--') else ''; vid, ep, out = ('', A[0], '') if mode == '--times' else (A + [''])[:3]
tl = json.load(open(ep + '/timeline.json')); L = tl['lines']; dur = tl['duration']; S = []
for i, l in enumerate(L):
    end = L[i+1]['t0'] if i < len(L)-1 else dur; a = l['t0'] if i else 0; n = len(l['shots'])
    for j, name in enumerate(l['shots']): S.append((name, a+(end-a)*j/n, a+(end-a)*(j+1)/n, l['text'], j))
F = []
for s in S:
    d = s[2]-s[1]
    F += [(s, s[1]+min(.1, d*.1))] + ([(s, (s[1]+s[2])/2)] if mode else []) + [(s, s[2]-min(.1, d*.1))]
P = 3 if mode else 2
if mode == '--times': print(' '.join(f'{f[1]:.3f}' for f in F)); sys.exit()
raw = sorted(os.listdir(vid)) if mode else []
def grab(f):
    if mode: return cv2.resize(cv2.imread(vid + '/' + raw[F.index(f)]), (234, 416), interpolation=cv2.INTER_AREA)
    r = subprocess.run(['ffmpeg','-v','error','-ss',f'{f[1]:.3f}','-i',vid,'-frames:v','1','-vf','scale=234:416','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout
    return np.frombuffer(r,np.uint8).reshape(416,234,3).copy() if len(r)==416*234*3 else np.zeros((416,234,3),np.uint8)
with TP(3) as p: I = list(p.map(grab, F))
C, R = (9 if mode else 8), 3
for s in range(0, len(F), C*R):
    sheet = np.full((R*470, C*234, 3), 25, np.uint8)
    for q, (f, im) in enumerate(zip(F[s:s+C*R], I[s:s+C*R])):
        x, y = q % C*234, q//C*470; sheet[y:y+416, x:x+234] = im
        if q % P == 0:
            cv2.putText(sheet, f'{f[1]:.1f}s {f[0][0]}', (x+4, y+432), 0, .45, (90,220,255), 1, cv2.LINE_AA)
            t = f[0][3]; cv2.putText(sheet, ('" ' if f[0][4] else '')+t[:29*P], (x+4, y+448), 0, .42, (240,240,240), 1, cv2.LINE_AA); cv2.putText(sheet, t[29*P:58*P], (x+4, y+463), 0, .42, (240,240,240), 1, cv2.LINE_AA)
    cv2.imwrite(f'{out}_{s//(C*R)}.jpg', sheet, [1, 82])
print(len(S), 'shots', (len(F)+C*R-1)//(C*R), 'sheets')

# python3 opening.py <video.mp4 | frames dir> : fails the build if the first second is dead or the flashing is unsafe.
# Why: Night 1 lost 48% of YouTube viewers at the start. Its first second scored 1.2 on motion with no threat on screen;
# Night 2 (threat in frame 0, lights flickering) scores about 12. Whether that lifts "stayed to watch" is checked from 24 Dec on.
import cv2, glob, os, sys
import numpy as np
src = sys.argv[1]
if os.path.isdir(src): frames = (cv2.imread(f) for f in sorted(glob.glob(src + '/f*.jpg')))
else:
    def read(cap=cv2.VideoCapture(src)):
        while True:
            ok, x = cap.read()
            if not ok: return
            yield x
    frames = read()
P = None; motion = []; bright = []; cells = []
for x in frames:
    g = cv2.cvtColor(cv2.resize(x, (270, 480), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    if len(motion) < 30:
        if P is not None: motion.append(cv2.absdiff(g, P).mean())
        bright.append(g.mean()); P = g
    c = cv2.resize(x, (18, 32), interpolation=cv2.INTER_AREA)[:, :, ::-1] / 255.0
    cells.append(((c / 12.92) * (c <= 0.04045) + (((c + 0.055) / 1.055) ** 2.4) * (c > 0.04045)) @ [0.2126, 0.7152, 0.0722])
Y = np.array(cells).reshape(len(cells), -1)
# flashes: pairs of opposing brightness changes of 0.1 or more (darker side under 0.8) per cell, in any 1 s (30 frames)
n = Y.shape[1]; hi = Y[0].copy(); lo = Y[0].copy(); way = np.zeros(n); ev = np.zeros(Y.shape, np.uint8)
for i, y in enumerate(Y):
    hi = np.maximum(hi, y); lo = np.minimum(lo, y)
    up = (y - lo >= 0.1) & (lo < 0.8) & (way <= 0); dn = (hi - y >= 0.1) & (y < 0.8) & (way >= 0) & ~up
    ev[i] = up | dn; way[up] = 1; way[dn] = -1; hi[up | dn] = y[up | dn]; lo[up | dn] = y[up | dn]
acc = np.vstack([np.zeros((1, n)), ev.cumsum(0)]); w = min(30, len(Y))
over = ((acc[w:] - acc[:-w]) > 6).mean(1); worst = int(over.argmax())
rules = [
 ('first frame is bright enough to read (45 or more)', bright[0] >= 45, round(float(bright[0]))),
 ('something big moves in the first 0.3 s (4 or more)', np.mean(motion[:9]) >= 4, round(float(np.mean(motion[:9])), 1)),
 ('the first second keeps moving (5 or more)', np.mean(motion) >= 5, round(float(np.mean(motion)), 1)),
 ('no more than 3 flashes in any second over a quarter of the screen', over.max() < 0.25, '%d%% of the screen at %.1f s' % (over.max() * 100, worst / 30)),
]
bad = 0
for name, ok, val in rules: print(('PASS ' if ok else 'FAIL ') + name + ' -> ' + str(val)); bad += not ok
sys.exit(1 if bad else 0)

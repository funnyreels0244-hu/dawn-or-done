# python3 mixcheck.py <episode dir> <voice.wav> <ducked score.wav> : stops the build if the score covers the voice in any line.
# Why: on Night 5 (24 Dec 2026) the crowd noise sat only 1 to 3 dB under the narrator in the opening. Night 4, which was clear, had 6 to 18.
import json, sys, numpy as np, soundfile as sf
ep, vf, df = sys.argv[1:4]; v, sr = sf.read(vf); d, _ = sf.read(df); v, d = [x if x.ndim == 1 else x.mean(1) for x in (v, d)]; bad = 0
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
for l in json.load(open(ep + '/timeline.json'))['lines']:
    a, b = int(l['t0'] * sr), int(l['t1'] * sr); gap = db(v[a:b]) - db(d[a:b])
    if gap < 6: bad += 1; print('FAIL voice only %.1f dB above the score at %.1f s: %s' % (gap, l['t0'], l['text']))
print('PASS every line is 6 dB or more above the score' if not bad else 'Lower the score under those lines (see CAP in episodes/night5/score.py).'); sys.exit(1 if bad else 0)

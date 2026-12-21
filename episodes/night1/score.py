# Night 1 score: our own synth only. Wind, drone, heartbeat, ice cracks, engine hum, reveal boom, dawn chord.
import json, sys, wave, numpy as np
from scipy.signal import lfilter
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]
SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR
rng = np.random.default_rng(7)
T = lambda s: next(l['t0'] for l in TL['lines'] if l['text'].startswith(s))
tLight, tReveal, tDawn, tSlip, tDive, tSplit = T('two hours'), T('because the light'), T('the light sinks'), T('an hour in'), T('a crack shoots'), T("you can't sit")
lp = lambda x, a: lfilter([a], [1, a - 1], x)
out = np.zeros(n)
def add(at, sig):
    i = int(at * SR); j = min(n, i + len(sig))
    if i < n: out[i:j] += sig[: j - i]
night = np.clip((tDawn + 3 - t) / 3, 0, 1)
out += lp(rng.standard_normal(n), 0.02) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t)) * 0.8 * (0.4 + 0.6 * night)   # wind
tension = np.clip(t / tReveal, 0, 1)
out += (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t)) * (0.12 + 0.22 * tension) * night            # drone
# heartbeat, speeding toward the reveal, gone at dawn
bt, step = 0.3, 0.95
while bt < tDawn:
    for off, amp in ((0, 1.0), (0.17, 0.6)):
        k = np.arange(int(0.12 * SR)) / SR; add(bt + off, amp * 0.7 * np.sin(2 * np.pi * 48 * k) * np.exp(-k * 30))
    bt += step; step = max(0.48, 0.95 - 0.47 * min(1, bt / tReveal))
def crack(at, amp=0.7):
    k = np.arange(int(0.35 * SR)) / SR
    add(at, (rng.standard_normal(len(k)) * np.exp(-k * 25) + 0.4 * np.sin(2 * np.pi * 2200 * k) * np.exp(-k * 12)) * amp)
for at in (0.05, 0.8, 1.5, tSplit + 2.4, tSlip + 0.3, tSlip + 1.6, tDive, tDive + 0.25, tDive + 0.6):
    crack(at, 0.9 if at >= tSlip else 0.6)
# engine hum (the 'snowmobile') from the light until the reveal
k = t[(t >= tLight + 1.0) & (t < tReveal)] - (tLight + 1.0)
hum = lp(np.sign(np.sin(2 * np.pi * (70 + 6 * np.sin(k * 3)) * k)), 0.05) * np.clip(k / 2, 0, 1) * 0.35
add(tLight + 1.0, hum)
# whoosh into each caption card
for l in TL['lines']:
    if l.get('cap'):
        k = np.arange(int(0.4 * SR)) / SR; add(max(0, l['t0'] - 0.3), lp(rng.standard_normal(len(k)), 0.08) * np.sin(np.pi * k / 0.4) * 1.0)
# reveal boom
k = np.arange(int(2.2 * SR)) / SR; add(tReveal, np.sin(2 * np.pi * (60 - 25 * k) * k) * np.exp(-k * 1.8) * 1.5)
# dawn: soft major chord swell
k = t[t >= tDawn] - tDawn
pad = sum(np.sin(2 * np.pi * f * k) + 0.3 * np.sin(2 * np.pi * 2 * f * k) for f in (196.0, 246.9, 293.7, 392.0))
add(tDawn, pad * np.clip(k / 3, 0, 1) * 0.16)
out /= np.max(np.abs(out)) * 1.05
with wave.open(OUT, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('ok', round(D, 2))

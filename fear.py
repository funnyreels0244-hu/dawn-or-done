# python3 fear.py <episode dir> : adds the fear layer on top of score.wav, after score.py. All our own synth.
# From script.json: "feel" on a line (tense, panic, whisper, dread) sets how fast the heart beats; "scare" on a line = [[shot, where 0..1, how hard 0..1], ...]
# gives each scare a build-up, half a breath of near silence, and then the hit. The first second always gets an alarm.
import json, sys, wave, numpy as np
from scipy.signal import lfilter, butter, sosfilt
ep = sys.argv[1]; TL = json.load(open(ep + '/timeline.json')); L = TL['lines']; SR = 48000; D = TL['duration']
if not any(l.get('feel') or l.get('scare') for l in L): print('no fear layer asked for'); sys.exit(0)
w = wave.open(ep + '/score.wav'); assert w.getframerate() == SR; x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768; w.close()
n = len(x); t = np.arange(n) / SR; R = np.random.default_rng(13); S = {}
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    for j, s in enumerate(l['shots']): S[s] = (a + (e - a) * j / m, a + (e - a) * (j + 1) / m)
y = np.zeros(n); K = lambda d: np.arange(int(d * SR)) / SR; N = lambda k: R.standard_normal(len(k))
bp = lambda s, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), s)
def add(a, s, g):
    i = int(a * SR); c = max(0, -i); i = max(0, i); j = min(n, i + len(s) - c)
    if j > i: y[i:j] += s[c:c + j - i] * g
# heart: faster and louder with the feeling
RATE = {'whisper': (96, 0.55), 'dread': (74, 0.6), 'tense': (118, 0.6), 'panic': (156, 0.8)}; a = L[0]['t0']; bpm, vol = 100, 0.4
while a < D - 0.4:
    l = [q for q in L if q['t0'] <= a + 0.01][-1]; b1, v1 = RATE.get(l.get('feel'), (0, 0))
    if not b1: a += 0.25; bpm = 90; continue
    bpm += (b1 - bpm) * 0.35; vol += (v1 - vol) * 0.35
    for o, g in ((0, 1), (0.42 * 60 / bpm, 0.65)): k = K(0.2); add(a + o, (np.sin(2 * np.pi * (58 * k - 60 * k * k)) * np.exp(-k * 20) + bp(N(k), 90, 260) * np.exp(-k * 34) * 0.9), g * vol)
    a += 60 / bpm
# scares: build-up, tiny hole, hit
hole = np.ones(n)
for l in L:
    for sh, f, g in l.get('scare', []):
        T = S[sh][0] + (S[sh][1] - S[sh][0]) * f; d = min(1.5, max(0.5, T - 0.2)); k = K(d); u = k / d
        add(T - d - 0.05, bp(N(k), 700, 6000) * u ** 3 * 1.1 + sum(np.sin(2 * np.pi * np.cumsum(f0 * 2 ** (u * 1.1)) / SR) for f0 in (311, 330, 466)) * u ** 2.5 * 0.16, 0.5 * g)
        hole *= 1 - 0.85 * np.clip(1 - np.abs(t - (T - 0.045)) / 0.07, 0, 1)
        k = K(1.5); scr = sum(np.sin(2 * np.pi * f0 * k + 2.2 * np.sin(2 * np.pi * f0 * 1.51 * k)) for f0 in (466, 494, 740, 784)) * 0.2
        add(T, scr * np.exp(-k * 4.2) * np.minimum(1, k * 400) + bp(N(k), 200, 5000) * np.exp(-k * 18) * 0.9, 0.62 * g)
        add(T, np.sin(2 * np.pi * (46 * k - 7 * k * k)) * np.exp(-k * 2.4), 1.15 * g)
# first second: two alarm swipes a tritone apart
for o, f0 in ((0.0, 740), (0.24, 1046), (0.48, 740), (0.72, 1046)): k = K(0.2); add(o, (np.sin(2 * np.pi * f0 * k) + 0.5 * np.sign(np.sin(2 * np.pi * f0 * k)) * 0.5) * np.minimum(1, k * 200) * np.minimum(1, (0.2 - k) * 60), 0.26 - o * 0.1)
# dread: a thin high whine and a low rub under dread and whisper lines
e = np.zeros(n)
for l in L:
    if l.get('feel') in ('dread', 'whisper'): e[int(l['t0'] * SR):int(l['t1'] * SR)] = 1
e = lfilter([0.00006], [1, -0.99994], e); y += e * (np.sin(2 * np.pi * 3130 * t + np.sin(2 * np.pi * 0.7 * t)) * 0.012 + (np.sin(2 * np.pi * 49 * t) + np.sin(2 * np.pi * 51.9 * t)) * 0.10)
# step back under every spoken line, so the words always win (mixcheck.py asks for 6 dB after ducking)
from scipy.io import wavfile
sr, v = wavfile.read(ep + '/vo.wav'); v = v.astype(float) / (32768 if v.dtype == np.int16 else 1); v = v if v.ndim == 1 else v.mean(1); mix = x * 0.8 + y; g = np.ones(n); rms = lambda q: np.sqrt(np.mean(q ** 2)) + 1e-9
for l in L:
    want = rms(v[int(l['t0'] * sr):int(l['t1'] * sr)]) * 1.6 / 0.447 / 10 ** (5.5 / 20); i, j = int(l['t0'] * SR), int(l['t1'] * SR); g[max(0, i - 1200):j] = min(1, want / rms(mix[i:j]))
g = lfilter([0.0008], [1, -0.9992], g, zi=[0.9992 * g[0]])[0]
o = (x * 0.8 + y) * g * hole * np.minimum(1, (D - t).clip(0) / 0.08); o = np.tanh(o * 1.05); o /= np.max(np.abs(o)) * 1.05
w = wave.open(ep + '/score.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype(np.int16).tobytes()); w.close()
print('fear layer:', sum(len(l.get('scare', [])) for l in L), 'scares,', sum(1 for l in L if l.get('feel')), 'acted lines')

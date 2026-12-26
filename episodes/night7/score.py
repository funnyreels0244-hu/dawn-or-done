# Night 7 score: our own synth only. Rain, wind in steel, an old bell phone, radio hiss.
import json, sys, wave, numpy as np
from scipy.signal import lfilter
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR
R = np.random.default_rng(7); L = TL['lines']; S = {}
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    for j, s in enumerate(l['shots']): S[s] = (a + (e - a) * j / m, a + (e - a) * (j + 1) / m)
at = lambda s, f=0.0: S[s][0] + (S[s][1] - S[s][0]) * f
def cost(w): c = sum(ch.isalnum() for ch in w); return c + 1.6 + (5 if w[-1] in '.!?' else 2.5 if w[-1] == ',' else 0)
def said(shot, word):   # when a word is said, same clock as the pictures
    l = next(l for l in L if shot in l['shots']); ws = l['text'].split(); a = 0
    for w in ws:
        if w.strip('.,!?') == word: break
        a += cost(w)
    return l['t0'] + a / (sum(map(cost, ws)) - 5) * (l['t1'] - l['t0'])
out = np.zeros(n); lp = lambda x, a: lfilter([a], [1, a - 1], x)
def bp(x, f, q=8): w = 2 * np.pi * f / SR; r = 1 - w / q; return lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def add(at0, sig, g=1.0):
    i = max(0, int(at0 * SR)); j = min(n, i + len(sig))
    if i < n: out[i:j] += sig[:j - i] * g
K = lambda d: np.arange(int(d * SR)) / SR
def env(pairs): xs, ys = zip(*pairs); return np.interp(t, xs, ys)
def boom(a, g=1.0, f=52, d=1.8): k = K(d); add(a, np.sin(2*np.pi*(f*k - f*0.16*k*k)) * np.exp(-k*2.2), g)
def stab(a, g=0.4, fs=(233, 247, 349, 370)): k = K(1.3); add(a, sum(np.sin(2*np.pi*f*k + 1.5*np.sin(2*np.pi*f*0.5*k)) for f in fs) * np.exp(-k*2.6) * np.minimum(1, k*50) * 0.25, g)
def whoosh(a, d=0.45, g=0.5): k = K(d); add(a - d * 0.6, lp(R.standard_normal(len(k)), 0.12) * np.sin(np.pi*k/d)**2 * 2.2, g)
def thud(a, g=0.8): k = K(0.3); add(a, (np.sin(2*np.pi*(80*k - 50*k*k)) * 1.2 + lp(R.standard_normal(len(k)), 0.08) * 1.5) * np.exp(-k*16), g)
def click(a, g=0.4, f=3000): k = K(0.04); add(a, np.sin(2*np.pi*f*k) * np.exp(-k*200), g)
def beat(a, g=0.9):
    for o, gg in ((0, 1), (0.17, 0.6)): k = K(0.16); add(a + o, np.sin(2*np.pi*48*k) * np.exp(-k*26), g * gg)
def breath(a, d=1.2, g=0.25): k = K(d); add(a, bp(R.standard_normal(len(k)), 900, 3) * np.sin(np.pi*k/d)**2, g)
# ---- the tower: rain, wind singing in steel, an old bell phone ----
def ring(a, g=0.3, d=0.9, far=False):      # two little bells, hammered 22 times a second
    k = K(d); h = np.exp(-((k * 22) % 1) * 3.2); s = (np.sin(2*np.pi*1180*k) + 0.8*np.sin(2*np.pi*1490*k) + 0.35*np.sin(2*np.pi*2960*k)) * h * np.minimum(1, k*200) * np.minimum(1, (d - k) * 12) * 0.6
    add(a, lp(s, 0.12) * 2 if far else s, g)
def creak(a, d=0.7, g=0.3, f=190): k = K(d); f0 = f * (1 + 0.3 * k / d + 0.05 * np.sin(2*np.pi*9*k)); add(a, np.sign(np.sin(2*np.pi*np.cumsum(f0)/SR)) * lp(R.standard_normal(len(k)), 0.02) * 6 * np.sin(np.pi*k/d), g)
def clang(a, g=0.5, f=140): k = K(1.2); add(a, sum(np.sin(2*np.pi*f*m*k) * np.exp(-k*q) / (i + 1) for i, (m, q) in enumerate(((1, 5), (2.71, 7), (5.13, 10), (8.2, 16)))) * np.minimum(1, k*400), g); thud(a, g)
def hiss(a, b, g=0.05): k = K(b - a); add(a, bp(R.standard_normal(len(k)), 2300, 3) * np.minimum(1, k*30) * np.minimum(1, (k[-1] - k) * 30), g)
def bell(f, d=1.5): k = K(d); return (np.sin(2*np.pi*f*k) + 0.35*np.sin(2*np.pi*2.76*f*k)*np.exp(-k*4)) * np.exp(-k*2.6) * np.minimum(1, k*300)
def dead(a, b, g=0.12): k = K(b - a); add(a, np.sin(2*np.pi*425*k) * (np.sin(2*np.pi*2.2*k) > 0) * np.minimum(1, k*60), g)
wet = np.ones(n); wet[int(at('dawn') * SR):int(at('loop') * SR)] = 0.08; w = int(0.06 * SR); wet = np.convolve(np.pad(wet, (w, w), mode='edge'), np.ones(2 * w + 1) / (2 * w + 1), 'valid')
nz = R.standard_normal(n); out += (nz - lp(nz, 0.35)) * 0.05 * wet + bp(nz, 1500, 1.5) * 0.05 * wet
gust = 0.6 + 0.4 * np.sin(2*np.pi*0.23*t) * np.sin(2*np.pi*0.41*t + 1); out += (bp(nz, 390, 7) * 0.9 + bp(nz, 640, 16) * (0.5 + 0.5*np.sin(2*np.pi*0.31*t)) * 0.9) * gust * (0.35 + 0.65 * wet) * 0.2
x = 0.0
while x < D: 
    if wet[min(n - 1, int(x * SR))] > 0.5: click(x, 0.03 + 0.07 * R.random(), 1800 + 2600 * R.random())
    x += 0.04 + 0.14 * R.random()
tens = env([(0, 1.6), (at('wide'), 1.0), (at('nine'), 1.0), (at('dark7', 1), 1.7), (at('arm_wide'), 0.8), (at('crawl'), 1.3), (at('reach_close', 1), 1.7), (at('listen'), 0.4), (at('hand_stop2', 1), 0.8), (at('dead', 1), 0.3), (at('next_wide'), 1.1), (at('past'), 1.6), (at('count7', 1), 1.9), (at('light_arm'), 0.8), (at('follow1'), 1.0), (at('follow3', 1), 2.1), (at('face'), 2.2), (at('eyes'), 1.4), (at('jump'), 2.0), (at('answer'), 1.0), (at('talk1'), 0.7), (at('moves2'), 1.7), (at('finger2'), 1.3), (at('dawn'), 0.4), (at('dawn_top', 1), 0.2), (at('relief2', 1), 0.7), (at('valley'), 0.7), (at('his2'), 1.5), (D, 1.6)])
out += (np.sin(2*np.pi*49*t) + 0.6*np.sin(2*np.pi*58.3*t + 0.3*np.sin(0.7*t)) + 0.35*np.sin(2*np.pi*73.4*t) + 0.22*np.sin(2*np.pi*98*t*(1+0.002*np.sin(0.3*t)))) * 0.068 * tens
def pulse(a, b, g=0.5, bpm=120):
    x = a; i = 0
    while x < b: k = K(0.2); add(x, np.sin(2*np.pi*(90*k - 120*k*k)) * np.exp(-k*20), g * (1 if i % 2 == 0 else 0.55)); x += 60 / bpm; i += 1
ring(0.0, 0.5, 0.7); boom(0.0, 1.1); stab(0.02, 0.45, (208, 247, 294, 311)); whoosh(at('boots', 0.2), 0.5, 0.9); clang(at('boots', 0.62), 0.9); creak(at('boots', 0.7), 0.4, 0.4); clang(at('hand_up', 0.55), 1.1, 120); boom(at('hand_up', 0.55), 1.0); breath(at('hand_up', 0.7), 0.4, 0.3)
boom(at('wide'), 0.9, 44); clang(at('beam', 0.64), 0.8, 130); ring(at('wide', 0.3), 0.1, 0.8, True)
beat(at('nine', 0.1), 0.8); beat(at('nine', 0.6), 0.8); OFF = said('dark7', 'just') + 0.02; click(OFF, 0.8, 700); k = K(0.7); add(OFF, np.sin(2*np.pi*np.cumsum(240 - 190*k/0.7)/SR) * np.exp(-k*3), 0.6); boom(OFF, 1.3, 40, 2.2); stab(OFF, 0.5, (208, 220, 294, 311))
ring(at('arm_wide', 0.1), 0.2, 0.9, True); ring(at('arm_phone', 0.05), 0.2, 0.9); ring(at('ring_a', 0.02), 0.6, 1.0); boom(at('ring_a'), 0.7)
pulse(at('crawl'), at('reach_close', 1), 0.6, 128)
for s in ('crawl', 'crawl_down'):
    for f in (0.15, 0.5, 0.85): thud(at(s, f), 0.4); creak(at(s, f), 0.15, 0.2, 260)
clang(at('crawl_down', 0.5), 0.45, 120); ring(at('reach', 0.0), 0.6, at('reach_close', 0.2) - at('reach')); click(at('reach_close', 0.2), 0.9, 900); boom(at('reach_close', 0.22), 0.6)
hiss(at('listen', 0.02), at('listen', 0.98), 0.5); whoosh(at('hand_stop', 0.1), 0.5, 0.9); boom(at('hand_stop', 0.35), 1.0, 46); beat(at('hand_stop', 0.6), 0.9); beat(at('listen2', 0.3), 0.6); creak(at('hand_stop2', 0.3), 0.7, 0.3, 150)
DD = said('dead', 'goes'); click(DD, 0.8, 700); dead(DD + 0.03, at('dead', 1), 0.4); boom(DD, 0.9)
ring(at('next_wide', 0.05), 0.3, 1.0, True); whoosh(at('next_wide') + 0.4, 0.5, 0.8); clang(at('next_wide') + 0.82, 0.7, 130); ring(at('next_phone', 0.05), 0.55, 1.1); 
for f in (0.1, 0.4, 0.7, 0.95): thud(at('past', f), 0.4); click(at('past', f), 0.2, 1200)
breath(at('past_close', 0.2), 0.6, 0.45); beat(at('past_close', 0.1), 1.0); beat(at('past_close', 0.65), 1.0)
N7 = [at('count7') + 0.08 + i * (said('count7', 'seven') - at('count7') - 0.08) / 6 for i in range(7)]
for i, a in enumerate(N7): add(a, bell(620 + 40 * i, 0.3), 0.22); thud(a, 0.15)
boom(N7[6], 1.0, 44); ring(at('light_arm', 0.02), 0.55, 1.0); click(at('light_arm', 0.3), 0.4, 1500); boom(at('light_arm', 0.44), 0.9, 44); creak(at('light_arm', 0.46), 0.9, 0.4, 130)
k = K(at('face') - at('follow1')); q = k / k[-1]; add(at('follow1'), (np.sin(2*np.pi*np.cumsum(140 + 260*q*q)/SR) + 0.6*np.sin(2*np.pi*np.cumsum(147 + 290*q*q)/SR)) * q * 0.5, 0.5)
ring(at('follow1', 0.1), 0.3, 1.0, True); ring(at('follow2', 0.1), 0.2, 0.9, True); ring(at('face_wide', 0.1), 0.12, 0.8, True)
for s in ('follow1', 'follow2', 'follow3'): whoosh(at(s, 0.1), 0.5, 0.7)
boom(at('face'), 1.6, 40, 2.4); stab(at('face'), 0.9, (196, 208, 277, 294)); k = K(1.3); add(at('face', 0.15), lp(R.standard_normal(len(k)), 0.06) * (0.5 + 0.5*np.sin(2*np.pi*26*k)) * np.sin(np.pi*k/1.3) * 4, 0.6); boom(at('face_wide'), 0.9)
for f in (0.6, 0.7): click(at('eyes', f), 0.6, 500)
add(at('eyes_wide') + 0.1, bell(700, 0.4), 0.3); add(at('eyes_wide') + 0.4, bell(660, 0.5), 0.3); boom(at('eyes_wide') + 0.4, 1.2, 42)
ring(at('jump', 0.0), 0.6, at('jump_grab', 0.24) - at('jump')); whoosh(at('jump', 0.3), 0.5, 1.2); thud(at('jump_grab', 0.05), 0.8); click(at('jump_grab', 0.24), 0.9, 900); creak(at('jump_grab', 0.4), 0.5, 0.4, 140); pulse(at('jump'), at('jump_grab', 1), 0.8, 176); click(at('answer', 0.0), 0.8, 900); boom(at('answer'), 1.0); hiss(at('answer', 0.02), at('caller', 0.98), 0.5); creak(at('answer', 0.4), 0.7, 0.3, 140)
for s in ('talk1', 'talk2', 'talk3'): beat(at(s, 0.2), 0.6)
boom(at('talk2', 0.1), 1.0, 42); stab(at('talk2', 0.15), 0.45); creak(at('talk2', 0.2), 0.8, 0.45, 120)
MV = said('moves2', 'moves'); breath(said('moves', 'stop'), 0.5, 0.5); beat(at('moves2', 0.05), 1.0); boom(MV, 1.3, 44); stab(MV, 0.6, (208, 220, 294, 311)); creak(MV - 0.08, 0.35, 0.7, 150)
for f in (0.1, 0.5): click(at('finger', f), 0.4, 1100); beat(at('finger', f + 0.2), 0.8)
beat(at('finger2', 0.3), 0.8)
k = K(at('valley') - at('dawn')); add(at('dawn'), (np.sin(2*np.pi*196*k) + 0.6*np.sin(2*np.pi*246.9*k) + 0.5*np.sin(2*np.pi*293.7*k)) * np.minimum(1, k) * np.minimum(1, (k[-1] - k) * 1.2) * 0.09, 0.9)
def chirp(a, g=0.12): k = K(0.3); f = 2300 - 900*k/0.3 + 300*np.sin(2*np.pi*14*k); add(a, np.sin(2*np.pi*np.cumsum(f)/SR) * np.sin(np.pi*k/0.3), g)
chirp(at('dawn', 0.5)); chirp(at('relief', 0.4), 0.09); k = K(0.9); GO = said('dawn_top', 'go'); add(GO, np.sin(2*np.pi*np.cumsum(300 - 240*k/0.9)/SR) * np.exp(-k*3), 0.6); click(GO, 0.7, 600)
hiss(at('relief', 0.02), at('relief2', 0.98), 0.4); ring(said('relief2', "mine's") - 0.08, 0.4, 0.9); beat(at('valley', 0.2), 0.7); beat(at('valley', 0.65), 0.8); beat(at('valley2', 0.2), 0.9); beat(at('valley2', 0.7), 1.0); add(at('his', 0.1), bell(700, 0.5), 0.3); TWO = at('his') + 1.05
boom(TWO, 1.6, 40, 2.2); stab(TWO, 0.95, (196, 208, 277, 294)); add(TWO, bell(660, 0.5), 0.3)
whoosh(at('loop', 0.55), 0.6, 1.0); creak(at('loop', 0.6), 0.7, 0.4, 150); boom(at('loop', 0.5), 0.9)
for l in L:
    if l.get('cap') and l['cap'] != '1' and l['t0'] > 1 : whoosh(l['t0'] - 0.03, 0.28, 0.3)
out *= np.minimum(1, (D - t) / 0.06)
out = np.tanh(out * 0.9); out /= np.max(np.abs(out)) * 1.05
# keep every spoken line on top: no line may have more than CAP of score under it (about 10 dB below the voice after the mix)
CAP = 0.066; g = np.ones(n)
for l in L:
    a, b = int(l['t0'] * SR), int(l['t1'] * SR); r = np.sqrt(np.mean(out[a:b]**2)); g[a:b] = min(1.0, CAP / r)
w = int(0.09 * SR); g = np.convolve(np.pad(g, (w, w), mode='edge'), np.ones(w) / w, 'same')[w:-w]; out *= g
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

# Night 6 score: our own synth only. Wind, a fire, mittens on a heavy door, and a music box tune we wrote.
import json, sys, wave, numpy as np
from scipy.signal import lfilter
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR
R = np.random.default_rng(6); L = TL['lines']; S = {}
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    for j, s in enumerate(l['shots']): S[s] = (a + (e - a) * j / m, a + (e - a) * (j + 1) / m)
at = lambda s, f=0.0: S[s][0] + (S[s][1] - S[s][0]) * f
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
# ---- the cabin: wind, a fire, wood that knocks ----
def knock(a, g=0.8, f=150):   # a mitten on a heavy door
    k = K(0.28); add(a, (np.sin(2*np.pi*(f*k - 120*k*k)) * 1.1 + bp(R.standard_normal(len(k)), 420, 3) * 1.6) * np.exp(-k*22), g)
def crunch(a, g=0.3): k = K(0.13); add(a, bp(R.standard_normal(len(k)), 1300, 2) * (0.4 + 0.6 * R.random(len(k))) * np.sin(np.pi*k/0.13)**0.6 * 1.6, g)
def creak(a, d=0.7, g=0.3, f=310): k = K(d); f0 = f * (1 + 0.35 * k / d + 0.05 * np.sin(2*np.pi*9*k)); add(a, np.sign(np.sin(2*np.pi*np.cumsum(f0)/SR)) * lp(R.standard_normal(len(k)), 0.02) * 6 * np.sin(np.pi*k/d), g)
def whistle(a, g=0.3):        # two notes, up then down: how they called the dog
    for o, f0, f1, d in ((0, 1500, 2100, 0.28), (0.36, 2100, 1650, 0.4)): k = K(d); f = f0 + (f1 - f0) * k / d; add(a + o, (np.sin(2*np.pi*np.cumsum(f)/SR) + 0.05 * R.standard_normal(len(k))) * np.sin(np.pi*k/d)**0.7, g)
def bell(f, d=1.5): k = K(d); return (np.sin(2*np.pi*f*k) + 0.35*np.sin(2*np.pi*2.76*f*k)*np.exp(-k*4) + 0.15*np.sin(2*np.pi*5.4*f*k)*np.exp(-k*9)) * np.exp(-k*2.6) * np.minimum(1, k*300)
MEL = [659.3, 587.3, 523.3, 587.3, 440.0, 523.3, 493.9, 415.3]     # our own little music box tune, in a minor key
def box(a, b, g, wob=0.0):
    x = a; i = 0
    while x < b: add(x, bell(MEL[i % 8] * (1 + wob * np.sin(i * 1.7)), min(1.5, D - x + 0.01)), g); x += 0.42; i += 1
def snap(a, g=0.6):
    for i in range(8): k = K(0.05); add(a + i * 0.014, bp(R.standard_normal(len(k)), 1700, 5) * np.exp(-k*110) * 3, g * (1 - i * 0.07))
ext = ['plead', 'thermo', 'yard', 'twenty', 'smile', 'smiles', 'yard_far', 'hunt', 'hunt2', 'hunt3', 'found', 'whistle', 'hears', 'one_head', 'all_heads', 'he_runs']
wd = np.full(n, 0.35)
for s in ext: wd[int(at(s) * SR):int(at(s, 1) * SR)] = 1.0
wd[int(at('grab') * SR):int(at('pull', 1) * SR)] = 0.9; wd[int(at('dawn') * SR):int(at('loop') * SR)] = 0.12
w = int(0.05 * SR); wd = np.convolve(np.pad(wd, (w, w), mode='edge'), np.ones(2 * w + 1) / (2 * w + 1), 'valid')
nz = R.standard_normal(n); gust = 0.6 + 0.4 * np.sin(2*np.pi*0.23*t) * np.sin(2*np.pi*0.41*t + 1); out += (bp(nz, 420, 5) * 0.9 + bp(nz, 760, 12) * (0.5 + 0.5*np.sin(2*np.pi*0.31*t)) * 0.8) * gust * wd * 0.22
fire = 1.0 - np.clip((wd - 0.35) * 2, 0, 1); fire[int(at('dawn') * SR):] *= 0.2; out += lp(R.standard_normal(n), 0.03) * fire * 0.22
x = 0.0
while x < at('dawn'):
    if fire[int(x * SR)] > 0.5: click(x, 0.05 + 0.1 * R.random(), 1500 + 2500 * R.random())
    x += 0.05 + 0.3 * R.random()
tens = env([(0, 1.5), (at('sleeper'), 0.9), (at('both'), 1.4), (at('latch'), 1.1), (at('no_breath'), 0.9), (at('wipe'), 1.0), (at('twenty'), 1.9), (at('smiles', 1), 1.7), (at('relief'), 0.4), (at('ask', 1), 0.5), (at('what_dog'), 0.2), (at('ice'), 1.5), (at('back_up'), 1.7), (at('hunt'), 1.4), (at('hunt3', 1), 2.0), (at('found'), 0.6), (at('whistle'), 0.3), (at('one_head'), 0.8), (at('all_heads'), 2.0), (at('pull', 1), 1.8), (at('stands'), 1.4), (at('coals'), 2.1), (at('melt'), 1.2), (at('dawn'), 0.3), (at('count3'), 0.7), (at('count3', 0.4), 1.6), (at('twenty_dawn', 1), 1.2), (at('behind'), 1.2), (D, 1.5)])
out += (np.sin(2*np.pi*55*t) + 0.6*np.sin(2*np.pi*65.4*t + 0.3*np.sin(0.7*t)) + 0.35*np.sin(2*np.pi*82.4*t) + 0.22*np.sin(2*np.pi*110*t*(1+0.002*np.sin(0.3*t)))) * 0.065 * tens
def pulse(a, b, g=0.5, bpm=120):
    x = a; i = 0
    while x < b: k = K(0.2); add(x, np.sin(2*np.pi*(90*k - 120*k*k)) * np.exp(-k*20), g * (1 if i % 2 == 0 else 0.55)); x += 60 / bpm; i += 1
# his fists on the glass: same clock as the picture (2.6 a second)
def fists(a, b, g):
    j = int(np.ceil(a * 2.6 + 0.12 * 2.6))
    while j / 2.6 - 0.12 < b:
        x = j / 2.6 - 0.12 + 0.06
        if x >= a: knock(x, g * (0.85 + 0.3 * R.random()))
        j += 1
knock(0.0, 1.1); boom(0.0, 1.1); stab(0.02, 0.45, (220, 262, 311, 330)); fists(0.05, at('turn'), 0.95); fists(at('turn'), at('both'), 0.4); fists(at('both'), at('rule'), 0.8); fists(at('rule'), at('no_breath'), 0.5)
boom(at('turn', 0.4), 0.8, 46); breath(at('sleeper', 0.1), 1.0, 0.3); boom(at('both'), 1.2); stab(at('both'), 0.5); creak(at('rule', 0.2), 0.6, 0.25); boom(at('rule'), 0.7); click(at('latch', 0.6), 0.4, 900)
for f in (0.1, 0.35, 0.6, 0.85): breath(at('plead', f), 0.25, 0.2)
boom(at('thermo'), 0.6, 44); stab(at('no_breath'), 0.35, (208, 220, 311, 330)); beat(at('no_breath', 0.1), 0.9); beat(at('no_breath', 0.6), 0.9)
for f in (0.15, 0.45, 0.75): thud(at('to_window', f), 0.35); creak(at('to_window', f), 0.16, 0.15)
for i in range(3): k = K(0.3); add(at('wipe', 0.08 + i * 0.27), bp(R.standard_normal(len(k)), 2100, 7) * np.sin(np.pi*k/0.3) * 0.8, 0.45)
boom(at('twenty'), 1.4, 40, 2.4); stab(at('twenty'), 0.7, (208, 220, 294, 311)); box(at('smile', 0.1), at('relief'), 0.16, 0.02); boom(at('smile'), 0.6)
box(at('relief', 0.1), at('wake'), 0.09); 
for f in (0.1, 0.35, 0.6, 0.85): crunch(at('wake', f), 0.15)
boom(at('what_dog', 0.55), 0.9, 40); stab(at('ice'), 0.6, (220, 233, 311, 330)); box(at('ice', 0.2), at('back_up'), 0.12, 0.03); boom(at('ice', 0.05), 0.7)
for f in (0.2, 0.55, 0.9): thud(at('back_up', f), 0.4)
stab(at('back_up'), 0.35); boom(at('yard_far'), 0.9)
pulse(at('hunt'), at('hunt3'), 0.6, 120)
for f in (0.02, 0.35, 0.68): beat(at('hunt3', f), 1.1); click(at('hunt3', f), 0.5, 1900); boom(at('hunt3', f), 0.5, 60, 0.6)
for f in (0.15, 0.55): breath(at('found', f), 0.5, 0.4)
whoosh(at('found', 0.1), 0.5, 0.8); boom(at('found'), 0.8, 58); stab(at('no_door', 0.3), 0.6, (208, 220, 294, 311)); boom(at('no_door', 0.3), 0.8, 42); creak(at('chute', 0.15), 0.7, 0.6, 240); thud(at('chute', 0.75), 0.6)
whistle(at('whistle', 0.12), 0.34); whistle(at('hears', 0.05), 0.1); beat(at('hears', 0.3), 0.8)
snap(at('one_head', 0.33), 0.9); stab(at('one_head', 0.35), 0.4)
for f in (0.05, 0.14, 0.22, 0.3, 0.38): snap(at('all_heads', f), 0.9)
boom(at('all_heads', 0.05), 1.4); stab(at('all_heads', 0.08), 0.8)
x = at('he_runs')
while x < at('grab'): crunch(x, 0.75); thud(x, 0.35); x += 0.14 + 0.03 * R.random()
pulse(at('he_runs'), at('pull', 1), 0.8, 176); x = at('grab', 0.1); thud(x, 0.8)
thud(at('pull'), 0.6)
while x < at('pull', 1): crunch(x, 0.45); x += 0.2
creak(at('stands', 0.15), 0.8, 0.5, 200); boom(at('stands', 0.2), 1.1, 42); stab(at('stands', 0.45), 0.55, (208, 220, 294, 311)); box(at('stands', 0.5), at('coals'), 0.12, 0.05); thud(at('stands_close', 0.2), 0.6); thud(at('stands_close', 0.7), 0.7)
whoosh(at('coals', 0.3), 0.45, 1.1); k = K(1.2); add(at('coals', 0.4), bp(R.standard_normal(len(k)), 900, 2) * np.exp(-k*2.2) * 1.3, 0.8); boom(at('coals', 0.4), 1.2, 60)
k = K(at('dawn') - at('melt') + 0.2); add(at('melt'), bp(R.standard_normal(len(k)), 5200, 2) * np.exp(-k*1.2) * 1.2, 0.55); k = K(1.1); add(at('melt', 0.1), np.sin(2*np.pi*np.cumsum(330 - 210*k/1.1 + 9*np.sin(2*np.pi*6*k))/SR) * np.sin(np.pi*k/1.1), 0.22)
for i in range(7): k = K(0.12); add(at('melt', 0.35 + i * 0.09), np.sin(2*np.pi*(500 + 900*k/0.12)*k) * np.exp(-k*30), 0.16)
creak(at('dawn', 0.05), 0.9, 0.4, 180); k = K(at('count3', 0.4) - at('dawn', 0.3)); add(at('dawn', 0.3), (np.sin(2*np.pi*196*k) + 0.6*np.sin(2*np.pi*246.9*k) + 0.5*np.sin(2*np.pi*293.7*k)) * np.minimum(1, k) * np.minimum(1, (k[-1] - k) * 1.5) * 0.09, 0.8)
def chirp(a, g=0.12): k = K(0.3); f = 2300 - 900*k/0.3 + 300*np.sin(2*np.pi*14*k); add(a, np.sin(2*np.pi*np.cumsum(f)/SR) * np.sin(np.pi*k/0.3), g)
chirp(at('dawn', 0.5)); chirp(at('snowmen', 0.5), 0.09)
for i in range(19): add(at('count3', i * 0.0195) + 0.02, bell(620 + 32 * i, 0.25), 0.15)
boom(at('count3', 0.4), 1.4, 40, 2); stab(at('count3', 0.4), 0.75, (208, 220, 294, 311))
for f in (0.12, 0.5, 0.88): breath(at('twenty_dawn', f) - 0.1, 0.55, 0.6)     # he is alive: you hear him breathe
beat(at('twenty_dawn', 0.3), 0.8); beat(at('behind'), 0.9); beat(at('behind', 0.5), 0.9); boom(at('behind2', 0.3), 1.3); stab(at('behind2', 0.3), 0.7); box(at('behind2', 0.35), at('loop', 0.3), 0.14, 0.06)
knock(at('loop', 0.32), 1.2); boom(at('loop', 0.34), 1.1); fists(at('loop', 0.4), D, 0.9)
for l in L:
    if l.get('cap') and l['t0'] > 1 : whoosh(l['t0'] - 0.03, 0.28, 0.3)
out *= np.minimum(1, (D - t) / 0.06)
out = np.tanh(out * 0.9); out /= np.max(np.abs(out)) * 1.05
# keep every spoken line on top: no line may have more than CAP of score under it (about 10 dB below the voice after the mix)
CAP = 0.066; g = np.ones(n)
for l in L:
    a, b = int(l['t0'] * SR), int(l['t1'] * SR); r = np.sqrt(np.mean(out[a:b]**2)); g[a:b] = min(1.0, CAP / r)
w = int(0.09 * SR); g = np.convolve(np.pad(g, (w, w), mode='edge'), np.ones(w) / w, 'same')[w:-w]; out *= g
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

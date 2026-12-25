# Night 8 score: our own synth only. Train rumble and rail joints, tunnel wind, a breath on glass, a nail on glass, the power dying.
import json, sys, wave, numpy as np
from scipy.signal import lfilter
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR
R = np.random.default_rng(8); L = TL['lines']; S = {}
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
def boom(a, g=1.0, f=50, d=1.8): k = K(d); add(a, np.sin(2*np.pi*(f*k - f*0.16*k*k)) * np.exp(-k*2.2), g)
def stab(a, g=0.4, fs=(220, 233, 330, 349)): k = K(1.3); add(a, sum(np.sin(2*np.pi*f*k + 1.5*np.sin(2*np.pi*f*0.5*k)) for f in fs) * np.exp(-k*2.6) * np.minimum(1, k*50) * 0.25, g)
def whoosh(a, d=0.45, g=0.5): k = K(d); add(a - d * 0.6, lp(R.standard_normal(len(k)), 0.12) * np.sin(np.pi*k/d)**2 * 2.2, g)
def thud(a, g=0.8): k = K(0.3); add(a, (np.sin(2*np.pi*(80*k - 50*k*k)) * 1.2 + lp(R.standard_normal(len(k)), 0.08) * 1.5) * np.exp(-k*16), g)
def click(a, g=0.4, f=3000): k = K(0.04); add(a, np.sin(2*np.pi*f*k) * np.exp(-k*200), g)
def beat(a, g=0.9):
    for o, gg in ((0, 1), (0.17, 0.6)): k = K(0.16); add(a + o, np.sin(2*np.pi*48*k) * np.exp(-k*26), g * gg)
def breath(a, d=1.1, g=0.3, f=700): k = K(d); add(a, bp(R.standard_normal(len(k)), f, 2.5) * np.sin(np.pi*k/d)**2, g)
def step(a, g=0.3, grit=False): k = K(0.12); add(a, (lp(R.standard_normal(len(k)), 0.3 if grit else 0.15) * (2.5 if grit else 1.5)) * np.exp(-k*(30 if grit else 45)), g)
def clunk(a, g=0.5): k = K(0.25); add(a, (np.sign(np.sin(2*np.pi*95*k)) * 0.4 + lp(R.standard_normal(len(k)), 0.1)) * np.exp(-k*28), g)
def squeal(a, d, g=0.2, f=2600): k = K(d); f0 = f * (1 + 0.04*np.sin(2*np.pi*7*k) + 0.02*np.sin(2*np.pi*23*k)); add(a, np.sin(2*np.pi*np.cumsum(f0)/SR) * (0.4 + 0.6*np.abs(np.sin(2*np.pi*3.1*k))) * np.minimum(1, k*30) * np.minimum(1, (d - k)*30), g)
def slide(a, d=0.6, g=0.4): k = K(d); add(a, bp(R.standard_normal(len(k)), 420, 3) * np.sin(np.pi*k/d) * 2, g); clunk(a + d, g)
# ---- the train: rumble that follows the real speed, rail joints, tunnel wind ----
TB1 = at('brake', 0.22); TB2 = TB1 + 0.9; TGO = at('back_seat')
spd = np.where(t < TB1, 1.0, np.where(t < TB2, 1 - (t - TB1) / (TB2 - TB1), np.where(t < TGO, 0.0, np.minimum(1, (t - TGO) / 0.6))))
nz = R.standard_normal(n); rum = lp(nz, 0.01) * 6 + bp(nz, 120, 2) * 0.8
out += rum * 0.12 * spd + bp(nz, 900, 1.2) * 0.035 * spd + (nz - lp(nz, 0.3)) * 0.008
pos = np.cumsum(spd) / SR * 9.0; joint = np.diff(np.floor(pos / 13.0), prepend=0) > 0
for i in np.nonzero(joint)[0]: thud(i / SR, 0.35); thud(i / SR + 0.11, 0.28)
squeal(TB1, TB2 - TB1, 0.35, 3100); squeal(TB1 + 0.1, TB2 - TB1 - 0.1, 0.2, 2350); clunk(TB2, 0.9); boom(TB2, 0.7, 44)
quiet = (t > TB2) & (t < TGO); out += bp(nz, 260, 3) * 0.05 * quiet + np.sin(2*np.pi*60*t) * 0.012 * quiet * (t < at('all_dark', 0.1))   # tunnel air, the hum of the lights
tens = env([(0, 1.5), (at('f0_wide'), 1.1), (at('brake'), 1.3), (at('dark_back'), 1.6), (at('seat_dark', 1), 1.9), (at('stand'), 1.2), (at('fog_track'), 1.4), (at('fog_close', 1), 1.8), (at('man_reveal'), 0.9), (at('you_hear', 1), 1.2), (at('map'), 0.8), (at('rules_wide'), 1.1), (at('rules_more', 1), 1.5), (at('touch'), 1.4), (at('outside'), 2.0), (at('claw', 1), 2.2), (at('eyes_open'), 2.4), (at('faces_pan', 1), 1.8), (at('curtain'), 1.4), (at('exit_door'), 1.0), (at('lie2', 1), 1.6), (at('handle'), 1.8), (at('all_dark'), 2.2), (at('let_go'), 2.4), (at('run3', 1), 2.8), (at('nine', 0.6), 2.8), (at('nine', 0.62), 0.0), (at('back_seat'), 0.6), (at('back_wide', 1), 1.2), (at('loop'), 1.4), (D, 1.5)])
out += (np.sin(2*np.pi*46*t) + 0.6*np.sin(2*np.pi*55*t + 0.3*np.sin(0.6*t)) + 0.3*np.sin(2*np.pi*69.3*t) + 0.2*np.sin(2*np.pi*92*t*(1+0.003*np.sin(0.4*t)))) * 0.065 * tens
def pulse(a, b, g=0.5, bpm=120):
    x = a; i = 0
    while x < b: k = K(0.2); add(x, np.sin(2*np.pi*(90*k - 120*k*k)) * np.exp(-k*20), g * (1 if i % 2 == 0 else 0.55)); x += 60 / bpm; i += 1
# ---- the breath on the glass ----
for s in ('f0', 'f0_wide', 'scratch', 'scratch_you', 'shut', 'back_seat', 'back_man', 'loop'):
    x = S[s][0]
    while x < S[s][1]:
        ph = (x * 2.6) % (2 * np.pi)
        if ph < 0.1: breath(x, 1.1, 0.35, 650)
        x += 0.05
breath(0.0, 0.9, 0.5, 600); boom(0.0, 1.0); stab(0.02, 0.4); whoosh(at('f0', 0.15), 0.4, 0.6); thud(0.05, 0.5)
squeal(at('scratch', 0.1), 0.5, 0.08, 3600); squeal(at('scratch', 0.55), 0.35, 0.07, 3300)
beat(at('scratch_you', 0.2), 0.7)
# lights going out, one relay at a time
# each light that dies: a clunk, a drop, and the thing one step closer (same moments as the picture)
for s, f, g in (('dark_back', 0.34, 0.8), ('dark_back', 0.72, 0.9), ('lights_go', 0.0, 1.0), ('lights_go', 0.5, 1.2)):
    click(at(s, f), 0.7, 600); clunk(at(s, f), 0.5); boom(at(s, f), g, 44, 1.0)
stab(at('dark_back', 0.34), 0.45, (208, 220, 311, 330)); stab(at('lights_go', 0.5), 0.6, (196, 208, 311, 330)); beat(at('seat_dark', 0.3), 1.0); beat(at('seat_dark', 0.85), 1.0)
# walking
for s in ('stand', 'feet', 'door1', 'look_back', 'black_car', 'fog_track', 'fog_close', 'man_reveal', 'rules_wide'):
    for f in np.arange(0.1, 1, 0.24): step(at(s, f), 0.28)
slide(at('door1', 0.35), 0.5, 0.4)
for f in (0.1, 0.2, 0.32, 0.45): click(at('black_car', f), 0.6, 600); clunk(at('black_car', f), 0.45)   # the lights of the car behind you, row by row
boom(at('black_car', 0.1), 1.0, 44); boom(at('black_car', 0.45), 1.0, 40); breath(at('black_car', 0.5), 0.8, 0.4, 500); stab(at('black_car', 0.2), 0.45)
for i in range(4): breath(at('fog_track', 0.05 + i * 0.25), 0.6, 0.25, 800)
breath(at('fog_close', 0.2), 0.9, 0.5, 560); beat(at('fog_close', 0.5), 0.9)
boom(at('man_reveal', 0.6), 0.7, 48); [click(at('map') + i * 0.7, 0.14, 1900) for i in range(4)]   # the red lamp on the map
# the writing
boom(at('rules_wide', 0.05), 0.9, 46); stab(at('rules_pan', 0.0), 0.35)
for s in ('rules_pan', 'rules_close', 'rules_more'): squeal(at(s, 0.2), 0.4, 0.05, 3000 + 400 * R.random())
click(at('touch', 0.6), 0.5, 1800); squeal(at('touch_close', 0.1), 0.6, 0.05, 1450);   # a fingertip on clean glass
beat(at('touch_close', 0.3), 0.8)
boom(at('outside', 0.0), 1.5, 38, 2.4); stab(at('outside', 0.0), 0.9, (196, 208, 277, 294)); whoosh(at('outside', 0.02), 0.5, 0.9)
squeal(at('claw', 0.0), at('claw', 0.9) - at('claw'), 0.22, 2900); squeal(at('claw', 0.05), at('claw', 0.85) - at('claw'), 0.1, 4100)
# you look
whoosh(at('eyes_open', 0.42), 0.4, 1.0); boom(at('eyes_open', 0.42), 1.6, 40, 2.4); stab(at('eyes_open', 0.42), 0.9, (196, 208, 277, 294))
for i in range(10): breath(at('faces_wide') + i * 0.25, 0.7, 0.12, 500 + 60 * i)
boom(at('faces_pan', 0.1), 0.8, 44)
k = K(at('exit_door') - at('gap')); add(at('gap'), (np.sin(2*np.pi*196*k) + 0.5*np.sin(2*np.pi*293.7*k)) * np.minimum(1, k*2) * 0.12, 0.8)
beat(at('exit_you', 0.2), 0.8); beat(at('lie1', 0.2), 0.9); boom(at('lie1', 0.1), 1.0, 42); stab(at('lie2', 0.1), 0.5)
clunk(at('handle', 0.7), 1.0); click(at('handle', 0.7), 0.8, 900); boom(at('handle', 0.72), 0.8, 46)
slide(at('doors', 0.1), 0.6, 0.6)
k = K(1.4); add(at('all_dark', 0.0), np.sin(2*np.pi*np.cumsum(420 - 380*k/1.4)/SR) * np.exp(-k*1.5), 0.5); clunk(at('all_dark', 0.05), 1.0); boom(at('all_dark', 0.05), 1.4, 38, 2.2)
# the run: gravel, the crowd turning
for s in ('out_step', 'let_go'): step(at(s, 0.6), 0.6, True)
for i in range(12): breath(at('let_go') + i * 0.12, 0.6, 0.12, 400 + 50 * i)
whoosh(at('let_go', 0.1), 0.6, 0.9); boom(at('let_go', 0.1), 1.0, 44)
pulse(at('run1'), at('nine', 0.6), 0.8, 168)
for s in ('run1', 'run2', 'run3', 'nine'):
    for f in np.arange(0.05, 1, 0.18):
        if s != 'nine' or f < 0.5: step(at(s, f), 0.5, True)
whoosh(at('run2', 0.3), 0.4, 0.6); whoosh(at('run3', 0.4), 0.4, 0.7)
cut = at('nine', 0.6); out[int(cut * SR):int(at('back_seat') * SR)] *= np.linspace(1, 0, int(at('back_seat') * SR) - int(cut * SR)) ** 8
boom(at('back_seat', 0.0), 1.0, 40, 2.0); stab(at('back_seat', 0.02), 0.5, (196, 208, 277, 294))
beat(at('back_man', 0.3), 0.6); boom(at('loop', 0.6), 0.6, 44)
for l in L:
    if l.get('cap') and l['t0'] > 1 and abs(l['t0'] - at('back_seat')) > 0.2: whoosh(l['t0'] - 0.03, 0.28, 0.25)
out *= np.minimum(1, (D - t) / 0.06)
out = np.tanh(out * 0.9); out /= np.max(np.abs(out)) * 1.05
# keep every spoken line on top: no line may have more than CAP of score under it (about 10 dB below the voice after the mix)
CAP = 0.066; g = np.ones(n)
for l in L:
    a, b = int(l['t0'] * SR), int(l['t1'] * SR); r = np.sqrt(np.mean(out[a:b]**2)); g[a:b] = min(1.0, CAP / max(r, 1e-6))
w = int(0.09 * SR); g = np.convolve(np.pad(g, (w, w), mode='edge'), np.ones(w) / w, 'same')[w:-w]; out *= g
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

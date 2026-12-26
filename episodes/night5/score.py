# Night 5 score: our own synth only. A closed mall: a warped little mall tune we wrote, hard plastic footsteps by the hundred,
# an escalator that wakes up, a gate motor, and total silence at the moment you stop moving.
import json, sys, wave, numpy as np
from scipy.signal import lfilter
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR
R = np.random.default_rng(5); L = TL['lines']; S = {}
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
CL = [None] * 12
for i in range(12): k = K(0.09); f = 420 + 90 * i; CL[i] = (np.sin(2*np.pi*f*k) * np.exp(-k*70) + 0.7*np.sin(2*np.pi*f*2.76*k) * np.exp(-k*110) + bp(R.standard_normal(len(k)), 1900, 6) * np.exp(-k*120) * 2) * 0.5   # hollow plastic knock
def clack(a, g=0.3): add(a, CL[R.integers(12)], g)
def crowd(a, b, g0, g1, rate=34):   # a pack of plastic feet from a to b
    x = a
    while x < b: f = (x - a) / (b - a); clack(x, (g0 + (g1 - g0) * f) * (0.5 + R.random())); x += (0.4 + 1.2 * R.random()) / rate
def snap(a, g=0.6):                  # many necks at once
    for i in range(9): clack(a + i * 0.011 + 0.006 * R.random(), g * (1 - i * 0.06))
def bell(f, d=1.1): k = K(d); return (np.sin(2*np.pi*f*k + 0.8*np.sin(2*np.pi*f*2*k)*np.exp(-k*6)) + 0.25*np.sin(2*np.pi*3.01*f*k)*np.exp(-k*5)) * np.exp(-k*2.8) * np.minimum(1, k*200)
# the mall tune: ours, a slow lazy waltz on a worn-out speaker
MEL = [392.0, 493.9, 587.3, 523.3, 440.0, 523.3, 493.9, 392.0, 329.6, 392.0, 440.0, 370.0]
def tune(a, b, g, wob=0.02):
    x = a; i = 0
    while x < b: f = MEL[i % 12] * (1 + wob * np.sin(i * 1.9)); v = lp(bell(f), 0.22) + (lp(bell(f / 2, 1.4), 0.2)[:len(bell(f))] * 0.5 if i % 3 == 0 else 0); add(x, v * min(1, (b - x) / 0.5), g); x += 0.46; i += 1
stopT = at('stop', 0.55); liftT = at('gate_lift')
hum = (np.sin(2*np.pi*60*t) + 0.5*np.sin(2*np.pi*120*t) + 0.2*np.sin(2*np.pi*181*t)) * 0.03
tens = env([(0, 1.3), (at('chase_far'), 1.3), (at('corner_dark'), 0.7), (at('stranger'), 0.8), (at('heads'), 1.2), (at('lace'), 1.7), (at('shoe_eaten', 1), 0.8), (at('gate'), 0.8), (at('shoes'), 1.3), (at('hero_shock'), 1.9), (at('they_come'), 2.0), (stopT, 2.0), (stopT + 0.05, 0.15), (liftT, 0.3), (at('snap_her'), 1.5), (at('pour_low', 1), 1.4), (at('walk_out'), 0.5), (at('outside'), 0.3), (at('dawn'), 0.4), (at('window_close'), 1.2), (D, 1.3)])
out += hum * np.minimum(1, tens) + (np.sin(2*np.pi*49*t) + 0.6*np.sin(2*np.pi*58.3*t + 0.3*np.sin(0.7*t)) + 0.35*np.sin(2*np.pi*73.4*t) + 0.25*np.sin(2*np.pi*98*t*(1+0.002*np.sin(0.3*t)))) * 0.07 * tens
# opening: straight into the chase
boom(0.0, 1.3); stab(0.03, 0.6); crowd(0.0, at('past_side'), 0.42, 0.5, 40); crowd(at('past_side'), at('chase_far'), 0.5, 0.42, 40); crowd(at('chase_far'), at('corner', 0.95), 0.4, 0.1, 30)
def pulse(a, b, g=0.5, bpm=152):
    x = a; i = 0
    while x < b: k = K(0.2); add(x, np.sin(2*np.pi*(95*k - 130*k*k)) * np.exp(-k*20), g * (1 if i % 2 == 0 else 0.55)); x += 60 / bpm; i += 1
pulse(0, at('corner', 0.5), 0.6); boom(at('pack_pass'), 0.8); stab(at('still_hero'), 0.45); breath(at('still_hero', 0.3), 0.7, 0.35); whoosh(at('past_eyes', 0.4), 0.7, 0.7)
clack(at('corner_dark') + 0.02, 0.5); k = K(0.7); add(at('corner_dark'), bp(R.standard_normal(len(k)), 1500, 5) * np.exp(-k*3) * 0.5, 0.6); boom(at('corner_dark', 0.1), 0.7, 44, 2)
tune(at('corner_dark', 0.35), at('esc_on', 0.2), 0.11); breath(at('stranger'), 0.5, 0.2)
k = K(at('badge', 0.75) - at('badge', 0.05)); add(at('badge', 0.05), bp(R.standard_normal(len(k)), 2600, 7) * (0.6 + 0.4*np.sin(2*np.pi*31*k)) * np.minimum(1, k*30) * np.minimum(1, (k[-1] - k)*20), 0.5)   # chalk
clack(at('corner_dark', 0.8), 0.25); snap(at('her_rule', 0.1), 0.25); snap(at('her_rule', 0.45), 0.25)
x = at('walk_wide')
while x < at('look_back'): click(x, 0.25, 700); thud(x, 0.12); x += 0.62
for f in (0.12, 0.3, 0.5): snap(at('heads', f), 0.5)
stab(at('heads', 0.14), 0.5); snap(at('look_back', 0.5), 0.3)
# the escalator wakes up and takes the lace
j = at('esc_on', 0.28); thud(j, 1.1); boom(j, 0.9, 60, 1.2); e1 = at('gate'); k = K(e1 - j); add(j, (np.sin(2*np.pi*72*k) * 0.5 + np.sign(np.sin(2*np.pi*36*k)) * 0.18 + bp(R.standard_normal(len(k)), 420, 5) * 0.5) * np.minimum(1, k * 3) * np.minimum(1, (e1 - j - k) * 2) * 0.35, 0.8)
x = j + 0.2
while x < e1: clack(x, 0.16); x += 0.27
stab(at('lace'), 0.6); whoosh(at('lace', 0.1), 0.25, 0.4); beat_t = at('lace')
while beat_t < at('shoe_eaten'): beat(beat_t, 0.8); beat_t += 60 / 112
breath(at('pull_face', 0.2), 0.7, 0.35); k = K(0.5); add(at('shoe_off', 0.4), bp(R.standard_normal(len(k)), 700, 4) * np.sin(np.pi*k/0.5) * 0.5, 0.5); k = K(0.6); add(at('shoe_eaten', 0.4), bp(R.standard_normal(len(k)), 260, 5) * (0.5 + 0.5*np.sign(np.sin(2*np.pi*17*k))) * 1.6 * np.exp(-k*2), 0.7); thud(at('shoe_eaten', 0.7), 0.8)
# the gate, the shoes, the lie
tune(at('gate'), at('shoes'), 0.09, 0.04); boom(at('gate'), 0.5); stab(at('shoes'), 0.5, (220, 233, 311, 330)); boom(at('shoes'), 0.7)
for i in range(5): clack(at('shoes', 0.1 + i * 0.17), 0.3)
thud(at('shoe_down', 0.6), 0.9); click(at('shoe_down', 0.6), 0.4, 700)
def motor(a, b, g=0.5, f0=58, f1=14): k = K(b - a); add(a, (np.sin(2*np.pi*(f0 + f1*np.minimum(1, k))*k) * 0.5 + bp(R.standard_normal(len(k)), 900, 6) * (0.5 + 0.5*np.sin(2*np.pi*13*k)) * 0.9) * np.minimum(1, k*4) * np.minimum(1, (k[-1] - k) * 4), g)
thud(at('gate_two', 0.12), 0.8); thud(at('gate_two', 0.62), 0.8)
crowd(at('gate_eye'), at('gate_eye', 1), 0.35, 0.5, 40); motor(at('gate_eye', 0.1), at('gate_short', 0.1), 0.45); thud(at('gate_short', 0.42), 1.3); boom(at('gate_short', 0.42), 0.8, 46, 1.2); clack(at('gate_short', 0.42), 0.4)
boom(at('shoes_close'), 0.6, 44); click(at('gate_eye', 0.05), 0.4, 2200); stab(at('her_smile', 0.35), 0.45, (208, 220, 294, 311)); boom(at('her_close'), 0.6); stab(at('hero_shock'), 0.6)
whoosh(at('shove', 0.35), 0.3, 0.9); thud(at('shove', 0.4), 1.1)
for f in (0.15, 0.45, 0.75): thud(at('stumble', f), 0.5); click(at('stumble', f), 0.3, 700)
for f in (0.12, 0.2, 0.3): snap(at('heads_snap', f), 0.75)
boom(at('heads_snap', 0.12), 1.2); stab(at('heads_snap', 0.14), 0.7); crowd(at('they_come'), stopT, 0.35, 0.75, 44); pulse(at('they_come'), stopT, 0.8, 168); boom(at('they_come'), 1.1)
i0, i1 = int(stopT * SR), int(at('inch') * SR); out[i0:i1] *= np.linspace(1, 0, min(2400, i1 - i0)).tolist() + [0.0] * max(0, i1 - i0 - 2400)   # everything stops when you stop
beat(at('stop_face', 0.0), 0.8); beat(at('stop_face', 0.6), 0.8); clack(at('inch', 0.05), 0.3); snap(at('inch', 0.36), 0.8); stab(at('inch', 0.37), 0.35)
x = at('inch', 0.6)
while x < at('gate_lift'): beat(x, 0.8); x += 0.62
breath(at('inch_side', 0.2), 0.8, 0.15)
dropT = at('gate_drop', 0.15); k = K(at('pour') - dropT); add(dropT, (np.sin(2*np.pi*(58 + 14*np.minimum(1, k))*k) * 0.5 + bp(R.standard_normal(len(k)), 900, 6) * (0.5 + 0.5*np.sin(2*np.pi*13*k)) * 0.9) * np.minimum(1, k*4) * np.minimum(1, (k[-1] - k) * 2), 0.5); thud(dropT, 0.6)
x = at('she_runs')
while x < at('snap_her'): thud(x, 0.45); click(x, 0.35, 900); x += 0.21
click(at('gate_drop', 0.3), 0.4, 1200); snap(at('snap_her', 0.3), 1.0); snap(at('snap_her', 0.42), 0.8); boom(at('snap_her', 0.32), 1.2); stab(at('snap_her', 0.32), 0.7)
motor(at('gate_full', 0.02), at('walk_out', 0.2), 0.45, 62, 18); thud(at('walk_out', 0.2), 0.7)
crowd(at('snap_wide', 0.7), at('pour_low', 0.6), 0.4, 0.7, 46); crowd(at('pour_low', 0.6), at('pour_low', 1), 0.6, 0.1, 40); pulse(at('snap_wide', 0.3), at('pour_low', 0.8), 0.6, 160); whoosh(at('pour', 0.5), 0.8, 0.8)
tune(at('walk_out', 0.1), at('outside', 0.9), 0.09, 0.05); x = at('walk_out', 0.1); i = 0
while x < at('dawn'): (click(x, 0.28, 700) if i % 2 else thud(x, 0.18)); x += 0.5; i += 1
k = K(at('window_close') - at('dawn')); add(at('dawn'), (np.sin(2*np.pi*196*k) + 0.6*np.sin(2*np.pi*246.9*k) + 0.5*np.sin(2*np.pi*293.7*k)) * np.minimum(1, k) * np.minimum(1, (k[-1] - k) * 1.5) * 0.09, 0.8)
def chirp(a, g=0.12): k = K(0.3); f = 2100 - 900*k/0.3 + 300*np.sin(2*np.pi*14*k); add(a, np.sin(2*np.pi*np.cumsum(f)/SR) * np.sin(np.pi*k/0.3), g)
chirp(at('dawn', 0.3)); chirp(at('dawn', 0.8), 0.09)
boom(at('window_close'), 1.1); stab(at('window_close'), 0.55, (208, 220, 294, 311)); tune(at('window_close', 0.3), at('loop', 0.2), 0.1, 0.07)
crowd(at('loop', 0.2), D, 0.1, 0.45, 36); whoosh(D - 0.15, 0.7, 0.7)
for l in L:
    if l.get('cap') and l['t0'] > 1 and l['cap'] != 'STOP': whoosh(l['t0'] - 0.03, 0.28, 0.3)
out *= np.minimum(1, (D - t) / 0.06)
out = np.tanh(out * 0.9); out /= np.max(np.abs(out)) * 1.05
# keep every spoken line on top: no line may have more than CAP of score under it (about 10 dB below the voice after the mix)
CAP = 0.082; g = np.ones(n)
for l in L:
    a, b = int(l['t0'] * SR), int(l['t1'] * SR); r = np.sqrt(np.mean(out[a:b]**2)); g[a:b] = min(1.0, CAP / r)
w = int(0.09 * SR); g = np.convolve(np.pad(g, (w, w), mode='edge'), np.ones(w) / w, 'same')[w:-w]; out *= g
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

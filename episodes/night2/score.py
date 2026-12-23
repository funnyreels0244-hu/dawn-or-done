# Night 2 score: our own synth only. Tube-light hum and buzz, clock ticks, generator, steps, stabs, dead silence at the end.
import json, sys, wave, numpy as np
from scipy.signal import lfilter
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR
R = np.random.default_rng(2); L = TL['lines']; S = {}
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    for j, s in enumerate(l['shots']): S[s] = (a + (e - a) * j / m, a + (e - a) * (j + 1) / m)
out = np.zeros(n); lp = lambda x, a: lfilter([a], [1, a - 1], x)
def add(at, sig, g=1.0):
    i = max(0, int(at * SR)); j = min(n, i + len(sig))
    if i < n: out[i:j] += sig[:j - i] * g
K = lambda d: np.arange(int(d * SR)) / SR
def zap(at, g=0.8):  # light stutter: crackle + relay click
    k = K(0.13); add(at, (np.sign(np.sin(2*np.pi*120*k)) * 0.35 + R.standard_normal(len(k)) * 0.5) * np.exp(-k*16), g); add(at, np.sin(2*np.pi*1500*K(0.02)) * np.exp(-K(0.02)*220), g)
def boom(at, g=1.2, f=62, d=1.8): k = K(d); add(at, np.sin(2*np.pi*(f*k - f*0.18*k*k)) * np.exp(-k*2.4), g)
def stab(at, g=0.5):  # dissonant string-like hit
    k = K(1.1); add(at, sum(np.sin(2*np.pi*f*k + 2*np.sin(2*np.pi*f*k)) for f in (311, 330, 466, 494)) * np.exp(-k*3.2) * np.minimum(1, k*60) * 0.25, g)
def step(at, g=0.5): k = K(0.09); add(at, lp(R.standard_normal(len(k)), 0.12) * np.exp(-k*45) * 3, g)
def tick(at, g=0.35): k = K(0.03); add(at, np.sin(2*np.pi*2400*k) * np.exp(-k*190), g)
def riser(a, b, g=0.4): k = K(b-a); add(a, lp(R.standard_normal(len(k)), 0.06) * (k/k[-1])**2.2 * 2.2 + np.sin(2*np.pi*(90*k + 60*k*k/k[-1])) * (k/k[-1])**2 * 0.3, g)
end = S['behind'][0] + (S['behind'][1] - S['behind'][0]) * 0.86
live = (t < end).astype(float)
dead = [S['eyes'], (S['lights_die'][0] + 0.5, S['generator'][0] + 0.9), (S['pour'][0] + 0.2, S['lights_on'][0] + 0.4)]
lit = live.copy()
for a, b in dead: lit[(t >= a) & (t < b)] = 0
outside = ((t > S['outside_wide'][0]) & (t < S['squeeze'][0])).astype(float); lit *= 1 - 0.75 * outside
out += (np.sin(2*np.pi*120*t) + 0.5*np.sin(2*np.pi*240*t) + 0.25*np.sin(2*np.pi*360*t)) * 0.05 * lp(lit, 0.002)      # tubes
prog = np.clip(t / end, 0, 1)
out += (np.sin(2*np.pi*49*t) + 0.6*np.sin(2*np.pi*73.6*t + np.sin(t)) + 0.35*np.sin(2*np.pi*77.8*t)) * (0.10 + 0.16*prog) * live   # low drone, a semitone apart on top
out += lp(R.standard_normal(n), 0.015) * outside * 0.9                                                              # outside air
g0, g1 = S['generator'][0] + (S['generator'][1]-S['generator'][0]) * 0.62, S['pour'][0] + 0.2
gen = ((t >= g0) & (t < g1)) | ((t >= S['lights_on'][0] + 0.45) & (t < end))
out += lp(np.sign(np.sin(2*np.pi*31*t)), 0.03) * 0.16 * lp(gen.astype(float), 0.001) * (1 - 0.6*outside)              # generator
for at in (0.10, 0.5, 0.8): zap(at)
a, b = S['steps']
for i in range(4): x = a + (b-a)*(i+0.82)/4; zap(x, 0.9); step(x + 0.05, 0.9); boom(x + 0.05, 0.6, 70, 0.6)
boom(0.24, 1.3); stab(0.26, 0.55); zap(S['eyes'][0] + 0.12); boom(S['eyes'][0] + 0.12, 0.9)
for s in ('clock3', 'clock6', 'clock_real', 'counter'):
    x = S[s][0]
    while x < S[s][1]: tick(x); x += 0.5
a, b = S['lights_die']; zap(a + (b-a)*0.28, 1.1); zap(a + (b-a)*0.42, 1.1); k = K(0.9); add(a + (b-a)*0.42, np.sin(2*np.pi*(120*k - 55*k*k)) * np.exp(-k*2.5), 0.5)
a = S['generator'][0]
for i in (0.1, 0.8): k = K(0.4); add(a + i, lp(np.sign(np.sin(2*np.pi*(18*k + 40*k*k))), 0.08) * np.exp(-k*3), 0.7)
zap(g0, 1)
a = S['hand'][0]; zap(a + 0.42); step(a + 0.56, 1.8); boom(a + 0.56, 0.7); stab(S['smile'][0], 0.5); boom(S['smile'][0], 0.9)
k = K(1.2); add(S['clock6'][0] + 0.3, sum(np.sin(2*np.pi*f*k) for f in (392, 494, 587)) * np.exp(-k*2) * np.minimum(1, k*20), 0.14)
a = S['window_dark'][0]; boom(a, 0.7); k = K(0.35); add(S['radio'][0] - 0.12, lp(R.standard_normal(len(k)), 0.4) * np.exp(-k*6), 0.5)
boom(S['clock_real'][0], 1.2); stab(S['clock_real'][0], 0.4); zap(S['face_shocked2'][0] + 0.4); zap(S['face_shocked2'][0] + 0.8)
for s, r in (('outside_wide', 0.52), ('walk_out', 0.52)):
    x = S[s][0] + 0.2
    while x < S[s][1]: step(x, 0.45); x += r
a, b = S['beam_b']
for i in range(1, 3): x = a + (b-a)*i/3; step(x, 1.2); step(x + 0.07, 0.9)
for s, g in (('sweep_a', 0.5), ('sweep_b', 0.8), ('sweep_c', 1.1)):   # swing of the beam, then the ones that moved in the dark
    if s in S: x = S[s][0]; k = K(0.18); add(x, lp(R.standard_normal(len(k)), 0.12) * np.sin(np.pi*k/0.18) * 2, 0.8); step(x + 0.16, 1.5 * g); step(x + 0.24, 1.2 * g); boom(x + 0.16, g, 66, 0.7)
stab(S['sweep_c'][0] + 0.16, 0.6)
for s in ('fill', 'fill_close'):
    a, b = S[s]
    for i in range(1, 3): step(a + (b-a)*i/2.99, 1.2)
k = K(S['fill_close'][1] - S['fill'][0]); add(S['fill'][0], lp(R.standard_normal(len(k)), 0.25) * (0.6 + 0.4*np.sin(2*np.pi*9*k)), 0.22)
a, b = S['blink']
for f in (0.28, 0.42, 0.62, 0.78): zap(a + (b-a)*f, 0.9)
boom(a + (b-a)*0.42, 0.7); boom(a + (b-a)*0.78, 1.0); stab(a + (b-a)*0.78, 0.5)
x = S['run'][0]
while x < S['run'][1]: step(x, 1.0); x += 0.2
boom(S['door_block'][0], 1.4); stab(S['door_block'][0], 0.8)
a, b = S['squeeze'][0], S['squeeze_face'][1]; x = a   # heartbeat, close
while x < b:
    for o, g in ((0, 1), (0.16, 0.6)): k = K(0.13); add(x + o, np.sin(2*np.pi*50*k) * np.exp(-k*28), 0.9*g)
    x += 0.62
k = K(b - a); add(a, lp(R.standard_normal(len(k)), 0.1) * np.maximum(0, np.sin(2*np.pi*0.7*k))**2, 0.5)  # breath
for i in (0.25, 0.75): k = K(0.4); add(S['pour'][0] + i, lp(np.sign(np.sin(2*np.pi*(16*k + 45*k*k))), 0.08) * np.exp(-k*3), 0.7)
zap(S['lights_on'][0] + 0.25); zap(S['lights_on'][0] + 0.42, 1)
a, b = S['count']
for i in range(6): k = K(0.12); add(a + (b-a)*i/6.3, np.sin(2*np.pi*(520 + 40*i)*k) * np.exp(-k*30), 0.35)
riser(S['count'][0], S['behind'][0], 0.6); boom(S['behind'][0], 1.7); stab(S['behind'][0], 0.9); zap(S['behind'][0] + 0.45)
for l in L:
    if l.get('cap'): k = K(0.3); add(l['t0'] - 0.22, lp(R.standard_normal(len(k)), 0.09) * np.sin(np.pi*k/0.3), 0.7)
out[int(end * SR):] = 0; zap(end, 1.3); boom(end, 0.8, 50, 0.9)
for i in range(7): x = S['black'][0] + i*0.17; k = K(0.05); add(x, np.sin(2*np.pi*(260 - 14*i)*k) * np.exp(-k*70), 0.4)
out = np.tanh(out * 0.9); out /= np.max(np.abs(out)) * 1.05
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

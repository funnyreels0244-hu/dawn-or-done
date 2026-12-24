# Night 3 score: our own synth only. Wind at height, the horde's groan below, a crane that creaks, a countdown, a rotor at dawn.
import json, sys, wave, numpy as np
from scipy.signal import lfilter
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR
R = np.random.default_rng(3); L = TL['lines']; S = {}
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    for j, s in enumerate(l['shots']): S[s] = (a + (e - a) * j / m, a + (e - a) * (j + 1) / m)
out = np.zeros(n); lp = lambda x, a: lfilter([a], [1, a - 1], x)
def add(at, sig, g=1.0):
    i = max(0, int(at * SR)); j = min(n, i + len(sig))
    if i < n: out[i:j] += sig[:j - i] * g
K = lambda d: np.arange(int(d * SR)) / SR
def env(pairs):  # piecewise level over time from (time, level) points
    xs, ys = zip(*pairs); return np.interp(t, xs, ys)
def boom(at, g=1.2, f=58, d=1.8): k = K(d); add(at, np.sin(2*np.pi*(f*k - f*0.18*k*k)) * np.exp(-k*2.4), g)
def stab(at, g=0.5, fs=(277, 294, 415, 440)): k = K(1.1); add(at, sum(np.sin(2*np.pi*f*k + 2*np.sin(2*np.pi*f*k)) for f in fs) * np.exp(-k*3.2) * np.minimum(1, k*60) * 0.25, g)
def step(at, g=0.5): k = K(0.08); add(at, lp(R.standard_normal(len(k)), 0.14) * np.exp(-k*50) * 3, g)
def thud(at, g=1.0): k = K(0.35); add(at, (np.sin(2*np.pi*(90*k - 60*k*k)) * 1.2 + lp(R.standard_normal(len(k)), 0.1) * 2) * np.exp(-k*14), g)
def whoosh(at, d=0.45, g=0.6): k = K(d); add(at - d * 0.6, lp(R.standard_normal(len(k)), 0.15) * np.sin(np.pi*k/d)**2 * 2.5, g)
def beep(at, f=880, g=0.35): k = K(0.16); add(at, np.sin(2*np.pi*f*k) * np.exp(-k*14) * np.minimum(1, k*400), g)
def creak(at, d=0.9, g=0.35): k = K(d); f = 180 + 70*np.sin(2*np.pi*1.3*k); add(at, np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * lp(np.abs(R.standard_normal(len(k))), 0.02) * np.sin(np.pi*k/d) * 0.6, g)
def riser(a, b, g=0.4): k = K(b-a); add(a, lp(R.standard_normal(len(k)), 0.06) * (k/k[-1])**2.2 * 2.2 + np.sin(2*np.pi*(90*k + 60*k*k/k[-1])) * (k/k[-1])**2 * 0.3, g)
def hiss(at, d=1.2, g=0.5): k = K(d); add(at, (R.standard_normal(len(k)) * 0.6 + (R.random(len(k)) > 0.995) * 3.0) * np.minimum(1, k*30) * np.exp(-k*0.6), g)
blk = lambda s: S[s][0] + (S[s][1] - S[s][0]) * 0.62
# beds
inside = ((t > S['bridge_walk'][0]) & (t < S['bridge_in'][1])) | ((t > S['bridge_end'][0]) & (t < blk('bridge_done')))
dead = ((t >= blk('garage_done')) & (t < S['garage_done'][1])) | ((t >= blk('bridge_done')) & (t < S['bridge_done'][1]))
live = 1 - dead
wind = lp(R.standard_normal(n), 0.012) * (0.7 + 0.3 * np.sin(2*np.pi*0.13*t)) * 1.6
high = env([(0, 1), (S['crane_climb'][0], 1), (S['crane_crawl'][0], 1.8), (S['hook_floor'][0], 1.6), (S['hook_floor'][1], 0.9), (D, 0.9)])
out += wind * high * (1 - 0.7 * inside) * live
g = sum(lp(np.sign(np.sin(2*np.pi*f*t + 3*np.sin(2*np.pi*(0.3 + 0.07*i)*t))), 0.04) for i, f in enumerate((71, 83, 97, 109)))
horde = env([(0, 1), (S['stranger'][0], 0.6), (S['edge'][0], 1), (S['way_bridge'][0], 0.5), (S['ramp'][0], 1.2), (S['bridge_out'][0], 0.4), (S['hill_reveal'][0], 1), (S['crane_up'][0], 0.6), (S['look_down'][0], 1), (S['hook_hands'][0], 1.4), (S['land_hosp'][0], 0.6), (S['dawn'][1], 0.5), (D, 0.8)])
out += lp(g, 0.05) * (0.5 + 0.5*np.abs(np.sin(2*np.pi*0.7*t))) * 0.05 * horde * live * (1 - 0.6 * inside)
dawn = np.clip((t - S['dawn'][0]) / (S['dawn'][1] - S['dawn'][0]), 0, 1)
prog = np.clip(t / S['dawn'][0], 0, 1)
dr = (np.sin(2*np.pi*55*t) + 0.6*np.sin(2*np.pi*82.4*t + np.sin(t)) + 0.35*np.sin(2*np.pi*87.3*t)) * (0.09 + 0.14*prog) * (1 - dawn)
warm = (np.sin(2*np.pi*110*t) + 0.5*np.sin(2*np.pi*138.6*t) + 0.45*np.sin(2*np.pi*164.8*t) + 0.25*np.sin(2*np.pi*220*t)) * 0.08 * dawn
out += (dr + warm) * live
out += np.sin(2*np.pi*120*t) * 0.02 * inside                                                   # bridge strip lights
# rotor from the chopper shot to the end
r0 = S['chopper'][0]; rot = np.clip((t - r0) / 1.5, 0, 1); out += lp(R.standard_normal(n), 0.08) * (0.5 + 0.5*np.sign(np.sin(2*np.pi*13*t))) * rot * 0.9
# hits
boom(0.0, 1.4); stab(0.04, 0.6); creak(0.02, 0.9, 0.55); thud(1.0, 1.2); creak(1.02, 0.7, 0.5)          # the slip, the bent metal, the yank on his boot
x = 0.35
while x < S['hang_pull'][1]:                                                                       # his heart, faster and faster
    thud(x, 0.55); thud(x + 0.16, 0.35); x += 0.62 - 0.2 * min(1, x / 5)
whoosh(S['hang_feet'][0], 0.35, 0.7); riser(S['hang_feet'][0], S['hang_feet'][1], 0.35); thud(S['hang_pull'][0] + 0.45, 1.3); creak(S['hang_pull'][0], 0.6, 0.45)
stab(S['stranger'][0], 0.35); boom(S['pile_up'][0], 0.8)
a, b = S['pile_up'][0], S['pile_stop'][1]; x = a
while x < b: step(x, 0.6); x += 0.17
thud(S['pile_stop'][0] + 0.2, 1.3); stab(S['pile_stop'][0] + 0.2, 0.45)
hiss(S['flare'][0] + 0.28, 2.6, 0.45); boom(S['flare'][0] + 0.28, 0.7, 70, 0.8)
boom(S['hospital'][0], 0.6, 80, 1.0)
x = S['run_roof'][0]
while x < S['run_roof'][1]: step(x, 0.8); x += 0.19
whoosh(S['gap_jump'][0] + 0.1, 0.5, 0.8); thud(S['gap_jump'][1] - 0.05, 1.0)
boom(S['edge'][0], 1.3); stab(S['edge'][0], 0.6)
for s in ('way_crane', 'way_bridge', 'way_garage'): whoosh(S[s][0], 0.35, 0.6); beep(S[s][0] + 0.05, 660, 0.18)
for i in range(3): whoosh(S['pick_a'][0] + i * 0.08, 0.25, 0.3)
pa, pb = S['pick_a'][0], S['pick_b'][1]
for f, hz in ((0.35, 880), (0.57, 880), (0.78, 1320)): beep(pa + (pb - pa) * f, hz, 0.45)
k = K(pb - pa); add(pa, np.sin(2*np.pi*4*k) * lp(R.standard_normal(len(k)), 0.3) * 0.15, 0.6)   # ticking under the count
boom(S['garage_wide'][0], 0.8); stab(S['garage_wide'][0], 0.25, (330, 415, 494, 554))
for s in ('ramp', 'ramp_up'):
    x = S[s][0]
    while x < S[s][1]: step(x, 0.5); step(x + 0.07, 0.4); x += 0.23
stab(S['ramp_up'][0], 0.5); boom(S['garage_done'][0], 1.2); stab(S['garage_done'][0], 0.8); boom(blk('garage_done'), 0.9, 45, 1.0)
boom(S['bridge_out'][0], 0.8); stab(S['bridge_out'][0], 0.25, (330, 415, 494, 554))
x = S['bridge_walk'][0]
while x < S['bridge_in'][1]: step(x, 0.35); x += 0.45
boom(S['hill_reveal'][0] + 0.3, 1.3); stab(S['hill_reveal'][0] + 0.3, 0.55); riser(S['hill_wide'][0], S['bridge_end'][0], 0.4)
boom(S['bridge_end'][0], 1.0); stab(S['bridge_end'][0], 0.5)
a, b = S['bridge_glass']
for i in range(5): thud(a + (b - a) * i / 5, 0.6)
k = K(0.6); add(S['bridge_done'][0], lp(R.standard_normal(len(k)), 0.2) * np.sin(np.pi*k/0.6), 0.7)
stab(S['bridge_done'][0] + 0.3, 0.8); boom(S['bridge_done'][0] + 0.3, 1.2); boom(blk('bridge_done'), 0.9, 45, 1.0)
boom(S['crane_up'][0], 0.9); stab(S['crane_up'][0], 0.25, (330, 415, 494, 554))
for s in ('crane_up', 'crane_climb'):
    x = S[s][0]
    while x < S[s][1]: k = K(0.05); add(x, np.sin(2*np.pi*1700*k) * np.exp(-k*90), 0.25); x += 0.33
creak(S['crane_climb'][0] + 0.3, 1.1, 0.4); creak(S['crane_crawl'][0] + 0.4, 1.2, 0.5); creak(S['look_down'][0] + 0.2, 1.0, 0.5)
riser(S['crane_crawl'][0], S['look_down'][0] + 0.3, 0.45); boom(S['look_down'][0] + 0.3, 1.0); stab(S['look_down'][0] + 0.3, 0.5)
thud(S['hook_grab'][0] + 0.4, 0.8)
a, b = S['hook_ride'][0], S['hook_floor'][1]; k = K(b - a); f = 900 - 500 * k / k[-1]; add(a, np.sin(2*np.pi*np.cumsum(f)/SR) * 0.12 * (0.6 + 0.4*np.sin(2*np.pi*7*k)), 1.0)
a, b = S['hook_floor']
for i in range(3): beep(a + (b - a) * i / 3 + 0.05, 520 - 60 * i, 0.4); thud(a + (b - a) * i / 3 + 0.05, 0.5)
boom(S['hook_hands'][0], 1.2); stab(S['hook_hands'][0], 0.6)
x = S['hands_boots'][0]
while x < S['swing'][0]:
    for o, gg in ((0, 1), (0.16, 0.6)): k = K(0.13); add(x + o, np.sin(2*np.pi*50*k) * np.exp(-k*28), 0.9*gg)
    x += 0.55
whoosh(S['swing'][0] + 0.5, 0.6, 0.8); whoosh(S['letgo'][0] + 0.2, 0.5, 0.9); thud(S['land_hosp'][0] + 0.1, 1.5); boom(S['land_hosp'][0] + 0.1, 0.8)
k = K(2.5); add(S['hosp_face'][0], sum(np.sin(2*np.pi*f*k) for f in (220, 277, 330)) * np.exp(-k*0.9) * np.minimum(1, k*4), 0.08)
x = S['jump_end'][0]
while x < S['loop'][0] + 0.3: step(x, 0.8); x += 0.18
whoosh(S['loop'][1] - 0.1, 0.5, 0.9); boom(S['loop'][1] - 0.05, 0.6)
for l in L:
    if l.get('cap'): whoosh(l['t0'] - 0.05, 0.3, 0.5)
out *= np.minimum(1, (D - t) / 0.08 + 0.0)
out = np.tanh(out * 0.9); out /= np.max(np.abs(out)) * 1.05
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

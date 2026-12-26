# Night 9 score, our own synth only: a buzzing motel room, TV hiss, a bed being dragged, slow heavy steps, a truck at night,
# and a small off-key TV jingle (ours) that comes back when the thing sits down to watch.
import json, sys, wave, numpy as np
from scipy.signal import lfilter, butter, sosfilt
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR; R = np.random.default_rng(9); L = TL['lines']; S = {}
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    w = [0] + (l.get('cuts') or [(j + 1) / m for j in range(m)])
    for j, s in enumerate(l['shots']): S[s] = (a + (e - a) * w[j], a + (e - a) * w[j + 1])
at = lambda s, f=0.0: S[s][0] + (S[s][1] - S[s][0]) * f; out = np.zeros(n); K = lambda d: np.arange(int(d * SR)) / SR; N = lambda k: R.standard_normal(len(k)); lp = lambda x, a: lfilter([a], [1, a - 1], x)
bp = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def add(a, s, g=1.0):
    i = max(0, int(a * SR)); j = min(n, i + len(s))
    if i < j: out[i:j] += s[:j - i] * g
def mask(names, soft=0.05):
    m = np.zeros(n)
    for s in names: m[int(S[s][0] * SR):int(S[s][1] * SR)] = 1
    a = 1 / (soft * SR); return lfilter([a], [1, a - 1], m)
def boom(a, g=1.0, f=50, d=1.6): k = K(d); add(a, np.sin(2 * np.pi * (f * k - f * .15 * k * k)) * np.exp(-k * 2.4), g)
def thud(a, g=0.8, f=78): k = K(0.4); add(a, (np.sin(2 * np.pi * (f * k - 45 * k * k)) * 1.3 + lp(N(k), .07) * 1.6) * np.exp(-k * 13), g)
def scrape(a, b, g=0.35): k = K(b - a); add(a, bp(N(k), 120, 900) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 5.5 * k + 2 * np.sin(7 * k)))) * np.sin(np.pi * k / (b - a)) ** .5 + bp(N(k), 1500, 2600) * .25 * np.abs(np.sin(2 * np.pi * 11 * k)), g)
def creak(a, d=1.0, g=0.3): k = K(d); f = 210 + 160 * (k / d) + 40 * np.sin(2 * np.pi * 3.1 * k); add(a, np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 23 * k) > .2) * np.sin(np.pi * k / d) * .4, g); add(a, bp(N(k), 500, 1600) * np.sin(np.pi * k / d) * .5, g)
def static(a, d, g=0.4): k = K(d); add(a, bp(N(k), 900, 9000) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 31 * k + 3 * np.sin(9 * k)))) * np.minimum(1, (d - k) * 30), g)
def breath(a, d=1.6, g=0.3): k = K(d); add(a, bp(N(k), 180, 700) * np.sin(np.pi * k / d) ** 2 * (1 + .3 * np.sin(2 * np.pi * 17 * k)), g)
def step(a, g=0.7): thud(a, g, 58); k = K(.3); add(a + .1, bp(N(k), 300, 1400) * np.exp(-k * 14), g * .16)
JING = [523.3, 659.3, 784.0, 659.3, 587.3, 698.5, 523.3]
def jingle(a, g=0.12, wob=0.012, sp=0.23):
    for i, f in enumerate(JING): k = K(.55); f1 = f * (1 + wob * np.sin(2 * np.pi * 4.7 * (k + i * .3))); p = 2 * np.pi * np.cumsum(f1) / SR; add(a + i * sp, bp((np.sin(p) + .4 * np.sin(2 * p) + .25 * np.sin(4.02 * p)) * np.exp(-k * 5) * np.minimum(1, k * 200), 350, 3400), g)
room = [s for s in S if s not in ('tub', 'her_door', 'run', 'motel_lit', 'motel_off', 'road', 'cab', 'dash', 'dash_on', 'dash_faces', 'dash_show', 'loop', 'loop_back')]
rm = mask(room); tv = mask([s for s in S if s.startswith('tv_') or s in ('it_eyes', 'dash_show')], .02)
out += rm * (np.sin(2 * np.pi * 60 * t) * .05 + np.sin(2 * np.pi * 120 * t) * .03 + lp(R.standard_normal(n), .02) * .25)                 # the room: a fridge, a bad lamp
hiss = bp(R.standard_normal(n), 2200, 9500); out += hiss * (.030 * rm + .085 * tv) * (.8 + .2 * np.sin(2 * np.pi * 7.3 * t)); out += tv * np.sin(2 * np.pi * 7867 * t) * .006
dark = mask([s for s in room if S[s][0] >= S['wait'][0]] + ['dash_show', 'loop', 'loop_back'], .6); tens = np.interp(t, [0, at('tv_scream'), at('hole'), at('clock_room'), at('tv_wide'), at('tv_plan'), at('it_eyes'), at('wait'), at('sits'), at('run'), at('cab'), at('dash_show'), D], [.8, 1.2, .6, .7, 1.3, 1.6, .9, .8, 1.5, 1.5, .15, 1.6, 1.3])
out += tens * .06 * (np.sin(2 * np.pi * 49 * t) + .7 * np.sin(2 * np.pi * 51.7 * t) + .4 * np.sin(2 * np.pi * 73.4 * t + .6 * np.sin(.9 * t)) + .25 * np.sin(2 * np.pi * 103.8 * t)); out += dark * np.sin(2 * np.pi * 38 * t) * .06
drv = mask(['road', 'cab', 'dash', 'dash_on', 'dash_faces', 'dash_show', 'loop', 'loop_back'], .2); out += drv * (lp(R.standard_normal(n), .015) * 1.1 + np.sin(2 * np.pi * 41 * t + .5 * np.sin(2 * np.pi * .7 * t)) * .10 + np.sin(2 * np.pi * 82 * t) * .04)
night = mask(['her_door', 'run', 'motel_lit', 'motel_off'], .1); out += night * lp(R.standard_normal(n), .01) * .8; cr = np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 27 * t) > .3) * (np.sin(2 * np.pi * .9 * t) > -.2); out += lp(cr, .5) * night * .02
boom(0, 1.1); static(0, .35, .3); jingle(.3, .05); breath(at('you_near'), 1.4, .35); k = K(.5)
static(at('tv_scream', .1), at('frozen') - at('tv_scream', .1), .38)
k = K(at('frozen') - at('tv_scream', .15)); f = 520 + 260 * np.minimum(1, k * 5) + 30 * np.sin(2 * np.pi * 7 * k); p = 2 * np.pi * np.cumsum(f) / SR; add(at('tv_scream', .15), bp((np.sign(np.sin(p)) * .5 + np.sin(1.5 * p) * .4) + N(k) * .3, 700, 2600) * np.minimum(1, k * 20) * np.minimum(1, (k[-1] - k) * 20), .22)   # a scream through a cheap TV speaker
for i in range(3): thud(at('wall_hit', .05) + i * .16, 1.0 - .15 * i, 105)
creak(at('tv_door', .1), 1.6, .2); scrape(at('shove', 0), at('shove', .9), .5); thud(at('shove', .9), .9); boom(at('tv_bed', .1), .6)
for j in range(4): k = K(.05); add(at('clock_room', .05 + j * .25), np.sin(2 * np.pi * 2400 * k) * np.exp(-k * 160), .2)
boom(at('tv_wide', .1), 1.0); scrape(at('window', .1), at('window', .5), .15); thud(at('tv_window', .2), .8, 120); thud(at('tv_window', .3), .6, 120)
k = K(1.0); add(at('tub', .1), bp(N(k), 2500, 7000) * np.exp(-((k - .3) / .18) ** 2), .25); add(at('tv_tub', .35), bp(N(k), 2500, 7000) * np.exp(-((k - .25) / .15) ** 2), .3); breath(at('tub', .4), 1.0, .25)
for j in range(4): static(at('tv_plan', j * .25), .09, .5); boom(at('tv_plan', j * .25), .5)
breath(at('tv_stare'), 1.4, .3); jingle(at('it_eyes', .05), .11); scrape(at('bed_back'), at('bed_back', .95), .42); k = K(.07); add(at('lamp_off', .55), (np.sign(np.sin(2 * np.pi * 1500 * k)) * .5 + N(k) * .5) * np.exp(-k * 95), .5); add(at('lamp_off', .62), np.sin(2 * np.pi * 900 * k) * np.exp(-k * 70), .2)   # the pull chain
for j in range(3): thud(at('clock_308', .1 + j * .3), .9 - .15 * j, 105)
creak(at('door_open', .05), 1.05, .34)
for s, fs in (('bend', (.25, .8)), ('past', (.1, .55, .95))):
    for q in fs: step(at(s, q), .85)
breath(at('bend', .4), 1.5, .5); breath(at('past', .3), 1.4, .55); creak(at('sits', .2), .55, .3); boom(at('sits', .35), .8); jingle(at('sits', .45), .15, .02); jingle(at('back_out', .2), .11, .02)
for j in range(3): k = K(.16); add(at('back_out', .1 + j * .3), bp(N(k), 300, 1800) * np.exp(-k * 26), .22)
a = at('run'); 
while a < at('motel_lit'): thud(a, .55, 100); a += .27
for i in range(7): k = K(.2); add(at('motel_off', .1 + .75 * i / 7.6), (np.sin(2 * np.pi * (900 * k - 1900 * k * k)) * np.exp(-k * 22) + bp(N(k), 60, 300) * np.exp(-k * 20)), .32); thud(at('motel_off', .1 + .75 * i / 7.6), .4, 60)
static(at('dash', .5), at('dash_on', .4) - at('dash', .5), .5); jingle(at('dash_faces', .0), .13, .03); boom(at('dash_show', .25), 1.0); breath(at('dash_show', .3), 1.2, .5); boom(at('loop_back', .0), .8); breath(at('loop_back', .2), .8, .45); static(D - .3, .28, .35)
out *= np.minimum(1, (D - t).clip(0) / .06); out = np.tanh(out * .95); out /= np.max(np.abs(out)) * 1.05
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

# Night 10 score, our own synth only: a flooded pump station (deep pumps, drips, rushing water), a radio that hums before every name,
# a clock that ticks for the forty seconds that are really on screen, silence at zero, and a small warm tune at dawn.
import json, sys, wave, numpy as np
from scipy.signal import lfilter, butter, sosfilt
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR; R = np.random.default_rng(10); L = TL['lines']; S = {}
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    for j, s in enumerate(l['shots']): S[s] = (a + (e - a) * j / m, a + (e - a) * (j + 1) / m)
at = lambda s, f=0.0: S[s][0] + (S[s][1] - S[s][0]) * f; out = np.zeros(n); K = lambda d: np.arange(int(d * SR)) / SR; N = lambda k: R.standard_normal(len(k)); lp = lambda x, a: lfilter([a], [1, a - 1], x)
bp = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x); ZERO = next(l['t0'] for l in L if l['text'] == 'zero.')
def add(a, s, g=1.0):
    i = max(0, int(a * SR)); j = min(n, i + len(s))
    if i < j: out[i:j] += s[:j - i] * g
def mask(names, soft=0.05):
    m = np.zeros(n)
    for s in names: m[int(S[s][0] * SR):int(S[s][1] * SR)] = 1
    a = 1 / (soft * SR); return lfilter([a], [1, a - 1], m)
def boom(a, g=1.0, f=50, d=1.6): k = K(d); add(a, np.sin(2 * np.pi * (f * k - f * .15 * k * k)) * np.exp(-k * 2.4), g)
def thud(a, g=0.8, f=78): k = K(0.4); add(a, (np.sin(2 * np.pi * (f * k - 45 * k * k)) * 1.3 + lp(N(k), .07) * 1.6) * np.exp(-k * 13), g)
def clang(a, g=0.4, f=310): k = K(1.1); add(a, sum(np.sin(2 * np.pi * f * r * k) * np.exp(-k * (4 + 2 * i)) / (1 + i) for i, r in enumerate((1, 1.51, 2.27, 3.4, 4.83))), g)
def splash(a, d=0.9, g=0.5): k = K(d); add(a, bp(N(k), 300, 5200) * np.exp(-((k - .12) / .11) ** 2) + bp(N(k), 500, 2600) * np.exp(-k * 4) * np.minimum(1, k * 12) * .7, g)
def rush(a, b, g=0.4, lo=140, hi=1500): k = K(b - a); add(a, bp(N(k), lo, hi) * np.sin(np.pi * k / (b - a)) ** .6 * (.8 + .2 * np.sin(2 * np.pi * 3.7 * k)), g)
def drip(a, g=0.25, f=900): k = K(.12); add(a, np.sin(2 * np.pi * (f * k + 2600 * k * k)) * np.exp(-k * 38), g)
def hum(a, d, g=0.3): k = K(d); add(a, (np.sin(2 * np.pi * 100 * k) + .6 * np.sign(np.sin(2 * np.pi * 50 * k)) * .4 + bp(N(k), 900, 3600) * .5 * (.6 + .4 * np.sin(2 * np.pi * 23 * k))) * np.minimum(1, k * 30) * np.minimum(1, (d - k) * 20), g)
def tick(a, g=0.22, f=2100): k = K(.05); add(a, np.sin(2 * np.pi * f * k) * np.exp(-k * 150) + bp(N(k), 2000, 6000) * np.exp(-k * 190) * .5, g)
def creak(a, d=1.0, g=0.3): k = K(d); f = 160 + 120 * (k / d) + 30 * np.sin(2 * np.pi * 3.1 * k); add(a, bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 19 * k) > .1), 150, 1600) * np.sin(np.pi * k / d), g)
def bell(a, f, g=0.1, d=1.8): k = K(d); add(a, (np.sin(2 * np.pi * f * k) + .35 * np.sin(2 * np.pi * 2 * f * k) * np.exp(-k * 3)) * np.exp(-k * 2.3) * np.minimum(1, k * 60), g)
day = ['walk', 'danny_up', 'car', 'danny_face', 'you_mic']; wet = [s for s in S if s not in day + ['page', 'page_names', 'loop']]; W = mask(wet, .1); DY = mask(day, .3); BK = mask(['page', 'page_names', 'loop'], .3); BO = mask([s for s in S if S['old_wide'][0] <= S[s][0] < S['walk'][0]], .15)
still = mask(['stops'], .02); W *= 1 - .92 * still
out += W * (np.sin(2 * np.pi * 46 * t) * (.05 + .05 * np.sin(2 * np.pi * 1.1 * t).clip(0)) + lp(R.standard_normal(n), .012) * .55); out += W * (1 - .5 * BO) * bp(R.standard_normal(n), 200, 1300) * .045     # the pumps, and water everywhere
lev = np.interp(t, [0, at('pull'), at('glove'), at('stairs'), at('radio_run'), at('doors'), at('d2_bolt'), at('old_wide'), at('knees'), at('sit'), ZERO, at('stops'), D], [1.3, 1.4, .25, .9, .9, 1.0, 1.7, .5, 1.3, 1.8, 2.0, 0, 0]); out += lev * bp(R.standard_normal(n), 120, 900) * .055
tens = np.interp(t, [0, at('glove'), at('radio_says'), at('turn_head'), at('doors'), at('d1_turn'), at('old_wide'), at('old_close'), at('old_tired'), at('knees'), ZERO, ZERO + .5, at('walk'), at('page'), D], [1.2, .5, .9, 1.0, 1.3, 1.6, .8, .5, .45, 1.5, 2.0, .15, 0, .7, 1.4])
out += tens * .06 * (np.sin(2 * np.pi * 55 * t) + .7 * np.sin(2 * np.pi * 58.3 * t) + .4 * np.sin(2 * np.pi * 82.4 * t + .6 * np.sin(.9 * t)) + .25 * np.sin(2 * np.pi * 116.5 * t))
boom(0, 1.1); splash(0, 1.0, .6); splash(at('drag', .45), .8, .5); rush(0, at('pull', .8), .4); splash(at('slip', .4), .9, .6); splash(at('pull', .1), 1.0, .8); boom(at('pull', .5), .9, 42); 
for i in range(5): drip(at('glove', .15 + i * .19), .22, 700 + 130 * i)
rush(at('pull', .3), at('glove', .2), .25, 80, 500); hum(at('radio_says') - .18, .5, .35); boom(at('her_face', .15), .7); splash(at('stairs', .1), .9, .45); thud(at('stairs', .5), .8, 60); thud(at('stairs', .8), .7, 60)
q = ZERO - 40; i = 0
while i < 40:                                                          # one tick a second, two in the last ten
    tick(q + i, .15 + .13 * (i / 40), 2100 if i < 30 else 2500)
    if i >= 30: tick(q + i + .5, .2, 1800); thud(q + i, .35 + .03 * (i - 30), 62)
    i += 1
k = K(.25); add(at('plug', .34), bp(N(k), 1500, 9000) * np.exp(-k * 16) + np.sign(np.sin(2 * np.pi * 120 * k)) * np.exp(-k * 12) * .3, .5); thud(at('plug', .34), .7, 110); hum(at('still_on', .02), 1.0, .32); hum(at('radio_run') - .16, .4, .34)
a = at('wire')
while a < at('doors'): thud(a, .42, 90); splash(a + .02, .3, .14); a += .29
for j in range(3): clang(at('doors', .02 + j * .31), .22, 240 + 60 * j)
creak(at('loop', .25), 1.0, .4); creak(at('d1', .0), .7, .22); rush(at('d1_turn'), at('d1_turn', .8), .5); splash(at('d1_turn', .3), .8, .4); clang(at('d2', .05), .2, 200); creak(at('d2', .35), .9, .3); boom(at('d2_glass', .2), .8, 38); creak(at('d2_glass', .3), 1.0, .34)
clang(at('d2_bolt', .12), .5, 620); rush(at('d2_bolt', .14), at('d3', .2), .6, 700, 6500); creak(at('d3', .1), .7, .22); thud(at('yell', .15), .6, 120)
k = K(.7); add(at('ink', .2), bp(N(k), 1800, 5200) * (np.sin(2 * np.pi * 5 * k).clip(0)) * np.sin(np.pi * k / .7), .2); boom(at('old_close', .1), .5)
for i, f in enumerate((220, 261.6, 329.6, 293.7)): bell(at('old_tired', .1 + i * .45), f, .09)
for i in range(8):                                                     # his pen, tick after tick
    k = K(.09); add(at('ticks', .04 + i * .1), bp(N(k), 1500, 4800) * np.sin(np.pi * k / .09), .16)
splash(at('knees', .05), .8, .5); k = K(.35); add(at('cross', .28), bp(N(k), 1200, 4200) * np.sin(np.pi * k / .35), .55); boom(at('cross', .3), .7); splash(at('sit', .1), .8, .45); rush(at('sit', .3), ZERO, .7, 100, 1100); boom(ZERO, 1.2, 40, .5)
drip(at('stops', .25), .3, 800); drip(at('stops', .7), .3, 950); rush(at('stops2', .05), at('stops2', .95), .3, 100, 700)
for i, (f, d) in enumerate(((261.6, 0), (329.6, .35), (392, .7), (523.3, 1.05), (440, 1.9), (392, 2.4), (329.6, 2.9), (392, 3.5), (523.3, 4.1), (587.3, 4.7), (523.3, 5.3))): bell(at('hat', .25) + d, f, .12, 2.2)
out += DY * (lp(R.standard_normal(n), .01) * .5 + np.sin(2 * np.pi * 130.8 * t) * .02 + np.sin(2 * np.pi * 196 * t) * .016); 
for j in range(6): k = K(.13); add(at('walk', .2) + j * .55, np.sin(2 * np.pi * (3100 * k + 5200 * np.sin(2 * np.pi * 9 * k) * .02)) * np.sin(np.pi * k / .13), .05)
splash(at('danny_up', .25), .5, .35); hum(at('car', .3), at('page') - at('car', .3), .1); tick(at('car', .28), .4, 1300)
k = K(2.4); add(at('page', .05), bp(N(k), 1800, 5200) * (np.sin(2 * np.pi * 6 * k).clip(0)) * np.minimum(1, (2.4 - k) * 5), .17); boom(at('page_names', .55), .8); boom(at('loop', .2), .7, 44); rush(at('loop', .3), D, .55, 100, 1200)
out *= np.minimum(1, (D - t).clip(0) / .05); out = np.tanh(out * .95); out /= np.max(np.abs(out)) * 1.05
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

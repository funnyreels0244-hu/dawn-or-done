# Night 4 score: our own synth only. A quiet night: water against the hull, an engine that dies, a heartbeat,
# your own alarm (a made-up four-note tune), splashes, the alarm again far away, an engine start, dawn.
import json, sys, wave, numpy as np
from scipy.signal import lfilter
TL = json.load(open(sys.argv[1])); OUT = sys.argv[2]; SR = 48000; D = TL['duration']; n = int(SR * D); t = np.arange(n) / SR
R = np.random.default_rng(4); L = TL['lines']; S = {}
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    for j, s in enumerate(l['shots']): S[s] = (a + (e - a) * j / m, a + (e - a) * (j + 1) / m)
at = lambda s, f=0.0: S[s][0] + (S[s][1] - S[s][0]) * f
import re   # the moment a word is said: the same sums as wordT() in scene.js, so sound, picture and voice meet
cost = lambda w: len(re.sub(r'[^a-z0-9]', '', w)) + 1.6 + (5 if w[-1] in '.!?' else 2.5 if w[-1] == ',' else 0)
def said(i, word):
    l = L[i]; ws = l['text'].split(); tot = sum(map(cost, ws)) - 5; acc = 0
    for w in ws:
        if re.sub(r"[^a-z']", '', w) == word: return l['t0'] + acc / tot * l['dur']
        acc += cost(w)
    raise SystemExit('no word ' + word)
SNOOZE = said(16, 'snooze') - 0.08; SLIP = said(12, 'slips'); THROWN = said(19, 'throw')
out = np.zeros(n); lp = lambda x, a: lfilter([a], [1, a - 1], x)
def bp(x, f, q=8):  # simple resonant band-pass (two-pole)
    w = 2 * np.pi * f / SR; r = 1 - w / q; return lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def add(at0, sig, g=1.0):
    i = max(0, int(at0 * SR)); j = min(n, i + len(sig))
    if i < n: out[i:j] += sig[:j - i] * g
K = lambda d: np.arange(int(d * SR)) / SR
def env(pairs): xs, ys = zip(*pairs); return np.interp(t, xs, ys)
def boom(a, g=1.0, f=52, d=1.8): k = K(d); add(a, np.sin(2*np.pi*(f*k - f*0.16*k*k)) * np.exp(-k*2.2), g)
def stab(a, g=0.4, fs=(233, 247, 349, 370)): k = K(1.3); add(a, sum(np.sin(2*np.pi*f*k + 1.5*np.sin(2*np.pi*f*0.5*k)) for f in fs) * np.exp(-k*2.6) * np.minimum(1, k*50) * 0.25, g)
def whoosh(a, d=0.45, g=0.5): k = K(d); add(a - d * 0.6, lp(R.standard_normal(len(k)), 0.12) * np.sin(np.pi*k/d)**2 * 2.2, g)
def splash(a, g=0.5, d=0.5): k = K(d); add(a, (lp(R.standard_normal(len(k)), 0.35) * np.exp(-k*9) + lp(R.standard_normal(len(k)), 0.08) * np.exp(-k*4) * 1.5), g)
def thud(a, g=0.8): k = K(0.3); add(a, (np.sin(2*np.pi*(80*k - 50*k*k)) * 1.2 + lp(R.standard_normal(len(k)), 0.08) * 1.5) * np.exp(-k*16), g)
def tap(a, g=0.6): k = K(0.25); add(a, (bp(R.standard_normal(len(k)) * np.exp(-k*90), 2400, 30) * 6 + np.sin(2*np.pi*1650*k) * np.exp(-k*40) * 0.4), g)
def click(a, g=0.4): k = K(0.04); add(a, np.sin(2*np.pi*3000*k) * np.exp(-k*200), g)
def beat(a, g=0.9):
    for o, gg in ((0, 1), (0.17, 0.6)): k = K(0.16); add(a + o, np.sin(2*np.pi*48*k) * np.exp(-k*26), g * gg)
def breath(a, d=1.4, g=0.25): k = K(d); add(a, bp(R.standard_normal(len(k)), 900, 3) * np.sin(np.pi*k/d)**2, g)
def chirp(a, g=0.15): k = K(0.35); f = 1900 - 900*k/0.35 + 300*np.sin(2*np.pi*14*k); add(a, np.sin(2*np.pi*np.cumsum(f)/SR) * np.sin(np.pi*k/0.35), g)
# the alarm: our own four-note tune on a soft bell voice, repeating
NOTES = [659.3, 784.0, 1046.5, 784.0]
def alarm(a, b, g=0.5, far=False):
    x = a; i = 0
    while x < b:
        k = K(0.22); f = NOTES[i % 4]; v = (np.sin(2*np.pi*f*k) + 0.35*np.sin(2*np.pi*2*f*k) + 0.12*np.sin(2*np.pi*3.01*f*k)) * np.exp(-k*9) * np.minimum(1, k*300)
        if far: v = lp(v, 0.06) * 1.6
        add(x, v, g); x += 0.19; i += 1
        if i % 8 == 0: x += 0.25
# beds
dies = said(6, 'cuts'); roar = said(22, 'engine') - 0.1
water = bp(R.standard_normal(n), 380, 2) * 0.35 + lp(R.standard_normal(n), 0.01) * 1.2
lap = 0.6 + 0.4 * np.sin(2*np.pi*0.45*t + np.sin(2*np.pi*0.13*t) * 2)
calm = env([(0, 1), (at('swarm_wide'), 1), (at('swim_rush'), 1.6), (SNOOZE, 1.6), ((SNOOZE + 0.08), 0.35), (at('hull_hands'), 0.6), (D, 0.8)])
out += water * lap * 0.55 * calm
eng = np.where((t < dies) | (t > roar), 1.0, 0.0); eng = lfilter([0.0005], [1, -0.9995], eng)   # smooth on/off
wind_down = np.clip((t - dies + 0.35) / 0.6, 0, 1); f0 = np.where(t < dies + 1, 46 - 18 * wind_down * (t < dies + 1), 46); f0 = np.where(t > roar, 46 + 10 * np.clip((t - roar) / 1.2, 0, 1), f0)
ph = 2*np.pi*np.cumsum(f0)/SR; chug = 0.6 + 0.4 * np.abs(np.sin(ph / 6))
engine = (np.sin(ph) + 0.5*np.sin(2*ph) + 0.3*np.sign(np.sin(3*ph)) * 0.3) * chug * 0.22 + lp(R.standard_normal(n), 0.05) * 0.25 * chug
out += engine * eng * env([(0, 1), (at('notice'), 0.7), (D, 0.8)])
dawn = np.clip((t - at('dawn_dock')) / 1.2, 0, 1) * (t < at('loop'))
dark = (1 - dawn) * (t < at('loop')) + (t >= at('loop'))
tens = env([(0, 0.6), (at('scrape'), 0.6), (at('engine_dies'), 1), (at('tap_glass'), 1.3), (at('alarm_screen'), 1.6), (at('under_bench'), 1.9), ((SNOOZE + 0.08), 0.9), (at('wait_faces'), 1.5), (at('ring_rings'), 1.9), (at('ferry_run'), 1.0), (D, 0.8)])
drone = (np.sin(2*np.pi*55*t) + 0.6*np.sin(2*np.pi*65.4*t + 0.3*np.sin(0.7*t)) + 0.4*np.sin(2*np.pi*82.4*t) + 0.25*np.sin(2*np.pi*110*t*(1 + 0.002*np.sin(0.3*t)))) * 0.07 * tens * dark
warm = (np.sin(2*np.pi*130.8*t) + 0.6*np.sin(2*np.pi*164.8*t) + 0.5*np.sin(2*np.pi*196*t) + 0.3*np.sin(2*np.pi*261.6*t)) * 0.07 * dawn
out += drone + warm
# hits
boom(0.0, 1.3); stab(0.04, 0.5); splash(0.1, 0.7); splash(0.45, 0.5); boom(at('open_water'), 0.8)
ring_at = at('under_bench', 0.45); x = ring_at - 40                                   # the clock on screen ticks out loud, one tick a second, louder near zero
while x < ring_at - 0.2:
    if x > 0: left = ring_at - x; click(x, 0.3 if left > 10 else 0.75); tap(x, 0.05 if left > 10 else 0.16)
    x += 1.0
breath(at('hero_hush'), 0.6, 0.35); splash(at('ferry_wide', 0.2), 0.4)
boom(at('eyes_up'), 0.7); k = K(1.2); add(at('eyes_up'), sum(np.sin(2*np.pi*f*k) * (np.sin(2*np.pi*9*k + f) > 0.6) * np.exp(-k*2) for f in (300, 410, 520)) * 0.08, 1)
breath(at('hero_hush', 0.15), 0.8, 0.45); stab(at('ear_turn', 0.3), 0.45); whoosh(at('ear_turn', 0.38), 0.25, 0.4)
for l in L:
    if l.get('cap'): whoosh(l['t0'] - 0.03, 0.28, 0.32)
breath(at('deckhand', 0.3), 1.2, 0.3)
# their ears snap open: a wet, leathery flap, always just before the head turns
def flap(a, g=0.5): k = K(0.16); add(a, (lp(R.standard_normal(len(k)), 0.3) * (0.4 + 0.6*np.abs(np.sin(2*np.pi*34*k))) * np.exp(-k*17) * 1.8 + np.sin(2*np.pi*(150*k - 260*k*k)) * np.exp(-k*30) * 0.5), g)
flap(at('eyes_up', 0.32), 0.6); flap(at('eyes_up', 0.42), 0.5); flap(at('ear_turn', 0.05), 0.75); flap(at('ear_turn', 0.14), 0.75)
for q in (0.03, 0.06, 0.09, 0.12, 0.16): flap(at('heads_turn', q), 0.6)
for q in (0.4, 0.44, 0.47, 0.51): flap(at('ring_rings', q), 0.45)
# scrape along the hull, then the engine dies
a, b = S['scrape']; k = K(b - a); add(a, (bp(R.standard_normal(len(k)), 700, 12) + bp(R.standard_normal(len(k)), 1300, 12) * (0.5 + 0.5*np.sin(2*np.pi*3*k))) * np.sin(np.pi*k/(b-a)) * 2.5, 0.7); thud(at('scrape', 0.35), 0.9); boom(at('scrape', 0.35), 0.5, 60, 0.8)
click(dies + 0.05, 0.6); click(dies + 0.18, 0.45); click(dies + 0.31, 0.35); boom(dies, 0.8, 40, 2.2)
# creaks in the silence
for s0 in ('drift_wide', 'water_close', 'hold_hand', 'cabin_still', 'wait_faces'):
    k = K(0.9); f = 140 + 40*np.sin(2*np.pi*1.1*k); add(at(s0, 0.3), np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * lp(np.abs(R.standard_normal(len(k))), 0.02) * np.sin(np.pi*k/0.9) * 0.35, 0.5)
k = K(0.7); add(at('tap_glass', 0.05), bp(R.standard_normal(len(k)), 1500 , 26) * (0.5 + 0.5*np.sin(2*np.pi*23*k)) * np.sin(np.pi*k/0.7) * 1.2, 0.35)   # wet hands sliding up the glass
tap(said(8, 'once'), 0.95); tap(said(8, 'twice'), 1.05); stab(at('tap_face'), 0.35)
# heartbeat from the taps to the snooze, faster as it gets worse
x = at('tap_glass');
while x < SNOOZE:
    beat(x, 0.8); bpm = 72 + 50 * np.clip((x - at('tap_glass')) / (at('under_bench') - at('tap_glass')), 0, 1); x += 60 / bpm
x = at('hull_hands')
while x < at('throw'): beat(x, 0.6); x += 60 / 80
k = K(S['shaker'][1] - S['shaker'][0]); add(S['shaker'][0], bp(R.standard_normal(len(k)), 600, 4) * (0.5 + 0.5*np.sin(2*np.pi*11*k)) * 0.25, 0.5)
# the phone: a soft screen tick, the fumble, the fall
click(at('phone_check', 0.1), 0.3); stab(at('alarm_screen'), 0.55); boom(at('alarm_screen'), 0.6, 48, 1.5)
whoosh(SLIP + 0.1, 0.3, 0.4); thud(S['slide'][0] - 0.02, 0.6); click(S['slide'][0] - 0.01, 0.5)
a, b = S['slide']; k = K(b - a); add(a, bp(R.standard_normal(len(k)), 2200, 6) * np.exp(-k*1.5) * 0.6, 0.6)
# THE ALARM, loud, from the screen lighting up until you hit snooze
alarm(at('under_bench', 0.45), SNOOZE, 0.55)
boom(at('heads_turn', 0.12), 1.1); stab(at('heads_turn', 0.12), 0.6)
x = at('swarm_wide')
while x < at('dive_bench'): splash(x, 0.25 + 0.35 * R.random(), 0.4); x += 0.08 + 0.12 * R.random()
whoosh(at('dive_bench', 0.1), 0.35, 0.5); thud(at('dive_bench', 0.5), 0.6)
click(SNOOZE, 0.8)
x = at('hull_hands')
while x < at('cabin_still', 1): thud(x, 0.25 + 0.2 * R.random()); x += 0.35 + 0.4 * R.random()
breath(at('cabin_still', 0.2), 1.3, 0.3); breath(at('deckhand_plan', 0.1), 1.0, 0.25)
# the ring: rope creak, the throw, a soft landing far away
k = K(0.6); add(at('ring_wall', 0.6), bp(R.standard_normal(len(k)), 500, 5) * np.sin(np.pi*k/0.6) * 0.5, 0.5)
whoosh(THROWN, 0.5, 0.8); splash(at('ring_lands', 0.28), 0.18, 0.4)
x = at('wait_faces')
while x < at('ring_rings'): beat(x, 0.7); x += 60 / 96
alarm(at('ring_rings', 0.05), at('heads_away', 0.9), 0.35, far=True); stab(at('ring_rings', 0.1), 0.45)
x = at('heads_away')
while x < at('chase_ring', 1): splash(x, 0.15 + 0.2 * R.random(), 0.4); x += 0.1 + 0.15 * R.random()
k = K(0.9); add(roar - 0.6, np.sign(np.sin(2*np.pi*np.cumsum(30 + 30*k)/SR)) * lp(R.standard_normal(len(k)), 0.1) * 0.6, 0.7); boom(roar, 1.0, 55, 1.2); stab(roar, 0.4, (262, 330, 392, 523))
k = K(S['ferry_run'][1] - S['ferry_run'][0]); add(S['ferry_run'][0], lp(R.standard_normal(len(k)), 0.2) * 0.6, 0.6)
for i, c in enumerate((0.2, 0.55, 0.8)): chirp(at('dawn_dock', c), 0.12)
chirp(at('barefoot', 0.4), 0.1); chirp(at('ring_far', 0.6), 0.08)
alarm(at('ring_far', 0.1), at('ring_heads', 1), 0.16, far=True)
boom(at('loop'), 0.6); whoosh(S['loop'][1] - 0.1, 0.5, 0.7); boom(S['loop'][1] - 0.05, 0.6); splash(S['loop'][1] - 0.25, 0.4)
out *= np.minimum(1, (D - t) / 0.08)
out = np.tanh(out * 0.9); out /= np.max(np.abs(out)) * 1.05
with wave.open(OUT, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

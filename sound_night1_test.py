# Own synth sound bed for the Night 1 test: wind, drone, heartbeat, ice cracks, hits on cuts.
import numpy as np, wave, sys
SR, DUR = 48000, 10.0
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(7)

def lowpass(x, a):  # one-pole
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y

wind = lowpass(rng.standard_normal(n), 0.02) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t)) * 0.9
drone = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t)) * (0.15 + 0.25 * t / DUR)
out = wind + drone

def add(at, sig):
    i = int(at * SR); j = min(n, i + len(sig)); out[i:j] += sig[: j - i]

# heartbeat speeding up
bt, step = 0.4, 0.9
while bt < DUR:
    for off, amp in ((0, 1.0), (0.18, 0.6)):
        k = np.arange(int(0.12 * SR)) / SR
        add(bt + off, amp * 0.8 * np.sin(2 * np.pi * 48 * k) * np.exp(-k * 30))
    bt += step; step = max(0.45, step * 0.93)
# ice cracks: sharp noise bursts with high ring
for at in (0.25, 0.9, 1.7, 3.1, 6.2, 7.6, 8.4):
    k = np.arange(int(0.35 * SR)) / SR
    add(at, (rng.standard_normal(len(k)) * np.exp(-k * 25) + 0.4 * np.sin(2 * np.pi * 2200 * k) * np.exp(-k * 12)) * 0.7)
# whoosh into each cut + boom at the reveal
for at in (2.5, 5.0, 7.5):
    k = np.arange(int(0.4 * SR)) / SR
    add(at - 0.35, lowpass(rng.standard_normal(len(k)), 0.08) * np.sin(np.pi * k / 0.4) * 1.2)
k = np.arange(int(1.8 * SR)) / SR
add(7.5, np.sin(2 * np.pi * (60 - 25 * k) * k) * np.exp(-k * 2.2) * 1.4)

out /= np.max(np.abs(out)) * 1.05
pcm = (out * 32767).astype(np.int16)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok')

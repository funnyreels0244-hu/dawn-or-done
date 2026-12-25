# Builds the voice track for an episode from script.json and writes timeline.json with exact line timings.
# Voices are our own blends of Kokoro (Apache-2.0) style vectors. Never a clone of a real person.
import json, sys, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ep = sys.argv[1]                      # e.g. episodes/night1
MODEL = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/zombie/voice'
k = Kokoro(f'{MODEL}/kokoro.onnx', f'{MODEL}/voices.bin')
V = {
    'nar': (0.55 * k.get_voice_style('am_onyx') + 0.45 * k.get_voice_style('am_michael'), 1.12),
    'caller': (0.6 * k.get_voice_style('bm_george') + 0.4 * k.get_voice_style('bm_lewis'), 1.0),
    'guest': (0.6 * k.get_voice_style('am_fenrir') + 0.4 * k.get_voice_style('am_puck'), 1.06),   # one guest per night (Night 3: the stranger)
}
FX = {'caller': 'highpass=f=350,lowpass=f=3200,acrusher=bits=10:mix=0.25,volume=1.4',   # radio
      'guest': 'highpass=f=160,aecho=0.8:0.6:90|170:0.22|0.12,volume=1.25'}              # shouting across rooftops
GAP = {'same': 0.18, 'switch': 0.32}   # never more than 0.6 s of silence
script = json.load(open(f'{ep}/script.json'))
# A night can bring its own guest voice (and its own effects) in script.json:
# "voices": {"guest": {"mix": [["af_nicole", 0.6], ["af_sky", 0.4]], "speed": 1.0, "fx": "..."}}  Blends only, never a clone.
for who, v in script.get('voices', {}).items():
    if 'mix' in v: V[who] = (sum(w * k.get_voice_style(n) for n, w in v['mix']), v.get('speed', 1.0))
    if 'fx' in v: FX[who] = v['fx']
SR = 24000
pieces, t, prev = [], 0.05, None
for ln in script['lines']:
    style, speed = V[ln['who']]; speed -= ln.get('slow', 0)   # "slow": 0.12 = say this line slower when listen.py misheard it
    takes = [k.create(ln['text'], voice=style, speed=speed + d, lang='en-us')[0] for d in (0.0, 0.04)]
    # pick the take with the least leading/trailing silence (tighter = punchier)
    def trim(a):
        idx = np.where(np.abs(a) > 0.01)[0]
        return a[max(0, idx[0] - 240): idx[-1] + 480] if len(idx) else a
    s = min((trim(x) for x in takes), key=len)
    if prev is not None:
        t += GAP['same'] if prev == ln['who'] else GAP['switch']
    ln['t0'] = round(t, 3); ln['dur'] = round(len(s) / SR, 3); ln['t1'] = round(t + len(s) / SR, 3)
    pieces.append((ln['who'], t, s)); t += len(s) / SR + min(0.4, ln.get('hold', 0)); prev = ln['who']   # "hold": 0.3 = stay on the last picture a bit longer
total = t + 0.35
whos = sorted({w for w, _, _ in pieces}, key=lambda w: w != 'nar'); files = []
for who in whos:
    buf = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for w, at, s in pieces:
        if w == who:
            i = int(at * SR); buf[i:i + len(s)] += s
    sf.write(f'{ep}/vo_{who}.wav', buf[: int(total * SR)], SR); f = f'{ep}/vo_{who}.wav'
    if who in FX:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-af', FX[who], f'{ep}/vo_{who}_fx.wav'], check=True); f = f'{ep}/vo_{who}_fx.wav'
    files.append(f)
args = sum((['-i', f] for f in files), [])
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args, '-filter_complex', f'amix=inputs={len(files)}:normalize=0', f'{ep}/vo.wav'], check=True)
script['duration'] = round(total, 3)
json.dump(script, open(f'{ep}/timeline.json', 'w'), indent=1)
for ln in script['lines']: print(f"{ln['t0']:6.2f}-{ln['t1']:6.2f} {ln['who']:6s} {ln['text']}")
print('total', round(total, 2))

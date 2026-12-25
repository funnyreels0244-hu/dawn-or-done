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
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import feel; feel.apply(os.environ.get('NIGHT') or os.path.basename(ep.rstrip('/')), script['lines'])   # how each line is acted
# A night can bring its own guest voice (and its own effects) in script.json:
# "voices": {"guest": {"mix": [["af_nicole", 0.6], ["af_sky", 0.4]], "speed": 1.0, "fx": "..."}}  Blends only, never a clone.
for who, v in script.get('voices', {}).items():
    if 'mix' in v: V[who] = (sum(w * k.get_voice_style(n) for n, w in v['mix']), v.get('speed', 1.0))
    if 'fx' in v: FX[who] = v['fx']
SR = 24000
# ---------- acting: "feel" on a line in script.json. The line is said again by the same narrator in another state and fitted to the SAME length,
# so timings, captions and pictures never move. tense = tight and quick; panic = high, shaky, out of breath; whisper = close and airy; dread = low and slow.
HOT = 0.62 * k.get_voice_style('am_fenrir') + 0.38 * k.get_voice_style('am_puck')
FEEL = {'tense': (0.22, 0.06, 0.6, 0.05, 1.12, False), 'panic': (0.42, 0.13, 1.5, 0.11, 1.28, True), 'dread': (0.0, 0.0, -1.1, 0.0, 1.08, False), 'whisper': (0.0, 0.0, 0.0, 0.0, 1.75, False)}   # hot mix, faster, semitones, shake, volume, "!"
rng = np.random.default_rng(7)
def sh(a, af):
    sf.write(f'/tmp/_f{os.getpid()}.wav', a, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'/tmp/_f{os.getpid()}.wav', '-af', af, '-ar', str(SR), f'/tmp/_g{os.getpid()}.wav'], check=True); return sf.read(f'/tmp/_g{os.getpid()}.wav', dtype='float32')[0]
def act(ln, style, speed, n, trim):
    hot, dv, semi, shake, vol, bang = FEEL[ln['feel']]; tx = ln['text']
    if bang: tx = tx.rstrip('.') + '!'
    st = (1 - hot) * style + hot * HOT if ln['who'] == 'nar' else style
    a = trim(k.create(tx, voice=st, speed=speed + dv, lang='en-us')[0]); r = float(np.clip(len(a) / n, 0.8, 1.35))
    af = f'rubberband=tempo={r:.4f}:pitch={2 ** (semi / 12):.4f}:formant=preserved'
    if shake: af += f',vibrato=f=6.3:d={shake},tremolo=f=7.1:d={shake * 1.6:.3f}'
    if ln['feel'] == 'whisper': af += ",asplit[a][b];[b]afftfilt=real='hypot(re,im)*cos((random(0)*2-1)*2*3.14)':imag='hypot(re,im)*sin((random(1)*2-1)*2*3.14)':win_size=512:overlap=0.75,highpass=f=1400,volume=0.55[w];[a]volume=0.62[d];[d][w]amix=inputs=2:normalize=0"
    if ln['feel'] == 'dread': af += ',bass=g=4:f=140'
    b = sh(a, af); b = b[:n] if len(b) >= n else np.pad(b, (0, n - len(b))); f = min(480, n // 8); b[-f:] *= np.linspace(1, 0, f); return b * vol
def gasp(d, hard):   # a quick breath in, made from noise
    x = rng.standard_normal(int(d * SR)); y = np.arange(len(x)) / len(x); X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    X *= np.exp(-((fr - 1500) / 900) ** 2) + 0.5 * np.exp(-((fr - 3400) / 1300) ** 2); z = np.fft.irfft(X, len(x)); return (z / np.max(np.abs(z)) * y ** 1.3 * np.minimum(1, (1 - y) * 9) * (0.17 if hard else 0.09)).astype(np.float32)
extra = []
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
    if ln.get('feel'):
        s = act(ln, style, speed, len(s), trim)
        if prev is not None and ln['feel'] in ('panic', 'tense', 'whisper'): d = GAP['same'] if prev == ln['who'] else 0.26; extra.append((ln['who'], t - d, gasp(d, ln['feel'] == 'panic')))
    ln['t0'] = round(t, 3); ln['dur'] = round(len(s) / SR, 3); ln['t1'] = round(t + len(s) / SR, 3)
    pieces.append((ln['who'], t, s)); t += len(s) / SR + min(0.4, ln.get('hold', 0)); prev = ln['who']   # "hold": 0.3 = stay on the last picture a bit longer
total = t + 0.35
whos = sorted({w for w, _, _ in pieces}, key=lambda w: w != 'nar'); files = []
for who in whos:
    buf = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for w, at, s in pieces + extra:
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

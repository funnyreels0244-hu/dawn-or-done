# python3 listen.py <video.mp4> episodes/nightN/timeline.json : a speech recognizer that has never seen the script writes down what it hears in the FINISHED video.
# Why: we can't hear. A line that comes out very different is a line viewers may not catch (voice too fast, too muffled, or under the score).
# Setup once: pip install --break-system-packages sherpa-onnx ; the model is about 640 MB and comes from GitHub:
#   curl -sfL -o /tmp/asr.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.en.tar.bz2 ; mkdir -p /tmp/asr ; tar xjf /tmp/asr.tar.bz2 -C /tmp/asr
# Reading it: LOOK is a question, not a fail. Numbers come out as digits ("twelve oh nine" = "1209"), which is fine. Real words that are missing or wrong are not fine: fix the voice or the score.
# First run, 25 Dec 2026: Nights 3 to 6 all came out right, only numbers and a few tiny words differed.
import difflib, json, os, re, subprocess, sys
import numpy as np, sherpa_onnx
D = os.environ.get('ASR', '/tmp/asr/sherpa-onnx-whisper-small.en') + '/small.en-'
R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=D + 'encoder.int8.onnx', decoder=D + 'decoder.int8.onnx', tokens=D + 'tokens.txt', num_threads=2)
mp4, tl = sys.argv[1:3]
a = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', mp4, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
words = lambda s: re.sub(r"[^a-z' ]", ' ', s.lower()).split(); look = 0; L = json.load(open(tl))['lines']
for l in L:
    clip = a[int(max(0, l['t0'] - .1) * 16000):int((l['t1'] + .15) * 16000)]; s = R.create_stream()
    s.accept_waveform(16000, np.concatenate([np.zeros(3000, np.float32), clip, np.zeros(6000, np.float32)])); R.decode_stream(s)
    q = difflib.SequenceMatcher(None, words(l['text']), words(s.result.text)).ratio()
    if q <= .8: look += 1; print(f"LOOK {l['t0']:.1f} s  said: {l['text']}  heard:{s.result.text}")
print(f'{len(L) - look} of {len(L)} lines heard clearly, {look} to look at')

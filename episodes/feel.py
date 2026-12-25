# How every line of a night is acted, and where the scares hit. One letter per line, in the order of script.json:
#   p = panic (high, shaky, out of breath)   t = tense   w = whisper   d = dread (low, slow)   - = plain
# scare: line number -> [[shot, where in the shot 0..1, how hard 0..1], ...]. Each one gets a build-up, a tiny hole of silence and a hit.
# Rules: open on panic or whisper, never plain. No more than about 5 panic lines in a row: fear needs quiet next to it. The dawn is the only calm place.
# New nights can put "feel" and "scare" straight into script.json instead. Asem, 25 Dec 2026: "make them sound more alerting, more scared".
FEEL = {
'night4': ('pp' 'tt' 'w' 'd' 't' 'd' 'w' 't' 'w' 'pppppp' 'ww' 'tt' 'ppp' '-' 'dd',
  {0: [['pocket', 0.0, 0.9]], 1: [['open_water', 0.35, 0.6]], 2: [['eyes_up', 0.2, 0.5]], 6: [['engine_dies', 0.45, 0.7]], 8: [['tap_glass', 0.25, 0.9]], 11: [['alarm_screen', 0.35, 0.8]], 12: [['slip', 0.35, 0.7]],
   13: [['under_bench', 0.3, 1.0]], 14: [['heads_turn', 0.3, 0.9]], 21: [['ring_rings', 0.45, 0.9]], 22: [['heads_away', 0.3, 0.7]], 25: [['ring_heads', 0.4, 0.8]], 26: [['loop', 0.6, 0.7]]}),
'night5': ('ppwwtwtwdppwtptddddtpwwtppt-dd',
  {0: [['run_at', 0.0, 1.0]], 1: [['pack_pass', 0.2, 0.7]], 4: [['corner_dark', 0.3, 0.8]], 5: [['stranger', 0.1, 0.5]], 8: [['heads', 0.25, 0.9]], 9: [['esc_on', 0.25, 0.8], ['lace', 0.4, 0.7]], 13: [['her_point', 0.4, 0.5]],
   14: [['shoes', 0.4, 0.8]], 16: [['her_smile', 0.3, 0.7]], 18: [['shove', 0.35, 1.0]], 19: [['heads_snap', 0.3, 1.0]], 20: [['they_come', 0.2, 0.8]], 22: [['inch', 0.4, 0.8]], 24: [['snap_her', 0.2, 1.0]], 28: [['window_close', 0.3, 0.9]], 29: [['loop', 0.6, 0.7]]}),
'night6': ('pp' 'd' 't' 'p' 'd' 't' 'd' 'd' 't' 'w' '-' 'dp' 'wpp' 't' 'w' 'tpptp' '---' 'dd',
  {0: [['glass', 0.0, 0.9]], 1: [['sleeper', 0.2, 0.9]], 6: [['wipe', 0.75, 0.7]], 7: [['twenty', 0.2, 1.0]], 11: [['what_dog', 0.45, 0.8]], 12: [['ice', 0.3, 0.7]], 13: [['yard_far', 0.2, 0.6]], 16: [['found', 0.1, 0.7]],
   19: [['one_head', 0.35, 0.6], ['all_heads', 0.2, 1.0]], 20: [['grab', 0.3, 0.6]], 21: [['stands_close', 0.2, 1.0]], 22: [['coals', 0.4, 0.8]], 26: [['twenty_dawn', 0.3, 0.8]], 27: [['behind', 0.4, 1.0]], 28: [['loop', 0.6, 0.7]]}),
'night7': ('pptdptpwwtdpwwtdtddppppd--ddd',
  {0: [['boots', 0.0, 1.0]], 1: [['beam', 0.35, 0.7]], 2: [['dark7', 0.45, 0.9]], 8: [['hand_stop', 0.35, 0.9]], 10: [['dead', 0.45, 0.8]], 12: [['past_close', 0.3, 0.6]], 13: [['count7', 0.85, 0.7]], 14: [['light_arm', 0.5, 0.8]],
   17: [['face', 0.1, 1.0]], 18: [['eyes', 0.1, 0.8]], 19: [['jump', 0.35, 0.8]], 22: [['moves2', 0.3, 0.9]], 23: [['finger', 0.3, 0.6]], 25: [['relief2', 0.3, 0.7]], 27: [['his2', 0.25, 1.0]], 28: [['loop', 0.6, 0.7]]}),
'night8': ('wtppwtwdddtdwddwpddttpwtpp-d',
  {0: [['f0', 0.05, 0.9]], 2: [['brake', 0.25, 0.8], ['dark_back', 0.36, 0.8]], 3: [['lights_go', 0.5, 0.9]], 5: [['black_car', 0.2, 0.9]], 6: [['fog_close', 0.2, 0.6]], 7: [['man_close', 0.15, 0.7]], 13: [['outside', 0.4, 0.7]], 14: [['claw', 0.2, 0.7]],
   16: [['faces_wide', 0.1, 1.0]], 17: [['gap', 0.2, 0.5]], 20: [['handle', 0.6, 0.6]], 21: [['all_dark', 0.05, 1.0]], 23: [['let_go', 0.1, 1.0]], 25: [['nine', 0.5, 0.9]], 26: [['back_man', 0.1, 0.8]], 27: [['loop', 0.6, 0.7]]}),
}
NAME = {'p': 'panic', 't': 'tense', 'w': 'whisper', 'd': 'dread', '-': None}
def apply(night, lines):
    if night not in FEEL or sum('feel' in l for l in lines) >= len(lines) * .6: return   # a repaired night brings its own acting in script.json
    f, sc = FEEL[night]; assert len(f) == len(lines), f'{night}: {len(f)} feelings for {len(lines)} lines'
    for i, l in enumerate(lines):
        if NAME[f[i]] and 'feel' not in l: l['feel'] = NAME[f[i]]
        for sh, _, _ in sc.get(i, []): assert sh in l['shots'], f'{night} line {i}: no shot {sh}'
        if i in sc and 'scare' not in l: l['scare'] = sc[i]

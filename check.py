# python3 check.py episodes/nightN : fails the build if the episode breaks a hard rule. Numbers come from claude/business-playbook.md.
import json, re, sys
T = json.load(open(sys.argv[1] + '/timeline.json')); L = T['lines']; D = T['duration']; cuts = []
for i, l in enumerate(L):
    a = l['t0'] if i else 0; e = L[i + 1]['t0'] if i < len(L) - 1 else D; m = len(l['shots'])
    cuts += [a + (e - a) * j / m for j in range(m)]
gaps = [b['t0'] - a['t1'] for a, b in zip(L, L[1:])]; lens = [b - a for a, b in zip(cuts, cuts[1:] + [D])]
rules = [
 ('length 62 to 120 s (TikTok pays only for 1 minute or more)', 62 <= D <= 120, round(D, 1)),
 ('first word by 0.3 s', L[0]['t0'] <= 0.3, L[0]['t0']),
 ('hook line done by 2.6 s and on screen', L[0]['t1'] <= 2.6 and bool(L[0].get('cap')), L[0]['t1']),
 ('8 or more shots in the first 12 s', sum(c < 12 for c in cuts) >= 8, sum(c < 12 for c in cuts)),
 ('no shot longer than 2.6 s', max(lens) <= 2.6, round(max(lens), 2)),
 ('no silence over 0.6 s', max(gaps) <= 0.6, round(max(gaps), 2)),
 ('last line teases the next night', 'next night' in L[-1]['text'], L[-1]['text']),
]
n = int((re.findall(r'night (\d+)', T.get('title', '')) or [0])[0])
if n >= 7:  # new nights only: Nights 1 to 6 were written before these two rules
    turn = [l['t0'] for l in L if l.get('beat') == 'turn' and 4 <= l['t0'] <= 10]; op = [o for o in T.get('openings', []) if str(o).strip()]
    rules += [
     ('something goes wrong AGAIN between 4 and 10 s (mark that line "beat": "turn")', bool(turn), turn or 'no line marked'),
     ('3 different openings were written ("openings": [won, dropped, dropped])', len(set(op)) >= 3, len(set(op))),
    ]
bad = 0
for name, ok, val in rules: print(('PASS ' if ok else 'FAIL ') + name + ' -> ' + str(val)); bad += not ok
sys.exit(1 if bad else 0)

# Exit code 1 means the build must stop. Do not loosen a rule to make an episode pass; change the episode.
# The 62 s floor is there because TikTok Creator Rewards needs at least 1 minute, and players round lengths down.
# Added 22 Dec 2026 after Night 2 came out at 55.5 s although the plan said longer.
# Where the numbers come from (project doc claude/business-playbook.md):
#   first 12 s: Night 1 on YouTube lost most of its leavers before second 12, then the line went almost flat.
#   shots: Night 1 had 8 shots by second 12 and Night 2 has 9; fewer than that feels slow in this style.
#   gaps: make_voice.py leaves 0.18 s between lines and 0.32 s when the speaker changes.
#   tease: every night ends by naming the next rule, which also closes the loop back to frame 0.
#   turn: on YouTube's curve for Night 1 (exEKFD9uyjo, 372 engaged views, read 24 Dec 2026) the ratio falls 1.15 -> 0.63 between 4.4 and 12.6 s,
#         then only 0.63 -> 0.34 over the last 50 s. Against other Shorts it is weakest at 6 to 8 s (0.40) and best at the end (0.95).
#         Its lines there repeat the rule and explain. One small video, and replays blur the start, so re-check when Nights 2 to 4 have curves.
#   openings: Night 6 wrote only two and Night 5 recorded none, so the build now asks for all three.

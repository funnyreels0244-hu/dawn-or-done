#!/bin/bash
# bash precheck.sh night9 : the LAST thing before a commit. Runs every check that can stop the cloud build, on this machine (about 4 minutes).
# Why: on 25 Dec 2026 Night 8's build died twice, because two shots were changed after opening.py and flash.js had already passed.
# So: run it again after ANY change to scene.js, even a small one. It only runs the checks, the limits live in the checks themselves.
# When everything passes it writes episodes/<night>/checked.txt: a fingerprint of the files it tested. Commit that file with the night.
# The cloud build compares it in one second (bash precheck.sh --verify night11) and stops if anything changed after the last check.
# Why: on 25 Dec 2026, 6:45 PM, Night 5's build died after 15 minutes on flashing. flash.js finds the same spot here (27% at 40.2 s) in half a minute.
cd "$(dirname "$0")" || exit 1
V=; [ "$1" = --verify ] && { V=1; shift; }
N=$1; [[ "$N" =~ ^[a-z0-9_]+$ ]] || { echo "usage: bash precheck.sh night9"; exit 1; }
print() { (export LC_ALL=C; cat engine.js figure.js episodes/make_voice.py episodes/feel.py "episodes/$N/script.json" "episodes/$N"/*.js) | sha256sum | cut -c1-16; }   # no captions or score: they can't change the picture
if [ -n "$V" ]; then
  [ "$(cat "episodes/$N/checked.txt" 2>/dev/null)" = "$(print)" ] && { echo "PASS precheck.sh was run on exactly these files"; exit 0; }
  echo "precheck.sh was NOT run on these files (or something changed after it). Run: bash precheck.sh $N, then commit episodes/$N/checked.txt too"
  K=${N#night}; [[ "$K" =~ ^[0-9]+$ ]] && [ "$K" -le 10 ] && { echo "Nights 1 to 10 are older than this rule: only a warning"; exit 0; }
  exit 1
fi
BAD=0; D=$(mktemp -d); F=$(print)   # taken before the checks start, so an edit made while they run counts as a change
echo "== rules (check.py)"; python3 check.py "episodes/$N" | grep -v '^PASS' ; [ "${PIPESTATUS[0]}" = 0 ] || BAD=1
echo "== first 1.5 s (opening.py)"
if FRAMES_DIR=$D NO_MUX=1 TO=1.5 node render.js "episodes/$N/scene.js" x.mp4 30 > "$D.log" 2>&1; then python3 opening.py "$D" || BAD=1; else tail -5 "$D.log"; BAD=1; fi
echo "== flashing, whole night (flash.js)"; node flash.js "episodes/$N/scene.js" || BAD=1
rm -rf "$D" "$D.log"
if [ $BAD = 0 ]; then echo "$F" > "episodes/$N/checked.txt"; echo "READY: commit (episodes/$N/checked.txt too) and build"; else rm -f "episodes/$N/checked.txt"; echo "NOT READY: fix the FAIL lines, then run this again"; fi
exit $BAD

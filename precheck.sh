#!/bin/bash
# bash precheck.sh night9 : the LAST thing before a commit. Runs every check that can stop the cloud build, on this machine (about 4 minutes).
# Why: on 25 Dec 2026 Night 8's build died twice, because two shots were changed after opening.py and flash.js had already passed.
# So: run it again after ANY change to scene.js, even a small one. It only runs the checks, the limits live in the checks themselves.
cd "$(dirname "$0")" || exit 1
N=$1; [[ "$N" =~ ^[a-z0-9_]+$ ]] || { echo "usage: bash precheck.sh night9"; exit 1; }
BAD=0; D=$(mktemp -d)
echo "== rules (check.py)"; python3 check.py "episodes/$N" | grep -v '^PASS' ; [ "${PIPESTATUS[0]}" = 0 ] || BAD=1
echo "== first 1.5 s (opening.py)"
if FRAMES_DIR=$D NO_MUX=1 TO=1.5 node render.js "episodes/$N/scene.js" x.mp4 30 > "$D.log" 2>&1; then python3 opening.py "$D" || BAD=1; else tail -5 "$D.log"; BAD=1; fi
echo "== flashing, whole night (flash.js)"; node flash.js "episodes/$N/scene.js" || BAD=1
rm -rf "$D" "$D.log"
if [ $BAD = 0 ]; then echo "READY: commit and build"; else echo "NOT READY: fix the FAIL lines, then run this again"; fi
exit $BAD

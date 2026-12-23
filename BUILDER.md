# How to build a night (use this, not Night 1's code)

Night 2 is the quality bar. Night 1's bean-shaped `survivor()` is retired. Copy episodes/night2/ as the template.

## Hard rules, checked by code
Run `python3 check.py episodes/nightN` right after make_voice.py. The cloud build runs it too and stops on any FAIL: 62 to 120 seconds, first word by 0.3 s, hook done by 2.6 s and on screen, 8+ shots in the first 12 s, no shot over 2.6 s, no silence over 0.6 s, last line teases the next night. Too short? Add a real new beat, never slower talking. Night 2 went from 55 to 62 s with a wrong choice (hide in the back) and the left-right-left flashlight sweep.

**The first second is our biggest problem, so it has its own check: `python3 opening.py <frames dir or mp4>`.** Render only the start first (`FRAMES_DIR=/tmp/o NO_MUX=1 TO=1.5 node render.js ...`). Frame 0 must be readable, something big must move within 0.3 s, and the whole first second must keep moving. It also stops unsafe flashing (more than 3 flashes in a second over a quarter of the screen). Night 1 scored 1.2 on motion (fail). Night 2 scored 12 (pass).
A number can't see a story, so also shrink frame 0 to 170 px wide and answer three questions. Is the DANGER in the picture, and big? Would a stranger know what is about to go wrong with the sound off? Does it look different from the last night's frame 0? Any "no" means a new first shot. Moving the camera or flickering the lights just to pass is cheating the check.
Write 3 different openings (first shot + first line), make a still of each, keep the strongest, and note the other two in the status doc for later tests.
Why each rule exists: project doc claude/business-playbook.md.

## The v2 kit in engine.js
- `person({top,legs,hair,skin,apron,hat})`: jointed adult, faces -z. `setMood()` takes calm, scared, shocked, determined, happy. `.pose({armL,armR,elL,elR,legL,legR,knL,knR,lean,headX,headY,headZ,y})`; positive arm angles swing forward.
- `watcher(seed)`: tall pale villain, `.userData.smile(true)`. Make a NEW villain look for each night; do not reuse these every time.
- `runPose(t,speed,amp)`, `ol()` even outlines, `blob()` floor shadow, `glow()` soft light bloom, `canvasTex()` for signs.

## How scene.js works
`S` holds one function per shot name. Each one places everybody itself and returns `{c:[from,to,look,fov], L: light level, ...}`. Shots come from script.json and split each spoken line evenly.

## Steps
1. script.json, then `python3 episodes/make_voice.py episodes/nightN` (needs the Kokoro model folder as 2nd argument)
2. `node qa.js episodes/nightN/scene.js /tmp/q` for one still per shot. LOOK at them. Fix faces cut off, captions over eyes, empty shots.
   Then `node scan.js episodes/nightN/scene.js`: it checks a frame every 0.25 s for black or near-black frames. qa.js only looks at 60% of each shot, so a moving camera that starts inside a wall slips past it (Night 3's first build did this three times).
3. Render in two halves on 2 cores: FRAMES_DIR=/tmp/f NO_MUX=1 TO=x and FROM=x, about 7 minutes. Then ffmpeg the frames to a silent mp4.
4. score.py (own synth), then `./mux.sh`.

## What the numbers taught us (Night 1, YouTube, first 24 h)
52% stayed, 48% swiped away. Most people who left did it before second 12; after that the line is nearly flat. So: villain on screen in frame 0, something changes in the first 0.3 s, a new shot at least every 1.5 s until second 12, and the full rule is clear by second 5.

## Night 2 script
See episodes/night2/script.json.

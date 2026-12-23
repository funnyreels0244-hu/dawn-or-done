# How to build a night (use this, not Night 1's code)

Night 2 is the quality bar. Night 1's bean-shaped `survivor()` is retired. Copy episodes/night2/ as the template.

## The v2 kit in engine.js
- `person({top,legs,hair,skin,apron,hat})`: jointed adult, faces -z. `setMood()` takes calm, scared, shocked, determined, happy. `.pose({armL,armR,elL,elR,legL,legR,knL,knR,lean,headX,headY,headZ,y})`; positive arm angles swing forward.
- `watcher(seed)`: tall pale villain, `.userData.smile(true)`. Make a NEW villain look for each night; do not reuse these every time.
- `runPose(t,speed,amp)`, `ol()` even outlines, `blob()` floor shadow, `glow()` soft light bloom, `canvasTex()` for signs.

## How scene.js works
`S` holds one function per shot name. Each one places everybody itself and returns `{c:[from,to,look,fov], L: light level, ...}`. Shots come from script.json and split each spoken line evenly.

## Steps
1. script.json, then `python3 episodes/make_voice.py episodes/nightN` (needs the Kokoro model folder as 2nd argument)
2. `node qa.js episodes/nightN/scene.js /tmp/q` for one still per shot. LOOK at them. Fix faces cut off, captions over eyes, empty shots.
3. Render in two halves on 2 cores: FRAMES_DIR=/tmp/f NO_MUX=1 TO=x and FROM=x, about 7 minutes. Then ffmpeg the frames to a silent mp4.
4. score.py (own synth), then `./mux.sh`.

## What the numbers taught us (Night 1, YouTube, first 24 h)
52% stayed, 48% swiped away. Most people who left did it before second 12; after that the line is nearly flat. So: villain on screen in frame 0, something changes in the first 0.3 s, a new shot at least every 1.5 s until second 12, and the full rule is clear by second 5.

## Night 2 script
```
{
"title": "night 2: the gas station",
"lines": [
{
"who": "nar",
"text": "if these lights go out, so do you.",
"cap": "LIGHTS OUT\n= YOU'RE DONE",
"shots": [
"door_flick",
"face_shocked"
]
},
{
"who": "nar",
"text": "every flicker, they get one step closer.",
"cap": "ONE STEP\nCLOSER",
"shots": [
"steps"
]
},
{
"who": "nar",
"text": "seven of them. and they only move in the dark.",
"cap": "7 OF THEM",
"shots": [
"row",
"eyes"
]
},
{
"who": "nar",
"text": "the note on the register says, keep the lights on till dawn.",
"shots": [
"note",
"counter"
]
},
{
"who": "nar",
"text": "it's three a.m. dawn's at six. then the power dies.",
"cap": "3 HOURS\nTO DAWN",
"shots": [
"clock3",
"lights_die"
]
},
{
"who": "nar",
"text": "you hit the generator. three hours of gas. exactly enough.",
"shots": [
"generator",
"gauge_full"
]
},
{
"who": "nar",
"text": "four a.m. there's a hand on the glass.",
"cap": "4 AM",
"shots": [
"hand"
]
},
{
"who": "nar",
"text": "five a.m. now they're smiling.",
"cap": "5 AM",
"shots": [
"smile"
]
},
{
"who": "nar",
"text": "six a.m. you made it.",
"cap": "6 AM",
"shots": [
"clock6",
"face_happy"
]
},
{
"who": "nar",
"text": "so why is it still dark?",
"shots": [
"window_dark"
]
},
{
"who": "caller",
"text": "that clock is three hours fast.",
"cap": "3 HOURS\nFAST",
"shots": [
"radio",
"clock_real"
]
},
{
"who": "nar",
"text": "it's only three a.m. and the generator's running dry.",
"cap": "IT'S ONLY\n3 AM",
"shots": [
"face_shocked2",
"gauge_empty"
]
},
{
"who": "nar",
"text": "the gas is outside. so you grab a flashlight, and you walk out there.",
"cap": "THE GAS IS\nOUTSIDE",
"shots": [
"outside_wide",
"walk_out"
]
},
{
"who": "nar",
"text": "whatever you light up freezes. whatever you don't, walks.",
"shots": [
"beam_a",
"beam_b"
]
},
{
"who": "nar",
"text": "you fill the can with your back to four of them.",
"cap": "DON'T\nTURN AROUND",
"shots": [
"fill",
"fill_close"
]
},
{
"who": "nar",
"text": "then the flashlight blinks. so you run.",
"cap": "RUN",
"shots": [
"blink",
"run"
]
},
{
"who": "nar",
"text": "but one of them is already standing at the door.",
"cap": "IT'S AT\nTHE DOOR",
"shots": [
"door_block"
]
},
{
"who": "nar",
"text": "you keep the light on its face, and squeeze past. close enough to touch.",
"shots": [
"squeeze",
"squeeze_face"
]
},
{
"who": "nar",
"text": "you pour. it coughs. the lights come back.",
"shots": [
"pour",
"lights_on"
]
},
{
"who": "nar",
"text": "you count them through the glass. one. two. three. four. five. six.",
"shots": [
"count_face",
"count"
]
},
{
"who": "nar",
"text": "there were seven.",
"cap": "THERE\nWERE 7",
"shots": [
"behind"
]
},
{
"who": "nar",
"text": "next night, stay above the third floor.",
"shots": [
"black"
]
}
]
}
```

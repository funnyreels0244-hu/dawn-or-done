# How to build a night

**Night 5 is the quality bar (24 Dec 2026).** Copy episodes/night5/ as the template: the set and crowd live in mall.js, the shots in scene.js. Nights 1 and 2 are the old look.

## Step 0: the 5-second test. Nothing else gets built until it passes
1. Write 3 different openings on paper: first shot, first line, words on screen. Each one starts on a person already in trouble, or a mistake that just happened. Never on a rule. The rule comes at 3 to 5 seconds.
2. Build only the first 5 seconds of the strongest one. Render it: `FRAMES_DIR=/tmp/o NO_MUX=1 TO=5 node render.js episodes/nightN/scene.js x.mp4 30`.
3. Look at it with the sound off, then answer honestly:
   - Is the danger in frame 0, and big, even at 170 px wide?
   - Would a stranger know what's about to go wrong?
   - Do I need to see second 6?
   - Does it look different from the last night's frame 0?
4. Any "no", or a "meh"? Throw it away and build the next opening. Don't build the rest of a boring video.
5. Put all 3 openings in script.json: `"openings": ["the one that won", "dropped", "dropped"]`. check.py stops the build without them (Night 7 on).

Openings that passed: Night 3, hanging by one hand with the pile right under his boots ("one hand left on floor three"). Night 4, a phone with an alarm in his back pocket while something climbs over the rail behind him ("in forty seconds, this phone rings"), with a clock on screen that really counts to the ring. Night 5, a man sprinting at the camera with a hundred plastic hands behind him ("he ran. that was his mistake."); it scores 14 / 16 on opening.py against 7 / 6 for Night 4. Night 6, a boy slamming on the frosted window ("your brother's outside, begging you to open the door") and then the same boy asleep behind you: 11 / 10.

## Seconds 4 to 13: the second hole (Coach, 24 and 25 Dec)
Both nights that have a curve on YouTube lose people in the same place. Watch ratio at 4.4 s, at 12.6 s and at the end: Night 1 (63 s) 1.15, 0.63, 0.34. Night 2 (56 s) 1.07, 0.64, 0.38. So about six tenths of the whole fall after 4 s happens in those 8 seconds. (Sure about where: two of two. Not proven why: both also repeat the rule and read a clock there, and Night 4 has a sign with the rule at 7.7 s.)
**From Night 11: every line that starts between 4 and 13 s is something that HAPPENS to you, on screen.** No clock, no sign, no "you need a way to", no plan.
- Say the rule ONCE. Never again as a note, a sign or a second voice. check.py stops Night 11 and later if two lines before 12.5 s tell the rule, a sign, a note or the time of night. It only knows the plain words, so read those lines yourself too.
- Between 4 and 10 s something goes wrong a second time, on screen, happening to the hero. Night 5 is close: the runner's footsteps stop around the corner (8.4 s). Night 6: one of the two brothers isn't him (5 s).
- Mark that line `"beat": "turn"` in script.json. check.py stops the build if no line starting between 4 and 10 s has it (Night 7 on). The mark proves nothing by itself: ask if a stranger would gasp there.
- Setting, time and plan come after 12 s, or inside the action.

## Hard rules, checked by code
- `python3 check.py episodes/nightN`, right after make_voice.py: 62 to 120 s, first word by 0.3 s, hook done by 2.6 s and on screen, 8+ shots in the first 12 s, no shot over 2.6 s, no silence over 0.6 s, last line teases the next night, and from Night 7 on a "turn" line at 4 to 10 s and 3 openings in script.json. Too short? Add a real new beat, never slower talking.
- `python3 opening.py <frames dir or mp4>`: frame 0 readable, movement in 0.3 s, first second keeps moving, no unsafe flashing.
- `node sweep.js episodes/nightN/scene.js /tmp/sweep.jpg` before EVERY build: each shot at its start, middle and end on one sheet. Look at all of it. It finds a camera that flies through somebody, which stills and scan.js miss (Night 6, 0.6 s inside a hat).
- `node flash.js episodes/nightN/scene.js`: tests the WHOLE night for unsafe flashing on small frames, here, before the cloud build. About 3 minutes. Add from and to seconds for one part (`... scene.js 20 23`) after a fix. A FAIL means don't dispatch. It would have caught all three builds that died on 24 Dec.
- `bash precheck.sh nightN`: the last thing before EVERY commit: rules, first 1.5 s and flashing in one go (about 4 minutes, up to 8 with two processors). Run it again after any change to scene.js, even a small one. When it says READY it writes `episodes/nightN/checked.txt`: commit that file too. From Night 11 the cloud build stops in its first minute if the file is missing or anything changed after it. On 25 Dec three builds died on things this finds here.
- `node scan.js episodes/nightN/scene.js`: finds black frames (a camera inside a wall).

- `python3 listen.py nightN_master.mp4 episodes/nightN/timeline.json` on the FINISHED video: a speech recognizer writes down what it hears. Read every LOOK line; wrong or missing real words mean viewers won't catch them either. Setup is at the top of the file.
- No red cross on white, ever (hospitals, first aid): that emblem is protected. Use a white H on blue, as in Night 3.
- **Show what the voice says.** With the sweep.js sheet open, go line by line: read the words, then ask whether somebody with the sound off would see that happen. "The car goes dark" over a bright car is a miss, even when every check passes (Night 8, first version). The "turn" line at 4 to 10 s matters most: put the threat itself in the picture there, closer in each shot.
- Hands: look at every hand near the camera at full size. The palm must read as a palm, with no lumps from the forearm behind it.

## The v3 kit in engine.js
- `person({top,legs,hair,skin,jacket,hairStyle,hat,apron})`: `jacket` is the colour of the shirt under an open jacket (gives long sleeves, lapels, pockets). `hairStyle`: short, long, under (for people in hats), none. They blink and breathe by themselves. `setMood()`: calm, scared, shocked, determined, happy.
- `.pose({armL,armR,elL,elR,legL,legR,knL,knR,lean,twist,tilt,spread,headX,headY,headZ,y})`. `reachTo(who,'R',[x,y,z])` puts a hand exactly on a point (torso space, -z is forward). Use it for holding, hushing, grabbing.
- `toon(color,{surf,seam,plank,rim})`: `surf` paints stains and specks, `seam` cuts slabs, `plank` makes boards. No big flat empty surfaces.
- `car(color)`, `blob()`, `glow()`, `canvasTex()`, `countdown(ctx,left,t)` (only for something that really happens at zero).
- Every scene uses `shadowRig` (real shadows), `handheld` (camera drift), `makePost` (background blur and grade). Copy how night4 wires them in renderFrame.
- `subtitle(ctx,text,{y:1440,k:lineK(t)})` lights the word being said.
- Per-shot options returned next to `c`: hh (camera shake), roll, dof, focus, rim, amb, noCap, capY.
- Shiny floors: `drawMirror` and `floorM` in night5/mall.js draw the scene upside down at half size and show it in the tiles. Use it for wet streets, ice, water, polished floors.
- Crowds: `man(id, x, z, ry, pose, y)` in night5/mall.js draws up to 96 jointed figures cheaply. `stepT` makes them move in steps, like stop motion. Swap PARTS for another creature.
- Twenty copies of one real character: `bake(person, n)` in night6/cabin.js turns a posed person into two meshes and draws it n times; `put(x,z,ry,{hy,hx,hz,lean})` turns each head by itself. Snowmen use the same thing.
- Split screen: a shot that returns `{split:['shotA','shotB']}` (night6/scene.js) draws two shots with a white slash between them.
- Nobody important blinks in the first second: use `setMap` with `face2(mood, skin, false)`.
- Light check that caught us on Night 5: coloured point lights above about 3 turn faces red and whites blank. Start low (2 to 3), then add.
- A "dark" room next to a lit one still looks lit, because the hemisphere light is global: put a black box inside it (VOID in night8/scene.js).
- Nothing bright may wiggle or bounce faster than about twice a second (Night 8's finger did 6 and failed flash.js at 27%).
- 9:16 framing: work out where a person lands in the frame before writing the camera. Half of the first close-ups on Night 5 had the person outside it.

## Look at every shot, full size
`node still.js episodes/nightN/scene.js /tmp/s shotname shotname@0.8 12.5` renders full-size stills. Go through this list for each one:
- **Picture:** face cut off? caption over eyes? hand or arm through a body? big empty area?
- **Light:** is skin a skin colour (not orange or red)? anything blown out white? can you read it in a dark room and in the sun?
- **Camera:** is it eye level and front-on again? Try low, high, over the shoulder, tilted. Is the danger in the shot?
- **Sound:** can you hear every word over the score? does every big thing on screen make a sound?
- **Story:** new information every 4 to 6 s? would you leave here? why?
Fix everything with a "no" before the build.

## Steps
1. Step 0 above.
2. script.json, `python3 episodes/make_voice.py episodes/nightN <voice model folder>`, check.py.
3. All shots, `node qa.js episodes/nightN/scene.js /tmp/q`, full-size stills, sweep.js, scan.js, then `bash precheck.sh nightN` last.
4. score.py (own synth). Run it once before committing: a renamed shot breaks it.
5. Commit, then dispatch `episode.yml` with {"night":"nightN"}. Six machines render at once, about 20 minutes.
6. It banks: branch media: `media/nightN_upload.mp4` (under 3.8 MB, only for uploads through Chrome), stills and captions. Release `masters`: `nightN_master.mp4`, FULL QUALITY. **YouTube always gets the master.**
A file sent through Composio must be under 64 KB. If scene.js grows past that, move a part into its own file (see night4/phone.js).

## What the numbers taught us
- Night 1: 52% stayed. Night 2: 50%, with a much busier first second. Movement alone doesn't keep people, so openings now start on trouble.
- The old small upload copies smeared into blocks from the very first frame.

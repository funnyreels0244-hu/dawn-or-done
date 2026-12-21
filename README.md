# dawn or done engine
Every frame is drawn in code (three.js toon shading + black outlines). No downloaded or AI-generated images.
- `engine.js`: shared look, characters, props, captions, camera helpers
- `scenes/*.js`: one scene file per video (shots, camera moves, captions, timing)
- `render.js`: headless Chrome steps the scene frame by frame, then ffmpeg joins the frames into a 1080x1920 MP4
- `sound_*.py`: our own synth sound beds; master to -14 LUFS / -1 dBTP when muxing

Run: `npm i && node render.js scenes/night1_test.js out.mp4 30`, or trigger the `render` workflow.

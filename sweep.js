// node sweep.js <scene> <out.jpg> : every shot at its start, middle and end on one sheet, so a camera that flies through somebody can't hide.
// Why: on Night 6 the camera sat inside a hat for 0.6 s. still.js (one moment) and scan.js (dark frames) both missed it.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [sc, out] = process.argv.slice(2), TL = JSON.parse(fs.readFileSync(path.join(path.dirname(sc), 'timeline.json'))), d = '/tmp/sweep'; fs.rmSync(d, { recursive: true, force: true });
const n = TL.lines.flatMap(l => l.shots), a = n.flatMap(s => [s + '@0.04', s + '@0.5', s + '@0.96']); execFileSync('node', ['still.js', sc, d, ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', d + '/*.jpg', '-vf', 'scale=130:-1,tile=15x' + Math.ceil(a.length / 15), '-frames:v', '1', out]); console.log(n.length + ' shots, 3 moments each -> ' + out + '\n' + n.join(' '));

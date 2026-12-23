// Usage: node render.js scenes/<name>.js out.mp4 [fps]
// Opens the scene in headless Chrome, steps it one frame at a time, saves every frame, joins with ffmpeg.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const [scenePath, outFile, fpsArg] = process.argv.slice(2);
const FPS = Number(fpsArg || 30);
const root = path.resolve('.');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;
const PG = `page_${process.pid}.html`;
fs.writeFileSync(PG, `<!doctype html><html><body style="margin:0;background:#000">
<script type="module">import * as S from './${scenePath}'; window.S = S; window.ready = true;</script></body></html>`);

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
page.on('console', m => console.log('page:', m.text()));
page.on('pageerror', e => console.error('page error:', e.message));
await page.goto(`http://localhost:${port}/${PG}`);
await page.waitForFunction('window.ready === true', { timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
const dur = await page.evaluate(() => S.duration);
const dir = process.env.FRAMES_DIR || fs.mkdtempSync('/tmp/frames-'); const n = Math.round(dur * FPS);
const F0 = Math.round(Number(process.env.FROM || 0) * FPS), F1 = process.env.TO ? Math.round(Number(process.env.TO) * FPS) : n;
const t0 = Date.now();
for (let f = F0; f < F1; f++) {
  const b64 = await page.evaluate(t => { S.renderFrame(t); return document.querySelector('canvas:last-of-type').toDataURL('image/jpeg', 0.92).split(',')[1]; }, f / FPS);
  fs.writeFileSync(`${dir}/f${String(f).padStart(5, '0')}.jpg`, Buffer.from(b64, 'base64'));
  if (f % 30 === 0) console.log(`frame ${f}/${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await browser.close(); server.close(); fs.unlinkSync(PG);
if (process.env.NO_MUX) process.exit(0);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/f%05d.jpg`,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', outFile]);
console.log('wrote', outFile, 'frames in', dir);

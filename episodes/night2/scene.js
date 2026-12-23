// Night 2: the 24-hour gas station. Rule: the lights can't go off. Countdown; the clock lies; fail, cut to black.
import { THREE, W, H, toon, ol, person, watcher, runPose, blob, glow, rng, makeRenderer, caption, subtitle, camMove, canvasTex, lerp } from '../../engine.js';
const TL = await (await fetch(new URL('./timeline.json', import.meta.url))).json();
export const duration = TL.duration; const LINES = TL.lines;
const lineAt = t => LINES.find((l, i) => t >= l.t0 - 0.05 && t < (LINES[i + 1]?.t0 ?? duration + 1) - 0.05) || LINES[0];
const SHOTS = [];
LINES.forEach((l, i) => { const end = i < LINES.length - 1 ? LINES[i + 1].t0 : duration, a = i ? l.t0 : 0, n = l.shots.length; l.shots.forEach((name, j) => SHOTS.push({ name, t0: a + (end - a) * j / n, t1: a + (end - a) * (j + 1) / n, line: l })); });
export const shots = SHOTS;

const { renderer, gl, ctx } = makeRenderer();
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x060a14); scene.fog = new THREE.Fog(0x060a14, 14, 40);
const cam = new THREE.PerspectiveCamera(45, W / H, 0.05, 120);
const hemi = new THREE.HemisphereLight(0x6f8fd0, 0x0a0d16, 0.55); scene.add(hemi);
const moon = new THREE.DirectionalLight(0x7f9ce0, 0.55); moon.position.set(6, 9, 8); scene.add(moon);
const lamp = new THREE.PointLight(0xfff0cf, 1, 22, 0.9); lamp.position.set(0.3, 2.9, -2.6); scene.add(lamp);
const spill = new THREE.PointLight(0xffe2a8, 1, 9, 1.1); spill.position.set(0, 2.6, 1.6); scene.add(spill);
const red = new THREE.PointLight(0xff3a22, 0, 7, 1.2); red.position.set(-4, 1.8, -6.5); scene.add(red);
const torch = new THREE.SpotLight(0xfff3cc, 0, 16, 0.3, 0.35, 0.6); scene.add(torch, torch.target);
const add = (o, x, y, z, ry = 0, p = scene) => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w, h, d, c, out = 0.014) => ol(new THREE.BoxGeometry(w, h, d), toon(c), out);
const tex = (w, h, W2, H2, draw, opt = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(W2, H2, draw), ...opt }));

// ---------- store ----------
const store = new THREE.Group(); scene.add(store);
const floorT = canvasTex(512, 512, x => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#d8cfb8' : '#a9b7b0'; x.fillRect(i * 64, j * 64, 64, 64); } });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), toon(0xffffff, { map: floorT })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -4); store.add(floor);
const wall = c => toon(c, { side: THREE.DoubleSide });
const bw = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.3), wall(0x3f7f86)); add(bw, 0, 1.65, -8, 0, store);
const stripe = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.28), wall(0xe0563a)); add(stripe, 0, 2.05, -7.98, 0, store);
for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.3), wall(0x37737a)); add(m, s * 5, 1.65, -4, s * -Math.PI / 2, store); }
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), wall(0x9aa39a)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.3, -4); store.add(ceil);
const panelM = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (const [x, z] of [[-2.4, -1.8], [0.4, -1.8], [3.2, -1.8], [-2.4, -5], [0.4, -5], [3.2, -5]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.42), panelM); add(p, x, 3.24, z, 0, store); }
// front: frame, glass, door (door gap x 0.55..1.75)
const frameC = 0x2a2f38;
for (const x of [-5, -3.2, -1.35, 0.5, 1.8, 3.4, 5]) add(box(0.09, 3.3, 0.1, frameC), x, 1.65, 0, 0, store);
add(box(10, 0.45, 0.14, 0xc8412c), 0, 3.1, 0, 0, store); add(box(5.5, 0.3, 0.1, frameC), -2.25, 0.15, 0, 0, store); add(box(3.2, 0.3, 0.1, frameC), 3.4, 0.15, 0, 0, store);
const glassM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(512, 256, (x, w, h) => { x.fillStyle = 'rgba(150,200,220,.07)'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.07)'; for (const a of [40, 90, 260, 300, 430]) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 26, 0); x.lineTo(a - 60, h); x.lineTo(a - 86, h); x.fill(); } }) });
const glass = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.9), glassM); add(glass, 0, 1.6, 0.02, 0, store);
const door = new THREE.Group(); add(door, 0.55, 0, 0.0, 0, store); { const f = box(0.07, 2.7, 0.07, 0x8d949c); f.position.set(0.04, 1.35, 0); const f2 = f.clone(); f2.position.x = 1.16; const b = box(1.2, 0.16, 0.06, 0x8d949c); b.position.set(0.6, 0.1, 0); const h = box(0.9, 0.06, 0.09, 0xd8b04a); h.position.set(0.6, 1.1, -0.04); door.add(f, f2, b, h); }
const openS = tex(0.62, 0.3, 256, 128, (x, w, h) => { x.fillStyle = '#120608'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3ad7ff'; x.lineWidth = 7; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#ff5a48'; x.font = '78px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('24 HR', w / 2, h / 2 + 4); }, { side: THREE.DoubleSide }); add(openS, -2.3, 2.35, 0.06, 0, store);
// counter + register + note + radio
const counter = new THREE.Group(); add(counter, -2.9, 0, -3.1, 0, store);
{ const b = box(2.6, 0.95, 0.75, 0xd9803a); b.position.y = 0.475; const t = box(2.75, 0.08, 0.86, 0xf0e4c8); t.position.y = 1.0; counter.add(b, t); }
const reg = new THREE.Group(); add(reg, 0.35, 1.04, 0, 0, counter); { const a = box(0.52, 0.2, 0.42, 0x3b4048); a.position.y = 0.1; const s = box(0.44, 0.3, 0.06, 0x20242a); s.position.set(0, 0.36, 0.1); s.rotation.x = -0.25; reg.add(a, s); }
const note = tex(0.4, 0.34, 700, 600, (x, w, h) => { x.fillStyle = '#ffe873'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(200,170,20,.35)'; x.fillRect(0, 0, w, 70); x.fillStyle = '#1b1b1b'; x.font = '112px Anton'; x.textAlign = 'center'; ['KEEP THE', 'LIGHTS ON', 'TILL DAWN'].forEach((s, i) => { x.save(); x.translate(w / 2, 205 + i * 135); x.rotate(-0.02 + i * 0.015); x.fillText(s, 0, 0); x.restore(); }); x.strokeStyle = '#d4281c'; x.lineWidth = 11; x.beginPath(); x.moveTo(110, 360); x.lineTo(590, 352); x.stroke(); }); add(note, 0, 0.42, 0.145, 0, reg); note.rotation.x = -0.25;
const rad = new THREE.Group(); add(rad, -0.75, 1.04, 0.05, 0.25, counter); { const b = box(0.46, 0.26, 0.16, 0x7a2f28); b.position.y = 0.13; const sp = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), new THREE.MeshBasicMaterial({ color: 0x1a1210 })); sp.position.set(-0.11, 0.13, 0.083); const d = tex(0.16, 0.07, 128, 56, (x, w, h) => { x.fillStyle = '#ffb84a'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a1a00'; for (let i = 8; i < w; i += 12) x.fillRect(i, 14, 3, 26); }); d.position.set(0.11, 0.17, 0.083); const an = ol(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), toon(0xc0c4c8), 0.006); an.position.set(0.18, 0.44, 0); an.rotation.z = -0.35; rad.add(b, sp, d, an); }
const rled = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); rled.position.set(0.11, 0.08, 0.09); rad.add(rled);
// shelves of plain coloured boxes
const rr = rng(42), PAL = [0xe0563a, 0xf2b632, 0x3aa6a0, 0x5a78c8, 0xe8e0cc, 0x9a4fa0, 0x5fae57];
function shelf(x, z, ry, n = 4) { const g = new THREE.Group(); const b = box(2.2, 1.7, 0.12, 0x59626c); b.position.y = 0.85; g.add(b); for (let k = 0; k < n; k++) { const y = 0.15 + k * 0.42; const s = box(2.2, 0.04, 0.42, 0x8d98a2, 0.01); s.position.set(0, y, 0.24); g.add(s); let px = -1.0; while (px < 0.95) { const w = 0.14 + rr() * 0.12, h = 0.18 + rr() * 0.14; const c = box(w, h, 0.2, PAL[Math.floor(rr() * PAL.length)], 0.009); c.position.set(px + w / 2, y + 0.02 + h / 2, 0.28); g.add(c); px += w + 0.045; } } add(g, x, 0, z, ry, store); return g; }
shelf(2.4, -3.0, 0); shelf(2.4, -5.6, 0); const sh3 = shelf(-1.0, -7.75, 0);
// cooler (back right)
{ const c = tex(3.2, 2.3, 640, 460, (x, w, h) => { x.fillStyle = '#d8f4ff'; x.fillRect(0, 0, w, h); const q = rng(9); for (let r = 0; r < 4; r++) for (let i = 0; i < 26; i++) { x.fillStyle = ['#e0563a', '#3a7fd0', '#5fae57', '#f2b632', '#9a4fa0'][Math.floor(q() * 5)]; x.fillRect(10 + i * 24, 40 + r * 108, 17, 64); x.fillRect(15 + i * 24, 26 + r * 108, 7, 16); } x.fillStyle = '#39424c'; for (const a of [0, 212, 424, 628]) x.fillRect(a, 0, 12, h); for (let r = 0; r < 4; r++) x.fillRect(0, 104 + r * 108, w, 7); }); add(c, 3.1, 1.3, -7.95, 0, store); c.userData.cool = c.material; store.userData.cooler = c.material; }
// wall clock (back wall, centre-left)
const clock = new THREE.Group(); add(clock, -2.9, 2.62, -7.9, 0, store);
{ const f = ol(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 40), toon(0x222831)); f.rotation.x = Math.PI / 2; clock.add(f); const d = tex(0.76, 0.76, 512, 512, (x, w) => { x.fillStyle = '#fbf6e6'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill(); x.fillStyle = '#15181d'; x.font = '78px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; x.fillText(i, 256 + Math.sin(a) * 195, 262 - Math.cos(a) * 195); } }, { transparent: true }); d.position.z = 0.05; clock.add(d); }
const hand = (l, w, c, z) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.01), new THREE.MeshBasicMaterial({ color: c })); m.position.y = l / 2 - 0.03; g.add(m); g.position.z = z; clock.add(g); return g; };
const hh = hand(0.2, 0.036, 0x15181d, 0.065), mh = hand(0.3, 0.024, 0x15181d, 0.075), sh = hand(0.31, 0.01, 0xe0362b, 0.085);
const setClock = (h, t) => { hh.rotation.z = -(h / 12) * Math.PI * 2; mh.rotation.z = -(h % 1) * Math.PI * 2; sh.rotation.z = -Math.floor(t * 2) / 60 * Math.PI * 2; };
// generator (back-left corner)
const gen = new THREE.Group(); add(gen, -4.0, 0, -6.9, 0.5, store); let needle;
{ const b = box(1.1, 0.6, 0.6, 0xf2b632); b.position.y = 0.45; const e = box(0.5, 0.42, 0.66, 0x333a44); e.position.set(-0.22, 0.45, 0.02); for (const s of [-1, 1]) { const w = ol(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 18), toon(0x1a1c20)); w.rotation.x = Math.PI / 2; w.position.set(s * 0.4, 0.14, 0.3); gen.add(w); } const cap = ol(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), toon(0xc8412c)); cap.position.set(0.28, 0.8, 0); gen.add(b, e, cap);
  const g = tex(0.34, 0.24, 340, 240, (x, w, h) => { x.fillStyle = '#fbf6e6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#15181d'; x.lineWidth = 9; x.beginPath(); x.arc(w / 2, h - 30, 130, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); x.strokeStyle = '#e0362b'; x.lineWidth = 15; x.beginPath(); x.arc(w / 2, h - 30, 130, Math.PI * 1.12, Math.PI * 1.3); x.stroke(); x.fillStyle = '#15181d'; x.font = '54px Anton'; x.textAlign = 'center'; x.fillText('E', 44, 210); x.fillText('F', w - 44, 210); x.font = '34px Anton'; x.fillText('FUEL', w / 2, 175); }); g.position.set(0.27, 0.48, 0.312); gen.add(g);
  needle = new THREE.Group(); const n = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.13, 0.006), new THREE.MeshBasicMaterial({ color: 0xe0362b })); n.position.y = 0.06; needle.add(n); needle.position.set(0.27, 0.39, 0.322); gen.add(needle); }

// ---------- outside ----------
const gT = canvasTex(256, 256, x => { x.fillStyle = '#3a4152'; x.fillRect(0, 0, 256, 256); const q = rng(3); for (let i = 0; i < 900; i++) { x.fillStyle = q() > 0.5 ? '#434b5e' : '#323847'; x.fillRect(q() * 256, q() * 256, 3, 3); } }); gT.wrapS = gT.wrapT = THREE.RepeatWrapping; gT.repeat.set(14, 14);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), toon(0xffffff, { map: gT })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.01, 45); scene.add(ground);
const g2 = ground.clone(); g2.position.z = -53; g2.position.y = -0.03; scene.add(g2);
const canopy = new THREE.Group(); scene.add(canopy); { const r = box(9, 0.45, 4.6, 0xe8e0cc, 0.03); r.position.set(0, 4.0, 8.2); const s = box(9.05, 0.16, 4.65, 0xe0563a, 0.0); s.position.set(0, 3.95, 8.2); canopy.add(r, s); for (const x of [-3.2, 3.2]) { const p = box(0.24, 4, 0.24, 0xb9bfc4); p.position.set(x, 2, 8.2); canopy.add(p); } }
const pumpT = [0, 1, 2, 3].map(hr => canvasTex(200, 248, (c, w, h) => { c.fillStyle = '#f0e4c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c2a22'; c.fillRect(20, 24, w - 40, 84); c.fillStyle = '#7dffb0'; c.font = '62px Anton'; c.textAlign = 'center'; c.fillText(['12:00', '1:00', '2:00', '3:00'][hr], w / 2, 90); c.fillStyle = '#e0563a'; c.fillRect(24, 136, 66, 84); c.fillStyle = '#3aa6a0'; c.fillRect(110, 136, 66, 84); })); const pumpM = new THREE.MeshBasicMaterial({ map: pumpT[0] });
function pump(x) { const g = new THREE.Group(); const isl = box(1.2, 0.14, 0.9, 0x9aa0a8); isl.position.y = 0.07; const b = box(0.7, 1.55, 0.45, 0xe0563a); b.position.y = 0.9; const top = box(0.76, 0.3, 0.5, 0xf0e4c8); top.position.y = 1.78; g.add(isl, b, top); for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), pumpM); f.position.set(0, 1.2, s * 0.235); f.rotation.y = s > 0 ? 0 : Math.PI; g.add(f); } const hose = ol(new THREE.TorusGeometry(0.27, 0.028, 8, 24, Math.PI), toon(0x15181d), 0.008); hose.position.set(0.38, 0.95, -0.05); hose.rotation.z = Math.PI; g.add(hose); const nz = box(0.07, 0.26, 0.1, 0x2a2f38, 0.01); nz.position.set(0.42, 1.12, -0.05); g.add(nz); add(g, x, 0, 8.2); return g; }
pump(-1.5); pump(1.7);
const sign = new THREE.Group(); { const p = box(0.18, 5, 0.18, 0x9aa0a8); p.position.y = 2.5; const s = tex(2.0, 1.5, 512, 384, (x, w, h) => { x.fillStyle = '#c8412c'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3d6'; x.fillRect(16, 16, w - 32, h - 32); x.fillStyle = '#c8412c'; x.textAlign = 'center'; x.font = '150px Anton'; x.fillText('LAST', w / 2, 175); x.fillText('STOP', w / 2, 335); }, { side: THREE.DoubleSide }); s.position.y = 5.2; sign.add(p, s); sign.userData.m = s.material; } add(sign, 5.6, 0, 6.5);
const q = rng(17); for (let i = 0; i < 34; i++) { const h = 5 + q() * 5; const c = new THREE.Mesh(new THREE.ConeGeometry(1.5 + q(), h, 7), new THREE.MeshBasicMaterial({ color: 0x0a1220 })); c.position.set(-24 + i * 1.45 + q(), h / 2 - 0.3, 21 + q() * 6); scene.add(c); }
const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, i) => i % 3 === 0 ? (q() - 0.5) * 140 : i % 3 === 1 ? 9 + q() * 45 : 40 + q() * 20), 3)), new THREE.PointsMaterial({ color: 0xbcd0ff, size: 0.16, fog: false })); scene.add(stars);
// store front seen from outside: roof
add(box(10.4, 0.5, 8.4, 0x2c4f55, 0.03), 0, 3.62, -4, 0);

// ---------- cast ----------
const hero = person({ top: 0x2f9a8f, apron: 0xf2b632, legs: 0x2b3448, hat: 0xe0563a, skin: '#d9a273' }); scene.add(hero); const HJ = hero.userData.J; const hb = blob(0.5, 0.55); scene.add(hb);
const flash = new THREE.Group(); { const b = ol(new THREE.CylinderGeometry(0.035, 0.03, 0.24, 14), toon(0x2a2f38), 0.008); b.rotation.x = Math.PI / 2; const hd = ol(new THREE.CylinderGeometry(0.06, 0.04, 0.08, 16), toon(0xf2b632), 0.008); hd.rotation.x = -Math.PI / 2; hd.position.z = -0.15; const ln = new THREE.Mesh(new THREE.CircleGeometry(0.052, 18), new THREE.MeshBasicMaterial({ color: 0xfffbe0, side: THREE.DoubleSide })); ln.position.z = -0.195; flash.add(b, hd, ln); } HJ.handR.add(flash); flash.rotation.x = -Math.PI / 2;
const can = new THREE.Group(); { const b = box(0.34, 0.36, 0.18, 0xd4281c, 0.012); b.position.y = -0.27; const h = box(0.2, 0.04, 0.05, 0xd4281c, 0.01); h.position.y = -0.03; const s = ol(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10), toon(0xf2b632), 0.008); s.position.set(-0.2, -0.06, 0); s.rotation.z = 0.7; can.add(b, h, s); } HJ.handL.add(can);
const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
const beamG = new THREE.ConeGeometry(1.9, 7, 28, 1, true); beamG.translate(0, -3.5, 0); beamG.rotateX(-Math.PI / 2); const beam = new THREE.Mesh(beamG, beamM); scene.add(beam); // opens toward -z before lookAt fix below
const WS = Array.from({ length: 7 }, (_, i) => { const w = watcher(i + 1); scene.add(w); const b = blob(0.5, 0.5); scene.add(b); w.userData.b = b; return w; });
const palm = new THREE.Group(); { const sk = toon(0xb9c4bf); const pb = ol(new THREE.SphereGeometry(0.075, 18, 12), sk, 0.01); pb.scale.set(1, 1.15, 0.35); palm.add(pb); [-0.42, -0.14, 0.14, 0.4].forEach((a, i) => { const f = ol(new THREE.CapsuleGeometry(0.017, [0.11, 0.14, 0.135, 0.1][i], 4, 10), sk, 0.008); f.position.set(Math.sin(a) * 0.15, Math.cos(a) * 0.15, 0); f.rotation.z = -a; palm.add(f); }); const th = ol(new THREE.CapsuleGeometry(0.019, 0.07, 4, 10), sk, 0.008); th.position.set(-0.1, 0.0, 0); th.rotation.z = 1.0; palm.add(th); } palm.scale.setScalar(1.25); scene.add(palm);
// four standing stages, closer each time (x, z)
const ST = [
  [[-2.4, 12.6], [-1.5, 14], [-0.5, 12.2], [0.3, 13.6], [1.1, 12.4], [2.0, 14], [2.9, 12.8]],
  [[-2.5, 6.4], [-1.65, 7.0], [-0.75, 5.8], [0.15, 6.9], [1.0, 5.9], [1.9, 6.8], [2.7, 6.1]],
  [[-2.5, 3.3], [-1.7, 4.0], [-0.85, 2.9], [0.05, 3.9], [0.95, 3.0], [1.8, 3.9], [2.6, 3.2]],
  [[-2.55, 0.8], [-1.75, 1.35], [-0.95, 0.72], [-0.1, 1.4], [0.85, 0.8], [1.65, 1.4], [2.45, 0.8]]];
const ARMS = [[0, 0], [0.5, 0], [0, 0.3], [0.2, 0.2], [0, 0], [0, 0.6], [0.25, 0]];
const place = (i, x, z, ry = 0, p = {}, vis = true) => { const w = WS[i]; w.visible = w.userData.b.visible = vis; w.position.set(x, 0, z); w.rotation.y = ry; w.userData.b.position.set(x, 0.013, z); w.pose({ armL: ARMS[i][0], armR: ARMS[i][1], headZ: (w.userData.r - 0.5) * 0.35, ...p }); };
const stage = (s, extra = {}) => ST[s].forEach(([x, z], i) => place(i, x, z, 0, extra));
const outAround = (cx, cz, list) => WS.forEach((w, i) => { const l = list[i]; if (!l) return place(i, 0, 60, 0, {}, false); place(i, cx + l[0], cz + l[1], Math.atan2(-(-l[0]), -(-l[1])) + (l[2] || 0), l[3] || {}); });
const heroAt = (x, z, ry, mood, p = {}) => { hero.visible = hb.visible = true; hero.position.set(x, 0, z); hero.rotation.y = ry; hb.position.set(x, 0.014, z); if (hero.userData.m !== mood) { hero.userData.setMood(mood); hero.userData.m = mood; } hero.pose(p); };
const fl = (t, seq) => { for (const [a, b, v] of seq) if (t >= a && t < b) return v; return 1; };
const PI = Math.PI, NIGHT = 3;
// Every shot sets the stage itself: { c:[from,to,look,fov], L: store light, T: flashlight 0..1 }
const breath = t => Math.sin(t * 5) * 0.02;
// flashlight sweep: the lit side is frozen, the dark side has moved each time the beam comes back
const sweep = (scr, dl, dr, u) => { const side = -scr, Z = 9.6; // facing +z, screen left is +x
  const up = { armL: 1.3, armR: 1.1, elL: 0.3, elR: 0.3, lean: 0.12 }; outAround(0, Z, [[0.95, dl, 0, up], [1.75, dl + 1.0, 0, {}], [-0.95, dr, 0, up], [-1.75, dr + 1.0, 0, {}], [-3, 7], [3, 7], [0, 8]]); hero.visible = hb.visible = false; const a = side * (1.2 - 0.9 * Math.max(0, 1 - u / 0.18)); return { c: [[0, 1.68, Z - 0.5], [side * 0.12, 1.68, Z - 0.35], [side * 0.3, 1.5, Z + 4.6], 58], L: 0.35, T: 1, aim: [a, 1.55, Z + 4], from: [0.2 * side, 1.3, Z - 0.4] }; };
const S = {
  door_flick(t, u) { const near = u > 0.2; stage(near ? 3 : 2, { lean: 0.06 }); hero.visible = hb.visible = false; place(3, 0.0, near ? 0.42 : 1.7, 0, { armL: 0.2, armR: 0.2, headZ: 0.22, lean: 0.12 });
    return { c: [[0.0, 1.75, -2.9], [0.0, 1.78, -1.9], [0.0, 1.8, 0.6], 50], L: fl(u, [[0.1, 0.24, 0.05], [0.5, 0.58, 0.2], [0.8, 0.86, 0.15]]), spillB: 2 }; },
  face_shocked(t, u) { stage(3); heroAt(0, -2.4, 0, 'shocked', { headX: 0.05, armL: 0.5, elL: 1.6, armR: 0.5, elR: 1.6, y: breath(t) }); hero.rotation.y = 0; return { c: [[0.75, 1.75, -4.4], [0.45, 1.75, -3.75], [0.05, 1.68, -2.4], 40], L: fl(u, [[0.3, 0.38, 0.25]]), face: 1 }; },
  steps(t, u, k) { const s = Math.min(3, Math.floor(k * 4)); stage(s); hero.visible = hb.visible = false; const f = (k * 4) % 1; return { c: [[0, 1.9, -4.8], [0, 1.7, -4.2], [0, 1.35, 4], 50], L: f > 0.82 ? 0.04 : f < 0.1 && k > 0.05 ? 0.5 : 1, spillB: 2.5 }; },
  row() { stage(2); hero.visible = hb.visible = false; return { c: [[0.05, 2.2, 12.6], [0.05, 2.1, 11.8], [0.05, 1.35, 3], 61], L: 1.1 }; },
  eyes(t, u) { stage(3); hero.visible = hb.visible = false; const dk = u > 0.12 && u < 0.95; if (dk) WS.forEach((w, i) => place(i, ST[3][i][0] * 0.82, ST[3][i][1] - 0.1, 0)); return { c: [[0, 1.75, -5.0], [0, 1.75, -4.4], [0, 1.6, 1], 46], L: dk ? 0 : 0.9, dark: dk, deep: dk }; },
  note() { stage(2); hero.visible = hb.visible = false; return { c: [[-2.35, 1.75, -1.75], [-2.5, 1.6, -2.15], [-2.55, 1.45, -2.95], 34], L: 1 }; },
  counter(t) { stage(2); heroAt(-2.35, -3.85, PI, 'scared', { headX: -0.15, armL: 0.7, elL: 0.5, armR: 0.7, elR: 0.5, y: breath(t) }); return { c: [[-1.1, 1.75, -0.8], [-1.35, 1.7, -1.2], [-2.35, 1.4, -3.6], 44], L: 1 }; },
  clock3(t) { stage(2); hero.visible = hb.visible = false; return { c: [[-2.6, 2.2, -5.0], [-2.75, 2.4, -5.6], [-2.9, 2.66, -7.9], 34], L: 1, clk: 3 }; },
  lights_die(t, u, k) { stage(k < 0.5 ? 2 : 3); heroAt(0.05, -3.6, PI, 'shocked', { armL: 0.4, elL: 1.2, armR: 0.4, elR: 1.2 }); return { c: [[1.0, 1.8, -7.2], [0.7, 1.7, -6.6], [-0.35, 1.45, 0], 52], L: k < 0.28 ? 1 : k < 0.36 ? 0.2 : k < 0.42 ? 0.8 : 0.03, clk: 3 }; },
  generator(t, u, k) { stage(3); const p = Math.max(0, Math.sin(u * 9)); heroAt(-3.05, -6.05, 0.95, 'determined', { lean: 0.55 - p * 0.35, armR: 1.3 - p * 0.9, elR: 0.2 + p * 1.3, armL: 0.5, elL: 0.6, legL: 0.25, legR: -0.2 }); return { c: [[-4.55, 1.55, -3.6], [-4.6, 1.5, -3.95], [-3.55, 1.05, -6.4], 46], L: k < 0.62 ? 0.05 : k < 0.7 ? 1 : k < 0.75 ? 0.3 : 1, R: k < 0.62 ? 1 : 0, fuel: 1 }; },
  gauge_full(t, u, k) { stage(3); hero.visible = hb.visible = false; return { c: [[-3.0, 0.85, -5.25], [-3.12, 0.76, -5.45], [-3.62, 0.56, -6.76], 32], L: 1, fuel: Math.min(1, k * 2.2) }; },
  hand(t, u, k) { stage(3); place(2, -0.62, 0.62, 0, { armL: 0, headX: 0.05, lean: 0.12 }); hero.visible = hb.visible = false; if (u > 0.55) { palm.visible = true; palm.position.set(0.02, 1.62, 0.05); HJ && WS[2].pose({ armL: 1.5, elL: 0.3, lean: 0.12 }); } return { c: [[0.1, 1.65, -2.2], [-0.05, 1.7, -1.35], [-0.28, 1.72, 0.3], 44], L: fl(u, [[0.42, 0.56, 0.05]]), clk: 4 }; },
  smile(t, u, k) { stage(3); WS.forEach(w => w.userData.smile(true)); hero.visible = hb.visible = false; place(3, 0.05, 0.62, 0, { lean: 0.12, headZ: 0.3 }); return { c: [[0.15, 1.95, -2.2], [0.07, 1.92, -1.1], [0.05, 1.86, 0.6], 44], L: 1, smile: 1 }; },
  clock6(t, u, k) { stage(3); hero.visible = hb.visible = false; return { c: [[-2.6, 2.2, -5.0], [-2.75, 2.4, -5.6], [-2.9, 2.66, -7.9], 34], L: 1, clk: lerp(5.75, 6, Math.min(1, k * 1.6)) }; },
  face_happy(t, u) { stage(3); heroAt(-1.1, -4.4, 0, 'happy', { armL: 2.7, elL: 0.5, armR: 2.7, elR: 0.5, y: Math.abs(Math.sin(u * 8)) * 0.05 }); return { c: [[-0.75, 1.5, -7.0], [-0.85, 1.55, -6.5], [-1.1, 1.62, -4.4], 46], L: 1, face: 1 }; },
  window_dark(t, u, k) { stage(3); WS.forEach(w => w.userData.smile(true)); heroAt(-0.35, -2.7, PI, 'scared', { headY: Math.sin(u * 2) * 0.25, y: breath(t) }); return { c: [[-0.1, 1.75, -6.6], [-0.2, 1.7, -5.3], [-0.2, 1.65, 0.5], 50], L: 1, smile: 1 }; },
  radio(t, u) { stage(3); hero.visible = hb.visible = false; rled.visible = Math.sin(u * 22) > 0; return { c: [[-3.2, 1.6, -1.2], [-3.3, 1.5, -1.5], [-3.64, 1.24, -3.05], 36], L: 0.85 }; },
  clock_real(t, u, k) { stage(3); hero.visible = hb.visible = false; return { c: [[-2.6, 2.2, -5.0], [-2.75, 2.4, -5.6], [-2.9, 2.66, -7.9], 34], L: 0.85, clk: 6 - 3 * Math.min(1, k * 1.5) }; },
  face_shocked2(t, u) { stage(3); heroAt(0, -2.6, 0, 'shocked', { headX: 0.05, armL: 1.5, elL: 2.1, armR: 1.5, elR: 2.1, y: breath(t) }); return { c: [[-0.8, 1.7, -4.7], [-0.5, 1.72, -4.0], [0, 1.66, -2.6], 40], L: fl(u, [[0.4, 0.5, 0.3], [0.8, 0.86, 0.3]]), face: 1 }; },
  gauge_empty(t, u, k) { stage(3); hero.visible = hb.visible = false; return { c: [[-3.0, 0.85, -5.25], [-3.12, 0.76, -5.45], [-3.62, 0.56, -6.76], 32], L: fl(u, [[0.5, 0.58, 0.3], [1.0, 1.1, 0.2]]), fuel: 0.18 * (1 - k) }; },
  outside_wide(t, u, k) { outAround(0, 0, [[-2.6, 3.0], [-1.6, 5.2], [3.0, 2.6], [2.6, 5.0], [-3.1, 6.8], [0.2, 11], [3.4, 8]]); heroAt(1.15, -1.0 + k * 0.9, PI, 'scared', { ...runPose(t, 6, 0.35), armR: 1.3, elR: 0.1 }); return { c: [[-0.6, 2.7, 15], [-0.4, 2.4, 13.2], [0.4, 1.7, 0], 42], L: 0.9, flash: 1, can: 1, doorO: 1 }; },
  walk_out(t, u, k) { const z = 1.0 + k * 1.6; WS.forEach((w, i) => place(i, [-1.7, 3.3, -2.6, 3.9, -3.2, 4.4, 2.6][i], [3.4, 3.0, 5.2, 5.4, 7.4, 7.6, 1.0][i], 0)); WS.forEach(w => w.rotation.y = Math.atan2(w.position.x - 1, w.position.z - z)); heroAt(1.0, z, PI, 'scared', { ...runPose(t, 6, 0.38), armR: 1.35, elR: 0.1, headY: Math.sin(u * 3) * 0.35 }); return { c: [[1.7, 1.75, z + 4.0], [1.5, 1.7, z + 3.3], [0.95, 1.35, z], 46], L: 0.75, T: 1, aim: [1 + Math.sin(u * 2) * 1.2, 1.2, z + 7], flash: 1, can: 1, doorO: 1 }; },
  beam_a(t, u, k) { const z = 4.6; outAround(0, z, [[-0.35, 3.2, 0, { armL: 1.4, elL: 0.3 }], [1.3, 3.8], [-1.6, 3.9], [-2.6, 5], [2.6, 4.8], [0.5, 6.4], null]); heroAt(0.8, z - 0.9, PI, 'determined', { armR: 1.5, elR: 0.05 }); return { c: [[0.0, 2.15, z - 4.0], [0.0, 2.05, z - 3.5], [0.05, 1.35, z + 3], 48], L: 0.6, T: 1, aim: [-0.4, 1.5, z + 3.2], flash: 1, can: 1 }; },
  beam_b(t, u, k) { const z = 4.6, st = Math.floor(k * 3); const A = { legL: st % 2 ? 0.55 : -0.45, legR: st % 2 ? -0.45 : 0.55, armL: 1.3 }; outAround(0, z, [[-0.35, 3.2, 0, { armL: 1.4, elL: 0.3 }], [1.5 - st * 0.25, 3.7 - st * 0.95, 0, A], [-1.6 + st * 0.2, 3.9 - st * 1.0, 0, A], [-2.6, 5], [2.6, 4.8], [0.5, 6.4], null]); heroAt(0.55, z - 0.9, PI, 'scared', { armR: 1.5, elR: 0.05, headY: -0.7 }); return { c: [[0.0, 2.15, z - 4.0], [0.0, 2.1, z - 3.7], [0.05, 1.35, z + 3], 50], L: 0.6, T: 1, aim: [-0.4, 1.5, z + 3.2], flash: 1, can: 1 }; },
  cooler(t, u, k) { stage(3); heroAt(1.75, -7.0, -0.75, 'scared', { armL: 0.3, armR: 0.3, y: breath(t) }); return { c: [[0.2, 1.75, -5.2], [0.45, 1.7, -5.55], [2.6, 1.3, -7.9], 50], L: fl(u, [[0.7, 0.8, 0.3], [1.2, 1.28, 0.2]]), fuel: 0.1 }; },
  cooler_face(t, u, k) { stage(3); heroAt(0.95, -6.25, -0.8, 'shocked', { headX: 0.05, armL: 0.4, elL: 1.3, armR: 0.4, elR: 1.3, y: breath(t) }); return { c: [[2.85, 1.7, -7.8], [2.6, 1.7, -7.6], [0.95, 1.6, -6.25], 40], L: fl(u, [[0.25, 0.4, 0.15], [0.7, 0.95, 0.08], [1.3, 1.4, 0.2]]) }; },
  sweep_a(t, u, k) { return sweep(-1, 4.6, 4.6, u); }, sweep_b(t, u, k) { return sweep(1, 4.3, 3.5, u); }, sweep_c(t, u, k) { return sweep(-1, 3.0, 3.2, u); },
  fill(t, u, k) { const st = Math.floor(k * 2.99); outAround(0.4, 8.2, [[-1.9 + st * 0.1, -4.2 + st * 0.55], [-1.1, -5.2 + st * 0.7], [-0.25, -4.4 + st * 0.6], [0.55, -5.4 + st * 0.7], null, null, null]); heroAt(0.75, 8.3, -PI / 2, 'scared', { lean: 0.2, armL: 1.1, elL: 0.2, armR: 1.2, elR: 0.5, headY: 0.9 }); return { c: [[-0.1, 1.75, 13.2], [0.0, 1.7, 12.5], [0.3, 1.3, 7.5], 38], L: 0.9, can: 1 }; },
  fill_close(t, u, k) { const st = Math.floor(k * 2.99); outAround(0.2, 5.6, [[-0.8, -1.7 + st * 0.35], [0.0, -2.0 + st * 0.5], [0.85, -1.6 + st * 0.35], [-1.5, -2.2], null, null, null]); heroAt(0.2, 5.9, PI, 'scared', { headY: 0.0, y: breath(t) }); return { c: [[0.55, 1.62, 8.0], [0.45, 1.65, 7.7], [0.15, 1.62, 5.9], 42], L: 0.65, T: 0, face: 1, flash: 1, can: 1 }; },
  blink(t, u, k) { const st = k < 0.35 ? 0 : k < 0.7 ? 1 : 2; const on = !(k > 0.28 && k < 0.42) && !(k > 0.62 && k < 0.78); outAround(0, 5, [[-0.5, 4.4 - st * 1.0], [0.55, 4.9 - st * 1.1], [-1.5, 5.4 - st * 1.0], [1.6, 5.6 - st], [0.0, 7 - st], [-2.4, 7], [2.5, 7]]); hero.visible = hb.visible = false; return { c: [[0, 1.65, 4.2], [0, 1.65, 4.2], [0, 1.55, 9], 52], L: on ? 0.35 : 0.0, T: on ? 1 : 0, aim: [0, 1.5, 9], from: [0.25, 1.3, 4.3], dark: !on }; },
  run(t, u, k) { const z = 6.6 - k * 3.6; WS.forEach((w, i) => { const a = [[-1.0, 2.2], [0.9, 2.5], [0, 3.1], [-1.9, 3.3], [1.8, 3.7], [-0.7, 4.4], [0.8, 4.9]][i]; place(i, 0.9 + a[0], z + a[1], 0, { ...runPose(t + i * 0.3, 9, 0.6), armL: 1.4, armR: 1.4, elL: 0.2, elR: 0.2 }); }); { const rp = runPose(t, 14, 1); rp.armL *= 0.25; rp.elL = 0.2; heroAt(0.9, z, 0, 'shocked', rp); } return { c: [[1.5, 1.35, z - 3.6], [1.4, 1.35, z - 3.2], [0.85, 1.3, z + 0.6], 50], L: 0.8, flash: 1, can: 1, spillB: 1.5 }; },
  door_block(t, u, k) { WS.forEach((w, i) => i ? place(i, 0, 60, 0, {}, false) : place(0, 1.15, 0.45, PI, { armL: 0.25, armR: 0.25, headZ: 0.28 })); WS[0].userData.smile(true); hero.visible = hb.visible = false; const j = Math.sin(t * 13) * 0.03; return { c: [[1.1 + j, 1.6, 6.4], [1.13 + j, 1.7, 3.0], [1.15, 1.7, 0.4], 46], L: 0.9, T: 1, aim: [1.15, 1.7, 0.4], from: [1.4, 1.3, 6.2 - 3.2 * k], doorO: 1 }; },
  squeeze(t, u, k) { door.visible = false; WS.forEach((w, i) => i ? place(i, [0, -1.0, -2.0, 3.0, 3.8, 0.3, 2.0][i], [0, 3.2, 2.6, 2.6, 3, 4.6, 4.2][i], 0) : place(0, 1.45, 0.35, 0.55, { headZ: 0.12, headX: 0.12, headY: 0.35 })); WS[0].userData.smile(true); heroAt(0.78, lerp(1.6, 0.35, k), -0.25, 'scared', { ...runPose(t, 5, 0.25), armR: 1.5, elR: 1.0, headY: -0.45 }); return { c: [[0.9, 1.75, -3.3], [1.0, 1.75, -2.9], [1.08, 1.5, 0.4], 42], L: 1, flash: 1, can: 1 }; },
  squeeze_face(t, u, k) { door.visible = false; WS.forEach((w, i) => i ? place(i, 0, 60, 0, {}, false) : place(0, 1.44, 0.4, 0.95, { headX: 0.12, headZ: 0.1, lean: 0.08 })); WS[0].userData.smile(true); heroAt(0.86, 0.25, -0.75, 'scared', { headX: -0.1, y: breath(t) + 0.03 }); return { c: [[1.12, 1.8, -1.95], [1.14, 1.82, -1.55], [1.15, 1.76, 0.35], 42], L: 1 }; },
  pour(t, u, k) { stage(3); heroAt(-3.2, -6.05, 0.75, 'determined', { lean: 0.35, armL: 1.35, elL: 0.35, armR: 1.1, elR: 0.7 }); return { c: [[-4.6, 1.55, -3.7], [-4.65, 1.5, -4.0], [-3.6, 1.05, -6.35], 46], L: k < 0.15 ? 0.3 : 0.04, R: 1, can: 1, fuel: k * 0.5 }; },
  lights_on(t, u, k) { ST[3].forEach(([x, z], i) => place(i, x, z, 0, { lean: 0.1 }, i !== 6)); heroAt(-1.0, -4.2, PI, 'calm', { armL: 0.1, armR: 0.1 }); return { c: [[0.9, 1.9, -7.3], [0.7, 1.8, -7.0], [-0.35, 1.5, 0], 52], L: k < 0.25 ? 0.05 : k < 0.33 ? 0.9 : k < 0.42 ? 0.1 : 1 }; },
  count_face(t, u, k) { ST[3].forEach(([x, z], i) => place(i, x, z, 0, {}, i !== 6)); heroAt(-0.2, -2.3, 0, 'calm', { armR: 1.35, elR: 0.5, headY: 0.1, y: breath(t) }); hero.rotation.y = PI; return { c: [[1.0, 1.7, -5.0], [0.8, 1.7, -4.6], [-0.2, 1.55, 0.6], 48], L: 1 }; },
  count(t, u, k, sh) { ST[3].forEach(([x, z], i) => place(i, (x + 0.4) * 0.86, z, 0, {}, i !== 6)); hero.visible = hb.visible = false; const n = Math.min(5, Math.floor(k * 6.3)); return { c: [[0, 1.85, -6.6], [0, 1.85, -6.3], [0, 1.45, 0.8], 58], L: 1, count: n + 1, mark: 5 - n }; },
  behind(t, u, k) { ST[3].forEach(([x, z], i) => place(i, x, z, 0, {}, false)); heroAt(-0.35, -2.2, PI, 'shocked', { y: breath(t) }); place(6, 0.12, -3.05, PI, { lean: 0.1, headZ: -0.25, armL: 1.2, elL: 0.5 }); WS[6].userData.smile(true); return { c: [[-0.5, 1.6, 1.0], [-0.4, 1.66, 0.2], [-0.12, 1.86, -2.3], 44], L: k > 0.86 ? 0 : fl(u, [[0.45, 0.52, 0.3]]), smile6: 1, dark: k > 0.86 }; },
  black(t, u, k) { WS.forEach((w, i) => place(i, [-1.25, -0.6, 0.0, 0.62, 1.2, -0.9, 0.32][i], [-3.2, -2.7, -2.0, -2.8, -3.4, -4.2, -4.0][i], PI, {}, u > i * 0.17)); hero.visible = hb.visible = false; return { c: [[0, 1.75, 1.6], [0, 1.75, 0.9], [0, 1.8, -3], 46], L: 0, dark: 1, blackout: 1 }; },
};
const T0 = q => LINES.find(l => l.text.startsWith(q)).t0, tFour = T0('four a.m'), tFive = T0('five a.m'), tSix = T0('six a.m');
const v2 = new THREE.Vector3();
export function renderFrame(t) {
  const sh = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1]; const u = t - sh.t0, k = Math.min(1, u / Math.max(0.01, sh.t1 - sh.t0));
  WS.forEach(w => w.userData.smile(false)); rled.visible = true; setClock(3, t);
  { const m = pumpT[t < tFour ? 0 : t < tFive ? 1 : t < tSix ? 2 : 3]; if (pumpM.map !== m) { pumpM.map = m; pumpM.needsUpdate = true; } } palm.visible = false; door.visible = true; sign.visible = true;
  const d = S[sh.name](t, u, k, sh); const hum = 1 + Math.sin(t * 61) * 0.015; const L = d.L * hum;
  if (d.clk) setClock(d.clk, t);
  lamp.intensity = 5.2 * L; spill.intensity = 3.4 * L * (d.spillB || 1); panelM.color.setScalar(0.12 + L * 0.95); store.userData.cooler.color.setScalar(0.12 + 0.75 * L); openS.material.color.setScalar(0.15 + 0.9 * L); sign.userData.m.color.setScalar(0.15 + 0.8 * L); note.material.color.setScalar(0.15 + 0.85 * L);
  hemi.intensity = d.blackout ? 0 : d.deep ? 0.06 : 0.42 + 0.5 * L; moon.intensity = d.blackout ? 0 : d.deep ? 0.18 : 0.8; red.intensity = (d.R || 0) * 3.2;
  store.visible = !d.blackout; ground.visible = !d.blackout; stars.visible = !d.blackout; canopy.visible = !d.blackout;
  needle.rotation.z = lerp(0.95, -0.95, d.fuel ?? 1);
  flash.visible = !!d.flash; can.visible = !!d.can; door.rotation.y = d.doorO ? 1.35 : 0;
  const c = d.c; camMove(cam, c[0], c[1], c[2], k, c[3]);
  const T = d.T || 0; torch.intensity = T * 14; beam.visible = T > 0;
  if (T) { scene.updateMatrixWorld(); if (d.from) v2.set(...d.from); else flash.children[2].getWorldPosition(v2); torch.position.copy(v2); torch.target.position.set(...d.aim); beam.position.copy(v2); beam.lookAt(...d.aim); beam.scale.set(1, 1, 1); beamM.opacity = 0.13 * T; }
  renderer.render(scene, cam);
  ctx.globalAlpha = 1; ctx.drawImage(gl, 0, 0); glow(ctx, gl, d.dark ? 0.7 : 0.3);
  const v = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.48, H * 0.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (d.mark !== undefined) { const w = WS[d.mark]; w.updateMatrixWorld(true); w.userData.J.head.getWorldPosition(v2); v2.project(cam); ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc((v2.x + 1) / 2 * W, (1 - v2.y) / 2 * H, 78, 0, 7); ctx.stroke(); }
  const ln = lineAt(t); const lt = t - ln.t0;
  if (d.count) caption(ctx, String(d.count), { size: 210, y: 380, pop: 1 });
  else if (ln.cap) caption(ctx, ln.cap, { y: 300, pop: lt < 0.18 ? 0.8 + 0.25 * Math.max(0, lt) / 0.18 : lt < 0.26 ? 1.05 - 0.05 * (lt - 0.18) / 0.08 : 1 });
  subtitle(ctx, ln.text, { y: 1490 });
}

// Night 3: the rooftops. Rule: stay above the third floor. Pick 1 of 3, every outcome shown; the safe-looking way is the trap; survive.
// New hero (olive jacket, ponytail, backpack), new villains (hunched climbers with amber eyes, stacking up walls), new city set. All drawn in code.
import { THREE, W, H, toon, ol, person, runPose, blob, glow, rng, makeRenderer, caption, subtitle, camMove, canvasTex, lerp, LOOK, shadowRig, handheld, makePost, car } from '../../engine.js';
const TL = await (await fetch(new URL('./timeline.json', import.meta.url))).json();
export const duration = TL.duration; const LINES = TL.lines;
const lineAt = t => LINES.find((l, i) => t >= l.t0 - 0.05 && t < (LINES[i + 1]?.t0 ?? duration + 1) - 0.05) || LINES[0];
const SHOTS = [];
LINES.forEach((l, i) => { const end = i < LINES.length - 1 ? LINES[i + 1].t0 : duration, a = i ? l.t0 : 0, n = l.shots.length; l.shots.forEach((name, j) => SHOTS.push({ name, t0: a + (end - a) * j / n, t1: a + (end - a) * (j + 1) / n, line: l })); });
export const shots = SHOTS;

const { renderer, gl, ctx } = makeRenderer();
const PI = Math.PI, FL = 3;
const FOGN = new THREE.Color(0x3a2c5c), FOGD = new THREE.Color(0xd59a8e);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(FOGN.clone(), 45, 200); scene.background = FOGN.clone();
const cam = new THREE.PerspectiveCamera(45, W / H, 0.05, 900);
const HEMI_N = new THREE.Color(0x9a90f0), HEMI_D = new THREE.Color(0xffd6c4);
const hemi = new THREE.HemisphereLight(HEMI_N.clone(), 0x241634, 1.25); scene.add(hemi);
const MOONL = [-34, 52, 30], RIMN = 0xa8c4ff; const moon = new THREE.DirectionalLight(0xd6dcff, 1.5); moon.position.set(...MOONL); scene.add(moon);
const MOONC = new THREE.Color(0xd6dcff), SUNC = new THREE.Color(0xffb482);
const sun = new THREE.DirectionalLight(0xffa870, 0); sun.position.set(90, 14, -20); scene.add(sun);
const OUT = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
const add = (o, x, y, z, ry = 0, p = scene) => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w, h, d, c, out = 0.02) => ol(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? toon(c, { surf: 0.3 }) : c, out);
const plane = (w, h, W2, H2, draw, opt = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(W2, H2, draw), ...opt }));
const dot = canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const glowSprite = (c, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); m.scale.setScalar(s); return m; };
const P = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---------- sky ----------
const skyTex = stops => canvasTex(8, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const skyN = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#0b0a26'], [0.3, '#221a52'], [0.47, '#5a3a7e'], [0.5, '#7a4a80'], [0.53, '#3a2c5c'], [1, '#3a2c5c']]), side: THREE.BackSide, fog: false, depthWrite: false }));
const skyD = new THREE.Mesh(new THREE.SphereGeometry(590, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#3d4f94'], [0.28, '#8a72b0'], [0.42, '#f29a86'], [0.5, '#ffc98a'], [0.54, '#d59a8e'], [1, '#d59a8e']]), side: THREE.BackSide, fog: false, depthWrite: false, transparent: true, opacity: 0 }));
skyN.renderOrder = skyD.renderOrder = -10; scene.add(skyN, skyD);
const q0 = rng(5); const starG = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i < 700; i++) { const a = q0() * PI * 2, e = 0.12 + q0() * 1.3; p.push(Math.cos(a) * Math.cos(e) * 560, Math.sin(e) * 560, Math.sin(a) * Math.cos(e) * 560); } starG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xd8e0ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); scene.add(stars);
const moonD = plane(1, 1, 256, 256, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#fffbe8'); g.addColorStop(0.42, '#f4ecd0'); g.addColorStop(0.47, 'rgba(240,230,200,.5)'); g.addColorStop(1, 'rgba(200,190,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(180,170,150,.35)'; for (const [a, b, r] of [[100, 110, 18], [150, 140, 12], [120, 160, 9]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }, { transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }); moonD.scale.setScalar(90); scene.add(moonD);
const MOONDIR = new THREE.Vector3(-0.55, 0.42, -0.72).normalize();

// ---------- ground + buildings ----------
const gT = canvasTex(256, 256, x => { x.fillStyle = '#34324a'; x.fillRect(0, 0, 256, 256); const q = rng(3); for (let i = 0; i < 900; i++) { x.fillStyle = q() > 0.5 ? '#3c3a55' : '#2c2a40'; x.fillRect(q() * 256, q() * 256, 3, 3); } }); gT.wrapS = gT.wrapT = THREE.RepeatWrapping; gT.repeat.set(220, 220);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), toon(0xffffff, { map: gT })); ground.rotation.x = -PI / 2; scene.add(ground);
const PALS = ['#6a5a7e', '#7e6452', '#526a80', '#8a7a62', '#4a5268', '#90604e', '#a4aabb', '#5e7262'];
const WALLM = PALS.map((wall, s) => { const q = rng(s * 13 + 7), lit = []; for (let i = 0; i < 16; i++) lit.push(q() < 0.3 ? (q() < 0.8 ? '#ffcf7e' : '#9fd4ff') : null);
  const cell = (x, emis) => { x.fillStyle = emis ? '#000' : wall; x.fillRect(0, 0, 256, 256); if (!emis) { x.fillStyle = 'rgba(0,0,0,.2)'; for (let f = 0; f < 4; f++) x.fillRect(0, f * 64 + 56, 256, 8); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const L = lit[i * 4 + j]; if (emis) { if (L) { x.fillStyle = L; x.fillRect(i * 64 + 14, j * 64 + 10, 36, 40); } } else { x.fillStyle = '#20243a'; x.fillRect(i * 64 + 12, j * 64 + 8, 40, 44); x.fillStyle = L || '#2a3150'; x.fillRect(i * 64 + 14, j * 64 + 10, 36, 40); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i * 64 + 31, j * 64 + 10, 3, 40); } } };
  const map = canvasTex(256, 256, x => cell(x, 0)), em = canvasTex(256, 256, x => cell(x, 1)); for (const t of [map, em]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return toon(0xffffff, { map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 1 }); });
const roofM = toon(0x4c475f, { surf: 0.5, seam: 2.5 }), parM = toon(0x655f7c, { surf: 0.4, seam: 1.5 });
function bldg(cx, cz, w, d, floors, pal = 0, base = 0, props = null, outline = 0.05) {
  const h = floors * FL, g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) { if (f === 2 || f === 3) continue; const fw = f < 2 ? d : w; for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * fw / 10, uv.getY(i) * floors / 4); }
  const m = WALLM[pal]; const b = outline ? ol(g, [m, m, roofM, roofM, m, m], outline) : new THREE.Mesh(g, [m, m, roofM, roofM, m, m]); b.position.set(cx, base + h / 2, cz); scene.add(b);
  const top = base + h;
  if (props) {
    for (const [s, x, z, l] of [[1, 0, d / 2 - 0.15, w], [1, 0, -d / 2 + 0.15, w], [0, w / 2 - 0.15, 0, d], [0, -w / 2 + 0.15, 0, d]]) add(box(s ? l : 0.3, 0.8, s ? 0.3 : l, parM), cx + x, top + 0.4, cz + z);
    for (const [k, x, z] of props) {
      if (k === 'ac') { add(box(1.5, 0.9, 1.1, 0x8a8fa2), x, top + 0.45, z); add(box(0.9, 0.06, 0.9, 0x33364a, 0.01), x, top + 0.93, z); }
      if (k === 'hut') add(box(2.6, 2.7, 2.3, 0x625a76), x, top + 1.35, z);
      if (k === 'vent') { const v = ol(new THREE.CylinderGeometry(0.25, 0.25, 1.2, 12), toon(0x9a9fb0), 0.02); add(v, x, top + 0.6, z); }
      if (k === 'tank') { for (const [a, c] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) add(box(0.12, 1.6, 0.12, 0x3a3040), x + a, top + 0.8, z + c); const tk = ol(new THREE.CylinderGeometry(1.15, 1.15, 1.9, 16), toon(0x7a5640), 0.03); add(tk, x, top + 2.55, z); const cn = ol(new THREE.ConeGeometry(1.25, 0.8, 16), toon(0x5a3e30), 0.03); add(cn, x, top + 3.9, z); }
    }
  }
  return { cx, cz, w, d, top };
}
function skyline(cx, cz, n, seed, rmin, rmax, avoid = () => false) { const q = rng(seed); let made = 0, tries = 0; while (made < n && tries++ < 400) { const a = q() * PI * 2, r = rmin + q() * (rmax - rmin), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (avoid(x, z)) continue; bldg(x, z, 10 + q() * 10, 10 + q() * 10, Math.floor(5 + q() * 18), Math.floor(q() * 6), 0, null, 0); made++; } }

// main block: roofs A and B across an alley, the stranger's roof, the avenue, the hospital
const A = bldg(-11, 0, 10, 16, 5, 0, 0, [['hut', -13.5, 5], ['tank', -12.5, -5], ['ac', -9, 5.5]]);
const B = bldg(1.5, 0, 7, 16, 5, 2, 0, [['ac', 0, 6], ['vent', 4, 6.5], ['ac', -0.6, -7]]);
const Sr = bldg(-4, -26, 10, 8, 6, 3, 0, [['tank', -7.5, -27.5], ['ac', 0, -28]]);
bldg(9, -27, 8, 10, 4, 5, 0, [['ac', 9, -27]]); bldg(-18, -26, 9, 8, 7, 1, 0, []); bldg(-11, 22, 12, 10, 6, 4, 0, []); bldg(3, 22, 9, 10, 4, 1, 0, [['tank', 3, 22]]);
bldg(-22, 2, 9, 14, 8, 5, 0, []); bldg(38, -30, 12, 10, 7, 3, 0, []); bldg(20, 24, 14, 10, 5, 0, 0, [['ac', 20, 24]]);
const wing = bldg(38, -6, 14, 16, 4, 6, 0, [['ac', 42, -11], ['vent', 43, 0]]);
const tower = bldg(52, -6, 14, 18, 12, 6, 0, [['ac', 56, 1]]);
const pad = plane(9, 9, 256, 256, (x, w) => { x.fillStyle = '#4a4e5a'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.strokeStyle = '#ffd23a'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.fillRect(80, 64, 22, 128); x.fillRect(154, 64, 22, 128); x.fillRect(80, 117, 96, 22); }, { transparent: true }); pad.rotation.x = -PI / 2; add(pad, 51, 36.03, -7);
// the hospital: a lit H (never a red cross: that emblem is protected) and a sign on the side that faces the hero, helipad lights on the wing
{ const pm = new THREE.MeshBasicMaterial({ color: 0x1f6ae0 }), wm = new THREE.MeshBasicMaterial({ color: 0xffffff }); add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.4, 6.4), pm), 44.75, 30.2, -6); for (const [h, w, z] of [[4.4, 1.1, -7.4], [4.4, 1.1, -4.6], [1.1, 2.2, -6]]) add(new THREE.Mesh(new THREE.BoxGeometry(0.3, h, w), wm), 44.55, 30.2, z); const sg0 = plane(10.5, 2.1, 1024, 205, (x, w, h) => { x.fillStyle = '#16203a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2f7ff'; x.font = '170px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HOSPITAL', w / 2, h / 2 + 8); }); add(sg0, 44.86, 25.2, -6, -PI / 2); }
const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false })); add(beacon, 58, 37.2, -14.5); const beaconG = glowSprite(0xff3a2a, 7); add(beaconG, 58, 37.2, -14.5); add(box(0.12, 1.2, 0.12, 0x3a3a46), 58, 36.6, -14.5);
for (const [x, z, c] of [[14, 6, 0x6a3a3a], [19, -12, 0x3a4a6a], [25, 3, 0x5a5a3a], [9, -16, 0x4a6a5a]]) add(car(c, true), x, 0, z, (x * 7) % 3);
const signT = (txt, bg, fg, w2 = 256, h2 = 256, size = 200) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `${size}px Anton`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + size * 0.06); };
const sign3 = plane(1.9, 1.9, 256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(255,214,58,.92)'; x.font = '200px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('3', w / 2, h / 2 + 10); }, { transparent: true }); add(sign3, -5.96, 7.4, 4.4, PI / 2);
// street lamps (pool of 4 lights moved per set)
const lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffdab4, 0, 30, 1.1); scene.add(l); return l; });
const LAMPS = { m: [[-4, 6, 9], [13, 7, -1], [24, 7, -10], [-3, 7, -15]], g: [[0, 6, 186], [22, 7, 192], [27, 7, 216], [-6, 7, 205]], b: [[-202, 6, 6], [-195, 6, -4], [-178, 15, 8], [-170, 15, -8]] };
for (const k in LAMPS) for (const [x, y, z] of LAMPS[k]) { const b0 = k === 'b' && y > 10 ? 9 : 0, h = y - b0 + 0.3; add(box(0.18, h, 0.18, 0x2e2e3a), x + 0.6, b0 + h / 2, z); add(box(0.9, 0.12, 0.14, 0x2e2e3a), x + 0.2, y + 0.25, z); add(glowSprite(0xffb060, 2.2), x, y, z); }

// ---------- garage set (G) ----------
const G = [0, 0, 200];
bldg(G[0] - 9, G[2] - 2, 10, 14, 5, 1, 0, [['ac', G[0] - 10, G[2] + 2]]);
const slabM = toon(0x7d798e, { surf: 0.45, seam: 3 }), colM = toon(0x6e6a80, { surf: 0.4 }), rampM = toon(0x7a7690, { surf: 0.4, seam: 2 });
for (let lv = 1; lv <= 4; lv++) { const y = lv * FL; add(box(24, 0.35, 11, slabM, 0.03), G[0] + 10, y, G[2] - 2.5); add(box(24, 0.9, 0.25, toon(0xc8c2d8), 0.02), G[0] + 10, y + 0.55, G[2] - 8); add(box(6, 0.35, 5, slabM, 0.03), G[0] + 19, y, G[2] + 5.5); add(box(6, 0.35, 5, slabM, 0.03), G[0] + 1, y, G[2] + 5.5); }
add(box(6, 0.35, 5, slabM, 0.03), G[0] + 1, 0.1, G[2] + 5.5);
const RAMPS = [0, 1, 2, 3].map(i => { const r = box(12.4, 0.3, 4.6, rampM, 0.03); r.rotation.z = Math.atan2(3, 12); add(r, G[0] + 10, i * 3 + 1.5, G[2] + 5.5, 0); r.rotation.z = Math.atan2(3, 12); return r; });
for (let i = 0; i < 4; i++) for (const x of [-1.6, 4, 10, 16, 21.6]) for (const z of [-7.8, 3, 7.8]) add(box(0.5, 3, 0.5, colM, 0.02), G[0] + x, i * 3 + 1.5, G[2] + z);
const PS = plane(2, 2, 256, 256, signT('P', '#2a5ab8', '#fff'), { side: THREE.DoubleSide }); add(PS, G[0] + 22.3, 10.5, G[2] - 8.3);
const L4 = plane(1.4, 1.4, 256, 256, signT('4', '#ffd23a', '#1a1a1a'), { side: THREE.DoubleSide }); add(L4, G[0] + 4, 13.6, G[2] + 3.3);
for (const [x, z, c] of [[3, -5, 0x8a3a3a], [9, -5.2, 0x3a5a8a], [17, -4.8, 0x5a6a3a], [13, 0.5, 0x6a4a7a]]) add(car(c), G[0] + x, 12.18, G[2] + z, PI / 2);
bldg(G[0] + 32, G[2] - 4, 10, 12, 6, 4, 0, []); bldg(G[0] + 10, G[2] - 22, 14, 10, 7, 0, 0, []); bldg(G[0] + 12, G[2] + 36, 16, 10, 5, 2, 0, []);
skyline(G[0] + 10, G[2], 26, 77, 45, 150);

// ---------- skybridge set (Bo): the far tower sits on a hill ----------
const Bo = [-200, 0, 0];
const tA = bldg(Bo[0] - 10, Bo[2], 10, 12, 8, 3, 0, [['tank', Bo[0] - 12, Bo[2] - 3]]);
const tC = bldg(Bo[0] + 22.5, Bo[2], 10, 12, 6, 5, 9, [['ac', Bo[0] + 22, Bo[2] + 2]]);
const hillM = toon(0x6a6478, { surf: 0.5 }); add(box(60, 9, 80, hillM, 0.04), Bo[0] + 42, 4.5, Bo[2]);
for (let i = 0; i < 10; i++) add(box(1.05, (i + 1) * 0.9, 14, toon(i % 2 ? 0x7a7488 : 0x847e92), 0.015), Bo[0] + 2.5 + i, (i + 1) * 0.45, Bo[2]);
const glassM = new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
const bridge = new THREE.Group(); scene.add(bridge); bridge.position.set(Bo[0], 0, Bo[2]);
{ const fl = box(20, 0.3, 3, toon(0x5a6276)); fl.position.set(5, 15, 0); const rf = box(20, 0.3, 3.2, toon(0x3e4658)); rf.position.set(5, 18.2, 0); bridge.add(fl, rf);
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(20, 3), glassM); g.position.set(5, 16.6, s * 1.5); bridge.add(g); const rail = box(20, 0.12, 0.12, toon(0xb8c0d0), 0.01); rail.position.set(5, 16.1, s * 1.42); bridge.add(rail); }
  for (let x = -5; x <= 15.01; x += 2.5) for (const s of [-1, 1]) { const r = box(0.16, 3.2, 0.16, toon(0x2e3646), 0.012); r.position.set(x, 16.6, s * 1.5); bridge.add(r); }
  const strip = new THREE.Mesh(new THREE.BoxGeometry(19, 0.06, 0.4), new THREE.MeshBasicMaterial({ color: 0xe8f6ff })); strip.position.set(5, 18.02, 0); bridge.add(strip);
  const lob = new THREE.Group(); lob.position.set(16.25, 0, 0); bridge.add(lob); const lf = box(2.5, 0.3, 4, toon(0x5a6276)); lf.position.set(0, 15, 0); const lr = box(2.6, 0.3, 4.2, toon(0x3e4658)); lr.position.set(0, 18.2, 0); lob.add(lf, lr);
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3), glassM); g.position.set(0, 16.6, s * 2); lob.add(g); }
  const lt = new THREE.PointLight(0x9fffc0, 0, 6, 1.4); lt.position.set(16.3, 17.4, 0); bridge.add(lt); bridge.userData.lt = lt; }
const doorM = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
const doors = [-1, 1].map(s => { const d = new THREE.Group(); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.5), doorM); p.rotation.y = PI / 2; d.add(p); const f = box(0.08, 2.55, 0.08, toon(0x2e3646), 0.01); f.position.z = s * 0.42; d.add(f); const hb = box(0.06, 0.06, 0.5, toon(0xb8c0d0), 0.008); hb.position.set(-0.05, 0, -s * 0.1); d.add(hb); bridge.add(d); d.userData.s = s; return d; });
const setDoors = o => doors.forEach(d => d.position.set(14.98, 16.4, d.userData.s * (0.43 + o * 0.95)));
const sg = (txt, w, h, bg, fg, size) => plane(w, h, 512, 256, signT(txt, bg, fg, 512, 256, size), { side: THREE.DoubleSide });
const fs5 = sg('FLOOR 5', 1.6, 0.45, '#1a2a3a', '#e8f6ff', 150); fs5.position.set(-4.9, 17.6, 0); fs5.rotation.y = PI / 2; bridge.add(fs5);
const fs2 = sg('FLOOR 2', 1.6, 0.45, '#3a1a1a', '#ffd8d0', 150); fs2.position.set(14.9, 17.85, 0); fs2.rotation.y = -PI / 2; bridge.add(fs2);
const big5 = plane(3, 3, 256, 256, signT('5', 'rgba(0,0,0,0)', '#ffd23a'), { transparent: true }); big5.position.set(-4.95, 16.4, 3.2); big5.rotation.y = PI / 2; bridge.add(big5);
const big2 = plane(3, 3, 256, 256, signT('2', 'rgba(0,0,0,0)', '#ff6a4a'), { transparent: true }); big2.position.set(17.46, 16.4, 3.4); big2.rotation.y = -PI / 2; bridge.add(big2);
skyline(Bo[0] + 10, Bo[2], 26, 91, 50, 150, (x, z) => x > Bo[0] + 12 && Math.abs(z - Bo[2]) < 40);

skyline(20, -5, 46, 33, 60, 170, (x, z) => x > 28 && x < 70 && z > -40 && z < 20);

// ---------- crane on roof B ----------
const latT = canvasTex(128, 128, x => { x.clearRect(0, 0, 128, 128); x.lineCap = 'square'; for (const [c, w] of [['#16120c', 20], ['#f2b632', 10]]) { x.strokeStyle = c; x.lineWidth = w; x.strokeRect(6, 6, 116, 116); x.beginPath(); x.moveTo(8, 8); x.lineTo(120, 120); x.moveTo(120, 8); x.lineTo(8, 120); x.stroke(); } }); latT.wrapS = latT.wrapT = THREE.RepeatWrapping;
const latM = toon(0xffffff, { map: latT, alphaTest: 0.5, side: THREE.DoubleSide });
const lattice = (w, h, d, ru, rv) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); return new THREE.Mesh(g, latM); };
const CR = [3, 15, -5]; const crane = new THREE.Group(); add(crane, CR[0], CR[1], CR[2]);
crane.add(P(lattice(1.3, 12.5, 1.3, 1, 10), 0, 6.25, 0));
const slew = new THREE.Group(); slew.position.y = 12.5; crane.add(slew);
{ const jib = lattice(35, 1.0, 1.0, 35, 1); jib.position.set(11.5, 0, 0); jib.geometry = (() => { const g = new THREE.BoxGeometry(35, 1, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (i < 8 ? 1 : 35), uv.getY(i)); return g; })(); slew.add(jib);
  const walk = box(35, 0.06, 0.5, toon(0x3a3028), 0.008); walk.position.set(11.5, 0.53, 0); slew.add(walk);
  const cab = box(1.8, 1.5, 1.6, toon(0xf2b632)); cab.position.set(0.2, -1.2, -1.3); slew.add(cab); const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshBasicMaterial({ color: 0x9fd8ff })); win.position.set(0.2, -1.0, -2.12); win.rotation.y = PI; slew.add(win);
  for (let i = 0; i < 3; i++) { const cw = box(1.4, 1.1, 1.3, toon(0x9a9aa8)); cw.position.set(-4.2 + i * 1.45, -0.9, 0); slew.add(cw); }
  const apex = lattice(0.9, 4.5, 0.9, 1, 4); apex.position.set(0, 2.75, 0); slew.add(apex);
  const tie = (x) => { const L = Math.hypot(x, 4.5), m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, L, 5), toon(0x2a2a30)); m.position.set(x / 2, 2.75 + 0.0, 0); m.rotation.z = Math.atan2(x, 4.5) * -1 + 0; m.rotation.z = -Math.atan2(x, 4.5); m.position.y = 2.75; slew.add(m); };
  tie(-6); tie(28);
  const trolley = box(1.1, 0.4, 1.2, toon(0x3a3a46)); trolley.position.set(26.5, -0.7, 0); slew.add(trolley); }
const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), toon(0x1a1a20)); scene.add(cable);
const hook = new THREE.Group(); { const b = box(0.8, 0.7, 0.55, toon(0xf2b632), 0.02); b.position.y = 0.35; const hk = ol(new THREE.TorusGeometry(0.22, 0.06, 8, 16, PI * 1.3), toon(0x2a2a30), 0.012); hk.position.y = -0.2; hk.rotation.z = PI * 0.85; hook.add(b, hk); } scene.add(hook);
const setHook = (x, y, z, sw = 0) => { const top = new THREE.Vector3(CR[0] + 26.5, CR[1] + 12.5 - 0.9, z); hook.position.set(x, y, z); hook.rotation.z = sw; const bt = new THREE.Vector3(x, y + 0.7, z), m = top.clone().add(bt).multiplyScalar(0.5); cable.position.copy(m); cable.scale.set(1, top.distanceTo(bt), 1); cable.lookAt(bt); cable.rotateX(PI / 2); };
const HOOKX = CR[0] + 26.5;

// ---------- helicopter ----------
const heli = new THREE.Group(); scene.add(heli); const rotor = new THREE.Group();
{ const bM = toon(0x2c3448); const body = ol(new THREE.CapsuleGeometry(1.2, 2.4, 6, 16), bM, 0.03); body.rotation.z = PI / 2; const glassH = ol(new THREE.SphereGeometry(1.05, 16, 10), toon(0x8fd0ff), 0.02); glassH.position.set(-1.6, 0.15, 0); const tail = ol(new THREE.CylinderGeometry(0.22, 0.35, 5, 10), bM, 0.02); tail.rotation.z = PI / 2; tail.position.set(3.8, 0.4, 0); const fin = box(0.9, 1.4, 0.12, bM); fin.position.set(6.1, 0.9, 0); heli.add(body, glassH, tail, fin);
  for (const s of [-1, 1]) { const sk = box(4.2, 0.12, 0.12, toon(0x1a1e28), 0.01); sk.position.set(-0.2, -1.65, s * 0.95); heli.add(sk); for (const x of [-1.3, 0.9]) { const st = box(0.1, 0.5, 0.1, toon(0x1a1e28), 0.01); st.position.set(x, -1.4, s * 0.95); heli.add(st); } }
  for (const a of [0, PI / 2]) { const bl = box(11, 0.06, 0.4, toon(0x15181f), 0.01); bl.rotation.y = a; rotor.add(bl); } rotor.position.y = 1.55; heli.add(rotor);
  const stripe = box(2.6, 0.25, 2.5, toon(0xe0563a), 0.0); stripe.position.set(0.4, -0.1, 0); heli.add(stripe);
  const lad = new THREE.Group(); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 6, 5), toon(0xd8c8a0)); r.position.set(-0.4, -4.6, s * 0.25); lad.add(r); } for (let i = 0; i < 12; i++) { const rg = box(0.06, 0.06, 0.55, toon(0xd8c8a0), 0.006); rg.position.set(-0.4, -1.9 - i * 0.48, 0); lad.add(rg); } heli.add(lad); heli.userData.lad = lad;
  const hl = glowSprite(0xfff4d8, 4); hl.position.set(-2.3, -0.6, 0); heli.add(hl); }
const spot = new THREE.SpotLight(0xfff0d0, 0, 40, 0.35, 0.5, 0.8); scene.add(spot, spot.target);

// ---------- the horde: instanced climbers (merged body, outline, glowing eyes) ----------
function merge(parts) { const pos = [], nor = [], col = []; for (const [g0, c, m] of parts) { const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }
const Mx = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const SKIN = new THREE.Color('#8fb08a'), SHIRT = new THREE.Color('#6e6884'), PANTS = new THREE.Color('#34384c');
const zParts = [[new THREE.CapsuleGeometry(0.1, 0.62, 3, 8), PANTS, Mx(-0.11, 0.42, 0)], [new THREE.CapsuleGeometry(0.1, 0.62, 3, 8), PANTS, Mx(0.11, 0.42, 0)], [new THREE.CapsuleGeometry(0.21, 0.42, 3, 10), SHIRT, Mx(0, 1.12, -0.04, -0.25)], [new THREE.SphereGeometry(0.17, 12, 8), SKIN, Mx(0, 1.58, -0.17)],
  [new THREE.CapsuleGeometry(0.065, 0.5, 3, 8), SKIN, Mx(-0.24, 1.48, -0.38, -1.27)], [new THREE.CapsuleGeometry(0.065, 0.5, 3, 8), SKIN, Mx(0.24, 1.48, -0.38, -1.27)]];
const zG = merge(zParts), zOG = zG.clone(); { const p = zOG.attributes.position, n = zOG.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.035, p.getY(i) + n.getY(i) * 0.035, p.getZ(i) + n.getZ(i) * 0.035); }
const zEG = merge([[new THREE.SphereGeometry(0.04, 8, 6), SKIN, Mx(-0.065, 1.6, -0.33)], [new THREE.SphereGeometry(0.04, 8, 6), SKIN, Mx(0.065, 1.6, -0.33)]]);
const NZ = 460; const zBody = new THREE.InstancedMesh(zG, toon(0xffffff, { vertexColors: true }), NZ), zOut = new THREE.InstancedMesh(zOG, OUT, NZ), zEye = new THREE.InstancedMesh(zEG, new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false }), NZ);
{ const q = rng(8), c = new THREE.Color(); for (let i = 0; i < NZ; i++) { c.setHSL(0.6 + q() * 0.5, 0.25 * q(), 0.72 + q() * 0.25); zBody.setColorAt(i, c); } }
for (const m of [zBody, zOut, zEye]) { m.frustumCulled = false; scene.add(m); }
const dmy = new THREE.Object3D(); let zn = 0;
function zAdd(x, y, z, ry, rx = 0, rz = 0, s = 1) { if (zn >= NZ) return; dmy.position.set(x, y, z); dmy.rotation.set(rx, ry, rz, 'YXZ'); dmy.scale.setScalar(s); dmy.updateMatrix(); for (const m of [zBody, zOut, zEye]) m.setMatrixAt(zn, dmy.matrix); zn++; }
const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
function zArea(x0, x1, z0, z1, y, n, seed, t, o = {}) { const q = rng(seed); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, q()), z = lerp(z0, z1, q()), ph = q() * 6.28, s = 0.92 + q() * 0.16, jr = (q() - 0.5) * 0.7;
  const ry = o.look ? face(x, z, o.look[0], o.look[1]) + jr : ph; zAdd(x, y + Math.abs(Math.sin(t * 3 + ph)) * 0.05, z, ry + Math.sin(t * 0.8 + ph) * 0.15, (o.up || -0.05) + Math.sin(t * 1.7 + ph) * 0.06, Math.sin(t * 2.1 + ph) * 0.08, s); } }
// a pile against a wall: (x,z) on the wall, (nx,nz) points out into the street, hands reach topY
function zPile(x, z, nx, nz, topY, t, seed, width = 3.2) { const q = rng(seed), tx = -nz, tz = nx, top = topY - 1.75, L = Math.max(1, Math.round(top / 1.0) + 1);
  for (let j = 0; j < L; j++) { const y = L > 1 ? top * j / (L - 1) : top, wj = width * (1 - j / (L + 3)), cnt = Math.max(1, Math.round(wj / 0.6)), out = 0.32 + (L - 1 - j) * 0.42;
    for (let i = 0; i < cnt; i++) { const s = cnt > 1 ? (i / (cnt - 1) - 0.5) * wj : 0, ph = q() * 6.28, o2 = out + q() * 0.25; const px = x + nx * o2 + tx * (s + (q() - 0.5) * 0.3), pz = z + nz * o2 + tz * (s + (q() - 0.5) * 0.3);
      zAdd(px, y + Math.sin(t * 4 + ph) * 0.06, pz, Math.atan2(nx, nz) + (q() - 0.5) * 0.5, -0.5 - q() * 0.35 + Math.sin(t * 3 + ph) * 0.08, (q() - 0.5) * 0.6, 0.95 + q() * 0.1); } } }
function zLine(a, b, n, t, speed, seed, spread = 1.4) { const q = rng(seed), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz), ry = Math.atan2(-dx, -dz), lx = -dz / Math.hypot(dx, dz), lz = dx / Math.hypot(dx, dz);
  for (let i = 0; i < n; i++) { const f = ((i + q() * 0.6) / n + t * speed / len) % 1, off = (q() - 0.5) * spread, ph = q() * 6.28; zAdd(a[0] + dx * f + lx * off, a[1] + dy * f + Math.abs(Math.sin(t * 5 + ph)) * 0.06, a[2] + dz * f + lz * off, ry + (q() - 0.5) * 0.3, -0.12 + Math.sin(t * 5 + ph) * 0.05, Math.sin(t * 5 + ph) * 0.1); } }

// close-up climbers: jointed adults with a new face (sunken sockets, amber eyes, slack jaw). No gore.
const zFace = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#8fb08a'; x.fillRect(0, 0, w, h); const cx = w * 0.75, cy = h * 0.5; x.lineCap = 'round';
  for (const s of [-1, 1]) { x.fillStyle = '#3a4a3a'; x.beginPath(); x.ellipse(cx + s * 54, cy, 40, 34, s * 0.2, 0, 7); x.fill(); x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(cx + s * 52, cy + 2, 15, 0, 7); x.fill(); x.fillStyle = '#1a1408'; x.beginPath(); x.arc(cx + s * 52, cy + 2, 5, 0, 7); x.fill();
    x.strokeStyle = '#2a3a2a'; x.lineWidth = 14; x.beginPath(); x.moveTo(cx + s * 20, cy - 46); x.lineTo(cx + s * 84, cy - 30); x.stroke(); }
  x.strokeStyle = 'rgba(50,70,50,.6)'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 120, cy + 10); x.lineTo(cx - 96, cy + 50); x.moveTo(cx + 110, cy - 70); x.lineTo(cx + 128, cy - 30); x.stroke();
  x.fillStyle = '#1c1416'; x.beginPath(); x.ellipse(cx, cy + 92, 34, 26, 0, 0, 7); x.fill(); x.fillStyle = '#e8e2c8'; for (const a of [-18, -6, 6, 18]) x.fillRect(cx + a - 4, cy + 68, 8, 10); });
function climber(i) { const g = person({ top: [0x5e5a72, 0x72504a, 0x4c646e, 0x6e6a50][i], legs: 0x30344a, hair: 0x2a2a24, skin: '#8fb08a' }); const J = g.userData.J; const hm = J.head.children[0].userData.body.material; hm.map = zFace; hm.needsUpdate = true;
  const em = new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), em); e.position.set(s * 0.058, 0.0, -0.205); J.head.add(e); } g.visible = false; scene.add(g); return g; }
const CL = [0, 1, 2, 3].map(climber);
const REACH = (t, i) => ({ armL: 2.6 + Math.sin(t * 5 + i) * 0.2, armR: 2.3 + Math.sin(t * 4 + i * 2) * 0.25, elL: 0.3, elR: 0.5, lean: 0.15, headX: -0.55, headZ: (i % 2 - 0.5) * 0.3, legL: 0.3, knL: 0.5 });
const clAt = (i, x, y, z, ry, p) => { const c = CL[i]; c.visible = true; c.position.set(x, y, z); c.rotation.set(0, ry, 0); c.pose(p); };

// fire escape on the alley wall of roof B: its landing is floor three, exactly as high as they climb
const FE = { x: -3.15, y: 9.45, z: 1.0 };
{ const mt = toon(0x3b4154, { surf: 0.3 }); for (let i = 0; i < 9; i++) add(box(0.1, 0.06, 4.2, mt, 0.012), -2.08 - i * 0.133, FE.y, FE.z + 0.2);
  add(box(0.09, 0.14, 4.3, mt, 0.014), FE.x - 0.02, FE.y - 0.02, FE.z + 0.2); for (const z of [-1.9, 2.3]) { add(box(1.2, 0.14, 0.09, mt, 0.012), -2.6, FE.y - 0.02, FE.z + z); add(box(1.2, 0.05, 0.05, mt, 0.01), -2.6, FE.y + 0.95, FE.z + z); add(box(0.05, 0.95, 0.05, mt, 0.01), FE.x, FE.y + 0.5, FE.z + z); const br = box(0.07, 1.5, 0.07, mt, 0.01); add(br, -2.5, FE.y - 0.6, FE.z + z); br.rotation.z = 0.75; }
  for (const z of [-1.5, -0.98]) add(box(0.05, 6.4, 0.05, mt, 0.01), -2.35, FE.y + 3.1, FE.z + z); for (let i = 0; i < 16; i++) add(box(0.04, 0.04, 0.52, mt, 0.008), -2.35, FE.y + 0.35 + i * 0.4, FE.z - 1.24); }
// ---------- cast ----------
const hero = person({ top: 0x667a3e, legs: 0x2c3450, hair: 0x170e0a, skin: '#8a5a3c', jacket: 0xd8d2c4 }); scene.add(hero); const HJ = hero.userData.J; const hb = blob(0.5, 0.5); scene.add(hb);
{ const pt = ol(new THREE.CapsuleGeometry(0.065, 0.26, 4, 10), toon(0x170e0a), 0.012); pt.position.set(0, 0.0, 0.25); pt.rotation.x = 0.55; HJ.head.add(pt); const band = ol(new THREE.TorusGeometry(0.06, 0.02, 6, 12), toon(0xe0563a), 0.006); band.position.set(0, 0.11, 0.21); band.rotation.x = 0.55 + PI / 2; HJ.head.add(band);
  const bp = box(0.36, 0.42, 0.17, toon(0x7a4c38, { rim: 0.8 }), 0.012); bp.position.set(0, 0.36, 0.21); HJ.torso.add(bp); const flap = box(0.37, 0.12, 0.18, toon(0x5e3828, { rim: 0.8 }), 0.01); flap.position.set(0, 0.55, 0.215); HJ.torso.add(flap);
  const col = ol(new THREE.TorusGeometry(0.13, 0.045, 8, 16), toon(0x4e5e2e), 0.01); col.rotation.x = PI / 2; col.position.y = 0.66; HJ.torso.add(col); }
const stranger = person({ jacket: 0x3a3d4c, top: 0xf0701c, legs: 0x3a3d4c, hair: 0x9aa0a4, skin: '#c98f68', hat: 0x2c3a4e, hairStyle: 'none' }); scene.add(stranger); const SJ = stranger.userData.J;
{ const bg = new THREE.SphereGeometry(0.212, 28, 10, 0, PI * 2, PI * 0.71, PI * 0.29); bg.scale(0.95, 1.13, 0.98); const beard = ol(bg, toon(0x8a8f96), 0.008); beard.position.set(0, -0.012, -0.006); SJ.head.add(beard);
  for (const y of [0.18, 0.36]) { const st = box(0.44, 0.045, 0.03, toon(0xf6f2a8), 0.004); st.position.set(0, y, -0.158); SJ.torso.add(st); } }
const flare = new THREE.Group(); { const st = ol(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 10), toon(0xd4281c), 0.008); flare.add(st); const tip = glowSprite(0xff5a3a, 0.8); tip.position.y = 0.2; flare.add(tip); flare.userData.tip = tip; } SJ.handR.add(flare); flare.position.y = -0.05;
const flareL = new THREE.PointLight(0xff3a1e, 0, 16, 1.1); scene.add(flareL);
const heroAt = (x, y, z, ry, mood, p = {}) => { hero.visible = hb.visible = true; hero.position.set(x, y, z); hero.rotation.set(0, ry, 0); hb.position.set(x, y + 0.016, z); if (hero.userData.m !== mood) { hero.userData.setMood(mood); hero.userData.m = mood; } hero.pose(p); };
const strAt = (x, y, z, ry, mood, p = {}) => { stranger.visible = true; stranger.position.set(x, y, z); stranger.rotation.set(0, ry, 0); if (stranger.userData.m !== mood) { stranger.userData.setMood(mood); stranger.userData.m = mood; } stranger.pose(p); };
const breath = t => Math.sin(t * 5) * 0.015;
const JUMP = { legL: 1.05, knL: 1.3, legR: -0.6, knR: 0.55, armL: 2.5, elL: 0.3, armR: -0.8, elR: 0.5, lean: 0.25, headX: 0.15 };
const CLIMB = t => { const s = Math.sin(t * 6); return { armL: 2.75 + s * 0.25, armR: 2.75 - s * 0.25, elL: 0.45, elR: 0.45, legL: 0.6 + s * 0.4, knL: 0.9 + s * 0.4, legR: 0.6 - s * 0.4, knR: 0.9 - s * 0.4, headX: -0.25 }; };
const CRAWL = t => { const s = Math.sin(t * 5); return { lean: 1.3, armL: 1.3 + s * 0.3, armR: 1.3 - s * 0.3, elL: 0.1, elR: 0.1, legL: 0.15 - s * 0.2, legR: 0.15 + s * 0.2, knL: 1.55, knR: 1.55, y: -0.4, headX: -0.5 }; };
const RIDE = (t, sw = 0) => ({ armL: 2.95, armR: 2.75, elL: 0.25, elR: 0.45, legL: 0.1 + sw, legR: -0.35 + sw, knR: 0.55, knL: 0.1, headX: 0.25 });

// hang by one hand from point H: the body swings from that hand
const LAD = [36.52, 14.3, 8.0]; const hv = new THREE.Vector3(), hq = new THREE.Quaternion(), hX = new THREE.Vector3(1, 0, 0);
function hangAt(H, yaw, swing, t, mood, p) { heroAt(0, 0, 0, yaw, mood, { armR: 3.0, elR: 0.05, headX: -0.85, lean: -0.04, spread: 0.12, ...p }); hb.visible = false; hq.setFromAxisAngle(hX.set(Math.cos(yaw), 0, -Math.sin(yaw)).applyAxisAngle(new THREE.Vector3(0, 1, 0), PI / 2), swing); hero.quaternion.premultiply(hq); hero.updateMatrixWorld(true); HJ.handR.localToWorld(hv.set(0, -0.09, 0)); hero.position.set(H[0] - hv.x, H[1] - hv.y, H[2] - hv.z); }
function hangHorde(t, up) { zArea(-5.7, -2.3, -12, 12, 0, 60, 11, t * 1.6, { up: 0.6 }); zPile(-2.95, 1.1, -1, 0, 6.9 + up, t * 2.2, 22, 3.8); zPile(-6, 2.2, 1, 0, 6.2 + up, t * 2.2, 21, 3.2);
  const y = 5.35 + up; clAt(0, -3.75, y + Math.abs(Math.sin(t * 5)) * 0.12, 1.25, face(-3.75, 1.25, FE.x, FE.z), REACH(t * 1.8, 0)); clAt(1, -2.95, y - 0.15 + Math.abs(Math.sin(t * 6 + 1)) * 0.12, 1.75, PI * 0.95, REACH(t * 1.8, 1)); clAt(2, -3.3, y - 0.1 + Math.abs(Math.sin(t * 5.5 + 2)) * 0.12, 0.3, face(-3.3, 0.3, FE.x, FE.z), REACH(t * 1.8, 2)); clAt(3, -4.35, y - 0.55, 0.55, face(-4.35, 0.55, FE.x, FE.z), REACH(t * 1.8, 3)); }
// frame 0 and the last frame share one camera. offsets from the hand: (right, up, front)
const HA = [0.62, 0.72, 1.15], HB = [0.5, 0.42, 0.95], HL = [0.2, -1.25, -0.1];
const hangCam = (H, yaw) => o => { const f = [-Math.sin(yaw), -Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)]; return [H[0] + r[0] * o[0] + f[0] * o[2], H[1] + o[1], H[2] + r[1] * o[0] + f[1] * o[2]]; };
// (old loop camera): offsets from the hero, (right, up, back)
const J0 = [-5.6, 0.5]; const jumpY = p => 15 + 1.7 * Math.sin(PI * p);
const OFF_A = [0.9, 5.2, 5.8], OFF_B = [2.6, 3.8, 4.0], OFF_L = [0.7, -12.3, -8.2], FOV0 = 58;
// ---------- shots ----------
const S = {
  jump(t, u, k) { const p = 0.3 + 0.3 * k, x = lerp(J0[0], -4.1, k), y = jumpY(p); heroAt(x, y, J0[1], -PI / 2, 'determined', JUMP);
    zArea(-5.7, -2.3, -14, 14, 0, 80, 11, t * 2.2, { up: 0.75 }); zPile(-6, 1.6, 1, 0, 7.6 + k * 1.3, t * 2.6, 21, 3.6); zPile(-2, 0.2, -1, 0, 6.8 + k * 1.6, t * 2.6, 22, 3.2); zPile(-6, -5, 1, 0, 6, t, 23, 2.6);
    const h0 = [J0[0], jumpY(0.3), J0[1]]; return { c: [[h0[0] + OFF_A[0], h0[1] + OFF_A[1], h0[2] + OFF_A[2]], [h0[0] + OFF_B[0], h0[1] + OFF_B[1], h0[2] + OFF_B[2]], [h0[0] + OFF_L[0], h0[1] + OFF_L[1], h0[2] + OFF_L[2]], FOV0] }; },
  // low in the alley: three climbers lunge at the camera while the hero sails over them (danger fills the frame)
  jump_close(t, u, k) { const p = 0.35 + 0.5 * k, x = lerp(-5.1, -2.9, k), y = jumpY(p); heroAt(x, y, J0[1], -PI / 2, 'determined', JUMP);
    const up = 0.75 * Math.min(1, k * 1.6); clAt(0, -4.95, 7.15 + up, 5.6, PI + 0.25, REACH(t * 2.2, 0)); clAt(1, -3.1, 6.95 + up * 1.2, 5.9, PI - 0.3, REACH(t * 2.2, 1)); clAt(2, -4.05, 6.5 + up * 1.4, 5.2, PI, REACH(t * 2.2, 2));
    zPile(-6, 1.6, 1, 0, 8.9, t * 2.6, 21, 3.6); zPile(-2, 0.2, -1, 0, 8.4, t * 2.6, 22, 3.2);
    return { c: [[-4.0, 7.3, 9.2], [-4.0, 7.5, 8.7], [-4.0, 13.2, 0.5], 62] }; },
  // frame 0: straight down on a hero with one hand left, everything below reaching for him
  hang_top(t, u, k) { const slip = Math.max(0, 1 - u * 4), yank = u > 1.0 ? Math.exp(-(u - 1.0) * 5) * Math.sin((u - 1.0) * 26) : 0, H = [FE.x - 0.06, FE.y + 0.05, FE.z]; hangAt(H, PI, Math.sin(u * 4.2 + 0.7) * 0.13 + yank * 0.1, t, 'shocked', { armL: 2.2 + slip * 0.6 + Math.sin(t * 9) * 0.25, elL: 0.45, legL: 0.6 + Math.sin(t * 8) * 0.45, knL: 0.9, legR: 0.1 - Math.sin(t * 8) * 0.45, knR: 0.8 });
    hangHorde(t, 0.35 * Math.min(1, u * 0.8)); const c = hangCam(H, PI); return { c: [c(HA), c(HB), c(HL), 58], dof: 0.6, rim: 0.9, hh: 2.2, roll: -0.06, lamp: 0.8, amb: 1.45, capY: 1330, capOnly: 9 }; },
  // from under his boots: hands fill the bottom of the frame
  hang_feet(t, u, k) { hangAt([FE.x - 0.06, FE.y + 0.05, FE.z], PI, Math.sin(t * 4.2) * 0.1, t, 'scared', { headX: 0.6, armL: 2.4 + Math.sin(t * 9) * 0.2, elL: 0.5, legL: 1.0 + Math.sin(t * 9) * 0.35, knL: 1.4, legR: 0.35 - Math.sin(t * 9) * 0.35, knR: 1.1 });
    hangHorde(t, 0.45 + 0.25 * k); return { c: [[-4.9, 6.75, 3.5], [-4.7, 6.95, 3.1], [FE.x - 0.15, 8.55, FE.z], 54], hh: 2.4, roll: 0.08, focus: 2.6, lamp: 0.6, noCap: 1 }; },
  // from the landing: he drags himself over the edge, the street right behind him
  hang_pull(t, u, k) { const e = 1 - (1 - k) ** 2; heroAt(FE.x - 0.14 + 0.1 * e, lerp(7.65, 8.45, e), FE.z, -PI / 2, 'determined', { armL: lerp(2.9, 1.55, e), armR: lerp(2.7, 1.5, e), elL: lerp(0.2, 1.1, e), elR: lerp(0.3, 1.15, e), lean: 0.1 + 0.25 * e, legL: 0.9, knL: 1.4, legR: 0.1 + e * 0.5, knR: 0.9, headX: -0.35 }); hb.visible = false; hangHorde(t, 0.3);
    return { c: [[-2.35, 11.0, 3.5], [-2.45, 10.9, 3.2], [FE.x + 0.1, 9.6, FE.z], 50], hh: 1.6, roll: -0.05, lamp: 0.6 }; },
  land(t, u, k) { const c = Math.min(1, k * 1.4); heroAt(-0.9, 15, 0.6, face(-0.9, 0.6, 1.4, 2.9), 'shocked', { legL: 1.1 * (1 - c) + 0.15, knL: 1.5 * (1 - c) + 0.2, legR: 0.9 * (1 - c), knR: 1.4 * (1 - c) + 0.1, lean: 0.5 * (1 - c) + 0.05, y: -0.42 * (1 - c), armL: 0.7, elL: 0.9, armR: 0.5, elR: 1.0, headY: -0.5 * c });
    zArea(-5.7, -2.3, -14, 14, 0, 46, 11, t, { up: 0.45 }); zPile(-6, 2.5, 1, 0, 8.4, t, 21, 3.4);
    return { c: [[1.8, 16.2, 3.5], [1.5, 16.15, 3.0], [-1.5, 16.5, 0.1], 46] }; },
  stranger(t, u, k) { strAt(-3, 18, -22.4, PI, 'shocked', { armR: 2.8 + Math.sin(t * 9) * 0.25, elR: 0.3, armL: 0.9, elL: 1.2, lean: 0.12 }); zArea(-14, 8, -21.5, -8.5, 0, 60, 31, t, { up: 0.3 });
    return { c: [[0.2, 16.9, -5.5], [0.0, 17.0, -6.4], [-2.9, 19.4, -22.4], 24] }; },
  pile_climb(t, u, k) { zArea(-5.7, -2.3, -14, 14, 0, 46, 11, t, { up: 0.3 }); zPile(-6, 2.5, 1, 0, lerp(4.5, 6.8, k), t, 21, 3.4); zPile(-6, -5, 1, 0, lerp(3, 4.5, k), t, 23, 2.6);
    return { c: [[-2.6, 17.4, 8.4], [-2.8, 17.0, 7.6], [-5.6, 5.0, 1.5], 46] }; },
  pile_up(t, u, k) { const top = lerp(6.8, 8.6, k); zArea(-5.7, -2.3, -14, 14, 0, 46, 11, t, { up: 0.3 }); zPile(-6, 2.5, 1, 0, top, t, 21, 3.4); clAt(0, -5.2, top - 1.85, 2.3, -PI / 2 + 0.5, REACH(t, 0));
    return { c: [[-3.6, 12.9, 5.2], [-3.8, 12.5, 4.8], [-5.6, 5.5, 2.0], 48] }; },
  pile_stop(t, u, k) { const top = 9.05; zArea(-5.7, -2.3, -14, 14, 0, 46, 11, t, { up: 0.3 }); zPile(-6, 2.5, 1, 0, top, t, 21, 3.4); clAt(0, -5.25, top - 1.95, 2.0, face(-5.25, 2.0, -2.5, 6.5), { ...REACH(t, 0), headX: -0.2 }); clAt(1, -5.3, top - 2.2, 3.1, face(-5.3, 3.1, -2.5, 6.5) + 0.3, REACH(t, 1));
    return { c: [[-2.4, 9.6, 6.8], [-2.6, 9.5, 6.3], [-5.8, 8.2, 2.9], 40] }; },
  flare(t, u, k) { const lit = u > 0.28; strAt(-3, 18, -22.4, PI, 'determined', { armR: 2.4, elR: 0.6, armL: 0.6, elL: 1.4, headY: 0.1 }); return { c: [[-2.1, 19.9, -19.2], [-2.3, 19.85, -19.7], [-2.95, 19.75, -22.4], 40], flare: lit ? clamp((u - 0.28) * 6) : 0, burst: lit && u < 0.5 }; },
  point(t, u, k) { strAt(-3, 18, -22.4, -1.86, 'determined', { armR: 1.75, elR: 0.05, armL: 0.5, elL: 1.2, headY: 0.05 }); zArea(-14, 30, -21.5, 14, 0, 90, 41, t, { up: 0.2 });
    return { c: [[-5.5, 19.95, -23.35], [-5.3, 19.95, -23.3], [10, 21.0, -20.1], 46], flare: 1, focus: 12 }; },
  hospital(t, u, k) { zArea(5.5, 30.5, -20, 10, 0, 160, 51, t, { up: 0.3 }); return { c: [[12, 17.5, 5], [13.5, 18.4, 4], [45, 24.6, -6], 46], flare: 0, dof: 0 }; },
  stranger_shout(t, u, k) { strAt(-3, 18, -22.4, PI - 0.4, 'shocked', { armR: 1.9, elR: 0.1, armL: 2.0 + Math.sin(t * 8) * 0.2, elL: 1.7, lean: 0.15 }); zArea(-14, 8, -21.5, -8.5, 0, 60, 31, t, { up: 0.3 });
    return { c: [[-1.9, 18.9, -17.2], [-2.0, 19.0, -17.8], [-2.9, 19.75, -22.4], 36], flare: 0.8 }; },
  run_roof(t, u, k) { const x = lerp(-1.2, 3.9, k); heroAt(x, 15, 2.2, -PI / 2, 'determined', runPose(t, 13, 1.05)); return { c: [[x + 2.9, 15.55, 5.4], [x + 2.5, 15.6, 5.0], [x + 0.1, 16.05, 2.2], 48], hh: 3, roll: 0.05 }; },
  gap_jump(t, u, k) { const p = 0.15 + 0.7 * k; heroAt(lerp(-1.4, -6.6, k), 15 + 1.8 * Math.sin(PI * p), -3, PI / 2, 'determined', JUMP); zArea(-5.7, -2.3, -12, 12, 0, 60, 11, t * 1.6, { up: 0.6 });
    return { c: [[-4.3, 13.6, 1.7], [-4.5, 14.0, 1.4], [-4.0, 17.0, -3], 56], hh: 2, roll: 0.06 }; },
  edge(t, u, k) { heroAt(4.6, 15, -1, -PI / 2, 'shocked', { armL: 0.9 + Math.sin(t * 6) * 0.25, armR: 0.9 - Math.sin(t * 6) * 0.25, elL: 0.3, elR: 0.3, lean: 0.12 - 0.2 * k, headX: 0.45, legL: 0.3, knL: 0.3 }); zArea(5.5, 30.5, -24, 14, 0, 180, 51, t, { up: 0.5, look: [5, -1] }); zPile(5, -1, 1, 0, 6.5 + Math.sin(t) * 0.3, t, 52, 3);
    return { c: [[2.3, 18.7, 1.0], [2.7, 18.3, 0.6], [9.2, 8.5, -4.6], 58], hh: 2, dof: 0.5, noCap: 1 }; },
  way_crane(t, u, k) { heroAt(1.2, 15, -1.2, PI - 0.3, 'calm', { headX: -0.6 }); return { c: [[-0.4, 15.6, 2.6], [-0.1, 15.7, 2.0], [7, 26, -5], 56], badge: '1. CRANE' }; },
  way_bridge(t, u, k) { zArea(Bo[0] + 14, Bo[0] + 40, -20, 20, 9, 40, 61, t); return { set: 'b', c: [[Bo[0] + 1, 14.5, 25], [Bo[0] + 2, 15, 23], [Bo[0] + 5, 16, 0], 46], badge: '2. SKYBRIDGE' }; },
  way_garage(t, u, k) { zArea(G[0] - 14, G[0] + 34, G[2] - 18, G[2] - 9, 0, 60, 62, t); zArea(G[0] - 14, G[0] + 34, G[2] + 9, G[2] + 18, 0, 60, 63, t); return { set: 'g', c: [[G[0] - 9, 21, G[2] + 27], [G[0] - 8, 20.2, G[2] + 25], [G[0] + 10, 5, G[2]], 46], badge: '3. GARAGE' }; },
  pick_a(t, u, k, sh) { heroAt(4.55, 15, -1, -PI / 2, 'scared', { armL: 0.3, armR: 0.3, headY: Math.sin(t * 2) * 0.4 }); zArea(5.5, 30.5, -24, 14, 0, 160, 51, t, { up: 0.35, look: [5, -1] }); return { c: [[1.5, 17.6, 2.4], [1.7, 17.4, 2.0], [13, 6, -4], 52], pick: k * 0.5, dim: 1 }; },
  pick_b(t, u, k) { heroAt(4.55, 15, -1, -PI / 2, 'scared', { armL: 0.3, armR: 0.3, headY: Math.sin(t * 2) * 0.4 }); zArea(5.5, 30.5, -24, 14, 0, 160, 51, t, { up: 0.35, look: [5, -1] }); return { c: [[8, 30, 6], [8.5, 29.5, 5], [12, 6, -5], 50], pick: 0.5 + k * 0.5, dim: 1 }; },
  garage_wide(t, u, k) { heroAt(G[0] + lerp(1.5, 4, k), 12.18, G[2] - 1.5, -PI / 2, 'calm', runPose(t, 6, 0.35)); gHorde(t, 0.3); return { set: 'g', c: [[G[0] - 9, 21.5, G[2] - 15], [G[0] - 8, 21, G[2] - 13.5], [G[0] + 9, 11, G[2] + 1], 44] }; },
  garage_walk(t, u, k) { heroAt(G[0] + lerp(4.4, 6.4, k), 12.18, G[2] - 1.2, -PI / 2 + 0.35, 'happy', { ...runPose(t, 6.5, 0.42), headY: -0.25 }); gHorde(t, 0.6); return { set: 'g', c: [[G[0] + 9.3, 12.95, G[2] - 2.2], [G[0] + 9.0, 13.0, G[2] - 2.0], [G[0] + 5.5, 13.4, G[2] - 1.15], 44] }; },
  ramp(t, u, k) { gHorde(t, 1); return { set: 'g', c: [[G[0] + 10, 6.5, G[2] + 23], [G[0] + 10, 7.5, G[2] + 20], [G[0] + 10, 6.4, G[2] + 4], 50] }; },
  ramp_up(t, u, k) { heroAt(G[0] + 7, 12.18, G[2] - 0.6, -PI / 2 - 0.5 + k * 0.3, 'scared', { headY: 0.2, armL: 0.3, armR: 0.3 }); gHorde(t, 1.3); zArea(G[0] + 13, G[0] + 20, G[2] + 1, G[2] + 7.5, 12.18, 16, 64, t, { look: [G[0] + 7, G[2] - 0.6] });
    return { set: 'g', c: [[G[0] + 3.4, 13.8, G[2] - 3.0], [G[0] + 3.9, 13.7, G[2] - 2.7], [G[0] + 14, 12.6, G[2] + 3], 46] }; },
  garage_done(t, u, k) { heroAt(G[0] + 7, 12.18, G[2] - 0.6, PI / 2, 'shocked', { armL: 0.5, elL: 1.6, armR: 0.5, elR: 1.6, y: breath(t) }); zArea(G[0] + 8.2, G[0] + 12, G[2] - 3.5, G[2] + 2.5, 12.18, 18, 65, t, { look: [G[0] + 7, G[2] - 0.6] });
    clAt(2, G[0] + 8.0, 12.18, G[2] - 1.5, face(8, -1.5, 7, -0.6), { armL: 1.5, armR: 1.4, elL: 0.2, elR: 0.3, lean: 0.2, headX: 0.05 }); clAt(3, G[0] + 8.2, 12.18, G[2] + 0.5, face(8.2, 0.5, 7, -0.6), { armL: 1.5, armR: 1.6, elL: 0.2, elR: 0.2, lean: 0.25 });
    return { set: 'g', c: [[G[0] + 5.0, 13.6, G[2] - 0.75], [G[0] + 5.35, 13.6, G[2] - 0.7], [G[0] + 7.2, 13.75, G[2] - 0.5], 44], black: k > 0.62 }; },
  bridge_out(t, u, k) { heroAt(Bo[0] + lerp(-2.5, 0.5, k), 15.15, 0, -PI / 2, 'calm', runPose(t, 6, 0.3)); bHorde(t); return { set: 'b', c: [[Bo[0] + 2, 15.2, 17], [Bo[0] + 2.6, 15.6, 15.5], [Bo[0] + 4, 16.4, 0], 46], blt: 1 }; },
  bridge_walk(t, u, k) { heroAt(Bo[0] + lerp(1, 3, k), 15.15, 0, -PI / 2, 'calm', runPose(t, 6, 0.3)); return { set: 'b', c: [[Bo[0] + 8.2, 16.75, 0.7], [Bo[0] + 7.6, 16.7, 0.6], [Bo[0] + 2, 16.2, 0], 46], blt: 1 }; },
  bridge_in(t, u, k) { heroAt(Bo[0] + lerp(4, 4.4, k), 15.15, 0, face(4.2, 0, 6.6, 0.7) + 0.4, 'happy', { ...runPose(t, 6, 0.25), headY: -0.4 + k * 0.15, armR: 0.55, elR: 2.1, headZ: 0.05 }); return { set: 'b', c: [[Bo[0] + 6.8, 16.55, 0.75], [Bo[0] + 6.6, 16.6, 0.7], [Bo[0] + 4.3, 16.65, 0], 40], blt: 1 }; },
  hill_reveal(t, u, k) { heroAt(Bo[0] + 6, 15.15, 0, -PI / 2, 'calm', runPose(t, 6, 0.3)); bHorde(t); return { set: 'b', c: [[Bo[0] + 6, 22, 29], [Bo[0] + 6, 10, 31], [Bo[0] + 11, 10, 0], 50], blt: 1 }; },
  hill_wide(t, u, k) { heroAt(Bo[0] + 7, 15.15, 0, -PI / 2, 'calm', runPose(t, 6, 0.3)); bHorde(t); return { set: 'b', c: [[Bo[0] + 5, 12, 46], [Bo[0] + 5, 12.4, 43], [Bo[0] + 5, 12, 0], 50], blt: 1 }; },
  bridge_end(t, u, k) { heroAt(Bo[0] + lerp(12.8, 13.6, k), 15.15, 0.1, -PI / 2, 'scared', { ...runPose(t, 5, 0.2), headY: -0.2 }); bLobby(t, 0); return { set: 'b', c: [[Bo[0] + 10.6, 16.35, 0.95], [Bo[0] + 11.2, 16.4, 0.85], [Bo[0] + 15, 16.95, 0], 50], blt: 1, noCap: 1 }; },
  bridge_glass(t, u, k) { bLobby(t, 0, 1); return { set: 'b', c: [[Bo[0] + 12.9, 16.6, -0.55], [Bo[0] + 13.2, 16.6, -0.5], [Bo[0] + 15.4, 16.75, 0.1], 40], blt: 1 }; },
  bridge_done(t, u, k) { heroAt(Bo[0] + 13.3, 15.15, 0, -PI / 2, 'shocked', { armL: 0.5, elL: 1.6, armR: 0.5, elR: 1.6, y: breath(t) }); bLobby(t, Math.min(1, k * 2.2), 2);
    return { set: 'b', c: [[Bo[0] + 17.0, 17.0, 0.35], [Bo[0] + 16.7, 17.0, 0.3], [Bo[0] + 13.3, 16.55, 0], 44], blt: 1, black: k > 0.62 }; },
  crane_up(t, u, k) { heroAt(CR[0], 15 + lerp(0.3, 2.6, k), CR[2] + 0.98, 0, 'determined', CLIMB(t)); zArea(5.5, 30.5, -24, 14, 0, 100, 51, t, { up: 0.35 }); return { c: [[4.1, 15.9, -0.6], [4.0, 16.0, -1.0], [3, 22, -5], 54] }; },
  crane_climb(t, u, k) { heroAt(CR[0], 15 + lerp(9.0, 11.4, k), CR[2] + 0.98, 0, 'determined', CLIMB(t)); zArea(-5.7, -2.3, -14, 14, 0, 40, 11, t, { up: 0.4 }); zArea(5.5, 30.5, -24, 14, 0, 140, 51, t, { up: 0.35 });
    return { c: [[-9, 23, 13], [-8, 23.6, 12], [7, 22, -5], 50] }; },
  crane_crawl(t, u, k) { const x = lerp(7, 11, k); heroAt(x, 28.05, CR[2], -PI / 2, 'scared', CRAWL(t)); zArea(5.5, 30.5, -24, 14, 0, 160, 51, t, { up: 0.5 });
    return { c: [[x - 3.2, 29.8, CR[2] + 1.4], [x - 2.6, 29.7, CR[2] + 1.2], [x + 7, 25.5, CR[2] - 0.5], 52] }; },
  look_down(t, u, k) { heroAt(14, 28.05, CR[2], -PI / 2, 'scared', { ...CRAWL(t * 0.3), headX: 0.6 }); zArea(9, 22, -12, 2, 0, 120, 53, t, { up: 0.6 }); zPile(5, -5, 1, 0, 7, t, 54, 4);
    return { c: [[13.0, 31.2, CR[2] + 0.9], [13.1, 31.0, CR[2] + 0.8], [15.2, 0, CR[2] - 1.5], 56] }; },
  hook_grab(t, u, k) { const y = lerp(24.6, 24.32, k); setHook(HOOKX, y - 0.72, CR[2], Math.sin(t * 2) * 0.05); heroAt(HOOKX, y, CR[2] + 0.05, -0.4, 'determined', RIDE(t)); zArea(24, 30.5, -14, 4, 0, 60, 55, t, { up: 0.5 });
    return { c: [[25.0, 24.6, 1.6], [25.4, 24.7, 1.2], [HOOKX, 24.9, CR[2]], 46] }; },
  hook_ride(t, u, k) { const hy = lerp(22.0, 18.6, k); setHook(HOOKX, hy, CR[2], Math.sin(t * 1.3) * 0.04); heroAt(HOOKX, hy + 0.72, CR[2] + 0.05, -0.4, 'scared', RIDE(t)); zArea(18, 30.5, -16, 8, 0, 110, 56, t, { up: 0.5 }); zPile(31, -5, -1, 0, 9.4, t, 57, 5);
    return { c: [[HOOKX - 2.6, hy + 4.4, CR[2] - 4.6], [HOOKX - 2.4, hy + 4.0, CR[2] - 4.2], [HOOKX + 0.4, hy - 0.2, CR[2]], 54], hh: 2, dof: 0.5 }; },
  hook_floor(t, u, k) { const hy = lerp(17.6, 11.7, k); setHook(HOOKX, hy, CR[2]); heroAt(HOOKX, hy + 0.72, CR[2] + 0.05, -0.9, 'scared', RIDE(t)); zPile(31, -5, -1, 0, 9.6, t, 57, 5); zArea(18, 30.5, -16, 8, 0, 90, 56, t, { up: 0.5 });
    return { c: [[25.8, hy + 2.4, 0.8], [25.9, hy + 1.9, 0.6], [HOOKX + 0.6, hy + 0.9, CR[2]], 46], count: 6 - Math.min(2, Math.floor(k * 3)) }; },
  hook_hands(t, u, k) { setHook(HOOKX, 11.7, CR[2]); heroAt(HOOKX, 12.42, CR[2] + 0.05, -0.9, 'scared', RIDE(t, Math.sin(t * 2) * 0.1)); zPile(31, -5, -1, 0, 9.8, t, 57, 5); zArea(24, 30.8, -12, 2, 0, 70, 58, t, { up: 0.7 });
    clAt(0, 30.2, 8.1, -5.4, PI / 2 + 0.4, REACH(t, 0)); clAt(1, 30.3, 7.8, -4.2, PI / 2 + 0.2, REACH(t, 1));
    return { c: [[29.0, 15.2, -3.6], [29.05, 15.0, -3.75], [30.0, 7.5, -5.6], 52] }; },
  hands_boots(t, u, k) { setHook(HOOKX, 11.7, CR[2]); heroAt(HOOKX, 12.42, CR[2] + 0.05, -0.9, 'scared', { ...RIDE(t, Math.sin(t * 2) * 0.15), headX: 0.6 }); zPile(31, -5, -1, 0, 9.8, t, 57, 5); const y = 8.75; clAt(0, HOOKX - 0.5, y + Math.abs(Math.sin(t * 5)) * 0.15, CR[2] + 0.5, face(HOOKX - 0.5, CR[2] + 0.5, HOOKX, CR[2]), REACH(t * 1.6, 0)); clAt(1, HOOKX + 0.55, y - 0.2 + Math.abs(Math.sin(t * 6 + 1)) * 0.15, CR[2] + 0.35, face(HOOKX + 0.55, CR[2] + 0.35, HOOKX, CR[2]), REACH(t * 1.6, 1)); clAt(2, HOOKX + 0.1, y - 0.35, CR[2] - 0.7, PI, REACH(t * 1.6, 2));
    return { c: [[HOOKX - 1.9, 9.9, CR[2] - 3.3], [HOOKX - 1.75, 10.1, CR[2] - 3.0], [HOOKX, 12.55, CR[2]], 58], hh: 2.4, roll: -0.07, focus: 2.8 }; },
  swing(t, u, k) { const a = Math.sin(k * PI * 1.1) * 0.45, L = 15.3, hx = HOOKX + Math.sin(a) * L * 0.18, hy = 11.7 + (1 - Math.cos(a)) * 1.5; setHook(hx, hy, CR[2], -a * 0.6); heroAt(hx, hy + 0.72, CR[2] + 0.05, -PI / 2 + 0.3, 'determined', { ...RIDE(t), legL: 0.6 * a, legR: 0.6 * a - 0.3 }); zPile(31, -5, -1, 0, 9.8, t, 57, 5); zArea(18, 30.5, -16, 8, 0, 100, 56, t, { up: 0.5 });
    return { c: [[HOOKX - 0.6, 13.0, CR[2] + 6.0], [HOOKX + 0.6, 13.1, CR[2] + 5.4], [HOOKX + 0.9, 12.9, CR[2]], 50], hh: 2.5, roll: 0.08 }; },
  letgo(t, u, k) { setHook(HOOKX + 1.3, 12.0, CR[2], 0.3 - k * 0.6); const x = lerp(HOOKX + 1.4, 33.2, k), y = 12.9 + Math.sin(PI * k) * 0.7 - k * 0.7; heroAt(x, y, CR[2], -PI / 2, 'determined', { ...JUMP, armL: 1.6, armR: 1.4, elR: 0.3 }); zPile(31, -5, -1, 0, 9.8, t, 57, 5); zArea(18, 30.5, -16, 8, 0, 100, 56, t, { up: 0.5 });
    return { c: [[34.6, 12.55, CR[2] + 2.2], [34.9, 12.6, CR[2] + 1.9], [31.4, 13.75, CR[2]], 56], hh: 3, roll: -0.08 }; },
  land_hosp(t, u, k) { const c = Math.min(1, k * 1.3); setHook(HOOKX + 0.3, 12.0, CR[2], Math.sin(t * 2) * 0.2); heroAt(33.6, 12, CR[2], face(33.6, -5, 36.1, -2.2), 'determined', { legL: 1.2 * (1 - c) + 0.2, knL: 1.6 * (1 - c) + 0.2, legR: 1.0 * (1 - c), knR: 1.5 * (1 - c) + 0.1, lean: 0.55 * (1 - c), y: -0.45 * (1 - c), armL: 0.8, elL: 0.8, armR: 0.4, elR: 0.6 });
    return { c: [[37.0, 13.3, -1.4], [36.7, 13.3, -1.7], [33.6, 13.2, -5], 46], dawn: 0.05 }; },
  hosp_face(t, u, k) { heroAt(33.6, 12, CR[2], face(33.6, -5, 35.15, -3.5) + 0.35, 'happy', { y: breath(t) * 2 - 0.05, armL: 0.55, elL: 0.5, armR: 0.75, elR: 1.9, lean: 0.22, headX: 0.12 - 0.3 * k, headY: -0.3 }); return { c: [[35.3, 13.3, -3.3], [35.15, 13.35, -3.5], [33.6, 13.4, -5], 42], dawn: 0.12 }; },
  dawn(t, u, k) { heroAt(33.6, 12, CR[2], -PI / 2 - 0.2, 'calm', { y: breath(t) }); zArea(18, 30.5, -20, 10, 0, 140, 56, t, { up: 0.3 }); zArea(31, 60, 3.5, 14, 0, 80, 59, t, { up: 0.3 }); zPile(31, -5, -1, 0, 9.6, t, 57, 5);
    return { c: [[15.5, 19.5, 13.5], [17, 20, 12], [38, 13, -6], 50], dawn: lerp(0.25, 0.85, k) }; },
  chopper(t, u, k) { heroAt(33.6, 12, CR[2], -PI / 2 - 0.2, 'shocked', { headX: -0.4, y: breath(t) }); heliAt(lerp(66, 44, k), lerp(25, 20, k), lerp(16, 8, k), t, 0.12); return { c: [[32.4, 13.0, -9.0], [32.8, 13.1, -8.7], [44, 19, 6], 52], dawn: 0.88, spot: 1 }; },
  dawn_face(t, u, k) { heroAt(33.6, 12, CR[2], face(33.6, -5, 35.25, -3.4) + 0.4, 'happy', { y: breath(t), headX: -0.3, headY: -0.3, armR: 2.55, elR: 0.9 + Math.sin(t * 7) * 0.25, armL: 0.2 }); heliAt(39, 19, 6.5, t, 0); return { c: [[35.5, 13.1, -3.1], [35.35, 13.15, -3.25], [33.6, 13.65, -5], 46], dawn: 1 }; },
  jump_end(t, u, k) { const z = lerp(-3.5, 1.2, k); heroAt(36, 12, z, PI, 'determined', runPose(t, 13, 0.95)); heliAt(36.4, 19.4, 7.6, t, 0); zArea(30, 46, 3.5, 14, 0, 70, 59, t, { up: 0.6 });
    return { c: [[35.4, 13.9, -7.4], [35.5, 13.8, -6.2], [36.2, 13, 5], 50], dawn: 1 }; },
  heli_wide(t, u, k) { const p = clamp((k - 0.3) / 0.7); heroAt(36.2, 12 + Math.sin(PI * 0.55 * p) * 1.3, lerp(1.0, 6.6, k), PI, 'determined', p > 0 ? { ...JUMP, armL: 2.7, armR: 2.5, elL: 0.2, elR: 0.2 } : runPose(t, 13, 1)); hb.visible = p <= 0; heliAt(36.4, 19.4, 7.6, t, 0.05); zArea(26, 48, 3.5, 16, 0, 110, 59, t, { up: 0.6, look: [36, 6] });
    return { c: [[29.6, 11.6, 6.4], [30.0, 11.7, 6.9], [36.2, 14.6, 5.2], 60], dawn: 1, hh: 2.5, roll: 0.05 }; },
  loop(t, u, k) { const H = [LAD[0] - 0.05, LAD[1], LAD[2] + 0.02]; hangAt(H, PI, Math.sin((k - 1) * 3 + 0.7) * 0.13, t, 'shocked', { armL: lerp(0.8, 2.8, k), elL: 0.45, legL: 0.6 + Math.sin(t * 8) * 0.45, knL: 0.9, legR: 0.1, knR: 0.8 }); heliAt(36.4, 21.0, 7.6, t, 0);
    zPile(36.4, 2, 0, 1, 9.0, t, 66, 5); zArea(31, 46, 2.4, 16, 0, 150, 68, t * 1.6, { up: 0.75 }); const c = hangCam(H, PI); return { c: [c([HA[0] + 0.5, HA[1] + 0.9, HA[2] + 0.7]), c(HA), c(HL), 58], dawn: 1, hh: 1, roll: -0.06, dof: 0.6 }; },
};
// the garage: crowds on the streets and on every ramp, all walking up
function gHorde(t, prog) { zArea(G[0] - 14, G[0] + 34, G[2] - 18, G[2] - 9, 0, 70, 62, t, { look: [G[0] + 10, G[2]] }); zArea(G[0] - 14, G[0] + 34, G[2] + 9, G[2] + 20, 0, 70, 63, t, { look: [G[0] + 4, G[2] + 5] });
  for (let i = 0; i < 4; i++) { if (i === 3 && prog < 0.9) continue; zLine([G[0] + 4.2, i * 3 + 0.3, G[2] + 5.5], [G[0] + 15.8, i * 3 + 3.3, G[2] + 5.5], 9, t + i, 1.3, 70 + i, 2.6); }
  zArea(G[0] - 1.5, G[0] + 3.5, G[2] + 3.5, G[2] + 7.5, 0.2, 10, 75, t, { look: [G[0] + 6, G[2] + 5.5] }); }
function bHorde(t) { zArea(Bo[0] + 14, Bo[0] + 40, -18, -6.5, 9, 40, 61, t, { up: 0.2, look: [Bo[0] + 17, 0] }); zArea(Bo[0] + 14, Bo[0] + 40, 6.5, 18, 9, 40, 67, t, { up: 0.2, look: [Bo[0] + 17, 0] }); zLine([Bo[0] + 2.5, 1, 4], [Bo[0] + 12, 9.4, 3], 6, t, 0.4, 68, 3); }
function bLobby(t, open, close) { setDoors(open); zArea(Bo[0] + 16.4, Bo[0] + 17.3, -1.6, 1.6, 15.15, 5, 69, t, { look: [Bo[0] + 12, 0] });
  const p = (i, z, x0) => clAt(i, Bo[0] + x0 - open * 1.2, 15.15, z, face(x0, z, 12, 0), { armL: 1.9 + Math.sin(t * 6 + i) * 0.25, armR: 2.1 - Math.sin(t * 5 + i) * 0.25, elL: 0.3, elR: 0.3, lean: 0.12, headX: -0.05 });
  if (close >= 1) { p(0, -0.35, 15.45); p(1, 0.45, 15.5); } else { p(0, -0.6, 16.2); } if (close === 2) p(2, 1.1, 16.4); }
function heliAt(x, y, z, t, tilt) { heli.visible = true; heli.position.set(x, y, z); heli.rotation.set(0, z > 0 ? PI / 2 + 0.3 : 0.25, tilt); rotor.rotation.y = t * 31; heli.userData.lad.visible = z > 0; }

const v2 = new THREE.Vector3(), cN = new THREE.Color();
const post = makePost(renderer), shade = shadowRig(scene, moon, moon.position.toArray());
const lineK = t => { const l = lineAt(t); return clamp((t - l.t0) / Math.max(0.1, l.dur)); };
export function renderFrame(t) {
  LOOK.t = t;
  const sh = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1]; const u = t - sh.t0, k = Math.min(1, u / Math.max(0.01, sh.t1 - sh.t0));
  zn = 0; hero.visible = hb.visible = false; stranger.visible = false; heli.visible = false; CL.forEach(c => c.visible = false); setHook(HOOKX, 24.2, CR[2]); setDoors(0); slew.rotation.y = Math.sin(t * 0.35) * 0.035;
  const d = S[sh.name](t, u, k, sh);
  for (const m of [zBody, zOut, zEye]) { m.count = zn; m.instanceMatrix.needsUpdate = true; }
  const LP = LAMPS[d.set || 'm']; lamps.forEach((l, i) => { l.position.set(...LP[i]); l.intensity = 8 * (d.lamp ?? 1); });
  const dw = d.dawn || 0; skyD.material.opacity = dw; stars.material.opacity = 1 - dw; moonD.material.opacity = 1 - dw * 0.9;
  hemi.color.copy(HEMI_N).lerp(HEMI_D, dw); hemi.intensity = (0.95 + dw * 0.55) * (d.amb ?? 1); moon.intensity = lerp(2.3, 2.7, dw); moon.color.copy(MOONC).lerp(SUNC, dw); sun.intensity = 0; scene.fog.color.copy(FOGN).lerp(FOGD, dw); WALLM.forEach(m => m.emissiveIntensity = 1 - dw * 0.7); lamps.forEach(l => l.intensity *= 1 - dw * 0.6);
  beacon.visible = beaconG.visible = Math.sin(t * 6) > -0.2; bridge.userData.lt.intensity = d.blt ? 3 : 0;
  const fl = d.flare ?? 0; flare.visible = stranger.visible; flare.userData.tip.visible = fl > 0; flare.userData.tip.scale.setScalar((0.6 + fl * 0.9) * (d.burst ? 1.6 : 1) * (1 + Math.sin(t * 40) * 0.08));
  if (stranger.visible && fl > 0) { scene.updateMatrixWorld(); flare.userData.tip.getWorldPosition(v2); flareL.position.copy(v2); flareL.position.y += 0.35; flareL.intensity = 0.9 * fl; } else flareL.intensity = 0;
  const c = d.c; camMove(cam, c[0], c[1], c[2], k, c[3]);
  skyN.position.copy(cam.position); skyD.position.copy(cam.position); stars.position.copy(cam.position); moonD.position.copy(cam.position).addScaledVector(MOONDIR, 480); moonD.lookAt(cam.position);
  if (d.spot && heli.visible) { spot.position.copy(heli.position); spot.target.position.set(33.6, 12, -5); spot.intensity = 60; } else spot.intensity = 0;
  handheld(cam, t, d.hh ?? 1, d.roll || 0); shade(cam, c[2], dw > 0.5 ? sun.position.toArray() : MOONL); LOOK.rimC.value.setHex(dw > 0.5 ? 0xffc08a : RIMN); LOOK.rimA.value = d.rim ?? 0.5;
  post.draw(scene, cam, { dof: d.dof ?? 1, focus: d.focus ?? null });
  ctx.globalAlpha = 1; ctx.drawImage(gl, 0, 0); glow(ctx, gl, fl > 0 ? 0.2 : 0.34);
  const v = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.48, H * 0.74); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,20,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (d.black) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
  if (d.dim) { ctx.fillStyle = 'rgba(6,4,18,.42)'; ctx.fillRect(0, 0, W, H); }
  const ln = lineAt(t), lt = t - ln.t0;
  if (d.pick !== undefined) pickCard(d.pick, t);
  if (d.count) caption(ctx, 'FLOOR ' + d.count, { size: 150, y: 330, pop: 1 });
  else if (d.badge) caption(ctx, d.badge, { size: 104, y: 300, pop: u < 0.15 ? 0.85 + u : 1 });
  else if (ln.cap && !d.noCap && !(d.capOnly && lt > d.capOnly)) caption(ctx, ln.cap, { y: d.capY ?? 300, size: d.capY ? 150 : undefined, pop: lt < 0.18 ? 0.8 + 0.25 * Math.max(0, lt) / 0.18 : lt < 0.26 ? 1.05 - 0.05 * (lt - 0.18) / 0.08 : 1 });
  if (!(d.capOnly && lt <= d.capOnly)) subtitle(ctx, ln.text, { y: 1440, k: lineK(t) });
}
// pick 1 of 3: three cards drawn in code, then a 3-2-1 count
function pickCard(prog, t) {
  const cards = [['1', 'CRANE'], ['2', 'SKYBRIDGE'], ['3', 'GARAGE']];
  cards.forEach(([n, label], i) => { const a = clamp((prog - i * 0.06) / 0.1); if (a <= 0) return; const cx = 190 + i * 350, cy = 1010, s = 0.7 + 0.3 * a;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.globalAlpha = a;
    ctx.fillStyle = '#121429'; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 9; ctx.beginPath(); ctx.roundRect(-150, -200, 300, 400, 28); ctx.fill(); ctx.stroke();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (i === 0) { ctx.strokeStyle = '#f2b632'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-70, 90); ctx.lineTo(-70, -110); ctx.moveTo(-110, -100); ctx.lineTo(110, -100); ctx.stroke(); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(90, -100); ctx.lineTo(90, 10); ctx.stroke(); ctx.fillStyle = '#f2b632'; ctx.fillRect(76, 8, 28, 24); }
    if (i === 1) { ctx.fillStyle = '#6a7290'; ctx.fillRect(-125, -110, 60, 200); ctx.fillRect(65, -70, 60, 160); ctx.fillStyle = 'rgba(159,224,255,.8)'; ctx.fillRect(-65, -60, 130, 40); ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 5; ctx.strokeRect(-65, -60, 130, 40); }
    if (i === 2) { ctx.fillStyle = '#8e8a9e'; for (let j = 0; j < 4; j++) ctx.fillRect(-120, 80 - j * 52, 240, 12); ctx.strokeStyle = '#c8c2d8'; ctx.lineWidth = 7; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(-90, 86 - j * 52); ctx.lineTo(60, 34 - j * 52); ctx.stroke(); } ctx.fillStyle = '#2a5ab8'; ctx.fillRect(70, -130, 52, 52); ctx.fillStyle = '#fff'; ctx.font = '46px Anton'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('P', 96, -102); }
    ctx.font = '96px Anton'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 14; ctx.strokeStyle = '#000'; ctx.strokeText(n, 0, -205); ctx.fillStyle = '#ffe9a8'; ctx.fillText(n, 0, -205);
    ctx.font = label.length > 7 ? '46px Anton' : '58px Anton'; ctx.fillStyle = '#fff'; ctx.fillText(label, 0, 150); ctx.restore(); });
  if (prog > 0.35) { const n = prog < 0.57 ? 3 : prog < 0.78 ? 2 : 1, seg = n === 3 ? [0.35, 0.57] : n === 2 ? [0.57, 0.78] : [0.78, 1], f = clamp((prog - seg[0]) / (seg[1] - seg[0]));
    ctx.save(); ctx.translate(W / 2, 620); ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(0, 0, 105, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(0, 0, 105, -PI / 2, -PI / 2 + PI * 2 * (1 - f)); ctx.stroke();
    ctx.font = '170px Anton'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 18; ctx.strokeStyle = '#000'; ctx.strokeText(String(n), 0, 8); ctx.fillStyle = '#fff'; ctx.fillText(String(n), 0, 8); ctx.restore(); }
}

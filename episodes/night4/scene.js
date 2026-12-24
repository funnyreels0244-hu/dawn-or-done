// Night 4: the night ferry. Rule: one sound on this boat and they swim. Quiet, sound-led night; the twist is your own alarm; survive with a cost.
// New hero (denim jacket, mustard beanie), new villains (blind "swimmers": white eyes, weed-hair, they only hear), new set (a small ferry on black water). All drawn in code.
import { THREE, W, H, toon, ol, person, runPose, blob, glow, rng, makeRenderer, caption, subtitle, camMove, canvasTex, lerp, LOOK, shadowRig, handheld, makePost, reachTo, countdown } from '../../engine.js';
import { phoneUI, swFace } from './phone.js';
const TL = await (await fetch(new URL('./timeline.json', import.meta.url))).json();
export const duration = TL.duration; const LINES = TL.lines;
const lineAt = t => LINES.find((l, i) => t >= l.t0 - 0.05 && t < (LINES[i + 1]?.t0 ?? duration + 1) - 0.05) || LINES[0];
const SHOTS = [];
LINES.forEach((l, i) => { const end = i < LINES.length - 1 ? LINES[i + 1].t0 : duration, a = i ? l.t0 : 0, n = l.shots.length; l.shots.forEach((name, j) => SHOTS.push({ name, t0: a + (end - a) * j / n, t1: a + (end - a) * (j + 1) / n, line: l })); });
export const shots = SHOTS;
const ST = name => SHOTS.find(s => s.name === name);

const { renderer, gl, ctx } = makeRenderer();
const PI = Math.PI;
const FOGN = new THREE.Color(0x0c1d20), FOGD = new THREE.Color(0xc7aa9c);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(FOGN.clone(), 24, 130); scene.background = FOGN.clone();
const cam = new THREE.PerspectiveCamera(45, W / H, 0.03, 900);
const HEMI_N = new THREE.Color(0x8fc4bc), HEMI_D = new THREE.Color(0xffd9c4);
const hemi = new THREE.HemisphereLight(HEMI_N.clone(), 0x08100f, 1.15); scene.add(hemi);
const MOONL = [-40, 46, 34], RIMN = 0xa6e2e0; const moon = new THREE.DirectionalLight(0xd2ecea, 1.25); moon.position.set(...MOONL); scene.add(moon);
const MOONC = new THREE.Color(0xd2ecea), SUNC = new THREE.Color(0xffba88);
const sun = new THREE.DirectionalLight(0xffb07a, 0); sun.position.set(120, 18, -50); scene.add(sun);
const cabL = [[-2, 3.3, 0], [2, 3.3, 0]].map(p => { const l = new THREE.PointLight(0xffe2bc, 0, 10, 1.2); l.position.set(...p); scene.add(l); return l; });
const sternL = new THREE.PointLight(0xffe6c6, 0, 13, 1.1); sternL.position.set(-6.9, 3.1, 0); scene.add(sternL);
const phoneL = new THREE.PointLight(0xcfe6ff, 0, 1.7, 1.6); scene.add(phoneL);
const ringL = new THREE.PointLight(0xdff0ff, 0, 9, 1.3); scene.add(ringL);
const OUT = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
const add = (o, x, y, z, ry = 0, p = scene) => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w, h, d, c, out = 0.02) => ol(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? toon(c, { surf: 0.25 }) : c, out);
const plane = (w, h, W2, H2, draw, opt = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(W2, H2, draw), ...opt }));
const dot = canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const glowSprite = (c, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); m.scale.setScalar(s); return m; };
const P = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
const breath = t => Math.sin(t * 4.5) * 0.015;
const signT = (lines, bg, fg, size, w2 = 512, h2 = 256) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `${size}px Anton`; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((s, i) => x.fillText(s, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.1 + size * 0.05)); };

// ---------- sky ----------
const skyTex = stops => canvasTex(8, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const skyN = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#03070c'], [0.3, '#0a1a20'], [0.46, '#16323a'], [0.5, '#1d4044'], [0.53, '#0c1d20'], [1, '#0c1d20']]), side: THREE.BackSide, fog: false, depthWrite: false }));
const skyD = new THREE.Mesh(new THREE.SphereGeometry(590, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#46598a'], [0.3, '#9a8ab2'], [0.44, '#f0a890'], [0.5, '#ffd29a'], [0.54, '#c7aa9c'], [1, '#c7aa9c']]), side: THREE.BackSide, fog: false, depthWrite: false, transparent: true, opacity: 0 }));
skyN.renderOrder = skyD.renderOrder = -10; scene.add(skyN, skyD);
const q0 = rng(9); const starG = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i < 500; i++) { const a = q0() * PI * 2, e = 0.15 + q0() * 1.3; p.push(Math.cos(a) * Math.cos(e) * 560, Math.sin(e) * 560, Math.sin(a) * Math.cos(e) * 560); } starG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xcfe6e0, size: 1.5, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); scene.add(stars);
const moonD = plane(1, 1, 256, 256, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#f6fff8'); g.addColorStop(0.36, '#dcefe6'); g.addColorStop(0.42, 'rgba(200,230,220,.4)'); g.addColorStop(1, 'rgba(150,200,190,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, { transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }); moonD.scale.setScalar(70); scene.add(moonD);
const MOONDIR = new THREE.Vector3(-0.7, 0.32, 0.62).normalize();

// ---------- water ----------
const wT = canvasTex(512, 512, x => { x.fillStyle = '#143438'; x.fillRect(0, 0, 512, 512); const q = rng(4); x.lineCap = 'round'; for (let i = 0; i < 420; i++) { const y = q() * 512, xx = q() * 512, r = 8 + q() * 22, a = q() * PI * 2; x.strokeStyle = q() > 0.45 ? 'rgba(120,200,190,.34)' : 'rgba(4,16,18,.5)'; x.lineWidth = 2 + q() * 2.5; for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { x.beginPath(); x.arc(xx + ox, y + oy, r, a, a + 1.4 + q() * 0.4); x.stroke(); } } });
wT.wrapS = wT.wrapT = THREE.RepeatWrapping; wT.repeat.set(110, 110);
const waterM = toon(0xffffff, { map: wT });
const water = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), waterM); water.rotation.x = -PI / 2; scene.add(water);
const moonPath = new THREE.Mesh(new THREE.PlaneGeometry(6, 140), new THREE.MeshBasicMaterial({ map: canvasTex(64, 512, (x, w, h) => { x.clearRect(0, 0, w, h); const q = rng(6); for (let i = 0; i < 420; i++) { const y = q() * h, a = 1 - y / h, sp = (6 + q() * 24) * (0.5 + a * 0.6); x.fillStyle = `rgba(210,250,240,${0.1 + 0.3 * a * q()})`; x.beginPath(); x.ellipse(w / 2 + (q() - 0.5) * sp, y, 2 + q() * 7 * (0.4 + a), 0.8 + q() * 0.7, 0, 0, 7); x.fill(); } }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
moonPath.rotation.x = -PI / 2; moonPath.position.y = 0.02; scene.add(moonPath);
// foam / wake marks (V shapes and churn), instanced
const vT = canvasTex(128, 128, x => { x.clearRect(0, 0, 128, 128); x.strokeStyle = 'rgba(230,255,250,.9)'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(64, 10); x.lineTo(12, 120); x.moveTo(64, 10); x.lineTo(116, 120); x.stroke(); x.fillStyle = 'rgba(230,255,250,.7)'; x.beginPath(); x.arc(64, 14, 10, 0, 7); x.fill(); });
const vG = new THREE.PlaneGeometry(1, 1); vG.rotateX(-PI / 2); vG.translate(0, 0, 0.5);
const NW = 320; const wakes = new THREE.InstancedMesh(vG, new THREE.MeshBasicMaterial({ map: vT, transparent: true, depthWrite: false, opacity: 0.32, fog: true }), NW); wakes.frustumCulled = false; scene.add(wakes);
const fT = canvasTex(128, 128, x => { x.clearRect(0, 0, 128, 128); const q = rng(12); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(235,255,250,${0.3 + q() * 0.5})`; x.beginPath(); x.arc(20 + q() * 88, 20 + q() * 88, 3 + q() * 12, 0, 7); x.fill(); } });
const fG = new THREE.PlaneGeometry(1, 1); fG.rotateX(-PI / 2);
const NF = 60; const foam = new THREE.InstancedMesh(fG, new THREE.MeshBasicMaterial({ map: fT, transparent: true, depthWrite: false, opacity: 0.5 }), NF); foam.frustumCulled = false; scene.add(foam);
const dmy = new THREE.Object3D(); let wn = 0, fn = 0;
const wAdd = (x, z, ry, len, wid = 1) => { if (wn >= NW) return; dmy.position.set(x, 0.035, z); dmy.rotation.set(0, ry, 0); dmy.scale.set(wid, 1, len); dmy.updateMatrix(); wakes.setMatrixAt(wn++, dmy.matrix); };
const fAdd = (x, z, s, r = 0) => { if (fn >= NF) return; dmy.position.set(x, 0.04, z); dmy.rotation.set(0, r, 0); dmy.scale.set(s, 1, s); dmy.updateMatrix(); foam.setMatrixAt(fn++, dmy.matrix); };
const ripple = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color: 0xdff6f0, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); ripple.rotation.x = -PI / 2; scene.add(ripple);

// ---------- the ferry ----------
const ferry = new THREE.Group(); scene.add(ferry);
const hs = new THREE.Shape(); hs.moveTo(-7.5, -2.8); hs.lineTo(5.0, -2.8); hs.quadraticCurveTo(7.9, -2.5, 8.7, 0); hs.quadraticCurveTo(7.9, 2.5, 5.0, 2.8); hs.lineTo(-7.5, 2.8); hs.lineTo(-7.5, -2.8);
const hullG = new THREE.ExtrudeGeometry(hs, { depth: 2.0, bevelEnabled: false, curveSegments: 14 }); hullG.rotateX(-PI / 2); hullG.translate(0, -0.8, 0);
const deckT = canvasTex(256, 256, x => { x.fillStyle = '#6e5844'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#7a6250' : '#64503e'; x.fillRect(0, i * 16, 256, 15); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, i * 16 + 15, 256, 1); } }); deckT.wrapS = deckT.wrapT = THREE.RepeatWrapping; deckT.repeat.set(0.25, 0.25);
const hullM = toon(0x22324a, { surf: 0.4, seam: 1.8 }), deckM = toon(0xffffff, { map: deckT });
{ const hull = ol(hullG, [deckM, hullM], 0.04); ferry.add(hull);
  for (const [y0, d, c] of [[0.62, 0.2, 0xe9e4d6], [-0.12, 0.22, 0xa8322a]]) { const g = new THREE.ExtrudeGeometry(hs, { depth: d, bevelEnabled: false, curveSegments: 14 }); g.rotateX(-PI / 2); g.scale(1.006, 1, 1.012); g.translate(0.02, y0, 0); ferry.add(new THREE.Mesh(g, toon(c))); }
  const nameP = plane(3.2, 0.42, 512, 64, signT(['ISLAND LINE  ·  NO. 4'], '#e9e4d6', '#22324a', 50, 512, 64), { side: THREE.DoubleSide }); for (const s of [-1, 1]) { const n = nameP.clone(); n.position.set(1.5, 0.3, s * 2.83); if (s < 0) n.rotation.y = PI; ferry.add(n); } }
const railM = toon(0xd9d6cc), postM = toon(0x9aa3a6);
const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); const r = box(L, 0.07, 0.07, railM, 0.012); add(r, (x0 + x1) / 2, 2.15, (z0 + z1) / 2, a, ferry); const r2 = box(L, 0.05, 0.05, railM, 0.01); add(r2, (x0 + x1) / 2, 1.7, (z0 + z1) / 2, a, ferry); for (let i = 0; i <= Math.floor(L / 1.3); i++) { const f = i / Math.max(1, Math.floor(L / 1.3)); add(box(0.06, 0.95, 0.06, postM, 0.01), lerp(x0, x1, f), 1.67, lerp(z0, z1, f), 0, ferry); } };
rail(-7.4, -2.72, 5.0, -2.72); rail(-7.4, 2.72, 5.0, 2.72); rail(-7.4, -2.72, -7.4, -0.5); rail(-7.4, 0.5, -7.4, 2.72); rail(5.0, -2.72, 7.8, -1.2); rail(5.0, 2.72, 7.8, 1.2); rail(7.8, -1.2, 8.3, 0); rail(7.8, 1.2, 8.3, 0);
// cabin: walls with real window gaps so we can look in and out
const wallM = toon(0xe4dccb, { surf: 0.22, seam: 1.15 }), trimM = toon(0x2f7f7a), inM = toon(0x8fb2a8);
const glassM = new THREE.MeshBasicMaterial({ color: 0x9fd6d0, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide });
const WX = [-4, -2.4, -0.8, 0.8, 2.4, 4];
for (const s of [-1, 1]) { const z = s * 2.2; add(box(8.1, 0.9, 0.1, wallM), 0, 1.65, z, 0, ferry); add(box(8.1, 0.08, 0.14, trimM, 0.01), 0, 2.12, z, 0, ferry); add(box(8.1, 0.32, 0.1, wallM), 0, 3.44, z, 0, ferry); for (const x of WX) add(box(0.16, 1.2, 0.12, trimM, 0.012), x, 2.7, z, 0, ferry);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.2), glassM); g.position.set(0, 2.7, z); ferry.add(g); }
// front wall
add(box(0.1, 0.9, 4.5, wallM), 4.02, 1.65, 0, 0, ferry); add(box(0.1, 0.32, 4.5, wallM), 4.02, 3.44, 0, 0, ferry); for (const z of [-2.2, -0.75, 0.75, 2.2]) add(box(0.12, 1.2, 0.16, trimM, 0.012), 4.02, 2.7, z, 0, ferry);
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.2), glassM); g.position.set(4.02, 2.7, 0); g.rotation.y = PI / 2; ferry.add(g); }
// back wall with a door
for (const s of [-1, 1]) add(box(0.1, 2.4, 1.7, wallM), -4.02, 2.4, s * 1.35, 0, ferry);
add(box(0.1, 0.42, 1.0, wallM), -4.02, 3.39, 0, 0, ferry);
const doorP = new THREE.Group(); add(doorP, -4.02, 1.2, -0.5, 0, ferry);
{ const d = box(0.07, 2.0, 1.0, toon(0xcfc6b2), 0.014); d.position.set(0, 1.0, 0.5); doorP.add(d); const wdw = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0x3a4a48 })); wdw.rotation.y = -PI / 2; wdw.position.set(-0.04, 1.62, 0.5); doorP.add(wdw);
  const sign = plane(0.78, 0.98, 400, 500, (x, w, h) => { x.fillStyle = '#f4efe0'; x.fillRect(0, 0, w, h); x.fillStyle = '#b8241c'; x.fillRect(0, 0, w, 96); x.fillStyle = '#fff'; x.font = '70px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NOTICE', w / 2, 52); x.fillStyle = '#16202a'; x.font = '64px Anton'; ['NO TALKING', 'NO PHONES', 'NO SHOES'].forEach((s, i) => x.fillText(s, w / 2, 160 + i * 82)); x.fillStyle = '#b8241c'; x.font = '46px Anton'; x.fillText('CROSSING: 40 MIN', w / 2, 430); x.strokeStyle = '#16202a'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); });
  sign.rotation.y = -PI / 2; sign.position.set(-0.045, 1.05, 0.5); doorP.add(sign); doorP.userData.sign = sign; }
// roof, mast, lamp
add(box(8.5, 0.18, 4.9, toon(0xb9b8ac, { surf: 0.45, seam: 1.6 }), 0.03), 0, 3.69, 0, 0, ferry); add(box(8.52, 0.1, 4.92, trimM, 0.0), 0, 3.6, 0, 0, ferry);
add(box(2.2, 1.1, 2.6, toon(0xc9c6b8, { surf: 0.4 })), 2.6, 4.33, 0, 0, ferry); { const g = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshBasicMaterial({ color: 0x24403e })); g.rotation.y = PI / 2; g.position.set(3.72, 4.45, 0); ferry.add(g); }
add(box(0.12, 2.6, 0.12, postM), 1.8, 5.2, 0, 0, ferry); const mastL = glowSprite(0xfff2d0, 1.6); add(mastL, 1.8, 6.55, 0, 0, ferry);
const redL = glowSprite(0xff3020, 1.1); add(redL, 5.0, 2.3, -2.75, 0, ferry); const grnL = glowSprite(0x30ff80, 1.1); add(grnL, 5.0, 2.3, 2.75, 0, ferry);
add(box(0.1, 1.9, 0.1, postM), -7.2, 2.15, -2.4, 0, ferry); add(box(0.6, 0.08, 0.08, postM), -7.0, 3.1, -2.4, 0, ferry); const sternG = glowSprite(0xffc070, 1.6); add(sternG, -6.75, 3.0, -2.4, 0, ferry);
// ceiling light panels
const panelM = new THREE.MeshBasicMaterial({ color: 0xffe8c0 });
for (const x of [-2.6, 0, 2.6]) add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.5), panelM), x, 3.56, 0, 0, ferry);
// benches in rows, facing the bow (+x)
const ROWS = [-3.0, -1.6, -0.2, 1.2];
const seatM = toon(0x3f6f8a), legM = toon(0x2a2f36);
for (const x of ROWS) for (const s of [-1, 1]) { const zc = s * 1.32; add(box(0.52, 0.08, 1.5, seatM, 0.012), x, 1.64, zc, 0, ferry); add(box(0.08, 0.55, 1.5, seatM, 0.012), x - 0.25, 1.95, zc, 0, ferry); for (const dz of [-0.62, 0.62]) add(box(0.05, 0.42, 0.05, legM, 0.008), x, 1.41, zc + dz, 0, ferry); }
// console + lever + gauges
const con = new THREE.Group(); add(con, 3.62, 1.2, -1.45, 0, ferry);
{ con.add(P(box(0.55, 1.0, 1.0, toon(0x3a4a50)), 0, 0.5, 0)); const top = box(0.6, 0.06, 1.05, toon(0x22282c), 0.01); top.position.set(-0.05, 1.02, 0); top.rotation.z = 0.35; con.add(top);
  const lever = new THREE.Group(); lever.position.set(-0.1, 1.08, 0.3); con.add(lever); const lv = ol(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 8), toon(0x1a1a1a), 0.008); lv.position.y = 0.17; lever.add(lv); const kn = ol(new THREE.SphereGeometry(0.06, 12, 8), toon(0xc8322a), 0.008); kn.position.y = 0.36; lever.add(kn); con.userData.lever = lever;
  const gT = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1a1a1a'; x.lineWidth = 7; for (const cx of [64, 192]) { x.beginPath(); x.arc(cx, 100, 54, PI, 0); x.stroke(); x.strokeStyle = '#c8322a'; x.beginPath(); x.arc(cx, 100, 54, PI * 1.8, 0); x.stroke(); x.strokeStyle = '#1a1a1a'; } x.fillStyle = '#1a1a1a'; x.font = '24px Anton'; x.textAlign = 'center'; x.fillText('RPM', 64, 122); x.fillText('FUEL', 192, 122); });
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), new THREE.MeshBasicMaterial({ map: gT })); gp.rotation.y = -PI / 2; gp.rotation.x = 0; gp.position.set(-0.283, 0.78, -0.12); con.add(gp); con.userData.gauge = gp.material;
  const nd = new THREE.Group(); nd.position.set(-0.29, 0.705, -0.22); con.add(nd); const nm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.08, 0.006), new THREE.MeshBasicMaterial({ color: 0xc8322a })); nm.position.y = 0.04; nd.add(nm); con.userData.needle = nd;
  const leds = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: [0x40ff70, 0x40ff70, 0xffc030, 0x40ff70][i] })); m.position.set(-0.285, 0.95, -0.32 + i * 0.1); con.add(m); leds.push(m); } con.userData.leds = leds; }
// life ring on the back wall, and the loose one that gets thrown
const ringT = canvasTex(256, 32, (x, w, h) => { x.fillStyle = '#ff6a1a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4f0e6'; for (let i = 0; i < 4; i++) x.fillRect(i * 64 + 20, 0, 24, h); });
const ringGeo = new THREE.TorusGeometry(0.36, 0.1, 12, 32);
const mkRing = () => { const g = new THREE.Group(); const r = ol(ringGeo, toon(0xffffff, { map: ringT }), 0.014); g.add(r); const rope = ol(new THREE.TorusGeometry(0.36, 0.015, 6, 32), toon(0xe8dcb8), 0.006); rope.scale.setScalar(1.0); rope.position.z = 0.09; g.add(rope); return g; };
const wallRing = mkRing(); wallRing.rotation.y = PI / 2; add(wallRing, -4.12, 2.45, 1.32, PI / 2, ferry);
const looseRing = mkRing(); scene.add(looseRing); looseRing.visible = false;
const loosePhone = new THREE.Group(); { const b = box(0.08, 0.012, 0.16, toon(0x15181c), 0.006); loosePhone.add(b); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.145), new THREE.MeshBasicMaterial({ color: 0xffffff, map: canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#e9f4ff'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#10202e'; x.font = '116px Anton'; x.fillText('12:00', w / 2, 130); x.fillStyle = '#e8372a'; x.beginPath(); x.roundRect(20, 240, w - 40, 130, 28); x.fill(); x.fillStyle = '#fff'; x.font = '70px Anton'; x.fillText('ALARM', w / 2, 308); }) })); s.rotation.x = -PI / 2; s.position.y = 0.008; loosePhone.add(s); loosePhone.userData.scr = s.material; } scene.add(loosePhone); loosePhone.visible = false;
const phoneGlow = glowSprite(0xdff0ff, 2.4); scene.add(phoneGlow);
const shoes = new THREE.Group(); { const q = rng(77), C = [0x16181d, 0xb8322a, 0xe8e0cc, 0x3a5a8a, 0x6a4a2a, 0x2a6a4a, 0x16181d, 0xd9a233, 0x8a3a6a, 0x4a4a4a, 0x16181d]; C.forEach((c, i) => { for (const dz of [-0.08, 0.08]) { const sh = box(0.27, 0.09, 0.12, toon(c), 0.01); sh.position.set((q() - 0.5) * 0.05, 0.045, -1.9 + i * 0.36 + dz); sh.rotation.y = (q() - 0.5) * 0.3; shoes.add(sh); } }); } add(shoes, -3.7, 1.2, 0, 0); shoes.visible = false;

// ---------- mainland pier (start) ----------
const pier = new THREE.Group(); scene.add(pier);
const plankM = toon(0x6e5946, { surf: 0.4, plank: 0.24 }), pileM = toon(0x2e2620);
pier.add(P(box(14, 0.22, 3.2, plankM, 0.03), -29, 1.0, 0)); for (let x = -35; x <= -22.5; x += 2.5) for (const z of [-1.5, 1.5]) pier.add(P(ol(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 8), pileM, 0.02), x, -0.1, z));
pier.add(P(box(30, 2.4, 60, toon(0x1a2622), 0.04), -51, 0.6, 0)); pier.add(P(box(3, 2.4, 2.6, toon(0x6a3a2a)), -33.5, 2.3, -3.2));
{ const p = box(0.14, 3.2, 0.14, postM); p.position.set(-22.8, 2.7, 1.4); pier.add(p); const g = glowSprite(0xffc070, 2.6); g.position.set(-22.8, 4.35, 1.4); pier.add(g); const s = plane(1.6, 0.6, 256, 96, signT(['FERRY'], '#22324a', '#f4efe0', 70, 256, 96), { side: THREE.DoubleSide }); s.position.set(-33.5, 3.9, -1.88); pier.add(s); }
const pierL = new THREE.PointLight(0xffb060, 0, 16, 1.1); pierL.position.set(-23, 4.2, 1.4); scene.add(pierL);
{ const q = rng(31); for (let i = 0; i < 22; i++) { const h = 3 + q() * 7, c = new THREE.Mesh(new THREE.ConeGeometry(1.4 + q(), h, 7), new THREE.MeshBasicMaterial({ color: 0x07110f })); c.position.set(-40 - q() * 18, 1.8 + h / 2, -22 + i * 2.1); pier.add(c); } }

// ---------- the island (far away, then the dock at dawn) ----------
const island = new THREE.Group(); scene.add(island);
const isM = toon(0x2c3a2e, { fog: false });
island.add(P(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 10, 0, PI * 2, 0, PI / 2), isM), 62, -2, 0)); island.children[0].scale.set(1.0, 0.36, 1.25);
const hillY = (x, z) => 10.8 * Math.sqrt(Math.max(0, 1 - ((x - 62) / 30) ** 2 - (z / 37.5) ** 2)) - 2;
const lhouse = new THREE.Group(); island.add(lhouse); lhouse.position.set(30, 0.6, 8); island.add(P(box(5, 2.4, 5, toon(0x3a3a38), 0.04), 30, -0.6, 8));
{ const tw = ol(new THREE.CylinderGeometry(0.9, 1.4, 11, 16), toon(0xf0ece0), 0.04); tw.position.y = 5.5; lhouse.add(tw); for (const y of [2.5, 6.5]) { const b = ol(new THREE.CylinderGeometry(1.32 - y * 0.035, 1.36 - y * 0.035, 1.3, 16), toon(0xb8322a), 0.0); b.position.y = y; lhouse.add(b); } const top = ol(new THREE.CylinderGeometry(1.1, 1.1, 1.4, 12), toon(0x2a3a3a), 0.03); top.position.y = 11.7; lhouse.add(top); const cap = ol(new THREE.ConeGeometry(1.3, 1.1, 12), toon(0xb8322a), 0.03); cap.position.y = 12.95; lhouse.add(cap); }
const lhG = glowSprite(0xfff0c0, 7); lhG.position.set(30, 12.3, 8); island.add(lhG);
const beamM = new THREE.MeshBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
const beamG = new THREE.ConeGeometry(4, 90, 24, 1, true); beamG.translate(0, -45, 0); beamG.rotateZ(PI / 2); const lbeam = new THREE.Mesh(beamG, beamM); lbeam.position.set(30, 12.3, 8); island.add(lbeam);
{ const q = rng(44); for (let i = 0; i < 14; i++) { const hx = 36 + q() * 24, hz = -20 + q() * 34, hh = 2.5 + q() * 2.5, by = hillY(hx, hz) - 0.5; const hb = box(3.2, hh, 3, toon([0x8a6a5a, 0x5a6a7a, 0xa89a7a][i % 3]), 0.03); hb.position.set(hx, by + hh / 2, hz); island.add(hb); const wl = glowSprite(0xffc070, 1.2); wl.position.set(hx - 1.62, by + hh * 0.5, hz); island.add(wl); } }
const idock = new THREE.Group(); island.add(idock); idock.add(P(box(28, 0.22, 2.6, plankM, 0.03), 18, 1.15, -4.6)); for (let x = 5; x <= 31; x += 2.6) for (const z of [-5.7, -3.5]) idock.add(P(ol(new THREE.CylinderGeometry(0.15, 0.15, 2.6, 8), pileM, 0.02), x, 0, z));
for (const x of [8, 16, 24]) { idock.add(P(box(0.12, 2.6, 0.12, postM), x, 2.45, -5.8)); }
const ISL_FAR = [150, 0, -30], ISL_NEAR = [0, 0, 0];

// ---------- the swimmers: instanced heads (eyes, weed-hair), wading bodies, hands ----------
function merge(parts) { const pos = [], nor = [], col = []; for (const [g0, c, m] of parts) { const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }
const Mx = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s));
const SK = new THREE.Color('#9dbab3'), WEED = new THREE.Color('#2f4a3a'), SHIRT = new THREE.Color('#34433f'), PANTS = new THREE.Color('#252c30');
const outl = (g, w) => { const o = g.clone(), p = o.attributes.position, n = o.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); return o; };
const strands = (y0, rr, n, len) => { const a = []; for (let i = 0; i < n; i++) { const ang = PI * 0.15 + (PI * 1.7) * i / (n - 1), x = Math.cos(ang) * rr, z = Math.sin(ang) * rr * 0.9 + 0.03; a.push([new THREE.CapsuleGeometry(0.026, len, 3, 6), WEED, Mx(x * 1.05, y0 - len / 2, z, z * 0.5, 0, -x * 0.6)]); } return a; };
const DK = new THREE.Color('#16221f'); const rag = (() => { const q = rng(31), a = []; for (let i = 0; i < 15; i++) { const ang = PI * 0.08 + PI * 1.84 * i / 14 + (q() - 0.5) * 0.15, rr = 0.172, x = Math.cos(ang) * rr, z = Math.sin(ang) * rr * 0.95 + 0.025, len = 0.18 + q() * 0.26; a.push([new THREE.CapsuleGeometry(0.013 + q() * 0.014, len, 3, 5), WEED, Mx(x * 1.05, 0.29 - len / 2, z, z * 0.5 + (q() - 0.5) * 0.3, 0, -x * 0.7 + (q() - 0.5) * 0.3)]); } for (const [x, l] of [[-0.1, 0.16], [0.035, 0.12], [0.115, 0.19]]) a.push([new THREE.CapsuleGeometry(0.011, l, 3, 5), WEED, Mx(x, 0.34 - l / 2, -0.168 + Math.abs(x) * 0.35, -0.12, 0, -x)]); return a; })();
const headParts = [[new THREE.SphereGeometry(0.19, 14, 10), SK, Mx(0, 0.2, 0, 0, 0, 0, [0.92, 1.1, 0.95])], [new THREE.SphereGeometry(0.2, 14, 8, 0, PI * 2, 0, PI * 0.36), WEED, Mx(0, 0.225, 0.03, 0.5)], ...[-1, 1].map(e => [new THREE.SphereGeometry(0.058, 10, 8), DK, Mx(e * 0.07, 0.215, -0.142, 0, 0, 0, [1, 0.95, 0.6])]), [new THREE.SphereGeometry(0.05, 10, 8), DK, Mx(0, 0.095, -0.146, -0.35, 0, 0, [0.85, 1.25, 0.5])], [new THREE.SphereGeometry(0.3, 12, 8), SHIRT, Mx(0, -0.14, 0.02, 0, 0, 0, [1.15, 0.5, 0.62])], ...rag];
const hG = merge(headParts), hOG = outl(hG, 0.022);
const eyeG = merge([[new THREE.SphereGeometry(0.034, 8, 6), SK, Mx(-0.068, 0.215, -0.17)], [new THREE.SphereGeometry(0.034, 8, 6), SK, Mx(0.068, 0.215, -0.17)]]);
const NH = 330; const hBody = new THREE.InstancedMesh(hG, toon(0xffffff, { vertexColors: true }), NH), hOut = new THREE.InstancedMesh(hOG, OUT, NH), hEye = new THREE.InstancedMesh(eyeG, new THREE.MeshBasicMaterial({ color: 0xe6fff8, fog: false }), NH);
{ const q = rng(8), c = new THREE.Color(); for (let i = 0; i < NH; i++) { c.setHSL(0.45 + q() * 0.12, 0.08 + 0.12 * q(), 0.62 + q() * 0.3); hBody.setColorAt(i, c); } }
const bodyParts = [[new THREE.CapsuleGeometry(0.1, 0.6, 3, 8), PANTS, Mx(-0.11, 0.42, 0)], [new THREE.CapsuleGeometry(0.1, 0.6, 3, 8), PANTS, Mx(0.11, 0.42, 0)], [new THREE.CapsuleGeometry(0.21, 0.42, 3, 10), SHIRT, Mx(0, 1.12, -0.02, -0.12)], [new THREE.SphereGeometry(0.17, 12, 8), SK, Mx(0, 1.6, -0.08)], [new THREE.SphereGeometry(0.18, 12, 8, 0, PI * 2, 0, PI * 0.5), WEED, Mx(0, 1.63, -0.05, 0.4)],
  [new THREE.CapsuleGeometry(0.065, 0.5, 3, 8), SK, Mx(-0.24, 1.42, -0.32, -1.35)], [new THREE.CapsuleGeometry(0.065, 0.5, 3, 8), SK, Mx(0.24, 1.42, -0.32, -1.35)], ...strands(1.63, 0.15, 6, 0.36).map(([g, c, m]) => [g, c, m])];
const bG = merge(bodyParts), bOG = outl(bG, 0.03), bEG = merge([[new THREE.SphereGeometry(0.035, 8, 6), SK, Mx(-0.062, 1.62, -0.23)], [new THREE.SphereGeometry(0.035, 8, 6), SK, Mx(0.062, 1.62, -0.23)]]);
const NB = 46; const bBody = new THREE.InstancedMesh(bG, toon(0xffffff, { vertexColors: true }), NB), bOut = new THREE.InstancedMesh(bOG, OUT, NB), bEye = new THREE.InstancedMesh(bEG, hEye.material, NB);
{ const q = rng(18), c = new THREE.Color(); for (let i = 0; i < NB; i++) { c.setHSL(0.45 + q() * 0.12, 0.1 * q(), 0.66 + q() * 0.3); bBody.setColorAt(i, c); } }
const handParts = [[new THREE.SphereGeometry(0.085, 10, 8), SK, Mx(0, 0, 0, 0, 0, 0, [1, 1.2, 0.42])], ...[-0.06, -0.02, 0.02, 0.06].map((x, i) => [new THREE.CapsuleGeometry(0.019, [0.09, 0.12, 0.115, 0.085][i], 3, 6), SK, Mx(x * 1.1, 0.13 + [0.09, 0.12, 0.115, 0.085][i] * 0.3, 0, 0, 0, -x * 1.5)]), [new THREE.CapsuleGeometry(0.021, 0.07, 3, 6), SK, Mx(-0.1, 0.0, 0, 0, 0, 1.0)]];
const hdG = merge(handParts), hdOG = outl(hdG, 0.012);
const NHD = 110; const hdBody = new THREE.InstancedMesh(hdG, toon(0xffffff, { vertexColors: true }), NHD), hdOut = new THREE.InstancedMesh(hdOG, OUT, NHD);
for (const m of [hBody, hOut, hEye, bBody, bOut, bEye, hdBody, hdOut]) { m.frustumCulled = false; scene.add(m); }
let hn = 0, bn = 0, hdn = 0;
function hAdd(x, y, z, ry, s = 1, tilt = 0) { if (hn >= NH) return; dmy.position.set(x, y, z); dmy.rotation.set(tilt, ry, 0, 'YXZ'); dmy.scale.setScalar(s); dmy.updateMatrix(); for (const m of [hBody, hOut, hEye]) m.setMatrixAt(hn, dmy.matrix); hn++; }
function bAdd(x, y, z, ry, rx = 0, rz = 0) { if (bn >= NB) return; dmy.position.set(x, y, z); dmy.rotation.set(rx, ry, rz, 'YXZ'); dmy.scale.setScalar(1); dmy.updateMatrix(); for (const m of [bBody, bOut, bEye]) m.setMatrixAt(bn, dmy.matrix); bn++; }
function hdAdd(x, y, z, ry, roll = 0, s = 1) { if (hdn >= NHD) return; dmy.position.set(x, y, z); dmy.rotation.set(0, ry, roll, 'YXZ'); dmy.scale.setScalar(s); dmy.updateMatrix(); for (const m of [hdBody, hdOut]) m.setMatrixAt(hdn, dmy.matrix); hdn++; }
// a field of heads in an annulus around (cx,cz). o.look: [x,z] they face; o.turn: 0..1 blend from idle to facing; o.sub: how far under
function hRing(cx, cz, r0, r1, n, seed, t, o = {}) { const q = rng(seed); for (let i = 0; i < n; i++) { const a = q() * PI * 2, r = r0 + (r1 - r0) * Math.sqrt(q()), ph = q() * 6.28, s = 0.92 + q() * 0.16, idle = q() * 6.28; let x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
  if (o.pull) { const tx = o.pull[0], tz = o.pull[1], k = clamp(o.pull[2] * (0.75 + q() * 0.5)); const d = Math.hypot(tx - x, tz - z), stop = Math.min(d, (o.pull[3] ?? 2.2) + q() * 2.5); x = lerp(x, tx - (tx - x) / Math.max(0.01, d) * stop, k); z = lerp(z, tz - (tz - z) / Math.max(0.01, d) * stop, k); }
  let ry = idle + Math.sin(t * 0.4 + ph) * 0.3; if (o.look) { const f = face(x, z, o.look[0], o.look[1]) + (q() - 0.5) * 0.3, k = clamp((o.turn ?? 1) * (1.4 - q() * 0.5)); ry = lerp(ry, f + Math.round((ry - f) / (2 * PI)) * 2 * PI, k); }
  const sub = (o.sub ?? 0) + (o.rise !== undefined ? (1 - clamp(o.rise * 2 - q())) * 0.5 : 0); hAdd(x, Math.sin(t * 1.6 + ph) * 0.04 - sub, z, ry, s, (o.tilt || 0) + Math.sin(t * 1.1 + ph) * 0.05);
  if (o.wake) wAdd(x, z, ry, o.wake * (0.8 + q() * 0.5), 0.9); } }
const heads = (list, t) => list.forEach(([x, z, ry, sub = 0, s = 1, tl = 0], i) => hAdd(x, Math.sin(t * 1.6 + i) * 0.04 - sub, z, ry, s, tl + Math.sin(t * 1.1 + i * 2) * 0.05));

// close-up swimmers: jointed adults with blank white eyes and weed hair. No gore.
function swimmer(i) { const g = person({ top: [0x34433f, 0x403a44][i], legs: 0x252c30, hair: 0x1c3326, skin: '#86a6a0' }); const J = g.userData.J; const hm = J.head.children[0].userData.body.material; hm.map = swFace; hm.needsUpdate = true;
  const em = new THREE.MeshBasicMaterial({ color: 0xe6fff8, fog: false }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), em); e.position.set(s * 0.058, 0.0, -0.2); J.head.add(e); }
  for (let k = 0; k < 7; k++) { const a = PI * 0.1 + PI * 1.8 * k / 6, st = ol(new THREE.CapsuleGeometry(0.022, 0.34, 3, 6), toon(0x1c3326), 0.006); st.position.set(Math.cos(a) * 0.2, -0.1, Math.sin(a) * 0.19 + 0.04); st.rotation.z = -Math.cos(a) * 0.25; J.head.add(st); }
  g.visible = false; scene.add(g); return g; }
const SW = [0, 1].map(swimmer);
const swAt = (i, x, y, z, ry, p) => { const c = SW[i]; c.visible = true; c.position.set(x, y, z); c.rotation.set(0, ry, 0); c.pose(p); };

// ---------- cast ----------
const posePlus = (ch, p) => { ch.pose(p); const J = ch.userData.J; for (const k of ['armL', 'armR']) { J[k].rotation.y = 0; } J.armR.rotation.z = -0.13 + (p.inR || 0); J.armL.rotation.z = 0.13 - (p.inL || 0); if (p.hush) reachTo(ch, 'R', [0.02, 0.71 + (p.headX || 0) * -0.05, -0.27], [-0.5, -1, -0.1]); if (p.toR) reachTo(ch, 'R', p.toR, p.poleR); if (p.toL) reachTo(ch, 'L', p.toL, p.poleL); };
const hero = person({ top: 0x41608f, legs: 0x2a2e3a, hair: 0x3a2414, skin: '#c08a64', jacket: 0xd9d2c0, hairStyle: 'under' }); scene.add(hero); const HJ = hero.userData.J;
{ const knit = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#8e2a2e'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < w; i += 10) x.fillRect(i, 0, 4, h); }); knit.wrapS = THREE.RepeatWrapping;
  const bn = ol(new THREE.SphereGeometry(0.236, 24, 12, 0, PI * 2, 0, PI * 0.5), toon(0xffffff, { map: knit }), 0.012); bn.scale.set(0.97, 1.16, 1.0); bn.position.set(0, 0.035, 0.012); bn.rotation.x = 0.16; HJ.head.add(bn); const cuff = ol(new THREE.TorusGeometry(0.222, 0.036, 8, 24), toon(0x6e1e22), 0.008); cuff.rotation.x = PI / 2 + 0.16; cuff.position.set(0, 0.045, 0.012); HJ.head.add(cuff); const pom = ol(new THREE.SphereGeometry(0.07, 12, 8), toon(0xe8dcc8), 0.008); pom.position.set(0, 0.3, 0.06); HJ.head.add(pom);
  const col = ol(new THREE.TorusGeometry(0.15, 0.055, 8, 18), toon(0xefe6d0), 0.01); col.rotation.x = PI / 2; col.position.y = 0.64; HJ.torso.add(col);
  for (const s of [-1, 1]) { const pk = box(0.1, 0.08, 0.02, toon(0x2e4670), 0.006); pk.position.set(s * 0.135, 0.44, -0.148); pk.rotation.y = s * -0.35; HJ.torso.add(pk); } }
const heroShoe = []; heroShoe.push(hero.userData.shoeMat);
const SHOE_C = new THREE.Color(0x16181d), FOOT_C = new THREE.Color('#c98f6a');
const phone = new THREE.Group(); { const b = box(0.075, 0.15, 0.012, toon(0x15181c), 0.006); phone.add(b); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.position.z = -0.008; s.rotation.y = PI; phone.add(s); phone.userData.scr = s.material; } HJ.handR.add(phone); phone.position.set(0, -0.06, -0.03); phone.rotation.x = -0.4;
const deck = person({ top: 0x23324a, legs: 0x2a2e36, hair: 0xb8b8b8, skin: '#a8734f', hairStyle: 'under' }); scene.add(deck); const DJ = deck.userData.J;
{ for (const z of [-0.15, 0.15]) { const v = box(0.36, 0.36, 0.08, toon(0xff6a1a), 0.012); v.position.set(0, 0.36, z * 1.05); DJ.torso.add(v); } const strap = box(0.37, 0.05, 0.37, toon(0xe8e0cc), 0.006); strap.position.y = 0.3; DJ.torso.add(strap); const bun = ol(new THREE.SphereGeometry(0.09, 12, 8), toon(0xb8b8b8), 0.01); bun.position.set(0, 0.08, 0.2); DJ.head.add(bun);
  const kc = ol(new THREE.SphereGeometry(0.236, 20, 10, 0, PI * 2, 0, PI * 0.36), toon(0x1f3a5a), 0.01); kc.position.y = 0.05; DJ.head.add(kc); }
const PAX = [[-3.0, -1.8, 0x6a4a3a, 0x9a9a9a, '#e8c4a0'], [-3.0, 0.8, 0x8a2f4a, 0x1a1010, '#7a4a30'], [-1.6, -0.8, 0x3a6a5a, 0x2a1a10, '#d9a273'], [-1.6, -1.8, 0xc8a040, 0x6a3a1a, '#f0c8a8'], [-0.2, 0.8, 0x4a4a5a, 0x0e0e0e, '#5a3a28'], [-0.2, -1.8, 0x2f5a8a, 0xa04a20, '#e8b890'], [1.2, 1.8, 0x7a3a2a, 0x101010, '#c08a60'], [1.2, -0.8, 0x5a7a3a, 0x3a2a1a, '#a06a48'], [1.2, 0.8, 0xb85a2a, 0x404040, '#e0b080']]
  .map(([x, z, top, hair, skin], i) => { const p = person({ top, legs: 0x2a2e36, hair, skin, hairStyle: [1, 3, 5, 7].includes(i) ? 'long' : 'short' }); scene.add(p); p.userData.seat = [x, z]; return p; });
{ const gl2 = new THREE.Group(); for (const s of [-1, 1]) { const r = ol(new THREE.TorusGeometry(0.045, 0.008, 6, 14), toon(0x1a1a1a), 0.004); r.position.set(s * 0.06, 0.0, -0.205); gl2.add(r); } PAX[0].userData.J.head.add(gl2); }
const SIT = { legL: 1.5, legR: 1.5, knL: 1.5, knR: 1.5, y: -0.36, armL: 0.55, elL: 0.9, armR: 0.55, elR: 0.9 };
const KNEEL = { legL: 0.15, legR: -0.1, knL: 1.5, knR: 1.6, y: -0.43 };
const HUSH = { hush: 1 };
const setMood = (ch, m) => { if (ch.userData.m !== m) { ch.userData.setMood(m); ch.userData.m = m; } };
const at = (ch, x, z, ry, mood, p, y = 1.2) => { ch.visible = true; ch.position.set(x, y, z); ch.rotation.set(0, ry, 0); setMood(ch, mood); posePlus(ch, p); };
const FWD = -PI / 2, BACK = PI / 2;   // facing the bow (+x) / facing the stern (-x)
const HERO_SEAT = [-1.6, 1.8];
function seatAll(t, mood = 'scared', skip = []) { PAX.forEach((p, i) => { if (skip.includes(i)) return; const [x, z] = p.userData.seat; at(p, x - 0.05, z, FWD, mood, { ...SIT, headX: 0.05 + Math.sin(i * 3) * 0.1, headY: Math.sin(i * 7) * 0.2, y: SIT.y + breath(t + i) }); }); }
const heroSeat = (t, mood, p = {}) => at(hero, HERO_SEAT[0] - 0.05, HERO_SEAT[1], FWD, mood, { ...SIT, y: SIT.y + breath(t), ...p });
const deckFront = (t, mood, p = {}) => at(deck, 3.05, -1.0, BACK, mood, { armL: 0.3, armR: 0.3, y: breath(t), ...p });
const hideCast = () => { hero.visible = deck.visible = false; PAX.forEach(p => p.visible = false); SW.forEach(s => s.visible = false); };

// where the thrown ring floats, and where it is seen at dawn
const RING = [-24, 12], RING_D = [-40, -40];
const START_SET = ['pocket', 'open_water', 'hero_hush', 'ferry_wide', 'eyes_up', 'ear_turn', 'loop'];
// frame 0 and the loop share one composition
const OPEN = { from: [-6.35, 3.75, -0.65], to: [-7.5, 2.75, -0.1], look: [-10.8, 0.1, 0.6], fov: 46 };
function openStage(t, k) { at(hero, -7.0, 0.35, BACK, 'scared', { ...HUSH, armL: 0.45, elL: 0.3, headX: 0.32, y: breath(t) });
  hRing(-19.5, 1, 2, 11, 70, 11, t, { look: [-7, 0.3], turn: 1, pull: [-7.6, 0.3, 0.12 + k * 0.1, 1.2], wake: 0.9, rise: 0.6 + k });
  heads([[-8.5, -0.15, face(-8.5, -0.15, -7, 0.3), lerp(0.6, -0.3, clamp(k * 3.5)), 1.12, lerp(0.1, 0.75, clamp(k * 3))], [-9.5, 1.3, face(-9.5, 1.3, -7, 0.3), lerp(0.4, 0, clamp(k * 3)), 1.05], [-10.0, -0.9, face(-10.0, -0.9, -7, 0.3), 0, 1.05, 0.3], [-10.3, 0.8, face(-10.3, 0.8, -7, 0.3), lerp(0.4, 0, clamp(k * 2.5)), 1.05, 0.3], [-9.3, 1.9, face(-9.3, 1.9, -7, 0.3), 0.05, 1, 0.3], [-9.1, -1.4, face(-9.1, -1.4, -7, 0.3), lerp(0.5, 0, clamp(k * 3 - 0.3)), 1, 0.4]], t);
  for (let i = 0; i < 16; i++) { const q = rng(60 + i), x = -22.4 + q() * 0.6 - (i % 4) * 1.3, z = -1.3 + (i * 0.71) % 2.6, step = clamp((t * 0.9 + q()) % 1); const off = x > -22.6 && step > 0.4; bAdd(off ? x + 0.5 : x, off ? 1.1 - (step - 0.4) * 2.4 : 1.11, z, FWD + (q() - 0.5) * 0.4, off ? 0.3 : 0, Math.sin(t * 3 + i) * 0.06); } }

const pocket = new THREE.Group(); HJ.hips.add(pocket); pocket.visible = false;
{ const pb = box(0.105, 0.215, 0.016, toon(0x15181c), 0.007); pb.position.set(-0.088, 0.035, 0.168); pb.rotation.z = 0.12; pocket.add(pb);
  const pT = canvasTex(256, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d4a6e'); g.addColorStop(1, '#0b1c2c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '112px Anton'; x.fillText('11:59', w / 2, 96); x.fillStyle = '#ffd23a'; x.beginPath(); x.roundRect(16, 178, w - 32, 118, 24); x.fill(); x.fillStyle = '#1a1206'; x.font = '62px Anton'; x.fillText('ALARM', w / 2, 240); });
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.2), new THREE.MeshBasicMaterial({ map: pT })); sc.position.set(-0.088, 0.035, 0.1775); sc.rotation.z = 0.12; pocket.add(sc);
  const pc = box(0.14, 0.12, 0.022, toon(0x343a4a, { rim: 0.8 }), 0.008); pc.position.set(-0.088, -0.095, 0.166); pc.rotation.x = 0.1; pocket.add(pc); }
const PK = { from: [-5.78, 2.42, 0.12], to: [-6.1, 2.24, 0.03], look: [-9.6, 1.38, 0.06], fov: 54 };
function pocketStage(t, k) { pocket.visible = true; phone.visible = false; at(hero, -6.75, -0.15, BACK, 'scared', { hush: 1, headX: 0.25, headY: Math.sin(t * 1.3) * 0.12, y: breath(t), spread: 0.09 });
  const e = clamp(k * 1.9), rise = e * e * (3 - 2 * e); swAt(0, -8.02, lerp(-0.5, -0.02, rise), 0.36, face(-8.02, 0.36, -6.6, 0.0), { lean: 0.12, headX: -0.05, headZ: lerp(0.3, 0.12, rise), toL: [0.2, 0.62, -0.5], toR: [-0.24, 0.6, -0.48] });
  hRing(-15.5, 0.6, 1, 8, 84, 11, t, { look: [-7, 0.1], turn: 1, pull: [-8.6, 0.3, 0.1 + k * 0.14, 1.6], wake: 0.9 });
  heads([[-9.2, 1.05, face(-9.2, 1.05, -7, 0), lerp(0.5, -0.05, clamp(k * 2.4)), 1.1, 0.35], [-9.9, 0.1, face(-9.9, 0.1, -7, 0), lerp(0.45, 0, clamp(k * 3 - 0.3)), 1.05, 0.3], [-10.4, 1.3, face(-10.4, 1.3, -7, 0), 0, 1.05, 0.3], [-11.2, 0.6, face(-11.2, 0.6, -7, 0), 0, 1, 0.3]], t); }

// ---------- shots ----------
const S = {
  // frame 0: his alarm is set, his phone is in his back pocket, and they are right behind the rail
  pocket(t, u, k) { pocketStage(t, k); return { set: 'mid', c: [PK.from, PK.to, PK.look, PK.fov], L: 1, engine: 1, calm: 1, eo: 1, amb: 1.35, stern: 0.7, focus: 2.4, rim: 0.8, hh: 2.6, capY: 430, capSize: 170 }; },
  open_water(t, u, k) { openStage(t, k); hero.visible = false; return { set: 'start', c: [OPEN.from, OPEN.to, OPEN.look, OPEN.fov], L: 1, engine: 1, calm: 1, eo: 1 }; },
  hero_hush(t, u, k) { seatAll(t); at(hero, -7.0, 0.35, BACK, 'scared', { hush: 1, armL: 0.45, elL: 0.3, headX: 0.08 + Math.sin(t * 1.5) * 0.04, headY: lerp(0.25, -0.15, k), y: breath(t) }); hRing(-14, 1, 3, 10, 40, 12, t, { look: [-7, 0.3], turn: 1, wake: 0.8 });
    return { set: 'start', c: [[-8.7, 2.7, -0.1], [-8.45, 2.72, 0.05], [-7.0, 2.72, 0.33], 42], L: 1, engine: 1, noPhone: 1, stern: 0.8, noCap: 1 }; },
  ferry_wide(t, u, k) { seatAll(t); at(hero, -7.0, 0.35, BACK, 'scared', { ...HUSH, y: breath(t) }); hRing(-16, 0, 2, 9, 60, 13, t, { look: [-7, 0], turn: 1, pull: [-7.6, 0, 0.1, 2.5], wake: 1 }); openStage(t, 0.4);
    return { set: 'start', c: [[-31.5, 7.2, 8.5], [-30.2, 6.8, 7.6], [-6, 1.6, 0], 40], L: 1, engine: 1, noPhone: 1 }; },
  eyes_up(t, u, k) { heads([[-1.9, 4.9, 0, lerp(0.45, 0, clamp(k * 3)), 1.1], [-0.9, 5.6, -0.15, lerp(0.45, 0, clamp(k * 3 - 0.4)), 1.05], [-3.1, 5.4, 0.2, lerp(0.45, 0, clamp(k * 3 - 0.8)), 1.05]], t); hRing(-2, 9, 1, 9, 30, 14, t, { look: [-2, 2.8], turn: 1 });
    return { set: 'start', c: [[-1.5, 1.05, 2.95], [-1.6, 0.95, 3.0], [-2.0, 0.25, 8], 44], L: 1, engine: 1 }; },
  ear_turn(t, u, k) { const turn = clamp((k - 0.15) / 0.18); swAt(0, 2.1, -1.62, 5.4, lerp(PI / 2, 0, turn * turn * (3 - 2 * turn)), { armL: 0.3, armR: 0.3, headX: lerp(0, -0.15, turn), headZ: lerp(0.25, 0, turn) }); hRing(2, 9, 2, 8, 20, 15, t, {});
    return { set: 'start', c: [[2.35, 1.15, 3.1], [2.3, 1.05, 3.25], [2.1, 0.22, 5.4], 34], L: 1, engine: 1 }; },
  notice(t, u, k) { return { c: [[-6.9, 2.55, 0.35], [-6.3, 2.48, 0.12], [-4.06, 2.3, 0.02], 40], L: 0.8, engine: 1, noCap: 1 }; },
  island(t, u, k) { hRing(20, 0, 6, 30, 50, 16, t, { look: [0, 0], turn: 0.4 }); return { c: [[6.6, 3.1, 0.7], [7.1, 3.0, 0.6], [180, 8, -21], 26], L: 1, engine: 1 }; },
  deckhand(t, u, k) { seatAll(t); deckFront(t, 'determined', { hush: 1, headX: 0.02, headY: -0.12 }); return { c: [[1.2, 2.45, -0.35], [1.55, 2.5, -0.55], [3.05, 2.68, -1.0], 44], inside: 1, L: 0.9, engine: 1 }; },
  shoes(t, u, k) { seatAll(t); heroSeat(t, 'scared', { lean: 0.55, headX: 0.35, armL: 1.2, elL: 0.2, armR: 1.0, elR: 0.3, legL: lerp(1.5, 1.1, k), knL: lerp(1.5, 2.0, k) }); deckFront(t, 'calm');
    return { c: [[-2.55, 1.85, -0.75], [-2.7, 1.8, -0.65], [-3.7, 1.25, 0.5], 48], L: 1, engine: 1, bare: k > 0.35, inside: 1 }; },
  cabin_wide(t, u, k) { seatAll(t); heroSeat(t, 'scared'); deckFront(t, 'calm', { headY: Math.sin(t) * 0.3 }); return { c: [[3.65, 3.3, -1.95], [3.55, 3.25, -1.7], [-3.6, 1.95, 0.7], 58], inside: 1, L: 1, engine: 1 }; },
  faces(t, u, k) { seatAll(t); heroSeat(t, 'scared'); return { c: [[2.75, 2.75, -1.5], [2.75, 2.75, 1.4], [1.15, 2.62, 0], 40], inside: 1, L: 1, engine: 1 }; },
  scrape(t, u, k) { const j = k > 0.3 && k < 0.6 ? Math.sin(t * 60) * 0.04 : 0; for (let i = 0; i < 6; i++) { const x = lerp(-1 + i * 1.3, 2.2 + i * 1.3, k); hdAdd(x, 0.25 + (i % 2) * 0.35, 2.86, PI, 0.3 * Math.sin(i), 1.1); } hRing(0, 6, 0.5, 6, 18, 17, t, { look: [0, 2.8], sub: 0.12 });
    return { c: [[-4 + j, 0.55, 4.2], [-2.6 + j, 0.5, 4.1], [4, 0.45, 2.9], 44], L: 1, engine: k < 0.55 ? 1 : 0 }; },
  engine_dies(t, u, k) { seatAll(t); deck.visible = false; return { c: [[2.7, 2.2, -0.95], [2.8, 2.17, -1.05], [3.33, 2.02, -1.55], 34], inside: 1, L: k < 0.35 ? 1 : k < 0.45 ? 0.15 : k < 0.52 ? 0.7 : 0.32, eng: k < 0.4 ? 1 - k : 0 }; },
  drift_wide(t, u, k) { seatAll(t); hRing(0, 0, 6.5, 26, 190, 18, t, { look: [0, 0], turn: 0.3 }); return { c: [[6, 25, 19], [5.2, 24, 18], [0, 0, 0], 42], L: 0.32 }; },
  water_close(t, u, k) { heads([[lerp(2.5, 0.2, k), 5.6, face(2.5, 5.6, 0, 2.8), 0.12, 1.1], [lerp(-1.2, -2.8, k), 7.2, PI / 2 + 0.3, 0.16, 1], [lerp(4.5, 2.6, k), 8.5, -PI / 2, 0.1, 1]], t); for (const [x, z, r] of [[lerp(2.5, 0.2, k), 5.6, PI / 2], [lerp(-1.2, -2.8, k), 7.2, -PI / 2]]) wAdd(x, z, r, 1.2, 0.9);
    return { c: [[4.4, 0.5, 3.6], [4.1, 0.46, 3.7], [0, 0.0, 6.6], 48], L: 0.32 }; },
  tap_glass(t, u, k) { seatAll(t); heroSeat(t, 'shocked', { headY: -0.55 }); const tap = (k > 0.22 && k < 0.32) || (k > 0.55 && k < 0.65); swAt(1, -1.75, 1.2, 2.68, 0, { armR: tap ? 2.25 : 2.05, elR: 0.5, armL: 0.6, elL: 0.6, lean: 0.15, headX: -0.05 });
    return { c: [[-0.95, 2.72, 1.42], [-1.0, 2.74, 1.52], [-1.9, 2.95, 2.62], 44], inside: 1, L: 0.32 }; },
  tap_face(t, u, k) { seatAll(t); heroSeat(t, 'shocked', { headY: -0.5, armL: 0.9, elL: 1.4, armR: 0.6, elR: 1.2 }); swAt(1, -2.3, 1.2, 2.68, 0.2, { armR: 2.1, elR: 0.5, armL: 0.6, lean: 0.12 });
    return { c: [[-0.45, 2.78, 1.2], [-0.6, 2.76, 1.3], [-1.75, 2.66, 1.95], 42], inside: 1, L: 0.32 }; },
  shaker(t, u, k) { seatAll(t, 'scared', [0]); heroSeat(t, 'scared'); const sh = Math.sin(t * 38) * 0.05; at(PAX[0], -3.05, -1.8, FWD, 'scared', { ...SIT, toL: [0.1, 0.52 + sh * 0.3, -0.22], toR: [-0.08, 0.5 - sh * 0.3, -0.24], headZ: sh, headX: 0.12, headY: -0.35, lean: 0.12 });
    return { c: [[-1.55, 2.5, -0.95], [-1.75, 2.5, -1.05], [-3.0, 2.42, -1.78], 46], inside: 1, L: 0.34 }; },
  hold_hand(t, u, k) { seatAll(t, 'scared', [0, 3]); heroSeat(t, 'scared', { headY: 0.6 }); const sh = Math.sin(t * 38) * 0.03 * (1 - k); at(PAX[0], -3.05, -1.8, FWD, 'scared', { ...SIT, toR: [-0.02, 0.42 + sh, -0.4], toL: [0.14, 0.44 + sh, -0.38], headZ: sh, headX: 0.1, headY: -0.45 });
    at(deck, -2.35, -1.2, face(-2.35, -1.2, -3.05, -1.8), 'determined', { ...KNEEL, y: -0.3, toR: [-0.02, 0.44, -0.44], toL: [0.12, 0.42, -0.42], headX: 0.0 });
    return { c: [[-1.35, 2.72, -1.95], [-1.5, 2.68, -1.95], [-2.8, 2.28, -1.5], 54], inside: 1, L: 0.36 }; },
  phone_check(t, u, k) { seatAll(t); heroSeat(t, 'scared', { toR: [-0.05, 0.42, -0.36], toL: [0.12, 0.38, -0.34], headX: 0.35, headY: -0.12, lean: 0.12 }); return { c: [[-0.15, 2.55, 0.95], [-0.32, 2.55, 1.1], [-1.55, 2.38, 1.8], 46], L: 0.28, ph: 0.8, inside: 1, noCap: 1 }; },
  phone_close(t, u, k) { seatAll(t); heroSeat(t, 'scared', { armR: 0.75, elR: 1.05, headX: 0.42 }); return { c: [[-0.35, 2.5, 1.2], [-0.45, 2.48, 1.25], [-1.6, 2.4, 1.8], 40], L: 0.25, ph: 0.8, ui: ['lock', k], dim: 0.55, noCap: 1 }; },
  alarm_screen(t, u, k) { seatAll(t); heroSeat(t, 'scared', { armR: 0.75, elR: 1.05, headX: 0.42 }); return { c: [[-0.35, 2.5, 1.2], [-0.45, 2.48, 1.25], [-1.6, 2.4, 1.8], 40], L: 0.25, ph: 0.8, ui: ['alarm', k], dim: 0.55, noCap: 1 }; },
  hero_shock(t, u, k) { seatAll(t); heroSeat(t, 'shocked', { toR: [-0.05, 0.42, -0.36], toL: [0.12, 0.38, -0.34], headX: 0.02 }); return { c: [[-0.25, 2.5, 1.5], [-0.62, 2.52, 1.62], [-1.62, 2.52, 1.8], 44], inside: 1, L: 0.28, ph: 0.8, roll: 0.05 }; },
  fumble(t, u, k) { seatAll(t); heroSeat(t, 'shocked', { toR: [-0.12, 0.45 + k * 0.1, -0.42], toL: [0.14, 0.5 - k * 0.1, -0.4], lean: 0.2, headX: 0.25 }); phone.visible = false; const x = -1.02, y = 2.2 + Math.sin(PI * k) * 0.3, z = 1.72; loosePhone.visible = true; loosePhone.position.set(x, y, z); loosePhone.rotation.set(k * 9, k * 3, 0.4);
    return { c: [[-0.2, 2.42, 1.05], [-0.25, 2.42, 1.12], [-1.35, 2.36, 1.75], 50], inside: 1, L: 0.28, lp: 0.7, hh: 2.5 }; },
  slip(t, u, k) { seatAll(t); heroSeat(t, 'shocked', { armR: 0.8, elR: 0.4, armL: 0.8, elL: 0.4, lean: 0.05, headX: 0.5 }); phone.visible = false; const f = clamp(k / 0.45), y = f < 1 ? lerp(2.0, 1.215, f * f) : 1.215 + Math.abs(Math.sin((k - 0.45) * 12)) * 0.05 * (1 - k); loosePhone.visible = true; loosePhone.position.set(lerp(-1.1, -0.95, k), y, lerp(1.7, 1.55, k)); loosePhone.rotation.set(f < 1 ? f * 5 : 0, 0.3, 0);
    return { c: [[-0.85, 2.75, 1.25], [-0.86, 2.7, 1.28], [-0.98, 1.22, 1.55], 46], inside: 1, L: 0.25, lp: 0.6 }; },
  slide(t, u, k) { seatAll(t); heroSeat(t, 'shocked', { lean: 0.5, headX: 0.6, armR: 1.4, elR: 0.1 }); phone.visible = false; const e = 1 - Math.pow(1 - k, 2); loosePhone.visible = true; loosePhone.position.set(lerp(-0.95, -0.15, e), 1.215, lerp(1.55, 1.65, e)); loosePhone.rotation.set(0, e * 5, 0);
    return { c: [[-1.35, 1.36, 0.5], [-1.3, 1.36, 0.55], [-0.4, 1.22, 1.55], 50], inside: 1, L: 0.3, lp: 0.6, noCap: 1 }; },
  under_bench(t, u, k) { phone.visible = false; seatAll(t, 'scared', [4]); heroSeat(t, 'shocked', { lean: 0.5, headX: 0.6, armR: 1.4, elR: 0.1 }); loosePhone.visible = true; loosePhone.position.set(-0.15, 1.215, 1.65); loosePhone.rotation.set(0, 5 + PI, 0); const on = k > 0.3;
    return { c: [[0.5, 1.56, 1.45], [0.45, 1.54, 1.5], [-0.15, 1.215, 1.65], 46], inside: 1, L: 0.25, lp: on ? 3.5 : 0.6, ring: on }; },
  heads_turn(t, u, k) { const turn = clamp((k - 0.1) / 0.32); hRing(-1.2, 10.5, 0.5, 7.2, 80, 19, t, { look: [-1.2, 2.6], turn, tilt: 0.22 * turn }); heads([[-1.6, 5.3, lerp(2.6, face(-1.6, 5.3, -1.1, 2.8), turn), 0, 1.1, 0.4 * turn], [-0.4, 6.1, lerp(3.6, face(-0.4, 6.1, -1.1, 2.8) + 2 * PI, turn), 0, 1.1, 0.35 * turn], [-2.5, 6.4, lerp(1.9, face(-2.5, 6.4, -1.1, 2.8), turn), 0, 1.1, 0.35 * turn]], t);
    return { c: [[-1.1, 2.62, 3.0], [-1.15, 2.4, 3.15], [-1.25, 0.1, 7.6], 50], L: 0.3, ring: true, win: 1, amb: 1.25, hh: 1.6 }; },
  swarm_wide(t, u, k) { seatAll(t); hRing(0, 0, 9, 44, 240, 20, t, { look: [0, 0], pull: [0, 0, 0.1 + k * 0.35, 4], wake: 1.6 }); return { c: [[-12, 27, 30], [-11, 26, 28.5], [0, 0, 0], 42], L: 0.25, ring: true, win: 1 }; },
  swim_rush(t, u, k) { const q = rng(21); for (let i = 0; i < 40; i++) { const x = -1.6 + (q() - 0.5) * 9, z0 = 9 + q() * 12, z = lerp(z0, 3.7 + q() * 2.2, clamp(k * (1.3 + q() * 0.5) + 0.15 + q() * 0.2)), ry = face(x, z, lerp(x, -1.5, 0.6), 2.8); hAdd(x, 0.06 + Math.sin(t * 7 + i) * 0.09, z, ry, 1.08, 0.4 + Math.sin(t * 7 + i) * 0.12); wAdd(x, z, ry, 2.2, 1.2); }
    return { c: [[-1.5, 1.55, 3.0], [-1.55, 1.25, 3.15], [-1.6, 0.15, 7.2], 60], L: 0.3, ring: true, win: 1, amb: 1.3, hh: 4, roll: 0.07 }; },
  dive_bench(t, u, k) { seatAll(t, 'scared', [4]); phone.visible = false; const p = clamp(k * 1.6); at(hero, lerp(-1.25, -0.95, p), 1.45, FWD, 'determined', { ...KNEEL, lean: lerp(0.2, 1.05, p), armR: lerp(0.6, 1.7, p), elR: 0.1, armL: lerp(0.4, 1.2, p), elL: 0.3, headX: lerp(0, -0.45, p) }); loosePhone.visible = true; loosePhone.position.set(-0.15, 1.215, 1.65); loosePhone.rotation.set(0, 5, 0);
    return { c: [[0.65, 2.4, 0.05], [0.6, 2.35, 0.1], [-0.7, 1.55, 1.45], 50], inside: 1, L: 0.25, lp: 3.5, ring: true }; },
  snooze(t, u, k) { seatAll(t); loosePhone.visible = false; at(hero, -0.95, 1.45, FWD, 'determined', { ...KNEEL, lean: 1.0, armR: 1.6, elR: 0.3, headX: -0.4 }); return { c: [[-0.35, 2.4, -0.1], [-0.38, 2.35, -0.05], [-0.8, 1.5, 1.4], 46], L: 0.25, ui: ['ring', k], dim: 0.65, ring: k < 0.45 }; },
  hull_hands(t, u, k) { const q = rng(22); for (let i = 0; i < 70; i++) { const x = -7 + q() * 12, y = 0.15 + q() * 0.95, sl = Math.sin(t * 0.8 + i) * 0.04; hdAdd(x + sl, y, 2.86, PI, (q() - 0.5) * 1.2, 1 + q() * 0.2); } hRing(-1, 4.6, 0, 3.5, 40, 23, t, { look: [-1, 2.8], sub: 0.05 });
    return { c: [[-7.2, 0.7, 5.1], [-6.6, 0.68, 4.9], [3, 0.6, 2.85], 46], L: 0.25 }; },
  cabin_still(t, u, k) { seatAll(t, 'scared'); at(hero, -0.95, 1.45, FWD, 'scared', { ...KNEEL, lean: 0.3, armR: 0.6, elR: 1.0, headX: 0.1 }); phone.visible = true; deckFront(t, 'scared');
    const q = rng(24); for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, x = -3.6 + q() * 7.2; hdAdd(x, 2.3 + q() * 0.8, s * 2.31, s > 0 ? PI : 0, (q() - 0.5) * 0.8, 1.1); }
    return { c: [[-3.75, 3.2, 1.85], [-3.7, 3.15, 1.7], [3.6, 2.1, -0.7], 56], inside: 1, L: 0.25 }; },
  deckhand_plan(t, u, k) { seatAll(t, 'scared', [4]); at(hero, -1.0, 1.15, FWD, 'scared', { ...KNEEL, armR: 0.7, elR: 1.1, armL: 0.5, elL: 1.0, headY: 0.35 }); at(deck, -0.72, 0.3, face(-0.72, 0.3, -1.0, 1.15), 'determined', { ...KNEEL, armR: k > 0.4 ? 1.6 : 0.5, elR: 0.05, inR: k > 0.4 ? -0.6 : 0, armL: 0.4, elL: 0.6, headY: k > 0.4 ? -0.3 : 0 });
    return { c: [[0.55, 2.7, 0.15], [0.48, 2.66, 0.2], [-0.9, 2.3, 0.8], 46], inside: 1, L: 0.25 }; },
  ring_wall(t, u, k) { at(hero, -4.75, 1.3, FWD, 'determined', { toR: [-0.12, lerp(0.35, 0.62, k), -0.42], armL: 0.3, y: breath(t) }); hRing(-10, 2, 1, 7, 30, 25, t, { look: [-7, 0] });
    return { c: [[-6.3, 2.85, 0.1], [-6.15, 2.8, 0.2], [-4.1, 2.45, 1.3], 40], L: 0.25, door: 1 }; },
  wedge(t, u, k) { at(hero, -5.1, 1.2, BACK, 'determined', { armR: 1.2, elR: 0.6, armL: 1.2, elL: 0.6, inR: 0.2, inL: 0.2, headX: 0.35, y: breath(t) }); wallRing.visible = false; looseRing.visible = true; looseRing.position.set(-5.55, 2.35, 1.2); looseRing.rotation.set(-PI / 2 + 0.5, 0, 0); phone.visible = false; loosePhone.visible = true; loosePhone.position.set(-5.55 + lerp(0.05, 0.25, k), 2.42, 1.2 + 0.22); loosePhone.rotation.set(0.5, 0, 1.2);
    return { c: [[-6.45, 2.95, 0.85], [-6.35, 2.9, 0.95], [-5.45, 2.4, 1.2], 38], L: 0.25, lp: 0.15, door: 1 }; },
  throw(t, u, k) { const sw = clamp((k - 0.15) / 0.25); at(hero, -6.9, 0.45, BACK, 'determined', { armR: lerp(-1.2, 2.6, sw * sw), elR: lerp(1.2, 0.1, sw), armL: lerp(0.8, -0.4, sw), lean: lerp(-0.25, 0.35, sw), legL: 0.4, legR: -0.3, y: breath(t) }); wallRing.visible = false; phone.visible = false;
    if (k > 0.38) { const f = clamp((k - 0.38) / 0.62); looseRing.visible = true; looseRing.position.set(lerp(-7.6, -19, f), 3.1 + Math.sin(PI * f * 0.75) * 4.5 - f * 1.4, lerp(0.5, 6.2, f)); looseRing.rotation.set(f * 7, f * 2, 0); } else { looseRing.visible = true; looseRing.position.set(-6.55, 2.9 - sw, 0.6); looseRing.rotation.set(0.3, 0, 0.4); }
    hRing(-9, 3, 1, 6, 30, 25, t, { look: [-7, 0] }); return { c: [[-4.55, 3.25, 0.75], [-4.75, 3.2, 0.72], [-14, 4.2, 2.6], 50], L: 0.25 }; },
  ring_lands(t, u, k) { wallRing.visible = false; phone.visible = false; const f = clamp(k * 3.5); looseRing.visible = true; looseRing.position.set(lerp(-20, RING[0], f), lerp(3, 0.08, f), lerp(8, RING[1], f)); looseRing.rotation.set(-PI / 2, 0, 0);
    ripple.visible = f >= 1; const rk = clamp((k - 0.29) * 1.5); ripple.position.set(RING[0], 0.04, RING[1]); ripple.scale.setScalar(0.6 + rk * 4); ripple.material.opacity = 0.6 * (1 - rk); hRing(-11, 2, 1, 6, 40, 26, t, { look: [-7, 0] });
    return { c: [[-5.4, 3.55, -1.4], [-5.6, 3.5, -1.2], [RING[0], 0, RING[1]], 30], L: 0.25 }; },
  wait_faces(t, u, k) { at(hero, -6.9, 0.32, BACK, 'scared', { toR: [-0.05, 0.48, -0.24], toL: [0.06, 0.45, -0.25], headX: -0.02, headY: 0.12, y: breath(t) }); at(deck, -6.7, -0.38, BACK, 'determined', { armL: 0.3, armR: 0.3, headY: -0.15, y: breath(t + 1) }); wallRing.visible = false; phone.visible = false; hRing(-12, 1, 1, 7, 40, 27, t, { look: [-7, 0], sub: 0.05 });
    return { c: [[-9.6, 2.55, -0.5], [-9.35, 2.55, -0.4], [-6.85, 2.72, -0.02], 40], L: 0.3, stern: 1.2 }; },
  ring_rings(t, u, k) { wallRing.visible = false; looseRing.visible = true; looseRing.position.set(RING[0], 0.08, RING[1]); looseRing.rotation.set(-PI / 2, 0, 0); const turn = clamp((k - 0.35) / 0.3); hRing(-13, 6, 1, 7, 46, 28, t, { look: RING, turn, sub: 0.02 });
    return { c: [[-12.5, 1.5, 5.4], [-12.8, 1.45, 5.7], [RING[0], 0.3, RING[1]], 34], L: 0.25, rring: 1 }; },
  heads_away(t, u, k) { wallRing.visible = false; looseRing.visible = true; looseRing.position.set(RING[0], 0.08, RING[1]); looseRing.rotation.set(-PI / 2, 0, 0); hRing(-10, 3, 1, 8, 90, 29, t, { look: RING, pull: [RING[0], RING[1], 0.05 + k * 0.4, 3], wake: 1.4 });
    return { c: [[-6.0, 3.45, -0.5], [-6.15, 3.42, -0.35], [RING[0], 0, RING[1]], 46], L: k < 0.6 ? 0.25 : 1, rring: 1, engine: k > 0.6 ? 1 : 0 }; },
  engine_roar(t, u, k) { const q = rng(30); for (let i = 0; i < 30; i++) fAdd(-7.8 - q() * 6 * (0.4 + k), (q() - 0.5) * 3.6, 0.6 + q() * 1.6 + k, t * (q() - 0.5) * 2); return { c: [[-15, 2.6, 5.2], [-14.4, 2.5, 4.9], [-7.4, 1.0, 0], 44], L: 1, engine: 1, churn: 1 }; },
  chase_ring(t, u, k) { seatAll(t); wallRing.visible = false; looseRing.visible = true; looseRing.position.set(RING[0], 0.08, RING[1]); looseRing.rotation.set(-PI / 2, 0, 0); hRing(RING[0] + 8, RING[1] - 6, 2, 24, 220, 31, t, { look: RING, pull: [RING[0], RING[1], 0.45 + k * 0.4, 1.2], wake: 1.4 });
    return { c: [[10, 30, 6.5], [9, 29.5, 6.3], [-11, 0, 6.2], 46], L: 1, engine: 1, rring: 1 }; },
  ferry_run(t, u, k) { at(hero, 5.6, 0.0, FWD, 'determined', { armL: 0.3, armR: 0.3, y: breath(t) }); for (let i = 0; i < 12; i++) fAdd(8.4 - i * 0.4, (i % 2 ? 1 : -1) * (0.3 + i * 0.22), 0.7 + (i % 3) * 0.25, t * 3 + i); return { c: [[13.5, 1.2, 4.6], [12.9, 1.15, 4.2], [4.5, 2.1, 0], 44], L: 1, engine: 1, dawn: 0.15 }; },
  dawn_dock(t, u, k) { PAX.forEach((p, i) => { const x = 8 + i * 1.25 + k * 1.2, z = -4.75 + (i % 2) * 0.5; at(p, x, z, FWD, 'calm', { ...runPose(t + i, 6, 0.3) }, 1.26); }); at(hero, lerp(5.2, 6.2, k), -4.65, FWD, 'calm', { ...runPose(t, 6, 0.3) }, 1.26);
    at(deck, 4.2, -2.45, 0, 'happy', { armR: 1.6, elR: 0.6, y: breath(t) }); return { set: 'dawn', c: [[-4.5, 5.6, -14], [-3.5, 5.3, -13.2], [12, 2.6, -1], 42], L: 0.6, dawn: 1, bare: 1 }; },
  barefoot(t, u, k) { at(hero, lerp(6.2, 7.6, k), -4.65, FWD, 'calm', { ...runPose(t, 6, 0.4) }, 1.26); return { set: 'dawn', c: [[9.0, 1.75, -5.95], [9.1, 1.72, -5.85], [7.3, 1.4, -4.65], 38], L: 0.6, dawn: 1, bare: 1 }; },
  ring_far(t, u, k) { looseRing.visible = true; looseRing.position.set(RING_D[0], 0.08, RING_D[1]); looseRing.rotation.set(-PI / 2, 0, 0); hRing(RING_D[0], RING_D[1], 1.6, 6, 50, 32, t, { look: RING_D });
    return { set: 'dawn', c: [[10.6, 3.3, -5.3], [10.4, 3.25, -5.1], [RING_D[0], 0, RING_D[1]], 22], L: 0.6, dawn: 1, rring: 1, bare: 1 }; },
  ring_heads(t, u, k) { looseRing.visible = true; looseRing.position.set(RING_D[0], 0.08, RING_D[1]); looseRing.rotation.set(-PI / 2, 0, 0); hRing(RING_D[0], RING_D[1], 1.3, 5, 50, 32, t, { look: RING_D });
    return { set: 'dawn', c: [[RING_D[0] + 6.5, 1.3, RING_D[1] - 4.6], [RING_D[0] + 5.8, 1.2, RING_D[1] - 4.1], [RING_D[0], 0.25, RING_D[1]], 38], L: 0.6, dawn: 1, rring: 1 }; },
  loop(t, u, k) { pocketStage(0, 0); return { set: 'mid', c: [[PK.from[0] + 0.55, PK.from[1] + 0.35, PK.from[2] + 0.12], PK.from, PK.look, PK.fov], L: 1, engine: 1, calm: 1, amb: 1.35, stern: 0.7, focus: 2.4, rim: 0.8, hh: 0.4, clock: 40 }; },
};

const v2 = new THREE.Vector3(); const T_RING = ST('under_bench').t0 + (ST('under_bench').t1 - ST('under_bench').t0) * 0.3;
const post = makePost(renderer), shade = shadowRig(scene, moon, moon.position.toArray());
const lineK = t => { const l = lineAt(t); return clamp((t - l.t0) / Math.max(0.1, l.dur)); };
export function renderFrame(t) {
  LOOK.t = t;
  const sh = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1]; const u = t - sh.t0, k = Math.min(1, u / Math.max(0.01, sh.t1 - sh.t0));
  hn = bn = hdn = wn = fn = 0; hideCast(); phone.visible = true; loosePhone.visible = false; looseRing.visible = false; wallRing.visible = true; ripple.visible = false; pocket.visible = false;
  if (t >= ST('wedge').t0) wallRing.visible = false;
  const d = S[sh.name](t, u, k, sh);
  for (const m of [hBody, hOut, hEye]) { m.count = hn; m.instanceMatrix.needsUpdate = true; } for (const m of [bBody, bOut, bEye]) { m.count = bn; m.instanceMatrix.needsUpdate = true; } for (const m of [hdBody, hdOut]) { m.count = hdn; m.instanceMatrix.needsUpdate = true; }
  // the ferry leaves a wake while the engine runs
  if (d.engine && !d.calm) { for (let i = 0; i < 3; i++) wAdd(-7.7 - i * 0.3, 0, -PI / 2, 9 + i * 9, 3 + i * 4); for (let i = 0; i < 6; i++) { const f = (t * 0.7 + i / 6) % 1; fAdd(-8.2 - f * 9, Math.sin(i * 2.3) * 0.8, 0.8 + f * 1.6, i); } }
  wakes.count = wn; wakes.instanceMatrix.needsUpdate = true; foam.count = fn; foam.instanceMatrix.needsUpdate = true;
  const set = d.set || 'mid'; pier.visible = set === 'start'; pierL.intensity = set === 'start' ? 14 : 0;
  const ip = set === 'dawn' ? ISL_NEAR : ISL_FAR; island.position.set(...ip); idock.visible = set === 'dawn';
  const bare = d.bare || t > (ST('shoes').t0 + (ST('shoes').t1 - ST('shoes').t0) * 0.55) && !START_SET.includes(sh.name); heroShoe.forEach(m => m.color.copy(bare ? FOOT_C : SHOE_C)); shoes.visible = bare && !d.dawn || sh.name === 'shoes';
  doorP.rotation.y = d.door ? -1.4 : 0;
  // light: cabin level, dawn blend
  const L = d.L ?? 1, dw = d.dawn || 0; cabL.forEach(l => l.intensity = 1.9 * L); panelM.color.setRGB(0.25 + 0.75 * L, 0.22 + 0.69 * L, 0.18 + 0.57 * L); sternL.intensity = 1.3 * Math.max(0.35, L) * (d.stern ?? 1); sternG.material.opacity = 0.4 + 0.6 * L;
  skyD.material.opacity = dw; stars.material.opacity = 1 - dw; moonD.material.opacity = 1 - dw; moonPath.material.opacity = (1 - dw) * (d.calm ? 0.7 : 0.8);
  hemi.color.copy(HEMI_N).lerp(HEMI_D, dw); hemi.intensity = (0.8 + dw * 0.7) * (d.inside ? lerp(0.45, 1, L) : 1) * (d.calm ? 1.25 : 1) * (d.amb ?? 1); wallM.color.setHex(0xe4dccb).multiplyScalar(d.inside ? lerp(0.5, 1, L) : 1); moon.intensity = lerp(1.9, 2.5, dw); moon.color.copy(MOONC).lerp(SUNC, dw); sun.intensity = 0; scene.fog.color.copy(FOGN).lerp(FOGD, dw); scene.background.copy(scene.fog.color);
  lbeam.rotation.y = t * 1.1; lbeam.visible = dw < 0.5; lhG.material.opacity = 1 - dw * 0.7;
  wT.offset.set(d.engine ? -t * 0.06 : Math.sin(t * 0.3) * 0.004, Math.sin(t * 0.2) * 0.003);
  // engine console
  const en = d.eng ?? (L > 0.5 ? 1 : 0); con.userData.needle.rotation.z = lerp(1.0, -0.5, en) + Math.sin(t * 30) * 0.02 * en; con.userData.leds.forEach((m, i) => m.visible = en > 0.3 || i === 2); con.userData.lever.rotation.z = en > 0.5 ? -0.5 : 0.3;
  // phone + ring lights
  const ringing = d.ring ? (Math.sin(t * 18) > -0.3 ? 1 : 0.55) : 0;
  phone.userData.scr.color.setScalar(0.08 + (d.ph || 0) + ringing); loosePhone.userData.scr.color.setScalar(Math.min(1, 0.05 + (d.lp || 0) * 0.3 + ringing));
  scene.updateMatrixWorld();
  if (d.noPhone) phone.visible = false; if (phone.visible && (d.ph || ringing)) { phone.getWorldPosition(v2); phoneL.position.copy(v2); phoneL.intensity = (d.ph || 0) * 0.22 + ringing * 1.4; } else if (loosePhone.visible && (d.lp || ringing)) { loosePhone.getWorldPosition(v2); phoneL.position.copy(v2).add(new THREE.Vector3(0, 0.55, 0)); phoneL.intensity = Math.min(0.8, (d.lp || 0) * 0.06 + ringing * 0.16); } else phoneL.intensity = 0;
  phoneGlow.visible = loosePhone.visible && ringing > 0 && Math.hypot(...d.c[0].map((v, i) => v - loosePhone.position.getComponent(i))) > 2; if (phoneGlow.visible) { phoneGlow.position.copy(loosePhone.position).add(new THREE.Vector3(0, 0.05, 0)); phoneGlow.scale.setScalar(0.22 + ringing * 0.18); }
  const rr = d.rring ? (Math.sin(t * 16) > 0 ? 1 : 0.25) : 0; ringL.intensity = rr * 8; if (looseRing.visible) { ringL.position.copy(looseRing.position).add(new THREE.Vector3(0, 0.6, 0)); }
  if (d.win) cabL.forEach(l => l.intensity = 1.9 * L + ringing * 3);
  const c = d.c; if (d.eo) { const e = 1 - (1 - k) ** 2; cam.position.set(lerp(c[0][0], c[1][0], e), lerp(c[0][1], c[1][1], e), lerp(c[0][2], c[1][2], e)); cam.fov = c[3]; cam.updateProjectionMatrix(); cam.lookAt(...c[2]); } else camMove(cam, c[0], c[1], c[2], k, c[3]);
  skyN.position.copy(cam.position); skyD.position.copy(cam.position); stars.position.copy(cam.position); moonD.position.copy(cam.position).addScaledVector(MOONDIR, 480); moonD.lookAt(cam.position);
  moonPath.position.set(cam.position.x + MOONDIR.x * 70, 0.02, cam.position.z + MOONDIR.z * 70); moonPath.rotation.z = Math.atan2(MOONDIR.x, MOONDIR.z);
  handheld(cam, t, d.hh ?? 1, d.roll || 0); shade(cam, c[2], dw > 0.5 ? sun.position.toArray() : MOONL); LOOK.rimC.value.setHex(dw > 0.5 ? 0xffc08a : RIMN); LOOK.rimA.value = d.rim ?? 0.5;
  post.draw(scene, cam, { dof: d.dof ?? 1, focus: d.focus ?? null });
  ctx.globalAlpha = 1; ctx.drawImage(gl, 0, 0); glow(ctx, gl, d.inside ? 0.14 : 0.26);
  if (d.rring && looseRing.visible) { looseRing.getWorldPosition(v2); v2.project(cam); if (v2.z < 1) { const px = (v2.x + 1) / 2 * W, py = (1 - v2.y) / 2 * H; for (let i = 0; i < 3; i++) { const f = (t * 1.4 + i / 3) % 1; ctx.strokeStyle = `rgba(255,236,170,${0.7 * (1 - f) * (rr > 0.5 ? 1 : 0.6)})`; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(px, py, 30 + f * 170, (30 + f * 170) * 0.35, 0, 0, 7); ctx.stroke(); } } }
  const v = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.48, H * 0.74); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, dw > 0.5 ? 'rgba(40,20,10,.35)' : 'rgba(0,8,8,.6)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (d.dim) { ctx.fillStyle = `rgba(2,6,8,${d.dim})`; ctx.fillRect(0, 0, W, H); }
  if (d.ui) phoneUI(ctx, d.ui[0], d.ui[1], t);
  const ln = lineAt(t), lt = t - ln.t0;
  if (d.clock || (t < T_RING && !d.ui)) countdown(ctx, d.clock || Math.min(40, T_RING - t), t);
  if (ln.cap && !d.noCap) caption(ctx, ln.cap, { y: d.capY ?? (ln.cap.includes('\n') ? 400 : 345), size: d.capSize, pop: lt < 0.18 ? 0.8 + 0.25 * Math.max(0, lt) / 0.18 : lt < 0.26 ? 1.05 - 0.05 * (lt - 0.18) / 0.08 : 1 });
  subtitle(ctx, ln.text, { y: 1440, k: lineK(t) });
}

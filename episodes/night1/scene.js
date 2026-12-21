// Night 1: the frozen lake. Rule: never stand still. Timeline comes from timeline.json (voice-driven).
import { THREE, W, H, toon, outlined, survivor, walk, shambler, pine, snow, stepSnow, rng, makeRenderer, caption, subtitle, camMove, canvasTex, lerp } from '../../engine.js';

const TL = await (await fetch(new URL('./timeline.json', import.meta.url))).json();
export const duration = TL.duration;
const LINES = TL.lines;
const lineAt = t => LINES.find(l => t >= l.t0 - 0.12 && t < l.t1 + 0.18) || null;
const T = txt => LINES.find(l => l.text.startsWith(txt)).t0;
const tSled = T('so you tie'), tDive = T('a crack shoots'), tLight = T('two hours to dawn'), tReveal = T('because the light'),
  tDawn = T('the light sinks'), tStop = T('you stop walking'), tKneel = T('your legs give out'), tSlip = T('an hour in');

// shot list: each line split evenly across its shots; cuts every ~1.2-2 s
const SHOTS = [];
LINES.forEach((l, i) => {
  const end = i < LINES.length - 1 ? LINES[i + 1].t0 : duration;
  const n = l.shots.length, len = (end - l.t0) / n;
  l.shots.forEach((name, j) => SHOTS.push({ name, t0: (i === 0 && j === 0) ? 0 : l.t0 + j * len, t1: l.t0 + (j + 1) * len, line: l }));
});

const { renderer, gl, ctx } = makeRenderer();
const scene = new THREE.Scene();
const NIGHT = new THREE.Color(0x0b1830), DAWN = new THREE.Color(0xe08a5a);
scene.background = NIGHT.clone();
scene.fog = new THREE.Fog(0x0b1830, 20, 70);
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 300);
const hemi = new THREE.HemisphereLight(0x9fc4ff, 0x101820, 0.9); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xdfe9ff, 1.6); moon.position.set(-8, 14, 6); scene.add(moon);

// sky backdrop (re-tinted at dawn)
const skyMat = new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(1024, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#04060f'); g.addColorStop(0.75, '#14284a'); g.addColorStop(1, '#2c4f75');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const r = rng(5); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; x.fillRect(r() * w, r() * h * 0.7, 2, 2); }
  x.globalAlpha = 0.22; x.fillStyle = '#4dffc0'; x.beginPath(); x.moveTo(0, h * 0.35);
  for (let i = 0; i <= w; i += 16) x.lineTo(i, h * 0.35 + Math.sin(i / 90) * 40); x.lineTo(w, h * 0.5); x.lineTo(0, h * 0.5); x.fill();
}) });
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), skyMat); skyMat.side = THREE.BackSide; scene.add(skyDome);
const dawnMat = new THREE.MeshBasicMaterial({ fog: false, transparent: true, opacity: 0, side: THREE.BackSide, map: canvasTex(512, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a3a6a'); g.addColorStop(0.5, '#b8687a'); g.addColorStop(0.72, '#ffb070'); g.addColorStop(1, '#ffd9a0');
  x.fillStyle = g; x.fillRect(0, 0, w, h); }) });
const dawnDome = new THREE.Mesh(new THREE.SphereGeometry(148, 32, 16), dawnMat); scene.add(dawnDome);
const sun = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: 0xffc46b, fog: false }));
scene.add(sun);

// ice + dark water + shapes below
const iceMat = toon(0xb9d8ee, { transparent: true, opacity: 0.86, depthWrite: false });
const ice = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), iceMat); ice.rotation.x = -Math.PI / 2; scene.add(ice);
const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x041019 })); water.rotation.x = -Math.PI / 2; water.position.y = -7; scene.add(water);
const r = rng(11);
for (let i = 0; i < 70; i++) { const tr = pine(3 + r() * 3); const a = (i / 70) * Math.PI * 2; tr.position.set(Math.cos(a) * 55, 0, Math.sin(a) * 55 - 20); scene.add(tr); }

// the lure: a light held up under the ice by the shapes
const lure = new THREE.Group(); scene.add(lure);
const lureBulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff1c8, fog: false })); lure.add(lureBulb);
const lureLight = new THREE.PointLight(0xffd08a, 0, 30); lure.add(lureLight);
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,245,210,1)'); g.addColorStop(0.3, 'rgba(255,200,120,0.55)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, fog: false }));
halo.scale.set(3.2, 3.2, 1); halo.renderOrder = 10; lure.add(halo);
const crowd = [];
for (let i = 0; i < 14; i++) { const s = shambler({ color: i % 3 ? 0x5f7a6a : 0x556b7a }); crowd.push(s); scene.add(s); }

// cracks follow the hero
function crackGeo(seed, n) {
  const rr = rng(seed), pts = [];
  for (let b = 0; b < 7; b++) { let x = 0, z = 0, a = b * Math.PI * 2 / 7 + rr();
    for (let i = 0; i < n / 7; i++) { const nx = x + Math.cos(a) * 0.25, nz = z + Math.sin(a) * 0.25; pts.push(x, 0.02, z, nx, 0.02, nz); x = nx; z = nz; a += (rr() - 0.5) * 0.9; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g;
}
const crackG = crackGeo(3, 560), crackN = crackG.attributes.position.count;
const crackM = new THREE.LineBasicMaterial({ color: 0xffffff });
const cracks = [[0, 0], [0.015, 0], [-0.015, 0], [0, 0.015], [0, -0.015]].map(o => { const c = new THREE.LineSegments(crackG, crackM); c.userData.o = o; scene.add(c); return c; });

// hero, sled, radio
const hero = survivor({ parka: 0xd9622b, mood: 'scared' }); scene.add(hero);
const radio = outlined(new THREE.BoxGeometry(0.16, 0.3, 0.08), toon(0x2b2b2b)); radio.position.set(0.32, 1.15, -0.4); hero.add(radio);
const led = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3030 })); led.position.set(0.36, 1.28, -0.45); hero.add(led);
const ant = outlined(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), toon(0x111111)); ant.position.set(0.28, 1.4, -0.4); hero.add(ant);
const sled = outlined(new THREE.BoxGeometry(0.7, 0.18, 1.2), toon(0x7a4a2a)); scene.add(sled);
const ropeG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const rope = new THREE.Line(ropeG, new THREE.LineBasicMaterial({ color: 0xc23b3b })); scene.add(rope);
const flakes = snow(1600, 60, 20); scene.add(flakes);

// hero path: straight walk, then circling around C
const C = new THREE.Vector3(0, 0, -tSled * 0.4), R = 2.4;
function heroState(t) {
  if (t < tSled) return { pos: new THREE.Vector3(0, 0, -t * 0.4), head: Math.PI };
  const moving = t < tStop;
  const a = (Math.min(t, tStop) - tSled) * 0.55;
  const pos = new THREE.Vector3(C.x - R + Math.cos(a) * R, 0, C.z - Math.sin(a) * R);
  return { pos, head: Math.PI + a, moving };
}
const lurePos = t => new THREE.Vector3(C.x + 9, -0.9, C.z - 14 + Math.max(0, t - tLight) * 0.25);

// camera presets in hero-local space ([x,y,z] offsets; hero faces local -z)
const local = (st, v) => new THREE.Vector3(v[0], v[1], v[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), st.head - Math.PI).add(st.pos);
const P = {
  boots: { from: [1.7, 1.0, -5.2], to: [1.35, 0.9, -4.3], look: [0, 1.25, 0], fov: 52 },
  boots_still: { from: [1.5, 0.9, -4.6], to: [1.45, 0.9, -4.4], look: [0, 1.25, 0], fov: 52 },
  boots_loop: { from: [2.1, 1.1, -6.1], to: [1.7, 1.0, -5.2], look: [0, 1.25, 0], fov: 52 },
  legs: { from: [3.8, 0.7, -1.2], to: [3.3, 0.6, -1.0], look: [0, 0.6, 0], fov: 45 },
  face_scared: { from: [-1.0, 2.0, -3.2], to: [-0.8, 2.0, -2.6], look: [0.3, 2.05, 0], fov: 40, mood: 'scared' },
  face_shocked: { from: [0.9, 2.05, -3.0], to: [0.7, 2.05, -2.4], look: [-0.3, 2.05, 0], fov: 40, mood: 'shocked' },
  face_determined: { from: [-0.9, 1.9, -3.0], to: [-0.7, 1.95, -2.5], look: [0.25, 2.05, 0], fov: 40, mood: 'determined' },
  face_hope: { from: [0.8, 2.0, -3.0], to: [0.7, 2.0, -2.5], look: [-0.25, 2.05, 0], fov: 40, mood: 'calm' },
  dawn_face: { from: [-0.8, 2.0, -3.0], to: [-0.7, 2.0, -2.6], look: [0.25, 2.0, 0], fov: 40, mood: 'happy' },
  radio: { from: [1.3, 1.9, -2.9], to: [1.1, 1.8, -2.4], look: [0.2, 1.45, -0.3], fov: 42 },
  wide_walk: { from: [-7, 3.4, 8], to: [-6, 3.0, 6.5], look: [0, 1, -3], fov: 38 },
  wide_lake: { from: [7, 8, 12], to: [6, 6.5, 10], look: [0, 0.5, -4], fov: 40 },
  sled: { from: [3.2, 2.2, 5.2], to: [2.6, 1.9, 4.4], look: [0, 0.6, 0.9], fov: 45 },
  crack_chase: { from: [1.6, 4.2, 5.0], to: [1.2, 3.6, 4.0], look: [0, 0, -1.5], fov: 50 },
  dive: { from: [5.5, 1.6, -1.0], to: [4.8, 1.4, -1.3], look: [0, 0.9, -1.0], fov: 45 },
  legs_kneel: { from: [1.2, 0.8, -2.2], to: [1.0, 0.8, -2.0], look: [0, 0.9, 0], fov: 50 },
  kneel: { from: [2.2, 1.3, -4.6], to: [1.8, 1.2, -3.9], look: [0, 1.25, 0], fov: 45, mood: 'happy' },
};
const ABS = {
  top_circle: t => ({ from: [C.x - R, 16, C.z + 0.01], to: [C.x - R, 12, C.z + 0.01], look: [C.x - R, 0, C.z], fov: 45 }),
  wide_light: t => { const s = heroState(t), L = lurePos(t); return { from: [s.pos.x - 2.5, 2.6, s.pos.z + 4.5], to: [s.pos.x - 2, 2.3, s.pos.z + 3.8], look: [L.x, 0.5, L.z], fov: 42 }; },
  light_close: t => { const L = lurePos(t); return { from: [L.x - 5, 1.4, L.z + 6], to: [L.x - 4, 1.0, L.z + 4.5], look: [L.x, 0, L.z], fov: 45 }; },
  under_reveal: t => { const L = lurePos(t); return { from: [L.x + 9, -1.0, L.z + 9], to: [L.x + 8, -1.4, L.z + 8], look: [L.x, -2.6, L.z], fov: 48 }; },
  under_close: t => { const L = lurePos(t); return { from: [L.x - 7.5, -1.6, L.z + 6.5], to: [L.x - 6.5, -2.0, L.z + 5.5], look: [L.x, -3.0, L.z], fov: 46 }; },
  thin_ice: t => { const L = lurePos(t); return { from: [L.x + 2, 10, L.z + 6], to: [L.x + 1.5, 8.5, L.z + 5], look: [L.x, -0.5, L.z], fov: 45 }; },
  dawn_wide: t => { const s = heroState(t); return { from: [s.pos.x + 3, 2.2, s.pos.z - 9], to: [s.pos.x + 2.4, 1.8, s.pos.z - 7.5], look: [s.pos.x, 1.2, s.pos.z], fov: 40 }; },
};

export function renderFrame(t) {
  const sh = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const k = (t - sh.t0) / Math.max(0.01, sh.t1 - sh.t0);
  const st = heroState(t);
  // dive: quick lunge; kneel: drop
  let y = 0; if (t > tDive && t < tDive + 1.2) y = Math.sin((t - tDive) / 1.2 * Math.PI) * 0.35;
  hero.position.set(st.pos.x, y, st.pos.z); hero.rotation.y = st.head - Math.PI;
  const kneel = t > tKneel ? Math.min(1, (t - tKneel) / 0.6) : 0;
  hero.scale.y = 1 - kneel * 0.28;
  if (t < tStop) walk(hero, t * (t > tSlip && t < tSlip + 0.5 ? 0.2 : 1)); else walk(hero, 0);
  const mood = P[sh.name]?.mood; if (mood && hero.userData.mood !== mood) { hero.userData.setMood(mood); hero.userData.mood = mood; }
  led.visible = Math.sin(t * 12) > 0;
  // sled + rope behind hero once tied
  sled.visible = rope.visible = t >= tSled;
  const back = local(st, [0, 0.12, 1.9]); sled.position.copy(back); sled.rotation.y = st.head - Math.PI;
  const hand = local(st, [0.25, 1.0, 0.2]); ropeG.setFromPoints([hand, local(st, [0, 0.2, 1.35])]);
  // cracks
  const surge = (t > tSlip && t < tDive + 1.5) ? 1 : 0;
  const reveal = t < 2 ? t / 2 : (0.55 + 0.35 * Math.sin(t * 0.7) + surge * 0.45);
  cracks.forEach(c => { c.position.set(st.pos.x + c.userData.o[0], 0, st.pos.z + c.userData.o[1]); c.geometry.setDrawRange(0, Math.floor(crackN * Math.min(1, reveal))); c.visible = t < tStop + 0.5; });
  // the lure and the crowd under the ice
  const L = lurePos(t); lure.position.copy(L);
  const lureOn = t >= tLight && t < tDawn + 2.0;
  const sink = t > tDawn ? Math.min(1, (t - tDawn) / 2) : 0;
  lure.position.y = L.y - sink * 4;
  lure.visible = lureOn; halo.visible = sh.name !== 'thin_ice' && !sh.name.startsWith('under'); lureLight.intensity = lureOn ? 35 + 10 * Math.sin(t * 7) : 0;
  crowd.forEach((s, i) => { const a = i / crowd.length * Math.PI * 2; s.position.set(L.x + Math.cos(a) * (1.3 + (i % 3) * 0.7), -4.6 + Math.sin(t * 1.5 + i) * 0.12 - sink * 3, L.z + Math.sin(a) * (1.3 + (i % 3) * 0.7)); s.rotation.x = -0.35; s.lookAt(L.x, -1, L.z); s.visible = t >= tReveal - 0.2 && t < tDawn + 2; });
  iceMat.opacity = (sh.name.startsWith('under')) ? 0.5 : 0.86;
  // dawn
  const d = t > tDawn ? Math.min(1, (t - tDawn) / 4) : 0;
  scene.background.copy(NIGHT).lerp(DAWN, d); scene.fog.color.copy(scene.background);
  dawnMat.opacity = d; skyDome.position.copy(st.pos); dawnDome.position.copy(st.pos);
  hemi.color.setRGB(lerp(0.62, 1, d), lerp(0.77, 0.78, d), lerp(1, 0.6, d)); moon.color.setRGB(lerp(0.87, 1, d), lerp(0.91, 0.8, d), lerp(1, 0.6, d));
  sun.position.set(st.pos.x + 25, -6 + d * 12, st.pos.z - 80); sun.lookAt(cam.position); sun.visible = d > 0;
  stepSnow(flakes, t); flakes.position.set(st.pos.x, 0, st.pos.z);
  // camera
  const pr = P[sh.name] ? (() => { const p = P[sh.name]; return { from: local(st, p.from).toArray(), to: local(st, p.to).toArray(), look: local(st, p.look).toArray(), fov: p.fov }; })() : ABS[sh.name](t);
  camMove(cam, pr.from, pr.to, pr.look, k, pr.fov);
  renderer.render(scene, cam);
  ctx.drawImage(gl, 0, 0);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  const ln = lineAt(t);
  if (ln && ln.cap) { const kk = (t - ln.t0) / 0.25; caption(ctx, ln.cap, { pop: kk < 1 ? 0.85 + 0.15 * Math.max(0, kk) : 1 }); }
  if (ln) subtitle(ctx, ln.text);
}

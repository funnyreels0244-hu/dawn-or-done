// Night 1 style test (10 s): frozen lake. Rule: never stand still.
import { THREE, W, H, toon, outlined, survivor, walk, shambler, pine, snow, stepSnow, rng, makeRenderer, caption, camMove, canvasTex } from '../engine.js';

export const duration = 10;
const { renderer, gl, out, ctx } = makeRenderer();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1830);
scene.fog = new THREE.Fog(0x0b1830, 18, 60);
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);

// light: cold moon key + soft fill + warm accent (snowmobile)
scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x101820, 0.9));
const moon = new THREE.DirectionalLight(0xdfe9ff, 1.6); moon.position.set(-8, 14, 6); scene.add(moon);
const warm = new THREE.PointLight(0xffc070, 0, 40); warm.position.set(14, 1.2, -30); scene.add(warm);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.3, 'rgba(255,200,120,0.6)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, fog: false }));
glow.scale.set(6, 6, 1); scene.add(glow);

// sky: moon disc + stars on a big backdrop
const sky = new THREE.Mesh(new THREE.PlaneGeometry(200, 90), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#04060f'); g.addColorStop(0.75, '#14284a'); g.addColorStop(1, '#2c4f75');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const r = rng(5); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; x.fillRect(r() * w, r() * h * 0.7, 2, 2); }
  x.fillStyle = '#f4f7ff'; x.beginPath(); x.arc(w * 0.7, h * 0.22, 34, 0, 7); x.fill();
  // aurora band
  x.globalAlpha = 0.25; x.fillStyle = '#4dffc0';
  x.beginPath(); x.moveTo(0, h * 0.35); for (let i = 0; i <= w; i += 16) x.lineTo(i, h * 0.35 + Math.sin(i / 90) * 40); x.lineTo(w, h * 0.5); x.lineTo(0, h * 0.5); x.fill();
}), fog: false }));
sky.position.set(0, 25, -70); scene.add(sky);

// ice: pale blue, slightly see-through; water + shapes below
const ice = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), toon(0xb9d8ee, { transparent: true, opacity: 0.88 }));
ice.rotation.x = -Math.PI / 2; scene.add(ice);
const under = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x041019 }));
under.rotation.x = -Math.PI / 2; under.position.y = -6; scene.add(under);
const below = [];
for (let i = 0; i < 5; i++) { const s = shambler(); s.position.set(-3 + i * 1.6, -4.2, -1.5 - (i % 2)); s.rotation.x = -0.25; scene.add(s); below.push(s); }

// treeline
const r = rng(11);
for (let i = 0; i < 40; i++) { const t = pine(3 + r() * 3); t.position.set(-50 + i * 2.6, 0, -38 - r() * 6); scene.add(t); }

// cracks: random branching line, revealed over time
function crackGeo(seed, n = 160) {
  const rr = rng(seed), pts = [];
  for (let b = 0; b < 6; b++) {
    let x = 0, z = 0, a = b * Math.PI / 3 + rr();
    for (let i = 0; i < n / 6; i++) { const nx = x + Math.cos(a) * 0.25, nz = z + Math.sin(a) * 0.25; pts.push(x, 0.02, z, nx, 0.02, nz); x = nx; z = nz; a += (rr() - 0.5) * 0.9; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g;
}
const crack = new THREE.LineSegments(crackGeo(3, 420), new THREE.LineBasicMaterial({ color: 0xffffff }));
scene.add(crack);
const crackCopies = [[0.012, 0], [-0.012, 0], [0, 0.012], [0, -0.012]].map(([dx, dz]) => { const c = new THREE.LineSegments(crack.geometry, crack.material); c.userData.off = [dx, dz]; scene.add(c); return c; });
const crackCount = crack.geometry.attributes.position.count;

// hero
const hero = survivor({ parka: 0xd9622b, mood: 'scared' }); scene.add(hero);
const flakes = snow(1200, 40, 18); scene.add(flakes);

// shot list: new shot every ~2.5 s
const shots = [
  { t0: 0.0, t1: 2.5, cap: 'KEEP\nMOVING', from: [1.8, 1.0, -4.8], to: [1.3, 0.9, -3.8], look: [0, 1.9, 0], fov: 50 },
  { t0: 2.5, t1: 5.0, cap: '3 HOURS\nTO DAWN', from: [-9, 4, 12], to: [-7, 3.4, 9], look: [0, 1, -4], fov: 38 },
  { t0: 5.0, t1: 7.5, cap: 'HEADLIGHTS?', from: [-1.0, 2.0, -3.4], to: [-0.8, 2.0, -2.7], look: [0.35, 2.05, 0], fov: 40 },
  { t0: 7.5, t1: 10.0, cap: "THEY'RE\nUNDER YOU", from: [6, -0.6, 4], to: [5, -1.4, 3], look: [0, -2, -1], fov: 50 },
];

export function renderFrame(t) {
  const sh = shots.find(s => t >= s.t0 && t < s.t1) || shots[shots.length - 1];
  const k = (t - sh.t0) / (sh.t1 - sh.t0);
  stepSnow(flakes, t);
  // hero walks forward, never stands still
  hero.position.set(0, 0, -t * 0.35); walk(hero, t);
  crack.position.copy(hero.position); crack.position.y = 0;
  crackCopies.forEach(c => c.position.set(hero.position.x + c.userData.off[0], 0, hero.position.z + c.userData.off[1]));
  crack.geometry.setDrawRange(0, Math.floor(crackCount * Math.min(1, t / 9)));
  if (sh === shots[2] && !hero.userData.shocked) { hero.userData.setMood('shocked'); hero.userData.shocked = true; }
  glow.position.set(3.5, 2.6, hero.position.z + 24); glow.visible = t > 4.6; glow.material.opacity = 0.7 + 0.3 * Math.sin(t * 9);
  warm.intensity = t > 4.6 ? 60 + 20 * Math.sin(t * 9) : 0;
  below.forEach((s, i) => { s.visible = t >= 7.5; s.position.y = -4.2 + Math.min(1, Math.max(0, (t - 7.5) / 2.5)) * 1.6 + Math.sin(t * 2 + i) * 0.1; });
  ice.material.opacity = sh === shots[3] ? 0.45 : 0.88;
  camMove(cam, sh.from.map((v, i) => i === 2 ? v + hero.position.z : v), sh.to.map((v, i) => i === 2 ? v + hero.position.z : v),
    [sh.look[0], sh.look[1], sh.look[2] + hero.position.z], k, sh.fov);
  renderer.render(scene, cam);
  ctx.drawImage(gl, 0, 0);
  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (sh === shots[2]) { // headlight over the shoulder, drawn in 2D so it always reads
    const a = 0.75 + 0.25 * Math.sin(t * 9), gx = W * 0.2, gy = H * 0.43;
    const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 230); g.addColorStop(0, `rgba(255,245,210,${a})`); g.addColorStop(0.25, `rgba(255,200,120,${a * 0.55})`); g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  const pop = k < 0.08 ? 0.85 + k * 1.9 : 1;
  caption(ctx, sh.cap, { pop });
}

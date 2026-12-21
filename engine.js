// Dawn or Done shared engine: flat toon colours, soft light, black outlines.
// Every frame is drawn in code. No downloaded or AI-generated images.
import * as THREE from './node_modules/three/build/three.module.js';
export { THREE };

export const W = 1080, H = 1920;

// ---------- look ----------
const GRAD = (() => {               // 3-step toon ramp
  const d = new Uint8Array([90, 170, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
export function toon(color, opts = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...opts });
}
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
// inverted-hull outline around any mesh
export function outlined(geo, mat, width = 0.04) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, mat); g.add(m);
  const o = new THREE.Mesh(geo, OUTLINE);
  geo.computeBoundingSphere();
  const s = 1 + width / Math.max(0.05, geo.boundingSphere.radius);
  o.scale.setScalar(s); g.add(o);
  g.userData.body = m; return g;
}

// ---------- 2D canvas textures (signs, faces, cards) ----------
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function faceTexture(mood = 'calm', skin = '#e0ac7e') {
  return canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = skin; x.fillRect(0, 0, w, h);
    // the front of a sphere maps to u=0.75: draw the face around x = 0.75*w
    const cx = w * 0.75, cy = h * 0.52;
    x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 5;
    const eye = (ex, ry) => { x.beginPath(); x.ellipse(ex, cy - 14, 15, ry, 0, 0, 7); x.fill(); x.stroke(); };
    const big = mood === 'shocked' ? 22 : 16;
    eye(cx - 34, big); eye(cx + 34, big);
    x.fillStyle = '#000';
    x.beginPath(); x.arc(cx - 34, cy - 12, mood === 'shocked' ? 6 : 7, 0, 7); x.fill();
    x.beginPath(); x.arc(cx + 34, cy - 12, mood === 'shocked' ? 6 : 7, 0, 7); x.fill();
    x.lineWidth = 6; x.beginPath();
    if (mood === 'shocked') { x.ellipse(cx, cy + 34, 12, 16, 0, 0, 7); x.fill(); }
    else if (mood === 'happy') { x.moveTo(cx - 24, cy + 26); x.quadraticCurveTo(cx, cy + 46, cx + 24, cy + 26); x.stroke(); }
    else if (mood === 'scared') { x.moveTo(cx - 22, cy + 38); x.quadraticCurveTo(cx, cy + 26, cx + 22, cy + 38); x.stroke(); }
    else if (mood === 'determined') { x.moveTo(cx - 20, cy + 32); x.lineTo(cx + 20, cy + 30); x.stroke();
      x.lineWidth = 7; x.beginPath(); x.moveTo(cx - 52, cy - 46); x.lineTo(cx - 18, cy - 36); x.moveTo(cx + 52, cy - 46); x.lineTo(cx + 18, cy - 36); x.stroke(); }
    else { x.moveTo(cx - 16, cy + 32); x.lineTo(cx + 16, cy + 32); x.stroke(); }
  });
}

// ---------- characters ----------
// Survivor: simple shapes, parka colour changes per episode.
export function survivor({ parka = 0xd9622b, skin = '#e0ac7e', mood = 'calm' } = {}) {
  const g = new THREE.Group();
  const body = outlined(new THREE.CapsuleGeometry(0.42, 0.7, 6, 16), toon(parka)); body.position.y = 1.05; g.add(body);
  const headMat = toon(0xffffff, { map: faceTexture(mood, skin) });
  const head = outlined(new THREE.SphereGeometry(0.36, 32, 16), headMat); head.position.y = 1.95; g.add(head); // face points -z (walking direction)
  const hood = outlined(new THREE.TorusGeometry(0.36, 0.09, 10, 24), toon(0x5a3a22)); hood.position.set(0, 1.97, 0); g.add(hood);
  const legMat = toon(0x2a2f3a);
  const legL = outlined(new THREE.CapsuleGeometry(0.13, 0.45, 4, 10), legMat); legL.position.set(-0.17, 0.35, 0); g.add(legL);
  const legR = outlined(new THREE.CapsuleGeometry(0.13, 0.45, 4, 10), legMat); legR.position.set(0.17, 0.35, 0); g.add(legR);
  g.userData = { head, headMat, legL, legR, skin, setMood(m) { headMat.map = faceTexture(m, skin); headMat.needsUpdate = true; } };
  return g;
}
export function walk(ch, t, speed = 6) {
  const s = Math.sin(t * speed) * 0.35;
  ch.userData.legL.rotation.x = s; ch.userData.legR.rotation.x = -s;
}
// Shambler: grey-green, glowing eyes, no gore.
export function shambler({ color = 0x5f7a6a } = {}) {
  const g = new THREE.Group();
  const body = outlined(new THREE.CapsuleGeometry(0.4, 0.8, 6, 14), toon(color)); body.position.y = 1.05; body.rotation.z = 0.12; g.add(body);
  const head = outlined(new THREE.SphereGeometry(0.33, 24, 12), toon(color)); head.position.set(0.06, 1.95, 0); g.add(head);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc8fff0 });
  for (const x of [-0.12, 0.12]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), eyeMat); e.position.set(0.06 + x, 1.98, 0.3); g.add(e); }
  return g;
}

// ---------- props ----------
export function pine(h = 4, color = 0x14261f) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const c = outlined(new THREE.ConeGeometry(1.2 - i * 0.3, h * 0.45, 8), toon(color), 0.05);
    c.position.y = h * 0.3 + i * h * 0.22; g.add(c);
  }
  return g;
}
export function snow(count = 900, area = 40, height = 20) {
  const geo = new THREE.BufferGeometry(); const p = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { p[i * 3] = (Math.random() - 0.5) * area; p[i * 3 + 1] = Math.random() * height; p[i * 3 + 2] = (Math.random() - 0.5) * area; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const dot = canvasTex(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, map: dot, transparent: true, opacity: 0.85, depthWrite: false }));
  pts.userData.base = p.slice(); pts.userData.height = height; return pts;
}
export function stepSnow(pts, t) {
  const p = pts.geometry.attributes.position.array, b = pts.userData.base, hgt = pts.userData.height;
  for (let i = 0; i < p.length; i += 3) {
    p[i + 1] = ((b[i + 1] - t * 1.4) % hgt + hgt) % hgt;
    p[i] = b[i] + Math.sin(t + i) * 0.3;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

// ---------- seeded random (same frames every render) ----------
export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

// ---------- renderer + caption overlay ----------
export function makeRenderer() {
  const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
  return { renderer, gl, out, ctx: out.getContext('2d') };
}
// bold top-third caption, white fill with heavy black stroke
// lowercase subtitle for muted viewers, lower third
export function subtitle(ctx, text, { y = 1500, size = 66 } = {}) {
  if (!text) return;
  ctx.save(); ctx.font = `${size}px Anton, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const tryL = cur ? cur + ' ' + w : w; if (ctx.measureText(tryL).width > W * 0.82) { lines.push(cur); cur = w; } else cur = tryL; }
  lines.push(cur);
  lines.forEach((ln, i) => { const yy = y + i * size * 1.15; ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.strokeText(ln, W / 2, yy); ctx.fillStyle = '#ffe9a8'; ctx.fillText(ln, W / 2, yy); });
  ctx.restore();
}
export function caption(ctx, text, { y = 400, size = 118, pop = 1 } = {}) {
  if (!text) return;
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(pop, pop);
  ctx.font = `${size}px Anton, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = text.split('\n');
  lines.forEach((ln, i) => {
    const yy = (i - (lines.length - 1) / 2) * size * 1.08;
    ctx.lineJoin = 'round'; ctx.lineWidth = 22; ctx.strokeStyle = '#000'; ctx.strokeText(ln, 0, yy);
    ctx.fillStyle = '#fff'; ctx.fillText(ln, 0, yy);
  });
  ctx.restore();
}
// camera helpers
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
export function camMove(cam, from, to, look, k, fov) {
  const e = ease(Math.min(1, Math.max(0, k)));
  cam.position.set(lerp(from[0], to[0], e), lerp(from[1], to[1], e), lerp(from[2], to[2], e));
  if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  cam.lookAt(look[0], look[1], look[2]);
}

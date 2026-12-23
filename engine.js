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

// ================= v2 kit (from Night 2): real outlines, jointed adults, watchers, glow =================
// outline pushed along normals, so long thin shapes keep an even line
export function ol(geo, mat, w = 0.016) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat));
  let og;
  if (geo.type === 'BoxGeometry') { const p = geo.parameters; og = new THREE.BoxGeometry(p.width + 2 * w, p.height + 2 * w, p.depth + 2 * w); }
  else { og = geo.clone(); const p = og.attributes.position, n = og.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); }
  g.add(new THREE.Mesh(og, OUTLINE)); g.userData.body = g.children[0]; return g;
}
export function face2(mood = 'calm', skin = '#d9a273') {
  return canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = skin; x.fillRect(0, 0, w, h);
    const cx = w * 0.75, cy = h * 0.5; x.lineCap = 'round'; x.lineJoin = 'round';
    const wide = { shocked: 1.35, scared: 1.15, happy: 0.85, determined: 0.7, calm: 0.9 }[mood];
    for (const s of [-1, 1]) {
      const ex = cx + s * 54;
      x.fillStyle = '#fff'; x.strokeStyle = '#1a0f0a'; x.lineWidth = 7;
      x.beginPath(); x.ellipse(ex, cy, 27, 25 * wide, 0, 0, 7); x.fill(); x.stroke();
      const pr = mood === 'shocked' ? 9 : 13;
      x.fillStyle = '#23150d'; x.beginPath(); x.arc(ex - s * 3, cy + 2, pr, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - s * 3 + 4, cy - 3, 4, 0, 7); x.fill();
      // brows
      x.strokeStyle = '#2a1a10'; x.lineWidth = 13; x.beginPath();
      const by = cy - 34 - 16 * wide, tilt = { shocked: -6, scared: -16, determined: 16, happy: 0, calm: 2 }[mood];
      x.moveTo(ex - s * 26, by + tilt); x.lineTo(ex + s * 26, by - tilt); x.stroke();
    }
    x.strokeStyle = 'rgba(70,35,15,.75)'; x.lineWidth = 7; x.beginPath(); x.moveTo(cx - 2, cy + 18); x.lineTo(cx + 9, cy + 44); x.lineTo(cx - 6, cy + 47); x.stroke();
    x.strokeStyle = '#2a120c'; x.fillStyle = '#4a1512'; x.lineWidth = 9; x.beginPath(); const m = cy + 86;
    if (mood === 'shocked') { x.ellipse(cx, m + 2, 21, 28, 0, 0, 7); x.fill(); x.stroke(); }
    else if (mood === 'scared') { x.moveTo(cx - 34, m + 12); x.quadraticCurveTo(cx - 10, m - 10, cx, m + 2); x.quadraticCurveTo(cx + 12, m + 12, cx + 34, m + 8); x.stroke(); }
    else if (mood === 'happy') { x.moveTo(cx - 40, m - 8); x.quadraticCurveTo(cx, m + 46, cx + 40, m - 8); x.closePath(); x.fill(); x.stroke(); }
    else if (mood === 'determined') { x.moveTo(cx - 28, m + 4); x.lineTo(cx + 28, m); x.stroke(); }
    else { x.moveTo(cx - 24, m); x.lineTo(cx + 24, m); x.stroke(); }
    if (mood === 'scared' || mood === 'shocked') { x.fillStyle = 'rgba(190,230,255,.9)'; x.beginPath(); x.ellipse(cx + 104, cy - 20, 8, 14, 0.2, 0, 7); x.fill(); }
  });
}
// jointed adult, about 1.8 tall, faces -z. pose({armL,armR,elL,elR,legL,legR,knL,knR,lean,headX,headY})
export function person({ top = 0xb8322a, legs = 0x27324a, hair = 0x2a1a12, skin = '#d9a273', apron = null, hat = null } = {}) {
  const g = new THREE.Group(), J = {}; const sk = toon(new THREE.Color(skin)), tm = toon(top), lm = toon(legs), hm = toon(hair), shoe = toon(0x16181d);
  const hips = new THREE.Group(); hips.position.y = 0.86; g.add(hips); J.hips = hips;
  const torsoG = new THREE.CylinderGeometry(0.235, 0.185, 0.6, 20); torsoG.scale(1, 1, 0.68);
  const torso = new THREE.Group(); hips.add(torso); J.torso = torso;
  const tb = ol(torsoG, tm); tb.position.y = 0.3; torso.add(tb);
  const shG = new THREE.SphereGeometry(0.235, 20, 10, 0, 7, 0, Math.PI / 2); shG.scale(1, 0.5, 0.68); const sh = ol(shG, tm); sh.position.y = 0.6; torso.add(sh);
  if (apron) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.02), toon(apron)); a.position.set(0, 0.24, -0.165); torso.add(a); }
  const neck = ol(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 12), sk, 0.01); neck.position.y = 0.74; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.96; torso.add(head); J.head = head;
  const hg = new THREE.SphereGeometry(0.215, 36, 24); hg.scale(0.92, 1.12, 0.95);
  const faces = {}; const headMat = toon(0xffffff, { map: faces.calm = face2('calm', skin) });
  head.add(ol(hg, headMat, 0.014));
  const hairG = new THREE.SphereGeometry(0.232, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.46); hairG.scale(0.96, 1.12, 1); const hr = ol(hairG, hm, 0.012); hr.rotation.x = 0.42; hr.position.set(0, 0.015, 0.016); head.add(hr);
  for (const s of [-1, 1]) { const ear = ol(new THREE.SphereGeometry(0.045, 10, 8), sk, 0.01); ear.position.set(s * 0.2, -0.01, 0.01); head.add(ear); }
  if (hat) { const cap = ol(new THREE.SphereGeometry(0.258, 24, 12, 0, 7, 0, Math.PI * 0.46), toon(hat), 0.012); cap.scale.set(0.96, 1.05, 1); cap.position.y = 0.03; head.add(cap); const brim = ol(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), toon(hat), 0.01); brim.position.set(0, 0.075, -0.19); brim.rotation.x = -0.1; head.add(brim); }
  const limb = (parent, x, y, r, l1, l2, m1, m2, end) => {
    const a = new THREE.Group(); a.position.set(x, y, 0); parent.add(a);
    const u = ol(new THREE.CapsuleGeometry(r, l1 - r, 4, 12), m1); u.position.y = -l1 / 2; a.add(u);
    const b = new THREE.Group(); b.position.y = -l1; a.add(b);
    const v = ol(new THREE.CapsuleGeometry(r * 0.86, l2 - r, 4, 12), m2); v.position.y = -l2 / 2; b.add(v);
    const e = new THREE.Group(); e.position.y = -l2; b.add(e); if (end) e.add(end); return [a, b, e];
  };
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) { // facing -z: the character's left is -x... keep L = +x for camera-front readability
    const hand = ol(new THREE.SphereGeometry(0.068, 12, 10), sk, 0.011);
    [J['arm' + k], J['el' + k], J['hand' + k]] = limb(torso, s * 0.265, 0.6, 0.068, 0.3, 0.27, tm, sk, hand);
    J['arm' + k].rotation.z = s * 0.1;
    const ft = ol(new THREE.BoxGeometry(0.13, 0.09, 0.27), shoe, 0.012); ft.position.set(0, -0.02, -0.05);
    [J['leg' + k], J['kn' + k]] = limb(hips, s * 0.105, 0, 0.09, 0.42, 0.4, lm, lm, ft);
  }
  g.userData = { J, setMood(m) { faces[m] ||= face2(m, skin); headMat.map = faces[m]; headMat.needsUpdate = true; } };
  g.pose = p => { for (const k of ['armL', 'armR', 'elL', 'elR', 'legL', 'legR']) J[k].rotation.x = p[k] || 0; for (const k of ['knL', 'knR']) J[k].rotation.x = -(p[k] || 0);
    J.torso.rotation.x = -(p.lean || 0); J.head.rotation.set(-(p.headX || 0), p.headY || 0, p.headZ || 0); hips.position.y = 0.86 + (p.y || 0); };
  return g;
}
export const runPose = (t, sp = 11, amp = 0.9) => { const s = Math.sin(t * sp), c = Math.abs(Math.cos(t * sp)); return { legL: s * amp, legR: -s * amp, knL: Math.max(0, -s) * amp + 0.15, knR: Math.max(0, s) * amp + 0.15, armL: -s * amp, armR: s * amp, elL: 1.2 * amp, elR: 1.2 * amp, lean: 0.18 * amp, y: c * 0.05 * amp - 0.02 }; };
// watcher: tall, thin, pale face, only moves in the dark. faces -z.
export function watcher(seed = 1) {
  const r = rng(seed * 97 + 5); for (let i = 0; i < 4; i++) r();
  const g = person({ top: 0x2b3038, legs: 0x1f232a, hair: 0x0c0d10, skin: '#b9c4bf' }); const J = g.userData.J;
  g.scale.set(0.95, 1.16 + r() * 0.14, 0.95);
  const mk = smile => canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#b9c4bf'; x.fillRect(0, 0, w, h); const cx = w * 0.75, cy = h * 0.5;
    for (const s of [-1, 1]) { x.fillStyle = '#0a0c0f'; x.beginPath(); x.ellipse(cx + s * 50, cy, 34, 40, s * 0.15, 0, 7); x.fill(); x.fillStyle = '#f4fff9'; x.beginPath(); x.arc(cx + s * 48, cy + 2, 11, 0, 7); x.fill(); }
    x.strokeStyle = '#0a0c0f'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath();
    if (smile) { x.moveTo(cx - 98, cy + 48); x.quadraticCurveTo(cx, cy + 150, cx + 98, cy + 48); x.stroke(); x.lineWidth = 5; for (let i = -4; i <= 4; i++) { const xx = cx + i * 19, yy = cy + 99 - (i * i) * 2.6; x.beginPath(); x.moveTo(xx, yy - 10); x.lineTo(xx, yy + 10); x.stroke(); } }
    else { x.moveTo(cx - 26, cy + 88); x.lineTo(cx + 26, cy + 88); x.stroke(); } });
  const A = mk(false), B = mk(true); const hm = J.head.children[0].userData.body.material; hm.map = A;
  const eyes = new THREE.Group(); const em = new THREE.MeshBasicMaterial({ color: 0xf4fff9, fog: false });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), em); e.position.set(s * 0.058, -0.004, -0.2); eyes.add(e); } J.head.add(eyes);
  g.userData.smile = on => { hm.map = on ? B : A; hm.needsUpdate = true; }; g.userData.r = r(); return g;
}
export function blob(rad = 0.45, op = 0.5) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2, rad * 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: op, map: canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; return m; }
// soft glow: blur a small bright copy and add it back
const gA = document.createElement('canvas'); gA.width = W / 6; gA.height = H / 6; const gc = gA.getContext('2d');
export function glow(ctx, src, amount = 0.45) {
  gc.fillStyle = '#000'; gc.fillRect(0, 0, gA.width, gA.height); gc.filter = 'brightness(1.1) contrast(2.2) blur(7px)'; gc.drawImage(src, -12, -12, gA.width + 24, gA.height + 24); gc.filter = 'none';
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = amount; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(gA, 0, 0, W, H); ctx.restore();
}

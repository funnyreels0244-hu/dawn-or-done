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
// v3 look (24 Dec): one shared clock, rim light on characters, real shadows, film-style background blur
export const LOOK = { t: 0, people: [], rimC: { value: new THREE.Color(0xbfd4ff) }, rimA: { value: 0.55 }, rimD: { value: new THREE.Vector2(0.75, 0.65) } };
export function toon(color, { rim = 0, surf = 0, seam = 0, plank = 0, ...opts } = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...opts });
  if (rim || opts.vertexColors) { const amt = { value: rim || 0.6 };
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { rimC: LOOK.rimC, rimA: LOOK.rimA, rimD: LOOK.rimD, rimM: amt });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC; uniform float rimA; uniform float rimM; uniform vec2 rimD;')
        .replace('#include <opaque_fragment>', `{ vec3 vd = normalize( vViewPosition ); float rf = 1.0 - max( dot( normal, vd ), 0.0 ); float side = smoothstep( 0.05, 0.6, dot( normal.xy, normalize( rimD ) ) ); outgoingLight += rimC * rimA * rimM * smoothstep( 0.52, 0.66, rf ) * side; }\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'rim'; }
  else if (surf) { const sd = (LOOK.sd = (LOOK.sd || 0) + 1.37) % 50, F = v => Number(v).toFixed(3);
    m.onBeforeCompile = sh => { sh.uniforms.sfS = { value: sd }; sh.uniforms.sfA = { value: surf };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lP; varying vec3 lN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlP = position; lN = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 lP; varying vec3 lN; uniform float sfS, sfA;
float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h21( i ), h21( i + vec2( 1, 0 ) ), f.x ), mix( h21( i + vec2( 0, 1 ) ), h21( i + vec2( 1, 1 ) ), f.x ), f.y ); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 an = abs( lN ); vec2 p = ( an.y > .6 ? lP.xz : an.x > an.z ? lP.zy : lP.xy ) + sfS; float fw = max( fwidth( p.x ), fwidth( p.y ) );
float n = vn( p * .8 ) * .6 + vn( p * 2.3 ) * .3 + vn( p * 6. ) * .1; float k = 1. - sfA * .55 * smoothstep( .5, .56, n ) + sfA * .4 * smoothstep( .36, .3, n );
k -= sfA * .5 * step( .955, h21( floor( p * 11. ) ) ) * smoothstep( .05, .02, fw );
${seam ? `{ vec2 q = abs( fract( p / ${F(seam)} ) - .5 ) * ${F(seam)}; float d = ${F(seam / 2)} - max( q.x, q.y ); k *= mix( .62, 1., smoothstep( .015, .015 + max( .012, fw * 1.5 ), d ) ); }` : ''}
${plank ? `{ float q = p.y / ${F(plank)}; float id = floor( q ); float d = ( .5 - abs( fract( q ) - .5 ) ) * ${F(plank)}; k *= .9 + .2 * h21( vec2( id, 3. ) ); k *= mix( .5, 1., smoothstep( .006, .006 + max( .008, fw * 1.5 ), d ) ); k *= 1. - .12 * smoothstep( .55, .7, vn( vec2( p.x * 1.5, p.y * 22. ) ) ); }` : ''}
diffuseColor.rgb *= clamp( k, .3, 1.3 ); }`); };
    m.customProgramCacheKey = () => 'surf' + seam + '_' + plank; }
  return m;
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
  renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
  return { renderer, gl, out, ctx: out.getContext('2d') };
}
// bold top-third caption, white fill with heavy black stroke
// lowercase subtitle for muted viewers, lower third
// with k (0..1 through the line) it shows 2-4 words at a time and lights the word being said
export function subtitle(ctx, text, { y = 1500, size = 66, k = null } = {}) {
  if (!text) return;
  ctx.save(); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (k !== null) {
    size = 92; ctx.font = `${size}px Anton, Impact, sans-serif`; const ws = text.split(' '), chunks = []; let cur = [];
    ws.forEach(w => { const len = [...cur, w].join(' ').length; if (cur.length && (len > 17 || cur.length >= 4)) { chunks.push(cur); cur = []; } cur.push(w); if (/[.!?,]$/.test(w)) { chunks.push(cur); cur = []; } }); if (cur.length) chunks.push(cur);
    const cost = w => w.replace(/[^a-z0-9]/gi, '').length + 1.6 + (/[.!?]$/.test(w) ? 5 : /,$/.test(w) ? 2.5 : 0), tot = ws.reduce((a, w) => a + cost(w), 0) - (/[.!?]$/.test(text) ? 5 : 0); let acc = 0, pick = chunks[chunks.length - 1], hot = pick.length - 1, born = 0;
    outer: for (const c of chunks) { const b0 = acc; for (let i = 0; i < c.length; i++) { acc += cost(c[i]) / tot; if (k < acc) { pick = c; hot = i; born = b0; break outer; } } }
    const line = pick.join(' '), sp = ctx.measureText(' ').width, full = ctx.measureText(line).width, fit = Math.min(1, W * 0.86 / full), pop = 0.9 + 0.1 * Math.min(1, (k - born) * 14);
    ctx.translate(W / 2, y); ctx.scale(fit * pop, fit * pop); ctx.textAlign = 'left'; let x = -full / 2;
    pick.forEach((w, i) => { const wd = ctx.measureText(w).width; ctx.lineWidth = 20; ctx.strokeStyle = '#000'; ctx.strokeText(w, x, 0); ctx.fillStyle = i === hot ? '#ffd23a' : '#fff'; ctx.fillText(w, x, 0); x += wd + sp; });
    ctx.restore(); return;
  }
  ctx.font = `${size}px Anton, Impact, sans-serif`; ctx.textAlign = 'center';
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const tryL = cur ? cur + ' ' + w : w; if (ctx.measureText(tryL).width > W * 0.82) { lines.push(cur); cur = w; } else cur = tryL; }
  lines.push(cur);
  lines.forEach((ln, i) => { const yy = y + i * size * 1.15; ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.strokeText(ln, W / 2, yy); ctx.fillStyle = '#ffe9a8'; ctx.fillText(ln, W / 2, yy); });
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
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); g.children[0].castShadow = g.children[0].receiveShadow = true;
  let og;
  if (geo.type === 'BoxGeometry') { const p = geo.parameters; og = new THREE.BoxGeometry(p.width + 2 * w, p.height + 2 * w, p.depth + 2 * w); }
  else { og = geo.clone(); const p = og.attributes.position, n = og.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); }
  g.add(new THREE.Mesh(og, OUTLINE)); g.userData.body = g.children[0]; return g;
}
const shade = (hex, f) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();
export function face2(mood = 'calm', skin = '#d9a273', blink = false) {
  return canvasTex(2048, 1024, (x, w, h) => {
    x.scale(2, 2); w /= 2; h /= 2;
    x.fillStyle = skin; x.fillRect(0, 0, w, h);
    const cx = w * 0.75, cy = h * 0.5; x.lineCap = 'round'; x.lineJoin = 'round';
    const dark = new THREE.Color(skin).getHSL({}).l < 0.32, ink = dark ? '#120a07' : '#2a160e', sh = shade(skin, 0.72);
    // soft shading: brow ridge, cheeks, under the lip
    x.globalAlpha = 0.5; x.fillStyle = sh; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 54, cy + 3, 44, 38, 0, 0, 7); x.fill(); } x.globalAlpha = 0.4; x.beginPath(); x.ellipse(cx, cy + 112, 26, 7, 0, 0, 7); x.fill();
    x.globalAlpha = 0.16; x.fillStyle = '#ff5a3c'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 86, cy + 56, 30, 19, 0, 0, 7); x.fill(); } x.globalAlpha = 1;
    const M = { shocked: [1.42, 0, 0.62], scared: [1.18, 0.1, 0.85], happy: [0.95, 0.12, 1], determined: [0.88, 0.34, 1], calm: [1.0, 0.24, 1] }[mood];
    for (const s of [-1, 1]) {
      const ex = cx + s * 54, rx = 31, ry = 27 * M[0];
      if (blink) { x.strokeStyle = ink; x.lineWidth = 9; x.beginPath(); x.ellipse(ex, cy - 2, rx, 11, 0, 0.12, Math.PI - 0.12); x.stroke(); }
      else {
        x.save(); x.beginPath(); x.ellipse(ex, cy, rx, ry, 0, 0, 7); x.fillStyle = '#fdfcf6'; x.fill(); x.clip();
        const px = ex - s * 3, py = cy + 3, ir = 16 * M[2] + 2; x.fillStyle = '#6b3f1d'; x.beginPath(); x.arc(px, py, ir, 0, 7); x.fill(); x.fillStyle = '#140b07'; x.beginPath(); x.arc(px, py, ir * 0.6, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(px + 6, py - 7, 5.2, 0, 7); x.fill(); x.beginPath(); x.arc(px - 6, py + 6, 2.4, 0, 7); x.fill();
        x.fillStyle = 'rgba(30,14,10,.28)'; x.fillRect(ex - 40, cy - ry - 2, 80, ry * 0.5);               // shadow the lid throws on the eye
        if (M[1]) { x.fillStyle = shade(skin, 0.86); x.fillRect(ex - 40, cy - ry - 4, 80, 4 + ry * 2 * M[1]); x.strokeStyle = ink; x.lineWidth = 8; x.beginPath(); x.moveTo(ex - 40, cy - ry + ry * 2 * M[1]); x.lineTo(ex + 40, cy - ry + ry * 2 * M[1] + (mood === 'determined' ? -s * 9 : 0)); x.stroke(); }
        x.restore(); x.strokeStyle = ink; x.lineWidth = 5; x.beginPath(); x.ellipse(ex, cy, rx, ry, 0, 0, 7); x.stroke();
        x.lineWidth = 10; x.beginPath(); x.ellipse(ex, cy, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke();   // heavy upper lash line
        if (mood === 'scared' || mood === 'shocked') { x.strokeStyle = sh; x.lineWidth = 5; x.beginPath(); x.arc(ex, cy + ry - 8, 26, 0.6, 2.5); x.stroke(); }
      }
      // brows: tapered shapes, not sticks
      const by = cy - 38 - 15 * M[0], tilt = { shocked: -9, scared: -20, determined: 19, happy: -2, calm: 3 }[mood];
      x.fillStyle = ink; x.beginPath(); const xi = ex - s * 30, xo = ex + s * 34; x.moveTo(xi, by + tilt - 9); x.quadraticCurveTo(ex, by - 14, xo, by - tilt * 0.8); x.quadraticCurveTo(ex, by + 4, xi, by + tilt + 9); x.closePath(); x.fill();
    }
    // nose: a shaded side plane and a short line
    x.fillStyle = shade(skin, 0.8); x.beginPath(); x.moveTo(cx + 1, cy + 4); x.lineTo(cx + 15, cy + 46); x.lineTo(cx - 9, cy + 50); x.closePath(); x.fill(); x.strokeStyle = ink; x.globalAlpha = 0.8; x.lineWidth = 6; x.beginPath(); x.moveTo(cx + 15, cy + 45); x.quadraticCurveTo(cx + 3, cy + 57, cx - 11, cy + 49); x.stroke(); x.globalAlpha = 1;
    x.strokeStyle = ink; x.lineWidth = 8; const m = cy + 88, lip = () => { x.beginPath(); };
    const teeth = (l, t, ww) => { x.save(); x.clip(); x.fillStyle = '#f6f0e2'; x.fillRect(l, t, ww, 11); x.fillStyle = '#b5443c'; x.beginPath(); x.ellipse(cx, m + 38, 22, 14, 0, 0, 7); x.fill(); x.restore(); };
    if (mood === 'shocked') { lip(); x.ellipse(cx, m + 6, 25, 32, 0, 0, 7); x.fillStyle = '#3a0f0d'; x.fill(); teeth(cx - 30, m - 26, 60); lip(); x.ellipse(cx, m + 6, 25, 32, 0, 0, 7); x.stroke(); }
    else if (mood === 'scared') { lip(); x.moveTo(cx - 38, m + 14); x.quadraticCurveTo(cx - 14, m - 14, cx + 4, m - 4); x.quadraticCurveTo(cx + 24, m - 12, cx + 38, m + 12); x.quadraticCurveTo(cx, m + 26, cx - 38, m + 14); x.closePath(); x.fillStyle = '#3a0f0d'; x.fill(); x.save(); x.clip(); x.fillStyle = '#f6f0e2'; x.fillRect(cx - 40, m - 14, 80, 16); x.fillRect(cx - 40, m + 9, 80, 14); x.restore(); x.stroke(); }
    else if (mood === 'happy') { lip(); x.moveTo(cx - 44, m - 8); x.quadraticCurveTo(cx, m + 54, cx + 44, m - 8); x.closePath(); x.fillStyle = '#3a0f0d'; x.fill(); teeth(cx - 46, m - 10, 92); lip(); x.moveTo(cx - 44, m - 8); x.quadraticCurveTo(cx, m + 54, cx + 44, m - 8); x.closePath(); x.stroke(); }
    else if (mood === 'determined') { lip(); x.moveTo(cx - 32, m + 7); x.quadraticCurveTo(cx, m - 5, cx + 32, m + 4); x.stroke(); }
    else { lip(); x.moveTo(cx - 27, m); x.quadraticCurveTo(cx, m + 7, cx + 27, m - 1); x.stroke(); }
    if (mood === 'scared' || mood === 'shocked') { x.fillStyle = 'rgba(205,238,255,.95)'; x.strokeStyle = 'rgba(60,90,120,.5)'; x.lineWidth = 2; for (const [dx, dy, r] of [[108, -30, 9], [-112, 8, 7], [96, 26, 6]]) { x.beginPath(); x.moveTo(cx + dx, cy + dy - r * 2); x.quadraticCurveTo(cx + dx + r * 1.4, cy + dy + r, cx + dx, cy + dy + r); x.quadraticCurveTo(cx + dx - r * 1.4, cy + dy + r, cx + dx, cy + dy - r * 2); x.fill(); x.stroke(); } }
  });
}
// join simple shapes into one mesh (cheap to draw, one clean outline)
export function mergeGeo(list) {
  const P = [], N = [], U = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; const c = Math.floor(g.attributes.position.count / 3) * 3; P.push(...g.attributes.position.array.subarray(0, c * 3)); N.push(...g.attributes.normal.array.subarray(0, c * 3)); U.push(...g.attributes.uv.array.subarray(0, c * 2)); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return o;
}
const bent = (g, m) => g.applyMatrix4(m), MX = (px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// hand: palm, four curled fingers, thumb. s = side
const handGeo = {}; const handG = s => handGeo[s] ||= mergeGeo([bent(new THREE.SphereGeometry(0.05, 14, 10), MX(0, -0.035, 0, 0, 0, 0, 0.72, 1.05, 1)),
  ...[0, 1, 2, 3].map(i => bent(new THREE.CapsuleGeometry(0.0155, 0.042, 4, 8), MX(-0.012 + Math.abs(i - 1.4) * 0.002, -0.093 + (i === 0 || i === 3 ? 0.008 : 0), -0.036 + i * 0.0245, 0, 0, s * 0.28))),
  bent(new THREE.CapsuleGeometry(0.017, 0.036, 4, 8), MX(-s * 0.012, -0.045, -0.055, 0.75, 0, 0))]);
// hair: a close cap plus clumps, so nobody wears a helmet
function hairGeo(style, seed) { const q = rng(seed * 131 + 7), L = []; const cap = new THREE.SphereGeometry(0.226, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.44); cap.scale(0.95, 1.1, 1.0); const under = style === 'under'; if (!under) L.push(bent(cap, MX(0, 0.012, 0.022, 0.5)));
  const clump = (az, el, len, wid, tip) => { const g = new THREE.SphereGeometry(1, 9, 7); g.scale(wid, len, wid * 0.62); const r = 0.212, x = Math.sin(az) * Math.cos(el) * r * 0.95, z = -Math.cos(az) * Math.cos(el) * r, y = Math.sin(el) * r * 1.12; L.push(bent(g, MX(x, y, z, 0, -az, 0).multiply(MX(0, 0, 0, tip, 0, (q() - 0.5) * 0.5)))); };
  const n = under ? 0 : style === 'long' ? 15 : 11; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.5 + (q() - 0.5) * 0.12; clump(a, (under ? 0.5 : 0.86) + q() * 0.12 - Math.abs(a) * 0.1, 0.066 + q() * 0.03, 0.036 + q() * 0.012, -0.62 + q() * 0.3); }          // fringe
  if (!under) for (let i = 0; i < 9; i++) clump(q() * 6.28, 1.15 + q() * 0.35, 0.05 + q() * 0.03, 0.04, -0.9 + q() * 0.5);                                                                                                               // crown
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) clump(s * (1.45 + i * 0.3), 0.36 - i * 0.05, 0.06 + q() * 0.02, 0.034, -0.12);                                                                                       // sideburns
  if (style === 'long') for (let i = 0; i < 13; i++) { const a = 1.35 + (i / 12) * (Math.PI * 2 - 2.7); clump(a, -0.12 - q() * 0.12, 0.17 + q() * 0.05, 0.05, 0.02); }
  else for (let i = 0; i < 8; i++) { const a = 1.9 + (i / 7) * 2.5; clump(a, 0.02 + q() * 0.1, 0.07, 0.042, 0.1); }
  return mergeGeo(L); }
// jointed adult, about 1.8 tall, faces -z. pose({armL,armR,elL,elR,legL,legR,knL,knR,lean,headX,headY})
export function person({ top = 0xb8322a, legs = 0x27324a, hair = 0x2a1a12, skin = '#d9a273', apron = null, hat = null, hairStyle = 'short', jacket = null } = {}) {
  const g = new THREE.Group(), J = {}, id = LOOK.people.length + 1; LOOK.people.push(g); const RM = { rim: 1 }; const sk = toon(new THREE.Color(skin), RM), tm = toon(top, RM), lm = toon(legs, RM), hm = toon(hair, { rim: 1.5 }), shoe = toon(0x23262e, RM), trim = toon(new THREE.Color(top).multiplyScalar(0.62), RM), sole = toon(0xd9d4c6, RM);
  const hips = new THREE.Group(); hips.position.y = 0.86; g.add(hips); J.hips = hips;
  const torsoG = new THREE.LatheGeometry([[0.0, -0.03], [0.178, -0.03], [0.19, 0.0], [0.186, 0.12], [0.196, 0.26], [0.222, 0.4], [0.236, 0.5], [0.232, 0.6], [0.0, 0.6]].map(p => new THREE.Vector2(p[0], p[1] - 0.3)), 40); torsoG.scale(1, 1, 0.68); torsoG.computeVertexNormals();
  const torso = new THREE.Group(); hips.add(torso); J.torso = torso;
  const tb = ol(torsoG, tm); tb.position.y = 0.3; torso.add(tb);
  const shG = new THREE.SphereGeometry(0.234, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2); shG.scale(1, 0.5, 0.68); const sh = ol(shG, tm); sh.position.y = 0.6; torso.add(sh);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.187, 0.012, 8, 40), trim); hem.rotation.x = Math.PI / 2; hem.scale.y = 0.68; hem.position.y = 0.0; torso.add(hem); const coll = ol(new THREE.TorusGeometry(0.092, 0.02, 8, 28), trim, 0.007); coll.rotation.x = Math.PI / 2 - 0.12; coll.position.set(0, 0.705, -0.004); torso.add(coll);
  const pel = ol(new THREE.SphereGeometry(0.178, 28, 14), lm, 0.012); pel.scale.set(1, 0.62, 0.72); pel.position.y = -0.03; hips.add(pel);
  if (jacket !== null) { const inn = toon(jacket, RM), zz = z => -z; const strip = ol(new THREE.CapsuleGeometry(0.062, 0.44, 6, 16), inn, 0.004); strip.scale.set(1, 1, 0.28); strip.position.set(0, 0.32, -0.139); strip.rotation.x = 0.07; torso.add(strip);
    for (const s of [-1, 1]) { const lp = ol(new THREE.CapsuleGeometry(0.02, 0.5, 4, 10).scale(1, 1, 0.45), trim, 0.005); lp.position.set(s * 0.066, 0.32, -0.143); lp.rotation.set(0.07, 0, s * -0.03); torso.add(lp); const pk = ol(new THREE.BoxGeometry(0.09, 0.022, 0.02), trim, 0.005); pk.position.set(s * 0.13, 0.13, -0.118); pk.rotation.set(0, s * -0.5, s * 0.2); torso.add(pk); } }
  if (apron) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.02), toon(apron)); a.position.set(0, 0.24, -0.165); torso.add(a); }
  const neck = ol(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 24), sk, 0.01); neck.position.y = 0.74; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.96; torso.add(head); J.head = head;
  const hg = new THREE.SphereGeometry(0.215, 36, 24); hg.scale(0.92, 1.12, 0.95);
  const faces = {}; const headMat = toon(0xffffff, { map: faces.calm = face2('calm', skin), rim: 1 });
  head.add(ol(hg, headMat, 0.014));
  if (hairStyle !== 'none') head.add(ol(hairGeo(hairStyle, id), hm, 0.009));
  for (const s of [-1, 1]) { const ear = ol(new THREE.SphereGeometry(0.045, 10, 8), sk, 0.01); ear.position.set(s * 0.2, -0.01, 0.01); head.add(ear); }
  if (hat) { const cap = ol(new THREE.SphereGeometry(0.258, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.46), toon(hat, RM), 0.012); cap.scale.set(0.96, 1.05, 1); cap.position.y = 0.03; head.add(cap); const brim = ol(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 32), toon(hat, RM), 0.01); brim.position.set(0, 0.075, -0.19); brim.rotation.x = -0.1; head.add(brim); }
  const limb = (parent, x, y, r, l1, l2, m1, m2, end) => {
    const a = new THREE.Group(); a.position.set(x, y, 0); parent.add(a);
    const u = ol(new THREE.CapsuleGeometry(r, l1 - r, 6, 20), m1); u.position.y = -l1 / 2; a.add(u);
    const b = new THREE.Group(); b.position.y = -l1; a.add(b);
    const v = ol(new THREE.CapsuleGeometry(r * 0.86, l2 - r, 6, 20), m2); v.position.y = -l2 / 2; b.add(v);
    const e = new THREE.Group(); e.position.y = -l2; b.add(e); if (end) e.add(end); return [a, b, e];
  };
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) { // facing -z: the character's left is -x... keep L = +x for camera-front readability
    const hand = ol(handG(s), sk, 0.009);
    [J['arm' + k], J['el' + k], J['hand' + k]] = limb(torso, s * 0.25, 0.605, 0.073, 0.3, 0.27, tm, jacket !== null ? tm : sk, hand);
    J['arm' + k].rotation.z = s * 0.13; const cuff = ol(new THREE.TorusGeometry(0.064, 0.013, 8, 22), trim, 0.006); cuff.rotation.x = Math.PI / 2; cuff.position.y = jacket !== null ? -0.235 : -0.01; J['el' + k].add(cuff);
    const ft = new THREE.Group(); const fg = mergeGeo([bent(new THREE.SphereGeometry(0.072, 16, 12), MX(0, 0, -0.105, 0, 0, 0, 0.95, 0.78, 1.15)), bent(new THREE.SphereGeometry(0.075, 16, 12), MX(0, 0.012, 0.01, 0, 0, 0, 0.92, 0.95, 1.15))]); const up = ol(fg, shoe, 0.009); up.position.y = -0.012; ft.add(up); const so = ol(new THREE.BoxGeometry(0.128, 0.026, 0.27), sole, 0.008); so.position.set(0, -0.062, -0.05); ft.add(so); ft.userData.body = up.userData.body;
    [J['leg' + k], J['kn' + k]] = limb(hips, s * 0.105, 0, 0.09, 0.42, 0.4, lm, lm, ft);
  }
  let mood = 'calm', custom = false; const showFace = () => { if (custom || headMat.map !== faces[mood] && headMat.map !== faces[mood + '_b']) { if (![...Object.values(faces)].includes(headMat.map)) return; } const bl = mood !== 'shocked' && ((LOOK.t + id * 1.37) % 3.1) < 0.12, key = bl ? mood + '_b' : mood; faces[key] ||= face2(mood, skin, bl); if (headMat.map !== faces[key]) { headMat.map = faces[key]; headMat.needsUpdate = true; } };
  g.userData = { J, headMat, shoeMat: shoe, setMood(m) { mood = m; faces[m] ||= face2(m, skin); headMat.map = faces[m]; headMat.needsUpdate = true; } };
  g.pose = p => { showFace(); for (const k of ['armL', 'armR', 'elL', 'elR', 'legL', 'legR']) J[k].rotation.x = p[k] ?? (k[0] === 'e' ? 0.28 : k === 'armL' ? 0.07 : k === 'armR' ? -0.05 : 0); for (const k of ['knL', 'knR']) J[k].rotation.x = -(p[k] || 0);
    const idle = p.legL === undefined && p.legR === undefined; J.torso.rotation.set(-(p.lean || 0), p.twist ?? (idle ? Math.sin(LOOK.t * 0.9 + id) * 0.05 + 0.06 : 0), p.tilt ?? (idle ? 0.025 : 0)); J.legL.rotation.z = p.spread ?? 0.05; J.legR.rotation.z = -(p.spread ?? 0.05); if (idle) { J.legL.rotation.x = 0.1; J.knL.rotation.x = -0.16; } J.head.rotation.set(-(p.headX || 0), p.headY || 0, p.headZ || 0); hips.position.y = 0.86 + (p.y || 0); };
  return g;
}
export const runPose = (t, sp = 11, amp = 0.9) => { const s = Math.sin(t * sp), c = Math.abs(Math.cos(t * sp)); return { legL: s * amp, legR: -s * amp, knL: Math.max(0, -s) * amp + 0.15, knR: Math.max(0, s) * amp + 0.15, armL: -s * amp, armR: s * amp, elL: 1.2 * amp, elR: 1.2 * amp, lean: 0.18 * amp, twist: s * 0.28 * amp, tilt: s * 0.03, y: c * 0.05 * amp - 0.02 }; };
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

// ================= v3: real shadows, handheld camera, film-style blur and grade =================
// one shadow-casting light that follows the camera, so shadows stay sharp near the action
export function shadowRig(scene, light, dir, map = 2048) {
  light.castShadow = true; light.shadow.mapSize.set(map, map); light.shadow.bias = -0.0006; light.shadow.normalBias = 0.035; light.shadow.radius = 2; scene.add(light.target); const D = new THREE.Vector3(...dir).normalize(), f = new THREE.Vector3(), o = new THREE.Vector3(); let done = false;
  return (cam, look, dir2) => { if (dir2) D.set(...dir2).normalize(); if (!done) { done = true; scene.traverse(m => { if (m.isMesh && m.material?.isMeshToonMaterial) { m.receiveShadow = true; if (m.geometry.type !== 'PlaneGeometry') m.castShadow = true; } }); }
    o.set(look[0], look[1], look[2]).sub(cam.position); const dist = Math.min(o.length(), 16), r = Math.min(34, Math.max(4.5, dist * 1.25)); f.copy(cam.position).addScaledVector(o.normalize(), dist);
    light.target.position.copy(f); light.position.copy(f).addScaledVector(D, 70); const c = light.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 160; c.updateProjectionMatrix(); light.target.updateMatrixWorld(); light.updateMatrixWorld(); };
}
// small hand-held drift so no shot feels like a locked tripod. amt 0..1
export function handheld(cam, t, amt = 1, roll = 0) { cam.rotateX((Math.sin(t * 1.7) * 0.0022 + Math.sin(t * 4.3 + 1) * 0.0011) * amt); cam.rotateY((Math.sin(t * 1.3 + 2) * 0.0026 + Math.sin(t * 3.7) * 0.0012) * amt); cam.rotateZ(Math.sin(t * 1.1 + 4) * 0.002 * amt + roll); }
// draws the scene, blurs what is far behind the nearest person, and grades the picture
export function makePost(renderer) {
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  const U = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, near: { value: 0.1 }, far: { value: 900 }, foc: { value: 0 }, amt: { value: 0 }, lift: { value: new THREE.Color(0, 0, 0) }, tintS: { value: new THREE.Color(1, 1, 1) }, tintH: { value: new THREE.Color(1, 1, 1) }, con: { value: 1.1 }, sat: { value: 1.06 } };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    varying vec2 v; uniform sampler2D tC, tD; uniform float near, far, foc, amt, con, sat; uniform vec3 tintS, tintH;
    float z(vec2 p){ float d = texture2D(tD, p).x * 2. - 1.; return 2. * near * far / (far + near - d * (far - near)); }
    float coc(float d){ return amt * smoothstep(foc * 1.5 + .6, foc * 4. + 3., d); }
    void main(){ vec2 px = 1. / vec2(${W}., ${H}.); vec4 c = texture2D(tC, v);
      if (amt > 0.) { float me = coc(z(v)); if (me > .3) { vec3 s = c.rgb; float w = 1.; for (int i = 0; i < 22; i++) { float f = float(i) + .5, r = sqrt(f / 22.) * me, a = f * 2.39996; vec2 p = v + vec2(cos(a), sin(a)) * r * px; float cc = coc(z(p)); float k = smoothstep(r * .35, r * .8 + .01, cc); s += min(texture2D(tC, p).rgb, vec3(3.)) * k; w += k; } c.rgb = s / w; } }
      vec3 g = pow(max(c.rgb, 0.), vec3(1. / 2.2)); g = (g - .5) * con + .5 - .008; float l = dot(g, vec3(.299, .587, .114)); g = mix(vec3(l), g, sat); g *= mix(tintS, tintH, smoothstep(.15, .75, l)); gl_FragColor = vec4(clamp(g, 0., 1.), 1.); }` }));
  q.frustumCulled = false; const s2 = new THREE.Scene(); s2.add(q); const c2 = new THREE.Camera(), v = new THREE.Vector3(), fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  return { U, draw(scene, cam, { dof = 1, focus = null } = {}) {
    cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let best = 1e9;
    for (const g of LOOK.people) { let vis = g.visible, o = g; while (vis && o.parent) { o = o.parent; vis = o.visible; } if (!vis || o !== scene) continue; g.userData.J.head.getWorldPosition(v); if (!fr.containsPoint(v)) continue; best = Math.min(best, v.distanceTo(cam.position)); }
    const f = focus ?? best; U.foc.value = f; U.amt.value = f < 7 ? 13 * dof * Math.min(1, (7 - f) / 3) : 0; U.near.value = cam.near; U.far.value = cam.far;
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); const ae = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.render(s2, c2); renderer.shadowMap.autoUpdate = ae; } };
}

// a parked car: rounded body, dark windows, wheels, lights. about 4 long, faces -x
export function car(color, wreck = false) {
  const g = new THREE.Group(), M = toon(color, { surf: 0.25 }), dk = toon(0x1c2230), gl = toon(0x2f4560), sl = (w, h, d, r = 0.18) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const x = new THREE.ExtrudeGeometry(s, { depth: d - 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 5 }); x.translate(0, 0, -(d - 0.12) / 2); return x; };
  const put = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  put(ol(sl(4.0, 0.72, 1.8), M, 0.025), 0, 0.68, 0); const cs = new THREE.Shape(); cs.moveTo(-1.05, 0); cs.lineTo(-0.5, 0.62); cs.lineTo(0.8, 0.62); cs.lineTo(1.35, 0); cs.closePath(); const cg = new THREE.ExtrudeGeometry(cs, { depth: 1.45, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); cg.translate(0, 0, -0.725); put(ol(cg, M, 0.022), 0, 1.03, 0);
  const ws = new THREE.Shape(); ws.moveTo(-0.85, 0.06); ws.lineTo(-0.42, 0.54); ws.lineTo(0.74, 0.54); ws.lineTo(1.14, 0.06); ws.closePath(); const wg = new THREE.ExtrudeGeometry(ws, { depth: 1.58, bevelEnabled: false }); wg.translate(0, 0, -0.79); put(new THREE.Mesh(wg, gl), 0, 1.03, 0); put(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.6, 1.6), M), 0.14, 1.34, 0);
  for (const [sx, r] of [[-1, 0.62], [1, -0.72]]) { const w = put(new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.66), gl), sx < 0 ? -0.84 : 1.14, 1.35, 0); w.rotation.set(0, sx < 0 ? -Math.PI / 2 : Math.PI / 2, 0); w.rotateX(sx < 0 ? -r : r); w.translateZ(0.075); }
  for (const x of [-1.25, 1.25]) for (const z of [-0.88, 0.88]) { const w = put(ol(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 20), dk, 0.018), x, 0.34, z); w.rotation.x = Math.PI / 2; const h = put(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 12), toon(0x9aa2b0)), x, 0.34, z); h.rotation.x = Math.PI / 2; }
  for (const z of [-0.6, 0.6]) { put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.36), new THREE.MeshBasicMaterial({ color: wreck ? 0xffe9b0 : 0x8a8f98 })), -2.05, 0.78, z); put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.34), new THREE.MeshBasicMaterial({ color: 0xa02a24 })), 2.05, 0.8, z); }
  put(ol(new THREE.BoxGeometry(0.12, 0.14, 1.7), dk, 0.01), -2.03, 0.46, 0); return g;
}

// put a hand on a point: arm 'L' or 'R', target in torso space (x right for L, y up from the hips, -z forward), pole = where the elbow points
const rS = new THREE.Vector3(), rT = new THREE.Vector3(), rP = new THREE.Vector3(), rE = new THREE.Vector3(), rQ = new THREE.Quaternion(), rA = new THREE.Vector3(), rB = new THREE.Vector3();
export function reachTo(ch, k, target, pole = null) {
  const J = ch.userData.J, a = J['arm' + k], e = J['el' + k], l1 = 0.3, l2 = 0.31, sd = k === 'L' ? 1 : -1; rS.copy(a.position); rT.set(...target).sub(rS); const d = Math.min(Math.max(rT.length(), 0.12), l1 + l2 - 0.004); rT.normalize();
  const b = Math.PI - Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))); e.rotation.x = b; rP.set(0, -l1 - l2 * Math.cos(b), -l2 * Math.sin(b)).normalize();
  a.quaternion.setFromUnitVectors(rP, rT); rE.set(0, -1, 0).applyQuaternion(a.quaternion); rA.copy(rE).addScaledVector(rT, -rE.dot(rT)); rB.set(...(pole || [sd * 0.7, -0.8, 0.25])); rB.addScaledVector(rT, -rB.dot(rT));
  if (rA.lengthSq() > 1e-6 && rB.lengthSq() > 1e-6) { rA.normalize(); rB.normalize(); const ang = Math.atan2(rE.crossVectors(rA, rB).dot(rT), rA.dot(rB)); a.quaternion.premultiply(rQ.setFromAxisAngle(rT, ang)); }
}
// a clock that really counts down to something in the story: small pill at the top
export function countdown(ctx, left, t, { y = 268 } = {})   /* under TikTok's Following / For You tabs */ {
  const hot = left <= 10, z = 1 + (hot ? 0.1 : 0.03) * Math.max(0, 1 - (1 - ((left - Math.floor(left)) || 0)) * 4), s = Math.max(0, Math.ceil(left)), txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(z, z); ctx.fillStyle = hot ? 'rgba(190,24,24,.95)' : 'rgba(8,14,20,.82)'; ctx.strokeStyle = hot ? '#fff' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-150, -52, 300, 104, 52); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd23a'; ctx.save(); ctx.translate(-92, 0); ctx.rotate(hot ? Math.sin(t * 34) * 0.16 : 0); ctx.scale(0.95, 0.95); ctx.beginPath(); ctx.moveTo(-26, 18); ctx.quadraticCurveTo(-24, -30, 0, -32); ctx.quadraticCurveTo(24, -30, 26, 18); ctx.closePath(); ctx.fill(); ctx.fillRect(-32, 16, 64, 8); ctx.beginPath(); ctx.arc(0, 30, 8, 0, 7); ctx.fill(); ctx.restore();
  ctx.font = '76px Anton, Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(txt, 38, 5); ctx.restore();
}

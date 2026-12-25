// Night 8 set: the last subway car, the tunnel, the pale riders outside, and the green door they stand in front of.
// Everything drawn in code. The car always sits at the origin, front of the train toward -z. Car-local numbers are shared by every car.
import { THREE, toon, ol, canvasTex, mergeGeo, rng, lerp } from '../../engine.js';
const PI = Math.PI; export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const P = (o, x, y, z) => { o.position.set(x, y, z); return o; }; export const BM = o => new THREE.MeshBasicMaterial(o);
export const box = (w, h, d, c, o = 0.012) => ol(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? toon(c, { surf: 0.25 }) : c, o);
const dot = canvasTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
export const glowS = (c, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); m.scale.setScalar(s); return m; };
const OUT = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
export const HW = 1.45, CL = 8, CH = 2.3;                       // half width, half length, height of a car
export const WIN = [[-8, -5.5], [-4.1, -1.37], [-1.37, 1.37], [1.37, 4.1], [5.5, 8]], DOORS = [-4.8, 4.8];
const CREAM = toon(0xd8d2bf, { surf: 0.35 }), STEEL = toon(0x8f98a3, { surf: 0.3, rim: 0.8 }), DK = toon(0x23272e), SEAT = toon(0x2f5f8a, { surf: 0.3 }), POLE = toon(0xc9ced6, { rim: 1.2 }), FLOOR = toon(0x56606a, { surf: 0.7, seam: 0.6 });
const OFF = 0x2b3238, ON = 0xeafff5;
// ---------- scratched writing: thin jittered strokes, the way a nail cuts glass ----------
export function scratch(x, txt, cx, cy, size, ang = 0, q = Math.random, prog = 1) {
  x.save(); x.translate(cx, cy); x.rotate(ang); x.font = `${size}px Anton, Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = 'round';
  const n = Math.max(1, Math.round(txt.length * prog)), s = txt.slice(0, n), wd = x.measureText(txt).width; x.translate(-wd / 2, 0); x.textAlign = 'left';
  for (let i = 0; i < 4; i++) { x.lineWidth = Math.max(1.2, size * 0.022); x.strokeStyle = `rgba(236,244,248,${0.55 - i * 0.08})`; x.strokeText(s, (q() - 0.5) * size * 0.05, (q() - 0.5) * size * 0.05); }
  x.restore();
}
const paneTex = (mode, seed) => canvasTex(1024, 300, (x, w, h) => { const q = rng(seed); if (mode === 'rule') { scratch(x, "DON'T LOOK OUT", w * 0.26, h * 0.26, 60, -0.05, q); scratch(x, 'IN THE TUNNEL', w * 0.26, h * 0.46, 48, 0.03, q); }
  else for (let i = 0; i < 26; i++) scratch(x, i % 9 === 4 ? "DON'T LOOK OUT" : "DON'T LOOK", q() * w, 20 + q() * (h - 40), 28 + q() * 34, (q() - 0.5) * 0.4, q); });
export const TEX = { rule: paneTex('rule', 3), many: [1, 2, 3, 4, 5].map(i => paneTex('many', 10 + i)) };
// ---------- one car ----------
const numTex = {}; const carNum = n => numTex[n] ||= canvasTex(256, 160, (x, w, h) => { x.fillStyle = '#14181c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8e2d0'; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = '#ffd23a'; x.font = '68px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`CAR ${n}`, w / 2, h / 2 + 4); });
const mapTex = canvasTex(1024, 160, (x, w, h) => { x.fillStyle = '#efe9d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a7a4a'; x.fillRect(40, 76, w - 80, 14); const q = rng(4);
  for (let i = 0; i < 9; i++) { const X = 60 + i * (w - 120) / 8; x.fillStyle = '#fff'; x.beginPath(); x.arc(X, 83, 17, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#1c2024'; x.stroke(); x.fillStyle = '#1c2024'; x.font = '24px Anton'; x.textAlign = 'center'; x.fillText(['ASH ST', 'MILL', 'ORCHARD', 'HAYES', 'KNOLL', 'WARD', 'BELL RD', 'QUAY', 'END'][i], X, i % 2 ? 136 : 40); }
  x.fillStyle = '#c8261c'; x.beginPath(); x.arc(60 + 3.5 * (w - 120) / 8, 83, 11, 0, 7); x.fill(); });
export function makeCar() {
  const g = new THREE.Group(), panels = [], panes = [], texts = [], leaves = [];
  g.add(P(new THREE.Mesh(new THREE.BoxGeometry(2 * HW, 0.08, 2 * CL), FLOOR), 0, -0.04, 0));
  g.add(P(ol(new THREE.BoxGeometry(2 * HW + 0.1, 0.06, 2 * CL), CREAM, 0.01), 0, CH + 0.03, 0));
  g.add(P(new THREE.Mesh(new THREE.BoxGeometry(2 * HW + 0.1, 0.9, 2 * CL - 0.4), DK), 0, -0.5, 0));                       // under-frame
  for (const s of [-1, 1]) {
    const X = s * HW;
    g.add(P(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 2 * CL), CREAM), X, CH - 0.24, 0));                           // upper wall
    g.add(P(ol(new THREE.BoxGeometry(0.05, 0.62, 2 * CL), STEEL, 0.012), X + s * 0.06, CH - 0.05, 0));                    // outside skin, top
    
    for (const [a, b] of WIN) {
      const L = b - a, c = (a + b) / 2;
      g.add(P(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, L), CREAM), X, 0.46, c));
      g.add(P(ol(new THREE.BoxGeometry(0.05, 1.3, L), STEEL, 0.012), X + s * 0.06, 0.32, c));
      for (const z of [a, b]) g.add(P(ol(new THREE.BoxGeometry(0.1, 0.92, 0.12), STEEL, 0.008), X, 1.37, z));
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.9), BM({ color: 0x0a161c, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })); gl.rotation.y = s * PI / 2; P(gl, X, 1.37, c); g.add(gl); panes.push(gl);
      const tx = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.12, 0.84), BM({ map: TEX.rule, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); tx.rotation.y = -s * PI / 2; P(tx, X + s * 0.035, 1.37, c); tx.visible = false; tx.userData = { s, c, L }; g.add(tx); texts.push(tx);
      { const st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, L), toon(0x2a5fa8)); P(st, X + s * 0.09, 0.62, c); g.add(st); }
      // bench under the window
      g.add(P(ol(new THREE.BoxGeometry(0.5, 0.13, L - 0.2), SEAT, 0.01), X - s * 0.3, 0.44, c), P(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, L - 0.3), DK), X - s * 0.28, 0.19, c));
      g.add(P(ol(new THREE.BoxGeometry(0.1, 0.42, L - 0.2), SEAT, 0.01), X - s * 0.08, 0.72, c));
    }
    for (const z of DOORS) for (const h of [-1, 1]) {                                                                         // sliding door leaves with small windows
      const lf = new THREE.Group(); for (const [hh, yy, ww, zz] of [[1.1, -0.45, 0.68, 0], [0.1, 0.95, 0.68, 0], [0.8, 0.5, 0.13, -0.275], [0.8, 0.5, 0.13, 0.275]]) lf.add(P(ol(new THREE.BoxGeometry(0.05, hh, ww), STEEL, 0.008), 0, yy, zz)); const w = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.8), BM({ color: 0x0c1a20, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); w.rotation.y = PI / 2; P(w, 0, 0.5, 0); lf.add(w);
      P(lf, X, 1.0, z + h * 0.35); lf.userData = { z0: z + h * 0.35, h, s, z }; g.add(lf); leaves.push(lf);
    }
    g.add(P(ol(new THREE.CylinderGeometry(0.02, 0.02, 2 * CL, 8).rotateX(PI / 2), POLE, 0.006), X - s * 0.5, 2.12, 0));        // grab rail
    for (const z of DOORS) for (const d of [-0.85, 0.85]) g.add(P(ol(new THREE.CylinderGeometry(0.022, 0.022, CH, 10), POLE, 0.006), X - s * 0.62, CH / 2, z + d));
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.3), toon(0xffffff, { map: mapTex })); mp.rotation.y = -s * PI / 2; P(mp, X - s * 0.035, 2.02, 2.7); g.add(mp);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -CL + 1 + i * 2; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 1.75), BM({ color: ON, fog: false })); p.rotation.x = PI / 2; P(p, s * 0.55, CH - 0.005, z); p.userData.z = z; g.add(p); panels.push(p); g.add(P(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 1.85), DK), s * 0.55, CH + 0.005, z)); }
  // end walls: a door with a window, the car number above it
  for (const e of [-1, 1]) { const Z = e * CL; for (const s of [-1, 1]) g.add(P(ol(new THREE.BoxGeometry(HW - 0.45, CH, 0.08), CREAM, 0.01), s * (HW + 0.45) / 2, CH / 2, Z)); g.add(P(ol(new THREE.BoxGeometry(0.9, 0.3, 0.08), CREAM, 0.01), 0, CH - 0.15, Z));
    const dr = ol(new THREE.BoxGeometry(0.88, 2.0, 0.05), STEEL, 0.01); P(dr, 0, 1.0, Z); g.add(dr); const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.78), BM({ color: 0x0c1a20, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })); P(w, 0, 1.4, Z - e * 0.03); g.add(w);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), BM({ map: carNum(6) })); sg.rotation.y = e < 0 ? 0 : PI; P(sg, 0, CH - 0.15, Z + (e < 0 ? 0.05 : -0.05)); g.add(sg); g['sign' + (e < 0 ? 'F' : 'B')] = sg; g['door' + (e < 0 ? 'F' : 'B')] = dr; }
  // the red emergency handle by the left front door
  const hd = new THREE.Group(); hd.add(ol(new THREE.BoxGeometry(0.05, 0.22, 0.14), toon(0xd8d2bf), 0.006), P(ol(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 10).rotateX(PI / 2), toon(0xd3271c, { rim: 1.2 }), 0.008), 0.06, -0.08, 0), P(ol(new THREE.BoxGeometry(0.05, 0.12, 0.03), toon(0xd3271c), 0.006), 0.04, 0.0, 0)); P(hd, -HW + 0.05, 1.62, -5.85); g.add(hd); g.handle = hd;
  Object.assign(g, { panels, panes, texts, leaves }); return g;
}
export const carA = makeCar(), carB = makeCar();
// lights: everything behind z = cut (toward the back, +z) is off
export const setLights = (car, cut = 99) => { car.panels.forEach(p => p.material.color.setHex(p.userData.z > cut ? OFF : ON)); };
export const setNum = (car, n) => { car.signF.material.map = carNum(n); car.signB.material.map = carNum(n); };
export const setText = (car, mode) => car.texts.forEach((t, i) => { const rule = mode === 'rule' && t.userData.s < 0 && t.userData.c === 0; t.visible = mode === 'many' || rule; if (t.visible) { t.material.map = mode === 'many' ? TEX.many[i % 5] : TEX.rule; t.material.needsUpdate = true; } });
export const openDoor = (car, k) => car.leaves.forEach(l => { const o = l.userData.s < 0 && l.userData.z < 0 ? k * 0.62 : 0; l.position.z = l.userData.z0 + l.userData.h * o; });
// ---------- tunnel ----------
export const tunnel = new THREE.Group(), TY = -1.15, TW = 3.1, SEG = 15;
{ const CON = toon(0x3d4348, { surf: 0.6, seam: 1.3 }), BAL = toon(0x3a3530, { surf: 0.9 }), RAIL = toon(0x8a8e94, { rim: 1 }), TIE = toon(0x2a221c, { surf: 0.5 }), LEN = 200;
  tunnel.add(P(new THREE.Mesh(new THREE.BoxGeometry(2 * TW, 0.1, LEN), BAL), 0, TY - 0.05, -40));
  for (const s of [-1, 1]) { tunnel.add(P(new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.9, LEN), CON), s * (TW + 0.1), TY + 1.95, -40)); tunnel.add(P(ol(new THREE.BoxGeometry(0.08, 0.1, LEN), RAIL, 0.005), s * 0.72, TY + 0.05, -40)); for (const y of [1.0, 1.15, 1.3]) tunnel.add(P(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, LEN, 6).rotateX(PI / 2), DK), s * (TW - 0.05), TY + 1.4 + y, -40)); }
  const arc = new THREE.Mesh(new THREE.CylinderGeometry(TW + 0.15, TW + 0.15, LEN, 28, 1, true, PI / 2, PI).rotateX(PI / 2), toon(0x34393e, { surf: 0.6, side: THREE.BackSide })); P(arc, 0, TY + 3.9, -40); arc.scale.set(1, 0.42, 1); tunnel.add(arc);
  const ties = []; for (let z = -140; z < 60; z += 0.75) { const b = new THREE.BoxGeometry(2.4, 0.08, 0.22); b.translate(0, TY + 0.02, z); ties.push(b); } tunnel.add(new THREE.Mesh(mergeGeo(ties), TIE));
  tunnel.lamps = []; for (let z = -135; z < 60; z += SEG) { const l = new THREE.Group(); l.add(P(box(0.18, 0.12, 0.3, DK, 0.006), 0, 0, 0), P(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.22), BM({ color: 0xffc070, fog: false })), 0.1, 0, 0), P(glowS(0xffa040, 0.55), 0.18, 0, 0)); const sd = (Math.round(z / SEG) % 2) ? 1 : -1; l.rotation.y = sd > 0 ? PI : 0; P(l, sd * (TW - 0.02), TY + 3.0, z); tunnel.add(l); tunnel.lamps.push(l); }
}
// the exit: a recess in the left wall, ahead of the left front door of car 2, green light
export const EXZ = -10.2, GAP = -4.8; export const exit = new THREE.Group(); { const G = toon(0x2b5a3a, { rim: 1 }), F = toon(0x6a7078, { surf: 0.4 });
  exit.add(P(ol(new THREE.BoxGeometry(0.1, 2.1, 1.0), toon(0x3a8a5a, { rim: 1.2, surf: 0.2 }), 0.012), 0, 1.05, 0)); exit.add(P(ol(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8).rotateX(PI / 2), toon(0xd8dde2, { rim: 1 }), 0.006), 0.08, 1.0, -0.35));
  for (const z of [-0.6, 0.6]) exit.add(P(ol(new THREE.BoxGeometry(0.3, 2.4, 0.12), F, 0.01), 0.1, 1.2, z)); exit.add(P(ol(new THREE.BoxGeometry(0.3, 0.14, 1.32), F, 0.01), 0.1, 2.33, 0));
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.24), BM({ fog: false, map: canvasTex(330, 120, (x, w, h) => { x.fillStyle = '#0e3a20'; x.fillRect(0, 0, w, h); x.fillStyle = '#7dffa8'; x.font = '84px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', w / 2, h / 2 + 4); }) })); sg.rotation.y = PI / 2; P(sg, 0.27, 2.62, 0); exit.add(sg, P(glowS(0x5cff90, 1.1), 0.4, 2.6, 0));
  exit.add(P(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 1.4), F), 0.5, 0.15, 0)); P(exit, -TW + 0.05, TY, EXZ); }
// ---------- the riders outside: pale, tall, eyes and no mouth ----------
export const SKN = toon(0xdfe4e6, { rim: 1.4 }), EYE = toon(0x101216), PUP = BM({ color: 0xf4fff8, fog: false });
const MX = (px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const G = (g, m) => g.applyMatrix4(m);
const handGeo = (sx, flat) => { const L = [G(new THREE.SphereGeometry(1, 14, 10), MX(0, 0.01, 0, 0, 0, 0, 0.088, 0.115, flat ? 0.03 : 0.05))];
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.28 + (i === 0 ? -0.5 : 0), len = i === 0 ? 0.13 : 0.2 + 0.03 * (2 - Math.abs(i - 2)); L.push(G(new THREE.CylinderGeometry(0.011, 0.021, len + 0.05, 9), MX(Math.sin(a) * (0.08 + len / 2), 0.1 + Math.cos(a) * len / 2, 0, 0, 0, -a))); } return mergeGeo(L).applyMatrix4(MX(0, 0, 0, 0, 0, 0, sx, 1, 1)); };
const LB = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2); return g; };
// a rider faces +z in its own space; v: 0 = pressed, both hands on the glass; 1 = arms down; 2 = one hand up
export function riderGeo(v, part = 'all') { const S = [], E = [], Pp = []; if (part !== 'body') {
  S.push(G(new THREE.SphereGeometry(1, 26, 18), MX(0, 2.29, 0.05, 0, 0, 0, 0.19, 0.29, 0.215)));                          // long head
  E.push(G(new THREE.TorusGeometry(0.17, 0.008, 6, 30, 1.7), MX(0, 2.135, 0.06, PI / 2, 0, PI / 2 - 0.85)));          // a mouth line that wraps round the face
  for (const s of [-1, 1]) { E.push(G(new THREE.SphereGeometry(1, 18, 12), MX(s * 0.068, 2.32, 0.238, 0, s * 0.3, s * 0.25, 0.05, 0.044, 0.035))); Pp.push(G(new THREE.SphereGeometry(0.011, 8, 6), MX(s * 0.062, 2.315, 0.272))); E.push(G(new THREE.SphereGeometry(1, 6, 4), MX(s * 0.02, 2.215, 0.258, 0, 0, s * 0.3, 0.007, 0.014, 0.01))); } }
  if (part === 'head') return [mergeGeo(S), mergeGeo(E), mergeGeo(Pp)];
  S.push(G(new THREE.CapsuleGeometry(0.17, 0.75, 6, 14), MX(0, 1.45, 0, 0, 0, 0, 1, 1, 0.7)));                       // torso
  S.push(G(new THREE.CapsuleGeometry(0.075, 0.85, 4, 10), MX(-0.1, 0.55, 0)), G(new THREE.CapsuleGeometry(0.075, 0.85, 4, 10), MX(0.1, 0.55, 0)));
  S.push(G(new THREE.CylinderGeometry(0.06, 0.07, 0.2, 10), MX(0, 2.0, 0.02)));
  const arm = (s, up) => { if (up) { const b = up === 3, hx = s * (b ? 0.34 : 0.22), hy = b ? (s < 0 ? 1.99 : 1.9) : (s < 0 ? 1.99 : 1.87), hz = b ? (s < 0 ? 0.24 : 0.12) : 0.14, sh = [s * 0.2, 1.8, 0], el = [s * (b ? 0.47 : 0.36), 1.42, 0.06], wr = [hx + Math.sin(hz) * s * 0.1, hy - 0.1, 0.215];
      S.push(LB(sh, el, 0.055, 0.046), LB(el, wr, 0.046, 0.032), G(new THREE.SphereGeometry(0.05, 12, 8), MX(...el)), G(new THREE.SphereGeometry(0.036, 10, 8), MX(...wr)), G(handGeo(1, true), MX(hx, hy, 0.225, 0, 0, -s * hz)));
    } else { S.push(G(new THREE.CapsuleGeometry(0.05, 0.95, 4, 10), MX(s * 0.24, 1.32, 0, 0, 0, s * 0.08))); S.push(G(handGeo(1, false), MX(s * 0.29, 0.66, 0, PI, 0, s * 0.1))); } };
  arm(-1, v === 3 ? 3 : v === 0 || v === 2); arm(1, v === 3 ? 3 : v === 0); return part === 'body' ? [mergeGeo(S)] : [mergeGeo(S), mergeGeo(E), mergeGeo(Pp)]; }
const grow = (g, w) => { const o = g.clone(), p = o.attributes.position, n = o.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); return o; };
// a crowd of riders: InstancedMeshes, three poses
export const crowd = new THREE.Group(); export const RID = [];
{ const q = rng(21), spots = [], inWin = z => WIN.some(([a, b]) => z > a + 0.2 && z < b - 0.2), free = (z, d) => Math.abs(z - GAP) > d && Math.abs(z - EXZ) > 1.3;
  for (let z = -15.6; z < 9; z += 0.5) { if (!free(z, 1.0)) continue; if (inWin(z)) spots.push([-1.72, z, 0, 0.97 + q() * 0.06]); else if (q() < 0.6) spots.push([-1.98, z + (q() - 0.5) * 0.2, 1, 0.94 + q() * 0.08]); }
  for (let z = -15.4; z < 9; z += 0.58) if (free(z, 1.1)) spots.push([-2.35 - q() * 0.12, z + (q() - 0.5) * 0.2, q() < 0.4 ? 2 : 1, 0.95 + q() * 0.1]);
  for (let z = -15.2; z < 9; z += 0.66) if (free(z, 1.2)) spots.push([-2.75 - q() * 0.1, z + (q() - 0.5) * 0.25, 1, 0.93 + q() * 0.1]);
  const by = [[], [], []]; spots.forEach(s => by[s[2]].push(s));
  by.forEach((list, v) => { const [sg, eg, pg] = riderGeo(v), mats = [[sg, SKN], [grow(sg, 0.012), OUT], [eg, EYE], [pg, PUP]]; const ms = mats.map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, list.length); im.frustumCulled = false; crowd.add(im); return im; });
    list.forEach((s, i) => { const r = { x: s[0], z: s[1], v, i, ms, sc: s[3], tilt: (q() - 0.5) * 0.3, ph: q() * 6 }; RID.push(r); }); });
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3();
// turn: 0 = facing the train (+x), 1 = turned toward the aisle of the tunnel (toward the runner at zr)
export function poseCrowd(t, { turn = 0, zr = 0, spread = 0, lean = 0, hide = null, up = 0, pull = 0 } = {}) { for (const r of RID) { const ry = PI / 2 + r.tilt * 0.3, f0 = Math.atan2(-2.05 - r.x, zr - r.z - 0.01), face = f0 < -PI / 2 ? f0 + 2 * PI : f0, a = lerp(ry, face, turn * clamp(1.2 - Math.abs(zr - r.z) / 9));
    const sw = Math.sin(t * 0.9 + r.ph) * 0.02, x = r.x - spread * (r.v === 0 ? 0.35 : 0.2), z = r.z - (r.z > zr ? pull : 0) + (pull ? 0 : (r.z > zr ? 1 : -1) * spread * 0.4 * clamp(1 - Math.abs(zr - r.z) / 3));
    E3.set(0, a, r.tilt * 0.2 + sw + lean); Q.setFromEuler(E3); M4.compose(V3.set(x, TY + up, z), Q, S3.setScalar(hide && hide(r) ? 0 : r.sc)); r.ms.forEach(m => m.setMatrixAt(r.i, M4)); } crowd.children.forEach(m => m.instanceMatrix.needsUpdate = true); }
// the one at her window, with breath on the glass
export const breather = new THREE.Group(), brHead = new THREE.Group(); { const [bg] = riderGeo(3, 'body'), [sg, eg, pg] = riderGeo(3, 'head').map(g => g.translate(0, 0, -0.03)); breather.add(new THREE.Mesh(bg, SKN), new THREE.Mesh(grow(bg, 0.01), OUT), brHead); brHead.position.z = 0.03; brHead.add(new THREE.Mesh(sg, SKN), new THREE.Mesh(grow(sg, 0.01), OUT), new THREE.Mesh(eg, EYE), new THREE.Mesh(pg, PUP)); }
// the one that got inside: it stands where the last light just went out. walls of dark hide everything behind it
export const inr = new THREE.Group(); { const [sg, eg, pg] = riderGeo(1); inr.add(new THREE.Mesh(sg, SKN), new THREE.Mesh(grow(sg, 0.01), OUT), new THREE.Mesh(eg, EYE), new THREE.Mesh(pg, PUP)); inr.rotation.y = PI; inr.scale.setScalar(0.87); }
export const walls = [[0.55, 0.5], [0.9, 0.6], [1.3, 0.8], [1.8, 1]].map(([z, o]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW + 0.04, CH + 0.1), BM({ color: 0x010304, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: o === 1, fog: false })); m.userData.dz = z; m.renderOrder = 20; return m; });
export const fogM = BM({ map: dot, color: 0xdfeaf0, transparent: true, opacity: 0.0, depthWrite: false, fog: false, side: THREE.DoubleSide });
export const fogs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fogM.clone()); m.rotation.y = PI / 2; return m; });
// a long pale finger for the writing shot
export const finger = new THREE.Group(); { const h = handGeo(1, false); finger.add(new THREE.Mesh(h, SKN), new THREE.Mesh(grow(h, 0.008), OUT)); const a = new THREE.CapsuleGeometry(0.05, 0.7, 4, 10).translate(0, -0.45, 0); finger.add(new THREE.Mesh(a, SKN), new THREE.Mesh(grow(a, 0.008), OUT)); }
// a live writing texture for the claw shot
export const liveC = document.createElement('canvas'); liveC.width = 1024; liveC.height = 330; export const liveT = new THREE.CanvasTexture(liveC); liveT.colorSpace = THREE.SRGBColorSpace;
export function drawLive(k) { const x = liveC.getContext('2d'); x.clearRect(0, 0, 1024, 330); const q = rng(77); for (let i = 0; i < 14; i++) scratch(x, "DON'T LOOK", q() * 1024, 24 + q() * 280, 22 + q() * 30, (q() - 0.5) * 0.5, q); scratch(x, "DON'T LOOK", 512, 170, 120, -0.05, rng(5), k); liveT.needsUpdate = true; }
export const liveP = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.84), BM({ map: liveT, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); liveP.rotation.y = PI / 2;

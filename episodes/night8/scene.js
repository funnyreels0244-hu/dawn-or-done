// Night 8: the last car. Rule scratched on the window: don't look out in the tunnel. The riders outside wrote it, to keep her from seeing the way out.
import { THREE, W, H, toon, ol, person, runPose, glow, makeRenderer, caption, subtitle, camMove, face2, lerp, LOOK, shadowRig, handheld, makePost, reachTo } from '../../engine.js';
import * as C from './subway.js';
const { brHead, P, BM, box, clamp, carA, carB, setLights, setNum, setText, openDoor, tunnel, exit, crowd, poseCrowd, breather, fogs, finger, liveP, drawLive, HW, TY, SEG, EXZ, GAP } = C;
const TL = await (await fetch(new URL('./timeline.json', import.meta.url))).json();
export const duration = TL.duration; const LINES = TL.lines;
const lineAt = t => LINES.find((l, i) => t >= l.t0 - 0.05 && t < (LINES[i + 1]?.t0 ?? duration + 1) - 0.05) || LINES[0];
const lineK = t => { const l = lineAt(t); return clamp((t - l.t0) / (l.t1 - l.t0), 0, 0.999); };
const SHOTS = []; LINES.forEach((l, i) => { const end = i < LINES.length - 1 ? LINES[i + 1].t0 : duration, a = i ? l.t0 : 0, n = l.shots.length; l.shots.forEach((name, j) => SHOTS.push({ name, t0: a + (end - a) * j / n, t1: a + (end - a) * (j + 1) / n, line: l })); });
export const shots = SHOTS; const SH = Object.fromEntries(SHOTS.map(s => [s.name, s])), AT = (n, f = 0) => SH[n].t0 + (SH[n].t1 - SH[n].t0) * f;
const CHM = 1.15, PI = Math.PI, { renderer, gl, ctx } = makeRenderer();
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x05080b, 9, 46); const VOID = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.25, 15.4), BM({ color: 0x010203 })); scene.add(VOID);
scene.add(carA, carB, tunnel, exit, crowd, breather, finger, liveP, C.inr, ...C.walls, ...fogs);
const cam = new THREE.PerspectiveCamera(45, W / H, 0.03, 400);
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1), key = new THREE.DirectionalLight(0xffffff, 1); scene.add(hemi, key);
const IL = [-6, -2, 2, 6].map(z => { const l = new THREE.PointLight(0xe2fbef, 1.6, 8, 1.3); P(l, 0, 2.05, z); scene.add(l); return l; });
const BL = new THREE.PointLight(0xe2fbef, 1.6, 9, 1.3), GL = new THREE.PointLight(0x50ff8c, 0, 9, 1.2), GL2 = new THREE.PointLight(0x50ff8c, 0, 5, 1.2); scene.add(BL, GL, GL2); P(GL, -2.5, TY + 1.7, EXZ); P(GL2, -1.9, 1.3, GAP);
// ---------- her: long red coat, cream scarf, hair down ----------
const SK = '#a8714f'; const her = person({ top: 0xb51f30, legs: 0x23262f, hair: 0x15100f, skin: SK, jacket: 0xefe6d4, hairStyle: 'long' }); const J = her.userData.J;
{ const RM = toon(0xb51f30, { rim: 1.2 }), sk = ol(new THREE.CylinderGeometry(0.2, 0.29, 0.6, 28, 1, true).translate(0, -0.3, 0), RM, 0.012); sk.children[0].material.side = THREE.DoubleSide; P(sk, 0, -0.02, 0.01); sk.scale.z = 0.78; J.hips.add(sk); her.skirt = sk;
  const sc = ol(new THREE.TorusGeometry(0.13, 0.055, 10, 26), toon(0xf2ede0, { rim: 1 }), 0.01); sc.rotation.x = PI / 2 - 0.15; sc.scale.set(1.05, 0.9, 1); P(sc, 0, 0.69, -0.01); J.torso.add(sc); const tail = ol(new THREE.CapsuleGeometry(0.05, 0.3, 4, 10).scale(1.3, 1, 0.5), toon(0xf2ede0, { rim: 1 }), 0.008); P(tail, 0.09, 0.5, -0.15); tail.rotation.z = 0.1; J.torso.add(tail); }
scene.add(her);
// ---------- the rider with tape over his eyes ----------
const man = person({ top: 0x4a505c, legs: 0x3a3f4a, hair: 0x8a8a8a, skin: '#e0b090', jacket: 0xe8e4da, hairStyle: 'short' }); const MJ = man.userData.J;
{ const T = toon(0xeae0c6, { rim: 0.8, surf: 0.3 }); for (const [r, y, h, w] of [[0.05, 0.0, 0.125, 2.7], [-0.05, 0.01, 0.07, 2.9]]) { const b = ol(new THREE.CylinderGeometry(0.224 + h * 0.02, 0.224 + h * 0.02, h, 30, 1, true, -w / 2, w), T, 0.006); b.children[0].material.side = THREE.DoubleSide; b.rotation.set(0, PI, r); P(b, 0, y, 0.0); MJ.head.add(b); }
  const tie = ol(new THREE.BoxGeometry(0.05, 0.3, 0.02), toon(0x1e2a44), 0.005); P(tie, 0, 0.45, -0.142); tie.rotation.x = 0.07; MJ.torso.add(tie); }
const bag = box(0.44, 0.32, 0.1, toon(0x3a2418, { rim: 0.8 }), 0.01); scene.add(man, bag);
const cache = {}; const setMood = (who, m) => { if (who.userData.m === m) return; if (m === 'shut' || m === 'scared' || m === 'shocked') { const k = m === 'shut' ? 'scared' : m, mp = cache[m + who.id] ||= face2(k, who === her ? SK : '#e0b090', m === 'shut'); who.userData.headMat.map = mp; who.userData.headMat.needsUpdate = true; } else who.userData.setMood(m); who.userData.m = m; };
const at = (who, x, y, z, ry, mood, p = {}) => { who.visible = true; who.position.set(x, y, z); who.rotation.set(0, ry, 0); setMood(who, mood); who.pose({ twist: 0, tilt: 0, ...p }); const Jx = who.userData.J; for (const k of ['armL', 'armR']) Jx[k].rotation.y = 0; Jx.armR.rotation.z = -(p.outR ?? 0.13); Jx.armL.rotation.z = p.outL ?? 0.13; if (p.toR) reachTo(who, 'R', p.toR, p.poleR); if (p.toL) reachTo(who, 'L', p.toL, p.poleL); if (who === her) her.skirt.scale.y = p.sit ? 0.42 : 1; };
const EX0 = exit.position.clone();
const Z0 = 0.3, R90 = PI / 2;
const seat = (t, mood, p = {}) => at(her, -1.08, 0, Z0, -R90, mood, { sit: 1, legL: 1.5, legR: 1.45, knL: 1.45, knR: 1.5, y: -0.31, lean: 0.12, headX: 0.25, armL: 0.42, armR: 0.42, elL: 1.05, elR: 1.05, outL: 0.22, outR: 0.22, spread: 0.08, ...p });
const manSit = (z, p = {}) => at(man, 1.08, 0, z, R90, 'calm', { legL: 1.5, legR: 1.5, knL: 1.5, knR: 1.5, y: -0.31, lean: 0.02, armL: 0.6, armR: 0.6, elL: 1.2, elR: 1.2, outL: 0.15, outR: 0.15, ...p });
const walk = (t, x, z, ry, mood, p = {}, amp = 0.33) => at(her, x, 0, z, ry, mood, { ...runPose(t, 6.6, amp), lean: 0.08, headX: 0.5, ...p });
const run = (t, x, z, ry, mood, p = {}) => at(her, x, TY, z, ry, mood, { ...runPose(t, 11, 0.85), headX: -0.1, ...p });
const EO = k => 1 - (1 - k) ** 2, sm3 = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
// the train: moving, braking at 'brake', stopped, moving again at 'back_seat'
const V0 = 9, TB1 = AT('brake', 0.25), TB2 = TB1 + 1.1, TGO = AT('back_seat');
const trainZ = t => t < TB1 ? V0 * t : t < TB2 ? V0 * TB1 + V0 * ((t - TB1) - (t - TB1) ** 2 / (2 * (TB2 - TB1))) : t < TGO ? V0 * TB1 + V0 * (TB2 - TB1) / 2 : V0 * TB1 + V0 * (TB2 - TB1) / 2 + V0 * (t - TGO);
// the one at her window, breathing: br = [x, z, ry, head height], fog drawn on the glass in front of its nose
const breath = t => 0.5 + 0.5 * Math.sin(t * 2.6);
const BR_SEAT = (t, press = 1) => ({ look: lerp(-0.2, -0.75, press), br: [-1.74 - 0.3 * (1 - press), Z0 - 0.72, R90, 1.56], fg: [[-1.442, 1.46, Z0 - 0.5, 0.2 + 0.14 * breath(t), 0.25 + 0.4 * breath(t)]] });
const DB = k => k < 0.34 ? 8.2 : k < 0.72 ? 6 : 4, LG = k => k < 0.5 ? 3.0 : 1.5;
const S = {
  // ---------- car 6, moving ----------
  f0: (t, u, k) => { seat(t, 'shut', { headY: lerp(0.0, 0.2, sm3(0, 0.3, k)), headZ: lerp(0, 0.06, sm3(0, 0.3, k)) }); const e = EO(clamp(k * 1.05)), pr = sm3(0, 0.2, k), c = [lerp(1.25, 0.42, e), 1.48, lerp(0.42, 0.04, e)]; return { car: 6, text: 'rule', mv: 1, ...BR_SEAT(t, pr), c: [c, c, [-1.2, 1.45, lerp(0.02, -0.06, e)], lerp(44, 41, e)], dof: 0, capY: 330, hh: 1.6 }; },
  f0_wide: (t, u, k) => { seat(t, 'shut', { headY: 0.3 }); return { car: 6, text: 'rule', mv: 1, ...BR_SEAT(t), c: [[0.35, 1.8, -3.6], [0.3, 1.75, -3.2], [-1.2, 1.25, Z0 - 0.3], 46], dof: 0, B: 0 }; },
  scratch: (t, u, k) => { return { car: 6, text: 'rule', mv: 1, brDim: 1, look: 0.35, br: [-1.9 + 0.12 * k, 0.6, R90, 1.68], c: [[-0.18, 1.5, 1.9], [-0.28, 1.47, 1.7], [-1.45, 1.6, 0.72], 46], dof: 0 }; },
  scratch_her: (t, u, k) => { seat(t, 'shut', { headY: 0.3, headX: 0.15 }); return { car: 6, text: 'rule', mv: 1, ...BR_SEAT(t), c: [[0.05, 0.95, -0.15], [0.0, 0.95, -0.05], [-1.2, 1.5, Z0 + 0.1], 46], dof: 0.4 }; },
  brake: (t, u, k) => { const j = sm3(0.25, 0.45, k) - 0.6 * sm3(0.5, 0.85, k); seat(t, k > 0.3 ? 'scared' : 'shut', { lean: 0.12 + 0.35 * j, headY: 0.2, headX: 0.25 - 0.2 * j, outL: 0.35, outR: 0.35 }); her.position.z = Z0 - 0.12 * j; return { car: 6, text: 'rule', mv: 1, ...BR_SEAT(t), c: [[0.7, 1.35, -1.7], [0.62, 1.38, -1.5], [-1.1, 1.2, Z0], 50], dof: 0, hh: 1 + 4 * Math.max(0, Math.sin(clamp((k - 0.25) * 2.2) * PI)) }; },
  dark_back: (t, u, k) => { seat(t, 'shut', { headY: 0.2 }); return { car: 6, text: 'rule', ...BR_SEAT(t), cut: DB(k), wall: DB(k), inr: k > 0.34 ? [0.02, 0, DB(k) + 0.4] : null, c: [[0.45, 1.5, -2.7], [0.35, 1.48, -2.2], [-0.05, 1.3, 6.5], 46], dof: 0 }; },
  lights_go: (t, u, k) => { seat(t, 'shut', { headY: 0.45 }); return { car: 6, text: 'rule', ...BR_SEAT(t), cut: LG(k), wall: LG(k), inr: [0.02, 0, LG(k) + 0.4], c: [[0.2, 1.3, -1.5], [0.16, 1.32, -1.2], [0.0, 1.62, 3.2], 47], dof: 0, hh: 0.6 }; },
  seat_dark: (t, u, k) => { seat(t, 'shut', { headY: 0.55, headX: 0.35 }); return { car: 6, text: 'rule', ...BR_SEAT(t), cut: lerp(2.1, 0.0, sm3(0, 0.9, k)), wall: lerp(1.6, 0.35, sm3(0.1, 0.6, k)), c: [[-0.3, 1.38, -0.3], [-0.36, 1.38, -0.18], [-1.15, 1.45, Z0 + 0.1], 48], dof: 0.3 }; },
  stand: (t, u, k) => { const r = sm3(0, 0.6, k); at(her, lerp(-1.08, -0.55, r), 0, lerp(Z0, Z0 - 0.3, r), lerp(-R90, 0, sm3(0.3, 1, k)), 'scared', { legL: lerp(1.5, 0.1, r), legR: lerp(1.45, -0.1, r), knL: lerp(1.45, 0.15, r), knR: lerp(1.5, 0.1, r), y: lerp(-0.31, 0, r), lean: lerp(0.4, 0.1, r), headX: lerp(0.3, 0.6, r), armL: 0.3, armR: 0.3, elL: 0.9, elR: 0.9, sit: r < 0.5 }); return { car: 6, text: 'rule', ...BR_SEAT(t), cut: -0.2, wall: 0.55, inr: [0.0, 0, 1.15], c: [[0.6, 0.75, -3.3], [0.55, 0.8, -3.0], [-0.6, 1.0, Z0 - 0.2], 50], dof: 0, B: -17 }; },
  feet: (t, u, k) => { const z = lerp(-1.0, -3.0, k); walk(t, -0.05, z, 0, 'scared'); return { car: 6, text: 'rule', cut: lerp(0.8, -0.6, k), amb: 1.5, c: [[0.15, 0.22, z - 1.25], [0.15, 0.24, z - 1.15], [-0.05, 0.25, z], 60], dof: 0, B: -17, hh: 1.2 }; },
  door1: (t, u, k) => { const z = lerp(-6.3, -7.5, k); walk(t, 0.0, z, 0, 'scared', { toL: k > 0.4 ? [0.05, 0.55, -0.45] : undefined }); carA.doorF.position.x = lerp(0, -0.85, sm3(0.4, 0.8, k)); carB.doorB.position.x = -0.85; return { car: 6, cut: -5.2, B: -17, bnum: 5, c: [[0.45, 1.65, -3.2], [0.4, 1.62, -3.6], [0.0, 1.4, -12], 48], dof: 0 }; },
  // ---------- car 5 ----------
  look_back: (t, u, k) => { const z = lerp(6.8, 5.6, k); walk(t, 0.0, z, 0, 'scared', { headY: lerp(0, -0.35, sm3(0.2, 0.6, k)) }); carA.doorB.position.x = carB.doorF.position.x = -0.85; return { car: 5, B: 17, bcut: -99, bnum: 6, voidZ: 17, c: [[0.5, 1.6, 2.6], [0.45, 1.58, 2.9], [0.0, 1.3, 14], 46], dof: 0 }; },
  black_car: (t, u, k) => { carA.doorB.position.x = carB.doorF.position.x = -0.85; return { car: 5, B: 17, bcut: -99, bnum: 6, voidZ: 18.4, br: [0.05, lerp(10.4, 9.9, sm3(0, 0.6, k)), PI, 1.62], brDim: 1, c: [[0.2, 1.55, 5.9], [0.15, 1.55, 6.4], [0, 1.6, 9.5], 40], dof: 0 }; },
  fog_track: (t, u, k) => { const z = lerp(4.0, 0.5, k); walk(t, -0.15, z, 0, 'scared'); return { car: 5, fg: [0, 1, 2, 3].map(i => [-1.442, 1.38, z - 0.2 - i * 0.9 + 1.0, 0.36, clamp(1 - Math.abs(k * 4 - i - 0.2) * 0.9) * 0.6]), c: [[0.9, 1.0, z - 3.4], [0.85, 1.02, z - 3.1], [-0.6, 1.25, z + 0.2], 50], dof: 0 }; },
  fog_close: (t, u, k) => { const z = lerp(0.2, -0.5, k); walk(t, -0.6, z, 0, 'scared', { headX: 0.6 }); const f = sm3(0.15, 0.55, k); return { car: 5, br: [-1.72, z - 0.25, R90, 1.38], brDim: 1, look: -0.5, fg: [[-1.442, 1.22, z - 0.18, 0.14 + 0.2 * f, 0.1 + 0.3 * f]], c: [[0.35, 1.5, z - 1.0], [0.25, 1.48, z - 0.9], [-1.1, 1.42, z - 0.12], 46], dof: 0 }; },
  // ---------- car 4: the man ----------
  man_reveal: (t, u, k) => { manSit(-1.8, { headY: 0.0 }); walk(t * 0.6, 0.0, lerp(1.6, 0.8, sm3(0, 0.7, k)), 0, 'scared', {}, 0.25 * (1 - sm3(0.5, 0.8, k))); return { car: 4, bag: 1, c: [[-0.7, 1.55, -5.0], [-0.65, 1.5, -4.6], [0.4, 1.1, -1.0], 50], dof: 0 }; },
  man_close: (t, u, k) => { manSit(-1.8, { headY: lerp(0, 0.3, sm3(0.3, 0.8, k)) }); return { car: 4, bag: 1, c: [[0.45, 1.52, -2.35], [0.5, 1.52, -2.25], [1.08, 1.5, -1.8], 44], dof: 0.6 }; },
  man_talk: (t, u, k) => { manSit(-1.8, { headY: 0.35 + 0.05 * Math.sin(t * 5), headX: 0.05 }); at(her, -0.1, 0, -0.2, 0.15, 'scared', { headX: 0.55, armL: 0.2, armR: 0.2, elL: 0.6, elR: 0.6 }); return { car: 4, bag: 1, c: [[0.05, 1.42, -3.1], [0.08, 1.42, -2.9], [1.0, 1.45, -1.8], 48], dof: 0.5 }; },
  her_hear: (t, u, k) => { manSit(-1.8, { headY: 0.4 }); at(her, -0.1, 0, -0.2, 0.15, 'scared', { headX: 0.6, headY: -0.15, armL: 0.2, armR: 0.2, elL: 0.6, elR: 0.6 }); return { car: 4, bag: 1, c: [[-0.35, 1.48, -1.25], [-0.32, 1.48, -1.1], [-0.08, 1.58, -0.2], 46], dof: 0.6 }; },
  map: (t, u, k) => { manSit(-1.8, { headY: 0.4 }); return { car: 4, bag: 1, c: [[0.2, 1.55, lerp(3.2, 2.9, k)], [0.25, 1.6, 2.9], [1.42, 2.02, 2.65], 40], dof: 0, mapDot: 1 }; },
  map_her: (t, u, k) => { manSit(-1.8, { headY: 0.4 }); at(her, 0.15, 0, 1.4, R90 + 0.6, 'scared', { headX: -0.45, armL: 0.2, armR: 0.2, elL: 0.6, elR: 0.6 }); return { car: 4, bag: 1, c: [[-0.95, 1.0, -0.6], [-0.9, 1.0, -0.4], [0.6, 1.9, 2.3], 50], dof: 0 }; },
  // ---------- car 2: the writing ----------
  rules_wide: (t, u, k) => { walk(t, 0.1, lerp(-1.6, -0.6, k), PI, 'scared', { headX: 0.3 }); return { car: 2, text: 'many', c: [[-0.2, 1.7, -6.8], [-0.15, 1.65, -6.2], [0.7, 1.2, 2.0], 48], dof: 0 }; },
  rules_pan: (t, u, k) => { const z = lerp(3.4, 1.6, k); return { car: 2, text: 'many', c: [[0.2, 1.4, z], [0.2, 1.4, z - 0.3], [1.45, 1.35, z - 0.5], 46], dof: 0, hh: 0.5 }; },
  rules_close: (t, u, k) => ({ car: 2, text: 'many', c: [[0.7, 1.38, 3.0], [0.8, 1.38, 2.85], [1.45, 1.36, 2.6], 44], dof: 0, hh: 0.4 }),
  rules_more: (t, u, k) => { at(her, 0.2, 0, 1.2, -R90 + 0.25, 'scared', { headX: 0.1, headY: 0.4, armL: 0.25, armR: 0.25, elL: 0.6, elR: 0.6 }); return { car: 2, text: 'many', c: [[-0.8, 0.9, -1.6], [-0.75, 0.95, -1.4], [1.0, 1.55, 2.3], 52], dof: 0 }; },
  touch: (t, u, k) => { const e = sm3(0.1, 0.7, k); at(her, 0.95, 0, 1.0, -R90, 'scared', { headX: 0.15, toR: [lerp(-0.2, -0.05, e), lerp(0.25, 0.55, e), lerp(-0.15, -0.44, e)], armL: 0.2, elL: 0.6 }); return { car: 2, text: 'many', c: [[0.1, 1.62, 0.15], [0.12, 1.6, 0.3], [1.3, 1.4, 1.05], 48], dof: 0.4 }; },
  touch_close: (t, u, k) => { at(her, 0.95, 0, 1.0, -R90, 'scared', { headX: 0.15, toR: [-0.05 + 0.03 * Math.sin(k * 3), 0.55, -0.44], armL: 0.2, elL: 0.6 }); return { car: 2, text: 'many', c: [[1.0, 1.45, 1.6], [1.02, 1.44, 1.5], [1.43, 1.42, 1.05], 42], dof: 0.3 }; },
  outside: (t, u, k) => { at(her, 0.95, 0, 1.0, -R90, 'scared', { headX: 0.1, toR: [-0.05, 0.55, -0.44], armL: 0.2, elL: 0.6 }); return { car: 2, text: 'many', fin: [2.0, lerp(1.0, 1.25, sm3(0.3, 0.9, k)), 0.35, 0.4], c: [[2.65, 1.41, 2.4], [2.62, 1.41, 2.35], [1.45, 1.38, 1.05], 44], dof: 0, out: 1, hh: 0 }; },
  claw: (t, u, k) => { drawLive(clamp(k * 1.15)); const q = clamp(k * 1.15), x = lerp(-0.95, 0.95, q); return { car: 2, text: 'many', live: [1.5, 1.37, -2.75], fin: [1.62, 1.4 + 0.03 * Math.sin(q * 9), -2.75 - x * 0.98, 0.0], c: [[2.95, 1.45, -2.25 - x * 0.75], [2.95, 1.45, -2.25 - x * 0.75], [1.45, 1.38, -2.75 - x * 0.75], 44], dof: 0, out: 1, hh: 0 }; },
  // ---------- she looks ----------
  eyes_open: (t, u, k) => { at(her, 0.85, 0, 1.0, -R90, k > 0.3 ? 'shocked' : 'shut', { headX: 0.0 }); poseCrowd(t, { up: 0.3 }); return { car: 2, text: 'many', crowd: 1, c: [[1.4, 1.95, 2.0], [1.38, 1.93, 1.85], [0.55, 1.62, 0.6], 50], dof: 0.1 }; },
  faces_wide: (t, u, k) => { at(her, 0.7, 0, 1.6, R90 - 0.3, 'shocked', { headX: 0.05, armL: 0.3, armR: 0.3, elL: 0.8, elR: 0.8 }); poseCrowd(t, { up: 0.3 }); return { car: 2, text: 'many', crowd: 1, c: [[1.25, 1.75, 4.6], [1.2, 1.7, 4.2], [-1.3, 1.25, -1.0], 48], dof: 0 }; },
  faces_pan: (t, u, k) => { poseCrowd(t); const z = lerp(5.5, 3.5, k); return { car: 2, text: 'many', crowd: 1, c: [[-3.0, 1.85, z], [-3.0, 1.85, z - 0.2], [-1.6, 0.9, z - 7], 50], dof: 0, out: 1, hh: 0.5 }; },
  curtain: (t, u, k) => { poseCrowd(t, { up: 0.3 }); return { car: 2, text: null, crowd: 1, exit: 1, c: [[0.1, 1.5, 0.2], [0.05, 1.5, -0.5], [-1.5, 1.4, lerp(-1.6, -2.2, 1)], 48], dof: 0, grn: 0.6 }; },
  gap: (t, u, k) => { poseCrowd(t, { up: 0.3, hide: r => Math.abs(r.z + 2.72 + (r.x + 1.72) * -0.35) < (r.v === 0 ? 0.36 : 0.75) }); return { car: 2, text: null, crowd: 1, exit: 1, exZ: 7.1, exY: 0.32, c: [[0.75, 1.5, -2.35], [0.45, 1.5, -2.42], [-1.5, 1.4, -2.68], 46], dof: 0, grn: 2.2 }; },
  exit_door: (t, u, k) => { poseCrowd(t); return { car: 2, text: 'many', crowd: 1, exit: 1, c: [[-2.05, 2.25, -7.9], [-2.1, 2.2, -8.2], [-3.0, TY + 1.9, EXZ], 52], dof: 0, out: 1, grn: 1 }; },
  exit_her: (t, u, k) => { poseCrowd(t, { up: 0.3 }); at(her, -0.95, 0, -4.8, R90, 'determined', { headX: -0.05, headY: -0.25 }); return { car: 2, text: 'many', crowd: 1, exit: 1, c: [[-1.36, 1.8, -5.45], [-1.36, 1.8, -5.4], [-0.95, 1.78, -4.8], 58], dof: 0.3, grn: 1.0, herX: -0.95, herY: -0.25 }; },
  lie1: (t, u, k) => { poseCrowd(t); at(her, -1.05, 0, -4.8, R90, 'determined'); return { car: 2, text: 'many', crowd: 1, exit: 1, c: [[-2.35, 2.15, -17.5], [-2.3, 2.1, -16.8], [-2.0, 0.3, -5.5], 50], dof: 0, out: 1, grn: 1, hh: 0.4 }; },
  lie2: (t, u, k) => { poseCrowd(t, { up: 0.3 }); at(her, -0.95, 0, -4.8, R90, 'determined', { headX: -0.05, headY: -0.25 }); return { car: 2, text: 'many', crowd: 1, exit: 1, c: [[0.9, 1.95, -1.2], [0.85, 1.9, -1.6], [-1.2, 1.25, -4.8], 48], dof: 0, grn: 1.0 }; },
  handle: (t, u, k) => { poseCrowd(t); const e = sm3(0.15, 0.55, k), pl = sm3(0.55, 0.8, k); at(her, -0.92, 0, -5.45, R90, 'determined', { toL: [lerp(0.1, 0.38, e), lerp(0.4, 0.76 - 0.16 * pl, e), lerp(-0.2, -0.43, e)], headX: 0.0 }); carA.handle.rotation.x = 0; carA.handle.children[1].position.y = -0.08 - 0.08 * pl; carA.handle.children[2].position.y = -0.08 * pl; return { car: 2, text: 'many', crowd: 1, exit: 1, c: [[-0.55, 1.75, -6.6], [-0.6, 1.72, -6.45], [-1.3, 1.55, -5.85], 46], dof: 0.3, grn: 0.8 }; },
  doors: (t, u, k) => { poseCrowd(t); openDoor(carA, sm3(0.1, 0.7, k)); at(her, -0.92, 0, -5.0, R90, 'determined', { headX: 0.0 }); return { car: 2, text: 'many', crowd: 1, exit: 1, c: [[0.55, 1.55, -2.7], [0.5, 1.52, -3.0], [-1.6, 1.2, -4.9], 48], dof: 0, grn: lerp(1, 2.2, sm3(0.1, 0.7, k)) }; },
  all_dark: (t, u, k) => { poseCrowd(t); openDoor(carA, 1); at(her, -1.1, 0, -4.85, R90, 'scared', { headX: 0.1 }); return { car: 2, text: 'many', crowd: 1, exit: 1, cut: lerp(9, -9, sm3(0, 0.2, k)), dark: sm3(0, 0.2, k), c: [[0.9, 1.7, 0.6], [0.85, 1.65, 0.2], [-1.3, 1.1, -4.8], 50], dof: 0, grn: 2.2 }; },
  out_step: (t, u, k) => { poseCrowd(t, { turn: sm3(0.5, 1, k) * 0.3, zr: -5, spread: 0 }); openDoor(carA, 1); const e = sm3(0, 0.8, k); at(her, lerp(-1.25, -1.85, e), lerp(0, TY, sm3(0.25, 0.75, k)), -4.8, R90 + 0.6 * e, 'determined', { legL: 0.6 * Math.sin(k * PI), knL: 0.8 * Math.sin(k * PI), armL: 0.5, armR: 0.4, elL: 0.8, elR: 0.8 }); return { car: 2, text: 'many', crowd: 1, exit: 1, dark: 1, c: [[-2.6, 2.35, -6.9], [-2.6, 2.3, -6.6], [-1.6, 0.1, -4.8], 52], dof: 0, out: 1, grn: 2.0 }; },
  let_go: (t, u, k) => { const e = sm3(0.0, 0.5, k); poseCrowd(t, { turn: e, zr: -6.2, spread: e, pull: 0.2 + 1.1 * sm3(0.1, 1, k), hide: r => r.z < -6.0 }); at(her, -2.05, TY, -6.2, 0, 'shocked', { headY: 0.5 * Math.sin(k * 5), armL: 0.3, armR: 0.3, elL: 0.8, elR: 0.8 }); return { car: 2, text: 'many', crowd: 1, exit: 1, dark: 1, c: [[-2.35, TY + 1.15, -8.9], [-2.35, TY + 1.1, -8.5], [-2.05, TY + 1.62, -6.0], 50], dof: 0, out: 1, grn: 2.0 }; },
  run1: (t, u, k) => { const z = lerp(-6.2, -7.3, k); poseCrowd(t, { turn: 1, zr: z, spread: 1, pull: 1.6 + 1.3 * k, hide: r => r.z < -5.5 }); run(t, -2.05, z, 0, 'scared'); return { car: 2, text: 'many', crowd: 1, exit: 1, dark: 1, c: [[-2.4, TY + 1.0, z - 2.5], [-2.4, TY + 1.0, z - 2.3], [-2.05, TY + 1.62, z + 0.4], 54], dof: 0, out: 1, grn: 2.0 }; },
  run2: (t, u, k) => { const z = lerp(-6.9, -8.1, k); poseCrowd(t, { turn: 1, zr: z, hide: r => r.z > z - 0.3 || r.z < -9 || r.x > -2.2 }); run(t, -1.95, z, 0, 'determined'); return { cap: '7', car: 2, text: 'many', crowd: 1, exit: 1, dark: 1, c: [[-1.85, TY + 1.0, z + 2.3], [-1.85, TY + 1.0, z + 2.0], [-2.3, TY + 1.35, z - 2.5], 54], dof: 0, out: 1, grn: 2.0 }; },
  run3: (t, u, k) => { const z = lerp(-8.1, -9.0, k); poseCrowd(t, { turn: 1, zr: z, spread: 1, pull: 3.2 + 1.2 * k, hide: r => r.z < -5.5 }); run(t, -2.1, z, 0, 'scared', { toR: [-0.2, 0.3, -0.55] }); return { car: 2, text: 'many', crowd: 1, exit: 1, dark: 1, c: [[-2.35, TY + 2.1, z - 2.4], [-2.35, TY + 2.05, z - 2.1], [-2.05, TY + 1.35, z + 0.6], 52], dof: 0, out: 1, grn: 2.0 }; },
  nine: (t, u, k) => { poseCrowd(t, { turn: 1, zr: -9.5, spread: 1 }); at(her, -2.42, TY, -9.75, PI / 2 - 0.55, 'determined', { toR: [0.02, 0.32 + 0.0 * k, -0.5], armL: -0.4, elL: 0.6, legL: 0.5, knL: 0.3 }); return { car: 2, text: 'many', crowd: 1, exit: 1, dark: 1, c: [[-1.8, 1.7, -8.7], [-1.85, 1.68, -8.85], [-2.9, -0.15, -10.0], 48], dof: 0, out: 1, grn: 2.2, black: k > 0.5 }; },
  // ---------- back in her seat ----------
  back_seat: (t, u, k) => { seat(t, 'shut', { headY: 0.35, headZ: 0.1 }); return { car: 6, text: 'rule', mv: 1, ...BR_SEAT(t), c: [[0.3, 1.45, -1.8], [0.2, 1.48, -1.55], [-1.1, 1.3, Z0 + 0.1], 48], dof: 0 }; },
  back_man: (t, u, k) => { seat(t, 'shut', { headY: 0.35 }); manSit(Z0 - 0.4); return { car: 6, text: 'rule', mv: 1, bag: 1, ...BR_SEAT(t), c: [[-0.55, 1.5, Z0 - 0.5], [-0.6, 1.5, Z0 - 0.45], [1.08, 1.4, Z0 - 0.4], 44], dof: 0.5 }; },
  back_wide: (t, u, k) => { seat(t, 'shut', { headY: 0.3 }); manSit(Z0 - 0.4); return { car: 6, text: 'rule', mv: 1, bag: 1, ...BR_SEAT(t), c: [[0.1, 1.9, -6.2], [0.1, 1.85, -5.6], [0.0, 1.1, Z0], 50], dof: 0 }; },
  loop: (t, u, k) => { seat(t, 'shut', { headY: lerp(0.2, 0, sm3(0.5, 1, k)), headZ: lerp(0.06, 0, sm3(0.5, 1, k)) }); const e = sm3(0, 1, k), c = [lerp(0.35, 1.25, e), lerp(1.55, 1.48, e), lerp(1.9, 0.42, e)]; return { car: 6, text: 'rule', mv: 1, ...BR_SEAT(t, 1 - sm3(0.7, 1, k)), c: [c, c, [lerp(-1.1, -1.2, e), lerp(1.35, 1.45, e), lerp(Z0, 0.02, e)], lerp(48, 44, e)], dof: 0, capY: 330, hh: 1.3 }; },
};
export { S };
const post = makePost(renderer), shade = shadowRig(scene, key, [0.25, 1, 0.35]), V = new THREE.Vector3();
const brMesh = breather.children; const dimSkin = (v) => { C.SKN.color.setHex(v ? 0x8a9496 : 0xdfe4e6); };
export function renderFrame(t) {
  LOOK.t = t; const sh = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1], u = t - sh.t0, k = Math.min(1, u / Math.max(0.01, sh.t1 - sh.t0));
  her.visible = man.visible = bag.visible = false; breather.visible = finger.visible = liveP.visible = crowd.visible = false; fogs.forEach(f => f.visible = false); exit.visible = false; carA.doorF.position.x = carA.doorB.position.x = carB.doorF.position.x = carB.doorB.position.x = 0; openDoor(carA, 0); carA.handle.children[1].position.y = -0.08; carA.handle.children[2].position.y = 0; dimSkin(0);
  const d = (S[sh.name] || S.f0)(t, u, k, sh), c = d.c, dk = d.dark || 0;
  // cars
  setNum(carA, d.car || 6); setLights(carA, d.cut ?? 99); setText(carA, d.text || null); const bz = d.B ?? -17; carB.visible = d.B !== 0; carB.position.z = bz; setNum(carB, d.bnum || Math.max(1, (d.car || 6) - 1)); setLights(carB, d.bcut ?? 99); setText(carB, null);
  const ztr = trainZ(t); tunnel.position.z = d.mv || t >= TGO ? ztr % SEG : 0; exit.visible = !!d.exit; exit.position.set(EX0.x, EX0.y + (d.exY || 0), EX0.z + (d.exZ || 0)); GL.position.z = EXZ + (d.exZ || 0); crowd.visible = !!d.crowd;
  C.walls.forEach(w => { w.visible = d.wall !== undefined; w.position.set(0, CHM, (d.wall ?? 0) + w.userData.dz); }); C.inr.visible = !!d.inr; if (d.inr) C.inr.position.set(...d.inr); VOID.visible = !!d.voidZ; if (d.voidZ) VOID.position.set(0, 1.13, d.voidZ);
  if (dk) dimSkin(1);
  if (d.br) { breather.visible = true; breather.position.set(d.br[0], d.br[3] - 2.28, d.br[1]); breather.rotation.set(0, d.br[2], 0); brHead.rotation.y = d.look ?? 0; if (d.brDim) dimSkin(1); }
  (d.fg || []).forEach((f, i) => { const m = fogs[i]; m.visible = f[4] > 0.01; m.position.set(f[0], f[1], f[2]); m.scale.setScalar(f[3]); m.rotation.set(0, f[5] ? 0 : PI / 2, 0); m.material.opacity = f[4]; });
  if (d.fin) { finger.visible = true; finger.position.set(d.fin[0], d.fin[1], d.fin[2]); finger.rotation.set(0, 0, PI / 2 + d.fin[3]); }
  if (d.live) { liveP.visible = true; liveP.position.set(...d.live); liveP.rotation.set(0, -PI / 2, 0); }
  if (d.bag) { bag.visible = true; man.updateMatrixWorld(true); bag.position.set(man.position.x - 0.42, 0.68, man.position.z); bag.rotation.set(0, PI / 2, 0.15); }
  // light
  const cut = d.cut ?? 99, lit = 1 - dk; IL.forEach((l, i) => { const z = [-6, -2, 2, 6][i]; l.intensity = 1.5 * lit * clamp((cut - z) / 2.5 + 0.5); }); BL.position.set(0, 2.05, bz); BL.intensity = carB.visible ? 1.5 * clamp(((d.bcut ?? 99) + 9) / 6) : 0;
  const litF = clamp((cut + 8) / 16); hemi.color.setHex(dk ? 0x5a6aa8 : 0xd8f2ea); hemi.groundColor.setHex(dk ? 0x0c1014 : 0x5a5248); hemi.intensity = lerp(0.85, lerp(0.22, 0.95, litF), lit) * (d.amb ?? 1) * (dk ? 0.6 : 1) + (dk ? 0.12 : 0); key.color.setHex(0xeafff2); key.intensity = 0.95 * litF * lit + (d.out ? 0.05 : 0);
  const g = d.grn || 0; GL.intensity = 0.9 * g; GL2.intensity = 0.4 * g * (d.exit ? 1 : 0); if (dk && her.visible) { her.getWorldPosition(V); GL2.position.set(V.x - 0.4, V.y + 2.3, V.z - 0.6); GL2.intensity = 1.1; } else GL2.position.set(-1.9, 1.3, GAP);
  camMove(cam, c[0], c[1], c[2], d.eo ? EO(k) : k, c[3]); handheld(cam, t, d.hh ?? 1, d.roll || 0); scene.updateMatrixWorld();
  V.copy(cam.position).sub(new THREE.Vector3(...c[2])); shade(cam, c[2], [0.25, 1, 0.35]);
  LOOK.rimC.value.setHex(g > 1.5 ? 0x80ffb0 : dk ? 0x8aa0ff : 0xcff6ff); LOOK.rimA.value = d.rim ?? (dk ? 0.9 : 0.5);
  post.U.con.value = 1.1; post.U.sat.value = 1.08; post.U.tintS.value.setRGB(0.9, 1.02, 1.0); post.U.tintH.value.setRGB(1.0, 1.0, 0.96); post.draw(scene, cam, { dof: d.dof ?? 1, focus: d.focus ?? null });
  ctx.globalAlpha = 1; ctx.drawImage(gl, 0, 0); glow(ctx, gl, dk ? 0.18 : 0.15);
  const v = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.48, H * 0.74); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,8,10,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (d.black) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
  const ln = lineAt(t), lt = t - ln.t0, cap = d.cap ?? ln.cap; if (cap && !d.noCap) caption(ctx, cap, { y: d.capY ?? 345, size: d.capSize, pop: t < 0.3 ? 1 : lt < 0.18 ? 0.8 + 0.25 * Math.max(0, lt) / 0.18 : lt < 0.26 ? 1.05 - 0.05 * (lt - 0.18) / 0.08 : 1 });
  subtitle(ctx, ln.text, { y: d.subY ?? 1440, k: lineK(t) });
}

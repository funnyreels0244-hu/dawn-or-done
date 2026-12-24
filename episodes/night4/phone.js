import { lerp, canvasTex } from '../../engine.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// the swimmers' face: blank eyes, open mouth
export const swFace = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#86a6a0'; x.fillRect(0, 0, w, h); const cx = w * 0.75, cy = h * 0.5; x.lineCap = 'round';
  for (const s of [-1, 1]) { const g = x.createRadialGradient(cx + s * 54, cy, 10, cx + s * 54, cy, 52); g.addColorStop(0, 'rgba(30,50,48,.9)'); g.addColorStop(1, 'rgba(30,50,48,0)'); x.fillStyle = g; x.fillRect(cx + s * 54 - 60, cy - 60, 120, 120); x.fillStyle = '#eafff9'; x.beginPath(); x.ellipse(cx + s * 52, cy + 2, 25, 21, 0, 0, 7); x.fill(); x.strokeStyle = '#9fe8dc'; x.lineWidth = 5; x.stroke(); }
  x.fillStyle = '#131d1b'; x.beginPath(); x.ellipse(cx, cy + 98, 27, 36, 0, 0, 7); x.fill(); x.strokeStyle = '#3e5654'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#b9c9bd'; for (const a of [-14, -4, 6]) x.fillRect(cx + a, cy + 66, 8, 12); x.strokeStyle = 'rgba(40,64,60,.7)'; x.lineWidth = 6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 70, cy + 44); x.quadraticCurveTo(cx + s * 50, cy + 84, cx + s * 58, cy + 118); x.stroke(); }
  x.strokeStyle = 'rgba(20,40,30,.85)'; x.lineWidth = 9; for (const a of [-120, -70, -20, 40, 95]) { x.beginPath(); x.moveTo(cx + a, cy - 140); x.quadraticCurveTo(cx + a + 12, cy - 70, cx + a - 6, cy - 30 + Math.abs(a) * 0.2); x.stroke(); } });

// ---------- phone screen drawn in code (no real brand or OS) ----------
export function phoneUI(ctx, mode, k, t) {
  const x0 = 250, y0 = 560, w = 580, h = 860; ctx.save();
  ctx.fillStyle = '#0b0d10'; ctx.beginPath(); ctx.roundRect(x0 - 18, y0 - 18, w + 36, h + 36, 70); ctx.fill(); ctx.strokeStyle = '#3a4048'; ctx.lineWidth = 6; ctx.stroke();
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, mode === 'ring' ? '#3a1622' : '#10263a'); g.addColorStop(1, mode === 'ring' ? '#1a0a12' : '#071018'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 54); ctx.fill(); ctx.clip();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const cx = x0 + w / 2;
  const bell = (bx, by, s, rot = 0) => { ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.moveTo(-26, 18); ctx.quadraticCurveTo(-24, -30, 0, -32); ctx.quadraticCurveTo(24, -30, 26, 18); ctx.closePath(); ctx.fill(); ctx.fillRect(-32, 16, 64, 8); ctx.beginPath(); ctx.arc(0, 30, 8, 0, 7); ctx.fill(); ctx.restore(); };
  if (mode === 'lock' || mode === 'alarm') {
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '34px Anton'; ctx.fillText('THU 24', cx, y0 + 110); bell(x0 + w - 70, y0 + 46, 0.5);
    ctx.fillStyle = '#fff'; ctx.font = '200px Anton'; ctx.fillText('11:59', cx, y0 + 260);
    const z = mode === 'alarm' ? 1 + 0.12 * Math.min(1, k * 4) : 1, pulse = mode === 'alarm' ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
    ctx.save(); ctx.translate(cx, y0 + 520); ctx.scale(z, z); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.roundRect(-250, -80, 500, 160, 34); ctx.fill(); if (mode === 'alarm') { ctx.strokeStyle = `rgba(255,70,60,${0.6 + 0.4 * pulse})`; ctx.lineWidth = 10; ctx.stroke(); }
    bell(-180, 0, 1.1); ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '44px Anton'; ctx.fillText('ALARM', -120, -26); ctx.font = '76px Anton'; ctx.fillStyle = '#ffd23a'; ctx.fillText('12:00', -120, 34); ctx.font = '30px Anton'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('IN 1 MIN', 110, -26); ctx.restore();
  } else {
    const pressed = k > 0.45; const sh = pressed ? 0 : Math.sin(t * 40) * 0.25;
    bell(cx, y0 + 170, 2.2, sh); if (!pressed) for (let i = 0; i < 3; i++) { const r = 110 + ((t * 2 + i / 3) % 1) * 160; ctx.strokeStyle = `rgba(255,210,58,${0.6 * (1 - ((t * 2 + i / 3) % 1))})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, y0 + 170, r, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = '170px Anton'; ctx.fillText(pressed ? '12:00' : '12:00', cx, y0 + 380);
    if (!pressed) { ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.roundRect(cx - 220, y0 + 520, 440, 130, 65); ctx.fill(); ctx.fillStyle = '#1a1008'; ctx.font = '72px Anton'; ctx.fillText('SNOOZE', cx, y0 + 588);
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(cx - 140, y0 + 690, 280, 96, 48); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '50px Anton'; ctx.fillText('STOP', cx, y0 + 740); }
    else { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '54px Anton'; ctx.fillText('SNOOZED', cx, y0 + 560); ctx.fillStyle = '#ffd23a'; ctx.font = '92px Anton'; ctx.fillText('UNTIL 12:09', cx, y0 + 660); }
    const tp = clamp((k - 0.25) / 0.2) - clamp((k - 0.6) / 0.2), tx = cx + 40, ty = lerp(y0 + 1000, y0 + 600, tp); ctx.fillStyle = '#c98f6a'; ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(tx, ty + 140, 70, 170, -0.2, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8b896'; ctx.beginPath(); ctx.ellipse(tx - 6, ty + 10, 44, 34, -0.2, 0, 7); ctx.fill();
  }
  ctx.restore();
}


// Close Shave: a Soul Prison bullet game with no gun at all. Brush past bullets to fill up, then let it out.
// The only way to hurt the eye is to go near what it throws at you.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const c = [180, 80, 920, 620], HIT = 5, NEAR = 30;
const PH = [{ need: 3, c: '#ff8a1e', say: 'It is only looking' }, { need: 4, c: '#ff3b2a', say: 'Now it is angry' }, { need: 5, c: '#c07bff', say: 'It will not blink again' }];
const UP = {
  feel: { n: 'Long whiskers', d: 'Bullets count as close from further away.', s: 'fansoul', max: 2 }, greedy: { n: 'Greedy', d: 'The ring fills a quarter faster.', s: 'energy', max: 2 },
  calm: { n: 'Deep breath', d: 'After a hit you are safe for twice as long.', s: 'halo' }, heart: { n: 'Spare hearts', d: 'Two hearts back.', s: 'j_heart', max: 2, now() { hearts = Math.min(7, hearts + 2); } },
  echo: { n: 'Echo', d: 'Letting go leaves the ring a third full.', s: 'orb' }, dare: { n: 'Dare', d: 'Every third let-go counts twice. Needs steady nerves.', s: 'eye' }, small: { n: 'Small heart', d: 'The dot that can be hit gets smaller.', s: 'soul' }
}, near = () => NEAR + K.has('feel') * 9, dot = () => HIT - K.has('small') * 2;
let total, P, E, bl, souls, meter, ph, cracks, hearts, phase, pt, msg, grazes, bursts, t0, wait, camp, later;
function shot(x, y, a, v, o = {}) { if (bl.length < 520) bl.push(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, gr: 0 }, o)); }
function lead(v) { const d = Math.hypot(P.x - E.x, P.y - E.y), t = d / v * .7; return Math.atan2(P.y + P.vy * t - E.y, P.x + P.vx * t - E.x); }
const later0 = (t, f) => later.push({ t, f });
function pattern() {
  const n = E.n++, x = E.x, y = E.y + 40, k = ph;
  if (camp > 3 && n % 3 === 0) { camp = 0; const low = P.y > c[1] + c[3] * .6; for (let i = 0; i < 24; i++) { const xx = c[0] + 20 + i * (c[2] - 40) / 23; if (Math.abs(xx - P.x) > 70 || i % 7) later0(i * .02, () => shot(xx, low ? c[1] + c[3] - 8 : c[1] + 8, low ? -Math.PI / 2 : Math.PI / 2, 150)); } msg = { s: 'It saw you hiding', t: 0 }; return 1.6; }
  if (k === 0) {
    const m = n % 3; if (m === 0) { const a = lead(260); for (let i = -3; i <= 3; i++) shot(x, y, a + i * .16, 260); return 1.1; }
    if (m === 1) { for (let i = 0; i < 22; i++) shot(x, y, i / 22 * 6.283 + n * .3, 170); return 1.4; }
    for (let i = 0; i < 12; i++) later0(i * .08, () => shot(x, y, lead(300) + R(-.15, .15), 300)); return 1.5;
  }
  if (k === 1) {
    const m = n % 4; if (m === 0) { for (let i = 0; i < 40; i++) later0(i * .04, () => { shot(x, y, i * .39 + K.t, 200); shot(x, y, -i * .39 - K.t, 200); }); return 2; }
    if (m === 1) { const a = lead(330); for (let j = 0; j < 3; j++) later0(j * .18, () => { for (let i = -2; i <= 2; i++) shot(x, y, a + i * .12, 330); }); return 1.3; }
    if (m === 2) { E.beam = { a: lead(1) , t: 1, sweep: P.x > E.x ? .5 : -.5 }; return 2.2; }
    for (let i = 0; i < 30; i++) shot(x, y, i / 30 * 6.283, 140 + (i % 3) * 40); return 1.4;
  }
  const m = n % 5;
  if (m === 0) { for (let r = 0; r < 4; r++) later0(r * .35, () => { const gap = RI(0, 17); for (let i = 0; i < 36; i++) if (Math.abs(i - gap) > 1 && Math.abs(i - gap - 36) > 1) shot(x, y, i / 36 * 6.283, 190); }); return 2; }
  if (m === 1) { for (let i = 0; i < 5; i++) later0(i * .25, () => shot(x, y, lead(170), 170, { home: 1.4, c: '#c07bff', r: 11 })); return 1.6; }
  if (m === 2) { E.beam = { a: lead(1), t: 1, sweep: P.x > E.x ? .7 : -.7 }; for (let i = 0; i < 16; i++) shot(x, y, i / 16 * 6.283, 150); return 2.2; }
  if (m === 3) { for (let i = 0; i < 60; i++) later0(i * .03, () => shot(x, y, i * .23 + Math.sin(i * .2), 240)); return 2; }
  const a = lead(380); for (let i = -4; i <= 4; i++) shot(x, y, a + i * .1, 380 - Math.abs(i) * 30); return 1.2;
}
function hurtMe() { if (P.inv > 0) return; hearts--; P.inv = 1.6 * (1 + K.has('calm')); meter = Math.max(0, meter - .25); K.shake(.7); K.stop(.1); K.snd('pain', .9); K.burst(P.x, P.y, 18, ['#ff3b2a', '#fff'], { v: 400 }); bl = bl.filter(b => Math.hypot(b.x - P.x, b.y - P.y) > 170); if (hearts <= 0) { phase = 'dead'; pt = 0; K.slow(.3, 1); } }
function burst() {
  if (meter < 1 || phase !== 'fight') return; meter = K.has('echo') ? .33 : 0; bursts++; if (K.has('dare') && bursts % 3 === 0) cracks++; K.snd('bigboom', .9); K.shake(.8); K.stop(.08); K.ring(P.x, P.y, 340, '#fff', .5, 14); K.ring(P.x, P.y, 200, PH[ph].c, .4, 10);
  let n = 0; bl = bl.filter(b => { if (Math.hypot(b.x - P.x, b.y - P.y) < 340) { n++; if (n % 4 === 0) souls.push({ x: b.x, y: b.y, t: 0 }); return false; } return true; }); K.score += 100 + n * 5;
  // the wave rolls up to the eye
  E.hit = .4; cracks++; total++; K.pop(cracks + ' / ' + PH[ph].need, E.x, E.y - 150, PH[ph].c, 44); K.snd('scream2', .7);
  if (cracks >= PH[ph].need) { ph++; cracks = 0; bl = []; later = []; K.slow(.25, 1.1); K.boom(E.x, E.y, 200); if (ph >= PH.length) { phase = 'won'; pt = 0; return; } msg = { s: PH[ph].say, t: 0 }; E.t = 2; E.beam = null; return K.offer('It flinched. Take one thing'); }
  if (ph && cracks === 2) { bl = []; later = []; E.beam = null; E.t = 1.6; K.offer('It looked away. Take one thing'); }
}
K.game({
  id: 'graze', up: UP, tag: 'It cannot be shot. It can be dared.', name: 'Close Shave', font: 'Dirty', hot: '#ff3b2a', music: 'm_kick', stick: true, touchAct: 'let go',
  sprites: ['soul', 'eye', 'eyemove', 'halo', 'fansoul', 'j_heart', 'energy', 'laser'],
  how: [['arrows', 'move. Hold space to creep'], ['brush past', 'bullets to fill the ring. The closer, the more'], ['E or click', 'when the ring is full, to let it out'], ['only that', 'hurts the eye. You have no gun']],
  start() { P = { x: 640, y: 600, vx: 0, vy: 0, inv: 1 }; E = { x: 640, y: 210, t: 2, n: 0, hit: 0, look: 0 }; bl = []; souls = []; later = []; meter = 0; ph = 0; cracks = 0; hearts = 5; phase = 'fight'; pt = 0; grazes = 0; bursts = 0; total = 0; camp = 0; msg = { s: PH[0].say, t: 0 }; K.stats = () => ({ phase: ph + 1, cracks, hearts, grazes, bursts }); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt;
    if (phase === 'dead') { if (pt > 1.4) K.over({ title: 'Stared down', line: 'Phase ' + (ph + 1) + '. You brushed past ' + grazes + ' bullets and let go ' + bursts + ' times.', tip: grazes < 40 ? 'staying far away is safe and useless. The ring only fills up close.' : 'creep with space when it gets tight. Your heart is just the small dot.' }); return; }
    if (phase === 'won') { if (pt > 1.6) { K.score += hearts * 700 + grazes * 3; K.over({ win: true, title: 'It blinked', line: 'The eye closed for good. You went within a hair of ' + grazes + ' bullets.' }); } return; }
    const v = K.mv(), slow = K.key('act') || P.creep, sp = slow ? 150 : 320; P.creep = 0; P.vx = K.ease(P.vx, v.x * sp, 18, dt); P.vy = K.ease(P.vy, v.y * sp, 18, dt); P.x = K.clamp(P.x + P.vx * dt, c[0] + 12, c[0] + c[2] - 12); P.y = K.clamp(P.y + P.vy * dt, c[1] + 160, c[1] + c[3] - 12); P.inv -= dt; P.slow = slow;
    if (K.hit('e') || K.m.hit && !K.touch || K.hit('ok') || K.m.hit && K.touch && K.m.x > W * .42) burst();
    // the eye drifts and looks at you
    E.x = 640 + Math.sin(K.t * .5) * 260 * (ph ? 1 : .5); E.y = 200 + Math.sin(K.t * .8) * 30; E.look = Math.atan2(P.y - E.y, P.x - E.x); E.hit = Math.max(0, E.hit - dt);
    const far = !bl.some(b => Math.hypot(b.x - P.x, b.y - P.y) < 120); camp = far && (P.y > c[1] + c[3] - 70 || P.x < c[0] + 60 || P.x > c[0] + c[2] - 60) ? camp + dt : Math.max(0, camp - dt);
    E.t -= dt; if (E.t <= 0) E.t = pattern() * (1 - ph * .06);
    for (const l of later) l.t -= dt; const due = later.filter(l => l.t <= 0); later = later.filter(l => l.t > 0); due.forEach(l => l.f());
    if (E.beam) { const b = E.beam; b.t -= dt; if (b.t < .6) { b.a += b.sweep * dt; const d = Math.abs(Math.sin(K.angd(b.a, Math.atan2(P.y - E.y, P.x - E.x)))) * Math.hypot(P.x - E.x, P.y - E.y); if (d < 14) hurtMe(); else if (d < 46 && !b.gr) { b.gr = .15; meter = Math.min(1, meter + .05); grazes++; } if (b.gr) b.gr = Math.max(0, b.gr - dt); } if (b.t <= 0) E.beam = null; }
    for (const b of bl) {
      if (b.home) { const a = Math.atan2(P.y - b.y, P.x - b.x), s = Math.hypot(b.vx, b.vy), cur = Math.atan2(b.vy, b.vx), na = cur + K.clamp(K.angd(cur, a), -b.home * dt, b.home * dt); b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; b.life = (b.life || 0) + dt; if (b.life > 2.5) b.home = 0; }
      b.x += b.vx * dt; b.y += b.vy * dt; const d = Math.hypot(b.x - P.x, b.y - P.y) - b.r;
      if (d < dot() && P.inv <= 0) { b.done = 1; hurtMe(); if (phase !== 'fight') return; }
      else if (d < near() && !b.gr && P.inv <= 0) { b.gr = 1; grazes++; const k = d < 14 ? 2 : 1; meter = Math.min(1, meter + .035 * k * (1 + K.has('greedy') * .25)); K.score += 5 * k; if (k > 1) K.pop('close', b.x, b.y - 20, '#fff', 20); K.burst(P.x, P.y, 3, PH[ph].c, { v: 160 }); if (meter >= 1 && !P.full) { P.full = 1; K.snd('powerup', .7); } }
      if (b.x < c[0] - 30 || b.x > c[0] + c[2] + 30 || b.y < c[1] - 30 || b.y > c[1] + c[3] + 30) b.done = 1;
    }
    if (meter < 1) P.full = 0; bl = bl.filter(b => !b.done);
    for (const s of souls) { s.t += dt; const a = Math.atan2(P.y - s.y, P.x - s.x), d = Math.hypot(P.x - s.x, P.y - s.y); if (s.t > .5) { s.x += Math.cos(a) * 500 * dt; s.y += Math.sin(a) * 500 * dt; } if (d < 24) { s.got = 1; K.score += 20; K.snd('collect', .3); } } souls = souls.filter(s => !s.got);
  },
  draw() {
    const col = PH[Math.min(ph, 2)].c; g.globalAlpha = .12; g.fillStyle = col; g.fillRect(0, 0, W, H); g.globalAlpha = 1; const V = g.createRadialGradient(640, 380, 200, 640, 380, 760); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = V; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(...c); K.box(c[0], c[1], c[2], c[3], { w: 7, j: 7, step: 48 }); K.line([[c[0], c[1] + 160], [c[0] + c[2], c[1] + 160]], { c: '#333', w: 3 });
    if (phase !== 'won' || pt < .3) { spr(phase === 'dead' ? 'eyemove' : 'eye', E.x, E.y, 230 + Math.sin(K.rt * 3) * 6, { fps: 6, a: K.angd(Math.PI / 2, E.look) * .15, tint: E.hit > 0 ? '#fff' : null }); for (let i = 0; i < ph; i++) { K.line([[E.x - 60 + i * 40, E.y - 90], [E.x - 40 + i * 40, E.y - 20], [E.x - 64 + i * 40, E.y + 40]], { c: '#000', w: 7 }); } for (let i = 0; i < cracks; i++) K.line([[E.x + 70 - i * 20, E.y + 80], [E.x + 40 - i * 20, E.y + 20]], { c: col, w: 5 }); }
    if (E.beam) { const b = E.beam, on = b.t < .6; g.save(); g.translate(E.x, E.y); g.rotate(b.a); g.globalAlpha = on ? .9 : .3 + .2 * Math.sin(K.rt * 30); g.fillStyle = on ? '#fff' : col; g.fillRect(0, on ? -12 : -3, 1500, on ? 24 : 6); if (on) { g.globalAlpha = .4; g.fillStyle = col; g.fillRect(0, -44, 1500, 88); } g.restore(); g.globalAlpha = 1; }
    for (const s of souls) spr('fansoul', s.x, s.y, 30, { a: K.t * 4 });
    for (const b of bl) { g.fillStyle = b.c || col; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r * .5, 0, 7); g.fill(); if (b.gr) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.arc(b.x, b.y, b.r + 3, 0, 7); g.stroke(); } }
    if (!(P.inv > 0 && Math.floor(K.rt * 18) % 2) && phase !== 'dead') {
      g.strokeStyle = meter >= 1 ? '#fff' : '#555'; g.lineWidth = 4; g.beginPath(); g.arc(P.x, P.y, 34, 0, 6.283); g.stroke(); g.strokeStyle = meter >= 1 ? col : '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(P.x, P.y, 34, -Math.PI / 2, -Math.PI / 2 + meter * 6.283); g.stroke();
      spr('soul', P.x, P.y - 4, P.slow ? 40 : 46, { fps: 9, mul: col, al: .85 }); g.fillStyle = '#fff'; g.beginPath(); g.arc(P.x, P.y, dot(), 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
      if (meter >= 1) txt('E', P.x + 36, P.y - 34, 24, { c: col, out: '#000', s: 1 + .15 * Math.sin(K.rt * 12) });
    }
    K.drawFx();
    txt('phase ' + (Math.min(ph, 2) + 1) + ' of 3', 60, 50, 30, { al: 'left', c: col, a: -.02 }); for (let i = 0; i < PH[Math.min(ph, 2)].need; i++) K.circ(80 + i * 34, 96, 12, { c: col, fill: i < cracks ? col : '#000', w: 3 }); txt('let-gos', 80 + PH[Math.min(ph, 2)].need * 34, 98, 18, { al: 'left', body: true, c: '#aaa' });
    for (let i = 0; i < hearts; i++) spr('j_heart', 1200 - i * 44, 50, 38, { fps: 5 }); txt(Math.floor(K.score) + '', 1210, 96, 28, { al: 'right' });
    if (msg && msg.t < 2.5) txt(msg.s, 640, 690, 28, { out: '#000', alpha: Math.min(1, 2.5 - msg.t), c: col });
  },
  title(t) { const V = g.createRadialGradient(640, 380, 100, 640, 380, 760); V.addColorStop(0, '#2a0808'); V.addColorStop(1, '#000'); g.fillStyle = V; g.fillRect(0, 0, W, H); spr('eye', 940, 220, 260, { fps: 6, t }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + t * .6, r = 120 + ((t * 120) % 260); g.fillStyle = '#ff3b2a'; g.beginPath(); g.arc(940 + Math.cos(a) * r, 220 + Math.sin(a) * r, 9, 0, 7); g.fill(); } const px = 940 + Math.cos(t) * 190, py = 540; spr('soul', px, py, 70, { fps: 9, t, mul: '#ff3b2a' }); g.strokeStyle = '#ff3b2a'; g.lineWidth = 6; g.beginPath(); g.arc(px, py, 46, -1.57, -1.57 + (t % 3) / 3 * 6.283); g.stroke(); txt('Close', 80, 150, 130, { al: 'left', out: '#000', a: -.04 }); txt('Shave', 110, 262, 130, { al: 'left', c: '#ff3b2a', out: '#000', a: -.04 }); },
  // demo: looks a little ahead and picks the move that keeps bullets close but not touching
  bot(dt) {
    const sm = SK >= 1 || R() < SK; if (meter >= 1 && (sm || R() < .02)) { burst(); }
    let best = [0, 0, 0], bs = 1e9;
    for (let i = -1; i < 16; i++) { const slow = i >= 8, a = (i % 8) * .785, ox = i < 0 ? 0 : Math.cos(a), oy = i < 0 ? 0 : Math.sin(a), sp = slow ? 150 : 320; let s = 0, close = 0;
      for (let k = 1; k <= 7; k++) { const t = k * .06, x = K.clamp(P.x + ox * sp * t, c[0] + 12, c[0] + c[2] - 12), y = K.clamp(P.y + oy * sp * t, c[1] + 160, c[1] + c[3] - 12);
        for (const b of bl) { if (b.home && K.t < (b.seen || 0)) continue; const d = Math.hypot(b.x + b.vx * t - x, b.y + b.vy * t - y) - b.r; if (d < HIT + 7) s += 400 / k; else if (d < NEAR && !b.gr) close += 1; }
        if (E.beam && E.beam.t < .9) { const bb = E.beam, ang = bb.a + (bb.t < .6 ? bb.sweep * t : 0), dd = Math.abs(Math.sin(K.angd(ang, Math.atan2(y - E.y, x - E.x)))) * Math.hypot(x - E.x, y - E.y); if (dd < 30) s += 300 / k; } }
      s -= Math.min(close, 6) * 4 * (sm ? 1 : 0); s += Math.hypot(P.x + ox * 60 - 640, P.y + oy * 60 - 520) * .02; if (s < bs) { bs = s; best = [ox, oy, slow]; } }
    K.botmv = sm ? { x: best[0], y: best[1] } : { x: Math.sin(K.t * 1.3), y: Math.cos(K.t * .9) * .5 }; P.creep = sm && best[2];
  }
});
})();

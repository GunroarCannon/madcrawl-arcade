// Pocket Money: a Joycoin table game. Flick your coins into theirs and knock them off the desk.
// Five bosses, each one better at it. They work out their shots by trying them first.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const T = [250, 130, 780, 470], CR = 30, FR = 560, MAXV = 1300;
const FOES = [   // tries: how many shots it imagines first. wob: how badly it aims. desk: size, posts: things that will not move
  { n: 'The Dog', s: 'j_dog_ceo', tries: 8, wob: .35, say: 'Woof. Flick one.', desk: [780, 470], posts: [] },
  { n: 'The Chicken', s: 'j_chicken_ceo', tries: 24, wob: .2, say: 'Mind the paperweights.', desk: [780, 470], posts: [[390, 130, 34], [390, 340, 34]] },
  { n: 'The Accountant', s: 'j_dog_ceo', tries: 50, wob: .1, say: 'We had to get a smaller desk.', desk: [600, 400], posts: [] },
  { n: 'The Partner', s: 'j_chicken_ceo', tries: 90, wob: .07, say: 'I polished it this morning.', desk: [780, 470], posts: [[260, 235, 30], [520, 235, 30]], slick: .55 },
  { n: 'The Big Chicken', s: 'j_chicken_ceo', tries: 170, wob: .04, say: 'I have done this before.', desk: [700, 440], posts: [[350, 220, 46]], extra: 1 }
];
const UP = {
  heavy: { n: 'Heavy coins', d: 'Yours hit harder and get pushed about less.', s: 'it_dumbells' }, grip: { n: 'Chewing gum', d: 'Your coins stop much sooner when they get hit.', s: 'it_boot' }, five: { n: 'Spare change', d: 'You start every desk with one more coin.', s: 'c_gold', max: 2 },
  rail: { n: 'Rubber edge', d: 'The first coin you lose on each desk bounces back on.', s: 'bouncy_ball' }, look: { n: 'Long look', d: 'The line shows where the coin you hit will go.', s: 'o_eye_1' }, heart: { n: 'Another try', d: 'One more heart.', s: 'j_heart', max: 2, now() { hearts++; } }
}, mass = c => c.me && K.has('heavy') ? 1.7 : 1, fr = c => FR * (FOES[foe].slick || 1) * (c.me && !c.shot && K.has('grip') ? 1.8 : 1);
let posts = [], rail, hearts = 3, cs, turn, phase, pt, foe, aim, sel, msg, moving, bt, wins, shots, took, lostT;
function setup() {
  const F = FOES[foe], a = 4 + K.has('five'), b = 4 + (F.extra || 0) + (K.hard > 1 ? 1 : 0); [T[2], T[3]] = F.desk; T[0] = 640 - T[2] / 2; T[1] = 365 - T[3] / 2; posts = F.posts.map(p => ({ x: T[0] + p[0], y: T[1] + p[1], r: p[2] })); rail = K.has('rail'); cs = [];
  for (const [me, n] of [[1, a], [0, b]]) for (let i = 0; i < n; i++) cs.push({ me, x: me ? T[0] + 90 : T[0] + T[2] - 90, y: T[1] + T[3] * (i + .7) / (n + .4), vx: 0, vy: 0 });
  turn = 1; phase = 'aim'; pt = 0; sel = null; aim = null; msg = { s: FOES[foe].say, t: 0 }; }
const on = c => c.x > T[0] && c.x < T[0] + T[2] && c.y > T[1] && c.y < T[1] + T[3];
function physics(list, dt, fx) {   // one step. returns true while anything moves
  let any = false;
  for (const c of list) { if (c.off) continue; const s = Math.hypot(c.vx, c.vy); if (s > 0) { const n = Math.max(0, s - fr(c) * dt); c.vx *= n / s; c.vy *= n / s; c.x += c.vx * dt; c.y += c.vy * dt; if (n > 0) any = true; } for (const p of posts) { const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy) || 1, o = CR + p.r - d; if (o > 0) { const nx = dx / d, ny = dy / d, v = c.vx * nx + c.vy * ny; c.x += nx * o; c.y += ny * o; if (v < 0) { c.vx -= nx * v * 1.85; c.vy -= ny * v * 1.85; if (fx && v < -120) K.snd('clang', .4); } } }
    if (!on(c) && fx && c.me && rail) { rail = 0; c.x = K.clamp(c.x, T[0] + 8, T[0] + T[2] - 8); c.y = K.clamp(c.y, T[1] + 8, T[1] + T[3] - 8); const a = Math.atan2(T[1] + T[3] / 2 - c.y, 640 - c.x); c.vx = Math.cos(a) * 260; c.vy = Math.sin(a) * 260; K.snd('boing', .8); K.pop('bounced back', c.x, c.y - 40, '#9dff5a', 30); }
    if (!on(c)) { c.off = 1; c.fall = 0; if (fx) fx('off', c); } }
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; if (a.off || b.off) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= CR * 2 || d === 0) continue;
    const nx = dx / d, ny = dy / d, o = (CR * 2 - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv <= 0) continue; const ma = mass(a), mb = mass(b), k = rv * 1.95 / (1 / ma + 1 / mb); a.vx -= k * nx / ma; a.vy -= k * ny / ma; b.vx += k * nx / mb; b.vy += k * ny / mb; if (fx) fx('hit', a, b, rv); }
  return any;
}
function shoot(c, a, p) { c.vx = Math.cos(a) * p * MAXV; c.vy = Math.sin(a) * p * MAXV; for (const q of cs) q.shot = q === c; phase = 'roll'; pt = 0; shots++; K.snd('swish', .8); took = { me: c.me }; }
function score(list, side) { let s = 0; for (const c of list) { const edge = Math.min(c.x - T[0], T[0] + T[2] - c.x, c.y - T[1], T[1] + T[3] - c.y); if (c.off) s += c.me === side ? -14 : 10; else s += (c.me === side ? 1 : -1) * Math.min(edge, 120) * .02; } return s; }
function think(side, tries, wob) {   // try shots on a copy of the desk and keep the best
  const mine = cs.filter(c => !c.off && c.me === side), theirs = cs.filter(c => !c.off && c.me !== side); let best = null, bs = -1e9;
  for (let i = 0; i < tries; i++) {
    const c = pick(mine), t = R() < .8 && theirs.length ? pick(theirs) : null, a = t ? Math.atan2(t.y - c.y, t.x - c.x) + R(-.25, .25) : R(6.283), p = R(.35, 1);
    const copy = cs.filter(q => !q.off).map(q => ({ ...q })), me = copy[cs.filter(q => !q.off).indexOf(c)]; for (const q of copy) q.shot = q === me; me.vx = Math.cos(a) * p * MAXV; me.vy = Math.sin(a) * p * MAXV;
    for (let k = 0; k < 360 && physics(copy, 1 / 60); k++); const s = score(copy, side); if (s > bs) { bs = s; best = { c, a, p }; }
  }
  if (best) best.a += R(-wob, wob); return best;
}
function fx(t, a, b, rv) { if (t === 'hit') { if (rv > 120) { K.snd('quarter', Math.min(1, rv / 900), 1.2 - Math.min(.5, rv / 2000)); K.burst((a.x + b.x) / 2, (a.y + b.y) / 2, 4, '#ffd23c', { v: rv * .3 }); } if (rv > 600) K.shake(.15); } else { K.snd(a.me ? 'no' : 'coins', .6); K.pop(a.me ? 'lost one' : 'off the desk', a.x, a.y - 40, a.me ? '#ff5a4a' : '#ffd23c', 30); if (!a.me) K.score += 150 * (foe + 1); } }
K.game({
  id: 'flick', up: UP, turns: true, tag: 'Knock their money off the desk.', name: 'Pocket Money', font: 'Nick', hot: '#ffd23c', music: 'm_change',
  sprites: ['c_gold', 'c_silver', 'f_lady_1', 'f_face_6', 'j_dog_ceo', 'j_chicken_ceo', 'j_chicken_ceo_hurt', 'j_cities', 'j_heart', 'i_big_rock'],
  how: [['click and drag', 'back from one of your gold coins, then let go'], ['knock', 'their silver coins off the desk'], ['your own', 'fall off too. Careful near the edge'], ['beat', 'five bosses, each with a worse desk. You get three goes']],
  start() { foe = 0; wins = 0; hearts = 3; bt = 0; shots = 0; setup(); K.stats = () => ({ foe: foe + 1, mine: cs.filter(c => c.me && !c.off).length, theirs: cs.filter(c => !c.me && !c.off).length, shots }); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt; for (const c of cs) if (c.off) c.fall = (c.fall || 0) + dt;
    if (phase === 'roll') { let any = false; for (let i = 0; i < 2; i++) any = physics(cs, dt / 2, fx) || any; if (!any && pt > .3) {
      const m = cs.filter(c => c.me && !c.off).length, t = cs.filter(c => !c.me && !c.off).length;
      if (!t || !m) { phase = !t ? 'won' : 'lost'; pt = 0; K.snd(!t ? 'yeah' : 'trombone', .8); return; }
      turn = 1 - turn; phase = turn ? 'aim' : 'think'; pt = 0; } return; }
    if (phase === 'won' && pt > 1.6) { foe++; wins++; K.score += 1000 * foe + cs.filter(c => c.me && !c.off).length * 300; if (foe >= FOES.length) return K.over({ win: true, title: 'Pocket money', line: 'All five bosses are broke, and their coins are in your pocket.' }); K.offer('Next desk. Take one thing', setup); return; }
    if (phase === 'lost' && pt > 1.6 && hearts > 1) { hearts--; setup(); msg = { s: 'Again. ' + hearts + (hearts > 1 ? ' tries' : ' try') + ' left', t: 0 }; return; }
    if (phase === 'lost' && pt > 1.6) return K.over({ title: 'Cleaned out', line: FOES[foe].n + ' took every coin on the desk.', tip: 'a soft flick that stays on the desk is better than a hard one that follows theirs off the edge.' });
    if (phase === 'think' && pt > .8) { const F = FOES[foe], s = think(0, F.tries * (1 + K.hard * .5) | 0, F.wob * (1 - K.hard * .2)); if (s) shoot(s.c, s.a, s.p); else { turn = 1; phase = 'aim'; } return; }
    if (phase === 'aim' && !K.BOT) {
      if (K.m.hit) { const c = cs.find(c => c.me && !c.off && Math.hypot(c.x - K.m.x, c.y - K.m.y) < CR + 10); if (c) sel = c; }
      if (sel && K.m.down) { const dx = sel.x - K.m.x, dy = sel.y - K.m.y; aim = { a: Math.atan2(dy, dx), p: K.clamp(Math.hypot(dx, dy) / 220, 0, 1) }; }
      if (sel && K.m.up) { if (aim && aim.p > .06) shoot(sel, aim.a, aim.p); sel = null; aim = null; }
      // keyboard: 1 to 4 picks a coin, arrows turn and push, space shoots
      for (let i = 0; i < 4; i++) if (K.hit('' + (i + 1))) { const m = cs.filter(c => c.me && !c.off); if (m[i]) { sel = m[i]; aim = aim || { a: 0, p: .5 }; } }
      if (sel && !K.m.down) { if (!aim) aim = { a: 0, p: .5 }; if (K.key('left')) aim.a -= dt * 1.6; if (K.key('right')) aim.a += dt * 1.6; if (K.key('up')) aim.p = Math.min(1, aim.p + dt * .8); if (K.key('down')) aim.p = Math.max(.05, aim.p - dt * .8); if (K.hit('act')) { shoot(sel, aim.a, aim.p); sel = null; aim = null; } }
    }
  },
  draw() {
    spr('j_cities', 640, 470, 1000, { al: .35 }); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, W, H);
    const F = FOES[Math.min(foe, 4)]; spr(phase === 'won' && F.s === 'j_chicken_ceo' ? 'j_chicken_ceo_hurt' : F.s, 1150, 330, 240 + (foe === 4 ? 50 : 0), { fx: true, a: phase === 'think' ? Math.sin(K.rt * 5) * .04 : 0 });
    g.fillStyle = '#3b2412'; g.fillRect(T[0] - 14, T[1] - 14, T[2] + 28, T[3] + 28); g.fillStyle = '#1d4a2a'; g.fillRect(...T); K.box(T[0], T[1], T[2], T[3], { c: '#ffd23c', w: 5, seed: 4 }); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 30; g.beginPath(); g.moveTo(T[0] + i * T[2] / 7, T[1]); g.lineTo(T[0] + i * T[2] / 7 + 100, T[1] + T[3]); g.stroke(); } for (const p of posts) { g.globalAlpha = .4; g.fillStyle = '#000'; g.beginPath(); g.ellipse(p.x + 6, p.y + 9, p.r, p.r * .9, 0, 0, 7); g.fill(); g.globalAlpha = 1; spr('i_big_rock', p.x, p.y, p.r * 2.25); }
    if (aim && sel) { const ex = sel.x + Math.cos(aim.a) * aim.p * 260, ey = sel.y + Math.sin(aim.a) * aim.p * 260; K.line([[sel.x, sel.y], [ex, ey]], { c: '#ffd23c', w: 6, j: 1 }); K.circ(ex, ey, 10, { fill: '#ffd23c', c: '#000', w: 2, still: true }); g.setLineDash([8, 10]); g.strokeStyle = 'rgba(255,210,60,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ex, ey); g.lineTo(sel.x + Math.cos(aim.a) * 520, sel.y + Math.sin(aim.a) * 520); g.stroke(); g.setLineDash([]); if (K.has('look')) { const cx = Math.cos(aim.a), sy = Math.sin(aim.a); let hit = null, hd = 1e9; for (const c of cs) { if (c === sel || c.off) continue; const dx = c.x - sel.x, dy = c.y - sel.y, al = dx * cx + dy * sy, off = Math.abs(dy * cx - dx * sy); if (al > 0 && off < CR * 2 && al < hd) { hd = al - Math.sqrt(CR * CR * 4 - off * off); hit = c; } } if (hit) { const a = Math.atan2(hit.y - sel.y - sy * hd, hit.x - sel.x - cx * hd); K.line([[hit.x, hit.y], [hit.x + Math.cos(a) * 150, hit.y + Math.sin(a) * 150]], { c: '#fff', w: 4, j: 1 }); } } }
    for (const c of cs) { if (c.off && c.fall > .6) continue; const s = c.off ? Math.max(.1, 1 - c.fall * 1.5) : 1; g.globalAlpha = .4; g.fillStyle = '#000'; g.beginPath(); g.ellipse(c.x + 5, c.y + 7, CR * s, CR * s * .9, 0, 0, 7); g.fill(); g.globalAlpha = c.off ? s : 1; spr(c.me ? 'c_gold' : 'c_silver', c.x, c.y, CR * 2 * s); spr(c.me ? 'f_lady_1' : 'f_face_6', c.x, c.y, CR * 2 * s); g.globalAlpha = 1; if (c === sel) K.circ(c.x, c.y, CR + 8, { c: '#ffd23c', w: 4 }); }
    K.drawFx();
    txt(F.n, 1150, 130, 34, { c: '#ffd23c', out: '#000' }); txt('boss ' + (Math.min(foe, 4) + 1) + ' of 5', 1150, 170, 20, { body: true });
    for (let i = 0; i < hearts; i++) spr('j_heart', 60 + i * 40, 100, 34); const m = cs.filter(c => c.me && !c.off).length, t = cs.filter(c => !c.me && !c.off).length; for (let i = 0; i < Math.max(4, m); i++) spr('c_gold', 60 + i * 44, 50, 36, { al: i < m ? 1 : .15 }); for (let i = 0; i < Math.max(4, t); i++) spr('c_silver', 1220 - i * 44, 640, 36, { al: i < t ? 1 : .15 });
    txt(phase === 'aim' ? 'your flick' : phase === 'think' ? F.n + ' is thinking' : phase === 'won' ? 'cleaned them out' : phase === 'lost' ? 'cleaned out' : '', 640, 80, 34, { c: phase === 'aim' ? '#ffd23c' : '#fff', out: '#000' });
    if (msg && msg.t < 3) txt(msg.s, 640, 650, 26, { out: '#000', alpha: Math.min(1, 3 - msg.t) });
  },
  title(t) { spr('j_cities', 640, 470, 1000, { al: .4 }); g.fillStyle = '#1d4a2a'; g.fillRect(620, 300, 560, 300); K.box(620, 300, 560, 300, { c: '#ffd23c', w: 5 }); const u = (t * .7) % 1; spr('c_gold', 700 + u * 300, 450, 70); spr('f_lady_1', 700 + u * 300, 450, 70); spr('c_silver', u < .43 ? 1030 : 1030 + (u - .43) * 700, u < .43 ? 450 : 450 - (u - .43) * 200, 70); spr('j_chicken_ceo', 1100, 280, 220, { fx: true }); txt('Pocket', 80, 150, 130, { al: 'left', out: '#000', a: -.04 }); txt('Money', 110, 262, 130, { al: 'left', c: '#ffd23c', out: '#000', a: -.04 }); },
  bot(dt) { if (phase !== 'aim' || pt < (K.TEST ? .1 : .8)) return; const s = SK >= 1 ? think(1, 160, .03) : R() < SK ? think(1, 40, .12) : (() => { const m = cs.filter(c => c.me && !c.off); return { c: pick(m), a: R(6.283), p: R(.3, 1) }; })(); if (s) shoot(s.c, s.a, s.p); }
});
})();

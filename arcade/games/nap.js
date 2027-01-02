// Let It Sleep: a Madcrawl stealth game. The Bone King sleeps on his gold. Take enough of it and leave.
// Walking is loud, tiptoeing is quiet, his snores cover you. Skeleton guards look where they face and go to what they hear.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const KX = 640, KY = 150, DOOR = { x: 640, y: 690 }, WALK = 215, TIP = 95;
const NIGHTS = [
  { need: 6, gold: 13, rocks: 7, guards: 0, say: 'He sleeps like the dead. Mostly.' },
  { need: 8, gold: 15, rocks: 8, guards: 1, say: 'Someone hired a night watch' },
  { need: 10, gold: 17, rocks: 9, guards: 2, say: 'They talk to each other now' },
  { need: 12, gold: 19, rocks: 10, guards: 3, say: 'The last night. Everything he owns' }
];
const UP = {
  socks: { n: 'Wool socks', d: 'Your walking is a third quieter.', s: 'it_boot', max: 2 }, cloak: { n: 'Dark cloak', d: 'Guards see a quarter less far.', s: 'a_cloak', max: 2 }, snore: { n: 'Blocked nose', d: 'His snores last much longer.', s: 'skeleton_head' },
  milk: { n: 'Warm milk', d: 'He settles back down twice as fast.', s: 'i_milk' }, sack: { n: 'Big sack', d: 'Big piles are worth one more.', s: 'i_gold' }, heart: { n: 'Spare hearts', d: 'All your hearts back, and one more.', s: 'j_heart', now() { top++; hearts = top; } },
  light: { n: 'Quick toes', d: 'You tiptoe much faster.', s: 'w_feather' }
};
let top, wakes = 0, tally = {}, P, night, rocks, gold, guards, wake, state, st, snore, bag, hearts, msg, banked, caughtT, sweep, noise, rings, bt, stepT;
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function blocked(a, b) {   // is a rock between a and b
  for (const r of rocks) { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, t = K.clamp(((r.x - a.x) * dx + (r.y - a.y) * dy) / L, 0, 1), x = a.x + dx * t - r.x, y = a.y + dy * t - r.y; if (x * x + y * y < r.r * r.r * .8) return true; }
  return false;
}
function free(x, y, rad) { if (x < 60 || x > W - 60 || y < 60 || y > H - 40) return false; if (Math.hypot(x - KX, y - KY) < 130 + rad) return false; return rocks.every(r => Math.hypot(x - r.x, y - r.y) > r.r + rad); }
function build() {
  const n = NIGHTS[night]; rocks = []; gold = []; guards = []; noise = []; rings = [];
  for (let i = 0; i < 300 && rocks.length < n.rocks; i++) { const r = R(34, 58), x = R(110, W - 110), y = R(230, 600); if (free(x, y, r + 50) && Math.hypot(x - DOOR.x, y - DOOR.y) > 150) rocks.push({ x, y, r, a: R(6) }); }
  for (let i = 0; i < 900 && gold.length < n.gold; i++) { const x = R(80, W - 80), y = R(120, 640), k = Math.hypot(x - KX, y - KY); if (free(x, y, 30) && gold.every(q => d2(q, { x, y }) > 70) && Math.hypot(x - DOOR.x, y - DOOR.y) > 120) gold.push({ x, y, v: k < 300 ? 2 : 1, ph: R(6) }); }
  for (let i = 0; i < n.guards; i++) {
    const pts = []; for (let j = 0; j < 400 && pts.length < 4; j++) { const x = R(120, W - 120), y = R(220, 600); if (free(x, y, 40) && (!pts.length || !blocked(pts[pts.length - 1], { x, y }))) pts.push({ x, y }); }
    if (pts.length < 2) continue; guards.push({ x: pts[0].x, y: pts[0].y, pts, i: 1, a: 0, mode: 'walk', sus: 0, t: 0, goal: null, ph: R(6) });
  }
  P = { x: DOOR.x, y: DOOR.y - 50, vx: 0, vy: 0, inv: 1, fx: false, tip: false, step: 0 };
  wake = 0; wakes = 0; state = 'sleep'; st = 0; snore = R(3); bag = 0; sweep = null; msg = { s: n.say, t: 0 };
}
function hear(x, y, loud, who) {   // a sound at x,y. The King hears everything, guards hear what is near
  const k = K.clamp(1.7 - Math.hypot(x - KX, y - KY) / 520, .3, 1.7), masked = snoring() ? .25 : 1;
  if (state === 'sleep') wake = Math.min(100, wake + loud * k * masked);
  for (const q of guards) if (q.mode !== 'chase' && Math.hypot(q.x - x, q.y - y) < 60 + loud * 14) { q.goal = { x, y }; q.mode = 'look'; q.t = 4; }
  if (loud > 3) rings.push({ x, y, r: 10 + loud * 6, t: 0 });
}
const sight = q => (q.mode === 'chase' ? 360 : 250) * (1 - K.has('cloak') * .22);
const snoring = () => state === 'sleep' && (K.t + snore) % 4.2 < 1.6 + K.has('snore') * .8;
function caught(by, why) {
  if (P.inv > 0 || state === 'gone') return; hearts--; tally[why] = (tally[why] || 0) + 1; P.inv = 2.2; caughtT = .5; K.shake(.7); K.stop(.1); K.snd('pain', .9); K.snd('bones', .7);
  const lost = Math.min(bag, 2 + night); bag -= lost; for (let i = 0; i < lost; i++) { let x, y, k = 0; do { x = P.x + R(-140, 140); y = P.y + R(-140, 140); } while (!free(x, y, 24) && k++ < 40); if (k < 40) gold.push({ x, y, v: 1, ph: R(6), spill: 1 }); }
  K.pop(lost ? '-' + lost + ' gold' : 'ow', P.x, P.y - 60, '#ff5a4a', 36); K.burst(P.x, P.y, 14, ['#ffd23c', '#fff'], { v: 380 });
  if (by && by.x !== undefined) { const a = Math.atan2(P.y - by.y, P.x - by.x); P.vx = Math.cos(a) * 700; P.vy = Math.sin(a) * 700; }
  hear(P.x, P.y, 14); if (hearts <= 0) { state = 'gone'; st = 0; K.snd('l_scream3', .8); }
}
function seesP(o, range, fov, a) { const d = d2(o, P); if (d > range) return false; let da = Math.abs(K.angd(a, Math.atan2(P.y - o.y, P.x - o.x))); if (da > fov / 2 && d > 40) return false; return !blocked(o, P); }
function moveP(dt, v) {
  const tip = v.tip, sp = tip ? TIP * (1 + K.has('light') * .45) : WALK; P.tip = tip; P.vx = K.ease(P.vx, v.x * sp, 14, dt); P.vy = K.ease(P.vy, v.y * sp, 14, dt);
  let nx = P.x + P.vx * dt, ny = P.y + P.vy * dt; for (const r of rocks) { const d = Math.hypot(nx - r.x, ny - r.y); if (d < r.r + 20) { const a = Math.atan2(ny - r.y, nx - r.x); nx = r.x + Math.cos(a) * (r.r + 20); ny = r.y + Math.sin(a) * (r.r + 20); } }
  if (Math.hypot(nx - KX, ny - KY) < 110) { const a = Math.atan2(ny - KY, nx - KX); nx = KX + Math.cos(a) * 110; ny = KY + Math.sin(a) * 110; }
  P.x = K.clamp(nx, 40, W - 40); P.y = K.clamp(ny, 60, H - 20); const s = Math.hypot(P.vx, P.vy); if (Math.abs(P.vx) > 20) P.fx = P.vx < 0;
  P.step += s * dt; if (P.step > 70) { P.step = 0; if (!tip && s > 150) { hear(P.x, P.y, 7 * (1 - K.has('socks') * .33)); K.snd('step', .35); } }
}
K.game({
  id: 'nap', up: UP, tag: 'Everything he owns is under him. Some of it is not.', name: 'Let It Sleep', font: 'Chunky', hot: '#ffd23c', music: 'm_mad',
  sprites: ['skeleton_boss_awake', 'skeleton', 'dude', 'i_gold', 'i_big_rock', 'door', 't_floor', 't_brick_dark', 'i_bone', 'skeleton_head', 'j_heart', 'sp_fire', 'campfire'],
  how: [['arrows', 'walk. Walking is loud'], ['hold space', 'to tiptoe. Nobody hears that'], ['his snores', 'cover your footsteps. Walk while he snores'], ['the door', 'when your bag holds enough']],
  touchAct: 'tiptoe', stick: true,
  start() { K.botv = null; night = 0; hearts = 3; top = 3; banked = 0; caughtT = 0; bt = 0; build(); tally = {}; K.stats = () => Object.assign({ night: night + 1, bag, banked, hearts }, tally); },
  update(dt) {
    st += dt; P.inv -= dt; caughtT -= dt; msg.t += dt; for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < .6);
    if (state === 'gone') { if (st > 1.6) K.over({ title: 'Bones', line: 'He added you to the pile on night ' + (night + 1) + '. You had ' + (banked + bag) + ' gold.', tip: 'tiptoe past the guards and only walk when the Zzz is big. Rocks block his look.' }); return; }
    const v = K.botv || K.mv(); v.tip = K.botv ? K.botv.tip : (K.key('act') || K.m.down && K.touch); moveP(dt, v);
    // pick up gold
    for (const q of gold) if (!q.got && d2(q, P) < 38) { q.got = 1; if (q.v > 1) q.v += K.has('sack'); bag += q.v; K.score += q.v * 40; K.snd('coins', .5); K.pop('+' + q.v, q.x, q.y - 30, '#ffd23c', 30); K.burst(q.x, q.y, 6, '#ffd23c'); if (!P.tip) hear(q.x, q.y, 10 + q.v * 2); else hear(q.x, q.y, 2 * q.v); }
    gold = gold.filter(q => !q.got);
    // out the door
    const n = NIGHTS[night]; if (bag >= n.need && d2(P, DOOR) < 60) {
      banked += bag; K.score += 150 + hearts * 50 + Math.round((100 - wake)) * 3; K.snd('descend'); night++;
      if (night >= NIGHTS.length) { K.score += hearts * 300; return K.over({ win: true, title: 'Rich and alive', line: 'Four nights, ' + banked + ' gold, and he still thinks he is rich.' }); }
      hearts = Math.min(top, hearts + 1); return K.offer('Night ' + (night + 1) + '. Take one thing', build);
    }
    // the King
    if (state === 'sleep') { if (wake < 99.5) wake = Math.max(0, wake - dt * 3 * (1 + K.has('milk'))); if (wake >= 99.5) { state = 'rise'; st = 0; K.snd('l_deep_growl', 1); K.shake(.5); msg = { s: 'He is getting up. Get behind a rock', t: 0 }; } }
    else if (state === 'rise') { if (st > 1.3) { state = 'look'; st = 0; const from = P.x < KX ? -1 : 1; wakes++; sweep = { a0: Math.PI / 2 - from * 1.3, a1: Math.PI / 2 + from * 1.3, dur: 2.4 - night * .15, back: wakes > 1 || night > 1 }; K.snd('l_mon8', .9); } }
    else if (state === 'look') { const u = st / sweep.dur; sweep.a = K.lerp(sweep.a0, sweep.a1, u); if (sweep.back) sweep.a = K.lerp(sweep.a0, sweep.a1, u < .5 ? u * 2 : 2 - u * 2); if (!sweep.hit && seesP({ x: KX, y: KY + 40 }, 900, .44, sweep.a)) { sweep.hit = 1; caught({ x: KX, y: KY }, 'king'); for (const q of guards) { q.goal = { x: P.x, y: P.y }; q.mode = 'look'; q.t = 5; } } if (u >= 1) { state = 'sit'; st = 0; } }
    if (state === 'look' && sweep.back && st > sweep.dur * .5 && !sweep.turned) { sweep.turned = 1; sweep.hit = 0; }
    else if (state === 'sit') { if (st > 1) { state = 'sleep'; wake = Math.min(80, 25 + wakes * 18); snore = -K.t; msg = { s: wakes > 1 ? 'He sleeps lighter every time' : 'Back to sleep. Lighter this time', t: 0 }; } }
    // guards
    for (const q of guards) {
      q.t -= dt; const go = (p, sp) => { const a = Math.atan2(p.y - q.y, p.x - q.x); q.a = K.ease(q.a, q.a + K.angd(q.a, a), 6, dt); let nx = q.x + Math.cos(a) * sp * dt, ny = q.y + Math.sin(a) * sp * dt; for (const r of rocks) { const d = Math.hypot(nx - r.x, ny - r.y); if (d < r.r + 24) { const b = Math.atan2(ny - r.y, nx - r.x) + .5; nx = r.x + Math.cos(b) * (r.r + 25); ny = r.y + Math.sin(b) * (r.r + 25); } } q.x = nx; q.y = ny; return Math.hypot(p.x - q.x, p.y - q.y) < 12; };
      const see = seesP(q, sight(q), q.mode === 'chase' ? 2.2 : 1.2, q.a);
      if (see) { q.sus = Math.min(1, q.sus + dt * (d2(q, P) < 140 ? 2.6 : 1.3)); q.last = { x: P.x, y: P.y }; } else q.sus = Math.max(0, q.sus - dt * .4);
      if (q.sus >= 1 && q.mode !== 'chase') { q.mode = 'chase'; K.snd('l_hey', .8); K.pop('!', q.x, q.y - 80, '#ff5a4a', 48); for (const o of guards) if (o !== q && d2(o, q) < 420) { o.goal = { x: P.x, y: P.y }; o.mode = 'look'; o.t = 5; } }
      if (q.mode === 'chase') { hear(q.x, q.y, 1.6 * dt * 60 / 10); if (go(see ? P : q.last, 205 + night * 12)) { q.mode = 'look'; q.goal = q.last; q.t = 3; } if (!see && q.sus <= .2) { q.mode = 'look'; q.goal = q.last; q.t = 3.5; } if (d2(q, P) < 40) { caught(q, 'guard'); q.mode = 'walk'; q.sus = 0; } }
      else if (q.mode === 'look') { if (q.goal && !go(q.goal, 120)) { } else { q.a += dt * 2.4; } if (q.t <= 0) { q.mode = 'walk'; q.goal = null; } }
      else { if (go(q.pts[q.i], 80)) q.i = (q.i + 1) % q.pts.length; }
    }
  },
  draw() {
    for (let y = 0; y < H; y += 80) for (let x = 0; x < W; x += 80) spr('t_floor', x + 40, y + 40, 81, { al: .22 });
    for (let x = 0; x < W + 80; x += 80) spr('t_brick_dark', x, 20, 81, { al: .7 });
    spr('door', DOOR.x, DOOR.y + 10, 90, { al: bag >= NIGHTS[Math.min(night, 3)].need ? .8 + .2 * Math.sin(K.rt * 6) : .45 });
    for (const r of rings) { g.globalAlpha = 1 - r.t / .6; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(r.x, r.y, r.r * (.4 + r.t * 1.6), 0, 7); g.stroke(); g.globalAlpha = 1; }
    // the look
    if (state === 'look') { g.save(); g.globalAlpha = .28 + .1 * Math.sin(K.rt * 20); g.fillStyle = '#ff3a2a'; g.beginPath(); g.moveTo(KX, KY + 40); g.arc(KX, KY + 40, 900, sweep.a - .22, sweep.a + .22); g.fill(); g.restore(); for (const r of rocks) { const a = Math.atan2(r.y - KY - 40, r.x - KX), d = Math.hypot(r.x - KX, r.y - KY - 40); if (Math.abs(K.angd(a, sweep.a)) < .45) { g.save(); g.globalAlpha = .6; g.fillStyle = '#000'; const w = Math.asin(Math.min(1, r.r / d)); g.beginPath(); g.moveTo(r.x + Math.cos(a - Math.PI / 2) * r.r, r.y + Math.sin(a - Math.PI / 2) * r.r); g.arc(KX, KY + 40, 900, a - w, a + w); g.lineTo(r.x + Math.cos(a + Math.PI / 2) * r.r, r.y + Math.sin(a + Math.PI / 2) * r.r); g.fill(); g.restore(); } } }
    // guard cones
    for (const q of guards) { g.save(); g.globalAlpha = q.mode === 'chase' ? .26 : .13 + q.sus * .2; g.fillStyle = q.mode === 'chase' ? '#ff3a2a' : '#ffe9a8'; g.beginPath(); g.moveTo(q.x, q.y); const r = sight(q), f = (q.mode === 'chase' ? 2.2 : 1.2) / 2; g.arc(q.x, q.y, r, q.a - f, q.a + f); g.fill(); g.restore(); }
    const S = [];
    for (const r of rocks) S.push([r.y + r.r * .5, () => spr('i_big_rock', r.x, r.y, r.r * 2.2, { a: Math.sin(r.a) * .3 })]);
    for (const q of gold) S.push([q.y, () => spr('i_gold', q.x, q.y + Math.sin(K.rt * 3 + q.ph) * 3, 28 + q.v * 10)]);
    for (const q of guards) S.push([q.y, () => { spr('skeleton', q.x, q.y + 30, 96, { ay: 1, fx: Math.cos(q.a) < 0, fps: q.mode === 'chase' ? 12 : 6 }); if (q.sus > 0 && q.mode !== 'chase') { txt('?', q.x + 24, q.y - 80, 30 + q.sus * 20, { c: '#ffd23c', out: '#000', alpha: .4 + q.sus * .6 }); } if (q.mode === 'chase') txt('!', q.x + 22, q.y - 82, 44, { c: '#ff5a4a', out: '#000' }); }]);
    S.push([P.y, () => { if (P.inv > 0 && Math.floor(K.rt * 14) % 2) return; const mov = Math.hypot(P.vx, P.vy) > 30; g.globalAlpha = .45; g.fillStyle = '#000'; g.beginPath(); g.ellipse(P.x, P.y + 28, 22, 7, 0, 0, 7); g.fill(); g.globalAlpha = 1; spr('dude', P.x, P.y + 30 - (mov && !P.tip ? Math.abs(Math.sin(K.rt * 16)) * 8 : 0), P.tip ? 70 : 78, { ay: 1, fx: P.fx, fps: mov ? (P.tip ? 5 : 11) : 0, sy: P.tip ? .9 : 1 }); if (bag) { spr('i_gold', P.x + (P.fx ? 18 : -18), P.y - 8, 24 + Math.min(20, bag * 2)); } }]);
    S.push([KY + 60, () => { const f = state === 'sleep' ? Math.min(5, Math.floor(wake / 20)) : state === 'rise' ? 5 + Math.min(7, Math.floor(st / 1.3 * 7)) : state === 'look' ? 12 : Math.max(0, 12 - Math.floor(st * 12)); spr('skeleton_boss_awake', KX, KY + 90, 250, { ay: 1, f, a: state === 'sleep' ? Math.sin(K.t * 1.5) * .015 : 0 }); }]);
    S.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());
    if (snoring()) { const u = ((K.t + snore) % 4.2) / (1.6 + K.has('snore') * .8); txt('Z z z', KX + 90 + u * 60, KY - 40 - u * 50, 36 + u * 20, { c: '#8fdcff', out: '#000', alpha: 1 - u * .5, a: -.2 }); }
    K.drawFx();
    // the darkness around you
    const L = g.createRadialGradient(P.x, P.y, 120, P.x, P.y, 760); L.addColorStop(0, 'rgba(0,0,0,0)'); L.addColorStop(1, 'rgba(0,0,0,.7)'); g.fillStyle = L; g.fillRect(0, 0, W, H);
    // wake meter
    const wk = state === 'sleep' ? wake / 100 : 1; K.box(440, 18, 400, 26, { c: '#fff', w: 3, fill: '#000', still: true }); g.fillStyle = wk > .75 ? '#ff5a4a' : wk > .45 ? '#ffb03a' : '#8fdcff'; g.fillRect(444, 22, 392 * wk, 18); txt(state === 'sleep' ? (snoring() ? 'snoring. Walk now' : 'sleeping') : 'AWAKE', 640, 31, 22, { c: '#fff', out: '#000', ow: 6 });
    txt('night ' + (night + 1), 90, 36, 34, { c: '#ffd23c', out: '#000', a: -.03 }); txt(bag + ' / ' + NIGHTS[Math.min(night, 3)].need + ' gold', 110, 76, 28, { out: '#000' }); for (let i = 0; i < top; i++) spr('j_heart', 1130 - (top - 3) * 44 + i * 44, 36, 38, { al: i < hearts ? 1 : .18, fps: 5 }); if (P.tip) txt('tiptoe', P.x, P.y + 50, 18, { body: true, c: '#8fdcff', out: '#000' });
    if (msg && msg.t < 3.2) txt(msg.s, 640, 660, 30, { out: '#000', ow: 9, alpha: Math.min(1, 3.2 - msg.t), max: 1100 });
    if (bag >= NIGHTS[Math.min(night, 3)].need && Math.floor(K.rt * 2) % 2) txt('enough. Back to the door', 640, 620, 26, { c: '#ffd23c', out: '#000' });
  },
  title(t) { for (let y = 0; y < H; y += 80) for (let x = 0; x < W; x += 80) spr('t_floor', x + 40, y + 40, 81, { al: .18 }); const f = Math.floor(Math.max(0, Math.sin(t * .7)) * 5); spr('skeleton_boss_awake', 900, 560, 520, { ay: 1, f }); for (let i = 0; i < 9; i++) spr('i_gold', 760 + K.hash(i) * 300, 560 + K.hash(i + 4) * 60, 50); txt('Z z z', 1060, 240 - (t * 30) % 60, 50, { c: '#8fdcff', out: '#000', alpha: 1 - f / 5 }); spr('dude', 620, 600, 110, { ay: 1, fps: 5, t, fx: true }); txt('Let It', 80, 150, 110, { al: 'left', out: '#000', a: -.04 }); txt('Sleep', 110, 262, 130, { al: 'left', c: '#ffd23c', out: '#000', a: -.04 }); },
  // demo thief. skill 0 walks straight at everything, 1 sneaks and hides.
  bot(dt) {
    const n = NIGHTS[night], smart = R() < SK || SK >= 1; let tgt, tip = false;
    if (bag >= n.need) tgt = DOOR; else { let bs = 1e9; for (const q of gold) { let s = d2(q, P) - q.v * 60; for (const o of guards) if (d2(o, q) < 160) s += 300; if (s < bs) { bs = s; tgt = q; } } }
    if (!tgt) tgt = DOOR;
    if (smart && (state === 'rise' || state === 'look')) { let best = null, bd = 1e9; for (const r of rocks) { const a = Math.atan2(r.y - KY, r.x - KX), x = r.x + Math.cos(a) * (r.r + 30), y = r.y + Math.sin(a) * (r.r + 30), d = Math.hypot(x - P.x, y - P.y); if (d < bd) { bd = d; best = { x, y }; } } if (best) tgt = best; }
    let a = Math.atan2(tgt.y - P.y, tgt.x - P.x);
    for (const r of rocks) { const d = Math.hypot(r.x - P.x, r.y - P.y); if (d < r.r + 60 && Math.abs(K.angd(a, Math.atan2(r.y - P.y, r.x - P.x))) < 1) a += K.angd(Math.atan2(r.y - P.y, r.x - P.x), a) > 0 ? .9 : -.9; }
    if (Math.hypot(KX - P.x, KY - P.y) < 170) a += .8;
    if (smart) for (const o of guards) { const d = d2(o, P), toMe = Math.atan2(P.y - o.y, P.x - o.x), inCone = d < 330 && Math.abs(K.angd(o.a, toMe)) < .95; if (o.mode === 'chase' || (inCone || d < 110) && !blocked(o, P) || o.sus > .3) { const side = toMe + (K.angd(o.a, toMe) > 0 ? .9 : -.9); a = o.mode === 'chase' ? toMe : side; } if (d < 300 && o.mode !== 'chase' && !inCone) tip = true; }
    if (smart && state === 'sleep' && !snoring() && (wake > 45 + 25 * SK || Math.hypot(KX - P.x, KY - P.y) < 330)) tip = true;
    if (guards.some(o => o.mode === 'chase')) tip = false;
    const near = d2(tgt, P) < 8; K.botv = { x: near ? 0 : Math.cos(a), y: near ? 0 : Math.sin(a), tip };
  }
});
})();

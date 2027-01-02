// Return to Sender: a Soul Prison game with no gun. Swing your sword at red bullets to send them back.
// Purple ones cannot be sent back, and the bosses learn to hide them between the red ones.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const c = [200, 110, 880, 560], REACH = 92, ARC = 1.05, ACT = .13;
const BOSS = [
  { k: 'toaster', n: 'The Toaster', hp: 16, h: 190, y: 190, c: '#ff8a1e', say: 'It only knows how to throw bread' },
  { k: 'teaprincess', n: 'The Tea Princess', hp: 22, h: 220, y: 200, c: '#ff6ad5', say: 'Tea, and something stronger' },
  { k: 'cuphead', n: 'The Mug', hp: 26, h: 210, y: 200, c: '#ffd23c', say: 'Hot, and it holds a grudge' },
  { k: 'mecha', n: 'The Machine', hp: 30, h: 220, y: 200, c: '#9dff5a', say: 'They built it to throw things' },
  { k: 'galgabody', n: 'Galga', hp: 36, h: 250, y: 210, c: '#4ff0ff', say: 'It remembers what you did' }
];
const UP = {
  arc: { n: 'Wide swing', d: 'Your swing covers a much wider arc.', s: 'swordHeld', max: 2 }, reach: { n: 'Long sword', d: 'You reach bullets from further off.', s: 'sword', max: 2 },
  eye: { n: 'Steady hand', d: 'Perfect hits are easier to time.', s: 'eye' }, quick: { n: 'Quick wrist', d: 'You can swing again a third sooner.', s: 'w_feather' },
  glove: { n: 'Purple glove', d: 'A perfect hit sends purple ones back too.', s: 'w_gloves_of_greed' }, heavy: { n: 'Heavy hand', d: 'Perfect hits do one more damage.', s: 'w_boxing_glove', max: 2 },
  heart: { n: 'Spare hearts', d: 'Two hearts back, and room for one more.', s: 'j_heart', max: 2, now() { top++; hearts = Math.min(top, hearts + 2); } }, twin: { n: 'Two for one', d: 'Every fourth bullet you send back brings a friend.', s: 'up_double' }
}, reach = () => REACH + K.has('reach') * 20, arc = () => ARC + K.has('arc') * .3;
let top, P, B, bl, stage, hearts, phase, pt, msg, perf, back, combo, whiffs, bt, said;
const inC = (x, y, m = 0) => x > c[0] + m && x < c[0] + c[2] - m && y > c[1] + m && y < c[1] + c[3] - m;
function shot(x, y, a, v, o = {}) { if (bl.length < 380) bl.push(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 11, bad: 1 }, o)); }
function lead(x, y, v) { const d = Math.hypot(P.x - x, P.y - y), t = d / v * (.4 + .6 * B.smart); return Math.atan2(P.y + P.vy * t - y, P.x + P.vx * t - x); }
function newBoss() { const d = BOSS[stage]; B = { ...d, x: 640, hp: d.hp, max: d.hp, t: 2.2, cnt: 0, hit: 0, dir: 1, smart: .5 + stage * .125, spam: 0, corner: 0, born: K.t }; bl = []; msg = { s: d.n + '. ' + d.say, t: 0 }; K.snd('thunder', .7); }
function attack() {   // pick the next thing to throw, a little meaner every time it is hurt
  const b = B, n = b.cnt++, hurt = 1 - b.hp / b.max, x = b.x, y = b.y + 40, lazy = b.spam > 2.5;   // a swinger who never stops gets more purple
  const pu = k => ({ purple: 1, c: '#b05bff', r: 12 });
  if (stage === 0) {
    const m = n % 4; if (m < 2) { const a = lead(x, y, 330); for (let i = -1; i <= 1; i++) setTimeout0((i + 1) * .09, () => shot(x, y, a + i * .16, 330)); return .9; }
    if (m === 2) { for (let i = 0; i < 11; i++) shot(x, y, Math.PI / 2 + (i - 5) * .19, 260, i % 3 === 1 && (hurt > .25 || lazy) || i % 2 && hurt > .6 ? pu() : {}); return 1.3; }
    const a = lead(x, y, 420); shot(x, y, a, 420, { r: 16 }); if (hurt > .5) shot(x, y, a + .5, 200, pu()); return .8;
  }
  if (stage === 1) {
    const m = n % 5; if (m < 2) { for (let i = 0; i < 14; i++) setTimeout0(i * .06, () => shot(x, y, K.t * 2.4 + i * .45, 210, i % (lazy ? 2 : 4) === 0 ? pu() : {})); return 1.5; }
    if (m === 2) { const a = lead(x, y, 160); for (let i = 0; i < 3; i++) shot(x, y, a + (i - 1) * .3, 150, { accel: 420, c: '#ff3b2a' }); return 1.2; }   // slow, then suddenly fast: wait for it
    if (m === 3) { const a = lead(x, y, 300); for (let i = 0; i < 5; i++) setTimeout0(i * .12, () => shot(x, y, a, 300, i === 2 ? pu() : {})); return 1.2; }
    for (let i = 0; i < 20; i++) shot(x, y, i / 20 * 6.283, 190, i % 2 ? pu() : {}); return 1.6;
  }
  if (stage === 2) {   // the Mug: spills in waves, then one hard splash
    const m = n % 4; if (m === 0) { for (let k = 0; k < 3; k++) setTimeout0(k * .32, () => { for (let i = -4; i <= 4; i++) shot(x, y, Math.PI / 2 + i * .2 + (k % 2) * .1, 220, (i + k) % 3 === 0 ? pu() : {}); }); return 1.7; }
    if (m === 1) { for (let i = 0; i < 6; i++) setTimeout0(i * .16, () => shot(x, y, lead(x, y, 340), 340, i === (hurt > .5 ? 2 : 9) || i === 4 ? pu() : {})); return 1.5; }
    if (m === 2) { const a = lead(x, y, 400); shot(x, y, a, 400, { r: 18, big: 1 }); for (const s of [-.4, .4]) shot(x, y, a + s, 150, { accel: 420 }); return 1.1; }
    for (let i = 0; i < 24; i++) shot(x, y, i / 24 * 6.283 + n, 180, i % 3 ? {} : pu()); return 1.5;
  }
  if (stage === 3) {   // the Machine: rockets that turn, and walls with one red brick in them
    const m = n % 4; if (m === 0) { for (let i = 0; i < 3 + (hurt > .5); i++) setTimeout0(i * .3, () => shot(x + (i % 2 ? 90 : -90), y, lead(x, y, 210), 210, { home: 1.5, r: 14, c: '#ff3b2a' })); return 1.6; }
    if (m === 1) { const hole = RI(3, 16); for (let i = 0; i < 20; i++) shot(c[0] + 30 + i * (c[2] - 60) / 19, c[1] + 10, Math.PI / 2, 185, Math.abs(i - hole) < 2 ? {} : pu()); return 1.7; }
    if (m === 2) { for (let i = 0; i < 24; i++) setTimeout0(i * .05, () => shot(x, y, .5 + Math.abs(i % 24 - 12) / 12 * 2.1, 300, i % 5 === 2 ? pu() : {})); return 1.9; }
    const a = lead(x, y, 440); for (const s of [-.12, 0, .12]) shot(x, y, a + s, 440, s && lazy ? pu() : {}); return 1;
  }
  const m = n % 6;
  if (m === 0 || m === 3) { const a = lead(x, y, 360); for (let i = 0; i < 7; i++) setTimeout0(i * .09, () => shot(x, y, a + (i - 3) * .05, 360, i % 2 ? pu() : {})); return 1.2; }
  if (m === 1) { for (let k = 0; k < 3; k++) setTimeout0(k * .3, () => { for (let i = 0; i < 16; i++) shot(x, y, i / 16 * 6.283 + k * .2, 200 + k * 30, i % 4 === k ? {} : pu()); }); return 1.9; }
  if (m === 2) { const gap = b.corner > 2 ? (P.x < 640 ? c[0] + 140 : c[0] + c[2] - 140) : R(c[0] + 120, c[0] + c[2] - 120); for (let xx = c[0] + 30; xx < c[0] + c[2]; xx += 44) if (Math.abs(xx - gap) > 80) shot(xx, c[1] + 10, Math.PI / 2, 190, pu()); shot(gap, c[1] + 10, Math.PI / 2, 190); return 1.4; }
  if (m === 4) { for (let i = 0; i < 4; i++) setTimeout0(i * .2, () => { const a = lead(x, y, 200); shot(x, y, a, 200, { home: 1.6, c: '#ff3b2a' }); }); return 1.5; }
  const a = lead(x, y, 450); shot(x, y, a, 450, { r: 18, big: 1 }); shot(x, y, a + .35, 450, pu()); shot(x, y, a - .35, 450, pu()); return 1;
}
let later = []; const setTimeout0 = (t, f) => later.push({ t, f });
function swing() {
  if (P.cd > 0 || phase !== 'fight') return; P.cd = .34 * (K.has('quick') ? .66 : 1); P.sw = ACT; P.sa = P.aim; P.got = 0; K.snd('swish2', .8, 1.2);
}
function hurtMe() { if (P.inv > 0) return; hearts--; P.inv = 1.3; combo = 0; K.shake(.6); K.stop(.1); K.snd('pain', .9); K.burst(P.x, P.y, 16, ['#ff3b2a', '#fff'], { v: 380 }); bl = bl.filter(b => Math.hypot(b.x - P.x, b.y - P.y) > 150); if (hearts <= 0) { phase = 'dead'; pt = 0; K.slow(.3, 1); } }
K.game({
  id: 'parry', up: UP, tag: 'No gun. Just good timing.', name: 'Return to Sender', font: 'Dirty', hot: '#ff8a1e', music: 'm_soul', stick: true, touchAct: 'swing',
  at: () => [P.x, P.y],
  sprites: ['soul', 'sword', 'swordHeld', 'toaster', 'teaprincess', 'galgabody', 'cuphead', 'mecha', 'z_galgaface', 'halo', 'redbullet', 'j_heart', 'sp_flame'],
  how: [['arrows', 'move'], ['space or click', 'swing at the mouse. Red bullets fly back'], ['purple', 'cannot be hit back. Just get out of the way'], ['late', 'is good. Hit them right before they hit you']],
  start() { stage = 0; hearts = 4; top = 5; phase = 'fight'; pt = 0; perf = 0; back = 0; combo = 0; whiffs = 0; bt = 0; later = []; P = { x: 640, y: 560, vx: 0, vy: 0, aim: -Math.PI / 2, cd: 0, sw: 0, sa: 0, inv: 1, lastMove: 0 }; newBoss(); K.stats = () => ({ stage: stage + 1, hearts, back, perf, whiffs }); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt;
    if (phase === 'dead') { if (pt > 1.4) K.over({ title: 'Returned', line: B.n + ' sent you back. You sent back ' + back + ' bullets, ' + perf + ' of them right at the last moment.', tip: whiffs > back ? 'do not swing all the time. Wait until a red one is nearly on you.' : 'purple ones go through your sword. Move first, swing second.' }); return; }
    if (phase === 'next') { if (pt > 1.6) { stage++; if (stage >= BOSS.length) { K.score += hearts * 800; return K.over({ win: true, title: 'Return to sender', line: 'Five of them, beaten with their own bullets. ' + perf + ' perfect hits.' }); } hearts = Math.min(top, hearts + 1); return K.offer('One down. Take one thing', () => { newBoss(); phase = 'fight'; }); } return; }
    // you
    const v = K.mv(); P.vx = K.ease(P.vx, v.x * 340, 16, dt); P.vy = K.ease(P.vy, v.y * 340, 16, dt); P.x = K.clamp(P.x + P.vx * dt, c[0] + 20, c[0] + c[2] - 20); P.y = K.clamp(P.y + P.vy * dt, c[1] + 20, c[1] + c[3] - 20);
    if (v.x || v.y) P.lastMove = K.rt; if (!K.BOT) { if (K.rt - K.m.moved < 3 || K.touch) P.aim = Math.atan2(K.m.y - P.y, K.m.x - P.x); else if (v.x || v.y) P.aim = Math.atan2(v.y, v.x); }
    if (K.hit('act') || K.m.hit && !K.touch || K.m.hit && K.touch && K.m.x > W * .42) swing();
    P.cd -= dt; P.inv -= dt; B.spam = Math.max(0, B.spam - dt * .8);
    if (P.sw > 0) { const extra = []; P.sw -= dt; for (const b of bl) { if (b.mine) continue; const d = Math.hypot(b.x - P.x, b.y - P.y), pf = d < (K.has('eye') ? 64 : 48); if (b.purple && !(pf && K.has('glove'))) continue; if (d > reach() + b.r) continue; if (Math.abs(K.angd(P.sa, Math.atan2(b.y - P.y, b.x - P.x))) > arc()) continue;
      b.mine = 1; b.home = 0; b.accel = 0; b.purple = 0; b.dmg = pf ? 2 + K.has('heavy') : 1; b.c = pf ? '#ffe23c' : '#fff'; const a = Math.atan2(B.y - b.y, B.x - b.x), sp = Math.hypot(b.vx, b.vy) * 1.5 + 250; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; P.got++; back++; if (K.has('twin') && back % 4 === 0) extra.push({ ...b, x: b.x + 24, y: b.y + 10, dmg: 1, hit: 0 }); combo++; K.score += (pf ? 40 : 15) * Math.min(8, combo);
      if (pf) { perf++; K.slow(.2, .12); K.stop(.04); K.pop('perfect', b.x, b.y - 30, '#ffe23c', 34); K.snd('clang', 1, 1.3); K.ring(b.x, b.y, 60, '#ffe23c'); } else { K.snd('metal', .6); K.burst(b.x, b.y, 6, '#fff'); } }
      bl.push(...extra); if (P.sw <= 0 && !P.got) { whiffs++; B.spam++; P.cd = .45; } }
    // the boss
    B.hit = Math.max(0, B.hit - dt); B.x += B.dir * (60 + stage * 40) * dt; if (B.x > c[0] + c[2] - 180) B.dir = -1; if (B.x < c[0] + 180) B.dir = 1;
    if (P.x < c[0] + 120 || P.x > c[0] + c[2] - 120) B.corner += dt; else B.corner = Math.max(0, B.corner - dt * 2);
    B.t -= dt; if (B.t <= 0 && K.t - B.born > 1.5) B.t = attack() * (1 - B.smart * .22) * (1 - (1 - B.hp / B.max) * .3);
    for (const l of later) l.t -= dt; const due = later.filter(l => l.t <= 0); later = later.filter(l => l.t > 0); due.forEach(l => l.f());
    // bullets
    for (const b of bl) {
      if (b.accel && Math.hypot(b.x - P.x, b.y - P.y) < 230) { const s = Math.hypot(b.vx, b.vy), n = Math.min(520, s + b.accel * dt); b.vx *= n / s; b.vy *= n / s; }
      if (b.home) { const a = Math.atan2(P.y - b.y, P.x - b.x), s = Math.hypot(b.vx, b.vy), cur = Math.atan2(b.vy, b.vx), na = cur + K.clamp(K.angd(cur, a), -b.home * dt, b.home * dt); b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; b.life = (b.life || 0) + dt; if (b.life > 2.2) b.home = 0; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.mine) { if (Math.hypot(b.x - B.x, b.y - B.y) < B.h * .36) { b.done = 1; B.hp -= b.dmg; B.hit = .15; K.score += 60 * b.dmg; K.burst(b.x, b.y, 14, [B.c, '#fff'], { v: 420 }); K.snd(pick(['hit1', 'hit2', 'hit3']), .8); K.shake(.2 + b.dmg * .1); K.pop('-' + b.dmg, B.x, B.y - B.h * .5, B.c, 40); if (B.hp <= 0) { phase = 'next'; pt = 0; bl = []; later = []; K.boom(B.x, B.y, 160); K.slow(.25, 1); K.snd('bigboom'); K.score += 1000 * (stage + 1); msg = { s: B.n + ' is done', t: 0 }; return; } } }
      else if (Math.hypot(b.x - P.x, b.y - P.y) < b.r + 9) { b.done = 1; hurtMe(); if (phase !== 'fight') return; }
      if (!inC(b.x, b.y, -40)) b.done = 1;
    }
    bl = bl.filter(b => !b.done);
  },
  draw() {
    g.globalAlpha = .12; g.fillStyle = B.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; const V = g.createRadialGradient(640, 380, 200, 640, 380, 760); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = V; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(...c); K.box(c[0], c[1], c[2], c[3], { w: 7, j: 7, step: 48 });
    if (phase !== 'next' || pt < .3) { const s = B.h * (1 + .03 * Math.sin(K.rt * 4)); spr(B.k, B.x, B.y, s, { fps: 7, tint: B.hit > 0 ? '#fff' : null, fx: B.dir < 0 && stage < 4 }); if (stage === 4) spr('z_galgaface', B.x, B.y - 30, 110); }
    for (const b of bl) { const a = Math.atan2(b.vy, b.vx), col = b.c || (b.purple ? '#b05bff' : '#ff3b2a'); g.save(); g.translate(b.x, b.y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(-b.r * .6, 0, b.r * 2, b.r * .9, 0, 0, 7); g.fill(); g.fillStyle = b.purple ? '#1a0630' : '#fff'; g.beginPath(); g.ellipse(0, 0, b.r * .8, b.r * .45, 0, 0, 7); g.fill(); g.restore(); if (b.purple) { g.strokeStyle = '#e0c0ff'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.r + 3, 0, 7); g.stroke(); } }
    // you and your sword
    if (!(P.inv > 0 && Math.floor(K.rt * 18) % 2) && phase !== 'dead') {
      const ready = P.cd <= 0; g.globalAlpha = .18; g.fillStyle = ready ? '#fff' : '#555'; g.beginPath(); g.moveTo(P.x, P.y); g.arc(P.x, P.y, reach(), P.aim - arc(), P.aim + arc()); g.fill(); g.globalAlpha = 1;
      spr('soul', P.x, P.y - 6, 56, { fps: 9, mul: '#ff8a1e', a: K.clamp(-P.vx * .0006, -.4, .4) });
      const u = P.sw > 0 ? 1 - P.sw / ACT : 0, sa = P.sw > 0 ? P.sa - arc() + u * arc() * 2 : P.aim + .9; g.save(); g.translate(P.x + Math.cos(sa) * 40, P.y + Math.sin(sa) * 40); g.rotate(sa); spr('swordHeld', 0, 0, 30, { ax: .1 }); g.restore();
      if (P.sw > 0) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.globalAlpha = .7; g.beginPath(); g.arc(P.x, P.y, reach() - 10, P.sa - arc(), sa); g.stroke(); g.globalAlpha = 1; }
    }
    K.drawFx();
    txt(B.n, 640, 60, 38, { c: B.c, out: '#000', a: -.02 }); K.box(440, 80, 400, 18, { c: '#fff', w: 3, fill: '#000', still: true }); g.fillStyle = B.c; g.fillRect(443, 83, 394 * Math.max(0, B.hp) / B.max, 12);
    for (let i = 0; i < hearts; i++) spr('j_heart', 60 + i * 46, 60, 40, { fps: 5 }); txt(Math.floor(K.score) + '', 1200, 60, 34, { al: 'right' }); if (combo > 2) txt('x' + Math.min(8, combo), 1200, 104, 30, { al: 'right', c: '#ffe23c' });
    txt('boss ' + (stage + 1) + ' of 5', 1200, 150, 22, { al: 'right', body: true, c: '#aaa' });
    if (msg && msg.t < 2.6) txt(msg.s, 640, 690, 28, { out: '#000', alpha: Math.min(1, 2.6 - msg.t) });
  },
  title(t) { const V = g.createRadialGradient(640, 380, 100, 640, 380, 760); V.addColorStop(0, '#2a1204'); V.addColorStop(1, '#000'); g.fillStyle = V; g.fillRect(0, 0, W, H); spr('toaster', 980, 200, 200, { fps: 6, t }); const u = (t * .8) % 1, bx = K.lerp(980, 820, u < .5 ? u * 2 : 1 - (u - .5) * 2), by = K.lerp(260, 470, u < .5 ? u * 2 : 1 - (u - .5) * 2); g.fillStyle = u < .5 ? '#ff3b2a' : '#fff'; g.beginPath(); g.ellipse(bx, by, 22, 11, 0, 0, 7); g.fill(); spr('soul', 820, 520, 110, { fps: 9, t, mul: '#ff8a1e' }); g.save(); g.translate(860, 480); g.rotate(-1 + Math.sin(t * 8) * .6); spr('swordHeld', 0, 0, 60, { ax: .1 }); g.restore(); txt('Return to', 80, 150, 104, { al: 'left', out: '#000', a: -.04 }); txt('Sender', 110, 262, 128, { al: 'left', c: '#ff8a1e', out: '#000', a: -.04 }); },
  // demo fencer: swings only when a red one is about to land, and steps away from purple
  bot(dt) {
    const sm = SK >= 1 || R() < SK; let best = null, bd = 1e9;
    for (const b of bl) { if (b.seen === undefined) b.seen = K.t + R(.16, .3); if (b.mine || b.purple || K.t < b.seen) continue; const d = Math.hypot(b.x - P.x, b.y - P.y), tow = (P.x - b.x) * b.vx + (P.y - b.y) * b.vy > 0; if (tow && d < bd) { bd = d; best = b; } }
    if (best) P.aim = Math.atan2(best.y - P.y, best.x - P.x); else P.aim = Math.atan2(B.y - P.y, B.x - P.x);
    if (sm) { if (best && bd < (40 + R(-5, 45)) + best.r && P.cd <= 0) swing(); } else if (P.cd <= 0 && R() < .08) swing();
    // move to where the next half second is safe
    let bv = { x: 0, y: 0 }, bs = 1e9; const opts = [[0, 0]]; for (let i = 0; i < 8; i++) opts.push([Math.cos(i * .785), Math.sin(i * .785)]);
    for (const [ox, oy] of opts) { let s = Math.hypot(P.x + ox * 60 - 640, P.y + oy * 60 - 540) * .02; for (let k = 1; k <= 6; k++) { const t = k * .07, x = K.clamp(P.x + ox * 340 * t, c[0] + 20, c[0] + c[2] - 20), y = K.clamp(P.y + oy * 340 * t, c[1] + 20, c[1] + c[3] - 20); for (const b of bl) { if (b.mine || K.t < b.seen) continue; const d = Math.hypot(b.x + b.vx * t - x, b.y + b.vy * t - y) - b.r - 10; if (d < 30) s += (b.purple || P.cd > .1 || !sm ? 60 : 12) * (30 - d) / 30 / k; } } if (s < bs) { bs = s; bv = { x: ox, y: oy }; } }
    K.botmv = sm ? bv : { x: Math.sin(K.t * .9), y: Math.cos(K.t * 1.3) * .4 };
  }
});
})();

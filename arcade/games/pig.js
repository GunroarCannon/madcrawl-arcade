// Pigfall: fall down the dungeon. Eat to get fat. Fat breaks floors.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const LX = 250, RX = 1030, M = 60;   // shaft edges, pixels per metre
const ANIMALS = [['rat', 30], ['tweeter', 34], ['chicken', 40], ['raccoon', 48], ['sheep', 56], ['pig', 62], ['wolf', 70], ['goblin', 74], ['boar', 82], ['bear', 98], ['ogre', 112], ['elephant', 126]];
const FOOD = [['i_carrot', .7], ['i_cheese', 1], ['i_cooked_meat', 1.6], ['mushroom', 1]];
const WALL = [['t_brick', '#fff'], ['t_wood', '#e8a63a'], ['t_brick_purple', '#b06be0'], ['t_ice', '#8fd0ff'], ['t_brick_red', '#ff6a55'], ['t_brick_dark', '#c9a0ff']];
const UP = {
  mouth: { n: 'Big mouth', d: 'You can eat things a good bit bigger than you.', s: 'rat_skull_open', max: 2 }, hoof: { n: 'Hard hooves', d: 'You break floors one thicker than you should.', s: 'w_goat_hoof', max: 2 }, belly: { n: 'Slow belly', d: 'You lose fat half as fast.', s: 'i_butter' },
  chin: { n: 'Second chin', d: 'Getting hurt costs half the fat.', s: 'i_meat' }, lead: { n: 'Head start', d: 'The skull is a seventh slower.', s: 'rat_skull', max: 2 }, boom: { n: 'Gunpowder feet', d: 'Every fifth floor in a row blows up.', s: 'i_explosive_barrel' }, snack: { n: 'Snack', d: 'You are four fatter, right now.', s: 'i_cooked_meat', max: 9, now() { P.fat = Math.min(10, P.fat + 4); } }
}, strong = () => Math.floor(P.fat + .001) + K.has('hoof');
let seen, P, cam, floors, mobs, food, genY, maw, combo, sauce, dead, eaten, row, bits;
const rad = () => 27 + P.fat * 6.6, zone = y => Math.floor(Math.max(0, y) / M / 160) % WALL.length;
const eat = () => .92 - K.has('mouth') * .17;
function ledge(x, y, w, t) { floors.push({ x, y, w, t, h: 16 + t * 10, z: zone(y), s: R(99), gone: 0 }); return floors[floors.length - 1]; }
function mob(x, y, big, fly) {
  const m = y / M, top = K.clamp(3 + m / 45, 3, ANIMALS.length), i = big ? K.clamp(Math.floor(top + R(-1, 2)), 2, ANIMALS.length - 1) : RI(0, Math.max(1, Math.floor(top * .6)));
  const [k, r] = ANIMALS[Math.min(i, ANIMALS.length - 1)]; mobs.push({ k, r, x, y: fly ? y : y - r * .9, vx: R() < .5 ? -1 : 1, sp: R(20, 70), ph: R(6), fly, home: null });
}
function gen() {
  while (genY < cam + H + 700) {
    const m = genY / M, w = RX - LX, hard = Math.min(1, m / 700); row++; const t = K.clamp(RI(1 + Math.floor(hard * 2.4), 1 + Math.floor(hard * 4 + .5)), 1, 7), k = row < 3 ? 0 : pick(['solid', 'gap', 'gap', 'steps', 'zoo', 'air', 'solid', 'spikes', 'barrel']);
    if (!k) { if (row === 1) for (let i = 0; i < 5; i++) food.push({ k: 'i_carrot', v: .8, x: 640, y: genY - 300 + i * 90, ph: i }); else { ledge(LX, genY, w, 1); } }
    else if (k === 'solid') { const g0 = R(w - 190) + LX, a = ledge(LX, genY, g0 - LX, t + (R() < .4 ? 1 : 0)); const n = ledge(g0, genY, 190, Math.max(1, t - 1)); ledge(g0 + 190, genY, RX - g0 - 190, a.t); if (R() < .6) mob(LX + R(80, w - 80), genY, R() < .35); if (R() < .7) snack(g0 + 95, genY - 110); }
    else if (k === 'gap') { const gx = LX + R(w - 210), gw = 210; if (gx > LX + 20) ledge(LX, genY, gx - LX, t + 1); if (gx + gw < RX - 20) ledge(gx + gw, genY, RX - gx - gw, t + 1); if (R() < .55) mob(gx + gw / 2, genY + 40, true, true); else snack(gx + gw / 2, genY); }
    else if (k === 'steps') { for (let i = 0; i < 3; i++) { const x = LX + ((i % 2) ? w - 300 : 0); ledge(x, genY + i * 120, 300, t); if (R() < .5) mob(x + 150, genY + i * 120, false); else snack(x + 150, genY + i * 120 - 60); } genY += 260; }
    else if (k === 'zoo') { ledge(LX, genY, w, Math.max(1, t - 1)); for (let i = 0; i < 4; i++) mob(LX + 90 + i * 190, genY, i === RI(0, 3)); }
    else if (k === 'air') { for (let i = 0; i < 4; i++) { const x = LX + R(80, w - 80), y = genY + i * 90; R() < .55 ? snack(x, y) : mob(x, y, R() < .4, true); } genY += 220; }
    else if (k === 'spikes') { const a = R() < .5; for (let i = 0; i < 2 + hard * 2; i++) mobs.push({ k: 'spikey', r: 34, x: a ? LX + 60 + i * 150 : RX - 60 - i * 150, y: genY + i * 46, spike: true, ph: R(6), vx: 0, sp: 0, fly: true }); snack(a ? RX - 90 : LX + 90, genY); }
    else if (k === 'barrel') { ledge(LX, genY, w, t + 2); mobs.push({ k: 'i_explosive_barrel', r: 36, x: LX + R(100, w - 100), y: genY - 34, barrel: true, ph: 0, vx: 0, sp: 0 }); }
    genY += 330 - hard * 60;
  }
}
function snack(x, y) { const f = pick(FOOD); food.push({ k: f[0], v: f[1], x: K.clamp(x, LX + 40, RX - 40), y, ph: R(6) }); }
function hurt(m) {
  if (P.inv > 0) return; P.inv = 1.7; const n = 1.2 + (m && m.r > 90 ? .8 : 0); K.snd(pick(['grunt1', 'grunt2']), 1); K.shake(.5); K.stop(.09); combo = 0; for (let i = 0; i < Math.min(5, Math.ceil(P.fat)); i++) K.burst(P.x, P.y, 1, '#fff', { spr: 'i_meat', r: 11, v: 700, life: 1, g: 1400 });
  P.fat -= n * (K.has('chin') ? .5 : 1); P.vy = -420; P.vx = (P.x < (m ? m.x : 640) ? -1 : 1) * 420; K.pop('ow', P.x, P.y - 50, '#ff5a4a', 44); if (P.fat < 0) die(m ? 'A ' + ({ spikey: 'spiked ball', tweeter: 'chick' }[m.k] || m.k) + ' got you at ' : '', m);
}
function die(s, m) { if (dead) return; dead = .8; P.why = s; P.m = m; K.snd('squash'); K.slow(.3, .8); }
function smash(f) {
  f.gone = 1; combo++; P.fat = Math.max(0, P.fat - (.2 * f.t + .06) * (K.has('belly') ? .5 : 1)); if (K.has('boom') && combo % 5 === 0 && !P.bm) { P.bm = 1; K.boom(P.x, f.y, 230); for (const o of floors.slice()) if (!o.gone && o !== f && o.y > f.y && o.y < f.y + 420 && o.x < P.x + 240 && o.x + o.w > P.x - 240) { const k = P.fat; smash(o); P.fat = k; } P.bm = 0; } const pts = f.t * 10 * Math.min(combo, 8); K.score += pts; K.stop(.03 + f.t * .012); K.shake(.16 + f.t * .07); K.snd(f.t > 2 ? 'stone' : pick(['chestbreak', 'stone']), .6 + f.t * .1, 1 + combo * .03);
  K.pop(combo > 1 ? 'x' + combo : 'crunch', P.x, P.y - rad() - 10, WALL[f.z][1], 28 + Math.min(30, combo * 4)); const a = Math.max(f.x, P.x - 190), b = Math.min(f.x + f.w, P.x + 190);
  for (let i = 0; i < 9 + f.t * 3; i++) bits.push({ x: R(a, b), y: f.y + R(f.h), vx: R(-340, 340), vy: R(-420, 60), a: R(6), va: R(-8, 8), s: R(14, 34), z: f.z, l: 1.4 }); K.burst(P.x, f.y, 10, WALL[f.z][1], { v: 500 });
  // only the bit under the pig breaks, the rest stays hanging
  if (a - f.x > 40) floors.push({ x: f.x, y: f.y, w: a - f.x, t: f.t, h: f.h, z: f.z, s: f.s, gone: 0 }); if (f.x + f.w - b > 40) floors.push({ x: b, y: f.y, w: f.x + f.w - b, t: f.t, h: f.h, z: f.z, s: f.s + 3, gone: 0 });
}
K.game({
  id: 'pig', up: UP, tag: 'Nobody pushed the pig. The floor gave up.', name: 'Pigfall', hot: '#ff8ad0', music: 'm_pig', unit: ' m',
  sprites: ['pig_falling', 'logo_pig', 'spikey', 'i_explosive_barrel', 'i_meat', 'skeleton_head', 'rat_skull_open', 'rat_skull', ...ANIMALS.map(a => a[0]), ...FOOD.map(f => f[0]), ...WALL.map(w => w[0])],
  how: [['left right', 'or the mouse, to steer'], ['eat', 'anything smaller than you'], ['fat', 'smashes through thick floors'], ['space', 'hop']],
  start() { P = { x: 640, y: 0, vx: 0, vy: 200, fat: 1.5, a: 0, inv: 0, gr: null, sq: 1 }; cam = -260; floors = []; mobs = []; food = []; bits = []; genY = 520; maw = -900; combo = 0; dead = 0; eaten = 0; row = 0; seen = 0; K.stats = () => ({ fat: +P.fat.toFixed(1), eaten, up: K.took.join(' ') }); this.mouse = 0; gen(); },
  update(dt) {
    for (const b of bits) { b.l -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 1500 * dt; b.a += b.va * dt; } bits = bits.filter(b => b.l > 0);
    if (dead) { dead -= dt; if (dead <= 0) { K.score = Math.max(0, Math.floor(P.y / M)); K.over({ title: P.m === 'maw' ? 'Swallowed' : 'Out of pig', line: (P.why || 'You stopped falling at ') + Math.floor(P.y / M) + ' metres. You ate ' + eaten + ' animals on the way.', tip: P.m === 'maw' ? 'the skull never stops. If a floor is too thick, roll to a gap or a thinner bit.' : 'a red ring means it is bigger than you. Eat small things first.' }); } return; }
    const v = K.mv(), key = v.x; if (key) this.mouse = 0; if (K.rt - K.m.moved < .1) this.mouse = 1;
    const want = key ? key : this.mouse ? K.clamp((K.m.x - P.x) / 110, -1, 1) : 0, top = 640 - P.fat * 26, r = rad();
    P.vx = K.ease(P.vx, want * top, 7 - P.fat * .25, dt); P.vy = Math.min(P.vy + (1500 + P.fat * 40) * dt, 560 + P.fat * 42); P.inv -= dt; P.fat = Math.max(0, P.fat - dt * (K.has('belly') ? .03 : .06)); P.sq = K.ease(P.sq, 1, 10, dt);
    if (P.gr && (K.hit('act') || K.m.hit)) { P.vy = -640; P.gr = null; K.snd('jump', .5); }
    const oy = P.y; P.x += P.vx * dt; P.y += P.vy * dt; if (P.x < LX + r) { P.x = LX + r; P.vx = Math.abs(P.vx) * .3; } if (P.x > RX - r) { P.x = RX - r; P.vx = -Math.abs(P.vx) * .3; }
    P.a = P.gr ? P.a + P.vx / r * dt : K.ease(P.a, P.a + K.angd(P.a, P.vx * .0011), 5, dt); P.gr = null;
    for (const f of floors.slice()) if (!f.gone && P.vy > 0 && P.x + r * .55 > f.x && P.x - r * .55 < f.x + f.w && oy + r <= f.y + 12 && P.y + r >= f.y) {
      if (P.vy > 300 && strong() >= f.t) { smash(f); P.vy *= .86; } else { if (P.vy > 420) { K.snd('smack', .6); K.shake(.12); P.sq = .72; combo = 0; if (P.vy > 500) K.pop('too thin', P.x, P.y - r - 16, '#fff', 24); } P.y = f.y - r; P.vy = P.vy > 520 ? -P.vy * .22 : 0; P.gr = f; }
    }
    floors = floors.filter(f => !f.gone && f.y > cam - 900);
    for (const m of mobs) {
      if (!m.fly && !m.barrel) { m.x += m.vx * m.sp * dt; const f = floors.find(f => Math.abs(f.y - (m.y + m.r * .9)) < 6 && m.x > f.x && m.x < f.x + f.w); if (!f) { if (floors.some(f => Math.abs(f.y - (m.y + m.r * .9)) < 6 && Math.abs(m.x - f.x - f.w / 2) < f.w / 2 + 12)) { m.vx *= -1; m.x += m.vx * 14; } else { m.vy = (m.vy || 0) + 1500 * dt; m.y += m.vy * dt; } } else m.vy = 0; if (m.x < LX + m.r) m.vx = 1; if (m.x > RX - m.r) m.vx = -1; } else if (!m.barrel) { m.x += Math.cos(K.t * 1.5 + m.ph) * (m.spike ? 26 : 60) * dt; }
      if (m.dead || Math.hypot(m.x - P.x, m.y - P.y) > m.r * .8 + r * .85) continue;
      if (m.barrel) { m.dead = true; K.boom(m.x, m.y, 210); P.vy = -300; K.score += 0; for (const f of floors.slice()) if (f.y > m.y - 60 && f.y < m.y + 420 && f.x < m.x + 260 && f.x + f.w > m.x - 260) { const ox = P.x; P.x = m.x; const ff = P.fat; smash(f); P.fat = ff; P.x = ox; } continue; }
      if (!m.spike && r >= m.r * eat()) { m.dead = true; eaten++; P.fat = Math.min(10, P.fat + .35 + m.r / 85); K.snd(m.k === 'chicken' ? 'cluck' : 'l_eat', .8); K.burst(m.x, m.y, 12, ['#ff3a2a', '#fff'], { v: 420 }); K.pop('nom', m.x, m.y - 20, '#ffd23c', 30 + m.r * .15); P.sq = 1.22; K.stop(.03); } else { hurt(m); m.vx = -m.vx; }
    }
    mobs = mobs.filter(m => !m.dead && m.y > cam - 700);
    for (const f of food) if (Math.hypot(f.x - P.x, f.y - P.y) < r + 30) { f.got = 1; P.fat = Math.min(10, P.fat + f.v); K.snd('l_eat', .5); K.pop('+', f.x, f.y, '#ffd23c'); P.sq = 1.15; } food = food.filter(f => !f.got && f.y > cam - 500);
    const m = P.y / M; maw = Math.max(maw + (130 + Math.min(210, m * .42)) * (1 - K.has('lead') * .14) * dt, P.y - 1250); if (maw > P.y - r - 30) die('', 'maw');
    cam = K.ease(cam, P.y - 235 + P.vy * .09, 9, dt); K.score = Math.max(K.score * 0, Math.floor(m)); gen(); if (K.rt - K.m.moved > 99) this.mouse = 0; const zn = Math.floor(Math.max(0, m) / 120); if (zn > seen) { seen = zn; P.inv = Math.max(P.inv, 1); maw -= 200; return K.offer(zn * 120 + ' metres. Take one thing'); }
  },
  draw() {
    const z = zone(cam + 300), t0 = WALL[z][0]; g.save(); g.translate(0, -cam);
    const y0 = Math.floor(cam / 104) * 104; for (let y = y0; y < cam + H + 104; y += 104) { const t = WALL[zone(y)][0]; for (const x of [LX - 52, LX - 156, RX + 52, RX + 156]) spr(t, x, y + 52, 105, { al: x > LX - 100 && x < RX + 100 ? 1 : .3 }); }
    for (let y = Math.floor(cam / 170) * 170; y < cam + H + 170; y += 170) { const h = K.hash(y); g.strokeStyle = '#2b2b30'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 4; i++) { const x = LX + 40 + K.hash(y + i * 3.3) * 690, l = 26 + h * 60; g.moveTo(x, y + i * 44); g.lineTo(x, y + i * 44 + l); } g.stroke(); }
    for (let y = Math.ceil(cam / (M * 25)) * M * 25; y < cam + H; y += M * 25) if (y > 0) { txt(y / M + ' m', LX + 20, y, 28, { al: 'left', c: '#5b5b66' }); K.line([[LX, y + 22], [LX + 120, y + 22]], { c: '#5b5b66', w: 3, seed: y }); }
    const f1 = Math.max(0, strong());
    for (const f of floors) { if (f.y > cam + H + 40) continue; const ok = f1 >= f.t, c = WALL[f.z][1]; g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.fillStyle = '#000'; g.fill(); g.clip(); for (let x = f.x; x < f.x + f.w; x += 60) spr(WALL[f.z][0], x + 30, f.y + 30, 62, { al: ok ? .95 : .5 }); g.restore(); K.box(f.x, f.y, f.w, f.h, { c: ok ? c : '#77777f', w: ok ? 5 : 4, seed: f.s, j: 3, step: 60 }); if (!ok) for (let x = f.x + 36; x < f.x + f.w - 20; x += 150) txt(f.t + '', x, f.y + f.h / 2 + 1, Math.min(30, f.h - 2), { c: '#c9c9d2', out: '#000' }); else for (let x = f.x + 30; x < f.x + f.w - 30; x += 84) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x, f.y + 2); g.lineTo(x + 8, f.y + f.h * .45); g.lineTo(x - 5, f.y + f.h * .62); g.lineTo(x + 6, f.y + f.h); g.stroke(); } }
    for (const f of food) spr(f.k, f.x, f.y + Math.sin(K.t * 4 + f.ph) * 6, 52, { a: Math.sin(K.t * 3 + f.ph) * .2 });
    for (const m of mobs) { const bad = m.spike || (!m.barrel && rad() < m.r * eat()); if (bad && !m.spike) K.circ(m.x, m.y, m.r * 1.12, { c: '#ff3a2a', w: 3, seed: m.ph * 9 }); spr(m.k, m.x, m.y, m.r * 2, { fx: m.vx < 0, t: K.t + m.ph, a: m.spike ? K.t * 2 + m.ph : Math.sin(K.t * 6 + m.ph) * .06 }); }
    for (const b of bits) spr(WALL[b.z][0], b.x, b.y, b.s, { a: b.a, al: Math.min(1, b.l * 2) });
    if (P.vy > 500) for (let i = 0; i < 5; i++) { const x = P.x + (K.hash(i + Math.floor(K.t * 20)) - .5) * rad() * 2.2; g.strokeStyle = '#fff'; g.globalAlpha = .5; g.lineWidth = 3; g.beginPath(); g.moveTo(x, P.y - rad() - 20); g.lineTo(x, P.y - rad() - 60 - 70 * K.hash(i * 7 + Math.floor(K.t * 20))); g.stroke(); g.globalAlpha = 1; }
    if (!(P.inv > 0 && Math.floor(K.rt * 16) % 2)) { const s = P.vy > 600 ? 1.06 : 1; spr('pig_falling', P.x, P.y, rad() * 2.35, { a: P.a, sx: (2 - P.sq) / s, sy: P.sq * s }); }
    K.drawFx();
    // the thing that follows you down
    const my = maw; if (my > cam - 420) { const o = Math.sin(K.rt * 7) * .5 + .5; g.fillStyle = '#000'; g.fillRect(LX, my - 900, RX - LX, 830); g.save(); g.translate(640, my - 60); g.scale(1, 1); for (let i = 0; i < 9; i++) { const x = -350 + i * 88, h = 90 + K.hash(i) * 50 + o * 16; K.line([[x - 44, -30], [x, h - 50], [x + 44, -30]], { fill: '#fff', c: '#000', w: 4, seed: i, j: 4 }); } g.restore(); spr('rat_skull_open', 640, my - 150, 330 + o * 24, { a: -1.57 + .06 * Math.sin(K.rt * 3), fx: true }); }
    g.restore();
    const gap = P.y - maw; if (gap > 300 && maw < cam) { txt(Math.round(gap / M) + ' m behind you', 640, 26, 24, { c: gap < 600 ? '#ff5a4a' : '#8b8b95', out: '#000', ow: 7 }); }
    txt(Math.max(0, Math.floor(P.y / M)) + ' m', 120, 64, 58, { a: -.04, out: '#000', max: 210 }); if (combo > 1) txt('x' + combo, 120, 128, 44 + Math.min(26, combo * 3), { c: WALL[z][1], out: '#000', a: .05 });
    // how fat you are, as a pig in a circle that fills the circle
    txt('fat', 1160, 60, 34, { out: '#000' }); K.circ(1160, 165, 84, { c: '#fff', w: 4, fill: '#000' }); spr('pig_falling', 1160, 165, 30 + P.fat * 12.4, { a: Math.sin(K.rt * 2) * .1 }); txt(f1 + '', 1160, 284, 60, { c: '#ff8ad0', out: '#000' }); txt('breaks up to', 1160, 324, 20, { body: true, out: '#000' }); for (let i = 0; i < 8; i++) { K.box(1110, 350 + i * 22, 100, 16, { c: i < f1 ? '#ff8ad0' : '#55555c', fill: i < f1 ? '#ff8ad0' : '#000', w: 3, j: 2, seed: i }); }
  },
  title(t) { for (let y = 0; y < 8; y++) for (const x of [-20, 84, 1196, 1300]) spr('t_brick', x, ((y * 104 - t * 260) % 832 + 832) % 832 - 50, 105, { al: .5 }); for (let i = 0; i < 16; i++) { const x = 700 + K.hash(i) * 440, y = ((K.hash(i + 9) * 900 - t * 900) % 900 + 900) % 900 - 90; g.strokeStyle = '#444'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 60 + 60 * K.hash(i + 3)); g.stroke(); } spr('pig_falling', 890 + Math.sin(t * 1.3) * 30, 350 + Math.sin(t * 2.1) * 24, 520, { a: -.15 + Math.sin(t * 1.7) * .1 }); txt('Pigfall', 96, 190, 150, { al: 'left', out: '#000', c: '#ff8ad0', a: -.05 });  },
  bot(dt) { let best = 640, bs = -1e9; for (let x = LX + 60; x < RX - 40; x += 40) { let s = -Math.abs(x - P.x) * .25; for (const m of mobs) { const dy = m.y - P.y; if (dy > -60 && dy < 520 && Math.abs(m.x - x) < m.r + rad()) s += (m.barrel ? 220 : m.spike || rad() < m.r * .92 ? -900 : 260); } for (const f of food) { const dy = f.y - P.y; if (dy > -40 && dy < 520 && Math.abs(f.x - x) < rad() + 10) s += 170; } for (const f of floors) { const dy = f.y - P.y; if (dy > 0 && dy < 420 && x > f.x - 10 && x < f.x + f.w + 10 && Math.floor(P.fat) < f.t) s -= 420; } if (s > bs) { bs = s; best = x; } } K.botmv = { x: K.clamp((best - P.x) / 60, -1, 1), y: 0 }; }
});
})();

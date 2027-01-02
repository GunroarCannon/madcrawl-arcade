// Kickback: you have no legs, only a gun. Shoot down to go up. Break out of the prison.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const LX = 270, RX = 1010, M = 60, GOAL = () => 160 + K.hard * 40;
const GUN = {   // push, shots, delay
  pistol: { s: 'g_pistol', n: 'Pistol', p: 560, n0: 6, cd: .13, v: 1100, d: 1, h: 34 },
  shotgun: { s: 'g_shotgun', n: 'Shotgun', p: 980, n0: 3, cd: .3, v: 1000, d: 1, sp: [-.3, -.15, 0, .15, .3], h: 24 },
  duck: { s: 'g_duck', n: 'Duck', p: 330, n0: 14, cd: .075, v: 900, d: .6, h: 46 },
  crossbow: { s: 'g_crossbow', n: 'Crossbow', p: 760, n0: 4, cd: .24, v: 1700, d: 4, pierce: 1, h: 44 },
  tennis: { s: 'g_tennis_gun', n: 'Tennis gun', p: 610, n0: 5, cd: .18, v: 850, d: 1.5, bounce: 5, h: 34 },
  nuke: { s: 'g_nuke', n: 'Nuke launcher', p: 1500, n0: 1, cd: .4, v: 800, d: 9, boom: 230, h: 60 }
};
const ZONE = [['t_rocks', '#8a8f98', 'The hole'], ['t_brick', '#ffffff', 'Cell block'], ['t_ice', '#8fd0ff', 'Cold storage'], ['t_brick_red', '#ff6a55', 'Boiler room'], ['t_wood', '#e8a63a', 'The attic']];
const UP = {
  mag: { n: 'Deep pockets', d: 'Two more shots before you run dry. One more nuke.', s: 'energy', max: 3 }, kick: { n: 'Heavy powder', d: 'Every shot throws you further.', s: 'g_shotgun', max: 2 },
  light: { n: 'Light soul', d: 'You fall slower, so there is more time to aim.', s: 'fansoul', max: 2 }, heart: { n: 'Spare fire', d: 'Two hearts now, and room to keep them.', s: 'p_heal', max: 2, now() { P.hp = Math.min(6, P.hp + 2); } },
  warm: { n: 'Hot blood', d: 'The cold climbs after you a quarter slower.', s: 'sp_flame', max: 2 }, stomp: { n: 'Hard head', d: 'Any fall onto somebody squashes them, and bounces you much higher.', s: 'h_bucket_helmet' },
  pull: { n: 'Magnet', d: 'Guns, hearts and ammo come to you from further away.', s: 'i_key' }
}, full = () => GUN[gun].n0 + K.has('mag') * (gun === 'nuke' ? 1 : 2);
let TOP, seen, P, cam, ice, gun, ammo, bul, es, sh, plats, picks, genY, dead, shells, kills, zone, zt, won, trail, warn;
const alt = () => Math.max(0, -P.y / M), zi = y => K.clamp(Math.floor(-y / M / (GOAL() / 5)), 0, 4);
function foe(k, x, y, o = {}) { es.push(Object.assign({ k, x, y, t: R(1, 2), ph: R(6), hp: { eye: 1, fan: 99, toaster: 2, knight: 2, galaga: 1 }[k], r: { eye: 34, fan: 46, toaster: 30, knight: 38, galaga: 24 }[k], hurt: 0 }, o)); }
function gen() {
  while (genY > cam - 700 && genY > TOP + 500) {
    const m = -genY / M, hard = Math.min(1, m / 140), w = R(150, 300) - hard * 60, x = R(LX + 10, RX - w - 10); plats.push({ x, y: genY, w, s: R(99) });
    const c = genY - 130, k = m < 9 ? 'none' : pick(['eye', 'eye', 'toaster', 'fan', 'knight', 'galaga', 'wind', 'eye'].slice(0, m < 25 ? 3 : 8));
    if (k === 'eye') for (let i = 0; i < (m < 60 ? 1 : 1 + hard * 2); i++) foe('eye', R(LX + 60, RX - 60), c - i * 80); else if (k === 'toaster') foe('toaster', x + w / 2, genY - 34); else if (k === 'fan') foe('fan', R(LX + 90, RX - 90), c - 40, { mv: R() < .5 ? R(60, 150) : 0, x0: 0 }); else if (k === 'knight') foe('knight', R() < .5 ? LX - 10 : RX + 10, c); else if (k === 'galaga') for (let i = 0; i < 4; i++) foe('galaga', LX + 130 + i * 160, c - 30 * (i % 2)); else if (k === 'wind') plats[plats.length - 1].wind = 1;
    es.forEach(e => { if (e.x0 === 0) e.x0 = e.x; }); if (!plats.n || plats.n - genY > 26 * M) { plats.n = genY; const L = Object.keys(GUN).filter(q => q !== (gun || 'pistol') && (q !== 'nuke' || m > 60)); picks.push({ k: pick(L), x: K.clamp(x + w / 2, LX + 50, RX - 50), y: genY - 62 }); }
    if (R() < .4) picks.push({ k: 'ammo', x: R(LX + 60, RX - 60), y: genY - R(130, 210) }); if (R() < .05 + .05 * hard) picks.push({ k: 'heal', x: R(LX + 60, RX - 60), y: genY - 170 }); genY -= R(200, 260) + hard * 60;
  }
}
function setGun(k) { gun = k; ammo = full(); }
function shoot() {
  const q = { ...GUN[gun], p: GUN[gun].p * (1 + K.has('kick') * .15) }; if (P.cd > 0) return; if (ammo <= 0) { if (P.dry < 0) { K.snd('click', .8); P.dry = .3; K.pop('empty', P.x, P.y - 40, '#ff6a55', 24); } return; }
  ammo--; P.cd = q.cd; P.kick = 1; const a = P.a, cx = Math.cos(a), cy = Math.sin(a), al = P.vx * -cx + P.vy * -cy;   // keep speed that already goes our way, drop the rest
  P.vx = -cx * (q.p + Math.max(0, al) * .32) + (P.vx + cx * al) * .55; P.vy = -cy * (q.p + Math.max(0, al) * .32) + (P.vy + cy * al) * .55; P.gr = null;
  for (const s of q.sp || [0]) bul.push({ x: P.x + cx * 34, y: P.y + cy * 34, vx: Math.cos(a + s) * q.v, vy: Math.sin(a + s) * q.v, d: q.d, l: q.sp ? .4 : 1.3, pierce: q.pierce, bounce: q.bounce || 0, boom: q.boom, k: gun, hit: [] });
  shells.push({ x: P.x, y: P.y, vx: -cy * 160 * (cx > 0 ? 1 : -1) + R(-60, 60), vy: -300, a: 0, l: 1.2 }); K.fx('muzzle', P.x + cx * 52, P.y + cy * 52, 46 + q.p * .03, 26, { a }); K.shake(.07 + q.p / 5200); K.stop(q.p > 900 ? .035 : 0); K.snd(gun === 'shotgun' ? 'shotgun' : gun === 'crossbow' ? 'bow' : gun === 'nuke' ? 'cannon' : gun === 'duck' ? 'l_ah' : 'shot', gun === 'duck' ? .3 : .5, gun === 'duck' ? 2.4 : 1); K.burst(P.x + cx * 40, P.y + cy * 40, 6, ['#fff', '#ffe23c'], { a, spread: .35, v: 620, life: .25 });
}
function hurt(x, y) { if (P.inv > 0 || dead) return; P.hp--; P.inv = 1.3; K.shake(.6); K.stop(.1); K.snd('pain', .8); K.burst(P.x, P.y, 18, ['#ff3b2a', '#fff'], { v: 500 }); const a = Math.atan2(P.y - y, P.x - x); P.vx = Math.cos(a) * 480; P.vy = Math.sin(a) * 300 - 420; ammo = Math.max(ammo, 2); if (P.hp <= 0) { dead = 1; K.slow(.3, .9); } }
function slay(e) { e.gone = true; kills++; K.score += 50; K.boom(e.x, e.y, 60); ammo = full(); K.pop('reload', e.x, e.y - 40, '#ffe23c', 28); K.stop(.05); }
function blow(x, y, r) { K.boom(x, y, r); K.snd('bigboom', .8); es.forEach(e => { if (!e.gone && e.k !== 'fan' && Math.hypot(e.x - x, e.y - y) < r) slay(e); }); const d = Math.hypot(P.x - x, P.y - y); if (d < r * 1.2) { P.vx += (P.x - x) / d * 700; P.vy += (P.y - y) / d * 700; } }
K.game({
  id: 'kickback', up: UP, tag: 'No legs. One gun. The way out is up.', name: 'Kickback', font: 'Dirty', hot: '#ffe23c', music: 'm_kick', unit: ' m',
  sprites: ['soul', 'eye', 'eyemove', 'fan', 'fanspin', 'toaster', 'knight', 'knight2', 'lance', 'galaga', 'halo', 'sp_flame', 'p_heal', 'energy', 'tennis_ball', 'missile', 'muzzle', 'i_stone', ...Object.values(GUN).map(q => q.s), ...ZONE.map(z => z[0])],
  how: [['mouse', 'aims. Click to shoot'], ['the kick', 'throws you the other way'], ['reload', 'by landing, or by killing something']],
  start() { TOP = -GOAL() * M; P = { x: 640, y: -30, vx: 0, vy: 0, hp: 3, inv: 0, a: 1.57, cd: 0, kick: 0, gr: null, dry: 0, sq: 1 }; cam = -520; ice = 460; setGun('pistol'); bul = []; es = []; sh = []; picks = []; shells = []; trail = []; plats = [{ x: LX, y: 0, w: RX - LX, s: 1, floor: 1 }]; genY = -210; dead = 0; kills = 0; zone = 0; zt = 0; won = 0; warn = 0; seen = 0; K.stats = () => ({ m: Math.floor(alt()), hp: P.hp, kills, up: K.took.join(' ') }); gen(); },
  update(dt) {
    zt += dt; P.a = K.ang(P, { x: K.m.x, y: K.m.y + cam }); P.cd -= dt; P.dry -= dt; P.inv -= dt; P.kick = K.ease(P.kick, 0, 12, dt); P.sq = K.ease(P.sq, 1, 9, dt);
    if (dead) { dead -= dt; if (dead <= 0) { K.score = Math.floor(alt()); K.over({ title: 'Back inside', line: 'You got ' + Math.floor(alt()) + ' metres up and shot ' + kills + ' members of staff.', tip: 'killing anything reloads the gun in mid air. Aim down through them.' }); } return; }
    if (won) { won += dt; P.vy = K.ease(P.vy, -120, 2, dt); P.vx = K.ease(P.vx, (640 - P.x) * .8, 2, dt); P.y += P.vy * dt; P.x += P.vx * dt; cam = K.ease(cam, P.y - 380, 3, dt); if (won > 3.4) { K.score = GOAL() + P.hp * 10 + kills; K.over({ win: true, title: 'Out', line: 'You are free. Escaping was the crime they locked you up for.' }); } return; }
    if (K.m.down || K.hit('act')) shoot();
    P.vy = Math.min(P.vy + 1250 * (1 - K.has('light') * .14) * dt, 900); P.vx *= Math.exp(-.75 * dt); for (const p of plats) if (p.wind && P.x > p.x && P.x < p.x + p.w && P.y < p.y && P.y > p.y - 420) P.vy -= 2300 * dt * (1 - (p.y - P.y) / 520);
    const oy = P.y; P.x += P.vx * dt; P.y += P.vy * dt; if (P.x < LX + 24) { P.x = LX + 24; P.vx = Math.abs(P.vx) * .72; K.snd('boing', .2); } if (P.x > RX - 24) { P.x = RX - 24; P.vx = -Math.abs(P.vx) * .72; K.snd('boing', .2); }
    P.gr = null; for (const p of plats) if (P.vy >= 0 && P.x > p.x - 10 && P.x < p.x + p.w + 10 && oy + 24 <= p.y + 8 && P.y + 24 >= p.y) { if (P.vy > 260) { K.burst(P.x, p.y, 6, '#aaa', { a: -1.57, spread: 1.2, v: 200 }); K.snd('step', .5); P.sq = .7; } P.y = p.y - 24; P.vy = 0; P.vx *= Math.exp(-9 * dt); P.gr = p; if (ammo < full()) { ammo = full(); K.snd('zap', .15, 2); } }
    cam = K.ease(cam, P.y - 430 + K.clamp(P.vy * .12, -110, 90), 6, dt); const m = alt(); ice = Math.min(ice - (m < 4 ? 0 : 40 + m * .5) * (1 - K.has('warm') * .25) * dt, cam + H + 330); if (P.y > ice - 10) { K.pop('cold', P.x, P.y - 40, '#8fd0ff', 44); P.inv = 0; hurt(P.x, P.y + 50); P.vy = -1150; ammo = full(); K.burst(P.x, ice, 20, ['#8fd0ff', '#fff'], { a: -1.57, spread: 1, v: 700 }); }
    if (zi(P.y) !== zone) { zone = zi(P.y); zt = 0; K.snd('metal', .7); if (zone > seen) { seen = zone; ammo = full(); P.inv = Math.max(P.inv, 1); return K.offer(ZONE[zone][2] + '. Take one thing', () => { zt = 0; }); } }
    for (const e of es) { if (e.gone) continue; e.t -= dt; e.hurt -= dt; const d = K.dist(e, P), a = K.ang(e, P), on = e.y > cam - 40 && e.y < cam + H + 40;
      if (on) { if (e.k === 'eye') { if (d < 430) { e.x += Math.cos(a) * 85 * dt; e.y += Math.sin(a) * 85 * dt; e.see = 1; } else e.see = 0; e.y += Math.sin(K.t * 2 + e.ph) * 14 * dt; }
        else if (e.k === 'fan') { if (e.mv) e.x = K.clamp(e.x0 + Math.sin(K.t * 1.1 + e.ph) * e.mv, LX + 50, RX - 50); }
        else if (e.k === 'toaster') { if (e.t <= 0) { e.t = 2; e.j = 1; sh.push({ x: e.x, y: e.y - 20, vx: R(-60, 60) + (P.x - e.x) * .35, vy: -620, g: 900, r: 14, l: 4 }); K.snd('boing', .4); } e.j = K.ease(e.j || 0, 0, 6, dt); }
        else if (e.k === 'knight') { if (e.aim) { if (e.t <= 0) { e.aim = 0; e.t = 2.4; sh.push({ x: e.x, y: e.y, vx: e.x < 640 ? 820 : -820, vy: 0, g: 0, r: 16, l: 2, lance: 1 }); K.snd('swish', .6); } } else { e.y = K.ease(e.y, K.clamp(P.y, e.y - 40, e.y + 40), 1.5, dt); if (e.t <= 0) { e.aim = 1; e.t = .7; } } }
        else { e.x += Math.sin(K.t * 1.8 + e.ph) * 60 * dt; if (e.t <= 0) { e.t = R(2.2, 3.6); sh.push({ x: e.x, y: e.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, g: 0, r: 11, l: 4 }); } } }
      if (d < e.r * .75 + 20) { if (e.k !== 'fan' && P.vy > (K.has('stomp') ? 20 : 250) && P.y < e.y - 10) { slay(e); P.vy = K.has('stomp') ? -860 : -620; } else hurt(e.x, e.y); } }
    for (const b of bul) { b.l -= dt; if (b.k === 'tennis') b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < LX || b.x > RX) { if (b.bounce-- > 0) { b.vx *= -1; b.x = K.clamp(b.x, LX, RX); } else { b.l = 0; K.burst(b.x, b.y, 4); if (b.boom) blow(b.x, b.y, b.boom); } } for (const p of plats) if (b.vy > 0 && b.x > p.x && b.x < p.x + p.w && b.y > p.y && b.y - b.vy * dt <= p.y + 14 && b.l > 0) { if (b.bounce-- > 0) { b.vy = -Math.abs(b.vy); } else { b.l = 0; K.burst(b.x, p.y, 4); if (b.boom) blow(b.x, p.y, b.boom); } }
      for (const e of es) if (!e.gone && b.l > 0 && !b.hit.includes(e) && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 12) { b.hit.push(e); if (e.k === 'fan') { K.snd('clang', .4); K.burst(b.x, b.y, 5); b.l = 0; if (b.boom) blow(b.x, b.y, b.boom); break; } e.hp -= b.d; e.hurt = .1; if (b.boom) blow(b.x, b.y, b.boom); if (e.hp <= 0) { if (!e.gone) slay(e); } else K.snd('hit2', .6); if (!b.pierce) b.l = 0; } } bul = bul.filter(b => b.l > 0);
    for (const s of sh) { s.l -= dt; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.hypot(s.x - P.x, s.y - P.y) < s.r + 16) { s.l = 0; hurt(s.x, s.y); } } sh = sh.filter(s => s.l > 0); for (const s of shells) { s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 1200 * dt; s.a += 14 * dt; } shells = shells.filter(s => s.l > 0);
    for (const p of picks) if (Math.hypot(p.x - P.x, p.y - P.y) < 52 + K.has('pull') * 90) { if (p.k === 'ammo') { ammo = full(); K.snd('collect', .6); K.pop('reload', p.x, p.y, '#ffe23c', 24); } else if (p.k === 'heal') { P.hp = Math.min(Math.max(4, P.hp), P.hp + 1); K.snd('powerup', .7); K.pop('+1', p.x, p.y, '#7bdc3a', 34); } else { setGun(p.k); K.snd('item', 1); K.pop(GUN[p.k].n, p.x, p.y - 20, '#ffe23c', 40); K.ring(p.x, p.y, 90, '#ffe23c'); } p.gone = 1; }
    picks = picks.filter(p => !p.gone && p.y < ice + 60); es = es.filter(e => !e.gone && e.y < cam + H + 500); const n = plats.n; plats = plats.filter(p => p.y < ice + 200); plats.n = n; gen(); trail.unshift([P.x, P.y]); trail.length = Math.min(trail.length, 12); K.score = Math.max(K.score, Math.floor(m)); if (P.y < TOP) { won = .01; K.snd('woohoo', .8); K.slow(.5, 1); }
  },
  draw() {
    const zc = ZONE[zone]; g.save(); g.translate(0, -cam); const sky = P.y < TOP + 900;
    for (let y = Math.floor(cam / 104) * 104; y < cam + H + 104; y += 104) { if (y < TOP + 120) continue; const t = ZONE[zi(y)][0]; for (const x of [LX - 52, LX - 156, RX + 52, RX + 156]) spr(t, x, y + 52, 105, { al: x > LX - 100 && x < RX + 100 ? .95 : .28 }); }
    for (let y = Math.floor(cam / 360) * 360; y < cam + H + 360; y += 360) { if (y < TOP) continue; const h = K.hash(y * .01), x = LX + 90 + h * 480; g.globalAlpha = .28; K.box(x, y + 60, 110, 130, { c: ZONE[zi(y)][1], w: 3, still: true, seed: h * 99 }); for (let i = 1; i < 4; i++) K.line([[x + i * 27, y + 60], [x + i * 27, y + 190]], { c: ZONE[zi(y)][1], w: 4, still: true, seed: i }); g.globalAlpha = 1; }
    if (sky) { for (let i = 0; i < 60; i++) { g.fillStyle = '#fff'; const s = 1.5 + 2.5 * K.hash(i * 3); g.fillRect(K.hash(i) * W, TOP - 1500 + K.hash(i + 70) * 1500, s, s); } spr('halo', 640, TOP - 330 + Math.sin(K.t * 2) * 8, 150); }
    for (let m = Math.ceil(-(cam + H) / M / 20) * 20; m < -cam / M; m += 20) if (m > 0 && m <= GOAL()) { K.line([[LX, -m * M], [LX + 60, -m * M]], { c: '#77777f', w: 4, seed: m }); txt(m + ' m', LX + 74, -m * M, 28, { al: 'left', c: '#77777f' }); }
    for (const p of plats) { if (p.wind) { for (let i = 0; i < 9; i++) { const u = (K.hash(i * 5.1) + K.t * 1.1) % 1, x = p.x + K.hash(i) * p.w; g.globalAlpha = (1 - u) * .7; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, p.y - u * 420); g.lineTo(x, p.y - u * 420 - 40); g.stroke(); } g.globalAlpha = 1; for (let i = 0; i < 2; i++) spr('fanspin', p.x + p.w * (.3 + .4 * i), p.y + 22, 52, { a: K.t * 14 }); } K.line([[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w - 12, p.y + 20], [p.x + 10, p.y + 18]], { close: true, fill: '#000', c: ZONE[zi(p.y)][1], w: 5, seed: p.s, step: 60 }); for (let x = p.x + 22; x < p.x + p.w - 14; x += 26) { g.strokeStyle = ZONE[zi(p.y)][1]; g.globalAlpha = .5; g.lineWidth = 2; g.beginPath(); g.moveTo(x, p.y + 4); g.lineTo(x - 6, p.y + 15); g.stroke(); g.globalAlpha = 1; } }
    for (const p of picks) { const y = p.y + Math.sin(K.t * 3 + p.x) * 7; if (p.k === 'ammo') { spr('energy', p.x, y, 34); } else if (p.k === 'heal') spr('p_heal', p.x, y, 58); else { K.circ(p.x, y, 48, { c: '#ffe23c', w: 4 }); spr(GUN[p.k].s, p.x, y, GUN[p.k].h * 1.15, { a: -.15 }); txt(GUN[p.k].n, p.x, y + 66, 24, { out: '#000', c: '#ffe23c' }); } }
    for (const e of es) { const o = { t: K.t + e.ph, tint: e.hurt > 0 ? '#fff' : null }; if (e.k === 'eye') spr(e.see ? 'eyemove' : 'eye', e.x, e.y, 82, { ...o, a: e.see ? K.ang(e, P) : 0 }); else if (e.k === 'fan') { spr('fanspin', e.x, e.y, 104, { a: K.t * 13 }); } else if (e.k === 'toaster') spr('toaster', e.x, e.y - (e.j || 0) * 26, 78, o); else if (e.k === 'knight') { spr('knight', e.x + (e.x < 640 ? 14 : -14), e.y, 108, { ...o, fx: e.x > 640 }); if (e.aim) { g.globalAlpha = .4 + .3 * Math.sin(K.rt * 28); g.fillStyle = '#ff3b2a'; g.fillRect(LX, e.y - 4, RX - LX, 8); g.globalAlpha = 1; } } else spr('galaga', e.x, e.y, 46, { ...o, a: Math.sin(K.t * 5 + e.ph) * .2 }); }
    for (const s of sh) { if (s.lance) spr('lance', s.x, s.y, 30, { fx: s.vx < 0 }); else { K.circ(s.x, s.y, s.r + 3, { fill: '#ff3b2a', c: '#000', still: true, w: 3 }); K.circ(s.x, s.y, s.r * .5, { fill: '#fff', c: null, still: true }); } }
    for (const s of shells) { g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.fillStyle = '#ffe23c'; g.fillRect(-6, -3, 12, 6); g.restore(); }
    for (const b of bul) { const a = Math.atan2(b.vy, b.vx); if (b.k === 'tennis') spr('tennis_ball', b.x, b.y, 28, { a: K.t * 9 }); else if (b.k === 'nuke') spr('missile', b.x, b.y, 44, { a }); else { g.save(); g.translate(b.x, b.y); g.rotate(a); g.fillStyle = '#ffe23c'; g.beginPath(); g.ellipse(-8, 0, 22, 6, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(2, 0, 9, 4, 0, 0, 7); g.fill(); g.restore(); } }
    const sp = Math.hypot(P.vx, P.vy); if (sp > 350) trail.forEach((p, i) => i % 2 && spr('soul', p[0], p[1], 50 - i * 2, { tint: '#ff8a1e', al: .3 * (1 - i / 12) }));
    if (!dead && !(P.inv > 0 && Math.floor(K.rt * 16) % 2)) { spr('soul', P.x, P.y - 6, 58, { mul: ammo ? '#ffb03c' : '#8fd0ff', fps: 9, a: K.clamp(P.vx * .0007, -.6, .6), sy: P.sq, sx: 2 - P.sq }); const q = GUN[gun], l = Math.cos(P.a) < 0; g.save(); g.translate(P.x + Math.cos(P.a) * (30 - P.kick * 20), P.y + Math.sin(P.a) * (30 - P.kick * 20)); g.rotate(P.a); g.scale(1, l ? -1 : 1); spr(q.s, 0, 0, q.h, { a: -P.kick * .5, f: P.kick > .5 ? 1 : 0 }); g.restore(); for (let i = 0; i < full(); i++) { const a = -1.57 + (i - (full() - 1) / 2) * Math.min(.3, 5.6 / full()); K.circ(P.x + Math.cos(a) * 58, P.y + Math.sin(a) * 58, 5, { fill: i < ammo ? '#ffe23c' : '#000', c: i < ammo ? '#ffe23c' : '#666', w: 2, still: true, n: 7 }); } }
    K.drawFx();
    if (ice < cam + H + 60) { const L = g.createLinearGradient(0, ice - 90, 0, ice + 200); L.addColorStop(0, 'rgba(143,208,255,0)'); L.addColorStop(.32, 'rgba(143,208,255,.55)'); L.addColorStop(1, 'rgba(60,120,190,.95)'); g.fillStyle = L; g.fillRect(LX, ice - 90, RX - LX, 1200); const pts = []; for (let i = 0; i <= 20; i++) pts.push([LX + i * (RX - LX) / 20, ice + (i % 2 ? -26 - 22 * K.hash(i) : 8) + Math.sin(K.t * 2 + i) * 5]); K.line(pts, { c: '#fff', w: 5 }); }
    g.restore();
    txt(Math.floor(alt()) + ' m', 128, 62, 64, { out: '#000', a: -.03 }); txt('of ' + GOAL(), 128, 108, 26, { out: '#000' }); for (let i = 0; i < Math.max(3, P.hp); i++) spr('soul', 70 + i * 54, 158, 48, { mul: i < P.hp ? '#ff8a1e' : '#444' }); txt(GUN[gun].n, 1146, 54, 34, { c: '#ffe23c', out: '#000', max: 230 }); spr(GUN[gun].s, 1146, 112, GUN[gun].h * 1.6);
    const gap = (ice - P.y) / M; if (gap < 9) txt('cold ' + Math.max(0, gap).toFixed(0) + ' m below', 640, 696, 30, { c: '#cfeaff', out: '#1b4a78' }); if (zt < 2.4 && !won) txt(zc[2], 640, 150, 74 * K.back(zt * 3), { out: '#000', c: zc[1], alpha: Math.min(1, (2.4 - zt) * 2) });
    if (K.t < 5) txt('shoot the floor', 640, 250, 46, { out: '#000', alpha: Math.min(1, 5 - K.t) });
  },
  title(t) { for (let y = 0; y < 8; y++) for (const x of [700, 1230]) spr('t_brick', x, ((y * 104 + t * 200) % 832) - 50, 105, { al: .6 }); const y = 330 + Math.sin(t * 3) * 26; for (let i = 0; i < 6; i++) spr('soul', 960, y + 40 + i * 44, 250 - i * 26, { tint: '#ff8a1e', al: .16 }); spr('soul', 960, y, 300, { mul: '#ffb03c' }); spr('g_shotgun', 960, y + 170, 80, { a: 1.57 }); spr('muzzle', 960, y + 330, 120, { a: 1.57, fps: 14 }); txt('Kickback', 66, 190, 150, { al: 'left', out: '#000', c: '#ffe23c', a: -.03 });  },
  // demo: tries a few shots in its head, flies each one for most of a second and keeps the one that ends highest and safest
  bot(dt) {
    const SK = +(new URLSearchParams(location.search).get('skill') ?? 1); K.m.down = false; P.bt = (P.bt || 0) - dt; if (P.bt > 0 || dead || won) return; P.bt = .05; const q = GUN[gun], can = ammo > 0 && P.cd <= 0;
    let best = null, bs = -1e9; const foes = es.filter(e => !e.gone && Math.abs(e.y - P.y) < 700);
    for (let i = -1; i < (can ? 16 : 0); i++) {
      const a = .1 + i * .196, cx = Math.cos(a), cy = Math.sin(a); let vx = P.vx, vy = P.vy, x = P.x, y = P.y, s = i < 0 && P.gr ? -500 : 0;
      if (i >= 0) { const al = vx * -cx + vy * -cy, p = q.p * (1 + K.has('kick') * .15) + Math.max(0, al) * .32; vx = -cx * p + (vx + cx * al) * .55; vy = -cy * p + (vy + cy * al) * .55; s -= 60 + 260 / (ammo + 1); for (const e of foes) if (e.k !== 'fan') { const d = K.dist(P, e); if (d < 620 && Math.abs(K.angd(a, K.ang(P, e))) < .12 + e.r / d * .5) { s += 260; break; } } }
      for (let k = 1; k <= 14; k++) { vy = Math.min(vy + 1250 * .05, 900); const oy = y; x += vx * .05; y += vy * .05; if (x < LX + 24 || x > RX - 24) { vx *= -.72; x = K.clamp(x, LX + 24, RX - 24); }
        for (const e of foes) if (Math.hypot(e.x - x, e.y - y) < e.r * .75 + 42) s -= 900 / k; for (const b of sh) if (Math.hypot(b.x + b.vx * k * .05 - x, b.y + b.vy * k * .05 - y) < b.r + 34) s -= 700 / k;
        if (y > ice - 60) s -= 800 / k; let on = 0; if (vy > 0) for (const p of plats) if (x > p.x && x < p.x + p.w && oy + 24 <= p.y + 8 && y + 24 >= p.y) { on = 1; y = p.y - 24; } if (on) { if (y < P.y - 20 || ammo < full()) s += 120 + 90 * (1 - ammo / full()); break; } }
      s -= y - P.y; if (s > bs) { bs = s; best = i < 0 ? null : a; }
    }
    if (SK < 1 && R() > SK) best = can && R() < .2 ? 1.57 + R(-.9, .9) : null;
    if (best !== null) { K.m.x = P.x + Math.cos(best) * 200; K.m.y = P.y - cam + Math.sin(best) * 200; P.a = best; K.m.down = true; }
  }
});
})();

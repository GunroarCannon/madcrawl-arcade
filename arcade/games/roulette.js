// Gun Roulette: a Soul Prison arena. Your gun is swapped for a random one every few seconds.
// The wheel shows what comes next. Learn every gun, because you do not get to keep any of them.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const c = [110, 96, 1060, 590], SWAP = 7;
const GUN = {
  pistol: { s: 'g_pistol', n: 'Pistol', cd: .15, v: 1000, dm: 1, sp: [0] }, shotgun: { s: 'g_shotgun', n: 'Shotgun', cd: .5, v: 900, dm: .9, sp: [-.3, -.15, 0, .15, .3], life: .32 },
  crossbow: { s: 'g_crossbow', n: 'Crossbow', cd: .55, v: 1600, dm: 4, pierce: 1, sp: [0] }, disc: { s: 'g_disc_gun', n: 'Disc gun', cd: .24, v: 760, dm: 1.2, bounce: 3, sp: [0] },
  tennis: { s: 'g_tennis_gun', n: 'Tennis gun', cd: .45, v: 620, dm: 2.2, bounce: 6, big: 1, push: 1, sp: [0] }, minigun: { s: 'g_minigun', n: 'Minigun', cd: .05, v: 1050, dm: .45, jit: .16, sp: [0] },
  duck: { s: 'g_duck', n: 'Duck', cd: .2, v: 560, dm: .9, home: 1, sp: [0] }, chunker: { s: 'g_chunker', n: 'Chunker', cd: .25, v: 860, dm: .8, sp: [-.24, 0, .24] },
  nuke: { s: 'g_nuke', n: 'Nuke', cd: 1.4, v: 520, dm: 12, boom: 170, sp: [0], rare: 1 }
};
const FOE = {   // hp, speed, radius, points
  dino: { hp: 4, v: 120, r: 40, pts: 50 }, knight: { hp: 5, v: 90, r: 36, pts: 80 }, galaga: { hp: 3, v: 170, r: 30, pts: 70 }, toaster: { hp: 6, v: 0, r: 36, pts: 90 },
  horse: { hp: 8, v: 300, r: 44, pts: 100 }, cuphead: { hp: 55, v: 60, r: 66, pts: 1500, boss: 1 }, mecha: { hp: 70, v: 50, r: 70, pts: 3000, boss: 1 }
};
const WAVES = [{ dino: 6 }, { dino: 6, knight: 3 }, { galaga: 7, dino: 4 }, { toaster: 4, knight: 4, dino: 4 }, { cuphead: 1, dino: 4 }, { horse: 3, galaga: 8, knight: 3 }, { dino: 10, toaster: 4, galaga: 4 }, { knight: 8, horse: 4, galaga: 5 }, { toaster: 5, galaga: 8, dino: 8 }, { mecha: 1, knight: 3, galaga: 3 }];
const UP = {
  long: { n: 'Slow wheel', d: 'You keep each gun two seconds longer.', s: 'clock', max: 2 }, peek: { n: 'Loaded wheel', d: 'The nuke comes up as often as any other gun.', s: 'g_nuke' },
  hot: { n: 'Fresh barrel', d: 'For two seconds after a swap you shoot twice as fast.', s: 'sp_flame' }, dash: { n: 'Quick feet', d: 'Your dash is ready again in half the time.', s: 'sp_smokek' },
  dmg: { n: 'Bigger bullets', d: 'Every gun hits a quarter harder.', s: 'redbullet', max: 2 }, heart: { n: 'Spare hearts', d: 'All your hearts back, and one more.', s: 'j_heart', now() { top++; hearts = top; } },
  blast: { n: 'Parting gift', d: 'Swapping guns blows up everything close to you.', s: 'i_bomb_on' }, back: { n: 'Eyes in the back', d: 'You also shoot one weak bullet behind you.', s: 'eye' }
}, SW = () => SWAP + K.has('long') * 2;
let top, tally = {}, P, es, my, bl, drops, wave, queue, qt, gun, nextGun, swapT, hearts, phase, pt, msg, kills, bt, used;
function roll(not) { const L = Object.keys(GUN).filter(k => k !== not && (!GUN[k].rare || K.has('peek') || R() < .35)); return pick(L); }
function shoot() {
  const G = GUN[gun]; if (P.cd > 0) return; P.cd = G.cd * (K.has('hot') && SW() - swapT < 2 ? .5 : 1); P.kick = 1; K.snd(gun === 'shotgun' ? 'shotgun' : gun === 'crossbow' ? 'bow' : gun === 'nuke' ? 'missile' : gun === 'tennis' ? 'boing' : 'pistol', gun === 'minigun' ? .25 : .5);
  for (const s of G.sp) { const a = P.a + s + (G.jit ? R(-G.jit, G.jit) : 0); my.push({ x: P.x + Math.cos(a) * 30, y: P.y + Math.sin(a) * 30, vx: Math.cos(a) * G.v, vy: Math.sin(a) * G.v, dm: G.dm * (1 + K.has('dmg') * .25), r: G.big ? 16 : gun === 'nuke' ? 20 : 8, l: G.life || 2.5, b: G.bounce || 0, pierce: G.pierce, home: G.home, boom: G.boom, push: G.push, hit: [], k: gun }); }
  if (K.has('back')) my.push({ x: P.x, y: P.y, vx: -Math.cos(P.a) * 800, vy: -Math.sin(P.a) * 800, dm: Math.min(1, G.dm * .5), r: 7, l: 1, b: 0, hit: [], k: 'pistol' });
  if (gun === 'shotgun') { P.vx -= Math.cos(P.a) * 260; P.vy -= Math.sin(P.a) * 260; }
}
function spawn(k) {
  const F = FOE[k], e = { k, hp: F.hp * (1 + wave * .08), max: F.hp * (1 + wave * .08), x: 0, y: 0, t: R(1, 2), hurt: 0, ph: R(6), vx: 0, vy: 0, mode: 'in', born: K.t };
  const side = RI(0, 3); e.x = side === 0 ? c[0] - 40 : side === 1 ? c[0] + c[2] + 40 : R(c[0], c[0] + c[2]); e.y = side === 2 ? c[1] - 40 : side === 3 ? c[1] + c[3] + 40 : R(c[1], c[1] + c[3]);
  if (k === 'toaster') { let k2 = 0; do { e.x = R(c[0] + 60, c[0] + c[2] - 60); e.y = R(c[1] + 60, c[1] + c[3] - 60); } while (Math.hypot(e.x - P.x, e.y - P.y) < 320 && k2++ < 30); e.warn = 1; }
  if (k === 'horse') { e.L = R() < .5; e.x = e.L ? c[0] - 80 : c[0] + c[2] + 80; e.y = R(c[1] + 60, c[1] + c[3] - 60); }
  if (F.boss) { e.x = 640; e.y = c[1] - 80; msg = { s: k === 'cuphead' ? 'The mug is here' : 'They built something', t: 0 }; K.snd('thunder', .8); }
  e.flank = R(-1.2, 1.2); es.push(e);
}
function enemyShot(x, y, a, v, o = {}) { if (bl.length < 400) bl.push(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 10 }, o)); }
function aimAt(e, v) { const d = Math.hypot(P.x - e.x, P.y - e.y), t = d / v * .8; return Math.atan2(P.y + P.vy * t - e.y, P.x + P.vx * t - e.x); }
function hurtMe(src) { if (P.inv > 0) return; hearts--; tally[src] = (tally[src] || 0) + 1; P.inv = 1.4; K.shake(.6); K.stop(.1); K.snd('pain', .9); K.burst(P.x, P.y, 16, ['#ff3b2a', '#fff'], { v: 380 }); bl = bl.filter(b => Math.hypot(b.x - P.x, b.y - P.y) > 140); if (hearts <= 0) { phase = 'dead'; pt = 0; K.slow(.3, 1); } }
function kill(e) { e.dead = 1; kills++; K.score += FOE[e.k].pts; K.boom(e.x, e.y, FOE[e.k].boss ? 160 : 50); if (R() < .07 || FOE[e.k].boss) drops.push({ x: e.x, y: e.y, t: 0 }); }
K.game({
  id: 'roulette', up: UP, tag: 'You do not get to keep the gun.', name: 'Gun Roulette', font: 'Dirty', hot: '#ffe23c', music: 'm_body', stick: true, touchAct: 'fire',
  at: () => [P.x, P.y],
  sprites: ['soul', 'dino', 'knight', 'knighter', 'lance', 'galaga', 'toaster', 'horse', 'cuphead', 'z_mecha', 'mecha_face', 'p_heal', 'j_heart', 'redbullet', 'tennis_ball', 'missile', ...Object.values(GUN).map(q => q.s)],
  how: [['arrows', 'move'], ['mouse', 'aim. Hold the button, or space, to shoot'], ['E or right click', 'dash through trouble'], ['the wheel', 'swaps your gun every ' + SWAP + ' seconds. It shows the next one'], ['nuke', 'is big. Do not fire it at your feet']],
  start() { P = { x: 640, y: 420, vx: 0, vy: 0, a: 0, cd: 0, kick: 0, inv: 1, dcd: 0, dash: 0 }; es = []; my = []; bl = []; drops = []; wave = 0; hearts = 6; top = 6; kills = 0; bt = 0; used = {}; gun = 'pistol'; nextGun = roll(gun); swapT = SWAP; phase = 'fight'; pt = 0; startWave(); tally = {}; K.stats = () => Object.assign({ wave: wave + 1, hearts, kills }, tally); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt;
    if (phase === 'dead') { if (pt > 1.4) K.over({ title: 'Out of luck', line: 'Wave ' + (wave + 1) + '. You were holding the ' + GUN[gun].n.toLowerCase() + ' at the end.', tip: 'look at the wheel. Move in close before the shotgun comes up, and back off before the nuke does.' }); return; }
    if (phase === 'between') { if (pt > 2) { wave++; if (wave >= WAVES.length) { K.score += hearts * 600; return K.over({ win: true, title: 'House always loses', line: 'Ten waves, ' + kills + ' kills, and ' + Object.keys(used).length + ' different guns.' }); } if (wave % 2 === 0) return K.offer('Wave ' + (wave + 1) + ' next. Take one thing', startWave); startWave(); } }
    // gun swaps
    swapT -= dt; if (swapT <= 0) { gun = nextGun; nextGun = roll(gun); swapT = SW(); used[gun] = 1; if (K.has('blast')) { K.ring(P.x, P.y, 170, '#ff7a1a', .4, 12); K.shake(.3); for (const e of es) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 170 + FOE[e.k].r) { e.hp -= 3; e.hurt = .1; if (e.hp <= 0) kill(e); } es = es.filter(e => !e.dead); bl = bl.filter(b => Math.hypot(b.x - P.x, b.y - P.y) > 170); } K.snd('metal', .7); K.ring(P.x, P.y, 80, '#ffe23c'); K.pop(GUN[gun].n, P.x, P.y - 60, '#ffe23c', 34); }
    // you
    const v = K.mv(); P.dcd -= dt; P.dash -= dt; if ((K.hit('e') || K.m.rhit || K.BOT && P.wantDash) && P.dcd <= 0 && (v.x || v.y)) { P.dcd = K.has('dash') ? .55 : 1.1; P.dash = .22; P.inv = Math.max(P.inv, .26); const l = Math.hypot(v.x, v.y); P.vx = v.x / l * 950; P.vy = v.y / l * 950; K.snd('swish', .7); K.ring(P.x, P.y, 50, '#ffe23c'); } P.wantDash = 0;
    if (P.dash <= 0) { P.vx = K.ease(P.vx, v.x * 330, 12, dt); P.vy = K.ease(P.vy, v.y * 330, 12, dt); } P.x = K.clamp(P.x + P.vx * dt, c[0] + 20, c[0] + c[2] - 20); P.y = K.clamp(P.y + P.vy * dt, c[1] + 20, c[1] + c[3] - 20);
    if (!K.BOT) P.a = Math.atan2(K.m.y - P.y, K.m.x - P.x); P.cd -= dt; P.kick = K.ease(P.kick, 0, 14, dt); P.inv -= dt;
    if ((K.m.down || K.key('act') || K.BOT && P.fire) && phase === 'fight') shoot();
    // waves
    if (phase === 'fight') { qt -= dt; if (queue.length && qt <= 0) { spawn(queue.shift()); qt = R(.5, 1.1) * (1 - wave * .04); } if (!queue.length && !es.length) { phase = 'between'; pt = 0; K.snd('powerup', .6); msg = { s: 'Wave ' + (wave + 1) + ' clear', t: 0 }; hearts = Math.min(top, hearts + 1); } }
    // enemies
    for (const e of es) {
      const F = FOE[e.k]; e.hurt = Math.max(0, e.hurt - dt); e.t -= dt; const toP = Math.atan2(P.y - e.y, P.x - e.x), d = Math.hypot(P.x - e.x, P.y - e.y);
      const inside = () => { e.x = K.clamp(e.x, c[0] + F.r, c[0] + c[2] - F.r); e.y = K.clamp(e.y, c[1] + F.r, c[1] + c[3] - F.r); };
      if (e.k === 'dino') { const a = toP + (d > 180 ? e.flank : 0); e.vx = K.ease(e.vx, Math.cos(a) * F.v * (1 + wave * .04), 3, dt); e.vy = K.ease(e.vy, Math.sin(a) * F.v * (1 + wave * .04), 3, dt); for (const o of es) if (o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 60) { e.vx += (e.x - o.x) * 2; e.vy += (e.y - o.y) * 2; } e.x += e.vx * dt; e.y += e.vy * dt; if (K.t - e.born > 1.5) inside(); }
      else if (e.k === 'knight') { if (e.mode === 'in' || e.mode === 'walk') { e.x += Math.cos(toP) * F.v * dt; e.y += Math.sin(toP) * F.v * dt; if (K.t - e.born > 1.2) inside(); e.mode = 'walk'; if (e.t <= 0 && d < 520) { e.mode = 'aim'; e.t = 1; e.aa = aimAt(e, 700); } } else if (e.mode === 'aim') { e.aa = K.lerp(e.aa, aimAt(e, 700), .03); if (e.t <= 0) { e.mode = 'dash'; e.t = .45; K.snd('l_hey', .5); } } else if (e.mode === 'dash') { e.x += Math.cos(e.aa) * 760 * dt; e.y += Math.sin(e.aa) * 760 * dt; inside(); if (e.t <= 0) { e.mode = 'walk'; e.t = R(1.5, 2.5); } } }
      else if (e.k === 'galaga') { const want = 260, a = toP + Math.PI / 2 * (e.ph > 3 ? 1 : -1); let mx = Math.cos(a) * F.v, my2 = Math.sin(a) * F.v; mx += Math.cos(toP) * (d - want) * .8; my2 += Math.sin(toP) * (d - want) * .8; for (const b of my) { const bd = Math.hypot(b.x - e.x, b.y - e.y); if (bd < 160 && (e.x - b.x) * b.vx + (e.y - b.y) * b.vy > 0 && e.ph < 4) { const side = Math.atan2(b.vy, b.vx) + Math.PI / 2; mx += Math.cos(side) * 260; my2 += Math.sin(side) * 260; } } e.x += mx * dt; e.y += my2 * dt; if (K.t - e.born > 1) inside(); if (e.t <= 0) { e.t = R(1.6, 2.6) - wave * .06; const a2 = aimAt(e, 320); for (let i = -1; i <= 1; i++) enemyShot(e.x, e.y, a2 + i * .14, 320); K.snd('laser', .3); } }
      else if (e.k === 'toaster') { if (e.warn > 0) { e.warn -= dt; continue; } if (e.t <= 0) { e.t = 2.4; for (let i = 0; i < 10; i++) enemyShot(e.x, e.y, i / 10 * 6.283 + K.t, 220); K.snd('l_zip', .4); } }
      else if (e.k === 'horse') { e.x += (e.L ? 1 : -1) * F.v * dt; e.y += Math.sin(K.t * 3 + e.ph) * 60 * dt; if (e.t <= 0) { e.t = .45; enemyShot(e.x, e.y, Math.PI / 2 * (P.y > e.y ? 1 : -1), 260); } if (e.x < c[0] - 120 || e.x > c[0] + c[2] + 120) { e.L = !e.L; e.y = R(c[1] + 60, c[1] + c[3] - 60); } }
      else if (F.boss) { e.y = K.ease(e.y, c[1] + 120, 2, dt); e.x = 640 + Math.sin(K.t * .6) * 300; if (e.t <= 0) { const m = (e.n = (e.n || 0) + 1) % 3; if (m === 0) for (let i = 0; i < 18; i++) enemyShot(e.x, e.y, i / 18 * 6.283, 220); else if (m === 1) { const a = aimAt(e, 420); for (let i = -2; i <= 2; i++) enemyShot(e.x, e.y, a + i * .15, 420); } else if (es.length + queue.length < 6) { for (let i = 0; i < 2; i++) queue.push(e.k === 'mecha' ? 'galaga' : 'dino'); } e.t = e.k === 'mecha' ? 1.1 : 1.5; } }
      if (d < F.r + 14 && !F.boss) hurtMe(e.k); if (phase === 'dead') return;
    }
    // your bullets
    for (const b of my) {
      if (b.home) { let t = null, td = 500; for (const e of es) { const d = Math.hypot(e.x - b.x, e.y - b.y); if (d < td) { td = d; t = e; } } if (t) { const s = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vy, b.vx), na = a + K.clamp(K.angd(a, Math.atan2(t.y - b.y, t.x - b.x)), -5 * dt, 5 * dt); b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; } }
      b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; if (b.l <= 0) b.done = 1;
      if (b.b > 0) { if (b.x < c[0] || b.x > c[0] + c[2]) { b.vx *= -1; b.b--; K.snd('boing', .2); } if (b.y < c[1] || b.y > c[1] + c[3]) { b.vy *= -1; b.b--; } } else if (b.x < c[0] - 40 || b.x > c[0] + c[2] + 40 || b.y < c[1] - 40 || b.y > c[1] + c[3] + 40) b.done = 1;
      for (const e of es) { if (e.dead || b.hit.includes(e) || Math.hypot(e.x - b.x, e.y - b.y) > FOE[e.k].r + b.r) continue;
        if (b.boom) { b.done = 1; nuke(b.x, b.y, b.boom, b.dm); break; } e.hp -= b.dm; e.hurt = .1; K.burst(b.x, b.y, 4, '#fff'); if (b.push && !FOE[e.k].boss && e.k !== 'horse') { const F = FOE[e.k]; e.x = K.clamp(e.x + b.vx * .06, c[0] + F.r, c[0] + c[2] - F.r); e.y = K.clamp(e.y + b.vy * .06, c[1] + F.r, c[1] + c[3] - F.r); } if (e.hp <= 0) kill(e); if (b.pierce) b.hit.push(e); else { b.done = 1; break; } }
      if (b.boom && b.l < 1.7) { b.done = 1; nuke(b.x, b.y, b.boom, b.dm); }
    }
    my = my.filter(b => !b.done); es = es.filter(e => !e.dead);
    for (const b of bl) { b.x += b.vx * dt; b.y += b.vy * dt; if (Math.hypot(b.x - P.x, b.y - P.y) < b.r + 6) { b.done = 1; hurtMe(b.from || 'shot'); } if (b.x < c[0] - 60 || b.x > c[0] + c[2] + 60 || b.y < c[1] - 60 || b.y > c[1] + c[3] + 60) b.done = 1; } bl = bl.filter(b => !b.done);
    for (const d of drops) { d.t += dt; if (Math.hypot(d.x - P.x, d.y - P.y) < 40) { d.got = 1; hearts = Math.min(top, hearts + 1); K.snd('powerup', .7); K.pop('+1', P.x, P.y - 50, '#ff6ad5'); } } drops = drops.filter(d => !d.got && d.t < 8);
  },
  draw() {
    g.globalAlpha = .14; g.fillStyle = '#ffe23c'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; const V = g.createRadialGradient(640, 380, 200, 640, 380, 760); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = V; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(...c); K.box(c[0], c[1], c[2], c[3], { w: 7, j: 7, step: 48 });
    for (const d of drops) spr('p_heal', d.x, d.y, 44, { al: d.t > 6 ? .4 + .6 * Math.abs(Math.sin(K.rt * 12)) : 1 });
    for (const e of es) { const F = FOE[e.k]; if (e.k === 'knight' && e.mode === 'aim') { g.globalAlpha = .3 + .2 * Math.sin(K.rt * 26); g.strokeStyle = '#ff3b2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + Math.cos(e.aa) * 700, e.y + Math.sin(e.aa) * 700); g.stroke(); g.globalAlpha = 1; } if (e.k === 'toaster' && e.warn > 0) { g.globalAlpha = .5; K.circ(e.x, e.y, 40, { c: '#ff3b2a' }); g.globalAlpha = 1; continue; }
      const s = e.k === 'mecha' ? 'z_mecha' : e.k === 'knight' && e.mode === 'dash' ? 'knighter' : e.k; spr(s, e.x, e.y, F.r * 2.4, { fps: 8, t: K.t + e.ph, fx: e.k === 'horse' ? !e.L : P.x < e.x, tint: e.hurt > 0 ? '#fff' : null }); if (F.boss || e.hp < e.max) { const w = F.boss ? 300 : 50; g.fillStyle = '#3a1010'; g.fillRect(e.x - w / 2, e.y + F.r + 8, w, F.boss ? 10 : 5); g.fillStyle = '#ffe23c'; g.fillRect(e.x - w / 2, e.y + F.r + 8, w * e.hp / e.max, F.boss ? 10 : 5); } }
    for (const b of bl) { g.fillStyle = '#ff3b2a'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r * .45, 0, 7); g.fill(); }
    for (const b of my) { if (b.k === 'tennis') spr('tennis_ball', b.x, b.y, b.r * 2.2, { a: K.t * 8 }); else if (b.k === 'nuke') spr('missile', b.x, b.y, 44, { a: Math.atan2(b.vy, b.vx) }); else { g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); g.fillStyle = b.k === 'crossbow' ? '#fff' : '#ffe23c'; g.fillRect(-b.r * 1.6, -b.r * .45, b.r * 3.2, b.r * .9); g.restore(); } }
    if (P.dash > 0) for (let i = 1; i < 4; i++) spr('soul', P.x - P.vx * .012 * i, P.y - P.vy * .012 * i - 6, 54, { mul: '#ffe23c', al: .35 / i });
    if (!(P.inv > 0 && P.dash <= 0 && Math.floor(K.rt * 18) % 2) && phase !== 'dead') { spr('soul', P.x, P.y - 6, 54, { mul: '#ffe23c', fps: 9 }); const l = Math.cos(P.a) < 0; g.save(); g.translate(P.x + Math.cos(P.a) * (28 - P.kick * 10), P.y + Math.sin(P.a) * (28 - P.kick * 10)); g.rotate(P.a); g.scale(1, l ? -1 : 1); spr(GUN[gun].s, 0, 0, gun === 'nuke' || gun === 'minigun' ? 36 : 28); g.restore(); }
    K.drawFx();
    // the wheel
    const u = swapT / SW(); K.circ(1215, 190, 52, { c: '#fff', w: 4, fill: '#000' }); g.strokeStyle = '#ffe23c'; g.lineWidth = 8; g.beginPath(); g.arc(1215, 190, 44, -Math.PI / 2, -Math.PI / 2 + 6.283 * u); g.stroke(); spr(GUN[gun].s, 1215, 190, 40); txt(GUN[gun].n, 1215, 260, 20, { body: true, max: 120 });
    txt('next', 1215, 310, 18, { body: true, c: '#aaa' }); spr(GUN[nextGun].s, 1215, 350, swapT < 2 ? 40 + 6 * Math.sin(K.rt * 20) : 32, { al: swapT < 2 ? 1 : .6 }); txt(GUN[nextGun].n, 1215, 390, 18, { body: true, c: swapT < 2 ? '#ffe23c' : '#aaa', max: 120 }); if (swapT < 2) txt(Math.ceil(swapT) + '', 1215, 430, 34, { c: '#ffe23c' });
    txt('wave ' + (wave + 1) + ' of 10', 110, 50, 32, { al: 'left', c: '#ffe23c', a: -.02 }); for (let i = 0; i < 6; i++) spr('j_heart', 400 + i * 40, 48, 36, { al: i < hearts ? 1 : .18, fps: 5 }); txt(Math.floor(K.score) + '', 1160, 50, 32, { al: 'right' });
    if (msg && msg.t < 2.5) txt(msg.s, 640, 380, 48, { out: '#000', alpha: Math.min(1, 2.5 - msg.t), c: '#ffe23c' });
  },
  title(t) { const V = g.createRadialGradient(640, 380, 100, 640, 380, 760); V.addColorStop(0, '#2a2204'); V.addColorStop(1, '#000'); g.fillStyle = V; g.fillRect(0, 0, W, H); const ks = Object.keys(GUN); ks.forEach((k, i) => { const a = t * 1.3 + i / ks.length * 6.283; spr(GUN[k].s, 930 + Math.cos(a) * 200, 370 + Math.sin(a) * 200, 60, { a: a + 1.57 }); }); spr('soul', 930, 370, 120, { fps: 9, t, mul: '#ffe23c' }); txt('Gun', 80, 150, 130, { al: 'left', out: '#000', a: -.04 }); txt('Roulette', 110, 262, 118, { al: 'left', c: '#ffe23c', out: '#000', a: -.04 }); },
  bot(dt) {
    const sm = SK >= 1 || R() < SK; let t = null, td = 1e9; for (const e of es) { const d = Math.hypot(e.x - P.x, e.y - P.y) - (FOE[e.k].boss ? 200 : 0) - (e.k === 'knight' && e.mode !== 'walk' ? 250 : 0); if (d < td && e.x > c[0] - 60 && e.x < c[0] + c[2] + 60 && e.y > c[1] - 60 && e.y < c[1] + c[3] + 60) { td = d; t = e; } }
    const G = GUN[gun]; if (t) { const d = Math.hypot(t.x - P.x, t.y - P.y), tt = d / G.v; P.a = Math.atan2(t.y + (t.vy || 0) * tt - P.y, t.x + (t.vx || 0) * tt - P.x) + (sm ? 0 : R(-.4, .4)); P.fire = gun === 'nuke' ? d > 260 : true; } else P.fire = false;
    let bv = { x: 0, y: 0 }, bs = 1e9; const want = gun === 'shotgun' || nextGun === 'shotgun' && swapT < 1.5 ? 160 : gun === 'nuke' || nextGun === 'nuke' && swapT < 1.5 ? 420 : 280;
    for (let i = -1; i < 8; i++) { const ox = i < 0 ? 0 : Math.cos(i * .785), oy = i < 0 ? 0 : Math.sin(i * .785); let s = Math.hypot(P.x + ox * 80 - 640, P.y + oy * 80 - 390) * .01;
      for (let k = 1; k <= 5; k++) { const tt = k * .08, x = P.x + ox * 330 * tt, y = P.y + oy * 330 * tt; if (x < c[0] + 30 || x > c[0] + c[2] - 30 || y < c[1] + 30 || y > c[1] + c[3] - 30) s += 3; for (const b of bl) { const d = Math.hypot(b.x + b.vx * tt - x, b.y + b.vy * tt - y); if (d < 40) s += (40 - d) / k; } for (const e of es) { const d = Math.hypot(e.x - x, e.y - y), r = FOE[e.k].r + 40; if (d < r) s += (r - d) * .5 / k; if (e.k === 'knight' && e.mode === 'aim') { const px = x - e.x, py = y - e.y, along = px * Math.cos(e.aa) + py * Math.sin(e.aa), perp = Math.abs(-px * Math.sin(e.aa) + py * Math.cos(e.aa)); if (along > 0 && perp < 60) s += 20; } } }
      if (t) s += Math.abs(Math.hypot(t.x - P.x - ox * 80, t.y - P.y - oy * 80) - want) * .01; if (s < bs) { bs = s; bv = { x: ox, y: oy }; } }
    if (sm && bs > 12 && (bv.x || bv.y)) P.wantDash = 1;
    K.botmv = sm ? bv : { x: Math.sin(K.t), y: Math.cos(K.t * .7) };
  }
});
function nuke(x, y, r, dm) { K.boom(x, y, r); K.shake(1); K.snd('bigboom', 1); for (const e of es) if (Math.hypot(e.x - x, e.y - y) < r + FOE[e.k].r) { e.hp -= dm; e.hurt = .2; if (e.hp <= 0 && !e.dead) kill(e); } if (Math.hypot(P.x - x, P.y - y) < r * .75) hurtMe('nuke'); }
function startWave() { const w = WAVES[wave]; queue = []; for (const k in w) for (let i = 0; i < w[k]; i++) queue.push(k); queue = K.shuffle(queue); const b = queue.findIndex(k => FOE[k].boss); if (b >= 0) queue.unshift(queue.splice(b, 1)[0]); qt = 1; phase = 'fight'; pt = 0; msg = { s: 'Wave ' + (wave + 1), t: 0 }; }
})();

// Life Sentence: Soul Prison, closest to the original.
// Heat is your life. Dashing burns heat but turns bullets round. Kills drop embers: go and get them.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const CC = ['#ff3b2a', '#ff3b2a', '#ff8a1e', '#ff8a1e', '#ffe23c', '#4ff0ff', '#4ff0ff', '#c07bff', '#c07bff', '#ffffff', '#ffffff'];
const SAY = ['', 'cold soul', 'hottish flame', 'hottish flame', 'hot stuff', 'really hot stuff', 'really hot stuff', 'really super hot stuff', 'really super hot stuff', 'super burning hot soul', 'super burning hot soul'];
const GUN = {
  pistol: { s: 'g_pistol', n: 'Pistol', d: 'Does what it says.', cd: .17, v: 950, dm: 1 },
  chunker: { s: 'g_chunker', n: 'Chunker', d: 'Three wide shots. Get close.', cd: .23, v: 860, dm: .75, sp: [-.24, 0, .24] },
  crossbow: { s: 'g_crossbow', n: 'Crossbow', d: 'Slow. Goes through everyone.', cd: .52, v: 1500, dm: 4.5, pierce: 1, kick: 160 },
  disc: { s: 'g_disc_gun', n: 'Disc gun', d: 'Comes back off the edges of the screen.', cd: .22, v: 800, dm: 1.1, bounce: 3 },
  duck: { s: 'g_duck', n: 'Duck', d: 'Shots chase whoever is nearest.', cd: .2, v: 560, dm: .9, home: 1 }
};
const UP = {
  bomb: ['Going out loud', 'Your dash ends in an explosion.'], deflect: ['Deflect', 'One bullet in three bounces off you.'], double: ['Two faced', 'Shoot behind you as well.'],
  extraHeat: ['Extra heat', 'Embers are worth double.'], passion: ['Passion', 'The hotter you are, the bigger your shots.'], pewpew: ['Pew pew', 'Shoot much faster.'],
  pity: ['Pity', 'Cheat death once.'], shysoul: ['Shy soul', 'You are smaller, so things miss.'], soullust: ['Soul lust', 'Embers come to you from anywhere.'],
  strongMind: ['Strong mind', 'Time slows after you get hit.'], will: ['Will', 'You stop cooling down by yourself.'], bombs: ['Mass bail', 'Every tenth kill clears the cell.']
};
const DAYS = [
  { t: 'Day one', s: 'They sent the dinosaurs', c: [330, 200, 620, 400], q: { dino: 9 }, cap: 3 },
  { t: 'Day two', s: 'Mind the gaps in the wall', c: [380, 180, 520, 430], q: { dino: 6, knight: 8 }, cap: 5 },
  { t: 'Day three', s: 'Fish day', c: [270, 250, 740, 300], q: { princess: 8, dino: 6, knight: 4 }, cap: 5 },
  { t: 'Day four', s: 'Your lawyer is a mug', c: [340, 210, 600, 420], q: { cup: 1 }, cap: 1 },
  { t: 'Day five', s: 'Breakfast', c: [400, 170, 480, 440], q: { toaster: 8, horse: 6, dino: 5 }, cap: 6 },
  { t: 'Day six', s: 'The walls are moving', c: [340, 220, 600, 360], q: { galaga: 22, knight: 8 }, cap: 9, drift: 1 },
  { t: 'Day seven', s: 'Everyone wants a word', c: [300, 200, 680, 400], q: { dino: 6, princess: 6, toaster: 5, horse: 5, knight: 6, galaga: 8 }, cap: 8, drift: .6 },
  { t: 'The verdict', s: 'All rise', c: [320, 230, 640, 420], q: { galga: 1 }, cap: 1 }
];
const HP = { dino: 5, knight: 4, princess: 6, toaster: 6, horse: 7, galaga: 2, cup: 190, galga: 330 }, SC = { dino: 100, knight: 120, princess: 150, toaster: 150, horse: 160, galaga: 50, cup: 2000, galga: 5000 };
const RAD = { dino: 46, knight: 40, princess: 46, toaster: 36, horse: 46, galaga: 28, cup: 74, galga: 96 };
let P, c, ct, es, bl, my, em, eggs, day, queue, qt, phase, pt, offer, ups, gun, dead, boss, kills, ban, clock, hist, moved;
const has = u => ups.includes(u), rP = () => has('shysoul') ? 9 : 14, heat = () => K.clamp(Math.ceil(P.h), 1, 10), col = () => CC[heat()];
function shot(x, y, a, v, o = {}) { if (bl.length < 420) bl.push(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 10, l: 7 }, o)); }
function ring(x, y, n, v, off = 0, o) { for (let i = 0; i < n; i++) shot(x, y, off + i / n * 6.283, v, o); }
function startDay() { const d = DAYS[day]; ct = d.c.slice(); phase = 'fight'; queue = []; for (const k in d.q) for (let i = 0; i < d.q[k]; i++) queue.push(k); queue = K.shuffle(queue); qt = 1.7; ban = { t: 0, a: d.t, b: d.s }; K.snd(d.cap === 1 ? 'thunder' : 'metal', .8); bl = []; eggs = []; }
function spawn(k) {
  const e = { k, hp: HP[k], max: HP[k], x: 0, y: 0, t: R(.8, 1.6), ph: R(6), hurt: 0, born: K.t, n: 0 }, L = R() < .5; e.L = L;
  if (k === 'dino') { e.x = L ? -80 : W + 80; e.y = R(c[1] + 60, c[1] + c[3] - 50); e.d = L ? 1 : -1; e.t = R(.5, 1); }
  else if (k === 'knight') { e.x = L ? -60 : W + 60; e.y = P.y; }
  else if (k === 'princess') { e.x = R(c[0], c[0] + c[2]); e.top = R() < .6; e.y = e.top ? -90 : H + 90; }
  else if (k === 'toaster') { e.x = pick([c[0] + 60, c[0] + c[2] - 60]); e.y = pick([c[1] + 60, c[1] + c[3] - 60]); if (Math.hypot(e.x - P.x, e.y - P.y) < 200) e.x = 2 * c[0] + c[2] - e.x; e.warn = .9; }
  else if (k === 'horse') { e.x = L ? -80 : W + 80; e.y = c[1] - 70; e.d = L ? 1 : -1; }
  else if (k === 'galaga') { e.x = c[0] + R(40, c[2] - 40); e.y = -60; e.hx = e.x; e.hy = c[1] - R(50, 120); e.mode = 'in'; }
  else { e.x = 640; e.y = -150; boss = e; e.mode = 'in'; e.t = 1.6; }
  es.push(e);
}
function harm(e, dm, x, y) {
  if (e.gone || e.mode === 'in' && e.max > 50) return; e.hp -= dm; e.hurt = .09; K.burst(x, y, 3, ['#fff', col()], { v: 260, r: 5 }); K.snd('hit2', .35);
  if (e.max > 50 && (e.shed = (e.shed || 0) + dm) > 7) { e.shed = 0; em.push({ x: e.x, y: e.y, vx: R(-200, 200), vy: R(100, 420), t: 8 }); }
  if (e.hp <= 0) { e.gone = true; kills++; K.score += SC[e.k] * (heat() >= 9 ? 2 : 1); K.pop(SC[e.k] * (heat() >= 9 ? 2 : 1), e.x, e.y - 40, heat() >= 9 ? '#fff' : '#ffe23c', 26); K.boom(e.x, e.y, e.max > 50 ? 200 : 62); K.stop(.05); for (let i = 0; i < (e.max > 50 ? 14 : e.k === 'galaga' ? 1 : 3); i++) em.push({ x: e.x, y: e.y, vx: R(-260, 260), vy: R(-260, 260), t: 8 });
    if (has('bombs') && kills % 10 === 0) { K.ring(P.x, P.y, 700, '#ffe23c', .6, 14); bl.forEach(b => em.length < 60 && R() < .15 && em.push({ x: b.x, y: b.y, vx: 0, vy: 0, t: 6 })); bl = []; es.forEach(o => { if (!o.gone && o !== e) harm(o, 5, o.x, o.y); }); K.pop('case dismissed', P.x, P.y - 60, '#ffe23c', 34); }
    if (e === boss) { boss = null; bl = []; eggs = []; queue = []; K.slow(.2, 1.3); K.shake(1); } }
}
function hurt() {
  if (P.inv > 0 || dead) return; if (has('deflect') && R() < 1 / 3) { P.inv = .25; K.snd('clang'); K.ring(P.x, P.y, 60); K.pop('nope', P.x, P.y - 30); return; }
  P.h -= 2; P.inv = 1.05; K.shake(.6); K.stop(.1); K.snd('pain', .8); K.burst(P.x, P.y, 20, ['#ff3b2a', '#4ff0ff'], { v: 520 }); K.ring(P.x, P.y, 100, '#ff3b2a'); if (has('strongMind')) K.slow(.4, .9);
  for (const b of bl) if (Math.hypot(b.x - P.x, b.y - P.y) < 130) b.l = 0;
  if (P.h <= 0) { if (has('pity')) { ups.splice(ups.indexOf('pity'), 1); P.h = 5; P.inv = 2.5; bl = []; K.pop('pity', P.x, P.y - 50, '#4ff0ff', 54); K.ring(P.x, P.y, 420, '#4ff0ff', .6); return; } P.h = 0; dead = 1; K.slow(.3, 1); K.boom(P.x, P.y, 80); }
}
function fire(dt) {
  P.cd -= dt; const a = P.a = K.ang(P, K.m); if (!K.m.down || P.cd > 0) return; const q = GUN[gun], hot = heat(); P.cd = q.cd / (.72 + hot * .055) / (has('pewpew') ? 1.45 : 1); P.kick = 1;
  const one = a => my.push({ x: P.x + Math.cos(a) * 30, y: P.y + Math.sin(a) * 30, vx: Math.cos(a) * q.v, vy: Math.sin(a) * q.v, dm: q.dm * (has('passion') ? 1 + hot * .05 : 1), r: (q.pierce ? 9 : 8) * (has('passion') ? 1 + hot * .1 : 1), l: 1.6, pierce: q.pierce || hot >= 9, bounce: q.bounce || 0, home: q.home, hit: [], c: col() });
  (q.sp || [0]).forEach(s => { one(a + s + R(-.02, .02)); if (has('double')) one(a + 3.1416 + s); }); P.vx -= Math.cos(a) * (q.kick || 40); P.vy -= Math.sin(a) * (q.kick || 40); K.snd(gun === 'duck' ? 'shot' : gun === 'crossbow' ? 'bow' : 'shot', .3); K.shake(q.pierce ? .14 : .035);
}
function ai(e, dt) {
  e.t -= dt; const a = K.ang(e, P), hard = 1 + day * .07;
  if (e.k === 'dino') { e.x += e.d * 215 * hard * dt; if (e.x > c[0] + 20 && e.x < c[0] + c[2] - 20 && e.t <= 0) { e.t = .85; eggs.push({ x: e.x - e.d * 30, y: e.y + 26, t: 1.35 }); K.snd('boing', .25, 1.6); } if (e.x < -120 || e.x > W + 120) { e.d *= -1; e.y = R(c[1] + 60, c[1] + c[3] - 50); } }
  else if (e.k === 'knight') { const hx = e.L ? c[0] - 130 : c[0] + c[2] + 130; e.x = K.ease(e.x, hx, 3, dt); if (e.mode !== 'aim') { e.y = K.ease(e.y, P.y, 2.4, dt); if (e.t <= 0) { e.mode = 'aim'; e.t = .65; e.ay = e.y; } } else if (e.t <= 0) { e.mode = ''; e.t = 1.5 / hard; shot(e.x, e.y, e.L ? 0 : Math.PI, 980, { lance: 1, r: 13 }); K.snd('swish', .5); } }
  else if (e.k === 'princess') { e.y = K.ease(e.y, e.top ? c[1] - 95 : c[1] + c[3] + 80, 3, dt); e.x = K.clamp(e.x + Math.sin(K.t * .9 + e.ph) * 90 * dt, c[0] - 40, c[0] + c[2] + 40); if (e.t <= 0) { e.t = 1.9 / hard; for (let i = -1; i < 2; i++) shot(e.x, e.y, a + i * .3, 250, { fish: 1, r: 15, cu: i * -.5 }); K.snd('swish2', .5); e.throw = .4; } e.throw = (e.throw || 0) - dt; }
  else if (e.k === 'toaster') { if (e.warn > 0) { e.warn -= dt; return; } if (e.t <= 0) { e.t = 1.6 / hard; for (let i = -2; i < 3; i++) shot(e.x, e.y - 10, a + i * .2, 270); K.snd('boing', .5); e.jump = 1; } e.jump = K.ease(e.jump || 0, 0, 6, dt); }
  else if (e.k === 'horse') { e.x += e.d * 150 * dt; e.y = c[1] - 74 + Math.sin(K.t * 3 + e.ph) * 14; if (e.x > c[0] && e.x < c[0] + c[2] && e.t <= 0) { e.t = .16; shot(e.x + e.d * 26, e.y + 10, Math.PI / 2 + R(-.14, .14), 250, { r: 8 }); e.n++; if (e.n % 7 === 0) e.t = .8; } if (e.x < -120 || e.x > W + 120) e.d *= -1; }
  else if (e.k === 'galaga') { if (e.mode === 'in') { e.y = K.ease(e.y, e.hy, 4, dt); if (e.t < 0) { e.mode = 'hold'; e.t = R(.6, 3); } } else if (e.mode === 'hold') { e.x = e.hx + Math.sin(K.t * 1.4) * 60; if (e.t <= 0) { e.mode = 'dive'; e.a = a; e.t = 3; K.snd('miss', .6); } } else { e.a += K.clamp(K.angd(e.a, a), -1, 1) * 1.5 * dt; e.x += Math.cos(e.a) * 330 * dt; e.y += Math.sin(e.a) * 330 * dt; e.n += dt; if (e.n > .5) { e.n = 0; shot(e.x, e.y, a, 240); } if (e.t <= 0 || e.y > H + 60) { e.mode = 'in'; e.y = -60; e.t = 1; } } }
  else bossAi(e, dt, a);
}
function bossAi(e, dt, a) {
  const q = e.hp / e.max, fast = q < .5 ? 1.35 : 1; if (e.mode === 'in') { e.y = K.ease(e.y, c[1] - 70, 2.4, dt); if (e.t <= 0) { e.mode = 'a'; e.t = 4; } return; }
  e.n += dt * fast; const next = (m, t) => { e.mode = m; e.t = t; e.n = 0; e.k1 = 0; };
  if (e.k === 'cup') {
    if (e.mode === 'a') { e.x = 640 + Math.sin(K.t * 1.2) * 230; e.y = K.ease(e.y, c[1] - 60, 4, dt); if (e.n > .07) { e.n = 0; e.k1++; shot(e.x, e.y + 40, Math.PI / 2 + Math.sin(e.k1 * .13) * 1.15, 300, { r: 9 }); } if (e.t <= 0) next('b', 1.0); }
    else if (e.mode === 'b') { e.x = K.ease(e.x, P.x, 5, dt); e.y = K.ease(e.y, c[1] - 130, 5, dt); if (e.t <= 0) { next('c', .42); e.ty = P.y; e.sy = e.y; K.snd('swish'); } }
    else if (e.mode === 'c') { e.y = K.lerp(e.sy, e.ty, Math.pow(1 - e.t / .42, 2)); if (e.t <= 0) { ring(e.x, e.y, q < .5 ? 22 : 16, 260); ring(e.x, e.y, 10, 170, .2); K.shake(.7); K.snd('smack', 1); K.ring(e.x, e.y, 180, '#fff', .4, 12); next('d', .9); } }
    else if (e.mode === 'd') { if (e.t <= 0) { e.r = (e.r || 0) + 1; e.r % 3 ? next('b', .8) : next('e', 3); } }
    else { e.x = K.ease(e.x, 640, 3, dt); e.y = K.ease(e.y, c[1] - 60, 3, dt); if (e.n > .55) { e.n = 0; for (let i = -3; i < 4; i++) shot(e.x, e.y + 20, a + i * .19, 330); K.snd('laser', .4); } if (e.t <= 0) next('a', 4); }
  } else {
    if (e.mode === 'a') { e.x = 640 + Math.sin(K.t * .8) * 160; e.y = K.ease(e.y, c[1] - 60, 3, dt); if (e.n > .11) { e.n = 0; e.k1++; for (let i = 0; i < 3; i++) shot(e.x, e.y + 20, e.k1 * .19 + i * 2.094, 215); } if (e.t <= 0) next('b', 3.6); }
    else if (e.mode === 'b') { ct[2] = 380; ct[3] = 300; ct[0] = 450 + Math.sin(K.t * 1.1) * 190; ct[1] = 280; if (e.n > .8) { e.n = 0; ring(e.x, e.y + 20, 14, 200, R(6)); K.snd('laser', .4); } if (e.t <= 0) { ct = DAYS[day].c.slice(); next('c', 3.4); e.n = .7; } }
    else if (e.mode === 'c') { if (e.n > .85) { e.n = 0; const v = R() < .5; e.beam = (e.beam || []); for (let i = -1; i < 2; i++) e.beam.push({ v, p: (v ? P.x : P.y) + i * 130 + R(-20, 20), t: 1.05 }); K.snd('ghost', .5); } if (e.t <= 0) next('d', 2); }
    else { if (e.k1 < 4 && e.n > .3) { e.n = 0; e.k1++; spawn('galaga'); } if (e.t <= 0) next('a', 4.4); }
    for (const b of e.beam || []) { b.t -= dt; if (b.t < .25 && !b.f) { b.f = 1; K.snd('zap', .7); K.shake(.25); } if (b.t < .25 && Math.abs((b.v ? P.x : P.y) - b.p) < 24) hurt(); } e.beam = (e.beam || []).filter(b => b.t > 0);
  }
}
function take(i) { const o = offer[i]; if (!o) return; if (GUN[o]) gun = o; else ups.push(o); P.h = Math.min(10, P.h + 2); K.snd('powerup', .8); day++; startDay(); }
function dash() { if (P.dash > 0 || P.dcd > 0) return; if (P.h <= 1.5) { K.pop('too cold', P.x, P.y - 34, '#4ff0ff', 24); return; } const v = K.mv(); let a = Math.hypot(v.x, v.y) > .1 ? Math.atan2(v.y, v.x) : K.ang(P, K.m); P.h -= 1; P.dash = .17; P.dcd = .4; P.da = a; P.inv = Math.max(P.inv, .3); K.snd('swish', .8); K.snd('burn', .5); K.ring(P.x, P.y, 60, col()); }
K.game({
  id: 'sentence', tag: 'Stay hot. Stay in the box.', name: 'Life Sentence', font: 'Dirty', hot: '#ff8a1e', music: 'm_soul', stick: true, touchAct: 'dash',
  sprites: ['soul', 'dino', 'egg', 'eggcracked', 'eggopen', 'knight', 'lance', 'teaprincess', 'fish', 'toaster', 'horse', 'galaga', 'cuphead', 'galgabody', 'head2', 'head3', 'head4', 'halo', 'sp_flame', ...Object.values(GUN).map(q => q.s), ...Object.keys(UP).map(u => 'up_' + u)],
  how: [['w a s d', 'move. Mouse aims, hold to shoot'], ['heat', 'is your life. Hot souls shoot faster'], ['space', 'burn heat to dash and turn bullets round'], ['embers', 'drop from kills. Go and fetch them']],
  start() { P = { x: 640, y: 400, vx: 0, vy: 0, h: 6, inv: 1, cd: 0, dash: 0, dcd: 0, a: 0, kick: 0 }; c = [560, 360, 160, 80]; es = []; bl = []; my = []; em = []; eggs = []; ups = []; gun = 'pistol'; day = 0; dead = 0; boss = null; kills = 0; clock = 0; hist = []; startDay(); },
  update(dt) {
    if (ban) { ban.t += dt; if (ban.t > 2.3) ban = null; } for (let i = 0; i < 4; i++) c[i] = K.ease(c[i], ct[i] + (DAYS[day].drift && phase === 'fight' ? (i === 0 ? Math.sin(K.t * .7) * 130 * DAYS[day].drift : i === 1 ? Math.sin(K.t * .93) * 50 * DAYS[day].drift : i === 2 ? Math.sin(K.t * .5) * 60 : 0) : 0), 3.2, dt);
    if (dead) { dead -= dt; if (dead <= 0) K.over({ title: 'Guilty', line: 'You went cold on ' + DAYS[day].t.toLowerCase() + ', with ' + kills + ' more crimes on your record.', tip: 'dash into bullets, not away from them. Anything you touch flies back at them.' }); return; }
    if (phase === 'pick') { pt += dt; for (let i = 0; i < 3; i++) if (K.hit('' + (i + 1))) return take(i); return; } if (phase === 'won') { pt += dt; if (pt > 2) { K.score += Math.ceil(P.h) * 200; K.over({ win: true, title: 'Innocent', line: 'You have been proved innocent of the crime. You are now guilty of ' + kills + ' others. Court is closed.' }); } }
    clock += dt; const v = K.mv(), sp = 350; P.dcd -= dt; if (K.hit('act') || K.m.rhit) dash();
    if (P.dash > 0) { P.dash -= dt; P.vx = Math.cos(P.da) * 1500; P.vy = Math.sin(P.da) * 1500; hist.push({ x: P.x, y: P.y, t: .25, c: col() }); for (const b of bl) if (Math.hypot(b.x - P.x, b.y - P.y) < 74) { b.l = 0; const e = es.filter(e => !e.gone).sort((x, y) => K.dist(x, b) - K.dist(y, b))[0], a = e ? K.ang(b, e) : R(6.3); my.push({ x: b.x, y: b.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, dm: 1.6, r: 11, l: 1.4, hit: [], c: '#fff', home: 1 }); K.score += 5; } if (P.dash <= 0) { P.vx *= .2; P.vy *= .2; if (has('bomb')) { K.boom(P.x, P.y, 110); es.forEach(e => { if (!e.gone && K.dist(e, P) < 150) harm(e, 5, e.x, e.y); }); bl.forEach(b => { if (K.dist(b, P) < 140) b.l = 0; }); } } }
    else { P.vx = K.ease(P.vx, v.x * sp, 16, dt); P.vy = K.ease(P.vy, v.y * sp, 16, dt); }
    P.x = K.clamp(P.x + P.vx * dt, c[0] + 22, c[0] + c[2] - 22); P.y = K.clamp(P.y + P.vy * dt, c[1] + 24, c[1] + c[3] - 20); P.inv -= dt; P.kick = K.ease(P.kick, 0, 14, dt); if (!has('will') && P.h > 3 && phase === 'fight') P.h -= dt * .07 * P.h; fire(dt);
    if (phase === 'fight') { qt -= dt; if (qt <= 0 && queue.length && es.length < DAYS[day].cap + (day > 0 ? 0 : 0)) { spawn(queue.pop()); qt = R(.35, 1.1); } if (!queue.length && !es.length) { if (day === DAYS.length - 1) { phase = 'won'; pt = 0; bl = []; } else { phase = 'rest'; pt = 0; eggs = []; } } }
    if (phase === 'rest') { pt += dt; bl.forEach(b => b.l -= dt * 6); em.forEach(e => e.pull = 1); if (pt > 1.5) { phase = 'pick'; pt = 0; const gs = K.shuffle(Object.keys(GUN).filter(q => q !== gun && q !== 'pistol')), us = K.shuffle(Object.keys(UP).filter(u => !has(u))); offer = day % 2 ? us.slice(0, 3) : K.shuffle([gs[0], us[0], us[1]]); bl = []; my = []; } }
    for (const e of es) { e.hurt -= dt; ai(e, dt); if (!e.gone && Math.hypot(e.x - P.x, e.y - P.y) < RAD[e.k] * .7 + rP() && !(e.warn > 0) && P.dash <= 0) hurt(); } es = es.filter(e => !e.gone);
    for (const e of eggs) { e.t -= dt; if (e.t <= 0 && !e.done) { e.done = 1; ring(e.x, e.y, day > 3 ? 9 : 7, 195, R(6)); K.snd('chestbreak', .4, 1.5); K.burst(e.x, e.y, 8); } } eggs = eggs.filter(e => e.t > -.5 && !e.broke);
    for (const b of bl) { if (b.cu) { const a = b.cu * dt, x = b.vx; b.vx = x * Math.cos(a) - b.vy * Math.sin(a); b.vy = x * Math.sin(a) + b.vy * Math.cos(a); } b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; if (b.x < -80 || b.x > W + 80 || b.y < -90 || b.y > H + 80) b.l = 0; if (b.l > 0 && P.inv <= 0) { const d = Math.hypot(b.x - P.x, b.y - P.y); if (d < b.r * .8 + rP()) { b.l = 0; hurt(); } else if (d < b.r + 34 && !b.gz) { b.gz = 1; P.h = Math.min(10, P.h + .07); K.score += 2; K.burst(b.x, b.y, 2, col(), { r: 4, v: 160 }); } } } bl = bl.filter(b => b.l > 0);
    for (const b of my) { b.l -= dt; if (b.home) { const e = es.filter(e => !e.gone).sort((x, y) => K.dist(x, b) - K.dist(y, b))[0]; if (e) { const a = Math.atan2(b.vy, b.vx), v = Math.hypot(b.vx, b.vy), q = a + K.clamp(K.angd(a, K.ang(b, e)), -7 * dt, 7 * dt); b.vx = Math.cos(q) * v; b.vy = Math.sin(q) * v; } } b.x += b.vx * dt; b.y += b.vy * dt; if (b.bounce > 0) { if (b.x < 14 && b.vx < 0 || b.x > W - 14 && b.vx > 0) { b.vx *= -1; b.bounce--; b.hit = []; b.l = Math.max(b.l, 1); K.snd('clang', .15); } if (b.y < 14 && b.vy < 0 || b.y > H - 14 && b.vy > 0) { b.vy *= -1; b.bounce--; b.hit = []; b.l = Math.max(b.l, 1); K.snd('clang', .15); } }
      for (const e of es) if (!e.gone && !b.hit.includes(e) && Math.hypot(e.x - b.x, e.y - b.y) < RAD[e.k] + b.r) { harm(e, b.dm, b.x, b.y); b.hit.push(e); if (!b.pierce) { b.l = 0; break; } } if (b.l > 0) for (const e of eggs) if (!e.done && Math.hypot(e.x - b.x, e.y - b.y) < 26) { e.broke = 1; K.burst(e.x, e.y, 10); K.snd('squash', .5); K.score += 20; if (R() < .35) em.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: 6 }); if (!b.pierce) b.l = 0; } if (b.x < -40 || b.x > W + 40 || b.y < -80 || b.y > H + 40) b.l = 0; } my = my.filter(b => b.l > 0);
    for (const e of em) { e.t -= dt; const d = K.dist(e, P), a = K.ang(e, P); if (d < 150 || has('soullust') || e.pull) { const f = 520 + 60000 / (d + 30); e.x += Math.cos(a) * f * dt; e.y += Math.sin(a) * f * dt; } e.vx = K.ease(e.vx, 0, 3, dt); e.vy = K.ease(e.vy, 0, 3, dt); e.x += e.vx * dt; e.y += e.vy * dt; if (d > 160) { e.x = K.ease(e.x, K.clamp(e.x, c[0] + 26, c[0] + c[2] - 26), 5, dt); e.y = K.ease(e.y, K.clamp(e.y, c[1] + 26, c[1] + c[3] - 26), 5, dt); } if (d < 26) { e.t = 0; const o = heat(); P.h = Math.min(10, P.h + (has('extraHeat') ? .7 : .35)); K.snd('collect', .3, 1 + P.h * .05); K.score += 10; if (heat() > o && SAY[heat()] !== SAY[o]) { K.pop(SAY[heat()], P.x, P.y - 50, col(), 34); K.ring(P.x, P.y, 80, col()); } } } em = em.filter(e => e.t > 0);
    for (const h of hist) h.t -= dt; hist = hist.filter(h => h.t > 0);
  },
  draw() {
    const cc = col(); g.globalAlpha = .13; g.fillStyle = cc; g.fillRect(0, 0, W, H); g.globalAlpha = 1; const V = g.createRadialGradient(640, 380, 200, 640, 380, 760); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = V; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(...c); K.box(c[0], c[1], c[2], c[3], { w: 7, j: 7, step: 48 });
    for (const e of es) if (e.k === 'knight' && e.mode === 'aim') { g.globalAlpha = .35 + .25 * Math.sin(K.rt * 26); g.fillStyle = '#ff3b2a'; g.fillRect(e.L ? e.x : 0, e.y - 5, e.L ? W : e.x, 10); g.globalAlpha = 1; }
    if (boss && boss.k === 'cup' && boss.mode === 'b') { g.globalAlpha = .4; K.circ(boss.x, P.y, 74, { c: '#ff3b2a' }); g.globalAlpha = 1; }
    for (const b of (boss && boss.beam) || []) { const f = b.t < .25; g.globalAlpha = f ? 1 : .3 + .2 * Math.sin(K.rt * 30); g.fillStyle = f ? '#fff' : '#ff3b2a'; const w = f ? 46 * (b.t / .25) : 6; b.v ? g.fillRect(b.p - w / 2, 0, w, H) : g.fillRect(0, b.p - w / 2, W, w); g.globalAlpha = 1; }
    for (const e of eggs) spr(e.done ? 'eggopen' : e.t < .45 ? 'eggcracked' : 'egg', e.x + (e.t < .45 && !e.done ? R(-3, 3) : 0), e.y, e.done ? 46 : 42, { al: e.done ? 1 + e.t * 2 : 1 });
    for (const e of em) spr('sp_flame', e.x, e.y, 30 + 5 * Math.sin(K.t * 9 + e.x), { al: e.t < 2 ? .4 + .6 * Math.abs(Math.sin(K.t * 10)) : 1 });
    for (const e of es) foe(e);
    for (const b of my) { const a = Math.atan2(b.vy, b.vx); g.save(); g.translate(b.x, b.y); g.rotate(a); g.fillStyle = b.c; g.beginPath(); g.ellipse(-b.r, 0, b.r * 2.4, b.r * .85, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, b.r, b.r * .5, 0, 0, 7); g.fill(); g.restore(); }
    for (const h of hist) spr('soul', h.x, h.y, 52, { tint: h.c, al: h.t * 2.4 });
    if (!dead && !(P.inv > 0 && P.dash <= 0 && Math.floor(K.rt * 18) % 2)) { const s = (has('shysoul') ? 40 : 54) + heat() * 1.4; g.globalAlpha = .2; g.fillStyle = cc; g.beginPath(); g.arc(P.x, P.y, s * (.75 + .06 * Math.sin(K.rt * 12)), 0, 7); g.fill(); g.globalAlpha = 1; spr('soul', P.x, P.y - 6, s, { mul: cc, fps: 9, a: K.clamp(-P.vx * .0006, -.4, .4) }); const l = Math.cos(P.a) < 0; g.save(); g.translate(P.x + Math.cos(P.a) * (27 - P.kick * 12), P.y + Math.sin(P.a) * (27 - P.kick * 12)); g.rotate(P.a); g.scale(1, l ? -1 : 1); spr(GUN[gun].s, 0, 0, 27, { a: -P.kick * .4, f: P.kick > .5 ? 1 : 0 }); g.restore(); }
    for (const b of bl) { if (b.lance) { spr('lance', b.x, b.y, 28, { fx: b.vx < 0 }); continue; } if (b.fish) { spr('fish', b.x, b.y, 44, { a: K.t * 6 }); continue; } g.fillStyle = '#000'; g.beginPath(); g.arc(b.x, b.y, b.r + 4, 0, 7); g.fill(); g.fillStyle = '#ff3b2a'; g.beginPath(); g.arc(b.x, b.y, b.r + 1, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r * .55, 0, 7); g.fill(); }
    K.drawFx();
    // heat, written big, with a bar drawn like a burning line
    txt(SAY[heat()], 40, 52, 46, { al: 'left', c: cc, out: '#000' }); K.line([[42, 92], [342, 92]], { c: '#444', w: 6, seed: 4 }); K.line([[42, 92], [42 + 300 * Math.max(.01, P.h / 10), 92]], { c: cc, w: 13, seed: 4, j: 4, step: 22 }); spr('sp_flame', 42 + 300 * P.h / 10, 84, 44);
    txt(K.score + '', 1240, 50, 50, { al: 'right' }); txt(DAYS[day].t, 1240, 96, 28, { al: 'right', c: '#bbb' }); ups.forEach((u, i) => spr('up_' + u, 62 + i * 52, 676, 42, { al: .85 }));
    if (boss) { const u = boss.hp / boss.max; K.line([[330, 690], [950, 690]], { w: 6, c: '#444', seed: 2 }); K.line([[330, 690], [330 + 620 * Math.max(0, u), 690]], { w: 14, c: '#ff3b2a', seed: 2, j: 5, step: 26 }); }
    if (ban) { const u = K.back(ban.t * 3), al = Math.min(1, (2.3 - ban.t) * 2); txt(ban.a, 640, c[1] + c[3] * .4, 88 * u, { out: '#000', alpha: al, a: -.02 }); txt(ban.b, 640, c[1] + c[3] * .4 + 66, 30, { body: true, out: '#000', alpha: al }); }
    if (phase === 'pick') { K.shade(.86); txt('Something to help you cope', 640, 96, 56); offer.forEach((o, i) => { const u = K.back(pt * 2.4 - i * .2), x = 270 + i * 370, y = 370 + (1 - u) * 520 + (i === 1 ? -20 : 10), ov = Math.abs(K.m.x - x) < 158 && Math.abs(K.m.y - y) < 190, q = GUN[o]; g.save(); g.translate(x, y); g.rotate(ov ? 0 : [-.035, .015, .03][i]); g.scale(ov ? 1.06 : 1, ov ? 1.06 : 1); K.line([[-150, -184], [154, -178], [146, 184], [-156, 178]], { close: true, fill: ov ? '#24120a' : '#000', c: ov ? '#ff8a1e' : '#fff', w: 6, j: 6, seed: i + 2 }); q ? spr(q.s, 0, -74, 104) : spr('up_' + o, 0, -72, 160, { a: Math.sin(K.rt * 2 + i) * .04 }); txt(q ? q.n : UP[o][0], 0, 46, 40, { max: 280 }); K.wrap(q ? q.d : UP[o][1], 0, 96, 24, 262); g.restore(); if (K.btn('t' + i, 'take', x, y + 236, 124, 50, { size: 30 }) || ov && K.m.ui) { K.m.ui = false; take(i); } }); }
  },
  title(t) { g.globalAlpha = .16; g.fillStyle = '#ff5a1e'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; K.box(640, 90, 560, 540, { w: 9, j: 9 }); spr('soul', 930, 370 + Math.sin(t * 2) * 10, 420, { mul: '#ff8a1e', fps: 7 }); spr('g_pistol', 1120, 440, 120, { a: -.2 + Math.sin(t * 2) * .05 }); spr('dino', 700 + ((t * 90) % 700) - 100, 606, 140); for (let i = 0; i < 7; i++) { const a = t * .5 + i * .9; K.circ(930 + Math.cos(a) * 250, 360 + Math.sin(a) * 210, 13, { fill: '#ff3b2a', c: '#000' }); } g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 600, H); txt('soul prison', 74, 84, 46, { al: 'left' }); txt('Life', 70, 176, 128, { al: 'left', c: '#ff8a1e', out: '#000' }); txt('Sentence', 90, 286, 118, { al: 'left', out: '#000' });  },
  bot(dt) {
    if (phase === 'pick') { if (pt > (K.TEST ? .3 : 1.6)) take(RI(0, 2)); return; } const e = es.filter(e => !e.gone).sort((a, b) => K.dist(a, P) - K.dist(b, P))[0]; K.m.down = !!e; if (e) { K.m.x = e.x; K.m.y = e.y; } let bx = 0, by = 0, bs = 1e9; for (let i = 0; i < 9; i++) { const a = i / 8 * 6.283, s = i === 8 ? 0 : 1, vx = Math.cos(a) * s, vy = Math.sin(a) * s, X = K.clamp(P.x + vx * 90, c[0] + 24, c[0] + c[2] - 24), Y = K.clamp(P.y + vy * 90, c[1] + 24, c[1] + c[3] - 24); let k = Math.hypot(X - c[0] - c[2] / 2, Y - c[1] - c[3] / 2) * .12; for (const b of bl) { for (const T of [.12, .26]) { const d = Math.hypot(b.x + b.vx * T - K.lerp(P.x, X, T / .26), b.y + b.vy * T - K.lerp(P.y, Y, T / .26)); if (d < 75) k += (75 - d) * 6; } } for (const o of es) { const d = Math.hypot(o.x - X, o.y - Y); if (d < 130) k += (130 - d) * 5; if (o.k === 'knight' && o.mode === 'aim' && Math.abs(o.y - Y) < 40) k += 200; } for (const o of em) k += Math.min(60, Math.hypot(o.x - X, o.y - Y) * .12); if (k < bs) { bs = k; bx = vx; by = vy; } } K.botmv = { x: bx, y: by }; if (bs > 330 && P.h > 3 && R() < .3) K.press('act');
  }
});
function foe(e) {
  const j = e.hurt > 0 ? R(-4, 4) : 0, t = { t: K.t + e.ph, tint: e.hurt > .03 ? '#fff' : null }, x = e.x + j;
  if (e.k === 'dino') spr('dino', x, e.y, 112, { ...t, fx: e.d < 0, fps: 12 }); else if (e.k === 'knight') { spr('knight', x, e.y, 124, { ...t, fx: !e.L }); if (e.mode === 'aim') spr('lance', x + (e.L ? 60 : -60), e.y, 28, { fx: !e.L }); }
  else if (e.k === 'princess') spr('teaprincess', x, e.y, 138, { ...t, fx: P.x < e.x, fps: 10 }); else if (e.k === 'toaster') { if (e.warn > 0) { K.circ(e.x, e.y, 40 * (1 - e.warn * .6), { c: '#ff3b2a' }); return; } spr('toaster', x, e.y - e.jump * 34, 84, { ...t, sy: 1 + e.jump * .3 }); }
  else if (e.k === 'horse') spr('horse', x, e.y, 124, { ...t, fx: e.d < 0 }); else if (e.k === 'galaga') spr('galaga', x, e.y, 50, { ...t, a: e.mode === 'dive' ? e.a - 1.57 : Math.sin(K.t * 5 + e.ph) * .15 });
  else if (e.k === 'cup') { const s = e.mode === 'd' && e.t > .7 ? 1.3 : 1; spr('cuphead', x, e.y, 176, { ...t, a: e.mode === 'a' ? Math.sin(K.t * 1.2) * .5 : e.mode === 'c' ? .1 : 0, sx: s, sy: 1 / s }); }
  else { spr('galgabody', x, e.y - 20, 230, t); spr(e.hurt > 0 ? 'head3' : e.mode === 'a' ? 'head2' : 'head4', x - 4, e.y - 46, 92, { a: Math.sin(K.t * 3) * .1, tint: '#000' }); spr('halo', x, e.y - 158 + Math.sin(K.t * 3) * 6, 46); }
}
})();

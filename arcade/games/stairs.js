// Hold the Stairs: a Madcrawl defence game. Everything on the floor wants to go down your stairs.
// Build rocks to make them walk further, hunters to shoot them, traps and barrels. Clever ones walk round your hunters.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const C = 15, N = 8, T = 70, OX = 24, OY = 118, EX = C - 1, EY = 3;
const px = x => OX + x * T + T / 2, py = y => OY + y * T + T / 2;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const MOB = {   // hp, tiles a second, gold, lives it takes, how it finds the stairs
  rat: { hp: 3, v: 1.8, g: 2, l: 1, h: 52, smart: 0 }, goblin: { hp: 6, v: 1.05, g: 4, l: 1, h: 78, smart: 1 }, skeleton: { hp: 7, v: .85, g: 5, l: 1, h: 80, smart: 1, up: 1 },
  bat: { hp: 3, v: 1.25, g: 3, l: 1, h: 50, fly: 1 }, boar: { hp: 10, v: 1.4, g: 6, l: 2, h: 66, charge: 1 }, goblin_bomber: { hp: 6, v: .9, g: 7, l: 1, h: 80, smart: 1, bomb: 1 },
  ogre: { hp: 30, v: .55, g: 15, l: 3, h: 104, smash: 1 }, rat_king: { hp: 140, v: .4, g: 80, l: 10, h: 150, smash: 1, king: 1 }
};
const TOOL = [
  { k: 'rock', n: 'Rock', c: 5, s: 'i_big_rock', d: 'Blocks a tile. Make them walk the long way.' },
  { k: 'hunter', n: 'Hunter', c: 25, s: 'the_rogue', d: 'Shoots whatever is closest to the stairs. Reach 3.' },
  { k: 'trap', n: 'Bear trap', c: 14, s: 'i_beartrap', d: 'Holds one thing for 2 seconds and hurts it. Three uses. Six at most.' },
  { k: 'barrel', n: 'Barrel', c: 12, s: 'i_explosive_barrel', d: 'Click it to blow up everything near it.' }
];
const WAVES = [['rat', 6], ['goblin', 6], ['rat', 10, 'goblin', 3], ['bat', 6, 'goblin', 5], ['boar', 3, 'goblin', 6], ['skeleton', 8, 'rat', 6], ['goblin_bomber', 4, 'goblin', 8], ['ogre', 2, 'rat', 10], ['bat', 10, 'boar', 4], ['skeleton', 10, 'goblin_bomber', 5], ['ogre', 4, 'goblin', 10, 'bat', 6], ['rat_king', 1, 'rat', 14, 'goblin', 8]];
let map, mobs, shots, gold, lives, wave, phase, pt, queue, qt, sel, gates, fields, hov, msg, built, leaked, bt;
const inb = (x, y) => x >= 0 && y >= 0 && x < C && y < N;
const solid = c => c.rock || c.tower || c.barrel || c.wall;
function field(kind) {   // cost to the stairs from every tile, as each kind of thing sees it
  const d = Array.from({ length: N }, () => Array(C).fill(1e9)); d[EY][EX] = 0; const q = [[EX, EY]];
  while (q.length) {
    q.sort((a, b) => d[b[1]][b[0]] - d[a[1]][a[0]]); const [x, y] = q.pop();
    for (const [i, j] of D4) { const u = x + i, v = y + j; if (!inb(u, v)) continue; const c = map[v][u]; let w = 1; if (c.wall) continue; if (solid(c)) { if (kind === 'smash' && c.rock) w = 7; else continue; }
      if (kind === 'smart') w += c.danger * 2.2 * SK + (c.trap ? 3 : 0); if (d[y][x] + w < d[v][u]) { d[v][u] = d[y][x] + w; q.push([u, v]); } }
  }
  return d;
}
function route() { fields = { plain: field('plain'), smart: field('smart'), smash: field('smash') }; }
function danger() { for (const r of map) for (const c of r) c.danger = 0; for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) { const c = map[y][x]; if (c.tower) for (let j = 0; j < N; j++) for (let i = 0; i < C; i++) if (Math.hypot(i - x, j - y) <= 3) map[j][i].danger++; } }
function canPut(x, y) { if (!inb(x, y) || (x === EX && y === EY) || gates.some(q => q[0] === x && q[1] === y)) return false; const c = map[y][x]; if (solid(c) || c.trap) return false; if (mobs.some(m => !m.fly && Math.round(m.x) === x && Math.round(m.y) === y)) return false; return true; }
function place(x, y, t) {
  const tl = TOOL[t]; if (!canPut(x, y)) return say('Not there'); if (gold < tl.c) return say('Not enough gold');
  const c = map[y][x]; if (tl.k === 'trap') { if (map.flat().filter(q => q.trap).length >= 6) return say('Six traps is all you have'); c.trap = 3; c.tt = 0; } else { if (tl.k === 'rock') c.rock = 1; if (tl.k === 'barrel') c.barrel = 1; if (tl.k === 'hunter') { c.tower = { cd: 0, hp: 3, a: 0, sh: 0 }; } const f = field('plain'); if (gates.some(([a, b]) => f[b][a] >= 1e9)) { c.rock = c.barrel = 0; c.tower = null; return say('They need a way through'); } }
  gold -= tl.c; built++; K.snd(tl.k === 'rock' ? 'stone' : 'metal', .6); K.burst(px(x), py(y), 10, '#ffd23c'); danger(); route();
}
function say(s) { msg = { s, t: 0 }; }
function spawnWave() { const w = WAVES[wave]; queue = []; for (let i = 0; i < w.length; i += 2) for (let n = 0; n < w[i + 1]; n++) queue.push(w[i]); if (wave !== 11) queue = K.shuffle(queue); else queue.unshift(queue.pop()); qt = 0; phase = 'fight'; K.snd('drum', .8); say('Wave ' + (wave + 1) + (wave === 11 ? '. The Rat King wants his stairs' : '')); }
function spawn(k) {
  const m = MOB[k], [gx, gy] = pick(gates), hp = Math.round(m.hp * (1 + wave * .13 + wave * wave * .004));
  mobs.push({ k, x: gx, y: gy, tx: gx, ty: gy, hp, max: hp, ph: R(6), hold: 0, fx: false, born: K.t, fly: m.fly, up: m.up, vx: px(gx), vy: py(gy) });
}
function hurt(m, n) { if (m.dead) return; m.hp -= n; m.hit = .12; if (m.hp <= 0) kill(m); }
function kill(m) {
  const M = MOB[m.k]; if (m.up) { m.up = 0; m.hp = Math.ceil(m.max / 3); m.hold = 2.2; m.bones = 1; K.snd('bones', .7); K.pop('get up', m.vx, m.vy - 60, '#fff', 24); return; }
  m.dead = 1; gold += M.g; K.score += M.g * 10; K.pop('+' + M.g, m.vx, m.vy - 50, '#ffd23c', 26); K.burst(m.vx, m.vy, 12, ['#ff3a2a', '#8a0f0f'], { v: 340 }); K.snd('squash', .5);
  if (m.k === 'rat_king') { K.shake(1); K.slow(.3, 1); K.snd('bigboom'); }
}
function boom(x, y) { map[y][x].barrel = 0; K.boom(px(x), py(y), 120); for (const m of mobs) if (Math.hypot(m.x - x, m.y - y) < 1.7) hurt(m, 8 + wave); for (const [i, j] of D4) if (inb(x + i, y + j) && map[y + j][x + i].barrel) setTimeout0(() => boom(x + i, y + j)); danger(); route(); }
let setTimeout0 = f => f();
function next(m) {   // choose the next tile
  const M = MOB[m.k], x = m.tx, y = m.ty, f = M.smash ? fields.smash : M.smart ? fields.smart : fields.plain;
  if (M.charge && !m.down) { const c = inb(x + 1, y) && map[y][x + 1]; if (x < EX && c && !c.wall) { if (solid(c)) { m.hold = .9; breakIt(x + 1, y, m); return; } m.tx = x + 1; return; } m.down = 1; }
  let best = null, bd = f[y][x]; for (const [i, j] of K.shuffle(D4)) { const u = x + i, v = y + j; if (!inb(u, v) || f[v][u] >= bd) continue; const c = map[v][u]; if (solid(c) && !(M.smash && c.rock)) continue; bd = f[v][u]; best = [u, v]; }
  if (!best) { const p = fields.plain; for (const [i, j] of D4) { const u = x + i, v = y + j; if (inb(u, v) && !solid(map[v][u]) && p[v][u] < p[y][x]) best = [u, v]; } }
  if (!best) return; const c = map[best[1]][best[0]]; if (solid(c)) { m.hold = 1.2; breakIt(best[0], best[1], m); return; } m.tx = best[0]; m.ty = best[1];
}
function breakIt(x, y, m) { const c = map[y][x]; K.snd('stone', .9); K.shake(.3); K.burst(px(x), py(y), 16, ['#aaa', '#fff'], { v: 380 }); m.bx = (x - m.x) * 30; if (c.barrel) return boom(x, y); c.rock = 0; if (c.tower) { c.tower = null; K.pop('hunter down', px(x), py(y) - 50, '#ff5a4a', 26); } danger(); route(); }
K.game({
  id: 'stairs', tag: 'Everything down here wants your stairs.', name: 'Hold the Stairs', font: 'Chunky', hot: '#8fdcff', music: 'm_uni',
  sprites: ['i_big_rock', 'b_dude', 'a_hunter_cloak', 'h_hunter_hat', 'g_crossbow', 'i_beartrap', 'i_explosive_barrel', 'i_arrow', 'downstairs', 't_brick', 't_floor', 'i_gold', 'j_heart', 'i_bomb_on', 'i_bone', ...Object.keys(MOB), 'door'],
  how: [['1 to 4', 'pick what to build, then click a tile'], ['click', 'a barrel to blow it up'], ['space', 'sends the next wave early, for more gold'], ['smart ones', 'walk round your hunters. Cover every way']],
  start() {
    map = Array.from({ length: N }, () => Array.from({ length: C }, () => ({ rock: 0, tower: null, barrel: 0, trap: 0, wall: 0, danger: 0, r: R() }))); mobs = []; shots = []; gold = 70; lives = 12; wave = 0; phase = 'build'; pt = 0; sel = 1; built = 0; leaked = 0; bt = 0; msg = null;
    gates = [[0, 1], [0, 6]]; for (let i = 0; i < 9; i++) { const x = RI(3, C - 3), y = RI(0, N - 1); if (!(x === EX && y === EY)) map[y][x].wall = 1; } const f = field('plain'); if (gates.some(([a, b]) => f[b][a] >= 1e9)) for (const r of map) for (const c of r) c.wall = 0;
    route(); say('Build, then press space'); K.stats = () => ({ wave: wave + 1, lives, built, leaked, gold });
  },
  update(dt) {
    pt += dt; if (msg) msg.t += dt; const hx = Math.floor((K.m.x - OX) / T), hy = Math.floor((K.m.y - OY) / T); hov = inb(hx, hy) ? [hx, hy] : null;
    for (let i = 0; i < 4; i++) if (K.hit('' + (i + 1))) sel = i;
    if (K.m.hit && hov) { const c = map[hy][hx]; if (c.barrel) boom(hx, hy); else place(hx, hy, sel); }
    if (K.m.hit && K.m.x > 1090) for (let i = 0; i < 4; i++) if (Math.abs(K.m.y - (250 + i * 96)) < 44) sel = i;
    if (phase === 'build') { if (K.hit('act') || pt > 25) { spawnWave(); pt = 0; } }
    else { qt -= dt; if (queue.length && qt <= 0) { spawn(queue.shift()); qt = Math.max(.35, 1.1 - wave * .05); } if (!queue.length && !mobs.length) { wave++; gold += 12 + wave * 3; K.score += 100 + lives * 10; K.snd('powerup', .6); if (wave >= WAVES.length) { K.score += lives * 200; return K.over({ win: true, title: 'Held', line: 'Twelve waves and the stairs are still yours. ' + (leaked ? leaked + ' got past.' : 'Nothing got past.') }); } phase = 'build'; pt = 0; say('Wave ' + wave + ' done. +' + (12 + wave * 3) + ' gold'); } if (K.hit('act') && queue.length === 0 && wave < WAVES.length - 1 && mobs.length) { } }
    // hunters
    for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) { const c = map[y][x], t = c.tower; if (c.trap && c.tt > 0) c.tt -= dt; if (!t) continue; t.cd -= dt; t.sh = Math.max(0, t.sh - dt * 4); if (t.cd > 0) continue;
      let best = null, bd = 1e9; for (const m of mobs) { if (m.dead || Math.hypot(m.x - x, m.y - y) > 3.05) continue; const f = fields.plain[m.ty] ? fields.plain[m.ty][m.tx] : 0, s = m.fly ? Math.hypot(m.x - EX, m.y - EY) : f; if (s < bd) { bd = s; best = m; } }
      if (best) { t.cd = .62; t.a = Math.atan2(best.vy - py(y), best.vx - px(x)); t.sh = 1; shots.push({ x: px(x), y: py(y) - 20, m: best, t: 0 }); K.snd('bow', .25); } }
    for (const s of shots) { const m = s.m, a = Math.atan2(m.vy - s.y, m.vx - s.x); s.a = a; s.x += Math.cos(a) * 900 * dt; s.y += Math.sin(a) * 900 * dt; if (Math.hypot(m.vx - s.x, m.vy - s.y) < 20 || m.dead) { s.done = 1; if (!m.dead) { hurt(m, 2); K.burst(s.x, s.y, 4, '#fff'); } } }
    shots = shots.filter(s => !s.done);
    // bombers throw at hunters
    for (const m of mobs) if (MOB[m.k].bomb && !m.dead) { m.bt = (m.bt || R(1, 3)) - dt; if (m.bt <= 0) { m.bt = 3.6; let tgt = null; for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) if (map[y][x].tower && Math.hypot(x - m.x, y - m.y) < 2.8) tgt = [x, y]; if (tgt) { m.bomb = { x: tgt[0], y: tgt[1], t: .9 }; K.snd('swish', .5); } } if (m.bomb) { m.bomb.t -= dt; if (m.bomb.t <= 0) { const [x, y] = [m.bomb.x, m.bomb.y], c = map[y][x]; K.boom(px(x), py(y), 60); if (c.tower && --c.tower.hp <= 0) { c.tower = null; K.pop('hunter down', px(x), py(y) - 50, '#ff5a4a', 26); danger(); route(); } m.bomb = null; } } }
    // walking
    for (const m of mobs) {
      if (m.dead) continue; m.hit = Math.max(0, (m.hit || 0) - dt); m.bx = K.ease(m.bx || 0, 0, 8, dt); if (m.hold > 0) { m.hold -= dt; continue; } m.bones = 0; const M = MOB[m.k]; m.still = (m.px === m.x && m.py === m.y) ? (m.still || 0) + dt : 0; m.px = m.x; m.py = m.y; if (m.still > 4) { m.still = 0; m.down = 1; m.x = m.tx = Math.round(m.x); m.y = m.ty = Math.round(m.y); next(m); }
      if (m.fly) { const a = Math.atan2(EY - m.y, EX - m.x); m.x += Math.cos(a) * M.v * dt + Math.sin(K.t * 3 + m.ph) * .4 * dt; m.y += Math.sin(a) * M.v * dt; if (Math.hypot(EX - m.x, EY - m.y) < .3) leak(m); }
      else { const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy), v = M.v * (M.charge && !m.down ? 1.5 : 1) * dt; if (dx) m.fx = dx < 0; if (d <= v) { m.x = m.tx; m.y = m.ty; if (m.x === EX && m.y === EY) { leak(m); continue; } const c = map[m.ty][m.tx]; if (c.trap && c.tt <= 0 && !M.king) { c.trap--; c.tt = 3; m.hold = 2; hurt(m, 4 + wave); K.snd('clang', .8); K.pop('snap', px(m.tx), py(m.ty) - 50, '#fff', 30); } next(m); } else { m.x += dx / d * v; m.y += dy / d * v; } }
      if (M.king) { m.ct = (m.ct || 4) - dt; if (m.ct <= 0) { m.ct = 5; for (let i = 0; i < 3; i++) mobs.push({ k: 'rat', x: m.tx, y: m.ty, tx: m.tx, ty: m.ty, hp: 6, max: 6, ph: R(6), hold: .3 + i * .3, vx: px(m.tx), vy: py(m.ty) }); K.snd('laugh', .7); } }
    }
    for (const m of mobs) { m.vx = K.ease(m.vx, px(m.x), 14, dt); m.vy = K.ease(m.vy, py(m.y), 14, dt); }
    mobs = mobs.filter(m => !m.dead);
    if (lives <= 0) { lives = 0; return K.over({ title: 'Overrun', line: 'They went down your stairs on wave ' + (wave + 1) + '. Someone will have to clean that up.', tip: leaked && built < 12 ? 'rocks are cheap. Make them walk a snake.' : 'the clever ones go where your hunters are not. Leave them no way round.' }); }
  },
  draw() {
    for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) { const c = map[y][x], X = px(x), Y = py(y); if (c.wall) { spr('t_brick', X, Y, T + 1); continue; } spr('t_floor', X, Y, T + 1, { al: .3 + c.r * .1 }); if (c.danger && K.key('e')) { g.fillStyle = `rgba(143,220,255,${c.danger * .08})`; g.fillRect(X - T / 2, Y - T / 2, T, T); } }
    for (const [x, y] of gates) spr('door', px(x), py(y), T, { al: .7 });
    spr('downstairs', px(EX), py(EY), T - 4, { al: .8 + .2 * Math.sin(K.rt * 4) });
    // the path a clever goblin would take from each door
    g.setLineDash([6, 10]); g.lineWidth = 3; for (const [gx, gy] of gates) { let x = gx, y = gy; g.strokeStyle = 'rgba(255,90,74,.5)'; g.beginPath(); g.moveTo(px(x), py(y)); for (let i = 0; i < 80 && !(x === EX && y === EY); i++) { let b = null, bd = fields.smart[y][x]; for (const [a, c] of D4) { const u = x + a, v = y + c; if (inb(u, v) && fields.smart[v][u] < bd && !solid(map[v][u])) { bd = fields.smart[v][u]; b = [u, v]; } } if (!b) break; [x, y] = b; g.lineTo(px(x), py(y)); } g.stroke(); } g.setLineDash([]);
    const S = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) { const c = map[y][x], X = px(x), Y = py(y);
      if (c.trap) S.push([Y - 20, () => spr('i_beartrap', X, Y + 10, 50, { al: c.tt > 0 ? .4 : 1 })]);
      if (c.rock) S.push([Y, () => spr('i_big_rock', X, Y + 4, 66)]); if (c.barrel) S.push([Y, () => spr('i_explosive_barrel', X, Y + 28, 60, { ay: 1 })]);
      if (c.tower) { const t = c.tower; S.push([Y, () => { hunter(X, Y + 34, 86, Math.cos(t.a) < 0, t.sh); for (let i = 0; i < t.hp; i++) { g.fillStyle = '#8fdcff'; g.fillRect(X - 14 + i * 10, Y + 30, 8, 4); } }]); } }
    for (const m of mobs) S.push([m.vy, () => { const M = MOB[m.k], X = m.vx + (m.bx || 0), Y = m.vy + T * .4 - (m.fly ? 20 + 8 * Math.sin(K.rt * 8 + m.ph) : 0); spr(m.k, X, Y, M.h, { ay: 1, fx: m.fx, fps: m.hold > 0 ? 0 : 8, t: K.t + m.ph, tint: m.hit > 0 ? '#fff' : m.bones ? '#888' : null, sx: K.back((K.t - m.born) * 3) }); const w = Math.min(50, m.max * 3); g.fillStyle = '#3a2020'; g.fillRect(X - w / 2, Y + 4, w, 5); g.fillStyle = '#ff4a3a'; g.fillRect(X - w / 2, Y + 4, w * m.hp / m.max, 5); if (m.bomb) { const u = 1 - m.bomb.t / .9; spr('i_bomb_on', K.lerp(X, px(m.bomb.x), u), K.lerp(Y - 50, py(m.bomb.y), u) - Math.sin(u * 3.14) * 60, 34); } }]);
    S.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());
    for (const s of shots) spr('i_arrow', s.x, s.y, 14, { a: s.a });
    if (hov) { const [x, y] = hov, ok = canPut(x, y) && gold >= TOOL[sel].c; K.box(px(x) - T / 2 + 4, py(y) - T / 2 + 4, T - 8, T - 8, { c: map[y][x].barrel ? '#ff7a1a' : ok ? '#8fdcff' : '#ff5a4a', w: 4 }); if (sel === 1 || map[y][x].tower) { g.strokeStyle = 'rgba(143,220,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(px(x), py(y), 3 * T, 0, 7); g.stroke(); } }
    K.drawFx();
    // top bar and the tool column
    txt(phase === 'build' ? 'wave ' + (wave + 1) + ' next' : 'wave ' + (wave + 1) + ' of 12', 30, 46, 40, { al: 'left', c: '#8fdcff', a: -.02 }); spr('i_gold', 420, 50, 48); txt(gold + '', 470, 52, 38, { al: 'left', c: '#ffd23c' });
    for (let i = 0; i < Math.min(12, lives); i++) spr('j_heart', 640 + i * 34, 50, 32, { fps: 5 }); if (phase === 'build') txt('space to start' + (pt > 15 ? ' (' + Math.ceil(25 - pt) + ')' : ''), 1060, 52, 26, { al: 'right', c: Math.floor(K.rt * 2) % 2 ? '#fff' : '#8fdcff' });
    TOOL.forEach((t, i) => { const y = 250 + i * 96, on = sel === i, can = gold >= t.c; K.box(1094, y - 42, 170, 86, { c: on ? '#8fdcff' : '#555', w: on ? 5 : 3, fill: on ? '#0b1a22' : '#000', seed: i }); if (t.k === 'hunter') hunter(1136, y + 36, 84, false, 0, can ? 1 : .4); else spr(t.s, 1136, y, 48, { f: 0, al: can ? 1 : .4 }); txt(t.n, 1218, y - 12, 20, { body: true, max: 90, c: can ? '#fff' : '#777' }); txt(t.c + 'g', 1218, y + 16, 22, { c: can ? '#ffd23c' : '#776633' }); txt(i + 1 + '', 1104, y - 30, 18, { c: '#888' }); });
    K.wrap(TOOL[sel].d, 1180, 640, 17, 170, { c: '#cfcfcf' });
    if (msg && msg.t < 2.5) txt(msg.s, 540, 98, 26, { out: '#000', alpha: Math.min(1, 2.5 - msg.t), max: 1000 });
  },
  title(t) { for (let x = 0; x < 16; x++) spr('t_floor', x * 80 + 40, 600, 81, { al: .3 }); spr('downstairs', 1180, 560, 120); ['rat', 'goblin', 'boar', 'ogre'].forEach((k, i) => spr(k, 300 + ((t * 90 + i * 220) % 900), 640, MOB[k].h * 1.5, { ay: 1, fps: 8, t: t + i })); hunter(1040, 650, 190, true, Math.max(0, Math.sin(t * 3))); txt('Hold the', 80, 150, 104, { al: 'left', out: '#000', a: -.03 }); txt('Stairs', 110, 260, 136, { al: 'left', c: '#8fdcff', out: '#000', a: -.03 }); },
  // demo builder: makes them walk further, covers the long way with hunters, traps the end
  bot(dt) {
    bt -= dt; if (bt > 0) return; bt = .25; const smart = SK >= 1 || R() < SK;
    for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) if (map[y][x].barrel && mobs.filter(m => Math.hypot(m.x - x, m.y - y) < 1.7).length >= (smart ? 3 : 1)) return boom(x, y);
    if (phase === 'build' && pt > (K.TEST ? .5 : 2) && (gold < 5 || pt > 4)) return K.press('act');
    if (!smart) { if (gold >= 5) place(RI(1, C - 2), RI(0, N - 1), RI(0, 3)); return; }
    const len = () => { const f = field('plain'); return Math.min(...gates.map(([a, b]) => f[b][a])); }, base = len(), path = [];
    { let x = gates[0][0], y = gates[0][1]; const f = fields.smart; for (let i = 0; i < 90 && !(x === EX && y === EY); i++) { let b = null, bd = f[y][x]; for (const [a, c] of D4) { const u = x + a, v = y + c; if (inb(u, v) && f[v][u] < bd && !solid(map[v][u])) { bd = f[v][u]; b = [u, v]; } } if (!b) break; [x, y] = b; path.push(b); } }
    const towers = map.flat().filter(c => c.tower).length;
    if ((towers < 2 + wave / 2 || gold >= 80) && gold >= 25) { let best = null, bs = -1; for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) { if (!canPut(x, y)) continue; const s = path.filter(([a, b]) => Math.hypot(a - x, b - y) <= 3).length - map[y][x].danger * .5; if (s > bs) { const c = map[y][x]; c.tower = {}; const f = field('plain'); const ok = !gates.some(([a, b]) => f[b][a] >= 1e9); c.tower = null; if (ok) { bs = s; best = [x, y]; } } } if (best) return place(best[0], best[1], 1); }
    if (gold >= 5 && built < 40) { let best = null, bl = base; for (let k = 0; k < 30; k++) { const x = RI(1, C - 2), y = RI(0, N - 1); if (!canPut(x, y)) continue; const c = map[y][x]; c.rock = 1; const f = field('plain'), l = Math.min(...gates.map(([a, b]) => f[b][a])); c.rock = 0; if (l < 1e9 && l > bl) { bl = l; best = [x, y]; } } if (best && (gold >= 30 || towers >= 2)) return place(best[0], best[1], 0); }
    if (gold >= 14 && wave > 1 && map.flat().filter(q => q.trap).length < 6) { const p = path.slice(-6).filter(([x, y]) => canPut(x, y)); if (p.length && R() < .5) { const [x, y] = pick(p); return place(x, y, 2); } }
    if (gold >= 60 && wave > 3 && map.flat().filter(q => q.barrel).length < 6) { const p = path.filter(([x, y]) => D4.some(([a, b]) => inb(x + a, y + b) && canPut(x + a, y + b))); if (p.length) { const [x, y] = pick(p), d = D4.find(([a, b]) => inb(x + a, y + b) && canPut(x + a, y + b)); place(x + d[0], y + d[1], 3); } }
  }
});
function hunter(x, y, h, fx, sh, al = 1) { const o = { ay: .972, fx, f: 0, al }; spr('b_dude', x, y, h, o); spr('a_hunter_cloak', x, y, h, o); spr('h_hunter_hat', x, y, h, o); spr('g_crossbow', x + (fx ? -1 : 1) * h * .2, y - h * .33, h * .22, { a: (fx ? 1 : -1) * sh * .2, al, fx }); }
function leak(m) { if (m.dead) return; m.dead = 1; const l = MOB[m.k].l; lives -= l; leaked++; K.shake(.5); K.snd('l_rude', .7); K.pop('-' + l, px(EX), py(EY) - 50, '#ff5a4a', 40); K.ring(px(EX), py(EY), 90, '#ff5a4a'); }
})();

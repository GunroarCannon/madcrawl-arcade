// One Floor Down: Madcrawl, closest to the original.
// Turn based. Monsters mark the tiles they will hit next turn, and they hit whatever stands there.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const C = 13, N = 8, T = 78, OX = 40, OY = 50, FLOORS = 6;
const px = x => OX + x * T + T / 2, py = y => OY + y * T + T / 2;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const KIND = {   // hp, height, sentence shown when you point at it
  rat: { hp: 2, h: 66, d: 'Rat. Runs up, then bites the tile you were on.' },
  bat: { hp: 1, h: 54, d: 'Bat. Flutters about. Bites if it lands beside you.' },
  boar: { hp: 3, h: 70, d: 'Boar. Charges in a straight line through anything.' },
  goblin_bomber: { hp: 2, h: 84, d: 'Bomber. Throws a bomb where you stand. Friends beware.' },
  giant_snail: { hp: 99, h: 74, d: 'Snail. Too hard to hurt. Shove it and it slides into things.' },
  goop: { hp: 3, h: 62, d: 'Goop. Splits when you hit it.' },
  ogre: { hp: 5, h: 104, d: 'Ogre. Swings at three tiles at once.' },
  goblin_conjurer: { hp: 2, h: 88, d: 'Conjurer. Fires along a whole row.' },
  rat_king: { hp: 14, h: 170, d: 'The Rat King. This is his floor.' }
};
const ITEM = {
  bomb: { s: 'i_bomb', n: 'Bomb', aim: 1 }, match: { s: 'i_matchstick', n: 'Match', aim: 1 }, meat: { s: 'i_cooked_meat', n: 'Meat' },
  frost: { s: 'i_elixir', n: 'Frost', aim: 1 }, dagger: { s: 'w_glass_dagger', n: 'Dagger', aim: 1 }
};
const PERK = {
  glove: ['w_boxing_glove', 'Boxing glove', 'Your hits send things flying.'],
  bat: ['w_red_bat', 'Red bat', 'You hit twice as hard.'],
  matchbox: ['w_matchbox', 'Matchbox', 'Fire cannot hurt you. Two matches a floor.'],
  heart: ['w_electric_heart', 'Electric heart', 'Get hurt and everything near you gets zapped.'],
  goldbomb: ['w_golden_bomb', 'Golden bomb', 'A bomb every floor. Bigger blasts.'],
  glass: ['w_hour_glass', 'Hourglass', 'Your first wait on each floor stops time.'],
  fruit: ['w_forbidden_fruit', 'Forbidden fruit', 'Every third kill heals you.'],
  bread: ['w_loaf_of_bread', 'Loaf of bread', 'Two more hearts, and heal up.'],
  wire: ['w_barbed_wire', 'Barbed wire', 'Whatever hurts you up close gets hurt back.']
};
const WALL = ['t_brick', 't_wood', 't_brick_purple', 't_ice', 't_brick_red', 't_brick_dark'];
const LIGHT = ['#ffcf5a', '#ffb03a', '#c98bff', '#9fd8ff', '#ff7a5a', '#ff4a4a'];
let map, us, P, bombs, floor, phase, wait, inv, perks, choose, aim, msg, kills, frozenAll, usedGlass, cam, turnN, dead, hint;
const inb = (x, y) => x >= 0 && y >= 0 && x < C && y < N;
const at = (x, y) => us.find(u => u.x === x && u.y === y && !u.dead) || (P && P.x === x && P.y === y ? P : null);
const open = (x, y) => inb(x, y) && !map[y][x].wall && !map[y][x].barrel;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const has = p => perks.includes(p);
function bfs(x, y, block) {   // distance to every tile from x,y
  const d = Array.from({ length: N }, () => Array(C).fill(99)); d[y][x] = 0; const q = [[x, y]];
  while (q.length) { const [a, b] = q.shift(); for (const [i, j] of D4) { const u = a + i, v = b + j; if (open(u, v) && d[v][u] === 99 && !(block && at(u, v) && at(u, v) !== P)) { d[v][u] = d[b][a] + 1; q.push([u, v]); } } }
  return d;
}
function build() {
  for (let tries = 0; tries < 60; tries++) {
    map = Array.from({ length: N }, () => Array.from({ length: C }, () => ({ wall: false, grass: 0, fire: 0, r: R() }))); us = []; bombs = [];
    // rock clumps grown by walking, so rooms bulge instead of being boxes
    for (let i = 0; i < 6; i++) { let x = RI(1, C - 2), y = RI(1, N - 2); for (let k = RI(2, 5); k--;) { if (inb(x, y)) map[y][x].wall = true; const d = pick(D4); x += d[0]; y += d[1]; } }
    for (const [x, y] of [[0, 0], [C - 1, 0], [0, N - 1], [C - 1, N - 1]]) if (R() < .8) { map[y][x].wall = true; if (R() < .6) map[y][x + (x ? -1 : 1)].wall = true; if (R() < .5) map[y + (y ? -1 : 1)][x].wall = true; }
    const sy = RI(1, N - 2), ey = RI(1, N - 2); map[sy][0].wall = map[sy][1].wall = false; map[ey][C - 1].wall = map[ey][C - 2].wall = false;
    P.x = 0; P.y = sy; const d = bfs(0, sy); let cells = []; for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) { if (d[y][x] === 99 && !map[y][x].wall) map[y][x].wall = true; if (d[y][x] > 2 && d[y][x] < 99) cells.push([x, y, d[y][x]]); }
    if (d[ey][C - 1] === 99 || cells.length < 58) continue;
    map[ey][C - 1].stairs = true; cells = K.shuffle(cells.filter(c => !(c[0] === C - 1 && c[1] === ey)));
    for (let i = 0; i < 4; i++) { let [x, y] = pick(cells); for (let k = 8; k--;) { if (open(x, y)) map[y][x].grass = 1; const e = pick(D4); if (inb(x + e[0], y + e[1])) { x += e[0]; y += e[1]; } } }
    const put = f => { const c = cells.pop(); if (c) f(c[0], c[1]); };
    for (let i = 0; i < 2 + (floor > 1); i++) put((x, y) => { map[y][x].barrel = true; map[y][x].grass = 0; });
    if (bfs(0, sy)[ey][C - 1] === 99) continue;
    for (let i = 0; i < 3; i++) put((x, y) => { map[y][x].item = i ? pick(['bomb', 'match', 'dagger', 'frost', 'gold', 'gold']) : (floor % 2 ? 'meat' : 'bomb'); });
    const LIST = [['rat', 'rat', 'bat'], ['rat', 'boar', 'giant_snail', 'bat'], ['goblin_bomber', 'rat', 'boar', 'goop'], ['goblin_conjurer', 'boar', 'goblin_bomber', 'giant_snail', 'bat'], ['ogre', 'goblin_conjurer', 'goop', 'boar', 'rat', 'giant_snail'], ['rat_king', 'rat', 'rat', 'goblin_bomber']][floor];
    cells = cells.filter(c => c[2] > 4); for (const k of LIST) put((x, y) => spawn(k, x, y));
    return;
  }
}
function spawn(k, x, y) { const u = { k, x, y, vx: px(x), vy: py(y), hp: KIND[k].hp, max: KIND[k].hp, fx: true, born: K.t, hurt: 0, ph: R(6), stun: 0, tick: RI(0, 1) }; us.push(u); return u; }
function say(s) { msg = { s, t: 0 }; }
function gain(k) { if (k === 'gold') { K.score += 25; K.pop('+25', px(P.x), py(P.y) - 40, '#ffd23c'); K.snd('coins', .6); return true; } if (inv.length >= 4) { say('Your hands are full'); return false; } inv.push(k); K.pop(ITEM[k].n, px(P.x), py(P.y) - 40); K.snd('item', .8); return true; }

function hurt(u, n, from) {
  if (!u || u.dead) return; const X = px(u.x), Y = py(u.y);
  if (u === P) {
    if (from === 'fire' && has('matchbox')) return;
    P.hp -= n; P.hurt = .3; K.shake(.45); K.stop(.07); K.snd('pain', .8); K.pop('-' + n, X, Y - 40, '#ff5a4a', 38); K.burst(X, Y, 14, ['#ff3a2a', '#b81414'], { v: 380 });
    if (has('heart')) { K.ring(X, Y, 130, '#ffe34a'); K.snd('zap'); us.filter(e => cheb(e, P) === 1).forEach(e => hurt(e, 2)); }
    if (from && from.k && has('wire') && cheb(from, P) === 1) hurt(from, 2);
    if (P.hp <= 0 && !dead) { dead = .6; P.killer = from; }
    return;
  }
  if (u.k === 'giant_snail') { K.snd('clang', .6); K.burst(X, Y, 6); return; }
  u.hp -= n; u.hurt = .25; K.snd(pick(['hit1', 'hit2', 'hit3']), .8); K.pop('-' + n, X, Y - 40, '#fff', 30); K.burst(X, Y, 8 + n * 4, u.k === 'goop' ? ['#fff', '#aaa'] : ['#ff3a2a', '#8a0f0f'], { v: 340 }); K.shake(.12 + n * .05); K.stop(.045);
  if (u.hp <= 0) {
    u.dead = true; kills++; const s = u.k === 'rat_king' ? 500 : 20 + KIND[u.k].hp * 10; const foul = from && from !== P && from !== 'fire' && from.k;
    K.score += foul ? s * 2 : s; K.pop(foul ? 'friendly fire +' + s * 2 : '+' + s, X, Y - 70, '#ffd23c', foul ? 34 : 26); K.fx('fx_hit1', X, Y, 130, 26); K.snd('squash', .9); K.stop(.08);
    if (has('fruit') && kills % 3 === 0 && P.hp < P.max) { P.hp++; K.pop('+1', px(P.x), py(P.y) - 50, '#ff6ad5'); }
    if (u.k === 'rat_king') { K.slow(.25, .9); K.shake(1); K.snd('bigboom'); us.forEach(e => { if (!e.dead) { e.stun = 99; } }); map[u.y][u.x].item = 'gold'; }
  } else if (u.k === 'goop') { const f = D4.map(d => [u.x + d[0], u.y + d[1]]).filter(c => open(...c) && !at(...c)); if (f.length && u.hp > 0) { const c = pick(f), b = spawn('goop', c[0], c[1]); b.vx = px(u.x); b.vy = py(u.y); b.hp = u.hp; K.snd('wet', .7); } }
}
function blast(x, y, r, from) {
  K.boom(px(x), py(y), T * (r + .5)); for (let j = y - r; j <= y + r; j++) for (let i = x - r; i <= x + r; i++) { if (!inb(i, j)) continue; const c = map[j][i]; if (c.grass) c.fire = 2; if (c.barrel && !(i === x && j === y)) { c.barrel = false; bombs.push({ x: i, y: j, n: 0, vx: px(i), vy: py(j), barrel: 1 }); } if (c.wall && R() < .5 && i && j && i < C - 1 && j < N - 1) { c.wall = false; K.burst(px(i), py(j), 10, '#aaa'); } const u = at(i, j); if (u) hurt(u, 2, from || 'bomb'); }
}
function popBarrel(x, y, from) { map[y][x].barrel = false; blast(x, y, 1, from); }
function slide(u, dx, dy, dmg, max = 20) {   // shove something until it meets something
  let n = 0; while (n < max && open(u.x + dx, u.y + dy) && !at(u.x + dx, u.y + dy)) { u.x += dx; u.y += dy; n++; } K.snd('swish', .5);
  const a = u.x + dx, b = u.y + dy; if (!inb(a, b)) return n; const o = at(a, b);
  if (map[b][a].barrel) popBarrel(a, b, P); else if (o) hurt(o, dmg, P); return n;
}
// ---- player ----
function step(dx, dy) {
  if (!dx && !dy) { const c = map[P.y][P.x]; if (c.stairs && !(floor === FLOORS - 1 && us.some(e => e.k === 'rat_king' && !e.dead))) return next(); return done(); }
  const x = P.x + dx, y = P.y + dy; if (dx) P.fx = dx < 0; if (!inb(x, y) || map[y][x].wall) { P.bx = dx * 10; P.by = dy * 10; return; }
  const u = at(x, y);
  if (map[y][x].barrel) { P.bx = dx * 30; P.by = dy * 30; popBarrel(x, y, P); return done(); }
  if (u) {
    P.bx = dx * 44; P.by = dy * 44; K.snd('swish2', .5); K.fx('fx_hit2', px(x), py(y), 90, 24);
    if (u.k === 'giant_snail') { if (!slide(u, dx, dy, 3) && !u.dead && at(x, y) === u) { u.x = P.x; u.y = P.y; P.x = x; P.y = y; K.pop('climbed over', px(x), py(y) - 40, '#fff', 22); if (map[y][x].stairs) return step(0, 0); } } else { hurt(u, has('bat') ? 2 : 1, P); if (has('glove') && !u.dead && u.k !== 'rat_king') { const b = slide(u, dx, dy, 1, 2); if (b < 2) hurt(u, 1, P); u.intent = null; } }
    return done();
  }
  P.x = x; P.y = y; K.snd('step', .35); const c = map[y][x]; if (c.item && gain(c.item)) c.item = null;
  if (c.stairs) { if (floor === FLOORS - 1 && us.some(e => e.k === 'rat_king' && !e.dead)) { say('The Rat King is sitting on the way out'); } else return next(); }
  done();
}
function use(i) { const k = inv[i]; if (!k || phase !== 'you') return; if (!ITEM[k].aim) { inv.splice(i, 1); P.hp = Math.min(P.max, P.hp + 3); K.pop('+3', px(P.x), py(P.y) - 40, '#ff6ad5', 38); K.snd('l_eat', .8); return done(); } aim = aim === i ? null : i; }
function throwAt(x, y) {
  const k = inv[aim]; const from = [px(P.x), py(P.y)]; inv.splice(aim, 1); aim = null; K.snd('swish', .8); K.fly = { s: ITEM[k].s, from, to: [px(x), py(y)], t: 0, f: () => land(k, x, y) }; phase = 'fly';
}
function land(k, x, y) {
  if (k === 'bomb') blast(x, y, has('goldbomb') ? 2 : 1, P);
  else if (k === 'match') { const c = map[y][x]; c.fire = 3; K.snd('burn'); hurt(at(x, y), 1, 'fire'); if (c.barrel) popBarrel(x, y, P); }
  else if (k === 'frost') { K.ring(px(x), py(y), 140, '#8fdcff'); K.snd('zap', .5); for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (inb(i, j)) { map[j][i].fire = 0; const u = at(i, j); if (u && u !== P) { u.stun = 4; u.ice = 1; u.intent = null; } K.burst(px(i), py(j), 4, '#8fdcff'); } }
  else { const u = at(x, y); if (u) hurt(u, 3, P); else if (inb(x, y) && map[y][x].barrel) popBarrel(x, y, P); else K.snd('miss'); }
  done();
}
function done() { if (phase === 'pick') return; phase = 'them'; wait = .13; }
// ---- monsters ----
function moveTo(u, x, y) { if (x !== u.x) u.fx = x < u.x; u.x = x; u.y = y; }
function sees(u) { return !(map[P.y][P.x].grass && !map[P.y][P.x].fire && cheb(u, P) > 1); }
function clear(u, dx, dy, max = 20) { const o = []; let x = u.x + dx, y = u.y + dy; while (open(x, y) && o.length < max) { o.push([x, y]); x += dx; y += dy; } return o; }
function act(u) {
  if (u.dead) return; if (u.stun > 0) { u.stun--; if (!u.stun) u.ice = 0; return; }
  const I = u.intent; u.intent = null; u.tick++;
  if (I) {
    u.bx = (I.dx || 0) * 40; u.by = (I.dy || 0) * 40;
    if (I.t === 'hit') { K.snd('swish2', .4); for (const [x, y] of I.cells) { const o = at(x, y); if (o && o !== u) hurt(o, I.dmg, u); else if (inb(x, y) && map[y][x].barrel) popBarrel(x, y, u); K.fx('fx_hit2', px(x), py(y), 70, 26); } return; }
    if (I.t === 'charge') { K.snd('grunt1', .7); const X = u.x, Y = u.y; while (open(u.x + I.dx, u.y + I.dy) && !at(u.x + I.dx, u.y + I.dy)) { K.burst(px(u.x), py(u.y) + 24, 3, '#888'); u.x += I.dx; u.y += I.dy; } const a = u.x + I.dx, b = u.y + I.dy, o = at(a, b); if (o) hurt(o, 2, u); else if (inb(a, b) && map[b][a].barrel) popBarrel(a, b, u); else { u.stun = 2; K.snd('stone', .7); K.shake(.2); K.burst(px(a), py(b), 10, '#aaa'); } return; }
    if (I.t === 'throw') { bombs.push({ x: I.cells[0][0], y: I.cells[0][1], vx: px(u.x), vy: py(u.y), n: 1, by: u }); K.snd('swish', .5); return; }
    if (I.t === 'bolt') { K.snd('laser', .7); const L = clear(u, I.dx, I.dy); for (const [x, y] of L) { K.burst(px(x), py(y), 5, ['#c46bff', '#6bd2ff']); const o = at(x, y); if (o) { hurt(o, 2, u); return; } } const e = L.length ? L[L.length - 1] : [u.x, u.y], a = e[0] + I.dx, b = e[1] + I.dy; if (inb(a, b) && map[b][a].barrel) popBarrel(a, b, u); return; }
    if (I.t === 'call') { for (const d of K.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]).slice(0, 4)) { const x = u.x + d[0], y = u.y + d[1]; if (open(x, y) && !at(x, y) && us.filter(e => !e.dead).length < 7) { spawn('rat', x, y); K.burst(px(x), py(y), 8); } } K.snd('laugh', .7); return; }
  }
  // nothing planned: walk
  const see = sees(u), d = see ? bfs(P.x, P.y, true) : null;
  const opts = D4.map(e => [u.x + e[0], u.y + e[1]]).filter(c => open(...c) && !at(...c) && !(map[c[1]][c[0]].fire));
  const toward = () => { const b = opts.filter(c => d[c[1]][c[0]] < d[u.y][u.x] || d[u.y][u.x] === 99 && R() < .3); if (b.length) moveTo(u, ...pick(b)); };
  if (u.k === 'bat') { for (let i = 0; i < 2; i++) { const o = D4.concat([[1, 1], [-1, 1], [1, -1], [-1, -1]]).map(e => [u.x + e[0], u.y + e[1]]).filter(c => open(...c) && !at(...c)); if (!o.length) break; o.sort((a, b) => man({ x: a[0], y: a[1] }, P) - man({ x: b[0], y: b[1] }, P)); moveTo(u, ...(R() < .55 && see ? o[0] : pick(o))); } }
  else if (u.k === 'giant_snail' || u.k === 'goop' || u.k === 'rat_king') { if (see && u.tick % 2 && cheb(u, P) > 1) toward(); }
  else if (!see) { if (opts.length && R() < .5) moveTo(u, ...pick(opts)); }
  else if (u.k === 'goblin_bomber' || u.k === 'goblin_conjurer') { if (man(u, P) < 3) { const b = opts.filter(c => man({ x: c[0], y: c[1] }, P) > man(u, P)); if (b.length) moveTo(u, ...pick(b)); } else if (man(u, P) > 5 || u.k === 'goblin_conjurer' && u.x !== P.x && u.y !== P.y) toward(); }
  else if (man(u, P) > 1) toward();
}
function plan(u) {
  if (u.dead || u.stun > 0 || u.intent || !sees(u)) return; const dx = Math.sign(P.x - u.x), dy = Math.sign(P.y - u.y), m = man(u, P);
  const face = () => { if (dx) u.fx = dx < 0; };
  if (u.k === 'boar') { if ((u.x === P.x || u.y === P.y) && clear(u, dx, dy).some(c => c[0] === P.x && c[1] === P.y)) { face(); u.intent = { t: 'charge', dx, dy, cells: clear(u, dx, dy) }; } return; }
  if (u.k === 'goblin_bomber') { if (m <= 6 && m > 1 && u.tick % 2 === 0) { face(); u.intent = { t: 'throw', cells: [[P.x, P.y]] }; } return; }
  if (u.k === 'goblin_conjurer') { if ((u.x === P.x || u.y === P.y) && u.tick % 2 === 0) { face(); u.intent = { t: 'bolt', dx, dy, cells: clear(u, dx, dy) }; } return; }
  if (u.k === 'rat_king') {
    face(); const c = u.tick % 5; if (c === 4) { u.intent = { t: 'call', cells: [] }; return; }
    if (cheb(u, P) <= 1) { const cells = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if ((i || j) && inb(u.x + i, u.y + j)) cells.push([u.x + i, u.y + j]); u.intent = { t: 'hit', cells, dmg: 2 }; }
    else if (c === 2) u.intent = { t: 'hit', cells: D4.flatMap(d => clear(u, d[0], d[1])), dmg: 2 }; return;
  }
  if (m === 1) { face(); if (u.k === 'ogre') u.intent = { t: 'hit', dx, dy, dmg: 2, cells: dx ? [[u.x + dx, u.y], [u.x + dx, u.y - 1], [u.x + dx, u.y + 1]] : [[u.x, u.y + dy], [u.x - 1, u.y + dy], [u.x + 1, u.y + dy]] }; else u.intent = { t: 'hit', dx, dy, dmg: 1, cells: [[P.x, P.y]] }; }
  else if (u.k === 'bat' && cheb(u, P) === 1) u.intent = { t: 'hit', dx, dy, dmg: 1, cells: [[P.x, P.y]] };
}
function them() {
  turnN++; if (frozenAll > 0) { frozenAll--; } else {
    for (const u of us.slice()) act(u);
    for (const b of bombs.slice()) { if (b.n-- <= 0) { bombs.splice(bombs.indexOf(b), 1); blast(b.x, b.y, 1, b.by); } }
  }
  const lit = []; for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) { const c = map[y][x]; if (c.fire > 0) { hurt(at(x, y), 1, 'fire'); c.fire--; c.grass = 0; K.burst(px(x), py(y), 3, ['#ff7a1a', '#ffd23c'], { g: -300 }); for (const [i, j] of D4) if (inb(x + i, y + j)) { const o = map[y + j][x + i]; if (o.grass && !o.fire && R() < .75) lit.push(o); if (o.barrel) { o.barrel = false; bombs.push({ x: x + i, y: y + j, n: 0, vx: px(x + i), vy: py(y + j), barrel: 1 }); } } } }
  lit.forEach(c => c.fire = 2); if (lit.length) K.snd('burn', .5);
  us = us.filter(u => !u.dead); if (frozenAll <= 0) us.forEach(plan); phase = 'you';
}
function next() {
  K.snd('descend'); K.score += 100; floor++; if (floor >= FLOORS) { K.score += P.hp * 50; return K.over({ win: true, title: 'Out the other side', line: 'You walked through the whole mad place and back into daylight. The animals did not notice.' }); }
  phase = 'pick'; choose = K.shuffle(Object.keys(PERK).filter(p => !has(p))).slice(0, 3); K.pickT = 0;
}
function take(i) { const p = choose[i]; if (!p) return; perks.push(p); if (p === 'bread') { P.max += 2; P.hp = P.max; } P.hp = Math.min(P.max, P.hp + 1); K.snd('powerup', .7); enter(); }
function enter() {
  usedGlass = false; aim = null; frozenAll = 0; K.fly = null; build(); P.vx = px(P.x) - 90; P.vy = py(P.y); phase = 'you'; if (has('matchbox')) for (let i = 0; i < 2 && inv.length < 4; i++) inv.push('match'); if (has('goldbomb') && inv.length < 4) inv.push('bomb');
  say(['Get to the stairs', 'Snails slide. Shove one', 'Stand in tall grass to vanish', 'It is colder down here', 'Something big is breathing', 'His floor'][floor]);
}
function marks() { const m = {}; for (const u of us) if (u.intent && !u.dead) for (const [x, y] of u.intent.cells) if (inb(x, y)) m[x + ',' + y] = 1; for (const b of bombs) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (open(b.x + i, b.y + j)) m[(b.x + i) + ',' + (b.y + j)] = b.n > 0 ? 2 : 1; return m; }

K.game({
  id: 'deeper', tag: 'They hit hard. They also hit each other.', name: 'One Floor Down', font: 'Chunky', hot: '#ffcf3a', music: 'm_mad', stick: false,
  sprites: ['the_rogue', 'mob', 'logo_mad', 'grass1', 'grass2', 'i_explosive_barrel', 'downstairs', 'sp_fire', 'i_gold', 'j_heart', 'i_bomb_on', 's_exclamation', 'gelatinous_cube', ...Object.keys(KIND), ...Object.values(ITEM).map(i => i.s), ...Object.values(PERK).map(p => p[0]), ...WALL],
  how: [['arrows', 'walk. Walk into things to hit them'], ['red tiles', 'get hit next turn. Not only you'], ['1 to 4', 'use what you carry'], ['space', 'wait a turn']],
  start() { P = { x: 0, y: 3, hp: 6, max: 6, vx: 0, vy: 0, hurt: 0, bx: 0, by: 0, fx: false }; inv = ['bomb', 'match']; perks = []; floor = 0; kills = 0; turnN = 0; dead = 0; enter(); },
  update(dt) {
    if (msg) msg.t += dt; for (const u of us.concat([P])) { u.vx = K.ease(u.vx, px(u.x), 17, dt); u.vy = K.ease(u.vy, py(u.y), 17, dt); u.bx = K.ease(u.bx || 0, 0, 13, dt); u.by = K.ease(u.by || 0, 0, 13, dt); u.hurt = Math.max(0, u.hurt - dt); }
    for (const b of bombs) { b.vx = K.ease(b.vx, px(b.x), 12, dt); b.vy = K.ease(b.vy, py(b.y), 12, dt); }
    if (K.fly) { K.fly.t += dt * 4.5; if (K.fly.t >= 1) { const f = K.fly.f; K.fly = null; f(); } return; }
    if (dead) { dead -= dt; if (dead <= 0) { const k = P.killer; K.over({ title: 'Eaten', line: k === 'fire' ? 'You burned in your own grass on floor ' + (floor + 1) + '.' : k && k.k ? 'Floor ' + (floor + 1) + '. ' + ({ rat: 'A rat did it.', boar: 'You stood in front of a boar.', ogre: 'The ogre did not even look down.', rat_king: 'The Rat King barely stood up.', bat: 'A bat did it. A bat.', goop: 'You were absorbed.' }[k.k] || 'A goblin will be telling this one for years.') : 'Floor ' + (floor + 1) + '. Bombs count everyone.', tip: k && k.k === 'boar' ? 'step out of the line and the boar knocks itself out on the wall.' : 'step off the red tiles and let monsters hit each other. It pays double.' }); } return; }
    if (phase === 'pick') { K.pickT += dt; for (let i = 0; i < 3; i++) if (K.hit('' + (i + 1))) return take(i); return; }
    if (phase === 'them') { wait -= dt; if (wait <= 0) them(); return; }
    for (let i = 0; i < 4; i++) if (K.hit('' + (i + 1))) return use(i);
    const d = K.hit('left') ? [-1, 0] : K.hit('right') ? [1, 0] : K.hit('up') ? [0, -1] : K.hit('down') ? [0, 1] : null;
    if (d) { if (aim !== null) { const L = clear(P, d[0], d[1], 5); let e = L.find(c => at(...c)) || L[L.length - 1]; const n = e || [P.x, P.y], b = [n[0] + d[0], n[1] + d[1]]; if (inb(...b) && map[b[1]][b[0]].barrel && !at(...n)) e = b; if (e) throwAt(...e); return; } return step(...d); }
    if (K.hit('act')) { if (has('glass') && !usedGlass) { usedGlass = true; frozenAll = 3; say('Time holds its breath'); K.ring(px(P.x), py(P.y), 600, '#fff', .7); K.snd('portal', .6); } return done(); }
    if (K.hit('esc')) aim = null;
    if (K.m.hit) {
      for (let i = 0; i < 4; i++) if (Math.abs(K.m.x - 1170) < 80 && Math.abs(K.m.y - (250 + i * 84)) < 40) return use(i);
      const x = Math.floor((K.m.x - OX) / T), y = Math.floor((K.m.y - OY) / T); if (!inb(x, y)) return;
      if (aim !== null) { if (!map[y][x].wall && cheb(P, { x, y }) <= 5) throwAt(x, y); else say('Too far'); return; }
      if (x === P.x && y === P.y) return done(); const q = bfs(x, y, true), o = D4.map(e => [e, inb(P.x + e[0], P.y + e[1]) ? (P.x + e[0] === x && P.y + e[1] === y ? -1 : q[P.y + e[1]][P.x + e[0]]) : 99]).sort((a, b) => a[1] - b[1])[0]; if (o[1] < 99) step(...o[0]);
    }
  },
  draw() {
    const mk = marks(), lc = LIGHT[floor] || LIGHT[0];
    for (let x = -1; x <= C; x++) for (const y of [-1, N]) spr(WALL[floor], px(x), py(y), T + 1, { al: .55 });
    for (let y = 0; y < N; y++) for (const x of [-1]) spr(WALL[floor], px(x), py(y), T + 1, { al: .55 });
    for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) {
      const c = map[y][x], X = px(x), Y = py(y); if (c.wall) { spr(WALL[floor], X, Y, T + 1); continue; }
      if (c.r < .5) { g.strokeStyle = '#3a3428'; g.lineWidth = 2; g.beginPath(); g.moveTo(X - 24 + c.r * 40, Y + 10 * c.r); g.lineTo(X - 6 + c.r * 40, Y + 8 * c.r); g.moveTo(X + 5, Y + 24 - c.r * 30); g.lineTo(X + 22, Y + 25 - c.r * 30); g.stroke(); }
      const k = mk[x + ',' + y]; if (k) { const a = .32 + .14 * Math.sin(K.rt * 9); g.fillStyle = k === 1 ? `rgba(255,50,30,${a})` : `rgba(255,150,30,${a * .55})`; g.fillRect(X - T / 2 + 3, Y - T / 2 + 3, T - 6, T - 6); K.box(X - T / 2 + 6, Y - T / 2 + 6, T - 12, T - 12, { c: k === 1 ? '#ff4a30' : '#ff9a30', w: 3, seed: x * 9 + y, j: 2 }); }
      if (c.stairs) spr('downstairs', X, Y, T - 4, { al: .75 + .25 * Math.sin(K.rt * 4) });
      if (c.item) spr(c.item === 'gold' ? 'i_gold' : ITEM[c.item].s, X, Y + 4 * Math.sin(K.rt * 3 + x), 44);
      if (c.fire) spr('sp_fire', X, Y + T / 2, 88, { ay: 1, t: K.t + c.r * 9 });
    }
    // everything that stands, back to front
    const S = []; for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) { const c = map[y][x]; if (c.barrel) S.push([py(y) + 1, () => spr('i_explosive_barrel', px(x), py(y) + 34, 68, { ay: 1 })]); if (c.grass && !c.fire) S.push([py(y) + 30, () => { const n = at(x, y) ? .3 : 0; for (let i = 0; i < 3; i++) spr(i % 2 ? 'grass1' : 'grass2', px(x) - 24 + i * 24 + c.r * 8, py(y) + 39, 58 + c.r * 26 - i * 6, { ay: 1, a: Math.sin(K.rt * 1.6 + x + i) * .07 + n * (i - 1) }); }]); }
    for (const b of bombs) S.push([b.vy, () => spr(b.barrel ? 'i_explosive_barrel' : 'i_bomb_on', b.vx, b.vy + 10, 56 + 6 * Math.sin(K.rt * 20))]);
    for (const u of us) S.push([u.vy + 2, () => drawUnit(u)]); S.push([P.vy + 3, () => drawMe()]);
    S.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());
    // lamp: warm near you, cold far away
    const L = g.createRadialGradient(P.vx, P.vy, 90, P.vx, P.vy, 620); L.addColorStop(0, 'rgba(0,0,0,0)'); L.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = L; g.fillRect(0, 0, 1062, H);
    g.globalCompositeOperation = 'overlay'; const A = g.createRadialGradient(P.vx, P.vy, 10, P.vx, P.vy, 430); A.addColorStop(0, lc); A.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .5; g.fillStyle = A; g.fillRect(0, 0, 1062, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (const u of us) { if (u.intent && !u.dead) spr('s_exclamation', u.vx + 28, u.vy - KIND[u.k].h * .62 + 4 * Math.sin(K.rt * 10), 30); if (u.stun && !u.ice) txt('z z', u.vx + 20, u.vy - 50, 22, { a: -.2 }); }
    if (aim !== null) { const x = Math.floor((K.m.x - OX) / T), y = Math.floor((K.m.y - OY) / T); if (inb(x, y)) K.box(px(x) - 36, py(y) - 36, 72, 72, { c: lc, w: 5 }); txt('click a tile or press a direction', 548, 696, 26, { c: lc, out: '#000' }); }
    if (K.fly) { const f = K.fly, u = f.t; spr(f.s, K.lerp(f.from[0], f.to[0], u), K.lerp(f.from[1], f.to[1], u) - Math.sin(u * Math.PI) * 90, 52, { a: u * 9 }); }
    K.drawFx();
    // side column
    g.fillStyle = '#000'; g.fillRect(1066, 0, 220, H); K.line([[1068, -8], [1064, 260], [1070, 500], [1066, 730]], { w: 5 });
    txt('floor ' + (floor + 1), 1172, 40, 40, { c: lc, a: -.03 }); txt(Math.floor(K.score) + '', 1172, 78, 28);
    for (let i = 0; i < P.max; i++) spr('j_heart', 1100 + (i % 4) * 47, 122 + Math.floor(i / 4) * 52, i < P.hp ? 46 + (P.hp <= 2 ? 5 * Math.sin(K.rt * 10) : 0) : 30, { al: i < P.hp ? 1 : .18, fps: 5 });
    for (let i = 0; i < 4; i++) { const y = 250 + i * 84, k = inv[i], on = aim === i; K.box(1104, y - 37, 132, 74, { c: on ? lc : k ? '#fff' : '#444', w: on ? 6 : 3, seed: i + 3 }); txt(i + 1 + '', 1122, y - 18, 22, { c: k ? '#fff' : '#555' }); if (k) { spr(ITEM[k].s, 1176, y - 6, 50, { a: Math.sin(K.rt * 2 + i) * .08 }); txt(ITEM[k].n, 1172, y + 27, 17, { body: true }); } }
    perks.forEach((p, i) => spr(PERK[p][0], 1100 + (i % 5) * 36, 606 + Math.floor(i / 5) * 40, 34)); if (K.btn('wait', 'wait', 1172, 676, 130, 44) && phase === 'you') { K.press('act'); done(); }
    // one line about what you point at, or the floor's hint
    const hx = Math.floor((K.m.x - OX) / T), hy = Math.floor((K.m.y - OY) / T), hu = inb(hx, hy) && us.find(u => u.x === hx && u.y === hy);
    if (aim === null) { if (hu) txt(KIND[hu.k].d, 548, 698, 24, { body: true, out: '#000', ow: 8 }); else if (msg && msg.t < 3) txt(msg.s, 548, 698, 30, { out: '#000', ow: 9, s: K.back(msg.t * 4), alpha: Math.min(1, 3 - msg.t) }); }
    if (phase === 'pick') {
      K.shade(.88); txt('Take one thing down with you', 640, 110, 52, { a: -.02 });
      choose.forEach((p, i) => { const u = K.back(K.pickT * 2.2 - i * .18), x = 270 + i * 370, y = 380 + (i === 1 ? -22 : 14) + (1 - u) * 500, ov = Math.abs(K.m.x - x) < 160 && Math.abs(K.m.y - y) < 190; g.save(); g.translate(x, y); g.rotate([-.03, .015, .035][i] * (ov ? 0 : 1)); g.scale(ov ? 1.05 : 1, ov ? 1.05 : 1); K.line([[-155, -180], [150, -186], [157, 175], [-148, 186]], { close: true, fill: ov ? '#1c1608' : '#000', c: ov ? lc : '#fff', w: 6, seed: i + 4, j: 5 }); spr(PERK[p][0], 0, -62, 150, { a: Math.sin(K.rt * 2 + i) * .07 }); txt(PERK[p][1], 0, 54, 32, { max: 280 }); K.wrap(PERK[p][2], 0, 98, 23, 262); g.restore(); if (K.btn('p' + i, 'take', x, y + 232, 120, 48) || (ov && K.m.ui)) { K.m.ui = false; take(i); } });
    }
  },
  title(t) { spr('mob', 800, 370, 760, { al: .96, a: Math.sin(t * .5) * .008 }); const L = g.createLinearGradient(0, 0, 900, 0); L.addColorStop(0, 'rgba(0,0,0,.96)'); L.addColorStop(.45, 'rgba(0,0,0,.75)'); L.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = L; g.fillRect(0, 0, W, H); txt('madcrawl', 80, 92, 40, { al: 'left', c: '#fff', a: -.03 }); txt('One Floor', 72, 170, 112, { al: 'left', out: '#000', a: -.03 }); txt('Down', 110, 278, 136, { al: 'left', c: '#ffcf3a', out: '#000', a: -.03 });  },
  // demo player
  bot(dt) {
    K.bt = (K.bt || 0) - dt; if (phase === 'pick') { if (K.pickT > (K.TEST ? .2 : 1.2)) take(0); return; } if (phase !== 'you' || dead || K.fly || K.bt > 0) return; K.bt = .22;
    const mk = marks(), safe = (x, y) => open(x, y) && !mk[x + ',' + y] && !map[y][x].fire; let ex; for (let y = 0; y < N; y++) for (let x = 0; x < C; x++) if (map[y][x].stairs) ex = [x, y];
    const go = (d, u) => { K.press(d[0] > 0 ? 'right' : d[0] < 0 ? 'left' : d[1] > 0 ? 'down' : 'up'); };
    if (P.hp <= 3 && inv.includes('meat')) { const i = inv.indexOf('meat'); return use(i); }
    const danger = mk[P.x + ',' + P.y] || map[P.y][P.x].fire, adj = D4.filter(d => { const u = at(P.x + d[0], P.y + d[1]); return u && !u.dead; });
    if (danger && !(adj.length && R() < .35)) { const o = D4.filter(d => safe(P.x + d[0], P.y + d[1]) && !at(P.x + d[0], P.y + d[1])); if (o.length) return go(pick(o)); }
    const grp = us.filter(u => !u.dead && u.k !== 'giant_snail' && cheb(u, P) > 1 && cheb(u, P) <= 5); const i = inv.findIndex(k => ITEM[k].aim); if (i >= 0 && grp.length && R() < .5) { aim = i; const u = pick(grp); return throwAt(u.x, u.y); }
    if (adj.length) return go(pick(adj)); const boss = us.find(u => u.k === 'rat_king'); const q = boss ? bfs(boss.x, boss.y) : bfs(...ex), o = D4.map(d => [d, inb(P.x + d[0], P.y + d[1]) && safe(P.x + d[0], P.y + d[1]) ? q[P.y + d[1]][P.x + d[0]] : 99]).sort((a, b) => a[1] - b[1]); if (o[0][1] < 99) go(o[0][0]); else K.press('act');
  }
});
function shadow(x, y, w) { g.globalAlpha = .5; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y, w, w * .3, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
function drawUnit(u) {
  const k = KIND[u.k], X = u.vx + (u.bx || 0) + (u.hurt ? R(-5, 5) : 0), Y = u.vy + (u.by || 0) + T * .44, b = K.back((K.t - u.born) * 3), hop = u.k === 'bat' ? -16 + 8 * Math.sin(K.rt * 9 + u.ph) : 0; shadow(X, Y - 2, k.h * .34);
  spr(u.k, X, Y + hop, k.h, { ay: 1, fx: u.fx, fps: u.stun ? 0 : 7, t: K.t + u.ph, tint: u.hurt > .14 ? '#fff' : u.ice ? '#8fdcff' : null, sy: b * (1 + .03 * Math.sin(K.rt * 5 + u.ph)), sx: b });
  if (u.k !== 'giant_snail') for (let i = 0; i < u.max; i++) { g.fillStyle = i < u.hp ? '#ff4a3a' : '#3a2020'; const w = Math.min(9, 60 / u.max); g.fillRect(X - u.max * w / 2 + i * w, Y + 3, w - 2, 5); }
}
function drawMe() { g.strokeStyle = LIGHT[floor] || '#ffcf5a'; g.lineWidth = 3; g.globalAlpha = .8; g.beginPath(); g.ellipse(P.vx, P.vy + T * .42, 27 + 2 * Math.sin(K.rt * 5), 9, 0, 0, 7); g.stroke(); g.globalAlpha = 1; const X = P.vx + P.bx, Y = P.vy + P.by + T * .44, mov = Math.abs(P.vx - px(P.x)) + Math.abs(P.vy - py(P.y)) > 4; shadow(X, Y - 2, 24); if (dead) { spr('the_rogue', X, Y, 84, { ay: 1, a: 1.5 * Math.min(1, (.6 - dead) * 4), f: 0 }); return; } const hid = map[P.y][P.x].grass && !map[P.y][P.x].fire; spr('the_rogue', X, Y - (mov ? 8 * Math.abs(Math.sin(K.rt * 18)) : 0), 84, { ay: 1, fx: P.fx, f: mov ? undefined : 0, fps: 14, al: hid ? .55 : 1, tint: P.hurt > .2 ? '#ff5a4a' : null, sy: 1 + .02 * Math.sin(K.rt * 4) }); }
})();

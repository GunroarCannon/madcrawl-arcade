// Bad Dream, a new game from Rem Psycho's drawings. The real rules are in remog.js. Your dream is a grid of pillows and something enormous is leaning over it.
// Step off the red. Step on pictures. Three pictures make a dream, and the dream hits back.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const NX = 9, NY = 4, S = 92, GX = 62, GY = 236, cx = x => GX + x * S + S / 2, cy = y => GY + y * S + S / 2, inG = (x, y) => x >= 0 && y >= 0 && x < NX && y < NY;
// name, what it does, worth on its own, colour. Two the same are worth 2.5 times one, three are worth 6
const IC = {
  cannon: ['Cannon', 'Plain damage.', 3, '#ff8a8a'], fist: ['Fist', 'Hits hard if you stand close to it.', 2, '#fff'], bolt: ['Lightning', 'Damage, and it loses its place.', 2, '#ffe86a'],
  star: ['Stars', 'One more for every near miss since your last dream.', 1, '#ffe86a'], bomb: ['Bomb', 'Big. It goes off where you are standing.', 6, '#ff9f6a'], eyes: ['Eyes', 'It bleeds for a while.', 1, '#ff8ad8'],
  pillow: ['Pillow', 'Takes the next hit for you.', 0, '#fff'], tear: ['Tear', 'Heals you.', 0, '#7fe0ff'], moon: ['Nap', 'Everything slows down.', 0, '#ffe86a'], rainbow: ['Rainbow', 'Turns into whatever is next to it.', 0, '#c98bff'], spiral: ['Again', 'Your last dream happens again at half strength.', 0, '#ffb35a']
};
const UP = {
  feet: { n: 'Light feet', d: 'You hop almost twice as fast.', s: 'w_feather' }, heart: { n: 'Warm milk', d: 'Three hearts back, and room for two more.', s: 'j_heart', max: 2, now() { P.max += 2; P.hp = Math.min(P.max, P.hp + 3); } },
  more: { n: 'Restless', d: 'One more picture on the grid at a time.', s: 'rem_i_paint', max: 2 }, pair: { n: 'Recurring dream', d: 'Two the same count as three.', s: 'rem_i_spiral' },
  cat: { n: 'Sleeping cat', d: 'A near miss scratches it for one.', s: 'rem_i_cat' }, ant: { n: 'Bedbug', d: 'Every dream bites for three on top.', s: 'rem_i_ant', max: 2 },
  fort: { n: 'Pillow fort', d: 'Start every nightmare behind two pillows.', s: 'rem_i_castle' }, fruit: { n: 'Midnight snack', d: 'Every fourth dream heals you.', s: 'rem_i_fruit' }
};
const BOSS = [
  { k: 'finger', n: 'The Finger', hp: 80, c: '#ffe23c', say: 'It is pointing at you' }, { k: 'moon', n: 'The Moon', hp: 120, c: '#8fd8ff', say: 'It knows what you did today' },
  { k: 'lord', n: 'Lord Nobody', hp: 165, c: '#3fd0e8', say: 'He lost his head. He found a mug' }, { k: 'eye', n: 'The Eye', hp: 220, c: '#ff6ad5', say: 'This is the one you never remember' }
];
let P, B, stage, tiles, reds, bugs, row, last, near, slowT, dreamN, queue, clouds, msg, inv, invT, phase, pt, bt, hands, shakeG, bombs, graze, ate;
const wild = (r) => { const q = r.slice(); for (let i = 0; i < 3; i++) if (q[i] === 'rainbow') q[i] = [q[i - 1], q[i + 1], q[i + 2], q[i - 2]].find(k => k && k !== 'rainbow') || 'cannon'; return q; };
const isRed = (x, y, t = 9) => reds.some(r => r.x === x && r.y === y && r.t < t) || bombs.some(b => b.t < t && Math.abs(b.x - x) + Math.abs(b.y - y) <= 1) || bugs.some(b => b.y === y && (b.x - x) * b.d <= 0 && Math.abs(b.x - x) < 2.2);
function newBoss() { const d = BOSS[stage], k = 1 + K.hard * .18; B = { ...d, hp: d.hp * k, max: d.hp * k, t: 2, cnt: 0, hit: 0, bleed: 0, lag: 0, born: K.t, atk: 0 }; reds = []; bugs = []; bombs = []; hands = []; msg = { s: d.n, q: d.say, t: 0 }; inv = 0; if (K.has('fort')) P.pil = Math.max(P.pil, 2); K.snd('thunder', .7); K.shake(.4); }
function drop() {   // put a picture on a tile that is not under your feet
  const want = 4 + K.has('more'); if (tiles.length >= want) return; const free = []; for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) if (!tiles.some(t => t.x === x && t.y === y) && Math.abs(x - P.x) + Math.abs(y - P.y) > 1) free.push([x, y]);
  const bag = ['cannon', 'cannon', 'cannon', 'fist', 'fist', 'bolt', 'bolt', 'star', 'star', 'bomb', 'eyes', 'eyes', 'pillow', 'tear', 'moon', 'rainbow', 'spiral']; let k = pick(bag); if (row.length && R() < .3) k = pick(row); if (k === 'tear' && P.hp >= P.max) k = 'cannon'; if (k === 'spiral' && !last) k = 'star';
  const [x, y] = pick(free); tiles.push({ x, y, k, t: 0, life: R(9, 13) });
}
function red(x, y, t) { if (inG(x, y) && !reds.some(r => r.x === x && r.y === y && Math.abs(r.t - t) < .25)) reds.push({ x, y, t, d: t }); }
// every attack has to leave you somewhere to go: at least one clean tile within three hops
const PAT = {
  col(t) { const x = P.x; for (let y = 0; y < NY; y++) red(x, y, t); hand(x, -1, t); }, row(t) { const y = P.y; for (let x = 0; x < NX; x++) red(x, y, t); hand(NX, y, t); },
  twocol(t) { const a = P.x, b = a + pick([-2, 2, 1, -1]); for (const x of [a, b]) { for (let y = 0; y < NY; y++) red(x, y, t); hand(x, -1, t); } },
  cross(t) { for (let x = 0; x < NX; x++) red(x, P.y, t); for (let y = 0; y < NY; y++) red(P.x, y, t); }, box(t) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) red(P.x + i, P.y + j, t); },
  check(t) { const o = (P.x + P.y) % 2; for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) if ((x + y) % 2 === o) red(x, y, t); },
  sweep(t) { const d = P.x < 4 ? 1 : -1, hole = RI(0, NY - 1); for (let i = 0; i < NX; i++) { const x = d > 0 ? i : NX - 1 - i; for (let y = 0; y < NY; y++) if (y !== (hole + (i > 4 ? 1 : 0)) % NY) red(x, y, t + i * .16); } },
  wave(t) { for (let x = 0; x < NX; x++) { const y = Math.round(1.5 + 1.5 * Math.sin(x * .9 + B.cnt)); red(x, y, t + x * .07); red(x, (y + 2) % NY, t + x * .07); } },
  ring(t) { for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) if (x === 0 || y === 0 || x === NX - 1 || y === NY - 1) red(x, y, t); const c = RI(3, 5); red(c, 1, t + .75); red(c, 2, t + .75); red(c - 1, 1, t + .75); red(c + 1, 2, t + .75); },
  chase(t) { const n = 5 + stage; for (let i = 0; i < n; i++) queue.push({ t: i * .34, f: () => red(P.x, P.y, .62) }); }, half(t) { const l = P.x < NX / 2; for (let x = l ? 0 : 5; x < (l ? 5 : NX); x++) for (let y = 0; y < NY; y++) red(x, y, t + .35); },
  bugs(t) { const d = R() < .5 ? 1 : -1, ys = K.shuffle([0, 1, 2, 3]).slice(0, stage > 2 ? 3 : 2); ys.forEach((y, i) => bugs.push({ y, x: d > 0 ? -1.4 - i * 1.3 : NX + .4 + i * 1.3, d, v: 2.5 + stage * .25 })); K.snd('swish2', .5); }
};
const SETS = [['col', 'col', 'row', 'box', 'twocol'], ['wave', 'check', 'row', 'bugs', 'twocol', 'chase'], ['cross', 'half', 'sweep', 'bugs', 'box', 'chase'], ['ring', 'check', 'sweep', 'cross', 'chase', 'wave', 'bugs', 'half']];
function hand(x, y, t) { hands.push({ x, y, t, d: t }); }
function safe() { for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) { const d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d <= 3 && !isRed(x, y)) return true; } return false; }
function attack() {
  const hurt = 1 - B.hp / B.max, t = Math.max(.5, .9 - stage * .08 - hurt * .14); let k = pick(SETS[stage]); if (k === B.lastK) k = pick(SETS[stage]); B.lastK = k;
  const a = reds.slice(), h = hands.slice(), b = bugs.slice(); PAT[k](t); if (R() < .2 + hurt * .6 + stage * .2 && k !== 'sweep' && k !== 'ring') queue.push({ t: .34, f: () => { const a = reds.slice(), h = hands.slice(); PAT[pick(['col', 'row', 'box'])](t); if (!safe()) { reds = a; hands = h; } } });
  if (k !== 'sweep' && !safe()) { reds = a; hands = h; bugs = b; PAT.box(t); } B.cnt++; B.atk = .5; K.snd(pick(['swish', 'swish2']), .35); return (k === 'sweep' ? 2.2 : k === 'chase' ? 2 : k === 'bugs' ? 1.3 : k === 'ring' ? 1.7 : 1.05) - hurt * .25 - stage * .07;
}
function hurtB(n, c = '#fff') { if (!B || B.hp <= 0) return; n = Math.round(n * 10) / 10; B.hp -= n; B.hit = .16; K.score += Math.round(n * 10); K.pop('-' + n, 1060 + R(-70, 70), 330 + R(-60, 40), c, 30 + Math.min(40, n * 1.6)); K.burst(1060 + R(-50, 50), 380, 6 + Math.min(20, n), ['#fff', c], { v: 340 }); K.shake(.08 + n * .012); if (B.hp <= 0) bossDown(); else if (!inv && B.hp < B.max * .5) flipOver(); }
function flipOver() { inv = 1; invT = 0; shakeG = 1; K.slow(.3, .7); K.shake(.7); K.snd('bigboom', .8); K.ring(520, 420, 900, '#fff', .7, 26); msg = { s: 'Wake up', q: '', t: 0 }; }
function bossDown() { B.hp = 0; phase = 'down'; pt = 0; reds = []; bugs = []; bombs = []; hands = []; queue = []; K.score += 800 + stage * 400 + P.hp * 50; K.slow(.25, 1); K.boom(1060, 380, 190); K.snd('bigboom'); K.snd('yeah', .7); }
function hit() { if (P.inv > 0) return; P.inv = 1.1; graze = 0; if (P.pil > 0) { P.pil--; K.pop('pillow', cx(P.x), cy(P.y) - 60, '#fff', 34); K.burst(cx(P.x), cy(P.y), 18, ['#fff', '#ddd'], { v: 260 }); K.snd('squash', .8); return; } P.hp--; K.snd('pain', .8); K.shake(.55); K.stop(.07); K.burst(cx(P.x), cy(P.y), 18, ['#ff3b2a', '#a01010'], { v: 360 }); K.pop('-1', cx(P.x), cy(P.y) - 60, '#ff5a4a', 44); if (P.hp <= 0) K.over({ title: 'You woke up', line: BOSS[stage].n + ' got you. ' + dreamN + ' dreams, best one did ' + P.top + '.', tip: 'three of the same picture hit six times as hard as one. Leave the others where they are.' }); }
function move(dx, dy) { const x = P.x + dx, y = P.y + dy; if (!inG(x, y) || P.cd > 0) return; if (reds.some(r => r.x === P.x && r.y === P.y && r.t < .22)) { graze++; near++; K.score += 15; K.pop('close', cx(P.x), cy(P.y) - 50, '#ffe86a', 24); if (K.has('cat')) hurtB(1, '#ffe86a'); } P.x = x; P.y = y; P.cd = K.has('feet') ? .075 : .125; P.hop = 1; if (dx) P.fx = dx < 0; K.snd('step', .35, R(.9, 1.2)); const i = tiles.findIndex(t => t.x === x && t.y === y); if (i >= 0) grab(tiles.splice(i, 1)[0]); }
function grab(t) { if (row.length >= 3) return; row.push(t.k); K.snd('item', .6, 1 + row.length * .12); K.burst(cx(t.x), cy(t.y), 8, IC[t.k][3], { v: 200 }); if (row.length === 3) queue.push({ t: .12, f: dream }); }
function dream(half) {
  const q = wild(row), cnt = {}; for (const k of q) cnt[k] = (cnt[k] || 0) + 1; const m = n => n === 3 || (n === 2 && K.has('pair')) ? 6 : n === 2 ? 2.5 : 1; let i = 0, big = Math.max(...Object.values(cnt)); dreamN++; row = []; const tot0 = B.hp;
  const fire = (k, n, f) => { const e = m(n) * f, at = i++ * .2, C = IC[k][3]; queue.push({ t: at, f: () => { if (phase !== 'play') return; P.cast = .25; if (n > 1) K.pop(IC[k][0] + ' x' + n, cx(P.x), cy(P.y) - 84, C, 26 + n * 9); const X = 1060, Y = 380;
    const shoot = (d, s) => { K.fly.push({ k: 'rem_i_' + k, x: cx(P.x), y: cy(P.y), x1: X + R(-40, 40), y1: Y + R(-60, 60), t: 0, h: 40 + n * 22, d, c: C }); K.snd(s, .7); };
    if (k === 'cannon') shoot(3 * e, 'cannon'); if (k === 'fist') shoot((P.x > 5 ? 5 : 2) * e, 'hit1'); if (k === 'bolt') { shoot(2 * e, 'zap'); B.t += .35 * n; } if (k === 'star') { shoot((1 + Math.min(6, near)) * e * .8, 'laser'); near = 0; } if (k === 'eyes') { B.bleed += 4 * e; K.snd('wet', .7); }
    if (k === 'bomb') { bombs.push({ x: P.x, y: P.y, t: 1.1, d: 6 * e }); K.snd('burn', .7); } if (k === 'pillow') { P.pil = Math.min(4, P.pil + n); K.snd('squash', .6); } if (k === 'tear') { P.hp = Math.min(P.max, P.hp + (n === 3 ? 4 : n)); K.snd('powerup', .6); } if (k === 'moon') { slowT = Math.max(slowT, 1.4 + n * 1.1); K.snd('ghost', .6); }
    if (k === 'spiral' && last) { const L = last; for (const z in L) if (z !== 'spiral') fire(z, L[z], f * .5 * (n > 1 ? 2 : 1)); } } }); };
  const prev = last; for (const k in cnt) { fire(k, cnt[k], 1); } queue.push({ t: .05, f: () => { } }); last = Object.keys(cnt).some(k => k !== 'spiral') ? cnt : prev; if (K.has('ant')) hurtB(3 * K.has('ant'), '#9dff5a'); if (K.has('fruit') && dreamN % 4 === 0) P.hp = Math.min(P.max, P.hp + 1); if (big === 3) { K.ring(cx(P.x), cy(P.y), 420, '#fff', .5, 14); K.slow(.4, .35); K.score += 100; }
}
function boss(t) {
  const b = B, k = K.back(Math.min(1, (K.t - b.born) * .9)), X = 1068 + (1 - k) * 420 + Math.sin(K.t * 1.1) * 12 - b.atk * 46, Y = 372 + Math.cos(K.t * .9) * 12, sh = b.hit > .06 ? R(-9, 9) : 0, down = phase === 'down' ? pt : 0, o = { a: Math.sin(K.t * 1.3) * .04 + down * .5, tint: b.hit > .1 ? '#fff' : null, al: Math.max(0, 1 - down * .7) }, y = Y + down * down * 260;
  if (b.k === 'finger') { spr('rem_finger', X + sh, y - 26, 300, { ...o, fps: b.lag > 0 ? 3 : 7 }); eye(X - 10, y + 190, 92); }
  if (b.k === 'moon') spr('rem_moon', X + sh, y + 10, 400 + Math.sin(K.t * 7) * 5, { ...o, a: o.a + Math.sin(K.t * 1.7) * .09 });
  if (b.k === 'lord') { spr('rem_lord', X + sh + 14, y + 54, 400, { ...o, sy: 1 + Math.sin(K.t * 3) * .012 }); spr('rem_mug', X + sh + 12 + Math.sin(K.t * 2) * 7, y - 190 + Math.sin(K.t * 3) * 8 - b.atk * 30, 112, { ...o, a: Math.sin(K.t * 2) * .13 - b.atk * .5 }); }
  if (b.k === 'eye') { spr('rem_finger', X - 30 + sh, y - 176, 170, { ...o, a: o.a - .5, fps: 9 }); spr('rem_finger', X + 110 + sh, y + 196, 170, { ...o, a: o.a + 2.6, fps: 9, fx: true }); eye(X + sh, y, 215, 1); }
}
function eye(x, y, h, big) { spr('rem_eye', x, y, h, { sy: Math.sin(K.t * .7) > .985 ? .15 : 1, tint: B && B.hit > .1 ? '#fff' : null }); if (!big) return; const a = Math.atan2(cy(P.y) - y, cx(P.x) - x); for (let i = 3; i > 0; i--) K.circ(x + Math.cos(a) * 52 - 10, y + Math.sin(a) * 34, 16 * i, { c: ['#fff', '#ff6ad5', '#7fe0ff'][i - 1], fill: i === 1 ? '#000' : undefined, w: 5, seed: i }); }
K.game({
  id: 'rem', tag: 'You are asleep. It is not.', name: 'Bad Dream', font: 'Chunky', hot: '#c98bff', music: 'm_rem', up: UP,
  sprites: ['little_kid', 'rem_finger', 'rem_eye', 'rem_moon', 'rem_lord', 'rem_mug', 'rem_cloud', 'rem_cover', ...Object.keys(IC).map(k => 'rem_i_' + k), 'rem_i_ant', 'j_heart'],
  how: [['arrows', 'hop. Or click the tile next to you'], ['red tiles', 'are about to get hit'], ['pictures', 'step on three to make a dream'], ['the same', 'three times is worth six'], ['half way', 'the dream turns inside out']],
  start() { P = { x: 2, y: 2, vx: cx(2), vy: cy(2), hp: 5, max: 5, pil: 0, cd: 0, inv: 0, hop: 0, cast: 0, top: 0, fx: false }; stage = 0; tiles = []; reds = []; bugs = []; bombs = []; row = []; queue = []; hands = []; K.fly = []; last = null; near = 0; slowT = 0; dreamN = 0; graze = 0; inv = 0; invT = 9; shakeG = 0; phase = 'play'; pt = 0; bt = 0; clouds = [...Array(7)].map((_, i) => ({ x: R(0, W), y: R(60, 680), h: R(60, 170), v: R(8, 26), fx: R() < .5 })); newBoss(); for (let i = 0; i < 4; i++) drop();
    const q = +new URLSearchParams(location.search).get('boss'); if (q) { stage = q - 1; newBoss(); } K.stats = () => ({ boss: stage + 1, bhp: Math.round(B.hp), hp: P.hp, dreams: dreamN, top: P.top }); },
  update(dt0) {
    const dt = dt0 * (slowT > 0 ? .45 : 1); slowT = Math.max(0, slowT - dt0); pt += dt0; msg.t += dt0; invT += dt0; shakeG = K.ease(shakeG, 0, 1.6, dt0); P.cd -= dt0; P.inv = Math.max(0, P.inv - dt0); P.hop = K.ease(P.hop, 0, 11, dt0); P.cast = Math.max(0, P.cast - dt0); P.vx = K.ease(P.vx, cx(P.x), 24, dt0); P.vy = K.ease(P.vy, cy(P.y), 24, dt0);
    for (const c of clouds) { c.x -= c.v * dt; if (c.x < -200) { c.x = W + 200; c.y = R(60, 680); } }
    const now = queue; queue = []; for (const q of now) { q.t -= dt0; if (q.t <= 0) q.f(); else queue.push(q); }
    K.fly = K.fly.filter(f => { f.t += dt0 * 3.2; if (f.t >= 1) { const n = Math.round(f.d * 10) / 10; P.top = Math.max(P.top, n); K.fx('fx_hit1', f.x1, f.y1, 130, 24); K.snd(n > 9 ? 'boom' : 'hit2', .7); hurtB(n, f.c); return false; } return true; });
    B.hit = Math.max(0, B.hit - dt0); B.atk = K.ease(B.atk, 0, 5, dt0);
    if (phase === 'down') { if (pt > 1.7) { stage++; if (stage >= 4) return K.over({ win: true, title: 'Good morning', line: 'You slept through all four. Your best dream did ' + P.top + '.' }); phase = 'play'; pt = 0; row = []; K.offer('The dream changes', () => { newBoss(); tiles = []; for (let i = 0; i < 4; i++) drop(); }); } return; }
    for (const [k, x, y] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) if (K.hit(k) || (K.key(k) && P.cd < -.07)) { move(x, y); break; }
    if (K.m.hit) { const x = Math.floor((K.m.x - GX) / S), y = Math.floor((K.m.y - GY) / S); if (inG(x, y) && (x !== P.x || y !== P.y)) { const a = x - P.x, b = y - P.y; if (Math.abs(a) >= Math.abs(b)) move(Math.sign(a), 0); else move(0, Math.sign(b)); } }
    if (phase !== 'play' || K.state !== 'play') return;
    if (B.bleed > 0) { B.bt = (B.bt || 0) + dt; if (B.bt > .5) { B.bt = 0; const n = Math.min(B.bleed, 1 + B.bleed * .12); B.bleed -= n; hurtB(n, '#ff8ad8'); if (phase !== 'play') return; } }
    B.t -= dt; if (B.t <= 0) B.t = attack();
    for (const r of reds) r.t -= dt; for (const r of reds) if (r.t <= 0) { r.dead = 1; r.boom = 1; if (r.x === P.x && r.y === P.y) hit(); } if (reds.some(r => r.dead)) { for (const r of reds) if (r.dead) { K.burst(cx(r.x), cy(r.y), 4, ['#ff3b2a', '#fff'], { v: 220 }); tiles = tiles.filter(t => !(t.x === r.x && t.y === r.y && t.t > 6)); } K.snd('smack', .5, R(.8, 1.1)); K.shake(.12); shakeG = Math.max(shakeG, .25); reds = reds.filter(r => !r.dead); }
    for (const h of hands) h.t -= dt; hands = hands.filter(h => h.t > -.25); for (const b of bombs) { b.t -= dt; if (b.t <= 0) { K.boom(cx(b.x), cy(b.y), 130); hurtB(b.d, '#ff9f6a'); if (Math.abs(b.x - P.x) + Math.abs(b.y - P.y) <= 1) hit(); } } bombs = bombs.filter(b => b.t > 0);
    for (const b of bugs) { b.x += b.d * b.v * dt; if (b.y === P.y && Math.abs(b.x - P.x) < .42) hit(); } bugs = bugs.filter(b => b.d > 0 ? b.x < NX + .5 : b.x > -1.5); tiles = tiles.filter(t => (t.t += dt) < t.life); if (K.state === 'play' && R() < dt * 2.6) drop(); if (tiles.length < 2) drop();
  },
  title(t) { g.globalAlpha = .34; spr('rem_cover', 800 + Math.sin(t * .2) * 14, 380 + Math.cos(t * .17) * 12, 1500, { al: 1 }); g.globalAlpha = 1; const G1 = g.createLinearGradient(0, 0, 900, 0); G1.addColorStop(0, 'rgba(0,0,0,.94)'); G1.addColorStop(.55, 'rgba(0,0,0,.72)'); G1.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G1; g.fillRect(0, 0, W, H);
    spr('rem_finger', 1000, 300, 430, { fps: 7, t }); spr('rem_eye', 975, 580, 130, { sy: Math.sin(t * 1.1) > .97 ? .12 : 1 }); spr('rem_moon', 1196, 236 + Math.sin(t) * 8, 150, { a: Math.sin(t * 1.3) * .1 }); txt('Rem', 74, 130, 150, { al: 'left', out: '#000', a: -.04 }); txt('Psycho', 110, 260, 138, { al: 'left', c: '#c98bff', out: '#000', a: -.03 }); },
  draw() {
    const pulse = Math.sin(K.t * 9); for (const c of clouds) spr('rem_cloud', c.x, c.y, c.h, { al: .3, fx: c.fx });
    if (slowT > 0) K.shade(.22, '#3a6aff'); boss(K.t);
    for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) { const r = reds.filter(r => r.x === x && r.y === y).sort((a, b) => a.t - b.t)[0], bm = bombs.some(b => Math.abs(b.x - x) + Math.abs(b.y - y) <= 1), j = shakeG * 16 + (inv ? 5 : 0), ox = (K.hash(x * 9 + y) - .5) * j, oy = (K.hash(x + y * 31) - .5) * j * 1.6 + (inv ? Math.sin(K.t * 2 + x * .7) * 5 : 0), u = r ? 1 - r.t / r.d : 0; const a = S * .5 - 5; K.line([[cx(x) + ox - a, cy(y) + oy - a], [cx(x) + ox + a, cy(y) + oy - a], [cx(x) + ox + a, cy(y) + oy + a], [cx(x) + ox - a, cy(y) + oy + a]], { close: true, fill: r ? (inv ? `rgb(${u * 25 | 0},${60 + u * 150 | 0},${60 + u * 160 | 0})` : `rgb(${40 + u * 190 | 0},${10 + u * 20 | 0},${16 + u * 10 | 0})`) : x === P.x && y === P.y ? '#2c1a44' : '#000', c: r ? (inv ? '#00c4d5' : '#ff3b2a') : bm ? '#ff9f6a' : '#fff', w: r ? 4 + u * 4 : 3, seed: x * 7 + y * 13, j: 3, step: 60 }); if (r) { const q = a * (1 - u); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(cx(x) + ox - q, cy(y) + oy - q, q * 2, q * 2); } }
    for (const t of tiles) { const k = K.back(t.t * 4), f = t.life - t.t < 2 && pulse > .3; if (!f) { spr('rem_i_' + t.k, cx(t.x), cy(t.y) + Math.sin(K.t * 3 + t.x) * 3, 70 * k, { f: 0 }); if (row.includes(t.k) || (row.length && t.k === 'rainbow')) K.box(cx(t.x) - 40, cy(t.y) - 40, 80, 80, { c: IC[t.k][3], w: 5, seed: t.x + 50, still: true }); } }
    for (const h of hands) if (h.t < .3) { const u = Math.min(1, 1 - Math.max(0, h.t) / .3), v = h.t < 0 ? 1 + h.t * 4 : 1; if (h.y < 0) spr('rem_finger', cx(h.x), GY - 250 + u * 330 * v, 190, { a: Math.PI, f: 0, al: .96 }); else spr('rem_finger', GX + NX * S + 210 - u * 420 * v, cy(h.y), 170, { a: -Math.PI / 2, f: 0, al: .96 }); }
    for (const b of bugs) spr('rem_i_ant', cx(b.x), cy(b.y), 76, { a: b.d * Math.PI / 2, sx: 1 + Math.sin(K.t * 30) * .08 }); for (const b of bombs) { spr('rem_i_bomb', cx(b.x), cy(b.y), 74 + pulse * 6); txt(b.t.toFixed(1), cx(b.x), cy(b.y) + 30, 22, { out: '#000' }); }
    const hy = P.vy - Math.sin(P.hop * Math.PI) * 26; g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(P.vx, P.vy + 34, 24, 8, 0, 0, 7); g.fill(); if (!(P.inv > 0 && Math.floor(K.rt * 16) % 2)) spr('little_kid', P.vx, hy + 38, 104, { ay: 1, mul: '#ffe23c', fps: 7, fx: P.fx, sy: 1 + P.hop * .12 - P.cast * .5, sx: 1 + P.cast * .6 }); for (let i = 0; i < P.pil; i++) spr('rem_i_pillow', P.vx + Math.cos(K.t * 2 + i * 6.28 / P.pil) * 46, hy - 10 + Math.sin(K.t * 2 + i * 6.28 / P.pil) * 16, 34);
    for (const f of K.fly) { const u = f.t * f.t; spr(f.k, K.lerp(f.x, f.x1, u), K.lerp(f.y, f.y1, u) - Math.sin(u * Math.PI) * 120, f.h, { a: f.t * 7 }); }
    // the row you are dreaming, your hearts, and it
    for (let i = 0; i < 3; i++) { const x = 104 + i * 92, k = row[i]; K.box(x - 41, 108, 82, 82, { c: k ? IC[k][3] : '#77707f', w: k ? 6 : 3, seed: i + 90, fill: '#000' }); if (k) spr('rem_i_' + k, x, 149, 70); else txt(i + 1 + '', x, 150, 34, { c: '#4a4450' }); } if (last) { txt('last', 384, 112, 20, { c: '#a79db3' }); let i = 0; for (const k in last) for (let n = 0; n < last[k]; n++) spr('rem_i_' + k, 356 + i++ * 34, 142, 30, { al: .8 }); }
    if (near > 0) txt(near + ' near miss' + (near > 1 ? 'es' : ''), 390, 178, 22, { c: '#ffe86a' });
    for (let i = 0; i < P.max; i++) spr('j_heart', 78 + i * 42, 656, 42, { al: i < P.hp ? 1 : .18, fps: i < P.hp ? 6 : 0 }); txt(Math.floor(K.score) + '', 640, 660, 46, { c: '#c98bff' });
    const bw = 330, bx = 900; K.box(bx, 76, bw, 26, { c: '#fff', w: 4, fill: '#000', still: true }); g.fillStyle = B.hit > .05 ? '#fff' : B.c; g.fillRect(bx + 5, 81, (bw - 10) * Math.max(0, B.hp) / B.max, 16); txt(B.n, bx + bw / 2, 46, 34, { c: B.c }); for (let i = 0; i < 4; i++) K.circ(1012 + i * 36, 126, 9, { fill: i < stage ? '#fff' : i === stage ? B.c : '#000', c: '#fff', w: 3, seed: i });
    K.drawFx(); if (inv && invT > .12) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(-40, -40, W + 80, H + 80); g.globalCompositeOperation = 'source-over'; } if (msg.t < 2.2) { const u = K.back(msg.t * 3), al = Math.min(1, (2.2 - msg.t) * 3); g.globalAlpha = al; txt(msg.s, 480, 400, 96 * u, { c: inv ? '#fff' : B.c, out: '#000', ow: 18, a: -.04 }); if (msg.q) txt(msg.q, 480, 474, 30, { body: true, out: '#000', ow: 10 }); g.globalAlpha = 1; }
    const hx = Math.floor((K.m.x - GX) / S), hyy = Math.floor((K.m.y - GY) / S), ht = tiles.find(t => t.x === hx && t.y === hyy); if (ht && !K.touch) txt(IC[ht.k][0] + '. ' + IC[ht.k][1], 480, 626, 24, { body: true, out: '#000', ow: 8, c: IC[ht.k][3] }); else if (stage === 0 && dreamN < 2) txt(row.length ? 'the same again makes it much stronger' : 'step on the pictures', 480, 626, 26, { body: true, c: '#d8cfe2' });
  },
  bot(dt) {
    bt -= dt; if (bt > 0 || phase !== 'play') return; bt = .13 + (1 - SK) * .16; const D = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]; let best = null, bs = -1e9;
    const see = .24 + (1 - SK) * .3, danger = (x, y, t) => { let d = 0; for (const r of reds) if (r.d - r.t > see && r.x === x && r.y === y && r.t > t - .1 && r.t < t + .5) d += 40 / Math.max(.15, r.t); for (const b of bombs) if (Math.abs(b.x - x) + Math.abs(b.y - y) <= 1) d += 20 / Math.max(.2, b.t); for (const b of bugs) if (b.x > -.8 + (1 - SK) && b.x < NX - .2 - (1 - SK) && b.y === y && (x - b.x) * b.d > -.5 && Math.abs(b.x - x) < 2.4) d += 60; return d; };
    for (const [dx, dy] of D) { const x = P.x + dx, y = P.y + dy; if (!inG(x, y)) continue; let s = -danger(x, y, .1), m = 1e9; if (s < -1) { for (let a = 0; a < NX; a++) for (let b = 0; b < NY; b++) if (!danger(a, b, .3)) m = Math.min(m, Math.abs(a - x) + Math.abs(b - y)); s -= m * 30; } for (const t of tiles) { const v = (row.includes(t.k) ? 3.4 : row.length ? 1 : 1.3) * (t.k === 'tear' && P.hp < 4 ? 2.5 : 1), d = Math.abs(t.x - x) + Math.abs(t.y - y); s += v / (d + .7); } if (!dx && !dy) s -= .1; if (s > bs) { bs = s; best = [dx, dy]; } }
    if (R() > SK && R() < .25) best = pick(D); if (best && (best[0] || best[1])) K.press(best[0] < 0 ? 'left' : best[0] > 0 ? 'right' : best[1] < 0 ? 'up' : 'down');
  }
});
})();

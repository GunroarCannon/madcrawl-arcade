// Late Again: a Cards of Loop morning. Get dressed, eat, drink something and get out the door before the clock runs out.
// Every card you step on turns over. The numbers say how many monsters are hiding next to it. Wake one and it follows you.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const NEED = { clothes: 'boot sneakers hoodie sweater vest tshirt sandals flipflops', food: 'apple banana pear pie pancakes sandwich', drink: 'coffee tea soda milkshake water' };
const OF = {}; for (const k in NEED) for (const c of NEED[k].split(' ')) OF[c] = k;
const ACT = { run: 'A free step.', help: 'Someone takes the closest monster away.', kick: 'Kicks every monster next to you back to sleep for 2 steps.', talk: 'Turns over the four cards around you.', ignore: 'The next monster that gets you is ignored.' };
const RUDE = ['mock', 'scorn', 'fight'];
const DAYS = [{ c: 7, r: 5, m: 4, steps: 24 }, { c: 8, r: 5, m: 6, steps: 28 }, { c: 8, r: 6, m: 8, steps: 33 }, { c: 9, r: 6, m: 10, steps: 37 }, { c: 9, r: 6, m: 12, steps: 39 }];
const UP = {
  early: { n: 'Early alarm', d: 'Four more steps every morning.', s: 'j_clock', max: 3 }, skull: { n: 'Headphones', d: 'The first monster that gets you each morning is ignored.', s: 'card_ignore' }, slow: { n: 'Lullaby', d: 'Awake monsters sleep two steps longer before they follow.', s: 'card_loop' },
  ask: { n: 'Nosy', d: 'Every morning starts with one monster already found.', s: 'card_talk', max: 2 }, heart: { n: 'Spare heart', d: 'A heart back, and room for one more.', s: 'j_heart', max: 2, now() { top++; lives = Math.min(top, lives + 2); } }, tidy: { n: 'Laid out clothes', d: 'Your clothes are face up from the start.', s: 'card_hoodie' }
};
let mornings = 0, unfair = 0, top, D, grid, P, door, got, mons, steps, day, lives, phase, pt, msg, free, shield, cw, ch, ox, oy, bt, caughtN, lateN;
const inb = (x, y) => x >= 0 && y >= 0 && x < D.c && y < D.r;
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], N4 = N8.slice(0, 4);
const cell = (x, y) => grid[y][x], cx = x => ox + x * cw + cw / 2, cy = y => oy + y * ch + ch / 2;
// Deals a morning, then walks it in its head the way a careful person would: only onto cards the numbers prove are safe.
// If that walk cannot finish in time the morning is dealt again, so you never have to guess.
function build() { let best = null, bs = -1e9; for (let i = 0; i < 220; i++) { deal(); const s = solve(); if (s > bs) { bs = s; best = grid; } if (s >= 3) break; } grid = best; mornings++; if (bs < 0) unfair++; phase = 'walk'; pt = 0; msg = { s: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][day] + '. Get dressed, eat, drink, go', t: 0 }; }
function deal() {
  D = DAYS[day]; cw = Math.min(120, 1000 / D.c); ch = Math.min(112, 560 / D.r); ox = 640 - D.c * cw / 2; oy = 120;
  P = { x: 0, y: Math.floor(D.r / 2), vx: 0, vy: 0 }; door = { x: D.c - 1, y: Math.floor(D.r / 2) }; got = {}; mons = []; steps = D.steps + K.has('early') * 4 - K.hard; free = 0; shield = K.has('skull');
  const safe = (x, y) => Math.abs(x - P.x) <= 1 && Math.abs(y - P.y) <= 1 || x === door.x && y === door.y;
  grid = Array.from({ length: D.r }, (_, y) => Array.from({ length: D.c }, (_, x) => ({ k: null, open: 0, mon: 0, x, y })));
  const spots = K.shuffle(grid.flat().filter(c => !safe(c.x, c.y)));
  for (let i = 0; i < D.m; i++) { const c = spots.pop(); c.mon = RI(1, 7); if (i < K.has('ask')) c.open = c.peek = 1; }
  for (const need of ['clothes', 'food', 'drink']) for (let i = 0; i < 2; i++) { const c = spots.pop(); if (c) { c.k = pick(NEED[need].split(' ')); c.tidy = need === 'clothes' && K.has('tidy'); } }
  for (const c of grid.flat()) if (!c.k && !c.mon) c.k = R() < .28 ? pick(Object.keys(ACT)) : R() < .2 && !safe(c.x, c.y) ? pick(RUDE) : pick(['greet', 'pet', 'videogames', 'loop']);
  cell(P.x, P.y).k = 'bed'; cell(P.x, P.y).used = 1; cell(door.x, door.y).used = 1; cell(door.x, door.y).k = 'door'; show(P.x, P.y); for (const c of grid.flat()) if (RUDE.includes(c.k) || c.tidy) show(c.x, c.y);   // rude cards are face up, so waking something is your own doing
}
const near8 = (c, G2) => N8.filter(([i, j]) => inb(c.x + i, c.y + j)).map(([i, j]) => G2[c.y + j][c.x + i]);
function proven(G2) {   // which hidden cards the open numbers prove safe (1) or monster (2)
  const mark = new Map(), clues = G2.flat().filter(c => c.open && !c.mon && c.k !== 'door').map(c => ({ n: count(c.x, c.y), nb: near8(c, G2) }));
  for (let ch = 1; ch;) { ch = 0; for (const q of clues) { let left = q.n; const un = []; for (const o of q.nb) { if (o.mon && o.open || mark.get(o) === 2) left--; else if (!o.open && !mark.has(o)) un.push(o); } if (!un.length) continue; if (left === 0 || left === un.length) { for (const o of un) mark.set(o, left ? 2 : 1); ch = 1; } } }
  return mark;
}
function solve() {   // steps to spare at the end of a walk with no guesses, or less than nothing
  const keep = grid, G2 = grid = grid.map(r => r.map(c => ({ ...c }))); let at = cell(P.x, P.y), left = steps; const have = {}, done = () => have.clothes && have.food && have.drink; let out = -99;
  for (let k = 0; k < 80; k++) {
    const mark = proven(G2), ok = c => c.mon ? 0 : c.open ? !(RUDE.includes(c.k) && !c.trod && count(c.x, c.y)) : mark.get(c) === 1, D2 = new Map([[at, 0]]), q = [at]; let goal = null, gs = 1e9;
    for (let i = 0; i < q.length; i++) { const c = q[i], d = D2.get(c); if (c !== at) { const want = done() ? c.k === 'door' && c.x === door.x ? 0 : 99 : c.open ? OF[c.k] && !have[OF[c.k]] ? -3 : 99 : c.k === 'door' ? 99 : Math.abs(c.x - door.x) * .2; if (want < 99 && d + want < gs) { gs = d + want; goal = c; } } for (const [a, b] of N4) if (inb(c.x + a, c.y + b)) { const o = G2[c.y + b][c.x + a]; if (!D2.has(o) && (ok(o) || done() && o.x === door.x && o.y === door.y)) { D2.set(o, d + 1); q.push(o); } } }
    if (!goal) break; left -= D2.get(goal); at = goal; if (done() && goal.x === door.x && goal.y === door.y) { out = left; break; } show(goal.x, goal.y); goal.trod = 1; if (OF[goal.k]) have[OF[goal.k]] = 1;
  }
  grid = keep; return out;
}
const count = (x, y) => N8.filter(([i, j]) => inb(x + i, y + j) && cell(x + i, y + j).mon && !cell(x + i, y + j).gone && !mons.some(m => m.c === cell(x + i, y + j))).length;
function wake(c) { if (c.gone || mons.some(m => m.c === c)) return; c.open = 1; mons.push({ c, x: c.x, y: c.y, vx: cx(c.x), vy: cy(c.y), sleep: 1 + K.has('slow') * 2, tick: 1, id: c.mon }); K.snd('l_mon' + pick([1, 2, 3, 5]), .7); }
function caught(m) { if (shield) { shield = 0; K.pop('ignored', cx(P.x), cy(P.y) - 40, '#9dff5a', 30); m.c.gone = 1; m.c.open = 1; return; } lives--; caughtN++; K.shake(.6); K.snd('l_scream3', .7); K.pop('caught', cx(P.x), cy(P.y) - 40, '#ff4d6d', 40); m.c.gone = 1; m.c.open = 1; K.burst(m.vx, m.vy, 14, '#ff4d6d'); if (lives <= 0) { phase = 'dead'; pt = 0; } }
function show(x, y) {
  const c = cell(x, y); if (c.open) return; c.open = 1; if (c.mon) return;
  if (count(x, y) === 0) for (const [i, j] of N8) if (inb(x + i, y + j)) show(x + i, y + j);
}
function land(x, y) {
  const c = cell(x, y); show(x, y);
  if (c.mon && !c.gone) { const m = mons.find(m => m.c === c); if (m && (m.x !== x || m.y !== y)) return; wake(c); caught(mons.find(m => m.c === c)); return; }
  if (c.used) return; c.used = 1; const k = c.k;
  if (OF[k] && !got[OF[k]]) { got[OF[k]] = k; K.snd('item', .8); K.pop(OF[k], cx(x), cy(y) - 40, '#9dff5a', 30); K.score += 50; }
  if (RUDE.includes(k)) { let n = 0; for (const [i, j] of N8) if (inb(x + i, y + j) && cell(x + i, y + j).mon && !cell(x + i, y + j).gone && !mons.some(m => m.c === cell(x + i, y + j))) { wake(cell(x + i, y + j)); n++; } if (n) K.pop('that woke something', cx(x), cy(y) - 60, '#ff4d6d', 22); }
  if (k === 'run') { free = 1; K.pop('free step', cx(x), cy(y) - 40, '#ffd23c', 26); }
  if (k === 'help') { const m = mons.filter(m => !m.c.gone).sort((a, b) => dist(a, P) - dist(b, P))[0]; if (m) { m.c.gone = 1; K.pop('taken away', m.vx, m.vy - 40, '#9dff5a', 26); K.snd('yeah', .6); } }
  if (k === 'kick') { for (const m of mons) if (!m.c.gone && Math.max(Math.abs(m.x - x), Math.abs(m.y - y)) <= 1) { m.sleep = 3; K.pop('kicked', m.vx, m.vy - 40, '#ffd23c', 24); } K.snd('smack', .8); }
  if (k === 'talk') { for (const [i, j] of N4) if (inb(x + i, y + j)) { const o = cell(x + i, y + j); if (o.mon && !o.open) { o.open = 1; o.peek = 1; } else show(x + i, y + j); } K.pop('asked around', cx(x), cy(y) - 40, '#ffd23c', 22); }
  if (k === 'ignore') shield = 1;
}
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function step(dx, dy) {
  if (phase !== 'walk') return; const x = P.x + dx, y = P.y + dy; if (!inb(x, y)) return; const c = cell(x, y); if (c.mon && c.open && !c.gone && !mons.some(m => m.c === c && (m.x !== c.x || m.y !== c.y))) { msg = { s: 'A monster is sleeping there', t: 0 }; return; }
  P.x = x; P.y = y; if (free) free = 0; else steps--; K.snd('step', .5); land(x, y); for (const m of mons) if (!m.c.gone && m.sleep <= 0 && m.x === x && m.y === y) caught(m); if (phase !== 'walk') return;
  if (x === door.x && y === door.y) { if (got.clothes && got.food && got.drink) { phase = 'out'; pt = 0; K.snd('yeah', .9); K.score += 300 + steps * 30 + lives * 50; return; } msg = { s: 'Still need ' + ['clothes', 'food', 'drink'].filter(n => !got[n]).join(', '), t: 0 }; }
  // the awake ones move: one comes for you, the next goes to the door
  mons.filter(m => !m.c.gone).forEach((m, i) => { if (m.sleep > 0) { m.sleep--; return; } if ((m.tick = (m.tick || 0) + 1) % 2) return; const tgt = i % 2 && !(got.clothes && got.food && got.drink) ? P : i % 2 ? { x: door.x - 1, y: door.y } : P; const opts = N4.map(([a, b]) => [m.x + a, m.y + b]).filter(([a, b]) => inb(a, b) && !mons.some(o => o !== m && !o.c.gone && o.x === a && o.y === b)); opts.sort((a, b) => dist({ x: a[0], y: a[1] }, tgt) - dist({ x: b[0], y: b[1] }, tgt)); if (opts.length && dist({ x: opts[0][0], y: opts[0][1] }, tgt) < dist(m, tgt)) { m.x = opts[0][0]; m.y = opts[0][1]; } if (m.x === P.x && m.y === P.y) caught(m); });
  if (phase === 'walk' && steps <= 0) { lives--; lateN++; K.snd('trombone', .8); msg = { s: 'Late. That costs a heart', t: 0 }; if (lives <= 0) { phase = 'dead'; pt = 0; } else { phase = 'retry'; pt = 0; } }
}
K.game({
  id: 'late', up: UP, turns: true, tag: 'Dressed, fed, out the door. Before the clock goes.', name: 'Late Again', font: 'Sketch', hot: '#ffd23c', music: 'm_loop',
  sprites: ['board', 'little_kid', 'j_heart', 'j_clock', 'door', ...Object.keys(OF).map(k => 'card_' + k), ...Object.keys(ACT).map(k => 'card_' + k), ...RUDE.map(k => 'card_' + k), 'card_greet', 'card_pet', 'card_videogames', 'card_loop', ...[1, 2, 3, 4, 5, 6, 7].map(i => 'card_monster' + i)],
  how: [['arrows', 'step. Each card you step on turns over'], ['find', 'clothes, food and a drink, then the door. It can always be done without guessing'], ['numbers', 'say how many monsters hide next to that card'], ['rude cards', 'lie face up. Step on one and its neighbours wake']],
  start() { day = 0; lives = 3; top = 3; mornings = unfair = 0; bt = 0; caughtN = 0; lateN = 0; build(); K.stats = () => ({ day: day + 1, lives, caught: caughtN, late: lateN, steps, mornings, unfair }); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt; P.vx = K.ease(P.vx || cx(P.x), cx(P.x), 14, dt); P.vy = K.ease(P.vy || cy(P.y), cy(P.y), 14, dt); for (const m of mons) { m.vx = K.ease(m.vx, cx(m.x), 10, dt); m.vy = K.ease(m.vy, cy(m.y), 10, dt); }
    if (phase === 'dead' && pt > 1.4) return K.over({ title: 'Stayed in bed', line: (['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][day]) + '. Caught ' + caughtN + ' times, late ' + lateN + ' times.', tip: 'a 0 means everything around it is safe. Walk the zeros, and stay off the rude cards.' });
    if (phase === 'retry' && pt > 1.4) return build();
    if (phase === 'out' && pt > 1.4) { day++; if (day >= DAYS.length) { K.score += lives * 500; return K.over({ win: true, title: 'On time', line: 'Five mornings in a row, dressed and fed. Nobody believes it.' }); } lives = Math.min(top, lives + 1); return K.offer('You made it. Tonight, take one thing', build); }
    if (phase !== 'walk' || K.BOT) return;
    if (K.hit('left')) step(-1, 0); else if (K.hit('right')) step(1, 0); else if (K.hit('up')) step(0, -1); else if (K.hit('down')) step(0, 1);
    if (K.m.hit) { const x = Math.floor((K.m.x - ox) / cw), y = Math.floor((K.m.y - oy) / ch); if (inb(x, y) && dist({ x, y }, P) === 1) step(x - P.x, y - P.y); }
  },
  draw() {
    spr('board', 640, 360, 1280, { al: .3 }); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, H); const h = ch - 8;
    for (const c of grid.flat()) { const X = cx(c.x), Y = cy(c.y), hov = phase === 'walk' && dist(c, P) === 1 && Math.abs(K.m.x - X) < cw / 2 && Math.abs(K.m.y - Y) < ch / 2;
      if (!c.open) { g.fillStyle = '#000'; g.fillRect(X - h * .31, Y - h / 2, h * .62, h); K.box(X - h * .31, Y - h / 2, h * .62, h, { c: hov ? '#ffd23c' : '#666', w: hov ? 4 : 2, seed: c.x * 7 + c.y, j: 2 }); if (c.x === door.x && c.y === door.y) spr('door', X, Y, h * .8, { al: .8 }); continue; }
      if (c.k === 'bed') { txt('bed', X, Y, 22, { body: true, c: '#888' }); continue; } if (c.k === 'door') { spr('door', X, Y, h * .9); continue; }
      if (c.mon) { if (!c.gone && !mons.some(m => m.c === c && (m.x !== c.x || m.y !== c.y))) spr('card_monster' + c.mon, X, Y, h, { al: c.peek ? .6 : .9 }); continue; }
      spr('card_' + c.k, X, Y, h, { al: OF[c.k] && got[OF[c.k]] !== c.k ? .55 : 1 }); const n = count(c.x, c.y); K.circ(X + h * .25, Y - h * .4, 14, { fill: n ? '#ff4d6d' : '#9dff5a', c: '#000', w: 2, still: true }); txt(n + '', X + h * .25, Y - h * .4, 18, { c: '#000' }); }
    for (const m of mons) if (!m.c.gone) { spr('card_monster' + m.id, m.vx, m.vy, h * 1.05, { a: Math.sin(K.rt * 8 + m.id) * .06, al: m.sleep > 0 ? .6 : 1 }); if (m.sleep > 0) txt('z', m.vx + 20, m.vy - h * .45, 22, {}); }
    spr('little_kid', P.vx, P.vy + h * .45, h * .95, { ay: 1, fps: 0, f: 0 });
    K.drawFx();
    spr('j_clock', 70, 60, 70); txt(steps + ' steps', 116, 62, 30, { al: 'left', c: steps < 6 ? '#ff4d6d' : '#fff' }); for (let i = 0; i < lives; i++) spr('j_heart', 1230 - i * 40, 50, 34);
    ['clothes', 'food', 'drink'].forEach((n, i) => { const x = 470 + i * 170; K.box(x - 70, 20, 140, 70, { c: got[n] ? '#9dff5a' : '#555', w: 3, seed: i }); if (got[n]) spr('card_' + got[n], x - 40, 55, 60); txt(n, x + 20, 56, 20, { body: true, c: got[n] ? '#9dff5a' : '#aaa' }); });
    if (free) txt('free step', 640, 704, 20, { body: true, c: '#ffd23c' }); if (shield) txt('ready to ignore one', 840, 704, 20, { body: true, c: '#9dff5a' });
    const hx = Math.floor((K.m.x - ox) / cw), hy = Math.floor((K.m.y - oy) / ch); if (inb(hx, hy) && cell(hx, hy).open && ACT[cell(hx, hy).k]) txt(ACT[cell(hx, hy).k], 640, 704, 20, { body: true, out: '#000' });
    if (msg && msg.t < 2.6) txt(msg.s, 640, 110, 24, { out: '#000', alpha: Math.min(1, 2.6 - msg.t), c: '#ffd23c' });
    if (phase === 'out') txt('out the door', 640, 360, 70, { c: '#ffd23c', out: '#000', s: K.back(pt * 3) });
  },
  title(t) { spr('board', 640, 360, 1280, { al: .35 }); for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { const k = [['tea', null, 'boot', null], [null, 'monster3', null, 'pie'], ['door', null, null, null]][y][x], X = 760 + x * 110, Y = 250 + y * 130; if (k && (k !== 'monster3' || Math.sin(t * 2) > 0)) { if (k === 'door') spr('door', X, Y, 100); else spr('card_' + k, X, Y, 120); } else { g.fillStyle = '#000'; g.fillRect(X - 37, Y - 60, 74, 120); K.box(X - 37, Y - 60, 74, 120, { c: '#666', w: 2 }); } } spr('little_kid', 760 + (Math.floor(t) % 4) * 110, 310, 110, { ay: 1, f: 0 }); txt('Late', 80, 160, 150, { al: 'left', out: '#000', a: -.04 }); txt('Again', 110, 272, 130, { al: 'left', c: '#ffd23c', out: '#000', a: -.04 }); },
  // demo: reads the numbers like a minesweeper player and walks the safest way
  bot(dt) {
    if (phase !== 'walk') return; bt -= dt; if (bt > 0) return; bt = K.TEST ? .1 : .4; const sm = SK >= 1 || R() < SK;
    if (!sm) { const o = N4.filter(([a, b]) => inb(P.x + a, P.y + b)); const d = pick(o); return step(...d); }
    // minesweeper logic: mark sure monsters and sure safe cards, then guess the rest by the numbers
    const hid = c => !c.open, sure = new Set(), safe = new Set(), key = c => c.x + ',' + c.y, clues = grid.flat().filter(c => c.open && !c.mon && c.k !== 'door');
    for (let it = 0, ch = 1; ch && it < 20; it++) { ch = 0; for (const c of clues) { const nb = N8.map(([i, j]) => [c.x + i, c.y + j]).filter(([x, y]) => inb(x, y)).map(([x, y]) => cell(x, y)); const seen = nb.filter(o => o.open && o.mon && !o.gone && !mons.some(m => m.c === o)).length, un = nb.filter(o => hid(o) && !safe.has(key(o))), mk = un.filter(o => sure.has(key(o))).length, left = count(c.x, c.y) - seen; if (left - mk === 0) for (const o of un) if (!sure.has(key(o)) && !safe.has(key(o))) { safe.add(key(o)); ch = 1; } if (left > 0 && left === un.length) for (const o of un) if (!sure.has(key(o))) { sure.add(key(o)); ch = 1; } } }
    const risk = grid.map(r => r.map(c => { if (c.open) return c.mon && !c.gone && !mons.some(m => m.c === c && (m.x !== c.x || m.y !== c.y)) ? 9 : 0; if (sure.has(key(c))) return 9; if (safe.has(key(c))) return 0; let p = .2; for (const o of clues) if (Math.max(Math.abs(o.x - c.x), Math.abs(o.y - c.y)) === 1) { const nb = N8.map(([i, j]) => [o.x + i, o.y + j]).filter(([x, y]) => inb(x, y)).map(([x, y]) => cell(x, y)); const un = nb.filter(q => hid(q) && !safe.has(key(q)) && !sure.has(key(q))).length, left = count(o.x, o.y) - nb.filter(q => (q.open && q.mon && !q.gone && !mons.some(m => m.c === q)) || sure.has(key(q))).length; p = Math.max(p, left / Math.max(1, un)); } return p; }));
    const near = (x, y) => mons.reduce((s, m) => { if (m.c.gone || m.sleep > 1) return s; const d = Math.abs(m.x - x) + Math.abs(m.y - y); return s + (d <= 1 ? 3 : d <= 2 ? 1 : 0); }, 0);
    const done = got.clothes && got.food && got.drink, cost = Array.from({ length: D.r }, () => Array(D.c).fill(1e9)), from = {}; cost[P.y][P.x] = 0; const q = [[P.x, P.y]];
    while (q.length) { q.sort((a, b) => cost[b[1]][b[0]] - cost[a[1]][a[0]]); const [x, y] = q.pop(); for (const [a, b] of N4) { const u = x + a, v = y + b; if (!inb(u, v)) continue; const c = cell(u, v); const w = 1 + risk[v][u] * 40 + near(u, v) * 10 + (RUDE.includes(c.k) && !c.open ? 0 : 0); if (cost[y][x] + w < cost[v][u]) { cost[v][u] = cost[y][x] + w; from[u + ',' + v] = [x, y]; q.push([u, v]); } } }
    let goal = null, gs = 1e9; if (done) goal = [door.x, door.y]; else for (const c of grid.flat()) { if (c.x === P.x && c.y === P.y) continue; const want = c.open ? (OF[c.k] && !got[OF[c.k]] ? -30 : 99) : 0; const s = cost[c.y][c.x] + want + Math.abs(c.x - door.x) * .5; if (!c.open || want < 0) if (s < gs) { gs = s; goal = [c.x, c.y]; } }
    if (!goal) return; let cur = goal; while (from[cur[0] + ',' + cur[1]] && !(from[cur[0] + ',' + cur[1]][0] === P.x && from[cur[0] + ',' + cur[1]][1] === P.y)) cur = from[cur[0] + ',' + cur[1]]; step(cur[0] - P.x, cur[1] - P.y);
  }
});
})();

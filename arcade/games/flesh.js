// Pound of Flesh: hit coins, pay rent. Short? Sell an organ. The game takes that sense away from you.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const X0 = 300, X1 = 1262, Y0 = 18, Y1 = 702, FLOOR = 640;
const RENT = [180, 320, 520, 800, 1150, 1600, 2100], DAY = 30;
const ORG = {
  tongue: { s: 'o_tongue', n: 'Tongue', p: 110, d: 'Numbers stop making sense.' }, stomach: { s: 'o_stomach', n: 'Stomach', p: 130, d: 'Apples and pills do nothing.' },
  eye: { s: 'o_eye_1', n: 'An eye', p: 220, d: 'Half the room goes dark.' }, kidney: { s: 'o_kidney', n: 'Kidney', p: 200, d: 'The room will not stay still.' },
  lungs: { s: 'o_lungs_1', n: 'Lungs', p: 280, d: 'You have to stop for breath.' }, brain: { s: 'o_brain', n: 'Brain', p: 330, d: 'Your hand gets there late.' }, heart: { s: 'o_heart', n: 'Heart', p: 600, d: 'The days get shorter.' }
};
const TOOL = {
  dumbells: { s: 'it_dumbells', n: 'Dumbells', p: 90, d: 'Hit twice as hard.' }, boot: { s: 'it_boot', n: 'Big boot', p: 180, d: 'Hits everything close by.' }, stonks: { s: 'it_crazy_stonks', n: 'Crazy stonks', p: 240, d: 'Coins are worth half as much again.' },
  crab: { s: 'it_golden_crab', n: 'Golden crab', p: 260, d: 'Pinches coins off the floor.' }, gun: { s: 'it_gun', n: 'Gun', p: 420, d: 'Shoots a coin by itself, all day.' }, beer: { s: 'it_beer', n: 'Beer', p: 110, d: 'Everything falls slower.' }
};
const FACES = [['face_1', 'face_1_beatup'], ['face_2', 'face_2_beatup'], ['face_3', 'face_3_beatup'], ['face_6', 'face_6_beatup'], ['lady_1', 'lady_1_beatup'], ['lady_2', 'lady_2_beatup'], ['lady_3', 'lady_3_beatup_2']];
let day, time, cash, sold, tools, ts, phase, pt, cur, streak, breath, frenzy, spT, crab, gunT, stains, dead, talk, shown, swing, tut, sold0, gasp;
const has = t => tools.includes(t), gone = o => sold.includes(o), mix = s => gone('tongue') ? ('' + s).replace(/[0-9]/g, c => 'xoqmhuvwze'[(+c + Math.floor(K.rt * 2)) % 10]) : '' + s;
function toss(k) {
  const c = { k, x: R(X0 + 90, X1 - 90), y: Y0 - 90, vx: R(-70, 70), vy: R(20, 90), a: R(-.3, .3), va: R(-1, 1), hurt: 0, sq: 1, b: 0 };
  if (k === 'coin') { const q = R(), m = q < .5 - day * .05 ? 'bronze' : q < .83 - day * .04 ? 'silver' : q < .97 ? 'gold' : 'diamond'; c.m = m; c.r = { bronze: 34, silver: 46, gold: 58, diamond: 40 }[m] * R(.85, 1.25); c.v = { bronze: 4, silver: 9, gold: 18, diamond: 60 }[m]; c.hp = c.max = { bronze: 1, silver: 2, gold: 4, diamond: 3 }[m]; c.f = pick(FACES); } else { c.r = 38; c.hp = c.max = 1; }
  ts.push(c);
}
function pay(n, x, y) { const v = Math.round(n * (1 + Math.min(streak, 20) * .04) * (has('stonks') ? 1.5 : 1) * (frenzy > 0 ? 2 : 1)); cash += v; K.score += v; K.pop('+' + mix(v), x, y, '#ffd23c', 24 + Math.min(26, v * .5)); }
function smack(c, d, soft) {
  c.hp -= d; c.hurt = .6; c.sq = .6; c.vy = Math.min(c.vy, -140) - 60; c.vx += (c.x - cur.x) * 3; K.snd(pick(['hit1', 'hit2', 'hit3', 'hit4']), soft ? .3 : .8); K.fx('fx_hit2', c.x, c.y, c.r * 2, 26); K.burst(c.x, c.y, 5, ['#c81818', '#ff3a2a'], { v: 380, g: 900 });
  if (c.hp <= 0) { c.gone = 1; pay(c.v, c.x, c.y); K.snd('coins', .4); K.snd(pick(['scream1', 'scream2', 'scream3']), .25, 1.7 - c.r * .012); K.shake(.08 + c.r * .003); K.stop(.03); K.burst(c.x, c.y, 16, ['#c81818', '#ffd23c', '#ff3a2a'], { v: 520, g: 1100 }); for (let i = 0; i < 4; i++) K.burst(c.x, c.y, 1, '#fff', { spr: 'c_bronze', r: 5, v: 600, g: 1500, life: .9 }); if (stains.length < 40) stains.push({ x: c.x, y: K.clamp(c.y + R(60, 200), 300, FLOOR), r: R(40, 100), n: 'blood' + RI(1, 5), a: R(6) }); }
}
function click(x, y) {
  if (gone('lungs')) { if (breath <= .06) { if (!gasp) { K.snd('l_ugh', .6); gasp = 1; K.pop('breathe', x, y, '#8fd0ff', 26); } return; } breath -= .085; } swing = 1;
  const c = ts.filter(c => !c.gone && Math.hypot(c.x - x, c.y - y) < c.r + 12).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!c) { if (streak > 4) K.pop('missed', x, y, '#999', 24); streak = 0; K.snd('miss', .4); K.ring(x, y, 24, '#777'); return; }
  if (c.k === 'bomb') { c.gone = 1; K.boom(c.x, c.y, 130); const n = Math.min(cash, 12 + day * 14); cash -= n; streak = 0; K.pop('-' + mix(n), c.x, c.y, '#ff4a3a', 44); return; }
  if (c.k === 'apple' || c.k === 'pills') { c.gone = 1; if (gone('stomach')) { K.pop('you cannot', c.x, c.y, '#999', 26); return; } if (c.k === 'apple') { time += 3; K.pop('+3 seconds', c.x, c.y, '#7bdc6a', 32); K.snd('l_eat', .8); } else { frenzy = 5; K.pop('double money', c.x, c.y, '#ff8ad0', 38); K.snd('powerup', .8); } return; }
  streak++; smack(c, has('dumbells') ? 2 : 1); if (has('boot')) for (const o of ts) if (o !== c && !o.gone && o.k === 'coin' && Math.hypot(o.x - c.x, o.y - c.y) < 150) smack(o, 1, 1);
}
function startDay() { phase = 'day'; time = gone('heart') ? DAY * .7 : DAY; ts = []; streak = 0; breath = 1; frenzy = 0; spT = .2; gunT = 1; K.snd('drum', .4); shown = { s: 'day ' + (day + 1), t: 0 }; }
function endDay() { phase = 'shop'; pt = 0; ts.forEach(c => K.burst(c.x, c.y, 4)); ts = []; talk = cash >= RENT[day] ? pick(['Rent. Now.', 'Lovely. It is going up tomorrow.', 'Pay me and we are friends.']) : 'You are short. I know a man who buys parts.'; K.snd(cash >= RENT[day] ? 'l_hey' : 'trombone', .6); }
const price = o => Math.round(ORG[o].p * (1 + day * .4) / 10) * 10;
function sell(o) { if (gone(o) || dead) return; sold.push(o); cash += price(o); sold0 = { o, t: 0 }; K.snd('wet', 1); K.snd('scream1', .5); K.shake(.7); K.burst(...at(o), 40, ['#c81818', '#ff3a2a', '#7a0c0c'], { v: 600, g: 900 }); K.pop('+' + mix(price(o)), ...at(o), '#ffd23c', 44); }
const keysO = Object.keys(ORG), at = o => { const i = keysO.indexOf(o); return i < 4 ? [392 + i * 164, 186] : [474 + (i - 4) * 164, 346]; };
function payRent() { cash -= RENT[day]; day++; K.snd('quarter', 1); if (day >= RENT.length) { const left = 7 - sold.length; K.score += left * 300; K.over({ win: true, title: left === 7 ? 'Whole' : left > 3 ? 'Mostly you' : left ? 'What is left of you' : 'Paid in full', line: left === 7 ? 'Seven days, and every part of you is still yours. The landlord is furious.' : 'You made it through the week with ' + left + ' of 7 organs. The flat is lovely.' }); return; } startDay(); }
K.game({
  id: 'flesh', tag: 'Rent is due. You have two kidneys.', name: 'Pound of Flesh', font: 'Nick', hot: '#ff5a4a', music: 'm_flesh',
  sprites: ['c_bronze', 'c_silver', 'c_gold', 'c_diamond', 'c_crack1', 'c_crack2', 'j_cities', 'j_golden_bomb', 'j_apple', 'j_pills', 'j_dog_ceo', 'j_chicken_ceo', 's_blue_hand', 'j_title', ...[1, 2, 3, 4, 5].map(i => 'blood' + i), ...Object.values(ORG).map(o => o.s), ...Object.values(TOOL).map(t => t.s), ...FACES.flat().map(f => 'f_' + f)],
  how: [['click', 'coins until they break'], ['do not miss', 'a streak makes everything worth more'], ['rent', 'is due every night'], ['short?', 'you have organs']],
  start() { day = 0; cash = 0; sold = []; tools = []; ts = []; cur = { x: 780, y: 360 }; stains = []; dead = 0; crab = 780; swing = 0; sold0 = null; talk = ''; startDay(); K.g.canvas.style.cursor = 'none'; },
  update(dt) {
    if (shown) { shown.t += dt; if (shown.t > 1.8) shown = null; } if (sold0) { sold0.t += dt; if (sold0.t > 1.2) sold0 = null; } swing = K.ease(swing, 0, 12, dt); if (gone('brain') && phase === 'day') { cur.x = K.ease(cur.x, K.m.x + Math.sin(K.t * 1.3) * 26, 6, dt); cur.y = K.ease(cur.y, K.m.y + Math.cos(K.t * 1.7) * 22, 6, dt); } else { cur.x = K.m.x; cur.y = K.m.y; }
    if (phase === 'shop') { pt += dt; return; }
    time -= dt; frenzy -= dt; if (gone('lungs')) { breath = Math.min(1, breath + dt * (K.t - (this.lc || 0) > .45 ? .75 : .1)); if (breath > .25) gasp = 0; } if (K.m.hit) { this.lc = K.t; click(cur.x, cur.y); }
    spT -= dt; if (spT <= 0 && time > .8) { const q = R(); toss(q < .82 ? 'coin' : q < .9 ? 'bomb' : q < .96 ? 'apple' : 'pills'); if (R() < .3 + day * .06) toss('coin'); spT = R(.35, .75) * (frenzy > 0 ? .45 : 1) * (1 - day * .04); }
    for (const c of ts) { const s = has('beer') ? .66 : 1; c.vy += (270 + day * 22) * s * dt; c.x += c.vx * dt * s; c.y += c.vy * dt * s; c.a += c.va * dt; c.hurt -= dt; c.sq = K.ease(c.sq, 1, 9, dt); if (c.x < X0 + c.r) { c.x = X0 + c.r; c.vx = Math.abs(c.vx); } if (c.x > X1 - c.r) { c.x = X1 - c.r; c.vx = -Math.abs(c.vx); } if (c.y > FLOOR - c.r + 30 && c.vy > 0) { if (c.b++ < 1) { c.y = FLOOR - c.r + 30; c.vy *= -.62; c.sq = .7; K.snd('quarter', .12, 1.6); } } if (c.y > H + 100) { c.gone = 1; } }
    if (has('gun')) { gunT -= dt; if (gunT <= 0) { gunT = .8; const c = ts.filter(c => c.k === 'coin' && c.y > 20).sort((a, b) => b.y - a.y)[0]; if (c) { K.snd('pistol', .3); smack(c, 1, 1); this.gs = { x: c.x, y: c.y, t: .1 }; } } if (this.gs && (this.gs.t -= dt) < 0) this.gs = null; }
    if (has('crab')) { const c = ts.filter(c => c.k === 'coin' && c.y > 380).sort((a, b) => b.y - a.y)[0]; if (c) crab = K.clamp(crab + K.clamp(c.x - crab, -1, 1) * 330 * dt, X0 + 50, X1 - 50); this.ct = (this.ct || 0) - dt; if (c && Math.abs(c.x - crab) < 60 && c.y > 540 && this.ct < 0) { this.ct = .35; smack(c, 1, 1); } }
    ts = ts.filter(c => !c.gone); if (time <= 0) endDay();
  },
  draw() {
    if (phase === 'day') scene(this); else shop(); K.drawFx(); if (phase === 'shop' && gone('eye')) { }
    if (sold0 && sold0.t < .5) { g.globalAlpha = .35 * (1 - sold0.t * 2); g.fillStyle = '#a01010'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } if (K.state === 'play') spr('s_blue_hand', cur.x + 8, cur.y + 26 + swing * -8, 58, { a: -1.57 - swing * .5, fx: false, ax: .5 }); K.g.canvas.style.cursor = K.state === 'play' ? 'none' : 'crosshair';
  },
  after() { K.g.canvas.style.cursor = 'crosshair'; },
  title(t) { spr('j_cities', 640, 440, 700, { al: .55 }); const L = Object.values(ORG); L.forEach((o, i) => { const a = i / 7 * 6.283 + t * .25; spr(o.s, 930 + Math.cos(a) * 260, 350 + Math.sin(a) * 230, 118 + 12 * Math.sin(t * 3 + i), { a: Math.sin(t * 2 + i) * .15 }); }); spr('j_dog_ceo', 930, 380, 330, { a: Math.sin(t * 1.3) * .03 }); spr('j_title', 210, 78, 56); txt('Pound', 66, 176, 124, { al: 'left', out: '#000', a: -.03 }); txt('of Flesh', 90, 292, 112, { al: 'left', out: '#000', c: '#ff5a4a', a: -.03 }); },
  bot(dt) { if (phase === 'shop') { if (pt < (K.TEST ? .4 : 2)) return; if (cash < RENT[day]) { const o = keysO.find(o => !gone(o)); if (o) { sell(o); pt = K.TEST ? .2 : 1; } else K.over({ title: 'Nothing left', line: 'You ran out of parts.' }); return; } const b = Object.keys(TOOL).find(t => !has(t) && cash - TOOL[t].p >= RENT[day]); if (b) { cash -= TOOL[b].p; tools.push(b); } payRent(); return; } this.bt = (this.bt || 0) - dt; const c = ts.filter(c => c.k !== 'bomb' && c.y > 60 && c.y < 620).sort((a, b) => b.y - a.y)[0]; if (c) { K.m.x = K.ease(K.m.x, c.x, 14, dt); K.m.y = K.ease(K.m.y, c.y, 14, dt); if (this.bt < 0 && Math.hypot(cur.x - c.x, cur.y - c.y) < c.r) { this.bt = .2; K.click(K.m.x, K.m.y); } } }
});
function coinDraw(c) { if (c.k === 'bomb') return spr('j_golden_bomb', c.x, c.y, 92, { a: c.a }); if (c.k !== 'coin') return spr(c.k === 'apple' ? 'j_apple' : 'j_pills', c.x, c.y, 80, { a: c.a }); const s = c.sq; g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.scale(2 - s, s); g.translate(-c.x, -c.y); spr('c_' + c.m, c.x, c.y, c.r * 2); if (c.hp < c.max) spr(c.hp <= c.max / 2 ? 'c_crack2' : 'c_crack1', c.x, c.y, c.r * 1.9); spr('f_' + c.f[c.hurt > 0 || c.hp <= c.max / 2 && c.max > 1 ? 1 : 0], c.x, c.y, c.r * 1.2); g.restore(); }
function scene(G) {
  g.save(); if (gone('kidney')) { g.translate(780, 360); g.rotate(Math.sin(K.t * 1.1) * .11); g.scale(1.03 + .04 * Math.sin(K.t * 1.7), 1.03 + .04 * Math.cos(K.t * 1.4)); g.translate(-780, -360); }
  spr('j_cities', 780, 430, 560, { al: .8 }); stains.forEach(s => spr(s.n, s.x, s.y, s.r, { a: s.a, tint: '#7a0c0c', al: .75 })); if (has('crab')) spr('it_golden_crab', crab, FLOOR + 14, 84, { sy: 1 + .06 * Math.sin(K.t * 14) }); for (const c of ts) coinDraw(c); if (has('gun')) { spr('it_gun', X1 - 70, 80, 66, { fx: true }); if (G.gs) { g.strokeStyle = '#ffd23c'; g.lineWidth = 5; g.beginPath(); g.moveTo(X1 - 100, 78); g.lineTo(G.gs.x, G.gs.y); g.stroke(); } } g.restore();
  if (gone('eye')) { g.fillStyle = '#000'; g.beginPath(); g.moveTo(X0, 0); const e = 780 + Math.sin(K.t * .6) * 40; for (let i = 0; i <= 12; i++) g.lineTo(e + (K.hash(i + Math.floor(K.rt * 4)) - .5) * 26, i * 60); g.lineTo(X0, 720); g.fill(); spr('o_eye_2', X0 + 130, 360, 90, { al: .2 }); }
  if (frenzy > 0) { K.box(X0 + 14, Y0 + 14, X1 - X0 - 28, Y1 - Y0 - 28, { c: '#ff8ad0', w: 6 + 4 * Math.sin(K.rt * 12) }); }
  g.fillStyle = '#000'; g.fillRect(0, 0, X0 - 8, H); K.box(X0, Y0, X1 - X0, Y1 - Y0, { w: 7, j: 4, step: 80 }); K.box(20, 26, 256, 668, { w: 6, j: 4, step: 80, seed: 4 });
  spr(gone('heart') ? 'j_pills' : 'o_heart', 148, 122, 130 + 9 * Math.abs(Math.sin(K.rt * (time < 8 ? 8 : 3)))); txt(gone('tongue') ? mix(Math.ceil(time)) : Math.ceil(time), 148, 232, 66, { c: time < 8 ? '#ff4a3a' : '#fff' }); txt('day ' + mix(day + 1) + ' of ' + mix(7), 148, 282, 26, { c: '#aaa' });
  const u = Math.min(1, cash / RENT[day]); txt('rent ' + mix(RENT[day]), 148, 340, 32, { max: 220 }); K.box(44, 366, 208, 40, { w: 5 }); g.fillStyle = u >= 1 ? '#7bdc6a' : '#ffd23c'; g.fillRect(50, 372, 196 * u, 28); txt(mix(cash), 148, 446, 56, { c: u >= 1 ? '#7bdc6a' : '#ffd23c', max: 220 });
  if (streak > 1) txt('streak ' + mix(streak), 148, 506, 32 + Math.min(12, streak * .5), { c: '#ff8ad0', max: 230 }); if (gone('lungs')) { txt('breath', 148, 548, 22); K.box(44, 562, 208, 24, { w: 4 }); g.fillStyle = breath < .3 ? '#ff4a3a' : '#8fd0ff'; g.fillRect(49, 566, 198 * Math.max(0, breath), 16); }
  keysO.forEach((o, i) => spr(ORG[o].s, 52 + (i % 4) * 62, 622 + Math.floor(i / 4) * 44, 38, { al: gone(o) ? .12 : 1 })); if (shown) txt(shown.s, 780, 260, 110 * K.back(shown.t * 3), { out: '#000', alpha: Math.min(1, (1.8 - shown.t) * 2), a: -.03 });
}
function shop() {
  const short = RENT[day] - cash; g.fillStyle = '#0a0707'; g.fillRect(0, 0, W, H); const u = K.back(pt * 2); spr(short > 0 ? 'j_dog_ceo' : 'j_chicken_ceo', 158, 470 + (1 - u) * 300, 330, { a: Math.sin(K.rt * 1.3) * .02 }); K.line([[22, 60], [292, 52], [298, 196], [190, 202], [170, 250], [140, 204], [18, 206]], { close: true, fill: '#fff', c: '#000', w: 5 }); K.wrap(talk, 158, 92, 26, 240, { c: '#000' });
  txt('your parts', 350, 48, 40, { al: 'left', a: -.01 }); txt('things you could buy', 350, 456, 32, { al: 'left' });
  for (const o of keysO) { const [x, y] = at(o), q = ORG[o], ov = !gone(o) && Math.abs(cur.x - x) < 78 && Math.abs(cur.y - y) < 76; K.box(x - 74, y - 74, 148, 148, { c: gone(o) ? '#333' : ov ? '#ff5a4a' : '#fff', w: ov ? 7 : 4, seed: x, fill: ov ? '#2a0808' : null }); if (gone(o)) { txt('sold', x, y, 34, { c: '#5a2020', a: -.2 }); continue; } spr(q.s, x, y - 16, ov ? 98 : 84, { a: Math.sin(K.rt * 2 + x) * .05 }); txt('sell ' + mix(price(o)), x, y + 54, 24, { c: '#ffd23c', max: 136 }); if (ov && K.m.ui) { K.m.ui = false; sell(o); } }
  const h = keysO.find(o => !gone(o) && Math.abs(cur.x - at(o)[0]) < 78 && Math.abs(cur.y - at(o)[1]) < 76), th = Object.keys(TOOL).find((t, i) => Math.abs(cur.x - (410 + i * 128)) < 60 && Math.abs(cur.y - 538) < 60);
  Object.keys(TOOL).forEach((t, i) => { const q = TOOL[t], x = 410 + i * 128, y = 538, own = has(t), can = cash >= q.p, ov = th === t; K.box(x - 57, y - 57, 114, 114, { c: own ? '#7bdc6a' : can ? (ov ? '#ffd23c' : '#fff') : '#555', w: ov ? 6 : 3, seed: x }); spr(q.s, x, y - 14, 64, { al: own || can ? 1 : .4 }); txt(own ? 'yours' : mix(q.p), x, y + 40, 22, { c: own ? '#7bdc6a' : can ? '#ffd23c' : '#777' }); if (ov && K.m.ui && !own) { K.m.ui = false; if (can) { cash -= q.p; tools.push(t); K.snd('item', .9); K.pop(q.n, x, y - 60, '#fff', 28); } else { K.snd('miss'); K.pop('too poor', x, y - 60, '#ff5a4a', 26); } } });
  txt(h ? ORG[h].n + ': ' + ORG[h].d : th ? TOOL[th].n + ': ' + TOOL[th].d : 'Point at something to see what it does', 760, 642, 26, { body: true, c: h ? '#ff9a8a' : '#fff' });
  txt('you have', 1150, 60, 28, { c: '#aaa' }); txt(mix(cash), 1150, 112, 70, { c: '#ffd23c', max: 230 }); txt('rent', 1150, 188, 28, { c: '#aaa' }); txt(mix(RENT[day]), 1150, 236, 60, { max: 230 }); if (short > 0) { txt('short ' + mix(short), 1150, 308, 36, { c: '#ff4a3a', max: 230, s: 1 + .04 * Math.sin(K.rt * 8) }); if (sold.length === 7 && K.state === 'play') { K.over({ title: 'Nothing left', line: 'You ran out of parts on day ' + (day + 1) + '. The landlord kept the deposit.', tip: 'streaks are worth more than speed. Let a bad angle go.' }); } } else if (K.btn('pay', 'pay up', 1150, 346, 210, 82, { on: Math.sin(K.rt * 6) > 0, a: -.03 })) payRent();
}
})();

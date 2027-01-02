// Hat Trick: a Joycoin catching game. The chicken in the suit throws money off the roof. Catch it in your hat.
// It also throws bombs, and it watches where you are going.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const FLOOR = 650, HY = 612, MONTHS = ['January', 'February', 'March', 'April', 'May'];
const THING = {   // what falls: sprite, size, worth
  bronze: { s: 'c_bronze', f: 'f_face_1', r: 20, v: 1 }, silver: { s: 'c_silver', f: 'f_face_2', r: 23, v: 3 }, gold: { s: 'c_gold', f: 'f_lady_1', r: 27, v: 8 }, diamond: { s: 'c_diamond', f: 'f_face_5', r: 30, v: 30 },
  bomb: { s: 'j_golden_bomb', r: 30, bad: 1 }, pills: { s: 'j_pills', r: 26, bad: 1 }, mystery: { s: 'j_question_coin', r: 27 }, apple: { s: 'j_golden_apple', r: 26 }, friend: { s: 'j_coin_friend', r: 30 }
};
const UP = {
  wide: { n: 'Wide brim', d: 'The hat is a good bit wider, always.', s: 'it_monopoly_hat', max: 2 }, shoes: { n: 'Running shoes', d: 'You move a fifth faster, and dash sooner.', s: 'sp_smokek', max: 2 },
  lining: { n: 'Magnet lining', d: 'Money drifts towards you as it falls.', s: 'it_money_pincher' }, pad: { n: 'Padded hat', d: 'The first bomb you catch each month does nothing.', s: 'h_greathelm' },
  memory: { n: 'Good manners', d: 'Dropping a coin halves your run of catches. It does not end it.', s: 'it_umbrella' }, rent: { n: 'A word with the landlord', d: 'Rent is a tenth less.', s: 'it_golden_heart', max: 2 },
  heart: { n: 'Spare hearts', d: 'Two hearts back.', s: 'j_heart', max: 2, now() { hearts = Math.min(5, hearts + 2); } }, tip: { n: 'Big tipper', d: 'Gold and diamonds are worth half as much again.', s: 'it_gold_bar' }
};
let tl = {}, P, items, bosses, month, need, got, left, hearts, combo, best, phase, pt, msg, fx, caught, missed, bt, rate;
function toss(b, k, tx) {   // throw so it lands near tx
  const T = THING[k], t = R(1.15, 1.6) - month * .06, x0 = b.x + (b.fx ? -40 : 40), y0 = b.y - 40, vy = ((FLOOR - 40 - y0) - 450 * t * t) / t;
  items.push({ k, x: x0, y: y0, vx: (K.clamp(tx, 80, W - 80) - x0) / t, vy, a: R(6), va: R(-6, 6), r: T.r, t: 0 });
}
function aimFor(b, k) {   // where to throw it. Money goes where you are not going, bombs go where you will be
  const lead = P.x + P.vx * 1.2 * b.smart, gap = 250 + month * 30;
  if (THING[k].bad) return K.clamp(lead + R(-60, 60), 90, W - 90);
  if (R() < .35 + b.smart * .4) { const away = lead < 640 ? lead + gap : lead - gap; return K.clamp(away + R(-80, 80), 90, W - 90); }
  return R(120, W - 120);
}
function pickThing(b) {
  const r = R(), bad = .12 + month * .04 + (rate > .8 ? .06 : 0);
  if (r < bad) return R() < .75 ? 'bomb' : 'pills'; if (r < bad + .05) return pick(['mystery', 'apple', 'friend']);
  const q = R(); return q < .03 + month * .01 ? 'diamond' : q < .2 ? 'gold' : q < .5 ? 'silver' : 'bronze';
}
function catchIt(it) {
  const T = THING[it.k]; K.stop(.02);
  if (it.k === 'bomb' && P.pad) { P.pad = 0; K.boom(it.x, it.y, 60); K.pop('padded', P.x, HY - 70, '#9dff5a', 34); return; }
  if (it.k === 'bomb') { hearts--; tl.caughtBomb = (tl.caughtBomb || 0) + 1; combo = 0; K.boom(it.x, it.y, 90); K.shake(.7); K.snd('l_scream3', .6); P.hurt = 1; msg = { s: 'Do not catch the bombs', t: 0 }; if (hearts <= 0) { phase = 'dead'; pt = 0; } return; }
  if (it.k === 'pills') { fx.dizzy = 4; K.snd('l_drink', .8); K.pop('dizzy', P.x, HY - 70, '#ff6ad5', 34); return; }
  if (it.k === 'apple') { fx.wide = 8; K.snd('l_eat', .8); K.pop('big hat', P.x, HY - 70, '#ffd23c', 34); return; }
  if (it.k === 'friend') { hearts = Math.min(4, hearts + 1); K.snd('yeah', .8); K.pop('+1 heart', P.x, HY - 70, '#ff6ad5', 34); return; }
  if (it.k === 'mystery') { const e = pick(['double', 'magnet', 'rain']); K.snd('powerup', .7); if (e === 'double') fx.double = 8; if (e === 'magnet') fx.magnet = 7; if (e === 'rain') for (const b of bosses) for (let i = 0; i < 6; i++) later.push({ t: i * .12, f: () => toss(b, 'silver', R(120, W - 120)) }); K.pop({ double: 'double money', magnet: 'magnet', rain: 'money rain' }[e], P.x, HY - 70, '#ffd23c', 34); return; }
  combo++; best = Math.max(best, combo); const m = Math.min(5, 1 + Math.floor(combo / 6)) * (fx.double > 0 ? 2 : 1), v = Math.round(T.v * m * (K.has('tip') && T.v > 7 ? 1.5 : 1)); got += v; caught++; K.score += v * 10; K.snd(it.k === 'diamond' ? 'woohoo' : 'coins', .4, 1 + Math.min(combo, 20) * .02); K.pop('+' + v, it.x, HY - 50, '#ffd23c', 22 + T.v); P.sq = .8;
}
let later = [];
K.game({
  id: 'hat', up: UP, tag: 'Money falls from the roof. So do other things.', name: 'Hat Trick', font: 'Nick', hot: '#ffd23c', music: 'm_change', stick: true, touchAct: 'dash',
  sprites: ['it_monopoly_hat', 'j_chicken_ceo', 'j_chicken_ceo_hurt', 'j_dog_ceo', 'j_cities', 'j_heart', 'j_clock', ...Object.values(THING).flatMap(t => [t.s, t.f].filter(q => q))],
  how: [['left right', 'or the mouse, to move your hat'], ['catch', 'money to make the month. Miss none and it multiplies'], ['never catch', 'the golden bombs. Pills make you dizzy'], ['space', 'dashes']],
  start() { P = { x: 640, vx: 0, sq: 1, dcd: 0, hurt: 0 }; items = []; later = []; fx = { dizzy: 0, wide: 0, double: 0, magnet: 0 }; month = 0; hearts = 3; combo = 0; best = 0; caught = 0; missed = 0; bt = 0; rate = .5; this.mouse = 0; newMonth(); tl = {}; K.stats = () => Object.assign({ month: month + 1, got, need, caught, missed }, tl); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt; for (const k in fx) fx[k] = Math.max(0, fx[k] - dt); P.hurt = Math.max(0, P.hurt - dt * 2); P.sq = K.ease(P.sq, 1, 10, dt); P.dcd -= dt;
    if (phase === 'dead') { if (pt > 1.4) K.over({ title: 'Bankrupt', line: 'You made it to ' + MONTHS[month] + '. Best run of catches: ' + best + '.', tip: 'the chicken throws money away from where you are going. Stop early and it guesses wrong.' }); return; }
    if (phase === 'end') { if (pt > 2) { if (got < need) { hearts--; tl.short = (tl.short || 0) + 1; if (hearts <= 0) { phase = 'dead'; pt = 0; return; } } month++; if (month >= MONTHS.length) { K.score += hearts * 500 + best * 20; return K.over({ win: true, title: 'Fiscal year', line: 'Five months of rent, caught in a hat. Best run of catches: ' + best + '.' }); } return K.offer('Before ' + MONTHS[month] + ', take one thing', newMonth); } return; }
    // you
    const v = K.mv(); let want = v.x; if (v.x) this.mouse = 0; if (K.rt - K.m.moved < .1 && !K.BOT) this.mouse = 1; if (this.mouse) want = K.clamp((K.m.x - P.x) / 90, -1, 1); if (fx.dizzy > 0) want = -want;
    if ((K.hit('act') || K.hit('ok')) && P.dcd <= 0 && want) { P.dcd = .9 - K.has('shoes') * .2; P.vx = Math.sign(want) * 1500; K.snd('swish', .6); }
    P.vx = K.ease(P.vx, want * 560 * (1 + K.has('shoes') * .2), 9, dt); P.x = K.clamp(P.x + P.vx * dt, 60, W - 60);
    // the bosses
    left -= dt; for (const b of bosses) { b.x += b.dir * (120 + month * 30) * dt; if (b.x < 140 || b.x > W - 140) b.dir *= -1; b.fx = b.dir < 0; b.t -= dt; if (b.t <= 0 && left > 1) { const k = pickThing(b); toss(b, k, aimFor(b, k)); b.t = R(.45, .9) * (1 - month * .09) * (b.k === 'j_dog_ceo' ? 1.5 : 1); b.hop = 1; } b.hop = K.ease(b.hop || 0, 0, 8, dt); }
    for (const l of later) l.t -= dt; const due = later.filter(l => l.t <= 0); later = later.filter(l => l.t > 0); due.forEach(l => l.f());
    // falling things
    const hw = (fx.wide > 0 ? 95 : 58) + K.has('wide') * 16;
    for (const it of items) {
      it.t += dt; if (fx.magnet > 0 && !THING[it.k].bad && it.y > 300) it.vx = K.ease(it.vx, (P.x - it.x) * 3, 3, dt); else if (K.has('lining') && !THING[it.k].bad && it.vy > 0) it.vx = K.ease(it.vx, (P.x - it.x) * 1.4, 1.6, dt);
      it.vy += 900 * dt; const oy = it.y; it.x += it.vx * dt; it.y += it.vy * dt; it.a += it.va * dt;
      if (oy < HY - 14 && it.y >= HY - 14 && Math.abs(it.x - P.x) < hw + it.r * .4) { it.done = 1; catchIt(it); continue; }
      if (it.y > FLOOR) { it.done = 1; const T = THING[it.k]; if (it.k === 'bomb') { K.boom(it.x, FLOOR, 70); if (Math.abs(it.x - P.x) < 50) { hearts--; tl.floorBomb = (tl.floorBomb || 0) + 1; combo = 0; P.hurt = 1; if (hearts <= 0) { phase = 'dead'; pt = 0; } } } else if (!T.bad && T.v) { missed++; if (combo > 5) K.pop('dropped', it.x, FLOOR - 30, '#888', 22); combo = K.has('memory') ? Math.floor(combo / 2) : 0; K.snd('quarter', .25, .7); K.burst(it.x, FLOOR, 5, '#ffd23c'); } }
    }
    items = items.filter(i => !i.done); rate = caught / Math.max(1, caught + missed);
    if (left <= 0 && !items.length) { phase = 'end'; pt = 0; K.snd(got >= need ? 'yeah' : 'trombone', .8); msg = { s: got >= need ? MONTHS[month] + ' is paid' : 'Short by ' + (need - got) + '. That costs a heart', t: 0 }; }
  },
  draw() {
    spr('j_cities', 640, 470, 1000, { al: .45 }); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; g.fillRect(0, FLOOR, W, H - FLOOR); K.line([[0, FLOOR], [W, FLOOR]], { w: 5 }); K.line([[0, 150], [W, 150]], { w: 4, c: '#aaa' });
    for (const b of bosses) spr(phase === 'dead' && b.k === 'j_chicken_ceo' ? 'j_chicken_ceo_hurt' : b.k, b.x, 150 - b.hop * 14, 150, { ay: 1, fx: b.fx });
    for (const it of items) { const T = THING[it.k]; if (T.f) { spr(T.s, it.x, it.y, it.r * 2, { a: it.a }); spr(T.f, it.x, it.y, it.r * 2, { a: it.a }); } else { if (T.bad) K.circ(it.x, it.y, it.r * 1.35 + 3 * Math.sin(K.rt * 14), { c: it.k === 'bomb' ? '#ff3a2a' : '#c07bff', w: 4 }); spr(T.s, it.x, it.y, it.r * 2.3, { a: it.k === 'friend' ? Math.sin(K.rt * 6) * .3 : it.a * .3 }); } if (T.bad && it.vy > 0) { g.globalAlpha = .35; g.fillStyle = '#ff3a2a'; const t = Math.max(0, (FLOOR - it.y) / Math.max(1, it.vy)), lx = it.x + it.vx * t; g.beginPath(); g.ellipse(lx, FLOOR + 4, 26, 7, 0, 0, 7); g.fill(); g.globalAlpha = 1; } }
    const hw = (fx.wide > 0 ? 95 : 58) + K.has('wide') * 16; spr('it_monopoly_hat', P.x, HY + 30, (fx.wide > 0 ? 150 : 100), { ay: 1, sx: (2 - P.sq) * (fx.wide > 0 ? 1.6 : 1) * (1 + K.has('wide') * .24), sy: P.sq, tint: P.hurt > .5 ? '#ff5a4a' : null, a: fx.dizzy > 0 ? Math.sin(K.rt * 9) * .2 : P.vx * .0002 });
    K.drawFx();
    txt(MONTHS[month], 40, 40, 38, { al: 'left', c: '#ffd23c', a: -.02 }); txt('$' + got + ' of $' + need, 40, 84, 30, { al: 'left', c: got >= need ? '#9dff5a' : '#fff' }); spr('j_clock', 1040, 56, 70); txt(Math.max(0, Math.ceil(left)) + '', 1090, 58, 40, { al: 'left' });
    for (let i = 0; i < hearts; i++) spr('j_heart', 1250 - i * 40, 50, 36); if (combo > 5) txt('x' + Math.min(5, 1 + Math.floor(combo / 6)), P.x, HY + 60, 26, { c: '#ffd23c' });
    const on = Object.entries(fx).filter(([k, v]) => v > 0).map(([k]) => ({ dizzy: 'dizzy', wide: 'big hat', double: 'double money', magnet: 'magnet' }[k])); if (on.length) txt(on.join('  '), 640, 700, 22, { body: true, c: '#ffd23c' });
    if (msg && msg.t < 2.2) txt(msg.s, 640, 360, 44, { out: '#000', alpha: Math.min(1, 2.2 - msg.t), c: '#ffd23c' });
  },
  title(t) { spr('j_cities', 640, 470, 1000, { al: .5 }); spr('j_chicken_ceo', 960, 260, 300, { ay: 1, a: Math.sin(t * 3) * .05 }); for (let i = 0; i < 8; i++) { const u = (t * .6 + i / 8) % 1, x = 960 + (K.hash(i) - .5) * 500 * u, y = 240 + u * 380 - Math.sin(u * 3.14) * 120; spr(i % 3 ? 'c_gold' : 'j_golden_bomb', x, y, 50, { a: t * 4 + i }); } spr('it_monopoly_hat', 960 + Math.sin(t * 1.3) * 180, 680, 130, { ay: 1 }); txt('Hat', 80, 150, 140, { al: 'left', out: '#000', a: -.04 }); txt('Trick', 110, 262, 130, { al: 'left', c: '#ffd23c', out: '#000', a: -.04 }); },
  bot(dt) {
    const sm = SK >= 1 || R() < SK; let bestX = P.x, bs = -1e9;
    for (let x = 70; x < W - 70; x += 30) { let s = -Math.abs(x - P.x) * .004; for (const it of items) { if (it.vy < -50 && it.y < 200 && !THING[it.k].bad) continue; const disc = it.vy * it.vy + 1800 * (HY - 14 - it.y); if (disc < 0) continue; const t = (-it.vy + Math.sqrt(disc)) / 900, lx = it.x + it.vx * t; if (t > 1.9) continue; const T = THING[it.k], reach = Math.abs(lx - x) < (T.bad ? 95 : 50); if (!reach) continue; const can = Math.abs(x - P.x) / 560 < t + .1; if (!can && !T.bad) continue; s += T.bad ? (sm ? -400 / (.3 + t) : 0) : it.k === 'pills' ? -5 : (T.v || 6) * (2 - t); } if (s > bs) { bs = s; bestX = x; } }
    K.botmv = { x: K.clamp((bestX - P.x) / 40, -1, 1) * (fx.dizzy > 0 && sm ? -1 : 1), y: 0 };
  }
});
function newMonth() { bosses = [{ k: 'j_chicken_ceo', x: 400, y: 150, dir: 1, t: 1.5, smart: .3 + month * .17 }]; if (month >= 3) bosses.push({ k: 'j_dog_ceo', x: 900, y: 150, dir: -1, t: 2.5, smart: .5 }); need = Math.round([50, 85, 125, 170, 220][month] * (1 - K.has('rent') * .1)); P.pad = K.has('pad'); got = 0; left = 32; items = []; later = []; phase = 'play'; pt = 0; msg = { s: MONTHS[month] + '. Rent is $' + need, t: 0 }; }
})();

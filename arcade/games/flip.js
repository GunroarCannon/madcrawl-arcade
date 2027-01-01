// Double or Nothing: a Joycoin push your luck game. Heads doubles the pot, tails loses it. Bank before it goes.
// Rent is due every week. Buy better coins and strange things from the shop with what is left over.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const COIN = {   // disc, face, chance of heads, times the pot, cost, what it says
  bronze: ['bronze', 'face_1', .6, 2, 0, 'Heads 6 in 10. Doubles.'], silver: ['silver', 'face_2', .7, 2, 7, 'Heads 7 in 10. Doubles.'], gold: ['gold', 'lady_1', .5, 3, 10, 'Heads half the time, and triples.'],
  lucky: ['gold', 'lady_2', .88, 1.5, 7, 'Nearly always heads. Only half as much again.'], cracked: ['bronze', 'face_3', 1, 2, 5, 'Always heads. Breaks after two flips a week.'],
  diamond: ['diamond', 'face_5', .45, 4, 18, 'Heads under half the time. Four times the pot.'], twofaced: ['silver', 'face_6', .5, 2, 8, 'If it lands tails, it gets one more go.']
};
const IT = {   // sprite, name, what it does, cost
  crab: ['it_golden_crab', 'Golden crab', 'Once a week, a tails keeps half the pot.', 8], umbrella: ['it_umbrella', 'Umbrella', 'Your first tails each week counts as heads.', 10], orb: ['it_wishing_orb', 'Wishing orb', 'Press Q to see the next flip. Three looks a week.', 9],
  stonks: ['it_stonks', 'Stonks', 'Banking adds 20% on top.', 10], fast: ['it_fast_money', 'Fast money', 'Four more flips every week.', 8], dirty: ['it_dirty_money', 'Dirty money', 'Every tails still pays 2.', 6],
  bar: ['it_gold_bar', 'Gold bar', 'The pot starts at 6, not 3.', 12], pincher: ['it_money_pincher', 'Money pincher', 'Rent is 20% less.', 11], apple: ['j_golden_apple', 'Golden apple', 'Start every week with 5 in the bank.', 7],
  hat: ['it_monopoly_hat', 'Top hat', 'Money left after rent grows by a quarter.', 9], needle: ['it_needle', 'Needle', 'Cracked coins last three flips, not two.', 4], crazy: ['it_crazy_stonks', 'Crazy stonks', 'Three heads in a row and the pot triples instead.', 12]
};
const RENT = [12, 24, 40, 62, 90, 130, 180, 250];
let purse, items, bag, idx, week, bank, pot, streak, flips, phase, pt, anim, res, offers, msg, uses, looks, peekNext, crabUsed, umbrellaUsed, bt, busts, banks, hist;
const has = k => items.includes(k);
function weekStart() { flips = 14 + (has('fast') ? 4 : 0); bank = has('apple') ? 5 : 0; pot = 0; streak = 0; bag = K.shuffle(purse.map((k, i) => i)); idx = 0; uses = {}; looks = 3; crabUsed = umbrellaUsed = 0; peekNext = null; phase = 'flip'; pt = 0; hist = []; msg = { s: 'Week ' + (week + 1) + '. Rent is ' + rent(), t: 0 }; }
const rent = () => Math.ceil(RENT[week] * (has('pincher') ? .8 : 1));
const cur = () => purse[bag[idx % bag.length]];
function roll(k) { const c = COIN[k]; let h = R() < c[2]; if (!h && k === 'twofaced') h = R() < c[2]; return h; }
function flip() {
  if (phase !== 'flip' || flips <= 0) return; const k = cur(), c = COIN[k], slot = bag[idx % bag.length]; flips--;
  let heads = peekNext !== null ? peekNext : roll(k); peekNext = null;
  if (k === 'cracked') { uses[slot] = (uses[slot] || 0) + 1; }
  const saved = !heads && has('umbrella') && !umbrellaUsed; if (saved) { umbrellaUsed = 1; heads = true; }
  if (pot === 0) pot = has('bar') ? 6 : 3;
  if (heads) { streak++; const x = has('crazy') && streak % 3 === 0 ? 3 : 1; pot = Math.round(pot * c[3] * x * 10) / 10; K.snd('quarter', .6, 1 + Math.min(12, streak) * .06); if (x > 1) K.pop('crazy', 640, 200, '#9dff5a', 40); if (saved) K.pop('umbrella', 640, 200, '#8fdcff', 34); }
  else { busts++; K.snd('no', .6); K.shake(.3); const keep = has('crab') && !crabUsed ? (crabUsed = 1, Math.floor(pot / 2)) : 0; if (keep) { bank += keep; K.pop('crab kept ' + keep, 640, 200, '#ffd23c', 30); } if (has('dirty')) bank += 2; pot = 0; streak = 0; }
  anim = { t: 0, heads, k }; res = heads; hist.push(heads ? 1 : 0); idx++;
  if (k === 'cracked' && uses[slot] >= (has('needle') ? 3 : 2)) { bag.splice(bag.indexOf(slot), 1); if (!bag.length) bag = [0]; msg = { s: 'The cracked coin broke for this week', t: 0 }; idx = idx % Math.max(1, bag.length); }
  check();
}
function bankIt() { if (phase !== 'flip' || pot <= 0 || flips <= 0) return; flips--; const v = Math.floor(pot * (has('stonks') ? 1.2 : 1)); bank += v; banks++; K.score += v; K.snd('coins', .8); K.pop('+' + v, 1050, 300, '#9dff5a', 40); pot = 0; streak = 0; check(); }
function peek() { if (!has('orb') || looks <= 0 || phase !== 'flip' || peekNext !== null) return; looks--; peekNext = roll(cur()); K.snd('portal', .6); }
function check() { if (flips <= 0) { if (pot > 0) { K.pop('lost ' + pot, 250, 310, '#ff5a4a', 40); pot = 0; } if (bank >= rent()) { phase = 'paid'; pt = 0; K.snd('yeah', .8); } else { phase = 'broke'; pt = 0; K.snd('trombone', .8); } } else if (flips === 1 && pot > 0) msg = { s: 'Last flip. Bank now or lose the pot', t: 0 }; }
function shop() { phase = 'shop'; pt = 0; const cs = K.shuffle(Object.keys(COIN).filter(k => k !== 'bronze')).slice(0, 3), is = K.shuffle(Object.keys(IT).filter(k => !has(k))).slice(0, 2); offers = [...cs.map(k => ({ coin: k })), ...is.map(k => ({ item: k })), { drop: 1 }]; }
function cost(o) { return o.coin ? COIN[o.coin][4] : o.item ? IT[o.item][3] : 4; }
function buy(i) {
  const o = offers[i]; if (!o || o.sold) return; const c = cost(o); if (bank < c) { msg = { s: 'Not enough money', t: 0 }; return; }
  if (o.item && items.length >= 4) { msg = { s: 'Four things at most', t: 0 }; return; }
  if (o.drop) { const b = purse.indexOf('bronze'); if (b < 0 || purse.length < 3) { msg = { s: 'Nothing to throw away', t: 0 }; return; } purse.splice(b, 1); }
  else if (o.coin) purse.push(o.coin); else items.push(o.item);
  bank -= c; o.sold = 1; K.snd('item', .8);
}
function coinAt(k, x, y, r, o = {}) { const c = COIN[k]; spr('c_' + c[0], x, y, r * 2, { sy: o.sy, a: o.a }); if (o.face !== false) spr('f_' + c[1], x, y, r * 2, { sy: o.sy, a: o.a }); if (k === 'cracked') spr('c_crack1', x, y, r * 2, { sy: o.sy, a: o.a }); }
K.game({
  id: 'flip', tag: 'Heads it doubles. Tails it is gone.', name: 'Double or Nothing', font: 'Nick', hot: '#9dff5a', music: 'm_flesh',
  sprites: ['c_bronze', 'c_silver', 'c_gold', 'c_diamond', 'c_crack1', 'j_dog_ceo', 'j_cities', ...Object.values(COIN).map(c => 'f_' + c[1]), ...Object.values(IT).map(q => q[0])],
  how: [['space', 'flip. Heads multiplies the pot, tails empties it'], ['E', 'banks the pot. It uses up a flip, but banked money is safe'], ['rent', 'is due when the flips run out. Anything over it goes to the shop'], ['the shop', 'sells better coins and odd things']],
  start() { purse = ['bronze', 'bronze', 'bronze', 'bronze']; items = []; week = 0; bt = 0; busts = 0; banks = 0; anim = null; weekStart(); K.stats = () => ({ week: week + 1, bank, purse: purse.join(' '), items: items.join(' '), busts, banks }); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt; if (anim) anim.t += dt;
    if (phase === 'flip') { if (K.hit('act')) flip(); if (K.hit('e') || K.hit('ok')) bankIt(); if (K.hit('q')) peek(); }
    else if (phase === 'paid' && pt > 1.4) { const left = bank - rent(); K.score += 50 * (week + 1); week++; if (week >= RENT.length) { K.score += left * 5; return K.over({ win: true, title: 'Rent free', line: 'Eight weeks paid, ' + left + ' to spare. Your landlord has questions.' }); } bank = Math.floor(left * (has('hat') ? 1.25 : 1)); shop(); }
    else if (phase === 'broke' && pt > 1.4) K.over({ title: 'Evicted', line: 'Week ' + (week + 1) + '. You had ' + bank + ' of ' + rent() + ' for rent.', tip: busts > banks * 2 ? 'bank sooner. A small sure thing beats a big maybe.' : 'buy coins that triple, then let the good ones run.' });
    else if (phase === 'shop') { for (let i = 0; i < 6; i++) if (K.hit('' + (i + 1))) buy(i); if (K.hit('act') || K.hit('ok')) { const keep = bank; weekStart(); bank += keep; } }
  },
  draw() {
    spr('j_cities', 640, 460, 1000, { al: .35 }); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, H);
    spr('j_dog_ceo', 1170, 700, 190, { ay: 1, a: Math.sin(K.rt * 2) * .03 }); txt('week ' + (week + 1) + ' of 8', 40, 44, 36, { al: 'left', c: '#9dff5a', a: -.02 }); txt('rent ' + rent(), 40, 88, 30, { al: 'left' });
    items.forEach((k, i) => { const x = 70, y = 170 + i * 84, ov = Math.abs(K.m.x - x) < 36 && Math.abs(K.m.y - y) < 36; spr(IT[k][0], x, y, ov ? 74 : 64); if (ov) txt(IT[k][1] + ': ' + IT[k][2], 640, 700, 22, { body: true, out: '#000' }); });
    if (phase === 'shop') {
      txt('Shop', 640, 80, 60, { c: '#9dff5a', a: -.03 }); txt('you have ' + bank, 640, 130, 28, {});
      offers.forEach((o, i) => { const x = 240 + (i % 3) * 400, y = 280 + Math.floor(i / 3) * 230, ov = Math.abs(K.m.x - x) < 170 && Math.abs(K.m.y - y) < 100; K.box(x - 170, y - 96, 340, 192, { c: o.sold ? '#333' : ov ? '#9dff5a' : '#fff', w: 4, fill: '#000', seed: i }); if (o.sold) { txt('sold', x, y, 30, { c: '#444' }); return; }
        if (o.coin) { coinAt(o.coin, x - 100, y - 10, 50); txt(o.coin === 'twofaced' ? 'Two-faced' : o.coin[0].toUpperCase() + o.coin.slice(1), x + 60, y - 50, 26, { max: 190 }); K.wrap(COIN[o.coin][5], x + 60, y - 18, 16, 190, {}); } else if (o.item) { spr(IT[o.item][0], x - 100, y - 10, 100); txt(IT[o.item][1], x + 60, y - 50, 26, { max: 190 }); K.wrap(IT[o.item][2], x + 60, y - 18, 16, 190, {}); } else { coinAt('bronze', x - 100, y - 10, 50); K.line([[x - 140, y - 50], [x - 60, y + 30]], { c: '#ff5a4a', w: 7 }); txt('Throw one away', x + 60, y - 50, 24, { max: 190 }); K.wrap('Take a bronze coin out of your purse, so the good ones come round sooner.', x + 60, y - 18, 15, 190, {}); }
        txt(cost(o) + '', x + 130, y + 70, 30, { c: bank >= cost(o) ? '#ffd23c' : '#665522' }); txt(i + 1 + '', x - 150, y - 76, 18, { c: '#888' }); if (ov && K.m.hit) buy(i); });
      if (K.btn('go', 'next week', 640, 640, 280, 70, { on: 1, size: 36 })) { const keep = bank; weekStart(); bank += keep; }
    } else {
      // the coin in the air
      const k = anim ? anim.k : cur(), u = anim ? Math.min(1, anim.t / .55) : 1, spin = anim ? Math.cos(u * Math.PI * 7) : 1, y = 330 - Math.sin(u * Math.PI) * 160;
      coinAt(k, 640, y, 90, { sy: Math.max(.06, Math.abs(spin)), face: !anim || u >= 1 ? anim ? anim.heads : true : spin > 0 });
      if (streak > 1) txt(streak + ' heads in a row', 250, 370, 22, { body: true, c: '#ffd23c' }); if (anim && u >= 1) txt(anim.heads ? 'heads' : 'tails', 640, 470, 50, { c: anim.heads ? '#9dff5a' : '#ff5a4a', out: '#000', s: K.back((anim.t - .55) * 4) });
      txt('pot', 250, 250, 26, { body: true, c: '#aaa' }); txt(pot ? (pot % 1 ? pot.toFixed(1) : pot) + '' : '0', 250, 310, 80, { c: pot > 0 ? '#ffd23c' : '#555', out: '#000', s: 1 + Math.min(.3, streak * .03) });
      txt('bank', 1050, 250, 26, { body: true, c: '#aaa' }); txt(bank + ' / ' + rent(), 1050, 300, 50, { c: bank >= rent() ? '#9dff5a' : '#fff' }); txt(flips + ' flips left', 1050, 360, 30, { c: flips < 3 ? '#ff5a4a' : '#fff' }); txt('banking uses one', 1050, 392, 18, { body: true, c: '#888' });
      if (peekNext !== null) txt('next is ' + (peekNext ? 'heads' : 'tails'), 640, 530, 30, { c: '#c07bff', out: '#000' }); else if (has('orb')) txt('Q to look: ' + looks + ' left', 640, 530, 22, { body: true, c: '#c07bff' });
      // the purse, in the order it will come up
      for (let i = 0; i < Math.min(8, bag.length); i++) { const kk = purse[bag[(idx + i) % bag.length]]; coinAt(kk, 300 + i * 80, 620, i ? 26 : 34, { face: true }); } txt('next up', 250, 620, 18, { al: 'right', body: true, c: '#aaa' });
      hist.slice(-16).forEach((h, i) => { g.fillStyle = h ? '#9dff5a' : '#ff5a4a'; g.fillRect(420 + i * 28, 690, 20, 8); });
      if (K.btn('flip', 'flip', 1050, 450, 200, 64, { size: 36, on: 1 })) flip(); if (K.btn('bank', 'bank it', 1050, 530, 200, 60, { size: 32 })) bankIt();
    }
    K.drawFx(); if (msg && msg.t < 2.5 && phase !== 'shop') txt(msg.s, 640, 40, 26, { out: '#000', alpha: Math.min(1, 2.5 - msg.t) });
  },
  title(t) { spr('j_cities', 640, 460, 1000, { al: .4 }); const s = Math.cos(t * 6); coinAt('gold', 930, 330 - Math.abs(Math.sin(t * 2)) * 140, 130, { sy: Math.max(.06, Math.abs(s)), face: s > 0 }); txt('Double', 80, 150, 120, { al: 'left', out: '#000', a: -.04 }); txt('or Nothing', 110, 262, 100, { al: 'left', c: '#9dff5a', out: '#000', a: -.04 }); },
  // demo gambler: banks when the pot covers what is still needed, or when the next coin is a poor bet
  bot(dt) {
    bt -= dt; if (bt > 0) return; bt = K.TEST ? .08 : .5; const sm = SK >= 1 || R() < SK;
    if (phase === 'shop') { if (!sm) { const i = RI(0, 5); buy(i); const keep = bank; weekStart(); bank += keep; return; }
      const want = ['pincher', 'fast', 'crab', 'umbrella', 'bar', 'stonks', 'crazy', 'orb', 'apple', 'hat', 'dirty'], rs = RENT[Math.min(7, week)];
      let bi = -1, bv = 0; offers.forEach((o, i) => { if (o.sold || bank < cost(o) || bank - cost(o) < 0) return; let v = 0; if (o.coin) v = COIN[o.coin][2] * COIN[o.coin][3] - 1 + (o.coin === 'cracked' ? .8 : 0); else if (o.item) v = items.length < 4 ? (want.length - want.indexOf(o.item)) / want.length * 1.4 : 0; else v = purse.filter(q => q === 'bronze').length > 2 ? .5 : 0; if (v > bv) { bv = v; bi = i; } });
      if (bi >= 0 && bv > .3 ) return buy(bi); const keep = bank; weekStart(); bank += keep; return; }
    if (phase !== 'flip') return;
    const need = rent() - bank, c = COIN[cur()];
    if (peekNext === null && has('orb') && looks > 0 && pot >= 6) return peek();
    if (peekNext === false && pot > 0) return bankIt();
    if (!sm) { if (pot > 0 && R() < .3) return bankIt(); return flip(); }
    if (pot > 0 && ((pot * (has('stonks') ? 1.2 : 1) >= need && need > 0) || flips <= 1)) return bankIt();
    const ev = c[2] * c[3], per = need / Math.max(1, flips), T = need <= 0 ? 32 : per * 3 > 24 ? 32 : per * 3 > 10 ? 16 : 8; if (pot > 0 && (ev < 1.1 || pot >= T)) return bankIt();
    flip();
  }
});
})();

// Bad Day: a Cards of Loop duel. Your day against theirs. Food and kindness keep you going, kicks and mockery wear them down.
// Four people to get through, each thinking further ahead than the last.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const CARD = {   // cost, what it says, what it does (me, them)
  kick: [2, '3 damage. 4 in boots.', (a, b) => hit(a, b, 3 + (a.boots ? 1 : 0))], fight: [3, '5 damage. You take 1.', (a, b) => { hit(a, b, 5); a.mood--; }], mock: [1, '2 damage.', (a, b) => hit(a, b, 2)],
  scorn: [1, '1 damage. They drop a card.', (a, b) => { hit(a, b, 1); if (b.hand.length) b.hand.splice(RI(0, b.hand.length - 1), 1); }], violence: [4, '7 damage.', (a, b) => hit(a, b, 7)],
  greet: [1, '2 mood back.', a => heal(a, 2)], help: [2, '4 mood back.', a => heal(a, 4)], pet: [1, 'Their next hit is 2 smaller.', (a, b) => { b.soft += 2; }], talk: [1, 'Draw 2.', a => draw(a, 2)], ignore: [2, 'The next hit on you does nothing.', a => { a.ignore = 1; }], run: [1, 'The next hit on you is halved.', a => { a.half = 1; }],
  apple: [1, '2 mood back.', a => heal(a, 2)], pear: [1, '2 mood back.', a => heal(a, 2)], banana: [1, '2 mood, draw 1.', a => { heal(a, 2); draw(a, 1); }], pie: [2, '4 mood back.', a => heal(a, 4)], pancakes: [2, '5 mood back.', a => heal(a, 5)], sandwich: [2, '4 mood, draw 1.', a => { heal(a, 4); draw(a, 1); }],
  coffee: [0, '2 more energy now.', a => { a.en += 2; }], tea: [0, '1 energy and 1 mood.', a => { a.en += 1; heal(a, 1); }], soda: [0, '1 energy, draw 1.', a => { a.en += 1; draw(a, 1); }], milkshake: [1, '3 mood back.', a => heal(a, 3)], water: [0, '1 mood, draw 1.', a => { heal(a, 1); draw(a, 1); }],
  hoodie: [2, '3 armour.', a => { a.arm += 3; }], sweater: [2, '3 armour.', a => { a.arm += 3; }], boot: [1, '2 armour. Kicks do 1 more.', a => { a.arm += 2; a.boots = 1; }], sneakers: [1, '2 armour. Kicks do 1 more.', a => { a.arm += 2; a.boots = 1; }], vest: [1, '2 armour.', a => { a.arm += 2; }], tshirt: [1, '2 armour.', a => { a.arm += 2; }], sandals: [0, '1 armour.', a => { a.arm += 1; }], flipflops: [0, '1 armour.', a => { a.arm += 1; }],
  videogames: [2, 'They get 2 less energy next turn.', (a, b) => { b.tired += 2; }], loop: [2, 'Plays the last card you played again.', (a, b) => { if (a.last && a.last !== 'loop') CARD[a.last][2](a, b); }]
};
const FOES = [
  { n: 'The Jester', s: 'the_jester', look: 1, wob: 1.5, deck: 'mock mock scorn kick kick greet apple pear banana tea coffee soda sandals flipflops talk pet run videogames fight pie' },
  { n: 'The Knight', s: 'the_knight', look: 2, wob: .5, deck: 'kick kick kick fight boot sneakers hoodie vest help pie pancakes coffee tea soda water mock mock scorn violence greet' },
  { n: 'The Rogue', s: 'the_rogue', look: 2, wob: .2, deck: 'kick kick mock mock scorn scorn scorn fight run run run loop talk coffee soda tea water banana apple pear sneakers sneakers videogames videogames' },
  { n: 'The Elder', s: 'the_elder', look: 3, wob: 0, deck: 'scorn scorn mock kick fight violence ignore run pet talk talk loop help sandwich pancakes milkshake coffee tea videogames sweater' }
];
const MINE = 'kick kick mock mock fight scorn greet help apple pie sandwich coffee tea soda hoodie boot tshirt talk run loop pet violence';
const pack = (n, d, s, add, cut) => ({ n, d, s: 'card_' + s, now() { let L = mineDeck.split(' '); for (const c of (cut || '').split(' ')) { const i = L.indexOf(c); if (i >= 0) L.splice(i, 1); } mineDeck = L.concat(add ? add.split(' ') : []).join(' '); } });
const UP = {
  brawl: pack('Short fuse', 'Two violence and a coffee go in your day.', 'violence', 'violence violence coffee'), boots: pack('New boots', 'Two boots and two kicks go in. Kicks do more in boots.', 'boot', 'boot sneakers kick kick'), drinks: pack('Full fridge', 'Coffee, soda, tea and water go in. More energy, more cards.', 'soda', 'coffee soda tea water'),
  lunch: pack('Packed lunch', 'Two sandwiches and pancakes go in.', 'sandwich', 'sandwich sandwich pancakes'), echo: pack('Groundhog', 'Two loops and a fight go in. Loop plays your last card again.', 'loop', 'loop loop fight'), zen: pack('Thick skin', 'Two ignores and a hoodie go in.', 'ignore', 'ignore ignore hoodie'),
  tidy: pack('Tidy up', 'An apple, a greet, a pet and a T-shirt leave your day, so the good cards come round sooner.', 'run', '', 'apple greet pet tshirt'), mood: { n: 'Slept well', d: 'You start every day with five more mood.', s: 'j_heart', max: 2 }
};
let mineDeck, hour = 0, me, them, foe, turn, phase, pt, msg, hov, tries, bt, log, anim;
function hit(a, b, n) { n = Math.max(0, n - a.soft); a.soft = 0; if (b.ignore) { b.ignore = 0; n = 0; } if (b.half) { b.half = 0; n = Math.ceil(n / 2); } const blk = Math.min(b.arm, n); b.arm -= blk; n -= blk; b.mood -= n; b.hurt = n; }
function heal(a, n) { a.mood = Math.min(a.max, a.mood + n); }
function draw(a, n) { for (let i = 0; i < n; i++) { if (!a.deck.length) { a.deck = K.shuffle(a.used); a.used = []; } if (a.deck.length && a.hand.length < 8) a.hand.push(a.deck.pop()); } }
function side(deck, max) { return { mood: max, max, en: 0, hand: [], deck: K.shuffle(deck.split(' ')), used: [], arm: 0, soft: 0, ignore: 0, half: 0, tired: 0, boots: 0, last: null, hurt: 0 }; }
function play(a, b, i, fake) { const k = a.hand[i], c = CARD[k]; if (!k || c[0] > a.en) return false; a.en -= c[0]; a.hand.splice(i, 1); c[2](a, b); a.last = k; a.used.push(k); if (!fake) { a.show = { k, t: 0 }; K.snd(c[0] >= 3 ? 'smack' : 'swish', .7); if (b.hurt > 0) { K.shake(.1 + b.hurt * .04); K.snd(pick(['hit1', 'hit2', 'hit3']), .6); K.pop('-' + b.hurt, b === me ? 330 : 950, 250, '#ff4d6d', 30 + b.hurt * 3); b.hurt = 0; } } return true; }
function begin(a) { a.en = Math.max(0, 3 - a.tired); a.tired = 0; draw(a, 2); if (a === me) hour++; const tire = Math.max(0, hour - 5); if (tire) { a.mood -= tire; K.pop('long day -' + tire, a === me ? 300 : 980, 200, '#aaa', 22); } }
// thinking: try every order of cards up to a few deep and keep the one that leaves things best
const clone = a => ({ ...a, hand: a.hand.slice(), deck: a.deck.slice(), used: a.used.slice() });
function value(a, b) { if (b.mood <= 0) return 1e6; if (a.mood <= 0) return -1e6; return (a.mood - b.mood) * 3 + a.arm * 1.6 - b.arm * 1.2 + a.hand.length * .8 + (a.ignore ? 3 : 0) + (a.half ? 2 : 0) + b.soft * -1 + b.tired * 2; }
function plan(a, b, depth) {
  let best = { v: value(a, b), seq: [] }; if (!depth) return best; const tried = {};
  for (let i = 0; i < a.hand.length; i++) { const k = a.hand[i]; if (tried[k] || CARD[k][0] > a.en) continue; tried[k] = 1; const A = clone(a), B = clone(b); const sr = Math.random; Math.random = () => .5; play(A, B, i, 1); Math.random = sr; const r = plan(A, B, depth - 1); if (r.v > best.v) best = { v: r.v, seq: [k, ...r.seq] }; }
  return best;
}
function think(a, b, look, wob) { const r = plan(a, b, look + 1); if (!r.seq.length) return null; if (wob && R() < wob * .3) { const ok = a.hand.filter(k => CARD[k][0] <= a.en); return ok.length ? pick(ok) : null; } return r.seq[0]; }
function setup() { me = side(mineDeck, 24 + K.has('mood') * 5); them = side(FOES[foe].deck, 19 + foe * 3 + K.hard * 4); draw(me, 4); draw(them, 5); hour = 0; turn = 'me'; begin(me); phase = 'play'; pt = 0; msg = { s: FOES[foe].n + ' is having a day too', t: 0 }; }
function endTurn() { if (phase !== 'play' || turn !== 'me') return; turn = 'them'; begin(them); pt = 0; K.snd('click', .6); check(); }
function check() { if (them.mood <= 0 && me.mood <= 0) { if (them.mood < me.mood) them.mood = 0, me.mood = 1; else me.mood = 0; } if (them.mood <= 0) { phase = 'won'; pt = 0; K.snd('yeah', .8); K.score += 500 * (foe + 1) + me.mood * 20; } else if (me.mood <= 0) { phase = 'lost'; pt = 0; K.snd('l_ugh', .8); } }
function cardAt(k, x, y, h, o = {}) { g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(o.s || 1, o.s || 1); spr('card_' + k, 0, 0, h, { al: o.al }); const c = CARD[k][0]; K.circ(-h * .27, -h * .4, h * .1, { fill: '#ff4d6d', c: '#fff', w: 3, still: true }); txt(c + '', -h * .27, -h * .4, h * .12, { c: '#000' }); g.restore(); }
K.game({
  id: 'badday', up: UP, turns: true, tag: 'Their day against yours.', name: 'Bad Day', font: 'Sketch', hot: '#ff4d6d', music: 'm_loop',
  sprites: ['board', 'little_kid', 'the_jester', 'the_knight', 'the_rogue', 'the_elder', 'j_heart', ...Object.keys(CARD).map(k => 'card_' + k)],
  how: [['click', 'a card to play it. The red number is what it costs'], ['3 energy', 'a turn. Drinks give more'], ['space', 'ends your turn. After lunch everyone gets tired'], ['wear', 'clothes for armour, eat to feel better, be rude to win']],
  start() { foe = 0; tries = 2; bt = 0; mineDeck = MINE; setup(); K.stats = () => ({ foe: foe + 1, me: me.mood, them: them.mood, tries }); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt; for (const s of [me, them]) if (s.show) { s.show.t += dt; if (s.show.t > 1) s.show = null; }
    if (phase === 'won' && pt > 1.6) { foe++; if (foe >= FOES.length) { K.score += tries * 400; return K.over({ win: true, title: 'Good day, actually', line: 'You got through the Jester, the Knight, the Rogue and the Elder with your mood in one piece.' }); } K.offer('Tomorrow will be different. Take one thing', setup); return; }
    if (phase === 'lost' && pt > 1.6) { if (tries > 0) { tries--; setup(); msg = { s: 'Start the day again. ' + tries + ' more after this', t: 0 }; return; } return K.over({ title: 'Bad day', line: FOES[foe].n + ' ruined it.', tip: 'wear something before the big hits come. Armour soaks kicks, and a pet makes the next hit smaller.' }); }
    if (phase !== 'play') return;
    if (turn === 'them') { if (pt > .7) { pt = 0; const F = FOES[foe], k = think(them, me, F.look, F.wob); if (k) { play(them, me, them.hand.indexOf(k)); check(); } else { turn = 'me'; begin(me); check(); } } return; }
    if (K.BOT) return; for (let i = 0; i < 8; i++) if (K.hit('' + (i + 1))) { if (play(me, them, i)) check(); }
    if (K.hit('act') || K.hit('ok')) endTurn();
  },
  draw() {
    spr('board', 640, 360, 1280, { al: .3 }); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H);
    const F = FOES[Math.min(foe, 3)];
    spr('little_kid', 300, 400, 180, { ay: 1, fps: 0, f: 0 }); spr(F.s, 980, 400, 190, { ay: 1, fx: true, f: 0 });
    for (const [s, x, n] of [[me, 300, 'you'], [them, 980, F.n]]) { txt(n, x, 90, 28, { c: '#ff4d6d', out: '#000' }); K.box(x - 110, 112, 220, 22, { c: '#fff', w: 3, fill: '#000', still: true }); g.fillStyle = '#ff4d6d'; g.fillRect(x - 107, 115, 214 * Math.max(0, s.mood) / s.max, 16); txt(Math.max(0, s.mood) + ' mood', x, 150, 20, { body: true }); if (s.arm) txt(s.arm + ' armour', x, 176, 18, { body: true, c: '#8fdcff' }); const st = [s.ignore && 'ignoring', s.half && 'ready to run', s.soft && 'calmed ' + s.soft, s.tired && 'tired'].filter(q => q).join(', '); if (st) txt(st, x, 200, 16, { body: true, c: '#ffd23c' }); if (s.show) cardAt(s.show.k, x + (x < 640 ? 190 : -190), 250, 170, { s: K.back(s.show.t * 4), a: x < 640 ? .08 : -.08 }); }
    for (let i = 0; i < them.hand.length; i++) { g.save(); g.translate(880 + i * 26, 40); g.rotate(.1); g.fillStyle = '#000'; g.fillRect(-16, -24, 32, 48); K.box(-16, -24, 32, 48, { w: 2, still: true }); g.restore(); }
    // your hand
    hov = null; const n = me.hand.length; me.hand.forEach((k, i) => { const x = 640 + (i - (n - 1) / 2) * 118, ov = turn === 'me' && phase === 'play' && Math.abs(K.m.x - x) < 56 && K.m.y > 470, can = CARD[k][0] <= me.en && turn === 'me'; cardAt(k, x, ov ? 555 : 590, 190, { a: (i - (n - 1) / 2) * .04, al: can ? 1 : .45, s: ov ? 1.08 : 1 }); txt(i + 1 + '', x, 705, 16, { c: '#888' }); if (ov) { hov = k; if (K.m.hit) { if (play(me, them, i)) check(); } } });
    if (hov) K.wrap(hov[0].toUpperCase() + hov.slice(1) + ': ' + CARD[hov][1] + ' Costs ' + CARD[hov][0] + '.', 640, 420, 22, 700, { c: '#fff' });
    for (let i = 0; i < Math.max(3, me.en); i++) K.circ(80 + i * 34, 470, 12, { fill: i < me.en ? '#ffd23c' : '#000', c: '#ffd23c', w: 3, still: true }); txt('energy', 80, 500, 18, { body: true, al: 'left', c: '#aaa' });
    for (let i = 0; i <= tries; i++) spr('j_heart', 60 + i * 36, 40, 30); const clock = ((8 + hour) % 12 || 12) + (8 + hour < 12 ? ' am' : ' pm'); txt(clock, 640, 100, 40, { c: hour > 5 ? '#ff4d6d' : '#fff' }); if (hour > 5) txt('everyone is tired: ' + (hour - 4) + ' mood a turn', 640, 136, 18, { body: true, c: '#aaa' });
    if (turn === 'me' && phase === 'play') { if (K.btn('end', 'end turn', 1150, 470, 190, 56, { size: 28, on: me.en === 0 || !me.hand.some(k => CARD[k][0] <= me.en) })) endTurn(); } else if (phase === 'play') txt(F.n + ' is thinking', 640, 470, 26, { c: '#aaa' });
    if (phase === 'won') txt('they gave up', 640, 330, 70, { c: '#ff4d6d', out: '#000', s: K.back(pt * 3) }); if (phase === 'lost') txt('you went home', 640, 330, 70, { c: '#fff', out: '#000', s: K.back(pt * 3) });
    K.drawFx(); if (msg && msg.t < 2.6) txt(msg.s, 640, 40, 26, { out: '#000', alpha: Math.min(1, 2.6 - msg.t) });
  },
  title(t) { spr('board', 640, 360, 1280, { al: .35 }); ['kick', 'pie', 'coffee', 'hoodie', 'mock'].forEach((k, i) => cardAt(k, 760 + i * 95, 420 + Math.abs(i - 2) * 20, 230, { a: (i - 2) * .12 + Math.sin(t * 2 + i) * .02 })); spr('the_jester', 1150, 300, 200, { ay: 1, fx: true, fps: 8, t }); txt('Bad', 80, 150, 140, { al: 'left', out: '#000', a: -.04 }); txt('Day', 110, 262, 140, { al: 'left', c: '#ff4d6d', out: '#000', a: -.04 }); },
  bot(dt) { if (phase !== 'play' || turn !== 'me') return; bt -= dt; if (bt > 0) return; bt = K.TEST ? .15 : .6; const k = SK >= 1 ? think(me, them, 2, 0) : R() < SK ? think(me, them, 1, .5) : (() => { const ok = me.hand.filter(k => CARD[k][0] <= me.en); return ok.length && R() < .8 ? pick(ok) : null; })(); if (k) { play(me, them, me.hand.indexOf(k)); check(); } else endTurn(); }
});
})();

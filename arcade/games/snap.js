// Snap: a Cards of Loop reaction game. When two cards in a row go together, snap first and take the pile.
// Never snap a monster. The people across the table get quicker when they are losing.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const KIND = { food: 'apple banana pear pie pancakes sandwich food', drink: 'coffee tea soda milkshake water', clothes: 'boot sneakers hoodie sweater vest tshirt sandals flipflops', nice: 'greet help pet talk', rude: 'kick fight mock scorn violence', fun: 'videogames run loop ignore' };
const OF = {}; for (const k in KIND) for (const c of KIND[k].split(' ')) OF[c] = k;
const ALL = Object.keys(OF), WORD = { food: 'both food', drink: 'both drinks', clothes: 'both clothes', nice: 'both kind', rude: 'both rude', fun: 'both fun' };
const FOES = [{ n: 'The Jester', s: 'the_jester', rt: .72, sd: .16, oops: .07 }, { n: 'The Rogue', s: 'the_rogue', rt: .58, sd: .12, oops: .04 }, { n: 'The Knight', s: 'the_knight', rt: .53, sd: .1, oops: .03 }, { n: 'The Elder', s: 'the_elder', rt: .47, sd: .08, oops: .015 }];
const UP = {
  slow: { n: 'Long story', d: 'You talk at them. Everyone across the table is an eighth slower.', s: 'card_talk', max: 2 }, more: { n: 'Thick deck', d: 'You start each match with five more cards.', s: 'card_loop', max: 2 }, kind: { n: 'Forgiving', d: 'A wrong snap costs you one card, not three.', s: 'card_help' },
  steal: { n: 'Rude snap', d: 'Every snap also takes two cards off them.', s: 'card_mock' }, bait: { n: 'Monster friend', d: 'Monsters in the pile are worth three cards each when you win it.', s: 'card_monster3' }, glow: { n: 'Good eyes', d: 'The edge of the card glows a moment after a pair lands.', s: 'eye' }
}, N = FOES.length;
let mine, theirs, pile, turn, ft, gap, phase, pt, foe, tries, msg, react, fake, snapped, bt, last, rounds, timeLeft;
function deck(n) { const d = []; for (let i = 0; i < n; i++) d.push(R() < .07 ? 'monster' + RI(1, 7) : pick(ALL)); return d; }
const same = (a, b) => a && b && !/^monster/.test(a) && !/^monster/.test(b) && (a === b || OF[a] === OF[b]);
function setup() { mine = deck(22 + K.has('more') * 5); theirs = deck(22 + K.hard * 2); pile = []; turn = 0; ft = 1.2; gap = 1.15; phase = 'play'; pt = 0; react = null; snapped = null; timeLeft = 55; msg = { s: FOES[foe].n + ' sits down', t: 0 }; }
function flipOne() {
  const from = turn ? theirs : mine; if (!from.length) { return end(turn ? 'me' : 'them'); }
  const k = from.shift(); pile.push({ k, a: R(-.18, .18), x: R(-24, 24), y: R(-14, 14), t: 0, who: turn }); turn = 1 - turn; K.snd('swish2', .4);
  const top = pile[pile.length - 1].k, prev = pile.length > 1 ? pile[pile.length - 2].k : null, F = FOES[foe], behind = theirs.length < mine.length ? .85 : 1.08;
  if (same(top, prev)) react = { t: Math.max(.2, (F.rt + R(-1, 1) * F.sd) * behind * (1 + K.has('slow') * .125) * (1 - K.hard * .06)) }; else if (R() < F.oops * (/^monster/.test(top) ? 3 : 1)) react = { t: F.rt + .15, bad: 1 }; else react = null;
  gap = Math.max(.55, 1.15 - pile.length * .012 - (55 - timeLeft) * .0055); ft = gap;
}
function snap(who) {
  if (phase !== 'play' || !pile.length) return; const top = pile[pile.length - 1].k, prev = pile.length > 1 ? pile[pile.length - 2].k : null, ok = same(top, prev);
  if (ok) { const got = pile.map(p => p.k); if (!who) { if (K.has('bait')) for (const p of pile) if (/^monster/.test(p.k)) got.push(pick(ALL), pick(ALL)); if (K.has('steal')) got.push(...theirs.splice(0, 2)); } (who ? theirs : mine).push(...K.shuffle(got)); K.snd(who ? 'l_rude' : 'yeah', .8); K.shake(.3); K.pop(who ? 'too slow' : 'SNAP +' + got.length, 640, 330, who ? '#ff4d6d' : '#9dff5a', 50); msg = { s: WORD[OF[top]], t: 0 }; if (!who) K.score += got.length * 20 + 50; pile = []; ft = 1; react = null; snapped = { who, t: 0, ok: 1 }; }
  else { const d = who ? theirs : mine, o = who ? mine : theirs, n = Math.min(!who && K.has('kind') ? 1 : 3, d.length); o.push(...d.splice(0, n)); K.snd('no', .7); K.pop(who ? 'they snapped wrong' : /^monster/.test(top) ? 'never snap a monster' : 'not a pair', 640, 330, who ? '#9dff5a' : '#ff4d6d', 38); snapped = { who, t: 0, ok: 0 }; if (!who) { K.shake(.5); fake = (fake || 0) + 1; } react = null; }
  if (!mine.length) end('them'); else if (!theirs.length) end('me');
}
function end(w) { if (phase !== 'play') return; phase = w === 'me' ? 'won' : 'lost'; pt = 0; K.snd(w === 'me' ? 'powerup' : 'trombone', .8); if (w === 'me') K.score += 600 * (foe + 1); }
K.game({
  id: 'snap', up: UP, turns: true, tag: 'Two in a row that go together. Be first.', name: 'Snap', font: 'Sketch', hot: '#9dff5a', music: 'm_wrong',
  sprites: ['board', 'the_jester', 'the_rogue', 'the_knight', 'the_elder', 'little_kid', 'j_heart', ...ALL.map(k => 'card_' + k), ...[1, 2, 3, 4, 5, 6, 7].map(i => 'card_monster' + i)],
  how: [['space or click', 'snap, when the last two cards go together'], ['together', 'is food and food, drink and drink, kind and kind'], ['a monster', 'never goes with anything. Snap it and you lose cards'], ['win', 'all their cards, or have the most when time runs out']],
  start() { foe = 0; tries = 2; bt = 0; fake = 0; setup(); K.stats = () => ({ foe: foe + 1, mine: mine.length, theirs: theirs.length, tries, fake }); },
  update(dt) {
    pt += dt; if (msg) msg.t += dt; for (const p of pile) p.t += dt; if (snapped) snapped.t += dt;
    if (phase === 'won' && pt > 1.6) { foe++; if (foe >= FOES.length) { K.score += tries * 500; return K.over({ win: true, title: 'Snap', line: 'The Jester, the Rogue, the Knight and the Elder all went home with empty hands.' }); } K.offer('Next one sits down. Take one thing', setup); return; }
    if (phase === 'lost' && pt > 1.6) { if (tries > 0) { tries--; setup(); msg = { s: 'Again. ' + tries + ' more after this', t: 0 }; return; } return K.over({ title: 'Out of cards', line: FOES[foe].n + ' was quicker.', tip: fake > 3 ? 'wait for the pair. A wrong snap costs three cards.' : 'think in kinds, not pictures: tea and coffee are a pair, and so are a boot and a sandal.' }); }
    if (phase !== 'play') return;
    timeLeft -= dt; if (timeLeft <= 0) return end(mine.length >= theirs.length ? 'me' : 'them');
    if (!K.BOT && (K.hit('act') || K.m.hit || K.hit('ok'))) snap(0);
    if (react) { react.t -= dt; if (react.t <= 0) { react = null; snap(1); } }
    ft -= dt; if (ft <= 0) flipOne();
  },
  draw() {
    spr('board', 640, 360, 1280, { al: .3 }); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, H); const F = FOES[Math.min(foe, N - 1)];
    spr(F.s, 1090, 300, 220, { ay: 1, fx: true, f: react ? 1 : 0, a: snapped && snapped.who && snapped.t < .3 ? -.2 : 0 }); spr('little_kid', 190, 300, 190, { ay: 1, f: 0 });
    txt(F.n, 1090, 340, 26, { c: '#9dff5a' }); txt(theirs.length + ' cards', 1090, 372, 22, { body: true }); txt('you', 190, 340, 26, { c: '#9dff5a' }); txt(mine.length + ' cards', 190, 372, 22, { body: true });
    for (let i = 0; i < Math.min(10, theirs.length); i++) { g.fillStyle = '#000'; g.fillRect(1040 + i * 3, 420 - i * 3, 100, 150); K.box(1040 + i * 3, 420 - i * 3, 100, 150, { w: 2, still: true }); } for (let i = 0; i < Math.min(10, mine.length); i++) { g.fillStyle = '#000'; g.fillRect(140 + i * 3, 420 - i * 3, 100, 150); K.box(140 + i * 3, 420 - i * 3, 100, 150, { w: 2, still: true }); }
    const show = pile.slice(-4); show.forEach((p, i) => { const last = i === show.length - 1, u = K.back(p.t * 5), fx = (p.who ? 1 : -1) * (1 - Math.min(1, u)) * 400; spr('card_' + p.k, 640 + p.x + fx, 380 + p.y, 330, { a: p.a, al: i < show.length - 2 ? .35 : 1 }); });
    if (pile.length > 1) { const a = pile[pile.length - 1].k, b = pile[pile.length - 2].k; if (K.has('glow') && same(a, b) && pile[pile.length - 1].t > .28) K.box(530, 208, 220, 344, { c: '#9dff5a', w: 9, j: 5 }); }
    txt(pile.length + ' in the pile', 640, 590, 22, { body: true, c: '#aaa' }); txt(Math.ceil(timeLeft) + '', 640, 60, 44, { c: timeLeft < 10 ? '#ff4d6d' : '#fff' });
    for (let i = 0; i <= tries; i++) spr('j_heart', 60 + i * 36, 40, 30); txt('match ' + (Math.min(foe, N - 1) + 1) + ' of ' + N, 1200, 40, 20, { body: true, al: 'right', c: '#aaa' });
    if (K.btn('snap', 'SNAP', 640, 660, 240, 74, { on: 1, size: 46 })) snap(0);
    K.drawFx(); if (msg && msg.t < 1.6) txt(msg.s, 640, 140, 36, { out: '#000', alpha: Math.min(1, 1.6 - msg.t), c: '#9dff5a' });
    if (phase === 'won') txt('their pile is yours', 640, 330, 60, { c: '#9dff5a', out: '#000', s: K.back(pt * 3) }); if (phase === 'lost') txt('out of cards', 640, 330, 60, { out: '#000', s: K.back(pt * 3) });
  },
  title(t) { spr('board', 640, 360, 1280, { al: .35 }); const a = ['tea', 'coffee'][Math.floor(t * 1.4) % 2], b = ['boot', 'sandals', 'pie', 'kick'][Math.floor(t * .7) % 4]; spr('card_' + b, 860, 380, 330, { a: -.12 }); spr('card_' + a, 960, 390, 330, { a: .1 }); if (Math.floor(t * 1.4) % 3 === 0) txt('SNAP', 910, 380, 110, { c: '#9dff5a', out: '#000', a: -.15 }); txt('Snap', 80, 180, 170, { al: 'left', out: '#000', a: -.04, c: '#9dff5a' }); },
  bot(dt) {
    if (phase !== 'play' || !pile.length) return; const top = pile[pile.length - 1], prev = pile.length > 1 ? pile[pile.length - 2].k : null;
    if (top.t < .02) { const sm = SK >= 1 || R() < SK; bt = same(top.k, prev) ? (sm ? R(.33, .5) : R(.5, .9)) : (!sm && R() < .12 ? R(.3, .7) : -1); }
    if (bt > 0) { bt -= dt; if (bt <= 0) { bt = -1; snap(0); } }
  }
});
})();

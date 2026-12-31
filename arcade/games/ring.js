// Same Day Again: the day is a ring of cards that plays by itself, over and over, at whatever sits in the middle.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const CX = 640, CY = 362, RX = 430, RY = 262;
const D = {   // kind, number, what it says
  kick: ['hit', 4, 'Hits for #.'], fight: ['hit', 7, 'Hits for #. You lose 1.', { self: 1 }], violence: ['hit', 13, 'Hits for #. You lose 3.', { self: 3 }], greet: ['hit', 2, 'Hits for #. Goes up by 1 every time.', { grow: 1 }], talk: ['hit', 3, 'Hits for #. Puts its attack off by one card.', { stall: 1 }],
  scorn: ['hit', 3, 'Hits for #. Double if you are below half health.', { low: 1 }], mock: ['mark', 1, 'The next hit counts double. It gets angrier.'],
  boot: ['add', 5, 'The next hit gets # more.'], sneakers: ['add', 4, 'The next hit gets # more. The day goes on faster.', { quick: 1 }], sandals: ['add', 3, 'The next hit gets # more. Heals 1.', { heal: 1 }], flipflops: ['add', 2, 'The next hit gets # more. Heals 2.', { heal: 2 }],
  apple: ['heal', 3, 'Heals #.'], banana: ['heal', 2, 'Heals #. The next hit gets 2 more.', { add: 2 }], pie: ['heal', 4, 'Heals #.'], sandwich: ['heal', 4, 'Heals #.'], pancakes: ['heal', 7, 'Heals #. You are slow: its attack comes one card sooner.', { rush: 1 }], tea: ['heal', 2, 'Heals #. It calms down a little.', { calm: 1 }],
  tshirt: ['block', 3, 'Stops # damage.'], hoodie: ['block', 4, 'Stops # damage.'], sweater: ['block', 5, 'Stops # damage.'], vest: ['block', 7, 'Stops # damage.'],
  coffee: ['twice', 1, 'The next card happens twice.'], loop: ['again', 1, 'The card before this happens again.'], run: ['dodge', 1, 'Its next attack misses.'], pet: ['stall', 2, 'Puts its attack off by # cards.'], videogames: ['wild', 1, 'Could be any card.'], help: ['heal', 1, 'Heals #. One more swap this lap.', { swap: 1 }], milkshake: ['heal', 3, 'Heals #. Goes up by 1 every time.', { grow: 1 }]
};
const SND = { kick: 'smack', fight: 'hit1', violence: 'boom', greet: 'l_hey', talk: 'l_rude', scorn: 'l_rude', mock: 'laugh', coffee: 'l_drink', tea: 'l_drink', milkshake: 'l_drink', loop: 'portal', run: 'l_swift', pet: 'l_dog1', videogames: 'powerup', help: 'l_beg' };
const MON = [
  { n: 'Something with a flute', hp: 26, a: 4, ev: 5, s: 'l_mon1', d: 'It only hits.' }, { n: 'The Stare', hp: 44, a: 5, ev: 5, s: 'l_mon2', d: 'The card it stares at does nothing.', stare: 1 },
  { n: 'Two Faces', hp: 64, a: 6, ev: 5, s: 'l_mon3', d: 'Swaps two of your cards every lap.', swap: 1 }, { n: 'The Puppet', hp: 86, a: 5, ev: 4, s: 'l_mon5', d: 'Hits more often.' },
  { n: 'Night Visitor', hp: 112, a: 8, ev: 5, s: 'l_mon6', d: 'You cannot see your cards until they happen.', dark: 1 }, { n: 'The Gardener', hp: 140, a: 8, ev: 5, s: 'l_mon7', d: 'Grows back 9 every lap.', regen: 9 },
  { n: 'Monday', hp: 210, a: 10, ev: 5, s: 'l_deep_growl', d: 'Stares, swaps and will not leave.', stare: 1, swap: 1 }];
let ring, i, st, mon, mi, hp, max, blk, add, dbl, mark, dodge, quick, swaps, lap, phase, pt, offer, sel, drag, last, hitT, hurtT, uid, laps, zoom, dead, note, lvl;
const mk = k => ({ k, id: ++uid, g: 0, L: 1, x: CX, y: CY, pop: 0, flip: 0 }), pos = (j, n = ring.length) => { const a = -1.5708 + j / n * 6.2832; return { x: CX + Math.cos(a) * RX, y: CY + Math.sin(a) * RY, a: Math.cos(a) * .09 + (K.hash(j * 7.3) - .5) * .07 }; };
const num = c => D[c.k][1] * c.L + c.g, desc = c => D[c.k][2].replace('#', num(c));
function strike(n, x, y) { n += add; add = 0; if (mark) { n *= 2; mark = 0; } mon.hp -= n; hitT = .3; K.pop('-' + n, CX + R(-50, 50), CY - 60, '#ff4d6d', 44 + Math.min(50, n * 1.6)); K.burst(CX, CY, 8 + n, ['#fff', '#ff4d6d'], { v: 340 + n * 14 }); K.shake(.1 + n * .014); K.stop(n > 9 ? .08 : .03); K.fx('fx_hit1', CX + R(-60, 60), CY + R(-60, 60), 130 + n * 5, 26); K.score += n; if (K.t > 0) laps.n += n; }
function heal(n, c) { const h = Math.min(max - hp, n); hp += h; K.pop('+' + n, c.x, c.y - 90, '#7bdc6a', 36); }
function act(c, deep = 0) {
  let q = D[c.k], o = q[3] || {}, n = num(c); c.pop = 1; K.snd(SND[c.k] || (q[0] === 'heal' ? 'l_eat' : q[0] === 'block' ? 'l_zip' : q[0] === 'add' ? 'item' : 'hit2'), .7);
  if (q[0] === 'wild') { const k = pick(['kick', 'violence', 'vest', 'pancakes', 'coffee', 'greet', 'boot']); K.pop(k, c.x, c.y - 100, '#ffdc4a', 34); return act(Object.assign({}, c, { k }), deep + 1); }
  if (q[0] === 'again') { if (last && deep < 3 && last.k !== 'loop') { K.pop('again', c.x, c.y - 100, '#ffdc4a', 34); act(last, deep + 1); } return; }
  if (q[0] === 'hit') { if (o.low && hp < max / 2) n *= 2; strike(n); if (o.self) { hp -= o.self; hurtT = .3; K.pop('-' + o.self, c.x, c.y - 90, '#ff4d6d', 30); } if (o.stall) mon.c += 1; if (o.grow) c.g++; }
  if (q[0] === 'heal') { heal(n, c); if (o.add) add += o.add * c.L; if (o.rush) mon.c = Math.max(1, mon.c - 1); if (o.calm) mon.a = Math.max(2, mon.a - 1); if (o.swap) swaps++; if (o.grow) c.g++; }
  if (q[0] === 'add') { add += n; if (o.heal) heal(o.heal, c); if (o.quick) quick = 2; K.pop('+' + n + ' next', c.x, c.y - 100, '#ffdc4a', 30); }
  if (q[0] === 'block') { blk += n; K.pop('block ' + blk, c.x, c.y - 100, '#8fd0ff', 32); } if (q[0] === 'mark') { mark = 1; mon.a++; K.pop('next hit x2', c.x, c.y - 100, '#ffdc4a', 30); } if (q[0] === 'twice') { dbl = 1; K.pop('next x2', c.x, c.y - 100, '#ffdc4a', 34); } if (q[0] === 'dodge') { dodge = 1; K.pop('ready to run', c.x, c.y - 100, '#8fd0ff', 28); } if (q[0] === 'stall') { mon.c += n; K.pop('wait', CX, CY - 150, '#8fd0ff', 40); }
}
function bite() { mon.c = mon.ev; mon.lunge = 1; K.snd(mon.s, .7); if (dodge) { dodge = 0; K.pop('missed you', CX, CY + 60, '#8fd0ff', 40); return; } let n = mon.a, b = Math.min(blk, n); blk -= b; n -= b; if (n > 0) { hp -= n; hurtT = .5; K.shake(.6); K.stop(.09); K.snd('pain', .7); K.pop('-' + n, 150, 210, '#ff4d6d', 70); } else K.pop('blocked', CX, CY + 60, '#8fd0ff', 40); }
function newMon() { const m = MON[mi]; mon = Object.assign({}, m, { max: m.hp, hp: m.hp, c: m.ev, k: 'card_monster' + (mi + 1), lunge: 0, stareAt: -1 }); lap = 0; i = 0; st = -1.6; add = dbl = mark = dodge = 0; blk = 0; phase = 'meet'; pt = 0; last = null; ring.forEach(c => c.g = 0); K.snd(m.s, .9); startLap(); }
function startLap() { lap++; swaps = Math.max(swaps, 1); if (mon.stare) { mon.stareAt = ring[RI(0, ring.length - 1)].id; } if (lap > 1) { mon.a += 1; if (mon.regen) { mon.hp = Math.min(mon.max, mon.hp + mon.regen); K.pop('+' + mon.regen, CX, CY - 100, '#7bdc6a', 40); } if (mon.swap) { const a = RI(0, ring.length - 1), b = (a + RI(1, ring.length - 1)) % ring.length;[ring[a], ring[b]] = [ring[b], ring[a]]; K.snd('ghost', .5); note = { s: 'it swapped two cards', t: 0 }; } } }
function beaten() { phase = 'gone'; pt = 0; K.boom(CX, CY, 170); K.snd('bigboom', .7); K.slow(.3, .7); K.shake(.9); K.score += 100 * (mi + 1); }
function makeOffer() { const ks = Object.keys(D).filter(k => k !== 'help'); offer = K.shuffle(ks).slice(0, 3); const o = pick(ring).k; if (R() < .55 && !offer.includes(o)) offer[2] = o; phase = 'pick'; pt = 0; sel = null; max += 3; hp = Math.min(max, hp + 11); K.snd('item', .8); }
function place(j) {   // j is a place in the ring, or -1 to add a new card at the end
  if (sel === null) return; const k = offer[sel]; if (j < 0) { ring.push(mk(k)); } else if (ring[j].k === k) { ring[j].L++; ring[j].pop = 1; K.pop('stronger', ring[j].x, ring[j].y - 90, '#ffdc4a', 40); K.snd('powerup', .8); } else { K.burst(ring[j].x, ring[j].y, 14); const c = mk(k); c.x = ring[j].x; c.y = ring[j].y; ring[j] = c; } K.snd('swish', .8); mi++; newMon();
}
function swap(a, b) { if (swaps <= 0 || a === b) return; swaps--;[ring[a], ring[b]] = [ring[b], ring[a]]; K.snd('swish2', .7); }
K.game({
  id: 'ring', tag: 'It is always today, and something is in the kitchen.', name: 'Same Day Again', font: 'Sketch', hot: '#ff4d6d', music: 'm_loop', unit: '',
  sprites: ['board', 'fx_hit1', ...Object.keys(D).map(k => 'card_' + k), ...MON.map((m, i) => 'card_monster' + (i + 1))],
  how: [['the day', 'plays by itself, round and round'], ['drag', 'one card onto another. One swap a lap'], ['between visitors', 'choose a new card'], ['space', 'hold to hurry the day up']],
  start() { uid = 0; ring = ['kick', 'sandwich', 'coffee', 'kick', 'tshirt', 'boot'].map(mk); max = hp = 30; mi = 0; swaps = 1; laps = { n: 0 }; hitT = hurtT = 0; dead = 0; drag = null; quick = 0; note = null; zoom = 0; newMon(); },
  update(dt) {
    hitT -= dt; hurtT -= dt; pt += dt; mon.lunge = K.ease(mon.lunge, 0, 6, dt); if (note && (note.t += dt) > 2) note = null; ring.forEach((c, j) => { const p = pos(j); if (drag !== j) { c.x = K.ease(c.x, p.x, 11, dt); c.y = K.ease(c.y, p.y, 11, dt); } else { c.x = K.m.x; c.y = K.m.y; } c.a = p.a; c.pop = K.ease(c.pop, 0, 4.5, dt); });
    if (dead) { dead -= dt; if (dead <= 0) K.over({ title: 'The day won', line: mon.n + ' got you on lap ' + lap + '. You had seen off ' + mi + ' visitor' + (mi === 1 ? '' : 's') + '.', tip: 'what sits next to what matters most. Coffee before a boot does nothing; coffee before a kick hurts.' }); return; }
    const over = ring.findIndex(c => Math.abs(K.m.x - c.x) < 46 && Math.abs(K.m.y - c.y) < 72);
    if (phase === 'gone') { if (pt > 1.5) { if (mi === MON.length - 1) { K.score += hp * 20; K.over({ win: true, title: 'Tuesday', line: 'It is finally a different day. The kettle is on. Nobody is in the kitchen.' }); } else makeOffer(); } return; }
    if (phase === 'pick') { for (let q = 0; q < 3; q++) if (K.hit('' + (q + 1))) sel = q; return; }
    if (phase === 'meet') { if (pt > 1.9) phase = 'day'; }
    if (K.m.hit && over >= 0 && swaps > 0) { drag = over; } if (drag !== null && !K.m.down) { let b = -1, bd = 90; ring.forEach((c, j) => { if (j === drag) return; const p = pos(j), d = Math.hypot(K.m.x - p.x, K.m.y - p.y); if (d < bd) { bd = d; b = j; } }); if (b >= 0) swap(drag, b); drag = null; }
    if (phase !== 'day') return; st += dt * (K.key('act') ? 3 : 1) * (quick > 0 ? 1.7 : 1) * (drag !== null ? .25 : 1); if (st < .92) return; st = 0; quick--;
    if (i >= ring.length) { i = 0; startLap(); st = -.35; K.snd('drum', .4); return; }
    const c = ring[i]; if (mon.stare && mon.stareAt === c.id) { K.pop('nothing', c.x, c.y - 90, '#888', 30); K.snd('miss', .5); } else { const tw = dbl; dbl = 0; act(c); if (tw) act(c); if (c.k !== 'loop') last = c; } i++; if (mon.hp <= 0) return beaten(); mon.c--; if (mon.c <= 0) bite(); if (hp <= 0) { hp = 0; dead = 1.3; K.slow(.3, 1); K.snd('trombone', .6); }
  },
  draw() {
    spr('board', 640, 360, 800, { al: .34 }); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H); const n = ring.length, pick_ = phase === 'pick';
    const pts = []; for (let q = 0; q <= 40; q++) { const a = q / 40 * 6.2832; pts.push([CX + Math.cos(a) * RX, CY + Math.sin(a) * RY]); } g.globalAlpha = .5; K.line(pts, { c: '#ff4d6d', w: 5, j: 5 }); g.globalAlpha = 1;
    if (!pick_ && phase !== 'gone') { // the visitor
      const s = K.back(Math.min(1, pt * 1.4 + (phase === 'day' ? 1 : 0))), l = mon.lunge, sh = hitT > 0 ? R(-9, 9) : 0; g.save(); g.translate(CX + sh, CY + l * 26); g.rotate(Math.sin(K.t * 1.1) * .03 + (hitT > 0 ? R(-.05, .05) : 0)); g.scale(s * (1 + l * .4), s * (1 + l * .4)); spr(mon.k, 0, 0, 214, { tint: hitT > .2 ? '#fff' : null }); g.restore();
      const u = Math.max(.005, mon.hp / mon.max); K.line([[CX - 120, CY + 126], [CX + 120, CY + 126]], { c: '#3a3a3a', w: 14, seed: 3, still: true }); K.line([[CX - 120, CY + 126], [CX - 120 + 240 * u, CY + 126]], { c: '#ff4d6d', w: 14, seed: 3, still: true }); txt(Math.max(0, mon.hp) + '', CX, CY + 126, 26, { out: '#000' });
      txt('hits for ' + mon.a, CX, CY - 128, 30, { out: '#000', c: '#ff4d6d' }); for (let q = 0; q < mon.c; q++) K.circ(CX - (mon.c - 1) * 11 + q * 22, CY + 154, 7, { fill: mon.c === 1 ? '#ff4d6d' : '#fff', c: '#000', w: 2, still: true });
    }
    ring.forEach((c, j) => { if (drag !== j) card(c, j); }); if (drag !== null) card(ring[drag], drag);
    if (phase === 'day' && drag === null) { const c = ring[Math.min(i, n - 1)], next = i < n ? c : ring[0]; K.circ(next.x, next.y, 88, { c: '#ff4d6d', w: 4 + 3 * Math.sin(K.rt * 9) }); }
    K.drawFx(); if (hurtT > 0) { g.globalAlpha = hurtT * .5; g.fillStyle = '#ff4d6d'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    txt('you', 108, 60, 36, { out: '#000' }); txt(hp + '', 108, 126, 96, { out: '#000', c: hp < 9 ? '#ff4d6d' : '#fff' }); txt('of ' + max, 108, 184, 28, { c: '#aaa', out: '#000' }); if (blk) txt('block ' + blk, 108, 226, 32, { c: '#8fd0ff', out: '#000' });
    txt('lap ' + lap, 1176, 60, 44, { out: '#000' }); txt(swaps ? swaps + (swaps === 1 ? ' swap left' : ' swaps left') : 'no swaps left', 1166, 108, 26, { c: swaps ? '#ffdc4a' : '#888', out: '#000' }); txt('visitor ' + (mi + 1) + ' of 7', 1166, 146, 26, { c: '#aaa', out: '#000' });
    const b = [add ? '+' + add + ' next hit' : '', dbl ? 'next card x2' : '', mark ? 'next hit x2' : '', dodge ? 'will dodge' : ''].filter(s => s); b.forEach((s, j) => txt(s, 1166, 600 + j * 34 - b.length * 10, 28, { c: '#ffdc4a', out: '#000' }));
    const ov = drag === null && !pick_ && ring.find(c => Math.abs(K.m.x - c.x) < 46 && Math.abs(K.m.y - c.y) < 72); if (ov) tip(ov.k, desc(ov), K.clamp(ov.x + (ov.x < 640 ? 200 : -200), 200, 1080), ov.y);
    if (note) txt(note.s, 640, 560, 34, { out: '#000', c: '#ffdc4a', alpha: Math.min(1, 2 - note.t) });
    if (phase === 'meet') { const u = Math.min(1, pt * 4) * Math.min(1, (1.9 - pt) * 4); g.globalAlpha = u * .92; g.fillStyle = '#000'; K.line([[0, 500], [W, 474], [W, 618], [0, 634]], { close: true, fill: '#000', w: 5 }); g.globalAlpha = 1; txt(mon.n, 640, 536, 64, { alpha: u, c: '#ff4d6d', a: -.018 }); txt(mon.d, 640, 592, 28, { alpha: u, body: true }); }
    if (pick_) choose();
  },
  title(t) { spr('board', 640, 360, 800, { al: .4 }); const ks = ['kick', 'coffee', 'pancakes', 'pet', 'boot', 'loop', 'violence', 'hoodie']; for (let q = 0; q < 8; q++) { const a = q / 8 * 6.283 + t * .3; spr('card_' + ks[q], 900 + Math.cos(a) * 280, 360 + Math.sin(a) * 245, 150, { a: Math.sin(t + q) * .08 }); } spr('card_monster' + (1 + Math.floor(t / 1.6) % 7), 900, 360, 250 * K.back((t / 1.6 % 1) * 4)); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 560, H); txt('Same Day', 60, 160, 120, { al: 'left', out: '#000', a: -.03 }); txt('Again', 100, 276, 136, { al: 'left', out: '#000', c: '#ff4d6d', a: -.03 });  },
  bot(dt) { K.m.down = false; if (phase === 'pick' && pt > (K.TEST ? .3 : 1.8)) { const v = k => ({ violence: 13, fight: 8, loop: 7, coffee: 8, kick: 6, greet: 7, talk: 6, vest: 7, sweater: 6, mock: 6, boot: 6 })[k] || 4; const s = [0, 1, 2].sort((a, b) => v(offer[b]) - v(offer[a]))[0]; sel = s; const same = ring.findIndex(c => c.k === offer[s]); if (same >= 0) place(same); else if (ring.length < 9) place(-1); else place(ring.map((c, j) => [v(c.k) * c.L, j]).sort((a, b) => a[0] - b[0])[0][1]); } if (phase === 'day' && swaps && i > 1 && i < ring.length - 1) { const h = c => D[c.k][0] === 'hit', b = c => ['add', 'twice', 'mark'].includes(D[c.k][0]); for (let j = 0; j < ring.length; j++) { const m = (j + 1) % ring.length; if (b(ring[j]) && !h(ring[m]) && !b(ring[m])) { const w = ring.findIndex((c, z) => h(c) && !b(ring[(z - 1 + ring.length) % ring.length])); if (w >= 0) { swap(m, w); break; } } } } }
});
function card(c, j) { const hid = mon.dark && phase === 'day' && c.pop < .05 && drag !== j, st_ = mon.stare && mon.stareAt === c.id && phase !== 'pick', s = 134 * (1 + c.pop * .34 + (drag === j ? .12 : 0)); g.save(); g.translate(c.x, c.y); g.rotate(c.a + (c.pop > .1 ? Math.sin(K.rt * 30) * c.pop * .06 : 0)); if (hid) { K.box(-44, -72, 88, 144, { fill: '#000', w: 5, seed: c.id }); txt('?', 0, 4, 60); } else spr('card_' + c.k, 0, 0, s, { al: st_ ? .4 : 1 }); if (!hid && c.L > 1) { K.circ(38, -64, 19, { fill: '#ffdc4a', c: '#000', w: 3 }); txt('x' + c.L, 38, -64, 20, { c: '#000' }); } if (st_) spr('card_monster2', 0, 0, 74); g.restore(); }
function tip(k, d, x, y) { y = K.clamp(y, 90, 630); K.line([[x - 135, y - 58], [x + 138, y - 62], [x + 132, y + 62], [x - 139, y + 57]], { close: true, fill: '#fff', c: '#000', w: 5, seed: 6 }); txt(k, x, y - 34, 30, { c: '#ff2d52' }); K.wrap(d, x, y - 6, 21, 244, { c: '#000' }); }
function choose() {
  K.shade(.55); g.fillStyle = 'rgba(0,0,0,.94)'; K.line([[330, 176], [950, 168], [956, 556], [324, 562]], { close: true, fill: '#000', w: 6, seed: 3 }); txt(sel === null ? 'Add something to the day' : 'Now click the card it replaces', 640, 212, 34, { max: 580 });
  offer.forEach((k, q) => { const x = 440 + q * 200, y = 350, ov = Math.abs(K.m.x - x) < 86 && Math.abs(K.m.y - y) < 110, u = K.back(pt * 3 - q * .2), on = sel === q; if (on) K.box(x - 76, y - 116, 152, 232, { c: '#ff4d6d', w: 7 }); spr('card_' + k, x, y - (ov ? 6 : 0), 206 * u * (ov ? 1.04 : 1), { a: (q - 1) * .035 }); if (ov || on) { } K.wrap(D[k][2].replace('#', D[k][1]), x, 468, 20, 184); if (ov && K.m.ui) { K.m.ui = false; sel = q; K.snd('click', .7); } });
  if (sel !== null) { ring.forEach((c, j) => { const ov = Math.abs(K.m.x - c.x) < 48 && Math.abs(K.m.y - c.y) < 74; if (c.k === offer[sel]) txt('make stronger', c.x, c.y + 84, 20, { c: '#ffdc4a', out: '#000' }); card(c, j); if (ov) K.box(c.x - 52, c.y - 80, 104, 160, { c: '#ff4d6d', w: 6 }); if (ov && K.m.ui) { K.m.ui = false; place(j); } }); if (sel !== null && ring.length < 9 && phase === 'pick' && K.btn('add', 'make the day longer', 640, 598, 330, 60, { size: 28, on: true })) place(-1); }
}
})();

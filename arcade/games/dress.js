// Dress Rehearsal: a Madcrawl auto battler. Dress your hero from the shop, then watch them fight.
// The dungeon looks at what you are wearing and sends what beats it. You see who is coming before you buy.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const SK = +(new URLSearchParams(location.search).get('skill') ?? 1);
const IT = {   // sprite, name, what it does, cost, slot (w weapon, h hat, c coat, r relic), what it changes
  club: ['wp_club', 'Club', '2 damage. Every hit shoves their next swing back.', 3, 'w', s => { s.atk += 2; s.knock += .25; }],
  sword: ['wp_broadsword', 'Sword', '3 damage.', 5, 'w', s => { s.atk += 3; }],
  axe: ['wp_waraxe', 'War axe', '5 damage, but you swing slower.', 7, 'w', s => { s.atk += 5; s.spd *= .7; }],
  spear: ['wp_spear', 'Spear', '2 damage. You always hit first.', 5, 'w', s => { s.atk += 2; s.first = 1; }],
  mace: ['wp_mace', 'Mace', '2 damage. One hit in four stuns for a second.', 6, 'w', s => { s.atk += 2; s.stun += .25; }],
  rapier: ['wp_rapier', 'Rapier', '1 damage, twice as fast.', 6, 'w', s => { s.atk += 1; s.spd *= 2; }],
  dagger: ['wp_dagger', 'Dagger', '1 damage, fast. One hit in three is triple.', 6, 'w', s => { s.atk += 1; s.spd *= 1.5; s.crit += .33; }],
  spiked: ['wp_spiked_club', 'Spiked club', '2 damage. Cuts bleed 1 a second for 3 seconds.', 7, 'w', s => { s.atk += 2; s.bleed = 1; }],
  bucket: ['h_bucket_helmet', 'Bucket', 'Blocks the first hit of every enemy.', 3, 'h', s => { s.block = 1; }],
  horn: ['h_horn_helmet', 'Horned helm', '1 more damage.', 4, 'h', s => { s.atk += 1; }],
  wizard: ['h_wizard_cap', 'Wizard hat', 'Every third hit also zaps for 4. Zaps go through armour.', 6, 'h', s => { s.zap3 = 4; }],
  skull: ['h_skull_helmet', 'Skull mask', 'They are scared of you and swing 25% slower.', 6, 'h', s => { s.fear = .25; }],
  onion: ['h_onion_helmet', 'Onion helmet', '5 more hearts.', 4, 'h', s => { s.max += 5; }],
  great: ['h_greathelm', 'Great helm', 'Nothing takes more than 3 hearts at once.', 6, 'h', s => { s.cap = 3; }],
  plague: ['h_plague_mask', 'Plague mask', 'Magic cannot hurt you.', 5, 'h', s => { s.immune = 1; }],
  furnace: ['h_furnacehelmet', 'Furnace helm', 'What you hit burns for 1 a second, 4 seconds.', 7, 'h', s => { s.burn = 1; }],
  orb: ['h_orbhelmet', 'Orb helm', '1 armour.', 4, 'h', s => { s.arm += 1; }],
  leather: ['a_leather_armour', 'Leather', '3 more hearts.', 3, 'c', s => { s.max += 3; }],
  chain: ['a_chain_mail', 'Chain mail', '1 armour and 2 more hearts.', 5, 'c', s => { s.arm += 1; s.max += 2; }],
  plate: ['a_plate_mail', 'Plate', '2 armour. Each hit on you is 2 smaller.', 6, 'c', s => { s.arm += 2; }],
  big: ['a_big_armour', 'Big armour', '3 armour, but you are 20% slower.', 7, 'c', s => { s.arm += 3; s.spd *= .8; }],
  cloak: ['a_cloak', 'Cloak', 'One hit in four misses you.', 6, 'c', s => { s.dodge += .25; }],
  bones: ['a_skeleton_armour', 'Rib cage', 'Whatever hits you takes 1.', 5, 'c', s => { s.thorns += 1; }],
  green: ['a_hunter_cloak', 'Green cloak', 'You swing 20% faster and dodge one hit in ten.', 6, 'c', s => { s.spd *= 1.2; s.dodge += .1; }],
  scale: ['a_scale_armour', 'Scale mail', '1 armour, and whatever hits you takes 1.', 7, 'c', s => { s.arm += 1; s.thorns += 1; }],
  rbat: ['w_red_bat', 'Red bat', 'Your hits are half as big again.', 8, 'r', s => { s.mul *= 1.5; }],
  glove: ['w_boxing_glove', 'Boxing glove', 'Every hit shoves their next swing back.', 5, 'r', s => { s.knock += .3; }],
  eheart: ['w_electric_heart', 'Electric heart', 'Get hit and they get zapped for 2.', 6, 'r', s => { s.ezap += 2; }],
  fruit: ['w_forbidden_fruit', 'Forbidden fruit', 'Heal 4 every time something dies.', 6, 'r', s => { s.killheal += 4; }],
  bread: ['w_loaf_of_bread', 'Loaf of bread', '6 more hearts.', 5, 'r', s => { s.max += 6; }],
  wire: ['w_barbed_wire', 'Barbed wire', 'Whatever hits you takes 2.', 7, 'r', s => { s.thorns += 2; }],
  vitc: ['w_vitamin_c', 'Vitamin C', 'Heal 1 every 2 seconds.', 6, 'r', s => { s.regen += .5; }],
  whet: ['w_whetstone', 'Whetstone', '1 more damage.', 5, 'r', s => { s.atk += 1; }],
  gheart: ['w_golden_heart', 'Golden heart', '4 more hearts, and 1 more gold after every fight.', 6, 'r', s => { s.max += 4; s.gold += 1; }],
  feather: ['w_feather', 'Feather', 'Dodge one hit in seven.', 5, 'r', s => { s.dodge += .14; }],
  sugar: ['w_sugar_cube', 'Sugar cube', 'You swing 25% faster.', 6, 'r', s => { s.spd *= 1.25; }],
  bolt: ['w_lightning_bolt', 'Lightning bolt', 'Every 3 seconds, lightning hits them for 3.', 7, 'r', s => { s.bolt += 3; }],
  toxic: ['w_toxic_flower', 'Toxic flower', 'Every enemy starts poisoned, 1 a second.', 6, 'r', s => { s.toxic += 1; }],
  soul: ['w_soul_jar', 'Soul jar', 'Once a fight, get back up with 6 hearts.', 8, 'r', s => { s.revive = 6; }],
  medusa: ['w_medusa_eye', 'Medusa eye', 'Each enemy is stone for its first 2 seconds.', 7, 'r', s => { s.medusa = 2; }],
  glass: ['w_hour_glass', 'Hourglass', 'For the first 3 seconds of each enemy you are twice as fast.', 5, 'r', s => { s.haste = 3; }],
  tooth: ['w_purple_tooth', 'Purple tooth', 'Heal 1 every time you hit.', 8, 'r', s => { s.steal += 1; }]
};
const EN = {   // hp, damage, swings a second, cost to the dungeon, what is special, height
  rat: { hp: 6, atk: 1, spd: 1.4, c: 1, h: 90 }, bat: { hp: 5, atk: 1, spd: 1.7, c: 1.5, dodge: .3, h: 70, fly: 1 }, goblin: { hp: 8, atk: 2, spd: 1, c: 2, block: 1, h: 130 },
  skeleton: { hp: 8, atk: 2, spd: .9, c: 2.5, up: 4, h: 170 }, goblin_conjurer: { hp: 7, atk: 3, spd: .75, c: 3, magic: 1, h: 120 }, giant_snail: { hp: 14, atk: 1, spd: .5, c: 3, arm: 3, h: 120 },
  goop: { hp: 10, atk: 1, spd: 1, c: 3, split: 1, h: 100 }, boar: { hp: 12, atk: 3, spd: .7, c: 3.5, charge: 1, h: 100 }, minatour: { hp: 20, atk: 4, spd: .6, c: 6, charge: 1, h: 210 },
  ogre: { hp: 26, atk: 5, spd: .45, c: 7, h: 230 }, rat_king: { hp: 92, atk: 4, spd: .8, c: 99, eat: 1, h: 300, boss: 1 }
};
const WHY = { goblin_conjurer: s => s.arm >= 2 && !s.immune && 'Magic goes straight through your armour', giant_snail: s => s.atk <= 3 && !s.zap3 && !s.toxic && 'Its shell is thicker than your hits', bat: s => s.spd < 1.3 && 'Slow swings miss bats', ogre: s => s.max < 22 && !s.cap && 'It only needs a few hits', boar: s => !s.block && !s.first && 'It charges. Be ready for the first hit', skeleton: s => 'They get back up', goop: s => s.atk >= 4 && 'Big hits split it into more of it', minatour: s => s.arm < 2 && 'It hits hard and first' };
let opened, P, round, wins, lives, gold, offers, lineup, phase, pt, F, bt, hov, why, log, speed, sel;
function stats(build) {
  const s = { max: 12, atk: 1, spd: 1, arm: 0, dodge: 0, crit: 0, knock: 0, first: 0, stun: 0, bleed: 0, block: 0, zap3: 0, fear: 0, cap: 0, immune: 0, burn: 0, thorns: 0, mul: 1, ezap: 0, killheal: 0, regen: 0, gold: 0, bolt: 0, toxic: 0, revive: 0, medusa: 0, haste: 0, steal: 0 };
  for (const k of build) if (k) IT[k][5](s); if (build[0]) s.atk -= 1; s.dodge = Math.min(.6, s.dodge); return s;
}
const built = () => [P.w, P.h, P.c, P.w2, ...P.r];
// Three relics to begin with. More places to put things open up as the show goes on.
const OPEN = [[2, 'Belt', 'room for another relic'], [4, 'Left hand', 'carry a second weapon'], [6, 'Neck', 'room for another relic'], [8, 'Pocket', 'room for one last relic']];
const relics = () => 3 + (round >= 2) + (round >= 6) + (round >= 8), two = () => round >= 4;
function foe(k) { const e = EN[k], m = 1 + round * .1 + K.hard * .08; return Object.assign({ k, hp: Math.round(e.hp * m), max: Math.round(e.hp * m), atk: e.atk + Math.floor(round / 4), spd: e.spd, arm: e.arm || 0, dodge: e.dodge || 0, t: 0, st: 0, burn: 0, bleed: 0, pois: 0, block: e.block, up: e.up, hit: 0, lunge: 0 }, {}); }
// one fight. ev gets told what happens, for the live version
function fightStart(s, list) { return { s, me: { hp: s.max, t: s.first ? 99 : 0, lunge: 0, hit: 0, revived: 0, n: 0, blockN: 0 }, q: list.slice(), e: null, done: 0, time: 0, boltT: 3, regT: 0, ev: () => { } }; }
function nextFoe(F) { const k = F.q.shift(); if (!k) return null; const e = foe(k); e.t = 0; e.st = F.s.medusa; e.stone = F.s.medusa > 0; e.pois = F.s.toxic ? 99 : 0; e.age = 0; if (EN[k].charge) e.charge = 1; F.me.blockN = 0; F.ev('enter', e); return e; }
function step(F, dt) {
  const s = F.s, me = F.me; if (F.done) return; F.time += dt; if (!F.e) { F.e = nextFoe(F); if (!F.e) { F.done = 1; return; } }
  const e = F.e, E = EN[e.k]; e.age += dt;
  const hurtFoe = (n, kind) => { if (e.hp <= 0) return; if (kind === 'hit' && e.block && !e.blocked) { e.blocked = 1; F.ev('block', e); return; } if (kind === 'hit') n = Math.max(1, n - e.arm); e.hp -= n; e.hit = .15; F.ev('dmg', e, n, kind); if (e.hp <= 0) { if (e.up) { e.hp = e.up; e.up = 0; e.max = Math.max(e.max, e.hp); F.ev('up', e); return; } if (E.split) { F.q.unshift('rat', 'rat'); } me.hp = Math.min(s.max, me.hp + s.killheal); F.ev('die', e); F.e = null; } };
  const hurtMe = (n, magic) => { if (me.hp <= 0) return; if (magic && s.immune) { F.ev('immune'); return; } if (!magic) { if (s.block && me.blockN < 1) { me.blockN = 1; F.ev('mblock'); return; } if (Math.random() < s.dodge) { F.ev('miss'); return; } n = Math.max(1, n - s.arm); } if (s.cap) n = Math.min(s.cap, n); me.hp -= n; me.hit = .15; F.ev('hurt', me, n); if (s.thorns) hurtFoe(s.thorns, 'thorn'); if (s.ezap) { hurtFoe(s.ezap, 'zap'); F.ev('zap'); } if (me.hp <= 0) { if (s.revive && !me.revived) { me.revived = 1; me.hp = s.revive; F.ev('revive'); } else { F.done = 1; F.lost = 1; } } };
  // over time things. After 40 seconds the crowd is bored and everyone bleeds
  if (F.time > 40) { const b = (F.time - 40) * .25 * dt; e.hp -= b; me.hp -= b; if (e.hp <= 0) { e.hp = 1; hurtFoe(1, 'dot'); if (!F.e) return; } if (me.hp <= 0) { me.hp = 1; hurtMe(99, 1); return; } }
  F.regT += dt; if (s.regen && F.regT >= 1 / s.regen) { F.regT = 0; me.hp = Math.min(s.max, me.hp + 1); }
  if (s.bolt) { F.boltT -= dt; if (F.boltT <= 0) { F.boltT = 3; F.ev('bolt', e); hurtFoe(s.bolt, 'zap'); if (!F.e) return; } }
  e.tick = (e.tick || 0) + dt; if (e.tick >= 1) { e.tick = 0; let n = 0; if (e.burn > 0) { e.burn--; n++; } if (e.bleed > 0) { e.bleed--; n++; } if (e.pois > 0) n++; if (n) { hurtFoe(n, 'dot'); if (!F.e) return; } }
  // you swing
  const haste = e.age < s.haste ? 2 : 1; me.t += dt * s.spd * haste;
  if (me.t >= 1) { me.t = 0; me.n++; me.lunge = 1; let n = Math.round(s.atk * s.mul); const crit = Math.random() < s.crit; if (crit) n *= 3; if (Math.random() < e.dodge) F.ev('fmiss', e); else { hurtFoe(n, 'hit'); if (crit) F.ev('crit', e); if (s.steal) me.hp = Math.min(s.max, me.hp + s.steal); if (F.e) { if (s.burn) e.burn = 4; if (s.bleed) e.bleed = 3; if (s.knock) e.t -= s.knock; if (Math.random() < s.stun) { e.st = Math.max(e.st, 1); F.ev('stun', e); } if (s.zap3 && me.n % 3 === 0) { F.ev('zap', e); hurtFoe(s.zap3, 'zap'); } } } if (!F.e) return; }
  // they swing
  if (e.st > 0) { e.st -= dt; if (e.st <= 0) e.stone = 0; return; }
  e.t += dt * e.spd * (1 - s.fear); if (E.eat) { e.eatT = (e.eatT || 0) + dt; if (e.eatT > 5) { e.eatT = 0; e.hp = Math.min(e.max, e.hp + 4); F.ev('eat', e); } }
  if (e.t >= 1) { e.t = 0; e.lunge = 1; hurtMe(e.charge ? e.atk * 2 : e.atk, E.magic); e.charge = 0; }
}
function simulate(build, list, n) { const s = stats(build); let w = 0; for (let i = 0; i < n; i++) { const F = fightStart(s, list); for (let k = 0; k < 4000 && !F.done; k++) step(F, .05); if (!F.lost) w++; } return w / n; }
function planFight() {   // the dungeon picks what it sends by trying lineups against you
  if (round === 9) { lineup = ['rat_king']; why = 'The Rat King himself'; return; }
  const budget = 2.5 + round * 2.3 + (round > 4 ? (round - 4) * 1.6 : 0) + K.hard * 1.5, kinds = Object.keys(EN).filter(k => !EN[k].boss && EN[k].c <= budget), want = K.clamp(.45 - round * .03, .16, .6); let best = null, bd = 9;
  for (let i = 0; i < 18; i++) { const L = []; let b = budget; for (let j = 0; j < 30 && L.length < 5; j++) { const k = pick(kinds); if (EN[k].c <= b) { L.push(k); b -= EN[k].c; } } if (!L.length) continue; const w = simulate(built(), L, 10), d = Math.abs(w - want); if (d < bd) { bd = d; best = L; } }
  lineup = best || ['rat']; const s = stats(built()); why = null; for (const k of lineup) if (WHY[k] && WHY[k](s)) { why = WHY[k](s); break; } if (!why) why = 'It sent what it thinks will beat you';
}
function shop() { const rar = c => c <= 4 + round ? 1 : .15; const pool = Object.keys(IT).filter(k => !built().includes(k)), out = []; while (out.length < 4 && pool.length) { const k = pick(pool); if (R() < rar(IT[k][3])) { out.push(k); pool.splice(pool.indexOf(k), 1); } } offers = out; }
function buy(i) {
  const k = offers[i]; if (!k || phase !== 'shop') return; const q = IT[k]; if (gold < q[3]) { log = 'Not enough gold'; return; } const sl = q[4];
  if (sl === 'r') { if (P.r.length >= relics()) { log = 'Nowhere to put it. Sell a relic first'; return; } P.r.push(k); } else if (sl === 'w' && P.w && two() && !P.w2) P.w2 = k; else { const old = P[sl]; if (old) gold += Math.floor(IT[old][3] / 2); P[sl] = k; }
  gold -= q[3]; offers[i] = null; K.snd(sl === 'r' ? 'item' : 'l_zip', .8); K.ring(330, 380, 160, '#ffd23c'); K.pop(q[1], 330, 190, '#ffd23c', 34); log = q[1] + ': ' + q[2];
}
function sell(k) { if (!k || phase !== 'shop') return; gold += Math.floor(IT[k][3] / 2); if (P.w === k) P.w = null; else if (P.w2 === k) P.w2 = null; else if (P.h === k) P.h = null; else if (P.c === k) P.c = null; else P.r.splice(P.r.indexOf(k), 1); K.snd('coins', .6); log = 'Sold for ' + Math.floor(IT[k][3] / 2); }
function fight() { phase = 'fight'; pt = 0; F = fightStart(stats(built()), lineup); F.ev = ev; K.snd('drum', .8); speed = 1; }
function ev(t, e, n, kind) {
  const EX = 880, EY = 470, MX = 380, MY = 470;
  if (t === 'enter') { K.snd(pick(['l_mon1', 'l_mon2', 'l_mon5']), .6); K.pop(e.k.replace('_', ' '), EX, 240, '#fff', 30); }
  if (t === 'dmg') { K.pop('-' + n, EX + R(-30, 30), EY - EN[e.k].h * .6, kind === 'zap' ? '#ffe34a' : kind === 'dot' ? '#9dff5a' : kind === 'thorn' ? '#8fdcff' : '#fff', 26 + n * 2); if (kind === 'hit') { K.snd(pick(['hit1', 'hit2', 'hit3']), .6); K.burst(EX - 40, EY - 60, 6 + n * 2, ['#ff3a2a', '#8a0f0f'], { v: 340 }); K.shake(.08 + n * .02); K.stop(.03); } }
  if (t === 'hurt') { K.pop('-' + n, MX, MY - 170, '#ff5a4a', 30 + n * 2); K.snd('pain', .5); K.burst(MX + 30, MY - 80, 8, ['#ff3a2a', '#b81414'], { v: 300 }); K.shake(.15 + n * .03); }
  if (t === 'die') { K.snd('squash', .8); K.fx('fx_hit1', EX, EY - 60, 200, 24); K.score += Math.round(EN[e.k].hp * 5); K.stop(.08); }
  if (t === 'crit') { K.pop('triple', EX, EY - EN[e.k].h - 20, '#ffd23c', 34); K.snd('smack', .8); }
  if (t === 'zap') { K.snd('zap', .6); F.zap = .2; } if (t === 'bolt') { K.snd('thunder', .4); F.bolt = .3; }
  if (t === 'block') K.pop('helmet', EX, EY - 160, '#8fdcff', 28); if (t === 'mblock') { K.pop('bucket', MX, MY - 180, '#8fdcff', 28); K.snd('clang', .8); }
  if (t === 'miss') K.pop('missed', MX, MY - 180, '#fff', 26); if (t === 'fmiss') K.pop('dodged', EX, EY - 140, '#fff', 24);
  if (t === 'revive') { K.pop('not yet', MX, MY - 200, '#c98bff', 44); K.ring(MX, MY - 80, 200, '#c98bff'); K.snd('ghost', .9); K.slow(.3, .6); }
  if (t === 'up') { K.pop('up again', EX, EY - 180, '#fff', 30); K.snd('bones', .8); } if (t === 'stun') K.pop('stunned', EX, EY - 150, '#ffd23c', 24); if (t === 'eat') { K.pop('eats a rat', EX, EY - 300, '#ff6ad5', 30); K.snd('l_eat', .8); } if (t === 'immune') K.pop('no effect', MX, MY - 180, '#9dff5a', 26);
}
function endFight() {
  const won = !F.lost; K.snd(won ? 'yeah' : 'l_ugh', .8); const s = stats(built());
  if (won) { wins++; K.score += 200 + round * 60; } else lives--; round++;
  if (round >= 10 && won) { K.score += lives * 500; return K.over({ win: true, title: 'Standing ovation', line: 'Your hero beat the Rat King in ' + [P.h, P.c, P.w].filter(q => q).map(q => IT[q][1].toLowerCase()).join(', ') + '.' }); }
  if (lives <= 0) return K.over({ title: 'Cancelled', line: 'The show closed after ' + (wins + 3 - lives) + ' fights and ' + wins + ' wins.', tip: 'look at who is coming before you buy. Armour does nothing against magic, small hits do nothing to a shell.' });
  if (round >= 10) { round = 9; }
  const inc = 8 + (won ? 3 : 0) + Math.min(3, Math.floor(gold / 5)) + s.gold; gold += inc; log = (won ? 'Won. ' : 'Lost a heart. ') + '+' + inc + ' gold'; phase = 'shop'; pt = 0; const o = OPEN.find(q => q[0] === round); if (o && opened < round) { opened = round; log = o[1] + ': ' + o[2]; K.pop(o[1] + ' is free', 400, 560, '#ff8ad0', 44); K.snd('powerup', .8); } shop(); planFight();
}
function dress(x, y, h, o = {}) { const p = { ay: .972, f: Math.floor(K.t * 6) % 4, fx: o.fx, tint: o.tint, al: o.al }, w = o.w !== undefined ? o.w : P.w, sw = o.sw || 0; spr('b_dude', x, y, h, p); const c = o.c !== undefined ? o.c : P.c, hh = o.h !== undefined ? o.h : P.h; if (c) spr(IT[c][0], x, y, h, p); if (hh) spr(IT[hh][0], x, y, h, p); if (w) { const n = IT[w][0]; spr(n, x + h * (.13 + sw * .16), y - h * .19, h * (K.size(n, 1).w > .5 ? .34 : .46), { ay: .9, a: .35 + sw * 1.9 }); } if (P.w2 && o.w === undefined) { const n = IT[P.w2][0]; spr(n, x - h * (.15 + sw * .1), y - h * .17, h * (K.size(n, 1).w > .5 ? .34 : .46), { ay: .9, a: -.45 - sw * .9, fx: true }); } }
K.game({
  id: 'dress', tag: 'The dungeon saw what you are wearing.', name: 'Dress Rehearsal', font: 'Chunky', hot: '#ff8ad0', music: 'm_mad',
  sprites: ['b_dude', 'j_heart', 'i_gold', 'fx_hit1', 't_floor', 'logo_mad', ...Object.values(IT).map(q => q[0]), ...Object.keys(EN)],
  how: [['click', 'what you want to buy. Click what you wear to sell it'], ['next fight', 'is shown. Buy what beats it'], ['fight', 'then watch. Space speeds it up'], ['beat', 'the Rat King in fight 10. You can lose 3 times']],
  start() { P = { w: null, w2: null, h: null, c: null, r: [] }; opened = 0; round = 0; wins = 0; lives = 3; gold = 10; phase = 'shop'; pt = 0; bt = 0; log = 'Dress your hero. The rat is waiting'; shop(); planFight(); K.stats = () => ({ round: Math.min(10, round + 1), wins, lives, build: built().filter(q => q).join(' ') }); },
  update(dt) {
    pt += dt; if (phase === 'shop') {
      for (let i = 0; i < 4; i++) if (K.hit('' + (i + 1))) buy(i);
      if (K.hit('e') && gold >= 1) { gold -= 1; shop(); K.snd('swish', .5); }
      if (K.hit('act') || K.hit('ok')) fight();
    } else if (phase === 'fight') {
      speed = K.key('act') || K.BOT ? 3 : 1; for (let i = 0; i < speed; i++) step(F, dt); F.zap = Math.max(0, (F.zap || 0) - dt); F.bolt = Math.max(0, (F.bolt || 0) - dt);
      F.me.lunge = K.ease(F.me.lunge, 0, 9, dt); F.me.hit = Math.max(0, F.me.hit - dt); if (F.e) { F.e.lunge = K.ease(F.e.lunge, 0, 9, dt); F.e.hit = Math.max(0, F.e.hit - dt); }
      if (F.done) { phase = 'after'; pt = 0; }
    } else if (phase === 'after' && pt > 1.4) endFight();
  },
  draw() {
    for (let x = 0; x < W; x += 80) spr('t_floor', x + 40, 560, 81, { al: .3 }); g.fillStyle = '#000'; g.fillRect(0, 600, W, 120); K.line([[0, 522], [W, 518]], { w: 4, c: '#666' });
    txt(round === 9 ? 'the last fight' : 'fight ' + (round + 1) + ' of 10', 30, 40, 34, { al: 'left', c: '#ff8ad0', a: -.02 }); txt(wins + ' won', 30, 80, 24, { al: 'left', body: true }); for (let i = 0; i < 3; i++) spr('j_heart', 1150 + i * 40, 40, 36, { al: i < lives ? 1 : .18, fps: 5 }); spr('i_gold', 1020, 44, 44); txt(gold + '', 1060, 46, 34, { al: 'left', c: '#ffd23c' });
    if (phase === 'shop') {
      const s = stats(built()); dress(330, 520, 330, { sw: .15 + .1 * Math.sin(K.rt * 2) });
      const L = [['hearts', s.max], ['damage', Math.round(s.atk * s.mul)], ['swings/s', s.spd.toFixed(1)], ['armour', s.arm], ['dodge', Math.round(s.dodge * 100) + '%']]; L.forEach(([a, b], i) => { txt(b + '', 90, 160 + i * 52, 34, { c: '#ff8ad0', al: 'right' }); txt(a, 102, 162 + i * 52, 20, { al: 'left', body: true }); });
      const nr = relics(), slots = [['weapon', P.w], ['hat', P.h], ['coat', P.c], ...[0, 1, 2].map(i => ['relic', P.r[i]]), ['relic', P.r[3], 2], ['left hand', P.w2, 4], ['relic', P.r[4], 6], ['relic', P.r[5], 8]]; hov = null;
      slots.forEach(([sl, k], i) => { const lock = (slots[i][2] || 0) > round, x = 70 + i * 82, y = 640, ov = Math.abs(K.m.x - x) < 38 && Math.abs(K.m.y - y) < 38; K.box(x - 36, y - 36, 72, 72, { c: ov && k ? '#ff8ad0' : '#555', w: 3, seed: i }); if (k) { spr(IT[k][0], x, y, IT[k][4] === 'h' || IT[k][4] === 'c' ? 130 : 56, { f: 0, ay: IT[k][4] === 'h' ? .42 : IT[k][4] === 'c' ? .7 : .5 }); if (ov) { hov = IT[k][1] + ': ' + IT[k][2] + ' Click to sell for ' + Math.floor(IT[k][3] / 2) + '.'; if (K.m.hit) sell(k); } } else if (lock) { K.icon('lock', x, y - 8, 13, '#55555b'); txt('fight ' + (slots[i][2] + 1), x, y + 22, 16, { c: '#66666c' }); } else txt(sl, x, y, 18, { c: '#8d8d93', max: 62 }); });
      offers.forEach((k, i) => { const x = 700 + (i % 2) * 190, y = 200 + Math.floor(i / 2) * 230; if (!k) { txt('sold', x, y, 24, { c: '#444' }); return; } const q = IT[k], ov = Math.abs(K.m.x - x) < 88 && Math.abs(K.m.y - y) < 108, can = gold >= q[3]; g.save(); g.translate(x, y); g.rotate((K.hash(i + round) - .5) * .05); K.line([[-86, -104], [84, -108], [88, 104], [-84, 108]], { close: true, fill: ov ? '#24101c' : '#000', c: ov ? '#ff8ad0' : '#fff', w: 4, seed: i + round }); if (q[4] === 'h') spr(q[0], 0, -30, 180, { f: 0, ay: .46 }); else if (q[4] === 'c') spr(q[0], 0, -52, 200, { f: 0, ay: .7 }); else spr(q[0], 0, -50, 64); txt(q[1], 0, 2, 22, { max: 160 }); K.wrap(q[2], 0, 28, 14, 162, { c: '#cfcfcf' }); txt(q[3] + ' gold', 0, 90, 20, { c: can ? '#ffd23c' : '#775533' }); txt(i + 1 + '', -70, -88, 16, { c: '#888' }); g.restore(); if (ov) { hov = q[1] + ': ' + q[2]; if (K.m.hit) buy(i); } });
      // who is coming
      txt('Next up', 1130, 118, 30, { c: '#ff8ad0' }); lineup.forEach((k, i) => { const y = 190 + i * 86, e = foe(k); spr(k, 1090, y + 40, Math.min(84, EN[k].h * .62), { ay: 1, fps: 6, t: K.t + i }); txt(e.hp + ' hp', 1150, y - 8, 25, { al: 'left' }); txt('hits ' + e.atk, 1150, y + 20, 22, { al: 'left', c: '#ff8ad0' }); }); K.wrap(why, 1186, 612, 17, 170, { c: '#ffb0d8' });
      if (K.btn('reroll', 'new stock 1g', 795, 588, 220, 50, { size: 24 }) || false) { if (gold >= 1) { gold--; shop(); } }
      if (K.btn('fight', 'fight', 1000, 650, 180, 70, { on: 1, size: 40 })) fight();
      txt(hov || log || '', 640, 704, 20, { body: true, max: 1240, c: '#fff', out: '#000' });
    } else {
      const e = F.e, MX = 380, MY = 522; dress(MX + (F.me.lunge * 60), MY, 400, { sw: F.me.lunge, tint: F.me.hit > .08 ? '#ff5a4a' : null });
      const s = F.s, hw = 260; K.box(MX - hw / 2, 120, hw, 22, { c: '#fff', w: 3, fill: '#000', still: true }); g.fillStyle = '#ff4a5a'; g.fillRect(MX - hw / 2 + 3, 123, (hw - 6) * Math.max(0, F.me.hp) / s.max, 16); txt(Math.max(0, F.me.hp) + ' / ' + s.max, MX, 160, 20, { body: true });
      if (e) { const E = EN[e.k], X = 880 - e.lunge * 70; spr(e.k, X, MY - (E.fly ? 120 + 14 * Math.sin(K.rt * 8) : 0), E.h * (E.boss ? 1.3 : 1.35), { ay: 1, fx: true, fps: e.st > 0 ? 0 : 7, tint: e.hit > .08 ? '#fff' : e.stone ? '#9a9a9a' : null }); K.box(880 - hw / 2, 120, hw, 22, { c: '#fff', w: 3, fill: '#000', still: true }); g.fillStyle = '#ff4a3a'; g.fillRect(880 - hw / 2 + 3, 123, (hw - 6) * Math.max(0, e.hp) / e.max, 16); txt(e.k.replace('_', ' ') + '  ' + Math.max(0, e.hp), 880, 160, 20, { body: true }); const st = [e.burn > 0 && 'burning', e.bleed > 0 && 'bleeding', e.pois > 0 && 'poisoned', e.stone && 'stone'].filter(q => q).join(', '); if (st) txt(st, 880, 188, 17, { body: true, c: '#9dff5a' }); if (F.zap > 0) K.line([[MX + 40, MY - 200], [700, MY - 300], [X, MY - 100]], { c: '#ffe34a', w: 6 }); if (F.bolt > 0) K.line([[X + 20, 0], [X - 30, 200], [X + 10, 300], [X, MY - 60]], { c: '#ffe34a', w: 9 }); }
      if (F.q.length) txt('then', 1010, 236, 18, { body: true, c: '#888', al: 'right' }); F.q.forEach((k, i) => spr(k, 1050 + i * 56, 250, 46, { ay: 1, f: 0, al: .75 }));
      if (phase === 'after') txt(F.lost ? 'knocked out' : 'clear', 640, 330, 90, { c: F.lost ? '#ff5a4a' : '#ff8ad0', out: '#000', a: -.04, s: K.back(pt * 3) });
      if (phase === 'fight') txt('hold space to go faster', 640, 690, 20, { body: true, c: '#888' });
    }
    K.drawFx();
  },
  title(t) { for (let x = 0; x < W; x += 80) spr('t_floor', x + 40, 600, 81, { al: .3 }); P = P || { w: 'sword', h: 'great', c: 'plate', r: [] }; const ks = Object.keys(IT).filter(k => IT[k][4] !== 'r'), f = Math.floor(t * 1.2); dress(900, 640, 460, { w: ks.filter(k => IT[k][4] === 'w')[f % 8], h: ks.filter(k => IT[k][4] === 'h')[f % 9], c: ks.filter(k => IT[k][4] === 'c')[f % 9], sw: .2 }); txt('Dress', 80, 150, 130, { al: 'left', out: '#000', a: -.04 }); txt('Rehearsal', 100, 262, 110, { al: 'left', c: '#ff8ad0', out: '#000', a: -.04 }); },
  // demo shopper: tries each thing in the shop against the fight it can see
  bot(dt) {
    if (phase !== 'shop' || pt < (K.TEST ? .3 : 1.2)) return; bt -= dt; if (bt > 0) return; bt = K.TEST ? .1 : .6;
    if (SK < 1 && R() > SK) { const i = RI(0, 3); if (offers[i] && gold >= IT[offers[i]][3]) return buy(i); return fight(); }
    const base = simulate(built(), lineup, 20); let bi = -1, bs = base + .04;
    offers.forEach((k, i) => { if (!k || gold < IT[k][3]) return; const sl = IT[k][4]; if (sl === 'r' && P.r.length >= relics()) return; const b = { ...P, r: P.r.slice() }; if (sl === 'r') b.r.push(k); else if (sl === 'w' && b.w && two() && !b.w2) b.w2 = k; else b[sl] = k; const w = simulate([b.w, b.h, b.c, b.w2, ...b.r], lineup, 20) + (IT[k][3] > 6 ? .02 : 0); if (w > bs) { bs = w; bi = i; } });
    if (bi >= 0) return buy(bi);
    if (P.r.length >= relics() && offers.some(k => k && IT[k][4] === 'r' && gold >= IT[k][3])) { let worst = null, wv = 9; for (const r of P.r) { const b = P.r.filter(q => q !== r), v = simulate([P.w, P.h, P.c, P.w2, ...b], lineup, 10); if (v > wv - 1 && v < wv) { wv = v; worst = r; } } if (worst && base < .6) return sell(worst); }
    if (gold >= 4 && base < .7 && !this.rr) { this.rr = 1; gold--; return shop(); }
    this.rr = 0; fight();
  }
});
})();

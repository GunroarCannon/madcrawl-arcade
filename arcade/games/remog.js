// Rem Psycho as it is. The rules, the cards, the Individual's numbers and the five bosses of REM Sleep are read from
// the original LÖVE game (dreamer/level.lua, creature.lua, data/moves.lua, moves2.lua, players.lua, bosses.lua, levels.lua)
// and drawn again so it runs here and in the Godot app. No music from the original comes with it.
(() => {
const { W, H, g, R, RI, pick, spr, txt } = K;
const BOSSQ = k => ['hook', 'yolo', 'mecha', 'moonman', 'fishsticks'].includes(k) ? k : 'hook';
const Q = new URLSearchParams(location.search), SK = +(Q.get('skill') ?? 1), FIRST = BOSSQ(Q.get('boss'));   // &boss=mecha starts there, for trying one fight
const TW = 92, GX = 112, GY = 214, NX = 8, NY = 4;
const tx = c => GX + (c - .5) * TW, ty = r => GY + (r - .5) * TW;
const iq = u => u * u, oq = u => 1 - (1 - u) * (1 - u), cl = K.clamp;
const wpick = o => { let s = 0; for (const k in o) s += o[k]; let r = R(s); for (const k in o) if ((r -= o[k]) < 0) return k; return Object.keys(o)[0]; };
const DRAWN = ['rog_tile', 'rog_warn', 'rog_dreamer', 'rog_hook', 'rog_hook_face', 'rog_hook_confident', 'rog_hook_dead', 'rog_yolo_hand', 'rog_yolo_eye', 'rog_yolo_black', 'rog_moon', 'rog_moon_blow', 'rog_moon_laugh', 'rog_moon_obsessed', 'rog_moon_smile', 'rog_mecha', 'rog_mecha_face', 'rog_mecha_pain', 'rog_mecha_soul', 'rog_book', 'rog_fish', 'rog_missile', 'rog_hand', 'rog_explosion', 'rog_kb2', 'rog_kb5000', 'rog_destructo', 'rog_fisharrow', 'rog_cannon', 'rog_cloud1', 'rog_cloud2', 'rog_heart', 'rog_profile', 'rog_bomb', 'rog_flame', 'rog_strength', 'rog_bug'];

// ---------- the cards, from data/moves.lua and data/moves2.lua ----------
// n name, r reload, a attack (or a function), line hits along the row, ee an enemy effect (so a plain attack also lands),
// i the card's own words (%s is the damage it would do now), f its flavour text, c colour of its name when played
const FINAL = [15, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 3, 3, 2, 2, 1, 1, 1, 1, 1, .5];
const C = {
  nightnight: { n: 'Nighty Night', r: 5, a: 10, line: 1, i: "Attacks %s, become 'sleepy'", f: "Though technically 'sleepy' should be a good thing... But whatevs.", c: '#7fd8ff' },
  bedbugs: { n: 'Bed Bugs', r: 2, a: 4, line: 1, f: "Don't let the bed bugs kite... Yes kite... seriously", c: '#7fd8ff' },
  rem: { n: 'REM', r: 1.5, a: 1, ee: 1, i: 'Attacks %s and gives a litle speed and defense', f: 'Will make your eyes move faster', c: '#ff3b3b' },
  lucidity: { n: 'Lucidity', r: 5.8, a: 10, ee: 1, i: 'Attacks %s, damages you', f: 'You feel a little bit more in control', c: '#ff8ad8' },
  dreamcatcher: { n: 'Dreamcatcher', r: 80, i: 'Really long reload time, longer speed up', f: 'Less jank dream buffer, Less lagging', c: '#c98a4a' },
  wet: { n: 'Wet', r: 1, line: 1, i: 'Attack %s, cause puddles (increase speed)', f: 'Puddles increase your speed but reduce your defense.', c: '#4ff0ff' },
  hypnos: { n: 'Hypnos', r: 1, a: 2, i: 'Everyone slows down and attack %s', f: 'Gaze into the face of nightmare, making it hesitant to approach... Well, atleast that\'s the plan', c: '#ff8ad8' },
  sleeptight: { n: 'sleep tight', r: 1, i: 'Attack %s, slows you down', f: 'Sleeeeepy', c: '#5a8aff' },
  wideawake: { n: 'Wide Awake', r: 2.5, i: 'Bring health to 2, strengh up', f: 'On the verge of not going back to sleep... Is this a daydream now?', c: '#4ff0ff' },
  bomb: { n: 'Bomb', r: 5, a: 7, i: 'Attacks %s.', f: '...and then it went *boom**boom*.', c: '#ff9f3a' },
  random: { n: 'Random Thot', r: 1.2, i: 'Does a random attack', f: 'Randomness and loitering come hand-in-hand' },
  paint: { n: 'Paint Pain Paintings', r: 2.2, i: 'More tile Effects+random move', f: 'Paint the tiles....shrew?' },
  whitewash: { n: 'Whitewash', r: 5.2, a: 10, ee: 1, f: 'A complete win' },
  doubleattack: { n: 'Double attack', r: 2.2, i: 'Playe next move twice', f: 'Double trouble baby' },
  chaos: { n: 'Chaos Cry', r: 5, i: 'Does random attack[s]', f: 'Everyone dreams of chaos and pink unicorns' },
  fear: { n: 'Fright', r: 2, i: "Reduces everyone's defense for sometime", f: "You're terrified but you're not sure why", c: '#b48cff' },
  pillow: { n: 'Pillow Thoughts', r: .7, a: 2, line: 1, i: 'attack %s and heal .5', f: 'Fresh pills (lows?)' },
  sleeping_dog: { n: 'Sleeping Dog', r: 2, a: 1, ee: 1, i: 'Increase speed and attack %s', f: 'Let sleeping dogs fly', c: '#ff3b3b' },
  cannon: { n: 'Cannon', r: .5, a: 1, f: 'Definitely not a filler move' },
  idler: { n: 'Idler', r: 1, a: 0, i: 'Move slower but xtra exp (tmp)', f: 'An exp bonus for being lazy for a while! ... How does that work?' },
  photoday: { n: 'Photo Day', r: 2, a: 0, i: 'Take a picture!', f: "Say Cheesen't!!" },
  hotpotato: { n: 'Hot potato', r: 3, a: () => P.burning > 0 || (B && B.burning > 0) ? 8 : 4, shown: 4, line: 1, i: 'Attacks %s, attacks doubles if you or enemy burnt', f: 'Can you handle the heat?', c: '#ff7a1a' },
  firepunch: { n: 'Fire Punch', r: 2, a: 1, line: 1, i: 'Attacks %s, burn foe', f: 'Become the Fire Punch!', c: '#ff7a1a' },
  finalfantasy: { n: 'Final Fantasy', r: 5, a: () => FINAL[Math.floor(P.st.health) - 1] ?? .4, line: 1, i: 'The closer to losing, the better. (%s att)', f: 'You can do this, Zloud! Go save Celda!!' },
  meditate: { n: 'Meditate', r: 50, a: 0, i: 'Heal 7. Really long reload time.', f: 'Focus. Eyes Closed. Sleep.', c: '#4ff0ff' }
};
// The Individual, from data/players.lua
const POOL = {
  common: ['random', 'sleeptight', 'sleeping_dog', 'cannon', 'hotpotato', 'wet', 'idler', 'pillow', 'bomb', 'fear', 'bedbugs'],
  uncommon: ['hypnos', 'rem', 'meditate', 'finalfantasy', 'wideawake', 'nightnight', 'dreamcatcher', 'lucidity'],
  rare: ['whitewash', 'doubleattack', 'chaos', 'paint', 'photoday', 'firepunch']
};
const NEED = { 2: 30, 3: 50, 4: 40, 5: 50, 6: 60, 7: 70, 8: 150, 9: 200 };
const LEVELS = {
  2: { strength: [10, 1], health: [30, 5], common: 60, uncommon: 4 }, 3: { strength: [20, 1], health: [5, 5], common: 50, uncommon: 7, speed: [10, .5] },
  4: { strength: [5, 1], speed: [30, .1], common: 30, uncommon: 35 }, 5: { common: 70, uncommon: 25, rare: 5 }, 6: { agility: [50, 2], defense: [40, 1], common: 25, uncommon: 25, rare: 5 },
  7: { health: [70, 2], common: 10, uncommon: 40, rare: 10 }, 8: { speed: [40, .5], health: [30, 4], common: 30, rare: 36, uncommon: 20 }, 9: { health: [30, 3], strength: [40, 1], rare: 20 }
};
const STATN = { strength: 'attack', agility: 'accuracy', health: 'health', speed: 'speed', defense: 'defense' };
// After losing, the game has a few words for you (lostHelp in data.lua)
const TIPS = ['Spamming attacks carelessly can cause more harm than good', 'Try looking at your attacks list, and read what the attacks do', 'Dodging becomes very important', 'Beware of buffs. Some attacks give with one hand... And take with the other',
  'Puddles give speed and remove burns quicker', 'Burn reduces hp if you attack but increases strength', 'Always get a good photo on photo day', "Don't give up!"];

// ---------- the bosses of REM Sleep, from data/bosses.lua and data/levels.lua ----------
// st: strength, health, speed, agility, defense. div: its wait between attacks shrinks with speed (only YOLO and the fish do)
const BOSS = {
  hook: { n: 'Sir. Hooker', st: [0, 40, 1, 1, -2], div: 0, c: '#fff' }, yolo: { n: 'YOLO', st: [1.5, 55, .5, 3, -1], div: 1, c: '#ffd23c' },
  mecha: { n: '5kb/s', st: [1, 55, 1.5, 2, 1], div: 0, c: '#ff5a4a' }, moonman: { n: 'The Moonman', st: [2, 45, .5, 1, 2], div: 0, c: '#fff' },
  fishsticks: { n: '%??!%7???', st: [1, 65, .3, 0, 2], div: 1, c: '#ff3b3b' }
};
const NEXT = { hook: ['yolo', 'yolo', 'mecha'], yolo: ['moonman'], mecha: ['moonman'], moonman: ['fishsticks'] };
const BX = 868, BY = 176, BH = 430, BS = BH / 600;   // the boss drawings are 600 across in the original

let P, B, tiles, T, shots, fall, deck, free, rows, bars, sel, view, viewSel, msgs, clouds, bg, dark, flash, bossN, beat, photos, steps, freeze, over, popT, lvWait, hits, got, dmgIn, dmgOut, bt, lastPad;
const tile = (c, r) => c >= 1 && r >= 1 && c <= NX && r <= NY ? tiles[(r - 1) * NX + c - 1] : null;

// ---------- a little clock, like the timers the original hangs everything on ----------
const after = (t, f, tag = '') => { const o = { t, f, tag }; T.push(o); return o; };
const every = (t, f, tag = '') => { const o = { t, f: () => { f(); if (!o.dead) { o.t = t; T.push(o); } }, tag }; T.push(o); return o; };
const cancel = o => { if (o) o.dead = 1; };
function clock(dt) { const now = T; T = []; for (const o of now) { if (o.dead) continue; o.t -= dt; if (o.t <= 0) o.f(); else T.push(o); } }
const cry = (s, c = '#fff', x = P.x, y = P.y - 120, size = 30) => K.pop(s, x, y, c, size);
const sp = o => o.st.speed * (o.hyp || 1), spd = o => Math.max(.25, sp(o));

// ---------- stats that come and go ----------
function add(o, k, v, t, tag) { o.st[k] += v; if (k === 'health' && o === P) { P.max += v; } if (t) after(t, () => { o.st[k] -= v; if (k === 'health' && o === P) P.max -= v; }, tag || (o === P ? 'p' : 'b')); }
function heal(o, n) { o.st.health = Math.min(o === P ? P.max : o.max, o.st.health + n); after(1, () => cry((n >= 0 ? '+' : '') + +n.toFixed(1) + ' HP', '#7bdc6a', o === P ? P.x : 900, o === P ? P.y - 110 : 300, 26), o === P ? 'p' : 'b'); }
function burn(o, t) { o.st.strength += 1; o.burning += 1; o.burnT += t; }
function checkBurn(o) { if (o.burning > 0) hurt(o, o.burning, B && !B.dead ? B : null, { noMiss: 1, buff: 'burning' }); }
function fear(o, amt, t) { o.st.defense -= amt; o.fear++; after(t, () => { o.fear--; o.st.defense += amt; if (o === P) fade(.5, '#fff'); }, o === P ? 'p' : 'b'); if (o === P) fade(.5, '#000'); }
const fade = (a, c) => { flash = { t: 0, d: .5, c, a }; };

// Attack minus half the target's defence rounded down, plus the attacker's strength, never under .5 (creature.lua, takeDamage)
function hurt(o, val, from, q = {}) {
  if (over || freeze) return false;
  if (o === P) { if (P.inv || P.attacked > 0) return false; }
  else if (!B || B.dead) return false;
  const fs = from && from.st ? from.st.strength : 0;
  if (o === B && !q.noMiss && from === P && RI(1, 10) <= B.st.agility - P.st.agility) { cry('Miss', '#fff', 1000, 280, 34); K.snd('swish', .8); return false; }
  val = Math.max(val - Math.floor(o.st.defense / 2) + fs, .5); val = Math.round(val * 100) / 100;
  if (from === P) addExp(1);
  if (o === P && P.revenging > 0 && from !== P && !q.vg) { if (B && !B.dead) hurt(B, val * Math.min(1, P.revenging / 100), P, { noMiss: 1, vg: 1 }); cry('Revenge...', '#ff3b3b', P.x, P.y - 100); return false; }
  o.st.health = Math.max(0, o.st.health - val);
  if (o === P) {
    dmgIn += val; P.attacked = .3; P.hurtT = .3; K.shake(.35); K.snd(pick(['hit1', 'hit2', 'hit3', 'hit4']), .8); K.burst(P.x, P.y - 40, 14, ['#ff3b2a', '#a01010'], { v: 300 });
    K.pop('-' + val, P.x, P.y - 90, q.buff ? '#ff9f3a' : '#ff5a4a', 34);
    if (P.st.health <= 0) lose();
  } else {
    dmgOut += val; B.hurtT = .25; K.shake(.12); K.snd(pick(['hit1', 'hit2', 'hit3']), .6); K.pop('-' + val, 1000 + R(-60, 60), 280 + R(-40, 40), q.buff ? '#ff9f3a' : '#ff5a4a', 48);
    if (B.st.health <= 0) killBoss();
  }
  return true;
}

// ---------- the board ----------
function stepOn(t) {
  for (const e of t.fx.slice()) {
    if (e.k === 'block') continue; t.fx.splice(t.fx.indexOf(e), 1); K.burst(t.x, t.y, 8, e.col || '#fff', { v: 200 });
    const k = e.k === 'random' ? pick(['zap', 'rem', 'sleep']) : e.k;
    if (k === 'zap') { P.canMove = false; P.zapT = .3; bolt(t.x, -40, P.x, P.y - 40, '#ff3b3b'); after(.3, () => { P.canMove = true; hurt(P, 1, null); }, 'p'); }
    else if (k === 'antizap') { if (B && !B.dead) { bolt(t.x, t.y, 1000, 300, '#ffe23c'); after(.3, () => hurt(B, 1, null, { noMiss: 1 }), 'b'); } }
    else if (k === 'wet') { add(P, 'speed', 1, 2); add(P, 'defense', 1, 2); P.wet = 2; if (P.burnT > 0) P.burnT = Math.max(0, P.burnT - 1); K.snd('wet', .7); }
    else if (k === 'rem') { if (e.lime) heal(P, 2); else { add(P, 'strength', 1, 2); cry('Attack+', '#ff3b3b'); } }
    else if (k === 'burn') burn(P, 3.5);
    else if (k === 'revenge') { P.revenging += 25; P.revT += 3; }
    else if (k === 'sleep') sleepy(2);
  }
}
const FXCOL = { zap: '#ff3b3b', antizap: '#ffe23c', block: '#fff', wet: '#4ff0ff', rem: '#fff', burn: '#ff9f3a', revenge: '#c81838', sleep: '#888', random: '#b48cff' };
function addFx(t, k, time) { const e = { k, t: time, T: time, col: FXCOL[k] }; if (k === 'rem' && R() > .6) { e.lime = 1; e.col = '#7bdc6a'; } t.fx.push(e); }
const randTile = () => pick(tiles.filter(t => !(t.c === P.c && t.r === P.r)));
function sleepy(n) { dark.push({ t: 0, n }); }
function bolt(x1, y1, x2, y2, c) { shots.push({ k: 'bolt', x1, y1, x2, y2, c, t: .3 }); K.snd('zap', .6); }
function danger(t, d = 1) { if (t) t.danger = Math.max(0, t.danger + d); }
function hitTile(t, val, from) { if (t && P.c === t.c && P.r === t.r) hurt(P, val, from); if (t) t.bump = .25; }

function hop(dc, dr) {
  if (P.moving || !P.canMove || over || freeze || !P.st.health) return false;
  const t = tile(P.c + dc, P.r + dr); if (!t || (!dc && !dr)) return false;
  if (t.fx.some(e => e.k === 'block')) { K.shake(.1); return false; }
  const s = spd(P); P.moving = true; steps++;
  P.hop = { t: 0, s, fx: P.x, fy: P.y, tx: t.x, ty: t.y, ang: (dc ? dc : -.3) * .6 };
  after(.3 / s, () => { P.c = t.c; P.r = t.r; t.bump = .2; stepOn(t); }, 'p');
  return true;
}
function moving(dt) {
  const h = P.hop; if (!h) return; h.t += dt; const a = .4 / h.s, b = .5 / h.s;
  const u = Math.min(1, h.t / a); P.x = K.lerp(h.fx, h.tx, iq(u)); P.y = K.lerp(h.fy, h.ty, iq(u)); P.ang = h.t < a ? h.ang * iq(u) : h.ang * (1 - oq(Math.min(1, (h.t - a) / (b - a))));
  if (h.t >= b) { P.hop = null; P.moving = false; P.ang = 0; addExp(1); K.score += 20; K.snd('boing', .35, 1.5); }
}

// ---------- experience and levels ----------
function addExp(n) {
  if (P.lvl >= 9) return; P.exp += n;
  if (P.exp >= P.need) { P.exp = 0; levelUp(); }
}
function levelUp() {
  P.lvl++; P.need = NEED[P.lvl + 1] || 1e9; heal(P, 4); K.snd('powerup', .8); cry('Level Up', '#ffd23c', P.x, P.y - 150, 40); fade(.5, '#ffd23c'); lvWait.push(P.lvl);
}
function offerLevel(lv) {
  const l = LEVELS[lv], copy = {}; for (const k in l) copy[k] = Array.isArray(l[k]) ? l[k][0] : l[k];
  const list = {}, seen = {};
  for (let i = 0; i < 3 && Object.keys(copy).length; i++) {
    const up = wpick(copy);
    if (Array.isArray(l[up])) {
      const v = l[up][1], nm = STATN[up]; delete copy[up];
      list['st_' + up + i] = { n: nm[0].toUpperCase() + nm.slice(1) + ' +' + v, d: 'Increase ' + nm + ' by ' + v, s: 'rog_up_' + (nm === 'attack' ? 'attack' : nm), max: 99, stat: up, v, now() { P.st[up] += v; if (up === 'health') P.max += v; cry(nm + ' up', '#ffd23c'); } };
    } else {
      let k = pick(POOL[up]); for (let n = 50; seen[k] && n > 0; n--) k = pick(POOL[up]); seen[k] = 1;
      list['cd_' + k] = { n: C[k].n, d: describe(k), s: 'rog_c_' + k, max: 99, card: k, rar: up, now() { addMove(k); after(.2, () => cry('New Attack ' + C[k].n, C[k].c || '#fff'), 'p'); } };
    }
  }
  Object.assign(ALL, list); const keep = K.def.up; K.def.up = list; K.offer('Choose a Psyche', null, 'ignore it'); K.def.up = keep;
}
const ALL = {};   // everything ever offered, so the pause screen can show what you took

// ---------- your hand: two rows of three cards, drawn from your deck ----------
function addMove(k) { deck.push(k); free.push(k); }
function takeNew() { if (!free.length) return null; const i = RI(0, free.length - 1), k = free[i]; free.splice(i, 1); return k; }
function fixMoves() { rows = [[takeNew(), takeNew(), takeNew()], [takeNew(), takeNew(), takeNew()]]; }
function queue(row, v) {   // the used card goes back, the rest shift left and a new one fills the gap (Level:moveAttackQue)
  const q = rows[row], nt = takeNew(); if (q[v]) free.push(q[v]);
  while (true) { q[v] = q[v + 1]; if (!q[v]) { q[v] = nt; break; } v++; }
  q.length = 3;
}
function removeMove(k) { const i = deck.indexOf(k); if (i >= 0) deck.splice(i, 1); free = deck.slice(); fixMoves(); }
function attackOf(k) { const m = C[k]; return m.shown ?? (typeof m.a === 'function' ? m.a() : m.a || 0); }
function describe(k, full) {
  const m = C[k], foe = B && !B.dead ? B : P, att = Math.max(.5, attackOf(k) - Math.floor(foe.st.defense / 2) + P.st.strength);
  let s = m.i ? m.i.replace('%s', +att.toFixed(2)) : m.a ? 'Attacks ' + +att.toFixed(2) + (m.r >= 3.5 ? ', long reload time' : m.r <= .7 ? ', short reload time' : '') : m.f;
  if (full) s = m.n + '\n' + s + '\n' + m.f; return s;
}
function press(row, slot) {   // press a card once to read it, again to use it
  if (over || freeze || view || K.state !== 'play') return;
  const k = rows[row][slot]; if (!k || P.st.health <= 0) { K.snd('no', .5); return; }
  if (bars[row].p < 99) { K.snd('no', .5); after(.4, () => cry('Cooling down!', '#fff'), 'p'); K.shake(.08); return; }
  if (!sel || sel.row !== row || sel.slot !== slot) { sel = { row, slot }; K.snd('click', .5); return; }
  sel = null; const n = P.dbl ? 2 : 1; P.dbl = false; bars[row] = { p: 0, t: 0, d: 1e9 };
  for (let x = 1; x <= n; x++) after(1.3 * x - 1, () => play(k, x !== 1, row), 'p');
  queue(row, slot); got[k] = (got[k] || 0) + 1;
}

// what each card does (Creature:doMove and each card's func)
function play(k, noSet, row) {
  if (over || !P.st.health) return; const m = C[k], foe = B && !B.dead ? B : null, att = typeof m.a === 'function' ? m.a() : m.a ?? 1;
  checkBurn(P); if (over) return;
  K.snd(k === 'bomb' ? 'swish2' : k === 'sleeping_dog' ? 'l_dog1' : 'swish', .6); cry(m.n, m.c || '#fff', P.x, P.y - 130, 30);
  if (foe && (m.line || (m.a > 0 && m.ee))) { beam(m.c || '#fff'); after(.1 * (NX - P.c + 1), () => hurt(foe, att, P), 'p'); }
  const fx = FX[k]; if (fx) fx(foe, noSet);
  if (!noSet) bars[row] = { p: 0, t: 0, d: m.r / Math.max(.2, sp(P)) };
}
function beam(c) { shots.push({ k: 'beam', y: P.y - 20, x: P.x, c, t: .35 }); }
const others = () => { const o = deck.filter(k => k !== 'random'); return o.length ? pick(o) : null; };
function randomMove(d = .5) { const k = others(); if (!k) return; cry(C[k].n, '#fff', P.x, P.y - 160, 24); after(d, () => play(k, true), 'p'); }
function tileStorm(time, good, bad, gt = 4, bt = 3, p = .9) { const e = every(.5, () => { if (R() < p) { const t = randTile(); if (R() > .5) addFx(t, pick(good), gt); else addFx(t, pick(bad), bt); } }, 'p'); after(time, () => cancel(e), 'p'); }
const FX = {
  nightnight() { sleepy(3); },
  rem() { add(P, 'speed', 1, 5); add(P, 'defense', 1, 5); P.red = 5; cry('Faster... ', '#ff3b3b', P.x, P.y - 100); },
  lucidity() { K.shake(.2); hurt(P, 1, P); K.snd('l_deep_growl', .5); },
  dreamcatcher() { add(P, 'speed', 5, 22); bg.party = 22; K.shake(.2); },
  wet() { for (let x = 1; x <= 3; x++) after(.5 + x / 10, () => { const t = randTile(); addFx(t, 'wet', RI(2, 3)); K.burst(t.x, t.y, 8, '#4ff0ff', { v: 160 }); }, 'p'); },
  hypnos(foe) { if (!foe) return; foe.hyp /= 5; P.hyp /= 3; bg.grey = 5; fade(.4, '#000'); after(5, () => { if (foe === B) foe.hyp *= 5; P.hyp *= 3; }, 'p'); },   // the original divides the speeds and later puts the old ones back, which could undo other buffs for good; this divides without touching them
  sleeptight() { add(P, 'speed', -.5, 3); P.blue = 3; },
  wideawake() { add(P, 'strength', 1, 5); const was = P.st.health - 3; P.st.health = 3; P.clip.push({ t: 5, v: was }); after(.5, () => K.shake(.2), 'p'); },
  bomb(foe) { if (!foe) return; const d = 1 / spd(P); shots.push({ k: 'lob', x: P.x, y: P.y - 40, px: P.x, py: P.y - 40, t: 0, d }); after(d, () => { K.boom(1000, 330, 90); fade(.1, '#ff3b3b'); hurt(foe, 7 + P.st.strength, P); }, 'p'); },
  random() { randomMove(); },
  paint() { randomMove(); tileStorm(7, ['block', 'rem', 'wet', 'rem', 'random', 'antizap', 'revenge'], ['block', 'sleep', 'wet', 'zap', 'revenge', 'burn']); P.party = 7; },
  doubleattack() { P.dbl = true; K.shake(.15); },
  chaos() { for (let x = 1, n = RI(3, 6); x <= n; x++) after(.5 * x + .5, () => randomMove(), 'p'); },
  fear(foe) { fear(P, 5, 5); if (foe) fear(foe, 5, 5); },
  pillow() { heal(P, .5); },
  sleeping_dog() { add(P, 'speed', 1, 5); cry('Woof... ', '#ff3b3b', P.x, P.y - 100); },
  cannon(foe) { shots.push({ k: 'ball', x: P.x, y: P.y - 30, t: -.55, x0: P.x, foe, done: 0 }); },
  idler() { add(P, 'speed', -.7, 5); after(5, () => { cry('Exp Lazy Bonus', '#ffd23c'); addExp(10); }, 'p'); },
  photoday(foe, noSet) { fade(.3, '#bbb'); K.snd('click', 1); if (!foe) { cry('Photo failed!'); return; } if (!photos.includes(foe.d.n) && !noSet) { photos.push(foe.d.n); cry('Photo of ' + foe.d.n, '#fff', P.x, P.y - 160); removeMove('photoday'); } },
  firepunch(foe) { if (foe) after(1, () => { if (foe === B && !B.dead) burn(B, 5); }, 'p'); },
  finalfantasy() { after(.3, () => cry(pick(['We can do this!', 'We will win!', 'I will not be defeated!', 'Slayer of Dragons', 'My ultimate move!', 'Raaaaahhhh!']), '#fff', P.x, P.y - 170, 26), 'p'); },
  meditate() { heal(P, 7); }
};

// ---------- the boss ----------
function loadBoss(k) {
  if (B) heal(P, 5);
  bossN++; const d = BOSS[k], [strength, health, speed, agility, defense] = d.st;
  B = { k, d, st: { strength, health, speed, agility, defense }, hyp: 1, max: health, at: 2, attackTime: 2 / 2 + 1, attacking: false, t: 0, enter: 0, dead: 0, ang: 0, va: 35 / .5, burning: 0, burnT: 0, fear: 0, revenging: 0, face: null, hurtT: 0, sink: 0 };
  for (const t of tiles) t.danger = 0; T = T.filter(o => o.tag !== 'b'); shots = shots.filter(s => s.k === 'ball' || s.k === 'lob' || s.k === 'beam' || s.k === 'bolt');
  P.canMove = false; after(.7, () => { P.canMove = true; }, 'b'); P.inv = 0;
  msgs.push({ s: 'VS ' + d.n, c: d.c, t: 0 }); K.snd('thunder', .7); K.shake(.3);
}
function killBoss() {
  const b = B; b.dead = 1; P.inv = 1; beat.push(b.d.n); K.snd('bigboom', .8); K.shake(.6); K.stop(.08);
  for (const t of tiles) t.danger = 0; T = T.filter(o => o.tag !== 'b'); shots = shots.filter(s => s.boss !== b);
  const boom = every(.35, () => K.boom(BX + R(60, 380), BY + R(40, 380), R(50, 90)), 'b2'); fall = { t: 0, d: 6 };
  after(6, () => {
    cancel(boom); if (b.k === 'fishsticks') return win();
    loadBoss(pick(NEXT[b.k]));
  }, 'b2');
}
const face = () => { const f = { hook: [149, 121], yolo: [140, 400], moonman: [140, 205], fishsticks: [140, 75], mecha: [110, 330] }[B.k]; return [BX + f[0] * BS, BY + f[1] * BS]; };

// boss attacks (bosses.attacks in bosses.lua)
function missile(src, o = {}) {   // a drop aimed at where you stand, or a sweep along a row (x) or down a column (y)
  const [x, y] = face(), t = o.tile || tile(P.c, P.r), s = Math.max(.1, o.sp ? o.sp * B.hyp : sp(B));
  shots.push({ k: o.k === 'y' ? 'col' : o.k ? 'row' : 'drop', src, x, y, x0: x, y0: y, tc: t.c, tr: t.r, t: -1 / s, s, a: o.a || 1, hit: {}, land: o.land, boss: B, str: o.str });
  if (o.k) B.attacking = true; K.snd('missile', .5);
}
function straightMissile(n, src, y) { const t = tile(P.c, P.r), k = y === 'x' ? 'x' : y ? 'y' : 'x'; for (let x = 1; x <= n; x++) after((x - 1) * .5, () => missile(src, { k, tile: t }), 'b'); }
function smash(x1, x2, y1 = 1, y2 = 4, w) {
  const list = []; for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) { const t = tile(x, y); if (t) { danger(t); t.bump = .4; list.push(t); } }
  const d = w || 1 / Math.max(.2, sp(B) - .2), str = B.st.strength;
  after(d, () => { for (const t of list) { danger(t, -1); t.bump = .35; hitTile(t, 3, { st: { strength: str } }); } K.shake(.2); K.snd('smack', .6); }, 'b');
}
function smashround(t, r = 1) {
  const list = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x || y) { const q = tile(t.c + x, t.r + y); if (q) { danger(q); list.push(q); } }
  const str = B.st.strength; after(1 / Math.max(.2, sp(B) - .2), () => { for (const q of list) { danger(q, -1); q.bump = .35; hitTile(q, 3, { st: { strength: str } }); } K.snd('smack', .5); }, 'b');
}
function speedup() { cry('Faster!', '#ff3b3b', 1000, 250, 40); B.st.speed += 1; B.st.agility += 1; B.at = Math.max(B.at - .2, .5); B.red = .35; }
function harden() { B.st.defense += 1; B.hurtT = .3; cry('Defense up', '#ddd', 1000, 260); }
function party() { add(B, 'agility', 1, 3, 'b'); add(B, 'speed', 1.5, 3, 'b'); B.party = 3; cry(B.ffirst ? pick(["Let's dance!", 'Boogey Time!', 'Shake it!', 'Groovy!', 'Wooot']) : "Let's Dance!", pick(['#ff3b3b', '#ff8ad8', '#ff9f3a']), 1000, 240); B.ffirst = 1; }
function bossCannon() { const [x, y] = face(); shots.push({ k: 'bball', x, y, t: -.55, x0: x, r: cl(Math.round((y - GY) / TW + .5), 1, NY), boss: B, str: B.st.strength }); }
function changeFace(f, time) {
  const s = { ...B.st }; B.facing = f; B.shakeT = f === 'laugh' ? time : .5;
  after(time, () => { Object.assign(B.st, { strength: s.strength, speed: s.speed, defense: s.defense, agility: s.agility }); B.missiles = null; B.facing = null; }, 'b');
}
const FACES = {
  obsess(t) { changeFace('obsessed', t); cry(pick(['speak', 'Hmmm']), '#fff', 1000, 250); B.missiles = [1, 1, 2]; B.st.speed += 2; },
  smile(t) { changeFace('smile', t); cry(pick(['Psshhh', 'Heheh', 'Moon Babay']), '#fff', 1000, 250); B.st.strength += 1; B.st.agility += 10; },
  laugh(t) { changeFace('laugh', t); cry(pick(['Wahahaha', 'Woooooh']), '#fff', 1000, 250); B.st.speed += 2; B.missiles = [2, 2, 1, 1, 3]; B.st.strength += 2; B.st.defense += 2; }
};
const pct = () => B.st.health / B.max * 100;
const ATTACK = {   // each boss's getAttack
  hook() {
    if (pct() < 30 && !B.sped) { speedup(); bossCannon(); B.face = 'rog_hook_confident'; B.sped = 1; }
    else if (P.c > 6 || R() < .3) smash(P.c, P.c + 1);
    else missile('rog_missile');
  },
  yolo() {
    if (B.lastParty <= 0 && RI(1, 100) <= 40) { party(); B.lastParty = pick([15, 5, 5, 5, 5, 10]); if (pct() < 50 && (B.spedd || 0) < 3 && R() > .5) { after(.4, speedup, 'b'); B.spedd = (B.spedd || 0) + 1; } }
    else if (pct() < 30 && RI(1, 100) <= 40 && !B.hardened) { harden(); B.hardened = 1; }
    else if (P.c > 6 || R() < .3) smash(P.c, P.c + 1);
    else straightMissile(pct() < 30 ? pick([1, 2, 3, 1, 1]) : pick([1, 1, 1, 1, 1, 2, 3, 2]), 'rog_hand', R() > .5 ? 'y' : true);
  },
  moonman() {
    if (!B.tt) { cry(pick(['Slow...', 'Moony']), '#fff', 1000, 240); B.tt = 1; }
    if (!B.facing && R() > .4) FACES[pick(['obsess', 'smile', 'laugh', 'obsess', 'obsess', 'smile', 'laugh'])](RI(4, 7));
    else if (pct() < 30 && RI(1, 100) <= 40 && !B.hardened) { harden(); B.hardened = 1; }
    else if (P.c > 6 || R() < .3) smash(P.c, P.c + 1);
    else { B.blow = .9; straightMissile(pct() < 30 ? pick([1, 2, 3, 2, 1]) : pick(B.missiles || [2, 3, 1, 1, 2, 1]), 'rog_explosion', R() > .5 ? 'y' : true); }
  },
  mecha() {
    B.roundy = B.roundy || 1;
    if (pct() < 30 && !B.sped) { speedup(); B.sped = 1; }
    else if (pct() < 45 && R() > .6 && B.roundy === 1) { B.shakeT = 5; B.roundy = 2; after(4.3, () => { B.roundy = 1; }, 'b'); }
    else if (P.c > 6 || R() < .3) { const n = R() > .7 ? 1 : 0; smash(P.c, P.c + n); }
    else if (R() > .3) { const kk = R() > .65, r = B.roundy; missile(kk ? 'rog_kb5000' : 'rog_kb2', { k: R() < .2 ? 'y' : R() < .3 ? 'x' : null, land: kk ? t => smashround(t, r) : null }); }
  },
  fishsticks() {
    if (!B.atag) { B.atag = 1; every(30, () => { B.attacked1 = false; }, 'b'); }
    if (!B.attacked1) {
      const os = B.st.strength, oss = B.st.speed; B.st.speed = 2; B.st.strength = 2; missile('rog_destructo', { sp: 2, str: 2 }); B.attacked1 = true; B.red = 2.5; bg.crimson = 2;
      after(2.5, () => { B.st.strength = os; B.st.speed = oss; }, 'b'); return;
    }
    B.sped = (B.sped || 0) - 1;
    if (pct() < 80 && B.sped <= 0 && R() > .5 && B.st.speed < 5) { speedup(); B.sped = RI(7, 10); return; }
    if (pct() < 50 && !B.hardened) { B.hardened = 1; harden(); return; }
    if (B.st.speed >= 4 && R() > .6) { B.st.speed = .3; cry('Sugar Crash', '#ff9f3a', 1000, 250, 40); return; }
    if (P.c > 6 || R() < .3) { const jj = B.st.speed > 3 ? 1 : 2; smash(P.c, P.c + jj); }
    else if (R() > .4) missile('rog_fisharrow');
    else { const r = R() * 100; fishArrows(r > 70 ? 'y' : r > 50 ? 'x' : null); }
  }
};
function fishArrows(y) {
  const pc = P.c, pr = P.r;
  for (let bullet = 1, n = RI(1, 3); bullet <= n; bullet++) {
    const i = bullet === 1 ? -1 : bullet === 2 ? 0 : 1, ix = y === 'x' ? 0 : y ? i : R() > .5 ? i : 0, iy = ix ? i : 0, t = tile(pc + ix, pr + iy);
    if (!t) continue; if (y) missile('rog_fisharrow', { k: y, tile: t }); else missile('rog_fisharrow', { tile: t });
  }
}
function bossStep(dt) {
  if (!B || B.dead) return; B.t += dt; B.enter = Math.min(1, B.enter + dt / 1.5);
  if (B.burnT > 0) { B.burnT -= dt; if (B.burnT <= 0) { B.st.strength -= B.burning; B.burning = 0; B.burnT = 0; } }
  if (B.lastParty === undefined) B.lastParty = 3; B.lastParty -= dt;
  B.attackTime -= dt;
  if (!B.attacking && B.attackTime <= 0) {
    checkBurn(B); if (!B || B.dead) return; ATTACK[B.k](); B.attackTime = B.d.div ? B.at / Math.max(.5, sp(B)) : B.at;
  }
  if (B.attackTime <= -7) B.attacking = false;
  for (const k of ['party', 'red', 'blow', 'shakeT', 'hurtT']) if (B[k] > 0) B[k] -= dt;
  B.va += dt * 5; if (Math.abs(B.ang) > 35) { B.va = -B.va; B.ang = 35 * Math.sign(B.ang); } B.ang += B.va * dt * .5;
}

// missiles in flight and your own shots
function fly(dt) {
  for (const s of shots) {
    s.t += dt;
    if (s.k === 'drop') {   // waits 1/speed, rises and swings over in 1/speed, the tile goes red, falls in 1/speed
      if (s.t < 0) continue; const sp = s.s, u1 = Math.min(1, s.t / (1.5 / sp)), tt = tile(s.tc, s.tr);
      s.x = K.lerp(s.x0, tt.x, iq(u1));
      if (s.t < 1 / sp) s.y = K.lerp(s.y0, tt.y - TW * 3, iq(s.t * sp));
      else { if (!s.red) { s.red = 1; danger(tt); } s.y = K.lerp(tt.y - TW * 3, tt.y, iq(Math.min(1, (s.t - 1 / sp) * sp))); }
      if (s.t >= 2 / sp) { s.gone = 1; danger(tt, -1); hitTile(tt, s.a, { st: { strength: s.str ?? (s.boss ? s.boss.st.strength : 0) } }); K.fx('rog_explosion', tt.x, tt.y, 150, 24); K.shake(.15); K.snd('boom', .5); if (s.land) s.land(tt); }
    } else if (s.k === 'row') {   // lines up with the row in .7/speed, the row goes red, then it sweeps across in 1/speed
      if (s.t < 0) continue; const sp = s.s, a = .7 / sp, ry = ty(s.tr);
      if (s.t < a) { s.x = s.x0 + 10 * iq(s.t / a); s.y = K.lerp(s.y0, ry - TW / 4, iq(s.t / a)); continue; }
      if (!s.red) { s.red = 1; s.xs = s.x; for (let c = 1; c <= NX; c++) danger(tile(c, s.tr)); }
      if (s.t < a + .2) continue; const u = Math.min(1, (s.t - a - .2) / (1 / sp)); s.x = K.lerp(s.xs, GX, iq(u)); s.a2 = Math.PI;
      for (let c = NX; c >= 1; c--) { const q = tile(c, s.tr); if (!s.hit[c] && s.x <= q.x + TW / 2) { s.hit[c] = 1; danger(q, -1); hitTile(q, s.a, { st: { strength: s.str ?? s.boss.st.strength } }); if (c === 1) { s.gone = 1; if (s.boss === B) { B.attacking = false; B.attackTime += .3; } if (s.land) s.land(tile(s.tc, s.tr)); } } }
    } else if (s.k === 'col') {   // goes over the column in .7/speed, the column goes red, then it drops through it in .7/speed
      if (s.t < 0) continue; const sp = s.s, a = .7 / sp, cx = tx(s.tc);
      if (s.t < a) { s.x = K.lerp(s.x0, cx, iq(s.t / a)); s.y = K.lerp(s.y0, GY - TW, iq(s.t / a)); continue; }
      if (!s.red) { s.red = 1; s.ys = s.y; for (let r = 1; r <= NY; r++) danger(tile(s.tc, r)); }
      if (s.t < a + .2) continue; const u = Math.min(1, (s.t - a - .2) / (.7 / sp)); s.y = K.lerp(s.ys, GY + TW * NY + TW, iq(u)); s.a2 = Math.PI / 2;
      for (let r = 1; r <= NY; r++) { const q = tile(s.tc, r); if (!s.hit[r] && s.y >= q.y - TW / 2) { s.hit[r] = 1; danger(q, -1); hitTile(q, s.a, { st: { strength: s.str ?? s.boss.st.strength } }); if (r === NY) { s.gone = 1; if (s.boss === B) { B.attacking = false; B.attackTime += .3; } if (s.land) s.land(tile(s.tc, s.tr)); } } }
    } else if (s.k === 'ball') {   // your cannon ball: waits .55, then flies ten tiles right in 1 s
      if (s.t < 0) continue; s.x = s.x0 + TW * 10 * oq(Math.min(1, s.t)); if (!s.done && s.foe && !s.foe.dead && s.x > BX + 40) { s.done = 1; s.gone = 1; hurt(s.foe, 1, P); K.burst(s.x, s.y, 10, '#fff', { v: 260 }); } if (s.t >= 1) s.gone = 1;
    } else if (s.k === 'bball') {   // the Hooker's own cannon, along the row his face is on
      if (s.t < 0) continue; s.x = s.x0 - TW * 10 * oq(Math.min(1, s.t)); s.y = ty(s.r);
      if (!s.done && P.r === s.r && Math.abs(s.x - P.x) < 40) { s.done = 1; s.gone = 1; hurt(P, 1, { st: { strength: s.str } }); } if (s.t >= 1) s.gone = 1;
    } else if (s.k === 'lob') { const u = Math.min(1, s.t / s.d); s.px = K.lerp(s.x, 1000, u); s.py = K.lerp(s.y, 330, u) - Math.sin(u * Math.PI) * 220; if (u >= 1) s.gone = 1; }
    else if (s.t >= (s.k === 'beam' ? .35 : .3)) s.gone = 1;
  }
  shots = shots.filter(s => !s.gone);
}

function lose() {
  if (over) return; over = 1; K.snd('death', .8);
  K.over({ title: 'Good job, You lost', line: (B && !B.dead ? B.d.n + ' woke you up' : 'You woke up') + ' at level ' + P.lvl + ', ' + steps + ' steps in.' + (beat.length ? ' You beat ' + beat.join(', ') + '.' : ''), tip: pick(TIPS) });
}
function win() {
  over = 1; K.over({ win: true, title: 'REM Sleep beat', line: 'All four are down. Steps: ' + steps + ', time: ' + Math.floor(K.t / 60) + ':' + String(Math.floor(K.t % 60)).padStart(2, '0') + (photos.length ? '. Photos: ' + photos.length : '') + '.', tip: "...it'ssssss REM PSYCHOOOO!!!! (Sorry, it's my job)" });
}

// ---------- the demo player ----------
const GOOD = { whitewash: 9, nightnight: 7, bedbugs: 8, hotpotato: 7, bomb: 6, firepunch: 6, pillow: 6, finalfantasy: 5, lucidity: 5, rem: 5, sleeping_dog: 4, cannon: 4, wet: 3, doubleattack: 4, chaos: 5, paint: 3, dreamcatcher: 8, hypnos: 4, meditate: 3, random: 3, photoday: 2, wideawake: 2, idler: 1, fear: 1, sleeptight: 0 };
function threat(t, ahead) {   // how soon this tile gets hit, as far as a player watching the screen can tell
  if (!t) return 0; if (t.danger > 0) return 1;
  if (SK >= .7) for (const s of shots) if (s.k === 'drop' && s.tc === t.c && s.tr === t.r && s.t > (1 - ahead) / s.s) return 1;
  return 0;
}
function bot(dt) {
  bt -= dt; if (bt > 0 || view || P.moving) return; bt = .08 + (1 - SK) * .45;
  const here = tile(P.c, P.r), hp = P.st.health;
  if (R() > .25 + SK * .75) { bt += .3; return; }   // looked away
  const safe = t => t && !t.fx.some(e => e.k === 'block' || e.k === 'zap' || (e.k === 'burn' && SK > .6)) && !threat(t, .9);
  const score = t => (safe(t) ? 10 : 0) - (t.c > 6 ? 3 : 0) - Math.abs(t.c - 3) * .3 + (t.fx.some(e => e.k === 'wet' || e.k === 'rem' || e.k === 'antizap' || e.k === 'revenge') ? 2 : 0) + R(0, .8);
  if (P.canMove && (!safe(here) || R() < .35 + SK * .25)) {   // step off the red, and keep hopping for exp
    let best = null, bs = -99; for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) { const t = tile(P.c + dc, P.r + dr); if (!t || (!dc && !dr)) continue; const s = score(t); if (s > bs) { bs = s; best = [dc, dr]; } }
    if (best && (bs > 9 || !safe(here))) { if (R() < .1 * (1 - SK)) best = [RI(-1, 1), RI(-1, 1)]; if (hop(best[0], best[1])) return; }
  }
  for (let row = 0; row < 2; row++) {
    if (bars[row].p < 99 || !B || B.dead) continue; let bi = -1, bv = -1;
    rows[row].forEach((k, i) => {
      if (!k) return; let v = GOOD[k] + R(0, 2 - SK * 2);
      if (k === 'meditate') v = P.max - hp >= 6 ? 12 : -1; if (k === 'wideawake' && (hp < 6 || !safe(here))) v = -1; if (k === 'lucidity' && hp < 4) v = -1;
      if (k === 'finalfantasy') v = hp < 6 ? 11 : 3; if ((k === 'sleeptight' || k === 'idler') && SK > .5) v = threat(here, 2) ? -1 : .5; if (k === 'fear' && SK > .5) v = -1; if (k === 'hypnos' && shots.some(s => s.boss)) v += 4;
      if (k === 'bomb' && B.st.health < 6) v = 2; if (v > bv) { bv = v; bi = i; }
    });
    if (bi >= 0 && bv >= 0) { press(row, bi); press(row, bi); return; }
  }
}
function botPick(left, list) {   // take stats and cards that hit, leave the ones that hurt
  let bi = -1, bv = 1.5; left.forEach((id, i) => { const u = list[id]; const v = u.stat ? { strength: 9, health: 7, speed: 6, agility: 5, defense: 5 }[u.stat] : GOOD[u.card] + (u.rar === 'rare' ? 1 : 0); if (v > bv) { bv = v; bi = i; } });
  return SK < .5 ? RI(0, left.length - 1) : bi;
}

// ---------- drawing ----------
function drawTile(t) {
  const d = t.danger > 0, me = t.c === P.c && t.r === P.r, b = t.bump > 0 ? 1 + Math.sin(t.bump * 30) * .06 : 1, col = d ? '#ff2a2a' : me ? '#ffd23c' : t.pink ? null : null;
  spr('rog_tile', t.x, t.y, TW * 1.2 * b, col ? { mul: col, f: 0 } : { f: 0 });
  for (const e of t.fx) { g.globalAlpha = Math.min(1, e.t / (e.T / 2)); spr('rog_fx_' + ({ block: 'blocked', wet: 'puddle', rem: 'eye', sleep: 'snore' }[e.k] || e.k), t.x, t.y, TW * 1.1, e.lime ? { mul: '#7bdc6a' } : {}); g.globalAlpha = 1; }
  if (d && Math.floor(K.t / (.15 / Math.max(.3, B && !B.dead ? sp(B) : 1))) % 2 === 0) spr('rog_warn', t.x, t.y, TW * .84, { mul: '#ff2a2a' });
}
function drawBoss() {
  if (!B) return; const k = B.k, e = B.dead ? 1 : K.back(B.enter), sink = fall && B.dead ? iq(Math.min(1, fall.t / fall.d)) : 0;
  const x = BX, y = BY + (1 - e) * 560 + sink * 600, hx = B.hurtT > 0 ? R(-5, 5) : 0, sh = B.shakeT > 0 ? R(-6, 6) : 0, cx = x + 300 * BS + hx + sh, cy = y + 300 * BS;
  const tint = B.red > 0 || B.hurtT > 0 ? { mul: '#ff6a5a' } : B.party > 0 ? { mul: pick(['#ff8ad8', '#ffd23c', '#4ff0ff', '#9dff5a']) } : {};
  const sway = B.ang * Math.PI / 180;
  if (k === 'hook') { spr('rog_hook', cx, cy, BH, { a: sway * .35, f: 0, ...tint }); spr(B.dead ? 'rog_hook_dead' : B.face || 'rog_hook_face', x + 149 * BS + hx, y + 121 * BS, 150 * BS, { a: -sway * .35, f: 0 }); }
  else if (k === 'yolo') { spr('rog_yolo_hand', cx, cy, BH, { fps: 1 / .19, ...tint }); spr(B.dead ? 'rog_yolo_black' : 'rog_yolo_eye', cx, cy, BH, { fps: 1 / .19 }); }
  else if (k === 'moonman') spr(B.blow > 0 ? 'rog_moon_blow' : B.facing ? 'rog_moon_' + B.facing : B.dead ? 'rog_moon_obsessed' : 'rog_moon', cx, cy, BH, { a: sway * .35, f: 0, ...tint });
  else if (k === 'fishsticks') spr('rog_fish', cx, cy, BH, { fps: 1 / .3, ...tint });
  else if (k === 'mecha') { const mx = x - 110, my = y + 170; spr('rog_mecha_soul', mx + 350, my + 150, 110, { fps: 1 / .15 }); spr('rog_mecha', mx + 240 + hx + sh, my + 150, 300, { fps: 1 / .15, ...tint }); spr(B.dead || pct() < 30 ? 'rog_mecha_pain' : 'rog_mecha_face', mx + 110, my + 170, 50, { f: 0 }); spr('rog_book', mx + 380, my + 300, 90, { f: 0 }); }
  if (B.burning > 0) spr('rog_flame', cx, cy - 60, 260, { fps: 1 / .15, al: .8 });
}
function drawShots() {
  for (const s of shots) {
    if (s.k === 'beam') { const u = s.t / .35; g.globalAlpha = 1 - u; g.fillStyle = s.c; g.fillRect(s.x, s.y - 5 * (1 - u), BX + 100 - s.x, 10 * (1 - u)); g.globalAlpha = 1; continue; }
    if (s.k === 'bolt') { g.globalAlpha = s.t / .3 * 3; K.line([[s.x1, s.y1], [(s.x1 + s.x2) / 2 + R(-20, 20), (s.y1 + s.y2) / 2], [s.x2, s.y2]], { c: s.c, w: 7, j: 14, step: 30 }); g.globalAlpha = 1; continue; }
    if (s.k === 'lob') { spr('rog_bomb', s.px, s.py, 70, { f: 0, a: s.t * 8 }); continue; }
    if (s.k === 'ball' || s.k === 'bball') { if (s.t >= 0) spr('rog_cannon', s.x, s.y, 80, { fps: 10, fx: s.k === 'bball' }); continue; }
    if (s.t < -10) continue; const src = s.src, h = src === 'rog_fisharrow' ? 150 : src === 'rog_explosion' ? 110 : 96, grow = s.t < 0 ? .5 + .5 * Math.min(1, (s.t + 1 / s.s) * s.s) : 1;
    const a = s.a2 !== undefined ? s.a2 : s.k === 'drop' && s.t > 0 ? Math.atan2(s.red ? 1 : -1, s.red ? .05 : -.4) : Math.PI;
    spr(src, s.x, s.y, h * grow, { fps: 12, a: src === 'rog_explosion' || src === 'rog_destructo' ? s.t * 6 : a + Math.PI });
  }
}
function bar(x, y, w, h, u, c, label) { K.box(x, y, w, h, { fill: '#000', c: '#fff', w: 3, j: 1.2 }); g.fillStyle = c; g.fillRect(x + 3, y + 3, Math.max(0, (w - 6) * cl(u, 0, 1)), h - 6); if (label) K.txt(label, x + w / 2, y + h / 2 + 1, h * .78, { font: 'Head', c: '#fff', out: '#000', ow: 4 }); }
const CARD = [86, 78, 70];
function cardAt(row, slot) { const y0 = 14 + row * 98, x = GX + 86 + [0, 92, 178][slot], s = CARD[slot]; return { x: x + s / 2, y: y0 + 43 + [0, 3.5, 7][slot], s }; }
function drawRows() {
  for (let row = 0; row < 2; row++) {
    const y0 = 14 + row * 98, ready = bars[row].p >= 99;
    K.box(GX, y0 + 8, 70, 70, { fill: '#000', c: '#fff', w: 4, j: 1.5, seed: row + 3 }); K.txt(row + 1, GX + 35, y0 + 44, 40, { font: 'Head' });
    rows[row].forEach((k, i) => {
      const { x, y, s } = cardAt(row, i), on = sel && sel.row === row && sel.slot === i; if (!k) { K.box(x - s / 2, y - s / 2, s, s, { c: '#444', w: 3 }); return; }
      g.fillStyle = on ? '#ff3b3b' : ready ? '#ffd23c' : '#6a6a70'; g.fillRect(x - s / 2 - 4, y - s / 2 - 4, s + 8, s + 8);
      spr('rog_c_' + k, x, y, s, { f: 0, al: ready ? 1 : .55 }); if (!K.touch) K.txt(row * 3 + i + 1, x - s / 2 + 9, y - s / 2 + 10, 17, { font: 'Head', c: '#000', out: on ? '#ff3b3b' : ready ? '#ffd23c' : '#6a6a70', ow: 5 });
    });
    const ix = GX + 360, iw = 1160 - ix, iy = y0 + 14, ih = 60; K.box(ix, iy, iw, ih, { fill: '#000', c: '#fff', w: 3, j: 1.2, seed: row + 9 });
    if (!ready) { g.fillStyle = '#fff'; const u = bars[row].p / 100; g.fillRect(ix + 3 + (iw - 6) * u, iy + 3, (iw - 6) * (1 - u), ih - 6); }
    const s = sel && sel.row === row && rows[row][sel.slot] ? describe(rows[row][sel.slot]) : '...'; if (ready || s !== '...') K.txt(s, ix + 16, iy + ih / 2 + 1, 22, { al: 'left', body: true, max: iw - 30, c: ready ? '#fff' : '#000', out: ready ? null : '#fff', ow: 5 });
  }
}
function drawHud() {
  const y = GY + NY * TW + 18;
  K.box(GX, y, 78, 78, { fill: '#000', c: '#fff', w: 4, j: 1.5, seed: 21 }); K.txt(P.lvl, GX + 39, y + 41, 44, { font: 'Head' });
  bar(GX + 92, y + 8, 300, 14, P.lvl >= 9 ? 1 : P.exp / P.need, '#fff'); bar(GX + 92, y + 30, 300, 30, P.st.health / P.max, P.attacked > 0 ? '#fff' : '#ff2a2a', +P.st.health.toFixed(1) + '/' + P.max);
  if (P.clip.length) K.txt('held: ' + P.clip.map(c => +c.v.toFixed(1)).join(', '), GX + 92, y + 74, 18, { al: 'left', font: 'Head', c: '#ff8a8a' });
  const bx = GX + NX * TW - 300 - 92; if (B) { bar(bx, y + 30, 300, 30, B.st.health / B.max, '#ff2a2a', Math.ceil(B.st.health) + '/' + B.max); K.txt(B.d.n, bx + 150, y + 12, 22, { font: 'Head', c: B.d.c }); }
  K.box(bx + 312, y, 78, 78, { fill: '#000', c: '#fff', w: 4, j: 1.5, seed: 22 }); K.txt(bossN, bx + 351, y + 41, 44, { font: 'Head' });
  K.txt('SCORE: ' + Math.floor(K.score), W / 2 - 60, y + 96, 30, { font: 'Chunky', c: '#ffd23c', out: '#000' });
  const st = P.st, bits = [['attack', st.strength], ['defense', st.defense], ['speed', sp(P)]].map(([n, v]) => n + ' ' + +v.toFixed(2)); K.txt(bits.join('   '), GX, y + 96, 18, { al: 'left', font: 'Head', c: '#b9b9bd' });
  K.txt(Math.floor(K.t / 60) + ':' + String(Math.floor(K.t % 60)).padStart(2, '0'), bx + 390, y + 96, 18, { al: 'right', font: 'Head', c: '#b9b9bd' });
}
function drawPlayer() {
  const burnt = P.burning > 0, c = P.hurtT > 0 ? '#ff7a1a' : P.wet > 0 ? '#4ff0ff' : P.red > 0 ? '#ff5a5a' : P.blue > 0 ? '#5a8aff' : P.party > 0 ? pick(['#ff8ad8', '#ffd23c', '#9dff5a']) : null, o = { fps: 1 / .3, a: P.ang, ax: .5, ay: .5 };
  if (c) o.mul = c; if (P.fear > 0 && Math.floor(K.t * 8) % 2) o.mul = '#b48cff';
  spr('rog_dreamer', P.x, P.y - 40, 170, o); if (burnt) spr('rog_flame', P.x, P.y - 60, 80, { fps: 1 / .15, al: .85 }); if (P.revenging > 0) { g.globalAlpha = .5 + .3 * Math.sin(K.t * 10); K.circ(P.x, P.y - 30, 46, { c: '#c81838', w: 4 }); g.globalAlpha = 1; }
  if (P.zapT > 0) spr('rog_fx_zap', P.x, P.y - 40, 70, {});
}
function drawClouds(front) { for (const c of clouds) if (c.front === front) spr(c.n, c.x, c.y, c.h, { f: 0, al: front ? .92 : 1 }); }
function drawDeck() {
  K.shade(.82); K.plate(160, 90, 960, 540, { tab: 'Attacks', seed: 31 });
  const cols = 8, s = 82; deck.forEach((k, i) => { const x = 220 + (i % cols) * 100, y = 180 + Math.floor(i / cols) * 100, on = viewSel === i; g.fillStyle = on ? '#ffd23c' : '#fff'; g.fillRect(x - 3, y - 3, s + 6, s + 6); spr('rog_c_' + k, x + s / 2, y + s / 2, s, { f: 0 }); if (K.m.hit && K.m.x > x && K.m.x < x + s && K.m.y > y && K.m.y < y + s) { viewSel = i; K.m.hit = false; } });
  const k = deck[viewSel]; if (k) { const m = C[k]; K.txt(m.n, 220, 470, 36, { al: 'left', font: 'Head', c: '#ffd23c' }); K.wrap(describe(k) + '\n' + m.f, 220, 510, 22, 800, { al: 'left' }); K.txt('reload ' + m.r + 's', 1060, 470, 24, { al: 'right', font: 'Head', c: '#b9b9bd' }); }
  K.txt(deck.length + ' in your deck. Rows draw from the ones not in a row.', 640, 610, 20, { body: true, c: '#b9b9bd' });
  if (K.btn('back', 'back', 1060, 130, 130, 50, { icon: 'back' }) || K.hit('q')) view = 0;
}

K.game({
  id: 'remog', tag: 'The original, rebuilt to run here.', name: 'Rem Psycho', font: 'Chunky', hot: '#ffd23c', sprites: DRAWN.concat(Object.keys(C).map(k => 'rog_c_' + k), ['rog_fx_antizap', 'rog_fx_blocked', 'rog_fx_burn', 'rog_fx_eye', 'rog_fx_puddle', 'rog_fx_random', 'rog_fx_revenge', 'rog_fx_snore', 'rog_fx_zap', 'rog_up_attack', 'rog_up_accuracy', 'rog_up_defense', 'rog_up_health', 'rog_up_speed']),
  how: [['WASD', 'hop between tiles. Every hop is experience'], ['1 to 6', 'press a card once to read it, again to use it'], ['gold', 'cards are ready. Grey ones are reloading'], ['red tiles', 'are about to get hit. Get off them'], ['Q', 'shows every card in your deck']],
  up: ALL, botPick, turns: false,
  start() {
    T = []; shots = []; msgs = []; clouds = []; dark = []; bg = { c: '#000' }; flash = null; fall = null; over = 0; freeze = 0; view = 0; viewSel = 0; sel = null; bossN = 0; beat = []; photos = []; steps = 0; lvWait = []; got = {}; dmgIn = 0; dmgOut = 0; bt = 0; B = null;
    tiles = []; for (let r = 1; r <= NY; r++) for (let c = 1; c <= NX; c++) tiles.push({ c, r, x: tx(c), y: ty(r), danger: 0, fx: [], bump: 0 });
    P = { hyp: 1, c: 1, r: 2, x: tx(1), y: ty(2), st: { health: 15, speed: 1, strength: 0, defense: 0, agility: 1 }, max: 15, lvl: 1, exp: 0, need: NEED[2], moving: false, canMove: true, ang: 0, attacked: 0, hurtT: 0, inv: 0, burning: 0, burnT: 0, fear: 0, revenging: 0, revT: 0, clip: [], dbl: false };
    deck = []; free = [];   // the starting hand (Level:loadPlayerData)
    const n = pick([7, 9]); for (let i = 0; i < n; i++) addMove(pick(POOL[wpick({ common: 80, uncommon: 20, rare: 1 })]));
    const rares = deck.filter(k => POOL.rare.includes(k)).length; if (rares === 0 || (R() > .6 && rares < 3)) addMove(pick(R() > .8 ? POOL.rare : POOL.uncommon));
    if (R() * 100 < 1) addMove('photoday');
    fixMoves(); bars = [{ p: 100 }, { p: 100 }];
    for (let i = 0; i < 4; i++) clouds.push({ n: pick(['rog_cloud1', 'rog_cloud2']), x: R(0, W), y: R(0, H - 180), h: 150 * R(.5, 1.2), v: pick([30, 50, 100]), front: false });
    after(3, () => loadBoss(FIRST), 'start'); if (!K.BOT && !K.TEST) after(2.4, () => { view = 1; viewSel = 0; }, 'start');   // the original opens on your deck
    const cloudy = () => { const vv = pick([.5, 1, 1, 1, .7, 1, .3, .4, 1, .8, .9, 1.3, 1.2, .2, 1.5, .82, 1.6, .1, .5, .7, .8, .9, .7]); clouds.push({ n: pick(['rog_cloud1', 'rog_cloud2']), x: -120, y: R(0, H - 180), h: 184 * vv, v: pick([30, 50, 100]), front: vv >= 1.5 || (vv > 1 && R() < .25) }); after(pick([2, 3, 1.5, 1, 2, 1.5, 1, .4]), cloudy, 'c'); };
    cloudy(); K.stats = () => ({ boss: bossN, beat: beat.length, lvl: P.lvl, deck: deck.length, hp: +P.st.health.toFixed(1), took: +dmgIn.toFixed(1), dealt: +dmgOut.toFixed(1), steps });
  },
  update(dt) {
    if (view) { if (K.hit('q') || K.hit('esc')) view = 0; return; }
    if (K.hit('q')) { view = 1; viewSel = 0; return; }
    if (lvWait.length && !P.moving && T.every(o => o.tag !== 'lv')) { const lv = lvWait.shift(); after(.6, () => offerLevel(lv), 'lv'); }
    clock(dt); bossStep(dt); fly(dt); moving(dt);
    for (const b of bars) if (b.d) { b.t += dt; b.p = b.t >= b.d ? 100 : 100 * iq(b.t / b.d); if (b.p >= 100) b.d = 0; }
    for (const t of tiles) { t.bump = Math.max(0, t.bump - dt); for (const e of t.fx) e.t -= dt; t.fx = t.fx.filter(e => e.t > 0); }
    for (const k of ['attacked', 'hurtT', 'wet', 'red', 'blue', 'party', 'zapT']) if (P[k] > 0) P[k] -= dt;
    if (P.burnT > 0) { P.burnT -= dt; if (P.burnT <= 0) { P.st.strength -= P.burning; P.burning = 0; P.burnT = 0; } }
    if (P.revT > 0) { P.revT -= dt; if (P.revT <= 0) { P.revT = 0; P.revenging = 0; } }
    for (const c of P.clip) { c.t -= dt; if (c.t <= -.3 && !c.done) { c.done = 1; heal(P, c.v); } } P.clip = P.clip.filter(c => !c.done);
    for (const c of clouds) c.x += c.v * dt; clouds = clouds.filter(c => c.x < W + 200);
    for (const d of dark) d.t += dt; dark = dark.filter(d => d.t < 2.2 * (d.n + 1)); if (flash) { flash.t += dt; if (flash.t > flash.d) flash = null; }
    for (const m of msgs) m.t += dt; msgs = msgs.filter(m => m.t < 2.2); if (fall) fall.t += dt;
    for (const k of ['party', 'grey', 'crimson']) if (bg[k] > 0) bg[k] -= dt;
    if (bg.party > 0 && Math.floor(bg.party * 2) !== Math.floor((bg.party + dt) * 2)) bg.c = pick(['#ffe86a', '#d8f6ff', '#d9a8e8', '#9dff5a', '#ff8ad8', '#8fd8ff', '#ff9f6a']);
    if (over || K.BOT) return;
    // you
    const mv = K.mv(), dc = Math.abs(mv.x) > .4 ? Math.sign(mv.x) : 0, dr = Math.abs(mv.y) > .4 ? Math.sign(mv.y) : 0; if (dc || dr) hop(dc, dr);
    for (let i = 1; i <= 6; i++) if (K.hit('' + i)) press(i > 3 ? 1 : 0, (i - 1) % 3);
    if (K.m.hit) {
      const m = K.m; for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) { const c = cardAt(row, i); if (Math.abs(m.x - c.x) < c.s / 2 + 4 && Math.abs(m.y - c.y) < c.s / 2 + 4) { m.hit = false; press(row, i); } }
      if (m.hit && m.y < 210 && (m.x < GX + 80 || m.x > GX + 360)) { m.hit = false; view = 1; viewSel = 0; }
      if (m.hit) { const c = Math.floor((m.x - GX) / TW) + 1, r = Math.floor((m.y - GY) / TW) + 1; if (tile(c, r) && Math.abs(c - P.c) <= 1 && Math.abs(r - P.r) <= 1) { m.hit = false; hop(c - P.c, r - P.r); } }
    }
  },
  bot(dt) { if (!view && !over) bot(dt); },
  test: { offer: lv => offerLevel(lv), deck: () => { view = 1; viewSel = 2; } },   // for tools that take pictures
  draw() {
    const gc = bg.crimson > 0 ? '#5a0818' : bg.grey > 0 ? '#5a5a5e' : bg.party > 0 ? bg.c : '#000'; g.fillStyle = gc; g.fillRect(0, 0, W, H);
    drawClouds(false); for (const t of tiles) drawTile(t); drawBoss(); drawPlayer(); drawShots(); K.drawFx(); drawClouds(true);
    for (const d of dark) { const p = d.t % 2.2 / 2.2, a = Math.sin(p * Math.PI) * (Math.floor(d.t / 2.2) % 2 ? .8 : .5); g.globalAlpha = a; g.fillStyle = '#000'; g.fillRect(0, 200, W, 420); g.globalAlpha = 1; if (p > .4 && p < .6) K.txt(Math.floor(d.t / 2.2) % 2 ? 'Sleepy...' : 'Zzz', P.x, P.y - 140, 28, { c: '#ff3b3b', out: '#000' }); }
    drawRows(); drawHud();
    for (const m of msgs) { const u = m.t / 2.2; K.txt(m.s, W / 2, 330 - u * 120, 54, { font: 'Chunky', c: m.c, out: '#000', alpha: 1 - iq(u) }); }
    if (flash) { g.globalAlpha = (flash.a !== undefined ? .6 : .6) * (1 - flash.t / flash.d); g.fillStyle = flash.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (view) drawDeck();
  },
  title(t) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) spr(i % 2 ? 'rog_cloud1' : 'rog_cloud2', ((t * (30 + i * 9) + i * 190) % (W + 300)) - 150, 60 + i * 80, 120 + i * 14, { f: 0 });
    for (let c = 0; c < 6; c++) for (let r = 0; r < 3; r++) spr('rog_tile', 700 + c * 80, 110 + r * 80, 96, { f: 0, mul: (c + r + Math.floor(t * 2)) % 7 === 0 ? '#ff2a2a' : undefined });
    spr('rog_hook', 1130, 250, 360, { f: 0 }); spr('rog_hook_face', 950 + 149 * .6, 70 + 121 * .6, 90, { f: 0 }); spr('rog_dreamer', 740 + Math.abs(Math.sin(t * 2)) * 80, 180, 150, { fps: 3.3 });
    txt('REM PSYCHO', 640, 470, 96, { font: 'Chunky', c: '#ffd23c', out: '#000', ow: 18, a: -.03 }); txt('Welcome to your Dreams.', 900, 530, 26, { body: true, c: '#fff' });
  }
});
})();

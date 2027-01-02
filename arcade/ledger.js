// The arcade's memory: tickets, unlocked machines, stickers, and every number worth keeping.
// The browser and the Godot app both run this file. It draws nothing.
(() => {
const P = 'arc_', G = LIST.games, ids = Object.keys(G);
const get = (k, d) => { try { const v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { } };
const day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
const blank = () => ({ plays: 0, wins: 0, quits: 0, secs: 0, total: 0, long: 0, run: 0, streak: 0, lv: [0, 0, 0, 0], lvBest: [0, 0, 0, 0], tops: [], last: [], sum: {}, max: {}, ups: {}, first: 0, seen: 0 });
const L = window.LEDGER = { ids };
const book = () => get('ledger', { g: {}, days: {} });
L.game = id => Object.assign(blank(), book().g[id]); L.best = id => get('best_' + id, 0); L.medals = id => { let n = 0; for (const q of G[id].goals || []) if (L.best(id) >= q) n++; return n; };
// ---------- tickets and machines ----------
const floorOf = id => LIST.walls.findIndex(w => w.g.includes(id));
L.free = id => { const w = LIST.walls[floorOf(id)]; return !w || w.g[0] === id; };   // the first machine on every floor is always on
L.price = id => 3 + Math.max(0, floorOf(id)) + Math.floor(LIST.walls[floorOf(id)].g.indexOf(id) / 2);
L.owned = id => !G[id] || L.free(id) || get('everything', false) || get('owned', []).includes(id) || L.game(id).plays > 0 || get('best_' + id, 0) > 0;
L.tickets = () => get('tickets', 0); L.give = n => { set('tickets', L.tickets() + n); return L.tickets(); };
L.buy = id => { const p = L.price(id); if (L.owned(id)) return true; if (L.tickets() < p) return false; set('tickets', L.tickets() - p); set('owned', get('owned', []).concat(id)); set('spent', get('spent', 0) + p); return true; };
L.everything = v => { if (v !== undefined) set('everything', v); return get('everything', false); };
// ---------- stickers ----------
const sum = f => ids.reduce((a, id) => a + f(L.game(id), id), 0), gold = () => ids.filter(id => L.medals(id) === 3).length;
L.STICKERS = {   // picture, name, how to get it, how far along you are (0 to 1)
  first: ['i_gold', 'Quarter up', 'Finish a run of anything', () => sum(g => g.plays)], ten: ['j_heart', 'Regular', 'Finish 10 runs', () => sum(g => g.plays) / 10], hundred: ['mob', 'Part of the furniture', 'Finish 100 runs', () => sum(g => g.plays) / 100],
  six: ['t_logo', 'Window shopper', 'Play 6 different machines', () => sum(g => g.plays > 0) / 6], all: ['minatour', 'Every last one', 'Play every machine', () => sum(g => g.plays > 0) / ids.length],
  win: ['w_golden_heart', 'You did it', 'Win something', () => sum(g => g.wins)], three: ['w_boxing_glove', 'On a roll', 'Win 3 in a row on one machine', () => Math.max(...ids.map(i => L.game(i).streak)) / 3], tenw: ['wp_broadsword', 'Ten heads', 'Win 10 times', () => sum(g => g.wins) / 10],
  bronze: ['goblin', 'Shiny', 'Get your first medal', () => sum((g, i) => L.medals(i) > 0)], gold: ['w_lightning_bolt', 'Real gold', 'Get a gold medal', gold], fiveg: ['horus', 'Show off', 'Get gold on 5 machines', () => gold() / 5], allg: ['floating_unicorn', 'Nothing left to win', 'Get gold on every machine', () => gold() / ids.length],
  cruel: ['rat_king', 'Glutton', 'Win on cruel', () => Math.min(1, sum(g => g.lvw || 0))], hour: ['w_hour_glass', 'An hour gone', 'Play for an hour', () => sum(g => g.secs) / 3600], late: ['rem_i_moon', 'Up late', 'Finish a run after midnight', () => get('late', 0)], week: ['w_loaf_of_bread', 'Came back', 'Play on 7 different days', () => Object.keys(book().days).length / 7],
  floor: ['rem_finger', 'Tourist', 'Play something on every floor', () => LIST.walls.filter(w => w.g.some(i => L.game(i).plays)).length / LIST.walls.length], rat: ['rat', 'Pest control', 'Catch the ticket rat 5 times', () => get('rats', 0) / 5], rich: ['i_gold', 'Saved up', 'Hold 30 tickets at once', () => L.tickets() / 30], quit: ['giant_snail', 'Slow burn', 'Spend 15 minutes on one machine', () => Math.max(...ids.map(i => L.game(i).secs)) / 900]
};
L.stickers = () => get('stickers', {});
L.check = () => { const have = L.stickers(), out = []; for (const k in L.STICKERS) if (!have[k] && L.STICKERS[k][3]() >= 1) { have[k] = Date.now(); out.push(k); } if (out.length) { set('stickers', have); L.give(out.length * 2); } return out; };
// ---------- one run, start to finish ----------
let run = null;
L.start = (id, hard) => { if (run) L.quit(); run = { id, hard, t: Date.now() }; };
L.quit = () => { if (!run) return; const b = book(), g = Object.assign(blank(), b.g[run.id]), s = Math.min(3600, (Date.now() - run.t) / 1000); if (s > 5) { g.quits++; g.secs += s; b.g[run.id] = g; set('ledger', b); } run = null; };
// r: score, win, stats (any numbers), ups (upgrades taken), secs. Gives back what you earned
L.finish = r => {
  if (!run) return null; const id = run.id, b = book(), g = Object.assign(blank(), b.g[id]), now = Date.now(), secs = Math.min(3600, r.secs || (now - run.t) / 1000), d = day(), why = []; const before = r.before || 0, goals = G[id] && G[id].goals || [];
  g.plays++; g.secs += secs; g.total += r.score; g.long = Math.max(g.long, secs); g.first = g.first || now; g.seen = now; g.lv[run.hard]++; g.lvBest[run.hard] = Math.max(g.lvBest[run.hard], r.score);
  if (r.win) { g.wins++; g.run++; g.streak = Math.max(g.streak, g.run); if (run.hard === 3) g.lvw = 1; } else g.run = 0;
  const rec = { s: r.score, t: now, w: r.win ? 1 : 0, h: run.hard }; g.last = g.last.concat(rec).slice(-30); g.tops = g.tops.concat(rec).sort((a, b) => b.s - a.s).slice(0, 10);
  for (const k in r.stats || {}) if (typeof r.stats[k] === 'number' && isFinite(r.stats[k])) { g.sum[k] = (g.sum[k] || 0) + r.stats[k]; g.max[k] = Math.max(g.max[k] || 0, r.stats[k]); } for (const u of r.ups || []) g.ups[u] = (g.ups[u] || 0) + 1;
  const firstToday = !b.days[d]; b.days[d] = (b.days[d] || 0) + 1; b.g[id] = g; set('ledger', b); if (new Date().getHours() < 5) set('late', 1);
  if (secs > 12 || r.win) why.push([1, 'for playing']); if (r.win) why.push([2, 'for winning']); goals.forEach((q, i) => { if (before < q && r.score >= q) why.push([i + 2, ['bronze', 'silver', 'gold'][i]]); }); if (g.plays === 1) why.push([1, 'new machine']); if (firstToday) why.push([3, 'first today']); if (r.win && run.hard) why.push([run.hard, 'for doing it the hard way']);
  const n = why.reduce((a, w) => a + w[0], 0); L.give(n); run = null; const st = L.check(); L.send(id, r.score, rec.h); return { n: n + st.length * 2, why, stickers: st };
};
// ---------- totals ----------
L.totals = () => { const b = book(), ds = Object.keys(b.days).sort(); let s = 0, t = Date.now(); if (!b.days[day(t)]) t -= 864e5; while (b.days[day(t)]) { s++; t -= 864e5; } const fav = ids.slice().sort((x, y) => L.game(y).secs - L.game(x).secs)[0];
  return { plays: sum(g => g.plays), wins: sum(g => g.wins), secs: sum(g => g.secs), quits: sum(g => g.quits), games: sum(g => g.plays > 0), medals: ids.map(L.medals).reduce((a, n) => a + n, 0), gold: gold(), days: ds.length, streak: s, fav: L.game(fav).secs ? fav : null, tickets: L.tickets(), spent: get('spent', 0), stickers: Object.keys(L.stickers()).length, cal: b.days }; };
L.rat = () => { set('rats', get('rats', 0) + 1); L.give(1); return L.check(); };
L.export = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P)) o[k] = localStorage.getItem(k); } return JSON.stringify(o); };
L.import = s => { const o = JSON.parse(s); let n = 0; for (const k in o) if (k.startsWith(P) && typeof o[k] === 'string') { localStorage.setItem(k, o[k]); n++; } return n; };
L.time = s => s < 60 ? Math.round(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm' : Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
// ---------- scores online. Off until LIST.online holds the address of server/worker.js, and until the player picks a name ----------
L.name = n => { if (n !== undefined) set('name', ('' + n).replace(/[^\w \-.!?]/g, '').trim().slice(0, 12)); return get('name', ''); };
const me = () => { let k = get('me', ''); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); set('me', k); } return k; };
L.online = () => !!LIST.online && !!L.name();
L.send = (id, s, h) => { if (!L.online() || !window.fetch) return; if (s < (get('sent_' + id, 0) || 1)) return; fetch(LIST.online + '/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ g: id, s, h, n: L.name(), k: me() }) }).then(r => r.ok && set('sent_' + id, s)).catch(() => { }); };
L.board = id => !LIST.online || !window.fetch ? Promise.resolve(null) : fetch(LIST.online + '/top?g=' + id).then(r => r.ok ? r.json() : null).catch(() => null);
})();

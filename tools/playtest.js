// Headless playtester. Runs a game's own demo player in Node with a real canvas,
// counts wins and losses, catches errors and can save screenshots.
//   node tools/playtest.js <game> [--runs 20] [--max 600] [--skill 1] [--shots dir] [--every 5] [--seed 1] [--budget 50]
// --max is simulated seconds per run before it counts as a stall. --budget is real seconds: it reports what finished by then.
// Nothing is painted unless --shots is given, which makes it many times faster.
// Needs @napi-rs/canvas (set NAPI_CANVAS to its folder if it is not installed next to this repo).
const fs = require('fs'), path = require('path'), vm = require('vm');
const A = process.argv.slice(2), id = A[0], opt = k => { const i = A.indexOf('--' + k); return i < 0 ? null : A[i + 1]; };
const runs = +(opt('runs') || 10), maxS = +(opt('max') || 600), skill = opt('skill'), shots = opt('shots'), every = +(opt('every') || 5), seed0 = +(opt('seed') || 1), extra = opt('q') || '', budget = +(opt('budget') || 50) * 1000, began = Date.now();
const C = require(process.env.NAPI_CANVAS || (() => { for (const p of ['@napi-rs/canvas', '/opt/node-tools/node_modules/@napi-rs/canvas']) try { return require.resolve(p); } catch (e) { } throw new Error('no @napi-rs/canvas'); })());
const root = path.join(__dirname, '..', 'arcade');
for (const f of fs.readdirSync(path.join(root, 'fonts'))) { const fam = { 'chunky.ttf': 'Chunky', 'londrina.ttf': 'Head', 'balsamiq.ttf': 'Body', 'dirtyenough.ttf': 'Dirty', 'Nickelodeon.ttf': 'Nick', 'cabinsketch.ttf': 'Sketch', 'wild_words.ttf': 'Wild' }[f]; if (fam) C.GlobalFonts.registerFromPath(path.join(root, 'fonts', f), fam); }
let s = seed0 >>> 0 || 1; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
class Img extends C.Image { set src(v) { const f = path.join(root, v); try { super.src = fs.readFileSync(f); } catch (e) { setImmediate(() => this.onerror && this.onerror()); } } get src() { return ''; } }
const cv = C.createCanvas(1280, 720); cv.style = {}; cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 }); cv.addEventListener = () => { }; cv.setPointerCapture = () => { };
// Without --shots the games draw onto a pad that does nothing but measure words.
function blank(c) {
  const real = c.getContext('2d'), none = () => { }, grad = { addColorStop: none }, held = {};
  const pad = new Proxy(held, { get: (o, k) => k === 'canvas' ? c : k === 'measureText' ? t => { real.font = held.font || '10px Comic'; return real.measureText(t); } : /^create/.test(k) ? () => grad : k in o ? o[k] : none, set: (o, k, v) => { o[k] = v; return true; } });
  c.getContext = () => pad; return c;
}
const draws = shots || opt('film'); if (!draws) blank(cv);
const store = {}, noop = () => { };
const ctx = {
  console, setTimeout, clearTimeout, setImmediate, performance: { now: () => Date.now() }, URLSearchParams, Promise, Math, JSON, Date,
  location: { search: '?g=' + id + '&bot=1&test=1' + (skill !== null ? '&skill=' + skill : '') + extra, href: '' },
  localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = '' + v; } },
  Audio: class { play() { return Promise.resolve(); } pause() { } }, Image: Img, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  addEventListener: noop, requestAnimationFrame: noop, matchMedia: () => ({ matches: false }),
  document: { getElementById: () => cv, createElement: t => t === 'canvas' ? (draws ? C.createCanvas(1, 1) : blank(C.createCanvas(1, 1))) : { style: {} }, fonts: { load: () => Promise.resolve() }, body: { append: noop }, title: '' }
};
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['list.js', 'sprites.js', 'sounds.js', 'kit.js', 'games/' + id + '.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const K = ctx.K; let last = {}; const over0 = K.over; K.over = o => { if (K.state === 'play') last = K.stats ? K.stats() : {}; over0(o); };
(async () => {
  for (let i = 0; i < 400 && !K.ready; i++) await new Promise(r => setTimeout(r, 5));
  if (!K.ready) throw new Error('never loaded');
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const out = []; let t = 0, shotT = 0, n = 0, runStart = 0, lastRuns = 0, errors = 0;
  const snap = name => { K.redraw(); fs.writeFileSync(path.join(shots, name + '.png'), cv.toBuffer('image/png')); };
  if (A.includes('--menus')) {   // just the kit's screens: title, pick one of three, pause, the end
    const wait = n => { for (let i = 0; i < n; i++) K.redraw(); }, hold = ctx.K.game; store.best = 1; K.state = 'title'; wait(100); snap(id + '_1title'); K.begin(); K.step(200);
    if (K.def.up) { K.state = 'play'; K.offer('Next one sits down. Take one thing'); const c = Object.keys(K.def.up).slice(0, 3); K.step(18); snap(id + '_2choose'); K.take(1); K.step(20); c.forEach(k => { K.up[k] = 1; }); }
    K.state = 'pause'; snap(id + '_3pause'); K.state = 'play'; K.score = (ctx.LIST.games[id] && ctx.LIST.games[id].goals[1] || 900) * 1.1; K.over({ win: true, title: K.def.name, line: 'You got through the Jester, the Knight, the Rogue and the Elder with your mood in one piece.', tip: 'wear something before the big hits come. Armour soaks kicks, and a pet makes the next one softer.' }); K.stay = 1; K.step(200); snap(id + '_4over'); return;
  }
  const film = opt('film');   // --film out.webp --from 12 --secs 4: a small looping film of the game being played
  if (film) {
    const fps = 12, w = 480, h = 270, small = C.createCanvas(w, h), q = small.getContext('2d'), ff = require('child_process').spawn(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', w + 'x' + h, '-r', '' + fps, '-i', '-', '-c:v', 'libwebp_anim', '-loop', '0', '-q:v', '58', '-compression_level', '5', film], { stdio: ['pipe', 'inherit', 'inherit'] });
    K.begin(); for (let i = 0, n = (+opt('from') || 12) * 10; i < n; i++) { K.step(6); if (K.state === 'over') K.begin(); }
    q.imageSmoothingQuality = 'high'; for (let i = 0; i < (+opt('secs') || 4) * fps; i++) { K.step(5); if (K.state === 'over') K.begin(); K.redraw(); q.drawImage(cv, 0, 0, w, h); ff.stdin.write(Buffer.from(q.getImageData(0, 0, w, h).data.buffer)); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log(film, fs.statSync(film).size >> 10, 'KB'); process.exit(0);
  }
  if (shots) { K.state = 'title'; K.redraw(); fs.writeFileSync(path.join(shots, '00_title.png'), cv.toBuffer('image/png')); K.begin(); }
  while (out.length < runs && Date.now() - began < budget) {
    try { K.step(6); } catch (e) { errors++; console.error('ERROR', e.stack.split('\n').slice(0, 4).join('\n')); if (errors > 3) break; K.begin(); }
    t += .1; if (shots && t - shotT >= every && K.state === 'play') { shotT = t; snap(String(++n).padStart(2, '0') + '_run' + (out.length + 1)); }
    if ((K.runs || 0) > lastRuns) { lastRuns = K.runs; out.push(Object.assign({ secs: +(t - runStart).toFixed(1) }, K.last, last)); if (shots && out.length === 1) { K.step(80); snap('zz_over'); } runStart = t; }
    else if (t - runStart > maxS) { if (shots) snap('stall_' + (out.length + 1)); out.push(Object.assign({ secs: +(t - runStart).toFixed(1), stall: true, score: Math.floor(K.score) }, K.stats ? K.stats() : {})); runStart = t; K.begin(); }
  }
  const w = out.filter(r => r.win).length, st = out.filter(r => r.stall).length, sc = out.map(r => r.score || 0), sec = out.map(r => r.secs);
  const avg = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : 0;
  console.log(JSON.stringify({ game: id, skill, runs: out.length, wins: w, stalls: st, errors, avgScore: avg(sc), avgSecs: avg(sec), minSecs: Math.min(...sec), maxSecs: Math.max(...sec), cut: out.length < runs || undefined }));
  if (A.includes('--each')) out.forEach(r => console.log(' ', JSON.stringify(r)));
})().catch(e => { console.error(e); process.exit(1); });

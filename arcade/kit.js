// Shared kit for the ten arcade games: drawing, sound, input, menus, juice.
// A game is an object handed to K.game({...}); see any file in games/.
(() => {
const W = 1280, H = 720, Q = new URLSearchParams(location.search);
const BOT = Q.has('bot'), TEST = Q.has('test');
const cv = document.getElementById('c'), g = cv.getContext('2d');
cv.width = W; cv.height = H;
const K = window.K = { W, H, g, BOT, TEST, t: 0, rt: 0, state: 'load', score: 0 };

// ---------- saved settings ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem('arc_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('arc_' + k, JSON.stringify(v)); } catch (e) { } }
};
K.store = store;
const opt = K.opt = Object.assign({ music: .45, sound: .7, shake: .7, speed: 1 }, store.get('opt', {}));

// ---------- maths ----------
const R = K.R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
K.RI = (a, b) => Math.floor(R(a, b + 1));
K.pick = a => a[Math.floor(Math.random() * a.length)];
K.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cl = K.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
K.lerp = (a, b, k) => a + (b - a) * k;
K.ease = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);   // smooth by time, same at any frame rate
K.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
K.ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
K.back = t => { t = cl(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };  // overshoot
K.angd = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// ---------- pictures ----------
const imgs = {}, tints = {};
function load(names) {
  return Promise.all([...new Set(names)].filter(n => !imgs[n]).map(n => new Promise(ok => {
    if (!SPR[n]) { console.error('no sprite ' + n); return ok(); }
    const im = new Image(); im.onload = im.onerror = () => ok(); im.src = 'img/' + n + '.png'; imgs[n] = im;
  })));
}
function tinted(n, c) {
  const k = n + c; if (tints[k]) return tints[k];
  const im = imgs[n], o = document.createElement('canvas'); o.width = im.width; o.height = im.height;
  const q = o.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = c; q.fillRect(0, 0, o.width, o.height);
  return tints[k] = o;
}
function multiplied(n, c) {   // colours white art but keeps its black ink, like setColor in LÖVE
  const k = n + '*' + c; if (tints[k]) return tints[k];
  const im = imgs[n], o = document.createElement('canvas'); o.width = im.width; o.height = im.height;
  const q = o.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = c; q.fillRect(0, 0, o.width, o.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(im, 0, 0);
  return tints[k] = o;
}
K.size = (n, h) => { const s = SPR[n]; return { w: s[1] * h / s[2], h }; };
// draw a sprite: h = height on screen. o: a angle, fx flip, al alpha, f frame, fps, tint, ax/ay anchor 0..1, sx/sy squash
K.spr = (n, x, y, h, o = {}) => {
  const s = SPR[n], im = imgs[n]; if (!s || !im || !im.width) return;
  const [nf, fw, fh] = s, k = h / fh;
  let f = o.f !== undefined ? o.f : Math.floor((o.t !== undefined ? o.t : K.t) * (o.fps || 8));
  f = o.once ? cl(f, 0, nf - 1) : ((f % nf) + nf) % nf;
  g.save(); g.translate(x, y); if (o.a) g.rotate(o.a);
  g.scale((o.fx ? -1 : 1) * k * (o.sx || 1), k * (o.sy || 1));
  if (o.al !== undefined) g.globalAlpha *= o.al;
  const ax = o.ax === undefined ? .5 : o.ax, ay = o.ay === undefined ? .5 : o.ay;
  g.drawImage(o.tint ? tinted(n, o.tint) : o.mul ? multiplied(n, o.mul) : im, f * (fw + 2), 0, fw, fh, -fw * ax, -fh * ay, fw, fh);
  g.restore();
};
K.frames = n => SPR[n][0];

// ---------- hand-drawn shapes: wobble a few times a second like the originals ----------
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
K.hash = hash;
K.line = (pts, o = {}) => {
  const j = o.j === undefined ? 3 : o.j, b = o.still ? 0 : Math.floor(K.rt * 5) % 3, step = o.step || 46;
  g.beginPath(); let n = (o.seed || 1) * 31 + b * 977, first = true;
  const P = o.close ? pts.concat([pts[0]]) : pts;
  for (let i = 0; i < P.length - 1; i++) {
    const [x1, y1] = P[i], [x2, y2] = P[i + 1], L = Math.hypot(x2 - x1, y2 - y1), m = Math.max(1, Math.round(L / step));
    for (let k = i ? 1 : 0; k <= m; k++) {
      if (o.close && i === P.length - 2 && k === m) break;
      const u = k / m, x = x1 + (x2 - x1) * u + (hash(++n) - .5) * 2 * j, y = y1 + (y2 - y1) * u + (hash(++n) - .5) * 2 * j;
      first ? g.moveTo(x, y) : g.lineTo(x, y); first = false;
    }
  }
  if (o.close) g.closePath();
  if (o.fill) { g.fillStyle = o.fill; g.fill(); }
  if (o.c !== null) { g.strokeStyle = o.c || '#fff'; g.lineWidth = o.w || 4; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
};
K.box = (x, y, w, h, o = {}) => K.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], Object.assign({ close: true }, o));
K.circ = (x, y, r, o = {}) => {
  const p = [], n = o.n || cl(Math.round(r / 5), 8, 40); for (let i = 0; i < n; i++) p.push([x + Math.cos(i / n * 6.283) * r, y + Math.sin(i / n * 6.283) * r]);
  K.line(p, Object.assign({ close: true, step: 999, j: Math.min(2.5, r * .06) }, o));
};
K.shade = (a, c = '#000') => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };

// ---------- words ----------
K.font = 'Chunky'; const BODY = 'Comic';
K.txt = (s, x, y, size, o = {}) => {
  s = '' + s; if (!o.font && !o.body && K.font === 'Dirty' && /\d/.test(s)) size *= .8;   // that font's 3 has a bar through it
  g.save(); g.font = `${o.font === BODY || o.body ? 'bold ' : ''}${size}px ${o.body ? BODY : (o.font || (K.font === 'Dirty' && /\d/.test(s) ? 'Chunky' : K.font))}, ${BODY}`;
  g.textAlign = o.al || 'center'; g.textBaseline = o.base || 'middle'; if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  g.translate(x, y); if (o.a) g.rotate(o.a); if (o.s) g.scale(o.s, o.s);
  if (o.max) { const m = g.measureText(s).width; if (m > o.max) g.scale(o.max / m, o.max / m); }
  if (o.out) { g.lineJoin = 'round'; g.lineWidth = o.ow || size * .22; g.strokeStyle = o.out; g.strokeText(s, 0, 0); }
  g.fillStyle = o.c || '#fff'; g.fillText(s, 0, 0); const w = g.measureText(s).width; g.restore(); return w;
};
K.wrap = (s, x, y, size, maxw, o = {}) => {
  g.save(); g.font = `${o.body === false ? '' : 'bold '}${size}px ${o.body === false ? K.font : BODY}, ${BODY}`;
  const out = []; for (const para of s.split('\n')) { let l = ''; for (const w of para.split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > maxw && l) { out.push(l); l = w; } else l = t; } out.push(l); }
  g.restore(); out.forEach((l, i) => K.txt(l, x, y + i * size * 1.25, size, Object.assign({ body: true }, o))); return out.length * size * 1.25;
};

// ---------- sound ----------
let ac, master, buf = {}, music, muted = BOT || TEST;
function audio() {
  if (muted || ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination);
}
const pool = {};
K.snd = (n, v = 1, r = 1) => {
  if (muted || !SND[n] || opt.sound <= 0) return;
  const p = pool[n] || (pool[n] = { a: [], i: 0, t: 0 }), now = performance.now(); if (now - p.t < 35) return; p.t = now;   // no machine-gun stacking
  let a = p.a[p.i]; if (!a) { a = p.a[p.i] = new Audio('snd/' + n + '.' + SND[n]); } p.i = (p.i + 1) % 5;
  a.volume = cl(v * opt.sound, 0, 1); a.preservesPitch = false; a.playbackRate = cl(r * R(.93, 1.07), .4, 3); a.currentTime = 0; a.play().catch(() => { });
};
function playMusic(n) {
  if (muted || !n) return; if (!music) { music = new Audio('snd/' + n + '.' + SND[n]); music.loop = true; } music.volume = opt.music * .6; if (opt.music > 0) music.play().catch(() => { });
}

// ---------- input ----------
const keys = {}, hit = {}; const m = K.m = { x: W / 2, y: H / 2, down: false, hit: false, up: false, rhit: false, moved: 0 };
const map = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'act', Enter: 'ok', Escape: 'esc', KeyP: 'esc', KeyR: 'retry', KeyM: 'mute', KeyE: 'e', KeyQ: 'q', Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4' };
addEventListener('keydown', e => { const k = map[e.code]; if (!k) return; e.preventDefault(); if (!keys[k]) hit[k] = true; keys[k] = true; audio(); });
addEventListener('keyup', e => { const k = map[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; m.down = false; if (K.state === 'play' && !BOT && !TEST) K.state = 'pause'; });
K.key = k => !!keys[k]; K.hit = k => !!hit[k];
const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
let stick = null; K.touch = false; K.act2 = false;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio(); const [x, y] = pos(e);
  if (e.pointerType === 'touch') {
    K.touch = true;
    if (G && G.stick && K.state === 'play' && x < W * .42 && !stick) { stick = { id: e.pointerId, x, y, dx: 0, dy: 0 }; return; }
    if (G && G.touchAct && K.state === 'play' && Math.hypot(x - 1190, y - 620) < 74) { hit.act = true; return; }
  }
  if (e.button === 2) { m.rhit = true; m.x = x; m.y = y; return; }
  m.x = x; m.y = y; m.down = m.hit = m.ui = true; m.moved = K.rt; try { cv.setPointerCapture(e.pointerId); } catch (_) { }
});
addEventListener('pointermove', e => { const [x, y] = pos(e); if (stick && e.pointerId === stick.id) { stick.dx = x - stick.x; stick.dy = y - stick.y; return; } m.x = x; m.y = y; m.moved = K.rt; });
const upf = e => { if (stick && e.pointerId === stick.id) { stick = null; return; } if (e.button === 2) return; if (m.down) m.up = true; m.down = false; };
addEventListener('pointerup', upf); addEventListener('pointercancel', upf);
cv.addEventListener('contextmenu', e => e.preventDefault());
K.mv = () => {   // movement as a vector of length 0..1
  if (K.botmv) return K.botmv;
  let x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  if (stick) { x = stick.dx / 60; y = stick.dy / 60; }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y };
};

// for the self-playing demo
K.press = k => { hit[k] = true; };
K.click = (x, y) => { m.x = x; m.y = y; m.hit = true; };
K.hold = k => { for (const q of ['up', 'down', 'left', 'right', 'act']) keys[q] = q === k; };

// ---------- juice ----------
let parts = [], pops = [], rings = [], trauma = 0, stopT = 0, slow = 1, slowT = 0;
K.shake = a => { trauma = Math.min(1, trauma + a); };
K.stop = s => { stopT = Math.max(stopT, s); };
K.slow = (k, s) => { slow = k; slowT = s; };
K.burst = (x, y, n, c = '#fff', o = {}) => {
  for (let i = 0; i < n && parts.length < 500; i++) {
    const a = o.a !== undefined ? o.a + R(-1, 1) * (o.spread || .5) : R(6.283), v = R(.25, 1) * (o.v || 320), l = R(.5, 1) * (o.life || .55);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l, L: l, r: R(.4, 1) * (o.r || 7), c: Array.isArray(c) ? K.pick(c) : c, g: o.g || 0, spr: o.spr, a: R(6), va: R(-9, 9) });
  }
};
K.pop = (s, x, y, c = '#fff', size = 30) => { if (pops.length > 24) pops.shift(); pops.push({ s: '' + s, x: x + R(-8, 8), y, c, size, t: 0, a: R(-.12, .12) }); };
K.ring = (x, y, r, c = '#fff', d = .35, w = 7) => rings.push({ x, y, r, c, t: 0, d, w });
let anims = [];
K.fx = (n, x, y, h, fps = 22, o = {}) => anims.push(Object.assign({ n, x, y, h, fps, t: 0 }, o));
K.boom = (x, y, r = 90) => { K.fx('fx_explosion', x, y, r * 2.3, 24, { a: R(6) }); K.ring(x, y, r * 1.2, '#ffd23c'); K.burst(x, y, 16, ['#ffd23c', '#ff7a1a', '#fff'], { v: r * 5 }); K.shake(.3); K.snd('boom', .9); };
function juice(dt) {
  for (const p of parts) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= Math.exp(-2.6 * dt); if (!p.g) p.vy *= Math.exp(-2.6 * dt); p.a += p.va * dt; }
  parts = parts.filter(p => p.l > 0);
  for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < .95);
  for (const p of rings) p.t += dt; rings = rings.filter(p => p.t < p.d);
  for (const p of anims) p.t += dt; anims = anims.filter(p => p.t * p.fps < K.frames(p.n));
}
K.drawFx = () => {   // call inside the game's own camera if it has one
  for (const p of anims) K.spr(p.n, p.x, p.y, p.h, { t: p.t, fps: p.fps, once: true, a: p.a, tint: p.tint });
  for (const p of rings) { const u = p.t / p.d; g.globalAlpha = 1 - u; g.lineWidth = p.w * (1 - u) + 1; g.strokeStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - Math.pow(1 - u, 3)), 0, 6.3); g.stroke(); }
  for (const p of parts) {
    const k = p.l / p.L; g.globalAlpha = Math.min(1, k * 2);
    if (p.spr) { K.spr(p.spr, p.x, p.y, p.r * 4, { a: p.a, f: 0 }); continue; }
    g.fillStyle = p.c; const r = p.r * k; g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.beginPath(); g.moveTo(r * 1.7, 0); g.lineTo(0, r * .7); g.lineTo(-r * 1.9, 0); g.lineTo(0, -r * .7); g.fill(); g.restore();
  }
  g.globalAlpha = 1;
  for (const p of pops) K.txt(p.s, p.x, p.y - 46 * (1 - Math.pow(1 - p.t, 3)), p.size, { font: 'Chunky', c: p.c, out: '#000', a: p.a, s: K.back(p.t * 6) * (p.t > .75 ? (0.95 - p.t) / .2 : 1) });
};
K.fxClear = () => { parts = []; pops = []; rings = []; anims = []; trauma = 0; stopT = 0; slowT = 0; };

// ---------- buttons ----------
K.btn = (id, label, x, y, w, h, o = {}) => {
  const over = !K.touch && Math.abs(m.x - x) < w / 2 && Math.abs(m.y - y) < h / 2, s = over ? 1.05 : 1;
  g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
  K.line([[-w / 2, -h / 2 + 4], [w / 2 - 6, -h / 2], [w / 2, h / 2 - 5], [-w / 2 + 7, h / 2]], { close: true, fill: over || o.on ? (o.hot || G.hot || '#fff') : '#000', c: '#fff', w: 4, seed: x + y });
  K.txt(label, 0, 2, o.size || h * .48, { c: over || o.on ? '#000' : '#fff', max: w - 26 }); g.restore();
  const hitIt = m.ui && Math.abs(m.x - x) < w / 2 && Math.abs(m.y - y) < h / 2; if (hitIt) { K.snd('click', 1); m.ui = m.hit = false; } return hitIt;
};
function slider(k, label, y, a, b) {
  const x0 = 560, x1 = 900, v = opt[k]; K.txt(label, 530, y, 26, { al: 'right', body: true });
  K.line([[x0, y], [x1, y]], { w: 5, c: '#777', seed: y }); const x = x0 + (v - a) / (b - a) * (x1 - x0);
  K.line([[x0, y], [x, y]], { w: 9, c: G.hot, seed: y }); K.circ(x, y, 15, { fill: '#fff', c: '#000', w: 4, still: true });
  if (m.down && Math.abs(m.y - y) < 24 && m.x > x0 - 30 && m.x < x1 + 30) { opt[k] = cl(a + (m.x - x0) / (x1 - x0) * (b - a), a, b); store.set('opt', opt); if (music) { music.volume = opt.music * .6; opt.music > .01 ? music.play().catch(() => { }) : music.pause(); } }
}

// ---------- the loop ----------
let G, over = null, overT = 0, titleT = 0, best = 0;
K.game = def => {
  G = def; K.def = def; K.font = def.font || 'Chunky'; G.hot = def.hot || '#ffd23c'; document.title = def.name;
  best = store.get('best_' + def.id, 0);
  const fonts = ['Chunky', 'Comic', 'Dirty', 'Nick', 'Sketch', 'Wild'].map(f => document.fonts.load('20px ' + f).catch(() => 0));
  const common = ['fx_explosion', 'fx_hit1', 'fx_hit2', 'fx_pow'];
  Promise.all([load(def.sprites.concat(common)), ...fonts]).then(() => { K.state = 'title'; K.ready = true; if (BOT) begin(); });
};
function begin() {
  over = null; K.score = 0; K.t = 0; K.fxClear(); K.botmv = null; K.state = 'play'; G.start(); playMusic(G.music); K.snd('swish2', .5);
}
K.begin = begin;
// o: win, title, line (one plain sentence), tip
K.over = o => {
  if (K.state !== 'play') return; over = o; overT = 0; K.state = 'over'; const s = Math.floor(K.score);
  over.best = s > best; if (over.best) { best = s; if (!BOT && !TEST) store.set('best_' + G.id, s); }
  K.snd(o.win ? 'powerup' : (o.snd || 'death'), .9); K.runs = (K.runs || 0) + 1; K.last = { win: !!o.win, score: s, title: o.title };
  if (!BOT && !TEST) store.set('plays_' + G.id, store.get('plays_' + G.id, 0) + 1);
};
function tick(dt) {
  K.rt += dt;
  if (K.state === 'play') {
    if (hit.esc) { K.state = 'pause'; hit.esc = false; } else {
      if (stopT > 0) { stopT -= dt; } else {
        let d = dt * opt.speed; if (slowT > 0) { slowT -= dt; d *= slow; }
        K.dt = d; K.t += d; if (BOT && G.bot) G.bot(d); G.update(d); juice(d);
      }
    }
  } else if (K.state === 'over') { overT += dt; juice(dt); if (G.after) G.after(dt); if (BOT && overT > (TEST ? .1 : 1.6)) begin(); }
  trauma = Math.max(0, trauma - dt * 1.9);
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (K.state === 'load') { K.txt('unpacking drawings', W / 2, H / 2, 30, { body: true }); return; }
  if (K.state === 'title') { title(); return; }
  g.save(); const s = trauma * trauma * 26 * opt.shake; if (s > .2 && K.state !== 'pause') { g.translate(R(-s, s), R(-s, s)); g.rotate(R(-s, s) * .0009); }
  G.draw(); g.restore();
  if (K.touch && K.state === 'play') {
    if (stick) { g.globalAlpha = .4; K.circ(stick.x, stick.y, 60, { w: 3 }); K.circ(stick.x + cl(stick.dx, -60, 60), stick.y + cl(stick.dy, -60, 60), 26, { fill: '#fff' }); g.globalAlpha = 1; }
    if (G.touchAct) { g.globalAlpha = .6; K.circ(1190, 620, 58, { fill: '#000' }); K.txt(G.touchAct, 1190, 622, 24, { max: 100 }); g.globalAlpha = 1; }
  }
  if (K.state === 'pause') pause(); if (K.state === 'over') overScreen();
}
function title() {
  titleT += 1 / 60; g.save(); G.title(titleT); g.restore();
  const y = 596, n = G.how.length, y0 = 566 - n * 40, L = g.createLinearGradient(0, 0, 760, 0); L.addColorStop(0, 'rgba(0,0,0,.8)'); L.addColorStop(.7, 'rgba(0,0,0,.6)'); L.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = L; g.fillRect(0, y0 - 74, 760, 250);
  if (G.tag) K.txt(G.tag, 76, y0 - 44, 28, { al: 'left', body: true, out: '#000', ow: 8, max: 640 });
  G.how.forEach((h, i) => { const yy = y0 + i * 40, w = K.txt(h[0], 76, yy, 24, { al: 'left', c: G.hot, body: true, out: '#000', ow: 8 }); K.txt(h[1], 76 + w + 14, yy, 23, { al: 'left', body: true, out: '#000', ow: 8, max: 570 - w }); });
  if (best) K.txt('best ' + best, 420, y + 40, 28, { al: 'left', out: '#000', c: '#fff' });
  if (K.btn('go', 'play', 206, y + 38, 260, 84, { a: -.03, on: Math.sin(titleT * 4) > 0, size: 50 }) || hit.act || hit.ok) begin();
  if (K.btn('back', 'arcade', W - 110, 44, 170, 50, { a: .02 }) || hit.esc) location.href = 'index.html#' + G.id;
}
function pause() {
  K.shade(.8); K.txt('paused', 470, 130, 84, { a: -.04 });
  slider('music', 'music', 230, 0, 1); slider('sound', 'sounds', 284, 0, 1); slider('shake', 'screen shake', 338, 0, 1.5); slider('speed', 'game speed', 392, .6, 1.4);
  K.txt(opt.speed.toFixed(2) + 'x', 930, 392, 24, { al: 'left', body: true });
  if (K.btn('r', 'keep going', 500, 500, 300, 76, { a: -.02, on: 1 }) || hit.esc || hit.act) K.state = 'play';
  if (K.btn('s', 'start over', 790, 520, 220, 58, { a: .02 })) begin();
  if (K.btn('q', 'arcade', 1000, 500, 150, 58, { a: -.015 })) location.href = 'index.html#' + G.id;
}
function overScreen() {
  const u = K.back((overT - .45) * 3); if (overT < .45) return; K.shade(Math.min(.82, (overT - .45) * 3));
  g.save(); g.translate(0, (1 - u) * -260);
  K.txt(over.title || (over.win ? 'you did it' : 'dead'), 640, 176, 96, { a: -.03, c: over.win ? G.hot : '#fff', max: 1100, out: '#000' });
  K.wrap(over.line || '', 640, 278, 29, 860); g.restore();
  const sc = Math.floor(K.score); K.txt((G.unit ? '' : 'score ') + Math.floor(sc * Math.min(1, (overT - .45) * 1.6)) + (G.unit || ''), 640, 400, 66, { c: G.hot });
  K.txt(over.best ? 'your best yet' : 'best ' + best + (G.unit || ''), 640, 452, 26, { body: true });
  if (over.tip) K.wrap('Tip: ' + over.tip, 640, 505, 25, 860, { c: '#cfcfcf' });
  if (overT > .7) {
    if (K.btn('a', 'again', 560, 622, 250, 80, { a: -.02, on: 1, size: 44 }) || hit.act || hit.retry || hit.ok) begin();
    if (K.btn('q', 'arcade', 800, 626, 170, 62, { a: .02 }) || hit.esc) location.href = 'index.html#' + G.id;
  }
}
function endInput() { for (const k in hit) hit[k] = false; m.hit = m.up = m.rhit = false; }
if (TEST) {   // stepped by hand from a test or a recorder
  K.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { tick(dt); endInput(); } draw(); };
  K.redraw = draw;
} else {
  let last = performance.now(), acc = 0; const loop = now => {
    requestAnimationFrame(loop); if (hit.mute) { opt.music = opt.music > 0 ? 0 : .45; opt.sound = opt.music ? .7 : 0; store.set('opt', opt); if (music) opt.music ? (music.volume = opt.music * .6, music.play()) : music.pause(); }
    acc += Math.min(.1, (now - last) / 1000); last = now; let did = false;
    while (acc >= 1 / 60) { tick(1 / 60); acc -= 1 / 60; did = true; if (acc >= 1 / 60 && K.state === 'play') endInput(); }
    if (did) { draw(); endInput(); m.ui = false; }
  }; requestAnimationFrame(loop);
}
function fit() { const s = Math.min(innerWidth / W, innerHeight / H); cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; const d = Math.min(2, (window.devicePixelRatio || 1) * s); cv.style.imageRendering = 'auto'; }
addEventListener('resize', fit); fit();
})();

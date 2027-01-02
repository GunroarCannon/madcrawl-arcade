// Shared kit for every arcade game: drawing, sound, input, menus, juice.
// A game is an object handed to K.game({...}); see any file in games/.
// The browser and the Godot app both run this file and games/*.js. In Godot, window.HOST is set and
// the menus (title, pause, pick one of three, the end) are Godot scenes fed by K.ui() and K.cmd().
(() => {
const W = 1280, H = 720, Q = new URLSearchParams(location.search);
const BOT = Q.has('bot'), TEST = Q.has('test'), HOST = window.HOST;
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
    const im = new Image(); im.onload = im.onerror = () => ok(); im.src = 'img/' + n + '.' + (SPR[n][3] || 'png'); imgs[n] = im;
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
// Three jobs: the game's own loud face for big names, Head for numbers, buttons and labels, Body for anything you read.
K.font = 'Chunky'; const BODY = 'Body', HEAD = 'Head', face = (s, size) => size >= 44 && !(K.font === 'Dirty' && /\d/.test(s)) ? K.font : HEAD;
K.txt = (s, x, y, size, o = {}) => {
  s = '' + s; if (size >= 44 && K.font === 'Dirty' && !o.font && !o.body) s = s.replace(/[BC]/g, c => c.toLowerCase());   // its B and C are blots
  g.save(); g.font = `${size}px ${o.body ? BODY : o.font || face(s, size)}, ${BODY}`;
  g.textAlign = o.al || 'center'; g.textBaseline = o.base || 'middle'; if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  g.translate(x, y); if (o.a) g.rotate(o.a); if (o.s) g.scale(o.s, o.s);
  if (o.max) { const m = g.measureText(s).width; if (m > o.max) g.scale(o.max / m, o.max / m); }
  if (o.out) { g.lineJoin = 'round'; g.lineWidth = o.ow || size * .22; g.strokeStyle = o.out; g.strokeText(s, 0, 0); }
  if (size >= 44 && /px Dirty/.test(g.font)) { g.lineJoin = 'round'; g.lineWidth = size * .025; g.strokeStyle = o.c || '#fff'; g.strokeText(s, 0, 0); }   // that face is a thin scratch, so it gets a fatter nib
  g.fillStyle = o.c || '#fff'; g.fillText(s, 0, 0); const w = g.measureText(s).width; g.restore(); return w;
};
K.wrap = (s, x, y, size, maxw, o = {}) => {
  g.save(); g.font = `${size}px ${o.body === false ? face(s, size) : BODY}, ${BODY}`;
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
const map = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'act', Enter: 'ok', Escape: 'esc', KeyP: 'esc', KeyR: 'retry', KeyM: 'mute', KeyE: 'e', KeyQ: 'q', Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5', Digit6: '6', Digit7: '7', Digit8: '8', Digit0: '0' };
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
    if (K.pad) { m.x = x; m.y = y; m.down = m.hit = m.ui = true; m.moved = K.rt; return; }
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
  if (stick) { x = stick.dx / 60; y = stick.dy / 60; } else if (K.pad && (K.pad.x || K.pad.y)) { x = K.pad.x; y = K.pad.y; }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y };
};

// for the self-playing demo
K.press = k => { hit[k] = true; };
K.push = (k, v) => { audio(); if (k === 'mouse') { if (v) m.hit = true; else if (m.down) m.up = true; m.down = v; return; } if (v && !keys[k]) hit[k] = true; keys[k] = v; };   // the touch deck's buttons
K.wake = () => audio();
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
// Menu pieces, all cut from the same inked plate: two corners sawn off, a tab nailed on top, slashes for filler.
const cut = (x, y, w, h, c) => [[x + c, y], [x + w, y + 3], [x + w - 2, y + h - c], [x + w - c, y + h], [x + 4, y + h - 2], [x, y + c]];
K.plate = (x, y, w, h, o = {}) => {
  const c = o.cut || 26, s = o.seed || 5; g.globalAlpha = .55; g.fillStyle = '#000'; g.fillRect(x + 12, y + 14, w, h); g.globalAlpha = 1;
  K.line(cut(x, y, w, h, c), { close: true, fill: '#0b0b0d', c: '#fff', w: 6, seed: s, j: 2.5 });
  K.line([[x + w * .55, y + h - 13], [x + w - c - 8, y + h - 13], [x + w - 14, y + h - c - 8], [x + w - 14, y + h * .55]], { c: G.hot, w: 4, seed: s + 1, j: 1.5 });
  K.line([[x + 13, y + h * .36], [x + 13, y + c + 7], [x + c + 7, y + 13], [x + w * .2, y + 13]], { c: G.hot, w: 4, seed: s + 2, j: 1.5 });
  if (o.tab) {
    g.save(); g.font = `34px ${HEAD}`; const tw = Math.min(w - 90, g.measureText(o.tab).width) + 64, tx = o.al === 'mid' ? x + w / 2 - tw / 2 : x + 44; g.restore();
    K.line([[tx, y - 30], [tx + tw, y - 33], [tx + tw - 22, y + 22], [tx + 20, y + 24]], { close: true, fill: G.hot, c: '#fff', w: 5, seed: s + 3, j: 2 }); K.txt(o.tab, tx + tw / 2, y - 4, 34, { font: HEAD, c: '#000', max: tw - 52 });
  }
};
// a bar made of slashes, filled up to u
K.slashes = (x, y, w, h, u, c = G.hot) => {
  const n = Math.max(3, Math.round(w / 17)), d = w / n; for (let i = 0; i < n; i++) { const a = x + i * d, on = (i + .5) / n <= u; g.fillStyle = on ? c : '#35353a'; g.beginPath(); g.moveTo(a + h * .42, y); g.lineTo(a + h * .42 + d * .6, y + (i % 3 - 1)); g.lineTo(a + d * .6, y + h); g.lineTo(a, y + h + (i % 2)); g.fill(); }
};
// a key on a keyboard, or a word when it is not one
K.cap = (s, x, y, size = 21) => {
  g.save(); g.font = `${size}px ${HEAD}`; const w = Math.max(size * 1.7, g.measureText(s).width + size * 1.05); g.restore();
  K.line([[x, y - size * .78], [x + w, y - size * .84], [x + w + 2, y + size * .86], [x - 1, y + size * .82]], { close: true, fill: '#fff', c: '#fff', w: 3, seed: x + y, j: 1.5 }); g.fillStyle = G.hot; g.fillRect(x + 2, y + size * .58, w - 3, size * .26);
  K.txt(s, x + w / 2, y - size * .1, size, { font: HEAD, c: '#000' }); return w;
};
const ICON = {   // drawn in a box from -1 to 1
  play: [[-.6, -.85], [.85, 0], [-.6, .85]], back: [[.8, -.3], [0, -.3], [0, -.85], [-.9, 0], [0, .85], [0, .3], [.8, .3]], lock: [[-.7, -.1], [-.45, -.1], [-.45, -.6], [-.2, -.9], [.2, -.9], [.45, -.6], [.45, -.1], [.7, -.1], [.7, .9], [-.7, .9]],
  again: [[-.9, -.1], [-.5, -.75], [.25, -.85], [.5, -1.1], [.9, -.1], [-.05, -.2], [.15, -.45], [-.25, -.4], [-.45, 0], [-.3, .4], [.2, .5], [.7, .25], [.8, .6], [.2, .95], [-.5, .8]]
};
K.icon = (n, x, y, s, c = '#fff') => { K.line(ICON[n].map(p => [x + p[0] * s, y + p[1] * s]), { close: true, fill: c, c, w: s * .16, j: s * .05, step: 999, seed: 3, still: 1 }); if (n === 'lock') K.circ(x, y + s * .35, s * .17, { fill: '#000', c: '#000', w: 1, still: 1 }); };
// n: 1 bronze, 2 silver, 3 gold
K.ticket = (x, y, w, h, n) => { const a = w / 2, b = h / 2; K.line([[x - a, y - b], [x + a, y - b + 2], [x + a, y - 8], [x + a - 9, y], [x + a, y + 8], [x + a - 2, y + b], [x - a, y + b - 2], [x - a, y + 8], [x - a + 9, y], [x - a, y - 8]], { close: true, fill: '#ffdc4a', c: '#fff', w: 4, seed: 5 }); K.line([[x + a * .42, y - b + 9], [x + a * .42, y + b - 9]], { c: '#000', w: 3, seed: 2, still: true }); K.txt('+' + n, x - a * .22, y + 2, h * .7, { font: HEAD, c: '#000' }); };
K.medal = (x, y, r, n, got) => {
  const c = got ? MC[n - 1] : '#2a2a2e', dk = got ? ['#8a4e22', '#8f9aa8', '#b8860b'][n - 1] : '#1a1a1d', ink = got ? '#fff' : '#66666c';
  K.line([[x - r * .62, y - r * 1.95], [x, y - r * 1.95], [x + r * .1, y - r * .6], [x - r * .32, y - r * .6]], { close: true, fill: dk, c: ink, w: 3.5, j: 1, seed: n }); K.line([[x, y - r * 1.95], [x + r * .62, y - r * 1.95], [x + r * .32, y - r * .6], [x - r * .1, y - r * .6]], { close: true, fill: c, c: ink, w: 3.5, j: 1, seed: n + 4 });
  const p = []; for (let i = 0; i < 20; i++) { const q = i % 2 ? r * .84 : r, a = i / 20 * 6.283; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } K.line(p, { close: true, fill: dk, c: ink, w: 4, j: 1, step: 999, seed: n + 8 }); K.circ(x, y, r * .62, { fill: c, c: got ? '#000' : ink, w: 2.5 }); K.txt('I'.repeat(n), x, y + r * .05, r * .78, { font: HEAD, c: got ? '#000' : ink });
};
K.btn = (id, label, x, y, w, h, o = {}) => {
  const over = !o.lock && !K.touch && Math.abs(m.x - x) < w / 2 && Math.abs(m.y - y) < h / 2, s = over ? 1.06 : 1, lit = over || o.on, c = Math.min(18, h * .3), ic = o.icon, sz = o.size || h * .5;
  g.save(); g.translate(x, y); g.rotate(over ? 0 : o.a || 0); g.scale(s, s); g.globalAlpha = .6; g.fillStyle = '#000'; g.fillRect(-w / 2 + 6, -h / 2 + 9, w, h); g.globalAlpha = 1;
  K.line(cut(-w / 2, -h / 2, w, h, c), { close: true, fill: lit ? (o.hot || G.hot || '#fff') : '#0b0b0d', c: o.lock ? '#66666c' : '#fff', w: h > 56 ? 5 : 4, seed: x + y, j: 2 });
  if (!lit && !o.lock) K.line([[w / 2 - 9, 0], [w / 2 - 9, h / 2 - c - 3], [w / 2 - c - 3, h / 2 - 9], [w / 5, h / 2 - 9]], { c: o.hot || G.hot, w: 3, seed: x, j: 1 });
  const col = o.lock ? '#77777d' : lit ? '#000' : '#fff'; if (ic) { g.font = `${sz}px ${HEAD}`; const tw = Math.min(w - 34 - sz, g.measureText(label).width), ix = -(tw + sz * .95) / 2 + sz * .32; K.icon(ic, ix, 0, sz * .32, col); K.txt(label, ix + sz * .6, 2, sz, { font: HEAD, al: 'left', c: col, max: w - 34 - sz }); } else K.txt(label, 0, 2, sz, { font: HEAD, c: col, max: w - 26 });
  g.restore(); const hitIt = !o.lock && m.ui && Math.abs(m.x - x) < w / 2 && Math.abs(m.y - y) < h / 2; if (hitIt) { K.snd('click', 1); m.ui = m.hit = false; } return hitIt;
};
function slider(k, label, y, a, b) {
  const x0 = 590, x1 = 860, v = opt[k]; K.txt(label, 560, y + 2, 29, { al: 'right', font: HEAD }); K.slashes(x0, y - 15, x1 - x0, 30, (v - a) / (b - a)); K.txt(k === 'speed' ? v.toFixed(2) + 'x' : Math.round(v * 100) + '%', 884, y + 2, 27, { al: 'left', font: HEAD, c: G.hot });
  if (m.down && m.x > x0 - 30 && m.x < x1 + 30 && Math.abs(m.y - y) < 27) { const q = cl((m.x - x0) / (x1 - x0), 0, 1); opt[k] = +(a + (b - a) * q).toFixed(2); store.set('opt', opt); if (music) music.volume = opt.music * .6; }
}

// ---------- pick one of three ----------
// A game lists its upgrades as up: { id: { n: name, d: what it does, s: sprite, max: how many you can hold, now() {} } },
// calls K.offer(heading, then) between stages, and asks K.has('id') how many it holds.
K.up = {}; let choice = null; K.has = k => K.up[k] || 0;
// skip: a label for turning all three down, for games that let you (the Godot app reads it from K.ui().choice.skip)
K.offer = (head, then, skip) => {
  const list = G.up, left = K.shuffle(Object.keys(list).filter(k => (K.up[k] || 0) < (list[k].max || 1))).slice(0, 3);
  if (!left.length || K.state !== 'play') return then && then();
  choice = { list, left, head, then, t: 0, sel: -1, skip: skip || '' }; K.state = 'choose'; K.snd('swish2', .6);
};
K.skip = () => { if (K.state !== 'choose' || !choice.skip || choice.t < .3) return; const c = choice; choice = null; K.state = 'play'; K.snd('no', .6); if (c.then) c.then(); };
K.take = i => {
  if (K.state !== 'choose' || choice.t < .3 || !choice.left[i]) return; const c = choice, k = c.left[i], u = c.list[k];
  K.up[k] = (K.up[k] || 0) + 1; (K.took = K.took || []).push(k); choice = null; K.state = 'play'; K.snd('item', .9); if (u.now) u.now(); if (c.then) c.then(); K.pop(u.n, 640, 300, G.hot, 46);
};
function choosing(dt) {
  const c = choice, n = c.left.length; c.t += dt; if (BOT) { if (c.t > (TEST ? .31 : 1.4)) { const i = G.botPick ? G.botPick(c.left, c.list) : K.RI(0, n - 1); i < 0 && c.skip ? K.skip() : K.take(Math.max(0, i)); } return; }
  for (let i = 0; i < n; i++) if (hit['' + (i + 1)]) return K.take(i);
  if (c.skip && hit['0']) return K.skip();
  if (hit.left) c.sel = (c.sel + n + (c.sel < 0 ? 0 : -1)) % n; if (hit.right) c.sel = (c.sel + 1) % n; if ((hit.act || hit.ok) && c.sel >= 0) K.take(c.sel);
}
function choiceScreen() {
  const c = choice, n = c.left.length; K.shade(Math.min(.8, c.t * 5)); K.txt(c.head, 640, 108, 58, { a: -.02, font: HEAD, c: G.hot, out: '#000', max: 1100, s: K.back(c.t * 4) });
  c.left.forEach((k, i) => {
    const u = c.list[k], x = 640 + (i - (n - 1) / 2) * 352, e = K.back((c.t - .06 - i * .07) * 3.2), over = c.sel === i || !K.touch && Math.abs(m.x - x) < 156 && Math.abs(m.y - 390) < 196; if (c.t < .06 + i * .07) return;
    g.save(); g.translate(x, 392 + (1 - e) * 420 - (over ? 14 : 0)); g.rotate(over ? 0 : [-.025, .014, .03][i]); g.scale(over ? 1.04 : 1, over ? 1.04 : 1);
    K.plate(-150, -188, 300, 376, { seed: i * 7 + 3 }); if (over) K.line(cut(-150, -188, 300, 376, 26), { close: true, c: G.hot, w: 9, seed: i * 7 + 3, j: 2.5 }); K.circ(0, -94, 78, { fill: '#1d1d21', c: '#4a4a50', w: 4, seed: i });
    if (u.s && SPR[u.s]) { const [, w, h] = SPR[u.s], q = Math.min(124 / h, 130 / w) * h; K.spr(u.s, 0, -94, q, { f: 0, a: Math.sin(K.rt * 3 + i) * .05 }); }
    K.line([[-134, 6], [136, 2], [128, 50], [-126, 52]], { close: true, fill: over ? '#fff' : G.hot, c: '#fff', w: 4, seed: i + 20, j: 1.5 }); K.txt(u.n, 0, 28, 34, { font: HEAD, c: '#000', max: 244 }); K.wrap(u.d, 0, 78, 20, 250, { c: '#f0f0f0' });
    if (!K.touch) K.cap(i + 1 + '', -18, 188, 21); if (K.up[k]) K.txt('you have ' + K.up[k], 0, 158, 20, { font: HEAD, c: G.hot }); g.restore();
    if (m.ui && Math.abs(m.x - x) < 156 && Math.abs(m.y - 390) < 196 && c.t > .3) { m.ui = m.hit = false; c.click = i; }
  });
  if (c.click >= 0) K.take(c.click);
  if (c.skip && c.t > .3 && K.btn('skip', c.skip, 640, 650, 260, 56, { icon: 'back', a: .015 })) K.skip();
  if (c.skip && !K.touch) K.cap('0', 790, 650, 19);
}

// ---------- harder levels and medals ----------
// Winning opens the next level. Games run 8% faster a level; turn based ones (turns: true) read K.hard themselves.
const LEVEL = ['normal', 'hard', 'harder', 'cruel'], MEDAL = ['bronze', 'silver', 'gold'], MC = ['#d08a4a', '#dfe6ee', '#ffd23c'];
K.hard = 0; const open = () => TEST ? 3 : store.get('open_' + G.id, 0);
function setHard(n) { K.hard = cl(n, 0, open()); if (!TEST) store.set('hard_' + G.id, K.hard); }
const goals = () => (window.LIST && LIST.games[G.id] || {}).goals || [];
const medal = s => { let n = 0; for (const q of goals()) if (s >= q) n++; return n; };   // 0 none, 3 gold

// ---------- the loop ----------
let G, over = null, overT = 0, titleT = 0, best = 0;
K.game = def => {
  G = def; K.def = def; K.font = def.font || 'Chunky'; G.hot = def.hot || '#ffd23c'; document.title = def.name;
  best = store.get('best_' + def.id, 0); setHard(+(Q.get('hard') ?? store.get('hard_' + def.id, 0)));
  const fonts = ['Head', 'Body', 'Chunky', 'Dirty', 'Nick', 'Sketch', 'Wild'].map(f => document.fonts.load('20px ' + f).catch(() => 0));
  const common = ['fx_explosion', 'fx_hit1', 'fx_hit2', 'fx_pow'];
  Promise.all([load(def.sprites.concat(common, Object.values(def.up || {}).map(u => u.s))), ...fonts]).then(() => { K.state = 'title'; K.ready = true; if (BOT) begin(); });
};
function begin() {
  if (!BOT && !TEST && window.LEDGER) LEDGER.start(G.id, K.hard); over = null; K.score = 0; K.t = 0; K.fxClear(); K.botmv = null; K.up = {}; K.took = []; choice = null; K.state = 'play'; G.start(); playMusic(G.music); K.snd('swish2', .5);
}
K.begin = begin;
// o: win, title, line (one plain sentence), tip
K.over = o => {
  if (K.state !== 'play') return; over = o; overT = 0; K.state = 'over'; if (K.hard && !G.unit) K.score *= 1 + K.hard * .25; const s = Math.floor(K.score);
  over.medal = medal(s); over.next = goals()[over.medal]; if (o.win && K.hard === open() && K.hard < 3) { over.opened = LEVEL[K.hard + 1]; if (!BOT && !TEST) store.set('open_' + G.id, K.hard + 1); }
  const was = best; over.best = s > best; if (over.best) { best = s; if (!BOT && !TEST) store.set('best_' + G.id, s); }
  K.snd(o.win ? 'powerup' : (o.snd || 'death'), .9); K.runs = (K.runs || 0) + 1; K.last = { win: !!o.win, score: s, title: o.title };
  if (!BOT && !TEST) { store.set('plays_' + G.id, store.get('plays_' + G.id, 0) + 1); if (window.LEDGER) over.got = LEDGER.finish({ score: s, win: !!o.win, before: was, secs: K.t, stats: K.stats ? K.stats() : {}, ups: K.took }); }
};
function tick(dt) {
  K.rt += dt; if (K.pad && K.pad.aim && G && G.at) { const p = G.at(); m.x = p[0] + K.pad.ax * 260; m.y = p[1] + K.pad.ay * 260; m.moved = K.rt; }
  if (K.state === 'play') {
    if (hit.esc) { K.state = 'pause'; hit.esc = false; } else {
      if (stopT > 0) { stopT -= dt; } else {
        let d = dt * opt.speed * (G.turns ? 1 : 1 + K.hard * .08); if (slowT > 0) { slowT -= dt; d *= slow; }
        K.dt = d; K.t += d; if (BOT && G.bot) G.bot(d); G.update(d); juice(d);
      }
    }
  } else if (K.state === 'choose') choosing(dt); else if (K.state === 'over') { overT += dt; juice(dt); if (G.after) G.after(dt); if (BOT && !K.stay && overT > (TEST ? .1 : 1.6)) begin(); }
  trauma = Math.max(0, trauma - dt * 1.9);
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (K.state === 'load') { K.txt('unpacking drawings', W / 2, H / 2, 30, { body: true }); return; }
  if (K.state === 'title') { if (HOST) { titleT += 1 / 60; g.save(); G.title(titleT); g.restore(); } else title(); return; }
  g.save(); const s = trauma * trauma * 26 * opt.shake; if (s > .2 && K.state !== 'pause') { g.translate(R(-s, s), R(-s, s)); g.rotate(R(-s, s) * .0009); }
  G.draw(); g.restore();
  if (K.touch && !K.pad && K.state === 'play') {
    if (stick) { g.globalAlpha = .4; K.circ(stick.x, stick.y, 60, { w: 3 }); K.circ(stick.x + cl(stick.dx, -60, 60), stick.y + cl(stick.dy, -60, 60), 26, { fill: '#fff' }); g.globalAlpha = 1; }
    if (G.touchAct) { g.globalAlpha = .6; K.circ(1190, 620, 58, { fill: '#000' }); K.txt(G.touchAct, 1190, 622, 24, { max: 100 }); g.globalAlpha = 1; }
  }
  if (HOST) return; if (K.state === 'pause') pause(); if (K.state === 'over') overScreen(); if (K.state === 'choose') choiceScreen();
}
K.leave = () => { if (window.LEDGER) LEDGER.quit(); location.href = 'index.html#' + G.id; };
function title() {
  titleT += 1 / 60; g.save(); G.title(titleT); g.restore(); const n = G.how.length, top = 548 - n * 42, e = 1 - K.back(titleT * 2.4), lv = open(), md = medal(best), gl = goals();
  g.save(); g.translate(-760 * e, 0); K.plate(40, top, 650, n * 42 + 34, { tab: G.tag || 'How to play', seed: 9 });
  G.how.forEach((h, i) => { const y = top + 48 + i * 42, w = K.cap(h[0], 66, y); K.txt(h[1], 66 + w + 15, y, 21, { al: 'left', body: true, max: 590 - w }); }); g.restore();
  g.save(); g.translate(0, 200 * (1 - K.back(titleT * 2.4 - .25)));
  if (K.btn('go', 'play', 168, 650, 256, 88, { a: -.025, on: Math.sin(titleT * 4) > -.3, size: 54, icon: 'play' }) || hit.act || hit.ok) begin();
  for (let i = 0; i < 4; i++) if (K.btn('h' + i, LEVEL[i], 378 + i * 126, 654, 116, 54, { a: (i % 2 - .5) * .024, on: K.hard === i, lock: i > lv, icon: i > lv ? 'lock' : 0, size: 27 })) setHard(i);
  if (gl.length) { const px = 872; K.plate(px - 8, 606, 408, 92, { seed: 12, cut: 20 }); for (let i = 1; i <= 3; i++) K.medal(px + 42 + (i - 1) * 60, 668, 23, i, md >= i); K.txt(best ? 'best ' + best + (G.unit || '') : 'bronze at ' + gl[0] + (G.unit || ''), px + 208, 640, 28, { al: 'left', font: HEAD, max: 172 }); if (md < 3) K.slashes(px + 206, 660, 160, 17, best / gl[md]); else K.txt('every medal', px + 208, 670, 22, { al: 'left', font: HEAD, c: G.hot }); }
  g.restore(); if (K.btn('back', 'arcade', W - 106, 46, 166, 52, { a: .02, icon: 'back' }) || hit.esc) K.leave();
}
function held(x, y) { const l = Object.keys(K.up); l.forEach((id, i) => { const u = G.up[id], q = x + (i - (l.length - 1) / 2) * 62; K.circ(q, y, 26, { fill: '#000', c: G.hot, w: 3, seed: i }); const [, w, h] = SPR[u.s] || [1, 1, 1]; K.spr(u.s, q, y, Math.min(36, 36 * h / w), { f: 0 }); if (K.up[id] > 1) K.txt(K.up[id], q + 20, y + 18, 22, { font: HEAD, out: '#000' }); }); return l.length; }
function pause() {
  K.shade(.72); K.plate(310, 128, 660, 352, { tab: 'paused', al: 'mid', seed: 4 }); slider('music', 'music', 200, 0, 1); slider('sound', 'sounds', 256, 0, 1); slider('shake', 'screen shake', 312, 0, 1.5); slider('speed', 'game speed', 368, .6, 1.4);
  if (!held(640, 434)) K.txt('esc to carry on', 640, 434, 23, { body: true, c: '#b9b9bd' });
  if (K.btn('r', 'carry on', 494, 556, 290, 80, { a: -.02, on: 1, icon: 'play', size: 42 }) || hit.esc || hit.act) K.state = 'play';
  if (K.btn('s', 'start over', 768, 560, 208, 60, { a: .02, icon: 'again' })) begin();
  if (K.btn('q', 'arcade', 974, 556, 160, 60, { a: -.015, icon: 'back' })) K.leave();
}
function overScreen() {
  if (overT < .45) return; const t = overT - .45, u = K.back(t * 3), sc = Math.floor(K.score), un = G.unit || '', gl = goals(), md = over.medal; K.shade(Math.min(.78, t * 3));
  g.save(); g.translate(0, (1 - u) * 620); K.plate(170, 156, 940, 388, { seed: 6 }); const h = K.wrap(over.line || '', 232, 246, 27, 460, { al: 'left' });
  K.txt(un ? 'you got' : 'score', 232, 262 + h, 27, { al: 'left', font: HEAD, c: '#b9b9bd' }); K.txt(Math.floor(sc * Math.min(1, t * 1.6)) + un, 232, 312 + h, 76, { al: 'left', font: HEAD, c: G.hot }); K.txt(over.best ? 'your best yet' : 'best ' + best + un, 232, 364 + h, 24, { al: 'left', font: HEAD });
  if (gl.length) {
    for (let i = 1; i <= 3; i++) { const x = 790 + (i - 1) * 112, on = md >= i && t > .5 + i * .22, s = on ? K.back((t - .5 - i * .22) * 3.4) : 1; g.save(); g.translate(x, 306); g.scale(s, s); K.medal(0, 0, 43, i, on); g.restore(); K.txt(gl[i - 1] + un, x, 372, 25, { font: HEAD, c: on ? '#fff' : '#8d8d93' }); }
    const q = md < 3 ? Math.min(1, sc / gl[md]) : 1; K.slashes(744, 404, 236, 26, q * Math.min(1, t * 1.3)); K.txt(md < 3 ? Math.floor(q * 100) + '%' : 'all', 996, 418, 30, { al: 'left', font: HEAD, c: G.hot });
  }
  if (over.got && over.got.n) { const a = K.back((t - .9) * 3), q = over.got; if (t > .9) { g.save(); g.translate(902, 214); g.rotate(-.03); g.scale(a, a); K.ticket(-128, 0, 118, 62, q.n); K.txt(q.stickers.length ? 'sticker: ' + LEDGER.STICKERS[q.stickers[0]][1] : q.why[Math.floor(t / 1.6) % q.why.length][1], -56, 1, 27, { al: 'left', font: HEAD, max: 240, c: q.stickers.length ? G.hot : '#fff' }); g.restore(); } }
  if (over.opened) K.txt('You opened ' + over.opened, 902, 462, 32, { font: HEAD, c: G.hot, s: 1 + .03 * Math.sin(K.rt * 6) }); else held(902, 468);
  if (over.tip) { K.line([[232, 496], [700, 494]], { c: '#4a4a50', w: 3, seed: 2, j: 1 }); K.txt(over.tip[0].toUpperCase() + over.tip.slice(1), 232, 519, 20, { al: 'left', body: true, c: '#d5d5d8', max: 800 }); } g.restore();
  g.save(); g.translate(0, (1 - u) * -300); K.txt(over.title || (over.win ? 'you did it' : 'dead'), 640, 128, 100, { a: -.03, font: K.font, c: over.win ? G.hot : '#fff', max: 1100, out: '#000', ow: 26 }); g.restore();
  if (t > .25) {
    if (K.btn('a', 'again', 540, 628, 270, 86, { a: -.02, on: 1, size: 48, icon: 'again' }) || hit.act || hit.retry || hit.ok) begin();
    if (K.btn('q', 'arcade', 796, 632, 184, 64, { a: .02, icon: 'back' }) || hit.esc) K.leave();
  }
}
function endInput() { for (const k in hit) hit[k] = false; m.hit = m.up = m.rhit = false; }
// ---------- for the Godot app ----------
// K.ui() says what its menus should show, K.cmd() is what its buttons press.
K.ui = () => ({
  state: K.state, score: Math.floor(K.score), best, unit: G ? G.unit || '' : '', hard: K.hard, open: G ? open() : 0, touch: K.touch, stick: !!(G && G.stick), act: G && G.touchAct || '',
  game: G && { id: G.id, name: G.name, tag: G.tag || '', how: G.how, hot: G.hot, font: K.font }, bestMedal: G ? medal(best) : 0,
  over: over && { win: !!over.win, title: over.title || (over.win ? 'you did it' : 'dead'), line: over.line || '', tip: over.tip || '', best: !!over.best, medal: over.medal, next: over.next || 0, got: over.got || null, opened: over.opened || '' },
  choice: choice && { head: choice.head, skip: choice.skip, cards: choice.left.map(k => ({ n: choice.list[k].n, d: choice.list[k].d, s: choice.list[k].s || '', have: K.up[k] || 0 })) }, opt
});
K.cmd = (c, a, b) => {
  if (c === 'begin') begin(); else if (c === 'resume') K.state = 'play'; else if (c === 'pause' && K.state === 'play') K.state = 'pause'; else if (c === 'take') { if (choice) choice.t = 1; K.take(a); } else if (c === 'skip') { if (choice) choice.t = 1; K.skip(); }
  else if (c === 'hard') setHard(a); else if (c === 'opt') { opt[a] = b; store.set('opt', opt); if (music) music.volume = opt.music * .6; }
};
if (TEST || HOST) {   // stepped by hand from a test, a recorder or Godot
  K.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { tick(dt); if (i < n - 1 || TEST) endInput(); } draw(); endInput(); m.ui = false; };
  K.redraw = draw;
} else {
  let last = performance.now(), acc = 0; const loop = now => {
    requestAnimationFrame(loop); if (hit.mute) { opt.music = opt.music > 0 ? 0 : .45; opt.sound = opt.music ? .7 : 0; store.set('opt', opt); if (music) opt.music ? (music.volume = opt.music * .6, music.play()) : music.pause(); }
    acc += Math.min(.1, (now - last) / 1000); last = now; let did = false;
    while (acc >= 1 / 60) { tick(1 / 60); acc -= 1 / 60; did = true; if (acc >= 1 / 60 && K.state === 'play') endInput(); }
    if (did) { draw(); endInput(); m.ui = false; }
  }; requestAnimationFrame(loop);
}
function fit() { if (HOST) return; const s = Math.min(innerWidth / W, innerHeight / H); cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; const d = Math.min(2, (window.devicePixelRatio || 1) * s); cv.style.imageRendering = 'auto'; }
addEventListener('resize', fit); fit();
})();

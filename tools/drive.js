// Plays a page in a hidden, muted Edge in real time and takes pictures.  node tools/drive.js outprefix url WxH[@touch] step step ...
// steps: wait:ms  key:Name:ms  tap:x:y  drag:x0:y0:x1:y1:ms  shot:name  js:code (prints the answer)
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const [out, url, size, ...steps] = process.argv.slice(2), touch = size.includes('@touch'), [w, h] = size.split('@')[0].split('x').map(Number), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drv-'));
const exe = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', p = spawn(exe, ['--headless=new', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--window-size=' + w + ',' + h, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const zz = ms => new Promise(r => setTimeout(r, ms)); let quit = 0; const bye = c => { if (quit++) return; try { p.kill(); } catch (e) { } setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { } process.exit(c); }, 700); }; setTimeout(() => { console.log('ran out of time'); bye(1); }, 54000);
p.stderr.on('data', async d => {
  const m = /ws:\/\/[^\s]+/.exec(d); if (!m || p.on1) return; p.on1 = 1; const port = new URL(m[0]).port, t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'), ws = new WebSocket(t.webSocketDebuggerUrl); let n = 0; const wait = {};
  const C = (method, params = {}) => new Promise(r => { wait[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  ws.onmessage = e => { const q = JSON.parse(e.data); if (q.id) wait[q.id](q.result || q.error); else if (q.method === 'Runtime.exceptionThrown') console.log('ERROR', (q.params.exceptionDetails.exception || {}).description || q.params.exceptionDetails.text); else if (q.method === 'Log.entryAdded' && q.params.entry.level === 'error') console.log('LOG', q.params.entry.text, q.params.entry.url || ''); };
  await new Promise(r => ws.onopen = r); for (const k of ['Runtime', 'Page', 'Log']) await C(k + '.enable'); await C('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch }); if (touch) await C('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await C('Page.navigate', { url }); await zz(1500);
  const tp = (type, x, y) => touch ? C('Input.dispatchTouchEvent', { type: { mousePressed: 'touchStart', mouseMoved: 'touchMove', mouseReleased: 'touchEnd' }[type], touchPoints: type === 'mouseReleased' ? [] : [{ x, y }] }) : C('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 });
  for (const s of steps) { const [k, ...a] = s.split(':');
    if (k === 'wait') await zz(+a[0]);
    if (k === 'key') { const q = a[0], code = q.length === 1 ? (/\d/.test(q) ? 'Digit' + q : 'Key' + q.toUpperCase()) : q === 'Space' ? 'Space' : q, key = q === 'Space' ? ' ' : q; await C('Input.dispatchKeyEvent', { type: 'keyDown', key, code }); await zz(+a[1] || 60); await C('Input.dispatchKeyEvent', { type: 'keyUp', key, code }); }
    if (k === 'tap') { await tp('mousePressed', +a[0], +a[1]); await zz(60); await tp('mouseReleased', +a[0], +a[1]); }
    if (k === 'drag') { const [x0, y0, x1, y1, ms] = a.map(Number); await tp('mousePressed', x0, y0); for (let i = 1; i <= 10; i++) { await tp('mouseMoved', x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10); await zz((ms || 400) / 10); } await tp('mouseReleased', x1, y1); }
    if (k === 'shot') { const r = await C('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(out + a[0] + '.png', Buffer.from(r.data, 'base64')); console.log('shot', a[0]); }
    if (k === 'js') { const r = await C('Runtime.evaluate', { expression: a.join(':'), returnByValue: true }); console.log('js', JSON.stringify(r.result && r.result.value !== undefined ? r.result.value : r.exceptionDetails ? r.exceptionDetails.text + ' ' + (r.result.description || '') : r.result)); }
  } bye(0);
});

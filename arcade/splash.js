// The Critbox splash, same beats as Yeetfleet and crackd: the plain box holds, jolts, cracks, and the name slams in.
// Shown once per visit, a tap or a key skips it, and the page loads underneath. The Godot app has the same one as a scene.
(() => {
  const q = new URLSearchParams(location.search); let seen = 0; try { seen = sessionStorage.getItem('arc_splash'); sessionStorage.setItem('arc_splash', '1'); } catch (e) { }
  if (q.has('bot') || q.has('test') || seen && !q.has('splash')) return;
  const s = document.createElement('div'); s.id = 'splash'; s.innerHTML = '<div><img src="img/splash.webp" alt=""><img src="img/critbox_splash.webp" alt="" hidden></div><b>CRITBOX</b>';
  const css = document.createElement('style'); css.textContent = `#splash{position:fixed;inset:0;z-index:99;background:#000;color:#f3f2f8;overflow:hidden;cursor:pointer}#splash div{position:absolute;inset:0}
#splash img{position:absolute;left:50%;top:44%;width:min(74vw,110vh);translate:-50% -50%}#splash b{position:absolute;left:0;right:0;top:calc(50% + 24vmin);text-align:center;font:400 min(13vmin,15vw)/1 Chunky;opacity:0}`;
  document.documentElement.append(css, s); const [a, b] = s.querySelectorAll('img'), box = s.firstChild, name = s.querySelector('b'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; let done = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms)), end = () => { if (done) return; done = 1; s.style.pointerEvents = 'none'; removeEventListener('keydown', key, true); s.animate({ opacity: [1, 0] }, { duration: 260, fill: 'forwards' }).onfinish = () => s.remove(); dispatchEvent(new Event('splashdone')); };
  const key = e => { e.stopPropagation(); e.preventDefault(); end(); }; s.onclick = end; addEventListener('keydown', key, true); window.SPLASH = 1;
  (async () => {
    await Promise.race([Promise.all([a.decode(), b.decode(), document.fonts.load('20px Chunky')]).catch(() => 0), wait(2500)]); await wait(350); if (done) return;
    const t0 = performance.now(), amp = Math.min(innerWidth, innerHeight) * .03; if (!still) (function shake() { const k = 1 - (performance.now() - t0) / 450; if (k <= 0) return box.style.transform = ''; box.style.transform = `translate(${(Math.random() - .5) * 2 * amp * k * k}px,${(Math.random() - .5) * 2 * amp * k * k}px)`; requestAnimationFrame(shake); })();
    a.hidden = 1; b.hidden = 0; name.animate({ transform: ['scale(1.8)', 'scale(1)'] }, { duration: still ? 1 : 350, easing: 'cubic-bezier(.3,1.7,.5,1)' }); name.animate({ opacity: [0, 1] }, { duration: 120, fill: 'forwards' });
    await wait(1500); end();
  })();
})();

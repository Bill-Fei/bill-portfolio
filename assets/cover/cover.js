// V368 home cover.
// Intro on every load: light up -> type -> send -> search shimmer -> found (~3.5s).
// Afterwards the caret keeps blinking and the prompt is deleted / retyped on a loop.
// Clicking "↵ Enter 发送" replays the whole send -> search -> found sequence.
(function () {
  const hc = document.querySelector('.hc');
  if (!hc) return;
  const Q = hc.dataset.prompt || '';
  const q = hc.querySelector('[data-hc-q]');
  const state = hc.querySelector('[data-hc-state]');
  const think = hc.querySelector('[data-hc-think]');
  const sendBtn = hc.querySelector('[data-hc-send]');
  const steps = [...hc.querySelectorAll('.hc-step')];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const STAGGER = 170;      // gap between result lines easing in
  const onHome = () => !document.hidden && (document.body.dataset.route || 'home') === 'home';
  let skipped = false;
  let looping = false;
  let busy = false;          // a replay or loop cycle is running

  const setFound = () => {
    think.classList.remove('hc-shimmer');
    hc.classList.add('is-found');
    think.innerHTML = 'AI · <b>已找到 1 位匹配</b>';
  };

  function finish() {
    hc.classList.remove('is-typing');
    hc.classList.add('is-lit', 'is-sent', 'is-thinking');
    q.textContent = Q;
    state.textContent = 'HR · 已发送';
    setFound();
    // skipped by scroll/click: still ease in one after another, just quicker
    steps.forEach((s, i) => { if (!s.classList.contains('is-in')) { s.style.transitionDelay = (i * 70) + 'ms'; s.classList.add('is-in'); setTimeout(() => { s.style.transitionDelay = ''; }, 1200 + i * 70); } });
  }

  async function erase() { while (q.textContent.length) { q.textContent = q.textContent.slice(0, -1); await wait(26); } }
  async function type(fast) { for (const ch of Q) { q.textContent += ch; await wait(ch === ' ' ? 30 : (fast ? 46 : 70) + Math.random() * 40); } }

  // Delete -> retype the prompt forever (only while the home view is visible).
  async function loop() {
    if (looping) return;
    looping = true;
    for (;;) {
      await wait(3680);        // + 320ms after typing = the full prompt rests 4s before the next retype
      while (!onHome() || busy) await wait(600);
      busy = true;
      hc.classList.add('is-typing'); hc.classList.remove('is-sent');
      state.textContent = 'HR · 正在输入';
      await erase(); await wait(520); await type(false); await wait(320);
      hc.classList.remove('is-typing'); hc.classList.add('is-sent');
      state.textContent = 'HR · 已发送';
      busy = false;
      if (pending) replay();
    }
  }

  // Click "发送": press -> (retype if needed) -> send -> search shimmer + bar -> "找到了" pops back in.
  let pending = false;
  async function replay() {
    if (busy) { pending = true; return; }     // a typing cycle is running: replay right after it
    pending = false;
    busy = true; skipped = true;
    if (q.textContent !== Q) { hc.classList.add('is-typing'); state.textContent = 'HR · 正在输入'; await erase(); await type(true); }
    hc.classList.remove('is-typing', 'is-sent', 'is-thinking', 'is-found', 'is-replay');
    steps.slice(1).forEach(s => s.classList.remove('is-in'));
    await wait(140);
    hc.classList.add('is-sent'); state.textContent = 'HR · 已发送';
    think.textContent = 'AI · 正在检索 10 年经历…'; think.classList.add('hc-shimmer');
    void hc.offsetWidth;                         // restart the progress-bar transition
    hc.classList.add('is-thinking');
    await wait(1100);
    setFound(); hc.classList.add('is-replay');
    for (const s of steps.slice(1)) { s.classList.add('is-in'); await wait(STAGGER); }
    busy = false;
    loop();
  }
  if (sendBtn) sendBtn.addEventListener('click', e => { e.preventDefault(); replay(); });

  function skip() {
    if (skipped) return;
    skipped = true;
    finish();
    loop();
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || /[?&]static\b/.test(location.search)) {
    hc.classList.add('is-static');
    skipped = true;
    finish();
    return;
  }
  // Any intent to move on finishes the intro instantly (the loop still runs afterwards).
  const skipUnlessSend = e => { if (!(e.target instanceof Element && e.target.closest('[data-hc-send]'))) skip(); };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, skipUnlessSend, { once: true, passive: true }));

  // Wait for the photo before lighting up, so the type never starts on an empty frame (max 1.5s).
  const photoReady = new Promise(res => {
    const img = new Image();
    img.onload = img.onerror = res;
    img.src = 'assets/cover/hand.webp';
    if (img.complete) res();
    setTimeout(res, 1500);
  });

  (async function run() {
    await photoReady;
    await wait(80); if (skipped) return;
    busy = true;
    hc.classList.add('is-lit', 'is-typing');
    await wait(420);
    for (const ch of Q) {
      if (skipped) { busy = false; return; }
      q.textContent += ch;
      await wait(ch === ' ' ? 30 : 62 + Math.random() * 40);
    }
    await wait(260); if (skipped) { busy = false; return; }
    hc.classList.remove('is-typing'); hc.classList.add('is-sent'); state.textContent = 'HR · 已发送';
    await wait(160); if (skipped) { busy = false; return; }
    think.textContent = 'AI · 正在检索 10 年经历…'; think.classList.add('hc-shimmer');
    hc.classList.add('is-thinking'); steps[0].classList.add('is-in');
    await wait(1100); if (skipped) { busy = false; return; }
    setFound();
    for (const s of steps.slice(1)) { s.classList.add('is-in'); await wait(STAGGER); }
    skipped = true; busy = false;
    if (pending) replay(); else loop();
  })();
})();

// Buttons: same BorderGlow maths as the Selected Works cards (study.js initCaseBorderGlow).
(function () {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('.view-home .button').forEach(btn => {
    btn.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      const kx = dx ? (r.width / 2) / Math.abs(dx) : Infinity, ky = dy ? (r.height / 2) / Math.abs(dy) : Infinity;
      const edge = Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
      let angle = Math.atan2(dy, dx) * 180 / Math.PI + 90; if (angle < 0) angle += 360;
      btn.style.setProperty('--edge-proximity', (edge * 100).toFixed(2));
      btn.style.setProperty('--cursor-angle', `${angle.toFixed(2)}deg`);
    }, { passive: true });
    btn.addEventListener('pointerleave', () => btn.style.setProperty('--edge-proximity', '0'));
  });
})();

// Smooth-scroll to home sections instead of jumping (desktop + phone).
(function () {
  const map = { '#index': '#selected-works', '#career': '#career' };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let anim = 0;
  function glide(toY) {
    cancelAnimationFrame(anim);
    window.__hcGlideUntil = performance.now() + 1300;   // tells the hash-sync below to stay quiet
    const fromY = scrollY, dist = toY - fromY;
    if (reduce || Math.abs(dist) < 2) { scrollTo(0, toY); return; }
    const dur = Math.min(1100, Math.max(600, Math.abs(dist) * .45));
    const t0 = performance.now();
    const stop = () => cancelAnimationFrame(anim);
    addEventListener('wheel', stop, { once: true, passive: true });
    addEventListener('touchstart', stop, { once: true, passive: true });
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      scrollTo(0, fromY + dist * ease(p));
      if (p < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  // Hero buttons + top nav / wordmark / "back to top": glide while already on the home page.
  // From a case page the router still handles the route change as before.
  document.querySelectorAll('.hc .home-actions a.button, .site-header .global-nav a[data-route-link], .site-header .wordmark, .contact-colophon a[href="#home"]').forEach(a => {
    const href = a.getAttribute('href');
    if (href !== '#home' && !map[href]) return;
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      if (document.body.dataset.route !== 'home') return;
      const target = href === '#home' ? null : document.querySelector(map[href]);
      if (href !== '#home' && !target) return;
      e.preventDefault(); e.stopImmediatePropagation();
      glide(target ? Math.round(target.getBoundingClientRect().top + scrollY) : 0);
      history.pushState(null, '', href);         // keep the URL in sync without triggering the router's jump
    }, true);
  });
})();

// Fit-to-screen: report the answer block's height to CSS (--hc-ah) so the photo can shrink to make room.
(function () {
  const hc = document.querySelector('.home-hero.hc');
  const inner = hc && hc.querySelector('.hc-answer .hc-inner');
  if (!inner) return;
  const en = inner.querySelector('.hc-who > span');
  const line = inner.querySelector('.hc-scribble-line');
  // name + English share a line: start the English just right of the arrow where the two overlap vertically
  const clearArrow = () => {
    if (!en || !line || !line.getScreenCTM) return;
    en.style.marginLeft = '';
    if (innerWidth <= 900) return;
    const r = en.getBoundingClientRect(), m = line.getScreenCTM(), len = line.getTotalLength();
    let maxX = -Infinity;
    for (let i = 0; i <= 60; i++) {
      const p = line.getPointAtLength(len * i / 60);
      const x = m.a * p.x + m.c * p.y + m.e, y = m.b * p.x + m.d * p.y + m.f;
      if (y >= r.top - 6 && y <= r.bottom + 6) maxX = Math.max(maxX, x);
    }
    const base = parseFloat(getComputedStyle(en).marginLeft) || 0;
    if (maxX > r.left - 12) en.style.marginLeft = Math.ceil(base + maxX + 12 - r.left) + 'px';
  };
  // Aim the hand-drawn arrow at the name: start under the "。" ring, a gentle arc, tip ~1/3 of a character right of "王鹏飞".
  const svg = inner.querySelector('.hc-scribble');
  const headPath = inner.querySelector('.hc-scribble-head');
  const nameEl = inner.querySelector('.hc-name');
  const aimArrow = () => {
    if (!svg || !line || !headPath || !nameEl || !svg.getScreenCTM) return;
    const m = svg.getScreenCTM(); if (!m || !m.a) return;
    const rg = document.createRange(); rg.selectNodeContents(nameEl);
    const nr = rg.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(nameEl).fontSize) || 40;
    const ex = (nr.right + fs * .34 - m.e) / m.a;            // tip, in the arrow's own (viewBox) units
    const ey = ((nr.top + nr.bottom) / 2 + fs * .04 - m.f) / m.d;
    const sx = 97, sy = 3;
    const r = v => Math.round(v * 10) / 10;
    // flatter than the original: smaller bulge to the right, lands almost horizontally on the name
    line.setAttribute('d', `M${sx} ${sy} C ${r(sx + 9)} ${r(sy + (ey - sy) * .5)}, ${r(ex + (sx - ex) * .62)} ${r(ey + 3)}, ${r(ex)} ${r(ey)}`);
    headPath.setAttribute('d', `M${r(ex + 14)} ${r(ey - 10)} C ${r(ex + 9)} ${r(ey - 6)}, ${r(ex + 4)} ${r(ey - 3)}, ${r(ex)} ${r(ey)} C ${r(ex + 5)} ${r(ey + 3)}, ${r(ex + 10)} ${r(ey + 7)}, ${r(ex + 14)} ${r(ey + 12)}`);
  };
  const set = () => { aimArrow(); clearArrow(); const top = inner.closest('.hc-answer').getBoundingClientRect().top;
    const act = inner.querySelector('.home-actions');
    const bottom = Math.max(inner.getBoundingClientRect().bottom, act ? act.getBoundingClientRect().bottom : 0);
    hc.style.setProperty('--hc-ah', Math.ceil(bottom - top) + 'px'); };
  set();
  if ('ResizeObserver' in window) new ResizeObserver(set).observe(inner);
  addEventListener('resize', set, { passive: true });
  document.fonts && document.fonts.ready.then(set);
})();

// Keep the address bar honest while scrolling the home page: back near the top -> "#home",
// so a refresh there replays the intro instead of jumping to #career / #index.
(function () {
  let frame = 0;
  addEventListener('scroll', () => {
    if (frame || (document.body.dataset.route || 'home') !== 'home' || performance.now() < (window.__hcGlideUntil || 0)) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const h = location.hash;
      if (scrollY < innerHeight * .35 && /^#(index|career|contact|home\/(works|career|contact|archive))$/.test(h)) history.replaceState(null, '', location.pathname + location.search + '#home');
    });
  }, { passive: true });
})();

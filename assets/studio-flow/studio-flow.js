/* Studio Flow Agent — case tab switcher, safe in-page scroll buttons, and home card mini-demo.
   Follows strict lifecycle & visibility cleanup (no leaked timers, honors prefers-reduced-motion). */
(() => {
  'use strict';

  /* 1. Safe in-page scroll buttons (avoids mutating SPA hash route) */
  document.querySelectorAll('[data-sf-scroll]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-sf-scroll');
      const target = id && document.getElementById(id);
      if (!target) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* 2. Interactive tab switchers (supports multiple [data-sf-tabs] groups on one page) */
  document.querySelectorAll('[data-sf-tabs]').forEach((tabRoot) => {
    const tabs = [...tabRoot.querySelectorAll('[role="tab"]')];
    const panels = [...tabRoot.querySelectorAll('[role="tabpanel"]')];
    let enterTimer = 0;

    const selectTab = (nextBtn, focusIt) => {
      if (!nextBtn) return;
      const key = nextBtn.getAttribute('data-sf-tab');
      tabs.forEach((btn) => {
        const active = btn === nextBtn;
        btn.setAttribute('aria-selected', String(active));
        btn.setAttribute('tabindex', active ? '0' : '-1');
      });
      window.clearTimeout(enterTimer);
      panels.forEach((panel) => {
        const match = panel.getAttribute('data-sf-panel') === key;
        if (match) {
          panel.hidden = false;
          panel.querySelectorAll('img[data-media-src]').forEach((img) => {
            img.loading = 'eager';
            img.src = img.dataset.mediaSrc;
            delete img.dataset.mediaSrc;
          });
          panel.classList.add('is-entering');
          enterTimer = window.setTimeout(() => panel.classList.remove('is-entering'), 24);
        } else {
          panel.hidden = true;
          panel.classList.remove('is-entering');
        }
      });
      if (focusIt) nextBtn.focus();
    };

    tabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => selectTab(btn, false));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          selectTab(tabs[(idx + 1) % tabs.length], true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          selectTab(tabs[(idx - 1 + tabs.length) % tabs.length], true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          selectTab(tabs[0], true);
        } else if (e.key === 'End') {
          e.preventDefault();
          selectTab(tabs[tabs.length - 1], true);
        }
      });
    });
  });

  /* 3. Home card live miniature stage */
  const stage = document.querySelector('[data-sf-home-demo]');
  if (!stage) return;

  const SCENES = [
    {
      mode: '复用组件库',
      prompt: '西湖清晨漫步 2 小时，生成沿湖路线卡',
      tree: {
        top: ['◇ 导航栏', '复用'],
        group: ['▾ 回答气泡', 'Auto'],
        subs: [
          ['文案引导', '文本', false],
          ['地图示意', '图', true],
          ['行程 · 3行', '变体', false]
        ],
        mid: ['◇ 快捷能力', '横滑'],
        bot: ['◇ 语音输入', '组件']
      },
      img: 'assets/studio-flow/thumb-westlake.webp',
      pos: 'top center',
      badge: '✓ 0 重叠'
    },
    {
      mode: '创意发散',
      prompt: '探索天禧 AI 新首页，偏杂志感叠层卡片',
      tree: {
        top: ['◇ 导航栏', '复用'],
        group: ['▾ 杂志叠层', '探索'],
        subs: [
          ['后景卡片 ×2', '图', false],
          ['主毛玻璃卡', '模糊', true],
          ['光球锚点', '节点', false]
        ],
        mid: ['问候 + 3胶囊', '变体'],
        bot: ['◇ 语音输入', '复用']
      },
      img: 'assets/studio-flow/thumb-home-glass.webp',
      pos: 'top center',
      badge: '✓ 已成稿'
    },
    {
      mode: '复用组件库',
      prompt: '整理产品周会纪要，列出决议与待办',
      tree: {
        top: ['◇ 导航栏', '复用'],
        group: ['▾ 多轮气泡', 'Auto'],
        subs: [
          ['发起 / 结束', '对话', false],
          ['纪要 · 决议', '变体', true],
          ['待办 ×2', '组件', false]
        ],
        mid: ['◇ 快捷能力', '横滑'],
        bot: ['◇ 语音输入', '组件']
      },
      img: 'assets/studio-flow/thumb-minutes.webp',
      pos: 'top center',
      badge: '✓ 0 重叠'
    }
  ];

  // Preload lightweight thumbnails so result reveal never stalls on network
  SCENES.forEach((s) => {
    const pre = new Image();
    pre.src = s.img;
  });

  const modeEl = stage.querySelector('[data-sfd-mode]');
  const promptEl = stage.querySelector('[data-sfd-prompt]');
  const checks = [...stage.querySelectorAll('[data-sfd-check]')];
  const treeEl = stage.querySelector('[data-sfd-tree]');
  const imgEl = stage.querySelector('[data-sfd-img]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderTree = (t, activeAll) => {
    if (!treeEl) return;
    const cls = activeAll ? ' on' : '';
    const subsHtml = t.subs
      .map(([label, tag, media]) => `<span class="sfd-sub${media ? ' is-media' : ''}${cls}" data-sfd-slot><span>${label}</span><small>${tag}</small></span>`)
      .join('');
    treeEl.innerHTML =
      `<span class="sfd-slot${cls}" data-sfd-slot><span>${t.top[0]}</span><small>${t.top[1]}</small></span>` +
      `<span class="sfd-group${cls}" data-sfd-slot><span class="sfd-group-head"><span>${t.group[0]}</span><small>${t.group[1]}</small></span>${subsHtml}</span>` +
      `<span class="sfd-slot${cls}" data-sfd-slot><span>${t.mid[0]}</span><small>${t.mid[1]}</small></span>` +
      `<span class="sfd-slot${cls}" data-sfd-slot><span>${t.bot[0]}</span><small>${t.bot[1]}</small></span>`;
  };

  const applyStatic = (scene) => {
    stage.dataset.phase = 'result';
    if (modeEl) modeEl.textContent = scene.mode;
    if (promptEl) promptEl.textContent = scene.prompt;
    renderTree(scene.tree, true);
    checks.forEach((el) => el.classList.add('on'));
    if (imgEl) {
      if (imgEl.getAttribute('src') !== scene.img) imgEl.src = scene.img;
      imgEl.style.objectPosition = scene.pos || 'top center';
    }
  };

  if (reduced) {
    applyStatic(SCENES[0]);
    return;
  }

  let timers = [];
  let runToken = 0;
  let sceneIdx = 0;
  let inView = false;
  let running = false;

  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  };

  const wait = (ms, token, fn) => {
    const id = window.setTimeout(() => {
      if (token === runToken && inView && !document.hidden) fn();
    }, ms);
    timers.push(id);
  };

  const playCycle = (firstHold) => {
    clearTimers();
    const token = ++runToken;
    const scene = SCENES[sceneIdx % SCENES.length];
    sceneIdx += 1;

    if (firstHold) {
      applyStatic(scene);
      wait(2600, token, () => playCycle(false));
      return;
    }

    // Step 1: Prompt input (02 tree quiet, 03 clean waiting state — NO blurred ghost image)
    stage.dataset.phase = 'type';
    if (modeEl) modeEl.textContent = scene.mode;
    if (promptEl) promptEl.textContent = '';
    checks.forEach((el) => el.classList.remove('on'));
    renderTree(scene.tree, false);
    if (imgEl) {
      imgEl.src = scene.img;
      imgEl.style.objectPosition = scene.pos || 'top center';
    }

    const chars = [...scene.prompt];
    chars.forEach((ch, idx) => {
      wait(110 + idx * 48, token, () => {
        if (promptEl) promptEl.textContent = chars.slice(0, idx + 1).join('');
      });
    });

    // Step 2: Nested Auto Layout structure builds layer-by-layer
    const tSnap = 110 + chars.length * 48 + 200;
    const nodes = () => [...stage.querySelectorAll('[data-sfd-slot]')];

    wait(tSnap, token, () => {
      stage.dataset.phase = 'snap';
      if (checks[0]) checks[0].classList.add('on');
      const ns = nodes();
      if (ns[0]) ns[0].classList.add('on');
    });
    wait(tSnap + 180, token, () => {
      const ns = nodes();
      if (ns[1]) ns[1].classList.add('on');
    });
    wait(tSnap + 340, token, () => {
      const ns = nodes();
      if (ns[2]) ns[2].classList.add('on');
    });
    wait(tSnap + 500, token, () => {
      const ns = nodes();
      if (ns[3]) ns[3].classList.add('on');
    });
    wait(tSnap + 660, token, () => {
      const ns = nodes();
      if (ns[4]) ns[4].classList.add('on');
      if (checks[1]) checks[1].classList.add('on');
    });
    wait(tSnap + 820, token, () => {
      const ns = nodes();
      if (ns[5]) ns[5].classList.add('on');
    });
    wait(tSnap + 960, token, () => {
      const ns = nodes();
      if (ns[6]) ns[6].classList.add('on');
    });

    // Step 3a: Honest loading skeleton + spinner before output renders
    const tLoad = tSnap + 1160;
    wait(tLoad, token, () => {
      stage.dataset.phase = 'loading';
    });

    // Step 3b: Crisp top-to-bottom reveal of real screenshot
    const tResult = tLoad + 920;
    wait(tResult, token, () => {
      stage.dataset.phase = 'result';
      if (checks[2]) checks[2].classList.add('on');
    });

    wait(tResult + 3600, token, () => playCycle(false));
  };

  const start = () => {
    if (running || !inView || document.hidden) return;
    running = true;
    playCycle(sceneIdx === 0);
  };

  const stop = () => {
    running = false;
    runToken += 1;
    clearTimers();
  };

  const observer = new IntersectionObserver((entries) => {
    inView = entries.some((entry) => entry.isIntersecting);
    if (inView) start();
    else stop();
  }, { threshold: 0.2 });

  observer.observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#case-')) stop();
    else if (inView) start();
  });
})();

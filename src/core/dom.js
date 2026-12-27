import { detectHardware, probeWebGPU, createConfig, MOBILE, REDUCED } from './capabilities.js';

export function initDockShape(ctx, $ = ctx.$) {
  // Concave top-right clip-path + hairline SVG border for #dock (rAF-throttled + dimension cached)
  {
    const dockEl = $('#dockSlide'), bgEl = $('#dockBg'), rimSvg = $('#dockRim'), rimP = $('#dockRimPath'), togEl = $('#dockTog');
    let rafId = 0, lastW = -1, lastH = -1, lastNW = -1, lastNH = -1;
    const syncDockShape = () => {
      rafId = 0;
      if (!dockEl || !bgEl || !rimP) return;
      const W = Math.round(dockEl.offsetWidth), H = Math.round(dockEl.offsetHeight);
      if (W < 80 || H < 32) return;
      const togW = togEl ? Math.round(togEl.offsetWidth) || 32 : 32;
      const togH = togEl ? Math.round(togEl.offsetHeight) || 30 : 30;
      const nw = Math.min(W - 30, togW + 3);
      const nh = Math.min(togH + 3, Math.max(27, H - 11));
      if (W === lastW && H === lastH && nw === lastNW && nh === lastNH) return;
      lastW = W; lastH = H; lastNW = nw; lastNH = nh;
      const rs = Math.min(8, Math.max(2, (H - nh) * 0.40));
      const R = Math.min(14, H * 0.34, Math.max(4, H - nh - rs));
      const rc = Math.min(14, Math.max(2, nh - rs - 1));
      const d = `M ${R} 0 L ${W - nw - rs} 0 Q ${W - nw} 0 ${W - nw} ${rs} L ${W - nw} ${nh - rc} Q ${W - nw} ${nh} ${W - nw + rc} ${nh} L ${W - rs} ${nh} Q ${W} ${nh} ${W} ${nh + rs} L ${W} ${H - R} Q ${W} ${H} ${W - R} ${H} L ${R} ${H} Q 0 ${H} 0 ${H - R} L 0 ${R} Q 0 0 ${R} 0 Z`;
      bgEl.style.clipPath = `path('${d}')`;
      bgEl.style.webkitClipPath = `path('${d}')`;
      rimSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      rimP.setAttribute('d', d);
    };
    const scheduleSync = () => {
      if (!rafId) rafId = requestAnimationFrame(syncDockShape);
    };
    if (dockEl) {
      const observer = new ResizeObserver(scheduleSync);
      observer.observe(dockEl);
      ctx.resources.createScope('dock-shape').trackCleanup(() => {
        observer.disconnect();
        if (rafId) cancelAnimationFrame(rafId);
      });
      scheduleSync();
    }
  }
}

export function initDom(ctx) {
  const $ = s => document.querySelector(s);
  initDockShape(ctx, $);

  const showErr = e => {
    const el = $('#err');
    if (!el) return;
    el.style.display = 'block';
    el.textContent = 'Terjadi kendala tampilan: ' + (e && e.message ? e.message : String(e));
  };
  window.addEventListener('error', e => showErr(e.error || e.message));

  const LMAP = { p: 0, draw: null };

  // Split wordmark into layered breathing glyphs without innerHTML
  {
    const lt = document.querySelector('#loader .lt');
    if (lt) {
      const word = lt.textContent.trim();
      lt.textContent = '';
      [...word].forEach((ch, i) => {
        const g = document.createElement('span');
        const b = document.createElement('span');
        const t = document.createElement('span');
        g.className = 'lg'; b.className = 'lb'; t.className = 'lth';
        b.textContent = t.textContent = ch;
        g.setAttribute('aria-hidden', 'true');
        b.style.animationDelay = t.style.animationDelay = (i * 0.34 - 2.8).toFixed(2) + 's';
        g.append(b, t);
        lt.appendChild(g);
      });
    }
  }

  const applyLoaderDom = (t, p) => {
    const clamped = Math.max(0, Math.min(1, Number(p) || 0));
    const ltxt = $('#ltxt'), pc = $('#lpct');
    // Fractional updates still drive the map, but only repaint changed text.
    if (ltxt && t && ltxt.textContent !== t) ltxt.textContent = t;
    const percent = Math.floor(clamped * 100) + '%';
    if (pc && pc.textContent !== percent) pc.textContent = percent;
    LMAP.p = clamped;
    if (LMAP.draw && !document.hidden) LMAP.draw();
    if (clamped >= 1 && !LMAP.doneAt) {
      LMAP.doneAt = performance.now();
      $('#loader')?.classList.add('done');
    }
  };

  const loaderSet = (t, p, opts) => {
    if (opts?.direct || !ctx.loaderPipeline) {
      applyLoaderDom(t, p);
      return;
    }
    ctx.loaderPipeline.reportLegacyProgress(t, p);
  };

  const tick0 = () => {
    if (ctx._syncEmitRegion && ctx.yieldStreamSlice) return ctx.yieldStreamSlice();
    if (ctx.loaderPipeline) {
      return ctx.loaderPipeline.yieldTask({ interactive: !!ctx.state.stage1Active });
    }
    if (!ctx.state.stage1Active || document.hidden) return Promise.resolve();
    return new Promise(r => requestAnimationFrame(() => r()));
  };

  // Cross-platform hardware profiler (Mac M1-M4, iPhone 15/16+, iPad Pro M-series, Android flagships, WebGPU probe)
  const GPU = detectHardware();
  GPU.name = GPU.raw;
  GPU.pk = GPU.storeKey;
  GPU.isAppleSilicon = GPU.isApple && !GPU.isIOS;
  GPU.isAppleM3Plus = GPU.profile === 'mac-m3-m4' || GPU.isAppleProMax;
  GPU.isHighDiscrete = GPU.profile === 'discrete-high';
  probeWebGPU(GPU); // Async non-blocking WebGPU adapter info enrichment

  const CFG = createConfig(GPU);
  const { T3, T4 } = CFG;

  Object.assign(ctx, {
    $, CFG, GPU, LMAP, MOBILE, REDUCED, T3, T4, applyLoaderDom, loaderSet, tick0, showErr,
  });
}

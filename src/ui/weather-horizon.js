/**
 * 03B Dot-Matrix Skyline + 03A Equatorial Arc: interactive Jakarta weather
 * selector for `#wx`.
 *
 * Renders 59 stacked micro-dot architectural columns (asymmetric Jakarta
 * skyline: Autograph/Thamrin Nine, Bundaran HI, Wisma 46, towering Monas at
 * column 35 with diamond flame, Istiqlal dome/minaret, GBK Senayan) anchored
 * directly onto a subtle convex curved horizon arc with tapered lime/bone
 * curved active & hover indicators. Strict obsidian/bone/lime monochrome,
 * zero parallax, zero radial fog washes.
 *
 * Interactive per-mode dot-grid sky:
 *  - Auto (0): dot-grid sun + drifting void-backed dot cloud + passing drops
 *  - Clear (1): rising crisp dot-grid sun + gentle outward fin ripple
 *  - Rain (2): paired dot clouds + column-locked pixel drops with tip glints
 *  - Storm (3): dense dot clouds + slanted tapered rain + stepped Monas bolt
 *
 * Concurrency & cleanup invariants:
 *  - Single source of truth for `currentMode` (0..3); idempotent `commitMode`
 *    prevents duplicate `setWxMode` / audio / snapshot-warm calls.
 *  - Dragging scrubs visually without spamming `onPick`; commits once on
 *    pointerup and cancels cleanly on pointercancel, lostpointercapture,
 *    Escape, window blur, visibilitychange, or dock fold/hide/switch.
 *  - Ignores secondary pointers and non-primary mouse buttons.
 *  - Reconciles external `ENV.wxMode` changes without echoing `onPick`.
 *  - Sleeps `requestAnimationFrame` when collapsed, hidden, on Disaster view,
 *    backgrounded, or settled under `prefers-reduced-motion`.
 *  - All listeners, timers, observers, and canvas backing store are released
 *    via `ctx.resources.createScope('weather-horizon')`.
 *  - ZERO `Math.random()`, ZERO `patch()` shader keys, ZERO radial fog gradients.
 */

const STOP_FRACS = [0.125, 0.375, 0.625, 0.875];
const DRAG_THRESHOLD_PX = 4;
const CLICK_SUPPRESS_MS = 400;
const WHEEL_IDLE_MS = 240;
const WHEEL_STEP_PX = 36;
const WARM_DEBOUNCE_MS = 320;
const LABEL_H_DESKTOP = 19;
const LABEL_H_COARSE = 22;

const FIN_N = 59;
const MONAS_COL = 35;
const DOT_STEP = 3.0;
const ARC_LIFT_PX = 4.5;
const ARC_INDICATOR_STEPS = 28;
const ARC_INDICATOR_HALF_U = 0.092;

const BONE_R = 246, BONE_G = 247, BONE_B = 242;
const LIME_R = 201, LIME_G = 242, LIME_B = 59;
const VOID_R = 6, VOID_G = 7, VOID_B = 5;

const SUN_DIRS = [
  1, 0, -1, 0, 0, 1, 0, -1,
  1, 1, -1, 1, 1, -1, -1, -1,
];
const CLOUD_R0_SM = [-3, 0, 3];
const CLOUD_R1_SM = [-9, -6, -3, 0, 3, 6, 9];
const CLOUD_R0_LG = [-6, -3, 0, 3, 6];
const CLOUD_R1_LG = [-12, -9, -6, -3, 0, 3, 6, 9, 12];
const BOLT_PTS = new Float32Array(12);
const SCRATCH_RGB = [BONE_R, BONE_G, BONE_B];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const gauss = (d, sig) => {
  const x = d / sig;
  return Math.exp(-x * x);
};
const detHash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const rgbaStr = (r, g, b, a) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${clamp(a, 0, 1).toFixed(3)})`;

/* Route dim-to-lime through crisp bone white so sRGB never dips into muddy olive. */
function writeCrispRamp(t) {
  const k = clamp(t, 0, 1);
  if (k < 0.62) {
    SCRATCH_RGB[0] = BONE_R;
    SCRATCH_RGB[1] = BONE_G;
    SCRATCH_RGB[2] = BONE_B;
    return;
  }
  const f = (k - 0.62) / 0.38;
  SCRATCH_RGB[0] = lerp(BONE_R, LIME_R, f);
  SCRATCH_RGB[1] = lerp(BONE_G, LIME_G, f);
  SCRATCH_RGB[2] = lerp(BONE_B, LIME_B, f);
}

/* Asymmetric dot-matrix Jakarta skyline (heights in px, multiples of DOT_STEP). */
const SKY_ROWS = new Uint8Array(FIN_N);
const SKY_H = new Float32Array(FIN_N);
for (let i = 0; i < FIN_N; i++) {
  const u = i / (FIN_N - 1);
  let rows = 1 + (detHash(i * 5.1) > 0.65 ? 1 : 0);
  if (u >= 0.09 && u <= 0.21) rows = 3 + (u > 0.12 && u < 0.18 ? 2 : 0) + (i === 9 ? 2 : 0);
  const db = Math.abs(i - 18);
  if (db === 2) rows = 2;
  else if (db === 1) rows = 5;
  else if (db === 0) rows = 4;
  const dw = Math.abs(i - 26);
  if (dw <= 2) rows = Math.max(rows, 6 - dw);
  const dm = Math.abs(i - MONAS_COL);
  if (dm === 3) rows = 2;
  else if (dm === 2) rows = 4;
  else if (dm === 1) rows = 3;
  else if (dm === 0) rows = 8;
  const di = Math.abs(i - 43);
  if (di <= 3) rows = Math.max(rows, 5 - Math.floor(di * 0.7));
  if (i === 47) rows = 6;
  const dg = Math.abs(i - 52);
  if (dg <= 3) rows = Math.max(rows, 2 + (dg >= 2 ? 2 : 0));
  SKY_ROWS[i] = rows;
  SKY_H[i] = rows * DOT_STEP;
}

export function computeDayFactor(hour) {
  if (!Number.isFinite(hour)) return 0.7;
  const h = ((hour % 24) + 24) % 24;
  return smoothstep(5.2, 7.2, h) * (1 - smoothstep(17.5, 19.2, h));
}

function arcYAt(rail, u) {
  return rail - 1.5 - Math.sin(u * Math.PI) * ARC_LIFT_PX;
}

function drawDotSun(g, cx, cy, alpha, phase, limeMix) {
  if (alpha <= 0.01) return;
  g.fillStyle = rgbaStr(
    lerp(BONE_R, LIME_R, limeMix),
    lerp(BONE_G, LIME_G, limeMix),
    lerp(BONE_B, LIME_B, limeMix),
    alpha,
  );
  g.fillRect(cx - 1.1, cy - 1.1, 2.2, 2.2);
  const diag = Math.sin(phase) > 0;
  for (let i = 0; i < 8; i++) {
    const dx = SUN_DIRS[i * 2];
    const dy = SUN_DIRS[i * 2 + 1];
    const isDiag = i >= 4;
    const dist = isDiag ? 3.5 : 4.2;
    g.fillStyle = rgbaStr(BONE_R, BONE_G, BONE_B, alpha * (isDiag === diag ? 0.92 : 0.34));
    g.fillRect(cx + dx * dist - 0.75, cy + dy * dist - 0.75, 1.5, 1.5);
  }
}

function drawDotCloud(g, cx, cy, alpha, wide, stormLit) {
  if (alpha <= 0.01) return;
  const gx = Math.round(cx / 1.5) * 1.5;
  const r0 = wide ? CLOUD_R0_LG : CLOUD_R0_SM;
  const r1 = wide ? CLOUD_R1_LG : CLOUD_R1_SM;
  /* Opaque obsidian backing strip cleanly eclipses the dot sun when passing over it. */
  g.fillStyle = rgbaStr(VOID_R, VOID_G, VOID_B, clamp(alpha * 1.05, 0, 0.98));
  g.fillRect(gx - (wide ? 13 : 10), cy - 4.5, wide ? 26 : 20, 6.5);
  g.fillStyle = rgbaStr(BONE_R, BONE_G, BONE_B, alpha * 0.9);
  for (let i = 0; i < r0.length; i++) g.fillRect(gx + r0[i] - 0.85, cy - 3.8, 1.7, 1.6);
  const lm = stormLit * 0.7;
  g.fillStyle = rgbaStr(
    lerp(BONE_R, LIME_R, lm),
    lerp(BONE_G, LIME_G, lm),
    lerp(BONE_B, LIME_B, lm),
    alpha * (0.72 + stormLit * 0.28),
  );
  for (let i = 0; i < r1.length; i++) g.fillRect(gx + r1[i] - 0.85, cy - 0.8, 1.7, 1.6);
}

function drawPixelDrops(g, padX, spanW, rail, glints, drops, count, yStart, spd, dt, alpha, colMin, colMax, reduced) {
  if (alpha <= 0.015 || count <= 0) return;
  const cLo = clamp(Math.floor(colMin), 2, FIN_N - 3);
  const cHi = clamp(Math.ceil(colMax), cLo + 1, FIN_N - 3);
  const cSpan = Math.max(1, cHi - cLo);
  for (let i = 0; i < count; i++) {
    const d = drops[i];
    if (d.col < cLo || d.col > cHi) d.col = cLo + (Math.abs(d.col * 7 + i * 3) % cSpan);
    const col = d.col;
    const u = col / (FIN_N - 1);
    const x = padX + u * spanW;
    const yTip = arcYAt(rail, u) - SKY_H[col];
    const travel = Math.max(4, yTip - yStart);
    if (!reduced && dt > 0) {
      d.v += spd * dt;
      if (d.v > travel + 14) {
        d.v = -4 - (i % 3) * 3.5;
        d.col = cLo + ((d.col - cLo + 5 + (i % 4) * 3) % cSpan);
      }
      if (d.v >= travel - 1.1 && d.v <= travel + 1.5) glints[col] = 1;
    }
    const yBot = yStart + Math.round(d.v / DOT_STEP) * DOT_STEP;
    const top = Math.max(yStart, yBot - 2.4);
    const bot = Math.min(yTip - 1.2, yBot);
    if (bot <= top + 0.5) continue;
    const a = alpha * smoothstep(yStart, yStart + 2.5, bot) * 0.88;
    g.fillStyle = rgbaStr(BONE_R, BONE_G, BONE_B, a);
    g.fillRect(x - 0.8, top, 1.6, Math.min(2.4, bot - top));
  }
}

function drawSlantedRain(g, xMin, xMax, y0, y1, drops, count, spd, slope, dt, peakA, reduced) {
  if (peakA <= 0.01 || count <= 0) return;
  const spanX = Math.max(12, xMax - xMin);
  g.lineWidth = 0.85;
  g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const d = drops[i];
    if (!reduced && dt > 0) {
      d.u -= (spd * slope * dt) / spanX;
      d.v += spd * dt;
      const spanY = y1 - y0 + d.l + 5;
      if (d.v > spanY) { d.v -= spanY; d.u = (d.u + 0.371) % 1; }
      if (d.u < 0) d.u += 1;
    }
    const xTop = xMin + d.u * spanX;
    const yTopRaw = y0 - d.l + d.v;
    const top = Math.max(y0, yTopRaw);
    const bot = Math.min(y1, yTopRaw + d.l);
    if (bot <= top + 0.8) continue;
    const x1 = xTop - (top - yTopRaw) * slope;
    const x2 = xTop - (bot - yTopRaw) * slope;
    const env = smoothstep(xMin, xMin + 6, x1) * (1 - smoothstep(xMax - 6, xMax, x1))
      * smoothstep(y0, y0 + 2.5, bot) * (1 - smoothstep(y1 - 2.5, y1, top));
    const a = peakA * env * (0.68 + (i % 3) * 0.16);
    if (a <= 0.015) continue;
    const gr = g.createLinearGradient(x1, top, x2, bot);
    gr.addColorStop(0, rgbaStr(BONE_R, BONE_G, BONE_B, 0));
    gr.addColorStop(0.70, rgbaStr(BONE_R, BONE_G, BONE_B, a * 0.58));
    gr.addColorStop(0.92, rgbaStr(BONE_R, BONE_G, BONE_B, a));
    gr.addColorStop(1, rgbaStr(BONE_R, BONE_G, BONE_B, 0));
    g.strokeStyle = gr;
    g.beginPath();
    g.moveTo(x1, top);
    g.lineTo(x2, bot);
    g.stroke();
  }
}

function drawSteppedBolt(g, x0, y0, x1, y1, prog, alpha) {
  if (alpha <= 0.02 || prog <= 0.01) return;
  const dy = y1 - y0;
  BOLT_PTS[0] = x0;     BOLT_PTS[1] = y0;
  BOLT_PTS[2] = x0 - 3; BOLT_PTS[3] = y0 + dy * 0.34;
  BOLT_PTS[4] = x0 + 3; BOLT_PTS[5] = y0 + dy * 0.34;
  BOLT_PTS[6] = x0;     BOLT_PTS[7] = y0 + dy * 0.68;
  BOLT_PTS[8] = x1 + 3; BOLT_PTS[9] = y0 + dy * 0.68;
  BOLT_PTS[10] = x1;    BOLT_PTS[11] = y1;
  const segs = 5;
  const drawN = clamp(prog * segs * 2.2, 0, segs);
  g.strokeStyle = rgbaStr(LIME_R, LIME_G, LIME_B, alpha);
  g.lineWidth = 1.4;
  g.lineJoin = 'miter';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(BOLT_PTS[0], BOLT_PTS[1]);
  for (let s = 0; s < segs; s++) {
    const k = clamp(drawN - s, 0, 1);
    if (k <= 0) break;
    g.lineTo(
      lerp(BOLT_PTS[s * 2], BOLT_PTS[(s + 1) * 2], k),
      lerp(BOLT_PTS[s * 2 + 1], BOLT_PTS[(s + 1) * 2 + 1], k),
    );
  }
  g.stroke();
  if (prog > 0.35) {
    g.fillStyle = rgbaStr(BONE_R, BONE_G, BONE_B, alpha * 0.95);
    g.beginPath();
    g.arc(x1, y1, 1.35, 0, Math.PI * 2);
    g.fill();
  }
}

function drawDiamondFlame(g, mx, my, mLit, clearW) {
  g.fillStyle = rgbaStr(
    lerp(BONE_R, LIME_R, mLit),
    lerp(BONE_G, LIME_G, mLit),
    lerp(BONE_B, LIME_B, mLit),
    clamp(0.66 + mLit * 0.34, 0, 1),
  );
  g.beginPath();
  g.moveTo(mx, my - 2.3);
  g.lineTo(mx + 1.35, my);
  g.lineTo(mx, my + 1.9);
  g.lineTo(mx - 1.35, my);
  g.closePath();
  g.fill();
  if (clearW > 0.08) {
    g.fillStyle = rgbaStr(BONE_R, BONE_G, BONE_B, 0.58 * clearW);
    g.fillRect(mx - 0.4, my - 5.6, 0.8, 2.2);
  }
}

function drawCurvedIndicator(g, padX, spanW, rail, uAct, uHover, act, hover) {
  g.lineWidth = 1.6;
  g.lineCap = 'round';
  for (let s = 0; s < ARC_INDICATOR_STEPS; s++) {
    const f0 = s / ARC_INDICATOR_STEPS;
    const f1 = (s + 1) / ARC_INDICATOR_STEPS;
    const ua = clamp(uAct + (f0 * 2 - 1) * ARC_INDICATOR_HALF_U, 0, 1);
    const ub = clamp(uAct + (f1 * 2 - 1) * ARC_INDICATOR_HALF_U, 0, 1);
    const bell = Math.sin(((f0 + f1) * 0.5) * Math.PI);
    const a = bell * bell * 0.96;
    if (a <= 0.02) continue;
    g.strokeStyle = rgbaStr(LIME_R, LIME_G, LIME_B, a);
    g.beginPath();
    g.moveTo(padX + ua * spanW, arcYAt(rail, ua));
    g.lineTo(padX + ub * spanW, arcYAt(rail, ub));
    g.stroke();
  }
  if (uHover >= 0 && hover !== act) {
    const ha = clamp(uHover - 0.04, 0, 1);
    const hb = clamp(uHover + 0.04, 0, 1);
    g.strokeStyle = rgbaStr(BONE_R, BONE_G, BONE_B, 0.34);
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(padX + ha * spanW, arcYAt(rail, ha));
    g.lineTo(padX + hb * spanW, arcYAt(rail, hb));
    g.stroke();
  }
}

export function bindWeatherHorizon(ctx, onPick) {
  const $ = ctx.$ || ((s) => document.querySelector(s));
  const el = $('#wx');
  if (!el) return null;
  const cv = el.querySelector('#wxCv');
  const buttons = [...el.querySelectorAll('button[data-v]')];
  if (buttons.length < 4) return null;

  const dock = $('#dock');
  const cityPane = $('#dockCity');
  const scope = ctx.resources.createScope('weather-horizon');
  const win = typeof window !== 'undefined' ? window : null;
  const doc = typeof document !== 'undefined' ? document : null;
  const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  const reqRaf = (fn) => (win?.requestAnimationFrame ? win.requestAnimationFrame(fn) : 0);
  const canRaf = (id) => { if (id && win?.cancelAnimationFrame) win.cancelAnimationFrame(id); };

  const reducedMql = win?.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const coarseMql = win?.matchMedia ? win.matchMedia('(pointer: coarse)') : null;
  let reduced = !!reducedMql?.matches || !!ctx.REDUCED;
  let isCoarse = !!coarseMql?.matches;

  const envInitial = Number.isFinite(ctx.ENV?.wxMode) ? clamp(Math.round(ctx.ENV.wxMode), 0, 3) : -1;
  const domInitial = buttons.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  let currentMode = envInitial >= 0 ? envInitial : (domInitial >= 0 ? domInitial : 1);

  let disposed = false;
  let activePointerId = null;
  let downX = 0;
  let dragMoved = false;
  let suppressClickUntil = 0;
  let suppressAllClicksUntil = 0;
  let hoverIdx = -1;
  let wheelAcc = 0;
  let wheelLastMs = 0;
  let warmTimer = 0;
  let rafId = 0;
  let prevMs = 0;
  let simTime = 0;
  let cssW = 0;
  let cssH = 0;
  let dprCached = 0;

  let pos = currentMode;
  let vel = 0;
  let switchT = 1;
  let switchU = STOP_FRACS[currentMode];
  let pulse = 0;
  let pulseProg = 1;
  let pulseSeed = 11.0;
  let nextPulse = 5.4;

  const glints = new Float32Array(FIN_N);
  const autoDrops = Array.from({ length: 4 }, (_, i) => ({
    v: (i / 4) * 18,
    col: 18 + i * 2,
  }));
  const rainDrops = Array.from({ length: 10 }, (_, i) => ({
    v: detHash(i * 19.7 + 111) * 24,
    col: Math.floor(detHash(i * 7.1 + 116) * (FIN_N - 6)) + 3,
  }));
  const stormDrops = Array.from({ length: 12 }, (_, i) => ({
    u: detHash(i * 11.3 + 100),
    v: detHash(i * 19.7 + 111) * 26,
    l: 4.8 + (i % 3) * 1.9,
  }));

  let g = null;
  if (cv && typeof cv.getContext === 'function') {
    try { g = cv.getContext('2d'); } catch { g = null; }
  }

  function hasCls(node, name) {
    return !!node?.classList?.contains?.(name);
  }

  function isBlocked() {
    if (disposed || !el) return true;
    if (doc?.hidden) return true;
    if (dock && (dock.inert || hasCls(dock, 'collapsed') || hasCls(dock, 'rows-moving')
      || hasCls(dock, 'liquid-sheet') || hasCls(dock, 'liquid-body')
      || dock.hasAttribute?.('aria-busy'))) return true;
    if (doc?.body && hasCls(doc.body, 'hud-hidden')) return true;
    if (cityPane && (cityPane.hidden || cityPane.inert)) return true;
    return false;
  }

  function isVisible() {
    if (disposed || !el || doc?.hidden) return false;
    if (dock && (dock.inert || hasCls(dock, 'collapsed') || hasCls(dock, 'rows-moving')
      || hasCls(dock, 'liquid-sheet'))) return false;
    if (doc?.body && hasCls(doc.body, 'hud-hidden')) return false;
    if (cityPane && cityPane.hidden) return false;
    return true;
  }

  function syncDom(visualActive = currentMode) {
    for (let i = 0; i < buttons.length; i++) {
      const b = buttons[i];
      b.setAttribute('aria-pressed', String(i === currentMode));
      if (b.dataset) {
        b.dataset.preview = String(activePointerId !== null && dragMoved && i === visualActive && i !== currentMode);
        b.dataset.hover = String(i === hoverIdx && i !== visualActive);
      }
    }
    el.style?.setProperty?.('--wx-choice', String(currentMode));
  }

  function scheduleWarmCity() {
    if (warmTimer) { clearTimeout(warmTimer); warmTimer = 0; }
    if (!dock || typeof ctx.warmHudSheet !== 'function' || disposed) return;
    warmTimer = setTimeout(() => {
      warmTimer = 0;
      if (disposed || isBlocked()) return;
      ctx.warmHudSheet?.(dock, 'city', 40);
    }, WARM_DEBOUNCE_MS);
  }

  function triggerModeCue(next) {
    switchU = STOP_FRACS[next];
    if (reduced) {
      pos = next;
      vel = 0;
      switchT = 1;
      pulse = 0;
      pulseProg = 1;
      return;
    }
    switchT = 0;
    if (next === 3) {
      pulse = 1;
      pulseProg = 0;
      pulseSeed += 3.7;
      nextPulse = 5.8;
    }
  }

  function commitMode(idx, { playAudio = true, notify = true } = {}) {
    if (disposed) return false;
    const next = clamp(Math.round(idx), 0, buttons.length - 1);
    const changed = next !== currentMode;
    currentMode = next;
    syncDom(currentMode);
    if (!changed) return false;
    triggerModeCue(next);
    if (playAudio) ctx.audio?.playUiTick?.('seg');
    if (notify && typeof onPick === 'function') onPick(next);
    ensureRunning(true);
    scheduleWarmCity();
    return true;
  }

  function reconcileExternalMode() {
    if (activePointerId !== null || disposed) return;
    const raw = ctx.ENV?.wxMode;
    if (!Number.isFinite(raw)) return;
    const ext = clamp(Math.round(raw), 0, buttons.length - 1);
    if (ext !== currentMode) {
      currentMode = ext;
      syncDom(currentMode);
      triggerModeCue(ext);
      scheduleWarmCity();
    }
  }

  function valFromClientX(clientX) {
    const r = el.getBoundingClientRect?.();
    if (!r || r.width <= 0) return currentMode;
    const u = clamp((clientX - r.left) / r.width, 0, 1);
    return clamp((u - 0.125) / 0.75, 0, 1) * (buttons.length - 1);
  }

  function cancelDrag() {
    if (activePointerId === null) return;
    const pid = activePointerId;
    activePointerId = null;
    dragMoved = false;
    hoverIdx = -1;
    try {
      if (el.hasPointerCapture?.(pid)) el.releasePointerCapture(pid);
    } catch { /* pointer capture already released */ }
    syncDom(currentMode);
    ensureRunning(true);
  }

  function sizeCanvas() {
    if (!cv || !g) return false;
    const r = cv.getBoundingClientRect?.() || el.getBoundingClientRect?.();
    const w = Math.max(0, r?.width || 0);
    const h = Math.max(0, r?.height || 0);
    if (w < 4 || h < 4) { cssW = 0; cssH = 0; return false; }
    const dpr = Math.min(win?.devicePixelRatio || 1, 2);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (cv.width !== bw || cv.height !== bh) {
      cv.width = bw;
      cv.height = bh;
    }
    cssW = w;
    cssH = h;
    dprCached = dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function renderFrame(dt) {
    if (!g || (cssW < 4 && !sizeCanvas())) return false;
    const curDpr = Math.min(win?.devicePixelRatio || 1, 2);
    if (curDpr !== dprCached) sizeCanvas();
    const w = cssW, h = cssH;

    const labelH = isCoarse ? LABEL_H_COARSE : LABEL_H_DESKTOP;
    const rail = Math.max(24, h - labelH);
    const padX = Math.min(11, w * 0.12);
    const spanW = Math.max(8, w - padX * 2);

    if (activePointerId === null) {
      if (reduced) {
        pos = currentMode;
        vel = 0;
      } else {
        vel += ((currentMode - pos) * 165 - vel * 22) * dt;
        pos += vel * dt;
        if (Math.abs(currentMode - pos) < 0.0005 && Math.abs(vel) < 0.001) {
          pos = currentMode;
          vel = 0;
        }
      }
    }

    switchT = Math.min(1, switchT + (reduced ? 1 : dt * 1.75));
    for (let i = 0; i < FIN_N; i++) {
      glints[i] = Math.max(0, glints[i] - dt * 5.2);
    }

    if (currentMode === 3 && !reduced) {
      nextPulse -= dt;
      if (nextPulse <= 0) {
        pulse = 1;
        pulseProg = 0;
        pulseSeed += 3.7;
        nextPulse = 5.6 + detHash(pulseSeed) * 2.2;
      }
    }
    pulse = Math.max(0, pulse - dt * 2.9);
    pulseProg = Math.min(1, pulseProg + dt * 2.6);

    const p = clamp(pos, 0, 3);
    const autoW = clamp(1 - p, 0, 1);
    const clearW = clamp(1 - Math.abs(p - 1), 0, 1);
    const rainW = clamp(1 - Math.abs(p - 2), 0, 1);
    const stormW = clamp(p - 2, 0, 1);

    const worldFlash = !reduced && Number.isFinite(ctx.U?.uFlash?.value) ? clamp(ctx.U.uFlash.value, 0, 1) : 0;
    const bolt = reduced ? 0.68 * stormW : Math.max(pulse, currentMode === 3 ? worldFlash : 0) * stormW;

    const rx = w * (0.125 + (p / 3) * 0.75);
    const uAct = (rx - padX) / spanW;
    const showHover = hoverIdx >= 0 && hoverIdx !== currentMode && activePointerId === null;
    const uHover = showHover ? (w * STOP_FRACS[hoverIdx] - padX) / spanW : -1;
    const monasU = MONAS_COL / (FIN_N - 1);
    const monasX = padX + monasU * spanW;
    const monasTop = arcYAt(rail, monasU) - SKY_H[MONAS_COL];
    const phase = reduced ? 0.5 : simTime * 2.1;

    g.clearRect(0, 0, w, h);

    /* 1) Subtle convex curved horizon spine (from 03A Equatorial Arc) */
    g.strokeStyle = rgbaStr(BONE_R, BONE_G, BONE_B, 0.11);
    g.lineWidth = 0.75;
    g.beginPath();
    for (let i = 0; i < FIN_N; i++) {
      const u = i / (FIN_N - 1);
      const x = padX + u * spanW;
      const y = arcYAt(rail, u);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    /* 2) Unified dot-grid weather sky (zero radial fog, zero milky wash) */
    if (autoW > 0.02) {
      drawDotSun(g, w * 0.25, lerp(18, 10.4, autoW), autoW * 0.94, phase, 0.78);
      const clU = reduced ? 0.34 : 0.22 + 0.42 * (0.5 + 0.5 * Math.sin(simTime * 0.26 - 0.7));
      const clX = padX + clU * spanW;
      const clY = lerp(4, 11.8, autoW);
      drawPixelDrops(
        g, padX, spanW, rail, glints, autoDrops, 4, clY + 1.5, 24, dt,
        autoW * 0.85, (clU - 0.045) * (FIN_N - 1), (clU + 0.045) * (FIN_N - 1), reduced,
      );
      drawDotCloud(g, clX, clY, autoW * 0.92, false, 0);
    }
    if (clearW > 0.02) {
      drawDotSun(g, w * 0.375, lerp(19, 10.6, clearW), clearW, phase * 0.8, 1.0);
    }
    if (rainW > 0.02) {
      const cy = lerp(3, 10.8, rainW);
      drawPixelDrops(
        g, padX, spanW, rail, glints, rainDrops, 10, cy + 1.5, 27, dt,
        rainW * 0.9, 5, FIN_N - 6, reduced,
      );
      drawDotCloud(g, w * (reduced ? 0.30 : 0.30 + Math.sin(simTime * 0.2) * 0.04), cy, rainW * 0.9, false, 0);
      drawDotCloud(g, w * (reduced ? 0.72 : 0.72 + Math.cos(simTime * 0.18) * 0.04), cy - 0.5, rainW * 0.94, true, 0);
    }
    if (stormW > 0.02) {
      const cy = lerp(3, 10.6, stormW);
      drawSlantedRain(
        g, padX + 7, w - padX - 7, cy + 2, rail - 8, stormDrops, 12, 44, 0.28, dt,
        0.56 * stormW + (reduced ? 0 : bolt * 0.24), reduced,
      );
      if (bolt > 0.02) {
        drawSteppedBolt(g, monasX + 3, cy + 0.8, monasX, monasTop - 5.2, reduced ? 1 : pulseProg, bolt);
      }
      drawDotCloud(g, w * 0.26, cy, stormW * 0.84, false, bolt * 0.35);
      drawDotCloud(g, monasX, cy + 0.4, stormW * 0.98, true, bolt);
      drawDotCloud(g, w * 0.82, cy - 0.3, stormW * 0.88, false, bolt * 0.45);
    }

    /* 3) 59 stacked micro-dot columns riding the curved horizon (0 parallax) */
    const hasWave = switchT < 1 && !reduced;
    const waveSu = hasWave ? (w * switchU - padX) / spanW : 0;
    const waveRad = switchT * 0.95;
    const waveEnv = (1 - switchT) * (1 - switchT);

    for (let i = 0; i < FIN_N; i++) {
      const u = i / (FIN_N - 1);
      const x = padX + u * spanW;
      const yBase = arcYAt(rail, u);
      const edge = smoothstep(0, 0.055, u) * (1 - smoothstep(0.945, 1, u));
      const gate = gauss(u - uAct, 0.09);
      const hov = uHover >= 0 ? gauss(u - uHover, 0.07) * 0.26 : 0;
      const wave = hasWave ? gauss(Math.abs(u - waveSu) - waveRad, 0.075) * waveEnv : 0;
      const rows = SKY_ROWS[i] + (wave > 0.45 ? 1 : 0);
      const isMonas = i === MONAS_COL;
      const glint = glints[i];

      for (let r = 0; r < rows; r++) {
        const y = yBase - (r + 1) * DOT_STEP + 0.8;
        const frac = (r + 1) / rows;
        const isTop = r === rows - 1;
        let a = (0.14 + frac * 0.18 + gate * (0.28 + frac * 0.46) + hov * frac + (isMonas ? 0.16 : 0)) * edge;
        let cr = BONE_R, cg = BONE_G, cb = BONE_B;

        if (isTop && (gate > 0.28 || glint > 0.15 || wave > 0.35)) {
          if (glint <= 0.15) {
            writeCrispRamp(Math.max(gate, wave * 0.8));
            cr = SCRATCH_RGB[0]; cg = SCRATCH_RGB[1]; cb = SCRATCH_RGB[2];
          }
          a = clamp(Math.max(a, Math.max(gate, glint, wave) * edge), 0, 1);
        }
        if (isMonas && bolt > 0.05 && r >= rows - 6) {
          writeCrispRamp(clamp(0.4 + bolt * 0.7, 0, 1));
          cr = SCRATCH_RGB[0]; cg = SCRATCH_RGB[1]; cb = SCRATCH_RGB[2];
          a = clamp(a + bolt * 0.75, 0, 1);
        }
        g.fillStyle = rgbaStr(cr, cg, cb, a);
        g.fillRect(x - 0.85, y, 1.7, 1.6);
      }
    }

    /* 4) Monas diamond Lidah Api + tapered curved lime/hover arc indicator */
    const mLit = clamp(clearW + gauss(monasU - uAct, 0.15) * 0.9 + bolt, 0, 1);
    drawDiamondFlame(g, monasX, monasTop - 3.6, mLit, clearW);
    drawCurvedIndicator(g, padX, spanW, rail, uAct, uHover, currentMode, hoverIdx);
    return true;
  }

  function stopRaf() {
    if (rafId) { canRaf(rafId); rafId = 0; }
    prevMs = 0;
  }

  function shouldAnimate() {
    if (!isVisible() || !g) return false;
    if (!reduced) return true;
    return activePointerId !== null || Math.abs(pos - currentMode) > 0.002 || pulse > 0.005 || switchT < 1;
  }

  function tick(ts) {
    rafId = 0;
    if (disposed) return;
    if (!isVisible()) { cancelDrag(); return; }
    reconcileExternalMode();
    const dt = prevMs ? Math.min(0.05, Math.max(0, (ts - prevMs) / 1000)) : 0;
    prevMs = ts;
    simTime += dt;
    renderFrame(dt);
    if (shouldAnimate()) rafId = reqRaf(tick);
  }

  function ensureRunning(paintNow = false) {
    if (disposed) return;
    if (!isVisible()) { cancelDrag(); stopRaf(); return; }
    if (paintNow) {
      sizeCanvas();
      renderFrame(0);
    }
    if (!rafId && shouldAnimate()) rafId = reqRaf(tick);
  }

  /* Pointer interaction (single primary pointer, drag scrub commits once on release) */
  scope.trackListener(el, 'pointerdown', (e) => {
    if (disposed || isBlocked()) return;
    if (e.isPrimary === false) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerId !== null) return;
    e.stopPropagation?.();
    activePointerId = e.pointerId ?? 1;
    downX = e.clientX ?? 0;
    dragMoved = false;
    hoverIdx = Math.round(valFromClientX(downX));
    try { el.setPointerCapture?.(activePointerId); } catch { /* ignore */ }
    syncDom(currentMode);
    ensureRunning(true);
  });

  scope.trackListener(el, 'pointermove', (e) => {
    if (disposed || !isVisible()) return;
    if (activePointerId !== null) {
      if ((e.pointerId ?? 1) !== activePointerId) return;
      if (Math.abs((e.clientX ?? downX) - downX) >= DRAG_THRESHOLD_PX) dragMoved = true;
      if (dragMoved) {
        pos = valFromClientX(e.clientX ?? downX);
        vel = 0;
        const preview = Math.round(pos);
        hoverIdx = preview;
        syncDom(preview);
      }
      ensureRunning(reduced);
    } else if (!isBlocked()) {
      const nextHov = Math.round(valFromClientX(e.clientX ?? 0));
      if (nextHov !== hoverIdx) {
        hoverIdx = nextHov;
        syncDom(currentMode);
        ensureRunning(reduced);
      } else {
        ensureRunning(false);
      }
    }
  });

  scope.trackListener(el, 'pointerup', (e) => {
    if (activePointerId === null || (e.pointerId ?? 1) !== activePointerId) return;
    const pid = activePointerId;
    const wasDrag = dragMoved;
    activePointerId = null;
    dragMoved = false;
    try {
      if (el.hasPointerCapture?.(pid)) el.releasePointerCapture(pid);
    } catch { /* ignore */ }
    const now = nowMs();
    suppressClickUntil = now + CLICK_SUPPRESS_MS;
    if (wasDrag) suppressAllClicksUntil = now + CLICK_SUPPRESS_MS;
    if (isBlocked()) {
      syncDom(currentMode);
      return;
    }
    const target = wasDrag ? Math.round(pos) : Math.round(valFromClientX(e.clientX ?? downX));
    commitMode(target, { playAudio: true });
    if (wasDrag) ensureRunning(true);
  });

  scope.trackListener(el, 'pointercancel', (e) => {
    if (activePointerId !== null && (e.pointerId ?? 1) === activePointerId) cancelDrag();
  });
  scope.trackListener(el, 'lostpointercapture', () => {
    if (activePointerId !== null) cancelDrag();
  });
  scope.trackListener(el, 'pointerleave', () => {
    if (activePointerId === null && hoverIdx !== -1) {
      hoverIdx = -1;
      syncDom(currentMode);
      ensureRunning(reduced);
    }
  });

  /* Button click (handles keyboard Enter/Space & programmatic .click(); deduplicates post-pointerup click) */
  buttons.forEach((btn, i) => {
    scope.trackListener(btn, 'click', (e) => {
      if (disposed || isBlocked()) return;
      const now = nowMs();
      if (now < suppressAllClicksUntil) return;
      const isPointerClick = (e?.detail ?? 0) > 0;
      if (isPointerClick && now < suppressClickUntil) return;
      commitMode(i, { playAudio: true });
    });
  });

  /* Keyboard navigation & Escape cancel mid-drag */
  scope.trackListener(el, 'keydown', (e) => {
    if (disposed) return;
    suppressAllClicksUntil = 0;
    suppressClickUntil = 0;
    if (e.key === 'Escape' && activePointerId !== null) {
      e.preventDefault?.();
      cancelDrag();
      return;
    }
    if (isBlocked()) return;
    let next = null;
    if (e.key === 'ArrowRight') next = clamp(currentMode + 1, 0, buttons.length - 1);
    else if (e.key === 'ArrowLeft') next = clamp(currentMode - 1, 0, buttons.length - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = buttons.length - 1;
    if (next !== null) {
      e.preventDefault?.();
      commitMode(next, { playAudio: true });
      buttons[next].focus?.({ preventScroll: true });
    }
  });

  /* Trackpad-safe accumulated scroll wheel stepping */
  scope.trackListener(el, 'wheel', (e) => {
    if (disposed || isBlocked() || activePointerId !== null) return;
    e.preventDefault?.();
    e.stopPropagation?.();
    const t = nowMs();
    if (t - wheelLastMs > WHEEL_IDLE_MS) wheelAcc = 0;
    wheelLastMs = t;
    const dx = Number(e.deltaX) || 0;
    const dy = Number(e.deltaY) || 0;
    wheelAcc += Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(wheelAcc) >= WHEEL_STEP_PX) {
      const dir = wheelAcc > 0 ? 1 : -1;
      wheelAcc = 0;
      commitMode(clamp(currentMode + dir, 0, buttons.length - 1), { playAudio: true });
    }
  }, { passive: false });

  /* Window / visibility / media-query / context-loss lifecycle guards */
  const onStateBoundary = () => {
    if (disposed) return;
    if (!isVisible()) { cancelDrag(); stopRaf(); }
    else { reconcileExternalMode(); ensureRunning(true); }
  };
  if (win) {
    scope.trackListener(win, 'blur', cancelDrag);
    scope.trackListener(win, 'resize', () => {
      if (disposed) return;
      sizeCanvas();
      if (isVisible()) renderFrame(0);
    });
  }
  if (doc) scope.trackListener(doc, 'visibilitychange', onStateBoundary);
  if (ctx.renderer?.domElement) {
    scope.trackListener(ctx.renderer.domElement, 'webglcontextlost', () => { cancelDrag(); stopRaf(); });
    scope.trackListener(ctx.renderer.domElement, 'webglcontextrestored', onStateBoundary);
  }
  if (reducedMql?.addEventListener) {
    scope.trackListener(reducedMql, 'change', (e) => {
      reduced = !!e.matches || !!ctx.REDUCED;
      if (reduced) { pos = currentMode; vel = 0; switchT = 1; pulse = 0; pulseProg = 1; }
      ensureRunning(true);
    });
  }
  if (coarseMql?.addEventListener) {
    scope.trackListener(coarseMql, 'change', (e) => {
      isCoarse = !!e.matches;
      sizeCanvas();
      if (isVisible()) renderFrame(0);
    });
  }

  let resizeObs = null;
  if (typeof ResizeObserver === 'function') {
    resizeObs = new ResizeObserver(() => {
      if (disposed) return;
      sizeCanvas();
      if (isVisible()) renderFrame(0);
    });
    resizeObs.observe(el);
  }

  let mutObs = null;
  if (typeof MutationObserver === 'function') {
    mutObs = new MutationObserver(() => {
      if (disposed) return;
      if (isBlocked() && activePointerId !== null) cancelDrag();
      onStateBoundary();
    });
    const attrCfg = { attributes: true, attributeFilter: ['class', 'hidden', 'inert', 'aria-busy'] };
    if (dock) mutObs.observe(dock, attrCfg);
    if (cityPane) mutObs.observe(cityPane, attrCfg);
    if (doc?.body) mutObs.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  }

  const api = {
    getMode: () => currentMode,
    setMode: (v, opts) => commitMode(v, opts),
    syncFromEnv: reconcileExternalMode,
    cancelDrag,
    renderNow: () => { if (!disposed) { sizeCanvas(); return renderFrame(0); } return false; },
    isDragging: () => activePointerId !== null,
    isRunning: () => rafId !== 0,
    dispose: () => scope.dispose(),
  };
  ctx.wxHorizon = api;

  scope.trackCleanup(() => {
    disposed = true;
    cancelDrag();
    stopRaf();
    if (warmTimer) { clearTimeout(warmTimer); warmTimer = 0; }
    resizeObs?.disconnect();
    resizeObs = null;
    mutObs?.disconnect();
    mutObs = null;
    if (cv) { cv.width = 0; cv.height = 0; }
    g = null;
    if (ctx.wxHorizon === api) ctx.wxHorizon = undefined;
  });

  syncDom(currentMode);
  ensureRunning(true);
  return api;
}

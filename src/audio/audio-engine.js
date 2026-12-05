import {
  createEventDirector,
  clamp,
  smoothstep,
  safeSetTarget,
  safeSetValue,
} from './event-director.js';
import { createSpatialFrustum } from './spatial-frustum.js';
import { createAmbienceLayers, createUrbanReverbBuffer, createUrbanEarlyReflections } from './ambience-layers.js';
import { createSpatialEntities } from './spatial-entities.js';
import { createFoleySynth } from './foley-synth.js';
import { createSampleBank } from './sample-bank.js';

/**
 * JakSim Living Spatial Soundscape Engine v5 — SimCity-Grade 4-Stratum Spatial Audio.
 *
 * Architecture guarantees:
 *   1. Monotonic Generation-Guarded Lifecycle FSM (`bootGen` / `stateGen`):
 *      - Rapid mute/unmute/tab-hide/show can NEVER race or revive stale resume()/suspend() promises.
 *      - Never binds AudioContext.resume() to `wheel` (prevents Chrome/Safari permanent promise deadlock).
 *   2. Exact 4-Stratum Zoom Acoustics (Macro -> Skyline -> Corridor -> Micro):
 *      - Uses single source of truth `camFrame` strata from `spatial-frustum.js` (`computeZoomStrata`).
 *      - Helicopters HARD ZERO at macro overview; monotonic ground/train/traffic presence into micro zoom.
 *   3. Context-Aware World Sensing:
 *      - 3-channel land-use grid: Green Parks, Calm Ponds (`WATERP`), & Flowing Rivers/Canals (`REC.w`: Ciliwung, BKB, Kali Grogol).
 *      - Precomputed ground-level railway crossings (`perlintasan sebidang`) from `RAILPL` x `ROADS`.
 *      - Frustum-tight traffic scanner tracking macet, free-flow, green-wave launch, scooter swarm, ngetem, & CFD bikes.
 *      - Schedule-accurate crowd sampler ignoring hidden/inactive `cfd` / `jumat` / `warung` / `pkl` peds.
 *   4. Central Event Director:
 *      - Suppresses sound bursts during camera teleports (>120 m), rapid time-of-day scrubs, and tab resumes.
 *      - Smoothly ducks ambient beds during hero events (train horns, flybys, thunder) for clean mix separation.
 */

function safeGet(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }

/** Compute smooth 5-phase Jakarta Time-of-Day weights (Pagi, Siang, Sore, Malam, Dini Hari). */
function computeTimeOfDayWeights(h) {
  const hr = ((h % 24) + 24) % 24;
  const pagiK     = smoothstep(4.8, 5.8, hr) * (1 - smoothstep(9.2, 10.6, hr));
  const siangK    = smoothstep(9.5, 10.8, hr) * (1 - smoothstep(14.8, 16.0, hr));
  const soreK     = smoothstep(15.0, 16.2, hr) * (1 - smoothstep(18.8, 20.0, hr));
  const malamK    = smoothstep(19.0, 20.2, hr) * (1 - smoothstep(23.0, 24.0, hr));
  const diniHariK = clamp((1 - smoothstep(4.2, 5.5, hr)) + smoothstep(23.2, 24.0, hr), 0, 1);
  let todLabel = 'SIANG';
  if (diniHariK >= 0.5) todLabel = 'DINI_HARI';
  else if (pagiK >= 0.5) todLabel = 'PAGI';
  else if (soreK >= 0.5) todLabel = 'SORE';
  else if (malamK >= 0.5) todLabel = 'MALAM';
  return { pagiK, siangK, soreK, malamK, diniHariK, todLabel };
}

/**
 * Pre-bake fast 160x256 3-channel land-use grid (~35m/cell across 5.6km x 9.1km JakPus+JakBar+JakSel):
 *   - green: parks (`GREEN`) + street trees (`TREES`)
 *   - pond:  calm ornamental ponds & pools (`WATERP`)
 *   - river: flowing rivers & canals (`REC.w`: Ciliwung, Banjir Kanal Barat, Kali Grogol, Cideng)
 */
function buildLandUseGrid(ctx) {
  const { GREEN, WATERP, REC, TREES, SX0, SZ0, SW, SD, inRing, pts2 } = ctx;
  const GW = 160, GH = 256;
  const green = new Float32Array(GW * GH);
  const pond  = new Float32Array(GW * GH);
  const river = new Float32Array(GW * GH);
  const cellW = SW / GW, cellD = SD / GH;

  const stampDisk = (arr, px, pz, val, radiusCells = 0) => {
    const ix0 = Math.floor((px - SX0) / cellW);
    const iz0 = Math.floor((pz - SZ0) / cellD);
    for (let dz = -radiusCells; dz <= radiusCells; dz++) {
      const iz = iz0 + dz; if (iz < 0 || iz >= GH) continue;
      for (let dx = -radiusCells; dx <= radiusCells; dx++) {
        const ix = ix0 + dx; if (ix < 0 || ix >= GW) continue;
        const idx = iz * GW + ix;
        if (arr[idx] < val) arr[idx] = val;
      }
    }
  };

  const stampRing = (ring, arr, val, stampEdges = false) => {
    if (!ring || ring.length < 3) return;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i];
      if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
      if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1];
    }
    const ix0 = Math.max(0, Math.floor((x0 - SX0) / cellW));
    const ix1 = Math.min(GW - 1, Math.ceil((x1 - SX0) / cellW));
    const iz0 = Math.max(0, Math.floor((z0 - SZ0) / cellD));
    const iz1 = Math.min(GH - 1, Math.ceil((z1 - SZ0) / cellD));
    if (inRing) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const cz = SZ0 + (iz + 0.5) * cellD;
        for (let ix = ix0; ix <= ix1; ix++) {
          const cx = SX0 + (ix + 0.5) * cellW;
          if (inRing(cx, cz, ring)) {
            const idx = iz * GW + ix;
            if (arr[idx] < val) arr[idx] = val;
          }
        }
      }
    }
    if (stampEdges || !inRing) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.max(1, Math.ceil(segL / (Math.min(cellW, cellD) * 0.75)));
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          stampDisk(arr, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, val, 0);
        }
      }
    }
  };

  if (GREEN) {
    for (let i = 0; i < GREEN.length; i++) {
      const g = GREEN[i];
      stampRing(Array.isArray(g?.[0]?.[0]) ? g[0] : g, green, 0.88, false);
    }
  }
  if (TREES) {
    for (let i = 0; i < TREES.length; i++) {
      const tr = TREES[i];
      const x = tr[0] ?? tr.x, z = tr[1] ?? tr.z;
      if (x === undefined || z === undefined) continue;
      const ix = Math.floor((x - SX0) / cellW);
      const iz = Math.floor((z - SZ0) / cellD);
      if (ix >= 0 && ix < GW && iz >= 0 && iz < GH) {
        const idx = iz * GW + ix;
        green[idx] = Math.min(1, green[idx] + 0.09);
      }
    }
  }
  if (WATERP) {
    for (let i = 0; i < WATERP.length; i++) {
      const w = WATERP[i];
      stampRing(Array.isArray(w?.[0]?.[0]) ? w[0] : w, pond, 1.0, true);
    }
  }
  if (REC?.w && pts2) {
    for (let i = 0; i < REC.w.length; i++) {
      const wr = REC.w[i];
      if (!wr?.p) continue;
      const pts = pts2(wr.p);
      if (!pts || pts.length < 2) continue;
      const val = clamp(0.65 + (wr.w || 6) / 28, 0.65, 1.0);
      const radCells = (wr.w || 6) >= 18 ? 1 : 0;
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.max(1, Math.ceil(segL / (Math.min(cellW, cellD) * 0.65)));
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          stampDisk(river, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, val, radCells);
        }
      }
    }
  }

  const blur = src => {
    const dst = new Float32Array(GW * GH);
    for (let iz = 0; iz < GH; iz++) {
      for (let ix = 0; ix < GW; ix++) {
        let sum = 0, cnt = 0;
        for (let dz = -1; dz <= 1; dz++) {
          const z = iz + dz; if (z < 0 || z >= GH) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const x = ix + dx; if (x < 0 || x >= GW) continue;
            sum += src[z * GW + x]; cnt++;
          }
        }
        dst[iz * GW + ix] = sum / cnt;
      }
    }
    return dst;
  };

  const gBlur = blur(green);
  const pBlur = blur(pond);
  const rBlur = blur(river);

  const sampleBilinear = (arr, fx, fz) => {
    const ix = clamp(Math.floor(fx), 0, GW - 2);
    const iz = clamp(Math.floor(fz), 0, GH - 2);
    const ux = clamp(fx - ix, 0, 1);
    const uz = clamp(fz - iz, 0, 1);
    const i00 = iz * GW + ix;
    return (arr[i00] * (1 - ux) + arr[i00 + 1] * ux) * (1 - uz)
         + (arr[i00 + GW] * (1 - ux) + arr[i00 + GW + 1] * ux) * uz;
  };

  return function sampleLandUse(x, z) {
    const fx = ((x - SX0) / SW) * (GW - 1);
    const fz = ((z - SZ0) / SD) * (GH - 1);
    return [
      sampleBilinear(gBlur, fx, fz),
      sampleBilinear(pBlur, fx, fz),
      sampleBilinear(rBlur, fx, fz),
    ];
  };
}

/**
 * Precompute ground-level railway crossings (`perlintasan sebidang`) by intersecting ground `RAILPL`
 * segments against ground vehicular `ROADS` segments and deduplicating within 38 m.
 */
function buildRailCrossings(ctx) {
  const { RAILPL, ROADS } = ctx;
  if (!RAILPL || !ROADS) return [];

  const SKIP_FOOT = new Set(['footway', 'pedestrian', 'steps', 'path', 'cycleway', 'service']);
  const rSegs = [];
  for (let i = 0; i < RAILPL.length; i++) {
    const seg = RAILPL[i];
    if (!seg || seg.isMrt || (seg.y || 0) >= 2.2 || !seg.pl?.p) continue;
    const p = seg.pl.p;
    for (let k = 0; k < p.length - 1; k++) {
      const a = p[k], b = p[k + 1];
      rSegs.push([
        a[0], a[1], b[0], b[1],
        Math.min(a[0], b[0]), Math.max(a[0], b[0]),
        Math.min(a[1], b[1]), Math.max(a[1], b[1]),
      ]);
    }
  }
  if (!rSegs.length) return [];

  const crossings = [];
  const segIntersect = (ax, az, bx, bz, cx, cz, dx, dz) => {
    const rX = bx - ax, rZ = bz - az;
    const sX = dx - cx, sZ = dz - cz;
    const denom = rX * sZ - rZ * sX;
    if (Math.abs(denom) < 1e-6) return null;
    const qpX = cx - ax, qpZ = cz - az;
    const t = (qpX * sZ - qpZ * sX) / denom;
    const u = (qpX * rZ - qpZ * rX) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return [ax + t * rX, az + t * rZ];
    }
    return null;
  };

  for (let i = 0; i < ROADS.length; i++) {
    const rd = ROADS[i];
    const r = rd?.r;
    if (!r || r.y || r.underpass || SKIP_FOOT.has(r.c) || !rd.pl?.p) continue;
    const p = rd.pl.p;
    for (let k = 0; k < p.length - 1; k++) {
      const a = p[k], b = p[k + 1];
      const rx0 = Math.min(a[0], b[0]), rx1 = Math.max(a[0], b[0]);
      const rz0 = Math.min(a[1], b[1]), rz1 = Math.max(a[1], b[1]);
      for (let ri = 0; ri < rSegs.length; ri++) {
        const rs = rSegs[ri];
        if (rx1 < rs[4] || rx0 > rs[5] || rz1 < rs[6] || rz0 > rs[7]) continue;
        const hit = segIntersect(a[0], a[1], b[0], b[1], rs[0], rs[1], rs[2], rs[3]);
        if (!hit) continue;
        let dup = false;
        for (let ci = 0; ci < crossings.length; ci++) {
          if (Math.hypot(crossings[ci].x - hit[0], crossings[ci].z - hit[1]) < 38) { dup = true; break; }
        }
        if (!dup) crossings.push({ x: hit[0], z: hit[1] });
      }
    }
  }
  return crossings;
}

export function initAudio(ctx) {
  const sampleLandUse = buildLandUseGrid(ctx);
  ctx._railCrossings = buildRailCrossings(ctx);
  const frustum = createSpatialFrustum(ctx);
  const director = createEventDirector();

  const stored = safeGet('dio.audio');
  let muted = stored === '0';
  let volume = 0.88;

  // Monotonic generation-guarded Lifecycle FSM: 'IDLE' | 'STARTING' | 'RUNNING' | 'SUSPENDED'
  let fsmState = 'IDLE';
  let bootGen = 0;
  let stateGen = 0;
  let ac = null;
  let ready = false;
  let startPromise = null;
  let masterGain = null;
  let toneShelf = null;
  let reverbGain = null;
  let earlyRefl = null;
  let catGains = null;
  let meters = null;
  let ambience = null;
  let entities = null;
  let foley = null;
  let sampleBank = null;
  let _acc = 0;
  let _lastState = null;
  let _zoomDirVel = 0;
  let _suspendTimer = 0;
  let _prevCamX = null;
  let _prevCamZ = null;
  let _prevHour = null;

  const _meterBuf = new Float32Array(256);
  const readDb = (an) => {
    if (!an) return -99;
    an.getFloatTimeDomainData(_meterBuf);
    let sum = 0;
    for (let i = 0; i < _meterBuf.length; i++) sum += _meterBuf[i] * _meterBuf[i];
    const rms = Math.sqrt(sum / _meterBuf.length);
    return rms > 1e-5 ? +(20 * Math.log10(rms)).toFixed(1) : -99;
  };
  const readMeters = () => (!meters ? null : {
    master:   readDb(meters.master),
    traffic:  readDb(meters.traffic),
    trains:   readDb(meters.trains),
    aviation: readDb(meters.aviation),
    weather:  readDb(meters.weather),
    ecology:  readDb(meters.ecology),
  });

  const _dbgOn = typeof location !== 'undefined' && new URLSearchParams(location.search).has('audiodebug');
  let _dbgEl = null;
  const updateAudioDebug = () => {
    if (!_dbgOn) return;
    if (!_dbgEl && typeof document !== 'undefined') {
      _dbgEl = document.createElement('pre');
      _dbgEl.id = 'audio-debug-hud';
      _dbgEl.style.cssText = 'position:fixed;top:12px;left:12px;z-index:9999;background:rgba(10,14,20,0.88);color:#d7f3e3;font:11px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;padding:8px 10px;border-radius:6px;pointer-events:none;white-space:pre;max-width:600px;';
      document.body.appendChild(_dbgEl);
    }
    if (!_dbgEl) return;
    const s = _lastState;
    const v = s?.voices || {};
    const ev = v.events || {};
    const m = readMeters() || {};
    const ds = director.getStats();
    const sb = sampleBank?.getStats?.() || { loaded: 0, total: 0, activeDecks: 0 };
    _dbgEl.textContent = s
      ? `AUDIO v6 REALPACK | fsm=${fsmState} ac=${ac?.state} worklet=${!!ambience?.isWorklet} hrtf=${entities?.hrtf} smp=${sb.loaded}/${sb.total}(act=${sb.activeDecks})\n` +
        `region=${s.dominantRegion || 'JAKARTA'} (pk=${(s.regionParkK||0).toFixed(2)} mkt=${(s.regionMarketK||0).toFixed(2)} nl=${(s.regionNightlifeK||0).toFixed(2)} cbd=${(s.regionCbdK||0).toFixed(2)} tol=${(s.tolDens||0).toFixed(2)} riv=${(s.riverK||0).toFixed(2)})\n` +
        `zoom=${s.zoom.toFixed(2)} zNorm=${s.zNorm.toFixed(2)} earY=${s.earY.toFixed(0)}m airLPF=${s.airLPF.toFixed(0)}Hz M/S/C/u=${s.macroK.toFixed(2)}/${s.skyK.toFixed(2)}/${s.corridorK.toFixed(2)}/${s.microK.toFixed(2)}\n` +
        `gates(heli/jet/trn)=${s.heliZoomGate.toFixed(2)}/${s.jetZoomGate.toFixed(2)}/${s.trainZoomGate.toFixed(2)} duck=${ds.heroDuck.toFixed(2)} supp=${ds.suppressed ? 1 : 0} xings=${ctx._railCrossings.length}\n` +
        `dBFS: M=${m.master} traf=${m.traffic} trn=${m.trains} avi=${m.aviation} wx=${m.weather} eco=${m.ecology}\n` +
        `traf FL/FR/RL/RR=${s.trafQuad.map(x => x.toFixed(2)).join('/')} macet=${s.macetK.toFixed(2)} flow=${s.flowK.toFixed(2)} lnch=${s.launchK.toFixed(2)} sct=${s.scooterSwarmK.toFixed(2)}\n` +
        `voices: jets=${v.jets||0} helis=${v.helis||0}(vis ${v.heliVis0}/${v.heliVis1}/${v.heliVis2}) trn=${v.trains||0} veh=${v.vehs||0} fnt=${v.fountains||0} xing=${v.xingActive||0} dep=${v.depotActive||0}\n` +
        `ev(arr/wrn/hrn/clk/xng/tap/thn)=${ev.arrive||0}/${ev.departWarn||0}/${ev.departHorn||0}/${ev.railClacks||0}/${ev.xingBell||0}/${ev.tjTapsFired||0}/${ev.thunders||0} tod=${s.todLabel}(${s.hour.toFixed(2)}) rain=${s.rainLocal.toFixed(2)} strm=${s.stormK.toFixed(2)}`
      : `AUDIO v6 REALPACK | fsm=${fsmState} ac=${ac?.state || 'uninit'} muted=${muted}`;
  };

  const SOCIAL_HUBS = ctx.toXZ ? [
    [...ctx.toXZ(106.82714, -6.17539), 265, 0.90, 'park_sport', 'MONAS_PARK'],     // Monas
    [...ctx.toXZ(106.83520, -6.17040), 210, 0.84, 'park_sport', 'LAP_BANTENG'],    // Lapangan Banteng
    [...ctx.toXZ(106.82300, -6.19498), 230, 0.95, 'cbd',        'BUNDARAN_HI'],    // Bundaran HI / GI / PI
    [...ctx.toXZ(106.82365, -6.18745), 205, 0.92, 'nightlife',  'SABANG_SARINAH'], // Sarinah / Jl. Sabang
    [...ctx.toXZ(106.81260, -6.18580), 290, 1.08, 'market',     'TANAH_ABANG'],    // Stasiun & Pasar Tanah Abang
    [...ctx.toXZ(106.80303, -6.16627), 215, 0.88, 'market',     'ROXY_MAS'],       // ITC Roxy Mas
    [...ctx.toXZ(106.79933, -6.16626), 185, 0.78, 'transit',    'ROXY_SQ'],        // Roxy Square
    [...ctx.toXZ(106.78998, -6.16892), 230, 0.85, 'cbd',        'GROGOL_CAMPUS'],  // UNTAR & Trisakti Grogol
    [...ctx.toXZ(106.79017, -6.17710), 225, 0.88, 'cbd',        'CENTRAL_PARK'],   // Central Park / Neo Soho
    [...ctx.toXZ(106.83060, -6.17665), 195, 0.82, 'transit',    'GAMBIR_STN'],     // Stasiun Gambir
    [...ctx.toXZ(106.82290, -6.20070), 235, 0.95, 'transit',    'DUKUH_ATAS'],     // Dukuh Atas / Sudirman TOD
    [...ctx.toXZ(106.80010, -6.21045), 220, 0.75, 'transit',    'PALMERAH'],       // DPR/MPR RI & Stasiun Palmerah
    [...ctx.toXZ(106.80263, -6.21831), 330, 0.92, 'park_sport', 'GBK_HUTAN_KOTA'], // Kompleks GBK / Hutan Kota / fX
    [...ctx.toXZ(106.81300, -6.22060), 230, 0.80, 'transit',    'SEMANGGI'],       // Simpang Susun Semanggi
    [...ctx.toXZ(106.80820, -6.22620), 295, 0.98, 'cbd',        'SCBD'],           // SCBD / District 8 / Pacific Place
    [...ctx.toXZ(106.79880, -6.22750), 260, 0.90, 'cbd',        'SENAYAN_CBD'],    // Plaza Senayan / Senayan City
    [...ctx.toXZ(106.81150, -6.23450), 260, 0.92, 'nightlife',  'SENOPATI'],       // Senopati / Gunawarman
    [...ctx.toXZ(106.79842, -6.24000), 250, 0.92, 'transit',    'CSW_ASEAN'],      // CSW Disc Hub / MRT ASEAN
    [...ctx.toXZ(106.79880, -6.24350), 305, 1.04, 'nightlife',  'BLOK_M_MBLOC'],   // M Bloc Space / Blok M / Melawai
  ] : [];

  const syncBtn = () => {
    const b = ctx.$?.('#audiob');
    if (!b) return;
    const active = !muted;
    b.setAttribute('aria-pressed', String(active));
    b.title = active ? 'Matikan suara kota (S)' : 'Aktifkan suara kota (S)';
  };
  syncBtn();

  function configureCanonicalListener(audioCtx) {
    const L = audioCtx.listener;
    if (!L) return;
    if (L.positionX) {
      L.positionX.value = 0; L.positionY.value = 0; L.positionZ.value = 0;
      L.forwardX.value = 0;  L.forwardY.value = 0;  L.forwardZ.value = -1;
      L.upX.value = 0;       L.upY.value = 1;       L.upZ.value = 0;
    } else if (L.setPosition && L.setOrientation) {
      L.setPosition(0, 0, 0);
      L.setOrientation(0, 0, -1, 0, 1, 0);
    }
  }

  /** Monotonic generation-guarded state reconciler: rapid mute/unmute/tab-switch can NEVER race! */
  function reconcileAudioState() {
    const myGen = ++stateGen;
    if (_suspendTimer) { clearTimeout(_suspendTimer); _suspendTimer = 0; }
    if (!ready || !ac || !masterGain) return;

    const wantRun = !muted && !document.hidden;
    const now = ac.currentTime;

    if (wantRun) {
      if (ac.state === 'suspended') {
        ac.resume().then(() => {
          if (myGen !== stateGen || !ac || muted || document.hidden) return;
          fsmState = 'RUNNING';
          const tNow = ac.currentTime;
          director.onResume(tNow);
          ambience?.rearmTimers?.(tNow);
          entities?.rearmTimers?.(tNow);
          masterGain.gain.cancelScheduledValues(tNow);
          safeSetTarget(masterGain.gain, volume, tNow, 0.08);
        }).catch(() => {});
      } else {
        fsmState = 'RUNNING';
        masterGain.gain.cancelScheduledValues(now);
        safeSetTarget(masterGain.gain, volume, now, 0.08);
      }
    } else {
      masterGain.gain.cancelScheduledValues(now);
      safeSetTarget(masterGain.gain, 0, now, 0.04);
      fsmState = 'SUSPENDED';
      if (ac.state === 'running') {
        _suspendTimer = setTimeout(() => {
          _suspendTimer = 0;
          if (myGen !== stateGen) return;
          if (ac && (muted || document.hidden) && ac.state === 'running') {
            ac.suspend().catch(() => {});
          }
        }, 160);
      }
    }
  }

  function ensureStarted() {
    if (ready) {
      reconcileAudioState();
      return Promise.resolve(true);
    }
    if (startPromise) return startPromise;
    if (muted) return Promise.resolve(false);
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return Promise.resolve(false);

    const myBoot = ++bootGen;
    fsmState = 'STARTING';
    startPromise = (async () => {
      let localAc = null;
      try {
        localAc = new AudioCtx({ latencyHint: 'playback' });
        if (localAc.state === 'suspended') {
          await Promise.race([
            localAc.resume().catch(() => {}),
            new Promise((r) => setTimeout(r, 450)),
          ]);
        }
        configureCanonicalListener(localAc);

        masterGain = localAc.createGain();
        masterGain.gain.value = 0.0001;

        const comp = localAc.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 16; comp.ratio.value = 3.0;
        comp.attack.value = 0.010; comp.release.value = 0.16;

        const limiter = localAc.createDynamicsCompressor();
        limiter.threshold.value = -1.5; limiter.knee.value = 2; limiter.ratio.value = 16;
        limiter.attack.value = 0.002; limiter.release.value = 0.08;

        toneShelf = localAc.createBiquadFilter();
        toneShelf.type = 'highshelf';
        toneShelf.frequency.value = 3000;
        toneShelf.gain.value = 0;

        const dryBus = localAc.createGain();
        dryBus.gain.value = 1.0;

        earlyRefl = createUrbanEarlyReflections(localAc, toneShelf);

        const reverb = localAc.createConvolver();
        reverb.buffer = createUrbanReverbBuffer(localAc);
        reverbGain = localAc.createGain();
        reverbGain.gain.value = 0.22;

        const reverbSend = localAc.createGain();
        reverbSend.gain.value = 1.0;
        reverbSend.connect(reverb).connect(reverbGain).connect(toneShelf);

        dryBus.connect(toneShelf);
        toneShelf.connect(comp).connect(limiter).connect(masterGain).connect(localAc.destination);

        catGains = {
          traffic:  localAc.createGain(),
          trains:   localAc.createGain(),
          aviation: localAc.createGain(),
          weather:  localAc.createGain(),
          ecology:  localAc.createGain(),
          foley:    localAc.createGain(),
        };
        for (const k of Object.keys(catGains)) {
          catGains[k].gain.value = 1.0;
          catGains[k].connect(dryBus);
        }

        const mkMeter = (node) => {
          const an = localAc.createAnalyser();
          an.fftSize = 256;
          node.connect(an);
          return an;
        };
        meters = {
          master:   mkMeter(masterGain),
          traffic:  mkMeter(catGains.traffic),
          trains:   mkMeter(catGains.trains),
          aviation: mkMeter(catGains.aviation),
          weather:  mkMeter(catGains.weather),
          ecology:  mkMeter(catGains.ecology),
        };

        const buses = { dryBus, reverbSend, earlySend: earlyRefl.input, catGains };
        sampleBank = createSampleBank(localAc);
        ambience = await createAmbienceLayers(localAc, buses, director, sampleBank);

        if (myBoot !== bootGen) {
          ambience.dispose();
          sampleBank.dispose();
          sampleBank = null;
          try { localAc.close(); } catch (_) {}
          return false;
        }

        entities = createSpatialEntities(localAc, ambience, buses, frustum, director, ctx, sampleBank);
        foley = createFoleySynth(localAc, catGains.foley, reverbSend);
        sampleBank.preloadAll(4);

        ac = localAc;
        ready = true;
        director.onResume(ac.currentTime);
        ambience.rearmTimers(ac.currentTime);
        entities.rearmTimers(ac.currentTime);

        if (muted || document.hidden) {
          safeSetValue(masterGain.gain, 0, ac.currentTime);
          fsmState = 'SUSPENDED';
          if (ac.state === 'running') ac.suspend().catch(() => {});
        } else {
          fsmState = ac.state === 'running' ? 'RUNNING' : 'SUSPENDED';
          const now = ac.currentTime;
          safeSetValue(masterGain.gain, 0.0001, now);
          masterGain.gain.linearRampToValueAtTime(volume, now + 0.60);
        }
        return true;
      } catch (err) {
        console.warn('[JakSim Audio init skipped]', err);
        if (sampleBank) { try { sampleBank.dispose(); } catch (_) {} }
        if (localAc) { try { localAc.close(); } catch (_) {} }
        ac = null; ready = false; fsmState = 'IDLE';
        ambience = null; entities = null; foley = null; meters = null; earlyRefl = null; sampleBank = null;
        return false;
      } finally {
        startPromise = null;
      }
    })();
    return startPromise;
  }

  function unlockFromGesture() {
    if (muted) return;
    if (!ready) {
      ensureStarted();
    } else if (ac && ac.state === 'suspended' && !document.hidden) {
      reconcileAudioState();
    }
  }

  const onUserGesture = () => {
    unlockFromGesture();
    if (ready && ac && ac.state === 'running') {
      window.removeEventListener('pointerdown', onUserGesture, true);
      window.removeEventListener('click', onUserGesture, true);
      window.removeEventListener('keydown', onUserGesture, true);
    }
  };
  window.addEventListener('pointerdown', onUserGesture, { capture: true, passive: true });
  window.addEventListener('click', onUserGesture, { capture: true, passive: true });
  window.addEventListener('keydown', onUserGesture, { capture: true, passive: true });

  document.addEventListener('visibilitychange', () => {
    reconcileAudioState();
  });

  function setMuted(m, playFeedback = false) {
    muted = !!m;
    safeSet('dio.audio', muted ? '0' : '1');
    syncBtn();
    if (!muted) {
      ensureStarted().then((ok) => {
        if (!ok || !ac || muted) return;
        reconcileAudioState();
        if (playFeedback && foley) foley.playUiTick('unmute');
      });
    } else {
      reconcileAudioState();
    }
  }

  function setVolume(v) {
    volume = clamp(Number(v) || 0, 0, 1.35);
    if (masterGain && ac && !muted && ac.state === 'running') {
      safeSetTarget(masterGain.gain, volume, ac.currentTime, 0.06);
    }
  }

  function setCategoryGain(cat, v) {
    if (!catGains || !catGains[cat] || !ac) return false;
    safeSetTarget(catGains[cat].gain, clamp(Number(v) || 0, 0, 1.8), ac.currentTime, 0.06);
    return true;
  }

  function setHrtf(enabled) {
    ambience?.setHrtf?.(enabled);
    entities?.setHrtf?.(enabled);
  }

  function toggle() {
    setMuted(!muted, true);
    return !muted;
  }

  function notifyZoom(signedImpulse) {
    if (!Number.isFinite(signedImpulse)) return;
    _zoomDirVel = clamp(_zoomDirVel * 0.45 + signedImpulse * 0.72, -1.5, 1.5);
  }

  /**
   * Viewport-Tight Frustum-Aware Spatial Traffic Scanner over ALL ctx.VEH:
   * - Scales scan radius tightly down to 42m in micro zoom (zero off-screen street bleed!).
   * - Camera-aligned viewport bounds reject off-screen vehicles before quadrant/macet/tol accumulation.
   * - Tracks macetK, flowK, launchK (green wave), dieselDens, scooterSwarmK (weaving motos),
   *   ngetemCand (pausing bajaj/mikro), plus idling close vehicles for topVehs!
   */
  const _vehPosBuf = [0, 0, 0, 0];
  function scanTrafficSpatial(camFrame, rad) {
    const VEH = ctx.VEH;
    if (!VEH || !VEH.length) {
      return {
        trafQuad: [0, 0, 0, 0], avgSpd: 7,
        tolDens: 0, tolSpd: 14, tolDirX: 0, tolDirZ: -0.8,
        macetK: 0, flowK: 0.5, launchK: 0, dieselDens: 0, scooterSwarmK: 0,
        topVehs: [], honkCand: null, honkCand2: null, ngetemCand: null, brakingVeh: null,
      };
    }

    const { camX, camZ, rightX, rightZ, fwdX, fwdZ, vh, vw } = camFrame;
    const r2 = rad * rad;
    const rHalf2 = Math.max(900, (rad * 0.46) * (rad * 0.46));
    const maxHalfW = Math.max(36, vw * 0.68);
    const maxHalfH = Math.max(32, vh * 0.74);
    const closeR2 = Math.pow(clamp(vh * 0.72, 42, 220), 2);
    const eventR2 = Math.pow(clamp(vh * 0.85, 55, 270), 2);

    const qW = [0, 0, 0, 0];
    let spdSum = 0, wAll = 0;
    let tolW = 0, tolSpdSum = 0, tolRxSum = 0, tolRzSum = 0;
    let slowW = 0, fastW = 0, launchW = 0, dieselW = 0, scooterW = 0;

    const topVehs = [];
    let honkCand = null, honkCand2 = null, hScore1 = -1, hScore2 = -1;
    let ngetemCand = null, ngetemScore = -1;
    let brakingVeh = null, brakeScore = -1;

    for (let i = 0; i < VEH.length; i++) {
      const v = VEH[i];
      const e = v && v.e;
      const pl = e && e.pl;
      if (!pl || !pl.p || !pl.p.length) continue;

      let vx, vz, dirX = 1, dirZ = 0;
      if (v.hasRp) {
        vx = v.rpx; vz = v.rpz;
        const dx0 = vx - camX, dz0 = vz - camZ;
        if (dx0 * dx0 + dz0 * dz0 >= r2) continue;
        if (v.ry != null) { dirX = Math.cos(v.ry); dirZ = -Math.sin(v.ry); }
      } else if (pl.atInto) {
        pl.atInto(clamp(v.s || 0, 0, pl.L), _vehPosBuf);
        vx = _vehPosBuf[0]; vz = _vehPosBuf[1];
        const dx0 = vx - camX, dz0 = vz - camZ;
        if (dx0 * dx0 + dz0 * dz0 >= r2) continue;
        dirX = _vehPosBuf[2]; dirZ = _vehPosBuf[3];
      } else {
        continue;
      }

      const dx = vx - camX;
      const dz = vz - camZ;
      const rx = dx * rightX + dz * rightZ;
      const fwd = dx * fwdX + dz * fwdZ;
      // Tight viewport rectangle reject -> zero off-screen vehicle bleed at micro zoom!
      if (Math.abs(rx) > maxHalfW || Math.abs(fwd) > maxHalfH) continue;

      const d2 = dx * dx + dz * dz;
      const w = 1 / (1 + d2 / rHalf2);
      const spd = v.v || 0;
      const acc = v.acc || 0;
      const typ = v.type || 'car';

      if (typ === 'bus' || typ === 'truck') dieselW += w;

      if (e.isToll) {
        tolW += w;
        tolSpdSum += spd * w;
        tolRxSum += rx * w;
        tolRzSum += (-fwd) * w;
      } else {
        const typW = (typ === 'bus' || typ === 'truck') ? 1.42 : (typ === 'moto' ? 0.78 : 1.0);
        const ww = w * typW;
        const qSpan = Math.max(24, vh * 0.45);
        const lr = clamp(0.5 + rx / qSpan, 0, 1);
        const fb = clamp(0.5 - fwd / qSpan, 0, 1);
        qW[0] += ww * (1 - lr) * (1 - fb);
        qW[1] += ww * lr       * (1 - fb);
        qW[2] += ww * (1 - lr) * fb;
        qW[3] += ww * lr       * fb;
        wAll += ww;
        spdSum += spd * ww;

        if (spd < 3.0) slowW += ww;
        else if (spd > 6.0) fastW += ww;
        if (acc > 0.62 && spd < 8.0) launchW += ww;
        if (typ === 'moto' && (v.split || spd < 4.5)) scooterW += w;
      }

      // Close-range strictly in-view candidates for 4 physical Worklet vehicle voices (includes idling cars in macet!)
      if (d2 < closeR2 && (spd > 0.35 || d2 < 9000)) {
        const pr = frustum.projectEntity(vx, 1.2, vz, camFrame, 6, 0.95, {});
        if (pr.frustumVis > 0.04) {
          const moveBias = spd > 0.4 ? 1.0 : 0.72;
          const score = (pr.frustumVis * pr.focusW * moveBias * (typ === 'bus' || typ === 'truck' ? 1.25 : 1.0)) / (1 + pr.rayDist * 0.024);
          const item = {
            ref: v, x: vx, z: vz,
            vx: dirX * spd, vz: dirZ * spd,
            spd, acc, type: typ, isToll: !!e.isToll,
            braking: acc < -1.0, pr, score,
          };
          if (topVehs.length < 4) {
            topVehs.push(item);
          } else {
            let minI = 0;
            for (let k = 1; k < 4; k++) if (topVehs[k].score < topVehs[minI].score) minI = k;
            if (score > topVehs[minI].score) topVehs[minI] = item;
          }
        }
      }

      // Event-driven in-view klakson, ngetem & hard-braking candidates
      if (!e.isToll && d2 < eventR2) {
        const isHardBrake = acc < -1.35 && spd > 1.1;
        const isJammed = spd < 2.2;
        const isNgetem = (v.pauseT || 0) > 0.15;
        if (isHardBrake || isJammed || isNgetem) {
          const pr = frustum.projectEntity(vx, 1.2, vz, camFrame, 6, 0.85, {});
          if (pr.frustumVis > 0.35) {
            if (isHardBrake) {
              const bs = (-acc) * pr.frustumVis / (1 + pr.rayDist * 0.02);
              if (bs > brakeScore) { brakeScore = bs; brakingVeh = { x: vx, z: vz, type: typ, pr }; }
            }
            if (isNgetem) {
              const ns = pr.frustumVis * pr.focusW / (1 + pr.rayDist * 0.02);
              if (ns > ngetemScore) { ngetemScore = ns; ngetemCand = { x: vx, z: vz, type: typ, pr, reason: 'ngetem' }; }
            }
            if (isHardBrake || isJammed) {
              const hSc = (isHardBrake ? 1.85 : 0.75 + Math.random() * 0.6) * pr.frustumVis * pr.focusW / (1 + pr.rayDist * 0.015);
              if (hSc > hScore1) {
                hScore2 = hScore1; honkCand2 = honkCand;
                hScore1 = hSc; honkCand = { x: vx, z: vz, type: typ, pr, reason: isHardBrake ? 'hardbrake' : 'macet' };
              } else if (hSc > hScore2) {
                hScore2 = hSc; honkCand2 = { x: vx, z: vz, type: typ, pr, reason: 'macet' };
              }
            }
          }
        }
      }
    }

    topVehs.sort((a, b) => b.score - a.score);

    // Smooth density scaling that adapts cleanly down to small micro-zoom viewports!
    const normArea = Math.max(0.22, Math.pow(rad / 170, 1.65));
    const scaleQ = 1 / (8.0 * normArea);
    const totalW = wAll + 0.001;
    const rawDensity = clamp(wAll / (16 * normArea), 0, 1.3);

    const slowFrac = slowW / totalW;
    const fastFrac = fastW / totalW;
    const macetK = clamp(slowFrac * clamp(rawDensity * 1.45, 0, 1.15), 0, 1);
    const flowK  = clamp(fastFrac * 0.85 + (1 - slowFrac) * 0.35, 0, 1);
    const launchK = clamp(launchW / (4.2 * normArea), 0, 1);
    const dieselDens = clamp(dieselW / (6.0 * normArea), 0, 1.2);
    const scooterSwarmK = clamp(scooterW / (4.5 * normArea), 0, 1);

    let tolDirX = 0, tolDirZ = -0.8;
    if (tolW > 0.01) {
      const m = Math.hypot(tolRxSum, tolRzSum) || 1;
      tolDirX = tolRxSum / m;
      tolDirZ = tolRzSum / m;
    }

    return {
      trafQuad: [
        clamp(qW[0] * scaleQ, 0, 1.35),
        clamp(qW[1] * scaleQ, 0, 1.35),
        clamp(qW[2] * scaleQ, 0, 1.35),
        clamp(qW[3] * scaleQ, 0, 1.35),
      ],
      avgSpd: wAll > 0.01 ? spdSum / wAll : 7,
      tolDens: clamp(tolW / (9.0 * normArea), 0, 1.35),
      tolSpd: tolW > 0.01 ? tolSpdSum / tolW : 16,
      tolDirX, tolDirZ,
      macetK, flowK, launchK, dieselDens, scooterSwarmK,
      topVehs, honkCand, honkCand2, ngetemCand, brakingVeh,
    };
  }

  /**
   * Schedule-accurate & viewport-tight live NPC crowd sampler over ctx.PEDS.
   * Skips inactive scheduled roles (`cfd`, `jumat`, `warung`, `pkl`) so empty plazas stay quiet!
   */
  function sampleCrowdInView(camFrame, sched) {
    const PEDS = ctx.PEDS;
    if (!PEDS || !PEDS.length || camFrame.corridorK < 0.14) return 0;
    const { camX, camZ, rightX, rightZ, fwdX, fwdZ, vh, vw } = camFrame;
    const maxW = Math.max(30, vw * 0.62);
    const maxH = Math.max(28, vh * 0.66);
    const cfdOn = (sched?.cfd || 0) >= 0.08;
    const jumatOn = (sched?.jumat || 0) >= 0.08;
    const pklOn = (sched?.nightPKL || 0) >= 0.08;
    const warungOn = Math.max(sched?.midday || 0, (sched?.nightPKL || 0) * 0.55) >= 0.08;

    let cnt = 0;
    const stride = PEDS.length > 900 ? 2 : 1;
    for (let i = 0; i < PEDS.length; i += stride) {
      const p = PEDS[i];
      if (!p || p.x == null) continue;
      const role = p.role;
      if (role) {
        if (role === 'cfd' && !cfdOn) continue;
        if (role === 'jumat' && !jumatOn) continue;
        if (role === 'pkl' && !pklOn) continue;
        if (role === 'warung' && !warungOn) continue;
      }
      const dx = p.x - camX, dz = p.z - camZ;
      const rx = dx * rightX + dz * rightZ;
      if (Math.abs(rx) > maxW) continue;
      const fwd = dx * fwdX + dz * fwdZ;
      if (Math.abs(fwd) > maxH) continue;
      cnt += stride;
    }
    const normCap = clamp(vh * 0.28, 18, 56);
    return clamp(cnt / normCap, 0, 1.0);
  }

  /** Count active visible Car Free Day bicycles in view. */
  const _bikeBuf = [0, 0, 0, 0];
  function sampleCfdBikesInView(camFrame, cfdK) {
    const BIKES = ctx.CFD_BIKES;
    if (!BIKES || !BIKES.length || cfdK < 0.08 || camFrame.corridorK < 0.20) return 0;
    const { camX, camZ, rightX, rightZ, fwdX, fwdZ, vh, vw } = camFrame;
    const maxW = Math.max(35, vw * 0.65);
    const maxH = Math.max(30, vh * 0.68);
    let cnt = 0;
    for (let i = 0; i < BIKES.length; i++) {
      const b = BIKES[i];
      const pl = b?.e?.pl;
      if (!pl || !pl.atInto) continue;
      pl.atInto(clamp(b.s || 0, 0, pl.L), _bikeBuf);
      const dx = _bikeBuf[0] - camX, dz = _bikeBuf[1] - camZ;
      if (Math.abs(dx * rightX + dz * rightZ) > maxW) continue;
      if (Math.abs(dx * fwdX + dz * fwdZ) > maxH) continue;
      cnt++;
    }
    return cnt;
  }

  /** Throttled 30 Hz spatial audio update called from frame-loop.js. */
  function step(dt, t) {
    _zoomDirVel *= Math.exp(-dt * 9.5);
    if (Math.abs(_zoomDirVel) < 0.002) _zoomDirVel = 0;
    if (!ready || muted || !ac || ac.state !== 'running' || !ambience || !entities) return;
    _acc += dt;
    if (_acc < 0.033) return;
    const stepDt = _acc;
    _acc = 0;

    const now = ac.currentTime;
    const camFrame = frustum.captureCamFrame(_zoomDirVel);
    const {
      camX, camZ, zoom, zNorm, earY, vh, rightX, rightZ, fwdX, fwdZ,
      macroK, skyK, corridorK, streetK, microK, groundPresence, airLPF,
      heliZoomGate, jetZoomGate, trainZoomGate,
      celK, diveVel, ascendVel, signedZoomVel,
    } = camFrame;
    const { ENV, CITY_SCHED, U, windAt, gustAt, rainAtJS } = ctx;

    // 0) Teleport & time-scrub anti-burst telemetry -> Event Director
    const camJumpM = _prevCamX == null ? 0 : Math.hypot(camX - _prevCamX, camZ - _prevCamZ);
    const rawDh = _prevHour == null ? 0 : Math.abs(ENV.hour - _prevHour);
    const deltaHour = Math.min(rawDh, 24 - rawDh);
    _prevCamX = camX; _prevCamZ = camZ; _prevHour = ENV.hour;
    director.beginTick(now, stepDt, camJumpM, deltaHour);

    // 1) Explicit 5-Phase Jakarta Time-of-Day Weights
    const tod = computeTimeOfDayWeights(ENV.hour);

    // 2) 3D Camera-Rotated Wind Vector
    const wVec = windAt ? windAt(camX, camZ, t) : [2, 1];
    const wx = wVec[0] || 0, wz = wVec[1] || 0;
    const windMag = Math.hypot(wx, wz);
    const windDirX = windMag > 0.2 ? (wx * rightX + wz * rightZ) / windMag : 0;
    const windDirZ = windMag > 0.2 ? -(wx * fwdX + wz * fwdZ) / windMag : -0.4;
    const gustK = gustAt ? clamp(gustAt(camX, camZ, t) * 0.72, 0, 1.5) : 0.2;

    // 3) 4-Quadrant Surround Land-Use Gradient (Green Parks, Calm Ponds, & Flowing Rivers/Canals!)
    const qOff = clamp(vh * 0.28, 28, 190);
    const [greenC, pondC, riverC] = sampleLandUse(camX, camZ);
    const [gFL, pFL, rFL] = sampleLandUse(camX + (-rightX + fwdX) * qOff, camZ + (-rightZ + fwdZ) * qOff);
    const [gFR, pFR, rFR] = sampleLandUse(camX + ( rightX + fwdX) * qOff, camZ + ( rightZ + fwdZ) * qOff);
    const [gRL, pRL, rRL] = sampleLandUse(camX + (-rightX - fwdX) * qOff, camZ + (-rightZ - fwdZ) * qOff);
    const [gRR, pRR, rRR] = sampleLandUse(camX + ( rightX - fwdX) * qOff, camZ + ( rightZ - fwdZ) * qOff);
    const greenQuad = [gFL, gFR, gRL, gRR];
    const greenK = Math.max(greenC, (gFL + gFR + gRL + gRR) * 0.25);

    const waterK = Math.max(pondC, (pFL + pFR + pRL + pRR) * 0.45);
    const pSum = pFL + pFR + pRL + pRR;
    const waterDirX = pSum > 0.04 ? clamp(((pFR + pRR) - (pFL + pRL)) / pSum, -1, 1) : 0;
    const waterDirZ = pSum > 0.04 ? clamp(((pRL + pRR) - (pFL + pFR)) / pSum - 0.35, -1, 1) : -0.7;

    const riverK = Math.max(riverC, (rFL + rFR + rRL + rRR) * 0.48);
    const rSum = rFL + rFR + rRL + rRR;
    const riverDirX = rSum > 0.04 ? clamp(((rFR + rRR) - (rFL + rRL)) / rSum, -1, 1) : 0;
    const riverDirZ = rSum > 0.04 ? clamp(((rRL + rRR) - (rFL + rFR)) / rSum - 0.35, -1, 1) : -0.7;

    const canyonH = frustum.sampleCanyonHeight(camX, camZ);

    // 4) Live Schedule-Accurate NPC Crowd Density + CFD Bikes + Regional Jakarta District Sensing
    const cfdK = CITY_SCHED?.cfd || 0;
    const crowdInView = sampleCrowdInView(camFrame, CITY_SCHED);
    const cfdBikeCount = sampleCfdBikesInView(camFrame, cfdK);
    let hubActivity = 0, nightlifeK = 0, parkSportK = 0, marketHubK = 0, cbdHubK = 0;
    let topHubName = '', topHubW = 0;
    for (let i = 0; i < SOCIAL_HUBS.length; i++) {
      const h = SOCIAL_HUBS[i];
      const d = Math.hypot(camX - h[0], camZ - h[1]);
      if (d < h[2]) {
        const w = (1 - d / h[2]) * h[3];
        if (w > hubActivity) hubActivity = w;
        if (w > topHubW) { topHubW = w; topHubName = h[5] || ''; }
        const kind = h[4];
        if (kind === 'nightlife' && w > nightlifeK) nightlifeK = w;
        else if (kind === 'park_sport' && w > parkSportK) parkSportK = w;
        else if (kind === 'market' && w > marketHubK) marketHubK = w;
        else if (kind === 'transit' && w * 0.72 > marketHubK) marketHubK = w * 0.72;
        else if (kind === 'cbd' && w > cbdHubK) cbdHubK = w;
      }
    }

    // 5) Viewport-Tight Frustum-Aware Spatial Traffic Scanner
    const scanRad = clamp(vh * 0.72, 42, 480);
    const scan = scanTrafficSpatial(camFrame, scanRad);

    // Synthesize clean per-region Jakarta weights & active zone label
    const regionParkK = clamp(Math.max(greenK * 1.05, parkSportK * 0.95), 0, 1.15);
    const regionMarketK = clamp(marketHubK, 0, 1.15);
    const regionNightlifeK = clamp(nightlifeK, 0, 1.15);
    const regionCbdK = clamp(Math.max(cbdHubK, clamp((canyonH - 22) / 42, 0, 0.85)), 0, 1.10);
    let dominantRegion = 'JAKARTA_MACRO';
    if (macroK < 0.65) {
      if (scan.tolDens > 0.55 && scan.tolDens >= topHubW) dominantRegion = 'TOL_DALAM_KOTA';
      else if (topHubW > 0.24 && topHubName) dominantRegion = topHubName;
      else if (regionParkK > 0.36) dominantRegion = 'TAMAN_HIJAU';
      else if (regionCbdK > 0.35) dominantRegion = 'KORIDOR_CBD';
      else dominantRegion = 'JAKARTA_URBAN';
    }

    // 6) 4-Quadrant Surround Rain Cell Projection
    const rainLocal = rainAtJS ? clamp(rainAtJS(camX, camZ), 0, 1.25) : 0;
    const rainQuad = [0, 0, 0, 0];
    let rainBroad = 0, panNum = 0, panDen = 0;
    const cells = U.uRainCell?.value;
    if (cells) {
      const span = Math.max(150, vh * 0.78);
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        if (!c || c.w <= 0.01) continue;
        const dx = c.x - camX, dz = c.y - camZ;
        const d = Math.hypot(dx, dz);
        const reach = Math.max(c.z * 2.3, 320);
        const w = c.w * (1 - smoothstep(c.z * 0.35, reach, d));
        if (w > 0.005) {
          rainBroad = Math.max(rainBroad, w);
          const rx = dx * rightX + dz * rightZ;
          const fwd = dx * fwdX + dz * fwdZ;
          const lr = clamp(0.5 + rx / span, 0, 1);
          const fb = clamp(0.5 - fwd / span, 0, 1);
          rainQuad[0] = Math.max(rainQuad[0], w * (1 - lr) * (1 - fb) * 1.45);
          rainQuad[1] = Math.max(rainQuad[1], w * lr       * (1 - fb) * 1.45);
          rainQuad[2] = Math.max(rainQuad[2], w * (1 - lr) * fb       * 1.45);
          rainQuad[3] = Math.max(rainQuad[3], w * lr       * fb       * 1.45);
          const p = clamp(rx / span, -1, 1);
          panNum += p * w;
          panDen += w;
        }
      }
    }
    const rainPanVal = panDen > 0.01 ? panNum / panDen : 0;
    const wxMode = ENV.wxMode || 0;
    const anyRain = clamp(ENV.anyRain || 0, 0, 1.35);
    const rainT = clamp(ENV.rainT || 0, 0, 1);
    const stormK = clamp(Math.max(ENV.stormT || 0, ctx.cloudU?.uStormK?.value || 0), 0, 1);
    // In explicit Hujan (2) / Badai (3), preserve realistic city-wide overcast rain continuity between cell cores
    if (wxMode === 2) {
      rainBroad = Math.max(rainBroad, anyRain * 0.58, rainT * 0.72);
    } else if (wxMode === 3) {
      rainBroad = Math.max(rainBroad, anyRain * 0.88, rainT * 0.95, stormK * 0.75);
    }
    const rainLocalEff = wxMode === 3
      ? Math.max(rainLocal, rainBroad * 0.62)
      : wxMode === 2
      ? Math.max(rainLocal, rainBroad * 0.42)
      : rainLocal;
    const wetK = clamp(Math.max(rainLocalEff * 1.15, (U.uWet?.value || 0) * 0.55), 0, 1);
    const ptrWhoosh = clamp((U.uClPtr?.value?.w || 0) * 0.65 + (U.uPush?.value?.z || 0) * 0.22, 0, 1);

    // 7) Master Tonal Balance + Dynamic Early Reflections + Late Canyon Reverb
    const todTiltDb = tod.pagiK * 1.6 - tod.malamK * 1.1 - tod.diniHariK * 2.0 - celK * 3.2;
    safeSetTarget(toneShelf.gain, todTiltDb, now, 0.14);

    earlyRefl?.update(canyonH, groundPresence, macroK, now);
    const revAmt = clamp(
      0.13 + (canyonH / 58) * 0.22 * (0.30 + 0.70 * clamp(groundPresence, 0, 1))
      + tod.diniHariK * 0.16 + rainBroad * 0.08 + macroK * 0.05,
      0.12, 0.46
    );
    safeSetTarget(reverbGain.gain, revAmt, now, 0.14);

    const tq = scan.trafQuad;
    const state = {
      vh, zoom, zNorm, earY,
      macroK, skyK, corridorK, streetK, microK, groundPresence, airLPF,
      heliZoomGate, jetZoomGate, trainZoomGate,
      hour: ENV.hour,
      nightK: U.uNight.value,
      celK,
      ...tod,
      trafQuad: tq,
      tolDens: scan.tolDens, tolSpd: scan.tolSpd, tolDirX: scan.tolDirX, tolDirZ: scan.tolDirZ,
      macetK: scan.macetK, flowK: scan.flowK, launchK: scan.launchK,
      dieselDens: scan.dieselDens, scooterSwarmK: scan.scooterSwarmK,
      trafficDensity: clamp((tq[0] + tq[1] + tq[2] + tq[3]) * 0.34, 0, 1.3),
      trafficSpeed: scan.avgSpd,
      rushK: CITY_SCHED?.rush || 0,
      jamK: CITY_SCHED?.jamK || 0,
      cfdK,
      cfdBikeCount,
      jumatK: CITY_SCHED?.jumat || 0,
      pklK: CITY_SCHED?.nightPKL || 0,
      lateNightK: tod.diniHariK,
      windMag, windDirX, windDirZ, gustK, canyonH,
      greenK, greenQuad,
      waterK, waterDirX, waterDirZ,
      riverK, riverDirX, riverDirZ,
      wetK, rainLocal: rainLocalEff, rainBroad, rainQuad, rainPanVal, stormK, wxMode, simTime: t,
      diveVel, ascendVel, signedZoomVel, ptrWhoosh, crowdInView, hubActivity, nightlifeK, parkSportK,
      regionParkK, regionMarketK, regionNightlifeK, regionCbdK, dominantRegion,
      heroDuck: director.heroDuck,
    };

    // Update entities first so any heroDuck pulse from close trains/horns/flybys applies immediately this tick!
    entities.update(ctx, camFrame, scan, state, stepDt, t, now);
    state.heroDuck = director.heroDuck;
    ambience.update(state, now);
    // Advance dual-deck anti-repetition crossfade scheduler on exact AudioContext clock
    sampleBank?.tick(now);

    state.voices = entities.getStats();
    _lastState = state;
    if (_dbgOn) updateAudioDebug();
  }

  function onLightning(fx, fy, fz, intensity, hasBolt, cls, meta) {
    if (!ready || muted || !ac || ac.state !== 'running' || !entities) return;
    entities.onLightning(fx, fy, fz, intensity, hasBolt, cls, frustum.captureCamFrame(_zoomDirVel), meta);
  }

  function playFeatureClick(F, sx) {
    if (muted) return;
    unlockFromGesture();
    if (!ready || !foley) return;
    const pan = typeof sx === 'number' ? clamp((sx / Math.max(1, innerWidth)) * 2 - 1, -0.8, 0.8) : 0;
    foley.playFeatureClick(F, pan);
  }

  function playCloudClick(isStorm, sx) {
    if (muted) return;
    unlockFromGesture();
    if (!ready || !foley) return;
    const pan = typeof sx === 'number' ? clamp((sx / Math.max(1, innerWidth)) * 2 - 1, -0.8, 0.8) : 0;
    foley.playCloudClick(isStorm, pan);
  }

  function playUiTick(kind, arg) {
    if (muted) return;
    unlockFromGesture();
    if (!ready || !foley) return;
    foley.playUiTick(kind, arg);
  }

  const api = {
    step,
    notifyZoom,
    onLightning,
    playFeatureClick,
    playCloudClick,
    playUiTick,
    toggle,
    setMuted,
    setVolume,
    setCategoryGain,
    setHrtf,
    unlock: unlockFromGesture,
    get muted() { return muted; },
    get volume() { return volume; },
    get ready() { return ready; },
    get fsmState() { return fsmState; },
    get hrtf() { return entities ? entities.hrtf : true; },
    get isWorklet() { return !!ambience?.isWorklet; },
    getState: () => ({
      ready,
      fsmState,
      muted,
      volume,
      hrtf: entities ? entities.hrtf : true,
      acState: ac?.state || 'uninitialized',
      isWorklet: !!ambience?.isWorklet,
      dBFS: readMeters(),
      samples: sampleBank?.getStats?.() || null,
      director: director.getStats(),
      crossingsCount: ctx._railCrossings?.length || 0,
      last: _lastState,
    }),
  };

  ctx.audio = api;
  window.__audio = api;
  return api;
}

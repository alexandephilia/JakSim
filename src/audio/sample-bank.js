/**
 * JakSim Real Field Recording Sample Bank & Anti-Repetition Dual-Deck Crossfade Engine.
 *
 * Guarantees:
 *   1. Progressive Non-Blocking Boot: fetches & decodes `/audio/*.mp3` in background (concurrency 4)
 *      without blocking startup; app runs cleanly on procedural DSP until each buffer decodes.
 *   2. Zero Audible Loop Seams & Zero Rhythmic Repetition:
 *      - `createSeamlessSampleDeck` alternates Deck A <-> Deck B with equal-power cos/sin crossfades
 *        (1.6..2.6s), drawing from a Fisher-Yates shuffle bag of (bufferKey, disjointTimeSlice) pairs
 *        plus subtle per-slice playbackRate micro-drift (or external physics speed/Doppler rate!).
 *   3. Zero Stale Timers / Zero Tab-Resume Bursts:
 *      - Driven by `bank.tick(ac.currentTime)` from the main audio frame loop (no `setTimeout` drift).
 *   4. Zero Idle CPU Overhead:
 *      - Decks auto-sleep cleanly when gain stays below 0.0018 for >0.75s, and auto-wake smoothly.
 */

import {
  MIN_EXP,
  clamp,
  safeSetTarget,
  safeSetValue,
  scheduleAHR,
  createShuffleBag,
} from './event-director.js';

export const AUDIO_MANIFEST = [
  // Trains & Rail (real exterior passing steel trains on iron tracks, elevated viaduct, metro, diesel, real bogie joints)
  'train_krl_roll_a',
  'train_krl_roll_b',
  'train_krl_roll_c',
  'train_rail_indo',
  'train_elev_pass',
  'train_mrt_roll',
  'train_diesel_kai',
  'train_station_amb',
  'rail_joint_0',
  'rail_joint_1',
  'rail_joint_2',

  // Weather (real calm rain, real Bali monsoon storm, 5 distinct real thunder recordings)
  'rain_light',
  'rain_storm',
  'thunder_0',
  'thunder_1',
  'thunder_2',
  'thunder_3',
  'thunder_4',

  // Aviation (real Boeing/airliner flybys + heavy/light helicopters)
  'jet_flyby_a',
  'jet_flyby_b',
  'heli_heavy',
  'heli_light',

  // Regional Jakarta Map Soundscapes (zoom & pan interactive)
  'reg_park_birds',
  'reg_market',
  'reg_night_cafe',
  'reg_city_traffic',
  'reg_highway',
];

const CURVE_LEN = 64;
const FADE_IN_CURVE = new Float32Array(CURVE_LEN);
const FADE_OUT_CURVE = new Float32Array(CURVE_LEN);
for (let i = 0; i < CURVE_LEN; i++) {
  const u = i / (CURVE_LEN - 1);
  FADE_IN_CURVE[i] = Math.sin(u * Math.PI * 0.5);
  FADE_OUT_CURVE[i] = Math.cos(u * Math.PI * 0.5);
}

function applyCurve(param, curve, t0, dur) {
  if (!param) return;
  const start = Math.max(0, t0);
  const d = Math.max(0.03, dur);
  try {
    param.cancelScheduledValues(start);
    param.setValueCurveAtTime(curve, start, d);
  } catch (_) {
    try {
      param.cancelScheduledValues(start);
      param.setValueAtTime(curve[0], start);
      param.linearRampToValueAtTime(curve[curve.length - 1], start + d);
    } catch (__) {}
  }
}

function getAudioBaseUrl() {
  const base = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL)
    ? import.meta.env.BASE_URL
    : '/';
  return (base.endsWith('/') ? base : `${base}/`) + 'audio/';
}

export function createSampleBank(ac) {
  const buffers = new Map();
  const failed = new Set();
  const decks = new Set();
  const baseUrl = getAudioBaseUrl();
  let disposed = false;
  let started = false;
  let loadedCount = 0;
  const totalCount = AUDIO_MANIFEST.length;

  async function loadOne(key) {
    if (disposed || buffers.has(key) || failed.has(key)) return;
    try {
      const resp = await fetch(`${baseUrl}${key}.mp3`, { cache: 'force-cache' });
      if (!resp.ok) {
        failed.add(key);
        return;
      }
      const arr = await resp.arrayBuffer();
      if (disposed) return;
      const decoded = await ac.decodeAudioData(arr);
      if (disposed) return;
      buffers.set(key, decoded);
      loadedCount = buffers.size;
    } catch (_) {
      failed.add(key);
    }
  }

  function preloadAll(concurrency = 4) {
    if (started || disposed) return;
    started = true;
    const queue = AUDIO_MANIFEST.slice();
    const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      while (queue.length && !disposed) {
        const key = queue.shift();
        await loadOne(key);
      }
    });
    Promise.all(workers).catch(() => {});
  }

  function getBuffer(key) {
    return buffers.get(key) || null;
  }

  function getReadyKeys(keys) {
    const out = [];
    for (let i = 0; i < keys.length; i++) {
      if (buffers.has(keys[i])) out.push(keys[i]);
    }
    return out;
  }

  function hasAny(keys) {
    for (let i = 0; i < keys.length; i++) {
      if (buffers.has(keys[i])) return true;
    }
    return false;
  }

  /**
   * Anti-Repetition Dual-Deck Equal-Power Crossfade Looper.
   * Alternates Deck A and Deck B over Fisher-Yates shuffled (buffer, interior-zone) slices so
   * continuous field recordings never expose a loop seam or predictable rhythmic repeat.
   */
  function createSeamlessSampleDeck(initialKeys, targetNode, opts = {}) {
    const xfadeSec    = clamp(opts.xfadeSec ?? 2.1, 0.45, 3.5);
    const minSliceSec = clamp(opts.minSliceSec ?? 5.8, xfadeSec + 1.2, 16.0);
    const maxSliceSec = clamp(opts.maxSliceSec ?? 9.4, minSliceSec + 0.5, 22.0);
    const rateDrift   = clamp(opts.rateDrift ?? 0.035, 0, 0.12);
    const zonesPerBuf = clamp(opts.zonesPerBuf ?? 5, 2, 8);
    const maxExtRate  = clamp(opts.maxRate ?? 1.45, 0.5, 2.2);

    const outG = ac.createGain();
    outG.gain.value = 0;
    outG.connect(targetNode);

    const makeDeck = () => {
      const envG = ac.createGain();
      envG.gain.value = 0;
      envG.connect(outG);
      return { envG, src: null, stopAt: 0, sliceRateMul: 1.0 };
    };
    const slotDecks = [makeDeck(), makeDeck()];

    let keys = Array.isArray(initialKeys) ? initialKeys.slice() : [initialKeys];
    let keySig = keys.join('|');
    let bagKeyCount = -1;
    let sliceBag = null;

    let activeIdx = -1;
    let nextHopAt = 0;
    let targetGain = 0;
    let silentSince = -1;
    let extRate = 1.0;
    let playing = false;
    let forceCrossfade = false;

    const rebuildBagIfNeeded = (readyKeys) => {
      if (sliceBag && bagKeyCount === readyKeys.length) return;
      bagKeyCount = readyKeys.length;
      const items = [];
      for (let ki = 0; ki < readyKeys.length; ki++) {
        const key = readyKeys[ki];
        const buf = buffers.get(key);
        if (!buf || buf.duration < 2.5) continue;
        const zCount = buf.duration >= 15 ? zonesPerBuf : buf.duration >= 9 ? 3 : 2;
        for (let zi = 0; zi < zCount; zi++) {
          items.push({ key, zone: zi, zCount });
        }
      }
      sliceBag = items.length ? createShuffleBag(items) : null;
    };

    const stopDeckSource = (dk) => {
      if (!dk.src) return;
      const s = dk.src;
      dk.src = null;
      dk.stopAt = 0;
      try { s.onended = null; s.stop(); } catch (_) {}
      try { s.disconnect(); } catch (_) {}
    };

    const sleepAll = (now) => {
      playing = false;
      activeIdx = -1;
      nextHopAt = 0;
      for (let i = 0; i < 2; i++) {
        stopDeckSource(slotDecks[i]);
        safeSetValue(slotDecks[i].envG.gain, 0, now);
      }
    };

    const launchSlice = (tStart, isWake) => {
      const readyKeys = getReadyKeys(keys);
      if (!readyKeys.length) return false;
      rebuildBagIfNeeded(readyKeys);
      if (!sliceBag) return false;

      const pick = sliceBag.next();
      const buf = pick ? buffers.get(pick.key) : null;
      if (!buf || buf.duration < 2.2) return false;

      const nextIdx = activeIdx === 0 ? 1 : 0;
      const oldIdx = activeIdx;
      const nextDk = slotDecks[nextIdx];
      const oldDk = oldIdx >= 0 ? slotDecks[oldIdx] : null;

      stopDeckSource(nextDk);

      const drift = rateDrift > 0 ? (1 + (Math.random() * 2 - 1) * rateDrift) : 1.0;
      nextDk.sliceRateMul = drift;
      const startRate = clamp(extRate * drift, 0.55, maxExtRate);

      // Compute safe interior start offset inside the shuffled zone so slice never hits buffer tail
      const effectiveXf = Math.min(xfadeSec, buf.duration * 0.28);
      const rawSlice = minSliceSec + Math.random() * (maxSliceSec - minSliceSec);
      const maxPlayableWall = Math.max(effectiveXf + 1.0, (buf.duration - 0.35) / Math.max(1.0, maxExtRate * 0.88));
      const sliceWall = Math.min(rawSlice, maxPlayableWall);

      const usableSpan = Math.max(0.2, buf.duration - 0.35 - Math.min(buf.duration * 0.52, sliceWall * startRate));
      const zoneW = usableSpan / pick.zCount;
      const zoneStart = pick.zone * zoneW + Math.random() * zoneW * 0.72;
      const offset = clamp(0.12 + zoneStart, 0.08, Math.max(0.10, buf.duration - 1.6));

      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = 0.08;
      src.loopEnd = Math.max(0.5, buf.duration - 0.12);
      src.playbackRate.value = startRate;
      src.connect(nextDk.envG);

      const fadeDur = isWake ? Math.min(0.45, effectiveXf) : effectiveXf;
      applyCurve(nextDk.envG.gain, FADE_IN_CURVE, tStart, fadeDur);
      try {
        src.start(tStart, offset);
      } catch (_) {
        try { src.disconnect(); } catch (__) {}
        return false;
      }
      nextDk.src = src;
      nextDk.stopAt = 0;

      if (oldDk && oldDk.src) {
        const oldFade = Math.min(effectiveXf, fadeDur + 0.15);
        applyCurve(oldDk.envG.gain, FADE_OUT_CURVE, tStart, oldFade);
        const stopT = tStart + oldFade + 0.06;
        oldDk.stopAt = stopT;
        const dyingSrc = oldDk.src;
        try { dyingSrc.stop(stopT); } catch (_) {}
        dyingSrc.onended = () => {
          try { dyingSrc.disconnect(); } catch (_) {}
          if (oldDk.src === dyingSrc) oldDk.src = null;
        };
      }

      activeIdx = nextIdx;
      playing = true;
      forceCrossfade = false;
      nextHopAt = tStart + Math.max(fadeDur + 0.9, sliceWall - effectiveXf * 0.5);
      return true;
    };

    const deckApi = {
      outG,
      setGain(g, now, tc = 0.08) {
        const v = Math.max(0, Number.isFinite(g) ? g : 0);
        targetGain = v;
        if (v < 0.0018) {
          if (silentSince < 0) silentSince = now;
        } else {
          silentSince = -1;
        }
        safeSetTarget(outG.gain, v, now, tc);
      },
      setRate(r, now, tc = 0.07) {
        extRate = clamp(Number.isFinite(r) ? r : 1.0, 0.55, maxExtRate);
        for (let i = 0; i < 2; i++) {
          const dk = slotDecks[i];
          if (dk.src) {
            safeSetTarget(dk.src.playbackRate, clamp(extRate * dk.sliceRateMul, 0.55, maxExtRate), now, tc);
          }
        }
      },
      setKeys(newKeys, now) {
        const arr = Array.isArray(newKeys) ? newKeys : [newKeys];
        const sig = arr.join('|');
        if (sig === keySig) return;
        keys = arr.slice();
        keySig = sig;
        bagKeyCount = -1;
        sliceBag = null;
        if (playing) {
          forceCrossfade = true;
          nextHopAt = Math.min(nextHopAt, now + 0.04);
        }
      },
      isPlaying() {
        return playing && activeIdx >= 0 && !!slotDecks[activeIdx]?.src;
      },
      isReady() {
        return hasAny(keys);
      },
      tick(now) {
        if (disposed) return;
        // Reclaim finished dying sources
        for (let i = 0; i < 2; i++) {
          const dk = slotDecks[i];
          if (dk.src && dk.stopAt > 0 && now > dk.stopAt + 0.25) {
            stopDeckSource(dk);
          }
        }
        // Auto-sleep silent decks after 0.75s to eliminate idle CPU work
        if (targetGain < 0.0018) {
          if (playing && silentSince >= 0 && now - silentSince > 0.75) {
            sleepAll(now);
          }
          return;
        }
        if (!hasAny(keys)) return;

        // Auto-wake on demand
        if (!playing || activeIdx < 0 || !slotDecks[activeIdx].src) {
          launchSlice(now + 0.015, true);
          return;
        }

        // Rebuild bag if more buffers from this deck's key list finished decoding
        const readyKeys = getReadyKeys(keys);
        if (readyKeys.length > bagKeyCount) {
          rebuildBagIfNeeded(readyKeys);
        }

        // Schedule next equal-power crossfade cleanly ahead of boundary
        if (forceCrossfade || now >= nextHopAt - 0.26) {
          const tHop = forceCrossfade ? now + 0.025 : Math.max(now + 0.02, nextHopAt);
          launchSlice(tHop, false);
        }
      },
      dispose() {
        decks.delete(deckApi);
        sleepAll(ac.currentTime);
        try { outG.disconnect(); } catch (_) {}
      },
    };

    decks.add(deckApi);
    return deckApi;
  }

  /**
   * Play a real field-recording one-shot (e.g., authentic thunder clap) through an existing
   * 3D HRTF panner with optional distance LP filter, pitch variation, and guaranteed node cleanup.
   */
  function playSampleOneShot(key, destination, now, opts = {}) {
    const buf = buffers.get(key);
    if (!buf) return false;
    const t0 = Math.max(now + 0.008, opts.startAt ?? (now + 0.01));
    const gain = Math.max(MIN_EXP * 2, opts.gain ?? 0.8);
    const rate = clamp((opts.rate ?? 1.0) * (1 + (Math.random() * 2 - 1) * (opts.rateJitter ?? 0.05)), 0.55, 1.55);
    const offset = clamp(opts.offset ?? 0, 0, Math.max(0, buf.duration - 0.4));
    const playDur = Math.min((buf.duration - offset) / rate, opts.maxDur ?? 10.0);
    if (playDur < 0.15) return false;

    const src = ac.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;

    const g = ac.createGain();
    g.gain.value = MIN_EXP;
    const atk = clamp(opts.attack ?? 0.014, 0.004, 0.45);
    const rel = clamp(opts.release ?? 0.55, 0.08, Math.max(0.12, playDur * 0.45));
    const hold = Math.max(0.05, playDur - atk - rel);
    scheduleAHR(g.gain, t0, gain, atk, hold, rel);

    const nodes = [src, g];
    let chain = src;
    if (opts.hpFreq && opts.hpFreq > 20) {
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = opts.hpFreq;
      hp.Q.value = 0.7;
      chain.connect(hp);
      chain = hp;
      nodes.push(hp);
    }
    if (opts.lpFreq && opts.lpFreq < 18000) {
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = opts.lpFreq;
      lp.Q.value = opts.lpQ ?? 0.72;
      chain.connect(lp);
      chain = lp;
      nodes.push(lp);
    }
    chain.connect(g).connect(destination);

    src.onended = () => {
      for (let i = 0; i < nodes.length; i++) {
        try { nodes[i].disconnect(); } catch (_) {}
      }
      if (opts.onEnded) {
        try { opts.onEnded(); } catch (_) {}
      }
    };
    try {
      src.start(t0, offset, playDur * rate + 0.08);
    } catch (_) {
      for (let i = 0; i < nodes.length; i++) {
        try { nodes[i].disconnect(); } catch (__) {}
      }
      return false;
    }
    return true;
  }

  function tick(now) {
    if (disposed) return;
    for (const dk of decks) {
      dk.tick(now);
    }
  }

  function getStats() {
    let activeDecks = 0;
    for (const dk of decks) {
      if (dk.isPlaying()) activeDecks++;
    }
    return {
      loaded: loadedCount,
      total: totalCount,
      failed: failed.size,
      decks: decks.size,
      activeDecks,
    };
  }

  function dispose() {
    disposed = true;
    for (const dk of Array.from(decks)) {
      dk.dispose();
    }
    decks.clear();
    buffers.clear();
  }

  return {
    preloadAll,
    getBuffer,
    getReadyKeys,
    hasAny,
    createSeamlessSampleDeck,
    playSampleOneShot,
    tick,
    getStats,
    dispose,
  };
}

/* Pure algebraic recognizer for simple uNight emissive shader injections in patch().
   Collapses ~90 identical landmark & 3D-lettermark shaders into one shared GPU program
   parameterized by per-material uniforms (uUniEmiCol, uUniEmiCfg, uUniEmiDiff). */

const NUM = '(-?(?:\\d+\\.\\d*|\\.\\d+|\\d+))';
const VEC3 = `vec3\\(\\s*${NUM}\\s*,\\s*${NUM}\\s*,\\s*${NUM}\\s*\\)`;
const NIGHT_TERM = `(?:(uNight)|smoothstep\\(\\s*${NUM}\\s*,\\s*${NUM}\\s*,\\s*uNight\\s*\\))`;

const RE_LIN_AB = new RegExp(`^\\(\\s*${NUM}\\s*\\+\\s*${NUM}\\s*\\*\\s*${NIGHT_TERM}\\s*\\)$`);
const RE_LIN_BA = new RegExp(`^\\(\\s*${NUM}\\s*\\+\\s*${NIGHT_TERM}\\s*\\*\\s*${NUM}\\s*\\)$`);
const RE_MIX = new RegExp(`^mix\\(\\s*${NUM}\\s*,\\s*${NUM}\\s*,\\s*${NIGHT_TERM}\\s*\\)$`);
const RE_NIGHT_MUL_K = new RegExp(`^${NIGHT_TERM}\\s*\\*\\s*${NUM}$`);
const RE_K_MUL_NIGHT = new RegExp(`^${NUM}\\s*\\*\\s*${NIGHT_TERM}$`);
const RE_NIGHT_ONLY = new RegExp(`^${NIGHT_TERM}$`);

function parseFactor(expr) {
  let m = expr.match(RE_LIN_AB);
  if (m) {
    const base = +m[1], gain = +m[2], e0 = m[3] ? 0 : +m[4], e1 = m[3] ? 0 : +m[5];
    return Number.isFinite(base) && Number.isFinite(gain) && Number.isFinite(e0) && Number.isFinite(e1)
      ? { base, gain, e0, e1 } : null;
  }
  m = expr.match(RE_LIN_BA);
  if (m) {
    const base = +m[1], e0 = m[2] ? 0 : +m[3], e1 = m[2] ? 0 : +m[4], gain = +m[5];
    return Number.isFinite(base) && Number.isFinite(gain) && Number.isFinite(e0) && Number.isFinite(e1)
      ? { base, gain, e0, e1 } : null;
  }
  m = expr.match(RE_MIX);
  if (m) {
    const a = +m[1], b = +m[2], e0 = m[3] ? 0 : +m[4], e1 = m[3] ? 0 : +m[5];
    return Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(e0) && Number.isFinite(e1)
      ? { base: a, gain: b - a, e0, e1 } : null;
  }
  m = expr.match(RE_NIGHT_MUL_K);
  if (m) {
    const e0 = m[1] ? 0 : +m[2], e1 = m[1] ? 0 : +m[3], k = +m[4];
    return Number.isFinite(k) && Number.isFinite(e0) && Number.isFinite(e1)
      ? { base: 0, gain: k, e0, e1 } : null;
  }
  m = expr.match(RE_K_MUL_NIGHT);
  if (m) {
    const k = +m[1], e0 = m[2] ? 0 : +m[3], e1 = m[2] ? 0 : +m[4];
    return Number.isFinite(k) && Number.isFinite(e0) && Number.isFinite(e1)
      ? { base: 0, gain: k, e0, e1 } : null;
  }
  m = expr.match(RE_NIGHT_ONLY);
  if (m) {
    const e0 = m[1] ? 0 : +m[2], e1 = m[1] ? 0 : +m[3];
    return Number.isFinite(e0) && Number.isFinite(e1)
      ? { base: 0, gain: 1, e0, e1 } : null;
  }
  return null;
}

const RE_HEAD_VEC3 = new RegExp(`^${VEC3}\\s*\\*\\s*(.+)$`);
const RE_HEAD_NIGHT_VEC3 = new RegExp(`^${NIGHT_TERM}\\s*\\*\\s*${VEC3}(?:\\s*\\*\\s*${NUM})?$`);
const RE_HEAD_DIFF = /^diffuseColor\.rgb\s*\*\s*(.+)$/;
const RE_HEAD_NIGHT_DIFF = new RegExp(`^${NIGHT_TERM}\\s*\\*\\s*diffuseColor\\.rgb(?:\\s*\\*\\s*${NUM})?$`);

/**
 * Parse a GLSL snippet injected immediately after `#include <emissivemap_fragment>`.
 * Returns `{ r, g, b, base, gain, e0, e1, useDiff }` on exact algebraic match, else `null`.
 */
export function parseSimpleEmissiveSnippet(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').replace(/\s+/g, ' ').trim();
  if (!s.startsWith('totalEmissiveRadiance += ')) return null;
  const body = s.slice('totalEmissiveRadiance += '.length).replace(/;\s*$/, '').trim();
  // Reject any multi-statement or non-uniform spatial/time expressions up front
  if (/[;{}#]/.test(body) || /\b(uTime|vWPos|normal|viewMatrix|sin|cos|fract|step|vColor)\b/.test(body)) return null;

  let m = body.match(RE_HEAD_VEC3);
  if (m) {
    const r = +m[1], g = +m[2], b = +m[3];
    const f = parseFactor(m[4].trim());
    if (f && Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b, ...f, useDiff: 0 };
    }
    return null;
  }

  m = body.match(RE_HEAD_NIGHT_VEC3);
  if (m) {
    const e0 = m[1] ? 0 : +m[2], e1 = m[1] ? 0 : +m[3];
    const r = +m[4], g = +m[5], b = +m[6];
    const k = m[7] !== undefined ? +m[7] : 1;
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) && Number.isFinite(k) && Number.isFinite(e0) && Number.isFinite(e1)) {
      return { r, g, b, base: 0, gain: k, e0, e1, useDiff: 0 };
    }
    return null;
  }

  m = body.match(RE_HEAD_DIFF);
  if (m) {
    const f = parseFactor(m[1].trim());
    if (f) return { r: 1, g: 1, b: 1, ...f, useDiff: 1 };
    return null;
  }

  m = body.match(RE_HEAD_NIGHT_DIFF);
  if (m) {
    const e0 = m[1] ? 0 : +m[2], e1 = m[1] ? 0 : +m[3];
    const k = m[4] !== undefined ? +m[4] : 1;
    if (Number.isFinite(k) && Number.isFinite(e0) && Number.isFinite(e1)) {
      return { r: 1, g: 1, b: 1, base: 0, gain: k, e0, e1, useDiff: 1 };
    }
    return null;
  }

  return null;
}

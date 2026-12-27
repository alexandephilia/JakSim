import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import {
  RESTRICTED_COMPOUNDS,
  REGIONAL_SUPPRESS_MANIFEST,
  DEV_QUARANTINE_STORAGE_KEY,
  queryRestrictedCompound,
  evaluateRegionalSuppression,
  enforceZonePolicyOnRecord,
} from '../src/world/arch/zone-policy.js';
import { applySiteRoles } from '../scripts/world-compiler/site-ownership.mjs';
import { classifyOsmBuildings } from '../scripts/audit-osm-quarantine.mjs';
import { INFERRED_TYP } from '../src/world/buildings/civic-taxonomy.js';

const ROOT = process.cwd();
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function ringStats(flat, q) {
  let a2 = 0, cx = 0, cz = 0;
  const n = flat.length >> 1;
  const ring = [];
  for (let i = 0; i < n; i++) {
    const x = flat[2 * i] * q, z = flat[2 * i + 1] * q;
    ring.push([x, z]);
    const j = (i + 1) % n;
    const nx = flat[2 * j] * q, nz = flat[2 * j + 1] * q;
    const cr = x * nz - nx * z;
    a2 += cr;
    cx += (x + nx) * cr;
    cz += (z + nz) * cr;
  }
  const area = Math.abs(a2) * 0.5;
  if (area < 1e-4) return { area: 0, cx: 0, cz: 0, ring };
  return { area, cx: cx / (3 * a2), cz: cz / (3 * a2), ring };
}

test('1. regional-suppress.json schema & world-quarantine.json safety', () => {
  assert.equal(REGIONAL_SUPPRESS_MANIFEST.version, 1);
  assert.ok(Array.isArray(REGIONAL_SUPPRESS_MANIFEST.suppressIds));
  assert.ok(Array.isArray(REGIONAL_SUPPRESS_MANIFEST.regionalPolicies));
  assert.ok(Array.isArray(REGIONAL_SUPPRESS_MANIFEST.clearBoxes));
  assert.ok(REGIONAL_SUPPRESS_MANIFEST.regionalPolicies.length >= 4);

  for (const p of REGIONAL_SUPPRESS_MANIFEST.regionalPolicies) {
    assert.ok(p.id, 'policy must have id');
    if (p.scope) {
      assert.equal(p.scope, 'restricted_compounds');
    } else {
      assert.ok(Array.isArray(p.bbox) && p.bbox.length === 4, `${p.id} must have 4-number bbox`);
      assert.ok(p.bbox[2] > p.bbox[0] && p.bbox[3] > p.bbox[1], `${p.id} bbox must be ordered`);
    }
  }

  const qPath = path.join(ROOT, 'src/world/buildings/world-quarantine.json');
  assert.ok(fs.existsSync(qPath));
  assert.ok(fs.statSync(qPath).size < 30 * 1024, 'world-quarantine.json must stay < 30 KB');
  const qDoc = JSON.parse(fs.readFileSync(qPath, 'utf8'));
  assert.equal(qDoc.coordScale, 0.5, 'world-quarantine.json must be emitted with true meter coordScale=0.5');
  assert.ok(qDoc.strictSuppressCount >= 100, `expected >= 100 strict suppress IDs, got ${qDoc.strictSuppressCount}`);
  assert.ok(qDoc.counts.Invalid > 0, 'true meter scaling must detect < 10 m^2 invalid slivers');

  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/compiled/world.json.gz'))));
  const byId = new Map();
  for (const r of raw) if (r?.k === 'b') byId.set(r.id, r);
  const supSet = new Set(qDoc.strictSuppressIds);
  for (const id of supSet) {
    const rec = byId.get(id);
    if (!rec) continue;
    assert.equal(Boolean(rec.n && String(rec.n).trim()), false, `named building ${id} (${rec.n}) must NOT be auto-suppressed`);
    assert.equal(Boolean(rec.lm), false, `landmark ${id} must NOT be auto-suppressed`);
    assert.equal(Boolean(rec.mon), false, `monument ${id} must NOT be auto-suppressed`);
  }
});

test('2. ZERO synthetic Overture gapfill leaks across all 10 restricted compounds (runtime + compile-time)', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/compiled/world.json.gz'))));
  const q = raw[0].q;
  let checked = 0;
  let unnamedSuppressed = 0;
  const compilerParsed = [];

  for (let i = 1; i < raw.length; i++) {
    const r = raw[i];
    if (!r || r.k !== 'b' || !r.ovId || (r.siteRole === 'held' && !r.siteSuppressReason) || r.siteRole === 'roof-child') continue;
    const flat = r.r?.[0];
    if (!flat || flat.length < 6) continue;
    const { area, cx, cz, ring } = ringStats(flat, q);
    if (area < 1e-4) continue;
    const zp = queryRestrictedCompound(cx, cz, [ring]);
    if (!zp) continue;
    checked++;

    const ev = evaluateRegionalSuppression(r, cx, cz, area, { rings: [ring], compoundPolicy: zp, devIds: null });
    const zpRes = enforceZonePolicyOnRecord({ ...r, _rings: [ring] }, cx, cz, area, 'rumah');
    if (!r.n && !r.lm && !r.mon && !(r.retail?.verified && r.retail?.name)) {
      assert.equal(ev.suppressed, true, `ov building ${r.id} inside ${zp.id} leaked evaluateRegionalSuppression`);
      assert.equal(ev.reason, 'regional_overture_purge');
      assert.equal(zpRes.quarantined, true, `ov building ${r.id} inside ${zp.id} leaked enforceZonePolicyOnRecord`);
      unnamedSuppressed++;
      compilerParsed.push({
        // Replay the policy on the pre-decision record, including previously caught leaks.
        r: { ...r, siteRole: undefined, siteSuppressReason: undefined },
        cx, cz, A: area, ring,
        inferredTyp: INFERRED_TYP.RUMAH,
        rdtrIdx: 0,
      });
    }
  }

  assert.ok(checked >= 100 && unnamedSuppressed >= 100, `expected >= 100 compound Overture leaks caught, got ${unnamedSuppressed}/${checked}`);
  const spatial = { counts: {} };
  applySiteRoles(compilerParsed, spatial);
  assert.equal(spatial.counts.regionalPolicyHeld, unnamedSuppressed);
  for (const item of compilerParsed) {
    assert.equal(item.r.siteRole, 'held', `applySiteRoles must hold ${item.r.id}`);
  }
});

test('3. Curated core low-conf Overture purge, Evidence-Only mode, clearBoxes & safety shields', () => {
  // Low-conf untyped Overture inside Gambir core (outside Monas compound) -> suppressed
  const lowOv = { id: 'ov_test_1', ovId: 'abc', cf: 'low', h: 4.2 };
  const rLow = evaluateRegionalSuppression(lowOv, -400, -250, 35, { devIds: null });
  assert.equal(rLow.suppressed, true);
  assert.equal(rLow.reason, 'regional_overture_low_conf');

  // High-conf or named Overture inside Gambir core (outside restricted compounds) -> preserved
  const medOv = { id: 'ov_test_2', ovId: 'def', cf: 'high', h: 12 };
  assert.equal(evaluateRegionalSuppression(medOv, -400, -250, 120, { devIds: null }).suppressed, false);
  const namedOv = { id: 'ov_test_3', ovId: 'ghi', cf: 'low', n: 'Warung Asli', h: 4.2 };
  assert.equal(evaluateRegionalSuppression(namedOv, -400, -250, 35, { devIds: null }).suppressed, false);

  // Legitimate OSM homes in Menteng & Tanah Abang remain completely untouched
  assert.equal(evaluateRegionalSuppression({ id: 'w_menteng', rf: 1, st: 6 }, 520, 1200, 240, { devIds: null }).suppressed, false);
  assert.equal(evaluateRegionalSuppression({ id: 'w_ta', rf: 1, st: 6 }, -1650, 120, 48, { devIds: null }).suppressed, false);

  // Safety shield: verified landmarks, monuments, and verified retail are never auto-suppressed
  const clearManifest = {
    version: 1,
    suppressIds: [],
    regionalPolicies: [{ id: 'ev_only', bbox: [-500, -500, 500, 500], suppressUnverified: true, enabled: true }],
    clearBoxes: [{ id: 'plaza_clear', bbox: [-100, -100, 100, 100], keepNamed: true, enabled: true }],
  };
  assert.equal(evaluateRegionalSuppression({ id: 'w_lm', lm: true }, 0, 0, 400, { manifest: clearManifest, devIds: null }).suppressed, false);
  assert.equal(evaluateRegionalSuppression({ id: 'w_mon', mon: true }, 0, 0, 400, { manifest: clearManifest, devIds: null }).suppressed, false);
  assert.equal(evaluateRegionalSuppression({ id: 'w_ret', retail: { verified: true, name: 'Coffee' } }, 0, 0, 80, { manifest: clearManifest, devIds: null }).suppressed, false);

  // Evidence-Only mode suppresses untyped/unnamed inferred buildings while keeping corroborated ones
  assert.equal(evaluateRegionalSuppression({ id: 'w_inf' }, 250, 250, 80, { manifest: clearManifest, devIds: null }).suppressed, true);
  assert.equal(evaluateRegionalSuppression({ id: 'w_cor', n: 'Gedung Nyata' }, 250, 250, 80, { manifest: clearManifest, devIds: null }).suppressed, false);

  // clearBoxes suppresses unnamed buildings, respects keepNamed: true
  assert.equal(evaluateRegionalSuppression({ id: 'w_box_anon', t: 'office' }, 10, 10, 80, { manifest: clearManifest, devIds: null }).reason, 'regional_clear_box');
  assert.equal(evaluateRegionalSuppression({ id: 'w_box_named', n: 'Gedung A', t: 'office' }, 10, 10, 80, { manifest: clearManifest, devIds: null }).suppressed, false);

  // Dev click-to-quarantine set suppresses explicit IDs immediately
  assert.deepEqual(
    evaluateRegionalSuppression({ id: 'w_click_me', n: 'Bangunan Ngaco' }, 520, 1200, 240, { devIds: new Set(['w_click_me']) }),
    { suppressed: true, reason: 'dev_click_quarantine', policyId: 'dev_quarantine_queue' },
  );
});

test('4. classifyOsmBuildings coordScale=0.5 computes true meter areas and catches slivers', () => {
  const res = classifyOsmBuildings({
    coordScale: 0.5,
    skipHeld: true,
    roads: [{ id: 'r1', w: 6, p: [-100, 0, 100, 0], c: 'primary' }],
    buildings: [
      // Raw 4x4 = 16 -> scaled 2x2 = 4 m^2 (< 10 m^2 Invalid!)
      { id: 'ov_sliver', r: [[0, 40, 4, 40, 4, 44, 0, 44]] },
      // Raw 20x20 = 400 -> scaled 10x10 = 100 m^2 sitting on road centerline
      { id: 'w_road_hit', r: [[-10, -10, 10, -10, 10, 10, -10, 10]] },
      // Held building must be skipped
      { id: 'w_held', siteRole: 'held', r: [[40, 40, 60, 40, 60, 60, 40, 60]] },
    ],
  });
  assert.equal(res.total, 2);
  assert.equal(res.counts.Invalid, 1);
  assert.equal(res.counts.Conflicting, 1);
  assert.equal(res.strictSuppressIds.includes('ov_sliver'), true);
  assert.equal(res.strictSuppressIds.includes('w_road_hit'), true);
  assert.equal(res.strictSuppressIds.includes('w_held'), false);
});

test('5. Dev Click-to-Quarantine UI wiring in camera-picking-hud.js', () => {
  const hud = read('src/ui/camera-picking-hud.js');
  assert.ok(hud.includes('window.__quarantineTools'), 'camera-picking-hud.js must expose window.__quarantineTools');
  assert.ok(hud.includes('DEV_QUARANTINE_STORAGE_KEY'), 'camera-picking-hud.js must use DEV_QUARANTINE_STORAGE_KEY');
  assert.ok(hud.includes('refreshDevQuarantineCache'), 'camera-picking-hud.js must refresh zone-policy cache after updates');
  assert.equal(/from\s+['"]motion['"]/.test(hud), false, 'camera-picking-hud.js must stay motion-free');
  assert.equal(/\bMath\.random\s*\(/.test(hud), false, 'camera-picking-hud.js must not use Math.random()');
  assert.ok(DEV_QUARANTINE_STORAGE_KEY === 'jaksim.regionalSuppressQueue');
  assert.ok(RESTRICTED_COMPOUNDS.length >= 10);

  const viteCfg = read('vite.config.js');
  const akBlock = viteCfg.match(/if\s*\(([\s\S]*?)\)\s*return\s*'arch-kernel'/);
  assert.ok(akBlock && akBlock[1].includes('/src/world/buildings/regional-suppress.json'),
    'vite.config.js must co-locate regional-suppress.json inside arch-kernel to prevent circular-chunk TDZ boot crash');
});

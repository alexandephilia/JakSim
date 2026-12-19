import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import {
  RESTRICTED_COMPOUNDS,
  queryRestrictedCompound,
  isForbiddenTypology,
  enforceZonePolicyOnRecord,
} from '../src/world/arch/zone-policy.js';
import { applySiteRoles } from '../scripts/world-compiler/site-ownership.mjs';
import { INFERRED_LU, INFERRED_TYP } from '../src/world/buildings/civic-taxonomy.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function ringAreaM2(flat, q) {
  let a = 0;
  const n = flat.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    a += (flat[i * 2] * q) * (flat[j * 2 + 1] * q) - (flat[j * 2] * q) * (flat[i * 2 + 1] * q);
  }
  return Math.abs(a) * 0.5;
}

function ringCenter(flat, q) {
  let sx = 0, sz = 0;
  const n = flat.length / 2;
  for (let i = 0; i < n; i++) {
    sx += flat[i * 2] * q;
    sz += flat[i * 2 + 1] * q;
  }
  return [sx / Math.max(1, n), sz / Math.max(1, n)];
}

test('1. RESTRICTED_COMPOUNDS bboxes are well-formed and cover real OSM buildings in jakpus.json.gz', () => {
  assert.ok(RESTRICTED_COMPOUNDS.length >= 10, 'expected >= 10 authoritative restricted compounds');
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data/jakpus.json.gz'))));
  const q = raw[0].q;
  const buildings = raw.filter(r => r && r.k === 'b' && r.r?.[0]?.length >= 6);

  for (const c of RESTRICTED_COMPOUNDS) {
    const [x0, z0, x1, z1] = c.bbox;
    assert.ok(x1 > x0 && z1 > z0, `invalid bbox for ${c.id}`);
    assert.equal(c.allowResidential, false, `${c.id} must forbid residential fallback`);
    assert.equal(c.allowSimulatedRetail, false, `${c.id} must forbid simulated retail`);
    const hits = buildings.filter(b => {
      const [cx, cz] = ringCenter(b.r[0], q);
      return cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1;
    });
    assert.ok(hits.length > 0, `restricted compound ${c.id} must cover real OSM buildings`);
  }
});

test('2. Zero untyped/unnamed buildings inside any restricted compound resolve to rumah/kampung/ruko or keep village roof rf=1', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data/jakpus.json.gz'))));
  const q = raw[0].q;
  const buildings = raw.filter(r => r && r.k === 'b' && r.r?.[0]?.length >= 6);

  let checked = 0;
  let normalizedRoofs = 0;
  let quarantinedCount = 0;
  let w493608132Checked = false;

  for (const b of buildings) {
    const [cx, cz] = ringCenter(b.r[0], q);
    const policy = queryRestrictedCompound(cx, cz);
    if (!policy || b.lm || b.mon) continue;
    const areaM2 = ringAreaM2(b.r[0], q);
    const untyped = !b.t || b.t === 'yes';

    // Simulate worst-case procedural diorama guess ('rumah' or 'kampung')
    const res = enforceZonePolicyOnRecord(b, cx, cz, areaM2, b.rf === 1 ? 'kampung' : 'rumah');
    checked++;

    if (b.id === 'w493608132') {
      w493608132Checked = true;
      assert.equal(res.policy?.id, 'mahkamah_agung');
      assert.equal(res.enforced, true, 'w493608132 must be enforced by zone policy without manual ID blacklist');
      assert.equal(res.typ, 'ancillary');
      assert.equal(res.roofNormalized, true, 'w493608132 village roof rf=1 must normalize to rf=0');
      assert.equal(res.styleNormalized, true, 'w493608132 kampung style st=6 must normalize to st=3');
    }

    if (untyped && !b.n) {
      assert.equal(isForbiddenTypology(policy, res.typ), false, `${b.id} inside ${policy.id} leaked forbidden typ=${res.typ}`);
      if (b.rf === 1) {
        assert.equal(res.roofNormalized, true, `${b.id} inside ${policy.id} kept village rf=1`);
        normalizedRoofs++;
      }
      if (res.quarantined) quarantinedCount++;
    }
  }

  assert.ok(checked >= 150, `expected >= 150 buildings checked across restricted compounds, got ${checked}`);
  assert.ok(normalizedRoofs >= 50, `expected >= 50 village roofs normalized across restricted compounds, got ${normalizedRoofs}`);
  assert.ok(quarantinedCount >= 1, `expected tiny micro-noise polygons quarantined, got ${quarantinedCount}`);
  assert.equal(w493608132Checked, true, 'real anomaly w493608132 must be verified');
});

test('3. Legitimate residential neighborhoods outside restricted compounds remain completely untouched', () => {
  // Menteng & Tanah Abang coordinates outside all restricted compounds
  const outsideSamples = [
    { id: 'sim_menteng_house', x: 520, z: 1200, area: 240, typ: 'rumah', rf: 1, st: 6 },
    { id: 'sim_tanah_abang_kampung', x: -1650, z: 120, area: 48, typ: 'kampung', rf: 1, st: 6 },
  ];
  for (const s of outsideSamples) {
    assert.equal(queryRestrictedCompound(s.x, s.z), null, `${s.id} must not fall inside a restricted compound`);
    const res = enforceZonePolicyOnRecord({ id: s.id, rf: s.rf, st: s.st }, s.x, s.z, s.area, s.typ);
    assert.equal(res.enforced, false);
    assert.equal(res.typ, s.typ);
    assert.equal(res.quarantined, false);
    assert.equal(res.roofNormalized, false);
  }
});

test('4. Build-time applySiteRoles vetoes residential/strip fallbacks inside Istana/MA without manual IDs', () => {
  const rec = { id: 'w493608132', rf: 1, st: 6, t: '', n: '' };
  const parsed = [{
    r: rec,
    cx: -198,
    cz: -1552,
    rdtrIdx: 0,
    envelope: false,
    civicKind: 0,
    hasOverturePlace: false,
    inferredTyp: INFERRED_TYP.RUMAH,
    inferredLu: INFERRED_LU.RES_SUBURBAN,
    frontConf: 180,
  }];
  const spatial = { counts: {} };
  applySiteRoles(parsed, spatial);

  assert.equal(rec.siteRole, 'ancillary');
  assert.equal(rec.rf, 0);
  assert.equal(rec.st, 3);
  assert.equal(parsed[0].inferredTyp, INFERRED_TYP.ANCILLARY);
  assert.equal(parsed[0].inferredLu, INFERRED_LU.CIVIC_INST);
  assert.equal(parsed[0].frontConf, 0);
  assert.equal(spatial.counts.compoundPolicyVeto, 1);
});

test('5. Compiler, runtime osm-buildings.js, and place-emitter.js all enforce the single shared zone-policy.js module', () => {
  const osm = read('src/world/buildings/osm-buildings.js');
  const pe = read('src/world/buildings/place-emitter.js');
  const so = read('scripts/world-compiler/site-ownership.mjs');
  const cp = read('scripts/compile-parcels.mjs');

  assert.match(osm, /import \{ enforceZonePolicyOnRecord, RESTRICTED_COMPOUNDS \} from '\.\.\/arch\/zone-policy\.js';/);
  assert.match(osm, /window\.__zonePolicyAudit\s*=/);
  assert.match(osm, /r\._zoneQuarantined/);
  assert.match(pe, /import \{ queryRestrictedCompound \} from '\.\.\/arch\/zone-policy\.js';/);
  assert.match(pe, /allowSimulatedRetail === false/);
  assert.match(so, /import \{ queryRestrictedCompound, isForbiddenTypology \} from '\.\.\/\.\.\/src\/world\/arch\/zone-policy\.js';/);
  assert.match(cp, /'src\/world\/arch\/zone-policy\.js'/);
});

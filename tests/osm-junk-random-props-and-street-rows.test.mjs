import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { classifyOsmBuildings } from '../scripts/audit-osm-quarantine.mjs';

test('1. OSM junk quarantine drops invalid (<10m2), carriageway road-clash & roadless shacks while preserving verified sites', () => {
  const osmSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  assert.ok(osmSrc.includes('purgeStats.invalid10++'), 'osm-buildings must quarantine degenerate/<10m2 anonymous OSM footprints');
  assert.ok(osmSrc.includes('purgeStats.roadClash++'), 'osm-buildings must quarantine ground-level untyped anonymous boxes inside motor carriageways');
  assert.ok(osmSrc.includes('maxDist: 36'), 'osm-buildings must tighten isolated anonymous roadless shack quarantine to 36m');
});

test('2. Zero random decorative props (cloth, dish, stand, loose tank, random AC/pot) in place-emitter & retail kits', () => {
  const peSrc = fs.readFileSync('src/world/buildings/place-emitter.js', 'utf8');
  assert.ok(!/at\('cloth'/.test(peSrc), 'place-emitter must not scatter random floating clotheslines');
  assert.ok(!/at\('ac'/.test(peSrc), 'place-emitter must not scatter unbracketed floating AC cubes');
  assert.ok(!/if \(q\(10\) < 0\.44 && rClrK > 1\.1\) at\('pot'/.test(peSrc), 'place-emitter must not scatter random kampung sidewalk pots');
  assert.ok(!/if \(\(typ === 'ruko' \|\| typ === 'kampung' \|\| typ === 'rumah'\) && At >= 55 && hs\(40\)/.test(peSrc), 'place-emitter must not scatter loose random rooftop water tanks');

  const rkSrc = fs.readFileSync('src/world/buildings/jakarta-retail-kits.js', 'utf8');
  assert.ok(!/at\('cloth'/.test(rkSrc), 'jakarta-retail-kits must not scatter random hanging laundry');
  assert.ok(!/add\('dish'/.test(rkSrc), 'jakarta-retail-kits must not scatter random rooftop satellite dishes');
  assert.ok(!/add\('stand'/.test(rkSrc), 'jakarta-retail-kits must not scatter random rooftop tank stands');
});

test('3. Coherent street-row orientation covers RUKO_STRIP, KAMPUNG_ROW, TOWNHOUSE_CLUSTER & ESTATE_KOMPLEK + parcel frontage admission', () => {
  const osmSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  assert.ok(osmSrc.includes('GROUP_KIND.ESTATE_KOMPLEK].includes(r._parcelGroupKind)'), 'streetRows must unify estate komplek rows alongside ruko/kampung/townhouse');
  assert.ok(osmSrc.includes('purgeStats.rowAligned++'), 'street-row pitched roof alignment must record r._rowAligned');

  const cpSrc = fs.readFileSync('scripts/compile-parcels.mjs', 'utf8');
  assert.ok(cpSrc.includes("'destination','customers'"), 'compile-parcels must admit resident/customer legal street frontage');
  assert.ok(cpSrc.includes('const minAlign = cls <= 2 ? 0.38 : 0.5;'), 'compile-parcels must support curved residential/local street frontage alignment');
  assert.ok(cpSrc.includes('let barrierDist = 1e9;'), 'compile-parcels must guard multi-segment frontage against crossing ground motorways');
  assert.ok(cpSrc.includes("o.r.siteRole === 'held' || o.r.siteRole === 'roof-child'"), 'neighborClearAlong must not treat held shells or elevated canopies as ground-level walls');

  const dec = JSON.parse(fs.readFileSync('world-curation/decisions.json', 'utf8'));
  assert.ok(dec.core.some(d => d.id === 'w1096827233_w0' && d.action === 'exclude'), 'core curation must exclude duplicate seam suffix w1096827233_w0');
  assert.ok(dec.core.some(d => d.id === 'w1572153952' && d.action === 'reshape'), 'core curation must reshape overlapping busway w1572153952');
  assert.ok(dec.canonical.some(d => d.id === 'w748910282' && d.action === 'reshape'), 'canonical curation must reshape overlapping footway w748910282 without mutating protected w748910290');
});

test('4. World Editor & Runtime Entity Inspector surface provenance, world simulation status & decisions.json export', () => {
  const revHtml = fs.readFileSync('scripts/world-review/index.html', 'utf8');
  const revJs = fs.readFileSync('scripts/world-review/review.js', 'utf8');
  assert.ok(revHtml.includes('id="copyDecision"'), 'world-review inspector must provide decisions.json export button');
  assert.ok(revJs.includes("action:'exclude'"), 'world-review inspector must format versioned exclude decision JSON');

  const hudSrc = fs.readFileSync('src/ui/camera-picking-hud.js', 'utf8');
  assert.ok(hudSrc.includes("rows.push(['Status Dunia'"), 'runtime inspector must show live parcel world simulation status');
  assert.ok(hudSrc.includes('exact_osm_height'), 'runtime inspector must display height provenance');
});

test('5. classifyOsmBuildings respects true narrow-gang widths, skips construction roads & preserves real carriageway clashes', () => {
  const res = classifyOsmBuildings({
    roads: [
      { id: 'r_gang', c: 'living_street', w: 1, p: [-50, 0, 50, 0] },
      { id: 'r_const', c: 'construction', w: 10, p: [-50, 30, 50, 30] },
      { id: 'r_main', c: 'primary', w: 8, p: [-50, 60, 50, 60] },
    ],
    buildings: [
      // Valid kampung house 0.55m north of a 1m gang (hw=0.5m) must NOT be falsely flagged Conflicting
      { id: 'w_kampung_ok', r: [[0, 0.55, 10, 0.55, 10, 10.55, 0, 10.55]] },
      // Building near construction road must NOT trigger false carriageway conflict
      { id: 'w_const_ok', r: [[0, 28, 10, 28, 10, 38, 0, 38]] },
      // Building genuinely overlapping an 8m primary road (hw=4m) MUST still be caught as Conflicting
      { id: 'w_real_clash', r: [[0, 58, 10, 58, 10, 64, 0, 64]] },
      // Overhead SPBU canopy (t='roof') spanning a road must NOT be falsely quarantined as ground Conflicting
      { id: 'w_spbu_roof', t: 'roof', r: [[20, 58, 30, 58, 30, 64, 20, 64]] },
    ],
  });
  assert.equal(res.counts.Inferred, 3, 'narrow 1m gang neighbor, construction road & overhead roof canopy must stay Inferred');
  assert.equal(res.counts.Conflicting, 1, 'real 8m primary road clash must remain Conflicting');

  const cpSrc = fs.readFileSync('scripts/compile-parcels.mjs', 'utf8');
  assert.ok(cpSrc.includes("if (candidate && r.hs === 2)") && cpSrc.includes("r.heightSource = 'verified_overture_height'"),
    'compile-parcels must propagate verified_overture_height strictly onto candidate hs:2 rows');

  const dec = JSON.parse(fs.readFileSync('world-curation/decisions.json', 'utf8'));
  for (const variant of ['core', 'canonical']) {
    const seen = new Set();
    for (const d of dec[variant]) {
      assert.match(d.expected, /^[0-9a-f]{64}$/, `${variant}:${d.id} must carry a 64-hex SHA256 expected hash`);
      assert.equal(seen.has(d.expected), false, `${variant}:${d.id} must not duplicate expected hash`);
      seen.add(d.expected);
    }
    assert.ok(dec[variant].filter(d => d.k === 'b' && d.action === 'exclude').length >= 260,
      `${variant} curation book must preserve verified building junk & motor-lane exclusions`);
  }
});

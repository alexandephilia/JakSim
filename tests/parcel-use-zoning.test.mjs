import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { ParcelStore } from '../src/world/buildings/parcel-loader.js';
import { classifyBuildingAffordance } from '../src/sim/citywide-world-intelligence.js';
import { parcelExclusion, drivewayUse } from '../src/sim/spatial/parcel-use.js';
import { createSimSemanticsRuntime } from '../src/sim/spatial/sim-semantics-runtime.js';
import { canonicalVenueKind } from '../src/sim/pedestrian/cognition/semantic-catalog.js';
import { streetIncidence } from '../scripts/world-compiler/curation.mjs';
import { groundMotorWay } from '../src/world/junction-pins.js';

test('Parcel exclusion keeps shells in the world but removes them from indoor destinations', () => {
  assert.equal(parcelExclusion({ t: 'parking' }, {}), 'parking');
  assert.equal(parcelExclusion({ t: 'roof' }, {}), 'canopy');
  assert.equal(parcelExclusion({ t: 'yes', rf: 2 }, {}), 'canopy');
  assert.equal(parcelExclusion({ t: 'construction' }, {}), 'utility-or-incomplete');
  assert.equal(parcelExclusion({ t: 'power_substation' }, {}), 'utility-or-incomplete');
  assert.equal(parcelExclusion({ t: 'office' }, { inferredTyp: 13 }), 'held');
  assert.equal(parcelExclusion({ t: 'office' }, { inferredTyp: 12 }), 'ancillary');
  assert.equal(parcelExclusion({ t: 'office' }, { inferredTyp: 6 }), null);

  for (const rec of [{ t: 'parking' }, { t: 'roof' }, { t: 'construction' }, { t: 'school' }]) {
    const p = rec.t === 'school' ? { inferredTyp: 13 } : {};
    assert.equal(classifyBuildingAffordance(rec, p), 'civic', `${rec.t} must not become a destination`);
  }
});

test('Vehicle portal driveways use explicit building function, not civicKind 11 church', () => {
  assert.equal(drivewayUse({ t: 'house' }, { civicKind: 0 }), 'house');
  assert.equal(drivewayUse({ t: 'church' }, { civicKind: 11 }), 'building');
  assert.equal(drivewayUse({ t: 'office' }, { civicKind: 11 }), 'building');
  assert.equal(drivewayUse({ t: 'parking' }, { civicKind: 0 }), 'parking');
  assert.equal(drivewayUse({ t: 'train_station' }, {}), 'terminal');
  assert.equal(drivewayUse({ t: 'hospital' }, {}), 'health');
  assert.equal(drivewayUse({ t: 'clinic' }, {}), 'health');
  assert.equal(drivewayUse({ t: 'industrial' }, {}), 'logistics');
  assert.equal(drivewayUse({ t: 'roof' }, {}), null);
  assert.equal(drivewayUse({ t: 'office' }, { inferredTyp: 13 }), null);
  assert.equal(drivewayUse({ t: 'office' }, { inferredTyp: 12 }), null);
});

test('Explicit shell function outranks tenant names and campus zoning outranks sub-unit names', () => {
  assert.equal(classifyBuildingAffordance(
    { t: 'office', n: 'Dirjen Migas Kementerian ESDM', h: 19 },
    { placeName: 'Migas Coffee Gallery', civicKind: 7, inferredTyp: 6 },
  ), 'office');
  assert.equal(classifyBuildingAffordance(
    { t: 'office', n: 'PT UprightDecision', h: 14 },
    { placeName: 'Holland Bakery Cideng', civicKind: 0, inferredTyp: 6 },
  ), 'office');
  assert.equal(classifyBuildingAffordance(
    { t: '', n: '', h: 20 },
    { placeName: 'SMAK 1 BPK Penabur', civicKind: 9, inferredTyp: 9 },
  ), 'university');
  assert.equal(classifyBuildingAffordance({ t: 'church', h: 12 }, { civicKind: 11 }), 'civic');
  assert.equal(classifyBuildingAffordance({ t: 'place_of_worship', h: 12 }, { civicKind: 11 }), 'civic');
  assert.equal(classifyBuildingAffordance({ t: 'place_of_worship', h: 12 }, { civicKind: 10 }), 'mosque');
  assert.equal(classifyBuildingAffordance({ t: 'house', h: 6 }), 'home');
  assert.equal(classifyBuildingAffordance({ t: 'school', h: 8 }), 'school');
});

test('Nearest POI cannot supply a mapped building identity, name or hours', () => {
  const sem = createSimSemanticsRuntime({
    meta: { cellSizeM: 256 },
    pois: [[500, 500, 2, 0, 24, 0, 0, 'Neighbor Cafe', 'overture']],
    buildingsById: { wSelf: [1, 7, 20, 'Own Building'] },
    rdtrGrid: null,
  });
  assert.equal(sem.queryBuildingSemantics(500, 500, 'wOther', 12, null, true), null);
  assert.equal(sem.queryBuildingSemantics(500, 500, null, 12, null, false).name, 'Neighbor Cafe');
  assert.equal(sem.queryBuildingSemantics(500, 500, 'wSelf', 12, null, true).name, 'Own Building');
  assert.equal(sem.queryBuildingSemantics(500, 500, 'wSelf', 12, null, false).name, 'Own Building');
});

test('Venue vocabulary keeps university with school and stations with transit', () => {
  assert.equal(canonicalVenueKind('university'), 'school');
  assert.equal(canonicalVenueKind('school'), 'school');
  assert.equal(canonicalVenueKind('station'), 'transit');
  assert.equal(canonicalVenueKind('halte'), 'transit');
  assert.equal(canonicalVenueKind('mall'), 'retail');
  assert.equal(canonicalVenueKind('ruko'), 'retail');
  assert.equal(canonicalVenueKind('cafe'), 'dining');
  assert.equal(canonicalVenueKind('hospital'), 'health');
  assert.equal(canonicalVenueKind('apartment'), 'home');
  assert.equal(canonicalVenueKind('mosque'), 'mosque');
  assert.equal(canonicalVenueKind('park'), 'park');
});

test('Motorized incidence ignores pedestrian ways at shared nodes', () => {
  const roads = [
    { c: 'residential', p: [0, 0, 10, 0] },
    { c: 'footway', p: [10, 0, 10, 10] },
    { c: 'residential', p: [10, 0, 20, 0] },
  ];
  const all = streetIncidence(roads, 1, () => true);
  const motor = streetIncidence(roads, 1, groundMotorWay);
  assert.equal(all.degrees.get('10,0'), 3);
  assert.equal(motor.degrees.get('10,0'), 2);
  assert.equal(motor.positions.has('10,10'), false);
});

test('Real atlases admit parcel-use invariants and motor-only incidence', () => {
  for (const suffix of ['', '-canonical']) {
    const rows = JSON.parse(gunzipSync(readFileSync(new URL(`../public/compiled/world${suffix}.json.gz`, import.meta.url))));
    const raw = gunzipSync(readFileSync(new URL(`../public/compiled/parcels${suffix}.bin.gz`, import.meta.url)));
    const store = new ParcelStore(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
    const ev = gunzipSync(readFileSync(new URL(`../public/compiled/parcels-evidence${suffix}.bin.gz`, import.meta.url)));
    store.attachEvidence(ev.buffer.slice(ev.byteOffset, ev.byteOffset + ev.byteLength));

    let excluded = 0;
    for (const b of rows) {
      if (b.k !== 'b' || !Array.isArray(b.r?.[0])) continue;
      const p = store.readInto(b.id, {});
      const aff = classifyBuildingAffordance(b, p);
      if (parcelExclusion(b, p)) {
        excluded++;
        assert.equal(aff, 'civic', `${suffix || 'core'} ${b.id} (${b.t}) excluded but classified ${aff}`);
        continue;
      }
      const t = String(b.t || '').toLowerCase();
      if (t === 'house' || t === 'residential' || t === 'detached' || t === 'terrace') {
        assert.ok(aff === 'home' || aff === 'apartment', `${b.id} ${t} became ${aff}`);
      } else if (t === 'school' || t === 'kindergarten') {
        assert.equal(aff, 'school', `${b.id} school became ${aff}`);
      } else if (t === 'church') {
        assert.equal(aff, 'civic', `${b.id} church became ${aff}`);
      } else if (t === 'office' || t === 'bank') {
        assert.equal(aff, 'office', `${b.id} office became ${aff}`);
      }
    }
    assert.ok(excluded > 9000, `${suffix || 'core'} exclusion census unexpectedly small: ${excluded}`);

    const roads = rows.filter(r => r.k === 'r' && Array.isArray(r.p));
    const q = rows[0].q;
    const countJunctions = inc => {
      let n = 0;
      for (const d of inc.degrees.values()) if (d >= 3) n++;
      return n;
    };
    const inclusive = countJunctions(streetIncidence(roads, q, () => true));
    const motor = countJunctions(streetIncidence(roads, q, groundMotorWay));
    assert.ok(motor < inclusive, `${suffix || 'core'} motor junctions ${motor} must exclude pedestrian-only nodes (${inclusive})`);
  }
});

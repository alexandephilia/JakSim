import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  RAMBU_SLOT,
  formatStreetPlateLabel,
  buildJunctionRppjLines,
  selectRambuKindForRoadPoint,
} from '../src/world/streetscape/osm-signage-atlas.js';
import { CIVIC_KIND } from '../src/world/buildings/civic-taxonomy.js';

test('formatStreetPlateLabel normalizes Jakarta OSM road names into DKI plate labels', () => {
  assert.equal(formatStreetPlateLabel('Jalan Kebon Sirih'), 'JL. KEBON SIRIH');
  assert.equal(formatStreetPlateLabel('Gang Mesjid II'), 'GG. MESJID II');
  assert.equal(formatStreetPlateLabel('Jalan Jenderal Sudirman'), 'JL. JENDERAL SUDIRMAN');
  assert.equal(formatStreetPlateLabel('Jalan Letnan Jenderal S. Parman'), 'JL. LETJEN S. PARMAN');
  assert.equal(formatStreetPlateLabel(''), '');
  assert.ok(formatStreetPlateLabel('Jalan Profesor Doktor Satrio Raya Selatan Panjang').length <= 26);
});

test('buildJunctionRppjLines computes real straight/left/right OSM arrows in +X=East/+Z=South', () => {
  // Approaching Eastbound (vx=1, vz=0) into a 4-way intersection:
  // Straight = East (1, 0), Left = North (0, -1), Right = South (0, 1)
  const selfRd = { r: { n: 'Jalan Kebon Sirih' } };
  const nodeRoads = [
    { rd: selfRd, tx: -1, tz: 0 },
    { rd: { r: { n: 'Jalan Medan Merdeka Selatan' } }, tx: 1, tz: 0 },
    { rd: { r: { n: 'Jalan M.H. Thamrin' } }, tx: 0, tz: -1 },
    { rd: { r: { n: 'Jalan K.H. Wahid Hasyim' } }, tx: 0, tz: 1 },
  ];
  const lines = buildJunctionRppjLines(nodeRoads, selfRd, 1, 0);
  assert.deepEqual(lines, [
    { arrow: '↑', text: 'JL. MEDAN MERDEKA SELATAN' },
    { arrow: '←', text: 'JL. M.H. THAMRIN' },
    { arrow: '→', text: 'JL. K.H. WAHID HASYIM' },
  ]);
});

test('selectRambuKindForRoadPoint binds Indonesian Dishub signs to real civic/rail/transit context', () => {
  assert.equal(selectRambuKindForRoadPoint({ nearRail: true, nearCivicKind: CIVIC_KIND.SEKOLAH }), RAMBU_SLOT.PERLINTASAN_KA);
  assert.equal(selectRambuKindForRoadPoint({ nearCivicKind: CIVIC_KIND.SEKOLAH }), RAMBU_SLOT.SEKOLAH);
  assert.equal(selectRambuKindForRoadPoint({ nearCivicKind: CIVIC_KIND.RUMAH_SAKIT }), RAMBU_SLOT.RUMAH_SAKIT);
  assert.equal(selectRambuKindForRoadPoint({ nearCivicKind: CIVIC_KIND.PUSKESMAS }), RAMBU_SLOT.RUMAH_SAKIT);
  assert.equal(selectRambuKindForRoadPoint({ nearCivicKind: CIVIC_KIND.MASJID }), RAMBU_SLOT.MASJID);
  assert.equal(selectRambuKindForRoadPoint({ nearStop: true }), RAMBU_SLOT.ZEBRA_CROSS);
  assert.equal(selectRambuKindForRoadPoint({ isArterial: true }), RAMBU_SLOT.DILARANG_PARKIR);
});

test('street-furniture.js bans ConeGeometry primitives, 2-box parking booths, and blind 5m car sprawl', () => {
  const src = fs.readFileSync('src/world/streetscape/street-furniture.js', 'utf8');
  assert.equal(/new\s+THREE\.ConeGeometry/.test(src), false, 'street-furniture.js must contain ZERO THREE.ConeGeometry primitives');
  assert.equal(/const park = d < 30 && d > 6/.test(src), false, 'blind 5m-grid random car sprawl must be deleted');
  assert.ok(src.includes('buildOsmSignageMeshes'), 'street-furniture.js must wire real OSM signage atlas meshes');
  assert.ok(src.includes("add('parkBooth'"), 'OSM parking lots must use tectonic parkBooth instead of 2 primitive boxes');
});

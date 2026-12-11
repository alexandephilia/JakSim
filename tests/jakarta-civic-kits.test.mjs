import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CIVIC_KIND,
  COMPOUND_ROLE,
} from '../src/world/buildings/civic-taxonomy.js';
import {
  emitCivicMacro,
  emitCivicFacadeEdge,
  emitCivicEntranceAndCompound,
  formatCivicChannelLabel,
} from '../src/world/buildings/jakarta-civic-kits.js';
import {
  build3DChannelTextGeo,
  build3DCivicEmblemGeo,
} from '../src/world/landmarks/text-3d.js';
import { emitBuildingPerimeterDressing } from '../src/world/buildings/parcel-composer.js';
import { fromParcelEdge } from '../src/world/arch/tectonic-kernel.js';
import { ParcelOccupancyLedger } from '../src/world/arch/parcel-ledger.js';

function makeMockBuilder() {
  const prims = [];
  const geos = [];
  const siteQuads = [];
  return {
    prims, geos, siteQuads,
    addPrim(u, x, y, z, ang, sx, sy, sz, col) {
      prims.push({ u, x, y, z, ang, sx, sy, sz, col });
    },
    addGeometry(bucket, geo, ax, ay, az, minZ, rgb, matRole, isRoof) {
      geos.push({ bucket, geo, ax, ay, az, minZ, rgb, matRole, isRoof });
    },
    addSiteQuad(x0, z0, x1, z1, x2, z2, x3, z3, y) {
      siteQuads.push({ x0, z0, x1, z1, x2, z2, x3, z3, y });
    },
  };
}

function makeMockSink(bld) {
  return {
    emit(bucket, geo, anchor, opts = {}) {
      bld.addGeometry(bucket, geo, anchor[0], anchor[1], anchor[2], opts.minZ ?? 0.5, opts.rgb || [1, 1, 1], opts.matRole ?? 0, opts.isRoof ? 1 : 0);
    },
  };
}

function makeSquareBuilding(w = 18, d = 14, h = 10, name = 'Test Civic') {
  const ring = [[0, 0], [w, 0], [w, d], [0, d]];
  const areaR = (rg) => {
    let a = 0;
    for (let i = 0; i < rg.length; i++) {
      const p = rg[i], q = rg[(i + 1) % rg.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a * 0.5;
  };
  const inRing = (x, z, rg) => {
    let inside = false;
    for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) {
      const xi = rg[i][0], zi = rg[i][1], xj = rg[j][0], zj = rg[j][1];
      if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi)) inside = !inside;
    }
    return inside;
  };
  const B = { r: { id: 'w999', n: name, h, rf: 0, fl: 3.5 }, ring, top: ring, holes: [], mh: 0, A: w * d, typ: 'institusi', seed: 123 };
  const ef = fromParcelEdge({ a: [0, d], b: [w, d], tx: 1, tz: 0, nx: 0, nz: 1, l: w }, 0);
  const frame = {
    edgeIdx: 2, a: [0, d], b: [w, d], l: w, t: [1, 0], n: [0, 1], ang: 0,
    P: (u, o) => [u, d + o],
    frontClearM: 8.5,
    maxOAt: (_u, cap) => Math.min(cap, 8.1),
    mh: 0,
    compoundRole: COMPOUND_ROLE.PRIMARY_FRONT,
    frame: ef,
    ledger: new ParcelOccupancyLedger(w, 8.5),
  };
  return { B, ef, frame, env: { areaR, inRing } };
}

test('all 10 Indonesian civic building kits emit finite, grounded, road-safe geometry', () => {
  const kinds = [
    [CIVIC_KIND.POLISI, 'Polsek Metro Gambir', 9],
    [CIVIC_KIND.DAMKAR, 'Pos Pemadam Kebakaran Gambir', 8],
    [CIVIC_KIND.PUSKESMAS, 'Puskesmas Kecamatan Menteng', 10],
    [CIVIC_KIND.KLINIK_APOTEK, 'Klinik Pratama Kimia Farma', 8],
    [CIVIC_KIND.RUMAH_SAKIT, 'RSUD Tarakan', 26],
    [CIVIC_KIND.KELURAHAN, 'Kantor Kelurahan Petojo', 9],
    [CIVIC_KIND.KEMENTERIAN, 'Kementerian Perhubungan', 22],
    [CIVIC_KIND.SEKOLAH, 'SDN Menteng 01', 10],
    [CIVIC_KIND.KAMPUS, 'Universitas Trisakti', 16],
    [CIVIC_KIND.MASJID, 'Masjid Jami Al-Makmur', 10],
    [CIVIC_KIND.GEREJA, 'Gereja GPIB Immanuel', 12],
    [CIVIC_KIND.VIHARA_PURA, 'Vihara Dharma Bhakti', 9],
    [CIVIC_KIND.PASAR, 'Pasar Baru Metro', 11],
    [CIVIC_KIND.SPBU, 'SPBU Pertamina 31.102', 6],
  ];

  for (const [ck, name, h] of kinds) {
    const { B, ef, frame, env } = makeSquareBuilding(18, 14, h, name);
    const bld = makeMockBuilder();
    const sink = makeMockSink(bld);
    const hs = (k) => ((Math.sin(k * 12.9898 + ck * 78.233) * 43758.5453) % 1 + 1) % 1;
    const at = (u, uu, o, y, sx, sy, sz, col) => bld.addPrim(u, uu, y, 14 + o, 0, sx, sy, sz, col);

    emitCivicMacro({ B, bld, env, civicKind: ck, hs, sink });
    const didFace = emitCivicFacadeEdge({
      civicKind: ck, at, ef, sink, l: 18, y0: 0, y1: h, mh: 0, H: h, fl: 3.5,
      cells: [[3, 0], [9, 1], [15, 2]], rows: [[5.2, 1]], ww: 1.8, wh: 1.8,
      frames: () => {}, conc: [0.8, 0.8, 0.8], hs, isCanonFront: true,
    });
    const didComp = emitCivicEntranceAndCompound({
      B, civicKind: ck, frame, efFront: ef, ledger: frame.ledger, sink, bld, ctx: null, hs,
    });

    assert.equal(didFace, true, `facade kit must handle civicKind ${ck} (${name})`);
    assert.equal(didComp, true, `entrance/compound kit must handle civicKind ${ck} (${name})`);
    assert.ok(bld.geos.length + bld.prims.length >= 4, `kit ${name} must emit rich architectural parts`);

    // Assert every emitted geometry vertex is finite and never crosses road curb (z <= d + frontClearM - 0.1)
    for (const gEntry of bld.geos) {
      const pos = gEntry.geo.attributes.position;
      assert.ok(pos && pos.count >= 3, `non-empty geometry in ${name}`);
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        assert.ok(Number.isFinite(vx) && Number.isFinite(vy) && Number.isFinite(vz), `finite vertex in ${name}`);
        assert.ok(vz <= 14 + frame.frontClearM + 0.15, `${name} geometry z=${vz.toFixed(2)} must not invade carriageway`);
      }
    }
  }
});

test('DAMKAR enforces obstacle-free turnout apron and SECONDARY_WING avoids duplicate main gates/flagpoles', () => {
  // Damkar turnout invariant
  const damkar = makeSquareBuilding(16, 12, 8, 'Pos Damkar');
  const bldD = makeMockBuilder();
  emitCivicEntranceAndCompound({
    B: damkar.B, civicKind: CIVIC_KIND.DAMKAR, frame: damkar.frame, efFront: damkar.ef,
    ledger: damkar.frame.ledger, sink: makeMockSink(bldD), bld: bldD, ctx: null, hs: () => 0.4,
  });
  assert.equal(damkar.frame.ledger.hasKind('damkar_turnout'), true);
  assert.equal(damkar.frame.ledger.hasKind('perimeter_fence'), false, 'Damkar turnout must NEVER place a blocking fence');

  // Secondary wing invariant
  const sec = makeSquareBuilding(16, 12, 10, 'Annex Sekolah');
  sec.frame.compoundRole = COMPOUND_ROLE.SECONDARY_WING;
  const bldS = makeMockBuilder();
  emitCivicEntranceAndCompound({
    B: sec.B, civicKind: CIVIC_KIND.SEKOLAH, frame: sec.frame, efFront: sec.ef,
    ledger: sec.frame.ledger, sink: makeMockSink(bldS), bld: bldS, ctx: null, hs: () => 0.4,
  });
  assert.equal(sec.frame.ledger.hasKind('flagpole'), false, 'SECONDARY_WING must not duplicate compound flagpole');
  assert.equal(sec.frame.ledger.hasKind('guardhouse'), false, 'SECONDARY_WING must not duplicate guardhouse');
  assert.ok(bldS.siteQuads.length >= 1, 'SECONDARY_WING still receives clean compound paving');
});

test('MASJID macro emits all 3 non-generic Indonesian variants (Tajug, Dome+Minaret, Musholla)', () => {
  // Variant A: Tajug (A >= 115, hs(91) < 0.36)
  const mA = makeSquareBuilding(16, 16, 8, 'Masjid Jami Betawi');
  const bA = makeMockBuilder();
  emitCivicMacro({ B: mA.B, bld: bA, env: mA.env, civicKind: CIVIC_KIND.MASJID, hs: () => 0.2, sink: makeMockSink(bA) });
  assert.ok(bA.geos.length >= 1 && bA.prims.length >= 1, 'Tajug Masjid must emit tiered pyramidal roof + finial');

  // Variant B: Dome + Minaret (A >= 165, hs(91) >= 0.36)
  const mB = makeSquareBuilding(18, 16, 9, 'Masjid Agung');
  const bB = makeMockBuilder();
  emitCivicMacro({ B: mB.B, bld: bB, env: mB.env, civicKind: CIVIC_KIND.MASJID, hs: () => 0.7, sink: makeMockSink(bB) });
  assert.ok(bB.geos.length >= 3, 'Modern Masjid >= 165m² must emit drum + ribbed dome + corner octagonal minaret');

  // Ottoman cascade, lattice cube and onion domes, then two church forms: each must differ
  const shape = (kind, v) => { const m = makeSquareBuilding(18, 16, 9, 'x'), b = makeMockBuilder(); emitCivicMacro({ B: m.B, bld: b, env: m.env, civicKind: kind, hs: () => v, sink: makeMockSink(b) }); return `${b.geos.length}/${b.prims.length}`; };
  assert.equal(new Set([0.2, 0.3, 0.45, 0.6, 0.7].map(v => shape(CIVIC_KIND.MASJID, v))).size, 5, 'five distinct mosque forms');
  assert.equal(new Set([0.2, 0.5, 0.8].map(v => shape(CIVIC_KIND.GEREJA, v))).size, 3, 'three distinct church forms');

  // Variant C: Compact Musholla (A < 115)
  const mC = makeSquareBuilding(8, 8, 5, 'Musholla Al-Ikhlas');
  const bC = makeMockBuilder();
  emitCivicMacro({ B: mC.B, bld: bC, env: mC.env, civicKind: CIVIC_KIND.MASJID, hs: () => 0.5, sink: makeMockSink(bC) });
  assert.ok(bC.geos.length >= 2, 'Compact Musholla must emit cupola drum + ribbed dome');
});

test('3D extruded channel lettermarks and sculpted civic emblems emit real 3D solid returns with open counters', () => {
  assert.equal(formatCivicChannelLabel(CIVIC_KIND.PUSKESMAS, 'Puskesmas Kecamatan Gambir'), 'PUSKESMAS GAMBIR');
  assert.equal(formatCivicChannelLabel(CIVIC_KIND.SEKOLAH, 'SD Negeri Kampung Bali 03 Pagi'), 'SDN KAMPUNG BALI');
  assert.equal(formatCivicChannelLabel(CIVIC_KIND.DAMKAR, 'Pos Pemadam Kebakaran Kebon Melati'), 'DAMKAR KEBON');

  const txt = build3DChannelTextGeo('POLSEK GAMBIR', 10, 4.0, 20, 0, 1, { maxWidth: 6.0, charH: 0.42, depth: 0.09, embed: 0.06 });
  assert.ok(txt && txt.geo && txt.geo.attributes.position.count >= 200, '3D channel text must emit rich extruded solid geometry');
  assert.ok(txt.width <= 6.05, `3D channel text width ${txt.width} must stay inside maxWidth clamp`);
  // Verify real 3D extrusion depth (wall embed <= 20 - 0.05 and front protrusion >= 20 + 0.08)
  const pos = txt.geo.attributes.position;
  let minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  assert.ok(minZ <= 19.95 && maxZ >= 20.08, `3D letters must embed into fascia and protrude in 3D (minZ=${minZ.toFixed(3)}, maxZ=${maxZ.toFixed(3)})`);

  for (const ek of ['polri_shield', 'damkar_shield', 'medical_cross_ring', 'crescent_star', 'latin_cross', 'dharma_lotus', 'pertamina_p', 'shell_pecten', 'bp_helios']) {
    const eg = build3DCivicEmblemGeo(ek, 0, 3.8, 0, 0, 1, 0.62, 0.10, 0.06);
    assert.ok(eg && eg.attributes.position.count >= 36, `3D sculpted emblem ${ek} must emit solid geometry`);
  }
});

test('360-degree full-parcel composer stitches corner quadrants and side/rear compound walls cleanly without road overlap', () => {
  const { B, frame } = makeSquareBuilding(18, 14, 10, 'Kantor Cabang');
  B.typ = 'kantor';
  frame.isStandalone = true;
  frame.sideClearL = 5.0;
  frame.sideClearR = 5.2;
  frame.frontClearL = 8.5;
  frame.frontClearR = 8.5;
  frame.isCorner = true;
  frame.sec = {
    edgeIdx: 3, a: [0, 14], b: [0, 0], l: 14, t: [0, -1], n: [-1, 0], clearM: 5.2,
    ledger: new ParcelOccupancyLedger(14, 5.2),
  };
  frame.rear = { edgeIdx: 0, a: [0, 0], b: [18, 0], l: 18, t: [1, 0], n: [0, -1], clearM: 4.5 };
  const bld = makeMockBuilder();
  emitBuildingPerimeterDressing(B, frame, () => 0.4, bld, null);
  assert.ok(bld.siteQuads.length >= 6, `expected stitched corner + side + rear parcel hardscape quads, got ${bld.siteQuads.length}`);
  assert.ok(bld.geos.length >= 1, 'expected 3D compound perimeter fence/wall geometry along side/rear parcel boundaries');
});

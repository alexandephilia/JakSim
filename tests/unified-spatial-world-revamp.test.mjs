import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createWorldSimRegistry } from '../src/world/arch/world-sim-registry.js';
import {
  createBarrierCompoundGraph,
  VERIFIED_FENCED_COMPOUNDS,
} from '../src/sim/spatial/barrier-compound-graph.js';
import { createVehiclePortalRegistry } from '../src/sim/vehicle-portals.js';
import { PKL_ROWS } from '../src/world/streetscape/pkl-rows.js';

function makeMockEdge(i, id, cls, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const L = Math.hypot(dx, dz) || 1;
  const tx = dx / L, tz = dz / L;
  const pl = {
    L,
    p: [[ax, az], [bx, bz]],
    c: [0, L],
    at: (s) => {
      const u = Math.max(0, Math.min(L, s));
      return [ax + tx * u, az + tz * u, tx, tz];
    },
    atInto: (s, out) => {
      const u = Math.max(0, Math.min(L, s));
      out[0] = ax + tx * u; out[1] = az + tz * u; out[2] = tx; out[3] = tz;
    },
  };
  return {
    i,
    r: { id, c: cls, o: 1, w: cls === 'service' ? 4.0 : 10.0 },
    pl,
    lanes: [pl],
    out: [],
    midX: (ax + bx) * 0.5,
    midZ: (az + bz) * 0.5,
    yA: 0.24,
    yB: 0.24,
    yat: () => 0.24,
    atSlab: false,
    bus: false,
    isToll: false,
    isTinyAlley: false,
    _cut: false,
  };
}

test('Gambir fenced compound blocks arterial front-entrance vehicle portals and honors late solidObstacles', () => {
  assert.ok(VERIFIED_FENCED_COMPOUNDS.length >= 1, 'VERIFIED_FENCED_COMPOUNDS must include Stasiun Gambir');
  const worldSimRegistry = createWorldSimRegistry();
  const ctx = { DX: { bar: { d: [] } }, worldSimRegistry };
  const barrierGraph = createBarrierCompoundGraph(ctx);

  // Arterial Jl. Medan Merdeka Timur outside Gambir east frontage + internal compound driveway w557219812
  const arterialEast = makeMockEdge(0, 'w29713020', 'primary', 392, -820, 392, -720);
  const internalDrive = makeMockEdge(1, 'w557219812', 'service', 370, -820, 370, -720);
  const outsideStreet = makeMockEdge(2, 'w_outside_1', 'tertiary', 120, -400, 220, -400);
  outsideStreet.out = [arterialEast]; // connected street (not dead-end)
  barrierGraph.bindEdges([arterialEast, internalDrive, outsideStreet]);

  // 1) Gambir front-entrance portal shooting from arterial into fenced Gambir compound MUST be blocked!
  assert.equal(barrierGraph.isInsideFencedCompound(378, -775), true);
  assert.equal(
    barrierGraph.isPortalBlocked({ edge: arterialEast, curbX: 392, curbZ: -775, throatX: 378, throatZ: -775 }),
    true,
    'Arterial vehicle portal punching through Gambir front entrance/bollards must be blocked'
  );
  // Crossing waterfall wall must also be blocked even on any edge
  assert.equal(
    barrierGraph.segmentCrossesBarrier(392, -760, 376, -760, 0.25),
    true,
    'Crossing Gambir east waterfall wall must be blocked'
  );

  // 2) Internal Gambir service driveway clear of barriers MUST be allowed!
  assert.equal(
    barrierGraph.isPortalBlocked({ edge: internalDrive, curbX: 370, curbZ: -775, throatX: 364, throatZ: -775 }),
    false,
    'Internal Gambir service driveway portal clear of fences must remain legal'
  );

  // 3) VehiclePortalRegistry live-blocks portals when Stage-1 landmark emits a late solid obstacle!
  const vp = createVehiclePortalRegistry();
  vp.build({
    edges: [outsideStreet],
    buildings: [{
      id: 'b_test_1',
      t: 'commercial',
      h: 14,
      p: [[160, -412], [176, -412], [176, -404], [160, -404]],
    }],
    barrierGraph,
  });
  assert.ok(vp.portals.length >= 1, 'Clear outside street building should register a portal');
  const before = vp.findEnterPortalAhead(outsideStreet.i, 0, 'car', 0, 120);
  assert.ok(before, 'Portal should be selectable before fence is placed');

  // Now simulate Stage-1 landmark building a perimeter fence across that exact curb->throat path!
  worldSimRegistry.emitSolidObstacle({
    id: 'stage1_late_fence',
    owner: 'test-landmark',
    kind: 'fence',
    x0: 155, x1: 185, z0: -403.5, z1: -402.5, y0: 0, y1: 1.8,
  });
  const after = vp.findEnterPortalAhead(outsideStreet.i, 0, 'car', 0, 120);
  assert.equal(after, null, 'Late Stage-1 solidObstacle fence must immediately block stale vehicle portal');
});

test('Single-Emitter WorldSimRegistry wiring covers Gambir, MRT portals, JPO stairs, QSR/Minimarket, and NavField Pass 5B', () => {
  const gambirSrc = fs.readFileSync('src/world/landmarks/gambir-public-realm.js', 'utf8');
  const mrtSrc = fs.readFileSync('src/world/streetscape/mrt-portals.js', 'utf8');
  const sfSrc = fs.readFileSync('src/world/streetscape/street-furniture.js', 'utf8');
  const navSrc = fs.readFileSync('src/sim/nav-world-tiles.js', 'utf8');
  const commSrc = fs.readFileSync('src/world/buildings/commercial-kits.js', 'utf8');
  const qsrSrc = fs.readFileSync('src/world/buildings/jakarta-retail-kits.js', 'utf8');

  assert.match(gambirSrc, /emitSolidObstacle/, 'gambir-public-realm must emit solid obstacles');
  assert.match(gambirSrc, /emitPortal/, 'gambir-public-realm must emit pedestrian portals');
  assert.match(gambirSrc, /emitWalkSurface/, 'gambir-public-realm must emit walkable plaza surface');

  assert.match(mrtSrc, /emitPortal/, 'mrt-portals must emit underground portals');
  assert.match(mrtSrc, /emitStairLink/, 'mrt-portals must emit descending underground stair links');
  assert.match(mrtSrc, /emitSolidObstacle/, 'mrt-portals must emit side parapet solid obstacles');

  assert.match(sfSrc, /jpoSimReg\.emitStairLink/, 'street-furniture must mirror JPO stairs into WorldSimRegistry');
  assert.match(sfSrc, /pklSimReg\.emitSolidObstacle/, 'street-furniture must register PKL cooking stalls as solid obstacles');

  assert.match(navSrc, /reg\.stairLinks/, 'nav-world-tiles Pass 5B must stamp WorldSimRegistry stairLinks');
  assert.match(navSrc, /reg\.portals/, 'nav-world-tiles Pass 5B must stamp WorldSimRegistry portal threshold pads');

  assert.match(commSrc, /emitPortal/, 'commercial-kits must emit minimarket entrance portals');
  assert.match(commSrc, /wheel_stop/, 'commercial-kits must emit 1-Set forecourt parking wheel stops');

  assert.match(qsrSrc, /emitPortal/, 'jakarta-retail-kits must emit QSR entrance portals');
  assert.match(qsrSrc, /qsr_wheel_stop/, 'jakarta-retail-kits must emit 1-Set QSR forecourt wheel stops');
});

test('PKL culinary rows cover verified Jakarta Pusat night-food corridors cleanly', () => {
  assert.ok(PKL_ROWS.length >= 7, `Expected >= 7 verified PKL rows, got ${PKL_ROWS.length}`);
  const ids = new Set(PKL_ROWS.map(r => r.id));
  for (const req of ['kk30_pi_west', 'sabang_north', 'sabang_mid', 'pecenongan_south', 'pecenongan_north', 'benhil_main']) {
    assert.ok(ids.has(req), `Missing expected PKL culinary row: ${req}`);
  }
  for (const row of PKL_ROWS) {
    assert.match(row.road, /^w\d+$/, `Invalid OSM road ID in PKL_ROWS: ${row.road}`);
    assert.ok(row.pitch >= 3.5 && row.pitch <= 8.0, `Unexpected PKL pitch on ${row.id}: ${row.pitch}`);
  }
});

test('Unified Miniature-Realism PBR grounding, A&W QSR matcher & residential micro-sliver reduction are locked', () => {
  const matSrc = fs.readFileSync('src/world/buildings/building-mat.js', 'utf8');
  const osmSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  const albSrc = fs.readFileSync('src/world/buildings/building-albedo.js', 'utf8');

  assert.match(matSrc, /_plinthAO/, 'building-mat must include basal plinth contact grounding AO');
  assert.match(matSrc, /mix\(0\.72,\s*0\.96,\s*pbrR\)/, 'building-mat must enforce matte plaster roughness floor');
  assert.match(albSrc, /UNIFIED MINIATURE-REALISM JAKARTA PALETTE v4/, 'building-albedo must carry calibrated miniature-realism palette');
  assert.match(osmSrc, /a\\s\*&\\s\*w/, 'osm-buildings RETAIL_CHAIN_RE must match A&W outlets');
  assert.match(osmSrc, /rA < 18 && rH <= 6\.0/, 'osm-buildings must purge anonymous unnamed < 18 m2 micro-shed slivers');
  assert.match(osmSrc, /upper_menteng_villa/, 'osm-buildings must classify 4-tier residential parcels');
  assert.match(osmSrc, /middle_upper_tropis/, 'osm-buildings must include middle_upper_tropis residential tier');
  assert.match(osmSrc, /middle_klaster/, 'osm-buildings must include middle_klaster residential tier');
  assert.match(osmSrc, /lower_kampung/, 'osm-buildings must include lower_kampung residential tier');
});

test('Soft-Miniature Optics: Multi-Bounce GTAO, Soft Shadows, Asymmetric Near/Far Bokeh, Edge-Only Lateral CA & Midday Bloom Guard', () => {
  const pipeSrc = fs.readFileSync('src/post/pipeline.js', 'utf8');
  const swSrc = fs.readFileSync('src/loop/shadows-wind-aq.js', 'utf8');
  const renSrc = fs.readFileSync('src/engine/renderer.js', 'utf8');
  const skySrc = fs.readFileSync('src/atmosphere/sky-weather.js', 'utf8');
  const pbrSrc = fs.readFileSync('src/core/pbr-styles.js', 'utf8');
  const matSrc = fs.readFileSync('src/world/buildings/building-mat.js', 'utf8');

  // 1) Multi-Bounce Colored GTAO + stronger wider AO
  assert.match(pipeSrc, /Jimenez Multi-Bounce Colored GTAO/, 'sscsPass must apply multi-bounce colored GTAO');
  assert.match(swSrc, /Math\.min\(0\.78,/, 'GTAO blendIntensity cap must be elevated to 0.78 for miniature grounding');
  assert.match(swSrc, /clamp\(viewH\(zNow\) \* 0\.017, 3\.4, 7\.2\)/, 'GTAO radius must span 3.4..7.2 m');

  // 2) Soft miniature shadow penumbra
  assert.match(swSrc, /1\.75, 2\.65\)/, 'sun.shadow.radius must soften penumbra to 1.75..2.65');
  assert.match(renSrc, /clamp\(baseRad \* penK, 1\.18, 4\.10\) \* 0\.86/, 'PCSS penumbra must avoid harsh 0.62 crush');

  // 3) Asymmetric physical near (large) vs far (small) circular bokeh + subtle edge-only lateral CA
  assert.match(pipeSrc, /float fgRad = fgCoc \* uMaxPx \* 1\.48;/, 'Near foreground bokeh lights must produce larger circular discs');
  assert.match(pipeSrc, /float bgRad = bgCoc \* uMaxPx \* 0\.78;/, 'Distant background bokeh lights must produce smaller circular discs');
  assert.match(pipeSrc, /SUBTLE EDGE-ONLY LATERAL CHROMATIC ABERRATION/, 'GRADE must include subtle edge-only lateral CA');
  assert.match(pipeSrc, /smoothstep\(0\.06, 0\.44, r2\)/, 'Lateral CA must remain 0.0 inside clean screen center');

  // 4) Midday roof bloom restraint + soft non-crispy PBR + precision parapet coping
  assert.match(skySrc, /lerp\(1\.54, 1\.12, warmGrade\)/, 'Midday bloom threshold must stay >= 1.54 to prevent white-roof bloom spill');
  assert.match(pbrSrc, /cavCvx:\s*\.006/, 'Default PBR style must suppress harsh digital edge sharpening');
  assert.match(matSrc, /_copingLip/, 'building-mat must render precision parapet coping trim');
  assert.match(matSrc, /_macroTone/, 'building-mat must apply broad low-frequency macro-tonal weathering');
});

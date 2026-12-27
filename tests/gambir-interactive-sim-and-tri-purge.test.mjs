/**
 * Regression suite locking:
 *  - Gambir interactive citizen physics (prop-drop, trap-escape, bench seating & repulsion)
 *  - Reusable architectural roof kits & random rooftop clutter purge
 *  - Universal single-emitter building portals & semantic-catalog ingestion
 *  - Hard file-size budgets & zero Math.random() determinism
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  PROP_NONE,
  PROP_COFFEE,
  PROP_SUITCASE,
  PROP_SLING,
  SURF_SIDEWALK,
  SURF_SOLID,
  ST_SEATED,
} from '../src/sim/pedestrian/contracts/states.js';
import {
  MAX_DROPPED_PROPS,
  createDroppedPropPool,
  shouldDropPropInDisaster,
  dropCitizenProp,
  restoreCitizenProp,
  stepDroppedProps,
  clearDroppedProps,
  pickLocalOpenWalkDir,
  stepBenchRepulsion,
} from '../src/sim/pedestrian/locomotion/prop-drop-and-escape.js';
import { createActivityRunner } from '../src/sim/pedestrian/activities/activity-runner.js';
import { createSemanticCatalog } from '../src/sim/pedestrian/cognition/semantic-catalog.js';
import {
  REUSABLE_ROOF_KITS,
  ROOF_KIT_VARIANTS,
  selectReusableRoofKit,
  selectReusableRoofVariant,
  emitReusableRooftopKit,
} from '../src/world/buildings/reusable-roof-kits.js';
import {
  INDONESIAN_FENCE_KITS,
  selectIndonesianFenceKit,
  emitIndonesianHouseFence,
  emitIndonesianCarportCanopy,
} from '../src/world/buildings/indonesian-fence-kits.js';
import {
  PUBLIC_FACILITIES_LIST,
  PUBLIC_FACILITIES_META,
  getVerifiedPublicFacility,
  seedVerifiedServiceStations,
  findNearestServiceStation,
} from '../src/data/public-facilities-registry.js';
import { emitHouseParcel } from '../src/world/buildings/parcel-composer.js';
import { emitCivicEntranceAndCompound } from '../src/world/buildings/jakarta-civic-kits.js';
import { CIVIC_KIND, COMPOUND_ROLE } from '../src/world/buildings/civic-taxonomy.js';
import { fromParcelEdge } from '../src/world/arch/tectonic-kernel.js';
import { ParcelOccupancyLedger } from '../src/world/arch/parcel-ledger.js';
import { registerTrafficIncidentHandlers } from '../src/sim/events/traffic-incidents.js';
import { beginStickyEscape, stepStickyEscape } from '../src/sim/pedestrian/locomotion/prop-drop-and-escape.js';
import { stripJsComments } from '../scripts/lib/engine-invariants.mjs';

test('1. Disaster prop-drop drops handhelds, keeps strapped bags unless ballistic, settles on ground, and restores on reset', () => {
  const pool = createDroppedPropPool();
  assert.equal(pool.cap, MAX_DROPPED_PROPS);
  assert.ok(pool.cap <= 256);

  const haz = { overpressure: 0.25, fireHeat: 0.1, thermalFlux: 0.1, mmi: 5.0, sourceX: 0, sourceZ: 0 };
  const hCoffee = { id: 1, seed: 42, propType: PROP_COFFEE, propR: 0.9, propG: 0.6, propB: 0.2, x: 10, y: 0.24, z: 0, yaw: 0 };
  const hSling = { id: 2, seed: 43, propType: PROP_SLING, propR: 0.3, propG: 0.3, propB: 0.3, x: 10, y: 0.24, z: 0, yaw: 0 };

  assert.equal(shouldDropPropInDisaster(hCoffee, haz, 'none', true), true);
  assert.equal(shouldDropPropInDisaster(hSling, haz, 'none', true), false, 'strapped sling stays on torso during mild tremor');
  assert.equal(shouldDropPropInDisaster(hSling, haz, 'ballistic', true), true, 'ballistic blast releases strapped bag');

  const stats = { propsDropped: 0 };
  assert.equal(dropCitizenProp(hCoffee, haz, pool, stats), true);
  assert.equal(hCoffee.propType, PROP_NONE);
  assert.equal(stats.propsDropped, 1);
  assert.equal(pool.activeCount, 1);

  const nav = { sample: (_x, _z, _y, out) => { out.surf = SURF_SIDEWALK; out.y = 0.24; } };
  for (let i = 0; i < 80; i++) stepDroppedProps(pool, nav, 0.05);
  assert.equal(pool.items[0].settled, true, 'dropped prop settles onto ground');
  assert.ok(Math.abs(pool.items[0].y - 0.30) < 0.02);

  clearDroppedProps(pool);
  assert.equal(pool.activeCount, 0);
  restoreCitizenProp(hCoffee);
  assert.equal(hCoffee.propType, PROP_COFFEE, 'city reset restores dropped prop');

  // Verify suitcase also drops
  const hSuit = { id: 3, seed: 44, propType: PROP_SUITCASE, x: 5, y: 0.24, z: 5, yaw: 0 };
  assert.equal(shouldDropPropInDisaster(hSuit, haz, 'burning', true), true);
});

test('2. Radial 12-dir trap-escape steers cleanly out of U-shaped solid pocket without clipping', () => {
  const nav = {
    sample: (x, z, _y, out) => {
      const solid = (x >= 329.5 && x <= 331.0 && z >= -774 && z <= -762)
        || (x >= 329.5 && x <= 334.5 && z >= -774 && z <= -772)
        || (x >= 333.0 && x <= 334.5 && z >= -774 && z <= -762);
      out.walkable = !solid; out.surf = solid ? SURF_SOLID : SURF_SIDEWALK;
      out.isRoad = false; out.isBusway = false; out.clearanceM = solid ? 0 : 1.8; out.y = 0.24;
    },
  };
  const h = { id: 7, x: 332, y: 0.24, z: -770.5 };
  const out = { x: 0, z: 0 }, stats = { trapEscapes: 0 };
  assert.equal(pickLocalOpenWalkDir(h, nav, 0, -1, out, stats), true);
  assert.ok(out.z > 0.2, `must escape southward out of north-closed U-pocket, got dz=${out.z.toFixed(3)}`);
  assert.equal(stats.trapEscapes, 1);
});

test('3. Bench seating forbids appX/appZ fallback, sets sit=1.0, pushes walkers clear, and Gambir registers 10 alcove seats', () => {
  const navBadSeat = {
    isInCertifiedRegion: () => true,
    sample: (x, _z, _y, out) => { out.walkable = x > 50; out.isBusway = false; out.isRoad = false; out.surf = x > 50 ? SURF_SIDEWALK : SURF_SOLID; out.y = 0.24; },
  };
  const runnerBad = createActivityRunner({
    navWorld: navBadSeat, stats: { seatsUsed: 0 }, rng: () => 0.5,
  });
  const badSeat = { x: 10, z: 10, appX: 60, appZ: 10, yaw: 0, occ: 9 };
  const hBad = { id: 9, seatRef: badSeat, st: 'walk_surface', sit: 0, prevSit: 0 };
  assert.equal(runnerBad.beginSeatedRest(hBad), false, 'solid bench seat must NOT fall back to appX/appZ standing');
  assert.equal(badSeat.occ, -1);

  const navGood = {
    isInCertifiedRegion: () => true,
    sample: (_x, _z, _y, out) => { out.walkable = true; out.isBusway = false; out.isRoad = false; out.surf = SURF_SIDEWALK; out.y = 0.28; },
  };
  const runnerGood = createActivityRunner({ navWorld: navGood, stats: { seatsUsed: 0 }, rng: () => 0.5 });
  const goodSeat = { x: 10, z: 10, appX: 11, appZ: 10, yaw: 1.57, occ: 10 };
  const hGood = { id: 10, seatRef: goodSeat, st: 'walk_surface', sit: 0, prevSit: 0 };
  assert.equal(runnerGood.beginSeatedRest(hGood), true);
  assert.equal(hGood.st, ST_SEATED);
  assert.equal(hGood.sit, 1.0);
  assert.equal(hGood.prevSit, 1.0);

  const force = { x: 0, z: 0 };
  assert.equal(stepBenchRepulsion({ x: 10.2, z: 10, seatRef: null }, [goodSeat], force), true);
  assert.ok(force.x > 0.5, 'non-seated walker must be pushed away from bench');
  assert.equal(stepBenchRepulsion({ x: 10.2, z: 10, seatRef: goodSeat }, [goodSeat], force), false, 'owner seat must not repel itself');

  const gSrc = fs.readFileSync('src/world/landmarks/gambir-public-realm.js', 'utf8');
  assert.match(gSrc, /wa\.seats\.push\(/, 'gambir-public-realm.js must register real alcove seats into WORLD_ANCHORS.seats');
});

test('4. Reusable roof kits cover 6 typologies, emit cleanly without clutter, and replace random roof roll', () => {
  assert.equal(REUSABLE_ROOF_KITS.length, 6);
  assert.equal(selectReusableRoofKit('kantor', 30, 500), 'office_mep_screened');
  assert.equal(selectReusableRoofKit('mall', 18, 800), 'mall_skylight_chiller');
  assert.equal(selectReusableRoofKit('apartemen', 40, 600), 'apartment_podium_terrace');
  assert.equal(selectReusableRoofKit('hotel', 24, 320), 'hotel_lounge_terrace');
  assert.equal(selectReusableRoofKit('institusi', 16, 400), 'civic_clean_parapet');
  assert.equal(selectReusableRoofKit('ruko', 12, 140), 'ruko_clean_utility');

  const emitted = [];
  const kit = emitReusableRooftopKit({
    typ: 'kantor', H: 28, area: 420,
    mBox: { cx: 10, cz: 20, pw: 8, pd: 5, ang: 0 },
    add: (...a) => emitted.push(a),
    DARK: [0.2, 0.2, 0.2], TANK: [[0.8, 0.4, 0.1]], hs: () => 0.3,
  });
  assert.equal(kit, 'office_mep_screened');
  assert.ok(emitted.length >= 4 && emitted.length <= 6);

  const peSrc = fs.readFileSync('src/world/buildings/place-emitter.js', 'utf8');
  assert.match(peSrc, /emitReusableRooftopKit/);
  assert.doesNotMatch(peSrc, /roofKind\s*=\s*hs\(181\)/);
  assert.doesNotMatch(peSrc, /add\('cloth',/);
  assert.doesNotMatch(peSrc, /add\('pot',/);
});

test('5. Universal single-emitter portals are emitted across typologies and ingested by semantic-catalog', () => {
  for (const fp of [
    'src/world/buildings/place-emitter.js',
    'src/world/buildings/jakarta-apartment-kits.js',
    'src/world/buildings/jakarta-civic-kits.js',
  ]) {
    const src = fs.readFileSync(fp, 'utf8');
    assert.match(src, /worldSimRegistry[\s\S]{0,80}emitPortal/, `${fp} must emit worldSimRegistry portals`);
  }

  const navWorld = {
    isInCertifiedRegion: () => true,
    findNearestWalkable: (x, z, _r, _c, out) => { out.found = true; out.x = x; out.z = z; out.y = 0.24; return out; },
  };
  const ctx = {
    WORLD_ANCHORS: { parkedVehicles: [] },
    worldSimRegistry: {
      portals: [
        { id: 'bld_w1', owner: 'w1', kind: 'office_lobby', x: 320, z: -760, outX: 322, outZ: -760 },
        { id: 'apt_w2', owner: 'w2', kind: 'apartment_lobby', x: 340, z: -760, outX: 342, outZ: -760 },
        { id: 'dup_w1', owner: 'w1', kind: 'office_lobby', x: 320, z: -760, outX: 322, outZ: -760 },
      ],
    },
  };
  const cat = createSemanticCatalog(ctx, navWorld, { items: [] });
  assert.equal(cat.venues.length, 2, 'semantic-catalog must ingest unique registry portals and dedupe owner IDs');
});

test('6. Hard file-size caps & zero Math.random() determinism on all new/modified modules', () => {
  const files = [
    'src/sim/pedestrian/index.js',
    'src/sim/pedestrian/locomotion/disaster-physics.js',
    'src/sim/pedestrian/locomotion/prop-drop-and-escape.js',
    'src/sim/pedestrian/activities/activity-runner.js',
    'src/sim/pedestrian/rendering/presenter.js',
    'src/sim/pedestrian/diagnostics/runtime-audit.js',
    'src/sim/pedestrian/cognition/semantic-catalog.js',
    'src/world/buildings/reusable-roof-kits.js',
    'scripts/e2e/gambir-qc.mjs',
  ];
  for (const fp of files) {
    const src = fs.readFileSync(fp, 'utf8');
    assert.doesNotMatch(stripJsComments(src), /\bMath\.random\s*\(/, `Math.random() forbidden in ${fp}`);
  }
  assert.ok(fs.readFileSync('src/sim/pedestrian/index.js', 'utf8').split('\n').length <= 460);
  assert.ok(fs.readFileSync('src/sim/pedestrian/locomotion/disaster-physics.js', 'utf8').split('\n').length <= 280);
  assert.ok(fs.readFileSync('src/sim/pedestrian/rendering/presenter.js', 'utf8').split('\n').length <= 460);
});

test('7. Sticky escape cooldown stops ping-pong spin loops, Gambir median beds emit solid obstacles, and 20 roof variants + 7 fence kits + road wear are wired', () => {
  const nav = { sample: (_x, _z, _y, o) => { o.walkable = true; o.surf = SURF_SIDEWALK; o.isRoad = false; o.isBusway = false; o.clearanceM = 2.0; o.y = 0.24; } };
  const h = { id: 5, x: 10, y: 0.24, z: 10, yaw: 0 };
  const out = { x: 0, z: 0 }, stats = { trapEscapes: 0 };
  assert.equal(beginStickyEscape(h, nav, 0, -1, out, stats, 10.0, true), true);
  assert.ok(h._escHoldT >= 1.5, 'must hold escape heading for >= 1.5s');
  assert.equal(stats.trapEscapes, 1);
  // Rapid repeat within 4.5s cooldown must NOT inflate trapEscapes!
  assert.equal(beginStickyEscape(h, nav, 0, -1, out, stats, 11.0, true), true);
  assert.equal(stats.trapEscapes, 1, '4.5s cooldown must prevent esc spin inflation');
  let commits = 0;
  const committer = { commitStep: () => { commits++; return true; } };
  assert.equal(stepStickyEscape(h, committer, nav, 0.5, 1.0, false), true);
  assert.equal(commits, 1);

  // Gambir median planters emit solid obstacles
  const gambirSrc = fs.readFileSync('src/world/landmarks/gambir-public-realm.js', 'utf8');
  assert.match(gambirSrc, /gambir_median_bed/);
  assert.match(gambirSrc, /gambir_tri_island/);

  // 20 contextual rooftop variants & 4-set Pasar roof
  const totalVariants = Object.values(ROOF_KIT_VARIANTS).reduce((s, a) => s + a.length, 0);
  assert.ok(totalVariants >= 18, `expected >= 18 contextual roof variants, got ${totalVariants}`);
  const v0 = selectReusableRoofVariant('kantor', 28, 400, () => 0.1).variant;
  const v1 = selectReusableRoofVariant('kantor', 28, 400, () => 0.8).variant;
  assert.notEqual(v0, v1, 'contextual roof selector must vary across office seeds');
  const civicSrc = fs.readFileSync('src/world/buildings/jakarta-civic-kits.js', 'utf8');
  assert.match(civicSrc, /4 Contextual Jakarta Market Roof Sets/);

  // 7 Indonesian residential fence kits + 3 carport types + solid fence obstacle registration
  assert.equal(INDONESIAN_FENCE_KITS.length, 7);
  const f1 = selectIndonesianFenceKit({ arch: 'japandi', hs: () => 0.1 });
  const f2 = selectIndonesianFenceKit({ arch: 'industrial', hs: () => 0.1 });
  const f3 = selectIndonesianFenceKit({ isVilla: true, arch: 'neoklasik', hs: () => 0.1 });
  assert.equal(new Set([f1, f2, f3]).size, 3);
  const obs = [];
  const emitted = [];
  emitIndonesianHouseFence({
    at: (...a) => emitted.push(a),
    P: (u, o) => [u, o],
    fgO: 2.2, mh: 0, l: 8, wWall: 4.5, wMid: 2.25,
    isVilla: false, isOpenCluster: false, arch: 'kontemp', resTier: 'middle_class',
    hs: () => 0.2, PLINTH_EMBED_Y: -0.15,
    colors: { WHITE: [1,1,1], DARK: [0.2,0.2,0.2], TRAV: [0.8,0.8,0.7], CONC_D: [0.5,0.5,0.5], OAT: [0.85,0.8,0.7], STONE_D: [0.3,0.3,0.3], CEDAR: [0.5,0.3,0.2], TEAK: [0.4,0.25,0.15] },
    ctx: { worldSimRegistry: { emitSolidObstacle: o => obs.push(o) } },
    buildingId: 'w_test_house',
  });
  assert.ok(emitted.length >= 4 && obs.length === 1);
  assert.ok(emitIndonesianCarportCanopy({
    at: () => {}, cm: 5, mh: 0, cy: 3.1, carW: 3.2, cd: 3.4, arch: 'kontemp', hs: () => 0.1,
    colors: { WHITE: [1,1,1], DARK: [0.2,0.2,0.2], TRAV: [0.8,0.8,0.7], TEAK: [0.4,0.25,0.15], STONE_D: [0.3,0.3,0.3], MIN_GRY: [0.6,0.6,0.6] },
    PLINTH_EMBED_Y: -0.15,
  }));

  // Road tire-track wear & orphan shack global purge wired
  const groundSrc = fs.readFileSync('src/world/ground.js', 'utf8');
  assert.match(groundSrc, /wheelWear/);
  assert.match(groundSrc, /curbGrime/);
  const osmSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  assert.match(osmSrc, /rA < 75 && rH <= 7\.0/);
  assert.match(osmSrc, /isOv && rA < 65 && rH <= 7\.0/);
  assert.match(osmSrc, /rA < 55 && rH <= 7\.0/);
  assert.match(osmSrc, /rA < 45 && rH <= 7\.0 && \(isOv \|\| !hasParty\)/);
});

test('8. Multi-source Jakarta public facilities registry fuses Damkar/Polsek/Puskesmas/Klinik cleanly with zero spam', () => {
  assert.ok(PUBLIC_FACILITIES_LIST.length >= 450, `expected >= 450 verified facilities, got ${PUBLIC_FACILITIES_LIST.length}`);
  assert.ok((PUBLIC_FACILITIES_META.counts?.damkar || 0) >= 8, 'expected >= 8 real Damkar stations');
  assert.ok((PUBLIC_FACILITIES_META.counts?.polisi || 0) >= 45, 'expected >= 45 real Polisi stations');
  assert.ok((PUBLIC_FACILITIES_META.counts?.puskesmas || 0) >= 30, 'expected >= 30 real Puskesmas');
  assert.ok((PUBLIC_FACILITIES_META.counts?.klinik_apotek || 0) >= 50, 'expected >= 50 real Klinik/Apotek');
  assert.ok((PUBLIC_FACILITIES_META.counts?.rumah_sakit || 0) >= 250, 'expected >= 250 real RS');
  for (const f of PUBLIC_FACILITIES_LIST) {
    assert.doesNotMatch(f.name, /(ggurrr|aborsi|mediterania garden)/i, `false positive slipped into registry: ${f.id} ${f.name}`);
  }
  assert.equal(getVerifiedPublicFacility('w155105677')?.kind, 'damkar');
  const ctx = { WORLD_ANCHORS: {} };
  const seeded = seedVerifiedServiceStations(ctx);
  assert.equal(seeded, PUBLIC_FACILITIES_LIST.length);
  const nearDamkar = findNearestServiceStation(ctx, -1440, 1820, ['damkar'], 500);
  assert.ok(nearDamkar && nearDamkar.station.id === 'w155105677', 'nearest Damkar lookup must find Kebon Melati post');
  const nearPol = findNearestServiceStation(ctx, -1018, 265, ['polisi'], 500);
  assert.ok(nearPol && nearPol.station.kind === 'polisi', 'nearest Polisi lookup must find Kampung Bali Polsek');
});

test('9. Zero Bare-Grass Polosan floor emits grounded conblock pads on interior/tight residential lots', () => {
  const quads = [];
  const prims = [];
  const bld = {
    addSiteQuad: (...args) => quads.push(args),
    addPrim: (...args) => prims.push(args),
  };
  const frame = {
    l: 6.0,
    mh: 0,
    ang: 0,
    frontClearM: 0.38,
    trustedStreetFront: false,
    vehicleAccess: false,
    frontAccess: 0,
    partyWallL: false,
    partyWallR: false,
    P: (u, o) => [u, o],
    maxOAt: (_u, cap) => cap,
  };
  emitHouseParcel(frame, {
    isKampung: true,
    resTier: 'kampung_gang',
    hs: () => 0.3,
    DARK: [0.2, 0.2, 0.2],
    WHITE: [0.9, 0.9, 0.9],
    isInteriorLot: true,
  }, bld);
  assert.ok(quads.length >= 1, 'interior/tight lot must emit grounded lot pad instead of bare grass');
  assert.equal(frame._hadParcelPad, true);
});

test('10. Upgraded 1-set Damkar/Polsek/Klinik kits bypass SECONDARY_WING demotion & power live speed_rollover dispatch', () => {
  const mkMock = (id, civicKind, name, l, clr, role = COMPOUND_ROLE.SOLO) => {
    const emittedGeo = [];
    const quads = [];
    const prims = [];
    const portals = [];
    const ctx = {
      WORLD_ANCHORS: {},
      worldSimRegistry: { emitPortal: p => portals.push(p), emitWalkSurface: () => {} },
    };
    const bld = {
      addSiteQuad: (...a) => quads.push(a),
      addPrim: (...a) => prims.push(a),
    };
    const sink = { emit: (bucket, geo, anchor, opts) => emittedGeo.push({ bucket, geo, anchor, opts }) };
    const ef = fromParcelEdge({ a: [0, 0], b: [l, 0], tx: 1, tz: 0, nx: 0, nz: 1, l }, 0);
    const frame = {
      l, mh: 0, ang: 0, frontClearM: clr, compoundRole: role,
      P: (u, o) => [u, o], maxOAt: (_u, cap) => cap,
      a: [0, 0], b: [l, 0], t: [1, 0], n: [0, 1],
    };
    const B = { r: { id, n: name, h: 7.5, _verifiedCivic: { civicKind, name, source: 'osm', provenance: 'verified' } } };
    const ledger = new ParcelOccupancyLedger(l, clr);
    const ok = emitCivicEntranceAndCompound({ B, civicKind, effectiveName: name, frame, efFront: ef, ledger, sink, bld, ctx, hs: () => 0.4 });
    return { ok, emittedGeo, quads, prims, portals, ctx };
  };

  // A) Tight-setback Damkar (clr=4.0m) renders bay header + fire truck + registers damkar serviceStation
  const damkar = mkMock('w155105677', CIVIC_KIND.DAMKAR, 'Pos Pemadam Kebakaran Kebon Melati', 10.0, 4.0);
  assert.equal(damkar.ok, true);
  assert.ok(damkar.emittedGeo.length >= 4, 'Damkar must emit header, beacons, 3D lettering, and fire truck');
  assert.equal(damkar.ctx.WORLD_ANCHORS.serviceStations?.length, 1);
  assert.equal(damkar.ctx.WORLD_ANCHORS.serviceStations[0].kind, 'damkar');

  // B) Named POLSEK Menteng tagged SECONDARY_WING must NOT be suppressed
  const polsek = mkMock('w483581794', CIVIC_KIND.POLISI, 'POLSEK Menteng', 9.0, 4.2, COMPOUND_ROLE.SECONDARY_WING);
  assert.equal(polsek.ok, true);
  assert.ok(polsek.emittedGeo.length >= 5, 'Named Polsek with SECONDARY_WING must render full canopy, beacon, flagpole & patwal');
  assert.equal(polsek.ctx.WORLD_ANCHORS.serviceStations?.[0]?.kind, 'polisi');

  // C) Tight-setback Klinik (clr=1.1m) still emits wall-mounted medical cross & header
  const klinik = mkMock('w_klinik_tight', CIVIC_KIND.KLINIK_APOTEK, 'Klinik Pratama Gambir', 6.5, 1.1);
  assert.equal(klinik.ok, true);
  assert.ok(klinik.emittedGeo.length >= 2, 'Tight-setback Klinik must emit wall header + 3D medical cross');

  // D) Live speed_rollover dispatches from nearest real Jakarta service station
  const handlers = new Map();
  registerTrafficIncidentHandlers({ registerEventHandler: h => handlers.set(h.id, h) });
  const rollover = handlers.get('speed_rollover');
  const ctx = { WORLD_ANCHORS: {}, ENV: { anyRain: 0.7 }, VEH: [] };
  seedVerifiedServiceStations(ctx);
  const fakeVeh = {
    uid: 42, _vehIdx: 0, v: 9.5, s: 10,
    lane: 0,
    e: { lanes: [{ L: 80, atInto(s,out) { out[0]=-1020+s; out[1]=270; out[2]=1; out[3]=0; } }] },
  };
  const ev = { id: 99, x: 0, z: 0, data: {} };
  const started = rollover.start(ev, { ctx, rng: () => 0.3, params: { veh: fakeVeh } });
  assert.equal(started, true);
  assert.deepEqual([ev.x, ev.z], [-1010,270]);
  assert.equal(ev.data.responderDispatched, true);
  assert.ok(ev.data.responderStationId, 'speed_rollover must dispatch from a real serviceStations ID');
  assert.notEqual(ev.data.responderOrigin, 'nearest_portal');
  assert.ok(Array.isArray(ev.data.responderOriginXZ) && ev.data.responderOriginXZ.length === 2);

  // E) Hard file-size cap & determinism check on newly touched modules
  assert.ok(fs.readFileSync('src/sim/traffic.js', 'utf8').split('\n').length <= 8250, 'src/sim/traffic.js must stay <= 8250 lines');
  for (const fp of ['src/data/public-facilities-registry.js', 'scripts/fetch-jakarta-public-facilities.mjs', 'src/sim/events/traffic-incidents.js']) {
    assert.doesNotMatch(stripJsComments(fs.readFileSync(fp, 'utf8')), /\bMath\.random\s*\(/, `Math.random() forbidden in ${fp}`);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  REALWORLD_ATLAS_COLS,
  REALWORLD_ATLAS_ROWS,
  REALWORLD_ATLAS_MAX_SLOTS,
  EXTRA_BRAND_DEFS,
  BRAND_ATLAS_LOGO_MAP,
  MULTI_TENANT_HUBS,
  resolveRealWorldCivic,
  resolveMultiTenantHub,
  AGENT_EDIT_MAP,
} from '../src/world/arch/realworld-registry.js';
import {
  BRAND_COLS,
  BRAND_ROWS,
  JKT_BRANDS,
  pickRukoBrand,
  pickCommercialBrand,
} from '../src/world/buildings/jakarta-retail-kits.js';
import { CIVIC_KIND } from '../src/world/buildings/civic-taxonomy.js';
import { formatCivicChannelLabel } from '../src/world/buildings/jakarta-civic-kits.js';
import {
  createNetworkInterconnectIndex,
  solveRoadCrossSection,
} from '../src/world/arch/network-interconnect.js';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('Real-World Brand & Civic Atlas fits power-of-two 16x16 grid with unique slot IDs', () => {
  assert.equal(BRAND_COLS, REALWORLD_ATLAS_COLS);
  assert.equal(BRAND_ROWS, REALWORLD_ATLAS_ROWS);
  assert.equal(BRAND_COLS * BRAND_ROWS, REALWORLD_ATLAS_MAX_SLOTS);
  assert.equal(REALWORLD_ATLAS_MAX_SLOTS, 256);

  const seen = new Set();
  for (const b of JKT_BRANDS) {
    assert.ok(Number.isInteger(b.id) && b.id >= 0 && b.id < REALWORLD_ATLAS_MAX_SLOTS, `Invalid slot ID: ${b.id}`);
    assert.ok(!seen.has(b.id), `Duplicate JKT_BRANDS slot ID: ${b.id}`);
    seen.add(b.id);
  }
  assert.ok(JKT_BRANDS.length >= 64 + EXTRA_BRAND_DEFS.length);
});

test('Every logoId in BRAND_ATLAS_LOGO_MAP and resolveRealWorldCivic exists as a valid PNG in public/logos/', () => {
  const checked = new Set();
  for (const [slotStr, spec] of Object.entries(BRAND_ATLAS_LOGO_MAP)) {
    const slot = Number(slotStr);
    assert.ok(slot >= 0 && slot < REALWORLD_ATLAS_MAX_SLOTS, `Logo slot out of bounds: ${slot}`);
    if (!spec.logoId) {
      /* A brand with no official PNG on disk is drawn as 3D channel letters, never as a faked logo image. */
      assert.ok(spec.signRenderMode === '3d_channel_letters' && spec.text3D, `Missing logoId for slot ${slot}`);
      continue;
    }
    assert.ok(typeof spec.logoId === 'string', `Missing logoId for slot ${slot}`);
    if (checked.has(spec.logoId)) continue;
    checked.add(spec.logoId);

    const filePath = `public/logos/${spec.logoId}.png`;
    assert.ok(fs.existsSync(filePath), `Missing official PNG on disk: ${filePath}`);
    const buf = fs.readFileSync(filePath);
    assert.ok(buf.length >= 200, `PNG file suspiciously tiny (${buf.length} bytes): ${filePath}`);
    assert.ok(buf.subarray(0, 8).equals(PNG_MAGIC), `Invalid PNG signature: ${filePath}`);
  }
  assert.ok(checked.size >= 60, `Expected >= 60 distinct verified official PNGs in atlas, got ${checked.size}`);
});

test('Real-world brands resolve cleanly from Overture/OSM names without leaking civic/cinema slots into random ruko', () => {
  const mcd = pickCommercialBrand("McDonald's Sarinah", 0.99, 14, 8, 320, 0, 'commercial');
  assert.equal(mcd?.kit, 'mcdonalds');
  assert.equal(BRAND_ATLAS_LOGO_MAP[mcd.id]?.logoId, 'mcdonalds');

  const sbx = pickCommercialBrand('Starbucks Coffee Menteng', 0.99, 12, 7, 220, 0, 'commercial');
  assert.equal(sbx?.kit, 'starbucks');
  assert.equal(BRAND_ATLAS_LOGO_MAP[sbx.id]?.logoId, 'starbucks');

  const hokben = pickCommercialBrand('HokBen Sabang', 0.99, 11, 7, 200, 0, 'commercial');
  assert.equal(hokben?.kit, 'hokben');
  assert.equal(BRAND_ATLAS_LOGO_MAP[hokben.id]?.logoId, 'hokben');

  const bsi = pickCommercialBrand('Bank Syariah Indonesia KC Thamrin', 0.99, 12, 9, 280, 0, 'bank');
  assert.equal(bsi?.kit, 'bank_branch');
  assert.equal(BRAND_ATLAS_LOGO_MAP[bsi.id]?.logoId, 'bsi');

  const xxiOnRuko = pickRukoBrand('Cinema XXI', 0.1, 'mixed');
  assert.notEqual(xxiOnRuko?.kit, 'cinema_marquee');
});

test('Multi-tenant mall hubs resolve authentic cinemas (XXI/CGV/Cinepolis) and anchor tenant lists', () => {
  const gi = resolveMultiTenantHub('Grand Indonesia Shopping Town');
  assert.equal(gi?.id, 'grand_indonesia');
  assert.equal(BRAND_ATLAS_LOGO_MAP[gi.cinema]?.logoId, 'cgv');
  assert.ok(gi.tenants.includes(71), 'Grand Indonesia should include Uniqlo flagship');

  const ps = resolveMultiTenantHub('Plaza Senayan');
  assert.equal(ps?.id, 'plaza_senayan');
  assert.equal(BRAND_ATLAS_LOGO_MAP[ps.cinema]?.logoId, 'xxi');
  assert.ok(ps.tenants.includes(40), 'Plaza Senayan should include Starbucks');

  const fx = resolveMultiTenantHub('fX Sudirman');
  assert.equal(fx?.id, 'fx_sudirman');
  assert.ok(fx.tenants.length >= 5);

  /* An unlisted mall gets no invented cinema; a large unnamed block is not a mall at all. */
  const generic = resolveMultiTenantHub('Mall Kota Baru', { isLargeMallHint: true, district: 'cbd_core', hash01: 0.2 });
  assert.ok(generic && generic.cinema === null && generic.tenants.length >= 6);
  assert.equal(resolveMultiTenantHub('', { isLargeMallHint: true, district: 'cbd_core', hash01: 0.2 }), null);

  for (const h of MULTI_TENANT_HUBS) {
    assert.ok(h.tenants.length >= 4, `Hub ${h.id} must have >=4 anchor tenants`);
    for (const tid of h.tenants) {
      assert.ok(JKT_BRANDS[tid], `Hub ${h.id} references invalid brand slot ${tid}`);
    }
    if (h.cinema != null) {
      assert.ok(BRAND_ATLAS_LOGO_MAP[h.cinema], `Hub ${h.id} cinema slot ${h.cinema} must have official logo`);
    }
  }
});

test('Civic & institutional resolver binds schools, hospitals, police, and ministries to official crests', () => {
  const rscm = resolveRealWorldCivic('RSUPN Dr. Cipto Mangunkusumo', CIVIC_KIND.RUMAH_SAKIT);
  assert.equal(rscm?.logoId, 'rscm');

  const carolus = resolveRealWorldCivic('Rumah Sakit Sint Carolus', CIVIC_KIND.RUMAH_SAKIT);
  assert.equal(carolus?.logoId, 'rs-carolus');

  const polda = resolveRealWorldCivic('Polda Metro Jaya', CIVIC_KIND.POLISI);
  assert.equal(polda?.logoId, 'polda-metro');

  const polsek = resolveRealWorldCivic('Polsek Metro Menteng', CIVIC_KIND.POLISI);
  assert.equal(polsek?.logoId, 'polri');

  const school = resolveRealWorldCivic('SD Negeri Menteng 01', CIVIC_KIND.SEKOLAH);
  assert.equal(school?.logoId, 'tut-wuri-handayani');
  assert.equal(formatCivicChannelLabel(CIVIC_KIND.SEKOLAH, 'SD Negeri Menteng 01'), 'SDN MENTENG 01');

  const kemkeu = resolveRealWorldCivic('Kementerian Keuangan RI', CIVIC_KIND.KEMENTERIAN);
  assert.equal(kemkeu?.logoId, 'kemenkeu');

  const lurah = resolveRealWorldCivic('Kantor Kelurahan Gondangdia', CIVIC_KIND.KELURAHAN);
  assert.equal(lurah?.logoId, 'dki-jakarta');

  assert.ok(AGENT_EDIT_MAP.addOfficialLogo && AGENT_EDIT_MAP.addMallOrTenants && AGENT_EDIT_MAP.addReusableProp);
});

test('Context-dependent 3D signage modes separate sculpted 3D emblems & 3D channel letters from lightboxes', () => {
  assert.equal(BRAND_ATLAS_LOGO_MAP[8]?.signRenderMode, '3d_sculpted_emblem');
  assert.equal(BRAND_ATLAS_LOGO_MAP[8]?.emblem3D, 'archM3d');
  assert.equal(BRAND_ATLAS_LOGO_MAP[40]?.signRenderMode, '3d_sculpted_emblem');
  assert.equal(BRAND_ATLAS_LOGO_MAP[40]?.emblem3D, 'sirenDisc');
  assert.equal(BRAND_ATLAS_LOGO_MAP[64]?.signRenderMode, '3d_channel_letters');
  assert.equal(BRAND_ATLAS_LOGO_MAP[64]?.text3D, 'CINEMA XXI');
  assert.equal(BRAND_ATLAS_LOGO_MAP[0]?.signRenderMode, 'official_lightbox');
  assert.equal(BRAND_ATLAS_LOGO_MAP[2]?.signRenderMode, 'official_lightbox');
});

test('Cross-region network interconnectivity generalizes to arbitrary expanded map bboxes without hardcoded coords', () => {
  // Synthetic expanded outer-Jakarta region far outside core JakPus slab (x=15000..16000, z=20000..21000)
  const roads = [
    { id: 'r1', c: 'motorway', w: 18, y: 9, n: 'Jalan Tol JORR Outer', pts: [[14800, 20500], [16200, 20500]] },
    { id: 'r2', c: 'primary', w: 12, y: 0, n: 'Jalan Raya Bekasi Timur', pts: [[15500, 19800], [15500, 21200]] },
    { id: 'r3', c: 'busway', w: 7, y: 0, n: 'Koridor TransJakarta', pts: [[15510, 19800], [15510, 21200]] },
  ];
  const rails = [
    { id: 'l1', y: 8, n: 'LRT Jabodebek Lin Bekasi', pts: [[14800, 20540], [16200, 20540]] },
  ];
  const stations = [
    { id: 's1', name: 'Stasiun LRT Bekasi Barat', cx: 15520, cz: 20540 },
  ];

  const net = createNetworkInterconnectIndex(roads, rails, stations);
  const toll = net.queryTollCorridor(15500, 20505, 90);
  assert.equal(toll?.name, 'Jalan Tol JORR Outer');
  assert.equal(toll?.isElevated, true);
  assert.equal(toll?.isUnderViaduct, true);

  const rail = net.queryRailCorridor(15500, 20541, 140);
  assert.equal(rail?.railKind, 'lrt');
  assert.equal(rail?.isElevated, true);
  assert.equal(rail?.isUnderRailViaduct, true);

  const st = net.queryNearestStation(15500, 20500, 450);
  assert.equal(st?.isTodZone, true);

  const cs = solveRoadCrossSection({ cls: 'primary', widthM: 12, roadClass: 4, isTollAdjacent: true, hasBuswayNearby: true }, { privateSetbackM: 5.2 });
  assert.equal(cs.roadHierarchy, 'primary_arterial');
  assert.equal(cs.hasSidewalk, true);
  assert.equal(cs.medianRole, 'toll_separator');
  assert.equal(cs.hasBusway, true);

  const ic = net.summarizeZoneInterconnectivity({ x0: 15000, z0: 20000, x1: 16000, z1: 21000 });
  assert.equal(ic.tollways[0]?.name, 'Jalan Tol JORR Outer');
  assert.deepEqual(ic.tollways[0]?.connects, ['E', 'W']);
  assert.equal(ic.arterialCorridors[0]?.name, 'Jalan Raya Bekasi Timur');
  assert.deepEqual(ic.arterialCorridors[0]?.connects, ['N', 'S']);
  assert.equal(ic.railCorridors[0]?.kind, 'lrt');
  assert.deepEqual(ic.railCorridors[0]?.connects, ['E', 'W']);
  assert.equal(ic.hasBuswayCorridor, true);
  assert.ok(ic.stations.includes('Stasiun LRT Bekasi Barat'));
});


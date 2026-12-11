import test from 'node:test';
import assert from 'node:assert/strict';
import { JKT_BRANDS, pickRukoBrand, pickCommercialBrand, emitStandaloneQSR } from '../src/world/buildings/jakarta-retail-kits.js';
import { resolveMultiTenantHub, BRAND_ATLAS_LOGO_MAP } from '../src/world/arch/realworld-registry.js';

const OWN = new Set(['mcdonalds', 'kfc', 'starbucks', 'hokben', 'burger_king', 'mie_gacoan', 'kopi_nako', 'richeese', 'solaria_cafe', 'dominos',
  'mall_fnb', 'qsr_chain', 'mall_flagship', 'cinema_marquee', 'podium_tenant', 'civic_crest', 'spbu_brand', 'pylon_face']);
const DISTRICTS = [null, 'menteng_elite', 'kebayoran_senopati', 'cbd_core', 'general_urban', 'pasar_baru_heritage', 'patra_kuningan'];
const metas = () => DISTRICTS.flatMap(d => [null, { district: d, roadClass: 4, isCommercialStreet: true }, { district: d, roadClass: 3 },
  { region: 'kyai_tapa', subzone: 'grogol' }, { region: 'sudirman_gatsu', subzone: 'cbd' }].map(m => m && d ? { ...m, district: d } : m));

test('JKT_BRANDS is indexed by id, so JKT_BRANDS[id] is that brand', () => {
  JKT_BRANDS.forEach((b, i) => assert.equal(b.id, i));
});

test('an unnamed building never wears a chain that trades from its own building or a mall', () => {
  for (const m of metas()) for (let i = 0; i < 400; i++) {
    const h = (i + 0.5) / 400;
    for (const zone of ['cbd', 'hub', 'mixed', 'kampung']) {
      const b = pickRukoBrand('', h, zone, m);
      assert.ok(!b || !OWN.has(b.kit), `ruko got ${b?.kit} (h ${h}, ${JSON.stringify(m)})`);
    }
    for (const t of ['', 'commercial', 'retail', 'restaurant']) {
      const b = pickCommercialBrand('', h, 12, 8, 400, 0, t, m);
      assert.ok(!b || !OWN.has(b.kit), `standalone got ${b?.kit} (h ${h}, t ${t})`);
    }
  }
});

test('a named chain building resolves to its own brand and a kit that builds it', () => {
  const names = { 'Pizza Hut Delivery': 68, 'PHD - Pizza Hut Delivery': 68, 'Subway': 67, 'J.CO Donuts & Coffee': 69, 'Marugame Udon': 70, 'Wingstop': 115,
    'A&W Restaurant': 116, 'Texas Chicken': 117, 'CFC | California Fried Chicken': 118, 'Yoshinoya': 119, "Dunkin'": 120,
    "McDonald's": 8, 'KFC': 9, 'Starbucks': 40, 'HokBen Sabang': 49, 'Burger King Cideng': 50, "Domino's Pizza": 32 };
  for (const [n, id] of Object.entries(names)) {
    const b = pickCommercialBrand(n, 0.5, 12, 8, 400, 0, 'commercial', null);
    assert.equal(b?.id, id, `${n} resolved to ${b?.id}`);
    if (b.kit === 'mall_fnb' || b.kit === 'qsr_chain') assert.ok(BRAND_ATLAS_LOGO_MAP[id]?.text3D, `${n} has no 3D letters`);
  }
});

test('the chain kit builds a shopfront for every chain brand, in front of the wall line', () => {
  for (const b of JKT_BRANDS.filter(x => x.kit === 'mall_fnb' || x.kit === 'qsr_chain')) {
    const parts = [], signs = [];
    const P = (u, o) => [u, o];
    const at = (unit, u, o, y, sx, sy, sz) => parts.push({ unit, o, sz });
    const ok = emitStandaloneQSR({ at, add: () => {}, P, ang: 0, l: 12, mh: 0, y0: 0, y1: 8, H: 8, brand: b, rClrR: 4, DARK: [0.1, 0.1, 0.1], WHITE: [1, 1, 1], BRAND_SIGNS: signs });
    assert.equal(ok, true, `${b.kit} ${b.id} not built`);
    assert.ok(parts.some(p => p.unit === 'winShop') && signs.length === 1, `${b.id} lacks a shopfront or a sign`);
    for (const p of parts) assert.ok(p.o >= 0, `${b.id} ${p.unit} sits behind the facade line`);
  }
});

test('only a listed mall gets a cinema; an unlisted plaza gets street trades, a big unnamed block gets nothing', () => {
  assert.equal(resolveMultiTenantHub('', { isLargeMallHint: true, hash01: 0.1 }), null);
  const u = resolveMultiTenantHub('Plaza Sentral Sawah Besar', { hash01: 0.1 });
  assert.equal(u.cinema, null);
  for (const id of u.tenants) assert.ok(!OWN.has(JKT_BRANDS[id].kit), `unlisted plaza got ${JKT_BRANDS[id].kit}`);
  assert.equal(resolveMultiTenantHub('Gajah Mada Plaza').cinema, 64);
});

test('a building named after a chain is that outlet, never ruko bays; minimarkets and unnamed blocks stay ruko', async () => {
  const { namedChainOutlet } = await import('../src/world/buildings/jakarta-retail-kits.js');
  for (const n of ['Yoshinoya', 'Pizza Hut', 'Subway', 'KFC', "McDonald's", 'Starbucks', 'CFC Indonesia', 'A&W Ambassador', 'Dunkin Donuts', 'Wingstop'])
    assert.ok(namedChainOutlet(n), `${n} not treated as an outlet`);
  for (const n of ['', 'Indomaret', 'Alfamart', 'Toko Sinar Jaya', 'Warteg Bahari']) assert.equal(namedChainOutlet(n), null, n);
});

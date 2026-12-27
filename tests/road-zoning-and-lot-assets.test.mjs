import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

import { buildRoadZoningGrid, LOT_ASSET_SPECS } from '../src/world/zoning/road-zoning-grid.js';
import { buildLotAssetCatalog } from '../src/world/assets/house-ruko-catalog.js';
import { mountZonedLotAssets } from '../src/world/zoning/zoning-lot-renderer.js';
import { createNavWorldTiles, SURF_PLAZA, SURF_SOLID } from '../src/sim/nav-world-tiles.js';
import { shouldPreserveRealBuilding } from '../src/world/buildings/zone-block-fabric.js';
import { fuelSites, forecourt, stationBrands } from '../src/world/zoning/fuel-sites.js';
import { initMath } from '../src/core/math.js';

function distPtSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function ninePointsOfRing(ring, cx, cz) {
  const pts = [[cx, cz]];
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) & 3];
    pts.push([a[0], a[1]], [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5]);
  }
  return pts;
}

test('determinism & single-vehicle-system invariant: zero Math.random() and ZERO fake baked cars/motos in catalog', () => {
  const files = [
    'src/world/zoning/road-zoning-grid.js',
    'src/world/assets/house-ruko-catalog.js',
    'src/world/zoning/zoning-lot-renderer.js',
  ];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    assert.equal(/\bMath\.random\s*\(/.test(src), false, `${f} must not call Math.random()`);
  }
  const catSrc = fs.readFileSync('src/world/assets/house-ruko-catalog.js', 'utf8');
  assert.equal(/\bparkedCar\s*\(/.test(catSrc), false, 'BANNED: fake static parkedCar() geometry inside building catalog — must use real JakSim parkVehicle!');
  assert.equal(/\bparkedMoto\s*\(/.test(catSrc), false, 'BANNED: fake static parkedMoto() geometry inside building catalog — must use real JakSim parkVehicle!');
  assert.equal(/\bbuildMinimarketParcel\s*\(/.test(catSrc), false, 'BANNED: shared copy-paste minimarket template — Indomaret/Alfamart/FamilyMart/Lawson must be distinct standalone architectures!');
  const rendSrc = fs.readFileSync('src/world/zoning/zoning-lot-renderer.js', 'utf8');
  assert.ok(rendSrc.includes('parkVehicle('), 'zoning-lot-renderer must emit real JakSim vehicles via parkVehicle()');
});

test('catalog: architectural lots compile with standalone brands, regional typologies & real parkingBays', () => {
  const catalog = buildLotAssetCatalog();
  const specIds = Object.keys(LOT_ASSET_SPECS);
  assert.equal(catalog.size, specIds.length, 'catalog size must match LOT_ASSET_SPECS');
  assert.equal(catalog.size, 114);
  let assetsWithRealBays = 0;

  for (const [id, entry] of catalog) {
    assert.ok(entry.wallGeo, `${id}: wallGeo required`);
    const pos = entry.wallGeo.attributes.position;
    const nor = entry.wallGeo.attributes.normal;
    const col = entry.wallGeo.attributes.color;
    const fade = entry.wallGeo.attributes.aModFade;
    const role = entry.wallGeo.attributes.aMatRole;
    assert.ok(pos && pos.count >= 60, `${id}: wallGeo must have meaningful architectural geometry`);
    assert.equal(nor.count, pos.count, `${id}: normal count mismatch`);
    assert.equal(col.count, pos.count, `${id}: color count mismatch`);
    assert.equal(fade.count, pos.count, `${id}: aModFade count mismatch`);
    assert.equal(role.count, pos.count, `${id}: aMatRole count mismatch`);

    for (let i = 0; i < pos.array.length; i++) {
      assert.ok(Number.isFinite(pos.array[i]), `${id}: NaN/Inf in position`);
      assert.ok(Number.isFinite(nor.array[i]), `${id}: NaN/Inf in normal`);
      assert.ok(Number.isFinite(col.array[i]), `${id}: NaN/Inf in color`);
    }
    for (let i = 0; i < fade.array.length; i++) {
      assert.equal(fade.array[i], 0, `${id}: aModFade must be 0 (no zoom fade culling)`);
    }
    // Grounded plinth embed invariant (-0.18 m)
    assert.ok(entry.wallGeo.boundingBox.min.y <= -0.17, `${id}: plinth must embed <= -0.17 m`);
    assert.ok(entry.wallGeo.boundingBox.max.y > 0.5, `${id}: non-flat height required`);

    if (entry.spec.zone !== 'Park') {
      assert.ok(entry.glassGeo && entry.glassGeo.attributes.position.count >= 36, `${id}: building must have 3D window glazing`);
    }
    if (entry.spec.pitched) {
      assert.ok(entry.tileRoofGeo || entry.slateRoofGeo, `${id}: pitched asset must emit pitched roof geometry`);
    }
    if (Array.isArray(entry.parkingBays) && entry.parkingBays.length > 0) assetsWithRealBays++;
    if (entry.spec.corner) {
      // Corner assets must place glass on BOTH +Z and +X facades!
      const gn = entry.glassGeo.attributes.normal.array;
      let hasPosZ = false, hasPosX = false;
      for (let i = 0; i < gn.length; i += 3) {
        if (gn[i + 2] > 0.8) hasPosZ = true;
        if (gn[i] > 0.8) hasPosX = true;
      }
      assert.ok(hasPosZ && hasPosX, `${id}: corner asset must have active glazing on BOTH +Z and +X streets`);
    }
  }
  assert.ok(assetsWithRealBays >= 30, `expected >= 30 lot assets emitting real JakSim parkingBays, got ${assetsWithRealBays}`);

  // Landmark-grade flagship brand plaza invariant: EVERY flagship minimarket/cafe/bank/apotek must have >= 3 real car stalls,
  // >= 4 real moto stalls (NEVER "cuma satu mobil"!), AND 3 framed architectural sign faces (1 facade lightbox + 2 double-sided roadside pylon faces!)
  for (const flagshipId of [
    'toko_watsons', 'apotek_kimia_farma',
    'minimarket_indomaret', 'minimarket_indomaret_2lt', 'minimarket_alfamart', 'minimarket_alfamidi',
    'minimarket_familymart', 'minimarket_lawson', 'cafe_kopi_tropis', 'apotek_klinik_2lt', 'bank_kcp_3lt',
  ]) {
    const e = catalog.get(flagshipId);
    const carBays = (e.parkingBays || []).filter(b => b.kind === 'car');
    const motoBays = (e.parkingBays || []).filter(b => b.kind === 'moto');
    assert.ok(carBays.length >= 3, `${flagshipId}: must emit >= 3 real JakSim car stalls, got ${carBays.length}`);
    assert.ok(motoBays.length >= 4, `${flagshipId}: must emit >= 4 real JakSim moto stalls, got ${motoBays.length}`);
    assert.equal((e.signs || []).length, 3, `${flagshipId}: must emit 3 framed sign faces (1 facade lightbox + 2 double-sided roadside pylon faces), got ${(e.signs || []).length}`);
  }
});

test('parking envelopes stay on site and clear the plaza approach, totem and other vehicles', () => {
  for (const [id, asset] of buildLotAssetCatalog()) {
    const bounds = [];
    for (const sign of asset.signs) assert.ok(Math.abs(sign.w / sign.h - 2) < 0.002, id);
    for (const {x,z,kind,yawOff} of asset.parkingBays) {
      const [l,w] = kind === 'car' ? [2.64,1.11] : [1,0.37];
      const [dx,dz] = yawOff === 0 ? [l,w] : [w,l];
      assert.ok(Math.abs(x)+dx <= asset.spec.w/2 && Math.abs(z)+dz <= asset.spec.d/2, `${id} off site`);
      for (const b of bounds) assert.ok(Math.abs(x-b.x) >= dx+b.dx || Math.abs(z-b.z) >= dz+b.dz, `${id} overlapping bays`);
      bounds.push({x,z,dx,dz});
      if (asset.plaza) {
        assert.ok(Math.abs(x)-dx >= 0.8 && z-dz > asset.plaza.zTerEdge, `${id} blocked approach`);
        assert.ok(Math.abs(x-asset.plaza.pylonX) > dx+0.58 || Math.abs(z-asset.plaza.pylonZ) > dz+1.13, `${id} pylon`);
      }
    }
  }
});

test('strip shops, mixed podiums and infill keep equipment inside the parcel and reserve the aisle',()=>{
  const catalog=buildLotAssetCatalog([{assetId:'bank_kcp_3lt',brandSlot:21},{assetId:'cafe_kopi_tropis',brandSlot:10}]);
  for(const [id,e] of catalog){
    const {w,d,h,retail,infill,brandSlots}=e.spec;
    if(brandSlots){
      assert.ok(e.signs.length && e.wallGeo.attributes.aMatRole.array.includes(3),id);
    }
    if(!retail && !infill)continue;
    let tris=0;
    for(const g of [e.wallGeo,e.glassGeo,e.tileRoofGeo,e.slateRoofGeo].filter(Boolean)){
      const {min,max}=g.boundingBox;
      assert.ok(Math.max(-min.x,max.x)<=w/2+.001 && Math.max(-min.z,max.z)<=d/2+.001 && max.y<=h+.001,id);
      tris+=g.attributes.position.count/3;
    }
    assert.ok(tris<=(retail?.profile==='apartments'?2900:retail?1900:700),id);
    if(!retail)continue;
    assert.ok(e.wallGeo.attributes.aMatRole.array.includes(4),id);
    assert.ok(e.parkingBays.length>=2 && e.signs.length===1,id);
    for(const bay of e.parkingBays){
      assert.equal(bay.kind,'moto');
      assert.ok(Math.abs(bay.x)-.5>.8 && Math.abs(bay.x)+.5<w/2 && bay.z+1.05<d/2,id);
    }
  }
  for(const [id,slot] of [['bank_kcp_3lt',21],['cafe_kopi_tropis',10]])
    assert.notDeepEqual(catalog.get(id).wallGeo.attributes.position.array,catalog.get(`${id}@${slot}`).wallGeo.attributes.position.array);
});

test('mixed podium uses a shared approach and separate retail and residential portals',()=>{
  const lot={id:'mixed',assetId:'apt_familymart',brandSlot:12,zone:'C-ruko',residentialFloors:4,
    lotW:12,lotD:13,cx:100,cz:200,yaw:.91,doorX:102,doorZ:201,outX:106,outZ:205,ring:[]};
  const ctx={_zonedLots:[lot],WORLD_ANCHORS:{parkedVehicles:[]},state:{},scene:{add(){}},
    archMats:{conc:{},win:{},brand:{}},tileM:{},roofLM:{}};
  mountZonedLotAssets(ctx);
  const doors=ctx.worldSimRegistry.portals.filter(p=>p.owner===lot.id);
  assert.deepEqual(doors.map(p=>p.kind),['retail','door']);
  assert.ok(Math.abs(Math.hypot(doors[0].x-doors[1].x,doors[0].z-doors[1].z)-.8)<.001);
  assert.equal(ctx.worldSimRegistry.parkingBays.filter(p=>p.owner===lot.id).length,8);
});

test('mounted storefronts retain vacant bays and a walkable axis through rotated lots', () => {
  const lots = [0, Math.PI/2, 0.63, -1.26].map((yaw,i) => ({
    id: `shop_${i}`, assetId: 'minimarket_indomaret', brandSlot: 1, zone: 'C-ruko',
    lotW: 18, lotD: 15.5, cx: 800 + i*36, cz: 2000, yaw, ring: [],
    doorX: 800 + i*36 + Math.sin(yaw)*7.65, doorZ: 2000 + Math.cos(yaw)*7.65,
  }));
  const ctx = { _zonedLots: lots, WORLD_ANCHORS: { parkedVehicles: [] }, state: {},
    scene: { add() {} }, archMats: { conc: {}, win: {}, brand: {} }, tileM: {}, roofLM: {} };
  const stats = mountZonedLotAssets(ctx);
  const nav = createNavWorldTiles(ctx);
  assert.equal(stats.mountedBrandSigns, 12);
  assert.ok(stats.vacantPlazaBays > 0);
  assert.equal(stats.mountedRealParkedVehicles + stats.vacantPlazaBays, 36);
  for (const lot of lots) {
    const bays = ctx.worldSimRegistry.parkingBays.filter(b => b.owner === lot.id);
    assert.equal(bays.length, 9);
    assert.ok(bays.filter(b => b.occupied && b.kind === 'car').length >= 2);
    assert.equal(ctx.worldSimRegistry.portals.find(p => p.owner === lot.id).widthM, 1.6);
    for (const b of bays) assert.equal(nav.sampleSurf(b.x,b.z), SURF_SOLID);
    for (let z = 0.5; z < 7.5; z += 0.25)
      assert.equal(nav.sampleSurf(lot.cx + z*Math.sin(lot.yaw), lot.cz + z*Math.cos(lot.yaw)), SURF_PLAZA, `${lot.id} at ${z}`);
  }
});

test('compact frontages fit the lot and keep a clear pedestrian approach at every depth', () => {
  const lots = [];
  for (const [assetId,{spec}] of buildLotAssetCatalog()) {
    if (!spec.front) continue;
    for (const rearDepth of [0,3,6]) {
      const lotD = spec.d + rearDepth, thresholdZ = lotD/2-spec.front;
      const cx = 800 + lots.length*24, cz = 2000, yaw = lots.length*0.41;
      lots.push({id:`front_${lots.length}`,assetId,zone:spec.zone,brandSlot:-1,
        lotW:spec.w,lotD,rearDepth,thresholdZ,cx,cz,yaw,ring:[],
        doorX:cx+Math.sin(yaw)*(thresholdZ+0.74),doorZ:cz+Math.cos(yaw)*(thresholdZ+0.74)});
    }
  }
  assert.equal(lots.length,27);
  const catalog = buildLotAssetCatalog(lots);
  const ctx = {_zonedLots:lots,WORLD_ANCHORS:{parkedVehicles:[]},state:{},
    scene:{add(){}},archMats:{conc:{},win:{},brand:{}},tileM:{},roofLM:{}};
  mountZonedLotAssets(ctx);
  const nav = createNavWorldTiles(ctx);
  for (const lot of lots) {
    const id = lot.assetId + (lot.rearDepth ? `:${lot.rearDepth}` : '');
    const asset = catalog.get(id);
    let tris = 0;
    for (const g of [asset.wallGeo,asset.glassGeo,asset.tileRoofGeo,asset.slateRoofGeo].filter(Boolean)) {
      const {min,max} = g.boundingBox;
      assert.ok(Math.max(-min.x,max.x)<=lot.lotW/2+0.001 && Math.max(-min.z,max.z)<=lot.lotD/2+0.001,id);
      assert.ok(min.y>=-0.181 && max.y<=asset.spec.h+0.001,id);
      tris += g.attributes.position.count/3;
    }
    assert.ok(tris<1000,id);
    const portal = ctx.worldSimRegistry.portals.find(p=>p.owner===lot.id);
    assert.equal(portal.widthM,1.6,id);
    assert.equal(nav.sampleSurf(portal.x,portal.z),SURF_PLAZA,id);
    for (const bay of asset.parkingBays) assert.ok(Math.abs(bay.x)>=1.3,id);
  }
});

test('zoning grid: synthetic crossroad emits Corner Lots, zero carriageway overlap, and 100% determinism', () => {
  const Qd = 1.0;
  // Crossroad at (0, 0): 4 arms meeting at a real intersection
  const roads = [
    { id: 'r_e', c: 'residential', w: 6, p: [0, 0, 80, 0] },
    { id: 'r_w', c: 'residential', w: 6, p: [0, 0, -80, 0] },
    { id: 'r_s', c: 'residential', w: 6, p: [0, 0, 0, 80] },
    { id: 'r_n', c: 'residential', w: 6, p: [0, 0, 0, -80] },
  ];
  const purgedEvidence = [];
  for (let x = -64; x <= 64; x += 12) {
    for (let z = -64; z <= 64; z += 12) {
      if (Math.abs(x) < 6 || Math.abs(z) < 6) continue;
      purgedEvidence.push({ cx: x, cz: z, h: 6.5, typ: 'rumah', resTier: 'middle_class', zone: 'mixed' });
    }
  }
  const REC = { r: roads, b: [], lu: [], w: [], rail: [] };
  const run1 = buildRoadZoningGrid({ keptBuildings: [], purgedEvidence, REC, Qd, slab: [-120, -120, 120, 120] });
  const run2 = buildRoadZoningGrid({ keptBuildings: [], purgedEvidence, REC, Qd, slab: [-120, -120, 120, 120] });

  assert.deepEqual(run1.lots, run2.lots, 'zoning output must be 100% deterministic');
  assert.ok(run1.lots.length >= 20, `expected >= 20 road-aligned lots, got ${run1.lots.length}`);
  assert.ok(run1.stats.corners >= 4, `expected 4 corner lots around 4-way crossroad, got ${run1.stats.corners}`);

  // Strict 0% road carriageway overlap check across all 9 points of every emitted lot
  for (const lot of run1.lots) {
    const pts = ninePointsOfRing(lot.ring, lot.cx, lot.cz);
    for (const [px, pz] of pts) {
      for (const rd of roads) {
        const d = distPtSeg(px, pz, rd.p[0], rd.p[1], rd.p[2], rd.p[3]);
        assert.ok(d >= rd.w * 0.5 + 0.35, `lot ${lot.id} (${lot.assetId}) overlaps road ${rd.id}: dist=${d.toFixed(2)}m`);
      }
    }
  }
});

test('zoning grid: real compiled Jakarta atlas produces thousands of zero-overlap road-aligned lots', () => {
  const gz = fs.readFileSync('public/compiled/world.json.gz');
  const rows = JSON.parse(zlib.gunzipSync(gz).toString('utf8'));
  const REC = { b: [], r: [], w: [], l: [], a: [] };
  let meta = null;
  let HIREC = null;
  for (const row of rows) {
    if (row.k === 'meta') meta = row;
    else if (row.k === 'hi') HIREC = row;
    else if (REC[row.k]) REC[row.k].push(row);
  }
  const Qd = meta?.q || 0.5;

  const keptBuildings = [];
  const purgedEvidence = [];
  for (const r of (REC.b || [])) {
    if (!r.r || !r.r[0] || r.r[0].length < 6) continue;
    const flat = r.r[0];
    const ring = [];
    let sx = 0, sz = 0, a2 = 0;
    for (let i = 0; i + 1 < flat.length; i += 2) ring.push([flat[i] * Qd, flat[i + 1] * Qd]);
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      sx += p[0]; sz += p[1];
      a2 += p[0] * q[1] - q[0] * p[1];
    }
    const A = Math.abs(a2) * 0.5;
    const cx = sx / ring.length, cz = sz / ring.length;
    if (shouldPreserveRealBuilding(r, A)) {
      keptBuildings.push({ ...r, _rings: [ring], _A: A, _c: [cx, cz] });
    } else if (A >= 10) {
      purgedEvidence.push({ cx, cz, h: r.h || 6, t: r.t || '', n: r.n || '', typ: r.t || '', resTier: '', zone: r.zone || '' });
    }
  }

  const [lon,lat,kx,kz]=meta.o;
  const pts2 = flat => Array.from({length:flat.length/2},(_,i)=>[flat[i*2]*Qd,flat[i*2+1]*Qd]);
  const ctx={REC,state:{HIREC},pts2,toXZ:(x,y)=>[(x-lon)*kx,(lat-y)*kz],
    ROADS:REC.r.filter(r=>r.p).map(r=>({r,pl:{p:pts2(r.p)}}))};
  initMath(ctx);
  ctx.fuelSites=fuelSites(ctx);
  assert.equal(ctx.fuelSites.size,stationBrands.size+1);
  const res = buildRoadZoningGrid({
    keptBuildings,
    purgedEvidence,
    REC,
    Qd,
    ctx,
    slab: meta?.slab || [-4450, -1985, 1185, 7150],
  });

  assert.equal(res.stats.reservedStations,ctx.fuelSites.size);
  const main=res.lots.filter(l=>l.roadClass>=3);
  const frontage=lots=>Math.round(lots.reduce((n,l)=>n+l.lotW,0));
  console.log('atlas frontages',{total:res.lots.length,metres:frontage(res.lots),main:main.length,
    mainMetres:frontage(main),shops:main.filter(l=>l.zone.startsWith('C-')).length,
    brands:res.stats.brandedLots,streets:new Set(res.lots.map(l=>l.roadName).filter(Boolean)).size});
  assert.ok(res.stats.rear.lots>0);
  for (const [id,site] of ctx.fuelSites) {
    const {apronL,apronV,apronW}=forecourt(site);
    const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
    const x=site.cx-apronV*s,z=site.cz+apronV*c;
    for (const lot of res.lots) {
      if (Math.abs(lot.cx-x)>60 || Math.abs(lot.cz-z)>60) continue;
      const a=Math.cos(lot.yaw), b=Math.sin(lot.yaw);
      const clear=[[c,s],[-s,c],[a,-b],[b,a]].some(([u,v])=>
        Math.abs((lot.cx-x)*u+(lot.cz-z)*v) >
        (apronL*Math.abs(c*u+s*v)+apronW*Math.abs(-s*u+c*v)+
          lot.lotW*Math.abs(a*u-b*v)+lot.lotD*Math.abs(b*u+a*v))/2);
      assert.ok(clear,`${id} intersects ${lot.id} ${lot.assetId}`);
    }
  }
  const th=ctx.fuelSites.get('w759648346');
  for (const id of ['w565795958','w759648345','w759648344']) {
    const rd=REC.r.find(r=>r.id===id);
    for (const [x,z] of pts2(rd.p)) {
      const v=-(x-th.cx)*Math.sin(th.yaw)+(z-th.cz)*Math.cos(th.yaw);
      for (const iv of th.through.islands) assert.ok(Math.abs(v-iv)>rd.w/2+0.74);
    }
  }
  assert.ok(res.lots.length >= 45000 && res.lots.length <= 95000, `unexpected replacement-only lot count ${res.lots.length}`);
  assert.ok(frontage(main) > 18000 && main.filter(l=>l.zone.startsWith('C-')).length > 2500);

  // Verify ZERO lots spawn directly underneath elevated flyover/bridge decks
  const elevSegs = [];
  for (const rd of (REC.r || [])) {
    if (!rd?.p || rd.p.length < 4) continue;
    if (!(rd.br || Number(rd.ly || rd.layer || 0) > 0 || (rd.y || 0) > 0.5)) continue;
    const hw = Math.max(3.5, (Number(rd.w) > 0 ? Number(rd.w) : 8.0) * 0.5);
    for (let i = 0; i + 3 < rd.p.length; i += 2) {
      elevSegs.push([rd.p[i] * Qd, rd.p[i + 1] * Qd, rd.p[i + 2] * Qd, rd.p[i + 3] * Qd, hw]);
    }
  }
  let underFlyover = 0;
  for (const lot of res.lots) {
    for (let i = 0; i < elevSegs.length; i++) {
      const [ax, az, bx, bz, hw] = elevSegs[i];
      if (lot.cx < Math.min(ax, bx) - hw || lot.cx > Math.max(ax, bx) + hw || lot.cz < Math.min(az, bz) - hw || lot.cz > Math.max(az, bz) + hw) continue;
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((lot.cx - ax) * dx + (lot.cz - az) * dz) / l2)) : 0;
      const ex = lot.cx - (ax + dx * t), ez = lot.cz - (az + dz * t);
      if (ex * ex + ez * ez < hw * hw) { underFlyover++; break; }
    }
  }
  assert.equal(underFlyover, 0, `expected 0 lots spawning underneath elevated flyover decks, got ${underFlyover}`);
  assert.ok(main.some(l=>l.residentialFloors>=4));
  assert.ok(main.some(l=>l.assetId.startsWith('kios_')));
  assert.equal(res.stats.row2, 0, 'Pass 2 roadless floating gang_interior lots must be strictly banned (row2 === 0)');
  assert.equal(res.lots.some(l => l.roadId === 'gang_interior'), false, 'zero floating roadless lots allowed');
  assert.ok(res.stats.corners >= 50, `expected >= 50 corner hook lots across Jakarta, got ${res.stats.corners}`);
  assert.ok(Math.max(...Object.values(res.stats.byAsset)) < res.lots.length*0.1, 'one model dominates the city');
  assert.ok(new Set(res.lots.filter(l=>l.assetId.startsWith('house_')).map(l=>l.roofTint)).size>=10);
  assert.ok(new Set(res.lots.map(l=>l.metalTint)).size>=7);
  assert.ok(res.lots.every(l=>l.brandSlot<0 || (l.roofTint===0xffffff && l.metalTint===0xffffff)));
  assert.ok(Object.entries(res.stats.byAsset).reduce((n,[id,count])=>n+(id.startsWith('apt_')?count:0),0)>=600);
  assert.ok((res.stats.byZone['C-ruko'] || 0) + (res.stats.byZone['C-mid'] || 0) >= 1800, 'expected commercial ruko, minimarkets, cafes & mid-rise office strips');
  assert.ok(((res.stats.byZone['R-low'] || 0) + (res.stats.byZone['R-med'] || 0)) >= 10000, 'expected varied full-environment residential house & warung blocks');

  // Verify standalone official Jakarta brand buildings, regional culinary/service/civic & wide houses all spawn!
  for (const reqAsset of [
    'apt_rusun_galeri_4lt','apt_rusun_kembar_5lt','kost_serambi_2lt','kost_kisi_3lt',
    'warteg_kaca_2lt','warung_kopi_gang','ruko_kios_lipit','house_roster_2lt','house_selasar_1lt',
    'apotek_kimia_farma', 'toko_watsons',
    'house_tropis_wide_12x9', 'house_modern_lshape_14x10', 'house_estate_backyard_14x14', 'house_pavilion_12x13',
    'minimarket_indomaret', 'minimarket_indomaret_2lt', 'minimarket_alfamart', 'minimarket_alfamidi',
    'minimarket_familymart', 'minimarket_lawson', 'cafe_kopi_tropis', 'apotek_klinik_2lt', 'bank_kcp_3lt',
    'warteg_bahari_2lt', 'rm_padang_2lt', 'rumah_warung_2lt', 'warung_warkop_1lt',
    'bengkel_motor_1lt', 'musholla_kampung', 'kost_betawi_3lt', 'ruko_heritage_2lt',
  ]) {
    assert.ok((res.stats.byAsset[reqAsset] || 0) >= 15, `expected >= 15 instances of ${reqAsset}, got ${res.stats.byAsset[reqAsset] || 0}`);
  }
  for (const civicAsset of [
    'sekolah_jakarta_2lt', 'masjid_jami_jakarta', 'klinik_puskesmas_2lt',
    'kantor_kelurahan_2lt', 'pasar_tradisional_los', 'hotel_butik_4lt', 'gereja_tropis_jakarta',
    'lapangan_rw_jakarta', 'parkir_terbuka_cbd', 'rptra_jakarta', 'proyek_konstruksi_cbd',
  ]) {
    assert.ok((res.stats.byAsset[civicAsset] || 0) >= 1, `expected >= 1 replacement instance of ${civicAsset}, got ${res.stats.byAsset[civicAsset] || 0}`);
  }
  assert.ok(res.stats.brandedLots >= 300, `expected >= 300 official branded parcels with instanced signboards, got ${res.stats.brandedLots}`);

  // Verify smart spacing (no two minimarkets < 84m, banks < 109m, pharmacies < 99m, cafes < 54m, musholla < 144m, rm_padang < 74m, bengkel < 94m)
  const brandByCat = { minimarket: [], cafe: [], pharmacy: [], bank: [], musholla: [], rm_padang: [], bengkel: [] };
  for (const l of res.lots) {
    if (l.brandCat && brandByCat[l.brandCat]) brandByCat[l.brandCat].push(l);
  }
  const minLimits = { minimarket: 84.5, cafe: 54.5, pharmacy: 99.5, bank: 109.5, musholla: 144.5, rm_padang: 74.5, bengkel: 94.5 };
  for (const [cat, arr] of Object.entries(brandByCat)) {
    const lim = minLimits[cat];
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const d = Math.hypot(arr[i].cx - arr[j].cx, arr[i].cz - arr[j].cz);
        assert.ok(d >= lim, `${cat} spacing violation: ${arr[i].assetId} and ${arr[j].assetId} only ${d.toFixed(1)}m apart (< ${lim}m)`);
      }
    }
  }

  // Verify Cideng Tarakan is authentically mixed Indonesian urban fabric (NOT monotonous tiny houses!)
  const tarakanLotsCheck = res.lots.filter(l => l.cx >= -2250 && l.cx <= -2030 && l.cz >= -390 && l.cz <= -160);
  const tarakanMixedNonHouse = tarakanLotsCheck.filter(l => l.zone === 'C-ruko' || l.zone === 'C-mid' || l.zone === 'Civic' || l.zone === 'R-apt' || l.assetId === 'rumah_warung_2lt' || l.assetId === 'warung_warkop_1lt');
  assert.ok(tarakanMixedNonHouse.length >= tarakanLotsCheck.length * 0.25, `Cideng Tarakan must have >= 25% mixed commercial/warung/warteg/kost/civic diversity, got ${tarakanMixedNonHouse.length}/${tarakanLotsCheck.length}`);

  // Verify genuine multi-storey height spectrum (1-lt bungalow/warkop, 2-lt house/minimarket, 3-lt townhouse/bank, 4-6lt apartments/offices!)
  const has1lt = res.lots.some(l => l.h <= 5.5 && l.zone !== 'Park');
  const has2lt = res.lots.some(l => l.h >= 6.5 && l.h <= 9.2);
  const has3lt = res.lots.some(l => l.h >= 9.5 && l.h <= 12.0);
  const hasMidRise = res.lots.some(l => l.h >= 13.5);
  assert.ok(has1lt && has2lt && has3lt && hasMidRise, 'city must span 1-lt, 2-lt, 3-lt, and 4-6lt apartment/office heights');

  // Verify triangle efficiency across the entire 51.48 km² Jakarta atlas
  const cat = buildLotAssetCatalog();
  let totalCityTris = 0;
  for (const [aid, cnt] of Object.entries(res.stats.byAsset)) {
    const e = cat.get(aid);
    if (!e) continue;
    const t = ((e.wallGeo?.attributes.position.count || 0) + (e.tileRoofGeo?.attributes.position.count || 0) + (e.slateRoofGeo?.attributes.position.count || 0) + (e.glassGeo?.attributes.position.count || 0)) / 3;
    totalCityTris += t * cnt;
  }
  const avgTrisPerLot = totalCityTris / Math.max(1, res.lots.length);
  assert.ok(avgTrisPerLot <= 700, `average instanced lot triangles must stay lean (<= 700/lot, got ${avgTrisPerLot.toFixed(1)})`);
  assert.ok(totalCityTris < 82_000_000, `citywide instanced lot triangles must stay lean (< 82M, got ${(totalCityTris / 1e6).toFixed(1)}M)`);

  // Verify ZERO stray houses/rukos inside Mega-Malls, Gambir/Medan Merdeka State Precinct, DPR/MPR/TVRI/SPARK, Senayan/GBK/Malls, SCBD, and Bundaran HI/GI/PI!
  const protectedEnvelopes = [
    ['Podomoro/Central Park/Neo Soho', -4425, -1055, -3910, -490],
    ['Mall Taman Anggrek', -4028, -755, -3760, -412],
    ['Taman Anggrek Res/Hublife', -4080, -438, -3922, -342],
    ['Gambir Istana/MA/Mabes AD', -745, -1765, 295, -1330],
    ['Gambir Medan Merdeka Barat', -765, -1385, -480, -295],
    ['Gambir Medan Merdeka Selatan/Balai Kota', -765, -415, 615, -195],
    ['Gambir Stasiun/Medan Merdeka Timur', 245, -1355, 615, -360],
    ['Gambir Istiqlal/Katedral/Banteng/Kemenkeu', 265, -1725, 1165, -1175],
    ['Gambir Kemenlu/RSPAD', 565, -1200, 1030, -865],
    ['DPR/MPR/KLHK/TVRI/Kemenpora', -3435, 2500, -2715, 3420],
    ['DPR East/SPARK/Danau Sentani', -2720, 2870, -2430, 3420],
    ['GBK Senayan Core', -3240, 3420, -2070, 4530],
    ['Senayan Golf/Hotel Mulia', -3395, 3420, -3180, 4160],
    ['Plaza Senayan/Fairmont/FX/Ratu Plaza/Kemendikbud', -3455, 4150, -2565, 4865],
    ['Senayan City/STC/Panin', -3455, 4750, -2830, 4945],
    ['JCC/The Sultan Hotel', -2365, 3420, -2015, 4240],
    ['SCBD/Pacific Place/IDX/Energy/District 8', -2485, 4330, -1655, 5040],
    ['Grand Indonesia/Plaza Indonesia/Pullman', -950, 980, -370, 1495],
  ];
  for (const [label, x0, z0, x1, z1] of protectedEnvelopes) {
    const stray = res.lots.filter(l => l.cx >= x0 && l.cx <= x1 && l.cz >= z0 && l.cz <= z1);
    assert.equal(stray.length, 0, `expected 0 stray modular lots inside ${label}, got ${stray.length}`);
  }

  // Verify ZERO lots spawn on service driveways, trunk highways, or state/protocol/SCBD boulevards
  const roadClassById = new Map(REC.r.map(r => [r.id, String(r.c || '').toLowerCase()]));
  const protocolRoadRe = /\b(medan merdeka|lapangan banteng|gerbang pemuda|lapangan tembak senayan|pintu satu senayan|asia afrika|sudirman central business district|mohammad husni thamrin|jenderal sudirman|jenderal gatot subroto)\b/i;
  const badRoadLots = res.lots.filter(l => {
    const c = roadClassById.get(l.roadId);
    return c === 'service' || c === 'trunk' || protocolRoadRe.test(l.roadName || '');
  });
  assert.equal(badRoadLots.length, 0, `expected 0 lots on service/trunk/protocol roads, got ${badRoadLots.length}`);

  // Verify Kebon Kacang, Cideng Barat, AND Cideng · Tarakan curved gangs (-6.18114, 106.80818 -> XZ -2140, -274) ALL populate richly!
  const kkLots = res.lots.filter(l => l.cx >= -860 && l.cx <= -660 && l.cz >= 120 && l.cz <= 300);
  const cidengLots = res.lots.filter(l => l.cx >= -1760 && l.cx <= -1560 && l.cz >= -660 && l.cz <= -460);
  const tarakanLots = res.lots.filter(l => l.cx >= -2250 && l.cx <= -2030 && l.cz >= -390 && l.cz <= -160);
  assert.ok(kkLots.length >= 40, `expected Kebon Kacang blocks to populate >= 40 modular lots, got ${kkLots.length}`);
  assert.ok(cidengLots.length >= 50, `expected Cideng Barat blocks to populate >= 50 modular lots, got ${cidengLots.length}`);
  assert.ok(tarakanLots.length >= 80, `expected Cideng Tarakan curved gangs to populate >= 80 modular lots (no barren grey blocks!), got ${tarakanLots.length}`);

  // Verify zero Bundaran HI basin intrusion using real compiled HIREC polygon
  if (HIREC?.r?.[0]) {
    let hx = 0, hz = 0;
    const hf = HIREC.r[0], hn = hf.length >> 1;
    for (let i = 0; i < hn; i++) { hx += hf[i * 2] * Qd; hz += hf[i * 2 + 1] * Qd; }
    hx /= hn; hz /= hn;
    for (const lot of res.lots) {
      assert.ok(Math.hypot(lot.cx - hx, lot.cz - hz) >= 48, `lot ${lot.id} intruded Bundaran HI basin!`);
    }
  }
  console.log('[zoning-real-atlas]', JSON.stringify({
    totalLots: res.stats.totalLots, rear:res.stats.rear, stations:res.stats.reservedStations, blocks: res.stats.blocks, corners: res.stats.corners, brandedLots: res.stats.brandedLots,
    row2: res.stats.row2, buildMs: res.stats.buildMs, byZone: res.stats.byZone,
    estates: (res.stats.byAsset.house_estate_backyard_14x14 || 0) + (res.stats.byAsset.house_pavilion_12x13 || 0),
    warungs: (res.stats.byAsset.rumah_warung_2lt || 0) + (res.stats.byAsset.warung_warkop_1lt || 0),
    minimarkets: (res.stats.byAsset.minimarket_indomaret || 0) + (res.stats.byAsset.minimarket_alfamart || 0) + (res.stats.byAsset.minimarket_familymart || 0) + (res.stats.byAsset.minimarket_lawson || 0),
    cafes: res.stats.byAsset.cafe_kopi_tropis || 0,
    apotek: res.stats.byAsset.apotek_klinik_2lt || 0,
    banks: res.stats.byAsset.bank_kcp_3lt || 0,
  }), 'cityTrisM:', (totalCityTris / 1e6).toFixed(1), 'kebonKacang:', kkLots.length, 'cidengBarat:', cidengLots.length, 'cidengTarakan:', tarakanLots.length);
});

test('runtime wiring: zoned lots enabled by default, filleted roads passed, and nav-world indexes zoned lots while skipping purged OSM ghosts', () => {
  const osmBldSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  assert.ok(osmBldSrc.includes("const enableZonedLots = !/[?&]zoning=0/.test(_qsBld);"), 'zoned lots must be enabled by default (opt-out via ?zoning=0)');
  assert.ok(osmBldSrc.includes('filletedRoads: ctx.ROADS || null'), 'buildRoadZoningGrid must receive filletedRoads from ctx.ROADS');

  const navSrc = fs.readFileSync('src/sim/nav-world-tiles.js', 'utf8');
  assert.ok(navSrc.includes('const zonedLots = ctx._zonedLots || [];'), 'nav-world-tiles must index mounted zoned lots as solid obstacles');
  assert.ok(navSrc.includes('b._reconstructedOut || b._skipOverlap || b._zoneQuarantined'), 'nav-world-tiles must skip purged old OSM buildings so zero invisible ghosts block sidewalks');
});

test('global parking road/sidewalk keepout blocks any car/bus bumper intruding onto carriageway or sidewalk while preserving deep lot stalls & elevated decks', async () => {
  const { blockedRoadSidewalkParking, parkVehicle } = await import('../src/sim/parked-cars.js');
  const { createRoadCorridorIndex } = await import('../src/world/road-corridor-intel.js');
  // 10 m wide secondary road (hw = 5 m) along X axis at z = 0; raised sidewalk spans z = [5.0 .. 7.1 m]
  const roadIntel = createRoadCorridorIndex([
    { id: 'w_sec_test', pts: [[-100, 0], [100, 0]], w: 10, c: 'secondary' },
  ]);
  const ctx = { roadIntel, WORLD_ANCHORS: { parkedVehicles: [] } };

  // Perpendicular car centered at z = 8.5 -> bumper reaches z = 8.5 - 2.64 = 5.86 (edgeClearance 0.86 < 2.05 sidewalk!) -> MUST BLOCK
  assert.equal(blockedRoadSidewalkParking(ctx, 0, 8.5, Math.PI * 0.5, 'car', 0.14), true, 'car bumper intruding onto sidewalk must be blocked');
  parkVehicle(ctx, 0, 8.5, Math.PI * 0.5, 0.14, 'car');
  assert.equal(ctx.WORLD_ANCHORS.parkedVehicles.length, 0, 'blocked sidewalk-intruding car must not enter parkedVehicles');

  // Parallel bus centered at z = 6.2 (on sidewalk/curb!) -> MUST BLOCK
  assert.equal(blockedRoadSidewalkParking(ctx, 10, 6.2, 0, 'busSingle', 0.14), true, 'bus on sidewalk/curb must be blocked');

  // Perpendicular car centered safely behind sidewalk at z = 10.2 -> bumper reaches 7.56 (edgeClearance 2.56 >= 2.05) -> MUST PASS
  assert.equal(blockedRoadSidewalkParking(ctx, 0, 10.2, Math.PI * 0.5, 'car', 0.14), false, 'car parked cleanly inside lot behind sidewalk must be allowed');
  parkVehicle(ctx, 0, 10.2, Math.PI * 0.5, 0.14, 'car');
  assert.equal(ctx.WORLD_ANCHORS.parkedVehicles.length, 1);

  // Elevated podium parking deck (y = 5.0 m) above ground corridor -> MUST PASS
  assert.equal(blockedRoadSidewalkParking(ctx, 0, 6.0, 0, 'car', 5.0), false, 'elevated deck parking must not be blocked by ground road');

  // Every commercial plaza car bay in the lot catalog must sit >= 0.50 m behind the front lot edge (+d/2)
  for (const [id, asset] of buildLotAssetCatalog()) {
    if (!asset.plaza) continue;
    for (const bay of asset.parkingBays) {
      if (bay.kind !== 'car') continue;
      const dz = bay.yawOff === 0 ? 1.11 : 2.64;
      assert.ok(bay.z + dz <= asset.spec.d * 0.5 - 0.50 + 1e-6, `${id}: car bay bumper (${(bay.z + dz).toFixed(2)}) too close to front lot edge (${(asset.spec.d * 0.5).toFixed(2)})`);
    }
  }
});

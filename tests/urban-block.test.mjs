import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_ASSETS, blockLayout, connectBlock, validateBlockParcel } from '../src/world/zoning/urban-block.js';
import { buildLotAssetCatalog } from '../src/world/assets/house-ruko-catalog.js';
import { buildRoadZoningGrid } from '../src/world/zoning/road-zoning-grid.js';
import { createNavWorldTiles, SURF_SOLID, SURF_PLAZA } from '../src/sim/nav-world-tiles.js';
import { stationBrands } from '../src/world/zoning/fuel-sites.js';
import { readFileSync } from 'node:fs';

test('each rendered fuel canopy is covered by the zoning registry', () => {
  const source=readFileSync(new URL('../src/world/landmarks/spbu-pertamina-sim.js',import.meta.url),'utf8');
  const entries=[...source.matchAll(/id: '(w\d+)',\s+name: 'SPBU [^']+',\s+brand: '(\w+)'/g)];
  assert.deepEqual(new Map(entries.map(([,id,brand])=>[id,brand])),stationBrands);
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
  assert.ok(main.indexOf('initSpbuPertaminaSim(ctx)')>main.indexOf('initSharedLandmarkPalette(ctx)'));
  assert.ok(main.indexOf('initSpbuPertaminaSim(ctx)')<main.indexOf('initVegetationAndBakes(ctx)'));
  assert.doesNotMatch(readFileSync(new URL('../src/world/landmarks/taman-anggrek-trisakti.js',import.meta.url),'utf8'),/initSpbuPertaminaSim/);
});

test('a narrow retained building crossing between corner and midpoint probes still excludes infill',()=>{
  const purgedEvidence=Array.from({length:80},(_,i)=>({cx:900+i*6,cz:2112,typ:'rumah'}));
  const build=keptBuildings=>buildRoadZoningGrid({purgedEvidence,keptBuildings,Qd:1,slab:[700,1800,1600,2450],
    REC:{r:[{id:'a',c:'residential',w:6,p:[900,2112,1380,2112]}]}});
  const original=build([]).lots.find(l=>l.lotW>=8);
  const x=original.cx+original.lotW/4;
  const ring=[[x,2050],[x+.16,2050],[x+.16,2170],[x,2170]];
  const {lots}=build([{_rings:[ring]}]);
  assert.ok(lots.length>10);
  for (const l of lots) assert.ok(l._bb[2]<x || l._bb[0]>x+.16);
});

test('gardens use residual ground behind homes and yield to retained buildings',()=>{
  const purgedEvidence=[];
  for(let x=850;x<1460;x+=10) for(let z=2000;z<2230;z+=10)
    purgedEvidence.push({cx:x,cz:z,typ:'rumah'});
  const build=(keptBuildings=[],getGroundY=()=>0)=>buildRoadZoningGrid({
    purgedEvidence,keptBuildings,Qd:1,ctx:{getGroundY},slab:[700,1800,1600,2450],
    REC:{r:[{id:'a',c:'residential',w:6,p:[900,2050,1400,2170]}]}});
  const {lots,stats}=build();
  const beds=lots.filter(l=>l.garden);
  assert.ok(beds.length>5);
  assert.equal(stats.gardens.count,beds.length);
  const nav=createNavWorldTiles({_zonedLots:lots});
  for(const l of beds){
    const g=l.garden;
    assert.equal(nav.sampleSurf(g.cx,g.cz),SURF_SOLID);
    assert.equal(g.owner,l.id);
    assert.equal(g.provenance,'simulated');
    assert.ok(g.width<l.lotW && l.zone.startsWith('R-'));
    const d=(l.lotD+g.depth)/2+0.35;
    assert.ok(Math.hypot(g.cx-l.cx+Math.sin(l.yaw)*d,g.cz-l.cz+Math.cos(l.yaw)*d)<1e-6);
  }
  const g=beds[0].garden;
  assert.ok(!build([{_rings:[g.ring]}]).lots.some(l=>l.garden?.cx===g.cx && l.garden.cz===g.cz));
  assert.equal(build([],()=>NaN).stats.gardens.count,0);
});

test('rear growth keeps the original street line, portals and parking on rotated lots',()=>{
  const purgedEvidence=[];
  for(let x=800;x<1460;x+=10) for(let z=1930;z<2280;z+=10)
    purgedEvidence.push({cx:x,cz:z,h:7,typ:'rumah'});
  const build=MAX_REAR_BAYS=>buildRoadZoningGrid({purgedEvidence,Qd:1,slab:[700,1800,1600,2450],
    REC:{r:[{id:'a',c:'residential',w:6,p:[900,2010,1434,2180]},
      {id:'b',c:'residential',w:6,p:[900,2052,1434,2222]}]},cfg:{MAX_REAR_BAYS}});
  const old=build(0).lots, {lots,stats}=build(2);
  assert.equal(lots.length,old.length);
  assert.ok(stats.rear.lots>0);
  const catalog=buildLotAssetCatalog(lots);
  for (const [i,l] of lots.entries()) {
    const prev=old[i];
    for (const field of ['id','assetId','yaw','doorX','doorZ','outX','outZ']) assert.equal(l[field],prev[field]);
    if (!l.rearDepth) continue;
    const base=catalog.get(l.assetId), deep=catalog.get(`${l.assetId}:${l.rearDepth}`);
    const same=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6);
    same(world(prev,0,prev.lotD/2),world(l,0,l.lotD/2));
    for (const [j,p] of base.parkingBays.entries()) {
      const q=deep.parkingBays[j];
      same(world(prev,p.x,p.z),world(l,q.x,q.z));
    }
    assert.ok(Math.abs(deep.wallGeo.boundingBox.min.z + l.lotD/2)<0.001,l.assetId);
    assert.ok(deep.wallGeo.attributes.position.count<=base.wallGeo.attributes.position.count);
    if (l.blockId) same(world(prev,prev.entryX,prev.walkBack),world(l,l.entryX,l.walkBack));
  }
});

function row(family, seed, yaw) {
  const layout = blockLayout(family,seed);
  let offset = -layout.w/2;
  return layout.ids.map((assetId,i) => {
    const { w,d } = BLOCK_ASSETS[assetId];
    const x = offset + w/2;
    offset += w;
    return { id:`unit${i}`, roadId:'test', assetId, lotW:w, lotD:d, yaw,
      cx:832+x*Math.cos(yaw), cz:2112-x*Math.sin(yaw), ring:[] };
  });
}

function world(lot,x,z) {
  const c = Math.cos(lot.yaw), s = Math.sin(lot.yaw);
  return [lot.cx+x*c+z*s,lot.cz-x*s+z*c];
}

test('successive rows vary even when the street seed repeats', () => {
  for (const family of ['market','mixed','homes']) for (let i=0; i<28; i++) {
    const first = blockLayout(family,i/28);
    const next = blockLayout(family,i/28,first);
    assert.ok(next.ids.every(id => !first.ids.includes(id)));
  }
});

test('rotated rows connect every threshold through the same public walk and keep parking and rears solid', () => {
  const seen = new Set();
  for (const family of ['market','homes','mixed']) for (let i=0; i<14; i++) {
    const lots = row(family,i/14,i*Math.PI/7);
    connectBlock(lots,'test-block');
    const nav = createNavWorldTiles({ _zonedLots:lots });
    const walk = lot => world(lot,lot.entryX,lot.walkBack+1);
    for (const [index,lot] of lots.entries()) {
      const p = BLOCK_ASSETS[lot.assetId].plan;
      seen.add(lot.assetId);
      assert.equal(lot.leftId,lots[index-1]?.id ?? null);
      assert.equal(lot.rightId,lots[index+1]?.id ?? null);
      assert.equal(nav.sampleSurf(...walk(lot)),SURF_PLAZA);
      assert.equal(nav.sample(...walk(lot)).y,0.14);
      assert.equal(nav.sample(lot.doorX,lot.doorZ).y,0.32);
      assert.ok(nav.isSegmentWalkable(...walk(lot), lot.doorX, lot.doorZ), lot.assetId);
      if (index) assert.ok(nav.isSegmentWalkable(...walk(lots[index-1]), ...walk(lot)));
      assert.equal(nav.sampleSurf(...world(lot,0,-3)),SURF_SOLID);
      for (const bay of p.parking) assert.equal(nav.sampleSurf(...world(lot,bay.x,bay.z)),SURF_SOLID);
    }
  }
  assert.equal(seen.size,Object.keys(BLOCK_ASSETS).length);
});

test('block rejects broken supports, encroachments, bad grades and overlaps before publication', () => {
  for (const [edit, reason] of [
    [p => p.foundation.top += 0.1,/elevation/],
    [p => p.halfWidth += 0.4,/containment/],
    [p => p.levels[1].base += 0.04,/floor support/],
    [p => p.levels[1].face += 2,/massing/],
    [p => p.roofBase += 0.1,/roof support/],
    [p => p.awning.bottom += 2,/attachment/],
    [p => p.parking[0].x = 0,/blocked entry/],
    [p => p.parking[0].z += 1,/parking containment/],
    [p => p.parking.push({...p.parking[0]}),/parking overlap/],
  ]) {
    const spec = structuredClone(BLOCK_ASSETS.row_gallery);
    edit(spec.plan);
    assert.throws(() => validateBlockParcel(spec), reason);
  }
  for (const edit of [l => l.cx += 0.1, l => l.cx -= 0.1, l => l.yaw += 0.1, l => l.roadId = 'other']) {
    const lots = row('market',0,0);
    edit(lots.at(-1));
    assert.throws(() => connectBlock(lots,'invalid'));
    assert.ok(lots.every(l => !l.blockId));
  }
});

test('meshes fit the registered boundary, including eaves, fittings and roof plant', () => {
  const cat = buildLotAssetCatalog();
  for (const [id,spec] of Object.entries(BLOCK_ASSETS)) {
    const asset = cat.get(id);
    let triangles = 0;
    for (const geo of [asset.wallGeo, asset.glassGeo, asset.tileRoofGeo, asset.slateRoofGeo]) {
      if (!geo) continue;
      const { min, max } = geo.boundingBox;
      assert.ok(min.x >= -spec.w/2 && max.x <= spec.w/2 && min.z >= -spec.d/2 && max.z <= spec.d/2,id);
      assert.ok(max.y <= spec.h+0.001 && min.y >= -0.181,id);
      triangles += geo.attributes.position.count/3;
    }
    assert.ok(triangles < 850,`${id}: ${triangles}`);
  }
});

test('no partial or elevated rows, even under a tight parcel cap', () => {
  const purgedEvidence = Array.from({ length: 90 }, (_,i) => ({ cx: 900+i*6, cz: 2112, h:8,typ:'ruko' }));
  const build = (y,cap,getGroundY) => buildRoadZoningGrid({ purgedEvidence, Qd:1, ctx:{getGroundY}, slab:[700,1800,1600,2450],
    REC:{ r:[{ id:'main',c:'secondary',w:9,y,p:[900,2112,1434,2112] }] }, cfg:{ MAX_LOTS:cap } });
  assert.equal(build(0.45,80).stats.blocks.parcels,0);
  const full = build(0,80);
  assert.ok(full.stats.blocks.market > 0);
  assert.deepEqual(build(0,80,()=>0).lots,full.lots);
  for (const grade of [NaN,-0.25,0.15]) assert.equal(build(0,80,()=>grade).stats.blocks.parcels,0);
  for (const limit of [1,2,7,11,28]) {
    const {lots} = build(0,limit);
    assert.ok(lots.length <= limit);
    for (const l of lots.filter(l => l.blockId)) {
      assert.ok(l.leftId || l.rightId);
      if (l.leftId) assert.ok(lots.some(n => n.id === l.leftId && n.rightId === l.id));
      if (l.rightId) assert.ok(lots.some(n => n.id === l.rightId && n.leftId === l.id));
    }
  }
});

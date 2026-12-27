import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { generateContextualZoneLots, planAtlasParcelEnvironment } from '../src/world/buildings/zone-block-fabric.js';
import { emitAtlasSiteEnvironments, emitContextualOpenSpaceEnvironments } from '../src/world/buildings/tpu-rth-kits.js';

for (const pack of ['world.json.gz','world-canonical.json.gz']) {
  test('HI real-atlas admission withholds every unverified parking, stall and park proposal: '+pack, () => {
    const world = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/'+pack,import.meta.url))));
    const REC = {a:[],w:[],r:[],b:[],l:[]}, ctx = { WORLD_ANCHORS:{}, state:{} };
    for (const r of world) {
      if (r.siteRole === 'held' || r.siteRole === 'roof-child') continue;
      if (REC[r.k]) REC[r.k].push(r);
      else if (r.k === 'hi') ctx.state.HIREC = r;
    }
    assert.equal(ctx.state.HIREC.id,'r4633700');
    assert.ok(REC.a.some(a=>a.id==='w48128485' && a.t==='wa'));
    const opts = {REC, Qd:world[0].q, slab:[-780,960,-200,1550], zoneAt:()=>'cbd'};
    const draft = generateContextualZoneLots({...opts, ctx:{state:ctx.state}});
    assert.ok(draft.openSpacePockets.some(p=>p.kind==='parkir_umum' || p.kind==='sentra_pkl'));
    const result = planAtlasParcelEnvironment({...opts, ctx});
    assert.equal(result.stats.openPocketProposalsNotMaterialized,draft.openSpacePockets.length);
    assert.equal(result.stats.openSpacePockets,0);
    assert.deepEqual(result.openSpacePockets,[]);
    assert.deepEqual(ctx.WORLD_ANCHORS.seats||[],draft.promenadeSeats);
  });
}

test('atlas macro entry never renders or registers leftover guessed HI pockets', () => {
  const pockets = [
    {id:'open_env_57', kind:'parkir_umum',x:-468.86,z:1290.73},
    {id:'open_env_54', kind:'sentra_pkl',x:-464.54,z:1223.15},
    {id:'open_env_55', kind:'parkir_umum',x:-492.20,z:1212.06},
    {id:'park_test', kind:'rptra_park',x:101,z:102},
  ];
  function capture() {
    const calls = [], bld = {addSiteQuad:()=>calls.push('surface'), addPrim:kind=>calls.push(kind)};
    const ctx = { WORLD_ANCHORS:{}, _openSpacePockets:pockets, state:{},
      spatialAwareness:{registerSmartObject:()=>calls.push('smart')},
      worldSimRegistry:{emitWalkSurface:()=>calls.push('walk'), emitParkingBay:()=>calls.push('bay')} };
    return {ctx,calls,builder:()=>bld};
  }
  // Positive control: the original unguarded call really creates parking, roofs
  // and vegetation, alongside side effects not contained in the building list.
  const prev=capture();
  assert.equal(emitContextualOpenSpaceEnvironments({ctx:prev.ctx,openSpacePockets:pockets,getCellBuilder:prev.builder}).openPocketsMounted,4);
  assert.ok(prev.ctx.WORLD_ANCHORS.parkedVehicles.length>=4);
  for(const event of ['rbox','flowerPlanter','surface','bay','walk','smart']) assert.ok(prev.calls.includes(event),event);
  const next=capture();
  assert.equal(emitAtlasSiteEnvironments(next.ctx, [], next.builder).openPocketsMounted,0);
  assert.equal(next.ctx.WORLD_ANCHORS.parkedVehicles?.length||0,0);
  assert.deepEqual(next.ctx.WORLD_ANCHORS.parkingSlots,[]);
  assert.deepEqual(next.ctx.WORLD_ANCHORS.seats,[]);
  assert.deepEqual(next.calls,[]);
});

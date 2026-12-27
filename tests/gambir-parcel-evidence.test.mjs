import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { inGambirAdmin, GAMBIR_ATLAS_ORIGIN } from '../src/world/gambir-admin-scope.js';
import { classifyOsmBuildings, scanLandmarkOwnershipAndRuntimeCost } from '../scripts/audit-osm-quarantine.mjs';
import { gambirMappedHostUse, gambirFacilityHost, protectsMappedGambirHost } from '../src/world/buildings/gambir-building-use.js';
import { getVerifiedPublicFacility } from '../src/data/public-facilities-registry.js';
import { emitInnerCourtyardSchoolKit, emitAtlasSiteEnvironments } from '../src/world/buildings/tpu-rth-kits.js';

const origins=[[106.816408,-6.174771],[106.824550,-6.164151],[106.804582,-6.163381],
  [106.826707,-6.176384],[106.808308,-6.173024],[106.815299,-6.165354]].map(([lon,lat])=>
  [(lon-GAMBIR_ATLAS_ORIGIN[0])*GAMBIR_ATLAS_ORIGIN[2],(GAMBIR_ATLAS_ORIGIN[1]-lat)*GAMBIR_ATLAS_ORIGIN[3]]);
const rect=(x,z,w=20,d=20)=>[x,z,x+w,z,x+w,z+d,x,z+d];
const readAtlas = base=>JSON.parse(gunzipSync(readFileSync('public/compiled/'+base+'.json.gz')));
const at=(x,z)=>({
  ring:[[0,0],[42,0],[42,11],[11,11],[11,42],[0,42]].map(([a,b])=>[x+a,z+b]), r:{id:'school-sample',t:'school',h:8},
});
function capture() {
  const calls=[],bld={addSiteQuad(){calls.push('quad')},addPrim(k){calls.push(k)}};
  return {calls,bld,ctx:{WORLD_ANCHORS:{},worldSimRegistry:{emitWalkSurface(){calls.push('walk')}},
    spatialAwareness:{registerSmartObject(){calls.push('smart')}}}};
}
test('real macro and streamed emitters: six wards, unsupported courtyard/pool do not create a slab, parked car, seat or route',()=>{
  for (const [x,z] of [...origins,[1200,2400]]) {
    const a=at(x,z), apt={ring:a.ring,r:{id:'apartment-sample',t:'apartments',h:24},typ:'apartemen'},
      {ctx,calls,bld}=capture(), inside=inGambirAdmin(x,z);
    assert.equal(emitInnerCourtyardSchoolKit({B:a,ctx,bld}),!inside);
    const stats=emitAtlasSiteEnvironments(ctx,[a,apt],()=>bld);
    assert.equal(stats.schoolCourtsMounted,inside?0:1);
    assert.equal(stats.aptYardsMounted,inside?0:1);
    if (inside) {
      assert.deepEqual(calls,[]);
      assert.equal(ctx.WORLD_ANCHORS.seats?.length||0,0);
      assert.equal(ctx.WORLD_ANCHORS.parkedVehicles?.length||0,0);
    } else { assert.ok(calls.includes('basketHoop'));assert.ok(calls.includes('walk')); }
  }
});
test('host identity: source type prevails over roof/height or lexical house; tenant POIs and neighbours cannot claim an entire host',()=>{
  for(const [x,z] of origins){
    for(const t of ['warehouse','industrial','factory'])assert.equal(gambirMappedHostUse({t,rf:1,h:8},x,z),'industri');
    for(const t of ['fire_station','police','sports_hall','grandstand'])assert.equal(gambirMappedHostUse({t,st:7},x,z),'institusi');
    for(const t of ['power_substation','pumping_station']) assert.equal(gambirMappedHostUse({t},x,z),'ancillary');
    assert.equal(gambirFacilityHost({t:'school'},x,z,{kind:'rumah_sakit',source:'overture_places'}),null);
    assert.equal(gambirFacilityHost({t:'transportation',n:'Halte Tarakan'},x,z,{name:'Halte Tarakan',kind:'rumah_sakit',source:'osm'}),null);
    assert.equal(gambirFacilityHost({},x,z,{name:'Sudin Gulkarmat Jakarta Pusat',kind:'damkar',source:'dki_gulkarmat_registry'}),null,'a snapped official point does not prove ownership of the closest roof');
    for(const r of [{t:'house'},{t:'roof'},{t:'train_station'},{t:'fire_station',lm:true},{t:'warehouse',siteRole:'held'}])
      assert.equal(gambirMappedHostUse(r,x,z),null);
    assert.equal(gambirMappedHostUse({},x,z,{provenance:'verified',source:'overture_places',kind:'rumah_sakit',name:'PT Felina'}),null);
    assert.equal(gambirMappedHostUse({n:'Sudin Gulkarmat Jakarta Pusat'},x,z,{provenance:'verified',source:'dki_gulkarmat_registry',kind:'damkar',name:'Sudin Gulkarmat Jakarta Pusat'}),'institusi');
  }
  assert.equal(gambirMappedHostUse({t:'warehouse'},1200,2400),null);
});
test('ownership index recognizes source-registered Jatibaru owner; render intake cannot delete its parcel or the station roof on either real atlas',()=>{
  const verifiedIds=scanLandmarkOwnershipAndRuntimeCost().verifiedIds;
  const id='w1443046217';
  assert.ok(verifiedIds.has(id),'bare-key own: true must be indexed');
  for(const base of ['world','world-canonical']){
    const w=readAtlas(base);
    for(const i of [id,'w28702844','w497570493']){
      const b=w.find(r=>r.k==='b'&&r.id===i);
      assert.ok(b,i);
      assert.equal(protectsMappedGambirHost(b,w[0].q,verifiedIds.has(i)),true,i);
      assert.equal(protectsMappedGambirHost({...b,siteRole:'held'},w[0].q,verifiedIds.has(i)),false,i);
    }
  }
});
test('only admitted explicit IDs enter scoped quarantine; in-hole and vertically separate hosts are not duplicates',()=>{
  const [x,z]=origins[2], ring=rect(x,z,40,40), inner=rect(x+7,z+7,26,26), inf=rect(x+10,z+10,10,10);
  const out=classifyOsmBuildings({
    buildings:[{id:'owner',r:[ring,inner]},{id:'courtyard',r:[inf]},
      {id:'upper',r:[inf],mh:15},{id:'manual',r:[rect(x+70,z)]},{id:'outside',r:[rect(2000,3000)]}],
    verifiedIds:new Set(['owner']), extraSuppressIds:new Set(['outside','manual','owner']),
    regionContains:inGambirAdmin, skipHeld:true,
  });
  assert.equal(out.total,4);assert.equal(out.counts.Verified,1);
  assert.deepEqual(out.strictSuppressIds,['manual']);
});

test('both atlases: a transit shelter and a corporate HQ are not the host of a hospital pin; mapped police and clinic still have owners',()=>{
  for(const base of ['world','world-canonical']){
    const w=readAtlas(base);
    for(const [id,ok] of [['w1239781894',false],['w328302014',false],['w492512034',true],['w496643323',true]]){
      const b=w.find(r=>r.k==='b'&&r.id===id), f=getVerifiedPublicFacility(id);
      assert.ok(b&&f&&inGambirAdmin(f.x,f.z),id);
      assert.equal(Boolean(gambirFacilityHost(b,f.x,f.z,f)),ok,id);
    }
  }
});

test('the taller part of a registered podium, and an infill between both legs of a U, must not disappear',()=>{
  const res=classifyOsmBuildings({
    buildings:[{id:'p',h:8,r:[rect(0,0,40,40)]},{id:'tower',h:50,r:[rect(8,8,20,20)]},
      {id:'u',h:8,r:[[100,0,140,0,140,40,135,40,135,5,105,5,105,40,100,40]]},
      {id:'between',h:8,r:[rect(111,10,10,14)]}],
    verifiedIds:new Set(['p']),
  });
  assert.equal(res.counts.podiumTowerParts,1);assert.deepEqual(res.strictSuppressIds,[]);
});

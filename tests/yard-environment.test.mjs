import test from 'node:test';
import assert from 'node:assert/strict';
import {buildChickenGeometry,createAnimalLedger,ANIMAL_GOOSE,ANIMAL_ST_SHELTER} from '../src/sim/animal-ecology.js';
import {POULTRY} from '../src/world/assets/poultry.js';
import {YARD_MODULES,planYard} from '../src/world/assets/yard-furnishings.js';
import {buildYardKit} from '../src/world/assets/house-ruko-catalog.js';
import {lotMask,createTurfMaterial} from '../src/world/vegetation/turf-edge.js';
import {initEnvBenchmark} from '../src/core/env-benchmark.js';
import {crownStations,roadCrownOffset} from '../src/world/terrain-material-registry.js';

test('five distinct chicken silhouettes and goose retain animation channels',()=>{
  const spans=new Set();
  assert.equal(POULTRY.length,6);
  for(const [i,b] of POULTRY.entries()){
    const g=buildChickenGeometry(i);
    assert.equal(g.name,b.name);
    assert.equal(g.attributes.aPart.count,g.attributes.position.count);
    assert.deepEqual(g.attributes.position.array,buildChickenGeometry(i).attributes.position.array);
    spans.add(g.boundingBox.max.x-g.boundingBox.min.x);
  }
  assert.equal(spans.size,6);
});

test('yard props fit reserved envelope',()=>{
  for(const k of YARD_MODULES){
    const {min,max}=buildYardKit(k).wallGeo.boundingBox;
    assert.ok(min.x>=-2 && max.x<=2 && min.z>=-1.5 && max.z<=1.5,k);
  }
});

test('narrow furnishings fit both sides, leaving the centre tree and end modules clear',()=>{
  for(const choice of [.1,.57])for(const side of [.1,.37]){
    const bed={id:'b',owner:'house',kind:'terrace',kit:'laundry',width:7,depth:13,yaw:1.71,cx:6,cz:29};
    const items=planYard(bed,choice,side);
    assert.equal(items.length,3);
    const item=items.find(m=>m.x!=null);
    const {min,max}=buildYardKit(item.kind).wallGeo.boundingBox;
    assert.ok(min.x>=-1.2 && max.x<=1.2 && min.z>=-.5 && max.z<=.5);
    assert.ok(Math.abs(item.x)+.5<bed.width/2-.2 && Math.abs(item.x)-.5>2);
    assert.equal(planYard({...bed,kind:'coop'},choice,side).length,2);
    assert.equal(planYard({...bed,kind:'orchard',depth:5},choice,side).length,1);
  }
});

test('paired yard assets keep separate footprints, stable ownership and a clear centre',()=>{
  for(const yaw of [0,.6,-2.8])for(const kit of ['terrace','laundry','pond','kebun','service']){
    const bed={id:'a:garden',owner:'a',cx:13,cz:87,yaw,width:5,depth:13,kind:'terrace',kit};
    for(const choice of [0,.24,.54,.95]){
      const modules=planYard(bed,choice);
      assert.deepEqual(modules,planYard(bed,choice));
      assert.equal(modules.length,kit==='service'||choice>=.64?1:2);
      assert.equal(new Set(modules.map(m=>m.kind)).size,modules.length);
      for(const m of modules){
        assert.equal(m.owner,bed.owner);
        assert.ok(Math.abs(m.z)-1.5>3 && Math.abs(m.z)+1.5<bed.depth/2);
        assert.ok(Math.abs((m.cx-bed.cx)*Math.sin(yaw)+(m.cz-bed.cz)*Math.cos(yaw)-m.z)<1e-6);
      }
    }
    assert.equal(planYard({...bed,depth:8},0).length,1);
    assert.equal(planYard({...bed,width:4},0).length,0);
  }
});

test('larger flocks forage clear of pond and feed bins and return to distinct shelter slots',()=>{
  for(const birds of [2,4,5]){
    const garden={id:'g',owner:'home',cx:113,cz:-19,yaw:1.25,width:9,depth:13,kind:'coop',birds,flock:birds===2?'angsa':undefined};
    garden.modules=planYard(garden,.87);
    assert.equal(garden.modules[1].kind,birds===2?'pond':'feed');
    const a=createAnimalLedger({capacity:64});
    a.seedCitywide({items:[{kind:'home',x:-150,z:250}]},null,{lots:[{garden}]});
    assert.equal(a.count,64);
    assert.equal(a.yards.size,birds);
    assert.equal(new Set(Array.from(a.yards.values(),y=>y.breed)).size,birds===2?1:birds);
    let visited=false;
    for(let tick=0;tick<2000;tick++){
      a.step(.05,tick*.05,{hour:tick<1600?11:21});
      for(const [i,{c,s}] of a.yards){
        const dx=a.posX[i]-garden.cx,dz=a.posZ[i]-garden.cz;
        const z=dx*s+dz*c;
        assert.ok(Math.abs(dx*c-dz*s)<garden.width/2-.5);
        assert.ok(z>=-garden.depth/2+2.94 && z<garden.depth/2-2);
        if(z<-garden.depth/2+3.5)visited=true;
      }
    }
    assert.ok(visited);
    const slots=new Set();
    for(const [i] of a.yards){
      assert.equal(a.state[i],ANIMAL_ST_SHELTER);
      assert.ok(Math.hypot(a.homeX[i]-a.posX[i],a.homeZ[i]-a.posZ[i])<.05);
      slots.add(a.homeX[i]);
    }
    assert.equal(slots.size,birds);
  }
});

test('benchmark resolves the actual rotated coop and geese take shelter',()=>{
  const garden={cx:5,cz:3,yaw:Math.PI/2,width:9,depth:13,kind:'coop',flock:'angsa'};
  const lots=[{garden}],a=createAnimalLedger(),CAM={cur:{},goal:{}};
  a.seedCitywide(null,null,{lots});
  assert.equal(a.species[0],ANIMAL_GOOSE);
  for(let i=0;i<400;i++)a.step(.05,i*.05,{hour:12,rain:1});
  assert.equal(a.state[0],ANIMAL_ST_SHELTER);
  const api=initEnvBenchmark({_zonedLots:lots,animalLedger:a,CAM});
  assert.equal(api.setYard('coop'),false);
  assert.equal(api.setYard('angsa'),true);
  assert.equal(api.snapshotMetrics().geese,2);
  assert.ok(Math.abs(CAM.cur.x-9.82)<1e-6);
  assert.deepEqual(CAM.goal,CAM.cur);
});

test('turf masks cover rotated parcel edges across cell boundaries',()=>{
  const mask=lotMask([{cx:-32,cz:32,lotW:4,lotD:14,yaw:Math.PI/2}]);
  assert.ok(mask(-39.32,32,.5));
  assert.ok(!mask(-32,35,.5));
  const shader={vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <lights_fragment_end>'};
  createTurfMaterial({patch:(m,key,cb)=>cb(shader)},{userData:{patchKey:'archC'}});
  assert.match(shader.vertexShader,/windAt.*pushAt/);
  assert.match(shader.fragmentShader,/roughnessFactor/);
});

test('straight ribbons reach crown between flat junctions without changing chainage',()=>{
  const cs=[0,60],rows=crownStations(cs,60);
  assert.deepEqual(rows.map(r=>r.s),[0,5.5,54.5,60]);
  for(const {s,i,j,t} of rows){
    assert.ok(Math.abs(cs[i]*(1-t)+cs[j]*t-s)<1e-8);
    const h=roadCrownOffset(0,8,3,s,60);
    if(!s||s===60)assert.equal(h,0);
    else assert.ok(h>0);
  }
  assert.deepEqual(crownStations([0,5.5,54.5,60],60).map(r=>r.s),[0,5.5,54.5,60]);
});

test('turf respects a building just across the hash cell boundary',async()=>{
  const {createTerrainEngine}=await import('../src/world/terrain-engine.js');
  const t=createTerrainEngine({bGrid:new Map([['1,0',[[32.1,8,40,16]]]])});
  assert.equal(t.permitsTurf(31.8,10,.56),false);
  assert.equal(t.permitsTurf(31,10,.56),true);
});

test('wet and clear benchmarks reset weather history to distinct states',()=>{
  const seeds=[];
  const b=initEnvBenchmark({weatherLutPass:{resetWetness:value=>seeds.push(value)}});
  b.setCondition('post_rain');
  b.setCondition('midday');
  assert.deepEqual(seeds,[.78,0]);
});

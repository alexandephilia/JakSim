import test from 'node:test';
import assert from 'node:assert/strict';
import { createHazardField } from '../src/disaster/hazard-field.js';
import { heatSupports } from '../src/disaster/fracture-support.js';
import { stepCitizenDisasterPhysics, resetCitizenDisasterPhysics } from '../src/sim/pedestrian/locomotion/disaster-physics.js';
import { evaluateCitizenDisasterReaction } from '../src/sim/pedestrian/cognition/disaster-brain.js';
import { commitCitizenTrauma } from '../src/sim/pedestrian/lifecycle/trauma.js';
import { HEALTH_CASUALTY } from '../src/sim/citizen-ledger.js';
import { ST_BOARDING_TRANSIT, ST_IN_VEHICLE, SURF_SOLID } from '../src/sim/pedestrian/contracts/states.js';
import { createPedestrianSpatialHash } from '../src/sim/pedestrian/spatial/spatial-hash.js';
import { createTransitHandoff } from '../src/sim/pedestrian/mobility/transit-handoff.js';
import { createTripTransactionManager } from '../src/sim/trip-transactions.js';
import { createTransitHalls } from '../src/sim/pedestrian/activities/transit-halls.js';
import { createActivityRunner } from '../src/sim/pedestrian/activities/activity-runner.js';
import { ST_INDOOR, ST_WAIT_GATE } from '../src/sim/pedestrian/contracts/states.js';
import { matchRailDoor, transitAccessOpen } from '../src/sim/pedestrian/mobility/transit-doors.js';
import { CitywideAffordanceRegistry, CANONICAL_RAIL_PORTALS } from '../src/sim/citywide-world-intelligence.js';
import { createCitizenLedger } from '../src/sim/citizen-ledger.js';
import { createWorldContext } from '../src/sim/world-context.js';

test('a rooftop fire stays above the street and a dominant fire cannot redirect a meteor impulse', () => {
  const fire = { x: 1, y: 32, z: 0, radius: 2 };
  const sim = { time: 1, ledger: { fires: [fire], impacts: [{ nuclear: true, x: 8000, z: 8000, reach: 100 }] },
    field(x,z,out) { out.p = 0.26; out.source = { id: 12, x: -8, z: 0 }; } };
  const field = createHazardField(sim), out = {};
  field.sampleHazard(0, 0, 0, out);
  assert.equal(out.fireHeat, 0);
  assert.equal(field.queryDestroyedZone(0,0), null);
  field.sampleHazard(0, 32, 0, out);
  assert.equal(out.eventId, 'fire');
  assert.equal(out.blastId, 'impact:12');
  const h = { x: 0, y: 32, z: 0 };
  assert.equal(stepCitizenDisasterPhysics(h, out, { disaster: sim }, null, 0.05), 'ballistic');
  assert.ok(h.x > 0);
  sim.field = null;
  field.sampleHazard(0,0,0,out);
  assert.equal(out.blastId, null);
  assert.equal(stepCitizenDisasterPhysics({x:0,y:0,z:0}, {thermalFlux:0.94}, {disaster:sim}, null, 0.05), 'burning');
});

test('fast blast cannot tunnel through a thin intervening wall', () => {
  const h = { x:0,y:0,z:0 };
  const nav = { sample(x,z,y,out) { out.surf = x > 0.3 && x < 0.7 ? SURF_SOLID : 0; } };
  stepCitizenDisasterPhysics(h, {overpressure:0.8,sourceX:-4,sourceZ:0}, {getGroundY:()=>0}, nav, 0.12);
  assert.ok(h.x <= 0.3 && h._physVx < 0);
});

test('late rain cannot erase accumulated injury, revive a casualty or duplicate the ledger transition', () => {
  const h = { id:1, x:0,y:0,z:0,citizenId:0,st:ST_BOARDING_TRANSIT };
  for (let i=0;i<120;i++) stepCitizenDisasterPhysics(h, i ? {} : {fireHeat:0.6}, {}, null, 0.1, i>=60 ? 1 : 0);
  assert.equal(h.healthState, HEALTH_CASUALTY);
  let count=0, aborted=0;
  const ledger = { healthState:[0], setCitizenHealth(i,s) { count++; this.healthState[i]=s; } };
  for(let i=0;i<100;i++) {
    assert.ok(evaluateCitizenDisasterReaction(h,{}, {}, 0.1, {}).isImmobilized);
    commitCitizenTrauma(h,'none',1,ledger,null,null,{abortBoarding(){aborted++;}});
  }
  assert.equal(count,1); assert.equal(aborted,1);
  resetCitizenDisasterPhysics(h);
  assert.equal(h._burnDose,0);
  assert.equal(evaluateCitizenDisasterReaction(h,{}, {}, 0.1, {}).active,false);
});

test('material, fire position and prior bearing loss determine the failed floor', () => {
  const block = material => ({ material, entity:{y0:0,rings:[[[0,0],[10,0],[10,10],[0,10]]]},
    pitch:3,floors:4,cutY:12,state:2,graph:{masks:[31,31,31,31],failedAt:-1} });
  const fire={x:1,y:7,z:1,intensity:1};
  assert.equal(heatSupports(block('concrete'),fire,7),null);
  const damaged=heatSupports(block('timber'),fire,7);
  assert.equal(damaged.cutY,12);
  assert.equal(damaged.graph.masks[1],31);
  assert.notEqual(damaged.thermalPath,heatSupports(block('timber'),{...fire,x:9},7).thermalPath);
  const weak=block('timber');
  weak.graph.masks=[31,31,16|damaged.thermalPath,16|damaged.thermalPath];
  const lost=heatSupports(weak,fire,7);
  assert.deepEqual(lost.graph.masks,[31,31,0,0]);
  assert.equal(lost.cutY,6); assert.equal(lost.state,3);
  assert.equal(heatSupports(lost,{...fire,intensity:0},90),null);
});

test('same-tick egress cannot use the escape exception to appear on another passenger', () => {
  const hash=createPedestrianSpatialHash();
  const q={active:true,x:0,y:8,z:0};
  hash.rebuild([q]);
  const self={x:0,y:8,z:0,st:ST_IN_VEHICLE};
  assert.equal(hash.hasBodyCollision(self,0.2,0,8,0.7),q);
  assert.equal(hash.hasBodyCollision(self,0.2,0,0,0.7),null);
});

test('boarding needs a reachable entrance and releases the door when fire cuts it off', () => {
  const tx=createTripTransactionManager();
  const portal={deckId:1,entryX:0,entryY:5,entryZ:0,doors:[{x:0,z:0,deckId:1}]};
  const d={id:4,dwell:5,x:0,z:0,doorOpen:true};
  const fires=[];
  const ctx={state:{BUS_DWELLS:[d]},tripTransactions:tx,disaster:{hazardField:createHazardField({ledger:{fires}})}};
  const m=createTransitHandoff({ctx,navWorld:{haltePortals:[portal]},stats:{},rng:()=>0.5});
  const h={id:1,x:0,y:0,z:0,goalType:'halte_tj',goalObj:portal};
  tx.beginBusFrame([d]); m.prepareArrivals([h]);
  assert.equal(m.tryBoardWaitingTransit(h),false);
  h.y=5; h.x=8;
  assert.equal(m.tryBoardWaitingTransit(h),false);
  h.x=0;
  assert.ok(m.tryBoardWaitingTransit(h));
  fires.push({x:0,y:5,z:0,radius:2});
  m.finishBoarding(h);
  assert.equal(tx.shouldHoldBusDwell(4),false);
  assert.equal(tx.passengerOwners.size,0);
});


for (const rail of [true,false]) test(`${rail?'station':'terminal'} uses one occupancy reservation before joining the departure queue`,()=>{
  const p={name:rail?'Stasiun Gambir (Pintu Barat Monas)':'Terminal Gambir',x:2,y:1,z:5};
  const v={name:rail?'Stasiun Gambir':'Terminal Gambir',doors:[{x:2,y:1,z:5}],aff:{id:7}};
  const nav={railPortals:rail?[p]:[],haltePortals:rail?[]:[p],isInCertifiedRegion:()=>true,
    sample(x,z,y,out){Object.assign(out,{walkable:true,y:1});}};
  const wCtx={hour:11}, stats={buildingEntries:0,buildingExits:0};
  let capacity=0, tripSlots=0;
  const ledger={insideAffId:[-1],enterBuilding(id,aff,time,stay,zone,options){
    assert.ok(Number.isFinite(stay) && stay>=12);
    assert.equal(options.wCtx,wCtx);
    if (!capacity) return false;
    this.insideAffId[id]=aff; capacity--; return true;
  },exitBuilding(id,displaced=false){
    assert.equal(displaced,false);
    if(!tripSlots) return null;
    this.insideAffId[id]=-1; capacity++; return v.aff;
  }};
  const deps={ctx:{},navWorld:nav,citizenLedger:ledger,wCtx,stats,rng:()=>0.5};
  const activities=createActivityRunner(deps),mobility=createTransitHandoff(deps);
  const halls=createTransitHalls({},nav,{venues:[v]},activities,mobility,ledger);
  const h={id:1,citizenId:0,x:2,y:1,z:5,goalType:rail?'rail_station':'halte_tj',goalObj:p};
  assert.ok(halls.arrive(h,0)); assert.ok(h.needsReplan); assert.equal(stats.buildingEntries,0);
  capacity=1; h.needsReplan=false;
  assert.ok(halls.arrive(h,1)); assert.equal(h.st,ST_INDOOR); assert.equal(ledger.insideAffId[0],7);
  assert.equal(activities.exitBuildingPortal(h,100),false); assert.equal(h.st,ST_INDOOR);
  tripSlots=1;
  assert.ok(activities.exitBuildingPortal(h,101)); assert.ok(halls.arrive(h,101,true));
  assert.equal(h.st,ST_WAIT_GATE); assert.equal(ledger.insideAffId[0],-1);
  assert.equal(stats.buildingEntries,1); assert.equal(stats.buildingExits,1);
});

test('an inward rift field never triggers an outward launch before gravity captures a citizen',()=>{
  const sim={ledger:{},field(x,z,out){out.p=0.58;out.source={id:'rift:7',x:0,z:0};}};
  const hz=createHazardField(sim).sampleHazard(2,0,0);
  const h={id:2,x:2,y:0,z:0};
  assert.equal(stepCitizenDisasterPhysics(h,hz,{},null,0.05),'none');
  evaluateCitizenDisasterReaction(h,hz,{},0.05,{});
  assert.notEqual(h._disState,'casualty');
  h._inVoidPull=true;
  assert.equal(stepCitizenDisasterPhysics(h,hz,{},null,0.05),'void_pull');
});

test('a matching rail service on a different deck cannot exchange passengers',()=>{
  const gate={verified:true,svc:'kai',platX:342,platZ:-778,yPlat:10.15};
  const train={service:'kai',doorSpots:[[342,0.24,-778,1,0]]};
  assert.equal(matchRailDoor(train,gate),null);
  train.doorSpots.push([345,10.2,-778,1,0]);
  assert.equal(matchRailDoor(train,gate),train.doorSpots[1]);
});


test('Gambir east gate uses the station ledger even if its building center has no walkable tile', () => {
  const registry = new CitywideAffordanceRegistry(100);
  registry.ingestTransit([], CANONICAL_RAIL_PORTALS);
  registry.addAffordance({kind:'home',x:300,z:-740,capacity:100,area:1200,name:'Home'});
  const ledger = createCitizenLedger({capacity:32,maxActiveSlots:32,registry});
  const wCtx = createWorldContext({hour:10.5});
  ledger.seedCitywide(registry,wCtx);
  const p = {id:'gambir_east',name:'Stasiun Gambir (Pintu Timur Merdeka Timur)',stationId:'gambir',
    x:394.75,z:-721.25,y:0.25,svc:'kai',verified:true};
  const nav = {railPortals:[p],isInCertifiedRegion:()=>true,
    sample(x,z,y,out){Object.assign(out,{walkable:true,y});}};
  const deps = {ctx:{},navWorld:nav,wCtx,stats:{buildingEntries:0,buildingExits:0},citizenLedger:ledger,rng:()=>0.5};
  const act = createActivityRunner(deps), mob = createTransitHandoff(deps);
  const halls = createTransitHalls(deps.ctx,nav,{venues:[]},act,mob,ledger);
  const h = {id:0,citizenId:0,x:p.x,y:p.y,z:p.z,goalObj:p,goalType:'rail_station'};
  assert.ok(halls.arrive(h,10));
  assert.equal(h.st,ST_INDOOR);
  assert.equal(ledger.insideAffId[0],registry.byOsmId.get('gambir'));
  assert.equal(ledger.nextEventT[0],10+h.stT);
  assert.ok(act.exitBuildingPortal(h,50));
  assert.ok(halls.arrive(h,50,true));
  assert.equal(h.st,ST_WAIT_GATE);
  assert.equal(ledger.insideAffId[0],-1);
});

test('a flash during launch keeps burning in flight and follows the same arc at different tick rates',()=>{
  function run(dt){
    const h={id:11,x:0,y:10.15,z:0};
    const shock={blastId:'impact:3',blastX:-5,blastZ:0,overpressure:0.28,thermalFlux:0.6};
    for(let i=0;i<Math.round(.4/dt);i++){
      assert.equal(stepCitizenDisasterPhysics(h,i?{}:shock,{},null,dt),'ballistic');
      assert.equal(h.disasterPose,'airborne_flail');
    }
    assert.ok(h._burningT>0 && Math.abs(h._burnDose-.4)<1e-6);
    return h;
  }
  const a=run(.1), b=run(.02);
  assert.ok(Math.abs(a.x-b.x)<1e-6 && Math.abs(a.y-b.y)<1e-6);
});

test('a wall at platform height retains the landing and reports only actual travel',()=>{
  const h={id:2,x:0,y:10.15,z:0,_physActive:true,_physVx:4,_physVy:-1,_physVz:0,_physBounces:1};
  const nav={sample(x,z,y,out){out.walkable=x===0;out.surf=x>0?SURF_SOLID:0;out.y=10.15;}};
  stepCitizenDisasterPhysics(h,{}, {},nav,.1);
  assert.equal(h.y,10.15);
  assert.equal(h._lastStepDist,0);
  assert.equal(h._physActive,false);
});

test('two separated small fires cannot pool their dose across the floor plate',()=>{
  const building={material:'timber',entity:{y0:0,rings:[[[0,0],[30,0],[30,30],[0,30]]]},
    pitch:3,floors:2,cutY:6,state:2,graph:{masks:[31,31],failedAt:-1}};
  const fire={x:3.6,y:4,z:3.6,radius:1,intensity:1};
  assert.equal(heatSupports(building,fire,3.5),null);
  assert.equal(heatSupports(building,{...fire,x:26.4},3.5),null);
  const damaged=heatSupports(building,fire,3);
  assert.ok(damaged.thermalPath);
  assert.equal(damaged.graph.masks[0],31);
  assert.equal(heatSupports(damaged,fire,20),null);
});

test('a clear street gate cannot admit passengers to a burning upper platform',()=>{
  const gate={x:322,z:-778,y:.24,platX:341.9,platZ:-778,yPlat:10.15,svc:'kai'};
  const fire={x:341.9,z:-778,y:10.15,radius:2,intensity:1};
  const ctx={disaster:{hazardField:createHazardField({time:1,ledger:{fires:[fire]}})}};
  assert.equal(transitAccessOpen(ctx,gate,true),false);
  fire.y=.24;
  assert.equal(transitAccessOpen(ctx,gate,true),true);
});

test('collapse respects oblique footprints, courtyard voids, cell boundaries and reset',()=>{
  const e={id:99,x0:0,x1:64,z0:0,z1:64,rings:[
    [[0,32],[32,0],[64,32],[32,64]],[[20,20],[44,20],[44,44],[20,44]]]};
  const entities=new Map([[99,{id:99,state:4,entity:e}]]);
  const f=createHazardField({ledger:{entities}});
  assert.equal(f.queryDestroyedZone(2,2),null);
  assert.equal(f.sampleHazard(32,0,32).collapseRisk,0);
  assert.equal(f.queryDestroyedZone(32,10).reason,'collapsed');
  assert.equal(f.queryDestroyedZone(32,20.4,.5).reason,'collapsed');
  assert.ok(f.sampleHazard(65,0,32).collapseRisk>0);
  entities.clear(); f.reset();
  assert.equal(f.sampleHazard(32,0,10).collapseRisk,0);
});

test('short obstruction query agrees with fire exposure across decks and excludes visual embers',()=>{
  const fire={x:0,z:0,y:12,radius:2};
  const f=createHazardField({ledger:{fires:[fire]}});
  assert.equal(f.fieldBlockedAt(0,0,.35,0),false);
  assert.equal(f.fieldBlockedAt(0,0,.35,12),true);
  fire.fuelKind='fire';
  assert.equal(f.fieldBlockedAt(0,0,.35,12),false);
});

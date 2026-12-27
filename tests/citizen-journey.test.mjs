import test from 'node:test';
import assert from 'node:assert/strict';
import { createCitizenLedger, LOC_INDOOR, LOC_WALK, TIER_MICRO } from '../src/sim/citizen-ledger.js';
import { ARCH_OFFICE, SpatialNavGraph } from '../src/sim/unified-agent-kernel.js';
import { CitywideAffordanceRegistry, AFF_HOME, AFF_OFFICE } from '../src/sim/citywide-world-intelligence.js';
import { stepCitizenJourneys } from '../src/sim/citizen-journey.js';

function fixture() {
  const registry = new CitywideAffordanceRegistry(256);
  const home = registry.addAffordance({osmId:'house',kind:AFF_HOME,x:0,y:0.24,z:0,capacity:5});
  const work = registry.addAffordance({osmId:'office',kind:AFF_OFFICE,x:80,y:0.24,z:0,capacity:5});
  const l = createCitizenLedger({capacity:64,maxActiveSlots:16,registry});
  l.count=1;
  l.arch[0]=ARCH_OFFICE;
  l.insideAffId[0]=-1;
  l.householdId[0]=0;
  l.households.homeAffId[0]=home;
  l.workAffId[0]=work;
  l.needsPacked[0]=0x00ff00ff;
  l.needComfort[0]=255;
  l.seed[0]=1000;
  while(l._isNightShiftCitizen(0)) l.seed[0]++;
  return {l,home,work};
}

const night = {hour:23.5,lateNight:1};
test('fractional deadlines survive repeated camera transfers without a new stay',()=>{
  const {l,home}=fixture();
  assert.ok(l.enterBuilding(0,home,0,17.49));
  for(let t=1;t<=16;t++){
    assert.ok(l.promoteCitizen(0,TIER_MICRO,t)>=0);
    assert.ok(l.demoteCitizen(0,t+0.1));
    assert.ok(Math.abs(l.nextEventT[0]-17.49)<0.001);
  }
  l.stepMacro(17.48,night);
  l.stepMacro(17.52,night);
  assert.ok(l.nextEventT[0]>17.52);
  assert.equal(l.insideAffId[0],home);
});

test('one citizen goes to work and travels back to the assigned home',()=>{
  const {l,home,work}=fixture();
  assert.ok(l.enterBuilding(0,home,0,12));
  let arrived=-1, departing=-1;
  for(let t=1;t<800;t++){
    l.stepMacro(t,arrived<0 ? {hour:10,dayMode:'work'} : night);
    assert.equal(l.indoorCount+l.inTripCount,1);
    if(l.insideAffId[0]===work && arrived<0) arrived=t;
    if(arrived>=0 && l.tripSlot[0]>=0 && departing<0) departing=t;
    if(departing>=0 && l.insideAffId[0]===home){
      assert.ok(departing>arrived && t>departing);
      assert.equal(l.completedTrips,2);
      return;
    }
  }
  assert.fail('missing round trip '+[arrived,departing,l.insideAffId[0],l.nextEventT[0]]);
});

test('rejected trips cannot teleport to housing or count as complete',()=>{
  const {l,home,work}=fixture();
  l.enterBuilding(0,work,0,12);
  l.stepMacro(12,night);
  assert.equal(l.destAffId[0],home);
  l.registry.items[home].destroyed=true;
  l.registry.items[work].destroyed=true;
  l.stepMacro(150,night);
  assert.equal(l.completedTrips,0);
  assert.equal(l.insideAffId[0],-1);
  l.registry.items[work].destroyed=false;
  l.stepMacro(220,{hour:10});
  assert.equal(l.insideAffId[0],-1);
  assert.ok(l.tripSlot[0]>=0);
});

test('ground tracking preserves decks and intentional waits, catches rotation across states',()=>{
  const {l,home,work}=fixture();
  l.promoteCitizen(0,TIER_MICRO,0);
  const p={citizenId:0,homeAffId:home,workAffId:work,st:'walk',healthState:0,locMode:LOC_WALK,seg:{kind:'deck'},mv:1,x:80,y:0.49,z:0};
  const ctx={citizenLedger:l,PEDS:[p],worldContext:night,state:{simT:0},sampleWalkSurfaceY:()=>0.24};
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.y,0.49);
  p.seg.kind='sidewalk';
  p.st='wait_xw';
  ctx.state.simT=6;
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p._journeyStalls,0);
  for(let t=7;t<=12;t++){
    p.st=t%2?'walk':'to_portal';
    p.yaw=t;
    ctx.state.simT=t;
    stepCitizenJourneys(ctx,0.1);
  }
  assert.equal(p.y,0.24);
  assert.equal(p.destAffId,home);
  assert.equal(p._journeyStalls,1);
  assert.ok(p._stuckT>=2.4);
  l.enterBuilding(0,home,12,35);
  assert.equal(l.nextEventT[0],47);
  l.writeCitizenFrom(0,{insideAffId:-1,locMode:LOC_WALK});
  assert.equal(l.insideAffId[0],home);
  assert.equal(l.locMode[0],LOC_INDOOR);
});

test('routing uses the shared walk graph and leaves a boarding passenger alone',()=>{
  const {l,home,work}=fixture();
  l.promoteCitizen(0,TIER_MICRO,0);
  const p={citizenId:0,homeAffId:home,workAffId:work,st:'walk',healthState:0,locMode:LOC_WALK,seg:{kind:'sidewalk',p0:[0,0],p1:[80,0]},mv:1,x:80,y:0.24,z:0,
    wpX:new Float32Array(8),wpZ:new Float32Array(8),tripMode:'transit_tj',transitPlan:{boardDeckId:1},destAffId:work};
  const ctx={citizenLedger:l,PEDS:[p],worldContext:night,state:{simT:0},
    WALK_3D_NAV:{nodes:[{x:80,z:0},{x:48,z:22},{x:0,z:0}]},
    localCrowdNav:{findNearestNode:x=>x===80?0:2,findPath:(a,b,opts)=>{
      assert.equal(opts.avoidJaywalk,true);
      return [a,1,b];
    }}};
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.destAffId,work);
  p.tripMode=null;
  p.transitPlan=null;
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.wpLen,2);
  assert.equal(p.wpZ[0],22);
  assert.equal(p.d,-1);
  assert.equal(p.destAffId,home);
});

test('rescheduling earlier after promotion cannot leave the old bucket linked',()=>{
  const {l,home}=fixture();
  l.enterBuilding(0,home,0,1800);
  l.promoteCitizen(0,TIER_MICRO,1);
  l.demoteCitizen(0,1,{st:'inside_portal',stT:13,insideAffId:home});
  l.stepMacro(14,night);
  assert.ok(l.nextEventT[0]>14 && l.nextEventT[0]<1800);
  assert.equal(l._wheelHead.filter(id=>id===0).length,1);
});

test('a full travel pool cannot lose an indoor citizen on departure',()=>{
  const {l,home}=fixture();
  l.enterBuilding(0,home,0,12);
  l.trips._freeTop=0;
  assert.equal(l.exitBuilding(0),null);
  assert.equal(l.indoorCount,1);
  assert.equal(l.insideAffId[0],home);
  assert.equal(l.inTripCount,0);
});

test('door clearance is followed by a physical approach to the sidewalk, never over a road',()=>{
  const {l}=fixture();
  l.promoteCitizen(0,TIER_MICRO,0);
  const door={id:1,x:0,y:0.24,z:0,outX:1,outZ:0};
  const p={citizenId:0,healthState:0,locMode:LOC_WALK,st:'from_portal',stT:1,portal:door,_exitPortal:{},x:1,y:0.24,z:0,s:2,
    seg:{kind:'sw',pl:{L:20,atInto(s,out){out[0]=22;out[1]=0;}}}};
  const ctx={citizenLedger:l,PEDS:[p],state:{simT:2},worldContext:night,roadNear:x=>x>10,localCrowdNav:{findNearestNode:()=>-1,measureStaticClearance:()=>1}};
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.portal,door);
  ctx.roadNear=()=>false;
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.x,1);
  assert.equal(door.outX,1);
  assert.equal(p.portal.outX,22);
  assert.ok(p.stT>18);
});

test('displaced residents remain accounted for even with a saturated travel pool',()=>{
  const {l,home}=fixture();
  l.enterBuilding(0,home,0,12);
  const free=l.trips._freeTop;
  l.trips._freeTop=0;
  l.onBuildingDamaged(home,2,0,0,1,[0]);
  assert.equal(l.insideAffId[0],-1);
  assert.equal(l.indoorCount,0);
  assert.equal(l.inTripCount,1);
  l.trips._freeTop=free;
  l.stepMacro(2,night);
  assert.ok(l.tripSlot[0]>=0);
  assert.equal(l.inTripCount,1);
});

test('a blocked door approach selects a real sidewalk edge on the same side, never a stitch or deck',()=>{
  const {l}=fixture();
  l.promoteCitizen(0,TIER_MICRO,0);
  const graph=new SpatialNavGraph();
  for (const [x,y,kind] of [[2,0.24,'stitch'],[3,4,'walk'],[7,0.24,'walk']]){
    const a=graph.addNode(x,y,-12), b=graph.addNode(x,y,12);
    graph.addEdge(a,b,kind,true);
  }
  const p={citizenId:0,healthState:0,locMode:LOC_WALK,st:'from_portal',stT:1,
    portal:{id:1,x:0,y:0.24,z:0,outX:1,outZ:0},_exitPortal:{},x:1,y:0.24,z:0,s:2,
    seg:{kind:'sw',pl:{L:20,atInto(s,out){out[0]=22;out[1]=0;}}}};
  const ctx={citizenLedger:l,PEDS:[p],state:{simT:2},worldContext:night,WALK_3D_NAV:graph,
    roadNear:x=>x>10,localCrowdNav:{measureStaticClearance:()=>1}};
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.portal.outX,7);
  assert.equal(p.portal.outZ,0);
  assert.equal(p.x,1);
});

test('a lateral pass off a landing steers back to support without dropping to street level',()=>{
  const {l}=fixture();
  l.promoteCitizen(0,TIER_MICRO,0);
  const p={citizenId:0,healthState:0,locMode:LOC_WALK,st:'walk',lat:1.6,x:-452.3,y:2.97,z:444.9,s:1,
    seg:{kind:'foot',pl:{L:40,atInto(s,out){out[0]=-450.7;out[1]=444.9;}}}};
  const ctx={citizenLedger:l,PEDS:[p],state:{simT:2},worldContext:{hour:10},
    sampleWalkSurfaceY:x=>x>=-451.2?2.97:0.24,localCrowdNav:{measureStaticClearance:()=>1}};
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.y,2.97);
  assert.ok(p.lat<1.6 && p.lat>1.3);
  assert.equal(p._avoidLat,p.lat);
});

test('a long disconnected exit advances via a checked local detour, never a position assignment',()=>{
  const {l}=fixture();
  l.promoteCitizen(0,TIER_MICRO,0);
  const p={citizenId:0,healthState:0,locMode:LOC_WALK,st:'from_portal',stT:1,
    portal:{id:1,x:0,y:0.24,z:0,outX:1,outZ:0},_exitPortal:{},x:1,y:0.24,z:0,s:2,
    seg:{kind:'sw',pl:{L:20,atInto(s,out){out[0]=205;out[1]=0;}}}};
  const ctx={citizenLedger:l,PEDS:[p],state:{simT:2},worldContext:night,roadNear:x=>x>10,
    localCrowdNav:{measureStaticClearance:()=>1,findLocalDetourInto(out,x,y,z,gx,gz,r,avoid){
      assert.equal(avoid(12,0),true);
      Object.assign(out,{found:true,wx:4,wz:1,goalDist:201.1});
    }}};
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.x,1);
  assert.equal(p.portal.outX,4);
  assert.equal(p.portal.outZ,1);
});

test('a scheduled night worker can enter the assigned office after hours, never during a hard closure',()=>{
  const {l,home,work}=fixture();
  l._setTrait(0,4,255);
  const office=l.registry.items[work];
  office._schedClosed=true;
  office.isClosed=true;
  l.enterBuilding(0,home,0,12);
  l.stepMacro(12,night);
  assert.equal(l.destAffId[0],work);
  l.stepMacro(100,night);
  assert.equal(l.insideAffId[0],work);
  l.exitBuilding(0);
  office._schedClosed=false;
  assert.equal(l.enterBuilding(0,work,110,50),false);
});

test('night access does not bypass capacity, hazards or admission for other citizens', () => {
  for (const blocked of ['destroyed', 'burning', 'contaminated', 'blackout', 'full']) {
    const { l, home, work } = fixture();
    const office = l.registry.items[work];
    if (blocked === 'full') {
      office.capacity = 1;
      assert.equal(l.registry.enterBuilding(98, work), true);
    }
    office.isClosed = office._schedClosed = true;
    l._setTrait(0, 4, 255);
    assert.equal(l.registry.enterBuilding(99, work), false);
    assert.equal(l.enterBuilding(0, home, 0, 12), true);
    if (blocked !== 'full') office[blocked] = true;
    assert.equal(l.enterBuilding(0, work, 11, 80), false, blocked);
    assert.equal(l.insideAffId[0], home);
    assert.equal(office.isClosed, true);
  }
});

test('a sleeping citizen stays inside and leaves on the morning clock with the same identity',()=>{
  const {l,home,work}=fixture();
  l.promoteCitizen(0,TIER_MICRO,0);
  l.enterBuilding(0,home,0,12);
  const p={citizenId:0,healthState:0,locMode:LOC_INDOOR,st:'inside_portal',homeAffId:home,workAffId:work,stT:0.05};
  const ctx={citizenLedger:l,PEDS:[p],state:{simT:12},worldContext:night};
  stepCitizenJourneys(ctx,0.1);
  assert.ok(p.stT>10);
  ctx.worldContext={hour:10,dayMode:'work'};
  ctx.state.simT=15;
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p._journeyTarget,work);
  assert.ok(p.stT<=1);
  assert.equal(l.insideAffId[0],home);
  assert.equal(l.exitBuilding(0).id,home);
  p.st='walk';
  p.locMode=LOC_WALK;
  p.seg={kind:'sw'};
  stepCitizenJourneys(ctx,0.1);
  assert.equal(p.destAffId,work);
  assert.equal(p.citizenId,0);
  assert.equal(l.inTripCount,1);
});

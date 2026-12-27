import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduledRoadAccess} from '../src/sim/spatial/turn-schedule.js';
import {roadTransitionAllows} from '../src/sim/spatial/road-access-policy.js';
import {createJunctionLaneConnectorSystem,ringForkBlocker,ringCrossingHold} from '../src/sim/traffic/routing/lane-connectors.js';

test('busway crossing protects the outer curb and articulated tail without stopping a committed bus',()=>{
  const dims={bus:{front:4.95,rear:14.65},car:{front:2.38,rear:2.38}};
  const ring={_isRoundaboutRing:true,b:'HI',r:{w:10.2},pl:{L:40,p:[[-40,0],[0,0]]},veh:[[]]};
  const busway={bus:true,b:'HI',r:{w:3.6},pl:{L:40,p:[[0,-40],[0,0]]},veh:[[]]};
  const out={_inEdges:[ring,busway],veh:[[]]};
  ring.out=busway.out=[out];
  const bus={e:busway,nx:out,uid:53,s:24,v:3,type:'bus'};
  const car={e:ring,nx:out,uid:1096,s:30,v:6,type:'car'};
  busway.veh[0].push(bus);
  ring.veh[0].push(car);
  const hold=ringCrossingHold(bus,dims);
  assert.equal(hold.blocker,1096);
  assert.ok(hold.stop+dims.bus.front<40-5.1);
  assert.equal(ringCrossingHold(car,dims),null);
  bus.s=32;
  assert.equal(ringCrossingHold(bus,dims),null);
  assert.equal(ringCrossingHold(car,dims).blocker,53);
  busway.veh[0].pop();
  bus.prevE=busway;
  bus.s=19;
  out.veh[0].push(bus);
  assert.equal(ringCrossingHold(car,dims).blocker,53);
  bus.s=21;
  assert.equal(ringCrossingHold(car,dims),null);
  const following={...bus,e:busway,s:14,uid:26};
  car.nx={_isRoundaboutRing:true};
  car.v=0;
  car.s=34;
  assert.equal(ringCrossingHold(following,dims).blocker,car.uid);
  bus.s=30;
  assert.equal(ringCrossingHold(following,dims),null);
  busway.veh[0].push({...bus,s:38});
  assert.equal(ringCrossingHold(following,dims).blocker,car.uid);
  busway.veh[0].pop();
  car.nx=out;
  busway.b='bridge';
  bus.s=0;
  assert.equal(ringCrossingHold(car,dims),null);
});

test('roundabout exit conflict follows LHT lane order, rear clearance and actual origin',()=>{
  const ring={_isRoundaboutRing:true,veh:[[],[],[]]},exit={veh:[[],[]]};
  const e={_isRoundaboutRing:true,lanes:[0,1,2],lw:3.4,out:[exit,ring]};
  const dimensions={moto:{rear:1},car:{rear:2.4}};
  for(let through=0;through<3;through++)for(let leaving=0;leaving<3;leaving++){
    const car={e,lane:leaving,type:'car',prevLane:leaving,prevE:e,s:6.57};
    const bike={e,lane:through,type:'moto',prevLane:through,prevE:e,s:5.41};
    ring.veh[through].push(bike);
    exit.veh[1].push(car);
    assert.equal(ringForkBlocker(car,exit,dimensions),through<=leaving?bike:null);
    assert.equal(ringForkBlocker(bike,ring,dimensions),through<=leaving?car:null);
    car.prevE={};
    assert.equal(ringForkBlocker(bike,ring,dimensions),null);
    bike.s=12;
    assert.equal(ringForkBlocker(car,exit,dimensions),null);
    ring.veh[through].pop();
    exit.veh[1].pop();
  }
});

function setup(rules=[],count=5){
  const ctx={ENV:{hour:8},worldContext:{weekdayIndex:0}};
  const access=scheduledRoadAccess(rules,ctx,{});
  const edges=Array.from({length:count},(_,i)=>({
    i,r:{id:`w${i}`,c:'primary'},out:[],midX:i*20,midZ:0,
    pl:{L:20,at:()=>[i*20+10,0],atInto:(d,out)=>{out[2]=1;out[3]=0;}}
  }));
  for(let i=1;i<count;i++)edges[i-1].out.push(edges[i]);
  const driver={type:'car',e:edges[0]};
  const planner=createJunctionLaneConnectorSystem({edges,plannedTurn:access.plannedTurn,
    canUseEdge:(type,to,purpose,from)=>roadTransitionAllows(from,to,type)});
  function route(maxHops=count){
    const plan={ids:[]};
    planner.planOdRoute(driver.e,edges.at(-1).midX,0,driver.type,plan,{driver,maxHops,goalRadiusM:1});
    return plan.ids;
  }
  return {ctx,edges,driver,route,access};
}
test('a terminal destination is reachable and a bounded plan starts at the actual next edge',()=>{
  const {route}=setup([],25);
  assert.deepEqual(route(3),[1,2,3]);
  assert.equal(route().at(-1),24);
});
test('approach-specific vehicle exceptions survive route planning',()=>{
  const {edges,driver,route}=setup();
  edges[1]._modalTurns=new Map([[2,new Set(['car'])]]);
  edges[1].out.push(edges[3]);
  assert.deepEqual(route(),[1,3,4]);
  driver.type='bus';
  edges[1].out.pop();
  assert.deepEqual(route(),[1,2,3,4]);
});
test('the planner evaluates scheduled restrictions beyond the first turn',()=>{
  const {ctx,route}=setup([{from:'w1',to:'w2',via:'n1',viaXZ:[30,0],
    sourceRules:{'restriction:conditional':'no_left_turn @ (Mo-Fr 07:00-09:00)'}}]);
  assert.deepEqual(route(),[1]);
  ctx.ENV.hour=9;
  assert.deepEqual(route(),[1,2,3,4]);
});
test('a longer legal approach survives a cheaper restricted merge across split via edges',()=>{
  const {edges,route,driver}=setup([{from:'w1',via:'w3',to:'w5',kind:'no_right_turn'}],6);
  edges[4].r.sourceWay='w3';
  edges[0].out.push(edges[2]);
  edges[1].out=[edges[3]];
  edges[2].pl.L=120;
  assert.deepEqual(route(),[2,3,4,5]);
  assert.deepEqual(route(2),[2,3]);
  edges[2]._cut=true;
  assert.deepEqual(route(),[1,3,4]);
  assert.equal(driver.e,edges[0]);
});
test('a via-way preview respects committed history without mutating it',()=>{
  const {edges,driver,route,access}=setup([{from:'w0',via:'w1',viaMembers:['w1','w2'],to:'w3',kind:'no_right_turn'}]);
  assert.deepEqual(route(),[1,2]);
  assert.equal(driver.e,edges[0]);
  access.commitTurn(driver,edges[1]);driver.e=edges[1];
  assert.deepEqual(route(),[2]);
  assert.deepEqual(route(),[2]);
  access.commitTurn(driver,edges[2]);driver.e=edges[2];
  assert.equal(access.legalTurn(driver,edges[3]),false);
  assert.equal(access.legalTurn({type:'car',e:edges[2]},edges[3]),true);
});

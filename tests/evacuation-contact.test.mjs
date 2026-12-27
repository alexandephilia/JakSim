import test from 'node:test';
import assert from 'node:assert/strict';
import {createEscapeRouter} from '../src/sim/pedestrian/navigation/escape-route.js';
import {evaluateCitizenDisasterReaction} from '../src/sim/pedestrian/cognition/disaster-brain.js';
import {evacuationTurn} from '../src/disaster/evacuation-turn.js';
import {INTENT_EVACUATE} from '../src/sim/pedestrian/contracts/states.js';
import {SURF_CARRIAGEWAY,SURF_SIDEWALK} from '../src/sim/pedestrian/contracts/states.js';
import {createMotionCommitter} from '../src/sim/pedestrian/locomotion/motion-commit.js';
import {applyLocalCover} from '../src/sim/pedestrian/cognition/blast-reflex.js';

test('only surviving walls between the pedestrian and blast attenuate local pressure',()=>{
  const wall={id:7,y0:0,y1:6,rings:[[[2,-1],[4,-1],[4,1],[2,1]]]};
  const entities=new Map(),sim={ledger:{entities},query:()=>[wall]};
  const pressure=(x,y=0)=>{
    const haz={blastX:x,blastZ:0,blastId:'impact:7',overpressure:.4};
    applyLocalCover({x:0,y,z:0},haz,sim);
    return haz.overpressure;
  };
  assert.ok(pressure(9)<.24);
  assert.equal(pressure(-9),.4);
  assert.equal(pressure(9,8),.4);
  entities.set(7,{cutY:.5});
  assert.equal(pressure(9),.4);
});

const actor=()=>({id:12,x:0,y:0,z:0,yaw:0,wpX:new Float64Array(64),wpZ:new Float64Array(64),
  wpLen:1,wpIdx:0,intentKind:INTENT_EVACUATE});
test('blast landing permits only progressive road egress and never bypasses traffic',()=>{
  const navWorld={isInCertifiedRegion:()=>true,sample(x,z,y,o){
    o.y=0;o.isRoad=x<2;o.walkable=!o.isRoad;o.surf=o.isRoad?SURF_CARRIAGEWAY:SURF_SIDEWALK;
  },findNearestWalkable(x,z,r,c,o){Object.assign(o,{found:true,x:2.4,z:0,y:0});}};
  let hit=true;
  const localCrowdNav={queryVehicleBlock:()=>({hit})};
  const router=createEscapeRouter({},navWorld,localCrowdNav,null,{}),h=actor();
  const mover=createMotionCommitter({navWorld,localCrowdNav});
  const step=x=>mover.commitStep(h,x,0,.92,.1,true);
  h.turnAccum=h.blockedT=0; h._checkLanding=true;h.intentKind='commute';
  router.update(h,{speedCap:.92},.1,0);
  assert.ok(h._roadExit && h._escapePath);
  assert.equal(step(1),false);
  hit=false;
  assert.equal(step(-1),false);
  for(let i=0;i<22;i++){
    assert.equal(step(1),true);
    router.update(h,{speedCap:.92},.1,i*.1);
    assert.ok(h._lastStepDist<=.09201);
  }
  assert.ok(!h._roadExit && h.x>=2);
  assert.equal(step(-1),false);
  assert.ok(h.x>=2);
});
test('net progress watchdog routes out of a U even when every individual step succeeds',()=>{
  const nav={isInCertifiedRegion:()=>true,sample(x,z,y,o){
    o.walkable=!(x>-3 && x<1 && Math.abs(z)>.65 && Math.abs(z)<1.5) && !(x>.55 && x<1.2 && Math.abs(z)<1.5);
    o.y=z< -2 ? 9:0;
  }};
  const ctx={disaster:{blocked:(x,z)=>x>2 && z<2}};
  const router=createEscapeRouter(ctx,nav,null,null,{}),h=actor();
  for(let i=0;i<18;i++){
    h.x=(i%2)*.1;h.turnAccum=i*.5;
    router.beginTick();router.update(h,{speedCap:3,fleeDirX:1,fleeDirZ:0},.1,i*.1);
  }
  assert.ok(h._escapePath && h.wpX[0]<=-3 && h.goalX>2 && h.goalZ>=2);
  let x=h.x,z=h.z;
  for(let i=0;i<h.wpLen;i++){
    const o={};
    for(let j=1;j<=100;j++){
      const u=x+(h.wpX[i]-x)*j/100,v=z+(h.wpZ[i]-z)*j/100;
      nav.sample(u,v,0,o);
      assert.ok(o.walkable && !ctx.disaster.blocked(u,v) && o.y===0);
    }
    x=h.wpX[i]; z=h.wpZ[i];
  }
});
test('bounded rescue planning never invents a route through a sealed wall',()=>{
  let reads=0;
  const r=createEscapeRouter({}, {isInCertifiedRegion:()=>true,sample(x,z,y,o){reads++;o.walkable=false;}},null,null,{});
  r.beginTick();
  for(let i=0;i<100;i++)assert.equal(r.plan(actor(),1,0),false);
  assert.equal(reads,12);
});
test('pressure front triggers one short reflex, oriented by exposure and motion',()=>{
  const out={},poses=new Set();
  for(const [speed,p] of [[0,.046],[0,.1],[3,.12],[3,.21]]){
    const h={...actor(),speed};
    const hazard={blastId:'impact:1',overpressure:p,sourceX:-4,sourceZ:0};
    evaluateCitizenDisasterReaction(h,hazard,{},.05,out);
    poses.add(out.pose);
    assert.equal(out.fleeDirX,1);
    for(let i=0;i<50;i++)evaluateCitizenDisasterReaction(h,{}, {},.05,out);
    assert.ok(!out.isImmobilized);
  }
  assert.deepEqual(poses,new Set(['quake_brace','duck_cover','stumble','fall_prone']));
});
test('outward junction choice respects lane, field, cut, congestion and dispatch constraints',()=>{
  const edge=(x,z)=>({lanes:[{}],pl:{L:30,atInto(s,o){o[0]=x;o[1]=z;}}});
  const e=edge(10,0),a=edge(40,0),b=edge(10,30),c=edge(-5,0);
  e.out=[a,b,c]; const v={e},s=new Float64Array(4);
  const pick=()=>evacuationTurn(v,{x:0,z:0},k=>!k.illegal,k=>k.fire,s);
  assert.equal(pick(),a);
  a._vehCnt=18; assert.equal(pick(),b);
  a._vehCnt=0;a.fire=true;assert.equal(pick(),b);
  b._cut=true;assert.equal(pick(),null);
  a.fire=false;a.illegal=true;assert.equal(pick(),null);
  a.illegal=false;v._routeOverride={};assert.equal(pick(),null);
});

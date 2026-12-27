import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createEscapeRouter} from '../src/sim/pedestrian/navigation/escape-route.js';
import {createGoalArrival} from '../src/sim/pedestrian/activities/activity-runner.js';
import {createContactMarks} from '../src/sim/pedestrian/rendering/contact-marks.js';
import {createImpactJoints,settleCitizen} from '../src/sim/pedestrian/locomotion/impact-joints.js';
import {PRESENTER_WORLD_SCALE} from '../src/sim/pedestrian/locomotion/gait-physics.js';

test('local approaches cannot cross a road or count as a completed trip',()=>{
  const router=createEscapeRouter({},{
    isInCertifiedRegion:()=>true,
    sample(x,z,y,s){s.walkable=true;s.isRoad=x>=1;s.y=y;}
  });
  const h={x:0,y:0,z:0,id:1,yaw:0,wpX:[],wpZ:[],tripsDone:0,needsReplan:true};
  router.beginTick();
  assert.ok(router.approach(h,1));
  assert.ok(h.goalX<1 && Math.abs(h.goalZ)>2);
  assert.equal(h.tripsDone,0);
  assert.equal(h.goalType,'approach');
  assert.equal(h.needsReplan,false);
  createGoalArrival()(h,4);
  assert.equal(h.tripsDone,0);
  assert.equal(h.needsReplan,true);
});

test('a blocked straight approach retries around a bend without entering evacuation',()=>{
  const router=createEscapeRouter({},{
    isInCertifiedRegion:()=>true,
    sample(x,z,y,s){
      s.walkable=(Math.abs(z)<.2 && x>=0 && x<=1.3) || (Math.abs(x-1.2)<.2 && z>=0);
      s.y=y;
    }
  });
  const h={x:0,y:0,z:0,id:3,yaw:0,wpX:[],wpZ:[],intentKind:'commute'};
  router.beginTick();
  assert.equal(router.approach(h,1),false);
  router.beginTick();
  assert.equal(router.approach(h,2),true);
  assert.equal(h.wpLen,2);
  assert.equal(h.wpX[0],1.2);
  assert.equal(h.wpZ[0],0);
  assert.equal(h.intentKind,'commute');
  assert.ok(!h._escapePath);
});

test('an airborne foot can clear terrain without changing the flight trajectory or leaking lift to a new owner',()=>{
  const rig=createImpactJoints(1),ctx={getGroundY:()=>0};
  const h={active:true,x:0,y:-.35,z:0,_physActive:true,yaw:0};
  rig.step(h,h,1/60,null,ctx);
  assert.ok(h._impactRig.lift>0);
  assert.equal(h.y,-.35);
  h.active=false;rig.begin();
  const next={...h,y:8,active:true};
  rig.step(next,next,1/60,null,ctx);
  assert.equal(next._impactRig.lift,0);
});

test('scaled head clears sloped platform under combined pitch, yaw and roll',()=>{
  const ctx={getGroundY:()=>-4};
  const deck=(x,z)=>5+.21*x-.12*z;
  const nav={sample(x,z,y,s){s.y=deck(x,z);s.walkable=true;}};
  for(let i=0;i<16;i++){
    const h={x:0,y:5,z:0,yaw:i*.43,tumbleRoll:i*.3,tumblePitch:i*.55,scaleX:1.18,scaleY:.84,scaleZ:1.1};
    for(let j=0;j<90;j++){
      settleCitizen(h,1/60,ctx,nav);
      const {pitch:p,roll:r,q,height}=h._fallen;
      const k=PRESENTER_WORLD_SCALE;
      const x=-k*h.scaleX*(.56*Math.sin(q[8])+.14*Math.sin(q[8]+q[9]));
      const y=k*h.scaleY*(.56*Math.cos(q[8])+.14*Math.cos(q[8]+q[9]));
      const u=x*Math.cos(p)-y*Math.sin(p),v=x*Math.sin(p)+y*Math.cos(p);
      const wx=u*Math.cos(h.yaw)+v*Math.sin(r)*Math.sin(h.yaw);
      const wz=-u*Math.sin(h.yaw)+v*Math.sin(r)*Math.cos(h.yaw);
      const wy=5+k*h.scaleY*height+v*Math.cos(r);
      assert.ok(wy-deck(wx,wz)>=.12*k*h.scaleY-1e-6);
    }
  }
});

test('impact spray follows velocity, returns to the deck, clears and resets',()=>{
  const scene=new Scene(),marks=createContactMarks({scene,getGroundY:()=>0});
  const h={id:3,x:0,y:8,z:0,_impactDose:1,_injuryZone:'head',_contactVx:14,_contactSpeed:18};
  marks.stamp(h,2);
  marks.age(2.1);
  const spray=scene.children[1];
  assert.equal(spray.count,20);
  for(let i=0;i<spray.count;i++){
    assert.ok(spray.instanceMatrix.array[16*i+12]>0);
    assert.ok(spray.instanceMatrix.array[16*i+13]>8);
  }
  marks.age(3.3);
  assert.equal(spray.count,0);
  marks.stamp(h,4);
  marks.clearDisc(0,0,2);
  marks.age(4.1);
  assert.equal(spray.count,0);
  marks.stamp(h,5);
  marks.reset();
  marks.age(5.1);
  assert.equal(spray.count,0);
  marks.dispose();
  assert.equal(scene.children.length,0);
});

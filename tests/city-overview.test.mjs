import { createTileStreamManager } from '../src/world/tile-stream-manager.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, OrthographicCamera, Vector3 } from 'three';
import { overviewPose, detailBudget, activationBudget } from '../src/core/city-overview.js';
import { createPredictiveWorldStreamer } from '../src/core/world-streamer.js';
import { createArchitectureLOD } from '../src/world/buildings/architecture-lod.js';
import { initEnvBenchmark } from '../src/core/env-benchmark.js';

const bounds = {SX0:-4450, SX1:1185, SZ0:-1985, SZ1:7150};
const cfg = {pitch:Math.atan(1 / Math.SQRT2), frustumH:900};

test('fixed opening fits the full slab on desktop and portrait screens', () => {
  for (const aspect of [390/844, 924/893, 16/9, 21/9]) {
    const {x,z,yaw,zoom,proj} = overviewPose(bounds, cfg, aspect);
    assert.equal(proj, 0);
    const cam = new OrthographicCamera(-450*aspect,450*aspect,450,-450,1,20000);
    cam.zoom = zoom;
    cam.position.set(x+8000*Math.sin(yaw),8000*Math.tan(cfg.pitch),z+8000*Math.cos(yaw));
    cam.lookAt(x,0,z);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    for (const X of [bounds.SX0,bounds.SX1]) for (const Z of [bounds.SZ0,bounds.SZ1]) {
      for (const Y of [-26,420]) {
        const p = new Vector3(X,Y,Z).project(cam);
        assert.ok(Math.abs(p.x)<=1 && Math.abs(p.y)<=1 && Math.abs(p.z)<=1);
      }
    }
  }
});

test('overview prefetches code, defers builds at rest, then admits only nearby detail', async () => {
  const builds = [], loads = [];
  const streamer = createPredictiveWorldStreamer({
    citywide: true,
    regions: ['a','b'].map((id,i)=>({id,bundle:'south',cx:i*4000,cz:0,r:100,tasks:[id]})),
    loadBundle: async bundle => {
      loads.push(bundle);
      return ['a','b'].map(id=>[id,()=>builds.push(id)]);
    },
    buildTask: async (id,key,run)=>run(),
    flushSubzone: async ()=>{}
  });
  const frame = async (zoom, t) => {
    streamer.update(0,0,zoom,t);
    await new Promise(resolve=>setImmediate(resolve));
  };
  await frame(.13,100);
  await frame(.13,1500);
  await frame(.63,3000);
  assert.deepEqual(loads,['south']);
  assert.deepEqual(builds,[]);
  await frame(.70,4000);
  await frame(1.5,5000);
  assert.deepEqual(builds,['a']);
  await frame(.10,6000);
  streamer.requestRegion('b',true);
  await frame(.10,7000);
  assert.deepEqual(builds,['a','b']);
});

test('expired upload deadline keeps the skyline until replacement is affordable',()=>{
  assert.equal(detailBudget(5,false),3.6);
  assert.equal(detailBudget(5,true),1.8);
  assert.equal(detailBudget(1.2,true),1.2);
  assert.equal(activationBudget(1.2,1.8),0);
  const lod=createArchitectureLOD({state:{},SX0:0,SZ0:0});
  const far=new Mesh(), near=new Mesh();
  far.userData.uploaded=true;
  lod.register('0,0','far',far);
  lod.register('0,0','near',near);
  lod.commit(false,true,210,210,100,()=>true);
  lod.commit(false,false,210,210,100,()=>assert.fail('late upload'),3,0);
  assert.ok(far.visible && !near.visible && lod.canPresent());
  lod.commit(false,false,210,210,100,()=>true,1,Infinity);
  assert.ok(!far.visible && near.visible && lod.canPresent());
});

test('benchmark jumps directly to each district and returns to the same overview',()=>{
  const CAM={cur:{},goal:{}};
  const api=initEnvBenchmark({...bounds,CAM,CFG:cfg,toXZ:()=>assert.fail('unexpected fallback')});
  const initial=api.setView('citywide','citywide').view;
  for(const id of ['west_grogol_roxy','south_senayan_gbk','south_semanggi_scbd','south_blokm_jaksel']){
    const {slice}=api.setView(id,'isometric');
    assert.equal(slice.id,id);
    assert.equal(CAM.cur.x,slice.cx);
    assert.equal(CAM.cur.z,slice.cz);
    assert.deepEqual(CAM.cur,CAM.goal);
  }
  api.setView('citywide','citywide');
  assert.deepEqual(CAM.cur,initial);
  assert.deepEqual(CAM.goal,initial);
});


test('spare frame time cannot drain distant desktop shells until the camera arrives',()=>{
  const tiles=createTileStreamManager({state:{}});
  const built=[];
  for(const x of [0,400,3000]) tiles.enqueueTask(String(x),x,0,120,()=>built.push(x));
  assert.equal(tiles.pump(0,0,100,300),2);
  assert.equal(tiles.pump(0,0,100,300),0);
  assert.equal(tiles.pendingCount,1);
  assert.equal(tiles.pump(3000,0,100,300),1);
  assert.deepEqual(built,[0,400,3000]);
});

test('benchmark separates presented frames from callbacks, times effects without the scene and counts overruns', async t=>{
  const state={presentedFrame:0,streamSpentMs:0,streamCapMs:1.8};
  const AQ={passGpuMs:{scene:11,grade:3,bloom:1,taa:2,cityShadow:4,post:17,gi:0.5}};
  const api=initEnvBenchmark({state,AQ,citywide:true});
  const old=globalThis.requestAnimationFrame;
  t.after(()=>{if(old)globalThis.requestAnimationFrame=old;else delete globalThis.requestAnimationFrame;});
  let i=0;
  globalThis.requestAnimationFrame=cb=>{
    state.presentedFrame=Math.floor(i/2);
    state.streamSpentMs=i===3?2.1:1.2;
    cb(i++*10);
  };
  const m=await api.measureFrames(4);
  assert.deepEqual([m.fps,m.presentedFps,m.effectsGpuMs,m.streamP95Ms,m.overruns],[100,50,6,2.1,1]);
  AQ.passGpuMs={post:17};
  assert.equal(api.snapshotMetrics().effectsGpuMs,null);
});

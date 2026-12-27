import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { BoxGeometry, Group, InstancedMesh, Mesh, Scene, OrthographicCamera } from 'three';
import { createArchitectureUpload } from '../src/engine/architecture-upload.js';
import { createArchitectureLOD, createRegionActivation } from '../src/world/buildings/architecture-lod.js';
import { SkyGB } from '../src/world/buildings/overview-skyline.js';
import { createDamageView } from '../src/disaster/damage-view.js';
import { damageUniforms } from '../src/disaster/damage-gpu.js';
import { createResourceRegistry } from '../src/core/resource-registry.js';
import { decodeSitePage, appendSite } from '../src/world/buildings/site-pages.js';
import { packMaterialBucket } from '../src/workers/geo-pack-core.js';
import { CellGeometryBuilder } from '../src/world/buildings/place-streamer.js';

function fixture(){
  const ctx = {state:{},SX0:0,SZ0:0,SX1:1000,SZ1:1000,SH:{},U:{uCityOn:{value:1}},
    resources:createResourceRegistry(),coldStore:{residency:m=>m.entry}};
  const scene = new Scene(), lod = createArchitectureLOD(ctx);
  function add(key,level,mesh=new Mesh()){
    scene.add(mesh);
    lod.register(key,level,mesh);
    return mesh;
  }
  return {ctx,scene,lod,add};
}

test('cold and warm entry, interrupted zoom, eviction, jump and revisit preserve a single owner',()=>{
  const {lod,add,scene}=fixture();
  const sky=add('0,0','far');
  const draw=(zoom,x=210,upload=()=>true)=>lod.commit(false,zoom,x,210,10,upload);
  draw(false);
  assert.ok(sky.visible);
  const near=add('0,0','near');
  assert.throws(()=>add('0,0','near'),/Duplicate/);
  near.entry={arrays:false,gpu:false,attrs:[1],uploads:0};
  for(const z of [false,true,false,true,false]){
    draw(z);
    assert.ok(sky.visible && !near.visible);
  }
  near.entry.arrays=true;
  draw(false,210,()=>false);
  assert.ok(sky.visible && !near.visible);
  draw(false,210,()=>{near.entry.gpu=true;return true;});
  assert.ok(!sky.visible && near.visible);
  const destination=add('20,0','far');
  draw(false,8610);
  assert.ok(destination.visible);
  scene.remove(near);
  draw(false);
  assert.ok(sky.visible);
  const replacement=add('0,0','near');
  draw(false);
  assert.ok(replacement.visible && !sky.visible);
});

test('offscreen ownership does not unpark evicted skyline buffers for the city shadow pass', () => {
  const {ctx, lod, add} = fixture();
  const sky = add('0,0', 'far');
  const draw = x => lod.commit(false, true, x, 210, 10, () => true);
  draw(210);
  sky.entry = { arrays: true, gpu: false, uploads: 0, attrs: [1] };
  let restored = 0;
  ctx.coldStore.ensureBounds = mesh => { assert.equal(mesh, sky); restored++; };
  draw(8610);
  assert.equal(restored, 0);
  assert.equal(sky.visible, true);
  draw(210);
  assert.equal(restored, 1);
  assert.equal(lod.stats().swaps, 1);
});

test('a jump uses the already uploaded skyline while cold near geometry waits its turn', () => {
  const {lod,add}=fixture();
  const pairs=Array.from({length:10},(_,i)=>[add(i+',0','near'),add(i+',0','far')]);
  for (const [near,far] of pairs) {
    near.entry={arrays:true,gpu:false,attrs:[1],uploads:0};
    far.entry={arrays:true,gpu:true,attrs:[1],uploads:0};
  }
  let uploads = 0;
  for (let frame = 1; frame <= 5; frame++) {
    lod.commit(false,false,210,210,5000,m=>{uploads++;m.entry.gpu=true;return true;},2);
    assert.equal(uploads, 2 * frame);
    assert.equal(lod.stats().pending, 10 - uploads);
    for (const [near,far] of pairs) {
      assert.equal(near.visible, near.entry.gpu);
      assert.notEqual(near.visible, far.visible);
    }
  }
});

test('fast pan and rapid zoom cap staged uploads and never duplicate owners',()=>{
  const {lod,add}=fixture();
  const pairs=Array.from({length:48},(_,i)=>[add(i+',0','near'),add(i+',0','far')]);
  for(let i=0;i<300;i++){
    let uploads=0;
    lod.commit(false,(i%5)<2,i*70,210,21000,()=>{uploads++;return true;});
    assert.ok(uploads<=1);
    for(const [a,b] of pairs) assert.notEqual(a.visible,b.visible);
  }
});

test('destroyed owner remains cut across swaps and only reset clears damage',()=>{
  const {lod,add,ctx}=fixture();
  const atlas=damageUniforms(ctx), view=createDamageView(ctx,{});
  const sky=new SkyGB();
  sky.owners.push(0,43);
  sky.addWalls([[0,0],[5,0],[5,7],[0,7]],0,15,0,0,0,0,0,0,0);
  const far=add('0,0','far',new Mesh(sky.build()));
  add('0,0','near');
  view.damage({fid:42,state:4,cutY:0,seed:1});
  view.render();
  const bytes=atlas.uDamageAtlas.value.image.data;
  const fid=far.geometry.attributes.aDamageId.getX(0)-1;
  assert.equal(fid,42);
  for(const overview of [true,false,true,false]){
    lod.commit(false,overview,210,210,100,()=>true);
    view.render();
    const page=bytes[0]+256*bytes[1]+65536*bytes[2];
    assert.ok(page);
    assert.equal(bytes[(page*256+fid)*4+2],4);
    assert.equal(far.visible,overview);
  }
  view.reset();
  assert.equal(atlas.uDamageOn.value,false);
  view.dispose();
});

test('full-height boot is gated on hydration and a rendered frame, with no timer bypass',()=>{
  const read=file=>readFileSync(file,'utf8');
  const loop=read('src/loop/frame-loop.js'), osm=read('src/world/buildings/osm-buildings.js');
  assert.match(loop,/!ctx.state.hydrationDone \|\|\s*!ctx.openingArchitectureReady/);
  assert.match(loop,/composer.render\(\);\s*if \(!ctx.state.__warming\) ctx.tryPresent/);
  assert.doesNotMatch(read('src/engine/renderer.js'), /uTileBuildTex|uBuildAnimOn|uRise|RISE_V/);
  assert.doesNotMatch(loop+read('src/world/buildings/place-streamer.js'),/registerSmoothMount|_startRise|uRise\.value\.set|riseStart/);
  assert.doesNotMatch(read('src/world/geometry-cold-store.js'),/uBuildAnimOn.value = [^0]/);
  const own=osm.slice(osm.indexOf("if (r.lm?.kind === 'own') {",osm.indexOf('const id = addFeat(\'b\'')),osm.indexOf('const k = chunkKey(...c)'));
  assert.match(own,/WORLD_B_EXTRA_BLDG.push[\s\S]*continue;/);
});

test('compressed site pages reject stale revisions and preserve packed positions and material roles',()=>{
  const pack=JSON.parse(readFileSync('src/world/buildings/site-cohorts.json'));
  assert.ok(Object.keys(pack.pages).length>100);
  const [key,revision]=Object.entries(pack.pages)[0];
  const raw=gunzipSync(readFileSync('public/compiled/front_'+key+'.bin.gz'));
  const bytes=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
  assert.throws(()=>decodeSitePage(bytes,'wrong'),/Stale/);
  const entries=decodeSitePage(bytes,revision);
  const [id,host]=Object.entries(entries)[0];
  assert.ok(pack.mounts[id]);
  const b=new CellGeometryBuilder({});
  for(const bucket of host.buckets){
    appendSite(bucket,b);
    const mi=bucket.mi;
    const result=packMaterialBucket({geoItems:b.geoQueues[mi],vTotal:b.geoVCount[mi],iTotal:b.geoICount[mi]},false,[]);
    assert.deepEqual(Object.values(result),bucket.arrays);
  }
});

test('staging binds original buffers without lit programs or leaking state on upload failure', () => {
  const { ctx } = fixture();
  const camera = new OrthographicCamera(), previous = {};
  const renderer = {
    target: previous, shadowMap: { autoUpdate: true, needsUpdate: true },
    getRenderTarget() { return this.target; },
    setRenderTarget(target) { this.target = target; },
    getContext() { return { isContextLost: () => false }; },
  };
  const upload = createArchitectureUpload(ctx, renderer, camera);
  const geo = new BoxGeometry();
  geo.setDrawRange(6, 12);
  for (const mesh of [new Mesh(geo), new InstancedMesh(geo, undefined, 2)]) {
    const original = mesh.material;
    mesh.visible = false;
    mesh.layers.mask = 0;
    renderer.render = root => {
      const m = root.isScene ? root.children[0] : root;
      assert.strictEqual(m.geometry, geo);
      assert.notStrictEqual(m.material, original);
      assert.equal(m.material.colorWrite, false);
      if (mesh.isInstancedMesh) assert.strictEqual(m, mesh);
      assert.ok(m.visible && m.layers.test(camera.layers));
      assert.deepEqual(geo.drawRange, { start: 0, count: 3 });
      throw new Error('interrupted');
    };
    assert.throws(() => upload(mesh), /interrupted/);
    assert.strictEqual(renderer.target, previous);
    assert.deepEqual(renderer.shadowMap, { autoUpdate: true, needsUpdate: true });
    assert.deepEqual(geo.drawRange, { start: 6, count: 12 });
    assert.strictEqual(mesh.material, original);
    assert.ok(!mesh.visible && !mesh.layers.mask && mesh.frustumCulled);
    renderer.render = () => {};
    assert.equal(upload(mesh), true);
  }
});

test('regional activation retains the original layer masks across decode, upload and frame boundaries', async()=>{
  const {ctx,scene}=fixture();
  ctx.state.cam = new OrthographicCamera(-50,50,50,-50,.1,100);
  ctx.state.cam.position.z=20;
  ctx.state.cam.updateMatrixWorld();
  const activation=createRegionActivation(ctx);
  ctx.emittingRegion='west';
  const meshes=Array.from({length:6},(_,i)=>{
    const m=new Mesh(new BoxGeometry());
    m.layers.mask=1+i;
    activation.stage(m);
    scene.add(m);
    return m;
  });
  const hold=meshes[1];
  let awakened;
  ctx.coldStore.wakeForActivation=e=>{awakened=e;};
  hold.entry={world:hold.geometry.boundingSphere,arrays:false};
  hold.geometry.computeBoundingSphere();
  hold.entry.world=hold.geometry.boundingSphere;
  let calls=0;
  ctx.uploadArchitecture=()=>{calls++;return true;};
  const staged=activation.prepare('west');
  activation.pump();
  assert.ok(meshes.every(m=>m.layers.mask===0));
  assert.equal(awakened,hold.entry);
  hold.userData.lodWanted=false;
  assert.equal(hold.userData.activationWanted,true);
  hold.entry.arrays=true;
  for(let i=0;i<10;i++){
    calls=0;
    activation.pump();
    assert.ok(calls<=2);
    assert.ok(meshes.every(m=>!m.layers.mask) || meshes.every((m,k)=>m.layers.mask===k+1));
  }
  await staged;
  assert.ok(meshes.every((m,k)=>m.layers.mask===k+1));
});

test('a deferred facade cannot reveal its support shell while its neighbouring houses render',()=>{
  const {lod,add}=fixture();
  const owners=JSON.parse(readFileSync('src/world/buildings/architecture-regions.json'));
  assert.equal(owners.w496643326,'west_tomang_cideng');
  const key='0,0,'+owners.w496643326;
  const support=add(key,'near'), far=add(key,'far'), house=add('0,0','near');
  for (const zoom of [false,true,false]) {
    lod.commit(false,zoom,210,210,500,()=>true);
    assert.ok(house.visible && !support.visible && !far.visible);
  }
  lod.publishRegion(owners.w496643326);
  lod.commit(false,false,210,210,500,()=>true);
  assert.ok(house.visible && support.visible && !far.visible);
});

test('SCBD streaming uses the bound bend court emitter at Sookdal', () => {
  const src = readFileSync(new URL('../src/world/landmarks/scbd-outer-district.js', import.meta.url), 'utf8');
  const binding = src.match(/const\s+(\w+)\s*=\s*\([^)]*\)\s*=>\s*buildSenopatiBendCourt\(/);
  assert.ok(binding);
  const call = src.match(/if\s*\(id\s*===\s*'w124080236'\)\s*(\w+)\(id,\s*fid,\s*ring\)/);
  assert.equal(call?.[1], binding[1]);
});

test('a cold jump with both buffers parked holds the frame until one representation decodes',()=>{
  const {lod,add}=fixture();
  const near=add('1,0','near'), far=add('1,0','far');
  for(const m of [near,far]) m.entry={arrays:false,gpu:false,attrs:[1],uploads:0};
  const draw=()=>lod.commit(false,false,630,210,20,()=>false);
  draw();
  assert.equal(lod.canPresent(),false);
  assert.ok(far.userData.lodWanted);
  far.entry.arrays=true;
  draw();
  assert.ok(lod.canPresent() && far.visible && !near.visible);
  assert.equal(lod.stats().heldFrames,1);
});

test('regional activation recursively stages groups idempotently and clears lodWanted on publish', async () => {
  const { ctx, scene } = fixture();
  ctx.state.cam = new OrthographicCamera(-50, 50, 50, -50, 0.1, 100);
  ctx.state.cam.position.z = 20;
  ctx.state.cam.updateMatrixWorld();
  const activation = createRegionActivation(ctx);
  const grp = new Group();
  const child = new Mesh(new BoxGeometry());
  child.layers.mask = 3;
  grp.add(child);
  activation.stage(grp, 'west_cp_ta');
  // Calling stage again must be idempotent and never overwrite saved mask with 0
  activation.stage(child, 'west_cp_ta');
  scene.add(grp);
  assert.equal(child.layers.mask, 0);
  child.geometry.computeBoundingSphere();
  child.entry = { world: child.geometry.boundingSphere, arrays: false, gpu: false };
  ctx.uploadArchitecture = () => true;
  const p = activation.prepare('west_cp_ta');
  activation.pump();
  assert.equal(child.userData.lodWanted, true, 'cold staged leaf must assert lodWanted so coldStore unpacks it');
  assert.equal(child.layers.mask, 0);
  child.entry.arrays = true;
  activation.pump();
  await p;
  assert.equal(child.layers.mask, 3);
  assert.equal(child.userData.lodWanted, false);
  assert.equal(child.userData.activationWanted, undefined);
});

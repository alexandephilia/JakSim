import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, writeFile } from 'node:fs/promises';

test('Rift ring lights production asphalt, facade and generated leaves without bloom; BRDF rejects the back side and finite reach', {
  skip: !process.env.JAKSIM_DAMAGE_CHROME,
}, async t => {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ executablePath: process.env.JAKSIM_DAMAGE_CHROME, args:['--use-angle=metal','--ignore-gpu-blocklist'] });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body:
      '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><canvas id="gl"></canvas>' });
    if (path === '/src/world/data/gambir-admin-wards.json') return route.fulfill({ contentType:'application/json', body:await readFile(new URL('..'+path,import.meta.url)) });
    if (!/^\/(src|node_modules\/three)\/.*\.js$/.test(path)) return route.abort();
    let body = await readFile(new URL('..' + path, import.meta.url), 'utf8');
    if (path.endsWith('/post/pipeline.js')) {
      // The real GRADE program and uniforms, without starting the rest of the city.
      const imports=body.slice(0,body.indexOf('export function configureAoTargets'));
      const pass=body.slice(body.indexOf('const GRADE = new ShaderPass'),body.indexOf('GRADE.uniforms.tDepth.value = sceneDepthTex;'));
      body=imports+'\nexport function grading(ctx){const {CFG,U,SX0,SX1,SZ0,SZ1}=ctx; const lateralFringe=false;'+pass+'return GRADE;}';
    }
    if (path.endsWith('/trees-wind-bakes.js')) {
      // Exercise the production generator, atlas and shader patches without a world boot.
      body = `import * as THREE from 'three';
        import { mulberry } from '../../core/math.js';
        import { createTreeWind } from './tree-wind.js';
        import { CEL_TREE_GLSL } from '../../shaders/cel-shaders.js';
        import { damageUniforms, TREE_BLAST_DECL, TREE_BLAST_FRAG, TREE_BLAST_VERT } from '../../disaster/damage-gpu.js';
        export function plant(ctx) {
          const { CFG, renderer, patch, rep } = ctx;
          ${body.slice(body.indexOf('const ATLAS_N ='), body.indexOf("_vpM('atlas+mats'"))}
          return { genTree, SPEC, TMAT };
        }`;
    }
    return route.fulfill({ contentType: 'text/javascript', body });
  });
  await page.goto('https://jaksim.invalid/?debugShader');
  const result = await page.evaluate(async ({capturePath, multi}) => {
    const T=await import('three'), {initRenderer}=await import('/src/engine/renderer.js'),
      {initMath}=await import('/src/core/math.js'),{initGround}=await import('/src/world/ground.js'),
      {initBuildingMat}=await import('/src/world/buildings/building-mat.js'),
      {plant}=await import('/src/world/vegetation/trees-wind-bakes.js'),
      {createResourceRegistry}=await import('/src/core/resource-registry.js'),
      {syncRiftLight}=await import('/src/disaster/rift-light.js'),
      {wrapSharedGeometry}=await import('/src/world/tile-stream-manager.js'),
      {grading}=await import('/src/post/pipeline.js'),
      {createMeteorField}=await import('/src/disaster/meteor-field.js'),
      {createAlienVortex}=await import('/src/disaster/alien-vortex.js'),
      {ALIEN_PROFILES}=await import('/src/disaster/alien-profiles.js');
    const ctx={$:s=>document.querySelector(s),state:{},GPU:{},resources:createResourceRegistry(),
      SX0:-256,SZ0:-256,SX1:256,SZ1:256,SW:512,SD:512,REC:{r:[],a:[],w:[],b:[]},Qd:1,loaderSet(){},tick0(){},
      CFG:{atlas:64,dpr:1,shadow:1024,wind:[0,0,0],mobileLite:!multi,mobileShader:true,fluidMacCormack:false,tilt:{band:.3,maxPx:8}}};
    initMath(ctx);initRenderer(ctx);initBuildingMat(ctx);await initGround(ctx);
    const {renderer,scene}=ctx;scene.clear();scene.background=null;renderer.setClearColor(0,0);
    const cam=new T.OrthographicCamera(-16,16,15,-11,.1,150);cam.position.set(0,12,34);cam.lookAt(0,3,0);cam.updateMatrixWorld();scene.add(cam);
    const light=new T.AmbientLight(0xffffff,.65);scene.add(light);
    const target=new T.WebGLRenderTarget(192,156,{depthTexture:new T.DepthTexture(192,156)}),target2=new T.WebGLRenderTarget(192,156);
    const {genTree,SPEC,TMAT}=plant(ctx);
    const ground=new T.Mesh(ctx.groundAttrs(new T.PlaneGeometry(45,45).rotateX(-Math.PI/2)),ctx.groundMat(2));
    const wallGeo=new T.PlaneGeometry(13,10);ctx.setMeta(wallGeo,1,0,-1);ctx.fillAttr(wallGeo,'aUvW',2,[3,3]);ctx.fillAttr(wallGeo,'aTan',3,[1,0,0]);ctx.fillAttr(wallGeo,'aInfo',4,[.4,2,0,12]);ctx.fillAttr(wallGeo,'aFloor',1,[1]);
    const wall=new T.Mesh(wallGeo,ctx.buildingMat());wall.position.y=5;
    const tree=new T.InstancedMesh(wrapSharedGeometry(genTree(SPEC[0],1,1).leaf),TMAT.leaf,1);
    tree.frustumCulled=false;
    const tile={nearBySp:new Map([[0,{meshes:[tree]}]]),farBySp:new Map([[0,{meshes:[]}]])};
    const wind=ctx.treeWind;wind.add(tile,0,0,0);wind.bindTile(tile,0);
    const tun={dbgEmissive:1,nightLightMul:.68,ringGlowMul:1.05};
    const ring={id:1,seed:4242,spec:{reach:80},x:4,z:15,groundY:0,Rx:7,Rz:6,Ry:10,targetRx:7,targetRy:10,targetRingR:13.5,ringOuterR:13.5,spinSign:1,strength:1};
    function data(rt){const b=new Uint8Array(192*156*4);renderer.readRenderTargetPixels(rt,0,0,192,156,b);return b;}
    function sample(r){syncRiftLight(ctx,r?[r]:[],tun);renderer.setRenderTarget(target);renderer.render(scene,cam);return data(target);}
    function delta(a,b){let changed=0,red=0,abs=0;for(let i=0;i<a.length;i+=4){const d=b[i]-a[i];red+=Math.max(0,d);abs+=Math.abs(d)+Math.abs(b[i+1]-a[i+1])+Math.abs(b[i+2]-a[i+2]);if(d>2)changed++}return{changed,red,abs};}
    const rows={};
    for(const night of [0,1]){
      ctx.U.uNight.value=night;ctx.U.uHour.value=night?21:13;light.intensity=night?.15:1.1;
      for(const [label,obj] of [['asphalt',ground],['facade',wall],['leaves',tree]]){
        scene.add(obj);const base=sample(null);rows[label+night]=delta(base,sample(ring));
        if(label==='facade')rows['reverse'+night]=delta(base,sample({...ring,z:-15}));
        rows[label+'Far'+night]=delta(base,sample({...ring,x:700}));
        scene.remove(obj);
      }
    }
    // Exact GRADE and production fluid simulation: toggle only the observed field / emitter,
    // keep identical camera, density, time and input texture. No drawn smoke sprites.
    const g=ctx.GRADE=grading(ctx),u=g.uniforms,sim={time:0,ledger:{craters:[],impacts:[]},query:()=>[]};
    const fr=createMeteorField(ctx,sim,ctx.resources.createScope('test-live-ring'),()=>{});
    const supported=fr.supports();if(!supported)throw Error('float volume not supported');
    ctx.U.uNight.value=.9;u.uNight.value=.9;u.uAlienDbgA.value.set(0,0,1,1);u.uBloomStr.value=u.uBokehOn.value=u.uStr.value=u.uScrim.value=0;u.uRevZ.value=0;
    u.uInvProj.value.copy(cam.projectionMatrixInverse);u.uCamWorldG.value.copy(cam.matrixWorld);
    u.uRiftCount.value=1;u.uRift.value[0].set(ring.x,0,ring.z,7);u.uRift.value[1].set(10,13.5,1,.2);u.uRift.value[2].set(0,0,1,1);u.uRift.value[3].set(ring.x,4,ring.z,28);u.uRiftWave.value[0].set(6,0,0,0);
    u.uRiftMeta.value[0].set(1,0,0,.25);u.uRes.value.set(192,156);u.uFuseCloud.value=0;
    for(const v of u.uRiftRebound.value)v.set(0,0,0,0);
    for(const v of u.uFireLights.value)v.set(0,0,0,0);
    scene.add(ground);sample(ring);scene.remove(ground);
    u.tDepth.value=target.depthTexture;
    fr.startAlien(ring);for(let i=0;i<22;i++){sim.time+=(1/15);fr.syncAlien(ring);fr.step();fr.render();}
    const fieldCount=u.uMeteorFieldCount.value;const liveCount=u.uRiftLitCount.value;
    function grade(field,lit){u.uMeteorFieldCount.value=field;u.uRiftLitCount.value=lit;g.render(renderer,target2,target);return data(target2);}
    const fieldOff=grade(0,liveCount),smokeDark=grade(fieldCount,0),smokeLit=grade(fieldCount,liveCount);
    let capture = null;
    if (capturePath) {
      const canvas = document.createElement('canvas'); canvas.width=192; canvas.height=156;
      const paint=canvas.getContext('2d'),pixels=paint.createImageData(192,156);
      for (let py=0;py<156;++py) {
        pixels.data.set(smokeLit.subarray(py*192*4,(py+1)*192*4),(155-py)*192*4);
      }
      paint.putImageData(pixels,0,0);
      capture=canvas.toDataURL().split(',')[1];
    }
    // Isolate actual near asphalt BRDF with/without the same outage zone
    // GRADE applies to the city. No smoke, colored ring pixels or bloom.
    u.uRiftCount.value=0;
    scene.add(ground);
    const outage=[];
    for (const power of [0,1]) {
      u.uOutages.value[0].set(ring.x,ring.z,120,power);
      sample(null); const off=grade(0,0);
      sample(ring); const on=grade(0,1);
      outage.push(delta(off,on));
      if (power) {
        // Mutation control: turn off compensation only in the material while
        // keeping real blackout active in GRADE.
        u.uRiftNight.value=0;
        renderer.setRenderTarget(target);renderer.render(scene,cam);
        outage.push(delta(off,grade(0,1)));
        u.uRiftNight.value=ctx.U.uNight.value;
      }
    }
    u.uOutages.value[0].w=0;
    scene.remove(ground);
    let fields = null;
    if (multi) {
      fr.reset();
      u.uRiftCount.value=0;u.uRiftLitCount.value=0;
      const emit=(unitId,x,z)=>fr.injectBurst({unitId,x,y:12,z,r:26,fine:11,coarse:4,soot:.9,priority:true,emergence:true,material:'soil',H:120,dur:3,domainL:280});
      emit(101,0,0);
      for(let i=0;i<4;i++){sim.time+=.12;fr.step();fr.render();}
      const slot=fr.debug().slots[0], before=grade(u.uMeteorFieldCount.value,0);
      const foreground=delta(grade(0,0),before);
      emit(102,65,45);
      // No solver time elapsed: the first owner's already published image must
      // be exactly unchanged by a competing burst before the second slot is seeded.
      fr.render();
      const continuity=delta(before,grade(u.uMeteorFieldCount.value,0));
      for(let i=0;i<4;i++){sim.time+=.12;fr.step();fr.render();}
      const grown=grade(u.uMeteorFieldCount.value,0);
      const slots=fr.debug().slots;
      const visibleOwners=slots.filter(f=>f&&!f.reset).map(f=>f.unitId);
      fr.detachStride(102);
      fr.render();
      fields={foreground,continuity,visibleOwners, detachment:delta(grown,grade(u.uMeteorFieldCount.value,0)),
        kept:slots[0]===slot && !slot.reset, secondFades: slots[1]?.detached, activeCount:u.uMeteorFieldCount.value};
    }
    // Directly exercise the two live optical switches, with a high-contrast
    // marked street extending behind the same projected horizon. Geometry,
    // lighting, time and depth stay identical between the two images.
    const texBytes=new Uint8Array(32*32*4);
    for(let j=0;j<32;j++) for(let i=0;i<32;i++) {
      const k=4*(j*32+i), stripe=(i%11<3 && j%19<14) || j%29===2;
      texBytes.set([stripe?212:38,stripe?193:40,stripe?170:42,255],k);
    }
    const lanes=new T.DataTexture(texBytes,32,32);
    lanes.wrapS=lanes.wrapT=T.RepeatWrapping;lanes.repeat.set(16,16);lanes.magFilter=T.LinearFilter;lanes.needsUpdate=true;
    const street=new T.Mesh(new T.PlaneGeometry(120,120).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:lanes}));
    cam._reversedDepth=ctx.REV_Z;cam.updateProjectionMatrix();u.uRevZ.value=ctx.REV_Z?1:0;
    scene.add(street);cam.position.set(0,23,27);cam.lookAt(0,0,0);cam.updateMatrixWorld();
    u.uCamWorldG.value.copy(cam.matrixWorld);u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uRiftCount.value=1;u.uRift.value[0].set(0,0,0,7);u.uRift.value[1].set(3.2,14,1,1);
    u.uRiftWave.value[0].set(6,0,0,0);u.uAlienOpt.value.set(1.26,4.3,.33,72);
    u.uAlienOpt2.value.set(4.8,1.15,1.05,0);u.uAlienOpt3.value.set(.7,.15,.68,0);
    u.uNight.value=0;u.uAlienDbgA.value.set(0,0,1,1);sample(null);const opticsOff=grade(0,0);
    u.uAlienDbgA.value.set(1,1,1,1);const opticsOn=grade(0,0);
    const v=new T.Vector3(),dir=new T.Vector3();cam.getWorldDirection(dir);
    const lensRegion={near:0, far:0, farMax:0,farSamples:0,nearSamples:0};
    for (let j=0;j<156;j++) for(let i=0;i<192;i++) {
      // Ray/plane intersection in exactly the ortho camera that drew the marks.
      v.set(2*(i+.5)/192-1,2*(j+.5)/156-1,-1).unproject(cam);v.addScaledVector(dir,-v.y/dir.y);
      const rr=Math.hypot(v.x/7,v.z/6),k=4*(j*192+i);
      const diff=Math.max(...[0,1,2].map(n=>Math.abs(opticsOn[k+n]-opticsOff[k+n])));
      if(rr>1.83){lensRegion.farSamples++;lensRegion.far+=diff;lensRegion.farMax=Math.max(lensRegion.farMax,diff);}
      if(rr>=1.02&&rr<1.65){lensRegion.nearSamples++;lensRegion.near+=diff;}
    }
    // Illuminate a full-sized Colossus at noon over pale marked asphalt.
    // Keep the exact same ray-marched dome and light in both reads, removing
    // only the existing Frida texture contribution from the comparison.
    street.scale.setScalar(4);
    cam.left=-112;cam.right=112;cam.top=91;cam.bottom=-91;cam.far=1000;
    cam.position.set(0,123,170);cam.lookAt(0,0,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();
    cam.getWorldDirection(dir);u.uCamWorldG.value.copy(cam.matrixWorld);u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uMushSun.value.set(-.30,.80,-.26);u.uNight.value=0;u.uHour.value=13;
    u.uAlienDbgA.value.set(0,0,1,1);u.uAlienOpt2.value.w=.66;u.uAlienOpt3.value.w=1;
    const wide={...ring,id:54,seed:4242,x:0,z:0,Rx:44,Rz:42,Ry:26,targetRx:44,targetRy:26,targetRingR:102,ringOuterR:102,spec:{crater:42,depth:14,reach:210,formDur:.22,riftDur:8.6}};
    u.uRiftCount.value=1;u.uRift.value[0].set(0,0,0,44);u.uRift.value[1].set(26,102,1,1);
    u.uRiftWave.value[0].set(42,0,0,0);u.uRiftMeta.value[0].set(1,0,0,.25);
    fr.reset();sim.time=0;fr.startAlien(wide);sample(wide);
    const onOff=[], noon=[];
    for(let n=1;n<=65;n++) {
      sim.time=n/15;fr.syncAlien(wide);fr.step();
      if(n!==22 && n!==63) continue;
      fr.render();u.uTime.value=sim.time;
      const count=u.uMeteorFieldCount.value, lighting=u.uRiftLitCount.value;
      const off=grade(0,lighting), on=grade(count,lighting);
      onOff.push(off,on);
      const score={fieldCount:count, roadDark:0, redRimDark:0, darkCoreLift:0, far:0, farMax:0, near:0};
      for(let j=0;j<156;j++) for(let i=0;i<192;i++) {
        v.set(2*(i+.5)/192-1,2*(j+.5)/156-1,.50).unproject(cam);v.addScaledVector(dir,-v.y/dir.y);
        const rho=Math.hypot(v.x/44,v.z/42),k=4*(j*192+i);
        const l0=.25*off[k]+.60*off[k+1]+.15*off[k+2], l1=.25*on[k]+.60*on[k+1]+.15*on[k+2];
        const dr=off[k]-on[k], dl=l0-l1, warm=off[k]>off[k+1]+22;
        // Physical smoke above the road projects past its world-space base.
        // Bound the far-ground check beyond the maximum projected silhouette.
        if(rho>2.08){score.far++;score.farMax=Math.max(score.farMax,Math.abs(dl));}
        if(rho>.78&&rho<1.65&&v.z>-.6*44){
          score.near++;
          if(dl>12 && l0>42)score.roadDark++;
          if(warm && dr>12)score.redRimDark++;
          if(l0<36 && l1-l0>7)score.darkCoreLift++;
        }
      }
      noon.push(score);
    }
    let noonImages=null;
    if(capturePath){
      const canvas=document.createElement('canvas');canvas.width=384;canvas.height=312;
      const paint=canvas.getContext('2d'),pix=paint.createImageData(192,156);
      onOff.forEach((image,n)=>{
        for(let j=0;j<156;j++)pix.data.set(image.subarray(j*192*4,(j+1)*192*4),(155-j)*192*4);
        paint.putImageData(pix,(n%2)*192,Math.floor(n/2)*156);
      });
      noonImages=canvas.toDataURL().split(',')[1];
    }
    // Drive the actual collapse controller and its actual existing 3D slot.
    // Hold the same noon/camera/seed with and without dry option A. Capture
    // smoke-only visibility as a delta from the very same frame minus Frida.
    const phaseFixture=[];
    const phaseImages=[];
    for(const useA of [false,true]) {
      fr.reset();
      sim.time=0;sim.gravityWells=[];sim.terrain={waterAt:()=>false};
      const scope=ctx.resources.createScope('collapse-fixture');
      const v=createAlienVortex(ctx,sim,scope);
      let release=null,cut=null, slot=null,sameSlot=false,noReset=false,zeroAtRelease=false;
      sim.effects={startAlienFluid:r=>fr.startAlien(r),syncAlienFluid:r=>fr.syncAlien(r),
        reboundAlienFluid:ev=>{
          release=ev;zeroAtRelease=r.Rx===0&&r.Ry===0&&r.Rz===0&&r.strength===0;
          fr.reboundAlien(ev);const same=fr.debug().slots.find(f=>f?.alienId===ev.id);
          sameSlot=same===slot;noReset=!!same&&!same.reset;
        }};
      sim.onRiftPinchOff=ev=>{cut=ev};
      const id=v.openRift(ALIEN_PROFILES.colossus,0,0,0,4242);
      const r=v.rifts[0];slot=fr.debug().slots.find(f=>f?.alienId===id);
      const samples=[],radii=[],lip=[];
      let terminalFirst=null,terminalLast=null,pinchLast=null;
      function drawPhase(label,t,refresh=true) {
        if(refresh) fr.render();
        u.uTime.value=sim.time;
        u.uRiftCount.value=r.done?0:1;u.uRift.value[0].set(r.x,r.groundY,r.z,r.Rx);
        u.uRift.value[1].set(r.Ry,r.ringOuterR,r.wavePhase,r.distortionEnv);
        u.uRift.value[2].set(r.dimple,r.collapsePinch,r.spinSign,r.strength);
        u.uRiftWave.value[0].set(r.Rz,r.tiltX,r.tiltZ,r.waveAmp);
        u.uRiftMeta.value[0].set(r.wavePhase,r.gulpEnv,r.terminalK,.25);
        u.uRiftPressureLip.value.set(r.pressureLip??1,1);
        sample(r.done?null:r);
        const n=u.uMeteorFieldCount.value,lit=u.uRiftLitCount.value;
        const on=grade(n,lit),off=grade(0,lit);
        u.uMeteorFieldCount.value=n;
        const value={label,t,n,outside:0,inside:0,active:0,dark:0,centroid:0};
        let total=0;
        const distribution=new Float64Array(64), counts=new Uint16Array(64);
        for(let j=0;j<156;j++)for(let i=0;i<192;i++){
          const k=4*(j*192+i),alpha=(Math.abs(on[k]-off[k])+Math.abs(on[k+1]-off[k+1])+Math.abs(on[k+2]-off[k+2]))/3;
          v3.set(2*(i+.5)/192-1,2*(j+.5)/156-1,.50).unproject(cam);v3.addScaledVector(dir,-v3.y/dir.y);
          const rho=Math.hypot(v3.x/44,v3.z/44);
          if(rho>.95 && rho<2.05){
            const angular=Math.floor((Math.atan2(v3.z,v3.x)+Math.PI)/(2*Math.PI)*64)%64;
            distribution[angular]+=alpha;counts[angular]++;
          }
          if(alpha>5){value.active++;if(rho>1.25)value.outside++;if(rho<1.)value.inside++;total+=alpha;value.centroid+=alpha*rho;}
        }
        value.centroid/=Math.max(1,total);
        return {value,on,polar:Array.from(distribution,(d,n)=>d/Math.max(1,counts[n]))};
      }
      const v3=new T.Vector3(), trigger=2.5;
      for(let n=1;n<=248;n++){
        sim.time=n/60;v.step(1/60);fr.syncAlien(r);fr.step();
        if(n===150){v.triggerCollapse(id);if(!useA)r.terminalPressure=false;}
        // Keep the solver advancing normally between samples.
        fr.render();
        if(n===149)samples.push(drawPhase('active',sim.time-trigger,false));
        if(!r.done && r.terminal) {
          radii.push(r.Rx);
          lip.push(r.pressureLip ?? 1);
          if(useA && [160,172,179].includes(n))samples.push(drawPhase('terminal',sim.time-trigger,false));
          if(!terminalFirst)terminalFirst=drawPhase('first terminal',sim.time-trigger,false);
          if((sim.time-trigger)>(useA?.56:.20)) terminalLast=drawPhase('last terminal',sim.time-trigger,false);
        }
        if(r.collapsing && !r.done && r.Rx<r.collapseStartRx*.23)pinchLast=drawPhase('pinpoint',sim.time-trigger,false);
        if(release){
          const age=sim.time-release.born;
          if(age<.01){samples.push(terminalLast,pinchLast,drawPhase('closed',age,false));}
          if(age>=.16 && !samples.some(s=>s?.value.label==='sweep')) samples.push(drawPhase('sweep',age,false));
          if(age>=.42){samples.push(drawPhase('roll',age,false));break;}
        }
      }
      const centered=a=>{const avg=a.reduce((q,p)=>q+p,0)/a.length;return a.map(x=>x-avg);};
      const from=centered(terminalFirst.polar),to=centered(terminalLast.polar);
      let shift=0,correlation=-Infinity;
      for(let i=-16;i<=16;i++){
        const score=from.reduce((sum,v,j)=>sum+v*to[(j+64+i)%64],0);
        if(score>correlation){shift=i;correlation=score;}
      }
      const valid=samples.filter(Boolean);
      phaseImages.push(valid);
      phaseFixture.push({useA,release:!!release,pressure:!!release?.pressureRelease,sameSlot,noReset,zeroAtRelease:zeroAtRelease && !!cut,
        angularShiftDeg:shift*360/64,radialPeaks:radii.filter((r,j)=>j>0&&j<radii.length-1&&r>radii[j-1]&&r>radii[j+1]).length,
        minLip:Math.min(...lip),maxLip:Math.max(...lip),samples:valid.map(s=>s.value),
      });
      v.reset();scope.dispose();
    }
    let phaseSheet = null;
    if(capturePath) {
      const canvas=document.createElement('canvas');canvas.width=192*9;canvas.height=184*2;
      const c=canvas.getContext('2d'),pix=c.createImageData(192,156);
      c.fillStyle='#171719';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='#fff';c.font='12px sans-serif';
      for(let y=0;y<phaseImages.length;y++) phaseImages[y].forEach(({on,value},x)=>{
        for(let j=0;j<156;j++)pix.data.set(on.subarray(j*192*4,(j+1)*192*4),(155-j)*192*4);
        c.fillText((y?'A ':'Old ')+value.label+'  '+value.t.toFixed(2)+'s',192*x+5,184*y+16);
        c.putImageData(pix,192*x,184*y+24);
      });
      phaseSheet=canvas.toDataURL().split(',')[1];
    }
    scene.remove(street);street.geometry.dispose();street.material.dispose();lanes.dispose();
    return {phaseFixture,phaseSheet,noon,noonImages,lensRegion,rows,fieldCount,smoke:delta(fieldOff,smokeLit),scatter:delta(smokeDark,smokeLit),gl:renderer.getContext().getError(),capture,fields,outage};
  }, {capturePath:process.env.JAKSIM_RIFT_CAPTURE, multi:!!process.env.JAKSIM_TRIPOD_MULTIPLE});
  if(result.capture) await writeFile(process.env.JAKSIM_RIFT_CAPTURE,Buffer.from(result.capture,'base64'));
  if(result.noonImages) await writeFile(process.env.JAKSIM_RIFT_CAPTURE+'.noon.png',Buffer.from(result.noonImages,'base64'));
  if(result.phaseSheet) await writeFile(process.env.JAKSIM_RIFT_CAPTURE+'.phase.png',Buffer.from(result.phaseSheet,'base64'));
  delete result.capture;delete result.noonImages;delete result.phaseSheet;
  t.diagnostic(JSON.stringify(result));
  assert.deepEqual(errors,[]);
  for(const night of [0,1]){
    for(const label of ['asphalt','facade','leaves']){
      assert.ok(result.rows[label+night].changed>15,label+night);
      assert.equal(result.rows[label+'Far'+night].abs,0);
    }
    assert.equal(result.rows['reverse'+night].abs,0);
  }
  assert.ok(result.lensRegion.farSamples>9000 && result.lensRegion.nearSamples>400);
  assert.equal(result.lensRegion.farMax,0,'no displacement or radial blur on markings outside the contact collar');
  assert.ok(result.lensRegion.near>180,'nearby markings still bend a little rather than disabling the lens');
  for(const p of result.noon){
    assert.equal(p.fieldCount,1);
    assert.ok(p.roadDark+p.redRimDark+p.darkCoreLift>20,'original 3D Frida volume remains visible at noon');
    assert.ok(p.far>=4000 && p.farMax>5,'original plumes extend past the removed near-lip smoke clamp');
  }
  const [oldA,customA]=result.phaseFixture;
  for(const row of result.phaseFixture){
    assert.ok(row.release && row.sameSlot && row.noReset && row.zeroAtRelease);
    for(const tag of ['last terminal','pinpoint','closed','sweep','roll']){
      const frame=row.samples.find(s=>s.label===tag);
      assert.ok(frame?.n===1 && frame.active>35,'the continuous volume must be visible at '+tag);
    }
  }
  assert.equal(oldA.pressure,false);
  assert.ok(customA.pressure && customA.radialPeaks===2 && customA.minLip<.28 && customA.maxLip>.95);
  assert.ok(Math.abs(customA.angularShiftDeg)>=22.5 && Math.abs(oldA.angularShiftDeg)<=11.25,'metal frames show discernible terminal cloud rotation');
  const rad=(x,tag)=>x.samples.find(s=>s.label===tag).centroid;
  assert.ok(rad(customA,'active')-rad(customA,'last terminal')>.055,'smoke tightens before close');
  assert.ok(rad(customA,'roll')-rad(customA,'closed')>.20 && rad(oldA,'roll')<rad(oldA,'closed'),'only the new sequence pushes the retained cloud outward');
  assert.equal(result.gl,0);assert.ok(result.fieldCount>0);
  assert.ok(result.smoke.abs>250);assert.ok(result.scatter.red>40);
  assert.ok(result.outage[1].red>result.outage[0].red*.72,JSON.stringify(result.outage));
  assert.ok(result.outage[1].red>result.outage[2].red*1.5,JSON.stringify(result.outage));
  if(process.env.JAKSIM_TRIPOD_MULTIPLE){
    const {foreground,continuity,visibleOwners,detachment,kept,secondFades,activeCount}=result.fields;
    assert.ok(foreground.abs>250);
    assert.equal(continuity.abs,0);
    assert.deepEqual(visibleOwners,[101,102]);
    assert.equal(detachment.abs,0);
    assert.ok(kept&&secondFades);assert.equal(activeCount,2);
  }
});

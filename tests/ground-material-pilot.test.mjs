import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { CEL_GROUND_PARK_GLSL, CEL_GROUND_SURFACE_GLSL } from '../src/shaders/cel-shaders.js';
import { groundPilotChunk } from '../src/world/ground-material-pilot.js';
import { turfWearGLSL } from '../src/world/terrain-engine.js';
import { streetGroundPilot } from '../src/world/ground-street-grammar.js';
import { facadeGroundPilot } from '../src/world/ground-facade-grammar.js';
import { STREET_PILOT_BOUNDS } from '../src/world/streetscape/street-grammar-pilot.js';

const source = readFileSync(new URL('../src/world/ground.js', import.meta.url), 'utf8');
// Assemble both actual three.js shader sources without starting the world or a GPU.
// Capture the same GROUND_FRAG, GROUND_TEX and groundMat() implementation that boots.
const factory = Function('turfWearGLSL','THREE','ctx','MINIATURE_MATERIAL_PILOT','groundPilotChunk',
  'CEL_GROUND_PARK_GLSL','CEL_GROUND_SURFACE_GLSL','patch','hoverable','rep',
  'streetGroundPilot','STREET_GRAMMAR_PILOT','STREET_PILOT_BOUNDS',
  'facadeGroundPilot','FACADE_GRAMMAR_PILOT',
  'dukuhAisleGroundPlan','dukuhAisleGroundChunks','REC','Qd',
  source.slice(source.indexOf('const gp ='), source.indexOf('const fillAttr =')) + '\nreturn groundMat;');
function shader(kind, pilot, mobileShader = false, streetGrammar = false, facadeGrammar = false) {
  return factory(turfWearGLSL, THREE, {CFG:{mobileShader}}, pilot, groundPilotChunk,
    CEL_GROUND_PARK_GLSL, CEL_GROUND_SURFACE_GLSL, (material, key, apply) => {
      const {fragmentShader, vertexShader} = THREE.ShaderLib.standard;
      const sh = {fragmentShader:'varying vec3 vWPos;\n' + fragmentShader, vertexShader};
      apply(sh);
      return { sh, key, material };
    }, () => {}, (s,a,b) => s.replace(a, () => b), streetGroundPilot, streetGrammar, STREET_PILOT_BOUNDS, facadeGroundPilot, facadeGrammar, () => null, () => ({}), {r:[]}, 0.5)(kind, {nativeAsphalt:kind === 2});
}
test('A/B composes in the existing programs for desktop and mobile, leaves lite/forest/marking source byte-identical', () => {
  for (const mobile of [false,true]) for (let k=0;k<=12;k++) {
    const a=shader(k,false,mobile), b=shader(k,true,mobile);
    assert.equal(a.key,b.key); assert.equal(a.sh.vertexShader,b.sh.vertexShader);
    assert.equal(a.material.metalness,0); assert.equal(b.material.metalness,0);
    assert.doesNotMatch(a.sh.fragmentShader,/miniBinder|miniGrass|miniWalk/);
    assert.deepEqual(b.sh.fragmentShader.match(/\btexture(?:2D|Grad|Lod)?\(/g),a.sh.fragmentShader.match(/\btexture(?:2D|Grad|Lod)?\(/g));
    if (k > 3) assert.equal(a.sh.fragmentShader,b.sh.fragmentShader);
    else {
      assert.match(b.sh.fragmentShader,/float miniBinder/);
      assert.ok(b.sh.fragmentShader.indexOf('float miniBinder') < b.sh.fragmentShader.indexOf('float miniFloor'));
    }
    if (k === 2) {
      assert.ok(b.sh.fragmentShader.indexOf('float binderRatio') < b.sh.fragmentShader.indexOf('float mkCov'));
      assert.ok(b.sh.fragmentShader.indexOf('miniBinder *= 1.0 - clamp(mk') > b.sh.fragmentShader.indexOf('float mkCov'));
    }
    a.material.dispose(); b.material.dispose();
  }
});

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,x)=>a+(b-a)*x;
const ops={mix,clamp,min:Math.min,max:Math.max,step:(a,x)=>x<a?0:1,
  smoothstep(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}};
function scalar(key,state,fields) {
  // Evaluate the scalar GLSL expressions themselves rather than a duplicated JS model.
  const params={...ops,...state};
  return Function(...Object.keys(params),groundPilotChunk(true,key).replace(/\bfloat\b/g,'let')+
    ';return {'+fields.join(',')+'};')(...Object.values(params));
}
test('classified arteri differs from service on an identical native pixel; legacy authored and cel surfaces do not change',()=>{
  const b={uNativeAsphalt:1,finish:0,isBus:0,cls:6,uCel:0,uNight:0,
    _rdBroad:0.5,miniBinder:0,wheelWear:1,c:1,rv:0,bk:1};
  const draw=(opts={})=>scalar('roadBinder',{...b,...opts},['c','rv','bk']);
  const art=draw(), gang=draw({cls:2}), off=draw({uNativeAsphalt:0});
  assert.ok(art.c<gang.c && art.rv<gang.rv && art.bk<gang.bk);
  assert.ok(art.c>0.88 && gang.c<1);
  assert.ok(draw({uNight:1}).c>art.c);
  for (const input of [{finish:2},{isBus:1},{uCel:1}]) assert.deepEqual(draw(input),off);
  assert.ok(draw({cls:2,_rdBroad:0.1}).c<draw({cls:2,_rdBroad:0.9}).c);
  assert.equal(draw({cls:6,_rdBroad:0.1}).c,draw({cls:6,_rdBroad:0.9}).c);
});
test('wet native binder is matte outside basins, glassy only inside the same basin; turf stays rough',()=>{
  const base={roughnessFactor:0.1,miniBinder:1,miniGrass:0,miniWalk:0,wet:1,_pudR:0.12,_puddleSheet:0};
  const floor=(s)=>scalar('roughness',{...base,...s},['roughnessFactor']).roughnessFactor;
  assert.ok(floor({})>=0.55 && floor({_puddleSheet:1})<0.20);
  assert.ok(floor({miniBinder:0,miniGrass:1,_puddleSheet:1})>=0.68);
  const lamp=(s)=>scalar('reflectedLamp',{...base,_nwK:1,...s},['_nwK'])._nwK;
  assert.ok(lamp({})<0.2); assert.equal(lamp({_puddleSheet:1}),1);
  const sun=(s)=>scalar('glint',{...base,_glintAmt:1,...s},['_glintAmt'])._glintAmt;
  assert.ok(sun({})<0.2); assert.equal(sun({_puddleSheet:1}),1);
  assert.equal(sun({miniBinder:0}),1);
});
test('curb buildup needs an active gutter, never a closed or omitted side; surveyed Cideng and parcel quads are exempt',()=>{
  const draw=(kGut,kEdge=0)=>scalar('gutter',{c:1,miniBinder:1,kGut,kEdge,kSym:0,kFw:0.01,kFade:1,_rdN:0.5,detP:1,roadBasin:0},['c','roadBasin','miniBinder']);
  assert.deepEqual(draw(0),{c:1,roadBasin:0,miniBinder:1});
  assert.ok(draw(1).c<1 && draw(1).roadBasin>0);
  assert.equal(draw(0,1).miniBinder,0);
  const walk=(z,x,y=0)=>scalar('sidewalk',{c:1,miniWalk:0,vRoad:{x:8,z},vRoad2:{x,y},uCel:0,acSw:0.1,jt:0.9,swFw:0.01,swDet:1},['c','miniWalk']);
  assert.deepEqual(walk(4,40,1),{c:1,miniWalk:0}); assert.deepEqual(walk(0,0),{c:1,miniWalk:0}); assert.ok(walk(4,40).c<1);
});
test('park pigment stays green, not neon, with meso variation and no change on exposed soil or in cel mode',()=>{
  // Component-wise run of the actual park snippet; dot(c,lumaWeights) is common to the three channels.
  const rgb=[0.065,0.14,0.039], L=0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
  const lawn=(opt={})=>rgb.map(c=>scalar('parkTurf',{c,dot:()=>L,vec3:x=>x,miniGrass:0,
    soil:0,uCel:0,clump:0.4,...opt},['c']).c);
  const lush=lawn(), low=lawn({clump:0.1}), high=lawn({clump:0.9});
  assert.ok(lush[1] > lush[0] && lush[0] > lush[2] && lush[1] < rgb[1]);
  assert.ok((lush[1]-lush[2])/(rgb[1]-rgb[2]) > 0.65, 'retain chroma');
  assert.ok(lush[1]-lush[2] < rgb[1]-rgb[2]);
  assert.ok(low[1] < high[1]); assert.deepEqual(lawn({uCel:1}),rgb); assert.deepEqual(lawn({soil:1}),rgb);
});

test('street-grammar B only adds local shader code in base and street materials; no new textures, noise evals, or program keys',()=>{
  for(const materialPilot of [false,true]) for(const mobile of [false,true]) for(let k=0;k<=12;k++){
    const a=shader(k,materialPilot,mobile), b=shader(k,materialPilot,mobile,true);
    assert.equal(a.key,b.key); assert.equal(a.sh.vertexShader,b.sh.vertexShader);
    assert.deepEqual(a.sh.fragmentShader.match(/\b(?:vnoise|fbm|texture(?:2D|Grad|Lod)?)\(/g),
      b.sh.fragmentShader.match(/\b(?:vnoise|fbm|texture(?:2D|Grad|Lod)?)\(/g));
    if(k===0 || k===2){
      assert.doesNotMatch(a.sh.fragmentShader,/streetEdgeM/);
      assert.match(b.sh.fragmentShader,/streetEdgeM/);
    } else assert.equal(a.sh.fragmentShader,b.sh.fragmentShader);
    if(k===2){
      const frag=b.sh.fragmentShader;
      assert.ok(frag.indexOf('float streetB') < frag.indexOf('float sealedBody'),'wet/repair masks must use the local gate');
      assert.ok(frag.indexOf('float grit = edgeUse') < frag.indexOf('float mkCov'),'paint remains on top of adjusted binder');
    }
    a.material.dispose(); b.material.dispose();
  }
});

const streetOps={...ops,abs:Math.abs,vec2:(x,y)=>[x,y],dot:([x,y],[a,b])=>x*a+y*b};
function streetEval(key,state,fields){
  const params={...streetOps,...state};
  const code=streetGroundPilot(true,STREET_PILOT_BOUNDS)[key].replace(/\bfloat\b/g,'let');
  return Function(...Object.keys(params),code+';return {'+fields.join(',')+'};')(...Object.values(params));
}
test('only native at-grade class 2/3 non-bus, non-foot, non-authored asphalt fills inside precinct get B',()=>{
  const draw=(s={})=>streetEval('roadLocals',{vWPos:{x:-970,y:0.36,z:680},uCel:0,uNativeAsphalt:1,
    finish:0,isBus:0,isFoot:0,cls:3,...s},['streetB']).streetB;
  assert.equal(draw(),1); assert.equal(draw({cls:2}),1);
  for(const s of [{cls:0},{cls:6},{finish:1},{finish:2},{isBus:1},{isFoot:1},{uNativeAsphalt:0},{uCel:1},
    {vWPos:{x:-970,y:3,z:680}},{vWPos:{x:-970,y:-4,z:680}},{vWPos:{x:-919,y:0.36,z:680}}]){
    assert.equal(draw(s),0,JSON.stringify(s));
  }
  assert.equal(draw({vWPos:{x:-920,y:0.36,z:680}}),0);
  assert.ok(draw({vWPos:{x:-921,y:0.36,z:680}})>0 && draw({vWPos:{x:-921,y:0.36,z:680}})<1);
});

test('patches follow the ribbon and fade at long distance and junctions; scope=0 preserves legacy patch',()=>{
  const base={streetB:1,cls:3,al:28.7,section:3,repair:0.91,_lanePos:0.30,_rdN:0.50,lw:4,
    fwR:0.02,Lr:55,aggregate:0.5,patchA:0.14,seam:0.03,streetTar:0};
  const draw=(s={})=>streetEval('repairs',{...base,...s},['patchA','seam','streetTar']);
  const center=draw();
  assert.ok(center.patchA>0.9);
  assert.ok(draw({_lanePos:1.85}).patchA < 0.01,'never spill across road edge');
  assert.ok(draw({fwR:1.5}).patchA < 0.01,'subpixel repairs vanish');
  assert.ok(draw({Lr:29}).patchA < 0.01,'junction clear');
  assert.ok(draw({repair:0.6}).patchA < 0.01,'not the same worn patch everywhere');
  assert.deepEqual(draw({streetB:0}),{patchA:0.14,seam:0.03,streetTar:0});
});

test('grass tone blends only pre-existing mapped green+soil shoulder and leaves site cover unchanged',()=>{
  const base={vWPos:{x:-970,z:680},uCel:0,sGreenW:-0.8,wSoil:0.35,wGrass:0.55,
    dRoad:1.1,demCarve:0,_tuft:0.75,sLawn:0.35,sSoil:0.1};
  const draw=(s={})=>streetEval('terrain',{...base,...s},['sLawn','wGrass','wSoil']);
  const v=draw();
  assert.ok(v.sLawn<base.sLawn && v.sLawn>base.sSoil);
  assert.equal(v.wGrass,base.wGrass); assert.equal(v.wSoil,base.wSoil);
  for(const s of [{sGreenW:3},{wGrass:0},{wSoil:0},{dRoad:0.1},{dRoad:7},{demCarve:0.5}]){
    assert.equal(draw(s).sLawn,base.sLawn);
  }
});

test('facade and prior street/miniature settings compose without new shader keys, textures, noise, or vertex changes',()=>{
  for(const mobile of [false,true]) for(const m of [false,true]) for(const st of [false,true]) for(let k=0;k<=12;k++){
    const a=shader(k,m,mobile,st), b=shader(k,m,mobile,st,true);
    const A=a.sh.fragmentShader,B=b.sh.fragmentShader;
    assert.equal(a.key,b.key); assert.equal(a.sh.vertexShader,b.sh.vertexShader);
    assert.equal(a.material.metalness,b.material.metalness);
    const calls=/\b(?:vnoise|fbm|texture(?:2D|Grad|Lod)?)\(/g;
    assert.deepEqual(A.match(calls),B.match(calls));
    if(k <= 3) {
      assert.doesNotMatch(A,/float fgStyle/); assert.match(B,/float fgStyle/);
      if(st) assert.match(B,/fgIxDistance/);
      if(k === 2) {
        assert.ok(B.indexOf('float fgRoad') < B.indexOf('float host = fgRoad'));
        assert.ok(B.indexOf('float host = fgRoad') < B.indexOf('float mkCov'));
      }
    } else assert.equal(A,B);
    a.material.dispose(); b.material.dispose();
  }
});
function facadeEval(key,state,fields,keepStreet=false){
  const params={...streetOps,vec3:x=>x,...state};
  const code=facadeGroundPilot(true,keepStreet,STREET_PILOT_BOUNDS)[key].replace(/\b(?:float|vec3(?=\s+\w))\b/g,'let');
  return Function(...Object.keys(params),code+';return {'+fields.join(',')+'};')(...Object.values(params));
}
test('native roads only: no busway, curated pavement, pedestrian lane or unknown disk treatment',()=>{
  const base={fgStyle:1,uNativeAsphalt:1,Lr:45,cls:6,finish:0,isBus:0,isFoot:0};
  const lookup=(s={})=>facadeEval('asphaltType',{...base,...s},['fgRoad','fgMain','fgSide']);
  assert.deepEqual(lookup(),{fgRoad:1,fgMain:1,fgSide:0});
  assert.deepEqual(lookup({cls:2}),{fgRoad:1,fgMain:0,fgSide:1});
  for(const s of [{cls:1},{finish:1},{finish:11},{isBus:1},{isFoot:1},{Lr:0},{uNativeAsphalt:0},{fgStyle:0}]) {
    assert.equal(lookup(s).fgRoad,0);
  }
});
test('asphalt grants smoother darker wheel contacts to arteri and dusty shoulders to gang only at the edge',()=>{
  const base={fgRoad:1,fgMain:0,fgSide:1,al:25,Lr:50,ac:1,wR:4,acFw:0.08,muteNeg:0,mutePos:0,
    _rdN:0.5,_rdBroad:0.5,detW:1,wheelWear:0,c:1,bk:1,fgSurface:0,fgBinder:0,fgDryR:0,fgWetR:0};
  const evalRoad=(s={})=>facadeEval('asphalt',{...base,...s},['c','fgDryR','fgWetR','fgBinder','bk']);
  const gangEdge=evalRoad({ac:0.06}), gangCenter=evalRoad();
  assert.ok(gangEdge.c>gangCenter.c);
  assert.equal(evalRoad({ac:0.06,muteNeg:1}).c,gangCenter.c);
  const roadWheel=evalRoad({fgMain:1,fgSide:0,wheelWear:1});
  assert.ok(roadWheel.c<0.81 && roadWheel.c>0.75);
  assert.ok(roadWheel.fgDryR<gangCenter.fgDryR && roadWheel.fgWetR<gangCenter.fgWetR);
  assert.ok(roadWheel.bk<gangCenter.bk && roadWheel.fgWetR>=0.52);
  assert.equal(evalRoad({al:0.1,ac:0.06,fgMain:1,fgSide:0,wheelWear:1}).c,1);
});
test('prior Kebon opt-in fully wins within its bounds, feathers outside, and remains independent of facade flag',()=>{
  const loc=(x,z,st=true)=>facadeEval('locals',{vWPos:{x,z},uCel:0},['fgStyle'],st).fgStyle;
  assert.equal(loc(-970,680),0);
  assert.equal(loc(-920,680),0);
  assert.ok(loc(-918,680)>0 && loc(-918,680)<1);
  assert.equal(loc(-914,680),1);
  assert.equal(loc(-970,680,false),1);
});
test('damp texture stays rough but puddles, untreated surfaces, and tactile painted pixels preserve BRDF',()=>{
  const base={roughnessFactor:0.2,fgDryR:0.86,fgWetR:0.64,rv:0.07,wet:1,_puddleSheet:0,fgSurface:1};
  const rough=(s={})=>facadeEval('finishBRDF',{...base,...s},['roughnessFactor']).roughnessFactor;
  assert.equal(rough(),0.64);
  assert.equal(rough({_puddleSheet:1}),0.2);
  assert.equal(rough({fgSurface:0}),0.2);
  const covered=facadeEval('roadPaint',{fgSurface:1,fgBinder:1,mkCov:1,mk:1},['fgSurface','fgBinder']);
  assert.deepEqual(covered,{fgSurface:0,fgBinder:0});
  assert.equal(facadeEval('sidewalkPaint',{fgSurface:1,guideBand:1},['fgSurface']).fgSurface,0);
});
test('mapped grass loses harsh green cast; does not create soil where previous exposure was zero',()=>{
  const c=[0.065,0.14,0.044], L=c[0]*0.2126+c[1]*0.7152+c[2]*0.0722;
  // Channel-wise runner for the existing GLSL. Evaluate the actual shader math.
  const tint=(s={})=>c.map((channel,i)=>facadeEval('turf',{
    c:channel,dot:()=>L,vec3:(r,g=r,b=r)=>[r,g,b][i],
    fgStyle:1,mapped:1,underT:0.52,soil:0,rimG:0.8,tuft:0.42,fgSurface:0,fgDryR:0,fgWetR:0,...s},['c','soil']));
  const out=tint();
  assert.ok(out[1].c<0.131 && out[1].c>out[0].c && out[0].c>out[2].c);
  assert.ok(out[1].c - out[2].c < c[1] - c[2]);
  assert.ok(out.every(x=>x.soil===0));
  assert.deepEqual(tint({mapped:0}).map(x=>x.c),c);
});

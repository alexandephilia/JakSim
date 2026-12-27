import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ShaderLib, Vector4 } from 'three';
import { installCraterShader } from '../src/disaster/crater-shader.js';
import { riftLightUniforms, syncRiftLight } from '../src/disaster/rift-light.js';
const tuning={dbgEmissive:1,nightLightMul:.68,ringGlowMul:1.05};
const r={x:17,z:39,groundY:2,Rx:35,Rz:28,Ry:20,strength:1};
const src = name => readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
test('active ring bounded; independent per renderer; dim at pinch; cleared on reset or disabled emission',()=>{
 const c={U:{uNight:{value:0}}},a=riftLightUniforms(c);
 assert.equal(a.uRiftLitCount.value,0);assert.ok(a.uRiftLight.value.every(x=>x===0));
 syncRiftLight(c,[r,r,r],tuning);const b=a.uRiftLight.value;
 assert.equal(a.uRiftLitCount.value,2);assert.deepEqual([...b.slice(0,5)],[17,2,39,35,28]); assert.ok(b[6]>r.Rx*2 && b[6]<=240);const day=b[7];
 c.U.uNight.value=1;syncRiftLight(c,[r],tuning);assert.ok(b[7]>0 && b[7]<day);assert.ok(b.slice(8).every(x=>x===0));
 syncRiftLight(c,[{...r,collapsePinch:.9}],tuning);assert.ok(b[7]<day*.05);
 syncRiftLight(c,[r],{...tuning,dbgEmissive:0});assert.equal(a.uRiftLitCount.value,0);
 syncRiftLight(c,[r],tuning);syncRiftLight(c,[],tuning);assert.ok(b.every(x=>x===0));
 assert.notEqual(riftLightUniforms({}).uRiftLight.value,b);
});
test('all city surface classes use the same material-stage receiver, not a screen tint or a shadow pass',()=>{
 const ctx={};
 for(const k of ['standard','lambert','phong','depth']){
   const shader={...ShaderLib[k],uniforms:{}};
   installCraterShader(ctx,shader);
   if(k==='depth'){assert.doesNotMatch(shader.fragmentShader,/RE_Direct\(ringLight/);continue;}
   assert.equal(shader.uniforms.uRiftLight,riftLightUniforms(ctx).uRiftLight);
   assert.match(shader.fragmentShader,/RE_Direct\(ringLight/);
 }
 assert.match(src('engine/renderer.js'),/installCraterShader\(ctx, sh/);
 assert.match(src('world/ground.js'),/patch\(m, pKey/);
 assert.match(src('world/vegetation/trees-wind-bakes.js'),/patch\(m, 'tree3'/);
 assert.match(src('world/buildings/building-mat.js'),/patch\(/);
});
test('solid horizon writes march depth before the one fluid composite; no global cloud spill',()=>{
 const g=src('post/pipeline.js'), v=src('post/meteor-field.js');
 assert.ok(g.indexOf('hdr0 = renderSingularityDome(')<g.indexOf('hdr0 = meteorField('));
 assert.match(g,/Object.assign\(GRADE.uniforms, riftLightUniforms\(ctx\)\)/);
 // Opaque depth bounds both the first occupied interval and the final march.
 assert.match(v,/vf = min\(vf, opaqueDomeDepth\)/);
 assert.match(v,/tf = min\(tf,opaqueDomeDepth\)/);
 assert.match(v,/sampleRiftArc\(wp,ringA,ringB\)/);
 assert.doesNotMatch(g,/_fCl\.rgb \+= vec3\(1\.15, 0\.08/);
});

test('Rift radiance sees the same live outage descriptor as GRADE and opts only its own light out of dimming', () => {
  const live = [new Vector4(0,0,100,1), ...Array.from({length:3}, () => new Vector4())];
  const ctx = { U: {uNight:{value:.86}}, GRADE: {uniforms:{uOutages:{value:live}}} };
  syncRiftLight(ctx,[r],tuning);
  const sh={...ShaderLib.standard, uniforms:{}};
  installCraterShader(ctx,sh);
  assert.equal(sh.uniforms.uRiftWorldOutages.value,live);
  assert.equal(sh.uniforms.uRiftNight.value,.86);
  assert.match(sh.fragmentShader,/ringLight.color = riftSpectrum\*arc.w\*riftCompensateOutage/);
  assert.match(src('post/pipeline.js'), /hdr0 \*= 1\. - \.72 \* outage \* uNight/);
});

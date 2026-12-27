import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/post/pipeline.js', import.meta.url), 'utf8');
const ops = {
  float: Number, max: Math.max, min: Math.min, length: Math.abs,
  mod: (x,y) => x % y, mix:(a,b,t) => a+(b-a)*t,
  smoothstep(a,b,x) { const t=Math.max(0, Math.min(1, (x-a)/(b-a))); return t*t*(3-2*t); }
};
// Evaluate the actual scalar shader expressions, not a second, drifting model.
function scalar(name, values) {
  const expr = src.match(new RegExp('(?:float|vec3) '+name+' = ([^;]+);'))?.[1];
  assert.ok(expr, 'missing shader expression '+name);
  const vars = {...ops, ...values};
  return Function(...Object.keys(vars), 'return ('+expr+')')(...Object.values(vars));
}
test('sun donor visibility uses vertical gain along a *horizontal* 24 metre ray', () => {
  const vis = (elevation, height) => {
    const rad=elevation*Math.PI/180;
    const sunSlope=scalar('sunSlope',{uSunDir:{y:Math.sin(rad),xz:Math.cos(rad)}});
    const rayH=scalar('rayH',{selfH:2,sunSlope});
    return scalar('sunVis',{rayH,occH:height});
  };
  assert.equal(vis(20,31),0); // nearby building masks the low morning sun
  assert.equal(vis(78,31),1); // same obstacle cannot occlude near-overhead sunlight
  assert.equal(vis(89.999,140),1);
  assert.equal(vis(40,2),1);
});
test('landuse bytes are decoded before diffuse transfer; near/far donors cancel pairwise opposite azimuth bias', () => {
  for (const rgb of [0.18,0.34,0.52,0.76,0.94]) {
    const linear=Math.pow((rgb+.055)/1.055,2.4);
    assert.ok(Math.abs(scalar('luLinear',{lu:{rgb}})-linear)<.002);
  }
  const radii=(dayK)=>Array.from({length:8},(_,i)=>scalar('rad',{nearRing:scalar('nearRing',{i,dayK})}));
  const day=radii(1);
  assert.deepEqual(day.slice(0,4),day.slice(4,8));
  assert.equal(new Set(day).size,2);
  assert.deepEqual(radii(0),[16,16,16,16,38,38,38,38]);
});
test('camera-scale resolve targets unresolved interior detail, not nearby materials, hard silhouettes, or flat color', () => {
  const body=src.match(/float unresolvedDetail\(float ppm, float span, float directionalEdge\)\s*\{([^}]+)\}/)?.[1];
  assert.ok(body);
  const weight=Function('ppm','span','directionalEdge','smoothstep',body.replace(/\bfloat\b/g,'const'));
  const k=(ppm,span,edge)=>weight(ppm,span,edge,ops.smoothstep);
  assert.ok(k(.35,.07,.15)>.85);
  assert.equal(k(3,.07,.15),0); // resolved close-up repeat
  assert.equal(k(.35,.07,.80),0); // coherent, low-contrast edge
  assert.equal(k(.35,.35,.10),0); // strong isolated highlight
  assert.equal(k(.35,0,.10),0);
  assert.match(src,/Object\.assign\(GRADE\.uniforms, \{ uPpm: U\.uPpm/); // ShaderPass clones input uniforms
});

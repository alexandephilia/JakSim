import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { injectSurface, surfaceAtlas, SURFACE_REALISM } from '../src/world/arch/surface-realism.js';

test('offline + unselected paths preserve both published atlases; only known wall/roof paths may swap', () => {
  assert.equal(SURFACE_REALISM,false);
  const sh={fragmentShader:'void main() {}'};
  injectSurface(sh);
  assert.equal(sh.fragmentShader,'void main() {}');
  for(const x of ['wall','roof-tile']){
    const a='assets/buildings/'+x+'-pbr.webp';
    assert.equal(surfaceAtlas(a),a);
    const b=surfaceAtlas(a,true);
    assert.equal(b,a.replace('.webp','-surface.webp'));
    const bytes=readFileSync('public/'+b);
    assert.equal(bytes.toString('ascii',12,16),'VP8L');
    const sizes=bytes.readUInt32LE(21);
    assert.deepEqual([(sizes & 16383)+1,((sizes>>>14)&16383)+1],[1024,1024]);
    assert.ok((sizes>>>28)&1,'roughness alpha channel');
  }
  for(const x of ['assets/buildings/interior-room-atlas.webp','assets/trees/leaf.webp']) assert.equal(surfaceAtlas(x,true),x);
});
test('on explicitly, shared semantic shader is injected once before main without a texture read, discard or time input', async () => {
  globalThis.window={location:{search:'?surfaceRealism=1'}};
  try {
    const m=await import('../src/world/arch/surface-realism.js?on');
    const sh={fragmentShader:'// header\nvoid main() { }'};
    m.injectSurface(sh);
    assert.equal(m.SURFACE_REALISM,true);
    assert.ok(sh.fragmentShader.indexOf('void jsSurfaceWall')<sh.fragmentShader.indexOf('void main()'));
    assert.doesNotMatch(m.SURFACE_GLSL,/\b(?:uTime|uHour|discard|texture|textureGrad|textureLod|cast)\b\s*\(/);
  } finally { delete globalThis.window; }
});
const magick=spawnSync('magick',['-version'],{stdio:'ignore'}).status===0;
test('actual packed response lowers brick mortar relative to units and sculpts the ceramic overlap', {skip:!magick}, () => {
  const decode=path=>{ const result=spawnSync('magick',['public/assets/buildings/'+path,'-depth','8','rgba:-'],{maxBuffer:6*1024*1024}); assert.equal(result.status,0); return result.stdout; };
  for(const [type,origX,origY] of [['wall',512,0],['roof-tile',0,0]]){
    const a=decode(type+'-pbr.webp'),b=decode(type+'-pbr-surface.webp');
    const difference=(x,y,k)=>{ const i=4*((origY+16+y)*1024+origX+16+x)+k; return b[i]-a[i]; };
    const seam=[],field=[];
    for(let x=6;x<474;x+=7) for(let y=0;y<480;y++){
      const c=((y+0.5)/(type==='wall'?40:60))%1;
      if(c<0.028) seam.push(difference(x,y,2)); else if(c>.25&&c<.55) field.push(difference(x,y,2));
    }
    const mean=v=>v.reduce((x,y)=>x+y,0)/v.length;
    assert.ok(mean(seam)<mean(field)-13,type+' cavity is concentrated at the course, not a uniform dark texture');
  }
});

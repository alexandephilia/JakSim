import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {initMath} from '../src/core/math.js';
import {trimWindow, inHIWindowTile} from '../src/world/buildings/hi-window.js';
import {preparePrimitiveTemplates,CellGeometryBuilder} from '../src/world/buildings/place-streamer.js';
import {sceneCost} from '../src/core/scene-cost.js';

const ctx={};
initMath(ctx);
const src=readFileSync('src/world/buildings/facade-modules.js','utf8');
const win=new Function('THREE','mergeGeometries','colorize',
  src.slice(src.indexOf('    const bx ='),src.indexOf('    const white ='))+
  'const white=g=>colorize(g,()=>[1,1,1]); return '+
  src.slice(src.indexOf('win: mergeGeometries([')+5,src.indexOf(',\n      grille:',src.indexOf('win: mergeGeometries([')))
)(THREE,mergeGeometries,ctx.colorize);
const winHI=trimWindow(win);
const pre=enabled=>preparePrimitiveTemplates(enabled?{win,winHI}:{win},
  {win:[.82],winHI:[.82]},new Set(),{win:'win',winHI:'win'},{tier:1});

function bake(enabled,coords){
  const b=new CellGeometryBuilder(pre(enabled)),group=new THREE.Group();
  for(const [x,z] of coords) b.addPrim('win',x,12,z,.63,1.42,2.1,1,[.48,.33,.19]);
  const cost=b.bakeMaterialStep(2,group,{win:new THREE.MeshStandardMaterial()},null,{dropCpu:false});
  return {cost,mesh:group.children[0]};
}

test('HI keeps window envelope, projecting sill and recess while reducing packed geometry',()=>{
  win.computeBoundingBox(); winHI.computeBoundingBox();
  assert.ok(winHI.boundingBox.equals(win.boundingBox));
  const points=[[-500,1256]];
  const a=bake(false,points),b=bake(true,points);
  assert.equal(a.cost.tris,62);
  assert.equal(b.cost.tris,34);
  assert.equal(b.cost.drawCalls,a.cost.drawCalls);
  assert.ok(b.cost.estBytes<a.cost.estBytes);
  console.log({stock:a.cost,pilot:b.cost});
  const attrs=b.mesh.geometry.attributes;
  for(const key of ['position','aOrigin','aMatRole','normal','color']){
    const attr=attrs[key];
    assert.deepEqual(attr.array.slice(0,4*attr.itemSize),a.mesh.geometry.attributes[key].array.slice(0,4*attr.itemSize));
  }
  const fade=attrs.aModFade.array;
  assert.deepEqual([...fade.slice(0,8)].filter((_,i)=>i%2).sort(),[1,2,3,4]);
  for(let i=0;i<fade.length;i+=2){
    assert.equal(fade[i],82);
    if(i>=8) assert.equal(fade[i+1],0);
  }
});

test('HI mixed batch retains default neighbouring windows and reports only pilot count',()=>{
  assert.ok(inHIWindowTile(-840,840));
  assert.ok(!inHIWindowTile(0,1256)&&!inHIWindowTile(-500,1680));
  const {cost,mesh}=bake(true,[[-500,1256],[-500,839],[1,1256],[-300,1220]]);
  assert.equal(cost.tris,192);
  const opaque=[{geometry:mesh.geometry,object:mesh,material:mesh.material}];
  const [row]=sceneCost({renderLists:{get:()=>({opaque})}},{});
  assert.equal(row.hiWindows,2);
  assert.equal(cost.drawCalls,1);
});

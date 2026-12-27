// Offline entry to the same seeded prototypes used by the browser.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mulberry } from '../src/core/math.js';

export function loadTreeGenerators() {
  const src = readFileSync(new URL('../src/world/vegetation/trees-wind-bakes.js', import.meta.url), 'utf8');
  const [a,b,c,d] = ['const ATLAS_N =','const leafAtlas =','const SPEC =','const treeWind = ctx.treeWind = createTreeWind();'].map(s=>src.indexOf(s));
  if (!(a>0 && a<b && b<c && c<d)) throw Error('Tree prototype boundaries changed');
  return new Function('THREE','mulberry','CFG','renderer',src.slice(a,b)+src.slice(c,d)+
    'return { ATLAS_N, ATLAS_COLS, ATLAS_ROWS, SPEC, genTree };')(
    THREE,mulberry,{atlas:128,mobileLite:false},{capabilities:{maxTextureSize:4096}});
}

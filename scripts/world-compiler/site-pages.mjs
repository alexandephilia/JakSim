import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { makeProceduralSink } from '../../src/world/arch/component-builders.js';
import { CellGeometryBuilder } from '../../src/world/buildings/place-streamer.js';
import { emitSiteFrontage } from '../../src/world/buildings/site-frontage.js';
import { PAGE_VERSION, fields, pageKey, siteFrameKey } from '../../src/world/buildings/site-pages.js';
import { packMaterialBucket } from '../../src/workers/geo-pack-core.js';

const hash = v => createHash('sha256').update(v).digest('hex');
const sources = ['scripts/world-compiler/site-pages.mjs','src/world/buildings/site-frontage.js',
  'src/world/buildings/site-pages.js','src/world/arch/component-builders.js','src/world/arch/tectonic-kernel.js',
  'src/world/arch/material-roles.js','src/workers/geo-pack-core.js','src/world/buildings/host-frame.js','src/world/buildings/parcel-composer.js','src/world/arch/site-context.js'];
const schema = hash(sources.map(file=>hash(readFileSync(new URL('../../'+file,import.meta.url)))).join(''));

export function compilePages(suffix, sites) {
  const groups = new Map(), pages = {};
  for (const site of sites) {
    const key = pageKey(site.mount);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(site);
  }
  for (const [key,rows] of groups) {
    const dependency = hash(JSON.stringify([schema,rows.map(({B,f,mount})=>[B.r.id,mount,siteFrameKey(f,B.r.h)])]));
    const file = `public/compiled/front${suffix}_${key}.bin.gz`;
    pages[key] = dependency;
    if (existsSync(file) && existsSync(file+'.key')) {
      const [prior,checksum] = readFileSync(file+'.key','utf8').split(' ');
      if (prior===dependency && checksum===hash(readFileSync(file))) continue;
    }
    const entries = {}, chunks = [];
    let cursor = 0;
    for (const {B,f,mount} of rows) {
      const builder = new CellGeometryBuilder({});
      const result = emitSiteFrontage(B,f,mount,builder,makeProceduralSink(builder));
      if (result !== mount[0]) continue;
      const buckets = [];
      for (let mi=0;mi<builder.geoQueues.length;mi++) {
        const geoItems = builder.geoQueues[mi];
        if (!geoItems.length) continue;
        const vTotal=builder.geoVCount[mi], iTotal=builder.geoICount[mi];
        const packed = packMaterialBucket({geoItems,vTotal,iTotal},false,[]);
        const arrays = Object.values(packed).map((a,i)=>{
          if (!(a instanceof fields[i])) throw new Error('Site ABI mismatch');
          const offset = cursor, padding = (4-a.byteLength%4)%4;
          chunks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.alloc(padding));
          cursor += a.byteLength + padding;
          return [offset,a.length];
        });
        buckets.push({mi,arrays});
        for (const item of geoItems) item.geo.dispose();
      }
      entries[B.r.id] = {frame:siteFrameKey(f,B.r.h),buckets};
    }
    const json = Buffer.from(JSON.stringify({version:PAGE_VERSION,dependency,entries}));
    const head = Buffer.alloc(4+4*Math.ceil(json.length/4));
    head.writeUInt32LE(json.length); json.copy(head,4);
    const data = gzipSync(Buffer.concat([head,...chunks]),{level:4});
    writeFileSync(file,data);
    writeFileSync(file+'.key',dependency+' '+hash(data));
  }
  return pages;
}

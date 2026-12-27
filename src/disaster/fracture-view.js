import { Box3, BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, ShaderChunk, Sphere } from 'three';
import { fractureGeometry } from './fracture-geometry.js';
import { installCraterShader } from './crater-shader.js';

const PAGE = 16384 * 9;
const SHADOW_LOOKUP = 'shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );';
export const SLAB_SHADOW_VERTEX = ShaderChunk.shadowmap_vertex.replace(SHADOW_LOOKUP,
  'shadowWorldPosition = worldPosition + vec4( 0.0, 6.0 * directionalLightShadows[ i ].shadowNormalBias, 0.0, 0.0 );');
const MAX_PAGES = 16;

// Keep each surface contiguous. A second strike only compacts the affected
// page, not the entire district, and never leaves another copy at the old cut.
export function createFractures(ctx) {
  const pages = [], hosts = new Map(), forming=new Set();
  // Local triangle offsets survive compaction. Read live Y values as each
  // layer accumulates, keeping the collision surface on the rendered mesh.
  const cells=new Map();
  let revision=0;
  function indexHeap(slot){
    revision++;
    const a=slot.page.pos.array;
    slot.bins=new Map();
    for(let k=0;k<slot.length;k+=9){
      const i=slot.offset+k;
      const ax=a[i],az=a[i+2],bx=a[i+3],bz=a[i+5],cx=a[i+6],cz=a[i+8];
      if(Math.abs((bx-ax)*(cz-az)-(cx-ax)*(bz-az))<1e-6)continue;
      const x1=Math.floor(Math.max(ax,bx,cx)/8),z1=Math.floor(Math.max(az,bz,cz)/8);
      for(let x=Math.floor(Math.min(ax,bx,cx)/8);x<=x1;x++){
        for(let z=Math.floor(Math.min(az,bz,cz)/8);z<=z1;z++){
          const key=x*65536+z;
          if(!slot.bins.has(key)){
            if(!cells.has(key))cells.set(key,new Set());
            cells.get(key).add(slot);
            slot.bins.set(key,[]);
          }
          slot.bins.get(key).push(k);
        }
      }
    }
  }
  function heightAt(x,z){
    const key=Math.floor(x/8)*65536+Math.floor(z/8);
    const group=cells.get(key);
    if(!group)return -Infinity;
    let top=-Infinity;
    for(const slot of group){
      const a=slot.page.pos.array;
      for(const k of slot.bins.get(key)){
        const i=slot.offset+k,dx=x-a[i],dz=z-a[i+2];
        const bx=a[i+3]-a[i],bz=a[i+5]-a[i+2],cx=a[i+6]-a[i],cz=a[i+8]-a[i+2];
        const det=bx*cz-cx*bz,u=(dx*cz-dz*cx)/det,v=(dz*bx-dx*bz)/det;
        if(u>=-1e-6 && v>=-1e-6 && u+v<=1.000001)
          top=Math.max(top,(1-u-v)*a[i+1]+u*a[i+4]+v*a[i+7]);
      }
    }
    return top;
  }
  let liveVertices=0;
  function finish(slot){
    if(forming.delete(slot)){
      revision++;
      liveVertices-=slot.length/3;
      slot.deposit=null;
    }
  }
  // Packed vertices of the non-rigid aggregate. A travelling front grows
  // from the failed edge. Loose colliders are handled separately by debris.
  function deposit(slot,record){
    const count=slot.length/3;
    if(liveVertices+count>(ctx.CFG?.mobileLite?15000:65000))return;
    const e=record.entity;
    const height=Math.max(1,e.y1-e.y0);
    const time=Math.sqrt(2*height/9.81);
    const pos=slot.page.pos.array;
    const layer=slot.deposit=new Float32Array(count*3);
    const width=Math.max(1,record.footprint||Math.hypot(e.x1-e.x0,e.z1-e.z0)||10);
    for(let k=0;k<slot.length;k+=3){
      const o=slot.offset+k,x=pos[o],z=pos[o+2];
      layer[k]=pos[o+1];
      layer[k+1]=Math.min(pos[o+1],ctx.getGroundY(x,z)+.025);
      layer[k+2]=Math.min(1,Math.hypot(x-(record.contactX??x),z-(record.contactZ??z))/width);
      pos[o+1]=layer[k+1];
      slot.page.geo.boundingBox.min.y=Math.min(slot.page.geo.boundingBox.min.y,layer[k+1]);
    }
    slot.age=0; slot.duration=time*(record.material==='steel'?1.15:.87);
    forming.add(slot);liveVertices+=count;
  }
  function step(dt){
    for(const slot of forming){
      const a=slot.deposit,attr=slot.page.pos;
      slot.age+=dt;
      const t=slot.age/slot.duration;
      for(let k=0;k<a.length;k+=3){
        const f=Math.max(0,Math.min(1,t-.32*a[k+2]));
        const fill=f*f*(3-2*f);
        attr.array[slot.offset+k+1]=a[k+1]+(a[k]-a[k+1])*fill;
      }
      const start=slot.offset,end=start+slot.length,range=attr.updateRanges[0];
      if(range){
        const last=Math.max(end,range.start+range.count);
        range.start=Math.min(range.start,start);range.count=last-range.start;
      }else attr.addUpdateRange(start,slot.length);
      attr.needsUpdate=true;
      if(t>=1.32){finish(slot);if(ctx.SH)ctx.SH.localCutDirty=ctx.SH.damageDirty=true;}
    }
  }
  let scope, material, depth, reduced = 0;
  function allocate() {
    if (!scope) {
      scope = ctx.resources.createScope('disaster-fractures');
      material = scope.trackMaterial(new MeshStandardMaterial({
        roughness: 0.95, vertexColors: true, flatShading: true, side: DoubleSide,
      }));
      // A host's long floor triangles can span a later excavation even if all
      // three corners are supported. Cut them against the same field as depth.
      material.onBeforeCompile = shader => {
        installCraterShader(ctx, shader, { debris: true });
        // The slabs carry no normals (flat shaded), so three's normal bias is
        // zero and every heap top shadowed itself: navy acne that crawled as
        // the cascade texel changed with zoom. Look up the shadow a fixed
        // ~1.3 texels above the surface instead; the city's own bias scales
        // with zoom, so this follows it.
        shader.vertexShader = shader.vertexShader.replace('#include <shadowmap_vertex>', SLAB_SHADOW_VERTEX);
      };
      material.customProgramCacheKey = () => 'disaster-fracture-v2';
      depth = scope.trackMaterial(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }));
      // A fixed metre-scale offset buries low piles below the receiver.
      depth.onBeforeCompile = shader => {
        installCraterShader(ctx, shader, { debris: true });
        shader.uniforms.uSlabTexelM = ctx.U?.uShadowTexM ?? {value:.25};
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', 'transformed.y -= SLAB_CAST_DROP;\n#include <project_vertex>');
        shader.vertexShader = 'uniform float uSlabTexelM;\n#define SLAB_CAST_DROP clamp(0.18 * uSlabTexelM, 0.008, 0.08)\n' + shader.vertexShader;
      };
      depth.customProgramCacheKey = () => 'disaster-fracture-depth-v2';
    }
    const geo = scope.trackGeometry(new BufferGeometry());
    const pos = new BufferAttribute(new Float32Array(PAGE), 3).setUsage(DynamicDrawUsage);
    const tint = new BufferAttribute(new Uint8Array(PAGE), 3, true).setUsage(DynamicDrawUsage);
    geo.setAttribute('position', pos);
    geo.setAttribute('color', tint);
    geo.boundingBox = new Box3();
    geo.boundingSphere = new Sphere();
    const mesh = new Mesh(geo, material);
    mesh.customDepthMaterial = depth;
    mesh.name = `disaster-fracture-${pages.length}`;
    // CPU pages stay writable for later strikes, but the surviving slabs
    // belong in both static cascades, including when dynamic shadows fade.
    mesh.userData.noCold = mesh.userData.noSplit = true;
    mesh.receiveShadow = mesh.castShadow = true;
    ctx.scene.add(mesh);
    ctx.shadowRegistry?.trackStatic(mesh, scope);
    scope.trackCleanup(() => mesh.removeFromParent());
    const page = { geo, pos, tint, used: 0, entries: [] };
    pages.push(page);
    return page;
  }
  function changed(page, offset) {
    if (ctx.SH) ctx.SH.localCutDirty = ctx.SH.damageDirty = true;
    page.geo.setDrawRange(0, page.used / 3);
    if (page.used === offset) return;
    for (const attr of [page.pos, page.tint]) {
      const range = attr.updateRanges[0];
      if (range) {
        range.start = Math.min(range.start, offset);
        range.count = page.used - range.start;
      } else attr.addUpdateRange(offset, page.used - offset);
      attr.needsUpdate = true;
    }
  }
  function remove(slot) {
    finish(slot);
    if(slot.bins)revision++;
    if(slot.bins)for(const key of slot.bins.keys()){
      const group=cells.get(key);
      group.delete(slot);
      if(!group.size)cells.delete(key);
    }
    const { page, offset, length } = slot;
    for (const attr of [page.pos, page.tint]) attr.array.copyWithin(offset, offset + length, page.used);
    page.used -= length;
    const index = page.entries.indexOf(slot);
    page.entries.splice(index, 1);
    for (let i = index; i < page.entries.length; i++) page.entries[i].offset -= length;
    changed(page, offset);
  }

  function replace(record,animate=false) {
    if (record.state < 2) return true;
    const old = hosts.get(record.id);
    const near = record.distance < 120 || record.floors >= 6;
    const priority = record.distance < 12 || record.floors >= 12;
    let detail = priority || (near && pages.length < 7) ? 2 : pages.length < 12 ? 1 : 0;
    let page, data;
    // Bespoke stumps keep their own geometry below the cut (capped by the
    // collapse view); a footprint prism there is what turned Monas into a box.
    // Only the rubble at the foot is added.
    const shape = record.arch?.bespoke && record.state < 4
      ? { ...record, state: 4, cutY: record.entity.y0, floors: 1 } : record;
    for (; detail >= -1; detail--) {
      data = fractureGeometry(shape, (x, z) => ctx.getGroundY(x, z), detail);
      if (!data.positions.length || data.positions.length > PAGE) continue;
      page = pages.find(p => p.used + data.positions.length <= PAGE + (p === old?.page ? old.length : 0));
      if (!page && pages.length < MAX_PAGES) page = allocate();
      if (page) break;
    }
    if (!page) {
      if (old) { remove(old); hosts.delete(record.id); }
      return false;
    }
    if (detail <= 0) reduced++;
    if (old) remove(old);
    const slot = { page, offset: page.used, length: data.positions.length };
    hosts.set(record.id, slot);
    page.entries.push(slot);
    page.pos.array.set(data.positions, page.used);
    page.tint.array.set(data.colors, page.used);
    page.used += slot.length;
    changed(page, slot.offset);
    const { min, max } = page.geo.boundingBox;
    for (let i = slot.offset; i < page.used; i += 3) {
      const x = page.pos.array[i], y = page.pos.array[i + 1], z = page.pos.array[i + 2];
      min.x = Math.min(min.x, x); min.y = Math.min(min.y, y); min.z = Math.min(min.z, z);
      max.x = Math.max(max.x, x); max.y = Math.max(max.y, y); max.z = Math.max(max.z, z);
    }
    if(record.state===4 && record.capturedBy==null && !record.excavated)indexHeap(slot);
    if(animate && record.state===4) deposit(slot,record);
    page.geo.boundingBox.getBoundingSphere(page.geo.boundingSphere);
    return true;
  }

  function reset() {
    scope?.dispose();
    scope = material = depth = null;
    hosts.clear();cells.clear();forming.clear();liveVertices=0;revision++;
    pages.length = reduced = 0;
  }
  function stats() {
    return { surfaces: hosts.size, batches: pages.length, triangles: pages.reduce((n, p) => n + p.used / 9, 0), reduced };
  }
  function erase(id) {
    const slot=hosts.get(id);
    if(!slot)return;
    remove(slot);
    hosts.delete(id);
  }
  return { replace, erase, reset, stats, step, heightAt,revision:()=>revision };
}

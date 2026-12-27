import * as THREE from 'three';

// A proxy only replaces the triangle list. Instance buffers, transforms,
// material, owner order and conservative bounds stay on the same mesh.
export function makeLotProxy(source) {
  const boxes = source.userData.lotBoxes;
  if (!boxes?.length || source.index || source.groups.length) return null;
  const vertices = source.attributes.position.count;
  const indices = [];
  let cursor = 0;
  for (let k=0; k<boxes.length; k+=5) {
    const first=boxes[k], end=boxes[k+1], w=boxes[k+2], h=boxes[k+3], d=boxes[k+4];
    // Retain every authored face outside the tagged rectangular components.
    while (cursor < first) indices.push(cursor++);
    // Keep the broad faces of thin slabs. A narrow vertical pole retains both
    // vertical axes so it still reads from either side of a street.
    const thin = Math.min(w,h,d);
    const cutoff = thin <= .16 ? Math.min(.16, Math.max(w,h,d)*.33) : 0;
    const largestFace = Math.max(w*h,h*d,w*d);
    for (let i=first; i<end; i+=6) {
      const axis = (i-first)/12 | 0;
      const area = axis===0 ? w*h : axis===1 ? h*d : w*d;
      const poleSide = axis !== 2 && w <= .16 && d <= .16 && h > .16;
      if (!poleSide && area < largestFace && area < cutoff * Math.max(w,h,d)) continue;
      for (let j=0;j<6;j++) indices.push(i+j);
    }
    cursor=end;
  }
  while (cursor < vertices) indices.push(cursor++);
  if (indices.length > vertices*.94) return null;
  const proxy = new THREE.BufferGeometry();
  for (const key in source.attributes) proxy.setAttribute(key,source.attributes[key]);
  proxy.setIndex(indices);
  proxy.boundingBox=source.boundingBox?.clone() ?? null;
  proxy.boundingSphere=source.boundingSphere?.clone() ?? null;
  return proxy;
}

export function createLotLOD(scope) {
  const cache=new Map(), batches=[];
  let far=false;
  return {
    register(mesh) {
      const source=mesh.geometry;
      if (!cache.has(source)) {
        const proxy=makeLotProxy(source);
        if (proxy) scope?.trackGeometry?.(proxy);
        cache.set(source,proxy);
      }
      const proxy=cache.get(source);
      if (proxy) batches.push({mesh,source,proxy});
    },
    get active(){return far && batches.length>0;},
    get count(){return batches.length;},
    update(ppm,perspective) {
      // Orthographic projected size is common to every block. Keep perspective
      // detailed until individual nearest depths can be bounded conservatively.
      const next = !perspective && ppm>0 && ppm < (far ? 2.35 : 1.85);
      if (next===far || !batches.length) return false;
      far=next;
      for (const {mesh,source,proxy} of batches) {
        // A fracture or rebuild owns its replacement mesh.
        if (mesh.geometry === (far ? source : proxy)) mesh.geometry=far ? proxy : source;
      }
      return true;
    }
  };
}

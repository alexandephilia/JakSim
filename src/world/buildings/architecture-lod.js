import { Frustum, Matrix4, Box3 } from 'three';
// One slot per chunkKey. Both builders consume the same ordered prism/roof
// stream. A slot never owns simulation state or changes the damage source.
export function createArchitectureLOD(ctx) {
  const cells = new Map(), frustum = new Frustum(), projection = new Matrix4(), bounds = new Box3();
  const published = new Set();
  const outputs = ctx.PARCEL_ASSETS?.meta?.outputs;
  const revision = outputs?.['public/compiled/world-canonical.json.gz'] || outputs?.['public/compiled/world.json.gz'];
  let gaps = 0, duplicate = 0, premature = 0;
  let pending = 0, swaps = 0, heldFrames = 0;
  function register(key, kind, mesh) {
    let cell = cells.get(key);
    if (!cell) {
      const [i,j,region] = key.split(',');
      cell = { key, region, x:ctx.SX0+(Number(i)+.5)*420, z:ctx.SZ0+(Number(j)+.5)*420, near:null, far:null, current:null };
      cells.set(key,cell);
    }
    if (cell[kind]) throw new Error('Duplicate architecture owner '+key+' '+kind);
    mesh.userData.archCell = key;
    mesh.userData.archRevision = revision;
    mesh.userData.noSplit = true;
    mesh.visible = false;
    cell[kind] = mesh;
    mesh.addEventListener('removed', () => {
      if (cell[kind] === mesh) cell[kind] = null;
      if (cell.current === mesh) cell.current = null;
    });
  }
  function status(mesh) {
    if (!mesh) return 0;
    const e = ctx.coldStore?.residency?.(mesh);
    if (!e) return mesh.userData.uploaded ? 2 : 1;
    return e.gpu || e.uploads >= e.attrs.length ? 2 : e.arrays && !e.busy && !e.staged ? 1 : 0;
  }
  function commit(cel, overview, x, z, radius, upload, limit = 1, deadline = Infinity) {
    pending = gaps = duplicate = premature = 0;
    const cam = ctx.state.cam;
    if (cam) frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem,cam.reversedDepth);
    for (const cell of cells.values()) {
      const {near,far} = cell;
      const blocked = !!cell.region && !published.has(cell.region);
      const wanted = overview ? far || near : near || far;
      if (near) near.userData.lodWanted = !cel && wanted === near;
      if (far) far.userData.lodWanted = !cel && wanted === far;
      bounds.min.set(cell.x-235,-5,cell.z-235);
      bounds.max.set(cell.x+235,200,cell.z+235);
      const local = !cel && (cam ? frustum.intersectsBox(bounds) : (cell.x-x)**2 + (cell.z-z)**2 <= (radius+300)**2);
      let next = cell.current;
      if (local) {
        let ready = status(wanted);
        // A CPU-ready mesh is not free: Three uploads every attribute on
        // first draw. Use an already resident owner until staging admits it.
        if (ready !== 2 && status(next) !== 2) {
          const fallback = wanted === near ? far : near;
          if (status(fallback) === 2) next = fallback;
        }
        if (!blocked && far && !ready && (!status(next) || (wanted === far && limit > 0))) {
          const entry = ctx.coldStore?.residency?.(far);
          if (entry?.skyline && (!cam || frustum.intersectsSphere(entry.world))) {
            ctx.coldStore.restoreOverview(far);
            ready = status(wanted);
          }
        }
        if (ready === 1 && limit > 0 && next && next !== wanted && status(next) && (deadline === Infinity || performance.now() < deadline)) {
          if (upload(wanted)) {
            wanted.userData.uploaded = true;
            ready = 2;
          }
          limit--;
        }
        // On first entry the main draw uploads decoded buffers. When replacing
        // a resident, the offscreen draw must have submitted all buffers first.
        if (ready === 2 || (!status(next) && ready)) next = wanted;
        if (!status(next)) next = status(far) ? far : status(near) ? near : null;
        const entry = wanted && ctx.coldStore?.residency?.(wanted);
        if (wanted && (!next || next !== wanted) && (!cam || !entry || frustum.intersectsSphere(entry.world))) pending++;
      }
      if (next !== cell.current) {
        const wasEmpty = !cell.current;
        cell.current = next;
        swaps++;
        ctx.state._staticVisDirty = true;
        // Swapping identical-silhouette far<->near LODs must NOT force 25 consecutive 3072^2 static shadow rebakes!
        // Only force immediate static shadow bake on first-ever cell appearance; routine LOD swaps settle via _staticVisDirty.
        if (wasEmpty && ctx.SH) ctx.SH.needStatic = true;
      }
      // A retained owner is not a request to re-upload a parked VBO in the
      // whole-city shadow pass. Prefetch and shadow margins belong to coldStore.
      if (local && !blocked && next) ctx.coldStore?.ensureBounds?.(next);
      if (near) near.visible = !cel && !blocked && near === next;
      if (far) far.visible = !cel && !blocked && far === next;
      if (local) {
        if (near?.visible && far?.visible) duplicate++;
        if (blocked && (near?.visible || far?.visible)) premature++;
        if (!blocked && wanted && !next) {
          // A jump can outrun both decoders. Request the smaller fallback
          // as well, even when the target is the detailed representation.
          if (far) far.userData.lodWanted = true;
          const e = ctx.coldStore?.residency?.(wanted);
          if (!cam || !e || frustum.intersectsSphere(e.world)) gaps++;
        }
      }
    }
    if (pending) ctx.state.needRender = true;
  }
  function canPresent() {
    if (gaps === 0) return true;
    heldFrames++;
    return false;
  }
  return { register, commit, canPresent, publishRegion:id=>published.add(id), get pending(){return pending;}, stats:()=>({revision,cells:cells.size,pending,swaps,gaps,heldFrames,duplicate,premature}) };
}

// Regional LMK flushes yield inside a material batch. Keep their layers
// unpublished through the final split, damage replay and visible uploads.
export function createRegionActivation(ctx) {
  const batches = new Map(), frustum = new Frustum(), projection = new Matrix4();
  let waiting = null;
  function stageOne(batch, mesh) {
    if (!mesh || batch.seen.has(mesh)) return;
    if (mesh.userData?.dyn || mesh.isLight || mesh.isCamera) return;
    if (mesh.isMesh || mesh.isInstancedMesh || mesh.isLine || mesh.isPoints) {
      batch.seen.add(mesh);
      batch.items.push([mesh, mesh.layers.mask]);
      mesh.layers.mask = 0;
    }
    const ch = mesh.children;
    if (ch && ch.length) {
      for (let i = 0; i < ch.length; i++) stageOne(batch, ch[i]);
    }
  }
  function stage(mesh, regionId = ctx.emittingRegion) {
    if (!regionId || !mesh) return;
    let batch = batches.get(regionId);
    if (!batch) batches.set(regionId, batch = { items: [], seen: new Set() });
    stageOne(batch, mesh);
  }
  function prepare(id) {
    const batch = batches.get(id);
    if (!batch || !batch.items.length) { batches.delete(id); ctx.architectureLOD?.publishRegion(id); return; }
    if (waiting) throw new Error('Concurrent regional flush');
    const leaves = [];
    for (const [mesh] of batch.items) {
      if (mesh.children.length && !mesh.geometry?.attributes?.position?.count) leaves.push(...mesh.children);
      else leaves.push(mesh);
    }
    ctx.state.needRender = true;
    return new Promise((resolve,reject)=>{
      waiting = {id,batch:batch.items,leaves,cursor:0,resolve,reject};
    });
  }
  function pump(maxUploads = 2, budgetMs = 1.5) {
    if (!waiting || ctx.state.contextLost) return;
    const {id,batch,leaves,resolve,reject} = waiting;
    const cam = ctx.state.cam;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem,cam.reversedDepth);
    const deadline = performance.now() + budgetMs;
    let uploads = 0;
    try {
      while (waiting.cursor < leaves.length) {
        ctx.state.needRender = true;
        const m = leaves[waiting.cursor];
        const e = ctx.coldStore?.residency?.(m);
        if (m.visible && m.parent && (e ? frustum.intersectsSphere(e.world) : (m.geometry && frustum.intersectsObject(m)))) {
          if (e && !e.gpu && !e.arrays) {
            // LOD commit can overwrite lodWanted while publication is blocked.
            // Keep an independent request alive until this leaf advances.
            m.userData.lodWanted = true;
            m.userData.activationWanted = true;
            ctx.coldStore?.wakeForActivation?.(e);
            return;
          }
          if (!e?.gpu && !Array.isArray(m.material) && m.material?.visible) {
            if (!ctx.uploadArchitecture(m)) return;
            uploads++;
          }
        }
        if (m.userData.activationWanted) m.userData.activationWanted = undefined;
        waiting.cursor++;
        if (uploads >= maxUploads || performance.now() >= deadline) return;
      }
      for (const [mesh,mask] of batch) {
        mesh.layers.mask = mask;
        if (mesh.userData.lodWanted && !mesh.userData.archCell) mesh.userData.lodWanted = false;
        for (const child of mesh.children) {
          if (child.layers.mask === 0) child.layers.mask = mask;
          if (child.userData?.lodWanted && !child.userData?.archCell) child.userData.lodWanted = false;
        }
      }
      ctx.state._staticVisDirty = ctx.state._rescanShadows = true;
      if (ctx.SH) ctx.SH.needStatic = true;
      ctx.architectureLOD?.publishRegion(id);
      resolve();
    } catch (error) {
      const leaf = leaves[waiting.cursor];
      if (leaf?.userData.activationWanted) {
        leaf.userData.activationWanted = undefined;
        if (!leaf.userData.archCell) leaf.userData.lodWanted = false;
      }
      reject(error);
    }
    batches.delete(id);
    waiting = null;
  }
  return {stage,prepare,pump};
}

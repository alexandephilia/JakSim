// Inspect the completed main render list once per benchmark, outside the frame sampler.
// Entries are not GL calls (double-sided transparent materials can submit twice).
export function sceneCost(renderer, scene) {
  if (!scene || !renderer?.renderLists?.get) return [];
  const lists = renderer.renderLists.get(scene, 0);
  const groups = new Map();
  for (const list of [lists.opaque, lists.transmissive, lists.transparent]) {
    for (const item of list ?? []) {
      const {object:o, geometry:g, material:m, group} = item;
      if (!o || !g || !m) continue;
      const key = o.userData?.unit || o.userData?.kind || m.userData?.patchKey || m.name || m.type;
      let row = groups.get(key);
      if (!row) groups.set(key, row = {key, entries:0, triangles:0});
      row.entries++;
      if (!o.isMesh) continue;
      const start = Math.max(g.drawRange.start, group?.start ?? 0);
      const end = Math.min(g.index?.count ?? g.attributes.position?.count ?? 0,
        g.drawRange.start + g.drawRange.count, group ? group.start + group.count : Infinity);
      const count = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1;
      if (o.userData?.hiWindows) row.hiWindows = (row.hiWindows || 0) + o.userData.hiWindows;
      if (Number.isFinite(count) && o.userData?.crownBaseline) {
        row.originalCrownTriangles = (row.originalCrownTriangles || 0) + o.userData.crownBaseline * count;
      }
      if (Number.isFinite(count)) row.triangles += Math.floor(Math.max(0,end-start)/3)*count;
    }
  }
  return [...groups.values()].sort((a,b)=>b.entries-a.entries);
}

// Streaming copies the source layers repeatedly. Layers 6 and 7 belong to
// the city and moving shadow passes, never to the original facade.
const casters = new WeakMap();

export function syncCaster(ctx, mesh, moving, source) {
  if (source) mesh.layers.mask = source.layers.mask;
  mesh.layers.disable(6);
  if (moving) mesh.layers.enable(7);
  else mesh.layers.disable(7);
  let state = casters.get(mesh);
  if (state?.moving === moving) return;
  const wasStatic = state?.moving === false;
  state?.release?.();
  mesh.userData.dyn = moving;
  mesh.userData.destruction = true;
  state = { moving };
  casters.set(mesh, state);
  const scope = { trackCleanup(fn) { state.release = fn; } };
  if (moving) ctx.shadowRegistry?.trackDynamic?.(mesh, scope);
  else ctx.shadowRegistry?.trackStatic?.(mesh, scope);
  if (ctx.SH) {
    ctx.SH.motionDirty = true;
    if (!moving || wasStatic) ctx.SH._forceImmediate = ctx.SH.needStatic = ctx.SH.damageDirty = true;
  }
}

export function releaseCaster(ctx, mesh) {
  if (!mesh) return;
  const state = casters.get(mesh);
  if (!state) return;
  state.release?.();
  casters.delete(mesh);
  if (ctx.SH) {
    ctx.SH.motionDirty = true;
    if (!state.moving) ctx.SH._forceImmediate = ctx.SH.needStatic = ctx.SH.damageDirty = true;
  }
}

// project_vertex already applied the owner transform. worldpos_vertex
// otherwise samples shadows on the intact, stationary source.
export function shadowReceiver(vertex, position) {
  return vertex.replace('#include <shadowmap_vertex>', `
    #ifdef USE_SHADOWMAP
      worldPosition = vec4(${position}, 1.0);
    #endif
    #include <shadowmap_vertex>`);
}

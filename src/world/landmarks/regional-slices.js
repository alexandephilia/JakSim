// Only synchronous scene.add calls belong to the builder. Other systems can
// publish independent meshes while the builder waits for a frame or worker.
export async function suspendRegion(ctx, handoff) {
  const region = ctx._syncEmitRegion;
  ctx._syncEmitRegion = null;
  try {
    await handoff();
  } finally {
    ctx._syncEmitRegion = region;
  }
}

// Offline builders have no frame clock. Keep their return values and throws synchronous.
export function runRegionalSlices(ctx, parts) {
  if (!ctx.yieldStreamSlice) {
    let next;
    do { next = parts.next(); } while (!next.done);
    return next.value;
  }
  return streamParts(ctx, parts);
}

// Runtime addDet resolves immediately, while offline audits may retain the
// callback and invoke it later, after the enclosing district has completed.
export function* regionalDetail(ctx, register, emit) {
  let steps;
  register(host => {
    if (!ctx.yieldStreamSlice) return runRegionalSlices(ctx, emit(host));
    steps = emit(host);
  });
  if (steps) yield* steps;
}

async function streamParts(ctx, parts) {
  const budget = () => ctx.state?.presentationReady ? 3 : 16;
  let deadline = performance.now() + budget();
  for (;;) {
    const next = parts.next();
    if (next.done) return next.value;
    // Explicit module boundaries may require a handoff even under budget.
    if (next.value !== true && performance.now() < deadline) continue;
    try {
      await suspendRegion(ctx, ctx.yieldStreamSlice);
    } catch (error) {
      parts.return?.();
      throw error;
    }
    deadline = performance.now() + budget();
  }
}

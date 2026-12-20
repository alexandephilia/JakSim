// Offline builders have no frame clock. Keep their return values and throws synchronous.
export function runRegionalSlices(ctx, parts) {
  if (!ctx.yieldStreamSlice) {
    let next;
    do { next = parts.next(); } while (!next.done);
    return next.value;
  }
  return streamParts(ctx, parts);
}

async function streamParts(ctx, parts) {
  const budget = () => ctx.state?.presentationReady ? 3 : 16;
  let deadline = performance.now() + budget();
  for (;;) {
    const next = parts.next();
    if (next.done) return next.value;
    if (performance.now() < deadline) continue;
    // A different system may call scene.add while this district is suspended.
    const region = ctx._syncEmitRegion;
    ctx._syncEmitRegion = null;
    try {
      await ctx.yieldStreamSlice();
    } catch (error) {
      parts.return?.();
      throw error;
    } finally {
      ctx._syncEmitRegion = region;
    }
    deadline = performance.now() + budget();
  }
}

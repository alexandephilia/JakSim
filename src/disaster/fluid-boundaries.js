// Rasterize each occupied vertical interval independently. An elevated deck
// never fills the air below it, and a courtyard can contain another solid.
export function rasterizeObstacles(ctx, sim, f, grid, data, slot) {
  const { plan, base } = f, { nx, ny, nz, tx, width, slotHeight } = grid;
  const dx = plan.L / nx, dy = plan.H / ny, x0 = plan.cx - plan.L / 2, z0 = plan.cz - plan.L / 2;
  const offset = slot * slotHeight * width;
  data.fill(0, offset, offset + slotHeight * width);
  function interval(i, k, bottom, top) {
    const start = Math.max(0, Math.ceil((bottom - base) / dy - .5));
    const end = Math.min(ny, Math.ceil((top - base) / dy - .5));
    for (let j = start; j < end; j++) {
      const row = Math.floor(j / tx) * nz + k;
      data[offset + row * width + (j % tx) * nx + i] = 255;
    }
  }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const x=x0+(i+.5)*dx,z=z0+(k+.5)*dx;
    const y=ctx.getGroundY?.(x,z)??0;
    interval(i,k,base,plan.fire?Math.max(y,sim.rubbleHeight?.(x,z)??-Infinity):y);
  }
  const bodies = sim.query?.(plan.cx, plan.cz, plan.L * .72) || [];
  for (const b of bodies) {
    const damage = sim.ledger?.entities?.get(b.id);
    const roof = damage?.cutY ?? b.y1;
    if (damage?.state === 4 || !Number.isFinite(roof) || !Number.isFinite(b.x0 + b.x1 + b.z0 + b.z1)) continue;
    const i0 = Math.max(0, Math.floor((b.x0 - x0) / dx)), i1 = Math.min(nx - 1, Math.ceil((b.x1 - x0) / dx) - 1);
    const k0 = Math.max(0, Math.floor((b.z0 - z0) / dx)), k1 = Math.min(nz - 1, Math.ceil((b.z1 - z0) / dx) - 1);
    const rings = b.rings;
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      if (rings?.[0] && ctx.inRing && i1 > i0 && k1 > k0) {
        const x = x0 + (i + .5) * dx, z = z0 + (k + .5) * dx;
        if (!ctx.inRing(x, z, rings[0])) continue;
        let hole = false;
        for (let r = 1; r < rings.length; r++) if (ctx.inRing(x, z, rings[r])) { hole = true; break; }
        if (hole) continue;
      }
      interval(i, k, Number.isFinite(b.y0) ? b.y0 : base, roof);
    }
  }
}

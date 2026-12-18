// The source stays in world space. Only the window into the air moves.
// Keep the initial upwind margin through the shock and ballistic phase.
export function createTransport(plan, nx) {
  const { energy, nuclear, K } = plan;
  const frontEnd = energy.travel + energy.duration * (nuclear ? 8 : 6);
  const release = Math.max(frontEnd, plan.span || 0);
  const sourceEnd = nuclear ? Math.max(release, K.drawDelay * energy.travel + K.drawLife, 4.5)
    : Math.max(release, plan.C.column, plan.C.excavate, plan.C.surge2 ? plan.span + 3 : 0,
      ...plan.lobes.map(l => l.start + l.span));
  return { release, sourceEnd, cell: plan.L / nx, initialX: plan.cx, initialZ: plan.cz,
    last: 0, x: 0, z: 0, dx: 0, dz: 0, di: 0, dk: 0, shifts: 0, quiet: 0, peak: null,
    nextProbe: release, stop: plan.life + Math.min(120, plan.life), fade: Math.min(10, plan.life * .18) };
}

function shiftCells(delta, offset, limit, cell) {
  const step = Math.trunc(delta / cell);
  if (!step) return 0;
  const room = Math.max(0, Math.floor((limit - Math.sign(step) * offset) / cell));
  return Math.sign(step) * Math.min(2, Math.abs(step), room);
}

export function followWind(f, age) {
  const t = f.transport, p = f.plan;
  const dt = Math.min(.25, Math.max(0, age - Math.max(t.last, t.release)));
  t.last = age;
  if (!dt) return;
  // Retain the initial downwind margin. A live stem or residual
  // ejecta still needs the source inside. Avoid banking motion at the cap.
  const limit = age < t.sourceEnd ? p.L * .3 : Infinity;
  t.x += dt * f.windX * .65;
  t.z += dt * f.windZ * .65;
  const di = shiftCells(t.x, p.cx - f.e.x, limit, t.cell);
  const dk = shiftCells(t.z, p.cz - f.e.z, limit, t.cell);
  t.x = Math.max(-t.cell, Math.min(t.cell, t.x - di * t.cell));
  t.z = Math.max(-t.cell, Math.min(t.cell, t.z - dk * t.cell));
  if (!di && !dk) return;
  t.di += di; t.dk += dk;
  t.dx += di; t.dz += dk; t.shifts++;
  p.cx = t.initialX + t.dx * t.cell;
  p.cz = t.initialZ + t.dz * t.cell;
  return true;
}

// Three consecutive quiet GPU samples prevent one empty frame from
// terminating a live cloud. A stalled readback still has a bounded lifetime.
export function observeTransport(t, age, peak) {
  t.peak = peak;
  if (age < t.sourceEnd) return;
  t.quiet = peak === 0 ? t.quiet + 1 : 0;
  if (t.quiet >= 3) t.stop = Math.min(t.stop, age + t.fade);
}

export function transportOpacity(t, age) {
  const a = Math.max(0, Math.min(1, (t.stop - age) / t.fade));
  return a * a * (3 - 2 * a);
}

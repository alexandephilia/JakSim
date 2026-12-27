// Fit the projected slab, including a skyline margin, in CSS viewport units.
// The camera stays orthographic. This is a fixed pose, not a fly-in.
export function overviewPose(bounds, cfg, aspect, yaw = Math.PI / 4) {
  const { SX0, SX1, SZ0, SZ1 } = bounds;
  const w = SX1 - SX0, d = SZ1 - SZ0;
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
  const spanX = w * c + d * s;
  const spanY = (w * s + d * c) * Math.sin(cfg.pitch) + 420 * Math.cos(cfg.pitch);
  const zoom = cfg.frustumH * .94 / Math.max(spanY, spanX / aspect);
  return { x: (SX0 + SX1) / 2, z: (SZ0 + SZ1) / 2, zoom, yaw, proj: 0 };
}

// Reserve upload time before scheduling discretionary detail. Debit actual
// elapsed work, including overruns of an indivisible placement or upload.
export function detailBudget(ms, moving) {
  return Math.min(ms, moving ? 1.8 : 3.6);
}

export function activationBudget(ms, spent) {
  return Math.max(0, ms - spent);
}

/* Single source of truth for render resolution. Inputs are plain numbers so Node tests can lock the invariants:
   never above the display's native DPR, never above the tier cap, and never more device pixels than the tier's
   budget (zooming the page out multiplies CSS pixels, so a fixed DPR alone lets fill-rate explode). */
export function resolveDpr({ native = 1, cssW = 1, cssH = 1, dprMax = 1, dprFloor = 1, pxBudget = Infinity, scale = 1 }) {
  const top = Math.min(native > 0 ? native : 1, dprMax > 0 ? dprMax : 1);
  const fit = Math.min(top, Math.sqrt(pxBudget / (Math.max(1, cssW) * Math.max(1, cssH))));
  const budgeted = Math.max(Math.min(top, dprFloor), fit);
  /* Only the pixel budget may go below one CSS pixel; adaptive-quality scaling stops at 1.0 (or the budget, if lower). */
  const d = Math.max(Math.min(budgeted, 1), budgeted * Math.max(0, Math.min(1, scale)));
  return Math.floor(d * 100 + 1e-6) / 100;
}

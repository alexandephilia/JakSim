/* Crash-loop breaker. A tab killed for memory (iOS jetsam, Android OOM) fires no event, so the browser
   reloads it straight into the same heavy boot. A boot marks itself in localStorage, clears the mark on
   hydration, and also clears it on pagehide so manual reloads and navigations are not counted as crashes. */

export const BOOT_GUARD_KEY = 'jaksim_boot_guard';
export const BOOT_GUARD_WINDOW_MS = 10 * 60 * 1000;

const read = (storage, now) => {
  try {
    const v = JSON.parse(storage.getItem(BOOT_GUARD_KEY) || 'null');
    if (!v || !Number.isFinite(v.n) || !Number.isFinite(v.t) || now - v.t > BOOT_GUARD_WINDOW_MS) return 0;
    return Math.max(0, v.n | 0);
  } catch (_) {
    return 0;
  }
};

/** Returns the action for this boot: 'boot', 'lite' (reload into the lightest tier) or 'stop'. */
export function beginBoot(storage, now, { alreadyLite = false } = {}) {
  const crashes = read(storage, now);
  let action = 'boot';
  if (crashes >= 2) action = 'stop';
  else if (crashes === 1 && !alreadyLite) action = 'lite';
  if (action === 'boot') {
    try { storage.setItem(BOOT_GUARD_KEY, JSON.stringify({ n: crashes + 1, t: now })); } catch (_) {}
  }
  return { action, crashes };
}

/** The page was left on purpose (pagehide) mid-boot: not a crash, so drop only this attempt. */
export function releaseBoot(storage, now) {
  const n = read(storage, now);
  try {
    if (n > 1) storage.setItem(BOOT_GUARD_KEY, JSON.stringify({ n: n - 1, t: now }));
    else storage.removeItem(BOOT_GUARD_KEY);
  } catch (_) {}
}

/** Hydration finished (or the user asked to retry): the device can boot, forget every recorded crash. */
export function resetBootGuard(storage) {
  try { storage.removeItem(BOOT_GUARD_KEY); } catch (_) {}
}

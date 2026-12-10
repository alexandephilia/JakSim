/** Deferred districts share LMK bins, tree queues and finalizers. Hold one writer
 * across every yield, including finalization; several camera polls may coincide. */
export function createDistrictHydrator({ load, mount, onError }) {
  const states = { west: 'idle', south: 'idle' };
  let tail = Promise.resolve();
  function request(region) {
    if (states[region] !== 'idle') return;
    states[region] = 'queued';
    tail = tail.then(async () => {
      let emitting = false;
      try {
        const tasks = await load(region);
        emitting = true;
        await mount(region, tasks, states[region === 'west' ? 'south' : 'west'] === 'done');
        states[region] = 'done';
      } catch (err) {
        // Imports can retry. Replaying a partial emission duplicates scene owners.
        states[region] = emitting ? 'failed' : 'idle';
        onError(region, err);
      }
    });
    return tail;
  }
  return { request, allDone: () => states.west === 'done' && states.south === 'done' };
}

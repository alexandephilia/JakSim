import test from 'node:test';
import assert from 'node:assert/strict';
import { createDistrictHydrator } from '../src/world/landmarks/district-hydrator.js';

test('diagonal demand: one district owns shared emit/flush through finalization; repeated polls do not duplicate work', async () => {
  const events = [], errors = [];
  const h = createDistrictHydrator({
    load: async region => { events.push('load ' + region); return [region]; },
    mount: async (region, tasks, last) => {
      events.push('emit ' + tasks.join(',')); await Promise.resolve();
      events.push('flush ' + region); await Promise.resolve();
      events.push('finish ' + region + ' ' + last);
    },
    onError: (_region, err) => errors.push(err),
  });
  const west = h.request('west'), south = h.request('south');
  for (let i = 0; i < 5; i++) { h.request('west'); h.request('south'); }
  assert.equal(h.allDone(), false);
  await Promise.all([west, south]);
  await h.request('south');
  assert.deepEqual(errors, []);
  assert.deepEqual(events, ['load west', 'emit west', 'flush west', 'finish west false', 'load south', 'emit south', 'flush south', 'finish south true']);
  assert.equal(h.allDone(), true);
});

test('failed imports retry; partial emitted districts do not replay, block the queue, or signal full cleanup', async () => {
  const loads = [], emitted = [], errors = [];
  const h = createDistrictHydrator({
    load(region) {
      loads.push(region);
      if (loads.length === 1) throw Error('import failed');
    },
    mount(region, _, last) {
      emitted.push([region, last]);
      if (region === 'west') throw Error('post-emission failure');
    },
    onError: (region, e) => errors.push([region, e.message]),
  });
  await h.request('west');
  await Promise.all([h.request('west'), h.request('south')]);
  await h.request('west');
  assert.deepEqual(loads, ['west','west','south']);
  assert.deepEqual(emitted, [['west', false], ['south', false]]);
  assert.deepEqual(errors, [['west', 'import failed'], ['west', 'post-emission failure']]);
  assert.equal(h.allDone(), false);
});

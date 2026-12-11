import test from 'node:test';
import assert from 'node:assert/strict';
import { planKaliRail, groupRuns, PROBE_OUT } from '../src/world/landmarks/kali-bridge-rail-plan.js';

/* Two decks running along x, centre lines z = 0 (self) and z = gap (neighbour), half-width hw. */
const deckSide = (z0, hw, sd, n = 6) => ({
  pts: Array.from({ length: n }, (_, i) => [i * 3, z0 + hw * sd]), c: Array.from({ length: n }, (_, i) => i),
  nv: Array.from({ length: n }, () => [0, 1]), out: sd, yfn: () => 0.55, rid: 'self',
});
const onDeck = (zc, hw) => (x, z, rid) => rid !== 'other' && Math.abs(z - zc) < hw + 0.3 && x >= 0 && x <= 15;

test('twin decks: the shared inner edge loses its guard, both outer edges keep a full guard', () => {
  const hw = 3, gap = hw * 2 + 0.6, other = onDeck(gap, hw);
  assert.equal(planKaliRail(deckSide(0, hw, 1), other).length, 0, 'inner edge facing the twin deck must stay open');
  assert.equal(planKaliRail(deckSide(0, hw, -1), other).length, 5, 'outer edge must be guarded end to end');
});

test('a lone footbridge is guarded on both sides along its whole span', () => {
  const none = () => false;
  for (const sd of [1, -1]) {
    const segs = planKaliRail(deckSide(0, 1, sd), none);
    assert.equal(segs.length, 5);
    assert.equal(groupRuns(segs).length, 1, 'one continuous handrail, end piers only at the two ends');
    for (const s of segs) assert.ok(Math.abs(s.nz - sd) < 1e-9, 'probe points away from the deck');
  }
});

test('a street touching only the bridge end cuts just that end segment, not the whole side', () => {
  const street = (x, z) => x > 13;
  const segs = planKaliRail(deckSide(0, 3, 1), street);
  assert.equal(segs.length, 4);
  assert.deepEqual(groupRuns(segs).map(r => r.length), [4]);
  assert.ok(PROBE_OUT > 0.3 && PROBE_OUT < 2);
});

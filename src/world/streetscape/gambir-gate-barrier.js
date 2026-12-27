import pilot from '../../../sites/gambir-complex-pilot.json' with { type: 'json' };

const suppressed = new Set(pilot.physical.suppressedBarrierIds);
// Default atlas historically dropped bar IDs. Match the surveyed two endpoints,
// not the apron bounding box: a different wall or the fixed bollards must survive.
export function isGambirEastGateBarrier(b, pts) {
  if (b?.id) return suppressed.has(b.id);
  if (b?.k !== 'wall' || pts?.length !== 2) return false;
  const isA = ([x, z]) => x === 379 && z === -791.5;
  const isB = ([x, z]) => x === 386 && z === -769.5;
  return (isA(pts[0]) && isB(pts[1])) || (isB(pts[0]) && isA(pts[1]));
}

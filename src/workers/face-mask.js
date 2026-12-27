import { classifyFaceGroups } from '../world/arch/face-coverage.js';

// Consecutive rows contain group index, semantic rank and triangle count.
// The worker never receives scene objects, material state or live attribute buffers.
export function computeFaceMask({ rows, positions }) {
  const mask = new Uint8Array(positions.length / 9);
  function* groups() {
    let group = [], offset = 0;
    for (let i = 0; i < rows.length; i += 3) {
      if (i && rows[i] !== rows[i - 3]) {
        yield group;
        group = [];
      }
      const end = offset + rows[i + 2];
      group.push({ offset, roleRank: rows[i + 1], positions: positions.subarray(offset * 9, end * 9) });
      offset = end;
    }
    if (group.length) yield group;
  }
  const stats = classifyFaceGroups(groups(), false, (part, flags) => {
    mask.set(flags, part.offset);
    let count = 0;
    for (let i = 0; i < flags.length; i++) count += flags[i];
    return count;
  }).next().value;
  return { mask, stats };
}

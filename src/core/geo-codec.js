/**
 * Lossless at-rest codec for vertex data. Merged architectural geometry is highly repetitive (constant
 * per-material attributes, box corners repeated per face), so raw deflate shrinks it roughly 6x to 18x.
 */
export const geoCodecSupported = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

const pipe = (buf, stream) => new Response(new Response(buf).body.pipeThrough(stream)).arrayBuffer();
export const packBuffer = buf => pipe(buf, new CompressionStream('deflate-raw'));
export const unpackBuffer = buf => pipe(buf, new DecompressionStream('deflate-raw'));

/**
 * Choose which GPU-resident entries to release so that `gpuBytes` fits `budget`.
 * Only entries that can be restored (`blob`), are idle (`!busy`) and have not been needed for `minIdle`
 * frames are candidates; the longest-unused go first. At zero grace, release the largest idle
 * buffers first to recover a burst within the disposal limit. Entries on screen are never released, so the
 * result may leave the store over budget when the view itself needs more than the budget.
 */
export function pickEvictions(entries, gpuBytes, budget, frame, minIdle = 120) {
  if (gpuBytes <= budget) return [];
  const cands = [];
  for (const e of entries) {
    if (!e.gpu || e.needed || e.busy || e.pinned || frame - e.last < minIdle) continue;
    if (e.blob || e.opfsKey || e.arrays || e.skyline) cands.push(e);
  }
  cands.sort(minIdle === 0 ? (a, b) => b.bytes - a.bytes || a.last - b.last : (a, b) => a.last - b.last);
  let n = 0;
  while (n < cands.length && gpuBytes > budget) gpuBytes -= cands[n++].bytes;
  cands.length = n;
  return cands;
}

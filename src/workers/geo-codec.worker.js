import { packBuffer, unpackBuffer } from '../core/geo-codec.js';

self.onmessage = async ev => {
  const { id, op, bufs } = ev.data;
  try {
    const out = [];
    for (let i = 0; i < bufs.length; i++) out.push(await (op === 'pack' ? packBuffer(bufs[i]) : unpackBuffer(bufs[i])));
    self.postMessage({ id, ok: true, bufs: out }, out);
  } catch (err) {
    // Hand the untouched input back so a failed pack never loses the only copy of a mesh.
    self.postMessage({ id, ok: false, error: err?.message || String(err), bufs }, bufs);
  }
};

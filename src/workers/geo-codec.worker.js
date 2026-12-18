import { packBuffer, unpackBuffer } from '../core/geo-codec.js';

self.onmessage = async ev => {
  const { id, op, bufs } = ev.data;
  try {
    const out = [];
    for (let i = 0; i < bufs.length; i++) out.push(await (op === 'pack' ? packBuffer(bufs[i]) : unpackBuffer(bufs[i])));
    // ColdStore lends the compressed source. Return it alongside the decoded
    // arrays so a later eviction never needs to compress the same mesh again.
    if (op === 'unpack') self.postMessage({ id, ok: true, bufs: out, srcBufs:bufs }, [...out,...bufs]);
    else self.postMessage({ id, ok: true, bufs: out }, out);
  } catch (err) {
    // Hand the untouched input back so a failed pack never loses the only copy of a mesh.
    self.postMessage({ id, ok: false, error: err?.message || String(err), srcBufs:op === 'unpack' ? bufs : null, bufs }, bufs);
  }
};

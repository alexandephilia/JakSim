// A jump can reveal any skyline cell before a worker can answer. Keep the
// original float bits and per-face attributes, not a second coarser mesh.
function packPositions(array) {
  const bits = new Uint32Array(array.buffer);
  const offsets = new Uint8Array(bits.length);
  const literals = new Uint32Array(bits.length);
  const recent = new Int32Array(1024);
  let count = 0;
  for (let i = 0; i < bits.length; i++) {
    const value = bits[i];
    const slot = Math.imul(value, 0x9e3779b1) >>> 22;
    const j = recent[slot];
    const delta = i - j;
    if (delta > 0 && delta <= 255 && bits[j] === value) offsets[i] = delta;
    else literals[count++] = value;
    recent[slot] = i;
  }
  return { offsets, values: literals.slice(0, count) };
}

function packRuns(array, width) {
  const data = new Uint8Array(array.buffer);
  const runs = new Uint8Array(data.length / width);
  const values = new Uint8Array(data.length);
  let n = 0;
  for (let i = 0; i < data.length; i += width) {
    let same = i > 0 && runs[n - 1] < 255;
    for (let k = 0; same && k < width; k++) same = data[i + k] === data[i + k - width];
    if (!same) {
      for (let k = 0; k < width; k++) values[n * width + k] = data[i + k];
      n++;
    }
    runs[n - 1]++;
  }
  return { runs: runs.slice(0, n), values: values.slice(0, n * width), width };
}

export function packSkyline(attrs, position) {
  const streams = attrs.map(a => a === position && a.array instanceof Float32Array
    ? packPositions(a.array) : packRuns(a.array, a.itemSize * a.array.BYTES_PER_ELEMENT));
  let bytes = 0;
  for (const s of streams) bytes += s.values.byteLength + (s.offsets || s.runs).byteLength;
  return { streams, bytes };
}

export function restoreSkyline({ streams }, attrs, ctors) {
  for (let i = 0; i < streams.length; i++) {
    const { offsets, values, runs, width } = streams[i];
    const a = attrs[i];
    const out = new ctors[i](a.count * a.itemSize);
    if (offsets) {
      const bits = new Uint32Array(out.buffer);
      let literal = 0;
      for (let j = 0; j < bits.length; j++) {
        const delta = offsets[j];
        bits[j] = delta ? bits[j - delta] : values[literal++];
      }
    } else {
      const data = new Uint8Array(out.buffer);
      let cursor = 0;
      for (let j = 0; j < runs.length; j++) {
        for (let r = 0; r < runs[j]; r++) {
          for (let k = 0; k < width; k++) data[cursor++] = values[j * width + k];
        }
      }
    }
    a.array = out;
  }
}

import { inflateSync } from 'node:zlib';

/** Decode an 8-bit, non-interlaced RGB/RGBA PNG (what browsers emit for screenshots) to RGBA. */
export function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('Not a PNG');
  let off = 8, w = 0, h = 0, ctype = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('latin1', off + 4, off + 8);
    const body = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      w = body.readUInt32BE(0); h = body.readUInt32BE(4); ctype = body[9];
      if (body[8] !== 8 || body[12] !== 0 || (ctype !== 2 && ctype !== 6)) throw new Error(`Unsupported PNG (depth ${body[8]}, colour ${ctype}, interlace ${body[12]})`);
    } else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  const bpp = ctype === 6 ? 4 : 3, stride = w * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const out = new Uint8Array(w * h * 4);
  let prev = new Uint8Array(stride), cur = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      let p = 0;
      if (f === 1) p = a;
      else if (f === 2) p = b;
      else if (f === 3) p = (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = (row[x] + p) & 255;
    }
    for (let x = 0, o = y * w * 4; x < w; x++, o += 4) {
      out[o] = cur[x * bpp]; out[o + 1] = cur[x * bpp + 1]; out[o + 2] = cur[x * bpp + 2]; out[o + 3] = bpp === 4 ? cur[x * bpp + 3] : 255;
    }
    [prev, cur] = [cur, prev];
  }
  return { w, h, data: out };
}

/** Rec. 709 luma in 0..255, optionally cropped to [x0, y0, x1, y1). */
export function luma(img, crop = null) {
  const [x0, y0, x1, y1] = crop ?? [0, 0, img.w, img.h];
  const w = x1 - x0, h = y1 - y0, out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = ((y + y0) * img.w + x + x0) * 4;
    out[y * w + x] = 0.2126 * img.data[o] + 0.7152 * img.data[o + 1] + 0.0722 * img.data[o + 2];
  }
  return { w, h, data: out };
}

export function stats(l) {
  let s = 0, s2 = 0;
  for (const v of l.data) { s += v; s2 += v * v; }
  const mean = s / l.data.length;
  return { mean: +mean.toFixed(2), std: +Math.sqrt(Math.max(0, s2 / l.data.length - mean * mean)).toFixed(2) };
}

/** Mean absolute horizontal+vertical luma gradient: falls when an image is blurred or upscaled. */
export function gradientEnergy(l) {
  let g = 0;
  for (let y = 1; y < l.h; y++) for (let x = 1; x < l.w; x++) {
    const i = y * l.w + x;
    g += Math.abs(l.data[i] - l.data[i - 1]) + Math.abs(l.data[i] - l.data[i - l.w]);
  }
  return +(g / ((l.w - 1) * (l.h - 1))).toFixed(3);
}

export function psnr(a, b) {
  if (a.w !== b.w || a.h !== b.h) throw new Error(`Size mismatch ${a.w}x${a.h} vs ${b.w}x${b.h}`);
  let se = 0;
  for (let i = 0; i < a.data.length; i++) { const d = a.data[i] - b.data[i]; se += d * d; }
  const mse = se / a.data.length;
  return mse === 0 ? Infinity : +(10 * Math.log10(255 * 255 / mse)).toFixed(2);
}

/** Mean SSIM over non-overlapping 8x8 luma windows. */
export function ssim(a, b) {
  if (a.w !== b.w || a.h !== b.h) throw new Error(`Size mismatch ${a.w}x${a.h} vs ${b.w}x${b.h}`);
  const C1 = 6.5025, C2 = 58.5225, N = 8;
  let sum = 0, n = 0;
  for (let y = 0; y + N <= a.h; y += N) for (let x = 0; x + N <= a.w; x += N) {
    let ma = 0, mb = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (y + j) * a.w + x + i; ma += a.data[k]; mb += b.data[k]; }
    ma /= N * N; mb /= N * N;
    let va = 0, vb = 0, cov = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (y + j) * a.w + x + i, da = a.data[k] - ma, db = b.data[k] - mb; va += da * da; vb += db * db; cov += da * db; }
    va /= N * N - 1; vb /= N * N - 1; cov /= N * N - 1;
    sum += ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
    n++;
  }
  return +(sum / n).toFixed(4);
}

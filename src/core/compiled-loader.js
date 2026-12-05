async function fetchGunzipBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = await res.arrayBuffer();
  const u8 = new Uint8Array(buf);
  const isGz = u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b;
  if (!isGz) return u8;
  const decompressed = await new Response(
    new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer();
  return new Uint8Array(decompressed);
}

export async function loadPrebakedAssets(baseUrl = './') {
  const base = baseUrl.replace(/\/?$/, '/');
  try {
    const manRes = await fetch(`${base}compiled/manifest.json`);
    if (!manRes.ok) return null;
    const manifest = await manRes.json();
    if (!manifest || manifest.version !== 1) return null;

    const [pbrBytes, windBytes] = await Promise.all([
      fetchGunzipBytes(`${base}compiled/pbr-bakes.bin.gz`),
      fetchGunzipBytes(`${base}compiled/wind-8dir.bin.gz`),
    ]);

    const wallLen = 512 * 512 * 4;
    const tileLen = 256 * 256 * 4;
    const waterLen = 256 * 256 * 4;
    if (pbrBytes.byteLength !== wallLen + tileLen + waterLen) {
      throw new Error(`Invalid pbr-bakes size: ${pbrBytes.byteLength}`);
    }

    const wall = pbrBytes.subarray(0, wallLen);
    const tile = pbrBytes.subarray(wallLen, wallLen + tileLen);
    const water = pbrBytes.subarray(wallLen + tileLen, wallLen + tileLen + waterLen);

    return {
      manifest,
      pbr: { wall, tile, water },
      wind: {
        bytes: windBytes,
        gw: manifest.wind.gw,
        gh: manifest.wind.gh,
        nd: manifest.wind.nd,
        scale: manifest.wind.scale || 1.75,
      },
    };
  } catch (err) {
    console.warn('[JakSim compiled-loader] Fallback to runtime bakes:', err?.message || err);
    return null;
  }
}

// Read only the opening district. No feature metadata or world references go to the worker.
export function gambirScene(rec, q, [cx, cz], cfg) {
  const sn = Math.sin(cfg.yaw), cs = Math.cos(cfg.yaw);
  const local = p => {
    const out = new Array(p.length);
    for (let i = 0; i < p.length; i += 2) {
      const x = p[i] * q - cx, z = p[i + 1] * q - cz;
      out[i] = x * cs - z * sn;
      out[i + 1] = x * sn + z * cs;
    }
    return out;
  };
  const near = (p, r) => p && p.length >= 4 &&
    Math.abs(p[0] * q - cx) < r && Math.abs(p[1] * q - cz) < r;
  const paths = [[], [], [], [], [], []]; // greens, water, paths, streets, avenues, rail
  for (const a of rec.a) {
    const p = a.r?.[0];
    if (near(p, 1400) && /^(gr|gd|pk|fo|wa)$/.test(a.t)) paths[+(a.t === 'wa')].push(local(p));
  }
  for (const road of rec.r) {
    const p = road.p;
    if (!near(p, 1380) || road.y < 0) continue;
    const group = /^(primary|secondary|trunk|motorway)/.test(road.c) ? 4 :
      /^(steps|footway|path|pedestrian|cycleway)/.test(road.c) ? 2 : 3;
    if (group === 2 && !near(p, 660)) continue;
    paths[group].push(local(p));
  }
  for (const line of rec.l) if (near(line.p, 1750)) paths[5].push(local(line.p));

  // The plaza is a few metres off the camera target. Centre the spire on
  // the authored shaft, including the offset, instead of pinning it to the HUD.
  const shaft = rec.p?.find(part => part.id === 'w1158742900')?.r?.[0];
  const pivot = [0, 0];
  if (shaft?.length) {
    const vertices = local(shaft);
    for (let i = 0; i < vertices.length; i++) pivot[i % 2] += 2 * vertices[i] / vertices.length;
  }
  const blocks = [];
  for (const b of rec.b) {
    const p = b.r?.[0];
    if (!near(p, 1100) || p.length < 6 || b.t === 'roof' || b._skipOverlap ||
        b.siteRole === 'held' || b.siteRole === 'roof-child') continue;
    const d = Math.hypot(p[0] * q - cx, p[1] * q - cz);
    const monas = b.id === 'w1159084257', station = b.id === 'w201183532';
    if (!monas && !station && (d > 1100 || (d > 710 && !(b.h >= 8)))) continue;
    const ring = local(p);
    let depth = 0, area = 0;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      area += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
      depth += ring[i + 1];
    }
    if (Math.abs(area) < 40) continue;
    blocks.push({ ring, depth: depth * 2 / ring.length, d, sign: Math.sign(area),
      h: monas ? 7 : Math.max(3, Math.min(280, Number(b.h) || 6)), monas, station });
  }
  // Give the larger structures priority outside the park, then paint back to front.
  blocks.sort((a, b) => (a.d - a.h * 3) - (b.d - b.h * 3));
  blocks.length = Math.min(blocks.length, cfg.mobileLite ? 420 : 950);
  blocks.sort((a, b) => a.depth - b.depth);
  return { paths, blocks, pivot, pitch: cfg.pitch, height: cfg.frustumH / cfg.zoom.start };
}

// Material-only classification of the observed parking aisle immediately
// north of Jl. Sungai Gerong. Both atlases carry this exact closed
// service=parking_aisle loop. Esri World Imagery z19/271190/417714 shows a paved
// lot under the aisle, not a green median. Exact tar composition and spaces
// are unknown: inherit adjacent road binder; do not add bays or parking.
const OWNER = 'w1486136900';
const EXPECTED = [-661, 1773, -641, 1797];

export function dukuhAisleGroundPlan(roads, q) {
  const r = roads?.find(v => v.id === OWNER);
  if (!r || r.c !== 'service' || r.service !== 'parking_aisle' || r.y || r.underpass ||
      (r.surface && !['asphalt', 'paved'].includes(r.surface)) ||
      !Number.isFinite(q) || q <= 0 || r.p?.length !== 18) return null;
  const p = r.p;
  if (p[0] !== p.at(-2) || p[1] !== p.at(-1)) return null;
  const ring = Array.from({length: p.length / 2 - 1}, (_,i) => [p[2*i]*q,p[2*i+1]*q]);
  const [x0,z0,x1,z1] = EXPECTED;
  if (ring.some(([x,z]) => !Number.isFinite(x) || !Number.isFinite(z) || x < x0 || x > x1 || z < z0 || z > z1)) return null;
  // Half-planes are valid only for a simple convex loop of the expected size.
  const area = ring.reduce((a,[x,z],i) => {
    const n = ring[(i+1)%ring.length]; return a+x*n[1]-z*n[0];
  },0)*0.5;
  if (Math.abs(area) < 285 || Math.abs(area) > 425) return null;
  const sign = Math.sign(area);
  const edges = ring.map(([x,z],i) => {
    const [xx,zz] = ring[(i+1)%ring.length], dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz);
    return len > 0.1 ? {x,z,nx:-dz*sign/len,nz:dx*sign/len} : null;
  });
  if (edges.some(e => !e || ring.some(([x,z]) => (x-e.x)*e.nx + (z-e.z)*e.nz < -0.01))) return null;
  return {
    edges,
    bbox: [Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),
      Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))],
  };
}

export function dukuhAisleGroundChunks(plan) {
  if (!plan) return {};
  const frag = n => n.toFixed(6);
  const [x0,z0,x1,z1] = plan.bbox.map(frag);
  const edges = plan.edges.map(({x,z,nx,nz}) =>
    `aisleD = min(aisleD, dot(P - vec2(${frag(x)}, ${frag(z)}), vec2(${frag(nx)}, ${frag(nz)})));`
  ).join('\n          ');
  return {
    ownership: `
        float dukuhAsphalt = 0.0;
        if (P.x > ${x0} && P.x < ${x1} && P.y > ${z0} && P.y < ${z1} &&
            dist > 0.65 && sGreenW > 0.85 && dWaterW > 2.0 && demCarve < 0.03) {
          float aisleD = 32.0;
          ${edges}
          // Feather only UNDER the existing pavement edge within the closed
          // centreline. The rendered service ribbon already owns the border.
          dukuhAsphalt = smoothstep(0.03, 0.50, aisleD) * smoothstep(0.65, 1.32, dist);
          wGrass *= 1.0 - dukuhAsphalt;
          wSoil *= 1.0 - dukuhAsphalt;
          wGravel *= 1.0 - dukuhAsphalt;
          wHard *= 1.0 - dukuhAsphalt;
          wAsph = mix(wAsph, 1.0, dukuhAsphalt);
        }`,
    binder: `
          if (dukuhAsphalt > 0.0) {
            vec3 serviceBinder = srgb(mix(vec3(0.21, 0.205, 0.20), vec3(0.32, 0.31, 0.29),
              nZoneA * 0.62 + nBroad * 0.38));
            sAsph = mix(sAsph, serviceBinder * (0.89 + 0.18 * _agg), dukuhAsphalt);
          }`,
  };
}

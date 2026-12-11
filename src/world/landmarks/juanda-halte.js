import * as THREE from 'three';
import { CONCOURSE, JUANDA_HALTE_ID, LENGTH, W, Y, at, gates, hwAt } from './juanda-halte-plan.js';
import { mk3DChannelMat, put3DText } from './text-3d.js';

export function initJuandaHalte(ctx) {
  const { LMK, LK, REC, archSolidPBR, archGlassPBR, patch, rep } = ctx;
  const { frame, box, cyl } = LK;
  if (!(REC.b || []).some(b => b.id === JUANDA_HALTE_ID)) return;
  const solid = (hex, key, rough = 0.5, metal = 0.1) => archSolidPBR(new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }), key, { scale: 0.4, wetK: 0.25 });
  const white = solid(0xf2f1ec, 'hjWhite', 0.42, 0.15), soffit = solid(0xfafaf7, 'hjSoffit', 0.6, 0.02), clad = solid(0x3b3f45, 'hjClad', 0.38, 0.45);
  const floor = solid(0xd7d3ca, 'hjFloor', 0.4, 0.02), tactile = solid(0xd9a91c, 'hjTactile', 0.7, 0.02), steel = solid(0x9ea4a9, 'hjSteel', 0.35, 0.7);
  const leaf = solid(0x3d7a35, 'hjLeaf', 0.85, 0.0), pot = solid(0xe9e6df, 'hjPot', 0.5, 0.05);
  const glass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0xa9c1cc, roughness: 0.05, metalness: 0.2 }), 'hjGlass', { floorH: 3.4, bayW: 1.8, envBoost: 1.3 });
  const doorRed = mk3DChannelMat(patch, rep, 'hjDoorNo', 0xd6262f, 'vec3(1.1, 0.2, 0.2)', { dayGlow: 0.1, nightGlow: 0.8 });
  const name = mk3DChannelMat(patch, rep, 'hjName', 0x1d3f8f, 'vec3(0.35, 0.5, 1.2)', { dayGlow: 0.05, nightGlow: 0.85 });
  const site = (m, g) => LMK.put(m, g, -1);

  /* Swept slabs follow the kinked spine in 1.5 m pieces so the platform hugs both busway lanes. */
  const sweep = (s0, s1, fn) => { for (let s = s0; s < s1 - 1e-6; s += 1.5) { const e = Math.min(s1, s + 1.5), p = at((s + e) / 2); fn(frame(p.x, p.z, p.ang), e - s + 0.06, hwAt((s + e) / 2)); } };
  const hE = hwAt(LENGTH), end = at(LENGTH - hE);
  const cap = (y0, h, r, mat) => site(mat, cyl(end.x, end.z, y0, h, r, r, 40));
  /* panels around the half-round nose only, so nothing crosses the hall behind it */
  const nose = (r, y0, h, d, mat) => { for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + (k + 0.5) * Math.PI / 12, ux = Math.cos(a), vy = Math.sin(a); const x = end.x + (end.tx * ux + end.nx * vy) * r, z = end.z + (end.tz * ux + end.nz * vy) * r; site(mat, box(frame(x, z, Math.atan2(end.tz * ux + end.nz * vy, end.tx * ux + end.nx * vy) + Math.PI / 2), 0, 0, y0, 2 * r * Math.sin(Math.PI / 24) + 0.05, h, d)); } };
  const straight = LENGTH - hE;

  sweep(0, straight, (f, L, h) => { site(floor, box(f, 0, 0, 0, L, Y.deck, 2 * h)); });
  cap(-0.01, Y.deck, hE, floor);
  sweep(0, straight, (f, L, h) => { for (const v of [-1, 1]) site(tactile, box(f, 0, v * (h - 0.55), Y.deck, L, 0.02, 0.32)); });

  /* Platform edge: glass screens between nine gates a side, dark clad columns every bay, white fascia over the doors. */
  const G = gates();
  sweep(0, straight, (f, L, h) => {
    for (const v of [-1, 1]) {
      site(glass, box(f, 0, v * (h - 0.08), Y.deck, L, Y.roof - Y.deck - 0.55, 0.06));
      site(white, box(f, 0, v * (h - 0.05), Y.roof - 0.55, L, 0.55, 0.2));
    }
  });
  for (const g of G) {
    const f = frame(g.x, g.z, g.ang), inward = -g.side;
    for (const du of [-1.35, 1.35]) site(clad, box(f, du, inward * 0.1, Y.deck, 0.32, Y.roof - Y.deck, 0.32));
    site(steel, box(f, 0, inward * -0.02, Y.deck + 2.25, 2.4, 0.08, 0.1));
    put3DText(LMK, doorRed, String(g.n), g.x + f.v[0] * g.side * 0.12, Y.deck + 2.45, g.z + f.v[1] * g.side * 0.12, f.v[0] * g.side, f.v[1] * g.side, 0.32, 0.04, -1, 0.1);
  }

  /* Roof: white shell over the whole run, a soffit below, and the blunt rounded nose at the east end. */
  sweep(0, straight, (f, L, h) => { site(white, box(f, 0, 0, Y.roof, L, 0.5, 2 * h + 1.1)); site(soffit, box(f, 0, 0, Y.roof - 0.06, L, 0.06, 2 * h - 0.2)); });
  cap(Y.roof + 0.01, 0.5, hE + 0.55, white);
  nose(hE - 0.08, Y.deck, Y.roof - Y.deck - 0.55, 0.06, glass);
  nose(hE - 0.05, Y.roof - 0.55, 0.55, 0.2, white);

  /* Upper concourse west of the viaduct: the skybridge lands here at the OSM footway level. */
  sweep(CONCOURSE.s0, CONCOURSE.s1, (f, L) => {
    site(floor, box(f, 0, 0, Y.roof + 0.5, L, Y.cFloor - Y.roof - 0.5, W));
    for (const v of [-1, 1]) {
      site(glass, box(f, 0, v * (W / 2 - 0.06), Y.cFloor, L, Y.cRoof - Y.cFloor - 0.7, 0.06));
      site(white, box(f, 0, v * (W / 2), Y.cRoof - 0.7, L, 0.7, 0.3));
    }
    site(white, box(f, 0, 0, Y.cRoof, L, 0.4, W + 0.8));
  });
  for (const s of [CONCOURSE.s0, CONCOURSE.s1]) {
    const p = at(s), f = frame(p.x, p.z, p.ang);
    site(white, box(f, 0, 0, Y.cFloor, 0.3, Y.cRoof - Y.cFloor, W));
    for (const v of [-1, 1]) site(clad, box(f, 0, v * (hwAt(s) - 0.4), 0, 0.6, Y.cRoof, 0.6));
  }
  const mid = at((CONCOURSE.s0 + CONCOURSE.s1) / 2), mf = frame(mid.x, mid.z, mid.ang);
  for (const v of [-1, 1]) put3DText(LMK, name, 'JUANDA', mid.x + mf.v[0] * v * (W / 2 + 0.2), Y.cRoof - 0.62, mid.z + mf.v[1] * v * (W / 2 + 0.2), mf.v[0] * v, mf.v[1] * v, 0.48, 0.08, -1, 0.14);

  /* Lift shaft and stair core at the concourse west end (lifts verified, position inferred). */
  const lp = at(CONCOURSE.s0 - 2.2), lf = frame(lp.x, lp.z, lp.ang);
  site(glass, box(lf, 0, 0, Y.deck, 2.6, Y.cRoof - Y.deck, 2.6));
  for (const [du, dv] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) site(clad, box(lf, du, dv, Y.deck, 0.18, Y.cRoof + 0.3 - Y.deck, 0.18));
  site(white, box(lf, 0, 0, Y.cRoof, 3.0, 0.4, 3.0));

  /* Planters along the platform centreline, as in the 2023 interior photo. */
  for (let s = 8; s < straight - 4; s += 7.5) {
    if (Math.abs(s - (CONCOURSE.s0 - 2.2)) < 3) continue;
    const p = at(s), f = frame(p.x, p.z, p.ang);
    site(pot, box(f, 0, 0, Y.deck, 0.7, 0.55, 0.7));
    site(leaf, box(f, 0, 0, Y.deck + 0.55, 0.6, 0.75, 0.6));
  }
  if (typeof window !== 'undefined') window.__juandaHalte = { gates: G.length, length: +LENGTH.toFixed(1) };
}

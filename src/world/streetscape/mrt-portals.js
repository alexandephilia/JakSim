import * as THREE from 'three';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import { ensureWorldSimRegistry } from '../arch/world-sim-registry.js';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';
import { MRT_STATIONS, mrtBuildingBlocker, mrtPortalPlan } from './mrt-portals-plan.js';
import { placeMrtPortals } from './istora-arrival.js';

// Central task: every mapped MRT Jakarta underground portal outside Istora
// (jaksel-env-details.js keeps Istora's curated approach). Loaded with the
// central bundle so Bundaran HI to Senayan read as one line at any zoom.
export function initMrtPortals(ctx) {
  const { archSolidPBR, archGlassPBR, patch, rep, w1PO, matAndesite } = ctx;
  const roads = getRoadCorridorIntel(ctx);
  if (!roads) return null;
  const plan = mrtPortalPlan(roads, { blocked: mrtBuildingBlocker(ctx.REC?.b, ctx.pts2) });
  ctx.mrtPortals = plan;

  // Same recipes and program keys as the Istora set: no new shader keys.
  const M = {
    stone: matAndesite,
    silver: archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeef0f3, roughness: 0.36, metalness: 0.24, side: THREE.DoubleSide }), 'lrtWht', { scale: 0.30, wetK: 0.16 }),
    metal: archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.44, metalness: 0.56 }), 'lrtDk', { scale: 0.36, wetK: 0.18 }),
    red: archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd0262a, roughness: 0.36, metalness: 0.22 }), 'lrtRd', { scale: 0.36, wetK: 0.16 }),
    blue: archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0b4c8c, roughness: 0.34, metalness: 0.30 }), 'mrtBlu', { scale: 0.36, wetK: 0.16 }),
    glass: archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x265268, roughness: 0.06, metalness: 0.18, ...w1PO }), 'lrtGls', { floorH: 3.6, bayW: 2.2, envBoost: 1.90, nightLit: 1.45 }),
    warm: patch(new THREE.MeshStandardMaterial({ color: 0xffdf9c, roughness: 0.20, emissive: 0xffb84d, emissiveIntensity: 0.08 }), 'jsEnvW', sh => {
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.55, 1.05, 0.44) * (0.04 + 1.55 * uNight);');
    }),
  };

  for (const [key, station] of Object.entries(MRT_STATIONS)) {
    const portals = plan.active.filter(p => p.station === key);
    if (portals.length) placeMrtPortals(ctx, portals, M, station);
  }

  // Keep street furniture, parcel aprons and stage-1 trees off the stair
  // wells and lift doors (threshold apron 1.5 m, sides 0.6 m), AND emit
  // Single-Emitter MRT underground portals, descending stair links, and
  // side glass parapet obstacles into Layer 0 WorldSimRegistry for citizens!
  const noTree = ctx.CUSTOM_NO_TREE_RECTS ||= [];
  const simReg = ensureWorldSimRegistry(ctx);
  for (const p of plan.active) {
    const [cx, cz] = p.at(p.depth / 2 - 0.75, 0);
    registerParcelExclusion(ctx, cx, cz, p.depth / 2 + 0.75, p.hw + 0.6, p.angle, 'mrt-' + p.node);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [u, v] of [[-1.5, -p.hw - 0.6], [-1.5, p.hw + 0.6], [p.depth, -p.hw - 0.6], [p.depth, p.hw + 0.6]]) {
      const [x, z] = p.at(u, v);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    noTree.push([x0, x1, z0, z1]);
    if (simReg) {
      const [inX, inZ] = p.at(0.25, 0);
      const [outX, outZ] = p.at(-1.25, 0);
      const [botX, botZ] = p.at(Math.max(2.4, p.depth - 0.6), 0);
      simReg.emitPortal({
        id: 'mrt_portal_' + p.node, owner: 'mrt-portals', kind: 'mrt_underground',
        x: inX, y: 0.24, z: inZ, outX, outZ, widthM: Math.max(2.0, p.hw * 1.8),
      });
      simReg.emitStairLink({
        id: 'mrt_stair_' + p.node, owner: 'mrt-portals',
        x0: inX, y0: 0.24, z0: inZ, x1: botX, y1: -2.8, z1: botZ,
        widthM: Math.max(1.8, p.hw * 1.6),
      });
      for (const side of [-1, 1]) {
        const wA = p.at(0.1, side * (p.hw - 0.12));
        const wB = p.at(p.depth, side * (p.hw - 0.12));
        const wC = p.at(p.depth, side * (p.hw + 0.22));
        const wD = p.at(0.1, side * (p.hw + 0.22));
        simReg.emitSolidObstacle({
          id: `mrt_wall_${p.node}_${side > 0 ? 'r' : 'l'}`, owner: 'mrt-portals', kind: 'wall',
          x0: Math.min(wA[0], wB[0], wC[0], wD[0]), x1: Math.max(wA[0], wB[0], wC[0], wD[0]),
          z0: Math.min(wA[1], wB[1], wC[1], wD[1]), z1: Math.max(wA[1], wB[1], wC[1], wD[1]),
          y0: 0, y1: 2.4,
        });
      }
    }
  }
  if (plan.skipped.length) console.info('[mrt-portals] skipped', plan.skipped);
  return plan;
}

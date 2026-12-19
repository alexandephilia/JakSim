/**
 * Live 3D NavField & Regional Connectivity Portal Debug Overlay (`?navDebug=1`).
 *
 * Strictly read-only visualizer toggled via `window.__setNavDebug(true|false)` or HUD button:
 *   - Green   : Walkable sidewalk / plaza / park / gang
 *   - Yellow  : Official verified crosswalk
 *   - Red     : Hard-excluded TransJakarta busway (bright) & carriageway (dark)
 *   - Cyan    : Halte deck / JPO / Station platform
 *   - Beacons : Cross-region border portals (magenta), Halte portals (cyan), Rail portals (amber)
 */
import * as THREE from 'three';
import {
  TILE_SIZE_M,
  TILE_CELL_M,
  TILE_DIM,
  SURF_VOID,
  SURF_SOLID,
  SURF_FORBIDDEN_BUSWAY,
  SURF_CARRIAGEWAY,
  SURF_CROSSWALK,
  SURF_STAIR_FLIGHT,
  SURF_JPO_DECK,
  SURF_HALTE_DECK,
  SURF_STATION_PLATFORM,
} from '../contracts/states.js';

export function createNavDebugOverlay(scene, navWorld, ctx) {
  const group = new THREE.Group();
  group.name = 'pedNavDebugOverlay';
  group.visible = false;
  scene.add(group);

  const MAX_QUADS = 14000;
  const cellGeo = new THREE.PlaneGeometry(TILE_CELL_M * 1.92, TILE_CELL_M * 1.92);
  cellGeo.rotateX(-Math.PI * 0.5);
  const cellMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const cellMesh = new THREE.InstancedMesh(cellGeo, cellMat, MAX_QUADS);
  cellMesh.frustumCulled = false;
  cellMesh.count = 0;
  group.add(cellMesh);

  const pinGeo = new THREE.CylinderGeometry(0.45, 0.45, 6.0, 8);
  pinGeo.translate(0, 3.0, 0);
  const pinMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
  const pinMesh = new THREE.InstancedMesh(pinGeo, pinMat, 64);
  pinMesh.frustumCulled = false;
  pinMesh.count = 0;
  group.add(pinMesh);

  let enabled = false;
  let lastCamX = 1e9, lastCamZ = 1e9;
  const _M = new THREE.Matrix4();
  const _C = new THREE.Color();

  function _rebuildPins() {
    let n = 0;
    const addPin = (x, y, z, r, g, b) => {
      if (n >= 64) return;
      _M.makeTranslation(x, y, z);
      pinMesh.setMatrixAt(n, _M);
      _C.setRGB(r, g, b);
      pinMesh.setColorAt(n++, _C);
    };
    for (const bp of (navWorld.borderPortals || [])) addPin(bp.x, bp.y, bp.z, 1.0, 0.2, 0.95);
    for (const hp of (navWorld.haltePortals || [])) addPin(hp.entryX, hp.entryY, hp.entryZ, 0.1, 0.95, 1.0);
    for (const rp of (navWorld.railPortals || [])) addPin(rp.x, rp.y, rp.z, 1.0, 0.85, 0.1);
    pinMesh.count = n;
    if (n > 0) {
      pinMesh.instanceMatrix.needsUpdate = true;
      if (pinMesh.instanceColor) pinMesh.instanceColor.needsUpdate = true;
    }
  }

  function refresh(force = false) {
    if (!enabled) return;
    const camX = ctx.CAM?.cur?.x ?? 0;
    const camZ = ctx.CAM?.cur?.z ?? 0;
    if (!force && Math.hypot(camX - lastCamX, camZ - lastCamZ) < 28) return;
    lastCamX = camX;
    lastCamZ = camZ;

    const R = 104;
    const step = 2; // 1.0 m visualization stride
    const xMin = Math.floor((camX - R) / TILE_SIZE_M);
    const xMax = Math.floor((camX + R) / TILE_SIZE_M);
    const zMin = Math.floor((camZ - R) / TILE_SIZE_M);
    const zMax = Math.floor((camZ + R) / TILE_SIZE_M);

    let cnt = 0;
    for (let tx = xMin; tx <= xMax && cnt < MAX_QUADS; tx++) {
      for (let tz = zMin; tz <= zMax && cnt < MAX_QUADS; tz++) {
        const tile = navWorld.getTile(tx, tz);
        if (!tile) continue;
        for (let cz = 0; cz < TILE_DIM && cnt < MAX_QUADS; cz += step) {
          const wz = tile.z0 + (cz + 0.5) * TILE_CELL_M;
          if (Math.abs(wz - camZ) > R) continue;
          const row = cz * TILE_DIM;
          for (let cx = 0; cx < TILE_DIM && cnt < MAX_QUADS; cx += step) {
            const wx = tile.x0 + (cx + 0.5) * TILE_CELL_M;
            if (Math.abs(wx - camX) > R) continue;
            const idx = row + cx;
            const s = tile.surf[idx];
            if (s === SURF_VOID || s === SURF_SOLID) continue;
            const wy = (tile.hCm ? tile.hCm[idx] * 0.01 : 0.24) + 0.14;
            _M.makeTranslation(wx, wy, wz);
            cellMesh.setMatrixAt(cnt, _M);
            if (s === SURF_FORBIDDEN_BUSWAY) {
              _C.setRGB(1.0, 0.10, 0.12);
            } else if (s === SURF_CARRIAGEWAY) {
              _C.setRGB(0.68, 0.12, 0.12);
            } else if (s === SURF_CROSSWALK) {
              _C.setRGB(1.0, 0.92, 0.15);
            } else if (s === SURF_HALTE_DECK || s === SURF_JPO_DECK || s === SURF_STAIR_FLIGHT || s === SURF_STATION_PLATFORM) {
              _C.setRGB(0.10, 0.90, 1.0);
            } else {
              _C.setRGB(0.14, 0.92, 0.36);
            }
            cellMesh.setColorAt(cnt++, _C);
          }
        }
      }
    }
    cellMesh.count = cnt;
    cellMesh.instanceMatrix.needsUpdate = true;
    if (cellMesh.instanceColor) cellMesh.instanceColor.needsUpdate = true;
    _rebuildPins();
  }

  function setEnabled(flag) {
    enabled = !!flag;
    group.visible = enabled;
    if (enabled) refresh(true);
    return enabled;
  }

  function dispose() {
    cellGeo.dispose();
    cellMat.dispose();
    pinGeo.dispose();
    pinMat.dispose();
    scene.remove(group);
  }

  return {
    group,
    setEnabled,
    isEnabled: () => enabled,
    refresh,
    dispose,
  };
}

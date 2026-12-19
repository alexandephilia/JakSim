/**
 * Adaptive Per-Agent Route & Obstacle Memory.
 *
 * Tracks temporarily blocked spatial cells (4 m resolution) and unreachable/full
 * building portals with strict TTL expiration and bounded memory footprint so agents
 * evaluate genuine alternative corridors instead of repeating failed attempts.
 */

const CELL_SZ = 4.0;
const INV_CELL = 1 / CELL_SZ;
const MAX_CELLS = 12;
const MAX_PORTALS = 8;

function _cellKey(x, z) {
  const gx = Math.floor(x * INV_CELL);
  const gz = Math.floor(z * INV_CELL);
  return ((gx + 4096) << 13) | ((gz + 4096) & 0x1fff);
}

export function createPedestrianRouteMemory() {
  const cellKeys = new Int32Array(MAX_CELLS);
  const cellExp  = new Float64Array(MAX_CELLS);
  let cellCursor = 0;

  const portalIds = new Array(MAX_PORTALS).fill(null);
  const portalExp = new Float64Array(MAX_PORTALS);
  let portalCursor = 0;

  function markBlockedCell(x, z, simT, ttlS = 22) {
    const k = _cellKey(x, z);
    for (let i = 0; i < MAX_CELLS; i++) {
      if (cellKeys[i] === k && cellExp[i] > simT) {
        cellExp[i] = Math.max(cellExp[i], simT + ttlS);
        return;
      }
    }
    cellKeys[cellCursor] = k;
    cellExp[cellCursor] = simT + ttlS;
    cellCursor = (cellCursor + 1) % MAX_CELLS;
  }

  function getCellPenalty(x, z, simT) {
    const k = _cellKey(x, z);
    for (let i = 0; i < MAX_CELLS; i++) {
      if (cellKeys[i] === k && cellExp[i] > simT) return 18.0;
    }
    return 0;
  }

  function markFailedPortal(portalId, simT, ttlS = 35) {
    if (portalId == null) return;
    for (let i = 0; i < MAX_PORTALS; i++) {
      if (portalIds[i] === portalId && portalExp[i] > simT) {
        portalExp[i] = Math.max(portalExp[i], simT + ttlS);
        return;
      }
    }
    portalIds[portalCursor] = portalId;
    portalExp[portalCursor] = simT + ttlS;
    portalCursor = (portalCursor + 1) % MAX_PORTALS;
  }

  function isPortalFailed(portalId, simT) {
    if (portalId == null) return false;
    for (let i = 0; i < MAX_PORTALS; i++) {
      if (portalIds[i] === portalId && portalExp[i] > simT) return true;
    }
    return false;
  }

  function clear() {
    cellExp.fill(0);
    portalIds.fill(null);
    portalExp.fill(0);
    cellCursor = 0;
    portalCursor = 0;
  }

  function activeBlockedCount(simT) {
    let n = 0;
    for (let i = 0; i < MAX_CELLS; i++) if (cellExp[i] > simT) n++;
    return n;
  }

  return {
    markBlockedCell,
    getCellPenalty,
    markFailedPortal,
    isPortalFailed,
    clear,
    activeBlockedCount,
  };
}

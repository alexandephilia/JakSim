import { isVenueFailed } from './agent-behavior-core.js';
import { HEALTH_ALIVE, LOC_EVAC, LOC_SHELTER, WAIT_NAV_BLOCKED } from './citizen-ledger.js';

const walkOptions = { avoidJaywalk: true, maxExpansions: 320 };

function planWalk(ctx, p, target) {
  const nav = ctx.localCrowdNav, nodes = ctx.WALK_3D_NAV?.nodes;
  if (!nav || !nodes || !p.wpX || !p.wpZ) return;
  const layer = p.seg.kind === 'tunnel' ? 2 : p.seg.kind === 'jpo' || p.seg.kind === 'deck' ? 1 : 0;
  const start = nav.findNearestNode(p.x, p.z, layer, 26);
  const end = nav.findNearestNode(target.x, target.z, 0, 32);
  if (start < 0 || end < 0 || start === end) return;
  const route = nav.findPath(start, end, walkOptions);
  if (!route || route.length < 2) return;
  // Feed the existing segment selector nearby bends, then refill as the walker progresses.
  let x = p.x, z = p.z, n = 0;
  for (let k = 1; k < route.length && n < p.wpX.length; k++) {
    const node = nodes[route[k]];
    if (!node || Math.hypot(node.x-x, node.z-z) < 18) continue;
    x = p.wpX[n] = node.x;
    z = p.wpZ[n++] = node.z;
  }
  p.wpIdx = 0;
  p.wpLen = n;
  if (n && p.seg.p0 && p.seg.p1 && layer === 0 && p.seg.kind !== 'xw') {
    const a = p.seg.p0, b = p.seg.p1;
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const along = (p.wpX[0] - p.x) * dx + (p.wpZ[0] - p.z) * dz;
    if (Math.abs(along) > 3 * Math.hypot(dx, dz)) p.d = along > 0 ? 1 : -1;
  }
}

const foot = new Float64Array(4);
const detour = { found: false, wx: 0, wz: 0, goalDist: Infinity, expanded: 0 };

function clearApproach(ctx, p, x, z, distance) {
  if (!(distance <= 120)) return false;
  const steps = Math.ceil(distance / 0.8);
  let y = p.y;
  for (let k = 1; k <= steps; k++) {
    const u = k / steps;
    const px = p.x + (x - p.x) * u, pz = p.z + (z - p.z) * u;
    if (ctx.roadNear(px, pz, -1, 0.1)) return false;
    const nextY = ctx.sampleWalkSurfaceY?.(px, pz, 0.24, y) ?? y;
    if (!Number.isFinite(nextY) || Math.abs(nextY - y) > 0.52) return false;
    y = nextY;
    if (ctx.localCrowdNav.measureStaticClearance(px, y, pz, 0.26, p.portal.x, p.portal.z, 0.9) < -0.04) return false;
  }
  return true;
}

function connectExit(ctx, p, budget) {
  const door = p.portal, exit = p._exitPortal, seg = p.seg;
  if (!door || !exit || !seg?.pl?.atInto || !ctx.localCrowdNav || !ctx.roadNear || p.onDeck
    || seg.kind === 'jpo' || seg.kind === 'jpo_stair' || seg.kind === 'tunnel' || seg.kind === 'xw') return;
  if (Math.hypot(door.outX - p.x, door.outZ - p.z) > 1.6 && p.stT > 0.3) return;
  // A portal's outward clearance point is not necessarily on a sidewalk.
  seg.pl.atInto(Math.max(0, Math.min(seg.pl.L, p.s)), foot);
  let x = foot[0], z = foot[1], distance = Math.hypot(x - p.x, z - p.z);
  if (!(distance > 2.6)) return;
  const graph = ctx.WALK_3D_NAV;
  let reachable = Math.abs(seg.y - p.y) <= 0.6 || !Number.isFinite(seg.y);
  reachable = reachable && clearApproach(ctx, p, x, z, distance);
  // The nearest node can be across a highway or on a different level. Search local
  // sidewalk edges for a reachable point, including the middle of long edges.
  if (graph?._grid && (!reachable || distance > 5)) {
    const cell = graph._cellSize;
    const gx = Math.floor(p.x / cell), gz = Math.floor(p.z / cell);
    let best = reachable ? distance : 64;
    for (let i = gx - 1; i <= gx + 1; i++) {
      for (let j = gz - 1; j <= gz + 1; j++) {
        const bucket = graph._grid.get(graph._gridKey(i, j));
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k++) {
          const a = bucket[k];
          if (a.layer !== 0 || (a.kind !== 'walk' && a.kind !== 'footway') || graph.nodeBlockedMask[a.id]) continue;
          for (let e = 0; e < a.edges.length; e++) {
            const edge = a.edges[e], b = graph.nodes[edge.to];
            if (edge.blockedMask || b.id <= a.id || b.kind !== a.kind || edge.kind !== a.kind || graph.nodeBlockedMask[b.id]) continue;
            const dx = b.x - a.x, dz = b.z - a.z;
            const u = Math.max(0, Math.min(1, ((p.x-a.x)*dx + (p.z-a.z)*dz) / (dx*dx + dz*dz || 1)));
            if (Math.abs(a.y + (b.y-a.y)*u - p.y) > 0.6) continue;
            const tx = a.x + dx*u, tz = a.z + dz*u;
            const gap = Math.hypot(tx-p.x, tz-p.z);
            if (gap >= best || !clearApproach(ctx, p, tx, tz, gap)) continue;
            if (gap <= 2.6) return;
            best = distance = gap;
            x = tx;
            z = tz;
            reachable = true;
          }
        }
      }
    }
  }
  if (!reachable) {
    if (!ctx.localCrowdNav.findLocalDetourInto || budget.remaining <= 0) return;
    budget.remaining--;
    ctx.localCrowdNav.findLocalDetourInto(detour, p.x, p.y, p.z, x, z, 0.3, budget.avoid);
    if (!detour.found || detour.goalDist >= distance - 0.2) return;
    x = detour.wx;
    z = detour.wz;
    distance = Math.hypot(x - p.x, z - p.z);
    if (distance < 1.65 || !clearApproach(ctx, p, x, z, distance)) return;
  }
  if (door !== exit) {
    exit.id = door.id;
    exit.x = door.x;
    exit.y = door.y;
    exit.z = door.z;
    exit.kind = door.kind;
    exit.name = door.name;
    exit.yaw = door.yaw;
    exit._doorKey = door._doorKey;
    p.portal = exit;
  }
  exit.outX = x;
  exit.outZ = z;
  p.stT = Math.max(p.stT, distance / Math.max(0.6, p.v || 1.2) + 5);
}

function followSurface(ctx, p, dt) {
  const kind = p.seg?.kind;
  if (p.onDeck || kind === 'jpo' || kind === 'jpo_stair' || kind === 'deck' || kind === 'tunnel') return;
  const floor = ctx.sampleWalkSurfaceY?.(p.x, p.z, 0.24, p.y);
  const dy = floor - p.y;
  // On a narrow landing the lateral passing offset can leave the supporting
  // surface even though the centreline is still walkable.
  if (dy < -0.42 && kind === 'foot' && p.st === 'walk' && p.seg.pl?.atInto && p.y > 0.65) {
    p.seg.pl.atInto(Math.max(0, Math.min(p.seg.pl.L, p.s)), foot);
    const x = foot[0], z = foot[1];
    const centreY = ctx.sampleWalkSurfaceY(x, z, 0.24, p.y);
    if (Math.abs(centreY - p.y) < 0.4 && Math.hypot(x - p.x, z - p.z) <= 3.8 &&
      ctx.localCrowdNav.measureStaticClearance(x, centreY, z, 0.26) >= -0.02) {
      const lat = p.lat || 0, correction = Math.min(Math.abs(lat), dt * 2.4);
      p.lat = lat - Math.sign(lat) * correction;
      p._avoidLat = p.lat;
      p._avoidHoldT = Math.max(p._avoidHoldT || 0, 0.45);
      p._passHoldT = 0;
      return;
    }
  }
  if (Math.abs(dy) > 0.025 && Math.abs(dy) <= 1.25) {
    const step = Math.min(0.16, dt * 2.4);
    p.y += Math.max(-step, Math.min(step, dy));
  }
}

function trackProgress(p, now) {
  // Catch both standing stalls and tight in-place circling (delta < 0.85 m over 2.8 s).
  const delta = Math.hypot(p.x - p._journeyX, p.y - p._journeyY, p.z - p._journeyZ);
  if (!(delta < 0.85) || !(now >= p._journeyStart)) {
    p._journeyX = p.x;
    p._journeyY = p.y;
    p._journeyZ = p.z;
    p._journeyStart = now;
    if (delta >= 1.8) p._journeyStalls = 0;
    return;
  }
  if (now - p._journeyStart < 2.8) return;
  p._journeyStart = now;
  p._journeyStalls++;
  p._journeyRouteDue = now;
  // After 3 repeated stalls toward an unreachable door/spot, force an immediate destination re-pick.
  if (p._journeyStalls >= 3) {
    p._journeyReview = now;
    p._journeyStalls = 0;
  }
  // Let the existing collision-aware recovery pick the escape route.
  p._stuckT = Math.max(3.5, p._stuckT || 0);
}

function chooseIntent(ledger, p, cid, world, now) {
  const target = ledger._chooseNextDestination(cid, world, p.actHash ?? 0.5);
  p._journeyTarget = target?.id ?? -1;
  p._journeyReview = now + 12 + (cid % 13);
  p.goalCode = ledger.goalCode[cid];
  return target;
}

export function stepCitizenJourneys(ctx, dt) {
  const ledger = ctx.citizenLedger, people = ctx.PEDS, world = ctx.worldContext;
  if (!ledger || !people || !world || !(dt > 0)) return;
  const now = ctx.state.simT, h = world.hour;
  const night = h >= 20.75 || h < 4.75 || world.lateNight > 0.55;
  const phase = Math.floor(h * 4);
  let routeBudget = ctx.CFG?.mobileLite ? 2 : 5;
  const exits = ctx._journeyExits ??= { remaining: 0, avoid: (x, z) => ctx.roadNear(x, z, -1, 0.1) };
  exits.remaining = routeBudget;
  const emergency = (world.disasterSeverity ?? world.disaster ?? 0) > 0.08;
  for (let i = 0; i < people.length; i++) {
    const p = people[i], cid = p.citizenId;
    if (!(cid >= 0 && cid < ledger.count) || ledger.activeSlot[cid] < 0) continue;
    if (p._journeyCid !== cid) {
      p._journeyCid = cid;
      p._journeyStart = NaN;
      p._journeyStalls = 0;
      p._journeyPhase = -1;
      p._journeyTarget = -1;
      p._journeyReview = 0;
      p._journeyRouteDue = 0;
    }
    const safe = !emergency && !p.physMode && p.healthState === HEALTH_ALIVE && p.locMode !== LOC_EVAC && p.locMode !== LOC_SHELTER;
    const walking = p.st === 'walk' || p.st === 'to_portal' || p.st === 'from_portal';
    if (safe && walking) {
      if (p.st === 'from_portal') connectExit(ctx, p, exits);
      followSurface(ctx, p, dt);
      if ((!p.waitReasonCode || p.waitReasonCode === WAIT_NAV_BLOCKED) && (p.mv > 0 || p._wantSpd > 0.15)) trackProgress(p, now);
      else p._journeyStart = NaN;
    } else p._journeyStart = NaN;
    if (!safe) continue;
    const changed = phase !== p._journeyPhase;
    const inside = ledger.insideAffId[cid];
    if (p.st === 'inside_portal' && inside >= 0) {
      const aff = ledger.registry.items[inside];
      if (!aff || aff.destroyed || aff.burning || aff.contaminated || (aff.isClosed && !aff._schedClosed)) {
        p.stT = 0;
      } else if (changed || p.stT <= dt) {
        const target = chooseIntent(ledger, p, cid, world, now);
        if (target?.id === inside || ledger.trips._freeTop <= 0) {
          p.stT = Math.max(p.stT, p._journeyReview - now);
        } else if (changed && p._journeyPhase >= 0 && target) {
          p.stT = Math.min(p.stT, 1 + cid % 9);
        }
      }
      ledger.nextEventT[cid] = now + Math.max(0, p.stT);
      p._journeyPhase = phase;
      continue;
    }
    if (p.st !== 'walk' || !p.seg || p.seg.kind === 'xw' || p.seg.kind === 'jpo_stair' || inside >= 0 || p.onDeck || p.transitPlan || (p.tripMode && p.tripMode !== 'walk')) continue;
    if (!night && p._journeyTarget < 0) continue;
    if (!night && changed && p._journeyPhase >= 4.75 * 4 && p._journeyPhase < 20.75 * 4 && p.destAffId !== p._journeyTarget) {
      p._journeyTarget = -1;
      continue;
    }
    if (changed || now >= p._journeyReview) {
      chooseIntent(ledger, p, cid, world, now);
      p._journeyPhase = phase;
    }
    const id = p._journeyTarget;
    if (id < 0 || (id !== p.homeAffId && id !== p.workAffId)) continue;
    const target = ledger.registry.items[id];
    if (!target || target.destroyed || target.burning || target.contaminated || (target.isClosed && !target._schedClosed)
      || !ledger.registry.hasFreeCapacity(target) || isVenueFailed(p._routeMem, id, now)
      || (id === p._lastRejectedAffId && now < p._lastRejectedUntilT)) continue;
    // Suppress the nearest-building shortcut. Normal door, crossing and capacity checks still apply.
    if (night) p._indoorRetryT = Math.max(p._indoorRetryT || 0, 0.6);
    if (p.destAffId !== id || p.destPortal?.id !== id) {
      p.destAffId = ledger.destAffId[cid] = id;
      p.destPortal = target;
      p.destKind = target.kind;
      p.goalX = target.x;
      p.goalZ = target.z;
      p.currentActivity = id === p.homeAffId ? 'return_home' : 'work';
      p.pathLen = p.pathIdx = p.wpLen = p.wpIdx = 0;
      p._journeyRouteDue = now;
    }
    if (routeBudget > 0 && now >= p._journeyRouteDue && p.pathIdx >= p.pathLen && p.wpIdx >= p.wpLen) {
      p._journeyRouteDue = now + 12 + (cid % 11);
      if (Math.hypot(target.x-p.x, target.z-p.z) > 24) {
        routeBudget--;
        planWalk(ctx, p, target);
      }
    }
  }
}

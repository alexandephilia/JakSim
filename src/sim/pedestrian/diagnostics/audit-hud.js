/**
 * Query-Gated Live Pedestrian Validation HUD (`?navDebug=1` or `?gambirAudit=1`).
 *
 * Shows real live `requestAnimationFrame` FPS, all 8 architectural invariants (`8/8 PASS`),
 * physical occupancy overlaps, bag/prop socket counts, regional flows, and instant camera
 * presets (including a street-level close-up view to inspect hand/sling/backpack sockets!).
 */

export function attachPedestrianAuditHud(ctx, { navDebugOverlay, getAudit, getWorldAudit, getTrafficAudit, presenter, trains }) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof location === 'undefined') {
    return null;
  }

  const applyUrlCam = () => {
    const hStr = (window.location.hash || '').replace(/^#/, '');
    const raw = new URLSearchParams(hStr).get('cam') || new URLSearchParams(window.location.search).get('cam');
    if (!raw || !ctx.CAM) return;
    const parts = raw.split(',').map(Number);
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      ctx.CAM.cur.x = ctx.CAM.goal.x = parts[0];
      ctx.CAM.cur.z = ctx.CAM.goal.z = parts[1];
      if (Number.isFinite(parts[2]) && parts[2] > 0.1) ctx.CAM.cur.zoom = ctx.CAM.goal.zoom = parts[2];
      if (Number.isFinite(parts[3]) && ctx.ENV) {
        ctx.ENV.hour = parts[3];
        if (ctx.CITY_SCHED) ctx.CITY_SCHED.scrubBurst = 0.6;
      }
      ctx.updView?.();
      navDebugOverlay?.refresh?.(true);
    }
  };
  applyUrlCam();
  window.addEventListener('hashchange', applyUrlCam);

  if (!/[?&](navDebug|gambirAudit)=1/.test(location.search)) return null;

  const hud = document.createElement('div');
  hud.id = 'gambirAuditHud';
  hud.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99999;background:rgba(10,14,22,0.92);color:#e2e8f0;font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;padding:9px 11px;border-radius:8px;border:1px solid rgba(56,189,248,0.45);max-width:520px;pointer-events:auto;';

  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;';
  const addBtn = (label, fn) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'background:#1e293b;color:#93c5fd;border:1px solid #3b82f6;border-radius:4px;padding:2px 6px;font:10px monospace;cursor:pointer;';
    b.onclick = fn;
    bar.appendChild(b);
  };
  const jumpCam = (x, z, zoom = 5.4, hr = null) => {
    if (!ctx.CAM) return;
    ctx.CAM.cur.x = ctx.CAM.goal.x = x;
    ctx.CAM.cur.z = ctx.CAM.goal.z = z;
    ctx.CAM.cur.zoom = ctx.CAM.goal.zoom = zoom;
    if (ctx.CAM.vel) for (const k in ctx.CAM.vel) ctx.CAM.vel[k] = 0;
    if (hr !== null && ctx.ENV) {
      ctx.ENV.hour = hr;
      ctx.ENV.realtime = false;
      ctx.CITY_SCHED?.update?.(hr);
    }
    ctx.updView?.();
    navDebugOverlay?.refresh?.(true);
  };

  addBtn('Toggle Nav', () => navDebugOverlay?.setEnabled?.(!navDebugOverlay.isEnabled()));
  addBtn('Gambir', () => jumpCam(335, -765, 5.4, 10.5));
  addBtn('Close-Up Bags', () => jumpCam(318, -768, 12.5, 10.5));
  addBtn('Halte Monas', () => jumpCam(-517, -815, 6.2, 10.5));
  addBtn('Patung Kuda 17:30', () => jumpCam(-511, -334, 5.6, 17.5));
  addBtn('Monas', () => jumpCam(-42, -830, 4.8, 10.5));
  addBtn('Event: Cekcok', () => { ctx.triggerCitizenEvent?.('street_argument', { x: 324, z: -764 }); jumpCam(324, -764, 9.5, 10.5); });
  addBtn('Sarinah (Out)', () => jumpCam(-440, 423, 5.4, 10.5));
  hud.appendChild(bar);

  const pre = document.createElement('pre');
  pre.id = 'gambirAuditText';
  pre.style.cssText = 'margin:0;white-space:pre-wrap;';
  hud.appendChild(pre);
  document.body.appendChild(hud);

  let _hudFps = 0, _hudFrames = 0, _hudFpsT = performance.now();
  let _rafId = 0;
  const _tickHudFps = (now) => {
    _hudFrames++;
    if (now - _hudFpsT >= 500) {
      _hudFps = Math.round((_hudFrames * 1000) / Math.max(1, now - _hudFpsT));
      _hudFrames = 0;
      _hudFpsT = now;
    }
    _rafId = requestAnimationFrame(_tickHudFps);
  };
  _rafId = requestAnimationFrame(_tickHudFps);

  const timerId = setInterval(() => {
    const a = getAudit();
    const w = getWorldAudit ? getWorldAudit() : null;
    const tr = getTrafficAudit ? getTrafficAudit() : null;
    const p = presenter?.getStats?.() || {};
    const cX = Math.round(ctx.CAM?.cur?.x ?? 0);
    const cZ = Math.round(ctx.CAM?.cur?.z ?? 0);
    const l0 = w?.layer0;
    const worldLine = (l0 || tr)
      ? `\nWORLD L0/L1: ws=${l0?.walkSurfaces ?? 0} obs=${l0?.solidObstacles ?? 0} bays=${l0?.parkingBays ?? 0} blk=${w?.dynamicBlockZones ?? 0} mut=${w?.surfaceMutations ?? 0}`
        + (tr ? `\nTRAFFIC INV=${tr.invariantsPassed} gambir=${tr.gambirVehicles}(mov=${tr.gambirMoving}) busDw=${tr.gambirDwellBuses} | PARK bays=${tr.gambirBays}(vac=${tr.gambirVacatedBays}) dep=${tr.parkingDepartures} arr=${tr.parkingArrivals} drop=${tr.dropoffStarted ?? 0}/${tr.dropoffCompleted ?? 0}` : '')
      : '';
    pre.textContent =
      `PEDESTRIAN MODULAR v2 | INV=${a.invariantsPassed} | nav=${navDebugOverlay?.isEnabled?.() ? 'ON' : 'OFF'} | cam=(${cX},${cZ}) | fps=${_hudFps}\n`
      + `humans=${a.activeHumans} (out=${a.outdoorHumans} in=${a.indoorHumans}) vis=${p.visHi ?? 0}+${p.visLo ?? 0} trains=${trains?.length ?? 0}\n`
      + `BAGS/PROPS: backpack=${a.backpackCount} props=${a.propCarriers} visSling=${p.slingCount ?? 0} visShoulder=${p.shoulderCount ?? 0}\n`
      + `VIOLATIONS: outReg=${a.outsideCertifiedRegion} busway=${a.buswayIntrusions} road=${a.carriagewayIntrusions} solid=${a.solidClips} float=${a.floatingCount} ovlp=${a.overlapPairs} spin=${a.livelockSpins} tel=${a.silentTeleports}\n`
      + `FLOWS: xRegIn=${a.crossRegionArrivals} xRegOut=${a.crossRegionDepartures} bldg=${a.buildingEntries}/${a.buildingExits} xw=${a.crosswalkCrossings}(ys=${a.yellowLightSprints ?? 0}) ovt=${a.overtakes ?? 0} q=${a.queuedPeds ?? 0} cevt=${a.citizenEventParticipants ?? 0} dis=${a.disasterReacting ?? 0} pray=${a.prayerTrips ?? 0} seat=${a.seatsUsed} tj=${a.transitBoardings} rw=${a.railArrivalWaves ?? 0} drop=${a.dropoffArrivals ?? 0} pk=${a.parkingDepartures ?? 0}/${a.parkingArrivals ?? 0} replan=${a.adaptiveReplans}\n`
      + `DISPHYS: disint=${a.disintegrated ?? 0} launch=${a.ballisticLaunches ?? 0} burn=${a.burningIgnitions ?? 0} inEvac=${a.indoorEvacuations ?? 0} vehEg=${a.disasterDriverEgress ?? 0} vPull=${a.voidPullCount ?? 0} vAbs=${a.voidAbsorbedCount ?? 0} cas=${a.casualtyCount ?? 0}\n`
      + `PERF: stepMs=${a.lastStepMs} tiles=${a.navWorld.cachedTiles} bakes=${a.navWorld.totalBakes ?? 0} avgBake=${a.navWorld.avgBakeMs}ms states=${JSON.stringify(a.byState)}`
      + worldLine;
  }, 450);

  return {
    hud,
    dispose() {
      clearInterval(timerId);
      cancelAnimationFrame(_rafId);
      hud.remove();
    },
  };
}

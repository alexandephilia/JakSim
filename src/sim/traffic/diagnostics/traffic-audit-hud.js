/**
 * Query-Gated Traffic Audit HUD (`src/sim/traffic/diagnostics/traffic-audit-hud.js`).
 *
 * Extracted out of `src/sim/traffic.js` (zero cost when `?trafficAudit=1` is absent).
 */

export function attachTrafficAuditHud(ctx, { VEH, plAtExtInto, _trAt }) {
  if (typeof location === 'undefined' || typeof document === 'undefined' || !/[?&]trafficAudit=1/.test(location.search)) {
    return null;
  }
  const box = document.createElement('div');
  box.id = 'trafficAuditBox';
  box.style.cssText = 'position:fixed;top:56px;right:12px;z-index:9999;background:rgba(10,14,20,0.88);color:#d7f5e3;font:11px/1.35 monospace;padding:8px 10px;border-radius:6px;max-width:360px;pointer-events:auto;';
  const jumpCam = (x, z, zoom = 3.2) => {
    if (!ctx.CAM) return;
    Object.assign(ctx.CAM.goal, { x, z, zoom });
    Object.assign(ctx.CAM.cur, { x, z, zoom });
    if (ctx.CAM.vel) for (const k in ctx.CAM.vel) ctx.CAM.vel[k] = 0;
  };
  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;';
  const mkBtn = (id, label, bg, fn) => {
    const b = document.createElement('button');
    b.id = id; b.textContent = label;
    b.style.cssText = `padding:3px 6px;background:${bg};color:#fff;border:none;border-radius:4px;cursor:pointer;font:700 10px sans-serif;`;
    b.onclick = fn;
    btnRow.appendChild(b);
  };
  mkBtn('focusGambirBtn', 'Gambir Sim', '#0d9488', () => jumpCam(335, -765, 5.2));
  mkBtn('focusMcdThamrinBtn', 'McD Thamrin', '#d62828', () => jumpCam(-528, 348, 5.2));
  mkBtn('focusJpoSarinahBtn', 'JPO Sarinah', '#e07a16', () => jumpCam(-496, 456, 5.2));
  mkBtn('focusTanahAbangBtn', 'Tanah Abang', '#0f766e', () => jumpCam(-1818, -24, 3.0));
  mkBtn('focusSarinahBtn', 'Sarinah APILL', '#1f7a8c', () => jumpCam(-490, 374, 3.8));
  mkBtn('focusThamrinKsBtn', 'Thamrin×KS', '#2b9348', () => jumpCam(-497, -34, 3.8));
  mkBtn('focusHarmoniBtn', 'Harmoni', '#5a189a', () => jumpCam(-735, -1775, 3.2));
  mkBtn('focusCswBtn', 'CSW Hub', '#b81c74', () => jumpCam(-3221, 6215, 3.6));
  mkBtn('focusBundaranSnyBtn', 'Bundaran Sny', '#c86a1e', () => jumpCam(-3114, 5056, 2.7));
  mkBtn('focusTribecaBtn', 'Tribeca Park', '#1b8a4e', () => jumpCam(-4108, -700, 3.1));
  mkBtn('focusGsaBlvdBtn', 'CP / GSA Blvd', '#266d5e', () => jumpCam(-4175, -738, 2.05));
  mkBtn('focusPullmanBtn', 'Pullman CP', '#1d566b', () => jumpCam(-4154, -602, 2.7));
  mkBtn('focusMediteraniaBtn', 'Mediterania All', '#9e3e2c', () => jumpCam(-4308, -875, 1.38));
  mkBtn('focusPlazaSenayanBtn', 'Plaza Senayan', '#168d96', () => jumpCam(-3178, 4638, 2.75));
  mkBtn('focusSenayanCityBtn', 'Senayan City', '#594296', () => jumpCam(-3312, 4862, 2.25));
  mkBtn('focusSenayanGolfBtn', 'Senayan Golf', '#276b3b', () => jumpCam(-3410, 4440, 1.35));
  mkBtn('focusFairmontBtn', 'Fairmont/GBK', '#7d5a32', () => jumpCam(-3100, 4195, 2.2));
  mkBtn('focusSenayanWideBtn', 'Senayan All', '#1e4f68', () => jumpCam(-3285, 4495, 1.08));
  const pre = document.createElement('pre');
  pre.id = 'trafficAuditPre';
  pre.style.cssText = 'margin:0;white-space:pre-wrap;word-break:break-word;max-height:320px;overflow:auto;';
  mkBtn('toggleAuditBodyBtn', 'Hide', '#444b54', () => {
    const hidden = pre.style.display === 'none';
    pre.style.display = hidden ? 'block' : 'none';
    document.getElementById('toggleAuditBodyBtn').textContent = hidden ? 'Hide' : 'Show';
  });
  mkBtn('focusLrtBtn', 'LRT Longspan', '#cc1c24', () => {
    const ra = window.__railAudit?.();
    const t = ra?.trains?.find(x => x.svc === 'lrt' && x.z > 4400) || ra?.trains?.find(x => x.svc === 'lrt');
    jumpCam(t ? t.x : 180, t ? t.z : 5600, 3.0);
  });
  mkBtn('focusLrtStnBtn', 'LRT Dukuh Atas', '#9c1820', () => jumpCam(-209, 2348, 3.4));
  mkBtn('focusBniBtn', 'BNI City / Sudirman', '#133163', () => jumpCam(-640, 2035, 3.0));
  mkBtn('focusJplBtn', 'Active JPL', '#c97a10', () => {
    const ra = window.__railAudit?.();
    const closed = ra?.jplList?.find(j => j.closed);
    jumpCam(closed ? closed.x : -2894, closed ? closed.z : 2234, 4.4);
  });
  mkBtn('focusMrtBtn', 'MRT Ramp / Blok M', '#0b4c8c', () => jumpCam(-3210, 5660, 3.4));
  mkBtn('focusContainerBtn', 'Container', '#007A3D', () => {
    const c = VEH.find(v => v.type === 'container' && v.e.isToll && v.s > 12) || VEH.find(v => v.type === 'container');
    if (c) { plAtExtInto(c.e.lanes[c.lane], c.s, _trAt); jumpCam(_trAt[0], _trAt[1], 4.5); }
  });
  box.appendChild(btnRow);
  box.appendChild(pre);
  document.body.appendChild(box);
  const timerId = setInterval(() => {
    try {
      const ta = window.__tollTrafficAudit ? window.__tollTrafficAudit() : null;
      const ap = window.__apillAudit ? window.__apillAudit() : null;
      const na = window.__npcAudit ? window.__npcAudit() : null;
      const ra = window.__railAudit ? window.__railAudit() : null;
      const railCompact = ra ? {
        corridors: ra.corridors.map(c => `${c.name}(${c.lenM}m)`),
        totalTrains: ra.totalTrains,
        activeByService: ra.activeByService,
        stations: ra.stations,
        jplCount: ra.jplCount,
        jplClosed: ra.jplClosed,
        jplList: ra.jplList,
      } : null;
      pre.textContent = JSON.stringify({ apill: ap, rail: railCompact, traffic: ta, npc: na }, null, 1);
    } catch (_) {}
  }, 1200);
  return { box, dispose() { clearInterval(timerId); box.remove(); } };
}

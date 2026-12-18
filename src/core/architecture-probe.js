// Opt-in native browser counterpart of scripts/e2e/run.mjs. Keep sampling
// constant-time per frame and collect expensive diagnostics only on demand.
import * as THREE from 'three';

export function startProbe(ctx) {
  const out = document.createElement('output');
  out.style.cssText = 'position:fixed;top:10%;left:0;z-index:2147483647;background:#000c;color:white;font:11px/1.35 monospace;pointer-events:none;white-space:pre-wrap;padding:4px 6px;max-width:96vw';
  document.body.append(out);
  const path = [[0,0,2],[-1000,-340,1],[-2800,-680,.5],[-3900,-800,3],
    [-3900,-800,.44],[-3900,-800,4],[-985,4200,3],[0,0,1.5],[-3900,-800,3]];
  const qs = new URLSearchParams(location.search);
  const route = qs.has('route');
  const zoomtest = qs.has('zoomtest');
  const dts = [], steadyDts = [];
  let lastDraw, previous, first, lastReport = -Infinity, count = 0, maxGap = 0, maxCause = '', gaps = 0, duplicates = 0, early = 0, peak = 0;
  let zoomPhase = 'idle', zoomMaxGap = 0, zoomMaxCause = '', invLine = '', lastInvMs = -Infinity;
  const passCpu = {};
  if (ctx.composer?.passes && !ctx.composer._probeCpuWrapped) {
    ctx.composer._probeCpuWrapped = true;
    const tagMap = new Map([
      [ctx.weatherLutPass, 'wlut'], [ctx.renderPass, 'scene'], [ctx.gtao, 'gtao'],
      [ctx.sscsPass, 'sscs'], [ctx.volPass, 'vol'], [ctx.taa, 'taa'],
      [ctx.cloudOvlPass, 'cloud'], [ctx.bloom, 'bloom'], [ctx.BOKEH_PASS, 'bokeh'], [ctx.GRADE, 'grade']
    ]);
    for (const p of ctx.composer.passes) {
      const tag = tagMap.get(p) || p?.constructor?.name || 'pass';
      if (typeof p?.render !== 'function') continue;
      const orig = p.render.bind(p);
      p.render = (ren, wb, rb, dt, ma) => {
        const t0 = performance.now();
        try { return orig(ren, wb, rb, dt, ma); }
        finally {
          const ms = performance.now() - t0;
          passCpu[tag] = passCpu[tag] === undefined ? ms : (passCpu[tag] * 0.90 + ms * 0.10);
        }
      };
    }
  }
  const _frustum = new THREE.Frustum();
  const _projScreen = new THREE.Matrix4();
  const pct = (arr, f) => {
    if (!arr.length) return 0;
    const s = arr.slice().sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(s.length * f))];
  };
  function sample(now) {
    const ready = ctx.state.presentationReady;
    if (ready && !first) first = now;
    const lod = ctx.architectureLOD?.stats();
    if (ready && !document.hidden && ctx.state.presentedFrame !== lastDraw) {
      lastDraw = ctx.state.presentedFrame;
      if (previous) {
        const g = now - previous;
        if (count >= 4) {
          dts.push(g);
          if (dts.length > 480) dts.shift();
        }
        if (g > maxGap) {
          maxGap = g;
          maxCause = (ctx.state._lastStreamTask || (ctx.state._inLod2Overview ? 'lod2' : 'frame')) + '@f' + count;
        }
        if (zoomtest && count >= 20 && count < 440) {
          steadyDts.push(g);
          if (g > zoomMaxGap) {
            zoomMaxGap = g;
            zoomMaxCause = (ctx.state._lastStreamTask || (ctx.state._inLod2Overview ? 'lod2' : 'z' + (ctx.CAM?.cur?.zoom || 0).toFixed(2))) + '@f' + count;
          }
        }
      }
      previous = now;
      gaps += lod?.gaps || 0;
      duplicates += lod?.duplicate || 0;
      early += lod?.premature || 0;
      if (route && count % 12 === 0 && count < path.length*12) {
        window.__jaksimJump(...path[count/12],.785,0,14);
      }
      if (zoomtest && ctx.CAM?.goal) {
        // Continuous smooth zoom-out & zoom-in stress sweep across LOD2 (0.60/0.66) & street detail thresholds
        const f = count - 20;
        if (f < 0) zoomPhase = 'warmup';
        else if (f < 100) { zoomPhase = 'zoomOut1'; ctx.CAM.goal.zoom = 2.8 * Math.pow(0.36 / 2.8, f / 100); }
        else if (f < 200) { zoomPhase = 'zoomIn1'; ctx.CAM.goal.zoom = 0.36 * Math.pow(5.5 / 0.36, (f - 100) / 100); }
        else if (f < 310) { zoomPhase = 'zoomOut2'; ctx.CAM.goal.zoom = 5.5 * Math.pow(0.38 / 5.5, (f - 200) / 110); }
        else if (f < 420) { zoomPhase = 'zoomIn2'; ctx.CAM.goal.zoom = 0.38 * Math.pow(3.2 / 0.38, (f - 310) / 110); }
        else zoomPhase = 'done';
      }
      count++;
    } else if (document.hidden) previous = 0;
    if (now - lastReport > 600 || count === 1) {
      lastReport = now;
      const a = window.__architectureAudit(), cold = ctx.coldStore?.getStats();
      peak = Math.max(peak,cold?.gpuMB || 0);
      const failures = a.regions.zones.filter(z=>z.state==='failed').map(z=>z.id);
      const activeZones = a.regions.zones.filter(z=>z.state!=='unloaded'&&z.state!=='resident').map(z=>z.id+':'+z.state);
      const perf = (() => { try { return JSON.parse(document.documentElement.dataset.perf || '{}'); } catch { return {}; } })();
      const refDts = zoomtest && steadyDts.length ? steadyDts : dts;
      const p50 = pct(refDts, 0.5), p95 = pct(refDts, 0.95), p99 = pct(refDts, 0.99);
      const fpsMed = p50 > 0 ? Math.round(1000 / p50) : (perf.fps || 0);
      const profCpu = window.__profStats
        ? Object.entries(window.__profStats)
            .map(([k, v]) => [k, +(window.__prof?.[k] || 0).toFixed(1), +v.max.toFixed(0)])
            .sort((x, y) => y[1] - x[1]).slice(0, 5)
            .map(([k, avg, mx]) => `${k}:${avg}/${mx}ms`).join(' ')
        : '';
      const passGpu = window.__passGpuMs
        ? Object.entries(window.__passGpuMs)
            .filter(([, v]) => v > 0.05)
            .sort((x, y) => y[1] - x[1]).slice(0, 6)
            .map(([k, v]) => `${k}:${v}ms`).join(' ')
        : '';
      if (now - lastInvMs > 2500 && ctx.scene && ctx.state?.cam && (count === 120 || count === 220 || count >= 430 || !zoomtest)) {
        lastInvMs = now;
        try {
          const cam = ctx.state.cam;
          cam.updateMatrixWorld();
          _projScreen.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
          _frustum.setFromProjectionMatrix(_projScreen);
          const camByKey = new Map(), uniOrig = new Map(), ncOrig = new Map();
          let visN = 0, drawnN = 0, noCullN = 0, drawnTris = 0;
          ctx.scene.traverseVisible(o => {
            if ((!o.isMesh && !o.isLine && !o.isPoints) || !o.geometry) return;
            visN++;
            if (!o.layers.test(cam.layers)) return;
            const m = Array.isArray(o.material) ? o.material[0] : o.material;
            let k = m?.customProgramCacheKey?.() || m?.type || 'std';
            if (k.startsWith('onBeforeCompile') || k.includes('=>')) {
              k = `${m?.type || 'M'}:${o.userData?.unit || o.name || (o.isInstancedMesh ? 'inst' : 'mesh')}`;
            }
            let drawn = !o.frustumCulled;
            if (o.frustumCulled) {
              if (o.isInstancedMesh) {
                if (!o.boundingSphere) o.computeBoundingSphere();
                drawn = o.boundingSphere ? _frustum.intersectsSphere(o.boundingSphere) : true;
              } else {
                drawn = _frustum.intersectsObject(o);
              }
            }
            if (k === 'uni_t_1') {
              const uk = `${o.userData?.unit || (m.polygonOffset ? `po${m.polygonOffsetUnits}` : 'nopo')}${m.side === 2 ? 'DS' : ''}${m.vertexColors ? 'V' : ''}${o.isInstancedMesh ? 'I' : ''}`;
              uniOrig.set(uk, (uniOrig.get(uk) || 0) + 1);
            }
            if (!drawn) return;
            if (!o.frustumCulled) {
              noCullN++;
              ncOrig.set(k, (ncOrig.get(k) || 0) + 1);
            }
            drawnN++;
            const g = o.geometry;
            const baseTris = g.index ? (g.index.count / 3) : (g.attributes.position ? g.attributes.position.count / 3 : 0);
            const inst = o.isInstancedMesh ? o.count : (g.isInstancedBufferGeometry ? (g.instanceCount || 0) : 1);
            const tris = Math.round(baseTris * inst);
            drawnTris += tris;
            let r = camByKey.get(k);
            if (!r) { r = { k, dc: 0, tris: 0 }; camByKey.set(k, r); }
            r.dc++; r.tris += tris;
          });
          const arr = [...camByKey.values()];
          const camDC = arr.slice().sort((a, b) => b.dc - a.dc).slice(0, 6)
            .map(r => `${r.k}:${r.dc}dc`).join(' ');
          const camTri = arr.slice().sort((a, b) => b.tris - a.tris).slice(0, 5)
            .map(r => `${r.k}:${r.dc}dc/${Math.round(r.tris / 1000)}K`).join(' ');
          const ncTop = [...ncOrig.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
            .map(([k, n]) => `${k}:${n}`).join(' ');
          const pCpu = Object.entries(passCpu)
            .filter(([, v]) => v > 0.05)
            .sort((a, b) => b[1] - a[1]).slice(0, 6)
            .map(([k, v]) => `${k}:${v.toFixed(1)}ms`).join(' ');
          invLine = `GPU:${ctx.GPU?.name || '?'} MSAA:${ctx.CFG?.msaa ?? '?'} vis:${visN} drawn:${drawnN}(nc:${noCullN}) cTris:${Math.round(drawnTris / 1000)}K\nPassCPU: ${pCpu}\nCamTri: ${camTri}\nCamDC: ${camDC}\nNoCull: ${ncTop}`;
        } catch (_) {}
      }
      out.textContent = [
        `Boot ${Math.round(first || now)}ms • hydrated ${a.hydrated} • f ${count} • zoom ${(ctx.CAM?.cur?.zoom || 0).toFixed(2)} (${zoomPhase})`,
        `FPS ${fpsMed} (live ${perf.fps ?? '-'}) • p50 ${p50.toFixed(1)}ms • p95 ${p95.toFixed(1)}ms • p99 ${p99.toFixed(1)}ms • max ${Math.round(zoomtest && steadyDts.length ? zoomMaxGap : maxGap)}ms (${zoomtest && steadyDts.length ? zoomMaxCause : maxCause})`,
        `CPU ${perf.cpuMs ?? '-'}ms • GPU ${perf.gpuMs ?? '-'}ms (sh ${perf.shadowMs ?? '-'} post ${perf.postMs ?? '-'}) • DC ${perf.calls ?? '-'} • Tris ${perf.tris ? Math.round(perf.tris / 1000) + 'K' : '-'} • DPR ${perf.dpr ?? '-'} • AQ G${perf.aqLvl ?? '-'}/C${perf.cpuLvl ?? '-'}`,
        `LOD pending ${lod?.pending} • held ${lod?.heldFrames} • gaps ${gaps} • dup ${duplicates} • early ${early} • GPUgeo ${cold?.gpuMB}/${cold?.budgetMB}MB pk ${peak} • evict ${cold?.evictions} • places ${a.places?.activeCells}/${a.places?.maxCells} (hit:${a.places?.cacheHits || 0} sv:${a.places?.cacheSaves || 0})`,
        profCpu ? `CPU(avg/max): ${profCpu}` : '',
        passGpu ? `GPU passes: ${passGpu}` : '',
        invLine,
        `${JSON.stringify(a.regions.byState)} ${activeZones.join(',')} ${failures.join(',')}`.trim(),
      ].filter(Boolean).join('\n');
    }
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
}

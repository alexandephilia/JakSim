/**
 * Representative Environmental Realism Benchmark (`src/core/env-benchmark.js`).
 *
 * Provides deterministic, reproducible validation across real Jakarta slices containing all
 * 8 required environmental surfaces (tropical grass, exposed soil, asphalt road, concrete
 * sidewalk, curbs + drainage, building foundations, trees, dry & wet pavement) under all 5
 * required lighting/weather regimes (midday, golden_hour, rainfall, post_rain, blue_hour)
 * and 2 camera scales (closeup cinematic 2-3 m, isometric gameplay 35-50 m).
 *
 * Activated via `?envBench=1` (optional `&envSlice=suropati_corner|senayan_golf_bank`,
 * `&envCond=midday|golden_hour|rainfall|post_rain|blue_hour`, `&envView=closeup|isometric`)
 * or programmatically via `window.__envBench`.
 */

import { SPATIAL_REGIONS } from './world-streamer.js';
import { overviewPose } from './city-overview.js';
import {sceneCost} from './scene-cost.js';
import {yardModule} from '../world/assets/yard-furnishings.js';
import { TERRAIN_MATERIALS, validateMaterialRegistry } from '../world/terrain-material-registry.js';

const STREET_FEATURES = Object.freeze([
      'tropical_grass', 'exposed_soil', 'asphalt_road', 'concrete_sidewalk',
      'curbs_and_drainage', 'building_foundations', 'trees', 'dry_and_wet_pavement',
    ]);

export const ENV_BENCH_SLICES = Object.freeze({
  bundaran_hi: Object.freeze({
    id: 'bundaran_hi', label: 'Bundaran HI / Thamrin',
    lat: -6.19498, lon: 106.823, elements: STREET_FEATURES,
  }),
  gambir_station: Object.freeze({
    id: 'gambir_station', label: 'Stasiun Gambir',
    lat: -6.1767, lon: 106.8305, elements: STREET_FEATURES,
  }),
  suropati_corner: Object.freeze({
    id: 'suropati_corner',
    label: 'Taman Suropati SE x Jl. Teuku Umar (Menteng)',
    lat: -6.19973,
    lon: 106.83321,
    elements: STREET_FEATURES,
  }),
  senayan_golf_bank: Object.freeze({
    id: 'senayan_golf_bank',
    label: 'Senayan Golf x Kali Grogol & Pond',
    lat: -6.22569,
    lon: 106.79743,
    elements: STREET_FEATURES,
  }),
});

export const ENV_BENCH_CONDITIONS = Object.freeze({
  midday: Object.freeze({
    id: 'midday',
    hour: 12.5,
    wxMode: 1,
    weatherMode: 'clear',
    rain: 0.0,
    wet: 0.0,
    overcast: 0.05,
  }),
  golden_hour: Object.freeze({
    id: 'golden_hour',
    hour: 16.5,
    wxMode: 1,
    weatherMode: 'clear',
    rain: 0.0,
    wet: 0.0,
    overcast: 0.10,
  }),
  rainfall: Object.freeze({
    id: 'rainfall',
    hour: 14.0,
    wxMode: 2,
    weatherMode: 'rain',
    rain: 0.85,
    wet: 0.92,
    overcast: 0.82,
  }),
  post_rain: Object.freeze({
    id: 'post_rain',
    hour: 15.85,
    wxMode: 1,
    weatherMode: 'clear',
    rain: 0.0,
    wet: 0.78,
    overcast: 0.20,
  }),
  blue_hour: Object.freeze({
    id: 'blue_hour',
    hour: 18.25,
    wxMode: 1,
    weatherMode: 'clear',
    rain: 0.0,
    wet: 0.36,
    overcast: 0.25,
  }),
});

export const ENV_BENCH_VIEWS = Object.freeze({
  closeup: Object.freeze({ id: 'closeup', zoom: 16.0, description: 'Close-up cinematic (~2-3 m scale)' }),
  isometric: Object.freeze({ id: 'isometric', zoom: 1.5, description: 'Isometric gameplay (~40 m scale)' }),
});

export function initEnvBenchmark(ctx) {
  const { AQ, CAM, CITY_SCHED, ENV, U, grassGeo, renderPass, renderer, timeEl, toXZ } = ctx;

  const setCondition = (condId) => {
    const cond = ENV_BENCH_CONDITIONS[condId];
    if (!cond) return null;
    ctx.weatherLutPass?.resetWetness?.(cond.wet);
    if (ENV) {
      ENV.realtime = false;
      ENV.hour = cond.hour;
      ENV.wxMode = cond.wxMode;
      ENV.rain = cond.rain;
      ENV.rainT = cond.rain;
      ENV.storm = 0;
      ENV.stormT = 0;
      if ('wet' in ENV) ENV.wet = cond.wet;
      if ('wetT' in ENV) ENV.wetT = cond.wet;
      if (timeEl) timeEl.value = cond.hour;
      CITY_SCHED?.update?.(cond.hour);
    }
    if (U) {
      if (U.uHour) U.uHour.value = cond.hour;
      if (U.uRainOn) U.uRainOn.value = cond.rain;
      if (U.uWet) U.uWet.value = cond.wet;
      if (U.uOvercast) U.uOvercast.value = cond.overcast;
    }
    return cond;
  };

  const setView = (sliceId = 'suropati_corner', viewId = 'closeup') => {
    if (CAM) {
      CAM.zoomTrack = null;
      if (CAM.vel) Object.assign(CAM.vel, {x:0,z:0,lz:0,yaw:0,proj:0});
    }
    if (viewId === 'citywide' && CAM && ctx.CFG) {
      const pose = overviewPose(ctx, ctx.CFG, (globalThis.innerWidth || 1) / Math.max(1, globalThis.innerHeight || 1));
      CAM.projLin = 0;
      Object.assign(CAM.cur, pose);
      Object.assign(CAM.goal, pose);
      return { slice: null, view: pose };
    }
    const region = SPATIAL_REGIONS.find(r => r.id === sliceId);
    const slice = region || ENV_BENCH_SLICES[sliceId] || ENV_BENCH_SLICES.suropati_corner;
    const view = ENV_BENCH_VIEWS[viewId] || ENV_BENCH_VIEWS.closeup;
    if (CAM && (region || typeof toXZ === 'function')) {
      if (ctx.citywide) {
        CAM.projLin = 0;
        for (const pose of [CAM.cur,CAM.goal]) Object.assign(pose,{yaw:Math.PI/4,proj:0});
      }
      const [wx, wz] = region ? [region.cx, region.cz] : toXZ(slice.lon, slice.lat);
      if (CAM.cur) { CAM.cur.x = wx; CAM.cur.z = wz; CAM.cur.zoom = view.zoom; }
      if (CAM.goal) { CAM.goal.x = wx; CAM.goal.z = wz; CAM.goal.zoom = view.zoom; }
    }
    return { slice, view };
  };

  const yards = new Map();
  for(const lot of ctx._zonedLots ?? []){
    const bed=lot.garden, key=bed && yardModule(bed);
    if(bed?.modules?.length){
      for(const item of bed.modules){
        if(!yards.has(item.kind))yards.set(item.kind,[]);
        yards.get(item.kind).push(item);
      }
      continue;
    }
    if(!key) continue;
    if(!yards.has(key)) yards.set(key,[]);
    yards.get(key).push(bed);
  }
  const setYard = (key,index=0) => {
    const bed=yards.get(key)?.[index];
    if(!bed || !CAM) return false;
    const dz=bed.depth?bed.depth/2-1.68:0;
    for(const cam of [CAM.cur,CAM.goal]) if(cam){
      cam.x=bed.cx+Math.sin(bed.yaw)*dz;
      cam.z=bed.cz+Math.cos(bed.yaw)*dz;
    }
    return true;
  };
  const snapshotMetrics = () => {
    const info = renderer?.info?.render || {};
    const pass = AQ?.passGpuMs;
    // The legacy "post" timer wraps the entire composer, including the scene.
    // Only report an effects subtotal with both bookend pass timers available.
    const effects = pass?.scene > 0 && pass?.grade > 0
      ? ['gtao','sscs','vol','taa','smaa','cloud','bloom','cel','bokeh','grade']
        .reduce((sum,key)=>sum+(pass[key] || 0),0) : null;
    return {
      hiFacade: ctx.hiFacade,
      hiTreesActive: ctx.hiTreesActive,
      sceneCosts: sceneCost(renderer, renderPass?.scene),
      residency: ctx.coldStore?.getStats?.() ?? null,
      geometryCount: renderer?.info?.memory?.geometries,
      textureCount: renderer?.info?.memory?.textures,
      heapMiB: performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null,
      drawCalls: renderPass?.lastCalls ?? info.calls ?? 0,
      triangles: renderPass?.lastTris ?? info.triangles ?? 0,
      cpuMs: +(AQ?.cpuMs || 0).toFixed(2),
      gpuMs: +(AQ?.gpuMs || 0).toFixed(2),
      gpuPassMs: {...pass},
      effectsGpuMs: effects === null ? null : +effects.toFixed(2),
      shadowGpuMs: AQ?.shadowGpuMs || null,
      quality: AQ?.lvl ?? null,
      skippedLots: ctx.lotVisibility?.skipped ?? 0,
      photoHardscape: !!ctx.state?.hardPhoto,
      lotProxyCount: ctx.lotLOD?.count ?? 0,
      lotProxyActive: !!ctx.lotLOD?.active,
      lotTileProxyActive: !!ctx.lotTileProxy?.active,
      lotTileProxyTiles: ctx.lotTileProxy?.tileCount ?? 0,
      lotTileProxyMeshes: ctx.lotTileProxy?.meshCount ?? 0,
      lotTileProxyTris: ctx.lotTileProxy?.totalTriangles ?? 0,
      splitMeshes: ctx._zoningStats?.splitMeshes ?? 0,
      yardCounts:Object.fromEntries([...yards].map(([k,a])=>[k,a.length])),
      chickens:ctx.animalLedger?.chickenCount ?? 0,
      geese:ctx.animalLedger?.gooseCount ?? 0,
      nearTufts:ctx._volumetricTerrainStats?.nearTufts ?? 0,
      grassInstances: grassGeo?.instanceCount ?? 0,
      hardscapePbrActive: (U?.uHardOn?.value ?? 0) > 0.5,
      groundPbrActive: (U?.uGndOn?.value ?? 0) > 0.5,
      materialRegistryCount: Object.keys(TERRAIN_MATERIALS).length,
      registryValid: validateMaterialRegistry().ok,
      hour: +(U?.uHour?.value ?? ENV?.hour ?? 0).toFixed(2),
      wet: +(U?.uWet?.value ?? 0).toFixed(2),
      rain: +(U?.uRainOn?.value ?? 0).toFixed(2),
    };
  };

  const measureFrames = (nFrames = 30) => new Promise((resolve) => {
    const count = Math.max(1, Math.min(600, Math.floor(Number(nFrames) || 30)));
    const dts = [], calls = [], triangles = [], stream = [];
    let peakHeapMiB = null, overruns = 0;
    let last, lastPresented, fresh = 0;
    const p95 = values => values.sort((a,b) => a-b)[Math.ceil(values.length * .95)-1];
    const step = (now) => {
      if (last !== undefined) {
        dts.push(now - last);
        if (ctx.state?.presentedFrame !== lastPresented) fresh++;
        const used = performance.memory?.usedJSHeapSize;
        if (used) peakHeapMiB = Math.max(peakHeapMiB || 0, Math.round(used / 1048576));
        if (ctx.citywide && Number.isFinite(ctx.state?.streamSpentMs)) {
          stream.push(ctx.state.streamSpentMs);
          if (ctx.state.streamSpentMs > ctx.state.streamCapMs) overruns++;
        }
        calls.push(renderPass?.lastCalls ?? renderer?.info?.render?.calls ?? 0);
        triangles.push(renderPass?.lastTris ?? renderer?.info?.render?.triangles ?? 0);
      }
      lastPresented = ctx.state?.presentedFrame;
      last = now;
      if (dts.length < count) return requestAnimationFrame(step);
      const avg = dts.reduce((a,b) => a+b, 0) / count;
      resolve({
        ...snapshotMetrics(),
        peakHeapMiB, streamP95Ms: stream.length ? +p95(stream).toFixed(2) : null, overruns,
        presentedFps: lastPresented == null ? null : +(fresh * 1000 / (avg * count)).toFixed(1),
        frames: count, avgMs: +avg.toFixed(2), p95Ms: +p95(dts).toFixed(2),
        fps: +(1000 / Math.max(0.1, avg)).toFixed(1),
        p95DrawCalls: p95(calls), p95Triangles: p95(triangles),
      });
    };
    requestAnimationFrame(step);
  });

  const api = {
    slices: ENV_BENCH_SLICES,
    conditions: ENV_BENCH_CONDITIONS,
    views: ENV_BENCH_VIEWS,
    setCondition,
    setView,
    setYard,
    snapshotMetrics,
    measureFrames,
  };

  if (typeof window !== 'undefined') {
    window.__envBench = api;
  }

  // Honor URL parameters `?envBench=1&envSlice=...&envCond=...&envView=...` immediately on load
  if (typeof location !== 'undefined') {
    const qs = new URLSearchParams(location.search);
    let sliceId = qs.get('envSlice');
    const condId = qs.get('envCond');
    let viewId = qs.get('envView');
    const yardId=qs.get('envYard');
    if (sliceId || viewId || yardId) setView(sliceId || 'suropati_corner', viewId || 'closeup');
    const found=yardId && setYard(yardId,Number(qs.get('envIndex') || 0));
    const shopId=qs.get('envShop');
    if(shopId && CAM){
      const lot=ctx._zonedLots?.filter(l=>l.assetId===shopId)[Number(qs.get('envIndex')||0)];
      if(lot)for(const cam of [CAM.cur,CAM.goal])if(cam){
        cam.x=lot.cx+Math.sin(lot.yaw)*2;
        cam.z=lot.cz+Math.cos(lot.yaw)*2;
        cam.yaw=lot.yaw+.19;
        cam.zoom=lot.residentialFloors?21:34;
      }
    }
    if (condId) setCondition(condId);
    if (qs.get('envBench') === '1' && typeof document !== 'undefined') {
      const badge = document.createElement('div');
      badge.id = 'jaksim-env-bench-badge';
      badge.style.cssText = 'position:fixed;top:64px;right:12px;z-index:9999;pointer-events:none;background:rgba(12,15,20,0.88);color:#d7e6f5;font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;padding:6px 10px;border:1px solid rgba(126,231,135,0.35);border-radius:6px;white-space:pre;';
      badge.style.cssText += 'cursor:pointer;pointer-events:auto;max-width:calc(100vw - 48px);white-space:pre-wrap;top:8px;';
      const details=document.createElement('div');
      const summary=document.createElement('button');
      summary.style.cssText='font:inherit;color:inherit;background:none;border:none;padding:0;cursor:pointer;';
      summary.textContent='ENV BENCH · waiting for city';
      summary.onclick=()=>{details.hidden=!details.hidden;};
      badge.append(summary,details);
      document.body.appendChild(badge);
      // Frame loop starts before stage 1 attaches the animal ledger and warms shaders.
      const started=performance.now();
      const controls=document.createElement('div');
      controls.style.cssText='display:flex;gap:5px;flex-wrap:wrap;margin-top:6px';
      const sampleWhenReady=async()=>{
        if(ctx.state?.stage1Active || !ctx.state?.presentationReady || !ctx.animalLedger){
          if(performance.now()-started<180000) return setTimeout(sampleWhenReady,250);
          summary.textContent='ENV BENCH · city not ready';
          return;
        }
        // The opening camera can override the URL pose during hydration.
        if (!api.last && sliceId && !yardId && !shopId) setView(sliceId,viewId || 'closeup');
        controls.remove();
        if (condId) setCondition(condId);
        summary.textContent='ENV BENCH · warming up';
        await measureFrames(30);
        const m = await measureFrames(Math.min(600,Math.max(24,Number(qs.get('envFrames'))||90)));
        api.last=m;
        const top=m.sceneCosts.slice(0,6).map(r=>r.key+' '+r.entries);
        const heavy=[...m.sceneCosts].sort((a,b)=>b.triangles-a.triangles).slice(0,5).map(r=>r.key+' '+Math.round(r.triangles/1000)+'k');
        const cache = m.residency;
        const regions = ctx.worldStreamer?.getStats?.()?.byState;
        const hiWins = m.sceneCosts.reduce((sum,r)=>sum+(r.hiWindows || 0),0);
        const crowns = m.sceneCosts.find(row => row.originalCrownTriangles);
        const cost = pattern => Math.round(m.sceneCosts.reduce((n,r)=>n+(pattern.test(r.key)?r.triangles:0),0)/1000);
        summary.textContent=`ENV · ${m.presentedFps ?? m.fps} FPS · Ayam ${m.chickens} · Angsa ${m.geese} ▾`;
        details.hidden=!!yardId;
        details.textContent = `ENV BENCH [${condId || 'live'} | ${viewId || 'custom'}]\n`
          + `Presented ${m.presentedFps ?? "n/a"} FPS | rAF ${m.fps} (${m.avgMs}ms avg / ${m.p95Ms}ms p95)\n`
          + `Draws ${m.drawCalls} | Tris ${(m.triangles / 1e3).toFixed(0)}k | GrassInst ${m.grassInstances}\n`
          + `p95 draws ${m.p95DrawCalls} | tris ${(m.p95Triangles/1e6).toFixed(2)}M | split meshes ${m.splitMeshes} | AQ ${m.quality ?? 'n/a'}\n`
          + `CPU ${m.cpuMs || 'n/a'} | FX ${m.effectsGpuMs ?? 'n/a'} | GPU ${m.gpuMs || 'n/a'} ms | ${Object.entries(m.gpuPassMs).filter(([,ms])=>ms>0).map(([key,ms])=>key+' '+ms).join(' ')}\n`
          + (m.streamP95Ms == null ? '' : `Detail p95 ${m.streamP95Ms} ms | over budget ${m.overruns}/${m.frames}\n`)
          + `Hardscape ${m.photoHardscape?'photo':'procedural'} | culled batches ${m.skippedLots} | lot proxies ${m.lotProxyActive?m.lotProxyCount:0}/${m.lotProxyCount} | tileProxy ${m.lotTileProxyActive?'ON':'OFF'} (${m.lotTileProxyTiles}t/${m.lotTileProxyMeshes}m)\n`
          + `Geometry (k): veh ${cost(/^veh$/)} | trees ${cost(/^tree3[WL]/)} | solids ${cost(/^archSolidMerged/)} | lot walls ${cost(/^zlot_(proxy_)?wall/)}\n`
          + (m.hiFacade ? `HI windows (submitted): ${hiWins} | ${62*hiWins} → ${34*hiWins} tris\n` : '')
          + (m.hiTreesActive === undefined ? '' : !m.hiTreesActive ? 'HI crowns fallback\n'
            : crowns ? `HI crowns (visible batches): ${crowns.originalCrownTriangles} → ${crowns.triangles} tris\n`
            : 'HI crowns loaded, no far batch drawn\n')
          + `Roads (k): roadSkirt ${cost(/^roadSkirt$/)} | gnd2 ${cost(/^gnd2$/)} | zoom ${CAM.cur.zoom.toFixed(3)} | regions ${regions?.resident || 0} | presented ${window.__bootProfile?.presentedMs}ms\n`
          + `Entries: ${top.join(' · ')}\nTris: ${heavy.join(' · ')}\n`
          + `GPU resources: ${m.geometryCount} geometries · ${m.textureCount} textures | JS heap ${m.heapMiB??'n/a'} MiB | sampled peak ${m.peakHeapMiB??'n/a'} MiB\n`
          + (cache ? `Static cache MiB: CPU ${cache.cpuMB} | compressed ${cache.blobMB} | GPU ${cache.gpuMB} | disk ${cache.opfsMB} | waiting ${cache.waiting} | failed ${cache.failed}\n` : '')
          + `Wet ${m.wet} | Near tufts ${m.nearTufts} | Ayam ${m.chickens} | Angsa ${m.geese}\n`
          + `Yards ${Object.entries(m.yardCounts).map(([k,n])=>k+' '+n).join(' · ')}\n`
          + (yardId ? `Target ${yardId} ${found?'located':'unavailable'}\n` : '')
          + `HardPBR:${m.hardscapePbrActive ? 'ON' : 'OFF'} Reg:${m.materialRegistryCount} (${m.registryValid ? 'OK' : 'ERR'})`;
        details.appendChild(controls);
      };
      for(const [label,slice,view] of [
        ['Citywide','citywide','citywide'], ['Suropati','suropati_corner','closeup'],
        ['Bundaran HI','bundaran_hi','isometric'], ['Gambir','gambir_station','isometric'],
        ['Grogol','west_grogol_roxy','isometric'], ['Senayan','south_senayan_gbk','isometric'],
        ['SCBD','south_semanggi_scbd','isometric'], ['Blok M','south_blokm_jaksel','isometric'],
        ['Repeat',null,null]
      ]) {
        const button=document.createElement('button');
        button.textContent=label;
        button.style.cssText='font:inherit;color:inherit;cursor:pointer;border:1px solid #ffffff55;background:#ffffff12;padding:3px 7px;border-radius:4px';
        button.onclick=()=>{
          if(slice){sliceId=slice;viewId=view;setView(slice,view);}
          sampleWhenReady();
        };
        controls.appendChild(button);
      }
      setTimeout(sampleWhenReady,900);
    }
  }

  return api;
}

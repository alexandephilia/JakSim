import {planYard,YARD_MODULES} from '../assets/yard-furnishings.js';
import {BLOCK_ASSETS} from './urban-block.js';
/**
 * Instanced Architectural Lot Renderer & Simulation Portal Bridge.
 *
 * Mounts all road-intelligence-aligned lots (`ctx._zonedLots`) using shared
 * master geometries from `house-ruko-catalog.js`, spatially chunked into frustum-cullable
 * 1600 m cells via `THREE.InstancedMesh`.
 *
 * Reuses existing patched materials (`ctx.archMats.conc`, `ctx.archMats.win`, `ctx.tileM`,
 * `ctx.roofLM`) -> ZERO new shader patch() keys, 100% damageView.coverage() GREEN, and
 * registers every lot's front gate into `ctx.worldSimRegistry` for live NPC/agent activity.
 */

import * as THREE from 'three';
import { buildLotAssetCatalog, buildYardKit, buildYardEnclosure, buildPartyWall, buildGardenLanding } from '../assets/house-ruko-catalog.js';
import { ensureWorldSimRegistry } from '../arch/world-sim-registry.js';
import { parkVehicle } from '../../sim/parked-cars.js';

import { createLotVisibility } from './lot-visibility.js';
import { createLotLOD } from './lot-lod.js';
import { createLotTileProxy } from './lot-tile-proxy.js';
import { lotBatches } from './lot-batches.js';
import { attachCpuDropOnUpload } from '../tile-stream-manager.js';

const CELL_M = 1600;

function detHash(a, b) {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Mount all zoned lots into `ctx.scene` via chunked `InstancedMesh` batches.
 */
export function mountZonedLotAssets(ctx) {
  const lots = ctx._zonedLots;
  if (!Array.isArray(lots) || lots.length === 0) return { drawCalls: 0, instances: 0, cells: 0 };

  const matConc = ctx.archMats?.conc;
  const matWin = ctx.archMats?.win;
  const matBrand = ctx.archMats?.brand || null;
  const brandCols = ctx.archMats?.brandCols || 16;
  const brandRows = ctx.archMats?.brandRows || 16;
  const matTile = ctx.tileM;
  const matRoof = ctx.roofLM;
  if (!matConc || !matWin || !matTile || !matRoof) {
    console.warn('[zoned-lots] Missing shared arch/landmark materials; skipping mount.');
    return { drawCalls: 0, instances: 0, cells: 0 };
  }

  const t0 = performance.now();
  const catalog = buildLotAssetCatalog(lots);
  catalog.set('landing',buildGardenLanding());
  for(const lot of lots)if(lot.partyWall){
    const n=lot.partyWall.storeys,key=`party:${n}`;
    if(!catalog.has(key))catalog.set(key,buildPartyWall(BLOCK_ASSETS[lot.assetId].plan.levels.slice(0,n)));
  }
  const enclosureKey=yard=>`enclosure:${yard.depth}:${yard.border??0}`;
  for(const {garden} of lots)if(garden && !catalog.has(enclosureKey(garden)))
    catalog.set(enclosureKey(garden),buildYardEnclosure(garden.depth,garden.border));
  for(const kind of YARD_MODULES) catalog.set(kind,buildYardKit(kind));
  const keyFor = lot => lot.rearDepth ? `${lot.assetId}:${lot.rearDepth}` :
    lot.brandSlot>=0 && catalog.has(`${lot.assetId}@${lot.brandSlot}`)?`${lot.assetId}@${lot.brandSlot}`:lot.assetId;
  const scope = ctx.resources?.createScope?.('zoned-lot-assets');
  const lod = new URLSearchParams(globalThis.location?.search).get('lotLOD') === '0' ? null : createLotLOD(scope);
  const simReg = ensureWorldSimRegistry(ctx);

  // Track master geometries for disposal on teardown
  for (const entry of catalog.values()) {
    if (entry.wallGeo) scope?.trackGeometry?.(entry.wallGeo);
    if (entry.tileRoofGeo) scope?.trackGeometry?.(entry.tileRoofGeo);
    if (entry.slateRoofGeo) scope?.trackGeometry?.(entry.slateRoofGeo);
    if (entry.glassGeo) scope?.trackGeometry?.(entry.glassGeo);
  }

  // Group lots by spatial cell + assetId for tight frustum culling and minimal draw calls
  const buckets = new Map();
  const brandSignCells = new Map();
  const seenCells = new Set();
  const maxParkedFromLots = ctx.CFG?.mobileLite ? 5000 : 26000;
  let mountedRealParkedVehicles = 0;

  // Reserve capacity for public plazas before spending the vehicle budget on smaller lots.
  let vacantPlazaBays = 0;
  const isCommercialActivityLot = (lot) => lot.brandSlot >= 0
    || lot.zone === 'C-ruko'
    || lot.zone === 'C-mid'
    || lot.zone === 'Civic'
    || lot.assetId === 'rumah_warung_2lt'
    || lot.assetId === 'warung_warkop_1lt'
    || lot.assetId === 'kost_betawi_3lt';

  const registerLotRealBays = (lot, occProb) => {
    const parked = ctx.WORLD_ANCHORS?.parkedVehicles;
    if (!parked) return;
    const catEntry = catalog.get(keyFor(lot));
    const bays = catEntry?.parkingBays;
    if (!Array.isArray(bays) || bays.length === 0) return;
    const cosY = Math.cos(lot.yaw), sinY = Math.sin(lot.yaw);
    let cars = 0;
    for (let bi = 0; bi < bays.length; bi++) {
      const bay = bays[bi];
      const hOcc = detHash(lot.cx * 0.43 + bi * 1.73, lot.cz * 0.29 - bi * 0.91);
      const occupied = mountedRealParkedVehicles < maxParkedFromLots &&
        (hOcc <= occProb || (catEntry.plaza && bay.kind === 'car' && cars < 2));
      if (!occupied && !catEntry.plaza && !catEntry.spec?.retail) continue;
      const wx = lot.cx + bay.x * cosY + bay.z * sinY;
      const wz = lot.cz - bay.x * sinY + bay.z * cosY;
      const ry = lot.yaw + bay.yawOff;
      const before = parked.length;
      parkVehicle(ctx, wx, wz, ry, bay.y, bay.kind, null, { occupied, owner: lot.id, bayId: `${lot.id}:bay:${bi}` });
      // parkVehicle also returns true for blocked or duplicate locations.
      if (parked.length === before) continue;
      if (!occupied) { vacantPlazaBays++; continue; }
      mountedRealParkedVehicles++;
      if (bay.kind === 'car') cars++;
    }
  };

  for (let i = 0; i < lots.length; i++) {
    const lot = lots[i];
    const gx = Math.floor(lot.cx / CELL_M);
    const gz = Math.floor(lot.cz / CELL_M);
    const cellKey = `${gx},${gz}`;
    seenCells.add(cellKey);
    const bKey = `${cellKey}|${keyFor(lot)}`;
    let arr = buckets.get(bKey);
    if (!arr) { arr = []; buckets.set(bKey, arr); }
    arr.push(lot);
    if(lot.partyWall){
      const assetId=`party:${lot.partyWall.storeys}`,key=`${cellKey}|${assetId}`;
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push({...lot.partyWall,assetId,zone:'attachment'});
    }
    const yard=lot.garden;
    if (yard) {
      const assetId=enclosureKey(yard);
      const key=`${cellKey}|${assetId}`;
      if (!buckets.has(key)) buckets.set(key,[]);
      buckets.get(key).push({id:`${yard.id}:wall`,assetId,zone:'yard',yaw:yard.yaw,
        cx:yard.cx,cz:yard.cz,widthScale:yard.width/10,wallTint:lot.wallTint});
      if(yard.landings){
        const landingKey=`${cellKey}|landing`;
        if(!buckets.has(landingKey))buckets.set(landingKey,[]);
        for(const item of yard.landings)buckets.get(landingKey).push({...item,assetId:'landing',zone:'yard',widthScale:item.width});
      }
    }
    if (yard && (yard.modules || yard.kind!=='orchard')) for(const item of yard.modules??planYard(yard,1)) {
      const key=`${cellKey}|${item.kind}`;
      if (!buckets.has(key)) buckets.set(key,[]);
      buckets.get(key).push({id:item.id,assetId:item.kind,zone:'yard',yaw:item.yaw,cx:item.cx,cz:item.cz,
        roofTint:lot.roofTint,metalTint:lot.metalTint,baseY:ctx.terrain?.getBaseY?.(item.cx,item.cz)??0});
    }

    if (matBrand && lot.brandSlot >= 0) {
      const catSigns = catalog.get(keyFor(lot))?.signs;
      if (Array.isArray(catSigns) && catSigns.length > 0) {
        let sArr = brandSignCells.get(cellKey);
        if (!sArr) { sArr = []; brandSignCells.set(cellKey, sArr); }
        for (let si = 0; si < catSigns.length; si++) {
          sArr.push({ lot, sg: catSigns[si] });
        }
      }
    }

    const asset = catalog.get(keyFor(lot));
    if ((asset?.plaza || asset?.spec?.retail || lot.assetId === 'parkir_terbuka_cbd') && !lot.blockId) {
      // Only an explicit storefront threshold authorizes opening the pedestrian mask.
      if (asset.thresholdZ != null) lot.thresholdZ = asset.thresholdZ;
      registerLotRealBays(lot, 0.82);
    }

    // Emit front-gate simulation portal flush with sidewalk, or walkable plaza surface for pocket parks
    if (simReg) {
      if (lot.zone === 'Park' && lot._bb) {
        simReg.emitWalkSurface({
          id: `zlot_park_${lot.id}`,
          owner: lot.id,
          kind: 'plaza',
          x0: lot._bb[0],
          z0: lot._bb[1],
          x1: lot._bb[2],
          z1: lot._bb[3],
          y: 0.14,
        });
      } else if (lot.zone !== 'Park') {
        const isComm = lot.zone === 'C-ruko' || lot.zone === 'C-mid';
        const isApt = lot.zone === 'R-apt';
        const isCivic = lot.zone === 'Civic';
        const isSchool = lot.assetId === 'sekolah_jakarta_2lt';
        const isMosque = lot.assetId === 'masjid_jami_jakarta' || lot.assetId === 'musholla_kampung';
        const isHealth = lot.assetId === 'klinik_puskesmas_2lt';
        const isHotel = lot.assetId === 'hotel_butik_4lt';
        const isOffice = lot.assetId === 'office_midrise_5lt' || lot.assetId === 'bank_kcp_3lt' || lot.assetId === 'kantor_kelurahan_2lt';
        const isWarung = lot.assetId === 'rumah_warung_2lt' || lot.assetId === 'warung_warkop_1lt' || lot.assetId === 'warteg_bahari_2lt' || lot.assetId === 'rm_padang_2lt';
        const roadTag = lot.roadName ? ` ${lot.roadName}` : '';
        const baseName = lot.brandName || (isSchool ? 'Sekolah' : isMosque ? 'Masjid' : isHealth ? 'Puskesmas' : isHotel ? 'Hotel' : isCivic ? 'Fasilitas Umum' : isOffice ? 'Kantor' : isApt ? 'Apartemen' : isComm ? 'Ruko' : 'Rumah');
        const portalKind = isSchool ? 'school' : isMosque ? 'mosque' : isHealth ? 'clinic' : isHotel ? 'hotel' : isOffice ? 'office' : isCivic ? 'civic' : (isComm || isWarung) ? 'retail' : 'door';
        const shared=lot.residentialFloors>0;
        const offset = shared ? .4 : asset?.entryX ?? 0;
        const dx = offset * Math.cos(lot.yaw), dz = -offset * Math.sin(lot.yaw);
        simReg.emitPortal({
          id: `zlot_portal_${lot.id}`,
          owner: lot.id,
          name: `${baseName}${roadTag}`,
          kind: portalKind,
          x: lot.doorX + dx,
          z: lot.doorZ + dz,
          outX: lot.outX + dx,
          outZ: lot.outZ + dz,
          widthM: shared ? .8 : asset?.plaza || lot.blockId || lot.thresholdZ != null ? 1.6 : offset ? 0.88 : (isComm || isApt || isCivic) ? 2.6 : 1.5,
        });
        if(shared)simReg.emitPortal({
          id:`zlot_residence_${lot.id}`,owner:lot.id,kind:'door',name:`Apartemen${roadTag}`,
          x:lot.doorX-dx,z:lot.doorZ-dz,outX:lot.outX-dx,outZ:lot.outZ-dz,widthM:.8,
        });
      }
    }
  }
  for (let i = 0; i < lots.length && mountedRealParkedVehicles < maxParkedFromLots; i++) {
    const lot = lots[i];
    const asset=catalog.get(lot.assetId);
    if (isCommercialActivityLot(lot) && !asset?.plaza && !asset?.spec?.retail && lot.assetId !== 'parkir_terbuka_cbd') registerLotRealBays(lot, 0.82);
  }
  for (let i = 0; i < lots.length && mountedRealParkedVehicles < maxParkedFromLots; i++) {
    const lot = lots[i];
    if (!isCommercialActivityLot(lot)) registerLotRealBays(lot, 0.28);
  }

  const group = new THREE.Group();
  group.name = 'zoned-lot-assets';
  group.matrixAutoUpdate = false;
  group.updateMatrix();

  const castShadow = !ctx.CFG?.mobileLite;
  const dummyMat = new THREE.Matrix4();
  const dummyPos = new THREE.Vector3();
  const dummyQuat = new THREE.Quaternion();
  const dummyScale = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const tmpCol = new THREE.Color();

  let drawCalls = 0;
  let mountedInstances = 0;
  let mountedEnclosures = 0;
  const meshes = [];
  const coarse = new URLSearchParams(globalThis.location?.search).get('lotBatch') === 'coarse';
  let splitMeshes = 0;

  for (const [bKey, list] of buckets) {
    const sep = bKey.indexOf('|');
    const assetId = bKey.slice(sep + 1);
    const asset = catalog.get(assetId);
    if (!asset || list.length === 0) continue;

    const count = list.length;
    if (list[0].zone!=='yard' && list[0].zone!=='attachment') mountedInstances += count;
    if (assetId.startsWith('enclosure:')) mountedEnclosures+=count;

    // Precompute rigid-body + gentle positive vertical scale matrices once per bucket
    const mats = new Float32Array(count * 16);
    for (let i = 0; i < count; i++) {
      const lot = list[i];
      // Positive Y jitter only (0.97..1.05); lock branded lots to 1.0 so official signboards sit flush on canopy fascias!
      const hScale = (lot.blockId || lot.zone==='yard' || lot.zone === 'Park' || lot.brandSlot >= 0) ? 1.0 : (0.97 + detHash(lot.cx * 0.31, lot.cz * 0.19) * 0.08);
      dummyPos.set(lot.cx, lot.baseY??0, lot.cz);
      dummyQuat.setFromAxisAngle(yAxis, lot.yaw);
      if(lot.zone==='attachment')dummyScale.set(1,1,lot.depth);
      else dummyScale.set(lot.widthScale??1, hScale, 1);
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      dummyMat.toArray(mats, i * 16);
    }

    let slots, owners;
    const spawnLayer = (geo, mat, layerTag, tintMode) => {
      if (!geo) return;
      const parts = coarse ? [list] : lotBatches(list, geo, 0, layerTag === 'wall');
      for (const part of parts) {
        const count = part.length;
        const im = new THREE.InstancedMesh(geo, mat, count);
        im.name = `zlot_${assetId}_${layerTag}`;
        if (part === list) im.instanceMatrix.array.set(mats);
        else {
          slots ??= new Map(list.map((lot, i) => [lot, i]));
          splitMeshes++;
          for (let i = 0; i < count; i++) {
            const offset = slots.get(part[i]) * 16;
            im.instanceMatrix.array.set(mats.subarray(offset, offset + 16), i * 16);
          }
        }
        im.instanceMatrix.needsUpdate = true;

        if (tintMode === 'wall') {
          for (let i = 0; i < count; i++) {
            tmpCol.setHex(part[i].wallTint || 0xffffff);
            im.setColorAt(i, tmpCol);
          }
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
        } else if (tintMode === 'tile' || tintMode === 'slate') {
          // Instance colours multiply the shared material in linear space.
          // Cancel its base colour only for simulated, unbranded finishes.
          for (let i = 0; i < count; i++) {
            const tint = tintMode === 'tile' ? part[i].roofTint : part[i].metalTint;
            tmpCol.setHex(tint ?? 0xffffff);
            if (tint != null && tint !== 0xffffff && mat.color) {
              tmpCol.r /= mat.color.r;
              tmpCol.g /= mat.color.g;
              tmpCol.b /= mat.color.b;
            }
            im.setColorAt(i, tmpCol);
          }
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
        }

        im.castShadow = castShadow && layerTag !== 'glass';
        im.receiveShadow = true;
        im.frustumCulled = true;
        im.computeBoundingSphere();
        im.matrixAutoUpdate = false;
        im.updateMatrix();
        im.userData.kind = 'zoned-lot';
        im.userData.unit = `zlot_${layerTag}`;
        im.userData.assetId = part[0].assetId;
        im.userData.instanceOwners = part === list ? (owners ??= list.map(item => item.id)) : part.map(item => item.id);
        im.userData.noCold = true;
        group.add(im);
        if (layerTag === 'wall') lod?.register(im);
        meshes.push(im);
        drawCalls++;
      }
    };

    spawnLayer(asset.wallGeo, matConc, 'wall', 'wall');
    spawnLayer(asset.tileRoofGeo, matTile, 'tile', 'tile');
    spawnLayer(asset.slateRoofGeo, matRoof, 'slate', 'slate');
    spawnLayer(asset.glassGeo, matWin, 'glass', 'none');
  }

  // Mount official Jakarta brand signboards (recessed inside 3D framed facade lightboxes AND BOTH sides of roadside pylons/totems!)
  // via shared `jktBrandSign` InstancedMesh (1 draw call per 1600 m cell, 0 new textures, 0 new shader keys!)
  let mountedBrandSigns = 0;
  if (matBrand && brandSignCells.size > 0) {
    const baseSignGeo = new THREE.PlaneGeometry(1, 1);
    scope?.trackGeometry?.(baseSignGeo);
    for (const [cellKey, entries] of brandSignCells) {
      const n = entries.length;
      if (n === 0) continue;
      const g = baseSignGeo.clone();
      scope?.trackGeometry?.(g);
      const cellArr = new Float32Array(n * 2);
      const fidArr = new Float32Array(n);
      const im = new THREE.InstancedMesh(g, matBrand, n);
      im.name = `zlot_brand_signs_${cellKey}`;
      for (let i = 0; i < n; i++) {
        const { lot, sg } = entries[i];
        const c = Math.cos(lot.yaw), s = Math.sin(lot.yaw);
        dummyPos.set(lot.cx + sg.x * c + sg.z * s, sg.y, lot.cz - sg.x * s + sg.z * c);
        dummyQuat.setFromAxisAngle(yAxis, lot.yaw + (sg.yawOff || 0));
        dummyScale.set(sg.w, sg.h, 1);
        dummyMat.compose(dummyPos, dummyQuat, dummyScale);
        im.setMatrixAt(i, dummyMat);
        cellArr[i * 2] = lot.brandSlot % brandCols;
        cellArr[i * 2 + 1] = (brandRows - 1) - Math.floor(lot.brandSlot / brandCols);
        fidArr[i] = -1;
      }
      g.setAttribute('aBrandCell', new THREE.InstancedBufferAttribute(cellArr, 2));
      g.setAttribute('aBrandFid', new THREE.InstancedBufferAttribute(fidArr, 1));
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = false;
      im.receiveShadow = true;
      im.frustumCulled = true;
      im.computeBoundingSphere();
      attachCpuDropOnUpload(g, false);
      im.matrixAutoUpdate = false;
      im.updateMatrix();
      im.userData.kind = 'zoned-lot';
      im.userData.unit = 'zlot_brand_sign';
      im.userData.noCold = true;
      group.add(im);
      meshes.push(im);
      drawCalls++;
      mountedBrandSigns += n;
    }
  }

  ctx.scene.add(group);
  ctx.lotLOD = lod;
  ctx.lotTileProxy = new URLSearchParams(globalThis.location?.search).get('lotProxy') === '0'
    ? null
    : createLotTileProxy({
        lots,
        matConc,
        matWin,
        matTile,
        matRoof,
        castShadow,
        scope,
        detailGroup: group,
        scene: ctx.scene,
      });
  ctx._zonedLotProxyGroup = ctx.lotTileProxy?.group || null;
  ctx.lotVisibility = new URLSearchParams(globalThis.location?.search).get('lotCull') === '0'
    ? null : createLotVisibility(meshes);
  ctx._zonedLotGroup = group;
  ctx._zonedLotMeshes = meshes;
  ctx.state._rescanShadows = true;
  ctx.state._staticVisDirty = true;

  const ms = Math.round(performance.now() - t0);
  const summary = {
    ...(ctx._zoningStats || {}),
    mountedInstances,
    mountedEnclosures,
    mountedBrandSigns,
    mountedRealParkedVehicles,
    vacantPlazaBays,
    drawCalls,
    splitMeshes,
    proxyTiles: ctx.lotTileProxy?.tileCount ?? 0,
    proxyMeshes: ctx.lotTileProxy?.meshCount ?? 0,
    proxyTriangles: ctx.lotTileProxy?.totalTriangles ?? 0,
    cells: seenCells.size,
    mountMs: ms,
  };
  ctx._zoningStats = summary;
  if (typeof window !== 'undefined') {
    window.__zoningStats = (assetId) => {
      if (!assetId) return { ...ctx._zoningStats };
      return lots.filter(l => l.assetId === assetId || l.blockId === assetId).map(
        ({ id, assetId, cx, cz, yaw, lotW, lotD, rearDepth, roadName, brandName, blockId, leftId, rightId, garden, roofTint, metalTint,typology,fixture,outdoor,residentialFloors,roadClass }) =>
          ({ id, assetId, cx, cz, yaw, lotW, lotD, rearDepth, roadName, brandName, blockId, leftId, rightId, garden, roofTint, metalTint,typology,fixture,outdoor,residentialFloors,roadClass,plan:BLOCK_ASSETS[assetId]?.plan }));
    };
  }
  return summary;
}

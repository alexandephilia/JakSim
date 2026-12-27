/**
 * Real-Time Disaster-Specific Citizen Reactivity Brain (`src/sim/pedestrian/cognition/disaster-brain.js`).
 *
 * Drives genuinely differentiated human physical responses from JakSim's universal physical
 * `hazard-field.js` channels (`mmi/groundPga`, `overpressure`, `thermalFlux`, `fireHeat`,
 * `waterDepth`, `toxicLevel`, `collapseRisk`, `sourceX/Z`) + looming sky threats (meteor
 * approach, Alien Tripod), utilizing ALL 10 baked BAT disaster clips:
 *   - Earthquake      : `quake_brace` -> `duck_cover` / `stumble` -> evacuate to OPEN PARK (Monas)
 *   - Nuclear Flash   : `flash_blind` (0..2s) -> blast `fall_prone`/`casualty`/`stumble` -> INDOOR BUNKER
 *   - Meteor Bolide   : pre-impact `sky_awe` -> blast `airborne_flail`/`stumble` -> `injured_limp` flee
 *   - Alien Tripod    : brief `sky_awe` freeze -> scatter PERPENDICULAR to beam -> INDOOR SHELTER
 *   - Flood / Fire    : flood wading (`0.45..0.95 m/s`) / upwind smoke sprint
 *
 * Pure ES Module — Zero Three.js, deterministic, zero hot-loop heap allocations.
 */
import { HEALTH_CASUALTY, HEALTH_INCAPACITATED } from '../../citizen-ledger.js';
import { blastReflex, injuredExit } from './blast-reflex.js';
import { clamp } from '../../unified-agent-kernel.js';

function _detectSkyThreat(ctx, hx, hz) {
  // 1) Live JakSim disaster engine (`ctx.disaster` from `src/disaster/simulation.js`)
  const d = ctx?.disaster;
  if (d) {
    const tripods = d.alien?.tripods || d.alien?.units;
    if (tripods?.length) {
      for (let i = 0; i < tripods.length; i++) {
        const tp = tripods[i];
        const st = tp?.rig?.state;
        if (!tp || tp.dead || tp.done || st?.dead || st?.done) continue;
        const phase = st?.phase || tp.phase || '';
        const tx = Number.isFinite(st?.pelvis?.x) ? st.pelvis.x
          : (Number.isFinite(st?.emergeSite?.x) ? st.emergeSite.x
          : (Number.isFinite(tp.x) ? tp.x : (tp.pos?.x ?? NaN)));
        const tz = Number.isFinite(st?.pelvis?.z) ? st.pelvis.z
          : (Number.isFinite(st?.emergeSite?.z) ? st.emergeSite.z
          : (Number.isFinite(tp.z) ? tp.z : (tp.pos?.z ?? NaN)));
        if (Number.isFinite(tx) && Number.isFinite(tz)) {
          const dist = Math.hypot(tx - hx, tz - hz);
          if (dist < 2200) {
            const isEmerge = phase === 'ATMOSPHERIC_ANOMALY' || phase === 'LIGHTNING' || phase === 'EMERGENCE' || phase === 'AWAKENING';
            return { kind: isEmerge ? 'tripod_emerge' : 'tripod', x: tx, z: tz, dist };
          }
        }
      }
    }
    const rifts = d.alien?.rifts?.length ? d.alien.rifts : d.gravityWells;
    if (rifts?.length) {
      for (let i = 0; i < rifts.length; i++) {
        const r = rifts[i];
        if (!r || r.active === false || !Number.isFinite(r.x) || !Number.isFinite(r.z)) continue;
        const dist = Math.hypot(r.x - hx, r.z - hz);
        if (dist < 1600) return { kind: 'alien_rift', x: r.x, z: r.z, dist };
      }
    }
    const projs = d.projectiles;
    if (projs?.length) {
      for (let i = 0; i < projs.length; i++) {
        const pr = projs[i];
        if (!pr || pr.done || pr.impacted) continue;
        const px = Number.isFinite(pr.x) ? pr.x : (pr.tx ?? pr.targetX ?? NaN);
        const pz = Number.isFinite(pr.z) ? pr.z : (pr.tz ?? pr.targetZ ?? NaN);
        if (Number.isFinite(px) && Number.isFinite(pz) && Math.hypot(px - hx, pz - hz) < 3200) {
          return { kind: 'meteor', x: px, z: pz, dist: Math.hypot(px - hx, pz - hz) };
        }
      }
    }
    const impacts = d.ledger?.impacts;
    if (impacts?.length) {
      const nowT = d.time ?? 0;
      for (let i = impacts.length - 1; i >= 0; i--) {
        const imp = impacts[i];
        if (!imp || !Number.isFinite(imp.x) || !Number.isFinite(imp.z)) continue;
        const age = Math.max(0, nowT - (imp.time ?? nowT));
        const dist = Math.hypot(imp.x - hx, imp.z - hz);
        if (imp.nuclear && age < Math.min(120, imp.lifetime ?? 120) && dist < Math.max(2800, (imp.outer ?? imp.reach ?? 800) * 2.5)) {
          return { kind: 'nuclear', x: imp.x, z: imp.z, dist, age };
        }
        if (!imp.nuclear && !imp.secondary && !imp.quake && age < 35 && dist < Math.max(1200, (imp.reach || 180) * 4.0)) {
          return { kind: 'meteor_impact', x: imp.x, z: imp.z, dist, age };
        }
      }
    }
    if (d.quake?.main?.shaking) {
      const qSrc = d.quake.main.current || d.quake.main.q?.hypo || d.quake.main.q?.target;
      const qx = Number.isFinite(qSrc?.x) ? qSrc.x : hx, qz = Number.isFinite(qSrc?.z) ? qSrc.z : hz;
      return { kind: 'quake_active', x: qx, z: qz, dist: Math.hypot(qx - hx, qz - hz) };
    }
  }
  // 2) Generic / unit-test event list hook (`ctx.disasterSim.events`)
  const events = ctx?.disasterSim?.events || ctx?.state?.disasterEvents;
  if (!events || !events.length) return null;
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (!e || e.done || e.finished) continue;
    const ex = Number.isFinite(e.x) ? e.x : (e.cx ?? NaN);
    const ez = Number.isFinite(e.z) ? e.z : (e.cz ?? NaN);
    if (!Number.isFinite(ex) || !Number.isFinite(ez)) continue;
    const dist = Math.hypot(ex - hx, ez - hz);
    const kindStr = String(e.kind || e.type || e.id || '');
    if ((e.tripod || e.alien || /tripod|alien/i.test(kindStr)) && dist < 950) {
      return { kind: 'tripod', x: ex, z: ez, dist };
    }
    if ((e.meteor || /meteor|bolide/i.test(kindStr)) && !e.impacted && dist < 1600) {
      return { kind: 'meteor', x: ex, z: ez, dist };
    }
    if ((e.nuclear || /nuke|nuclear/i.test(kindStr)) && dist < 1800) {
      return { kind: 'nuclear', x: ex, z: ez, dist, age: e.t ?? e.age ?? 0 };
    }
  }
  return null;
}

/**
 * Evaluate a citizen's physically-grounded disaster reaction for the current tick (zero GC).
 */
export function evaluateCitizenDisasterReaction(h, haz, ctx, dt, out) {
  out.active = false;
  out.pose = 'none';
  out.speedCap = 0;
  out.fleeDirX = 0;
  out.fleeDirZ = 0;
  out.shelterPref = 'none';
  out.facingYaw = NaN;
  out.isImmobilized = false;

  if (h.healthState === HEALTH_CASUALTY || h._disState === 'casualty') {
    h._disState = 'casualty';
    out.active = out.isImmobilized = true;
    out.pose = h.disasterPose === 'fall_prone' || h.disasterPose === 'casualty_supine' ? h.disasterPose : 'casualty_crumpled';
    h.disasterPose = out.pose;
    return out;
  }

  if(h.healthState===HEALTH_INCAPACITATED){
    out.active=out.isImmobilized=true;
    out.pose=h.disasterPose='fall_prone';
    h.currentActivity='Menunggu bantuan medis';
    return out;
  }
  const overP = typeof haz?.blastId === 'string' && haz.blastId.startsWith('rift:') ? 0 : haz?.overpressure || 0;
  const thermal = haz?.thermalFlux || 0;
  const fire    = haz?.fireHeat || 0;
  const mmi     = haz?.mmi || 0;
  const pga     = haz?.groundPga || 0;
  const water   = haz?.waterDepth || 0;
  const toxic   = haz?.toxicLevel || 0;
  const coll    = haz?.collapseRisk || 0;
  const sev     = haz?.severity || 0;
  const sky     = _detectSkyThreat(ctx, h.x, h.z);

  const hasPhysicalHazard = overP >= 0.04 || thermal >= 0.22 || fire >= 0.22
    || mmi >= 3.4 || pga >= 0.05 || water >= 0.22 || toxic >= 0.26 || coll >= 0.30 || sev >= 0.25;

  // Only transient reactions ease after the surroundings become safe.
  if (!hasPhysicalHazard && !sky && !(h._reflexT>0)) {
    if (h._disState && h._disState !== 'none') {
      h._disClearT = (h._disClearT || 0) + dt;
      if (h._disClearT > 4.0) {
        h._disState = 'none';
        h._disTimer = 0;
        h._disClearT = 0;
        h.disasterPose = 'none';
      } else if (h._disState === 'injured') {
        out.active = true;
        out.pose = 'injured_limp';
        out.speedCap = 0.85;
        h.disasterPose = 'injured_limp';
        return out;
      }
    } else {
      h.disasterPose = 'none';
    }
    return out;
  }

  h._disClearT = 0;
  h._disTimer = (h._disTimer || 0) + dt;
  const courage01 = (((h.seed || h.id || 1) * 2654435761) >>> 24) / 255;

  // Direction away from hazard epicenter (or wind vector if source missing)
  const srcX = Number.isFinite(haz?.sourceX) ? haz.sourceX : (sky ? sky.x : NaN);
  const srcZ = Number.isFinite(haz?.sourceZ) ? haz.sourceZ : (sky ? sky.z : NaN);
  let awayX = 1, awayZ = 0;
  if (Number.isFinite(srcX) && Number.isFinite(srcZ)) {
    const dx = h.x - srcX, dz = h.z - srcZ, dl = Math.hypot(dx, dz);
    if (dl > 1e-3) { awayX = dx / dl; awayZ = dz / dl; }
  } else if (Math.hypot(haz?.windX || 0, haz?.windZ || 0) > 0.1) {
    const wl = Math.hypot(haz.windX, haz.windZ);
    awayX = haz.windX / wl; awayZ = haz.windZ / wl;
  }

  // 1) Persistent knocked-down / severe blast or collapse casualty
  if (overP >= 0.42 || mmi >= 8.6 || coll >= 0.85) {
    h._disState = 'casualty';
    const vIdx = (h.id || 0) % 4;
    const pose = vIdx === 0 ? 'fall_prone' : vIdx === 1 ? 'casualty_supine' : vIdx === 2 ? 'casualty_crumpled' : 'crawl_drag';
    out.active = true;
    out.pose = pose;
    if (pose === 'crawl_drag') h._disState = 'injured';
    out.speedCap = pose === 'crawl_drag' ? 0.32 : 0;
    out.fleeDirX = awayX;
    out.fleeDirZ = awayZ;
    out.isImmobilized = pose !== 'crawl_drag';
    h.disasterPose = pose;
    h.currentActivity = pose === 'crawl_drag' ? 'Merangkak menjauh dari reruntuhan' : 'Terdampak bencana (butuh evakuasi)';
    return out;
  }

  if (blastReflex(h,haz,overP,awayX,awayZ,courage01,dt,out)) return out;
  if(h._disState==='injured' && overP<.16 && mmi<5 && fire<.22) return injuredExit(h,out,awayX,awayZ);
  // 2) Extreme blast impulse -> airborne flail / knockdown -> injured limp survival!
  if (overP >= 0.16) {
    h._disState = 'injured';
    out.active = true;
    out.pose = overP >= 0.28 ? 'airborne_flail' : 'stumble';
    out.speedCap = overP >= 0.28 ? 0.55 : 1.35;
    out.fleeDirX = awayX;
    out.fleeDirZ = awayZ;
    out.shelterPref = 'indoor_bunker';
    h.disasterPose = out.pose;
    h.currentActivity = 'Terhempas gelombang kejut';
    return out;
  }

  // 3) Nuclear / intense thermal flash reflex -> sprint to concrete indoor shelter!
  if (thermal >= 0.30 || sky?.kind === 'nuclear') {
    const flashHold = 1.4 + courage01 * 1.1;
    const isFlash = thermal >= 0.30 || (sky?.age || 0) < 2.8;
    out.active = true; out.fleeDirX = awayX; out.fleeDirZ = awayZ; out.shelterPref = 'indoor_bunker';
    if (isFlash && h._disTimer < flashHold) {
      out.pose = 'flash_blind'; out.speedCap = 0.25;
      h.disasterPose = 'flash_blind'; h.currentActivity = 'Melindungi mata dari kilatan panas';
      return out;
    }
    out.pose = 'sprint'; out.speedCap = 3.25;
    h.disasterPose = 'sprint'; h.currentActivity = 'Lari mencari perlindungan gedung beton';
    return out;
  }

  // 4) Earthquake seismic stance: brace -> brief duck & cover -> evacuate to OPEN PARK!
  if (mmi >= 3.4 || pga >= 0.05 || sky?.kind === 'quake_active') {
    const braceDur = 1.8 + courage01 * 1.4, coverDur = 2.6 + courage01 * 2.0;
    out.active = true; out.shelterPref = 'open_park'; out.fleeDirX = awayX; out.fleeDirZ = awayZ;
    if (coll >= 0.72 || ((coll >= 0.32 || mmi >= 6.8) && h._disTimer < coverDur)) {
      out.pose = 'duck_cover'; out.speedCap = 0.15; out.isImmobilized = true;
      h.currentActivity = 'Berjongkok melindungi kepala saat gempa kuat';
    } else if (h._disTimer < braceDur && (mmi >= 5.0 || sky?.kind === 'quake_active')) {
      out.pose = 'quake_brace'; out.speedCap = 0.20; out.isImmobilized = true;
      h.currentActivity = 'Menahan keseimbangan saat gempa';
    } else {
      out.pose = mmi >= 5.8 ? 'stumble' : 'sprint'; out.speedCap = mmi >= 5.8 ? 1.85 : 3.05;
      h.currentActivity = 'Evakuasi gempa menuju ruang terbuka Monas';
    }
    h.disasterPose = out.pose;
    return out;
  }

  // 5) Looming Sky Threat & Active Rift/Impact (immediate sprint on rift/impact; brief sky_awe on approaching sky threats)
  if (sky && (sky.kind === 'alien_rift' || sky.kind === 'meteor_impact')) {
    out.active = true; out.pose = 'sprint'; out.speedCap = 3.30; out.fleeDirX = awayX; out.fleeDirZ = awayZ;
    out.shelterPref = sky.kind === 'alien_rift' ? 'indoor_bunker' : 'away_radial';
    h.disasterPose = 'sprint';
    h.currentActivity = sky.kind === 'alien_rift' ? 'Lari panik menjauhi hisapan Alien Rift' : 'Lari menjauhi kawah tumbukan meteor';
    return out;
  }
  if (sky && (sky.kind === 'meteor' || sky.kind === 'tripod' || sky.kind === 'tripod_emerge')) {
    const aweDur = sky.kind === 'tripod_emerge' ? (0.8 + courage01 * 1.1) : (1.2 + courage01 * 1.6);
    out.active = true;
    if (h._disTimer < aweDur) {
      out.pose = 'sky_awe';
      out.speedCap = 0;
      out.isImmobilized = true;
      out.facingYaw = Math.atan2(-(sky.z - h.z), sky.x - h.x);
      h.disasterPose = 'sky_awe';
      h.currentActivity = sky.kind === 'tripod_emerge' ? 'Menatap panik retakan kemunculan Alien Tripod'
        : sky.kind === 'tripod' ? 'Menatap panik ke arah Alien Tripod' : 'Menatap benda langit jatuh';
      return out;
    }
    if (sky.kind === 'tripod' || sky.kind === 'tripod_emerge') {
      const side = (h.id & 1) === 0 ? 1 : -1;
      out.fleeDirX = awayX * 0.55 - awayZ * 0.83 * side;
      out.fleeDirZ = awayZ * 0.55 + awayX * 0.83 * side;
      out.shelterPref = 'indoor_bunker';
      h.currentActivity = sky.kind === 'tripod_emerge'
        ? 'Lari panik dari kemunculan Alien Tripod'
        : 'Berpencar menghindari sapuan Alien Tripod';
    } else {
      out.fleeDirX = awayX;
      out.fleeDirZ = awayZ;
      out.shelterPref = 'away_radial';
      h.currentActivity = 'Lari menjauh dari titik tumbukan meteor';
    }
    out.pose = 'sprint';
    out.speedCap = sky.kind === 'tripod_emerge' ? 3.25 : 3.20;
    h.disasterPose = 'sprint';
    return out;
  }

  // 6) Flood wading vs Fire/Toxic smoke evacuation vs Injured survival limp
  out.active = true;
  out.fleeDirX = awayX;
  out.fleeDirZ = awayZ;
  if (water >= 0.22) {
    out.pose = water >= 0.85 ? 'stumble' : 'none';
    out.speedCap = clamp(1.10 - water * 0.48, 0.38, 1.02);
    out.shelterPref = 'high_ground';
    h.disasterPose = out.pose;
    h.currentActivity = 'Menerjang genangan banjir menuju tempat tinggi';
    return out;
  }
  if (h._disState === 'injured' || overP >= 0.05) return injuredExit(h,out,awayX,awayZ);
  out.pose = 'sprint';
  out.speedCap = 3.05;
  out.shelterPref = fire >= 0.22 || toxic >= 0.26 ? 'away_radial' : 'indoor_bunker';
  h.disasterPose = 'sprint';
  h.currentActivity = 'Evakuasi menjauhi zona bahaya';
  return out;
}

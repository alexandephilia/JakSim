/**
 * Deterministic Jakarta Vehicle Appearance & Fleet Composition Catalog (`src/sim/traffic/lifecycle/appearance-catalog.js`).
 *
 * Extracted cleanly out of `src/sim/traffic.js`:
 *   - Income-weighted & zone-aware Indonesian vehicle mix (cars, MPVs, EVs, ojol, taxis, angkot, TransJakarta, trucks)
 *   - Motorcycle sublane splitting geometry (`canMotoSplit`, `motoLat`)
 *   - Zero `Math.random()`: driven exclusively by the traffic engine's seeded PRNG `R`.
 */

export function canMotoSplit(e) {
  return !e.isAlley && !e.isNarrow && ((e.lanes.length >= 2 && e.lw >= 3.0) || e.lw >= 3.6);
}

export function motoLat(v) {
  if (!canMotoSplit(v.e)) return v.latK * Math.max(0, v.e.lw * 0.24 - 0.12);
  return v.split
    ? Math.sign(v.latK || 1) * Math.max(0, v.e.lw * 0.5 - 0.14)
    : v.latK * Math.max(0, v.e.lw * 0.42 - 0.45);
}

export function createVehicleAppearanceCatalog(deps) {
  const {
    ctx, R, _trAt,
    PAL, PAL_COL, LUX_COL, EV_COL, VAN_COL, TRUCK_CAB_COL, MIXER_COL,
    BUS_DOUBLE_COL, BUS_COACH_COL, BUS_SINGLE_COL,
    OJOL, OJOL_COL, OJOL_RAIN_COL, RAINCOAT_COL, ANGKOT_COL,
    TJ_FLEET_PALETTE, TRACTOR_CAB_PALETTE, CONTAINER_PALETTE, FLEET_BODY_COL,
    tjLivery, contLivery, fleetLivery,
  } = deps;

  const _pickCol = arr => arr[Math.floor(R() * arr.length)];

  function edgeIncome01(e) {
    const pf = ctx.populationField;
    if (!e || !pf || !pf.cellIncome) return e && (e.zone === 'hi' || e.reg === 'jaksel') ? 0.65 : 0.35;
    const ci = pf.cellAt(e.midX, e.midZ);
    return ci >= 0 ? pf.cellIncome[ci] : 0.35;
  }

  function pickCarSub(e) {
    const rSub = R();
    const inc = edgeIncome01(e);
    if (inc >= 0.48) {
      if (rSub < 0.21) return 'car';
      if (rSub < 0.36) return 'hatch';
      if (rSub < 0.54) return 'suv';
      if (rSub < 0.74) return 'mpvLux';
      if (rSub < 0.87) return 'sedan';
      if (rSub < 0.955) return 'evMicro';
      if (rSub < 0.968) return 'patwal';
      return 'pickup';
    }
    if (rSub < 0.29) return 'car';
    if (rSub < 0.48) return 'hatch';
    if (rSub < 0.64) return 'suv';
    if (rSub < 0.74) return 'mpvLux';
    if (rSub < 0.84) return 'sedan';
    if (rSub < 0.90) return 'evMicro';
    if (rSub < 0.908) return 'patwal';
    return 'pickup';
  }

  function pickBoxvanSub(e) {
    const r = R();
    const nearHosp = e?._gateZone?.kind === 'hospital';
    const ambRate = nearHosp ? 0.14 : 0.025;
    if (r < ambRate) return 'ambulance';
    if (r < 0.64) return 'boxvan';
    return 'vanCommuter';
  }

  function pickTruckSub(e) {
    const r = R();
    const fireRate = (ctx.disaster?.ledger?.impacts?.length || 0) > 0 ? 0.06 : 0.014;
    if (r < fireRate) return 'truckFire';
    if (e && e.isToll) {
      if (r < 0.30) return 'truck';
      if (r < 0.50) return 'truckBak';
      if (r < 0.68) return 'truckTank';
      if (r < 0.84) return 'truckMixer';
      if (r < 0.96) return 'truckDump';
      return 'truckSampah';
    }
    if (r < 0.24) return 'truck';
    if (r < 0.44) return 'truckBak';
    if (r < 0.60) return 'truckMixer';
    if (r < 0.74) return 'truckTank';
    if (r < 0.86) return 'truckDump';
    return 'truckSampah';
  }

  function pickCoachSub(e) {
    const r = R();
    if (e && (e.zone === 'monas' || e.zone === 'hi' || e.cfdClosed)) {
      if (r < 0.50) return 'busDouble';
      if (r < 0.85) return 'busSingle';
      return 'busCoach';
    }
    if (e && e.isToll) {
      if (r < 0.62) return 'busCoach';
      if (r < 0.92) return 'busSingle';
      return 'busDouble';
    }
    if (r < 0.50) return 'busSingle';
    if (r < 0.80) return 'busCoach';
    return 'busDouble';
  }

  function pickMotoSub(e) {
    const r = R();
    const isMarket = e && (e.zone === 'ta' || e.isAlley || !e.isArtery);
    if (isMarket) {
      if (r < 0.24) return 'motoOjol';
      if (r < 0.46) return 'motoPillion';
      if (r < 0.66) return 'moto';
      if (r < 0.77) return 'motoMaxi';
      if (r < 0.84) return 'motoSport';
      return 'motoCargo';
    }
    if (r < 0.26) return 'motoOjol';
    if (r < 0.48) return 'motoPillion';
    if (r < 0.67) return 'moto';
    if (r < 0.82) return 'motoMaxi';
    if (r < 0.92) return 'motoSport';
    return 'motoCargo';
  }

  function pickVehicleAppearance(type, e, s) {
    const palCols = PAL_COL[type];
    let sub = type, baseCol = _pickCol(palCols), colHex = null, trailerCol = null, isOjol = false, busRow = 0, contRow = 0;
    if (type === 'car') {
      sub = pickCarSub(e);
      if (sub === 'mpvLux') baseCol = _pickCol(LUX_COL);
      else if (sub === 'evMicro') baseCol = _pickCol(EV_COL);
      else if (sub === 'patwal') baseCol = PAL_COL.bus[0];
    } else if (type === 'taxi') {
      const ti = Math.floor(R() * palCols.length);
      baseCol = palCols[ti];
      colHex = PAL.taxi[ti];
    } else if (type === 'boxvan') {
      sub = pickBoxvanSub(e);
      if (sub === 'vanCommuter') baseCol = _pickCol(VAN_COL);
      else if (sub === 'ambulance') baseCol = PAL_COL.bus[0];
    } else if (type === 'truck') {
      sub = pickTruckSub(e);
      if (sub === 'truckBak' || sub === 'truckDump') baseCol = _pickCol(TRUCK_CAB_COL);
      else if (sub === 'truckMixer') baseCol = _pickCol(MIXER_COL);
      else if (sub === 'truckTank' || sub === 'truckSampah' || sub === 'truckFire') baseCol = PAL_COL.bus[0];
    } else if (type === 'bus') {
      if (e && e.pl) {
        e.pl.atInto(Math.max(0, Math.min(e.pl.L, s || 0)), _trAt);
        busRow = tjLivery.pickLiveryForPos(_trAt[0], _trAt[1], R);
      }
      baseCol = TJ_FLEET_PALETTE[busRow];
    } else if (type === 'coach') {
      sub = pickCoachSub(e);
      baseCol = sub === 'busDouble' ? _pickCol(BUS_DOUBLE_COL) : sub === 'busCoach' ? _pickCol(BUS_COACH_COL) : _pickCol(BUS_SINGLE_COL);
    } else if (type === 'container') {
      contRow = contLivery.pickContainerLine(R);
      baseCol = _pickCol(TRACTOR_CAB_PALETTE);
      trailerCol = CONTAINER_PALETTE[contRow];
    } else if (type === 'moto') {
      sub = pickMotoSub(e);
      isOjol = sub === 'motoOjol' || (sub === 'motoPillion' && R() < 0.28);
      if (isOjol) {
        const oi = Math.floor(R() * OJOL_COL.length);
        baseCol = OJOL_COL[oi];
        colHex = OJOL[oi];
      } else {
        baseCol = _pickCol(palCols);
      }
    } else if (type === 'bajaj') {
      sub = R() < 0.72 ? 'bajaj' : 'bajajOrg';
    } else if (type === 'mikro') {
      sub = R() < 0.54 ? 'mikro' : 'angkot';
      if (sub === 'angkot') baseCol = _pickCol(ANGKOT_COL);
    }
    const fleetRow = fleetLivery.pickFleetRow(sub, colHex, R);
    if (fleetRow >= 0 && FLEET_BODY_COL[fleetRow] && sub !== 'motoOjol' && sub !== 'taxi') {
      baseCol = FLEET_BODY_COL[fleetRow];
    }
    const rainCol = type === 'moto' ? (isOjol ? OJOL_RAIN_COL : _pickCol(RAINCOAT_COL)) : null;
    return { sub, baseCol, trailerCol, rainCol, isOjol, busRow, contRow, fleetRow };
  }

  return {
    pickVehicleAppearance,
    pickCarSub,
    pickBoxvanSub,
    pickTruckSub,
    pickCoachSub,
    pickMotoSub,
    edgeIncome01,
  };
}

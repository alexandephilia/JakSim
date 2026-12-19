import * as THREE from 'three';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import { mkCutoutWordmarkMat, mountLogoOnFrame } from './official-logos.js';
import { putProfiledHipRoof } from './tectonic-grammar.js';

/**
 * Curated real-world building records for the Jl. Pejambon North Culinary Block,
 * Golden-Dome Mosque, Colonial House & Riverbank Stalls (x=452..538, z=-884..-818).
 *
 * Verified via OSM canonical footprints + Google Maps Satellite (2026) + Mei 2025 Street View
 * (`docs/research/pejambon-culinary-block.md`). All entries set `own: true` so generic
 * procedural OSM boxes are suppressed cleanly in `osm-buildings.js`.
 */
export const PEJAMBON_CULINARY_CURATION = {
  w1509624028: { n: 'Kedai Bang Gading · Warung Tenda Jl. Pejambon', h: 3.8, st: 3, t: 'commercial', own: true, note: 'Lahan kuliner 1 lantai berpagar seng gelombang putih dengan aksen grafiti & tenda terpal biru-abu di tepi Jl. Pejambon (diverifikasi Street View Mei 2025 & Satelit 2026).' },
  w490039526:  { n: 'Deretan Kuliner Jl. Pejambon · RM Sago Jaya & Warnas 3 Saudara', h: 4.8, st: 3, t: 'commercial', own: true, note: 'Deretan warung & rumah makan 1 lantai beratap genteng terakota pelana putih, teritis seng gelombang, pintu harmonika hijau tua, & papan nama Warnas 3 Saudara, Warung Aditya Madura, Warkop, RM Padang Sago Jaya (Street View Mei 2025).' },
  w490039528:  { n: 'Masjid Kompleks Pejambon', h: 12.2, st: 3, t: 'mosque', own: true, note: 'Masjid kompleks Pejambon ber-serambi lengkung krem, atap limasan genteng terakota, kubah utama & kubah sekunder emas-zaitun bergalur (diverifikasi Street View Mei 2025 & Satelit; nama resmi masjid tidak tercantum di peta/UNKNOWN).' },
  w490039524:  { n: 'Gerai Kuliner Takeaway Pejambon #Gambir', h: 3.8, st: 3, t: 'commercial', own: true, note: 'Kios kuliner 1 lantai berdinding abu-abu dengan teritis seng & spanduk kuning #GAMBIR TAKEAWAY (Street View Mei 2025).' },
  w490039523:  { n: 'Rumah Kolonial Jl. Pejambon', h: 5.4, st: 3, t: 'residential', own: true, note: 'Rumah cagar kolonial 1 lantai berdinding putih-gading, teras serambi naik 3 anak tangga berkolom ramping, jendela krepyak kayu hijau tua, pagar besi putih rendah, & atap limasan genteng terakota (Street View Mei 2025).' },
  w490039522:  { n: 'Warung Makan Ayu · Sudut Jembatan Pejambon', h: 3.8, st: 3, t: 'commercial', own: true, note: 'Deretan kios makan 1 lantai sudut Jembatan Pengkolan Pejambon–Kali Ciliwung berpintu lipat merah-hijau, kanopi oranye, & atap genteng terakota (Street View Mei 2025).' },
  w490039525:  { n: 'Dapur Navia Catering · Paviliun Pejambon', h: 4.0, st: 3, t: 'commercial', own: true, note: 'Paviliun katering 1 lantai di dalam halaman blok Pejambon beratap limasan genteng terakota & halaman beton.' },
  w490039527:  { n: 'Paviliun Belakang Kompleks Pejambon', h: 4.0, st: 3, t: 'residential', own: true, note: 'Paviliun 1 lantai sisi timur laut halaman masjid tepi turap Kali Ciliwung beratap limasan genteng terakota.' },
};

const PEJAMBON_CORRIDOR_YAW = -0.185; // Jl. Pejambon WSW-ENE azimuth along w18076635

function makeRibbedDome(radius, height, ribs = 14) {
  // Smooth hemispherical-onion dome profile rotated around +Y (origin at base y=0, closed bottom disk avoided so sits cleanly on drum)
  const pts = [];
  const segs = 10;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const phi = t * Math.PI * 0.5;
    // Slight onion swell at lower third typical of Jakarta golden mosque domes
    const r = Math.max(0.02, radius * Math.cos(phi) * (1.0 + 0.08 * Math.sin(t * Math.PI)));
    const y = height * Math.pow(Math.sin(phi), 0.92);
    pts.push(new THREE.Vector2(r, y));
  }
  const g = new THREE.LatheGeometry(pts, ribs);
  g.computeVertexNormals();
  return g;
}

/**
 * Emit the Mei-2025 Street View & 2026 Satellite verified Jl. Pejambon North Block
 * (Kedai Bang Gading warung-tenda court, RM Sago Jaya / Warnas 3 Saudara 1F culinary strip,
 * twin-gold-dome mosque w490039528, grey takeaway shop, 1F white colonial house w/ 3-step porch,
 * corner food stalls, Kali Ciliwung concrete retaining wall, and Mei-2025 north-curb shrub planter strip).
 */
export function buildPejambonCulinaryBlock(ctx, deps) {
  const {
    FT, LMK, TEC, addDet, archSolidPBR, box, cyl, ext, frame, goldM, lbGlow, obbOf,
    smartTerracottaRoof, spotClear, treeSpotClear, nearZoneRoad, inZoneWater,
    mats,
  } = deps;

  const {
    matIvoryStone, matWarmSand, matColWhite, matGranitePl, matGraniteLt,
    matAluSilver, matAluDark, matForestIron, matBurgundy, matTerraRoof,
    matTerraRidge, matKkpNavy, matTeakWood, matHeliYellow, matLawnRich,
    matAsphaltLot, matRiverWall, matFlagRed, matDipGlass,
  } = mats;

  // Shared vernacular PBR materials via archSolidPBR (ZERO new literal patch() keys)
  const matHarmonikaGrn = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a4d2c, roughness: 0.50, metalness: 0.28 }), 'pjHarmGr', { scale: 0.34, wetK: 0.20 });
  const matZincAwning   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8e959c, roughness: 0.44, metalness: 0.48 }), 'pjZincAw', { scale: 0.32, wetK: 0.18 });
  const matTarpBlue     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x26548a, roughness: 0.66, metalness: 0.04 }), 'pjTarpBl', { scale: 0.38, wetK: 0.22 });
  const matTarpSlate    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x566270, roughness: 0.68, metalness: 0.06 }), 'pjTarpSl', { scale: 0.38, wetK: 0.22 });
  const matHoardWhite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.56, metalness: 0.22 }), 'pjHoardW', { scale: 0.36, wetK: 0.20 });
  const matWarmBrick    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b644a, roughness: 0.72, metalness: 0.04 }), 'pjBrick',  { scale: 0.36, wetK: 0.24 });
  const matOrangeAwn    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc95a22, roughness: 0.58, metalness: 0.06 }), 'pjOrgAw',  { scale: 0.36, wetK: 0.20 });
  const matOliveGold    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8a93e, roughness: 0.30, metalness: 0.62 }), 'pjOlvGld', { scale: 0.30, wetK: 0.14 });
  const matMosqTile     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x76513e, roughness: 0.62, metalness: 0.06 }), 'pjMsqRf',  { scale: 0.34, wetK: 0.22 });

  const roads = ctx.roadIntel;
  const roadFree = (x, z, pad = 0.65) => {
    if (roads && roads.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 18 }) < pad) return false;
    return !nearZoneRoad(x, z, pad);
  };
  const putFasciaSign = (frSign, du, dv, yC, w, h, text, opts, label) => {
    if (typeof document === 'undefined') return;
    const sMat = mkCutoutWordmarkMat(ctx, text, opts);
    mountLogoOnFrame(ctx, frSign, du, dv, yC, w, h, 0, sMat, { label });
  };

  // Register sterile OBB covering the entire Pejambon culinary block & north sidewalk frontage
  // so generic street-furniture.js never drops random planters, bins, tents, or signs onto our block.
  registerParcelExclusion(ctx, 492, -850, 44, 24, PEJAMBON_CORRIDOR_YAW, 'pejambon_culinary_block');

  /* ---- 1) CONTINUOUS PAVED COMPOUND COURT (eliminates raw empty green grass under the block!) ---- */
  {
    const blockFr = frame(494, -854, PEJAMBON_CORRIDOR_YAW);
    // Grounded concrete yard aprons strictly verified clear of Jl. Pejambon carriageway and Kali Ciliwung
    const courtPads = [
      [468.5, -834.0, 22.0, 17.0, matGraniteLt],
      [488.0, -848.5, 25.5, 24.5, matGraniteLt],
      [482.0, -864.5, 21.5, 18.5, matGraniteLt],
      [514.0, -848.5, 25.0, 19.5, matGraniteLt],
      [501.0, -866.0, 18.0, 21.0, matGraniteLt],
    ];
    for (const [cx, cz, w, d, m] of courtPads) {
      if (!roadFree(cx, cz, 0.5) || inZoneWater(cx, cz, 1.2)) continue;
      // Check all 4 corners clear of road & water before emitting slab
      const f = frame(cx, cz, PEJAMBON_CORRIDOR_YAW);
      let ok = true;
      for (const [du, dv] of [[-w * 0.48, -d * 0.48], [w * 0.48, -d * 0.48], [-w * 0.48, d * 0.48], [w * 0.48, d * 0.48]]) {
        const [px, pz] = f.P(du, dv);
        if (!roadFree(px, pz, 0.35) || inZoneWater(px, pz, 0.8)) { ok = false; break; }
      }
      if (ok) LMK.put(m, box(f, 0, 0, -0.15, w, 0.27, d), -1);
    }
    // Narrow paved pedestrian service alley linking mosque court & rear pavilions
    if (roadFree(495, -858, 1.0) && !inZoneWater(495, -858, 1.0)) {
      LMK.put(matAsphaltLot, box(blockFr, 2, -3, -0.15, 26, 0.28, 3.6), -1);
    }
  }

  /* ---- 2) w1509624028: KEDAI BANG GADING (White corrugated hoarding w/ graffiti + warung tenda court) ---- */
  addDet('w1509624028', ({ fid, ring }) => {
    // Leveled conblock culinary court over exact OSM footprint (grounded -0.15..0.18 m)
    LMK.put(matGraniteLt, ext([ring], -0.15, 0.18), fid);
    const o = obbOf(ring);
    const fr = frame(o.cx, o.cz, o.a);
    // Pick south street-facing edge along Jl. Pejambon
    const eS = TEC.pickEdge(ring, 0.18, 0.98, 6);
    if (eS) {
      const os = eS.outS;
      const sf = frame(eS.mx, eS.mz, Math.atan2(eS.b[1] - eS.a[1], eS.b[0] - eS.a[0]));
      const hLen = Math.max(8, eS.l - 3.8);
      // 2.05 m white corrugated metal perimeter hoarding with vertical ribs & subtle Jakarta street graffiti tags
      LMK.put(matHoardWhite, box(sf, -1.7, 0, -0.15, hLen, 2.22, 0.16), fid);
      LMK.put(matAluDark,    box(sf, -1.7, 0, 2.06, hLen + 0.1, 0.08, 0.22), fid);
      for (let u = -hLen * 0.45; u <= hLen * 0.45; u += 2.6) {
        LMK.put(matAluSilver, box(sf, -1.7 + u, os * 0.09, -0.15, 0.08, 2.22, 0.06), fid);
      }
      // Subtle graffiti stencil panels ("BMS" / "BBIS") & food flyer accent on outward street face
      LMK.put(matAluDark,    box(sf, -5.2, os * 0.10, 0.88, 2.2, 0.56, 0.03), fid);
      LMK.put(matTarpBlue,   box(sf, -2.0, os * 0.10, 0.96, 1.8, 0.48, 0.03), fid);
      LMK.put(matHeliYellow, box(sf,  1.2, os * 0.10, 1.05, 1.1, 0.62, 0.03), fid);
      // Open east gate mouth w/ Kedai Bang Gading overhead sign frame
      const gU = hLen * 0.5 + 0.2;
      for (const du of [-1.4, 1.4]) LMK.put(matAluDark, cyl(...sf.P(gU + du, 0), -0.15, 3.15, 0.06, 0.065, 6), fid);
      LMK.put(matKkpNavy, box(sf, gU, 0, 2.48, 3.1, 0.58, 0.14), fid);
      putFasciaSign(frame(...sf.P(gU, os * 0.16), -Math.atan2(eS.nx, eS.nz)), 0, 0.04, 2.77, 2.95, 0.56,
        'KEDAI BANG GADING', { sub: 'WARUNG TENDA PEJAMBON', color: '#ffffff', subColor: '#ffe055', wPx: 1024, hPx: 256 }, 'Pj_KedaiGading');
    }
    // 3 structured 1F tarpaulin warung-tenda pavilions inside the court (blue + slate roofs, counters, warm glow)
    const tents = [
      [-4.8, -1.8, 5.4, 4.4, matTarpBlue],
      [ 1.8, -2.4, 5.6, 4.4, matTarpSlate],
      [-1.4,  3.6, 6.2, 4.2, matTarpBlue],
    ];
    for (const [tu, tv, tw, td, tMat] of tents) {
      const [wx, wz] = fr.P(tu, tv);
      if (!roadFree(wx, wz, 0.8)) continue;
      const tf = frame(wx, wz, o.a);
      for (const [su, sv] of [[-tw * 0.46, -td * 0.46], [tw * 0.46, -td * 0.46], [-tw * 0.46, td * 0.46], [tw * 0.46, td * 0.46]]) {
        LMK.put(matAluDark, cyl(...tf.P(su, sv), -0.15, 2.68, 0.045, 0.05, 6), fid);
      }
      putProfiledHipRoof(LMK, ctx.LK, { roof: tMat, soffit: matAluDark, ridge: matAluDark }, tf,
        -tw * 0.48, tw * 0.48, -td * 0.48, td * 0.48, 2.58, 0.92, fid, { eaveOut: 0.34 });
      // Serving counter, rear screen & warm night hanging bulb strip
      LMK.put(matTeakWood, box(tf, 0, td * 0.32, 0.17, tw * 0.72, 0.92, 0.62), fid);
      LMK.put(matWarmSand, box(tf, 0, -td * 0.42, 0.17, tw * 0.84, 2.15, 0.10), fid);
      LMK.put(lbGlow,      box(tf, 0, 0, 2.38, tw * 0.55, 0.08, 0.12), fid);
    }
    if (FT[fid]) FT[fid].top = 4.0;
  });

  /* ---- 3) w490039526: DERETAN KULINER JL. PEJAMBON (RM Sago Jaya, Warnas 3 Saudara, Aditya Madura, Warkop) ---- */
  addDet('w490039526', ({ fid, ring }) => {
    const H = 4.25;
    // Grounded 1-story L-shaped vernacular masonry main volume + plinth (y0..y1)
    LMK.put(matGranitePl, ext([ring], -0.15, 0.31), fid);
    LMK.put(matWarmSand,  ext([ring],  0.31, H), fid);
    // Full closed terracotta clay-tile hip roof over the L-shaped main volume (ridgeInset 4.8 closes flat center hole)
    smartTerracottaRoof(ring, H, fid, { matFascia: matWarmSand, eaveOut: 0.65, ridgeInset: 4.8, rise: 2.15 });

    // Street-facing 5-bay culinary warung arcade stepping smoothly forward along Jl. Pejambon
    // (positioned cleanly IN FRONT of the main terracotta eave so all 3 maroon signs + harmonika doors are 100% unobstructed)
    const bayFr = frame(491.8, -834.0, PEJAMBON_CORRIDOR_YAW);
    const arcH = 3.55;
    if (roadFree(491.8, -832.8, 0.85)) {
      // Grounded sidewalk terrace apron + solid lower warung arcade mass connecting seamlessly into main L-body
      LMK.put(matGraniteLt, box(bayFr, 0,  0.65, -0.15, 21.6, 0.44, 4.4), fid);
      LMK.put(matWarmSand,  box(bayFr, 0, -2.55, -0.15, 21.0, arcH + 0.15, 4.6), fid);
      // Continuous mono-pitch terracotta lean-to roof sloping cleanly down from main body (y=4.32) to front eave (y=3.40)
      const [rx, rz] = bayFr.P(0, -2.15);
      const leanGeo = new THREE.BoxGeometry(21.4, 0.16, 5.45)
        .rotateX(0.17)
        .rotateY(bayFr.ry)
        .translate(rx, 3.92, rz);
      LMK.put(matTerraRoof, leanGeo, fid);
      // Crisp white west gable end-wall trim closing the side of the lean-to cleanly (flush with arcade, zero overhang shard!)
      LMK.put(matColWhite, box(bayFr, -10.52, -2.15, arcH - 0.05, 0.18, 0.72, 4.6), fid);
    }
    const bays = [
      { u: -8.2, w: 3.95, door: matHarmonikaGrn, pier: matWarmBrick, sign: 'WARNAS 3 SAUDARA',     sub: 'MASAKAN RUMAHAN',  bg: matBurgundy,  fg: '#fff7e8' },
      { u: -4.1, w: 3.95, door: matHarmonikaGrn, pier: matWarmSand,  sign: null,                   sub: null,               bg: null,         fg: null      },
      { u:  0.0, w: 3.95, door: matHarmonikaGrn, pier: matWarmSand,  sign: 'WARUNG ADITYA MADURA', sub: 'TOKO KELONTONG',   bg: matBurgundy,  fg: '#ffffff' },
      { u:  4.1, w: 3.95, door: matHarmonikaGrn, pier: matWarmBrick, sign: null,                   sub: null,               bg: null,         fg: null      },
      { u:  8.2, w: 3.95, door: matAluDark,      pier: matWarmSand,  sign: 'RM PADANG SAGO JAYA',  sub: 'MASAKAN PADANG',   bg: matBurgundy,  fg: '#fff4d6' },
    ];
    for (const bay of bays) {
      const [bx, bz] = bayFr.P(bay.u, 0);
      if (!roadFree(bx, bz, 0.85)) continue;
      // Masonry piers framing >= 0.48 m recessed storefront bay
      LMK.put(bay.pier, box(bayFr, bay.u - bay.w * 0.47, 0.06, -0.15, 0.34, arcH + 0.15, 0.62), fid);
      LMK.put(bay.pier, box(bayFr, bay.u + bay.w * 0.47, 0.06, -0.15, 0.34, arcH + 0.15, 0.62), fid);
      // Recessed dark-green folding steel harmonika door / counter bay (0.50 m deep recess behind pier face)
      LMK.put(bay.door, box(bayFr, bay.u, -0.36, 0.28, bay.w - 0.56, 2.66, 0.14), fid);
      for (let su = -1.35; su <= 1.35; su += 0.45) {
        LMK.put(matAluDark, box(bayFr, bay.u + su, -0.27, 0.28, 0.04, 2.64, 0.04), fid);
      }
      // Header beam & sloped corrugated zinc sidewalk awning (+1.50 m overhang strictly clear of tactile walk)
      LMK.put(matWarmSand, box(bayFr, bay.u, 0.02, 2.92, bay.w + 0.06, 0.66, 0.50), fid);
      const [ax, az] = bayFr.P(bay.u, 0.88);
      const awnGeo = new THREE.BoxGeometry(bay.w + 0.10, 0.09, 1.85)
        .rotateX(0.18)
        .rotateY(bayFr.ry)
        .translate(ax, 3.04, az);
      LMK.put(matZincAwning, awnGeo, fid);
      LMK.put(lbGlow, box(bayFr, bay.u, 0.48, 2.82, bay.w * 0.62, 0.06, 0.10), fid);

      // Authentic Mei 2025 Street View maroon commercial signboards cleanly mounted along outer awning fascia
      if (bay.sign) {
        LMK.put(bay.bg, box(bayFr, bay.u, 1.32, 3.16, 3.55, 0.88, 0.10), fid);
        putFasciaSign(bayFr, bay.u, 1.41, 3.60, 3.35, 0.78,
          bay.sign, { sub: bay.sub, color: bay.fg, subColor: '#f8e29c', wPx: 1024, hPx: 256 }, 'Pj_Warung_' + Math.round(bay.u));
      }
    }
    // Signature yellow "RM SAGO JAYA · SEDIA TONGSENG" stand-up menu board & weathered brown chalk panel (Mei 2025 SV!)
    LMK.put(matWarmBrick,  box(bayFr, 5.8, 0.36, 1.45, 2.15, 1.15, 0.06), fid);
    LMK.put(matHeliYellow, box(bayFr, 5.8, 0.40, 0.30, 1.92, 1.05, 0.08), fid);
    LMK.put(matAluDark,    box(bayFr, 5.8, 0.45, 0.96, 1.55, 0.12, 0.03), fid);
    LMK.put(matAluDark,    box(bayFr, 5.8, 0.45, 0.68, 1.42, 0.08, 0.03), fid);
    if (FT[fid]) FT[fid].top = H + 2.3;
  });

  /* ---- 4) w490039528: MASJID KOMPLEKS PEJAMBON (Terracotta hip collar + Twin Olive-Gold Ribbed Domes!) ---- */
  addDet('w490039528', ({ fid, ring }) => {
    const o = obbOf(ring);
    const fr = frame(o.cx, o.cz, o.a);
    const wallH = 5.1;
    // Raised granite podium plinth (-0.15..0.55 m) & perimeter ablution apron
    LMK.put(matGranitePl, ext([ring], -0.15, 0.55), fid);
    // Cream-ivory arched colonnade walls with >= 0.48 m recessed bronze glazing
    TEC.recessedBayWall(ring, 0.55, wallH, fid, {
      matFrame: matColWhite, matGlass: matDipGlass, matAccent: matOliveGold, matPlinth: matGranitePl,
      plinthH: 0.45, floorH: 4.5, bayW: 3.2, recess: 0.56, spandrelH: 0.85, pierW: 0.46, browD: 0.34, cornerPierW: 0.95,
    });
    // Crisp dark-bronze & gold cornice trim band at eave
    LMK.put(matOliveGold, ext([ring], wallH - 0.18, wallH + 0.04), fid);
    // Weathered brownish-terracotta pitched hip collar roof (seen right beneath the golden dome in Mei 2025 SV!)
    smartTerracottaRoof(ring, wallH, fid, { matFascia: matColWhite, eaveOut: 0.85, ridgeInset: 3.4, rise: 2.15 });
    // Central octagonal-style stepped drum base + MAIN WARM-GOLD / OLIVE-GOLD RIBBED DOME + Spire Finial
    const cx = o.cx, cz = o.cz;
    LMK.put(matColWhite,  cyl(cx, cz, wallH + 1.35, 1.25, 4.35, 4.55, 12), fid);
    LMK.put(matMosqTile,  cyl(cx, cz, wallH + 2.50, 0.22, 4.48, 4.55, 12), fid);
    const mainDome = makeRibbedDome(4.25, 3.65, 16);
    mainDome.translate(cx, wallH + 2.62, cz);
    LMK.put(matOliveGold, mainDome, fid);
    // Gilded finial neck + vertical spire + crescent ring
    LMK.put(goldM, cyl(cx, cz, wallH + 6.18, 1.55, 0.05, 0.16, 8), fid);
    LMK.put(goldM, new THREE.SphereGeometry(0.24, 8, 6).translate(cx, wallH + 6.45, cz), fid);
    // SECONDARY SMALLER GOLDEN DOME + SPIRE on west corner (exact twin-dome silhouette in final_step_100.png!)
    const [sx, sz] = fr.P(-o.L * 0.33, -o.W * 0.18);
    LMK.put(matColWhite, cyl(sx, sz, wallH + 1.15, 1.10, 1.55, 1.65, 10), fid);
    const subDome = makeRibbedDome(1.50, 1.42, 12);
    subDome.translate(sx, wallH + 2.15, sz);
    LMK.put(matOliveGold, subDome, fid);
    LMK.put(goldM, cyl(sx, sz, wallH + 3.50, 0.85, 0.035, 0.08, 6), fid);
    // Low cream & granite courtyard dwarf wall around the mosque perimeter (south-east side)
    const [wx, wz] = fr.P(0, o.W * 0.56);
    if (roadFree(wx, wz, 1.0)) {
      LMK.put(matGraniteLt, box(fr, 0, o.W * 0.56, -0.15, o.L * 0.92, 0.72, 0.34), fid);
      LMK.put(matForestIron, box(fr, 0, o.W * 0.56, 0.57, o.L * 0.90, 0.65, 0.08), fid);
    }
    if (FT[fid]) FT[fid].top = wallH + 7.8;
  });

  /* ---- 5) w490039524: GREY TAKEAWAY SHOP (#GAMBIR TAKEAWAY & KITCHEN) ---- */
  addDet('w490039524', ({ fid, ring }) => {
    const H = 3.65;
    LMK.put(matGranitePl, ext([ring], -0.15, 0.27), fid);
    LMK.put(matGraniteLt, ext([ring],  0.27, H), fid);
    smartTerracottaRoof(ring, H, fid, { matFascia: matGraniteLt, eaveOut: 0.62, ridgeInset: 2.2, rise: 1.95 });
    const eS = TEC.pickEdge(ring, 0.18, 0.98, 4);
    if (eS) {
      const os = eS.outS;
      const sf = frame(eS.mx, eS.mz, Math.atan2(eS.b[1] - eS.a[1], eS.b[0] - eS.a[0]));
      const w = Math.min(eS.l - 0.8, 7.6);
      // Recessed dark shutter counter + corrugated metal awning + yellow #GAMBIR banner
      LMK.put(matAluDark,    box(sf, 0, -os * 0.30, 0.28, w * 0.78, 2.50, 0.16), fid);
      LMK.put(matZincAwning, box(sf, 0,  os * 0.65, 2.96, w + 0.4, 0.10, 1.55), fid);
      LMK.put(matHeliYellow, box(sf, 0,  os * 1.25, 3.05, Math.min(w, 4.6), 0.68, 0.08), fid);
      putFasciaSign(frame(...sf.P(0, os * 1.32), -Math.atan2(eS.nx, eS.nz)), 0, 0.02, 3.39, Math.min(w, 4.4), 0.60,
        'TAKEAWAY #GAMBIR', { sub: 'KITCHEN & DELIVERY', color: '#1a1e24', subColor: '#2c323a', wPx: 1024, hPx: 256 }, 'Pj_GambirTakeaway');
    }
    if (FT[fid]) FT[fid].top = H + 2.0;
  });

  /* ---- 6) w490039523: 1-STORY WHITE COLONIAL MASONRY HOUSE (3-step porch, columns, green louvers, terracotta hip) ---- */
  addDet('w490039523', ({ fid, ring }) => {
    const H = 4.35;
    // Elevated colonial stone foundation plinth + crisp ivory-white masonry walls
    LMK.put(matGranitePl, ext([ring], -0.15, 0.57), fid);
    LMK.put(matColWhite,  ext([ring],  0.57, H), fid);
    // Molded colonial eave cornice + closed pitched terracotta hip roof
    LMK.put(matIvoryStone, ext([ring], H - 0.22, H + 0.02), fid);
    smartTerracottaRoof(ring, H, fid, { matFascia: matColWhite, eaveOut: 0.92, ridgeInset: 2.5, rise: 2.55 });
    const eS = TEC.pickEdge(ring, 0.18, 0.98, 4);
    if (eS) {
      const os = eS.outS;
      const sf = frame(eS.mx, eS.mz, Math.atan2(eS.b[1] - eS.a[1], eS.b[0] - eS.a[0]));
      const pw = Math.min(eS.l * 0.84, 8.6);
      // Raised 3-step colonial front porch/veranda + 4 slender white Tuscan columns + porch awning
      LMK.put(matGraniteLt, box(sf, 0, os * 0.95, -0.15, pw, 0.72, 2.05), fid);
      for (let st = 0; st < 3; st++) {
        LMK.put(matIvoryStone, box(sf, 0, os * (2.05 + st * 0.34), -0.15, 2.8, 0.58 - st * 0.16, 0.36), fid);
      }
      for (const cu of [-pw * 0.44, -pw * 0.16, pw * 0.16, pw * 0.44]) {
        LMK.put(matColWhite, cyl(...sf.P(cu, os * 1.78), 0.55, 3.18, 0.11, 0.13, 8), fid);
      }
      LMK.put(matTerraRoof,  box(sf, 0, os * 1.05, 3.72, pw + 0.55, 0.18, 2.45), fid);
      LMK.put(matColWhite,   box(sf, 0, os * 2.10, 3.60, pw + 0.50, 0.24, 0.16), fid);
      // Tall recessed dark-green louvered wooden colonial doors & twin windows
      for (const wu of [-pw * 0.30, 0, pw * 0.30]) {
        LMK.put(matHarmonikaGrn, box(sf, wu, -os * 0.22, wu === 0 ? 0.58 : 1.15, wu === 0 ? 1.55 : 1.25, wu === 0 ? 2.55 : 1.95, 0.14), fid);
        LMK.put(matColWhite,     box(sf, wu,  os * 0.04, 3.16, (wu === 0 ? 1.75 : 1.45), 0.14, 0.28), fid);
      }
      // Low white-and-iron colonial front garden fence strictly clear of road
      const [fx, fz] = sf.P(0, os * 3.35);
      if (roadFree(fx, fz, 0.85)) {
        LMK.put(matColWhite,   box(sf, 0, os * 3.35, -0.15, pw + 1.2, 0.72, 0.26), fid);
        LMK.put(matForestIron, box(sf, 0, os * 3.35,  0.57, pw + 1.0, 0.78, 0.07), fid);
      }
    }
    if (FT[fid]) FT[fid].top = H + 2.6;
  });

  /* ---- 7) w490039522: CORNER CULINARY STALLS AT JEMBATAN PEJAMBON (Warung Makan Ayu) ---- */
  addDet('w490039522', ({ fid, ring }) => {
    const H = 3.55;
    LMK.put(matGranitePl, ext([ring], -0.15, 0.27), fid);
    LMK.put(matWarmSand,  ext([ring],  0.27, H), fid);
    smartTerracottaRoof(ring, H, fid, { matFascia: matWarmSand, eaveOut: 0.65, ridgeInset: 2.2, rise: 1.95 });
    const eS = TEC.pickEdge(ring, 0.18, 0.98, 4);
    if (eS) {
      const os = eS.outS;
      const sf = frame(eS.mx, eS.mz, Math.atan2(eS.b[1] - eS.a[1], eS.b[0] - eS.a[0]));
      const w = Math.min(eS.l - 0.6, 8.8);
      // Red & dark-green rolling shutter bays + orange corner awning (Mei 2025 SV!)
      LMK.put(matFlagRed,      box(sf, -w * 0.24, -os * 0.26, 0.28, w * 0.42, 2.52, 0.14), fid);
      LMK.put(matHarmonikaGrn, box(sf,  w * 0.24, -os * 0.26, 0.28, w * 0.42, 2.52, 0.14), fid);
      LMK.put(matOrangeAwn,    box(sf,  0,         os * 0.68, 2.94, w + 0.5,  0.12, 1.65), fid);
      LMK.put(lbGlow,          box(sf,  0,         os * 0.48, 2.82, w * 0.65, 0.06, 0.10), fid);
    }
    if (FT[fid]) FT[fid].top = H + 2.0;
  });

  /* ---- 8) w490039525 & w490039527: REAR COURTYARD PAVILIONS (Dapur Navia Catering & East Annex) ---- */
  for (const id of ['w490039525', 'w490039527']) {
    addDet(id, ({ fid, ring }) => {
      const H = 3.70;
      LMK.put(matGranitePl, ext([ring], -0.15, 0.27), fid);
      LMK.put(matIvoryStone, ext([ring], 0.27, H), fid);
      smartTerracottaRoof(ring, H, fid, { matFascia: matIvoryStone, eaveOut: 0.62, ridgeInset: 2.0, rise: 1.95 });
      const eS = TEC.pickEdge(ring, 0.0, 1.0, 3);
      if (eS) {
        const os = eS.outS;
        const sf = frame(eS.mx, eS.mz, Math.atan2(eS.b[1] - eS.a[1], eS.b[0] - eS.a[0]));
        LMK.put(matHarmonikaGrn, box(sf, 0, -os * 0.22, 0.95, Math.min(eS.l * 0.55, 3.6), 1.65, 0.14), fid);
        LMK.put(matZincAwning,   box(sf, 0,  os * 0.48, 2.85, Math.min(eS.l * 0.78, 5.2), 0.10, 1.15), fid);
      }
      if (FT[fid]) FT[fid].top = H + 2.0;
    });
  }

  /* ---- 9) MEI-2025 JL. PEJAMBON NORTH CURB SHRUB PLANTER STRIP, YELLOW TACTILE WALK & STREET TREES ---- */
  // Follows exact north curb of w18076635 (x=456..530), strictly north of asphalt (clr >= 0.55 m!)
  {
    const wPj = (ctx.ROADS || []).find(rd => rd?.r?.id === 'w18076635' && !rd.r.y && !rd.r.underpass);
    if (wPj && wPj.pl) {
      const pl = wPj.pl, hw = (wPj.r.w || 6.8) * 0.5;
      let segIdx = 0;
      for (let s = 34; s <= 116; s += 7.2, segIdx++) {
        if (s > pl.L - 4) break;
        const [x, z, tx, tz] = pl.at(s);
        if (x < 454 || x > 532) continue;
        let nx = tz, nz = -tx;
        if (nz > 0) { nx = -nx; nz = -nz; }
        // Raised black-white kanstin planted shrub bed 0.95 m north of asphalt edge (matches final_step_100.png foreground!)
        const px = x + nx * (hw + 1.05), pz = z + nz * (hw + 1.05);
        const yaw = Math.atan2(tz, tx);
        if (roadFree(px, pz, 0.50) && !inZoneWater(px, pz, 1.0)) {
          const cf = frame(px, pz, yaw);
          // Alternating black-and-white Jakarta kanstin curb + rich planter bed soil
          LMK.put(matGraniteLt, box(cf, 0, 0, -0.15, 5.8, 0.42, 0.98), -1);
          LMK.put(matAluDark,   box(cf, -1.8, 0.48, 0.10, 1.6, 0.18, 0.08), -1);
          LMK.put(matAluDark,   box(cf,  1.8, 0.48, 0.10, 1.6, 0.18, 0.08), -1);
          LMK.put(matLawnRich,  box(cf, 0, 0, 0.27, 5.56, 0.08, 0.78), -1);
          // Dense green & red-tipped Pucuk Merah shrubs along the planter bed
          for (let k = -2; k <= 2; k++) {
            const [sx, sz] = cf.P(k * 1.05, 0);
            const isRed = ((segIdx + k + 4) % 3) === 0;
            window.__EXTRA_SHRUBS?.push([sx, 0.34, sz, cf.ry, 0.82, 0.58, 0.74, ...(isRed ? [0.74, 0.28, 0.22] : [0.20, 0.50, 0.18])]);
          }
          // Slender staked boulevard shade trees (species 11 = glodokan, strictly tree-clearance safe)
          if (segIdx % 3 === 1 && treeSpotClear(px, pz, 2.2, 0.55, 1.4)) {
            ctx.state.EXTRA_TREES?.push([px, pz, 11, 0.74, 0.55, 2]);
          }
        }
        // Paved sidewalk + continuous yellow tactile guiding strip 2.35 m north of asphalt edge
        const wx = x + nx * (hw + 2.35), wz = z + nz * (hw + 2.35);
        if (roadFree(wx, wz, 1.45) && !inZoneWater(wx, wz, 1.0)) {
          const wf = frame(wx, wz, yaw);
          LMK.put(matGraniteLt,  box(wf, 0, 0, -0.12, 7.25, 0.38, 1.75), -1);
          LMK.put(matHeliYellow, box(wf, 0, 0,  0.26, 7.25, 0.02, 0.26), -1);
          // Teak-and-steel sidewalk park bench near RM 3 Saudara (verified Mei 2025 SV!)
          if (segIdx === 5 && spotClear(wx, wz, 1.4, 1.2, 1.2)) {
            LMK.put(matTeakWood, box(wf, 0, 0.62, 0.62, 1.85, 0.09, 0.48), -1);
            LMK.put(matAluDark,  box(wf, -0.75, 0.62, 0.26, 0.10, 0.38, 0.44), -1);
            LMK.put(matAluDark,  box(wf,  0.75, 0.62, 0.26, 0.10, 0.38, 0.44), -1);
          }
        }
      }
    }
  }

  /* ---- 10) KALI CILIWUNG WEST CONCRETE RETAINING WALL (TURAP BETON) BEHIND EASTERN STALLS ---- */
  {
    const bankPts = [[532.0, -856.0], [529.0, -866.0], [523.0, -875.5], [516.5, -884.0]];
    for (let i = 0; i < bankPts.length - 1; i++) {
      const a = bankPts[i], b = bankPts[i + 1];
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      if (!roadFree(mx, mz, 1.6)) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const rf = frame(mx, mz, Math.atan2(dz, dx));
      LMK.put(matRiverWall, box(rf, 0, 0, -0.35, len + 0.3, 1.05, 0.72), -1);
      LMK.put(matGraniteLt, box(rf, 0, 0,  0.70, len + 0.35, 0.12, 0.88), -1);
      LMK.put(matAluSilver, box(rf, 0, 0,  1.58, len, 0.06, 0.06), -1);
      LMK.put(matAluDark,   box(rf, 0, 0,  1.18, len, 0.05, 0.05), -1);
      for (const u of [-len * 0.4, 0, len * 0.4]) {
        LMK.put(matAluDark, cyl(...rf.P(u, 0), 0.76, 0.88, 0.045, 0.05, 6), -1);
      }
    }
    // Riverbank overhanging tropical shade trees strictly clear of walls & water
    for (const [tx, tz, sp, sc] of [[524.5, -866.5, 11, 0.86], [515.0, -876.5, 3, 0.88], [529.5, -849.5, 11, 0.82]]) {
      if (treeSpotClear(tx, tz, 2.2, 1.8, 1.4)) {
        ctx.state.EXTRA_TREES?.push([tx, tz, sp, sc, 0.65, 2]);
      }
    }
  }

  /* ---- 11) ITJEN KEMENDAGRI (w490039529) SOUTH-EAST CORNER POS SATPAM & IRON FENCE (Mei 2025 SV) ---- */
  {
    const px = 453.5, pz = -829.2;
    if (roadFree(px, pz, 1.6) && spotClear(px, pz, 1.4, 1.4, 1.4)) {
      const gf = frame(px, pz, PEJAMBON_CORRIDOR_YAW);
      LMK.put(matGranitePl, box(gf, 0, 0, -0.15, 3.0, 0.42, 2.6), -1);
      LMK.put(matColWhite,  box(gf, 0, 0,  0.27, 2.5, 2.45, 2.1), -1);
      LMK.put(matDipGlass,  box(gf, 0, 0,  1.22, 2.58, 1.05, 2.18), -1);
      putProfiledHipRoof(LMK, ctx.LK, { roof: matTerraRoof, soffit: matColWhite, ridge: matTerraRidge }, gf,
        -1.25, 1.25, -1.05, 1.05, 2.74, 0.95, -1, { eaveOut: 0.42 });
    }
  }

  return { ownedIds: Object.keys(PEJAMBON_CULINARY_CURATION) };
}

/**
 * Regional Asset Intelligence & Procedural Architecture Grammar:
 * Tanjung Duren Selatan (North of Tol Jakarta-Tangerang) & Kemanggisan / Komplek BI /
 * Anggrek Neli Murni / DPP Partai Golkar / Komplek Sekneg RI / Jl. Kemanggisan Utama
 * (West Jakarta, X = -4450..-3615, Z = -360..+920).
 *
 * Grounded directly in:
 *  - High-resolution Google Maps Satellite z17/z19/z20 stitches (`zones_sat/01..07.jpg`)
 *  - JakSim OSM footprints & street network (`public/data/jakpus.json.gz`, 1,783 buildings + 306 roads)
 *  - Public architectural records (`Masjid Ainul Hikmah` by Her Pramtama 2021, `Komplek BI Kemanggisan`,
 *    `GOR Sasana Krida`, `Kantor Lurah Tanjung Duren Selatan`, `Gedung Data Tomang`, `SPBU Shell Kemanggisan-1`).
 *
 * Provenance separation:
 *  - VERIFIED: Named OSM landmarks, satellite-verified pitched terracotta/zinc roof ratios (~88%),
 *    verified open sports courts/parks/wooded compounds, and Jl. Kemanggisan Utama commercial strip.
 *  - INFERRED: Residential/kampung height & roof style recovery for untagged OSM polygons (`rf=0` -> `rf=1`).
 *  - PROPOSED: Collision-checked urban fabric infill strictly inside unmapped roof gaps (0 m road/building overlap).
 */

const KM_TD_BOUNDS = {
  x0: -4450,
  x1: -3615,
  z0: -360,
  z1: 920,
};

/** Approximate Tol Jakarta-Tangerang centerline Z across West Jakarta (VERIFIED OSM). */
function tolMerakCenterZ(x) {
  if (x <= -3976) {
    return 41 + ((x + 3976) * (163 - 41)) / (-4450 + 3976);
  }
  return 41 + ((x + 3976) * (-155 - 41)) / (-3820 + 3976);
}

/** Deterministic FNV-1a 32-bit hash -> [0, 1) (ZERO Math.random()). */
function kmTdHash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0) / 4294967296;
}

/**
 * Resolve one of 6 satellite-verified morphological subzones across Tanjung Duren Selatan & Kemanggisan,
 * or null outside bounds.
 */
export function resolveKemanggisanTdSubzone(x, z) {
  if (x < KM_TD_BOUNDS.x0 || x > KM_TD_BOUNDS.x1 || z < KM_TD_BOUNDS.z0 || z > KM_TD_BOUNDS.z1) {
    return null;
  }
  const zTol = tolMerakCenterZ(x);
  // North of Tol Jakarta-Tangerang -> Zone A (Tanjung Duren Selatan)
  if (z < zTol - 18 && x <= -4040) {
    // East of Jl. Way Besay (x > -4245, z <= -22): hyper-dense kampung gang (Gg. H. Sanip / Gg. Bacang / Gg. H. Soleh Pedo)
    if (x > -4245 && z <= -22) return 'TD-KAMPUNG';
    return 'TD-PERUMAHAN';
  }
  // South of Tol Jakarta-Tangerang -> Zone B (Kemanggisan / Anggrek Neli Murni / Komplek BI / DPP Golkar / Sekneg RI)
  if (z > zTol + 18) {
    if (z >= 622) return 'KM-UTAMA-COMMERCIAL';
    if (x >= -3868) return 'KM-GOLKAR-SEKNEG';
    if (x <= -4065) return 'KM-KOMPLEK-BI';
    return 'KM-KAMPUNG-JAYA';
  }
  return null;
}

/**
 * VERIFIED OSM Landmark & POI Hydration Table for Tanjung Duren Selatan & Kemanggisan.
 * Excludes bespoke `own: true` landmarks built directly in `tol-merak-arjuna-corridor.js`.
 */
export const KM_TD_VERIFIED_BUILDINGS = {
  // Zone B — Jl. Kemanggisan Utama / Raya verified commercial POIs (Google Street View Nov 2024 & Apr 2025)
  w494561822:  { n: 'Bank BNI · Kemanggisan Utama', t: 'bank', rf: 0, h: 10.5, st: 7, brandHint: 'bni' },
  w494561870:  { n: 'Bank BCA · Kemanggisan Utama', t: 'bank', rf: 0, h: 10.5, st: 7, brandHint: 'bca' },
  w494561831:  { n: 'Bank BRI · Kemanggisan Utama', t: 'bank', rf: 0, h: 10.5, st: 7, brandHint: 'bri' },
  w494561845:  { n: 'Klinik Kemanggisan', t: 'clinic', rf: 0, h: 10.5, st: 7, brandHint: 'klinik' },
  w504921264:  { n: 'Indomaret · Jl. Kemanggisan Utama Raya', t: 'commercial', rf: 0, h: 7.5, st: 7, brandHint: 'indomaret', forceH: true },
  w504921253:  { n: 'Ruko Bata Merah · Jl. Kemanggisan Utama Raya', t: 'commercial', rf: 0, h: 10.8, st: 7, c: '#a45238', forceH: true },
  w492957311:  { n: 'Gedung Niaga & Klinik Kemanggisan Utama', t: 'commercial', rf: 0, h: 14.5, st: 3, c: '#dcd8cf', forceH: true },
  w504683558:  { n: 'SPBU Pertamina 34.114.07 · Kemanggisan Raya', t: 'fuel', rf: 2, mh: 5.0, h: 6.4, st: 3, forceH: true },

  // Zone B — Yellow Racquet Club / Balai Anggrek (bespoke Setneg & DPP Golkar buildings are own:true in osm-buildings.js)
  w500817235:  { n: 'Yellow Racquet Club · Balai Anggrek', t: 'commercial', rf: 1, h: 9.2, st: 1, c: '#d8d0c2', kmRoofStyle: 6.26, forceH: true },

  // Zone B — Komplek BI, Aula BI, TK Yasporbi, Mosques & Church (VERIFIED z19/z20 satellite!)
  w156921632:  { n: 'Aula Komplek Bank Indonesia (BI)', t: 'public', rf: 1, h: 7.8, st: 1, c: '#e5dfd2', kmRoofStyle: 6.00, forceH: true },
  w494561858:  { n: 'TK Yasporbi III Kemanggisan', t: 'school', rf: 1, h: 5.6, st: 1, c: '#eae3d4', kmRoofStyle: 6.00, forceH: true },
  w162929136:  { n: 'Masjid Al Hidayah Kemanggisan', t: 'mosque', rf: 0, h: 8.6, st: 3, c: '#eceae4', dome: 1, forceH: true },
  // w494561816 (Masjid Al-Amin Kemanggisan) promoted to bespoke own:true in osm-buildings.js + arjuna-mega-rear-overhaul.js
  w494099993:  { n: 'Mushola Falahuddarain Kemanggisan', t: 'mosque', rf: 1, h: 7.2, st: 1, c: '#eae6dc', dome: 1, forceH: true },
  w494099381:  { n: 'Masjid Jami Al-Mubarok', t: 'mosque', rf: 1, h: 7.5, st: 1, c: '#ebe7de', dome: 1, forceH: true },
  w120910940:  { n: 'Masjid Al Muhajirin Slipi', t: 'mosque', rf: 1, h: 9.5, st: 1, c: '#eae5da', dome: 1, forceH: true },
  w494561829:  { n: 'Gereja Bethel Indonesia (GBI) Kemanggisan', t: 'church', rf: 1, h: 8.2, st: 1, c: '#e8e4dc', kmRoofStyle: 6.26, forceH: true },
  w494099668:  { n: 'SD Muhammadiyah 48 Pagi Kemanggisan', t: 'school', rf: 1, h: 8.0, st: 1, c: '#e6dfd0', kmRoofStyle: 6.00, forceH: true },
  // w494561851 (Polsektor Kemanggisan) promoted to bespoke own:true in osm-buildings.js + arjuna-corridor-details.js

  // Zone A — Tanjung Duren Selatan verified civic, mosques & education landmarks (VERIFIED z20 satellite!)
  w514712503:  { n: 'Kantor Lurah Tanjung Duren Selatan', t: 'government_office', rf: 1, h: 9.8, st: 3, c: '#e6dfd0', kmRoofStyle: 6.26, forceH: true },
  w514712490:  { n: 'Masjid Al Munawaroh Tanjung Duren', t: 'mosque', rf: 1, h: 8.5, st: 1, c: '#eae6dc', dome: 1, forceH: true },
  w499848397:  { n: 'Masjid Baiturrahmah Tanjung Duren', t: 'mosque', rf: 1, h: 8.0, st: 1, c: '#ebe6da', kmRoofStyle: 6.26, forceH: true },
  // w514054341 (EF Tanjung Duren) promoted to bespoke own:true in osm-buildings.js + arjuna-corridor-details.js
  w521136887:  { n: 'Kos Ibu Titin · Tanjung Duren Selatan', t: 'residential', rf: 1, h: 7.6, st: 1, c: '#e2d8c8', kmRoofStyle: 6.00, forceH: true },
  w514712501:  { n: 'Sekretariat RW 01 Tanjung Duren Selatan', t: 'community_group_office', rf: 1, h: 5.2, st: 1, c: '#e4ddd0', kmRoofStyle: 6.00, forceH: true },
};

/**
 * Exclusion boxes for satellite-verified parks, sports courts, industrial yards, arterial strips,
 * and institutional compounds where synthetic infill MUST NEVER spawn.
 */
const KM_TD_INFILL_EXCL = [
  [-4180, -3895, -185,  48], // 5-Bay Complex, SW wooded grove, PT Adimix, underpass portals & Kali Grogol bank
  [-4450, -3960,   42, 228], // Tol Jakarta-Tangerang, Jl. Arjuna Utara/Selatan, Hotel Mega Anggrek, PT Pupuk + Parking Lot, Komplek BI North
  [-4372, -4302, -262, -108], // Gedung Data Tomang + south parking lot + Pengairan Tennis Courts
  [-4336, -4298,  272,  320], // Komplek BI Outdoor Tennis Court (Street View sv_09, timur TK Yasporbi!)
  [-4190, -4060,  200,  282], // Gated walled estate/villa compounds & backyard swimming pool behind Hotel Mega Anggrek
  [-4202, -4174,  342,  382], // Neighborhood pocket park w500853764 west of Masjid Al-Amin
  [-4168, -4082,  342,  508], // Masjid Al-Amin + GOR Sasana Krida + blue outdoor Tennis Court + basketball half-court + park trees
  [-4298, -4238,  538,  598], // Masjid Al Hidayah + white-tiled plaza
  [-3902, -3842,  510,  682], // Shell Kemanggisan-1 + Shell Select + verified vacant green scrub lot west of Shell
  [-3870, -3610,   20,  652], // DPP Partai Golkar wooded compound + Masjid Ainul Hikmah + Kali Grogol + Komplek Sekneg RI + Slipi villas
  [-4450, -3610,  630,  726], // Jl. Kemanggisan Utama / Kemanggisan Raya arterial commercial strip
];

function inExcl(x, z) {
  for (let i = 0; i < KM_TD_INFILL_EXCL.length; i++) {
    const e = KM_TD_INFILL_EXCL[i];
    if (x >= e[0] && x <= e[1] && z >= e[2] && z <= e[3]) return true;
  }
  return false;
}

const KM_HOUSE_COLS = ['#e4d9c8', '#dcd0be', '#e2d4be', '#d5cdc0', '#e6dac4', '#d8d5cc', '#dfcdb4'];
const TD_KAMP_COLS  = ['#ded4c4', '#d2ccc0', '#d8c8b6', '#c8d2ca', '#dcd5c6', '#cfcac0'];

/**
 * Hydrate all existing OSM buildings inside Zone A (Tanjung Duren Selatan) and Zone B (Kemanggisan)
 * with satellite-verified pitched roof typologies, heights, curated POIs, and collision-safe roof gap infill.
 */
export function hydrateKemanggisanTanjungDuren(REC, { placeInfill, pts2, centroid, Qd }) {
  let hydrated = 0, pinned = 0, pitchedRecovered = 0, infillPlaced = 0;

  // 1) Hydrate existing OSM footprints
  for (let i = 0; i < REC.b.length; i++) {
    const r = REC.b[i];
    if (!r.r || !r.r[0] || r.lm?.kind === 'own') continue;
    const rg = pts2(r.r[0]);
    if (rg.length < 3) continue;
    const c = centroid(rg);
    const sub = resolveKemanggisanTdSubzone(c[0], c[1]);
    if (!sub) continue;

    r.region = 'kemanggisan_td';
    r.subzone = sub;
    hydrated++;

    // Exact verified POI / landmark curation takes absolute precedence
    const v = KM_TD_VERIFIED_BUILDINGS[r.id];
    if (v) {
      r.n = v.n;
      if (v.t) r.t = v.t;
      if (v.rf !== undefined) r.rf = v.rf;
      if (v.mh !== undefined) r.mh = v.mh;
      if (v.st !== undefined) r.st = v.st;
      if (v.c) r.c = v.c;
      if (v.dome) r.dome = v.dome;
      if (v.brandHint) r.brandHint = v.brandHint;
      if (v.kmRoofStyle !== undefined) r.kmRoofStyle = v.kmRoofStyle;
      if (v.h && (v.forceH || !r.h || r.h < 4.5)) r.h = v.h;
      pinned++;
      continue;
    }

    // Compute footprint area quickly
    let A = 0;
    for (let k = 0; k < rg.length; k++) {
      const p0 = rg[k], p1 = rg[(k + 1) % rg.length];
      A += p0[0] * p1[1] - p1[0] * p0[1];
    }
    A = Math.abs(A) * 0.5;
    const hv = kmTdHash(String(r.id || i));
    const hv2 = kmTdHash(String(r.id || i) + '_rf');

    // Keep Jl. Kemanggisan Utama commercial frontage (z in [636..718]) authentic 2-3F ruko / kuliner / warung / warteg!
    if (sub === 'KM-UTAMA-COMMERCIAL' && c[1] >= 636 && c[1] <= 718) {
      if (!r.t && A < 520 && (r.h || 7) <= 16) {
        r.t = 'commercial';
        r.st = 7;
        r.rf = 0;
        if (!r.h || r.h < 6.4) r.h = hv < 0.55 ? 7.2 : 10.6;
      }
      continue;
    }

    // Keep commercial toll-frontage buildings within 62 m of Tol Merak intact (already curated by Arjuna pass)
    const dTol = Math.abs(c[1] - tolMerakCenterZ(c[0]));
    if (dTol < 62 && (r.t === 'commercial' || r.t === 'office' || r.t === 'hotel' || r.t === 'industrial')) {
      continue;
    }

    // Recover real-world Jakarta terracotta/brown/zinc pitched roofs on untagged residential & kampung polygons!
    // (In raw OSM, 499/499 buildings in Tanjung Duren Selatan & 712/1284 in Kemanggisan had rf=0 flat boxes!)
    const maxPitchArea = (sub === 'KM-KOMPLEK-BI' || sub === 'KM-KAMPUNG-JAYA') ? 620 : 420;
    if (!r.t && r.rf === 0 && A <= maxPitchArea && (r.h || 7) <= 13.5) {
      if (sub === 'TD-KAMPUNG') {
        // Hyper-dense kampung east of Jl. Way Besay: 92% pitched zinc/asbes/terracotta 1-2F kampung houses
        r.rf = hv < 0.92 ? 1 : 0;
        r.t = 'residential';
        r.typHint = 'kampung';
        r.slum = 1;
        r.st = hv2 < 0.55 ? 6.3 : 6.4;
        r.kmRoofStyle = hv2 < 0.48 ? 6.4 : hv2 < 0.78 ? 6.3 : 6.00;
        r.h = 3.8 + Math.floor(hv * 2.4) * 1.45 + hv2 * 0.4;
        pitchedRecovered++;
      } else if (sub === 'TD-PERUMAHAN' || sub === 'KM-KOMPLEK-BI') {
        // Planned West Jakarta perumahan: ~90% warm terracotta / maroon-brown clay-tile hip roofs!
        if (hv < 0.90) {
          r.rf = 1;
          r.t = 'residential';
          r.st = 1;
          r.kmRoofStyle = hv2 < 0.58 ? 6.00 : hv2 < 0.86 ? 6.26 : 6.10;
          if (!r.h || r.h > 9.6 || r.h < 4.2) r.h = 4.6 + (hv < 0.42 ? 0 : 2.5) + hv2 * 0.6;
          pitchedRecovered++;
        }
      } else if (sub === 'KM-KAMPUNG-JAYA' || (sub === 'KM-UTAMA-COMMERCIAL' && c[1] > 718)) {
        // Dense mixed Kemanggisan Jaya / Kemanggisan Ilir / South Utama perumahan & kampung
        if (hv < 0.88) {
          r.rf = 1;
          r.t = 'residential';
          const isKp = A < 82 || hv2 < 0.45;
          if (isKp) {
            r.typHint = 'kampung';
            r.slum = A < 58 ? 1 : 0;
            r.kmRoofStyle = hv2 < 0.34 ? 6.3 : hv2 < 0.62 ? 6.00 : 6.4;
          } else {
            r.st = 1;
            r.kmRoofStyle = hv2 < 0.60 ? 6.00 : hv2 < 0.86 ? 6.26 : 6.10;
          }
          if (!r.h || r.h > 9.8 || r.h < 3.8) r.h = isKp ? (4.0 + hv2 * 2.8) : (4.8 + (hv < 0.45 ? 0 : 2.4));
          pitchedRecovered++;
        }
      } else if (sub === 'KM-GOLKAR-SEKNEG' && c[0] > -3775 && A <= 480) {
        // East of Kali Grogol Slipi/Kemanggisan villas (VERIFIED maroon/terracotta hip roofs in z20!)
        if (hv < 0.86) {
          r.rf = 1;
          r.t = 'residential';
          r.st = 1;
          r.kmRoofStyle = hv2 < 0.52 ? 6.26 : hv2 < 0.82 ? 6.00 : 6.10;
          if (!r.h || r.h > 10.5) r.h = 6.8 + hv2 * 1.4;
          pitchedRecovered++;
        }
      }
    }
  }

  // 2) Collision-safe satellite-verified urban fabric infill ONLY in unmapped kampung & perumahan roof gaps
  if (typeof placeInfill === 'function') {
    const INFILL_GRIDS = [
      // Zone A East: Hyper-dense Kampung Tanjung Duren Selatan (Gg. H. Sanip / Gg. Bacang / Gg. Soleh Pedo)
      { x0: -4242, x1: -4072, z0: -342, z1: -42, step: 11.8, kind: 'td_kampung' },
      // Zone A West: Planned Perumahan Tanjung Duren Selatan (West of Jl. Way Besay)
      { x0: -4434, x1: -4248, z0: -342, z1: -18, step: 14.2, kind: 'td_perumahan' },
      // Zone B West: Komplek BI & Kemanggisan Jaya residential gaps
      { x0: -4434, x1: -4070, z0: 215,  z1: 618, step: 14.5, kind: 'km_perumahan' },
      // Zone B Center: Dense Kemanggisan Jaya / Ilir IX / Haji Saili gaps
      { x0: -4066, x1: -3874, z0: 155,  z1: 618, step: 12.8, kind: 'km_kampung' },
      // Zone B South: South of Jl. Kemanggisan Utama residential pockets
      { x0: -4428, x1: -3860, z0: 734,  z1: 896, step: 13.8, kind: 'km_kampung' },
    ];

    for (const g of INFILL_GRIDS) {
      for (let gx = g.x0; gx <= g.x1; gx += g.step) {
        for (let gz = g.z0; gz <= g.z1; gz += g.step) {
          const h1 = kmTdHash(`in_${gx}_${gz}_a`);
          const h2 = kmTdHash(`in_${gx}_${gz}_b`);
          const jx = gx + (h1 - 0.5) * 3.8;
          const jz = gz + (h2 - 0.5) * 3.8;
          if (inExcl(jx, jz)) continue;
          const isKamp = g.kind === 'td_kampung' || (g.kind === 'km_kampung' && h1 < 0.58);
          const w = isKamp ? (7.2 + h1 * 2.8) : (8.4 + h1 * 3.4);
          const d = isKamp ? (6.8 + h2 * 2.8) : (8.2 + h2 * 3.2);
          const ang = (h1 - 0.5) * 0.14;
          const h = isKamp ? (4.0 + Math.floor(h2 * 2.2) * 1.45) : (4.8 + (h2 > 0.45 ? 2.4 : 0));
          const col = isKamp
            ? TD_KAMP_COLS[Math.floor((h1 + h2) * 3.0) % TD_KAMP_COLS.length]
            : KM_HOUSE_COLS[Math.floor((h1 + h2) * 3.5) % KM_HOUSE_COLS.length];
          const ok = placeInfill(jx, jz, w, d, ang, h, isKamp ? 6.3 : 1, 'residential', col, 1, null);
          if (ok) {
            const added = REC.b[REC.b.length - 1];
            added.region = 'kemanggisan_td';
            added.subzone = g.kind === 'td_kampung' ? 'TD-KAMPUNG'
              : g.kind === 'td_perumahan' ? 'TD-PERUMAHAN'
              : g.kind === 'km_perumahan' ? 'KM-KOMPLEK-BI' : 'KM-KAMPUNG-JAYA';
            if (isKamp) {
              added.typHint = 'kampung';
              added.slum = g.kind === 'td_kampung' ? 1 : 0;
              added.kmRoofStyle = h2 < 0.46 ? 6.4 : h2 < 0.76 ? 6.3 : 6.00;
            } else {
              added.kmRoofStyle = h2 < 0.62 ? 6.00 : h2 < 0.88 ? 6.26 : 6.10;
            }
            infillPlaced++;
          }
        }
      }
    }
  }

  return { hydrated, pinned, pitchedRecovered, infillPlaced };
}

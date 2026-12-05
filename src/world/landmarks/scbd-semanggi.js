import * as THREE from 'three';
import { mkOfficialLogoMat, mountLogoFlushOnRing, mountLogoOnFrame } from './official-logos.js';
import { SCBD_ENV_CURATION, initScbdDistrictEnv } from './scbd-district-env.js';

/**
 * Jakarta Selatan Landmark Module B (Complete Photo- & Satellite-Verified SCBD Overhaul):
 * - Simpang Susun Semanggi: continuous dynamic LED parapet ribbons snapped to ALL 7 elevated turbine segments.
 * - SCBD 45-ha Financial Core (78+ `own: true` architectural landmarks — ZERO generic boxes, ZERO REC.p clipping!):
 *   * District 8 & ASHTA District 8: Treasury Tower (279.5m), The Langham (223m), Revenue Tower (130m),
 *     Prosperity Tower (205m), ASHTA District 8 Mall Complex (Melting Pot + Spac8 + Level 8 Garden),
 *     Infinity & Eternity (205m), Residence 8 A/B (188m), Office 8 (fixed 138m sculpted western tower +
 *     landscaped podium), Black Owl & Indonesia Eximbank.
 *   * Pacific Place + The Ritz-Carlton + One Pacific Place: unobstructed oval ribbed skylight dome +
 *     North Crescent Ballroom wing (fixed dome clipping!), SW Ritz-Carlton Tower (205m) + green H helipad,
 *     SE One Pacific Place Tower (190m), & West/East/North canopies.
 *   * Bursa Efek Indonesia (IDX / BEI): REC.p overlap skipped cleanly via LMSKIP, twin chamfered octagonal
 *     Prambanan granite+glass towers (140m), enclosed skybridge, 3 curved white sail-wings, & Daktronics LED ticker.
 *   * Core Skyscrapers & Podiums: Alila SCBD + boot-shaped pool podium, Equity Tower (DP Architects 3D diamond
 *     diagrid) + podium, Pacific Century Place / FWD Tower (Takenaka) + executive podium + west glass canopy,
 *     Sequis Tower (KPF 4 Banyan super-tubes + terraced green podiums) + Sequis Center, The Energy Building (KPF),
 *     Bapindo Plaza / Menara Mandiri pitched-roof atrium, Gedung Artha Graha (Mansard dome), Graha Niaga / CIMB Niaga.
 *   * Plus full SCBD District Realm via `scbd-district-env.js`: Habitat Park, SCBD Park Lot 6-8 (all 13 pavilions),
 *     Bengkel Space Lot 8, 18 Parc Place, Capital Residence (3 Prambanan crowns), Electronic City, The H Club,
 *     Apartemen Kusuma Candra, Élysée, Masjid Al-Kautsar, Sudirman Frontage (Plaza Asia, Menara Sudirman,
 *     Sudirman Mansion, Summitmas I, GrandLucky, Fairgrounds), Bundaran SCBD Monument, crosswalks, EV hubs & palms.
 */

export const SCBD_SEMANGGI_CURATION = {
  /* District 8 Skyscrapers */
  w513330873:  { n: 'Treasury Tower (District 8 SCBD)', h: 279.5, st: 2, t: 'office', own: true, note: 'Pencakar langit ikonik 57 lantai (279,5 m) di District 8 SCBD berfasad kaca perak-biru, 2 sabuk mekanikal gelap & mahkota bertingkat 3 + helipad.' },
  w513330871:  { n: 'The Langham, Jakarta (District 8)', h: 223, st: 2, t: 'hotel', own: true, note: 'Hotel & residensial mewah 65 lantai di District 8 SCBD berfasad pilaster batu sampanye Art-Deco & mahkota emas.' },
  w513330872:  { n: 'Revenue Tower (District 8 SCBD)', h: 130, st: 2, t: 'office', own: true, note: 'Menara perkantoran Grade-A 30 lantai berkaca perak-zamrud bersudut chamfer di gerbang timur laut District 8 SCBD.' },
  w498714774:  { n: 'Prosperity Tower (District 8)', h: 205, st: 2, t: 'office', own: true, note: 'Menara perkantoran 45 lantai berkaca gelap pewter-perunggu berpilaster vertikal di District 8 SCBD.' },
  w513330880:  { n: 'Infinity Apartment @ District 8', h: 205, st: 2, t: 'apartments', own: true, note: 'Menara residensial mewah 51 lantai di atas podium ASHTA District 8 berbingkai balkon putih vertikal.' },
  w513330878:  { n: 'Eternity Apartment @ District 8', h: 205, st: 2, t: 'apartments', own: true, note: 'Menara residensial kembar 51 lantai di sudut tenggara ASHTA District 8.' },
  w513330874:  { n: 'Residence 8 @ Senopati Tower A', h: 188, st: 2, t: 'apartments', own: true, note: 'Menara hunian premium Senopati bergaya East-Meets-West berbingkai travertine krem & kaca perunggu.' },
  w513330875:  { n: 'Residence 8 @ Senopati Tower B', h: 188, st: 2, t: 'apartments', own: true, note: 'Menara kembar selatan Residence 8 @ Senopati menghadap koridor Senopati.' },
  w513330876:  { n: 'Office 8 SCBD', h: 138, st: 2, t: 'office', own: true, note: 'Menara perkantoran 32 lantai berkaca biru-perak berpotongan ramping di sudut barat laut podium taman Office 8 Senopati.' },

  /* Pacific Place + The Ritz-Carlton + One Pacific Place (100% Fixed Dome & Twin South Towers!) */
  w125583159:  { n: 'Pacific Place Mall SCBD', h: 30.5, st: 2, t: 'mall', own: true, note: 'Mal flagship mewah 6 lantai berfasad batu kapur sampanye dengan kubah skylight kaca bundar-oval raksasa & taman atap.' },
  w1039442041: { n: 'The Ritz-Carlton Jakarta — North Ballroom Wing', h: 33.5, st: 2, t: 'hotel', own: true, note: 'Sayap lengkung utara & Grand Ballroom The Ritz-Carlton Jakarta, Pacific Place berkolonade batu kapur sampanye.' },
  w1244589747: { n: 'The Ritz-Carlton Jakarta, Pacific Place & Residences Tower', h: 205, st: 2, t: 'hotel', own: true, note: 'Menara utama 40 lantai (205 m) The Ritz-Carlton Jakarta berkaca perak-es, tulang punggung granit krem & Sky-Lobby Lantai 21.' },
  w1244589748: { n: 'One Pacific Place Office Tower', h: 190, st: 2, t: 'office', own: true, note: 'Menara perkantoran Grade-A 38 lantai (190 m) berkaca biru-toska & sirip aluminium perak di atas podium selatan Pacific Place.' },
  w1244589746: { n: 'The Ritz-Carlton Grand Drop-Off Canopy', h: 9, st: 2, t: 'hotel', own: true, note: 'Kanopi porte-cochère melengkung utara The Ritz-Carlton Jakarta, Pacific Place.' },
  w1505405302: { n: 'Pacific Place West Porte-Cochère', h: 6, st: 2, t: 'roof', own: true, note: 'Kanopi kaca-baja pintu barat Pacific Place Mall.' },
  w1506002548: { n: 'Pacific Place East Porte-Cochère', h: 6, st: 2, t: 'roof', own: true, note: 'Kanopi kaca-baja pintu timur Pacific Place Mall.' },

  /* Bursa Efek Indonesia (IDX / BEI) & Core SCBD Skyscrapers + Podiums */
  w228375370:  { n: 'Bursa Efek Indonesia (IDX / BEI)', h: 140, st: 1, t: 'commercial', own: true, note: 'Menara kembar oktagonal Prambanan granit-kaca (140 m), skybridge kaca, papan ticker LED melengkung & 3 patung layar putih ikonik.' },
  w227442906:  { n: 'Equity Tower SCBD', h: 220, st: 2, t: 'office', own: true, note: 'Menara perkantoran Grade-A 44 lantai (220 m) karya DP Architects berpola diagrid kristal berlian perunggu-gelap & mahkota miring.' },
  w1244589743: { n: 'Equity Tower Podium & Terrace', h: 15.5, st: 2, t: 'office', own: true, note: 'Podium granit gelap, lobi utama & teras taman atap Equity Tower SCBD.' },
  w122159999:  { n: 'The Energy Building SCBD', h: 217, st: 2, t: 'office', own: true, note: 'Menara kristal miring 43 lantai (217 m) karya KPF berfasad kaca perak-biru & brise-soleil perunggu hangat, atap bilah diagonal ikonik, kolom portal miring & totem monumen pintu masuk.' },
  w656621443:  { n: 'The Energy Arrival Pavilion (Soehanna Hall Annex)', h: 9.5, st: 2, t: 'commercial', own: true, note: 'Paviliun kedatangan & drop-off berkaca putih-perak dan kolom portal miring di kaki selatan The Energy Building.' },
  w656621444:  { n: 'The Energy Drop-Off Gatehouse Canopy', h: 5.8, st: 2, t: 'roof', own: true, note: 'Kanopi kantilever kedatangan kendaraan & gerbang keamanan di jalur masuk The Energy Building SCBD.' },
  w513514530:  { n: 'Sequis Tower SCBD', h: 206, st: 2, t: 'office', own: true, note: 'Menara LEED Platinum karya KPF berbentuk 4 bundel tabung pohon beringin bersirip peneduh surya gradasi & taman langit terasering.' },
  w656621440:  { n: 'Sequis Tower North Garden Podium', h: 12, st: 2, t: 'commercial', own: true, note: 'Podium taman terasering hijau di sisi barat laut Sequis Tower.' },
  w656621441:  { n: 'Sequis / Energy West Landscaped Podium', h: 15, st: 2, t: 'commercial', own: true, note: 'Podium komersial & taman penghubung koridor Sequis Tower – The Energy Building.' },
  w656621442:  { n: 'Sequis / Energy Courtyard Annex', h: 11.5, st: 2, t: 'commercial', own: true, note: 'Sayap podium halaman tengah antara Sequis Tower & The Energy Building.' },
  w122159930:  { n: 'Sequis Center SCBD', h: 42, st: 2, t: 'office', own: true, note: 'Gedung perkantoran modernis melengkung Sequis Center menghadap koridor Jl. Jend. Sudirman.' },
  w498714773:  { n: 'Pacific Century Place (FWD Tower) SCBD', h: 211, st: 2, t: 'office', own: true, note: 'Menara LEED Platinum 40 lantai (211 m) karya Takenaka + PDW berkaca perak-es, kantor pusat Citibank & mahkota FWD.' },
  w1244589742: { n: 'Pacific Century Place Executive Podium', h: 24, st: 2, t: 'office', own: true, note: 'Podium eksekutif berkaca jernih & dek klub kolam renang Pacific Century Place Lot 10.' },
  w943484447:  { n: 'Pacific Century Place West Arrival Canopy', h: 10.5, st: 2, t: 'roof', own: true, note: 'Kanopi drop-off kaca-baja melengkung di pelataran barat Pacific Century Place.' },
  w1244589744: { n: 'Alila SCBD Jakarta (Tower)', h: 120, st: 2, t: 'hotel', own: true, note: 'Hotel gaya hidup rancangan IAW (Bangkok) bergrid bilah aluminium tumpang-tindih & lounge atap Chāo Cháo.' },
  w513514528:  { n: 'Alila SCBD Podium, Vong Kitchen & Pool Deck', h: 15.5, st: 2, t: 'hotel', own: true, note: 'Podium berbentuk sepatu bot Alila SCBD dengan restoran Vong Kitchen & dek kolam renang resor atap.' },
  w114060789:  { n: 'Bapindo Plaza / Menara Mandiri Atrium & Podium', h: 31.5, st: 1, t: 'office', own: true, note: 'Podium & atrium beratap limasan gelap Bapindo Plaza di belakang menara kembar Menara Mandiri.' },
  w656621435:  { n: 'Menara Mandiri Central Atrium', h: 12, st: 1, t: 'office', own: true, note: 'Atrium kaca penghubung Menara Mandiri 1 & 2.' },
  w122152224:  { n: 'Gedung Artha Graha SCBD', h: 112, st: 1, t: 'office', own: true, note: 'Menara neoklasik granit abu-abu bermahkota kubah Mansard kaca perak & logo emas Bank Artha Graha Internasional.' },
  w521807756:  { n: 'Graha Niaga (Menara CIMB Niaga)', h: 110, st: 1, t: 'office', own: true, note: 'Menara perkantoran granit krem-perunggu CIMB Niaga menghadap Jl. Jend. Sudirman.' },
  w122159872:  { n: 'Graha Niaga South Annex', h: 22.8, st: 1, t: 'office', own: true, note: 'Sayap podium selatan Graha Niaga / CIMB Niaga Sudirman.' },
  w659806413:  { n: 'Menara Sentraya Blok M', h: 136, st: 2, t: 'office', own: true, note: 'Menara perkantoran 34 lantai berteras langit hijau & fasad kaca perak-biru di gerbang Blok M.' },

  /* Merge ALL SCBD District Env, ASHTA, Habitat Park, SCBD Park, East SCBD & Sudirman Frontage Curations! */
  ...SCBD_ENV_CURATION,
};

export function initScbdSemanggi(ctx) {
  const { frame, safeInset, hollowParapet, polyLimasan, edges, tris } = ctx.LK;
  const {
    LMK, ROADS, addDet, addFeat, archGlassPBR, archSolidPBR, box, cyl, ext,
    matAndesite, matCyanGlass, patch, rep, spireM, w1Bronze, w1Champ, w1PO, w1Pool, woodLM,
  } = ctx;

  /* CRITICAL FIX: Skip OSM REC.p generic extrusions of IDX Tower 1 (w176438166) & Tower 2 (w176438165)
     so they NEVER double-render or Z-fight inside our custom IDX twin towers! */
  if (ctx.LMSKIP) {
    ctx.LMSKIP.add('w176438165');
    ctx.LMSKIP.add('w176438166');
  }

  const scaleR = (rg, k) => {
    let sx = 0, sz = 0; for (const p of rg) { sx += p[0]; sz += p[1]; }
    sx /= rg.length; sz /= rg.length;
    return rg.map(p => [sx + (p[0] - sx) * k, sz + (p[1] - sz) * k]);
  };

  /* Exact edge-aligned orthogonal frame (length²-weighted mod-90° angle — ZERO PCA diagonal skew!) */
  const rectFrameOf = (ring, prefDir = null) => {
    let sx = 0, sy = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      if (l < 1.5) continue;
      const ang = Math.atan2(dz, dx);
      sx += Math.cos(4 * ang) * l * l;
      sy += Math.sin(4 * ang) * l * l;
    }
    let a0 = Math.atan2(sy, sx) * 0.25;
    if (prefDir) {
      let bestA = a0, bestDot = -1e9;
      const pl = Math.hypot(prefDir[0], prefDir[1]) || 1;
      const px = prefDir[0] / pl, pz = prefDir[1] / pl;
      for (let k = 0; k < 4; k++) {
        const ak = a0 + k * Math.PI * 0.5;
        const d = Math.cos(ak) * px + Math.sin(ak) * pz;
        if (d > bestDot) { bestDot = d; bestA = ak; }
      }
      a0 = bestA;
    }
    const ux = Math.cos(a0), uz = Math.sin(a0), vx = -uz, vz = ux;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) {
      const u = x * ux + z * uz, v = x * vx + z * vz;
      if (u < u0) u0 = u; if (u > u1) u1 = u;
      if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const uc = (u0 + u1) * 0.5, vc = (v0 + v1) * 0.5;
    const cx = uc * ux + vc * vx, cz = uc * uz + vc * vz;
    const fr = frame(cx, cz, a0);
    return Object.assign(fr, {
      u0: -(u1 - u0) * 0.5, u1: (u1 - u0) * 0.5,
      v0: -(v1 - v0) * 0.5, v1: (v1 - v0) * 0.5,
      L: u1 - u0, W: v1 - v0, hL: (u1 - u0) * 0.5, hW: (v1 - v0) * 0.5,
    });
  };

  /* ---------- Distinct Photo-Verified SCBD Architectural PBR Materials ---------- */
  const matSemLed = patch(new THREE.MeshStandardMaterial({ color: 0xffeef8, roughness: 0.18, emissive: 0x90b8ff, emissiveIntensity: 0.10 }), 'semLed2', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float _sPh = fract((vWPos.x + vWPos.z) * 0.007 - uTime * 0.05);
        vec3 _sCol = mix(vec3(1.35, 0.94, 0.42), vec3(0.72, 0.56, 1.45), 0.5 + 0.5 * sin(_sPh * 6.2831));
        totalEmissiveRadiance += _sCol * (0.04 + 1.55 * uNight); }`);
  });
  const matIdxTicker = patch(new THREE.MeshStandardMaterial({ color: 0x102a46, roughness: 0.16, emissive: 0x1e88e5, emissiveIntensity: 0.14 }), 'idxTkr', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float _tX = fract((vWPos.x - vWPos.z) * 0.14 + uTime * 0.25);
        float _tRow = step(0.18, fract(vWPos.y * 0.72));
        vec3 _tCol = mix(vec3(0.12, 0.92, 0.48), vec3(0.98, 0.72, 0.18), step(0.55, sin(_tX * 18.84)));
        totalEmissiveRadiance += _tCol * _tRow * (0.28 + 1.35 * uNight); }`);
  });
  const matScbdRimWarm = patch(new THREE.MeshStandardMaterial({ color: 0xfff4dd, roughness: 0.22, emissive: 0xffd78a, emissiveIntensity: 0.06 }), 'scbdRmW', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.32, 1.08, 0.72) * (0.03 + 1.25 * uNight);');
  });
  const matScbdRimCool = patch(new THREE.MeshStandardMaterial({ color: 0xdff5ff, roughness: 0.20, emissive: 0x70c8ff, emissiveIntensity: 0.06 }), 'scbdRmC', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.56, 1.02, 1.42) * (0.03 + 1.20 * uNight);');
  });
  const matScbdSilver  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.28, metalness: 0.68 }), 'scbdSlv3', { scale: 0.34, wetK: 0.16 });
  const matScbdWhite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeceae3, roughness: 0.42, metalness: 0.06 }), 'scbdWht3', { scale: 0.30, wetK: 0.20, floodK: 0.85 });
  const matScbdCream   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdfd1bc, roughness: 0.46, metalness: 0.06 }), 'scbdCrm3', { scale: 0.32, wetK: 0.20, floodK: 0.88 });
  const matScbdDark    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x20252e, roughness: 0.40, metalness: 0.54 }), 'scbdDk3',  { scale: 0.36, wetK: 0.20 });
  const matRoofMech    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.76, metalness: 0.14 }), 'scbdRfM',  { scale: 0.42, wetK: 0.22 });
  const matIdxGranite  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b8c7c, roughness: 0.50, metalness: 0.10 }), 'idxGrn3',  { scale: 0.34, wetK: 0.22 });
  const matArthaStone  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x868482, roughness: 0.52, metalness: 0.10 }), 'arthSt3',  { scale: 0.34, wetK: 0.22 });
  const matSlateRoof   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x383e48, roughness: 0.58, metalness: 0.18 }), 'bapSlt',   { scale: 0.36, wetK: 0.22 });

  /* Distinct Curtain-Glass Palettes (NO generic procedural colors!) */
  const matTreasGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3c5b75, roughness: 0.05, metalness: 0.24, ...w1PO }), 'trsGls3', { floorH: 4.1, bayW: 1.9, envBoost: 2.08, nightLit: 1.34 });
  const matIceGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x4f7892, roughness: 0.05, metalness: 0.22, ...w1PO }), 'iceGls3', { floorH: 4.0, bayW: 2.0, envBoost: 2.12, nightLit: 1.32 });
  const matRevGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2a606c, roughness: 0.06, metalness: 0.22, ...w1PO }), 'revGls3', { floorH: 4.0, bayW: 2.0, envBoost: 2.00, nightLit: 1.28 });
  const matPewterGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x283340, roughness: 0.06, metalness: 0.24, ...w1PO }), 'pwtGls3', { floorH: 4.0, bayW: 2.0, envBoost: 1.92, nightLit: 1.28 });
  const matBronzeGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2f2a27, roughness: 0.06, metalness: 0.26, ...w1PO }), 'brzGls3', { floorH: 4.0, bayW: 2.1, envBoost: 1.92, nightLit: 1.32 });
  const matIdxGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1d5468, roughness: 0.06, metalness: 0.20, ...w1PO }), 'idxGls2', { floorH: 3.9, bayW: 2.2, envBoost: 1.95, nightLit: 1.26 });
  const matEnergyGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x5684a3, roughness: 0.04, metalness: 0.28, ...w1PO }), 'nrgGls4', { floorH: 4.1, bayW: 1.5, envBoost: 2.38, nightLit: 1.34 });
  const matEnergyBrzG  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x5d5347, roughness: 0.07, metalness: 0.26, ...w1PO }), 'nrgBrz4', { floorH: 4.1, bayW: 1.4, envBoost: 1.92, nightLit: 1.24 });
  const matEnergyChar  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3a3631, roughness: 0.44, metalness: 0.26 }), 'nrgChr',  { scale: 0.34, wetK: 0.16 });
  const matBoomRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.36, metalness: 0.12 }), 'nrgRed',  { scale: 0.40, wetK: 0.14 });
  const matSequisGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2f687d, roughness: 0.05, metalness: 0.20, ...w1PO }), 'seqGls3', { floorH: 4.2, bayW: 2.1, envBoost: 2.06, nightLit: 1.34 });
  const matAlilaGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x243240, roughness: 0.06, metalness: 0.22, ...w1PO }), 'aliGls3', { floorH: 3.7, bayW: 2.0, envBoost: 1.92, nightLit: 1.50 });

  const matHeliPad   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.70, metalness: 0.10 }), 'scbdHeli',  { scale: 0.40, wetK: 0.20 });
  const matHeliGreen = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2b6e4e, roughness: 0.66, metalness: 0.06 }), 'scbdHelG',  { scale: 0.40, wetK: 0.20 });
  const matHeliLine  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6c848, roughness: 0.45, metalness: 0.08 }), 'scbdHeliY', { scale: 0.40, wetK: 0.16 });
  const matGreenTer  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x366d38, roughness: 0.88, metalness: 0.0 }),  'scbdGrn',   { scale: 0.46, wetK: 0.12 });

  /* ---------- Official Unique Building Logos via official-logos.js (ZERO generic placeholders!) ---------- */
  const dg = 0.28, ng = 1.92;
  const logoDistrict8    = mkOfficialLogoMat(ctx, 'district8',         { mode: 'fascia', bg: '#11151d', accent: '#dfc07a', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoTreasury     = mkOfficialLogoMat(ctx, 'treasury-tower',    { mode: 'fascia', bg: '#101824', accent: '#dfc07a', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoLangham      = mkOfficialLogoMat(ctx, 'langham',           { mode: 'fascia', bg: '#1b171c', accent: '#e5c8b5', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.08, padY: 0.14, dayGlow: dg, nightGain: ng });
  const logoRevenue      = mkOfficialLogoMat(ctx, 'revenue-tower',     { mode: 'fascia', bg: '#101d22', accent: '#70ceba', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoProsperity   = mkOfficialLogoMat(ctx, 'prosperity-tower',  { mode: 'fascia', bg: '#171514', accent: '#d8ae66', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoOffice8      = mkOfficialLogoMat(ctx, 'office8',           { mode: 'fascia', bg: '#101b28', accent: '#76c0ee', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoResidence8   = mkOfficialLogoMat(ctx, 'residence8',        { mode: 'fascia', bg: '#1a1612', accent: '#e8c888', wPx: 512, hPx: 160, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoPacificPlace = mkOfficialLogoMat(ctx, 'pacific-place',     { mode: 'fascia', bg: '#181410', accent: '#dfc07a', wPx: 512, hPx: 150, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoOnePP        = mkOfficialLogoMat(ctx, 'one-pacific-place', { mode: 'fascia', bg: '#0f1f30', accent: '#7accee', wPx: 512, hPx: 150, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoRitz         = mkOfficialLogoMat(ctx, 'ritz-carlton',      { mode: 'fascia', bg: '#121620', accent: '#d8b566', wPx: 512, hPx: 184, padX: 0.08, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoIdx          = mkOfficialLogoMat(ctx, 'idx',               { mode: 'badge-text', bg: '#122236', fg: '#ffffff', title: 'BURSA EFEK INDONESIA', sub: 'INDONESIA STOCK EXCHANGE', accent: '#e0b850', invertDarkToWhite: true, badgeFrac: 0.22, wPx: 512, hPx: 144, dayGlow: dg, nightGain: ng });
  const logoEquity       = mkOfficialLogoMat(ctx, 'equity-tower',      { mode: 'badge-text', bg: '#101824', fg: '#ffffff', title: 'EQUITY TOWER', sub: 'SCBD LOT 9 · JAKARTA', accent: '#4cb6ec', badgeFrac: 0.20, wPx: 512, hPx: 156, dayGlow: dg, nightGain: ng });
  const logoEnergyEntry  = mkOfficialLogoMat(ctx, 'the-energy-entry',  { mode: 'cutout', wPx: 256, hPx: 640, padX: 0.0, padY: 0.0, dayGlow: 0.24, nightGain: 1.55 });
  const logoEnergyDir    = mkOfficialLogoMat(ctx, 'the-energy-dir',    { mode: 'cutout', wPx: 320, hPx: 640, padX: 0.0, padY: 0.0, dayGlow: 0.24, nightGain: 1.55 });
  const logoSequis       = mkOfficialLogoMat(ctx, 'sequis',            { mode: 'fascia', bg: '#101c22', accent: '#00a896', invertDarkToWhite: true, wPx: 512, hPx: 170, padX: 0.08, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoFwd          = mkOfficialLogoMat(ctx, 'fwd',               { mode: 'fascia', bg: '#f8fafc', accent: '#ee7624', wPx: 512, hPx: 168, padX: 0.10, padY: 0.12, dayGlow: 0.22, nightGain: 1.75 });
  const logoCitibank     = mkOfficialLogoMat(ctx, 'citibank',          { mode: 'fascia', bg: '#f6f9fd', accent: '#003b70', wPx: 512, hPx: 150, padX: 0.08, padY: 0.14, dayGlow: 0.20, nightGain: 1.70 });
  const logoPcp          = mkOfficialLogoMat(ctx, 'pcp',               { mode: 'fascia', bg: '#101d2c', accent: '#9ad6f5', wPx: 512, hPx: 150, padX: 0.06, padY: 0.10, dayGlow: dg, nightGain: ng });
  const logoAlila        = mkOfficialLogoMat(ctx, 'alila',             { mode: 'fascia', bg: '#14171d', accent: '#e2e6ee', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.12, padY: 0.14, dayGlow: dg, nightGain: ng });
  const logoArthaGraha   = mkOfficialLogoMat(ctx, 'artha-graha',       { mode: 'fascia', bg: '#161a24', accent: '#d8b454', invertDarkToWhite: true, wPx: 512, hPx: 160, padX: 0.06, padY: 0.12, dayGlow: dg, nightGain: ng });
  const logoCimbNiaga    = mkOfficialLogoMat(ctx, 'cimb-niaga',        { mode: 'fascia', bg: '#f8f9fb', accent: '#d81e28', wPx: 512, hPx: 150, padX: 0.08, padY: 0.14, dayGlow: 0.20, nightGain: 1.70 });
  const logoMandiri      = mkOfficialLogoMat(ctx, 'mandiri',           { mode: 'fascia', bg: '#f6f9fd', accent: '#f2b824', wPx: 512, hPx: 150, padX: 0.08, padY: 0.12, dayGlow: 0.22, nightGain: 1.75 });

  /* Helper: razor-thin hollow perimeter cornice ring (NEVER fills roof interior with glowing neon!) */
  const hollowRim = (ring, y0, y1, outerSc = 0.96, innerSc = 0.91) => {
    const oR = scaleR(ring, outerSc), iR = scaleR(ring, innerSc);
    return ext([oR, [...iR].reverse()], y0, y1);
  };

  /* Helper: architectural dark mechanical roof + HVAC penthouse + razor-thin cornice LED ribbon */
  const addCleanCrown = (ring, cx, cz, H, parapetMat, rimMat, fid, opts = {}) => {
    const crownH = opts.crownH ?? 5.5;
    const oSc = opts.oSc ?? 0.95, iSc = opts.iSc ?? 0.87;
    LMK.put(parapetMat, hollowRim(ring, H - 0.5, H + crownH, oSc, iSc), fid);
    LMK.put(matRoofMech, ext([scaleR(ring, iSc + 0.01)], H - 0.5, H + 0.85), fid);
    LMK.put(matScbdDark, ext([scaleR(ring, 0.50)], H + 0.85, H + Math.min(4.0, crownH * 0.72)), fid);
    LMK.put(rimMat, hollowRim(ring, H + crownH - 0.42, H + crownH + 0.06, oSc + 0.006, oSc - 0.018), fid);
    if (opts.helipad) {
      LMK.put(opts.greenHeli ? matHeliGreen : matHeliPad, cyl(cx, cz, H + 0.85, 0.25, 10.2, 10.2, 24), fid);
      LMK.put(matHeliLine, new THREE.TorusGeometry(8.0, 0.24, 6, 28).rotateX(Math.PI * 0.5).translate(cx, H + 1.15, cz), fid);
    }
  };

  /* Helper: vertical architectural fins along the 4 edges of an edge-aligned frame */
  const addVerticalFins = (f, L, W, y0, y1, nU, nV, finMat, fid, thickness = 0.45, proj = 0.75) => {
    const h = y1 - y0;
    for (let i = 0; i < nU; i++) {
      const u = ((i / Math.max(1, nU - 1)) - 0.5) * L * 0.92;
      for (const sd of [-1, 1]) LMK.put(finMat, box(f, u, sd * (W * 0.5), y0, thickness, h, proj), fid);
    }
    for (let j = 0; j < nV; j++) {
      const v = ((j / Math.max(1, nV - 1)) - 0.5) * W * 0.92;
      for (const sd of [-1, 1]) LMK.put(finMat, box(f, sd * (L * 0.5), v, y0, proj, h, thickness), fid);
    }
  };

  /* Helper: TRUE polygon-edge-conforming vertical fins (works on hexagonal, L-shaped & curved rings with ZERO floating poles!) */
  const addEdgeFins = (ring, y0, y1, spacing, finMat, fid, thickness = 0.38, proj = 0.65) => {
    const h = y1 - y0;
    for (const e of edges(ring, 2.0)) {
      const n = Math.max(1, Math.floor(e.l / spacing));
      for (let k = 1; k < n; k++) {
        LMK.put(finMat, box(e.fr, (k / n) * e.l, 0, y0, thickness, h, proj), fid);
      }
    }
  };

  /* =========================================================================
     1) SIMPANG SUSUN SEMANGGI: CONTINUOUS CURVED LED PARAPET RIBBONS (ALL 7 TURBINE WAYS)
     ========================================================================= */
  {
    const semIds = new Set(['w28196854', 'w551564889', 'w506871878', 'w456934777', 'w525856264', 'w551564894', 'w506871877']);
    const fid = addFeat('m', { id: 'jaksel_semanggi_arches', n: 'Simpang Susun Semanggi', t: 'bridge', h: 14 }, [-1675, 3960], 16);
    const ledP = [], ledN = [];
    const pushLQ = (a, b, c, d) => {
      const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
      const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
      let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      for (const q of [a, b, c, a, c, d]) { ledP.push(q[0], q[1], q[2]); ledN.push(nx, ny, nz); }
    };
    for (const rd of ROADS) {
      if (!semIds.has(rd.r?.id) || !rd.yfn) continue;
      const pl = rd.pl, nv = pl.normals(), hw = (rd.r.w || 6.5) * 0.5 + 0.36;
      for (let i = 0; i < pl.p.length - 1; i++) {
        const a = pl.p[i], b = pl.p[i + 1], ya = rd.yfn(pl.c[i]), yb = rd.yfn(pl.c[i + 1]);
        if (Math.min(ya, yb) < 3.2) continue;
        const nA = nv[i], nB = nv[i + 1];
        for (const sd of [1, -1]) {
          const p0 = [a[0] + nA[0] * hw * sd, ya + 0.62, a[1] + nA[1] * hw * sd];
          const p1 = [b[0] + nB[0] * hw * sd, yb + 0.62, b[1] + nB[1] * hw * sd];
          const p2 = [b[0] + nB[0] * hw * sd, yb + 0.86, b[1] + nB[1] * hw * sd];
          const p3 = [a[0] + nA[0] * hw * sd, ya + 0.86, a[1] + nA[1] * hw * sd];
          if (sd > 0) pushLQ(p0, p1, p2, p3);
          else        pushLQ(p1, p0, p3, p2);
        }
      }
    }
    if (ledP.length) {
      const gLed = new THREE.BufferGeometry();
      gLed.setAttribute('position', new THREE.Float32BufferAttribute(ledP, 3));
      gLed.setAttribute('normal', new THREE.Float32BufferAttribute(ledN, 3));
      LMK.put(matSemLed, gLed, fid);
    }
  }

  /* =========================================================================
     2) DISTRICT 8 SCBD SKYSCRAPERS (FULL own:true + UNIQUE OFFICIAL LOGOS!):
        TREASURY TOWER (279.5 m), THE LANGHAM (223 m), REVENUE TOWER (130 m),
        PROSPERITY (205 m), INFINITY & ETERNITY (205 m above ASHTA podium),
        RESIDENCE 8 A/B (188 m), & OFFICE 8 (fixed sculpted western tower + podium!)
     ========================================================================= */
  addDet('w513330873', ({ fid, cx, cz, ring }) => {
    const rf = rectFrameOf(ring);
    const L = rf.L * 0.92, W = rf.W * 0.92;
    /* Podium kaca & batu gelap District 8 di dasar (y=-0.15..22 m) */
    LMK.put(matScbdDark,   ext([scaleR(ring, 1.00)], -0.15, 21.6), fid);
    LMK.put(matCyanGlass,  ext([scaleR(ring, 1.01)], 3.2, 18.5), fid);
    LMK.put(matScbdSilver, ext([scaleR(ring, 1.016)], 18.5, 22.1), fid);
    /* Shaft perak-biru dengan 2 sabuk mekanikal gelap cekung (persis Treasury Tower!) */
    LMK.put(matTreasGlass, ext([scaleR(ring, 0.93)], 21.5, 92.0), fid);
    LMK.put(matScbdDark,   ext([scaleR(ring, 0.89)], 92.0, 99.5), fid);
    LMK.put(matTreasGlass, ext([scaleR(ring, 0.93)], 99.5, 188.0), fid);
    LMK.put(matScbdDark,   ext([scaleR(ring, 0.89)], 188.0, 196.0), fid);
    LMK.put(matTreasGlass, ext([scaleR(ring, 0.93)], 196.0, 258.0), fid);
    addVerticalFins(rf, L, W, 22.0, 258.0, 10, 7, matScbdSilver, fid, 0.46, 0.92);
    /* Mahkota bertingkat 3 (wedding-cake finned setbacks!) + helipad bundar H + spire */
    LMK.put(matTreasGlass, ext([scaleR(ring, 0.86)], 258.0, 270.0), fid);
    LMK.put(matScbdSilver, hollowRim(ring, 257.6, 261.8, 0.94, 0.865), fid);
    LMK.put(matTreasGlass, ext([scaleR(ring, 0.78)], 270.0, 280.5), fid);
    LMK.put(matScbdSilver, hollowRim(ring, 269.6, 273.8, 0.87, 0.79), fid);
    addCleanCrown(ring, cx, cz, 280.5, matScbdSilver, matScbdRimWarm, fid, { crownH: 4.6, oSc: 0.79, iSc: 0.71, helipad: true });
    LMK.put(spireM, cyl(cx, cz, 282.5, 17.5, 0.28, 0.08, 8), fid);
    /* Official TREASURY TOWER crown logos (East, South, West) + DISTRICT 8 grand lobby podium logo! */
    for (const [dx, dz, tag] of [[1, 0, 'E'], [0, 1, 'S'], [-1, 0, 'W']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.94), cx, cz, dx, dz, 253.0, 24, 5.6, logoTreasury, {
        backing: { mat: matScbdDark, depth: 0.48, fid }, label: `Treasury Crown ${tag}`,
      });
    }
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.016), cx, cz, 1, 0, 20.2, 24, 5.4, logoDistrict8, {
      backing: { mat: matScbdDark, depth: 0.46, fid }, label: 'District 8 Podium East',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.016), cx, cz, 0, 1, 20.2, 24, 5.4, logoDistrict8, {
      backing: { mat: matScbdDark, depth: 0.46, fid }, label: 'District 8 Podium South',
    });
  });

  addDet('w513330871', ({ fid, cx, cz, ring }) => {
    /* THE LANGHAM, JAKARTA (223 m): champagne limestone Art-Deco pilasters + fluted bronze glass + gold stepped crown */
    const rf = rectFrameOf(ring), H = 223;
    LMK.put(matScbdCream,   ext([scaleR(ring, 0.99)], -0.15, 24.0), fid);
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.92)], 24.0, H - 7.0), fid);
    addVerticalFins(rf, rf.L * 0.91, rf.W * 0.91, 24.0, H - 6.0, 7, 7, matScbdCream, fid, 0.80, 1.05);
    for (let y = 32.0; y <= H - 10.0; y += 22.0) LMK.put(w1Champ, ext([scaleR(ring, 0.94)], y, y + 0.95), fid);
    addCleanCrown(ring, cx, cz, H - 7.0, w1Champ, matScbdRimWarm, fid, { crownH: 7.5, oSc: 0.94, iSc: 0.85 });
    for (const [dx, dz, tag] of [[0, -1, 'N'], [1, 0, 'E'], [-1, 0, 'W']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.945), cx, cz, dx, dz, H - 3.2, 22, 5.2, logoLangham, {
        backing: { mat: matScbdDark, depth: 0.44, fid }, label: `The Langham ${tag}`,
      });
    }
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.992), cx, cz, 0, -1, 18.5, 20, 4.6, logoLangham, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'The Langham Lobby N',
    });
  });

  addDet('w513330872', ({ fid, cx, cz, ring }) => {
    /* REVENUE TOWER (130 m — NEW own:true!): sleek silver-emerald curtain wall + chamfered corner fins */
    const rf = rectFrameOf(ring), H = 130;
    LMK.put(matScbdDark,   ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matRevGlass,   ext([scaleR(ring, 0.93)], 16.0, H - 5.0), fid);
    addVerticalFins(rf, rf.L * 0.92, rf.W * 0.92, 16.0, H - 4.0, 7, 6, matScbdSilver, fid, 0.44, 0.78);
    for (let y = 24.0; y <= H - 8.0; y += 14.0) LMK.put(matScbdSilver, ext([scaleR(ring, 0.94)], y, y + 0.55), fid);
    addCleanCrown(ring, cx, cz, H - 5.0, matScbdSilver, matScbdRimCool, fid, { crownH: 5.4, oSc: 0.945, iSc: 0.86 });
    for (const [dx, dz, tag] of [[0, -1, 'N'], [1, 0, 'E']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.95), cx, cz, dx, dz, H - 2.2, 20, 4.8, logoRevenue, {
        backing: { mat: matScbdDark, depth: 0.42, fid }, label: `Revenue Tower ${tag}`,
      });
    }
  });

  addDet('w498714774', ({ fid, cx, cz, ring }) => {
    /* PROSPERITY TOWER (205 m): dark smoky pewter-bronze curtain wall + vertical piers + mid mechanical notch */
    const rf = rectFrameOf(ring), H = 205;
    LMK.put(matScbdDark,    ext([scaleR(ring, 0.98)], -0.15, 20.0), fid);
    LMK.put(matPewterGlass, ext([scaleR(ring, 0.92)], 20.0, 122.0), fid);
    LMK.put(matScbdDark,    ext([scaleR(ring, 0.885)], 122.0, 129.0), fid);
    LMK.put(matPewterGlass, ext([scaleR(ring, 0.92)], 129.0, H - 5.5), fid);
    addVerticalFins(rf, rf.L * 0.91, rf.W * 0.91, 20.0, H - 5.0, 7, 6, w1Bronze, fid, 0.52, 0.85);
    for (let y = 28.0; y <= H - 10.0; y += 16.0) LMK.put(matScbdSilver, ext([scaleR(ring, 0.932)], y, y + 0.55), fid);
    addCleanCrown(ring, cx, cz, H - 5.5, w1Bronze, matScbdRimWarm, fid, { crownH: 6.0, oSc: 0.94, iSc: 0.85 });
    for (const [dx, dz, tag] of [[1, 0, 'E'], [0, 1, 'S'], [0, -1, 'N']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.945), cx, cz, dx, dz, H - 2.4, 22, 5.2, logoProsperity, {
        backing: { mat: matScbdDark, depth: 0.44, fid }, label: `Prosperity ${tag}`,
      });
    }
  });

  /* INFINITY & ETERNITY APARTMENT @ DISTRICT 8 (205 m each, rising cleanly above ASHTA District 8 podium!) */
  for (const [id, tag] of [['w513330880', 'Infinity'], ['w513330878', 'Eternity']]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      const rf = rectFrameOf(ring), H = 205;
      /* Seamless ASHTA travertine-and-glass retail podium base (y=-0.15..20 m) */
      LMK.put(matScbdWhite,   ext([scaleR(ring, 1.00)], -0.15, 20.0), fid);
      LMK.put(matIceGlass,    ext([scaleR(ring, 1.006)], 1.6, 17.5), fid);
      LMK.put(matScbdWhite,   ext([scaleR(ring, 1.015)], 18.8, 20.4), fid);
      /* Refined luxury residential glass shaft with crisp vertical architectural concrete piers & recessed balconies */
      LMK.put(matPewterGlass, ext([scaleR(ring, 0.90)], 20.0, H - 6.0), fid);
      addVerticalFins(rf, rf.L * 0.90, rf.W * 0.90, 20.0, H + 1.2, 6, 5, matScbdWhite, fid, 0.92, 1.15);
      for (let y = 26.0; y <= H - 8.0; y += 12.6) {
        LMK.put(matScbdWhite, ext([scaleR(ring, 0.935)], y, y + 0.82), fid);
      }
      addCleanCrown(ring, cx, cz, H - 6.0, matScbdWhite, matScbdRimWarm, fid, { crownH: 6.5, oSc: 0.94, iSc: 0.84 });
      if (tag === 'Eternity') {
        mountLogoFlushOnRing(ctx, scaleR(ring, 0.945), cx, cz, 0, 1, H - 2.6, 20, 4.8, logoDistrict8, {
          backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Eternity D8 South',
        });
      }
    });
  }

  /* RESIDENCE 8 @ SENOPATI TOWER A & B (188 m — East-Meets-West warm champagne travertine & bronze glass!) */
  for (const [id, isA] of [['w513330874', true], ['w513330875', false]]) {
    addDet(id, ({ fid, cx, cz, ring }) => {
      const rf = rectFrameOf(ring), H = 188;
      LMK.put(matScbdCream,   ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
      LMK.put(matBronzeGlass, ext([scaleR(ring, 0.90)], 16.0, H - 5.5), fid);
      addVerticalFins(rf, rf.L * 0.90, rf.W * 0.90, 16.0, H + 0.8, 5, 5, matScbdCream, fid, 0.95, 1.05);
      for (let y = 22.0; y <= H - 8.0; y += 10.5) {
        LMK.put(matScbdCream, ext([scaleR(ring, 0.93)], y, y + 0.78), fid);
      }
      addCleanCrown(ring, cx, cz, H - 5.5, matScbdCream, matScbdRimWarm, fid, { crownH: 6.2, oSc: 0.94, iSc: 0.84 });
      if (isA) {
        mountLogoFlushOnRing(ctx, scaleR(ring, 0.945), cx, cz, -1, 0, H - 2.4, 18, 4.4, logoResidence8, {
          backing: { mat: matScbdDark, depth: 0.40, fid }, label: 'Residence 8 West',
        });
      }
    });
  }

  addDet('w513330876', ({ fid, cx, cz, ring }) => {
    /* OFFICE 8 SCBD (FIXED! Was a giant fat 119x90m monolith — real Office 8 is a sleek 32F / 138m
       silver-blue tower ONLY on the western corner above a landscaped Senopati podium & pool deck!) */
    const rf = rectFrameOf(ring, [1, 0]);
    const podH = 15.5, towH = 138.0;
    /* Full-site landscaped Senopati podium (y=-0.15..15.5 m) */
    LMK.put(matScbdCream,  ext([scaleR(ring, 0.98)], -0.15, podH), fid);
    LMK.put(matIceGlass,   ext([scaleR(ring, 0.986)], 2.2, 12.2), fid);
    LMK.put(matScbdSilver, hollowParapet(ring, podH - 0.8, podH + 1.1, 0.0, 1.4), fid);
    LMK.put(matRoofMech,   ext([safeInset(ring, 1.3)], podH - 0.5, podH + 0.15), fid);
    /* Landscaped eastern podium rooftop garden & sky-pool (visible on Satellite Image 2!) */
    LMK.put(matGreenTer,   box(rf, +rf.L * 0.20, 0, podH + 0.16, rf.L * 0.42, 0.40, rf.W * 0.66), fid);
    LMK.put(w1Pool,        box(rf, +rf.L * 0.22, -rf.W * 0.12, podH + 0.48, 22.0, 0.18, 9.5), fid);
    /* Sleek sculpted silver-blue Office 8 Tower (44 x 28 m) rising strictly on the WESTERN corner (-u)! */
    const tDu = -rf.L * 0.24, tDv = 0, tL = Math.min(44.0, rf.L * 0.42), tW = Math.min(30.0, rf.W * 0.42);
    const [tx, tz] = rf.P(tDu, tDv);
    const tf = frame(tx, tz, rf.a);
    LMK.put(matIceGlass,   box(tf, 0, 0, podH, tL, towH - podH - 4.0, tW), fid);
    addVerticalFins(tf, tL, tW, podH, towH - 4.0, 7, 5, matScbdSilver, fid, 0.42, 0.72);
    for (let y = podH + 8.0; y <= towH - 8.0; y += 11.5) {
      LMK.put(matScbdSilver, box(tf, 0, 0, y, tL + 0.7, 0.55, tW + 0.7), fid);
    }
    /* Beveled architectural silver crown + razor-thin perimeter cool LED rail + official OFFICE 8 logos! */
    LMK.put(matScbdSilver, box(tf, 0, 0, towH - 4.5, tL + 0.9, 5.2, tW + 0.9), fid);
    LMK.put(matRoofMech,   box(tf, 0, 0, towH + 0.5, tL * 0.78, 1.8, tW * 0.76), fid);
    for (const sd of [-1, 1]) {
      LMK.put(matScbdRimCool, box(tf, 0, sd * (tW * 0.5 + 0.32), towH + 0.62, tL + 1.0, 0.28, 0.36), fid);
      LMK.put(matScbdRimCool, box(tf, sd * (tL * 0.5 + 0.32), 0, towH + 0.62, 0.36, 0.28, tW + 1.0), fid);
    }
    mountLogoOnFrame(ctx, tf, 0, +(tW * 0.5 + 0.65), towH - 1.8, 20, 4.6, 0, logoOffice8, { mat: matScbdDark, depth: 0.42, fid, label: 'Office 8 South' });
    mountLogoOnFrame(ctx, tf, -(tL * 0.5 + 0.65), 0, towH - 1.8, 18, 4.4, -Math.PI * 0.5, logoOffice8, { mat: matScbdDark, depth: 0.42, fid, label: 'Office 8 West' });
    mountLogoOnFrame(ctx, tf, +(tL * 0.5 + 0.65), 0, towH - 1.8, 18, 4.4, +Math.PI * 0.5, logoOffice8, { mat: matScbdDark, depth: 0.42, fid, label: 'Office 8 East' });
    void cx; void cz;
  });

  /* =========================================================================
     3) PACIFIC PLACE MALL (w125583159), RITZ-CARLTON NORTH WING (w1039442041 —
        FIXED DOME COLLISION!), RITZ-CARLTON SW TOWER (w1244589747 — 205 m!),
        & ONE PACIFIC PLACE SE TOWER (w1244589748 — 190 m!)
     ========================================================================= */
  addDet('w125583159', ({ fid, cx, cz, ring }) => {
    const H = 30.5;
    LMK.put(matScbdCream, ext([scaleR(ring, 0.996)], -0.15, H - 1.2), fid);
    /* Luxury double-tier retail vitrine glazing & beveled champagne limestone cornice bands */
    LMK.put(matIceGlass,  ext([scaleR(ring, 1.002)], 3.2, 16.5), fid);
    LMK.put(w1Champ,      ext([scaleR(ring, 1.008)], 16.4, 18.8), fid);
    LMK.put(matIceGlass,  ext([scaleR(ring, 1.002)], 18.8, 25.4), fid);
    LMK.put(w1Champ,      hollowParapet(ring, H - 2.0, H + 1.35, 0.14, 1.8), fid);
    LMK.put(matRoofMech,  ext([safeInset(ring, 1.55)], H - 1.4, H - 0.25), fid);
    /* Landscaped rooftop garden terrace surrounding the UNOBSTRUCTED central circular skylight dome!
       Matches Satellite Image 4 & 5: green ring garden around the giant circular blue-glass dome at (-1953, 4544)! */
    const dx = -1953.0, dz = 4544.0;
    LMK.put(matGreenTer,  cyl(dx, dz, H - 0.20, 0.35, 36.5, 36.5, 32), fid);
    LMK.put(matScbdCream, cyl(dx, dz, H + 0.10, 0.65, 28.8, 28.2, 32), fid);
    const dome = new THREE.SphereGeometry(27.0, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.46)
      .scale(1.02, 0.38, 1.08).translate(dx, H + 0.45, dz);
    LMK.put(matCyanGlass, dome, fid);
    /* 12 radial structural steel dome ribs + glowing champagne cornice ring */
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI;
      const gRib = new THREE.TorusGeometry(27.2, 0.22, 6, 28, Math.PI).rotateY(a).scale(1.02, 0.38, 1.08).translate(dx, H + 0.48, dz);
      LMK.put(w1Champ, gRib.toNonIndexed(), fid);
    }
    LMK.put(w1Champ,        new THREE.TorusGeometry(28.0, 0.42, 8, 36).rotateX(Math.PI * 0.5).translate(dx, H + 0.65, dz), fid);
    LMK.put(matScbdRimWarm, new THREE.TorusGeometry(28.4, 0.18, 6, 36).rotateX(Math.PI * 0.5).translate(dx, H + 1.15, dz), fid);
    /* Iconic Green Circular H Helipad on SW Pacific Place roof (-1985, 4588 — exact match to Satellite Image 4!) */
    LMK.put(matHeliGreen, cyl(-1985.0, 4588.0, H - 0.10, 0.35, 11.2, 11.2, 24), fid);
    LMK.put(matHeliLine,  new THREE.TorusGeometry(8.8, 0.26, 6, 28).rotateX(Math.PI * 0.5).translate(-1985.0, H + 0.28, 4588.0), fid);
    LMK.put(matScbdWhite, box(frame(-1985.0, 4588.0, 0), -2.4, 0, H + 0.26, 0.9, 0.08, 7.2), fid);
    LMK.put(matScbdWhite, box(frame(-1985.0, 4588.0, 0), +2.4, 0, H + 0.26, 0.9, 0.08, 7.2), fid);
    LMK.put(matScbdWhite, box(frame(-1985.0, 4588.0, 0), 0, 0, H + 0.26, 4.8, 0.08, 0.9), fid);
    /* Official PACIFIC PLACE luxury gold signage on West, South (Jl. Tulodong Atas 2) & East facades! */
    for (const [dxL, dzL, tag] of [[-1, 0, 'West'], [0, 1, 'South'], [1, 0, 'East']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 1.012), cx, cz, dxL, dzL, 27.6, 29, 6.4, logoPacificPlace, {
        off: 0.42, backing: { mat: matScbdDark, depth: 0.50, fid }, label: `Pacific Place ${tag}`,
      });
    }
  });

  addDet('w1039442041', ({ fid, cx, cz, ring }) => {
    /* THE RITZ-CARLTON NORTH CRESCENT BALLROOM WING (FIXED! Stays at y=-0.15..33.5 m,
       curving gracefully north of Pacific Place dome with ZERO dome slicing! Champagne roof deck + pool!) */
    const rf = rectFrameOf(ring);
    const H = 33.5;
    LMK.put(matScbdCream,   ext([scaleR(ring, 0.992)], -0.15, H - 1.2), fid);
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.998)], 4.5, 22.0), fid);
    LMK.put(w1Champ,        ext([scaleR(ring, 1.004)], 22.0, 24.4), fid);
    LMK.put(w1Champ,        hollowParapet(ring, H - 1.8, H + 1.2, 0.10, 1.6), fid);
    /* Realistic champagne stone terrace + rooftop resort lap pool & planter borders (matching Satellite 4 & 5!) */
    LMK.put(matScbdCream,   ext([safeInset(ring, 1.8)], H - 1.2, H - 0.10), fid);
    LMK.put(w1Pool,         box(rf, 0, 0, H - 0.06, Math.min(24, rf.L * 0.42), 0.18, Math.min(10, rf.W * 0.26)), fid);
    LMK.put(matGreenTer,    box(rf, -rf.L * 0.28, 0, H - 0.06, Math.min(12, rf.L * 0.18), 0.35, Math.min(16, rf.W * 0.42)), fid);
    LMK.put(matScbdRimWarm, hollowRim(ring, H + 0.95, H + 1.30, 1.002, 0.975), fid);
    void cx; void cz;
  });

  addDet('w1244589746', ({ fid, cx, cz, ring }) => {
    /* The Ritz-Carlton Grand Curved North Porte-Cochère Canopy */
    LMK.put(matScbdCream,   ext([scaleR(ring, 0.98)], -0.15, 2.2), fid);
    LMK.put(matCyanGlass,   ext([scaleR(ring, 1.01)], 5.6, 7.2), fid);
    LMK.put(w1Champ,        ext([scaleR(ring, 1.02)], 7.1, 8.4), fid);
    LMK.put(matScbdRimWarm, hollowRim(ring, 8.2, 8.55, 1.02, 0.99), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.02), cx, cz, 0, -1, 7.6, 18, 4.4, logoRitz, {
      backing: { mat: matScbdDark, depth: 0.40, fid }, label: 'Ritz-Carlton North Drop-Off',
    });
  });

  for (const id of ['w1505405302', 'w1506002548']) {
    addDet(id, ({ fid, ring }) => {
      LMK.put(matCyanGlass, ext([scaleR(ring, 0.98)], 4.8, 5.6), fid);
      LMK.put(w1Champ,      hollowParapet(ring, 5.4, 6.2, 0.0, 0.65), fid);
    });
  }

  addDet('w1244589747', ({ fid, cx, cz, ring }) => {
    /* THE RITZ-CARLTON JAKARTA, PACIFIC PLACE & RESIDENCES SW TOWER (205 m, 40F!)
       Replaces generic OSM apartment grid! Twin-tier glacier-silver blade + warm limestone spine + Level 21 sky-lobby! */
    const rf = rectFrameOf(ring), H = 205.0;
    const L = rf.L, W = rf.W;
    LMK.put(matScbdCream, box(rf, 0, 0, -0.15, L * 1.02, 30.5, W * 1.02), fid);
    LMK.put(matIceGlass,  box(rf, 0, 0, 30.5, L * 0.96, 74.0, W * 0.94), fid);
    /* Iconic Level 21 Ritz-Carlton Sky-Lobby recessed warm-lit notch! */
    LMK.put(matScbdDark,  box(rf, 0, 0, 104.5, L * 0.90, 6.5, W * 0.88), fid);
    LMK.put(matScbdRimWarm, box(rf, 0, 0, 110.6, L * 0.96, 0.45, W * 0.96), fid);
    LMK.put(matIceGlass,  box(rf, 0, 0, 111.0, L * 0.96, H - 116.0, W * 0.94), fid);
    /* Warm champagne limestone central vertical spine & horizontal spandrel bands */
    LMK.put(matScbdCream, box(rf, 0, 0, 30.5, 5.8, H - 34.0, W * 1.01), fid);
    addVerticalFins(rf, L * 0.96, W * 0.94, 30.5, H - 5.0, 6, 4, matScbdSilver, fid, 0.42, 0.68);
    for (let y = 40.0; y <= H - 10.0; y += 16.0) {
      LMK.put(matScbdSilver, box(rf, 0, 0, y, L * 0.97, 0.55, W * 0.96), fid);
    }
    addCleanCrown(ring, cx, cz, H - 5.0, w1Champ, matScbdRimWarm, fid, { crownH: 6.8, oSc: 0.99, iSc: 0.86 });
    /* Official THE RITZ-CARLTON Lion & Crown logos flush on ALL 4 crown faces of the actual box shaft (zero wall burial!) */
    const rW = Math.min(26, L * 0.82), rW2 = Math.min(24, W * 0.82);
    mountLogoOnFrame(ctx, rf, 0, +(W * 0.485 + 0.56), H - 1.5, rW,  6.4, 0, logoRitz, { mat: matScbdDark, depth: 0.48, fid, label: 'Ritz-Carlton Crown S' });
    mountLogoOnFrame(ctx, rf, 0, -(W * 0.485 + 0.56), H - 1.5, rW,  6.4, Math.PI, logoRitz, { mat: matScbdDark, depth: 0.48, fid, label: 'Ritz-Carlton Crown N' });
    mountLogoOnFrame(ctx, rf, +(L * 0.495 + 0.56), 0, H - 1.5, rW2, 6.4, +Math.PI * 0.5, logoRitz, { mat: matScbdDark, depth: 0.48, fid, label: 'Ritz-Carlton Crown E' });
    mountLogoOnFrame(ctx, rf, -(L * 0.495 + 0.56), 0, H - 1.5, rW2, 6.4, -Math.PI * 0.5, logoRitz, { mat: matScbdDark, depth: 0.48, fid, label: 'Ritz-Carlton Crown W' });
  });

  addDet('w1244589748', ({ fid, cx, cz, ring }) => {
    /* ONE PACIFIC PLACE OFFICE TOWER SE TOWER (190 m, 38F!)
       Replaces generic OSM apartment grid! Sleek turquoise-silver corporate office curtain wall! */
    const rf = rectFrameOf(ring), H = 190.0;
    const L = rf.L, W = rf.W;
    LMK.put(matScbdCream, box(rf, 0, 0, -0.15, L * 1.02, 30.5, W * 1.02), fid);
    LMK.put(matTreasGlass, box(rf, 0, 0, 30.5, L * 0.96, H - 35.5, W * 0.94), fid);
    addVerticalFins(rf, L * 0.96, W * 0.94, 30.5, H - 5.0, 8, 5, matScbdSilver, fid, 0.44, 0.72);
    for (let y = 38.0; y <= H - 10.0; y += 14.0) {
      LMK.put(matScbdSilver, box(rf, 0, 0, y, L * 0.97, 0.50, W * 0.96), fid);
    }
    addCleanCrown(ring, cx, cz, H - 5.0, matScbdSilver, matScbdRimCool, fid, { crownH: 6.4, oSc: 0.99, iSc: 0.86 });
    const oW = Math.min(26, L * 0.82), oW2 = Math.min(24, W * 0.82);
    mountLogoOnFrame(ctx, rf, 0, +(W * 0.485 + 0.56), H - 1.4, oW,  6.0, 0, logoOnePP, { mat: matScbdDark, depth: 0.48, fid, label: 'One Pacific Place S' });
    mountLogoOnFrame(ctx, rf, 0, -(W * 0.485 + 0.56), H - 1.4, oW,  6.0, Math.PI, logoOnePP, { mat: matScbdDark, depth: 0.48, fid, label: 'One Pacific Place N' });
    mountLogoOnFrame(ctx, rf, +(L * 0.495 + 0.56), 0, H - 1.4, oW2, 6.0, +Math.PI * 0.5, logoOnePP, { mat: matScbdDark, depth: 0.48, fid, label: 'One Pacific Place E' });
    mountLogoOnFrame(ctx, rf, -(L * 0.495 + 0.56), 0, H - 1.4, oW2, 6.0, -Math.PI * 0.5, logoOnePP, { mat: matScbdDark, depth: 0.48, fid, label: 'One Pacific Place W' });
  });

  /* =========================================================================
     4) BURSA EFEK INDONESIA (IDX / BEI — w228375370 — ZERO REC.p OVERLAP!)
        Podium miring granit-kaca + 3 patung layar putih + papan ticker LED Daktronics
        + Menara Kembar Oktagonal Prambanan (140 m) + Skybridge kaca 66 m + Logo IDX resmi!
     ========================================================================= */
  addDet('w228375370', ({ fid, cx, cz, ring, f }) => {
    LMK.put(matIdxGranite, ext([scaleR(ring, 0.99)], -0.15, 5.2), fid);
    LMK.put(matIdxGlass,   ext([scaleR(ring, 0.97)], 5.2, 17.8), fid);
    LMK.put(matIdxGranite, hollowParapet(ring, 17.5, 19.8, 0.0, 1.6), fid);
    LMK.put(matRoofMech,   ext([safeInset(ring, 1.4)], 17.4, 18.65), fid);
    /* Curved glowing IDX Daktronics digital financial ticker ribbon along podium cornice! */
    LMK.put(matIdxTicker,  hollowRim(ring, 15.2, 17.6, 0.982, 0.968), fid);
    /* 3 Patung Layar Putih Melengkung Ikonik di Fasad Depan Podium BEI */
    for (let k = -1; k <= 1; k++) {
      const gSail = new THREE.ConeGeometry(4.2, 12.2, 3);
      gSail.scale(0.28, 1.0, 1.0);
      gSail.rotateZ(-0.26);
      gSail.rotateY(f.ry);
      const [sx, sz] = f.P(k * 5.4, -35.0);
      gSail.translate(sx, 12.2, sz);
      LMK.put(matScbdWhite, gSail.toNonIndexed(), fid);
    }
    /* Menara Kembar BEI 1 & 2 (140 m) tepat di koordinat asli w176438166 & w176438165 (REC.p sudah di-skip!) */
    const t1 = [-2048.1, 4386.3], t2 = [-2087.2, 4469.1];
    const mx = (t1[0] + t2[0]) * 0.5, mz = (t1[1] + t2[1]) * 0.5;
    const dx = t2[0] - t1[0], dz = t2[1] - t1[1], span = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
    for (const [tx, tz] of [t1, t2]) {
      const tf = frame(tx, tz, ang);
      /* Chamfered octagonal silver-teal glass core + warm Prambanan granite corner piers */
      LMK.put(matIdxGlass,   cyl(tx, tz, 18.0, 114.0, 23.0, 22.4, 8), fid);
      LMK.put(matIdxGranite, box(tf, 0, 0, 18.0, 41.5, 114.0, 12.5), fid);
      LMK.put(matIdxGranite, box(tf, 0, 0, 18.0, 12.5, 114.0, 41.5), fid);
      for (let y = 30.0; y <= 126.0; y += 14.0) {
        LMK.put(matIdxGranite, cyl(tx, tz, y, 1.15, 23.6, 23.6, 8), fid);
      }
      /* Mahkota bertingkat piramida granit terinspirasi Candi Prambanan + jarum puncak */
      LMK.put(matIdxGranite,  cyl(tx, tz, 132.0, 4.2, 24.0, 21.5, 8), fid);
      LMK.put(matIdxGranite,  new THREE.ConeGeometry(23.2, 13.5, 8).rotateY(Math.PI / 8 - ang).translate(tx, 142.8, tz), fid);
      LMK.put(matScbdRimWarm, new THREE.TorusGeometry(22.6, 0.30, 6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8 - ang).translate(tx, 136.2, tz), fid);
      LMK.put(spireM, cyl(tx, tz, 149.2, 12.5, 0.26, 0.07, 8), fid);
    }
    /* Skybridge kaca bertingkat (y=65.5..75 m) menghubungkan Tower 1 & Tower 2 */
    const bFr = frame(mx, mz, ang);
    LMK.put(matIdxGranite,  box(bFr, 0, 0, 65.5, span * 0.68, 1.4, 14.8), fid);
    LMK.put(matIdxGlass,    box(bFr, 0, 0, 66.9, span * 0.66, 6.6, 13.8), fid);
    LMK.put(matIdxGranite,  box(bFr, 0, 0, 73.5, span * 0.68, 1.4, 14.8), fid);
    LMK.put(matScbdRimWarm, box(bFr, 0, 0, 74.75, span * 0.64, 0.28, 14.9), fid);
    /* Official IDX / Bursa Efek Indonesia logos on ALL 4 podium faces + crown signage on Twin Towers! */
    for (const [dxL, dzL, tag] of [[-1, 0, 'West'], [1, 0, 'East'], [0, 1, 'South'], [0, -1, 'North']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.992), cx, cz, dxL, dzL, 12.6, 26, 6.0, logoIdx, {
        off: 0.42, backing: { mat: matIdxGranite, depth: 0.48, fid }, label: `IDX / BEI ${tag}`,
      });
    }
    for (const [tx, tz] of [t1, t2]) {
      const tfLogo = frame(tx, tz, ang);
      mountLogoOnFrame(ctx, tfLogo, 0, 21.4, 126.0, 20, 5.2, 0, logoIdx, { mat: matIdxGranite, depth: 0.44, fid, label: 'IDX Tower SE' });
      mountLogoOnFrame(ctx, tfLogo, 0, -21.4, 126.0, 20, 5.2, Math.PI, logoIdx, { mat: matIdxGranite, depth: 0.44, fid, label: 'IDX Tower NW' });
    }
  });

  /* =========================================================================
     5) EQUITY TOWER (220 m + 3D DIAGRID + PODIUM), THE ENERGY (217 m),
        SEQUIS TOWER (206 m + PODIUMS) & SEQUIS CENTER, PACIFIC CENTURY PLACE /
        FWD TOWER (211 m + PODIUM + CANOPY), ALILA SCBD (120 m + BOOT PODIUM & POOL),
        BAPINDO PLAZA ATRIUM, ARTHA GRAHA (112 m), GRAHA NIAGA / CIMB NIAGA (110 m)
     ========================================================================= */
  addDet('w1244589743', ({ fid, cx, cz, ring }) => {
    /* EQUITY TOWER PODIUM (eliminates blank grey box!) */
    const H = 15.5;
    LMK.put(matScbdDark,    ext([scaleR(ring, 0.99)], -0.15, H), fid);
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.996)], 1.6, 12.4), fid);
    LMK.put(w1Bronze,       hollowParapet(ring, H - 0.8, H + 1.1, 0.0, 1.4), fid);
    LMK.put(matRoofMech,    ext([safeInset(ring, 1.2)], H - 0.5, H + 0.15), fid);
    LMK.put(matGreenTer,    ext([safeInset(ring, 5.5)], H + 0.15, H + 0.48), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.002), cx, cz, 1, 0, 13.8, 22, 5.2, logoEquity, {
      off: 0.40, backing: { mat: matScbdDark, depth: 0.46, fid }, label: 'Equity Podium East',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.002), cx, cz, 0, 1, 13.8, 22, 5.2, logoEquity, {
      off: 0.40, backing: { mat: matScbdDark, depth: 0.46, fid }, label: 'Equity Podium South',
    });
  });

  addDet('w227442906', ({ fid, cx, cz, ring }) => {
    /* EQUITY TOWER 220 m (DP Architects): dark bronze-charcoal glass + signature 3D DIAMOND / DIAGRID bracing! */
    const rf = rectFrameOf(ring), H = 220;
    const L = rf.L * 0.91, W = rf.W * 0.91;
    LMK.put(matScbdDark,    ext([scaleR(ring, 0.98)], -0.15, 18.0), fid);
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.92)], 18.0, 198.0), fid);
    /* Crisp horizontal bronze belt courses + 3D architectural X-diagrid crystal facets along the shaft! */
    for (let y = 26.0; y <= 194.0; y += 16.0) {
      LMK.put(w1Bronze, ext([scaleR(ring, 0.938)], y, y + 0.65), fid);
      const segH = 16.0;
      const diagLen = Math.hypot(L * 0.48, segH);
      const tilt = Math.atan2(L * 0.48, segH);
      for (const sd of [-1, 1]) {
        for (const sgn of [-1, 1]) {
          const gD = new THREE.BoxGeometry(0.42, diagLen, 0.68);
          gD.rotateZ(sgn * tilt); gD.rotateY(rf.ry);
          const [px, pz] = rf.P(0, sd * (W * 0.505));
          gD.translate(px, y + segH * 0.5, pz);
          LMK.put(matScbdSilver, gD, fid);
        }
        for (const sgn of [-1, 1]) {
          const gD2 = new THREE.BoxGeometry(0.68, diagLen, 0.42);
          gD2.rotateX(sgn * tilt); gD2.rotateY(rf.ry);
          const [px, pz] = rf.P(sd * (L * 0.505), 0);
          gD2.translate(px, y + segH * 0.5, pz);
          LMK.put(matScbdSilver, gD2, fid);
        }
      }
    }
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.84)], 198.0, 212.0), fid);
    LMK.put(matScbdDark,    ext([scaleR(ring, 0.76)], 212.0, H), fid);
    addCleanCrown(ring, cx, cz, H - 0.5, matScbdSilver, matScbdRimCool, fid, { crownH: 6.8, oSc: 0.78, iSc: 0.70 });
    const gSlant = new THREE.BoxGeometry(Math.min(34, rf.L * 0.72), 11.5, 14);
    gSlant.rotateZ(0.22); gSlant.rotateY(rf.ry); gSlant.translate(cx, H + 10.5, cz);
    LMK.put(matIdxGlass, gSlant, fid);
    LMK.put(spireM, cyl(cx, cz, H + 16.5, 14.0, 0.22, 0.06, 8), fid);
    /* Official EQUITY TOWER crystal + wordmark mounted cleanly ABOVE diagrid on ALL 4 attic faces! */
    for (const [dx, dz, tag] of [[1, 0, 'E'], [0, 1, 'S'], [-1, 0, 'W'], [0, -1, 'N']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.845), cx, cz, dx, dz, 206.5, 22, 5.8, logoEquity, {
        off: 0.48, backing: { mat: matScbdDark, depth: 0.48, fid }, label: `Equity Crown ${tag}`,
      });
    }
  });

  addDet('w122159999', ({ fid, cx, cz, ring }) => {
    /* THE ENERGY BUILDING 217 m (KPF + Atelier 6 — REBUILT 1:1 TO REAL ARCHITECTURE!):
       - Iconic sculpted SLOPED CRYSTALLINE BLADE rising diagonally from ~186 m (SW/South) up to
         a razor-sharp 223 m anodized-silver knife-edge crown peak at the North-East prow!
       - Broad reflective pale steel-sky-blue glass curtain wall with fine edge-conforming anodized
         silver vertical mullions (ZERO floating OBB fins!).
       - Shaded SW/West flank clad in warm champagne-bronze vertical brise-soleil louvers flush on
         the actual polygon edges.
       - Luminous bright-silver double-height glass lobby base with iconic ANGLED diagonal structural
         steel mega-columns framing the arrival forecourt (ZERO black box podium, ZERO crown logo!).
       - Authentic ground-level complimentary wayfinding monoliths ('The Energy / Entry ->' &
         'Visitor / Tenant' split directional pylon + security boom gate + circular palm island)! */
    const yBaseLobby = 15.0;
    const slopeDir = [0.251, -0.968]; /* SSW -> NNE peak axis matching KPF prow orientation */
    let sMin = 1e9, sMax = -1e9;
    for (const [px, pz] of ring) {
      const s = (px - cx) * slopeDir[0] + (pz - cz) * slopeDir[1];
      if (s < sMin) sMin = s;
      if (s > sMax) sMax = s;
    }
    const yRoofAt = (x, z) => {
      const s = (x - cx) * slopeDir[0] + (z - cz) * slopeDir[1];
      const t = Math.max(0, Math.min(1, (s - sMin) / Math.max(1, sMax - sMin)));
      return 184.0 + t * 34.0; /* 184 m SW/South -> 218 m NE/North roof deck */
    };
    const yBladeAt = (x, z) => {
      const s = (x - cx) * slopeDir[0] + (z - cz) * slopeDir[1];
      const t = Math.max(0, Math.min(1, (s - sMin) / Math.max(1, sMax - sMin)));
      return 190.0 + t * 35.0; /* Bright silver knife-edge crown parapet rises to 225 m peak! */
    };
    const pushOutwardQuad = (arr, a, b, y0A, y0B, y1A, y1B) => {
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const mx = (a[0] + b[0]) * 0.5 - cx, mz = (a[1] + b[1]) * 0.5 - cz;
      const out = mx * (-dz) + mz * dx >= 0;
      const p0 = out ? [a[0], y0A, a[1]] : [b[0], y0B, b[1]];
      const p1 = out ? [b[0], y0B, b[1]] : [a[0], y0A, a[1]];
      const p2 = out ? [b[0], y1B, b[1]] : [a[0], y1A, a[1]];
      const p3 = out ? [a[0], y1A, a[1]] : [b[0], y1B, b[1]];
      arr.push(p0, p1, p2, p0, p2, p3);
    };

    const rShaft = scaleR(ring, 0.96);
    const rInner = safeInset(rShaft, 1.45);
    const blueWalls = [], bronzeWalls = [], roofCap = [], crownOuter = [], crownInner = [], crownTop = [];

    /* 1) Sloped crystalline glass tower walls split cleanly into Silver-Blue Glass (E/NE/N/SE)
          and Warm Champagne-Bronze Louvered Flank (SW/W) — 100% flush to exact 8-vertex polygon! */
    for (let i = 0; i < rShaft.length; i++) {
      const a = rShaft[i], b = rShaft[(i + 1) % rShaft.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      let nx = -dz / l, nz = dx / l;
      const mx = (a[0] + b[0]) * 0.5 - cx, mz = (a[1] + b[1]) * 0.5 - cz;
      if (mx * nx + mz * nz < 0) { nx = -nx; nz = -nz; }
      const yA = yRoofAt(a[0], a[1]), yB = yRoofAt(b[0], b[1]);
      const isWarmFlank = (nx < -0.45); /* West / SW shaded brise-soleil flank */
      pushOutwardQuad(isWarmFlank ? bronzeWalls : blueWalls, a, b, yBaseLobby, yBaseLobby, yA, yB);
      /* Sloped rooftop mechanical terrace deck */
      const yC = yRoofAt(cx, cz);
      roofCap.push([cx, yC - 0.6, cz], [a[0], yA - 0.6, a[1]], [b[0], yB - 0.6, b[1]]);
      /* Bright anodized-silver angled crown blade parapet (rises higher on broad glass prow like KPF photo!) */
      const bExtraA = (nx > -0.25) ? 6.8 : 2.6;
      const bExtraB = (nx > -0.25) ? 6.8 : 2.6;
      const ybA = yA + bExtraA, ybB = yB + bExtraB;
      pushOutwardQuad(crownOuter, a, b, yA - 1.8, yB - 1.8, ybA, ybB);
      const ia = rInner[i], ib = rInner[(i + 1) % rInner.length];
      pushOutwardQuad(crownInner, ib, ia, yB - 1.8, yA - 1.8, ybB, ybA);
      crownTop.push([a[0], ybA, a[1]], [b[0], ybB, b[1]], [ib[0], ybB, ib[1]], [a[0], ybA, a[1]], [ib[0], ybB, ib[1]], [ia[0], ybA, ia[1]]);
    }
    if (blueWalls.length)   LMK.put(matEnergyGlass, tris(blueWalls), fid);
    if (bronzeWalls.length) LMK.put(matEnergyBrzG,  tris(bronzeWalls), fid);
    if (roofCap.length)     LMK.put(matRoofMech,    tris(roofCap), fid);
    if (crownOuter.length)  LMK.put(matScbdSilver,  tris(crownOuter), fid);
    if (crownInner.length)  LMK.put(matScbdDark,    tris(crownInner), fid);
    if (crownTop.length)    LMK.put(matScbdSilver,  tris(crownTop), fid);

    /* Subtle dark structural mechanical core recessed inside sloped roof well */
    LMK.put(matRoofMech, box(frame(cx, cz, -0.42), 0, 0, yRoofAt(cx, cz) - 6.0, 14.0, 7.0, 18.0), fid);

    /* 2) Edge-Conforming Vertical Mullions & Warm Champagne Brise-Soleil Louvers (ZERO floating sticks!) */
    for (const e of edges(rShaft, 3.0)) {
      const mx = (e.a[0] + e.b[0]) * 0.5 - cx, mz = (e.a[1] + e.b[1]) * 0.5 - cz;
      let nx = e.n[0], nz = e.n[1];
      if (mx * nx + mz * nz < 0) { nx = -nx; nz = -nz; }
      const isWarmFlank = (nx < -0.45);
      const step = isWarmFlank ? 2.1 : 2.9;
      const nF = Math.max(2, Math.floor(e.l / step));
      const finMat = isWarmFlank ? w1Champ : matScbdSilver;
      const finThick = isWarmFlank ? 0.34 : 0.24;
      const finProj = isWarmFlank ? 0.72 : 0.42;
      for (let k = 0; k <= nF; k++) {
        const frac = k / nF;
        const px = e.a[0] + (e.b[0] - e.a[0]) * frac;
        const pz = e.a[1] + (e.b[1] - e.a[1]) * frac;
        const topH = yRoofAt(px, pz) + (isWarmFlank ? 2.2 : 6.2);
        LMK.put(finMat, box(e.fr, frac * e.l, 0, yBaseLobby, finThick, topH - yBaseLobby, finProj), fid);
      }
      /* Recessed dark-steel vertical architectural spine slice along the East/SE narrow prow chamfer (matches Image 2 right edge!) */
      if (nx > 0.70 && nz > 0.15) {
        const spX = (e.a[0] + e.b[0]) * 0.5 + nx * 1.1;
        const spZ = (e.a[1] + e.b[1]) * 0.5 + nz * 1.1;
        LMK.put(matScbdDark, box(frame(spX, spZ, Math.atan2(e.t[1], e.t[0])), 0, 0, yBaseLobby, e.l * 0.62, 180.0, 2.4), fid);
      }
    }

    /* Crisp horizontal floor-line glass spandrel mullions conforming to exact sloped height */
    for (let y = 24.0; y <= 182.0; y += 12.3) {
      LMK.put(matScbdSilver, ext([scaleR(rShaft, 1.006)], y, y + 0.32), fid);
    }

    /* Razor-thin cool architectural perimeter LED rim along upper sloped blade crest (night accent only!) */
    const bladeRimPts = [];
    for (let i = 0; i < rShaft.length; i++) {
      const a = rShaft[i], b = rShaft[(i + 1) % rShaft.length];
      const ya = yBladeAt(a[0], a[1]) - 0.3, yb = yBladeAt(b[0], b[1]) - 0.3;
      const mx = (a[0] + b[0]) * 0.5 - cx, mz = (a[1] + b[1]) * 0.5 - cz;
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      let nx = -dz / l, nz = dx / l;
      if (mx * nx + mz * nz < 0) { nx = -nx; nz = -nz; }
      if (nx > -0.25) pushOutwardQuad(bladeRimPts, a, b, ya - 0.32, yb - 0.32, ya + 0.12, yb + 0.12);
    }
    if (bladeRimPts.length) LMK.put(matScbdRimCool, tris(bladeRimPts), fid);

    /* 3) Grand Luminous Double-Height Glass Lobby Base (y = -0.15..15.0 m) + Signature White-Silver
          Angled Diagonal Structural Mega-Columns framing the drop-off forecourt (matching Image 2 & 3!) */
    LMK.put(matScbdWhite,   ext([scaleR(ring, 0.99)], -0.15, 0.95), fid);
    LMK.put(matEnergyGlass, ext([scaleR(ring, 0.935)], 0.95, yBaseLobby), fid);
    LMK.put(matScbdSilver,  ext([scaleR(ring, 0.985)], yBaseLobby - 1.05, yBaseLobby + 0.35), fid);
    /* Crisp bright silver perimeter lobby mullions & angled diagonal mega-columns on South/SE arrival front! */
    for (const e of edges(scaleR(ring, 0.98), 4.0)) {
      const nC = Math.max(2, Math.floor(e.l / 5.5));
      for (let k = 0; k <= nC; k++) {
        LMK.put(matScbdWhite, box(e.fr, (k / nC) * e.l, 0, 0.4, 0.72, yBaseLobby - 0.8, 0.92), fid);
      }
      /* Iconic KPF white-silver angled structural V-portal struts along South/SE entrance face! */
      const mx = (e.a[0] + e.b[0]) * 0.5 - cx, mz = (e.a[1] + e.b[1]) * 0.5 - cz;
      let nx = e.n[0], nz = e.n[1];
      if (mx * nx + mz * nz < 0) { nx = -nx; nz = -nz; }
      if (nz > 0.35 || nx > 0.55) {
        for (const frac of [0.28, 0.72]) {
          const gDiag = new THREE.BoxGeometry(1.15, 16.2, 1.05);
          gDiag.rotateZ(0.24);
          gDiag.rotateY(e.fr.ry);
          const [px, pz] = e.fr.P(frac * e.l, 0.45);
          gDiag.translate(px, 7.6, pz);
          LMK.put(matScbdWhite, gDiag, fid);
        }
      }
    }

    /* 4) COMPLIMENTARY GROUND-LEVEL ARRIVAL ELEMENTS (EXACT 1:1 MATCH TO IMAGE 2 & IMAGE 3!):
          - 2x Angled-Top Charcoal-Bronze & Brushed-Silver Entrance Monoliths ('The Energy / Entry ->')
          - 1x Split Directional Pylon ('Visitor <- | -> Tenant') + Red/White Security Boom Gate
          - Curbed Circular Landscaped Entry Island + Royal Palms framing the South drop-off plaza! */
    const buildEnergyEntryMonolith = (mx, mz, yaw, labelTag) => {
      const mf = frame(mx, mz, yaw);
      /* Polished dark-granite plinth */
      LMK.put(matAndesite, box(mf, 0, 0, 0.0, 2.35, 0.58, 0.95), fid);
      /* Taller brushed-silver vertical backing fin along left/rear edge (exact match to Image 3 Left!) */
      LMK.put(matScbdSilver, box(mf, -0.35, -0.20, 0.56, 1.50, 5.65, 0.34), fid);
      /* Beveled/angled-top matte charcoal-bronze monolith body (sloping from y=6.05 on left to y=4.95 on right) */
      const hw = 1.08, hd = 0.28, y0 = 0.56, yL = 6.02, yR = 4.94;
      const pFL0 = mf.P3(-hw, +hd, y0), pFR0 = mf.P3(+hw, +hd, y0), pFR1 = mf.P3(+hw, +hd, yR), pFL1 = mf.P3(-hw, +hd, yL);
      const pBL0 = mf.P3(-hw, -hd, y0), pBR0 = mf.P3(+hw, -hd, y0), pBR1 = mf.P3(+hw, -hd, yR), pBL1 = mf.P3(-hw, -hd, yL);
      LMK.put(matEnergyChar, tris([
        pFL0, pFR0, pFR1, pFL0, pFR1, pFL1,
        pBR0, pBL0, pBL1, pBR0, pBL1, pBR1,
        pBL0, pFL0, pFL1, pBL0, pFL1, pBL1,
        pFR0, pBR0, pBR1, pFR0, pBR1, pFR1,
        pFL1, pFR1, pBR1, pFL1, pBR1, pBL1,
      ], true), fid);
      /* Official 'The Energy / Entry ->' beveled cutout face strictly on FRONT (+v) facing incoming arrival traffic! */
      mountLogoOnFrame(ctx, mf, 0, +(hd + 0.05), (y0 + yL) * 0.5, hw * 2.0, yL - y0, 0, logoEnergyEntry, { fid, label: `${labelTag} Front` });
    };

    /* Main Jl. Tulodong Atas 2 arrival monolith (faces SE toward traffic) & SW Bundaran forecourt monolith (faces SW) */
    buildEnergyEntryMonolith(-2284.5, 4701.0, -0.52, 'Energy Entry SE');
    buildEnergyEntryMonolith(-2328.5, 4705.5, +0.42, 'Energy Entry SW');

    /* Split Directional Driveway Pylon ('Visitor | Tenant') + Security Boom Barrier Gate (Image 3 Right!) */
    {
      const df = frame(-2294.5, 4705.5, -0.52);
      /* Medium-grey granite plinth + flat-top charcoal monolith */
      LMK.put(matScbdSilver, box(df, 0, 0, 0.0, 2.45, 0.62, 0.72), fid);
      LMK.put(matEnergyChar, box(df, 0, 0, 0.60, 2.32, 4.65, 0.44), fid);
      mountLogoOnFrame(ctx, df, 0, +0.26, 2.92, 2.30, 4.60, 0, logoEnergyDir, { fid, label: 'Energy Visitor/Tenant F' });
      mountLogoOnFrame(ctx, df, 0, -0.26, 2.92, 2.30, 4.60, Math.PI, logoEnergyDir, { fid, label: 'Energy Visitor/Tenant B' });
      /* Security boom barrier gate right behind the Visitor/Tenant pylon (red-white striped arm + sensor posts!) */
      const bf = frame(-2297.5, 4702.0, -0.52);
      LMK.put(matEnergyChar, box(bf, -2.6, 0, 0.0, 0.58, 1.35, 0.52), fid);
      LMK.put(matScbdWhite,  box(bf, +0.2, 0, 1.05, 5.2, 0.14, 0.12), fid);
      for (let u = -1.8; u <= 2.2; u += 1.0) LMK.put(matBoomRed, box(bf, u, 0, 1.04, 0.46, 0.16, 0.14), fid);
      /* Dual optical sensor pedestals on right curb */
      LMK.put(matScbdSilver, cyl(bf.P(+2.9, 0)[0], bf.P(+2.9, 0)[1], 0.0, 1.15, 0.12, 0.12, 8), fid);
    }

    /* Curbed Circular Landscaped Entry Island + Royal Palms at South Arrival Plaza (Image 2 Bottom-Left!) */
    LMK.put(matScbdWhite, cyl(-2314.0, 4711.5, 0.02, 0.28, 4.5, 4.5, 22), fid);
    LMK.put(matGreenTer,  cyl(-2314.0, 4711.5, 0.22, 0.24, 3.8, 3.8, 22), fid);
    const TREES = ctx.state && ctx.state.TREEDATA ? ctx.state.TREEDATA : null;
    if (TREES) {
      for (const [px, pz] of [[-2314.0, 4711.5], [-2324.0, 4708.5], [-2304.5, 4709.0], [-2288.0, 4705.5]]) {
        TREES.push(Math.round(px * 2), Math.round(pz * 2), 3, 0);
      }
    }
  });

  addDet('w656621443', ({ fid, ring }) => {
    /* THE ENERGY SOUTH ARRIVAL PAVILION / SOEHANNA HALL ANNEX (matches Image 2 bottom-left white sloped pavilion!) */
    const H = 9.2;
    LMK.put(matScbdWhite,   ext([scaleR(ring, 0.99)], -0.15, 1.0), fid);
    LMK.put(matEnergyGlass, ext([scaleR(ring, 0.955)], 1.0, H - 1.2), fid);
    addEdgeFins(scaleR(ring, 0.98), 0.8, H - 0.8, 3.2, matScbdWhite, fid, 0.46, 0.80);
    LMK.put(matScbdWhite,   ext([scaleR(ring, 1.02)], H - 1.1, H + 0.25), fid);
    LMK.put(matScbdSilver,  polyLimasan(scaleR(ring, 1.01), H + 0.15, 2.2, 0.30, 5.0, 3), fid);
  });

  addDet('w656621444', ({ fid, ring }) => {
    /* THE ENERGY CANTILEVERED DROP-OFF GATEHOUSE CANOPY along Jl. Tulodong Atas 2 */
    const H = 5.6;
    LMK.put(matEnergyChar,  ext([safeInset(ring, 2.0)], -0.15, H - 0.6), fid);
    LMK.put(matScbdSilver,  ext([scaleR(ring, 1.02)], H - 0.65, H + 0.25), fid);
    LMK.put(matCyanGlass,   ext([safeInset(ring, 1.2)], H + 0.15, H + 0.42), fid);
  });

  /* SEQUIS TOWER PODIUM WINGS & SEQUIS CENTER */
  for (const [id, H] of [['w656621440', 12.0], ['w656621441', 15.0], ['w656621442', 11.5]]) {
    addDet(id, ({ fid, ring }) => {
      LMK.put(matScbdSilver,  ext([scaleR(ring, 0.98)], -0.15, H - 1.2), fid);
      LMK.put(matSequisGlass, ext([scaleR(ring, 0.986)], 1.6, H - 1.8), fid);
      LMK.put(matScbdSilver,  hollowParapet(ring, H - 1.4, H + 0.6, 0.0, 1.2), fid);
      LMK.put(matGreenTer,    ext([safeInset(ring, 1.1)], H - 0.9, H + 0.22), fid);
    });
  }

  addDet('w122159930', ({ fid, cx, cz, ring }) => {
    /* SEQUIS CENTER (42 m): curved silver-teal corporate office facing Jl. Sudirman */
    const H = 42.0;
    LMK.put(matScbdSilver,  ext([scaleR(ring, 0.99)], -0.15, 8.0), fid);
    LMK.put(matSequisGlass, ext([scaleR(ring, 0.95)], 8.0, H - 3.5), fid);
    for (let y = 12.0; y <= H - 4.0; y += 4.2) LMK.put(matScbdSilver, ext([scaleR(ring, 0.965)], y, y + 0.65), fid);
    addCleanCrown(ring, cx, cz, H - 3.5, matScbdSilver, matScbdRimCool, fid, { crownH: 4.0, oSc: 0.965, iSc: 0.87 });
    mountLogoFlushOnRing(ctx, scaleR(ring, 0.965), cx, cz, -0.7, -0.7, H - 1.2, 20, 4.8, logoSequis, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Sequis Center NW',
    });
  });

  addDet('w513514530', ({ fid, cx, cz, ring }) => {
    /* SEQUIS TOWER 206 m (KPF LEED Platinum Banyan-tree design):
       4 bundled staggered super-tubes + gradated silver solar-shading fins + lush terraced sky-gardens + SEQUIS logos! */
    const rf = rectFrameOf(ring), L = rf.L * 0.84, W = rf.W * 0.84;
    LMK.put(matScbdSilver,  ext([scaleR(ring, 0.99)], -0.15, 12.0), fid);
    LMK.put(matGreenTer,    ext([scaleR(ring, 1.01)], 11.8, 12.6), fid);
    LMK.put(matSequisGlass, ext([scaleR(ring, 0.94)], 12.0, 18.5), fid);
    LMK.put(matGreenTer,    ext([scaleR(ring, 0.96)], 18.3, 19.1), fid);
    const tubes = [
      [-L * 0.22, -W * 0.22, 178], [+L * 0.22, -W * 0.22, 194],
      [-L * 0.22, +W * 0.22, 206], [+L * 0.22, +W * 0.22, 186],
    ];
    for (const [du, dv, th] of tubes) {
      const tL = L * 0.48, tW = W * 0.48;
      LMK.put(matSequisGlass, box(rf, du, dv, 18.5, tL, th - 18.5, tW), fid);
      for (let y = 26.0; y <= th - 4.0; y += 8.2) {
        LMK.put(matScbdSilver, box(rf, du, dv, y, tL + 1.15, 0.46, tW + 1.15), fid);
      }
      LMK.put(matGreenTer,   box(rf, du, dv, th, tL * 0.86, 0.85, tW * 0.86), fid);
      LMK.put(matScbdSilver, box(rf, du, dv, th - 1.4, tL + 0.65, 2.6, tW + 0.65), fid);
    }
    /* Official SEQUIS logos + thin perimeter warm crown LED rails on the tall Banyan super-tube! */
    const [sx, sz] = rf.P(-L * 0.22, +W * 0.22);
    const sf = frame(sx, sz, rf.a);
    for (const sd of [-1, 1]) {
      LMK.put(matScbdRimWarm, box(sf, 0, sd * (W * 0.24 + 0.28), 207.4, L * 0.48 + 0.85, 0.28, 0.34), fid);
      LMK.put(matScbdRimWarm, box(sf, sd * (L * 0.24 + 0.28), 0, 207.4, 0.34, 0.28, W * 0.48 + 0.85), fid);
    }
    mountLogoOnFrame(ctx, sf, 0, +(W * 0.24 + 0.72), 202.0, 18, 5.2, 0, logoSequis, { mat: matScbdDark, depth: 0.44, fid, label: 'Sequis Crown S' });
    mountLogoOnFrame(ctx, sf, 0, -(W * 0.24 + 0.72), 202.0, 18, 5.2, Math.PI, logoSequis, { mat: matScbdDark, depth: 0.44, fid, label: 'Sequis Crown N' });
    mountLogoOnFrame(ctx, sf, +(L * 0.24 + 0.72), 0, 202.0, 18, 5.2, Math.PI * 0.5, logoSequis, { mat: matScbdDark, depth: 0.44, fid, label: 'Sequis Crown E' });
    mountLogoOnFrame(ctx, sf, -(L * 0.24 + 0.72), 0, 202.0, 18, 5.2, -Math.PI * 0.5, logoSequis, { mat: matScbdDark, depth: 0.44, fid, label: 'Sequis Crown W' });
    void cx; void cz;
  });

  /* PACIFIC CENTURY PLACE / FWD TOWER (w498714773 + Executive Podium w1244589742 + West Glass Canopy w943484447) */
  addDet('w1244589742', ({ fid, cx, cz, ring }) => {
    /* Replaces ugly black-white striped parking block! Sleek Takenaka glass podium + executive club pool deck! */
    const rf = rectFrameOf(ring), H = 22.0;
    LMK.put(matScbdSilver, ext([scaleR(ring, 0.99)], -0.15, H), fid);
    LMK.put(matIceGlass,   ext([scaleR(ring, 0.996)], 1.6, H - 2.2), fid);
    for (let y = 5.5; y <= H - 3.0; y += 4.2) LMK.put(matScbdSilver, ext([scaleR(ring, 1.004)], y, y + 0.48), fid);
    LMK.put(matScbdSilver, hollowParapet(ring, H - 1.2, H + 1.2, 0.0, 1.4), fid);
    LMK.put(matRoofMech,   ext([safeInset(ring, 1.2)], H - 0.8, H + 0.15), fid);
    /* Executive Club lap pool & green garden on south podium extension */
    LMK.put(matGreenTer, box(rf, 0, rf.W * 0.28, H + 0.18, rf.L * 0.65, 0.35, rf.W * 0.32), fid);
    LMK.put(w1Pool,      box(rf, 0, rf.W * 0.28, H + 0.48, 18.0, 0.16, 7.2), fid);
    /* Citibank HQ anchor signage + PCP monument signage on podium! */
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.006), cx, cz, 1, 0, 18.5, 22, 4.8, logoCitibank, {
      backing: { mat: matScbdWhite, depth: 0.40, fid }, label: 'PCP Citibank East',
    });
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.006), cx, cz, 0, 1, 18.5, 24, 4.8, logoPcp, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'PCP Podium South',
    });
  });

  addDet('w943484447', ({ fid, ring }) => {
    /* Sweeping architectural glass-and-steel arrival canopy on West side of PCP! */
    LMK.put(matCyanGlass,  ext([scaleR(ring, 0.98)], 7.6, 8.35), fid);
    LMK.put(matScbdSilver, hollowParapet(ring, 8.2, 9.1, 0.0, 0.75), fid);
    LMK.put(matScbdRimCool, hollowRim(ring, 8.95, 9.25, 0.99, 0.96), fid);
  });

  addDet('w498714773', ({ fid, cx, cz, ring }) => {
    /* PACIFIC CENTURY PLACE / FWD TOWER 211 m (Takenaka + PDW): sleek LEED Platinum silver-ice glass monolith */
    const rf = rectFrameOf(ring), H = 211.0;
    LMK.put(matScbdSilver, ext([scaleR(ring, 0.98)], -0.15, 22.0), fid);
    LMK.put(matIceGlass,   ext([scaleR(ring, 0.94)], 22.0, H - 6.0), fid);
    addVerticalFins(rf, rf.L * 0.94, rf.W * 0.94, 22.0, H - 5.0, 8, 7, matScbdSilver, fid, 0.38, 0.65);
    for (let y = 28.0; y <= H - 8.0; y += 12.2) LMK.put(matScbdSilver, ext([scaleR(ring, 0.95)], y, y + 0.46), fid);
    addCleanCrown(ring, cx, cz, H - 6.0, matScbdSilver, matScbdRimCool, fid, { crownH: 6.5, oSc: 0.955, iSc: 0.87 });
    /* Official FWD crown logos (real-world crown tenant! Crisp white-plaque dark-green & orange emblem) on ALL 4 faces! */
    for (const [dx, dz, tag] of [[1, 0, 'E'], [0, 1, 'S'], [-1, 0, 'W'], [0, -1, 'N']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.96), cx, cz, dx, dz, H - 2.2, 24, 6.6, logoFwd, {
        off: 0.44, backing: { mat: matScbdWhite, depth: 0.48, fid }, label: `PCP FWD Crown ${tag}`,
      });
    }
  });

  /* ALILA SCBD BOOT-SHAPED PODIUM & POOL DECK (w513514528) + TOWER (w1244589744) */
  addDet('w513514528', ({ fid, cx, cz, ring }) => {
    /* Replaces ugly generic beige colonial building underneath Alila!
       Dark obsidian architectural stone, glazed Vong Kitchen frontage, & rooftop resort infinity pool deck! */
    const rf = rectFrameOf(ring), H = 14.8;
    LMK.put(matScbdDark,   ext([scaleR(ring, 0.99)], -0.15, H), fid);
    LMK.put(matAlilaGlass, ext([scaleR(ring, 0.996)], 1.2, 12.2), fid);
    for (let y = 4.8; y <= 13.5; y += 4.2) LMK.put(matScbdDark, ext([scaleR(ring, 1.006)], y, y + 0.55), fid);
    LMK.put(matScbdDark,   hollowParapet(ring, H - 0.8, H + 1.0, 0.0, 1.3), fid);
    LMK.put(woodLM,        ext([safeInset(ring, 1.2)], H - 0.5, H + 0.16), fid);
    /* Iconic outdoor rooftop swimming pool & white cabana daybeds on the western boot terrace (-u)! */
    LMK.put(w1Pool,        box(rf, -rf.L * 0.24, 0, H + 0.18, 28.0, 0.22, 11.5), fid);
    LMK.put(matGreenTer,   box(rf, -rf.L * 0.24, rf.W * 0.30, H + 0.18, 30.0, 0.36, 4.2), fid);
    for (const du of [-36, -30, -24, -18]) {
      LMK.put(matScbdWhite, box(rf, du, -8.2, H + 0.22, 2.2, 0.42, 1.15), fid);
    }
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.008), cx, cz, 0, 1, 13.0, 18, 4.2, logoAlila, {
      backing: { mat: matScbdDark, depth: 0.40, fid }, label: 'Alila Podium South',
    });
  });

  addDet('w1244589744', ({ fid, cx, cz, ring }) => {
    /* ALILA SCBD 120 m (IAW Bangkok): refined staggered aluminum-frame volumes + overlapping louver grid + Chāo Cháo crown! */
    const rf = rectFrameOf(ring), L = rf.L * 0.90, W = rf.W * 0.88;
    const stacks = [
      [14.5, 42.0, -1.6, 0.0, L * 0.96, W * 0.94],
      [42.0, 68.5, +1.9, 0.0, L * 0.97, W * 0.90],
      [68.5, 95.0, -1.5, 0.0, L * 0.94, W * 0.92],
      [95.0, 118.0, +1.2, 0.0, L * 0.92, W * 0.88],
    ];
    for (const [y0, y1, du, dv, sL, sW] of stacks) {
      LMK.put(matAlilaGlass, box(rf, du, dv, y0, sL - 0.8, y1 - y0 - 0.8, sW - 0.8), fid);
      /* Crisp anodized-silver aluminum cantilevered canopy slabs & stick-grid frame (IAW Bangkok signature!) */
      LMK.put(matScbdSilver, box(rf, du, dv, y0, sL + 0.85, 1.05, sW + 0.85), fid);
      LMK.put(matScbdSilver, box(rf, du, dv, y1 - 1.05, sL + 0.85, 1.05, sW + 0.85), fid);
      const [sx, sz] = rf.P(du, dv);
      addVerticalFins(frame(sx, sz, rf.a), sL + 0.2, sW + 0.2, y0, y1, 7, 5, matScbdSilver, fid, 0.36, 0.62);
      for (let y = y0 + 5.2; y < y1 - 2.0; y += 5.2) {
        LMK.put(matScbdSilver, box(rf, du, dv, y, sL + 0.60, 0.32, sW + 0.60), fid);
      }
    }
    /* Chāo Cháo rooftop dining glass pavilion & thin perimeter crown LED rails */
    LMK.put(matAlilaGlass, box(rf, +1.2, 0, 118.0, L * 0.72, 4.2, W * 0.68), fid);
    LMK.put(matScbdSilver, box(rf, +1.2, 0, 122.0, L * 0.86, 0.85, W * 0.82), fid);
    const [tx, tz] = rf.P(+1.2, 0);
    const tf = frame(tx, tz, rf.a);
    for (const sd of [-1, 1]) {
      LMK.put(matScbdRimWarm, box(tf, 0, sd * (W * 0.45 + 0.14), 118.0, L * 0.94, 0.26, 0.32), fid);
      LMK.put(matScbdRimWarm, box(tf, sd * (L * 0.47 + 0.14), 0, 118.0, 0.32, 0.26, W * 0.90), fid);
    }
    mountLogoOnFrame(ctx, tf, 0, +(W * 0.44 + 0.75), 114.2, 20, 5.2, 0, logoAlila, { mat: matScbdDark, depth: 0.44, fid, label: 'Alila Crown South' });
    mountLogoOnFrame(ctx, tf, 0, -(W * 0.44 + 0.75), 114.2, 20, 5.2, Math.PI, logoAlila, { mat: matScbdDark, depth: 0.44, fid, label: 'Alila Crown North' });
    mountLogoOnFrame(ctx, tf, +(L * 0.46 + 0.75), 0, 114.2, 18, 5.0, Math.PI * 0.5, logoAlila, { mat: matScbdDark, depth: 0.44, fid, label: 'Alila Crown East' });
    mountLogoOnFrame(ctx, tf, -(L * 0.46 + 0.75), 0, 114.2, 18, 5.0, -Math.PI * 0.5, logoAlila, { mat: matScbdDark, depth: 0.44, fid, label: 'Alila Crown West' });
    void cx; void cz;
  });

  /* BAPINDO PLAZA / MENARA MANDIRI PITCHED-ROOF ATRIUM & PARKING PODIUM (w114060789 & w656621435) */
  addDet('w114060789', ({ fid, cx, cz, ring }) => {
    /* Replaces generic 31.5m box! Authentic dark-slate pyramidal/hipped roof atrium right behind Menara Mandiri! */
    const H = 22.0;
    LMK.put(matScbdCream, ext([scaleR(ring, 0.99)], -0.15, H), fid);
    LMK.put(matPewterGlass, ext([scaleR(ring, 0.996)], 2.4, H - 2.4), fid);
    for (let y = 5.2; y <= H - 2.5; y += 3.8) LMK.put(matScbdCream, ext([scaleR(ring, 1.004)], y, y + 0.95), fid);
    LMK.put(matScbdCream, hollowParapet(ring, H - 0.8, H + 1.2, 0.0, 1.4), fid);
    /* Iconic dark slate hipped roof visible on Satellite Image 4 & 5! */
    LMK.put(matSlateRoof, polyLimasan(scaleR(ring, 0.98), H + 0.6, 10.5, 0.0, 16.0, 5), fid);
    mountLogoFlushOnRing(ctx, scaleR(ring, 1.006), cx, cz, 1, 0, H - 1.2, 22, 4.8, logoMandiri, {
      backing: { mat: matScbdDark, depth: 0.42, fid }, label: 'Bapindo Mandiri East',
    });
  });

  addDet('w656621435', ({ fid, ring }) => {
    LMK.put(matScbdCream, ext([scaleR(ring, 0.98)], -0.15, 11.5), fid);
    LMK.put(matCyanGlass, ext([scaleR(ring, 0.986)], 2.0, 10.2), fid);
  });

  /* GEDUNG ARTHA GRAHA (w122152224 — 112 m Mansard Dome + Official Gold AGI Logo!) */
  addDet('w122152224', ({ fid, cx, cz, ring }) => {
    const rf = rectFrameOf(ring), H = 96;
    LMK.put(matArthaStone,  ext([scaleR(ring, 0.98)], -0.15, 16.0), fid);
    LMK.put(matArthaStone,  ext([scaleR(ring, 0.94)], 16.0, H), fid);
    LMK.put(matPewterGlass, ext([scaleR(ring, 0.948)], 20.0, H - 4.0), fid);
    for (let y = 22.0; y <= H - 4.0; y += 6.2) LMK.put(matArthaStone, ext([scaleR(ring, 0.958)], y, y + 1.55), fid);
    addVerticalFins(rf, rf.L * 0.91, rf.W * 0.91, 16.0, H, 6, 5, matArthaStone, fid, 1.35, 1.05);
    /* Iconic sloped silver-glass Mansard crown + classical lantern dome */
    const rM = Math.min(rf.L, rf.W) * 0.44;
    LMK.put(matIceGlass,   cyl(cx, cz, H, 12.5, rM * 0.68, rM, 8), fid);
    LMK.put(matScbdSilver, cyl(cx, cz, H + 12.5, 4.2, rM * 0.46, rM * 0.64, 12), fid);
    LMK.put(matCyanGlass,  new THREE.SphereGeometry(rM * 0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).translate(cx, H + 16.4, cz), fid);
    LMK.put(spireM,        cyl(cx, cz, H + 16.4 + rM * 0.42, 8.5, 0.20, 0.05, 8), fid);
    for (const [dx, dz, tag] of [[-1, 0, 'W'], [0, 1, 'S'], [0, -1, 'N']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.96), cx, cz, dx, dz, H - 2.6, 22, 5.0, logoArthaGraha, {
        backing: { mat: matScbdDark, depth: 0.42, fid }, label: `Artha Graha ${tag}`,
      });
    }
  });

  /* GRAHA NIAGA / MENARA CIMB NIAGA (w521807756 + South Annex w122159872) */
  addDet('w521807756', ({ fid, cx, cz, ring }) => {
    const H = 110;
    LMK.put(matScbdCream,   ext([scaleR(ring, 0.98)], -0.15, 14.0), fid);
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.92)], 14.0, H - 10.0), fid);
    for (let y = 20.0; y <= H - 12.0; y += 7.5) LMK.put(matScbdCream, ext([scaleR(ring, 0.945)], y, y + 1.15), fid);
    LMK.put(matScbdCream,   ext([scaleR(ring, 0.88)], H - 10.0, H), fid);
    addCleanCrown(ring, cx, cz, H - 0.5, matScbdCream, matScbdRimWarm, fid, { crownH: 3.8, oSc: 0.88, iSc: 0.78 });
    for (const [dx, dz, tag] of [[-0.7, -0.7, 'NW'], [0.7, 0.7, 'SE']]) {
      mountLogoFlushOnRing(ctx, scaleR(ring, 0.89), cx, cz, dx, dz, H - 4.8, 22, 5.0, logoCimbNiaga, {
        backing: { mat: matScbdWhite, depth: 0.42, fid }, label: `CIMB Niaga ${tag}`,
      });
    }
  });

  addDet('w122159872', ({ fid, ring }) => {
    const H = 22.8;
    LMK.put(matScbdCream,   ext([scaleR(ring, 0.98)], -0.15, H), fid);
    LMK.put(matBronzeGlass, ext([scaleR(ring, 0.986)], 2.8, H - 2.6), fid);
    for (let y = 6.5; y <= H - 3.0; y += 4.2) LMK.put(matScbdCream, ext([scaleR(ring, 0.992)], y, y + 0.75), fid);
    LMK.put(matScbdCream, hollowParapet(ring, H - 0.8, H + 1.0, 0.0, 1.2), fid);
    LMK.put(matRoofMech,  ext([safeInset(ring, 1.1)], H - 0.5, H + 0.15), fid);
  });

  addDet('w659806413', ({ fid, cx, cz, ring }) => {
    /* MENARA SENTRAYA BLOK M (136 m): terraced sky-garden decks & glacier-blue glass tower */
    const H = 136;
    LMK.put(matScbdSilver, ext([scaleR(ring, 0.98)], -0.15, 22.0), fid);
    LMK.put(matGreenTer,   ext([scaleR(ring, 0.985)], 21.8, 22.5), fid);
    LMK.put(matIceGlass,   ext([scaleR(ring, 0.90)], 22.0, 92.0), fid);
    LMK.put(matGreenTer,   ext([scaleR(ring, 0.905)], 91.8, 92.5), fid);
    LMK.put(matIceGlass,   ext([scaleR(ring, 0.82)], 92.0, H - 4.0), fid);
    for (let y = 28.0; y <= H - 6.0; y += 9.0) LMK.put(matScbdSilver, ext([scaleR(ring, y < 92 ? 0.915 : 0.835)], y, y + 0.55), fid);
    addCleanCrown(ring, cx, cz, H - 4.0, matScbdSilver, matScbdRimCool, fid, { crownH: 4.6, oSc: 0.83, iSc: 0.75 });
  });

  /* =========================================================================
     6) LAUNCH COMPREHENSIVE SCBD DISTRICT, ASHTA, PARKS, EAST SCBD & STREETSCAPE!
     ========================================================================= */
  initScbdDistrictEnv(ctx, {
    scaleR, rectFrameOf, hollowRim, addCleanCrown, addVerticalFins, addEdgeFins,
    matScbdSilver, matScbdWhite, matScbdCream, matScbdDark, matRoofMech,
    matTreasGlass, matIceGlass, matPewterGlass, matBronzeGlass, matIdxGlass,
    matSequisGlass, matAlilaGlass, matGreenTer, matScbdRimWarm, matScbdRimCool,
  });
}

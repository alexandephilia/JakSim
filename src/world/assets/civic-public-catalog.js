/**
 * Unique Jakarta Civic, Public Facility & Boutique Commercial Modular Assets (7 Landmark-Grade Kits).
 *
 * Driven by official DKI Jakarta RDTR sub-zones (S.1 Pendidikan, S.2 Kesehatan, S.3 Peribadatan,
 * S.4-S.7 Pasar/Sosial, P.1-P.3 Pemerintahan, K.1-K.4/C.1 Komersial) and real OSM building tags
 * (`school`, `mosque`, `hospital`, `clinic`, `government_office`, `church`, `hotel`, `market`).
 *
 * Zero primitive OSM boxes, zero baked fake vehicles (uses real `addParkingBay` -> `PARK_MESH`),
 * grounded `-0.18 m` plinths, and pure deterministic geometry (zero unseeded PRNG calls).
 */

export const CIVIC_PUBLIC_SPECS = Object.freeze({
  sekolah_jakarta_2lt:   { zone: 'Civic',  w: 18.0, d: 14.0, h: 9.8,  corner: false, pitched: true,  brandCat: 'school',     label: 'Sekolah Jakarta' },
  masjid_jami_jakarta:   { zone: 'Civic',  w: 16.0, d: 14.5, h: 13.6, corner: false, pitched: true,  brandCat: 'masjid',     label: 'Masjid Jami' },
  klinik_puskesmas_2lt:  { zone: 'Civic',  w: 16.0, d: 14.0, h: 9.8,  corner: false, pitched: false, brandCat: 'health',     label: 'Puskesmas / Klinik' },
  kantor_kelurahan_2lt:  { zone: 'Civic',  w: 16.0, d: 14.5, h: 10.8, corner: false, pitched: true,  brandCat: 'government', label: 'Kantor Kelurahan' },
  pasar_tradisional_los: { zone: 'C-ruko', w: 18.0, d: 15.0, h: 9.0,  corner: false, pitched: true,  brandCat: 'pasar',      label: 'Pasar Tradisional' },
  gereja_tropis_jakarta: { zone: 'Civic',  w: 15.0, d: 14.0, h: 12.6, corner: false, pitched: true,  brandCat: 'church',     label: 'Gereja Tropis' },
  hotel_butik_4lt:       { zone: 'C-mid',  w: 16.0, d: 14.0, h: 15.8, corner: false, pitched: false, brandCat: 'hotel',      label: 'Hotel Butik' },
  // Unique Jakarta Open-Land Urban Life Assets (courts, surface parking, RPTRA parks, CBD construction sites)
  lapangan_rw_jakarta:   { zone: 'Park',   w: 18.0, d: 14.0, h: 4.6,  corner: false, pitched: false, brandCat: 'lapangan',   label: 'Lapangan RW' },
  parkir_terbuka_cbd:    { zone: 'C-ruko', w: 18.0, d: 15.0, h: 3.8,  corner: false, pitched: false, brandCat: 'parkir_lot', label: 'Parkir Terbuka' },
  rptra_jakarta:         { zone: 'Park',   w: 18.0, d: 15.0, h: 5.8,  corner: false, pitched: true,  brandCat: 'rptra',      label: 'RPTRA DKI' },
  proyek_konstruksi_cbd: { zone: 'C-mid',  w: 18.0, d: 14.5, h: 9.5,  corner: false, pitched: false, brandCat: 'proyek',     label: 'Proyek Konstruksi' },
});

function buildFlagpole(b, x, z, yBase = 0.14, PAL, R) {
  // Stepped white ceremonial plinth + stainless flagpole + Merah-Putih Indonesian flag
  b.boxC(x, yBase, z, 1.15, 0.24, 1.15, PAL.concreteLight, R.CONC);
  b.boxC(x, yBase + 0.24, z, 0.72, 0.30, 0.72, PAL.plasterWhite, R.PLAST);
  b.boxC(x, yBase + 0.54, z, 0.08, 6.4, 0.08, PAL.steelSilver, R.BRUSH);
  // Merah Putih fluttering flag at masthead
  b.box(x + 0.04, yBase + 6.32, z - 0.02, x + 1.24, yBase + 6.72, z + 0.02, 0xb82424, R.FABRIC);
  b.box(x + 0.04, yBase + 5.92, z - 0.02, x + 1.24, yBase + 6.32, z + 0.02, 0xf2f0ea, R.FABRIC);
}

function buildLowFenceWithGate(b, halfW, frontZ, gateHalfW, wallHex, trimHex, PAL, R) {
  const fz0 = frontZ - 0.22, fz1 = frontZ;
  // Left & right low masonry walls + dark steel grille bars + gate pillars
  b.box(-halfW + 0.12, 0.10, fz0, -gateHalfW, 1.05, fz1, wallHex, R.PLAST);
  b.box(-halfW + 0.12, 1.05, fz0 - 0.02, -gateHalfW, 1.55, fz1 + 0.02, trimHex, R.STEEL);
  b.box(gateHalfW, 0.10, fz0, halfW - 0.12, 1.05, fz1, wallHex, R.PLAST);
  b.box(gateHalfW, 1.05, fz0 - 0.02, halfW - 0.12, 1.55, fz1 + 0.02, trimHex, R.STEEL);
  // Gate pillars
  b.boxC(-gateHalfW - 0.18, 0.10, frontZ - 0.11, 0.42, 2.05, 0.42, wallHex, R.CONC);
  b.boxC(-gateHalfW - 0.18, 2.15, frontZ - 0.11, 0.50, 0.12, 0.50, PAL.concreteDark, R.CONC);
  b.boxC(gateHalfW + 0.18, 0.10, frontZ - 0.11, 0.42, 2.05, 0.42, wallHex, R.CONC);
  b.boxC(gateHalfW + 0.18, 2.15, frontZ - 0.11, 0.50, 0.12, 0.50, PAL.concreteDark, R.CONC);
}

export function createCivicPublicBuilders({ LotBuilder, PAL, R }) {
  // 1) Sekolah Jakarta 2 Lantai (SDN / SMPN / SMAN — U-wing classrooms, selasar corridor, upacara courtyard & Merah Putih flagpole)
  function buildSekolahJakarta2lt() {
    const W = 18.0, D = 14.0, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const cream = 0xeee6d4;
    const sageTrim = 0x3b6c52;
    const plinthHex = PAL.concreteBase;

    // Grounded lot pad + paved upacara courtyard + green planter strips
    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.paverDrive, R.CONC);
    b.paving(-hw + 0.6, 0.3, hw - 0.6, hd - 0.4, 0.13, PAL.paverWarm, R.TILE);
    b.box(-hw + 0.35, 0.12, 2.8, -5.8, 0.28, hd - 0.55, PAL.lawnGreen, R.FABRIC);
    b.box(5.8, 0.12, 2.8, hw - 0.35, 0.28, hd - 0.55, PAL.lawnGreen, R.FABRIC);

    // Main 2-storey classroom wing along rear (-6.4..+0.2)
    b.box(-8.1, 0.12, -6.3, 8.1, 0.46, 0.1, plinthHex, R.CONC);
    b.box(-8.0, 0.46, -6.2, 8.0, 7.10, -0.9, cream, R.PLAST);
    // Sage-green architectural dado band & floor slab trim
    b.box(-8.05, 0.46, -0.92, 8.05, 1.32, -0.82, sageTrim, R.PLAST);
    b.box(-8.05, 3.60, -0.95, 8.05, 3.88, 0.32, PAL.concreteLight, R.CONC);

    // Open cantilevered 2nd-floor classroom corridor (selasar) + colonnade columns
    for (let i = -3; i <= 3; i++) {
      const cx = i * 2.55;
      b.boxC(cx, 0.46, 0.12, 0.26, 6.64, 0.26, PAL.plasterWhite, R.CONC);
    }
    b.balcony('+Z', -7.9, 7.9, 3.82, -0.9, 1.15, { slabHex: PAL.concreteLight, railHex: sageTrim, solidKickH: 0.38, railH: 1.02 });
    // Central main entrance staircase hall protrusion + gable portico
    b.box(-1.85, 0.46, -1.0, 1.85, 7.25, 0.55, PAL.plasterWhite, R.PLAST);
    b.box(-2.05, 3.45, 0.52, 2.05, 3.92, 1.35, sageTrim, R.STEEL);
    b.door('+Z', 0, 0.46, 0.55, 1.65, 2.35, PAL.teakWood);
    b.window('+Z', 0, 4.35, 0.55, 2.4, 1.75, { panes: 3, hood: true, frameHex: PAL.mullionDark });

    // Classroom windows on both floors (4 classrooms per floor)
    for (const wx of [-6.2, -3.5, 3.5, 6.2]) {
      b.window('+Z', wx, 1.45, -0.9, 2.05, 1.45, { panes: 3, hood: false, frameHex: PAL.mullionWarm });
      b.window('+Z', wx, 4.65, -0.9, 2.05, 1.45, { panes: 3, hood: true, frameHex: PAL.mullionWarm });
      b.window('-Z', wx, 1.45, -6.2, 2.05, 1.45, { panes: 3, hood: true, frameHex: PAL.mullionWarm });
      b.window('-Z', wx, 4.65, -6.2, 2.05, 1.45, { panes: 3, hood: true, frameHex: PAL.mullionWarm });
    }
    b.acUnit('+Z', -4.8, 3.0, -0.9);
    b.acUnit('+Z', 4.8, 3.0, -0.9);

    // Sweeping Jakarta Limasan terracotta roof + central entrance gable accent
    b.hipRoof(-8.1, -6.3, 8.1, 0.45, 7.15, 2.65, { overhang: 0.65, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.cedarWood });

    // Upacara ceremonial flagpole, security post (pos satpam), shade trees & open gate
    buildFlagpole(b, 0, 3.6, 0.13, PAL, R);
    b.box(-8.2, 0.12, 4.4, -6.0, 2.55, 6.5, cream, R.PLAST);
    b.monoRoof(-8.35, 4.25, -5.85, 6.65, 2.75, 2.48, false, sageTrim);
    b.window('+Z', -7.1, 1.05, 6.5, 1.2, 0.95, { panes: 2 });
    b.yardTree(-7.2, 0.28, 3.3, 1.05);
    b.yardTree(7.2, 0.28, 4.4, 1.15);
    buildLowFenceWithGate(b, hw, hd - 0.08, 3.2, cream, sageTrim, PAL, R);

    // Real drop-off parking bays (zero fake cars!)
    b.addParkingBay(-3.6, 5.1, 0.13, 0, 'car');
    b.addParkingBay(3.6, 5.1, 0.13, 0, 'car');
    b.motoRow(5.2, 7.6, 1.8, 3, 0.13);
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 2) Masjid Jami Jakarta (3-tier Betawi-Javanese Tajug + octagon emerald dome + slender corner minaret + tempat wudhu)
  function buildMasjidJamiJakarta() {
    const W = 16.0, D = 14.5, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const white = 0xf0ede6;
    const emerald = 0x26634b;
    const gold = 0xc99c3c;
    const warmStone = 0xd6cfc2;

    // Grounded courtyard pad + marble-tone entry plaza
    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.paverDrive, R.CONC);
    b.paving(-hw + 0.5, 1.5, hw - 0.5, hd - 0.4, 0.13, PAL.concreteLight, R.TILE);

    // Raised sanctuary plinth + grand wide front entry stairs
    b.box(-5.6, 0.12, -6.2, 5.6, 0.72, 2.6, warmStone, R.CONC);
    b.box(-2.8, 0.12, 2.6, 2.8, 0.52, 3.15, warmStone, R.CONC);
    b.box(-3.1, 0.12, 3.15, 3.1, 0.32, 3.70, warmStone, R.CONC);

    // Main prayer hall sanctuary core (-5.0..+5.0, -5.6..+1.0)
    b.box(-4.8, 0.72, -5.5, 4.8, 5.45, 0.9, white, R.PLAST);
    // Emerald geometric frieze band + mihrab bay projection on -X / -Z kiblat wall
    b.box(-4.92, 4.95, -5.62, 4.92, 5.42, 1.02, emerald, R.PLAST);
    b.box(-5.55, 0.72, -3.6, -4.8, 4.95, -1.0, white, R.PLAST);
    b.hipRoof(-5.6, -3.7, -4.75, -0.9, 4.95, 0.95, { overhang: 0.25, slate: true, fasciaHex: emerald });

    // Open serambi colonnade along +Z front (1.0..2.5)
    b.box(-5.2, 4.75, 0.9, 5.2, 5.20, 2.55, white, R.PLAST);
    b.box(-5.28, 4.68, 2.48, 5.28, 4.95, 2.62, emerald, R.STEEL);
    for (const cx of [-4.8, -2.4, 2.4, 4.8]) {
      b.boxC(cx, 0.72, 2.32, 0.38, 4.05, 0.38, warmStone, R.CONC);
      b.boxC(cx, 0.72, 2.32, 0.48, 0.32, 0.48, emerald, R.CONC);
    }
    b.door('+Z', 0, 0.72, 0.9, 2.1, 2.85, PAL.teakWood);
    for (const wx of [-3.3, 3.3]) {
      b.window('+Z', wx, 1.45, 0.9, 1.65, 2.35, { panes: 2, hood: true, frameHex: emerald });
      b.window('-Z', wx, 1.45, -5.5, 1.85, 2.15, { panes: 2, hood: true, frameHex: emerald });
    }
    b.window('+X', -2.3, 1.45, 4.8, 2.4, 2.15, { panes: 3, hood: true, frameHex: emerald });

    // 2-tier Tajug roof + gleaming emerald dome & gold mustaka crescent finial
    b.tajugRoof(-5.2, -5.8, 5.2, 2.55, 5.45, 1.95, 1.45);
    b.boxC(0, 8.95, -1.65, 2.55, 1.25, 2.55, emerald, R.BRUSH);
    b.boxC(0, 10.20, -1.65, 1.85, 0.78, 1.85, emerald, R.BRUSH);
    b.boxC(0, 10.98, -1.65, 0.85, 0.42, 0.85, gold, R.BRUSH);
    b.boxC(0, 11.40, -1.65, 0.14, 0.95, 0.14, gold, R.BRUSH);

    // Corner Minaret Tower (Menara Masjid, front-right) rising to 13.6 m!
    const mx = 6.15, mz = 2.65;
    b.boxC(mx, 0.12, mz, 1.95, 2.4, 1.95, warmStone, R.CONC);
    b.boxC(mx, 2.52, mz, 1.52, 7.1, 1.52, white, R.PLAST);
    b.boxC(mx, 5.8, mz, 1.66, 0.28, 1.66, emerald, R.PLAST);
    // Minaret speaker balcony + lantern crown + gold spire
    b.boxC(mx, 9.62, mz, 2.18, 0.42, 2.18, warmStone, R.CONC);
    b.boxC(mx, 10.04, mz, 1.24, 1.65, 1.24, emerald, R.STEEL);
    b.boxC(mx, 11.69, mz, 0.92, 0.75, 0.92, emerald, R.BRUSH);
    b.boxC(mx, 12.44, mz, 0.14, 1.15, 0.14, gold, R.BRUSH);

    // Side tempat wudhu pavilion (left flank)
    b.box(-7.5, 0.12, -1.8, -5.7, 2.65, 2.1, white, R.PLAST);
    b.monoRoof(-7.65, -2.0, -5.55, 2.25, 3.05, 2.62, true, emerald);
    b.yardTree(-6.7, 0.12, 4.4, 1.1);
    b.yardTree(6.7, 0.12, 5.2, 0.95);
    buildLowFenceWithGate(b, hw, hd - 0.08, 3.0, white, emerald, PAL, R);

    b.addParkingBay(-4.2, 5.4, 0.13, 0, 'car');
    b.addParkingBay(4.2, 5.4, 0.13, 0, 'car');
    b.motoRow(-1.4, 1.4, 5.4, 3, 0.13);
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 3) Puskesmas / Klinik Pratama DKI Jakarta (modern white + teal ACP, cantilevered IGD ambulance canopy, red cross emblem)
  function buildKlinikPuskesmas2lt() {
    const W = 16.0, D = 14.0, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const white = 0xf2f4f5;
    const medTeal = 0x1d7a6e;
    const medRed = 0xc62828;

    // Paved ambulance & patient forecourt
    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.paverDrive, R.CONC);
    b.paving(-hw + 0.5, 0.6, hw - 0.5, hd - 0.4, 0.13, PAL.concreteLight, R.CONC);
    b.box(-hw + 0.35, 0.12, 3.6, -5.4, 0.30, hd - 0.55, PAL.lawnGreen, R.FABRIC);
    b.box(5.4, 0.12, 3.6, hw - 0.35, 0.30, hd - 0.55, PAL.lawnGreen, R.FABRIC);

    // Main 2-storey medical block (-7.0..+7.0, -6.2..+0.4)
    b.box(-7.1, 0.12, -6.3, 7.1, 0.45, 0.5, PAL.concreteBase, R.CONC);
    b.box(-7.0, 0.45, -6.2, 7.0, 8.2, 0.4, white, R.PLAST);
    // Horizontal teal ACP fascia band + medical brise-soleil fins
    b.box(-7.12, 3.85, 0.36, 7.12, 4.52, 0.62, medTeal, R.STEEL);
    b.box(-7.12, 7.65, 0.36, 7.12, 8.25, 0.62, medTeal, R.STEEL);

    // Cantilevered IGD / Ambulance drop-off porte-cochere canopy (+0.4..+4.2)
    b.box(-3.6, 3.55, 0.4, 3.6, 4.25, 4.15, white, R.STEEL);
    b.box(-3.66, 3.52, 4.05, 3.66, 3.85, 4.22, medTeal, R.STEEL);
    b.boxC(-3.2, 0.12, 3.85, 0.42, 3.45, 0.42, PAL.concreteLight, R.CONC);
    b.boxC(3.2, 0.12, 3.85, 0.42, 3.45, 0.42, PAL.concreteLight, R.CONC);
    // Crisp sculpted crimson cross emblem on white canopy fascia
    b.boxC(0, 3.64, 4.22, 0.24, 0.72, 0.08, medRed, R.STEEL);
    b.boxC(0, 3.88, 4.22, 0.72, 0.24, 0.08, medRed, R.STEEL);

    // Wide glazed clinic lobby entrance + accessible ramp + upper clinic windows
    b.box(-2.4, 0.12, 0.4, 2.4, 0.45, 1.35, PAL.concreteLight, R.CONC);
    b.door('+Z', 0, 0.45, 0.4, 2.2, 2.55, PAL.steelSilver);
    for (const wx of [-5.2, 5.2]) {
      b.window('+Z', wx, 1.15, 0.4, 2.6, 2.15, { panes: 3, hood: true, frameHex: PAL.mullionDark });
      b.window('+Z', wx, 5.05, 0.4, 2.6, 2.05, { panes: 3, hood: true, frameHex: PAL.mullionDark });
    }
    b.window('+Z', 0, 5.05, 0.4, 4.2, 2.05, { panes: 4, hood: true, frameHex: PAL.mullionDark });
    for (const wx of [-4.4, 0, 4.4]) {
      b.window('-Z', wx, 1.25, -6.2, 2.4, 1.9, { panes: 3, hood: true });
      b.window('-Z', wx, 5.05, -6.2, 2.4, 1.9, { panes: 3, hood: true });
    }

    // Modern flat parapet roof + HVAC chillers & rooftop utility core
    b.flatRoof(-7.0, -6.2, 7.0, 0.4, 8.2, { parapetH: 0.78, parapetHex: white, copingHex: medTeal, addMech: true });
    b.boxC(3.4, 8.24, -3.2, 2.8, 1.15, 2.2, PAL.concreteLight, R.CONC);

    b.yardTree(-6.5, 0.30, 5.1, 1.0);
    b.yardTree(6.5, 0.30, 5.1, 1.0);
    buildLowFenceWithGate(b, hw, hd - 0.08, 3.6, white, medTeal, PAL, R);

    // Real ambulance / patient bays
    b.addParkingBay(0, 2.4, 0.13, 0, 'car');
    b.addParkingBay(-4.2, 5.2, 0.13, 0, 'car');
    b.addParkingBay(4.2, 5.2, 0.13, 0, 'car');
    b.motoRow(4.8, 7.2, 1.6, 3, 0.13);
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 4) Kantor Kelurahan / Dinas Pemda DKI (neo-Betawi civic portico, gigi balang fascia, Merah Putih flagpole, stone steps)
  function buildKantorKelurahan2lt() {
    const W = 16.0, D = 14.5, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const ivory = 0xefe9dc;
    const bronze = 0x5c4734;
    const stone = 0xb8b1a5;

    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.paverDrive, R.CONC);
    b.paving(-hw + 0.5, 1.0, hw - 0.5, hd - 0.4, 0.13, PAL.paverWarm, R.TILE);

    // Raised civic plinth + grand steps
    b.box(-6.8, 0.12, -6.2, 6.8, 0.62, 0.8, stone, R.CONC);
    b.box(-2.9, 0.12, 0.8, 2.9, 0.42, 2.45, stone, R.CONC);
    b.box(-3.2, 0.12, 2.45, 3.2, 0.24, 3.0, stone, R.CONC);

    // Main symmetric 2-storey civic hall (-6.6..+6.6, -6.0..+0.6)
    b.box(-6.6, 0.62, -6.0, 6.6, 7.8, 0.6, ivory, R.PLAST);
    b.box(-6.75, 4.05, 0.55, 6.75, 4.35, 0.76, stone, R.CONC);

    // Projecting front civic portico with twin stone columns + pitched Betawi pediment roof
    b.box(-2.85, 4.05, 0.6, 2.85, 4.55, 2.45, ivory, R.PLAST);
    for (const cx of [-2.45, -1.15, 1.15, 2.45]) {
      b.boxC(cx, 0.42, 2.18, 0.36, 3.65, 0.36, stone, R.CONC);
    }
    b.gableRoof(-2.95, 0.55, 2.95, 2.55, 4.55, 1.45, { ridgeAxis: 'Z', overhang: 0.35, slate: false, wallHex: ivory, fasciaHex: bronze });

    // Timber louver accents + civic windows
    b.door('+Z', 0, 0.62, 0.6, 1.85, 2.45, PAL.darkWood);
    b.woodSlats('+Z', -1.8, 1.8, 4.75, 7.35, 0.62, 0.16, PAL.teakWood, 12);
    for (const wx of [-4.8, 4.8]) {
      b.window('+Z', wx, 1.35, 0.6, 2.35, 1.95, { panes: 3, hood: true, frameHex: bronze });
      b.window('+Z', wx, 4.95, 0.6, 2.35, 1.95, { panes: 3, hood: true, frameHex: bronze });
      b.window('-Z', wx, 1.35, -6.0, 2.35, 1.95, { panes: 3, hood: true, frameHex: bronze });
      b.window('-Z', wx, 4.95, -6.0, 2.35, 1.95, { panes: 3, hood: true, frameHex: bronze });
    }

    // Grand Limasan terracotta roof + white Betawi gigi balang eave trim
    b.hipRoof(-6.8, -6.2, 6.8, 0.8, 7.8, 2.85, { overhang: 0.68, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });

    buildFlagpole(b, -4.6, 4.1, 0.13, PAL, R);
    b.yardTree(6.2, 0.12, 4.4, 1.1);
    b.yardTree(-6.5, 0.12, 5.2, 0.9);
    buildLowFenceWithGate(b, hw, hd - 0.08, 3.2, ivory, bronze, PAL, R);

    b.addParkingBay(-4.2, 5.4, 0.13, 0, 'car');
    b.addParkingBay(4.2, 5.4, 0.13, 0, 'car');
    b.motoRow(4.2, 7.0, 1.9, 3, 0.13);
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 5) Pasar Tradisional Los (Pasar Jaya hall — 2-tier clerestory monitor roof, 5 merchant kios bays, colorful awnings)
  function buildPasarTradisionalLos() {
    const W = 18.0, D = 15.0, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const marketWall = 0xe4dccb;
    const marketTrim = 0x2f5a44;

    // Wide concrete market apron & drainage curb
    b.box(-hw, -0.18, -hd, hw, 0.14, hd, PAL.paverDrive, R.CONC);
    b.paving(-hw + 0.3, 2.2, hw - 0.3, hd - 0.25, 0.15, PAL.concreteLight, R.CONC);

    // Main deep market hall (-8.2..+8.2, -6.6..+2.0)
    b.box(-8.2, 0.14, -6.6, 8.2, 5.15, 2.0, marketWall, R.PLAST);
    b.box(-8.32, 4.55, 1.95, 8.32, 5.20, 2.25, marketTrim, R.STEEL);

    // 5 street-front rolling-shutter kios bays with vibrant Jakarta market awnings!
    const awningCols = [PAL.awningTerrac, PAL.awningForest, PAL.awningMustard, PAL.awningNavy, PAL.awningTerrac];
    for (let i = 0; i < 5; i++) {
      const x0 = -7.6 + i * 3.1;
      const x1 = x0 + 2.75;
      const xm = (x0 + x1) * 0.5;
      // Pilaster dividers + dark shutter recess
      b.box(x0 - 0.18, 0.14, 1.92, x0, 4.55, 2.22, PAL.concreteLight, R.CONC);
      b.box(x0 + 0.08, 0.24, 1.94, x1 - 0.08, 2.75, 2.06, PAL.steelDark, R.STEEL);
      // Display counter table outside stall
      b.box(x0 + 0.22, 0.14, 2.08, x1 - 0.22, 0.88, 2.75, PAL.teakWood, R.WOOD);
      // Sloped canvas/corrugated market awning
      b.monoRoof(x0 - 0.05, 2.0, x1 + 0.05, 3.65, 3.35, 2.82, true, awningCols[i]);
      b.box(x0 - 0.05, 2.72, 3.60, x1 + 0.05, 2.95, 3.68, awningCols[i], R.FABRIC);
      // Upper ventilation louver transom
      b.window('+Z', xm, 3.55, 2.0, 2.1, 0.85, { panes: 3, sill: false, frameHex: PAL.mullionDark });
    }
    b.box(7.92, 0.14, 1.92, 8.10, 4.55, 2.22, PAL.concreteLight, R.CONC);

    // Lower sweeping hip roof skirt + raised clerestory monitor ventilation roof (`atap monitor pasar`)!
    b.hipRoof(-8.3, -6.7, 8.3, 2.1, 5.20, 1.95, { overhang: 0.62, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.steelDark });
    b.box(-5.4, 6.75, -4.2, 5.4, 7.65, -0.4, PAL.plasterWhite, R.PLAST);
    b.box(-5.48, 7.0, -0.42, 5.48, 7.48, -0.34, PAL.steelDark, R.STEEL);
    b.gableRoof(-5.6, -4.35, 5.6, -0.25, 7.65, 1.35, { ridgeAxis: 'X', overhang: 0.45, slate: true, wallHex: PAL.plasterWhite, fasciaHex: marketTrim });

    b.yardTree(-7.6, 0.14, 5.6, 1.0);
    // Real delivery & motorbike bays
    b.addParkingBay(-3.6, 5.5, 0.15, 0, 'car');
    b.addParkingBay(2.2, 5.5, 0.15, 0, 'car');
    b.motoRow(5.5, 8.3, 5.3, 3, 0.15);
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 6) Gereja Tropis Jakarta (steep slate gable sanctuary, sandstone buttresses, tall lancet windows, bronze cross bell tower)
  function buildGerejaTropisJakarta() {
    const W = 15.0, D = 14.0, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const sandWall = 0xe2d8c7;
    const brickTrim = 0x8f563e;
    const bronze = 0x4c443b;

    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.paverDrive, R.CONC);
    b.paving(-hw + 0.5, 1.4, hw - 0.5, hd - 0.4, 0.13, PAL.paverWarm, R.TILE);

    // Raised sanctuary plinth & steps
    b.box(-5.2, 0.12, -6.1, 4.4, 0.62, 2.2, PAL.concreteBase, R.CONC);
    b.box(-2.2, 0.12, 2.2, 1.4, 0.36, 3.0, PAL.concreteLight, R.CONC);

    // Main sanctuary nave (-4.9..+4.1, -5.9..+1.8)
    b.box(-4.9, 0.62, -5.9, 4.1, 6.2, 1.8, sandWall, R.PLAST);
    // Exterior brick-tone pilasters along side nave walls
    for (const pz of [-5.2, -3.0, -0.8, 1.4]) {
      b.box(-5.22, 0.62, pz - 0.22, -4.88, 6.15, pz + 0.22, brickTrim, R.PLAST);
      b.box(4.08, 0.62, pz - 0.22, 4.42, 6.15, pz + 0.22, brickTrim, R.PLAST);
    }
    // Tall vertical sanctuary lancet windows + grand timber entry door + narthex canopy
    b.door('+Z', -0.4, 0.62, 1.8, 2.0, 2.95, PAL.darkWood);
    b.monoRoof(-2.4, 1.75, 1.6, 3.35, 3.95, 3.55, true, bronze);
    b.boxC(-2.15, 0.36, 3.15, 0.28, 3.22, 0.28, PAL.concreteLight, R.CONC);
    b.boxC(1.35, 0.36, 3.15, 0.28, 3.22, 0.28, PAL.concreteLight, R.CONC);
    for (const wx of [-3.3, 2.5]) {
      b.window('+Z', wx, 1.35, 1.8, 1.25, 3.65, { panes: 1, hood: true, frameHex: bronze });
    }
    b.window('+Z', -0.4, 4.35, 1.8, 1.8, 2.85, { panes: 2, sill: true, frameHex: bronze });
    for (const wz of [-4.1, -1.9, 0.3]) {
      b.window('-X', wz, 1.55, -4.9, 1.15, 3.25, { panes: 1, hood: true, frameHex: bronze });
      b.window('+X', wz, 1.55, 4.1, 1.15, 3.25, { panes: 1, hood: true, frameHex: bronze });
    }

    // Steep tropical dark-slate gable sanctuary roof!
    b.gableRoof(-5.05, -6.0, 4.25, 1.9, 6.2, 3.85, { ridgeAxis: 'Z', overhang: 0.62, slate: true, wallHex: sandWall, fasciaHex: bronze });

    // Minimalist architectural bell/cross tower on right flank rising to 12.6 m!
    const tx = 5.45, tz = 0.85;
    b.boxC(tx, 0.12, tz, 2.15, 10.4, 2.15, sandWall, R.PLAST);
    b.boxC(tx, 8.2, tz, 2.28, 1.65, 2.28, brickTrim, R.PLAST);
    // Clean bronze architectural cross crown
    b.boxC(tx, 10.52, tz, 0.22, 2.08, 0.22, bronze, R.BRUSH);
    b.boxC(tx, 11.72, tz, 1.18, 0.22, 0.22, bronze, R.BRUSH);

    b.yardTree(-6.1, 0.12, 4.6, 1.1);
    b.yardTree(6.1, 0.12, 4.8, 0.95);
    buildLowFenceWithGate(b, hw, hd - 0.08, 3.0, sandWall, bronze, PAL, R);

    b.addParkingBay(-3.8, 5.3, 0.13, 0, 'car');
    b.addParkingBay(3.8, 5.3, 0.13, 0, 'car');
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 7) Hotel Butik 4 Lantai (travertine podium, porte-cochere drop-off, 3 floors recessed glass-rail balconies + bronze fins)
  function buildHotelButik4lt() {
    const W = 16.0, D = 14.0, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const travertine = 0xded5c5;
    const warmCharc = 0x43464b;
    const bronze = 0x5c4d3e;

    // Paved hotel forecourt + porte-cochere driveway apron
    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.paverDrive, R.CONC);
    b.paving(-hw + 0.4, 0.8, hw - 0.4, hd - 0.3, 0.13, PAL.paverWarm, R.TILE);

    // Double-height travertine ground lobby podium (-7.1..+7.1, -6.2..+1.2)
    b.box(-7.1, 0.12, -6.2, 7.1, 4.25, 1.2, travertine, R.CONC);
    b.door('+Z', 0, 0.14, 1.2, 2.4, 3.1, PAL.darkWood);
    b.window('+Z', -4.4, 0.55, 1.2, 3.6, 3.1, { panes: 3, sill: false, frameHex: bronze });
    b.window('+Z', 4.4, 0.55, 1.2, 3.6, 3.1, { panes: 3, sill: false, frameHex: bronze });

    // Deep teak-soffit cantilevered porte-cochere drop-off canopy (+1.2..+4.6)
    b.box(-4.2, 3.75, 1.2, 4.2, 4.35, 4.55, warmCharc, R.STEEL);
    b.box(-4.05, 3.68, 1.25, 4.05, 3.76, 4.45, PAL.teakWood, R.WOOD);
    b.boxC(-3.7, 0.12, 4.2, 0.46, 3.65, 0.46, travertine, R.CONC);
    b.boxC(3.7, 0.12, 4.2, 0.46, 3.65, 0.46, travertine, R.CONC);

    // 3 upper guest-room storeys (y = 4.25..14.45, slightly stepped back for podium depth)
    b.box(-6.9, 4.25, -6.0, 6.9, 14.45, 0.4, PAL.plasterWarm, R.PLAST);
    // Vertical architectural bronze fins framing the 3 guest bays
    for (const fx of [-6.95, -2.35, 2.35, 6.95]) {
      b.boxC(fx, 4.25, 0.65, 0.28, 10.2, 0.72, bronze, R.STEEL);
    }
    // 3 floors of recessed balconies with glass railings & teak soffits
    for (let fl = 0; fl < 3; fl++) {
      const yFl = 4.35 + fl * 3.30;
      for (const [u0, u1, xc] of [[-6.7, -2.55, -4.62], [-2.15, 2.15, 0], [2.55, 6.7, 4.62]]) {
        b.balcony('+Z', u0, u1, yFl, 0.4, 1.05, { slabHex: travertine, railHex: bronze, solidKickH: 0.16, railH: 1.04, glassRail: true, woodSoffit: true });
        b.window('+Z', xc, yFl + 0.18, 0.4, (u1 - u0) - 0.55, 2.35, { panes: 3, sill: false, frameHex: warmCharc });
      }
      for (const wx of [-4.4, 0, 4.4]) {
        b.window('-Z', wx, yFl + 0.45, -6.0, 2.6, 1.95, { panes: 3, hood: true, frameHex: warmCharc });
      }
    }

    // Flat crown parapet + mechanical penthouse core
    b.flatRoof(-6.95, -6.05, 6.95, 0.45, 14.45, { parapetH: 0.85, parapetHex: warmCharc, copingHex: bronze, addMech: true });
    b.boxC(0, 14.50, -3.0, 5.2, 1.25, 3.4, travertine, R.CONC);

    // Tropical entrance planter boxes & trees
    b.box(-7.5, 0.12, 2.4, -5.2, 0.58, 4.4, travertine, R.CONC);
    b.box(5.2, 0.12, 2.4, 7.5, 0.58, 4.4, travertine, R.CONC);
    b.yardTree(-6.35, 0.58, 3.4, 0.92);
    b.yardTree(6.35, 0.58, 3.4, 0.92);

    // Real valet / drop-off parking bays (zero fake cars!)
    b.addParkingBay(0, 2.9, 0.13, 0, 'car');
    b.addParkingBay(-4.2, 5.6, 0.13, 0, 'car');
    b.addParkingBay(4.2, 5.6, 0.13, 0, 'car');
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 8) Lapangan Olahraga RW Jakarta (Futsal/Basket court painted blue+emerald, goals, hoops, perimeter net posts & spectator saung)
  function buildLapanganRwJakarta() {
    const W = 18.0, D = 14.0, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const courtBlue = 0x265688;
    const courtGreen = 0x2d6a4f;
    const lineWhite = 0xf2f2ee;
    const fenceGreen = 0x264836;

    // Grounded concrete pad + emerald run-off apron + painted royal-blue futsal/basket playing deck
    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.paverDrive, R.CONC);
    b.paving(-8.1, -6.1, 4.9, 5.5, 0.13, courtGreen, R.CONC);
    b.paving(-7.1, -5.2, 3.9, 4.6, 0.145, courtBlue, R.CONC);

    // Crisp white painted court markings (perimeter, half-court, center circle box, twin penalty boxes)
    b.paving(-7.05, -5.15, 3.85, -5.03, 0.155, lineWhite, R.CONC);
    b.paving(-7.05, 4.43, 3.85, 4.55, 0.155, lineWhite, R.CONC);
    b.paving(-7.05, -5.15, -6.93, 4.55, 0.155, lineWhite, R.CONC);
    b.paving(3.73, -5.15, 3.85, 4.55, 0.155, lineWhite, R.CONC);
    b.paving(-1.66, -5.15, -1.54, 4.55, 0.155, lineWhite, R.CONC); // half-court line
    b.paving(-2.55, -1.15, -0.65, -1.03, 0.155, lineWhite, R.CONC);
    b.paving(-2.55, 0.43, -0.65, 0.55, 0.155, lineWhite, R.CONC);
    // Penalty boxes
    b.paving(-7.05, -1.95, -5.25, -1.83, 0.155, lineWhite, R.CONC);
    b.paving(-7.05, 1.23, -5.25, 1.35, 0.155, lineWhite, R.CONC);
    b.paving(-5.37, -1.95, -5.25, 1.35, 0.155, lineWhite, R.CONC);
    b.paving(2.05, -1.95, 3.85, -1.83, 0.155, lineWhite, R.CONC);
    b.paving(2.05, 1.23, 3.85, 1.35, 0.155, lineWhite, R.CONC);
    b.paving(2.05, -1.95, 2.17, 1.35, 0.155, lineWhite, R.CONC);

    // Twin futsal goals + twin basketball hoops/backboards at both ends
    for (const gx of [-7.1, 3.9]) {
      const dir = gx < 0 ? -1 : 1;
      b.boxC(gx, 0.15, -1.05, 0.10, 1.85, 0.10, lineWhite, R.STEEL);
      b.boxC(gx, 0.15, 0.45, 0.10, 1.85, 0.10, lineWhite, R.STEEL);
      b.box(gx - 0.05, 1.92, -1.10, gx + 0.05, 2.02, 0.50, lineWhite, R.STEEL);
      // Basketball stanchion + backboard behind goal
      const bx = gx + dir * 0.65;
      b.boxC(bx, 0.15, -0.30, 0.16, 3.25, 0.16, PAL.steelDark, R.STEEL);
      b.boxC(bx - dir * 0.25, 2.95, -0.30, 0.10, 0.95, 1.45, lineWhite, R.STEEL);
      b.boxC(bx - dir * 0.48, 2.82, -0.30, 0.42, 0.06, 0.42, 0xd85228, R.STEEL);
    }

    // Perimeter ball-catch fence posts, top rail & 4 corner floodlights
    for (const fx of [-8.25, -4.2, 0.2, 4.95]) {
      b.boxC(fx, 0.12, -6.25, 0.12, 3.5, 0.12, fenceGreen, R.STEEL);
      b.boxC(fx, 0.12, 5.65, 0.12, 3.5, 0.12, fenceGreen, R.STEEL);
    }
    b.box(-8.25, 3.55, -6.30, 4.95, 3.66, -6.18, fenceGreen, R.STEEL);
    b.box(-8.25, 0.12, -6.30, 4.95, 0.92, -6.12, PAL.concreteLight, R.CONC);
    b.box(-8.32, 3.55, -6.25, -8.18, 3.66, 5.65, fenceGreen, R.STEEL);
    // Corner floodlight masts
    for (const [lx, lz] of [[-8.25, -6.25], [4.95, -6.25], [-8.25, 5.65], [4.95, 5.65]]) {
      b.boxC(lx, 3.55, lz, 0.10, 1.0, 0.10, PAL.steelSilver, R.STEEL);
      b.boxC(lx, 4.45, lz, 0.48, 0.22, 0.24, PAL.steelDark, R.STEEL);
    }

    // Spectator timber bench shelter (saung pinggir lapangan) on right flank + shade trees
    b.box(5.6, 0.12, -4.0, 8.2, 0.34, 1.8, PAL.paverWarm, R.CONC);
    for (const sz of [-3.7, 1.5]) {
      b.boxC(5.8, 0.34, sz, 0.14, 2.35, 0.14, PAL.darkWood, R.WOOD);
      b.boxC(8.0, 0.34, sz, 0.14, 2.35, 0.14, PAL.darkWood, R.WOOD);
    }
    b.monoRoof(5.45, -4.2, 8.35, 2.0, 2.95, 2.55, true, PAL.awningForest);
    b.box(6.1, 0.34, -3.2, 6.75, 0.78, 1.1, PAL.teakWood, R.WOOD);
    b.yardTree(7.1, 0.12, -5.4, 1.0);
    b.yardTree(7.1, 0.12, 3.1, 0.95);

    b.motoRow(5.6, 8.2, 5.1, 3, 0.13);
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 9) Pelataran Parkir Terbuka CBD (asphalt surface lot, white bay stripes, pos karcis, boom gate & 6 real car + 4 real moto bays!)
  function buildParkirTerbukaCbd() {
    const W = 18.0, D = 15.0, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const asphalt = 0x3b3e44;
    const stripe = 0xeceae2;
    const boothBlue = 0x1e4d8c;
    const warnYellow = 0xd9a11e;

    // Grounded asphalt lot + perimeter concrete curb + rear planter strip
    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.concreteBase, R.CONC);
    b.paving(-hw + 0.35, -hd + 0.35, hw - 0.35, hd - 0.35, 0.135, asphalt, R.CONC);
    b.box(-hw + 0.2, 0.12, -hd + 0.1, hw - 0.2, 0.58, -hd + 0.65, PAL.concreteLight, R.CONC);
    b.box(-hw + 0.2, 0.12, -hd + 0.65, -hw + 0.58, 0.58, hd - 0.4, PAL.concreteLight, R.CONC);
    b.box(hw - 0.58, 0.12, -hd + 0.65, hw - 0.2, 0.58, hd - 0.4, PAL.concreteLight, R.CONC);

    // Crisp white stall markings & concrete wheel stops for the 4 rear car stalls
    for (let i = 0; i <= 4; i++) {
      const sx = -7.4 + i * 2.8;
      b.paving(sx - 0.05, -6.9, sx + 0.05, -2.0, 0.145, stripe, R.CONC);
    }
    for (const cx of [-6.0, -3.2, -0.4, 2.4]) {
      b.boxC(cx, 0.14, -6.55, 1.65, 0.12, 0.18, PAL.concreteLight, R.CONC);
      b.addParkingBay(cx, -4.5, 0.14, -Math.PI * 0.5, 'car');
    }
    // 2 right-flank car stalls
    b.paving(4.8, -6.9, 7.6, -6.8, 0.145, stripe, R.CONC);
    b.paving(4.8, -1.7, 7.6, -1.6, 0.145, stripe, R.CONC);
    b.paving(4.8, 3.8, 7.6, 3.9, 0.145, stripe, R.CONC);
    b.addParkingBay(6.2, -4.4, 0.14, -Math.PI * 0.5, 'car');
    b.addParkingBay(6.2, 1.3, 0.14, -Math.PI * 0.5, 'car');

    // Ticket & security booth (Pos Karcis Parkir) with wrap-around 3D glass windows + blue-white canopy + boom barrier
    b.box(-2.3, 0.14, 4.1, -0.3, 2.65, 6.2, PAL.plasterWhite, R.PLAST);
    b.box(-2.36, 0.14, 4.04, -0.24, 1.05, 6.26, boothBlue, R.STEEL);
    b.box(-2.65, 2.65, 3.75, 0.05, 3.02, 6.55, boothBlue, R.STEEL);
    b.window('+Z', -1.3, 1.15, 6.2, 1.45, 1.15, { panes: 2, sill: false, frameHex: PAL.mullionDark });
    b.window('+X', 5.15, 1.15, -0.3, 1.45, 1.15, { panes: 2, sill: false, frameHex: PAL.mullionDark });
    b.window('-X', 5.15, 1.15, -2.3, 1.45, 1.15, { panes: 2, sill: false, frameHex: PAL.mullionDark });
    // Boom gate pedestal & horizontal yellow-black barrier arm across entry lane
    b.boxC(0.22, 0.14, 5.55, 0.36, 1.12, 0.36, warnYellow, R.STEEL);
    b.box(0.35, 0.96, 5.50, 3.15, 1.08, 5.60, warnYellow, R.STEEL);
    b.box(1.15, 0.96, 5.49, 1.55, 1.09, 5.61, PAL.steelDark, R.STEEL);
    b.box(2.15, 0.96, 5.49, 2.55, 1.09, 5.61, PAL.steelDark, R.STEEL);
    // Parking lot floodlight mast
    b.boxC(-7.8, 0.14, 0.5, 0.14, 3.65, 0.14, PAL.steelSilver, R.STEEL);
    b.boxC(-7.8, 3.68, 0.5, 0.55, 0.18, 0.28, PAL.steelDark, R.STEEL);

    // Shade trees in corner planter boxes + left-front motorbike parking zone
    b.yardTree(-7.8, 0.14, -6.4, 0.95);
    b.yardTree(7.8, 0.14, 5.8, 0.95);
    b.motoRow(-7.6, -3.8, 5.2, 4, 0.14);
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 10) RPTRA DKI Jakarta (Betawi-modern open pendopo, jogging track loop, lush turf, playground & 4 shade trees)
  function buildRptraJakarta() {
    const W = 18.0, D = 15.0, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const accentOrange = 0xd46a28;
    const accentTeal = 0x26756b;
    const white = 0xf0ece2;

    // Grounded emerald park turf + perimeter warm-paver jogging track loop
    b.box(-hw, -0.18, -hd, hw, 0.12, hd, PAL.lawnGreen, R.FABRIC);
    b.paving(-8.2, -6.7, 8.2, -5.2, 0.135, PAL.paverWarm, R.TILE);
    b.paving(-8.2, 4.9, 8.2, 6.4, 0.135, PAL.paverWarm, R.TILE);
    b.paving(-8.2, -5.2, -6.7, 4.9, 0.135, PAL.paverWarm, R.TILE);
    b.paving(6.7, -5.2, 8.2, 4.9, 0.135, PAL.paverWarm, R.TILE);
    // Central welcoming entry walkway from street gate to pendopo
    b.paving(-1.8, -0.6, 1.8, hd - 0.2, 0.14, PAL.paverWarm, R.TILE);

    // Betawi-modern RPTRA open pendopo pavilion (-4.2..+4.2, -5.2..-0.4)
    b.box(-4.2, 0.12, -5.2, 4.2, 0.44, -0.4, PAL.concreteLight, R.CONC);
    b.paving(-4.0, -5.0, 4.0, -0.6, 0.45, PAL.paverWarm, R.TILE);
    for (const cx of [-3.7, 0, 3.7]) {
      for (const cz of [-4.7, -0.9]) {
        b.boxC(cx, 0.44, cz, 0.34, 2.95, 0.34, white, R.CONC);
        b.boxC(cx, 0.44, cz, 0.42, 0.48, 0.42, accentOrange, R.CONC);
      }
    }
    // Rear colorful RPTRA community room backdrop wall + terracotta Limasan pendopo roof
    b.box(-3.6, 0.44, -4.9, 3.6, 3.35, -3.7, white, R.PLAST);
    b.box(-3.65, 2.85, -3.72, 3.65, 3.32, -3.62, accentTeal, R.PLAST);
    b.hipRoof(-4.4, -5.4, 4.4, -0.2, 3.45, 2.25, { overhang: 0.68, slate: false, fasciaHex: accentOrange, soffitHex: PAL.teakWood });

    // Children's play zone (right green lawn: colorful slide + climbing deck) & park benches
    b.box(3.4, 0.12, 1.2, 5.4, 1.35, 3.0, accentTeal, R.STEEL);
    b.monoRoof(3.2, 1.0, 5.6, 3.2, 2.45, 2.15, true, accentOrange);
    b.box(2.6, 0.12, 1.8, 3.5, 0.85, 2.5, 0xd8a124, R.STEEL); // slide chute
    // Timber park benches along jogging track
    b.box(-5.6, 0.14, 1.4, -3.2, 0.62, 2.05, PAL.teakWood, R.WOOD);
    b.box(-5.6, 0.14, 3.1, -3.2, 0.62, 3.75, PAL.teakWood, R.WOOD);

    // 4 lush sculpted tropical shade trees inside park corners
    b.yardTree(-6.2, 0.12, -3.8, 1.15);
    b.yardTree(6.2, 0.12, -3.8, 1.15);
    b.yardTree(-5.2, 0.12, 3.6, 1.0);
    b.yardTree(5.8, 0.12, 3.8, 1.05);

    buildLowFenceWithGate(b, hw, hd - 0.08, 3.4, white, accentTeal, PAL, R);
    b.motoRow(-7.4, -4.4, 5.6, 3, 0.14);
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  // 11) Kavling Proyek Konstruksi CBD (blue-white steel hoarding, 2-storey container direksi keet, rebar foundation & yellow crane)
  function buildProyekKonstruksiCbd() {
    const W = 18.0, D = 14.5, hw = W * 0.5, hd = D * 0.5;
    const b = new LotBuilder(W, D);
    const hoardBlue = 0x1d528a;
    const containerBlue = 0x2a5c8f;
    const craneYellow = 0xd69e1c;
    const gravel = 0x7a746a;

    // Compacted gravel work site pad
    b.box(-hw, -0.18, -hd, hw, 0.12, hd, gravel, R.CONC);
    b.paving(-3.2, 1.5, 3.2, hd - 0.1, 0.13, PAL.concreteBase, R.CONC);

    // Perimeter corrugated project hoarding (pagar seng proyek, height 2.35 m) with yellow safety stripe & front double gate
    const hz = hd - 0.14;
    b.box(-hw + 0.12, 0.12, -hd + 0.12, hw - 0.12, 2.35, -hd + 0.30, hoardBlue, R.STEEL);
    b.box(-hw + 0.12, 0.12, -hd + 0.30, -hw + 0.30, 2.35, hz, hoardBlue, R.STEEL);
    b.box(hw - 0.30, 0.12, -hd + 0.30, hw - 0.12, 2.35, hz, hoardBlue, R.STEEL);
    // Front hoarding wings flanking wide site truck gate (-2.8..+2.8)
    b.box(-hw + 0.12, 0.12, hz - 0.18, -2.8, 2.35, hz, hoardBlue, R.STEEL);
    b.box(-hw + 0.10, 1.72, hz - 0.20, -2.8, 2.02, hz + 0.03, PAL.plasterWhite, R.STEEL);
    b.box(-hw + 0.10, 0.55, hz - 0.20, -2.8, 0.72, hz + 0.03, craneYellow, R.STEEL);
    b.box(2.8, 0.12, hz - 0.18, hw - 0.12, 2.35, hz, hoardBlue, R.STEEL);
    b.box(2.8, 1.72, hz - 0.20, hw - 0.10, 2.02, hz + 0.03, PAL.plasterWhite, R.STEEL);
    b.box(2.8, 0.55, hz - 0.20, hw - 0.10, 0.72, hz + 0.03, craneYellow, R.STEEL);

    // 2-storey stacked shipping-container site office (Direksi Keet) on left flank (-7.8..-3.4, -5.6..+1.4)
    b.box(-7.8, 0.12, -5.6, -3.4, 2.85, 1.4, containerBlue, R.STEEL);
    b.box(-7.8, 2.85, -5.6, -3.4, 5.55, 1.4, PAL.plasterWhite, R.STEEL);
    b.box(-7.88, 5.45, -5.68, -3.32, 5.72, 1.48, hoardBlue, R.STEEL);
    // 3D office windows on both container levels (also satisfies C-mid glazing invariant!)
    for (const wz of [-3.9, -1.9, 0.0]) {
      b.window('+X', wz, 1.05, -3.4, 1.35, 1.05, { panes: 2, sill: false, frameHex: PAL.mullionDark });
      b.window('+X', wz, 3.75, -3.4, 1.35, 1.05, { panes: 2, sill: false, frameHex: PAL.mullionDark });
    }
    b.window('+Z', -5.6, 3.75, 1.4, 2.2, 1.05, { panes: 2, sill: false, frameHex: PAL.mullionDark });
    b.door('+Z', -5.6, 0.12, 1.4, 1.05, 2.15, PAL.steelDark);
    b.acUnit('+X', -0.8, 2.2, -3.4);
    b.acUnit('+X', -0.8, 4.9, -3.4);

    // Active concrete foundation pad + starter columns + stacked material pallets
    b.box(-0.6, 0.12, -5.8, 6.8, 0.52, 1.4, PAL.concreteLight, R.CONC);
    for (const cx of [0.6, 3.2, 5.8]) {
      for (const cz of [-4.6, -2.0, 0.4]) {
        b.boxC(cx, 0.52, cz, 0.52, 2.45, 0.52, PAL.concreteBase, R.CONC);
        b.boxC(cx, 2.97, cz, 0.34, 0.65, 0.34, PAL.steelDark, R.STEEL);
      }
    }
    b.box(-1.8, 0.12, 2.2, 1.4, 1.05, 3.6, PAL.paverWarm, R.CONC); // stacked precast blocks

    // Slender yellow steel site crane mast + horizontal jib + counter-jib rising cleanly to 9.5 m!
    const crX = 6.2, crZ = -4.2;
    b.boxC(crX, 0.52, crZ, 1.25, 0.55, 1.25, PAL.concreteDark, R.CONC);
    b.boxC(crX, 1.07, crZ, 0.72, 7.6, 0.72, craneYellow, R.STEEL);
    b.boxC(crX, 8.67, crZ, 0.95, 0.82, 0.95, PAL.plasterWhite, R.STEEL); // operator cab
    b.box(crX - 7.8, 8.25, crZ - 0.28, crX + 2.2, 8.68, crZ + 0.28, craneYellow, R.STEEL); // jib boom
    b.boxC(crX + 1.8, 8.15, crZ, 0.95, 0.68, 0.75, PAL.concreteDark, R.CONC); // counterweight

    // Real site pickup/truck bays inside front apron
    b.addParkingBay(-4.6, 5.1, 0.13, 0, 'car');
    b.addParkingBay(4.4, 5.1, 0.13, 0, 'car');
    b.thresholdZ = hd - 0.1;
    return b.build();
  }

  return {
    sekolah_jakarta_2lt: buildSekolahJakarta2lt,
    masjid_jami_jakarta: buildMasjidJamiJakarta,
    klinik_puskesmas_2lt: buildKlinikPuskesmas2lt,
    kantor_kelurahan_2lt: buildKantorKelurahan2lt,
    pasar_tradisional_los: buildPasarTradisionalLos,
    gereja_tropis_jakarta: buildGerejaTropisJakarta,
    hotel_butik_4lt: buildHotelButik4lt,
    lapangan_rw_jakarta: buildLapanganRwJakarta,
    parkir_terbuka_cbd: buildParkirTerbukaCbd,
    rptra_jakarta: buildRptraJakarta,
    proyek_konstruksi_cbd: buildProyekKonstruksiCbd,
  };
}

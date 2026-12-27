/**
 * Global-Coordinate Regional Certification Table & Inter-Regional Connectivity Graph.
 *
 * Gambir is Validation Region #1 inside JakSim's global coordinate space (`1 unit = 1 m`),
 * NOT an isolated simulation. Expanding to Harmoni, Thamrin, Menteng, Tanah Abang, Senen,
 * or Senayan requires certifying rendered surfaces & flipping `active: true` — zero engine rewrites.
 */

export const CERTIFIED_REGIONS = Object.freeze([
  {
    id: 'gambir_core',
    name: 'Gambir & Medan Merdeka Core',
    minX: -960, maxX: 720,
    minZ: -1920, maxZ: -180,
    active: true,
  },
  {
    id: 'thamrin_hi',
    name: 'Thamrin · Sarinah · Bundaran HI',
    minX: -960, maxX: 600,
    minZ: -180, maxZ: 1550,
    active: false,
  },
  {
    id: 'menteng_cikini',
    name: 'Menteng · Gondangdia · Cikini',
    minX: 600, maxX: 2200,
    minZ: -950, maxZ: 1550,
    active: false,
  },
  {
    id: 'tanah_abang_cideng',
    name: 'Tanah Abang · Cideng · Slipi',
    minX: -2600, maxX: -960,
    minZ: -1600, maxZ: 1550,
    active: false,
  },
  {
    id: 'harmoni_grogol',
    name: 'Harmoni · Tomang · Grogol',
    minX: -4500, maxX: -800,
    minZ: -2600, maxZ: -1200,
    active: false,
  },
  {
    id: 'kemanggisan_slipi_barat',
    name: 'Kemanggisan · Palmerah · Slipi Barat',
    minX: -4500, maxX: -2600,
    minZ: -1200, maxZ: 1550,
    active: false,
  },
  {
    id: 'senen_kemayoran',
    name: 'Senen · Pasar Baru · Kemayoran',
    minX: 720, maxX: 2400,
    minZ: -2600, maxZ: -950,
    active: false,
  },
  {
    id: 'sawah_besar_hayam_wuruk',
    name: 'Sawah Besar · Hayam Wuruk · Pecenongan Utara',
    minX: -800, maxX: 720,
    minZ: -2600, maxZ: -1920,
    active: false,
  },
  {
    id: 'senayan_scbd',
    name: 'Sudirman · Senayan · GBK · SCBD',
    minX: -4500, maxX: 1250,
    minZ: 1550, maxZ: 6400,
    active: false,
  },
  {
    id: 'kebayoran_senayan_selatan',
    name: 'Kebayoran Baru · Blok M · Panglima Polim',
    minX: -4500, maxX: 1250,
    minZ: 6400, maxZ: 7200,
    active: false,
  },
]);

export const GAMBIR_BOUNDS = CERTIFIED_REGIONS[0];

/**
 * Verified global-coordinate border portals linking Gambir Validation Region #1
 * to neighboring Jakarta districts (macro <-> micro citizen handoffs with zero random pop).
 */
export const GAMBIR_BORDER_PORTALS = Object.freeze([
  { id: 'border_thamrin_w',   name: 'Koridor Thamrin Barat (Patung Kuda)',   fromRegion: 'gambir_core', targetRegion: 'thamrin_hi',         mode: 'walk', x: -545, z: -215, dirX: 0,  dirZ: 1  },
  { id: 'border_thamrin_e',   name: 'Koridor Thamrin Timur (Indosat/ESDM)',  fromRegion: 'gambir_core', targetRegion: 'thamrin_hi',         mode: 'walk', x: -462, z: -215, dirX: 0,  dirZ: 1  },
  { id: 'border_kebon_sirih', name: 'Koridor Balai Kota / Kebon Sirih',      fromRegion: 'gambir_core', targetRegion: 'thamrin_hi',         mode: 'walk', x: 96,   z: -212, dirX: 0,  dirZ: 1  },
  { id: 'border_menteng_e',   name: 'Koridor Tugu Tani / Menteng',           fromRegion: 'gambir_core', targetRegion: 'menteng_cikini',     mode: 'walk', x: 420,  z: -265, dirX: 1,  dirZ: 0  },
  { id: 'border_cideng_w',    name: 'Koridor Tanah Abang / Abdul Muis',      fromRegion: 'gambir_core', targetRegion: 'tanah_abang_cideng', mode: 'walk', x: -910, z: -690, dirX: -1, dirZ: 0  },
  { id: 'border_harmoni_nw',  name: 'Koridor Harmoni / Jl. Majapahit',       fromRegion: 'gambir_core', targetRegion: 'harmoni_grogol',     mode: 'walk', x: -720, z: -1540, dirX: -1, dirZ: -1 },
  { id: 'border_juanda_n',    name: 'Koridor Pasar Baru / St. Juanda',       fromRegion: 'gambir_core', targetRegion: 'harmoni_grogol',     mode: 'walk', x: 250,  z: -1830, dirX: 0,  dirZ: -1 },
  { id: 'border_pejambon_e',  name: 'Koridor Pejambon / Senen',              fromRegion: 'gambir_core', targetRegion: 'senen_kemayoran',    mode: 'walk', x: 640,  z: -860, dirX: 1,  dirZ: 0  },
]);

/**
 * Progressive Inter-Regional Walk/Transit Portals linking certified precincts:
 *   gambir_core <-> thamrin_hi <-> senayan_scbd
 */
export const INTER_REGIONAL_PORTALS = Object.freeze([
  ...GAMBIR_BORDER_PORTALS,
  { id: 'link_thamrin_to_gambir_w',  name: 'Koridor Thamrin -> Patung Kuda Barat', fromRegion: 'thamrin_hi',   targetRegion: 'gambir_core',  mode: 'walk', x: -545, z: -175, dirX: 0,  dirZ: -1 },
  { id: 'link_thamrin_to_gambir_e',  name: 'Koridor Thamrin -> Patung Kuda Timur', fromRegion: 'thamrin_hi',   targetRegion: 'gambir_core',  mode: 'walk', x: -462, z: -175, dirX: 0,  dirZ: -1 },
  { id: 'link_thamrin_to_senayan_w', name: 'Koridor Sudirman Barat (Dukuh Atas)',  fromRegion: 'thamrin_hi',   targetRegion: 'senayan_scbd', mode: 'walk', x: -740, z: 1540, dirX: 0,  dirZ: 1  },
  { id: 'link_thamrin_to_senayan_e', name: 'Koridor Sudirman Timur (Dukuh Atas)',  fromRegion: 'thamrin_hi',   targetRegion: 'senayan_scbd', mode: 'walk', x: -680, z: 1540, dirX: 0,  dirZ: 1  },
  { id: 'link_senayan_to_thamrin_w', name: 'Koridor Senayan -> Sudirman Utara W',  fromRegion: 'senayan_scbd', targetRegion: 'thamrin_hi',   mode: 'walk', x: -740, z: 1570, dirX: 0,  dirZ: -1 },
  { id: 'link_senayan_to_thamrin_e', name: 'Koridor Senayan -> Sudirman Utara E',  fromRegion: 'senayan_scbd', targetRegion: 'thamrin_hi',   mode: 'walk', x: -680, z: 1570, dirX: 0,  dirZ: -1 },
]);

/**
 * Citywide Inter-Regional Multimodal Connectivity Graph (walk borders + TransJakarta + KAI/KRL).
 * Any citizen in Gambir can commute to/from Harmoni, Thamrin, Menteng, Tanah Abang, Senen, or Senayan
 * through explicit physical portals, preserving identity across macro <-> micro transitions.
 */
export const REGIONAL_CONNECTIVITY_GRAPH = Object.freeze({
  nodes: CERTIFIED_REGIONS,
  edges: Object.freeze([
    { id: 'gambir_thamrin_walk',   from: 'gambir_core', to: 'thamrin_hi',         mode: 'walk',         corridor: 'Jl. M.H. Thamrin',     travelMin: 8  },
    { id: 'gambir_thamrin_tj1',    from: 'gambir_core', to: 'thamrin_hi',         mode: 'transjakarta', corridor: 'Koridor 1 Blok M-Kota', travelMin: 5  },
    { id: 'gambir_harmoni_walk',   from: 'gambir_core', to: 'harmoni_grogol',     mode: 'walk',         corridor: 'Jl. Majapahit/Juanda',  travelMin: 11 },
    { id: 'gambir_harmoni_tj1',    from: 'gambir_core', to: 'harmoni_grogol',     mode: 'transjakarta', corridor: 'Koridor 1/3/8',        travelMin: 6  },
    { id: 'gambir_menteng_walk',   from: 'gambir_core', to: 'menteng_cikini',     mode: 'walk',         corridor: 'Jl. Merdeka Timur',    travelMin: 9  },
    { id: 'gambir_menteng_rail',   from: 'gambir_core', to: 'menteng_cikini',     mode: 'rail',         corridor: 'Viaduk KAI/KRL Bogor', travelMin: 4  },
    { id: 'gambir_tanahabang_w',   from: 'gambir_core', to: 'tanah_abang_cideng', mode: 'walk',         corridor: 'Jl. Abdul Muis/Budi Kemuliaan', travelMin: 10 },
    { id: 'gambir_senen_walk',     from: 'gambir_core', to: 'senen_kemayoran',    mode: 'walk',         corridor: 'Jl. Pejambon/Lap. Banteng', travelMin: 8 },
    { id: 'gambir_senen_tj2',      from: 'gambir_core', to: 'senen_kemayoran',    mode: 'transjakarta', corridor: 'Koridor 2 Pulogadung', travelMin: 5  },
    { id: 'gambir_senayan_tj1',    from: 'gambir_core', to: 'senayan_scbd',       mode: 'transjakarta', corridor: 'Koridor 1 Sudirman',   travelMin: 18 },
    { id: 'thamrin_senayan_walk',  from: 'thamrin_hi',  to: 'senayan_scbd',       mode: 'walk',         corridor: 'Jl. Jend. Sudirman',   travelMin: 20 },
    { id: 'thamrin_menteng_walk',  from: 'thamrin_hi',  to: 'menteng_cikini',     mode: 'walk',         corridor: 'Jl. Wahid Hasyim',     travelMin: 9  },
    { id: 'harmoni_tanahabang_w',  from: 'harmoni_grogol', to: 'tanah_abang_cideng', mode: 'walk',      corridor: 'Jl. Cideng',           travelMin: 12 },
  ]),
});

export function findRegionAt(x, z) {
  for (let i = 0; i < CERTIFIED_REGIONS.length; i++) {
    const r = CERTIFIED_REGIONS[i];
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r;
  }
  return null;
}

export function isPointInCertifiedRegion(x, z) {
  for (let i = 0; i < CERTIFIED_REGIONS.length; i++) {
    const r = CERTIFIED_REGIONS[i];
    if (!r.active) continue;
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return true;
  }
  return false;
}

export function setCertifiedRegionActive(regionId, active = true) {
  let updated = false;
  for (let i = 0; i < CERTIFIED_REGIONS.length; i++) {
    const r = CERTIFIED_REGIONS[i];
    if (regionId === 'all' || r.id === regionId) {
      r.active = Boolean(active);
      updated = true;
    }
  }
  return updated;
}

export function getActiveRegionIds() {
  const out = [];
  for (let i = 0; i < CERTIFIED_REGIONS.length; i++) {
    if (CERTIFIED_REGIONS[i].active) out.push(CERTIFIED_REGIONS[i].id);
  }
  return out;
}

export function getConnectedRegions(regionId) {
  const out = [];
  const edges = REGIONAL_CONNECTIVITY_GRAPH.edges;
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (e.from === regionId) out.push({ region: e.to, edge: e });
    else if (e.to === regionId) out.push({ region: e.from, edge: e });
  }
  return out;
}

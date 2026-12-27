import { inGambirAdmin } from '../gambir-admin-scope.js';

// Only explicit host uses that morphology and a neighbouring terrace must never
// turn into housing. Do not infer occupancy from a tenant, a name fragment, or shape.
const INDUSTRIAL = new Set(['warehouse', 'industrial', 'factory', 'storage_tank', 'hangar']);
const CIVIC = new Set(['fire_station','police','police_station','sports_hall','sports_centre','grandstand','museum','temple']);
const SERVICE = new Set(['power_substation','substation','pumping_station','service','telecommunication']);
const TRADE = new Set(['restaurant','convenience','marketplace','pub','greengrocer','fast_food','bakery','fuel','mall','events_venue']);
const publicTag = {
  damkar: ['fire_station'], polisi: ['police','police_station'], puskesmas: ['clinic','hospital'],
  rumah_sakit: ['hospital'], klinik_apotek:['clinic','pharmacy'],
};
const publicName = /damkar|pemadam|gulkarmat|balakar|polsek|polres|polisi|puskesmas|rumah sakit|klinik|apotek|\brs(?:ud)?\b/i;

// A nearby Places pin may serve this parcel, but is not a building use.
// Keep the service-station registry as its own layer; don't turn schools,
// roofs, bus shelters, or PT Pertamina's office into hospitals.
export function gambirFacilityHost(record, x, z, facility) {
  if (!facility || !inGambirAdmin(x,z)) return facility || null;
  if (!publicTag[facility.kind]) return null;
  if (publicTag[facility.kind].includes(record.t)) return facility;
  if (record.t && record.t!=='yes' && record.t!=='public') return null;
  if (!record.n || !publicName.test(record.n) || record.n.toLowerCase()!==facility.name?.toLowerCase()) return null;
  return facility.provenance === 'verified' && (facility.source === 'osm' ||
    /^(?:dki_gulkarmat|polri_jakpus|dinkes_dki)_registry$/.test(facility.source)) ? facility : null;
}
export function gambirMappedHostUse(record, x, z, facility = null) {
  if (!record || record.lm || record.mon || record.siteRole || record.t === 'roof' || record.t === 'train_station') return null;
  let typ = null;
  if (CIVIC.has(record.t)) typ = 'institusi';
  else if (INDUSTRIAL.has(record.t)) typ = 'industri';
  else if (SERVICE.has(record.t)) typ = 'ancillary';
  else if (TRADE.has(record.t)) typ = 'komersial';
  else if (facility && gambirFacilityHost(record,x,z,facility)) typ = 'institusi';
  return typ && inGambirAdmin(x, z) ? typ : null;
}

// Legacy world-quarantine was emitted before ownership discovery included bare keys.
// A visual overlap flag is not evidence to remove documented structures. This
// only runs for listed IDs; explicit authored replacements/held records run separately.
export function protectsMappedGambirHost(r, coordScale, owner, partParent = false) {
  const ring = r?.r?.[0];
  if (!ring || ring.length < 6 || r.siteRole === 'held' || r.siteRole === 'roof-child') return false;
  if (!(owner || r.lm || r.mon || r.n || r.mh > 0 || partParent || (r.t && r.t !== 'yes'))) return false;
  let twiceArea = 0, sx=0, sz=0;
  for (let i=0; i<ring.length; i+=2) {
    const j=(i+2)%ring.length, cross=ring[i]*ring[j+1]-ring[j]*ring[i+1];
    twiceArea+=cross; sx+=(ring[i]+ring[j])*cross; sz+=(ring[i+1]+ring[j+1])*cross;
  }
  return twiceArea !== 0 && inGambirAdmin(coordScale*sx/(3*twiceArea),coordScale*sz/(3*twiceArea));
}

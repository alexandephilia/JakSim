/*
 * Evidence-anchored Jakarta street-food (PKL) culinary rows: pecel lele, sate, nasi goreng,
 * martabak, seafood & warung tenda corridors where generic zoning or road-class filters skip them.
 * Each row is tied to a verified OSM road ID from `public/compiled/world.json.gz`; the street-furniture
 * generator walks that road with clearance guards (`inBld`, `isSterile`, `roadNear`, `freePKL`) and
 * emits tents, customer benches (`SEATS`), motorbikes, warm night bulbs, and Layer-0 obstacles together.
 *
 * - kk30_pi_west: Jl. Kebon Kacang 30 along Plaza Indonesia west wall (`w1507033892`, Apr 2025 SV).
 * - sabang_*: Jl. H. Agus Salim (Sabang) culinary corridor (`w483591533`, `w1535321632`, `w18070225`),
 *   iconic Jakarta Pusat street-food strip (sate, pecel lele, bakmi, nasi goreng malam).
 * - pecenongan_*: Jl. Pecenongan (`w830969373`, `w837182072`), iconic night tenda seafood / martabak /
 *   pecel lele corridor north of Jl. Ir. H. Juanda.
 * - benhil_main: Jl. Bendungan Hilir (`w28218863`), dense Jakarta street-food & warung strip.
 */
export const PKL_ROWS = Object.freeze([
  { id: 'kk30_pi_west',     road: 'w1507033892', side: 'east', s0: 3.5,  s1End: 5.0,  pitch: 3.9, motoEvery: 2, cuisine: 'warung_tenda' },
  { id: 'sabang_north',     road: 'w483591533',  side: 'east', s0: 14.0, s1End: 14.0, pitch: 5.2, motoEvery: 2, cuisine: 'sate_pecel_lele' },
  { id: 'sabang_mid',       road: 'w1535321632', side: 'west', s0: 14.0, s1End: 14.0, pitch: 5.2, motoEvery: 2, cuisine: 'pecel_lele' },
  { id: 'sabang_south',     road: 'w18070225',   side: 'east', s0: 18.0, s1End: 18.0, pitch: 6.0, motoEvery: 3, cuisine: 'sate_nasgor' },
  { id: 'pecenongan_south', road: 'w830969373',  side: 'west', s0: 10.0, s1End: 10.0, pitch: 4.8, motoEvery: 2, cuisine: 'seafood_martabak' },
  { id: 'pecenongan_north', road: 'w837182072',  side: 'east', s0: 10.0, s1End: 10.0, pitch: 4.8, motoEvery: 2, cuisine: 'pecel_lele' },
  { id: 'benhil_main',      road: 'w28218863',   side: 'west', s0: 16.0, s1End: 16.0, pitch: 5.6, motoEvery: 3, cuisine: 'warung_tenda' },
]);

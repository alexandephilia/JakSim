# Kementerian Luar Negeri RI & Gedung Pancasila (Kompleks Pejambon) — Visual & Architectural Evidence Dossier

> **Status:** `VERIFIED` (math, perf, geo, build, and live 3-view browser visual inspection completed on 2026-12-20)
> **Tier:** `Tier A` (bespoke civic & heritage compound, `own: true` across all 11 compound footprints; real evidence only, zero simulated tenants)
> **District / Zone:** Jakarta Pusat · Pasar Baru / Gambir · Jl. Taman Pejambon No. 6–9 (`x = 574..818, z = -1140..-888`)
> **Owner Module:** `src/world/landmarks/kemenlu-precinct.js` (invoked from `src/world/landmarks/pejambon-rspad-kkp.js`, curation spread into `PEJAMBON_RSPAD_KKP_CURATION`)
> **Author / Session:** Antigravity — 2026-12-20

---

## 1. Anchor & Ownership Registry

Checked via `node scripts/who-owns.mjs` and `node scripts/inspect-zone.mjs --bbox 550,-1160,840,-920`.

| OSM / Overture ID | Verified Real Name | Footprint (m²) | Target Height (m) | Provenance | Owner |
|---|---|---|---|---|---|
| `w1201802725` | Gedung Pancasila · Kementerian Luar Negeri RI (1830) | 989 | 12.8 | `verified` | `kemenlu-precinct.js` |
| `w494607321` | Kementerian Luar Negeri RI · Gedung Tower Utama (1975/1990) | 4,387 | Stepped: 38.5 / 22.5 / 16.5 / 14.5 / 11.5 | `verified` | `kemenlu-precinct.js` |
| `w122152068` | Kementerian Luar Negeri RI · Gedung Pelayanan Terpadu | 938 | 13.5 | `verified` | `kemenlu-precinct.js` |
| `w122152151` | Kementerian Luar Negeri RI · Gedung Roeslan Abdulgani (BSKLN) | 896 | 24.5 | `verified` | `kemenlu-precinct.js` |
| `r7319360` | Kementerian Luar Negeri RI · Gedung Garuda (courtyard multipolygon) | 950 | 10.2 | `verified` | `kemenlu-precinct.js` |
| `w1215072311` | Kantin Diplomasi · Kemenlu RI | 1,142 | 11.4 | `verified` | `kemenlu-precinct.js` |
| `w504920270` | Paviliun Penghubung Selatan Gedung Pancasila · Kemenlu RI | 140 | 6.2 | `named` | `kemenlu-precinct.js` |
| `w504920271` | Masjid Nurul Iman & Paviliun Halaman · Kemenlu RI | 107 | 7.2 | `named` | `kemenlu-precinct.js` |
| `ov_e3f5213e3e` | Paviliun Tepi Sungai Kemenlu RI (Biro SDM / UKPBJ) | 238 | 8.2 | `named` | `kemenlu-precinct.js` |
| `ov_b3aaed74cb` | Paviliun Lapangan Tenis Kemenlu RI | 109 | 4.8 | `named` | `kemenlu-precinct.js` |
| `w492893382` | Gardu Listrik & Fasilitas Penunjang Kemenlu RI | 93 | 4.6 | `verified` | `kemenlu-precinct.js` |

### Key Non-Building OSM Anchors Inside Compound
- **Perimeter Road & Busway**: `w18076571` (`Jalan Pejambon`, `primary`, `w=8 m`), `w427813408` (`Transjakarta Busway Koridor 2`, `busway`, `w=3.6 m`, east curb).
- **Internal Compound Driveways**: `w557219809` (ceremonial front drop-off loop), `w557219810` (SE riverfront service lane), `w557219811` + `w974985615` + `w974988752` (North Main Gate & parking loop), `w974985616` (drive-through porte-cochere), `w1493200620` / `w1449308149` (North Gate entry), `w1493200619` (SW Gate entry).
- **Twin Ornamental Pools**: `w1248239459` (`97 m²`, SW front lawn pool) & `w1248239460` (`94 m²`, NE front lawn pool).
- **Ceremonial Flagpoles (`DX.flag`)**: Central Sang Saka Merah Putih at `(646.5, -1042.5)` plus 6 SW (`629.5..-1025.0 .. 638.5..-1018.5`) and 6 NE (`654.0..-1062.0 .. 663.5..-1054.5`) diplomatic poles flanking the twin pools.
- **Sports & Courtyard Areas**: `w490035244` (`t=pi`, Lapangan Tenis Kemlu, `27.3 m × 35.1 m`), `w498981729` (`t=pk`, Gedung Garuda central skylight/courtyard hole).
- **River Perimeter**: `w28756547` / `r11660747` / `w482170940` (Kali Ciliwung curving along east & southeast boundary).

---

## 2. Primary Visual & Documentary References

| Source | Date / View | Key Observations | Status |
|---|---|---|---|
| Google Maps Satellite (`©2026 Airbus, CNES/Airbus, Maxar`) | `final_step_131.png` (`20 m` scale bar, north-up full compound) | `w494607321` is NOT a single 40 m slab: it steps sharply across 4 distinct heights (11F tall NE-central tower core, 6F SW long diplomatic wing behind Gedung Pancasila, 4-5F SE riverfront deck with circular helipad, 3-4F NW KSIA Aspasaf wing with cream ribbed roof + 2 HVAC rows + low 3F arrival podium). Roofs of Tower Utama, Pelayanan Terpadu, and Roeslan Abdulgani are light cream/beige longitudinally ribbed concrete, NOT dark grey checkerboard. Gedung Garuda (`r7319360`) has a dark slate-grey 4-sided hipped roof framing a central square skylight/courtyard well. Kantin Diplomasi (`w1215072311`) has a steep light grey-beige 4-sided pyramid roof. Lapangan Tenis (`w490035244`) is a green/red surfaced court with terracotta pavilion. | `OBSERVED` |
| Google Street View — Jl. Taman Pejambon | May 2025 | Perimeter fence follows angled Jl. Taman Pejambon: low white concrete plinth, dark forest-green square posts, dark-green wrought-iron vertical pickets with gold spear tips, external trimmed hedge, black-and-white curb. North Main Gate has white moulded masonry pillars, black/gold picket gate leaves, and white flat-roofed `Pos Satpam`. Dark stone/slate monument sign wall facing Jl. Taman Pejambon carries 3D gold `KEMENTERIAN LUAR NEGERI / REPUBLIK INDONESIA`. | `OBSERVED` |
| Google Maps Compound Photo Spheres & Places Exterior Photos | Mar 2020, Jan 2021, Nov 2022 | **Gedung Pancasila**: 6 fluted white Greek Doric columns (wider center bay), flat white concrete portico roof terrace with rectangular raised central parapet (not triangular pediment), gold Garuda Pancasila + gold 3D `GEDUNG PANCASILA`, 3 multi-pane French double doors, 2 antique black cannons, warm terracotta hipped roof with 2 ridge cupolas. **Tower Utama porte-cochere**: mirror-polished cylindrical stainless columns, warm wood-slat soffit w/ linear LEDs, dark staggered slate feature wall + linear multi-jet water trough + 3D silver/white ministry title; NW wing burgundy curved canopy. **Pelayanan Terpadu**: 3F white ribbon bands, angular white ground fascia, dark piers, wood-soffit cantilevered canopy reading `PELAYANAN TERPADU`. **Roeslan Abdulgani**: 6-7F white concrete facade with semi-circular ground-floor arches, projecting belt canopy, and tall vertical white concrete fins framing recessed dark windows. **Front lawn**: black-and-white curbs, brown-tiled central flagpole pad, twin white-rimmed reflecting pools with vertical water jets, flanking white diplomatic flagpoles on square white pedestals, skeletal metallic globe sculpture. | `OBSERVED` |
| Historical / Official Records (`kemlu.go.id`, Wikipedia, `setneg.go.id`) | 1830 / 1975 / 1990 | Gedung Pancasila (1830, Ir. J. Tromp, Indies Empire). Tower Utama originally designed by PT Perentjana Djaja (inaugurated 19 Aug 1975) and reconstructed/extended by Parama Loka Consultants post-1988 fire. | `VERIFIED` |
| Unseen Elevations (SE Kali Ciliwung rear service faces of Roeslan Abdulgani & SE tower base) | N/A | Lower riverbank utility facade details not directly photographed; rendered consistently with visible upper facade rhythms without fabricated signage. | `INFERRED / UNKNOWN` |

---

## 3. Six-Scale Completeness Plan & Sign-Off

| Scale | Target Elements | Verification Status |
|---|---|---|
| **1. Object** | 4-tier stepped `w494607321` Tower Utama (38.5 m tall core + 22.5 m SW wing + 16.5 m SE helipad terrace + 14.5 m NW KSIA wing + 11.5 m arrival connector, zero blank featureless walls or grey checkerboard roofs); authentic 6-column flat-terrace portico `w1201802725` Gedung Pancasila w/ 2 ridge cupolas, gold Garuda & `GEDUNG PANCASILA`; ribbed light-cream roof `w122152068` Pelayanan Terpadu w/ wood-soffit canopy; arched-ground & vertical-fin `w122152151` Roeslan Abdulgani; dark-slate hollow-courtyard `r7319360` Gedung Garuda w/ maroon awnings; steep grey-beige pyramid `w1215072311` Kantin Diplomasi; all 5 previously uncurated compound annexes (`w504920270`, `w504920271`, `ov_e3f5213e3e`, `ov_b3aaed74cb`, `w492893382`). | Visually inspected (`:8195`, Views 1–3) |
| **2. Parcel** | Continuous dark-asphalt North Parking Lot with striped bays, curbed planter islands, and `parkCars`; raised granite/conblock building terraces & pedestrian aprons (`y <= 0.16 m`, zero z-fight with `0.302 m` service roads); black-and-white painted concrete curbs around manicured central ceremonial lawn; twin white-rimmed reflecting pools (`w1248239459`, `w1248239460`) with stainless fountain jets; brown-tiled central Sang Saka Merah Putih pad + 12 slender white diplomatic flagpoles on square white pedestals outside pools + skeletal metallic globe sculpture; green/red Lapangan Tenis (`w490035244`) with lines, net & fence; `registerParcelExclusion` sterile OBBs. | Visually inspected (`:8195`, Views 1–3) |
| **3. Environmental** | Road-aligned dark forest-green & gold-spear-tip wrought-iron perimeter fence following `w18076571` / `w427813408` Jl. Taman Pejambon east setback (replacing broken straight `fx = 621.5`); white-pillared North Main Gate + flat-roofed `Pos Satpam`; SW secondary gate; parallel dark-slate monument wall (`KEMENTERIAN LUAR NEGERI / REPUBLIK INDONESIA`); exterior curb hedge; dense `tree-clearance.js`-verified avenue shade trees & royal palms along frontage, lawn margins & Kali Ciliwung embankment; `B4` random scatter skip-box + `PEJAMBON_NO_TREE_FN` shielding lawns, pools, tennis court & buildings. | Visually inspected (`:8195`, Views 1–3) |
| **4. Complex** | Unified diplomatic campus composition linking Gedung Pancasila ceremonial axis, Tower Utama drive-through porte-cochere, Pelayanan Terpadu public entry, Gedung Garuda & Roeslan Abdulgani SW civic cluster, Kantin Diplomasi & Lapangan Tenis NE recreation zone, and Kali Ciliwung river edge. | Visually inspected (`:8195`, Views 1–2) |
| **5. District / Corridor** | Continuous sightlines and curb transitions along Jl. Taman Pejambon (Transjakarta Koridor 2 lane unobstructed, `roadHits: []`), seamless north transition to Kemenag / Hotel Borobudur (`banteng-perwira-parcels.js`), south transition to Pejambon culinary block & Mess Mabesad, and east bank continuity across Kali Ciliwung to RSPAD / DITKESAD. | Verified (`roadHits: []`, 46/46 tests) |
| **6. Simulation Affordances** | Zero driving carriageway or busway encroachment (`roadIntel.minGroundEdgeClearance >= 0.35 m` on all low props/fences/slabs), unobstructed North & SW vehicle entry gates (`w1493200620`, `w1493200619`), unobstructed drive-through porte-cochere (`w974985616`), parked diplomatic cars routed to `WORLD_ANCHORS.parkedVehicles`, Stage-1 trees routed to `ctx.state.EXTRA_TREES`. | Verified (`tests/kemenlu-precinct.test.mjs`) |

---

## 4. Verification Log

- **Math & Regression Gate (`2026-12-20`)**: `tests/kemenlu-precinct.test.mjs` `2/2` PASS (`tris: 37,380`, `ownedCount: 11`, `roadHits: []`, `parkCars: 26`, `trees: 20`, `sterile: 3`, `topoIssues: 0`). Combined 9-suite Pejambon/Banteng/Borobudur/Tree-Clearance/Z-Fight run: **46/46 PASS**.
- **Compiler & Integrity Gates**: `npm run compile:sites` synced `world.json.gz` / `world-canonical.json.gz` / `parcels*.bin.gz` / `site-cohorts*.json` (`bespoke=2990`, `hashColl=0`). `npm run audit:perf` (`--strict`): `0 violation(s), 1 note(s)` (`31` literal `patch()` keys). `npm run audit:geo`: `PASS` (`564` world files, `0` coplanar/banned-hack). `npx vite build`: `PASS` (`38.99s`, `916` modules, `landmarks-central-BGCMuoIw.js`).
- **Live Visual Gate (`http://127.0.0.1:8195/?debugShader`, 15:00 Afternoon · Clear · Ortho · Realism)**: Visually inspected from NW-to-SE oblique (20 m scale matching user reference screenshot), high-oblique full campus overview (50 m scale + rotated SE helipad view), and close street-level frontage (10 m scale). Confirmed 4-tier stepped Tower Utama w/ maroon NW canopy & HVAC rows, 6-column flat-terrace Gedung Pancasila w/ 2 ridge cupolas, centered parallel dark-slate monument wall, white-coped twin pools w/ jets, flanking diplomatic flagpoles outside pools, green/red Lapangan Tenis, pyramid Kantin Diplomasi, dark-slate courtyard Gedung Garuda, vertical-fin Roeslan Abdulgani, 26 parked cars, and lush non-clipping palms/trees. Minor residual notes: internal OSM service-road white dash markings still cross open internal driveway junctions (`roads.js` global styling, intentionally untouched outside scope) and NW/SW 6-pole flanking rows sit at slight angle asymmetry relative to each pool's irregular 6-vertex OSM ring.

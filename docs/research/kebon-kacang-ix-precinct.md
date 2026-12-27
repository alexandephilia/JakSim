# Tanah Abang > Kebon Kacang IX / IV / V Precinct (`-6.18974°, 106.81824°`)

- **Scope & Coordinates**: Urban Tanah Abang > Kebon Kacang superblock bounded by **Jl. Kebon Kacang IV** (north, `w752681798`, `w957385425`), **Jl. Kebon Kacang IX** (east, `w1250688970`), **Jl. Kebon Kacang V** (south, `w1486130650`, `w929977610`), and **Jl. Kebon Kacang VII** (west, `w492945077`), plus immediate cross-street frontages (`x: -1075..-925, z: 635..745`, 65 canonical footprints).
- **Owner Module**: `src/world/landmarks/kebon-kacang-ix-precinct.js` (curation imported into `src/world/buildings/osm-buildings.js`, runtime registered in `src/world/landmarks/stage1-central.js`).

## Source Ledger (Checked 20 December 2026)

1. **VERIFIED (Canonical Atlas & Road-Overlap Audit)**:
   - `public/compiled/world-canonical.json.gz`: 65 building footprints inside `x: -1075..-925, z: 635..745`.
   - Root cause of user-reported kost road overlap: raw OSM footprint `w497054826` (`Glow Kost Lux` / `Chilo Laundry`, `[-975.5, 674.1]`) extended to `x = -968.5` straight across `Jl. Kebon Kacang IX` (`w1250688970`, centerline `x = -968.3`, width `4 m` -> asphalt edge `x = -970.3`), giving **`minGroundEdgeClearance = -1.52 m`** plus another ~1.2 m procedural facade/balcony overhang! Additional road-clipping footprints in the same block: `w495331361` (`-0.99 m` on `Jl. Kb. Kacang IV`), `w495331372` (`-0.50 m` on `Jl. Kebon Kacang V`), plus flush-to-asphalt corners `w212736844`, `w497054825`, `w497054827`, `w497054828`, `w495331339`, `w497054821`, `w497054824`.
   - `sites/overture-places.json.gz`: verified POIs `Glow kost` (`[-971.6, 684.0]`), `OYO 3072 Wisma Madinah Syariah` (`[-1024.6, 691.9]`), `Yufi Syariah Hotel` (`[-957.8, 713.6]`), `Circle K` (`[-984.3, 733.2]`), `Kostel Damai Mulia` (`[-1105.1, 693.9]`).
2. **OBSERVED (Google Maps 2026 Satellite 20z `final_step_123.png` + Street View Apr–Mei 2025 on `IV`, `9`, `V`; Apr 2021 on `VII`)**:
   - **Road Alignment**: ZERO buildings overhang or encroach into any carriageway. All 4 bounding streets are clean dark-grey asphalt bordered by concrete drainage slabs (`selokan`), setbacks, and metal gates.
   - **Zero Grass Lawns**: No grass lawns exist anywhere in this block — yards and forecourts are 100% concrete/conblock/tile paving with sparse potted plants/palms along curbs. The bald green grass strip previously shown between `w212736844` and `Jl. Kb. Kacang 9` is actually the paved concrete yard & storefront forecourt of **`Kilat Laundry`** & **No. 22**!
   - **East Frontage (`Jl. Kb. Kacang 9`, Apr–Mei 2025)**:
     - `w497054825` (NE corner `IV × 9`): 1F cream/terracotta corner house + **`Apotek Amin`** + red/white **`Lion Parcel`** stall, green `Jl. KEBON KACANG IV` street sign & round convex traffic mirror.
     - `w497054826` (No. 22-A): **`Glow Kost Lux`** (south half: light-grey folding steel gate, blue/pink banner, red LED ticker, 3F white/charcoal facade, **occupied rooftop garden terrace** with curved translucent green canopy, terrace umbrella, black `'bo ba'` sign & orange `Penguin` water tank) + **`Chilo Laundry / Ruang Setrika`** (north half: wide light-blue fascia).
     - `w212736844` (SE corner `9 × V`): 2–3F building with dark-grey hipped roof, **`Kilat Laundry`** red/white signage & No. 22 black folding gate on paved east courtyard, and **2F green corrugated-spandek south frontage** with green folding doors & ornate green/gold wrought-iron gate along `Jl. Kebon Kacang V`.
   - **North Frontage (`Jl. Kb. Kacang IV`, Mei 2025)**: No. 57 (`w497054827`, 2F white, green window awnings, curved carport, olive sliding gate), No. 62/64 (`w497054828`, 2F modern white, black/gold spear gate), No. 54 (`w495331370`, 2F/3F white, balustraded balcony, potted palms), No. 52 (`w495331283`, 2F terracotta roof, orange polycarbonate canopy), No. 50 **`Wisma Muara / Kost`** (`w495331316`, arched polycarbonate canopy, black gate `'50'`, conblock yard), No. 48 (`w495331361`, 2F white terracotta), No. 40 (`w495331304`, 2F white, brown canopy).
   - **South Frontage (`Jl. Kebon Kacang V`, Mei 2025)**: **`OYO 3072 Wisma Madinah Syariah`** & **`Kos Khadijah`** (`w495331281`, `w495331388`), **`Zett Studio` / `Mas Kawi`** (`w495331333`, `w495331386`), **3F colorful blue/red/yellow/cream Mondrian panel building** with white/gold arched portico (`w495331310`/`w495331320`), No. 55 **`Ekspedisi AMN`** (`w495331343`, corrugated roof, lime-green `AMN` pillar, blue sliding gate, cargo bay), No. 47 (`w495331381`, 2F white arched house).
   - **Cross-Street Landmarks**: **`Amore Salon`** (`w495329753`), light-blue/grey Kebon Kacang 9 kost (`w495329769`), **`Yufi Syariah Hotel`** (`w495329816`), **`PERSACO CARABIAN`** (`w495331372`), **`AA JEANS` / `Serba Grosir`** (`w495331289`), **`Alfamidi`** (`w495331325`), **`RedDoorz @ Kebon Kacang`** (`w497054838`).
3. **Explicit `UNKNOWN` / Uncovered Items**:
   - Street-level door signage inside the narrow N–S pedestrian interior alley (`gang` east of No. 50 / `50.B` to `63A` — no Street View coverage; modeled conservatively with grounded urban Kebon Kacang terracotta/zinc housing morphology).

## 6-Scale Sign-Off

| Scale | Implementation Scope | Verification |
|---|---|---|
| 1. Object | 65 curated `own: true` buildings with automatic carriageway-clearance polygon clipping (`rawGlowMinD -1.52 m -> safeGlowMinD +1.00 m`), Glow Kost Lux + Chilo Laundry w/ occupied rooftop garden terrace & Penguin toren, Kilat Laundry + 2F green spandek `w212736844`, Apotek Amin / Lion Parcel, Wisma Muara, OYO Wisma Madinah, Mondrian panel building, Ekspedisi AMN, Amore Salon, Yufi Syariah, Persaco Carabian, Alfamidi, AA Jeans, RedDoorz. | Verified (`17/17` tests, `tris: 9,920`, `audit:perf` 0 violations, `audit:geo` PASS, live `:8098` `final_step_465.png`) |
| 2. Parcel | Zero bald grass lawns across the core block & `w212736844` east yard: continuous grounded concrete/conblock sub-parcel paving (`3.85 m` / `11.8 m` grid across `z=626..746`), concrete `selokan` drainage aprons, metal sliding/folding gates (light-grey, black, green/gold), parked motorbikes. | Verified (`roadHits: []`, `sterile: 4`, live `:8098` `final_step_465.png`) |
| 3. Environmental | Potted street palms/ficus, green `JL. KEBON KACANG IV` street sign + convex corner traffic mirror, rooftop `Penguin` torens & AC units, 4 `registerParcelExclusion` sterile OBBs preventing random `street-furniture.js` clutter. | Verified (`topoIssues: 0`, live `:8098` `final_step_465.png`) |
| 4. Complex | Coherent perimeter-to-interior alignment across the Kebon Kacang IV / IX / V / VII superblock and its interior N–S alley seam without overlapping walls or floating props. | Verified (`ownedCount: 65`, live `:8098` `final_step_465.png`) |
| 5. Corridor | Continuous unobstructed `Jl. Kebon Kacang IX`, `IV`, and `V` carriageways with zero wall, canopy, or balcony encroachment (`roadHits: []`). | Verified (`roadHits: []`, live `:8098` `final_step_465.png`) |
| 6. District | Authentic Tanah Abang > Kebon Kacang dense mixed kost/laundry/wholesale/urban-residential visual grammar replacing generic rusty procedural houses. | Visually inspected from listed views (`final_step_465.png`) |

### Visual Status & Honest Residuals
- **Status**: `Visually inspected from listed views` (`http://127.0.0.1:8098/?v=kebon_kacang_ix_v2#cam=-984,682,5.2,9.55`, `09:32 Morning`, `10 m` scale, host screenshot `final_step_465.png`, `0` console/WebGL/network errors).
- **Honest residuals outside edit scope**: Immediate uncurated neighbor plots east of `x = -924` (bottom foreground edge of the 10 m frame, e.g. `w495329849`) remain procedural; narrow `< 0.5 m` curb-verge slivers between `3.85 m` concrete sub-quads and diagonal sidewalks still show minor green trim edges.

## Opt-in street grammar pilot (21 December 2026)

- `?streetGrammar=1` replaces the existing west-side concrete selokan cap at No. 22 / Kilat (west of IX, model z 683.75–709.25 m), preserving the current 0.14 m modeled cover grade at the yard seam, door/gate spans and unchanged route/road permissions. Road clearance is checked against the live way `w1250688970` and neighboring drive/footway bounds; no generic public sidewalk is added.
- Apr–May 2025 Street View ledger above documents a **covered concrete drainage edge**. The side face and mild surface relief are a plausible modeling approximation within the checked right-of-way, not a measurement of exact slope, utility layout, or slab joints. Dec 8 local OSM PBF records the 4 m asphalt way with `sidewalk=no`. No drain pipe, grate or water is inferred.

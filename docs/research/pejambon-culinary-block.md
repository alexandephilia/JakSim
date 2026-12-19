# Research Dossier: Jl. Pejambon North Culinary Block, Golden-Dome Mosque & Heritage Strip

- **Slug / Module**: `src/world/landmarks/pejambon-culinary-block.js` + `src/world/landmarks/pejambon-rspad-kkp.js` (owner bundle: `stage1-central.js`)
- **Fidelity Tier**: `A / B2` (corridor & targeted visual-bug reconstruction; verified real-world names only, unnamed mosque kept honestly un-invented)
- **OSM IDs**:
  - Buildings: `w1509624028`, `w490039526`, `w490039528` (mosque), `w490039524`, `w490039523`, `w490039522`, `w490039525`, `w490039527`, `w490039529` (Itjen Kemendagri)
  - Roads / Water: `w18076635` (Jl. Pejambon), `w458897497` (Transjakarta Busway Koridor 2), `w458897499`, `w1228388096`, `w1228388097`, `w482170940` / `r11660747` (Kali Ciliwung)
- **JakSim Coords (m)**: `(488, -848)` (block spans `x = 452..538, z = -884..-818`)
- **Target Period**: `2025-05` (Mei 2025 Google Street View + 2026 Google Maps Satellite)
- **Inspection Commands Run**: `node scripts/inspect-zone.mjs --bbox 370,-950,535,-800`, `node scripts/who-owns.mjs w490039528 w490039529 w492893384`

## Source Ledger

| # | Source | Viewpoint | Date | URL / Reference | Status | Key Observation |
|---|---|---|---|---|---|---|
| 1 | Local OSM atlas | plan / metadata | - | `public/compiled/world-canonical.json.gz` | `VERIFIED` | Exact rings for `w1509624028`, `w490039526`, `w490039528`, `w490039522–527`, `w18076635`, `w458897497`, `w482170940` |
| 2 | Google Maps Satellite | `plan` | `2026` | `google.com/maps/@-6.1759,106.8316,19z` | `OBSERVED` | Open/tarpaulin lot at `w1509624028`, terracotta roofs across `w490039526` & `w490039522–527`, twin olive-gold domes on `w490039528`, concrete Kali Ciliwung sheet-pile bank |
| 3 | Google Maps Street View | `street-S` (facing NNW from `2 Jl. Pejambon`) | `2025-05` | `google.com/maps` (`-6.176205, 106.831946`, host capture `final_step_100.png`) | `OBSERVED` | Zero bus shelter on Jl. Pejambon; black-white curb shrub strip + young street trees + yellow tactile walk; 1-story warungs (`Warnas 3 Saudara`, `Warung Aditya Madura`, `Warkop`, `RM Padang Sago Jaya`, green folding doors, zinc awning, white west gable peak, weathered terracotta tiles); golden twin domes of `w490039528` peeking behind; 8-story Itjen Kemendagri (`w490039529`) behind left |
| 4 | Google Maps Street View | `street-SE` & `street-W` (`Jl. Pejambon` & `Jl. Medan Merdeka Timur No. 8`) | `2025-05` | `google.com/maps` (`-6.17595, 106.83135` to `-6.17601, 106.83210`) | `OBSERVED` | White corrugated hoarding with graffiti at `w1509624028` (`Kedai Bang Gading`), grey shop (`#GAMBIR`) at `w490039524`, 1-story white colonial house w/ 3-step porch at `w490039523`, corner stalls at `w490039522`; mosque facade & official name `UNKNOWN` |

## 6-Scale Sign-Off Table

| Scale | What Was Observed & Built (or `N/A` / `open`) | Ground / Roof / Hole Classification | Source # & Status |
|---|---|---|---|
| **1. Object** (massing, bays, recesses, 5th facade, 3D signage) | Replaced 8 generic procedural boxes: `w1509624028` 1F corrugated-hoarding warung-tenda court; `w490039526` 1F 5-bay Jakarta warung strip w/ recessed green harmonika doors, sloped zinc canopy, white west gable, weathered terracotta roof & real maroon/yellow signboards (`WARNAS 3 SAUDARA`, `WARUNG ADITYA MADURA`, `RM PADANG SAGO JAYA`); `w490039528` cream arched mosque w/ terracotta hip collar & twin warm-gold ribbed domes + spires; `w490039524` grey takeaway shop; `w490039523` 1F white colonial house w/ 3-step porch & green louvered shutters; `w490039522/525/527` 1F terracotta stalls & catering pavilions; `w490039529` upgraded to 8F (`28.5 m`). | Roof: `pitched` terracotta + corrugated awnings + twin gold domes (mosque); `mechanical` flat roof (`w490039529`) | #1–#4 `OBSERVED` (mosque name `UNKNOWN`) |
| **2. Property / Parcel** (frontage, setback, apron, parking, gate, `pos satpam`, curb cut) | Grounded concrete/conblock yard paving across the full block (`w1509624028–w490039522–w490039528`), mosque granite ablution court & dwarf wall, colonial house low white-iron fence, `w490039529` SE corner red-roofed `pos satpam` & iron fence, sterile OBB exclusion registered. | Surfaces: `paving / concrete / curb planter` (zero bald grass) | #2–#4 `OBSERVED` |
| **3. Environmental** (terrain, drainage, 3-layer vegetation, complementary elements, utilities) | Mei 2025 raised black-white kanstin north curb shrub strip (`pucuk merah` / `teh-tehan`) + 4 slender boulevard street trees + yellow tactile sidewalk + park bench; concrete Kali Ciliwung retaining wall (`turap beton`) + guardrail + riverbank shade trees. | Tree clearance `>= 1.30 m` trunk + crown (`tree-clearance.js`) | #2, #3 `OBSERVED` |
| **4. Complex** (podium-tower, open-air atrium/courtyard, terraces, skybridges, vertical circ.) | L-notch service court inside `w490039526` + linked pedestrian alley to mosque courtyard `w490039528` and rear pavilions `w490039525/527`. | Open voids preserved: `yes` | #1, #2 `OBSERVED` |
| **5. Corridor & Network** (street cross-section, junction, JPO, halte, rail/toll TOD link) | Fixed dead `nearZoneRoad`/`inZoneWater`/`nearZoneRail` in `pejambon-rspad-kkp.js` (`rd.pl.p` + `ctx.roadIntel`) and removed `[472,-818]` bus shelter sitting on Transjakarta Koridor 2 (`w458897497`); validated all `cornerSites` full OBB footprints against carriageways. | Curb-to-door flow wired: `yes` (busway & Jl. Pejambon 100% clear) | #1, #3 `VERIFIED` |
| **6. District** (morphology, regional grammar, shared-kit upgrades) | Authentic Pejambon vernacular culinary strip + colonial house + Betawi gold-dome mosque contrasting against Kemendagri/Kwarnas modern towers behind. | Shared `pejambon-rspad-kkp.js` collision guard fixed district-wide | #1–#4 `VERIFIED` |

## Simulation Affordances & Portals

- **Semantic kind**: Commercial food/culinary strip (`w1509624028`, `w490039526`, `w490039524`, `w490039522`), religious mosque (`w490039528`), residential colonial house (`w490039523`), government office (`w490039529`); provenance `verified` / `named` (mosque unnamed -> generic `Masjid Kompleks Pejambon`).
- **Portals / access**: Ground-level sidewalk entries along Jl. Pejambon (`w18076635`), side lane entry (`w1228388097`), zero obstructions on `w458897497` busway.
- **Tenants & logos**: Verified street fascia signs (`WARNAS 3 SAUDARA`, `WARUNG ADITYA MADURA`, `RM PADANG SAGO JAYA`, `KEDAI BANG GADING`, `#GAMBIR TAKEAWAY`) via `mkCutoutWordmarkMat` + `mountLogoOnFrame` (`0` raw `CanvasTexture`, `0` new literal `patch()` keys).

## Conflicts, Gaps & Unseen Elevations

- `w1509624028` changed between May 2022 (permanent 1F warungs) and Jul 2024–May 2025 (white corrugated hoarding + warung tenda lot); target period `2025-05` wins.
- Official name and lower-wall facade details of mosque `w490039528` are hidden behind `w490039526` and unlabeled on Google Maps; marked `UNKNOWN` and rendered with conservative cream arched masonry matching its verified terracotta collar & twin olive-gold ribbed domes.

## Verification Log

- **Math gate**: `35/35` PASS (`tests/pejambon-culinary-block.test.mjs` `2/2` w/ `tris: 4460, owned: 8, roadHits: [], trees: 7, shrubs: 55, sterile: 1, auditGeometryTopology: []`; `ditkesad-abdulrahman-saleh`, `borobudur-superblock`, `banteng-perwira-parcels`, `kemenag-banteng-exterior`, `tree-clearance`); `node scripts/audit-invariants.mjs --strict`: `0 violation(s), 1 note(s)` (`31` literal `patch()` keys); `npm run audit:geo`: `PASS (0 integrity gate failures across 561 world files)`; `npm run compile:parcels && npm run compile:sites && npm run build`: `PASS` (`index-4kPcefLw.js`, `landmarks-central-Cvpz2XXr.js`).
- **Views inspected**: Live `:8098` `13:00 Midday` `20 m` & `5 m` NNW oblique views across Jl. Pejambon busway (`[472,-818]` clear), `w1509624028` (Kedai Bang Gading), `w490039526` (5-bay warung arcade, mono-pitch lean-to roof, zero gable shard, `WARUNG ADITYA MADURA` & `RM PADANG SAGO JAYA` legible), `w490039528` (twin gold domes), `w490039524/523/522` (takeaway, colonial house, corner stalls), Kali Ciliwung concrete retaining wall, and Mei-2025 north-curb shrub planter strip + yellow tactile walk (`0` console/WebGL errors).
- **Temp screenshots cleaned**: `yes` (zero stray screenshots in repo).
- **Honest status**: `Visually inspected from listed views`.

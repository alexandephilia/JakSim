# Research Dossier: Kemanggisan Ilir, Komplek BI & Kemanggisan Jaya Corridor

- **Slug / Module**: `src/world/landmarks/kemanggisan-civic-landmarks.js`, `src/world/landmarks/tol-merak-arjuna-corridor.js`, `src/world/roads.js` (owner bundle: `stage1-west.js`)
- **Fidelity Tier**: `A` (verified civic landmarks & road network stitches) + `C` (RDTR-backed modular infill along connected streets)
- **OSM IDs**: `w162929136` (Masjid Jami Al-Hidayah), `w156921632` (Aula BI), `w494561858` (TK Yasporbi III), `w494561829` (GBI Kemanggisan), `w494561839` (Sekretariat RW 08), `w156921628` (GOR Sasana Krida Handayani); roads `w800694325`, `w893399351`, `w800694323`, `w983806391`, `w732777658`, `w30176810`, `w687478513`, `w732777659`, `w974611469`, `w974611468`, `w974611467`, `w675177630`
- **JakSim Coords (m)**: `(-4380..-3760, 140..620)` (center `(-4044, 334)`, `-6.18664°, 106.79098°`)
- **Target Period**: `2026-12`
- **Inspection Commands Run**: `node scripts/who-owns.mjs`, custom `world.json.gz` road-gap & building audit, live Google Maps Satellite views (`474 m`, `850 m`, `220 m`)

## Source Ledger

| # | Source | Viewpoint | Date | URL / Reference | Status | Key Observation |
|---|---|---|---|---|---|---|
| 1 | Local OSM atlas | plan / metadata | - | `public/compiled/world.json.gz` | `VERIFIED` | Exact footprints for `w162929136`, `w156921632`, `w494561858`, `w494561829`, `w494561839`, `w156921628` and 12 dangling road stubs |
| 2 | Google Maps Satellite | `plan` (`474 m`, `850 m`) | `2026` | `https://www.google.com/maps/@-6.18664,106.79098,420m/data=!3m1!1e3` | `OBSERVED` | Continuous `Jl. Arjuna I` (`w800694325`->`w893399351`), `Jl. Kemanggisan Ilir XI` east link, `Jl. Udaka` north lane, `Jl. Kemanggisan Jaya I` south lane, `Masjid Jami Al-Hidayah` roof, `Setneg RI` cross wings & flat wings |
| 3 | Google Maps Satellite | `plan` (`220 m`) | `2026` | `step_10`, `step_12`, `step_14`, `step_16` | `OBSERVED` | `GOR Sasana Krida Handayani` silver hall + blue tennis court + south volleyball court + twin tall tree alleys; `Aula BI` + `TK Yasporbi III` + blue-green court; `Kompleks perum Kemendikbud` |
| 4 | Ground-level side/rear elevations | `street-E/S/W` | - | Unseen on local alleys | `UNKNOWN` | Lower-wall rear details of `Aula BI`, `GBI`, `Masjid Al-Hidayah` kept conservative institutional plaster + recessed glazing |

## 6-Scale Sign-Off Table

| Scale | What Was Observed & Built (or `N/A` / `open`) | Ground / Roof / Hole Classification | Source # & Status |
|---|---|---|---|
| **1. Object** | Bespoke Tier-A Masjid Jami Al-Hidayah (Tajug + emerald dome + 15.8 m minaret), Aula BI (colonnade + east portico + terracotta Limasan), TK Yasporbi III (cream+sage + Merah Putih flagpole), GBI (slate hip + 12.7 m cross tower), Sekretariat RW 08; GOR Sasana Krida upgraded with painted volleyball court & net | Roof: `pitched` (`tileLM`/`slate`), recessed glazing `>= 0.44 m`, `-0.15 m` plinths | #1, #2, #3 (`OBSERVED`), unseen rear `UNKNOWN` |
| **2. Property / Parcel** | Paved courtyard pads (`0.16 m`), real `parkVehicle()` stalls on Aula BI & Masjid Al-Hidayah, school flagpole courtyard | Surfaces: `paving / court / turf` | #2, #3 (`OBSERVED`) |
| **3. Environmental** | Twin tall shade-tree alleys flanking GOR Sasana Krida east & west + curated `EXTRA_TREES` around Masjid Al-Hidayah, Aula BI, TK Yasporbi, GBI | Tree clearance `>= 1.30 m` trunk + crown | #3 (`OBSERVED`) |
| **4. Complex** | Komplek BI civic cluster (Aula BI + TK Yasporbi III + tennis court + GBI) + Sasana Krida sports complex + Setneg RI internal service loop connections | Open courts & setbacks preserved | #1, #2, #3 (`OBSERVED`) |
| **5. Corridor & Network** | 8 verified road connector stitches in `src/world/roads.js` (`syn_kmj_arjuna1_gap`, `syn_kmj_ilir11_east`, `syn_kmj_udaka_north`, `syn_kmj_jaya1_south`, `syn_kmj_setneg_loop1..3`, `syn_kmj_bi_west`) eliminating dead-end grass cutoffs and restoring roadside lot infill | Connected beveled asphalt & sidewalks | #1, #2, #3 (`VERIFIED`/`OBSERVED`) |
| **6. District** | Kemanggisan Ilir / Komplek Kemendikbud / Komplek BI / Slipi west fabric seamlessly blends Tier-A complexes with RDTR-backed modular lots and lush canopy | Shared `LMK` + `archSolidPBR` (`0` new `patch()` keys) | #1, #2 (`VERIFIED`) |

## Verification Log

- **Math gate**: `node --test tests/road-zoning-and-lot-assets.test.mjs tests/lot-tile-proxy.test.mjs tests/tree-clearance.test.mjs tests/handoff-memory.test.mjs` (`29/29 PASS`), `npm run audit:perf` (`0 violation(s)`, `31/40` literal `patch()` keys), `npm run audit:geo` (`PASS`), `npx vite build` (`✓ built`).
- **Views inspected (live IAB `http://127.0.0.1:8098/`, `08:00` morning ortho, `0` console/network errors)**:
  1. Wide Kemanggisan Ilir / Komplek BI / GOR Sasana Krida / Setneg RI (`-4080, 355`, zoom `1.85`).
  2. Stitched streets close-up: `Jl. Arjuna I`, `Jl. Kemanggisan Ilir XI`, `Jl. Udaka`, `Jl. Kemanggisan Jaya I` (`-3985, 315`, zoom `6.2`).
  3. GOR Sasana Krida Handayani + painted volleyball court + twin shade-tree alleys + Masjid Al-Amin (`-4075, 420`, zoom `6.8`).
  4. Masjid Jami Al-Hidayah Kemanggisan + Sekretariat RW 08 (`-4230, 545`, zoom `6.8`) — caught and fixed `ctx.cyl(x, z, y0, height, r0, r1)` height argument bug that stretched the dome/minaret vertically on first capture; re-verified crisp hemispherical emerald dome & proportioned minaret on reload.
  5. Komplek BI Civic Cluster: Aula BI, TK Yasporbi III + Merah Putih flagpole, GBI Kemanggisan + bronze cross tower (`-4355, 305`, zoom `5.8`).
- **Temp screenshots cleaned**: `yes` (stored only inside isolated browser sandbox; zero repo-root or workspace temp captures).
- **Honest status**: `Visually inspected from listed views` (re-verified live after build; rear lower-wall elevations remain `UNKNOWN`).

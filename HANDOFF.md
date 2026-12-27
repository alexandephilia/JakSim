# Handoff (rolling snapshot)

Read `memory/INDEX.md` first. Archive: `memory/archive/`.

## Active lanes

### [Antigravity | Kemanggisan Ilir Road Stitches, Tier-A Civic Landmarks & RDTR Canopy | completed] 2026-12-27
- **Kemanggisan Ilir / Komplek BI / Setneg RI (`-6.18664, 106.79098`)**: Fixed 8 Google Maps-verified road gaps in `src/world/roads.js` (`syn_kmj_arjuna1_gap`, `syn_kmj_ilir11_east`, `syn_kmj_udaka_north`, `syn_kmj_jaya1_south`, `syn_kmj_setneg_loop1..3`, `syn_kmj_bi_west`; kept true cul-de-sacs `Jl. Tridharma`, `Jl. Olah Raga VII`). Built 5 Tier-A civic landmarks in `src/world/landmarks/kemanggisan-civic-landmarks.js` (`w162929136` Masjid Jami Al-Hidayah, `w156921632` Aula BI, `w494561858` TK Yasporbi III + Merah Putih flagpole, `w494561829` GBI Kemanggisan, `w494561839` Sekretariat RW 08; registered `own: true` in `osm-buildings.js`) + upgraded `w156921628` GOR Sasana Krida Handayani (painted volleyball court, net, twin shade-tree alleys). Dossier: `docs/research/kemanggisan-ilir-corridor.md`.
- **Proxy, RDTR (`114` Models), Frontage/Parking Keepout & Night Lighting**: `lot-tile-proxy.js` (`<= 4` meshes/tile: added `glass`/`archW` so all `107k` zoomed-out lots glow at night), `elevatedRoadGrid`, widened frontage setbacks (`road-zoning-grid.js`), global 9-point vehicle-OBB road/sidewalk keepout (`src/sim/parked-cars.js`), volumetric 3-strata tree canopy (`4/4` `tree-family-redesign` PASS). Upgraded night realism: 5-temp Jakarta `archW` lighting + vertical room gradient + `archC` warm porch spill (`facade-modules.js`), zoom-out HDR parity on towers/landmarks (`building-albedo.js`, `toolkit.js`), and calibrated night skyglow/bloom (`sky-weather.js`).
- **Verified**: `54/54` parking/zoning + `28/28` tree/site + `15/15` proxy/night/LOD tests, `audit:perf` (`0` viol, `31/40` keys), `audit:geo` (`PASS`), `vite build`, live IAB day & `21:00` night (zoom `1.2`/`2.4`/`6.5`, `0` errors). Next perf: lazy `detailGroup`, `veh`, `tree3LF`.

### OpenCode | Blocks, gardens and shops completed 26 Dec
:8427: 103 models, 80k lots, 47 mixed podiums. Stale cohorts and texture warnings remain. See `memory/rendering-and-geography-pilots.md`.

### [OpenCode | Tire spray sunlight & indirect light | completed] 2026-12-24
- `src/sim/traffic.js` spray blocker follows GI sun slope; building indirect diffuse/recess consistency landed (`20 pass, 2 skip`). Citywide visual/perf acceptance pending.

### [Antigravity | Clean-Slate Roads, Bevels & Regional Modular Zoning | completed] 2026-12-26
- Terrain GI, 4-layer hardscape PBR, `[ROAD-BEVEL-CURVE]` (`road-bevel-geometry.js`), `road-spatial-awareness.js`, unified obstacle bus, and standalone regional brand/house/ruko catalog (zero fake parked vehicles -> real `parkingBays`). Verified `25/25` tests, `audit:perf`, `audit:geo`, live Cideng/Alfamart/Indomaret/Kebon Sirih visual inspection.

### [World reconstruction and curation | handed over to Antigravity] 2026-12-23
- Road topology (`unresolvedTurns: 0`, `sharedSegments: 0`) green; building admission blockers cut 85%+ (`core 533`, `canonical 599`), `confirmed` overlaps down 73% (`470`/`504`); release gate stays red on remaining overlaps + height provenance (`core 45,683`, `canonical 108,713`). Details: `memory/world-reconstruction.md`, `memory/parcel-use-zoning.md`.

### [Astra 6.2 Ultra | Rendering, spatial & geography pilots | handed over] 2026-12-22
- Opt-in pilots (`?daylightPilot=1`, `?facadeGrammar=1`, `?streetGrammar=1`, `?materialPilot=1`), restored bounds `[-4450,-1985,1185,7150]`, Kwitang/Dukuh Atas surface fixes, and RDTR/access graph updates preserved; not visual defaults (`memory/rendering-and-geography-pilots.md`).

## Recently released (2026-12-22)

- **Destruction runtime**: Rubble/combustion, articulation, contact and destruction shadows landed; citywide destruction, GPU cost and physical mobile remain unverified (`memory/destruction-runtime.md`). Archive: `memory/archive/handoff-2026-12-22.md`.

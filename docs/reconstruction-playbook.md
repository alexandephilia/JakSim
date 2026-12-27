# JakSim Site & Architectural Reconstruction Playbook

Read this playbook before editing `src/world/landmarks/`, `src/world/buildings/`, `src/world/streetscape/`, `src/world/ground.js`, or `sites/`. For `sites/*.json` manifest schemas and compiled site packs, also read `docs/site-reconstruction.md`.

"Building detailing" is **never** facade-only. Every edited building, parcel, complex, or corridor must work across **6 coupled spatial scales** and double as an **actable environment** for the unified living-world simulation (valid portals, setbacks, parking bays, sidewalks, affordances, and disaster-ready meshes).

For material, facade and site edits follow [citywide rendering](jaksim-contract.md#citywide-rendering). Submit the close and district views of the same parcel with [render costs](perf/citywide-rendering.md). Keep entrances, damage ownership and contact points consistent across detail levels.

## 1. Continuous Six-Stage Workflow

Execute all 6 stages continuously end-to-end without splitting into artificial waves or stopping mid-way for approval:
1. **Tiered Visual Research (3 Passes, Never Per-House Browsing)**
2. **Site & Massing** (terrain-grounded volumes, podiums, towers, setbacks, roof volumes, courtyard voids, neighbor continuity)
3. **Architectural Grammar** (structural bays, floor rhythm, recessed openings, facade depth, material boundaries, roof articulation)
4. **Site Architecture & Environment** (street approaches, curb cuts, driveways, parking, plazas, drainage, planting, fountains, furniture, complementary elements)
5. **Materials & Micro-Detail** (PBR via `material-roles.js`, glazing, joints, trims, 3D signage, lighting on resolved geometry; never flat stickers replacing missing form)
6. **3-Layer Verification & Cleanup** (Section 6 below)

### Why 3 Passes (Not Street View on 108,000 Houses)
JakSim carries `108,000+` OSM buildings. Browsing Street View for every generic house or ruko destroys context and triggers rate limits/CAPTCHAs:
- **Pass 1 (Regional Research)**: Study corridor/district character once; extract typologies, materials, vegetation, density, street cross-sections, and building distribution.
- **Pass 2 (Representative Sampling)**: Sample a few representative examples per typology and street segment; upgrade **shared procedural/regional grammars** (`parcel-composer.js`, `regional-grammars/`, `jakarta-retail-kits.js`, `jakarta-civic-kits.js`) so every matching building inherits the fix automatically.
- **Pass 3 (Targeted Custom Research)**: Run full multi-view reconstruction **only** on Tier A sites, distinctive landmarks, major malls/hotels/superblocks, key civic/institutional anchors (schools, hospitals, police stations, government buildings, transit hubs), and sites with specific visual bugs.

Front-load verified geographic facts (OSM footprints, entrances, `building:part` volumes, levels, courtyard holes, spatial relations) **before** procedural composition; reserve bespoke code strictly for what automation cannot resolve.

## 2. Mandatory Evidence Sources & Fallback Rules

For every Pass-3 / Tier A / complex / corridor edit, create or update a dossier in `docs/research/<slug>.md` from `docs/research/_TEMPLATE.md`, keying every claim to source link, viewpoint, date, and status (`VERIFIED | OBSERVED | INFERRED | UNKNOWN`).

| # | Source | What It Proves / Best Use |
|---|---|---|
| 1 | **Local OSM atlas** (`node scripts/inspect-zone.mjs`, `node scripts/who-owns.mjs`) | Footprints, `building:part`, multipolygon courtyard holes, road widths/hierarchy, landuse, `lu.t` codes, existing owner module. Always run first. |
| 2 | **Google Maps Satellite & 3D Oblique** | Roof morphology, occupied vs mechanical rooftops, open-air courtyards, podium-to-tower setbacks, driveways, parking bays, hardscape vs softscape ratio. *(Visual reference only; strictly obey source license terms, never automate 3D extraction/scraping.)* |
| 3 | **Google Maps Street View (all accessible street sides N/E/S/W)** | Structural bays, floor counts, columns, recesses, canopies, curb cuts, gates, `pos satpam`, signage/logos, side/rear elevations. |
| 4 | **Google Maps Places user photos (Exterior / Rooftop / Courtyard)** | Critical for Jakarta spaces hidden from street cars: inner courtyards, rooftop pools, podium decks, pedestrian malls (e.g., Tribeca Park, Pacific Place pool, Sarinah skydeck). |
| 5 | **Mapillary / KartaView** | Open-licensed street-level imagery; ideal fallback for narrow streets/alleys or when Google Street View is blocked/outdated. |
| 6 | **Esri World Imagery / Bing Bird's Eye / Apple Maps Look Around** | Alternate capture dates and angles when GMaps satellite is cloudy, distorted by tall-tower parallax, or pre-renovation. |
| 7 | **Overture Maps & RDTR DKI (Jakarta Satu)** | Already wired via `scripts/fetch-overture-*.py` and `data/rdtr/`. Supplies height/POI priors and zoning intent (`subzona`, KDB/KLB/KB). |
| 8 | **Architect / Developer / Official / Wikimedia / CTBUH** | Exact heights (m), floor counts, renovation history, material specs, and authentic official SVG/PNG brand logos for `public/logos/`. |

**Blocked / CAPTCHA / Offline Fallback:** Never bypass a CAPTCHA, anti-bot check, or origin block, and never blindly mirror or invent unseen elevations, rooftops, or rear facades. Fall back to sources #4 through #8; if an elevation or rooftop remains unseen, mark it `UNKNOWN` in the dossier and ask the user for a reference screenshot (or use conservative massing matching Hybrid Jakarta rules).

**Anti-Random & Honesty:**
- Never improvise identity, facades, roofs, tenants, or logos on evidence-backed or Tier A sites.
- Never upgrade `INFERRED`, `PROPOSED`, or `simulated` to `VERIFIED`. Missing OSM tag = `UNKNOWN`, not absence.
- If a drawing and a photo conflict, record the target period and the conflict.
- Distinguish surrounding land use vs building use vs host object (`solveParcelFrame`, `ZONEAT`, `ParcelOccupancyLedger`). A mapped road name proves text, not physical sign placement; a district brand pool is `simulated` fill and must never override a named or verified place (e.g., "Apotek X" is `named`, not a chain match). RDTR is planning intent (a prior), not proof of built use.
- Preserve **Regional Jakarta Identity** (Thamrin/SCBD curtain-wall, Menteng/Kebon Sirih heritage, Tomang/Grogol commercial, Jakarta ruko/minimarket forecourts, `pos satpam`, `pos parkir`, kanstin curbs; never generic SEA presets).

## 3. Zero-Unclassified-Terrain Rule (No Prop Dumping)

Do **not** treat "no bare terrain" as a license to spam random benches, planters, or billboards onto real empty lawns or aprons (*prop dumping*). Instead:
- **Every square meter inside an edited parcel or corridor must be intentionally classified** into a real surface role backed by OSM/satellite: road asphalt, sidewalk/kanstin, curb cut, driveway, apron, parking bay, plaza/hardscape, courtyard, lawn/turf/softscape, planting bed, or water/drainage.
- **Open or clear ground is valid and required** when references show it is open (e.g., Monas turf, GBK fields, clean service aprons, unobstructed sidewalks). State `open/clear (verified on satellite)` explicitly in the dossier.
- **Model District-to-Door Circulation**: `street -> sidewalk -> curb cut -> driveway -> gate/security -> forecourt -> drop-off -> canopy -> entrance` (and for ruko/minimarkets: pylon, awning, AC condenser, rider parking, loading space).

## 4. Irreducible 6-Scale Spatial Scope & Grammar-to-API Map

*(Terminology note: always use **complementary elements**, meaning mutually completing site elements, not "complimentary".)*

1. **Object Scale (Architectural Detailing)**: whole-assembly massing (front, sides, visible rear), floor rhythm, recessed openings, balconies/loggias, fifth facade (roof), PBR materials, and context-dependent 3D signage.
2. **Property Scale (Parcel-Level Site Detailing)**: full lot from `getBuildingSiteContext(ctx, id)`: frontage orientation (`frontEdge`, `frontConfidence`, `frontAccess`), setback, paving/apron, parking bays, drop-off, fence/gate, `pos satpam`, curb-cut ramp, signage, zero overlap via `ParcelOccupancyLedger`.
3. **Environmental Scale (Contextual Environmental Detailing)**: terrain blending, drainage, 3-layer vegetation (canopy trees + flowering planters + trimmed hedges), street furniture, outdoor patios, utilities, complementary site elements.
4. **Complex Scale (Complex-Level Spatial Composition)**: compound relations (`GROUP_KIND`: `CIVIC_COMPOUND`, `TOWER_COMPLEX`, `RUKO_STRIP`, `ESTATE_KOMPLEK`, `TOWNHOUSE_CLUSTER`), podium-tower transitions, open-air atriums/courtyards, inner parks, terraced galleries, skybridges, vertical circulation.
5. **Corridor & Network Scale (Streetscape & Cross-Region Interconnectivity)**: street awareness, road corridor & curbside intelligence, road cross-section (`solveRoadCrossSection`), junction topology, tollways/viaducts, KRL/MRT/LRT rail corridors, TOD station links (`network-interconnect.js`).
6. **District Scale (Urban Morphology & Regional Refinement)**: urban morphology, regional architectural grammar (`jakarta-districts.js`), typology-specific variation, context-aware procedural generation first, surgical reference-driven bespoke work where individual accuracy is needed.

### Actionable Grammar-to-API Map

| Concept / Grammar Keyword | JakSim Implementation Contract / API | What to Verify |
|---|---|---|
| Architectural / facade articulation, articulated massing, silhouette refinement | Multi-layer reveals, jambs, sills, spandrels, pilasters, recessed glazing (`>= 0.45 m`), splined/profiled contours (`tectonic-grammar.js`, `component-builders.js`); vary by tier, never random paint jitter | Reads cleanly in `clay` mode with textures/lighting stripped |
| Spatial registration, coherent assembly, grounding, host-relative placement, tectonic coherence | Shared `createEdgeFrame` / `fromParcelEdge` / `fromLandmarkFrame`; derive trim/signs from host surface, baseline, tangent, outward normal; embed grounded bases to `PLINTH_EMBED_Y = -0.15 m`; split hard creases, smooth curves | `normals` debug mode (cyan `0.02..0.24 m` contact), `grazingN/E/S/W` |
| Spatial occupancy, semantic anchoring, parcel intelligence | `getBuildingSiteContext(ctx, id)`, `ParcelOccupancyLedger`, `claimApron()`, `registerParcelExclusion` (`ctx.CUSTOM_STERILE_RECTS`); expose real portals/bays to `CitywideAffordanceRegistry` | `0` overlap/sterile intrusion, `who-owns.mjs --gaps` = `0` |
| Integrated mixed-use complex, podium-tower, floor-by-floor articulation | One shared frame; distinct structural joints and material boundaries; floor-by-floor slabs with distinct street vs courtyard elevations and underside slab/soffit depth | `section` debug mode, `obliqueNE`/`obliqueSW` |
| Architectural void, open-air atrium, landscaped inner courtyard | Cut real CW hole (`ext([outer, holeCW])`); **never cap** open-air atriums/courtyards when outer footprint closes; never slice courtyards with duplicate interior wing fences; inner holes count as exterior for tree clearance | `courtyardUp` and `plan` views; `validateComplexContract` |
| Terraced retail galleries, skybridge topology, vertical circulation | Floor-aware curved/stepped profiles (fascia, soffits, balustrades), never shifted boxes; skybridges span real host floors with portal openings, landings, structural depth, guardrails; stairs/escalators/ramps link actual elevations (`<= 30 deg` climb) | `audit` debug mode (zero cyan disconnected bridge ends) |
| Fifth-facade design, roof morphology/zoning, crown, occupied vs mechanical rooftop, podium terrace, elevated landscape | `dominantWallAngle` + `safeRoofBox(margin >= 1.8 m)` (ban PCA `obbOf()`). **Occupied roofs**: railings, paving, furniture, planters, pergola/shade, pool coping/waterline. **Mechanical/utility roofs**: capped parapets (`emitCappedHollowParapetToGB`), scuppers/drainage, grouped/screened HVAC, stair/service hatches (never bare slabs or cyan/green boxes). Close hip soffits (`emitClosedHipRoofToGB`). | `plan` + `oblique` vs satellite/oblique imagery |
| Street awareness, frontage orientation, road corridor/curbside, cross-section, junction topology | `solveRoadCrossSection`, `network-interconnect.js`, `road-corridor-intel.js`, `streetscape/`; zero hardcoded map bounds | Road/sidewalk clearance, curb-cut continuity |
| Complementary site elements, ancillary structures, hardscape/softscape, forecourt, public realm | Extend shared libs (`jakarta-urban-props.js`, `component-builders.js`, `street-furniture.js`, `arch-primitives.js`, `ground-grammar.js`, `tree-clearance.js`) instead of throwaway geometry; `pos satpam`, `pos parkir`, gates, fences, bollards, lamps, drainage, planters, hedges | Zero prop dumping; `tree-clearance.js` compliant |
| Authentic 3D signage, lettermarks, official logos | `signRenderMode`: `3d_sculpted_emblem` (shaped solids, e.g., Golden Arches/Siren) + `3d_channel_letters` (`text-3d.js` with reference proportions, open counters O/P, front faces, side returns, `opts.glyphs`/`maxBevel`/`curveSegments`) + `official_lightbox` (framed PNG lightbox/crest ONLY where real sign is a printed/backlit cabinet; never lazy flat PNG stickers). Fit via `fitBrandSign` (`2.0:1` atlas cell) + `computeBrandNightGain`. | Day + night grazing views against corners/fins |

### Commercial Tenants & Civic Anchors
- **Real-World Commercial Tenants**: For documented commercial sites, malls, standalone outlets, and active ruko corridors (e.g., McDonald's, Starbucks, Cinema XXI, Alfamart/Indomaret, banks, verified F&B/retail), build their real architectural format DNA (`emitStandaloneQSR`, `emitRukoUnit`, drive-thru lanes/pylons/canopies, terrace pergolas, cinema marquees, roll-doors, AC condensers, rider parking) and mount authentic logos via `public/logos/`, `mkOfficialLogoMat`, `sign-atlas-batcher.js`, or `buildJakartaBrandAtlas`. If a verified brand is missing, source/register its official logo rather than falling back to generic text. Tier C unknown frontages may wear district-pool brands labeled `simulated`.
- **Mandatory Civic & Institutional Anchors**: Schools (`sekolahan`), hospitals (`rumah sakit`), police stations (`Polda/Polres/Polsek`), and government buildings/ministries/embassies use real-world data via `jakarta-civic-kits.js`, `civic-taxonomy.js`, `official-logos.js`: school gates/gapura, upacara courtyards & flagpoles, covered walkways; hospital `IGD`/ambulance canopies, drop-off ramps, helipads/medical wings, verified signage; police/gov perimeter walls, `pos jaga`, ceremonial forecourts, porticoes, authentic institutional crests/3D lettering.
- **Canopies & Weathering**: Canopies need plan curve, edge depth, underside, and structural supports (columns, brackets, or `tubeBetween` tie-rods). Judge sun bleaching, rain streaks, damp staining, and wear across sheltered vs exposed sides in dry and wet views.
- **Mandatory Dual-Source Evidence (OSM + Google Maps Satellite & Street View)**: Never rely on OSM footprints/tags alone (OSM heights/typologies frequently misclassify 1–2 story walled compounds as 4-story commercial blocks). Cross-check Google Maps Satellite (roof morphology, courtyards, parking, driveways, trees, canopies) AND Street View (facades, fences, gates, OOH billboards, wall murals/graffiti, warung/PKL/bengkel street life, signage colors) before authoring.
- **Zero Bald Terrain & Street-Life Density**: Never leave raw empty grass or blank grey slabs around buildings. Every parcel and roadside corridor requires hardscape/softscape integration (leveled paving, curbs, fences/walls, gates, pos satpam, striped parking, wheel stops, lamps, planters, hedges, trees) plus authentic Jakarta complementary elements (commercial billboards, official 3D signage/logos, retaining-wall murals/weathered street graffiti, warung/bengkel sheds, motorbikes, gerobak, convex mirrors, utility poles/cables).

## 5. Single-Source Edit Map (Zero Duplicate Systems)

- **Logos, 3D signage modes & 16x16 brand/civic atlas slots** -> `BRAND_ATLAS_LOGO_MAP` / `EXTRA_BRAND_DEFS` in `src/world/arch/realworld-registry.js` (checked by `[REALWORLD-LOGOS]` & `tests/realworld-registry.test.mjs`).
- **Multi-tenant malls/plazas & 3D cinema marquees (`XXI`/`CGV`/`Cinepolis`)** -> `MULTI_TENANT_HUBS` in `realworld-registry.js` + `emitMallMultiTenantStrip` in `src/world/buildings/jakarta-retail-kits.js`.
- **Civic compounds** -> `resolveRealWorldCivic()` in `realworld-registry.js` + `src/world/buildings/jakarta-civic-kits.js`.
- **Reusable city-wide vegetation & micro-props** (`flowerPlanter`, `hedgeStrip`, `cafePatioCluster`, `driveThruBoard`, `basketHoop`, `tacticalBarrier`, `streetHydrantBox`) -> `src/world/buildings/arch-primitives.js` + `parcel-composer.js` (`<= 7` draw calls/cell, `0` new shader keys). For new tree/shrub species, extend `SPEC`/`leafAtlas`/`trees-wind-bakes.js`/`tree-clearance.js`. Allowed narrow-sidewalk (`< 5 m`) species: `ketapang_tier`, `glodokan`, `palem`, `tabebuya`, `tabebuya_yel`, `semak_tropis` (ban `beringin`, `trembesi`, `trembesi_agung`, `flamboyan`).
- **Landmark & site builders** -> `src/world/landmarks/`: `toolkit.js` (`LMK`, `LK`, `ORN`), `jakarta-urban-props.js`, `sign-atlas-batcher.js`, `tectonic-grammar.js`, `ground-grammar.js`, `text-3d.js`, `official-logos.js`, lazy regional bundles `stage1-{central,west,south}.js`.
- **Procedural buildings & parcels** -> `src/world/buildings/`: `osm-buildings.js`, `facade-modules.js`, `commercial-kits.js`, `jakarta-retail-kits.js`, `jakarta-apartment-kits.js`, `parcel-composer.js`, `place-emitter.js`, `place-streamer.js`, `building-mat.js`, `site-surface-mat.js`, `regional-grammars/`.
- **Overview & tree LODs** -> Preserve `OVERVIEW_SKYLINE` (`bldLod2`, `0.60/0.66`), volumetric `LOD2` trees (`nearPpm = 1.65`/`2.45`, `treeFarRoot < 0.60`), and wind (`uWindMeta.w`, `TREE_V`).

## 6. Closed-Loop 3-Layer Visual Verification

1. **Math Gate (`< 1s` / full `npm run check`)**: Audit complex assemblies before `LMK.flush()` via `createGeoAuditSession` / `runGeoAudit` (`?geoAudit=1`, `window.__runGeoAudit(bounds)`) and `validateComplexContract` (floating parts, disconnected bridge ends, z-fighting, `< 0.45 m` glass recess, overlaps, inverted winding, sterile-zone intrusions). Add a per-site regression test (`tests/<slug>.test.mjs`) for Tier A sites.
2. **X-Ray GPU Modes (`window.__setArchDebugMode(mode, opts)` / `?archDebug=...`)**:
   - `clay` (`g`), `wire` (`w`, `{ hideTrees: true }`), `xray` (overdraw heatmap)
   - `normals` (magenta back-faces + cyan `0.02..0.24 m` ground contact)
   - `section` (`{ axis, pos }`), `audit` (red floating, magenta z-fight, yellow overlap, cyan bridge end)
   - `mat`, `lit` (day, rain/wet, night)
3. **Surgical All-Angle Sweep (`window.__inspectTarget(cx, cz, radius, view, opts)`)**:
   - `plan` (compare vs satellite), `obliqueNE` / `obliqueSW`
   - `grazingN` / `grazingE` / `grazingS` / `grazingW` (compare vs Street View)
   - rooftops, `courtyardUp`, and flicker check (`.dev/jaksim-flicker-harness.js`)
   - Check attachment contact faces at grazing angles in both `clay` and `lit` views; fix anchors/geometry instead of hiding gaps with depth bias or `renderOrder`.
4. **Strip-Down Litmus Tests**:
   - Strip textures/lighting/signage: massing, voids, and courtyard-to-gallery-to-bridge routes must still read.
   - Strip brand colors: building typology must still read.
   - Interrogate any single part: its purpose, host, and mount must be unmistakable. Never stop just because a block looks busy.
5. **Post-Test Cleanup**: Delete all temporary captures immediately after inspection (keep only curated `docs/screenshots/` and `public/`).

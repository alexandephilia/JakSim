# Rendering pilots, world bounds and spatial access

## Citywide rendering, 2026-12-27

Working tree on `ff2c8b7`. The opt-in `?citywide=1` camera uses `src/core/city-overview.js`. Skip forced region admission at full-slab zoom and bound `tileStream.pump` by radius as well as time. Without the radius, idle frames eventually replay every queued shell. In `src/world/roads.js`, register kerbs with live `ctx.MODS`. Boot initializes facade modules before roads and copies the earlier queue. Pushing into that queue alone would leave kerbs hidden after zoom. See `tests/city-overview.test.mjs`, `tests/apl-jpo.test.mjs` and the [road measurements](../docs/perf/citywide-rendering.md). Browser FPS, heap and visual acceptance remain open.

### Earlier lot measurements

Status: Working tree on `cac4760`. Read [citywide rendering](../docs/jaksim-contract.md#citywide-rendering) and the [protocol](../docs/perf/citywide-rendering.md). Existing ground imagery is credited in `public/assets/ground/CREDITS.txt`. District proxies, compressed atlas conversion and lighting caches remain proposals.

Evidence: `src/world/zoning/lot-batches.js` splits expensive layers of the 1600 m cells at mount. `tests/lot-render-budget.test.mjs` checks IDs, transforms, frustum submissions and sample accounting. Synthetic 256-shop corner saw 130432 of 471040 triangles, 4 visible draws versus 3 coarse, 10 meshes total. Wider views can cost more draws. `src/world/landmarks/toolkit.js` projects tile and slate courses in the vertex stage. `src/core/env-benchmark.js` exposes draw and triangle p95 plus available AQ timers. No citywide speedup established.

### Orthographic LOD and photo hardscape

Status: 2026-12-27 local work on `cac4760`. Per-batch wall simplification and photographed asphalt/paving enabled on eligible paths. Block merging and physical mobile acceptance pending.

Evidence: `tests/lot-lod-and-photo.test.mjs` checks `createLotLOD`, owner and matrix continuity, replacement debris and texture fallback. 103 wall meshes went from 79,348 to 52,026 triangles in the catalog. See [live results](../docs/perf/citywide-rendering.md) for the HI run, the incomplete Gambir baseline and reload crash. Never extrapolate catalog counts to citywide FPS.

### Lot visibility and reload, 2026-12-27

Status: Local on `cac4760`. The ENV HUD switches districts in one tab. Repeated reload stability remains open.

Evidence: `src/world/zoning/lot-visibility.js` rejects empty batches during the main pass only. See `tests/lot-visibility.test.mjs` and [measurements](../docs/perf/citywide-rendering.md). HI p95 draws fell from 2784 to 1471. First-switch p95 frame time regressed. One circuit and reload passed. Profile heap and streaming before further batching.

## Earlier pilots

Status: verified local/opt-in findings on 2026-12-22 (uncommitted working tree at HEAD `cac4760`). These pilots are not defaults and carry no full visual, performance or mobile signoff. No commit, push or deploy.

Evidence: lane receipts archived in `memory/archive/handoff-2026-12-22.md`; pilots live in `src/atmosphere/daylight-look-v2.js`, `src/world/arch/facade-grammar-pilot.js`, `src/world/streetscape/street-grammar-pilot.js`, `src/world/arch/miniature-material-pilot.js`, `src/world/ground-facade-grammar.js` with tests under `tests/` (`daylight-rig-pilot`, `facade-grammar-geometry`, `kebon-ix-street-grammar`, `material-metric-pilot`, `ground-material-pilot`, `miniature-building-response`, `kacang-street-vegetation-pilot`).

## Commercial frontages, 26 Dec

Status: Inspected Penjernihan 1 Point, Kebon Sirih FamilyMart podium and night Watsons on :8427. Simulated tenants. Mobile, citywide clearance and apartment occupancy unverified.

Evidence: `tests/road-zoning-and-lot-assets.test.mjs` same atlas fixture 56,764 to 63,047 lots, primary/secondary summed plot widths 27,657 to 30,508 m. Desktop `__zoningStats()` 80,000 lots, 2,855 branded, 20 `apt_familymart` and 27 `apt_indomaret`. Do not equate summed widths with unique road coverage.

- `src/world/zoning/retail-grammar.js`, `road-zoning-grid.js`, `zoning-lot-renderer.js`, `src/world/assets/retail-frontage.js`: keep rear steps within the parcel and both entrances on the common 1.6 m approach. Brand artwork is atlas-based; raised lettering is geometry. Use `?envShop=apt_familymart&envCond=midday`.

## Default procedural yards and open ground, 26 Dec (earlier baseline)

Status: Inspected Tanah Abang, Cideng and Kebon Kacang on local :8427. Mobile, GPU cost, citywide clearance and flicker remain unverified. Texture-unit warnings persist.

Evidence: `tests/jakarta-grammar.test.mjs`, `tests/yard-life.test.mjs`, `tests/yard-environment.test.mjs`, `tests/urban-block.test.mjs` in 81 focused passes; perf/geo clean, direct build 15.39 s. Runtime `__zoningStats()` counted 23,495 enclosures, 3,720 yards with multiple modules, 3,973 planted borders. `__animalAudit()` counted 696 chickens, 46 geese, 390 alley spawns.

- `src/world/zoning/jakarta-grammar.js` and `urban-block.js` cover 6,725 of 64,000 simulated lots with six typologies. Derive party walls after rear growth. Part supports are templates, independent component damage pending. Inspected serambi (-3425,1375), double carport (-1296,6842), tower (-2872,1749), garden lights (-3688,4859) and kitchen (-731,4087). Night fixtures emit but yards remain dark. Keep the terrain profile aligned with flat pads and side paths in `garden-profile.js`.

- `src/world/assets/yard-furnishings.js` plans reusable end and side modules, `src/world/assets/poultry.js` builds six silhouettes. Keep the rear feeding station or pond clear of the forage lanes in `src/sim/animal-ecology.js`. Counts use `gardens.birds`, not two birds per coop. Swimming and human use of yard furniture remain unverified.

- `src/world/terrain-engine.js` indexes private yards even without relief. Public routing excludes them in `src/sim/nav-world-tiles.js`; `src/world/zoning/zoning-lot-renderer.js` batches masonry by depth. Public meadows stay open.
- `src/world/vegetation/trees-wind-bakes.js` packs punched cover into AO.g to avoid a new fragment sampler. `groundCover` compares mask pixels >=225 before/after residual fill under identical exclusions (684,568 to 2,061,845 of 5,821,440). This measures eligibility, not rendered green pixels. Keep `turfWearGLSL` shared between blades and terrain and injected into the shader test factory.

## Restored world bounds and Gambir source

- Active slab is `[-4450,-1985,1185,7150]` in both default and canonical compiled worlds/manifests.
- Archived Gambir north/RDTR source stays on disk but is not loaded as an expansion. Against the old-bound snapshot, shared OSM geometry rows are unchanged. Verified covered Gambir station passage `w974985618` is the only added default road; approaches stay connected and closed to general through traffic.

## Opt-in pilots (`?flag=1`)

- `daylightPilot=1`: changes incident light only. Direct beam follows elevation; shaded surfaces get diffuse horizon light; stronger midday beam is not paired with equally strong isotropic environment. Sun path, contact/shadow maps, AO and grading unchanged; evening, settled rain/storm and illustration neutral. Four profile/wiring tests pass; strict geometry/perf pass. Wider rendering suite reports an existing reverse-edge smoothstep in `src/world/ground.js` also present in the prior bundle. Not visual signoff.
- `?facadeGrammar=1`: separate cache variant; old cell cache untouched. Streamed house porches and apartment balcony sections use existing triangles for roof lip, slab underside and glazing depth. Anonymous Tier-C ruko fronts remount existing joinery. Shared shell/overview/near materials distinguish roof finishes, wall runoff and localized contact occlusion without a global AO/tone pass. Ground reuses classified asphalt/sidewalk/green masks. No new footprints, props, surfaces or DEM edits. Default and canonical atlas bytes unchanged.
- `?streetGrammar=1`: refines only the existing 25.5 m covered west drain edge at Kebon Kacang IX, protected access spans, classified asphalt wear and planted-container detail. No new lawn, sidewalk, guessed drain or road footprint. 18 focused tests and 53 combined post-rebuild tests pass; intermediate same-build Chrome A/B showed no GL errors and small near differences. Not full-city or perf signoff.
- `?materialPilot=1`: unifies glass/paint/bare metal response, fixes metric wall/roof projection, adds ground/kerb/grass/asphalt response on existing draw paths. Still needs rendered A/B and performance judgment; default look unchanged.

## Surface ownership and world spatial access

- Confirmed 23 Dec: `scatterParkBelt` in `thamrin-cfd-showcase.js` placed an extra square floor under a sampled tree without any ground polygon. It now emits only rooted vegetation in every belt (including HI/Kempinski); mapped/courtyard ground is independent. `tests/thamrin-city-cosmo-park.test.mjs` checks site lawns survive and no lawn is emitted by the generic CFD owner. The fixture deliberately has empty road/occupancy masks; its former 1,462 floors are not a live city count.

- Kwitang-view cyan surfaces were verified as apartment-yard `siteSurf`, not the source water layer. Three adjacent apartment host IDs withhold unsupported simulated yard assembly (pools, decks, pavilion, visitor vehicle, false seating/lobby affordance, walk rectangles). Source RPTRA, named places, access and existing surfaces remain. See `docs/research/kebon-sirih-kwitang-forecourt.md`.
- Dukuh Atas parking aisle `w1486136900` inherits paved material only inside its observed loop; pale All Seasons parking surface retained. Seven roof IDs use tile-family rules; native readback moved graphite-metal input 6.52 to matte tile 6.10. Focused combined suite 87 passed, 1 optional GPU skipped; local preview `:8271`.
- RDTR footprint joins have zero uncovered building rows; 2,589 of 2,698 ambiguous rows and one geometry-error row per variant stay intentionally unlabelled.
- Road/turn metadata, per-mode routing, driveway admission, connected pedestrian doors, APILL/crossing occupancy and same-level props/parking share physical evidence. Comparison-snapshot published road-graph replay shows zero ordinary-car ways tagged `no` or `private`.
- Wisma Budi and Wisma Tugu mapped doors are withheld where public approach is not proven. Conditions/multi-via turns and proximity-based independent parking/terminal paths are not certified. Both atlas graphs were replayed, not both atlas renderings; no default full-city pedestrian rollout.
- At-grade occupied parking: 0 overlaps in 5,023 body envelopes versus 3 in 6,376 before. Integration suite 71/71; crosswalk suites 44/44; off-camera occupied crossing hold/release verified in replay.

## Confirmed mistakes and prevention

- Production-only initialization cycle involving Gambir site data was fixed with the dependency-free `world-leaf-contracts` bundle; keep that leaf dependency-free.
- Graph replay proves graph evidence, not rendered atlas parity. Say which artifact was replayed or rendered.
- Keep pilots opt-in behind flags; never imply default look, visual signoff, full-city pedestrian rollout or mobile performance from local previews.

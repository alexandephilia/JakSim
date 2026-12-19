# AGENTS.md: JakSim Urban Simulation & Engineering Constitution

JakSim is an **agent-based, open-world urban simulation sandbox** of Jakarta, built as a custom simulation engine in ES modules on top of WebGL2 / Three.js r180 and OpenStreetMap geometry (procedural WebGL2-first; selective `.glb` assets permitted only when procedural fidelity is insufficient). It is **not** a static architectural diorama and **not** a thin Three.js showcase.

**North Star (Persistent Agent-Based Urban Life Simulation):**
- JakSim simulates a living Jakarta on **one authoritative world state**. Every subsystem (citizens, vehicles, rail, busway, traffic control, buildings, environment, weather, and disasters) reads and mutates the same world, never private copies.
- **Activity-Based Mobility Simulation** is the transport foundation. **Three.js, GLSL, animation, and physics are strictly the visual representation of simulation state.**
- **Priority #1 is causal lifecycle unity** across humans, vehicles, transit, buildings, and environment, not inflating decorative NPC counts or animation variants.
- **Zero Decorative Movement (Target Invariant):** A citizen being persistent is not enough if their movement is still decorative. Every trip and activity must carry a real purpose, valid semantic affordance/location, capacity check, duration, prerequisites, and consequences (needs, occupancy, vehicle ownership/parking state, ledger conservation). Off-camera life continues in the ledger across macro/meso/micro promotion and demotion.
- **Unified World Context Reactivity:** All domains react causally to the same shared clock (`ENV.hour`, `CITY_SCHED.dayMode`, calendar events), weather (rain, wind, puddles), localized power outages, and disasters.
- **Coherent Actable World:** Build volumes, floors, voids, roofs, parcels, terrain, networks, and vegetation that relate spatially, structurally, and semantically so every part of the city can be driven through, lived in, understood by NPCs (semantic environmental affordances), and destroyed procedurally.

**Sandbox Destruction Doctrine (Unified World Reactivity & Destruction Engine):** Every world object (building, tree, halte, prop, road, rail, vehicle, NPC) is a **simulation entity**; its authored geometry is its visual representation. Destruction is a property of the world, not of a disaster. Disasters only emit hazard fields (`hazard-field.js`: overpressure, wind/impulse, thermal/fire, ground motion, water, toxic, collapse risk, outage); shared responders (`damage-gpu.js`, `structures.js`, `props.js`, `debris.js`, `vegetation.js`, `mobility.js`, `terrain.js`, `effects.js`) and physical archetypes (`archetype.js`) resolve responses under **Adaptive Multi-Fidelity Physics** (Full -> Approximate -> Logical, lazy Rapier WASM, sparse deltas). Aftermath (visual and systemic: evacuation, rerouting, blackout, recovery) persists in the same authoritative world state (`world-damage.js`, lit identically to the intact city; no flat overlays). `damageView.coverage()` must report every opaque world mesh as `owned`, `spatial`, or `own-system` (`unpatched`/`gated` is a bug), locked by `tests/disaster-*.test.mjs`. Evolve incrementally (Entity Registry -> Archetype Registry -> Reactivity Kernel); never rewrite from scratch.

**Hybrid Jakarta (City-Sim, Not a Survey):** Two layers coexist. The **real layer** is evidence (OSM, Overture, RDTR, cited research) and is never invented or overwritten. The **sim layer** is plausible fill (district brand pools, ruko tenants, activity, NPCs) and may be fiction. Rules: (1) evidence always beats sim fill; (2) every tenant/identity carries provenance `verified | named | simulated`, visible in inspector/HUD; (3) Tier A sites never receive `simulated` identity. Enforced by `tests/tenant-provenance.test.mjs`, `tests/rdtr-class.test.mjs`, and runtime `window.__tenantAudit()`.

**Fidelity Tiers (assigned per building by the compiler, promoted/demoted by evidence, not building type):**
- **A**: individually reconstructed (landmarks, malls, hotels, superblocks, stations; site pack or bespoke owner, real identity only).
- **B1**: chain identity from evidence (confidence >= 0.8 or `brand:wikidata`) on reusable kits.
- **B2**: local named identity (warteg, RM Padang, independent cafe, civic with official name) on typology kits, real name, no invented logo.
- **C**: context-constrained procedural (real footprint, frontage, regional priors incl. RDTR subzona; sim fill allowed, labeled).
- **D**: conservative inference (massing only from sparse data).

## Mandatory Read-Before-Edit Router

Keep this file strictly `<= 16 KB` so no agent harness silently truncates it (enforced by `tests/agents-constitution.test.mjs`). Before editing any area below, read its authoritative playbook first:

| Task / Paths Touched | Mandatory Read |
|---|---|
| `src/sim/` (citizens, traffic, transit, occupancy, affordances, world state) | `docs/simulation-architecture.md` |
| `src/world/landmarks/`, `src/world/buildings/`, `src/world/streetscape/`, `src/world/ground.js`, `sites/` | `docs/reconstruction-playbook.md` |
| `sites/*.json`, site packs, `scripts/compile-sites.mjs` | `docs/site-reconstruction.md` |
| New Tier A / complex / corridor research dossier | `docs/research/_TEMPLATE.md` |
| `src/disaster/`, hazard responders, entity/archetype reactivity | `docs/world-reactivity-architecture.md` & `docs/disaster-contract.md` |
| Explicit agent-instruction audit/ablation only | `.agents/skills/jaksim-instruction-ablation/SKILL.md` (local/gitignored if present) |

## 1. Unified Simulation Stack & Repository Map

Inspect and reuse existing subsystems first; zero parallel subsystems.

```text
[Unified World Simulation]     world-context.js, world-state-store.js (single authoritative state)
         |
   +-----+------------------+-------------------+--------------------+
   v                        v                   v                    v
[Agent Intelligence] [Spatial Intelligence] [Activity Planner] [Multimodal Mobility]
unified-agent-kernel citywide-world-intel   population-field   trip-transactions.js
(needs/goals/memory) site-context.js        traffic-events.js  (trips/transfers/ownership)
   +-----+------------------+-------------------+--------------------+
         v
[Shared Entity & Transaction Ledger]  citizen-ledger.js, vehicle-ledger.js, building-occupancy-gpu.js
   |         |          |         |           |             |
   v         v          v         v           v             v
Pedestrian  Road      Rail      Busway      Outdoor life  Indoor life
trains-peds traffic   station-  transjakarta animal-       building-occupancy-gpu
local-crowd junction  commuter  -npc-events  ecology       (4-zone live occupancy)
            portals   rail-                  parks/GBK/CFD
            spatial   crossings
         v
[Presentation Layer]  Three.js, GLSL, human-rig-bat.js, physics, architecture-lod.js (atomic swap)
```

*(Files above live in `src/sim/` except `site-context.js` in `src/world/arch/` and `architecture-lod.js` in `src/world/buildings/`. Note: the 24-hour end-to-end causal chain is a target architecture spec in `docs/simulation-architecture.md`; never describe unimplemented runtime transitions as verified.)*

- **Commands & Mechanical Gates**:
  - `npm test`: Native Node behavioral & mutation-proof suite (`tests/*.test.mjs`; `pretest` runs `compile-world --if-stale` and `compile-sites --check`).
  - `npm run audit:perf`: Strict engine, lifecycle, shader-budget, hot-loop, and determinism audit (`scripts/audit-invariants.mjs --strict`).
  - `npm run audit:geo`: World geometry integrity gate (`scripts/audit-world-geometry.mjs`).
  - `npm run build` (`prebuild` checks world/sites), `npm run dev` / `npm run preview` (`http://127.0.0.1:8098/`).
  - `npm run check`: Runs `npm test && npm run audit:perf && npm run audit:geo && npm run build`.
  - `npm run e2e` / `npm run e2e:architecture` (`scripts/e2e/run.mjs`, Playwright; report honestly that desktop Chrome/Firefox/WebKit is not branded Safari/iOS or real phone hardware).
  - **Ownership & Zone Lookup (mandatory before editing any zone/building)**: `node scripts/who-owns.mjs <osm-id | name words>` (`--module <file>`, `--gaps`) and `node scripts/inspect-zone.mjs --id <id> | --street "<name>" | --district <id> | --bbox x0,z0,x1,z1 [--json]`.
- **World, Core & Rendering Roots**: `src/world/arch/` (tectonic kernel, `parcel-ledger.js`, `material-roles.js`, `realworld-registry.js`, `network-interconnect.js`, `site-context.js`, `geo-audit.js`, `spatial-contract.js`), `src/world/landmarks/` (`toolkit.js`, `stage1-{central,west,south}.js`, district modules), `src/world/buildings/` (`osm-buildings.js`, `facade-modules.js`, `place-streamer.js`, `architecture-lod.js`, kits, `regional-grammars/`), `src/core/` (`math.js`, `resource-registry.js`, `asset-manager.js`, `place-cell-cache.js`, `world-streamer.js`, `capabilities.js`, `bench-harness.js`), `src/loop/` (`frame-loop.js`, `shadows-wind-aq.js`), `src/post/pipeline.js`, `src/engine/renderer.js`, `src/data/osm-loader.js`. Detailed single-source edit map lives in `docs/reconstruction-playbook.md`.

## 2. Hard Engineering Contracts

- **Coordinates**: `1 Three.js unit = 1 meter`. `toXZ(lon, lat) = [(lon - LON0) * KX, -(lat - LAT0) * KZ]` (`+X = East`, `+Y = Up`, `+Z = South`) in `src/data/osm-loader.js`. Orient facade/parcel geometry via right-handed `createEdgeFrame` / `fromParcelEdge` / `fromLandmarkFrame`.
- **OSM Immutability & Scope**: Never alter raw OSM data to fake visuals. Anchor bespoke edits to OSM IDs and preserve terrain, road, sidewalk, setback, sightline, and affordance/portal continuity to neighbors.
- **Reference-Driven 5-Scale Completeness**: Every building/zone edit MUST verify OSM + Google Maps (Satellite + Street View) and cover all 5 scales (Object, Parcel, Environmental, Complex, District): zero bald terrain, full complementary site elements (OOH billboards, official 3D logos/signage, wall murals/graffiti, fences, parking, lamps, street props), and real occupied rooftops/terraces/open-air courtyards (`docs/reconstruction-playbook.md`).
- **Tectonic Constants**: Embed grounded plinths/columns to `PLINTH_EMBED_Y = -0.15 m`; recess glazing `>= 0.45 m` behind spandrels/pilasters; use `dominantWallAngle` + `safeRoofBox(margin >= 1.8 m)` (ban PCA `obbOf()` rooftops); close parapets (`emitCappedHollowParapetToGB`) and hip soffits (`emitClosedHipRoofToGB`); fit signs via `fitBrandSign` (`2.0:1` atlas cell) and `computeBrandNightGain`; register bespoke aprons via `registerParcelExclusion` (`ctx.CUSTOM_STERILE_RECTS`); push Stage-1 trees to `ctx.state.EXTRA_TREES` (never stale `TREEDATA`).
- **Zero Tree-into-Building Clipping**: Enforce `src/world/vegetation/tree-clearance.js` across Stage-0 and Stage-1 plus `inBld` on ground shrubs. Ground trees (`yBase <= 1.0 m`) require `signedDistToBuilding >= 1.30 m` and `effectiveCrownRadius(sp, scGpu) + 0.42 m <= signedDistToBuilding` (multipolygon courtyard holes = exterior space). Ban wide park species (`beringin`, `trembesi`, `trembesi_agung`, `flamboyan`) on `< 5 m` commercial sidewalks/setbacks.
- **Determinism**: Zero `Math.random()` in `src/world/`, `scripts/`, or deterministic `src/sim/` modules. Seed with `ctx.mulberry`, `ctx.hj(x, z)`, or isolated seeded PRNGs so unrelated schedulers never perturb each other's streams.
- **Instruction Hygiene**: Never add mechanical rules as prose alone; enforce them with mutation-proof tests (`tests/*.test.mjs`) or `scripts/audit-invariants.mjs` first.

## 3. Simulation, Performance & Rendering Discipline

- **Clock Freeze vs Tick**: Freezing `ENV.hour` / `CITY_SCHED.dayMode` locks macro conditions only; vehicles, trains, and pedestrians keep moving unless explicit bench freeze is active.
- **Scrub-Safe Reconvergence & Portals**: Scrubbing time or weather instantaneously must smoothly reconverge populations without duplicating actors, stranding non-bus vehicles inside CFD, or leaking occupancy locks (`SEATS.occ`, `activePeds`, halte queues). Never shrink actor scale (`roleScale`/`scaleMul`) to wind down events; spawn/despawn strictly at valid portals (entrances, turnstiles, open doors, alley mouths, parking gates, map edges).
- **Walkability, LHT & Transit**: Pedestrians use connected sidewalks, plazas, JPOs, and crosswalks (`PED_TILES` grid, zero full-array scan). Vehicles run Indonesian LHT on `EDGE_TILES`. Bind `BUS_DWELLS`, `TRAINS`, and `WORLD_ANCHORS.halteEvents` to doors opening before alighting, boarding after alighting clears, and turnstile taps. Couple rain gear/umbrellas/tire spray to `rainAtSafe(x, z)` and real canopy footprints. Verify via `window.__tollTrafficAudit()`, `window.__npcAudit()`, `window.__railAudit()`.
- **Zero Hot-Loop Allocations**: Never rebuild static geometry, allocate `Vector3/Matrix4/Color`, set `.needsUpdate = true`, or traverse the full scene per frame.
- **Batching, LOD & Budgets**: Route static shells through `LMK` (`toolkit.js`) or `InstancedMesh` (never spam `scene.add(new THREE.Mesh(...))`); place micro-detail in `LMK_DETAIL` (`minZ >= 0.60`, `castShadow = false`). Batch signs/logos via `registerArchSign`/`registerCanvasPBR` or `mkOfficialLogoMat` (zero per-building `CanvasTexture`, **zero new literal `patch()` shader keys**). Wire new districts into lazy regional bundles (`stage1-{central,west,south}.js`). Preserve identity-preserving atomic LOD swaps (`architecture-lod.js`, no artificial building-rise/mount animations locked by `tests/architecture-presentation.test.mjs`).
- **Resources & Residency**: Track dynamic resources in `ctx.resources.createScope(name)` (`resource-registry.js`); mark globals with `markShared(tex)`. Under `geometry-cold-store.js`, never read `attribute.array` or cache `geometry.boundingSphere` on static meshes after creation (opt out with `userData.noCold`/`noSplit` only when strictly required).
- **Content-Addressed Assets & Caching**: Route static binary/atlas/logo/livery/texture/audio fetches through `assetManager` (`src/core/asset-manager.js`), L3 Service Worker (`public/sw.js`, MIME-validated, multi-tab safe, never purge on activate), and L4 OPFS/IDB caches (`place-cell-cache.js`, derived bakes). Enforced by `checkAssetBandwidthInvariants` and `tests/asset-cache-overhaul.test.mjs`.

## 4. Continuous Execution, Verification & Honest Reporting

Execute all stages of a task continuously end-to-end without splitting into artificial waves or pausing mid-way for confirmation (stop only on irreversible destructive ambiguity or missing critical input).

1. **Math Gate**: Run `npm run check` (`npm test && npm run audit:perf && npm run audit:geo && npm run build`). For complex assemblies, run `createGeoAuditSession` / `runGeoAudit` and `validateComplexContract`.
2. **Evidence Gate (Tier A / complex / corridor edits)**: Record verified OSM IDs, aerial + street-level references, and the 6-scale sign-off table in `docs/research/<slug>.md` using `docs/research/_TEMPLATE.md`. Never fabricate unseen elevations; mark `UNKNOWN` if blocked/unavailable.
3. **Visual Gate (3-layer check in `docs/reconstruction-playbook.md`)**: Inspect X-ray modes (`window.__setArchDebugMode`), sweep `plan` / `oblique` / `grazingN/E/S/W` / `rooftop` / `courtyardUp` via `window.__inspectTarget` against references, and run the strip-down litmus tests.
4. **Screenshot Cleanup**: Immediately delete all temporary test captures (`.dev/*`, `tmp/`, `scratch/`, `.playwright-mcp/`, `playwright-report/`, `test-results/`, repo-root `*.png/*.jpg/*.webp`); keep only curated `docs/screenshots/` and `public/` (`audit:perf` enforces `[CLEAN-TEST-SCREENSHOTS]`).
5. **Honest Status Reporting**: Label exact state (`Written, not rendered`, `Compiled, not visually inspected`, `Rendered, not compared with references`, `Visually inspected from listed views`, `Benchmarked under stated conditions`, `Verified against stated sources`). Never claim unverified visuals, runtime behavior, speedups, or hidden failures.

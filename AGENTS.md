# AGENTS.md: JakSim Sandbox World & Engineering Constitution

JakSim is an **agent-based, open-world urban simulation sandbox** of Jakarta: a persistent, destructible city in ES modules on WebGL2 / Three.js r180 and OSM geometry. Three.js and GLSL present the world, never model it. Procedural WebGL2-first; `.glb` only when procedural fidelity is insufficient.

**North Star (Persistent Agent-Based Urban Life Simulation):**
- **One authoritative world state.** Citizens, vehicles, rail, busway, traffic, buildings, environment, weather and disasters share one world, never private copies.
- **Activity-Based Mobility Simulation** is the transport foundation. Physics writes contacts/damage to world state; Three.js/GLSL draw it.
- **Zero Decorative Movement (Target Invariant).** Every trip/activity has purpose, valid affordance and location, capacity check, duration, prerequisites and consequences; off-camera life continues across macro/meso/micro promotion.
- **Unified World Context Reactivity.** All domains react causally to the shared clock (`ENV.hour`, `CITY_SCHED.dayMode`, calendar), weather, outages and disasters.
- **Coherent Actable World.** Volumes, floors, roofs, parcels, terrain, networks and vegetation relate spatially, structurally and semantically so NPCs can use the city and destruction stays procedural.
- **Sandbox World is the only world model; Cinematic Miniature is presentation language only** (optics, materials, lighting, motion cadence). Canonical contract: [docs/jaksim-contract.md](docs/jaksim-contract.md). Geography authority: [docs/world-reconstruction.md](docs/world-reconstruction.md).

**Sandbox Destruction Doctrine (Unified World Reactivity & Destruction Engine):** Every world object (building, tree, halte, prop, road, rail, vehicle, NPC) is a **simulation entity**; geometry is its presentation. Destruction belongs to the world, not a disaster. Disasters emit hazard fields only (`hazard-field.js`: overpressure, wind/impulse, thermal/fire, ground motion, water, toxic, collapse, outage). Responders (`damage-gpu.js`, `structures.js`, `props.js`, `debris.js`, `vegetation.js`, `mobility.js`, `terrain.js`, `effects.js`) and archetypes (`archetype.js`) resolve under **Adaptive Multi-Fidelity Physics** (Full -> Approximate -> Logical, lazy Rapier WASM, sparse deltas). Aftermath persists in `world-damage.js` (lit like the intact city, no flat overlays). `damageView.coverage()` reports every opaque mesh as `owned`, `spatial` or `own-system` (`unpatched`/`gated` is a bug), locked by `tests/disaster-*.test.mjs`. Evolve incrementally (Entity -> Archetype -> Reactivity Kernel); never rewrite.

**Hybrid Jakarta (City-Sim, Not a Survey):** The **real layer** is evidence (OSM, Overture, RDTR, cited research) and is never overwritten. The **sim layer** is plausible fill (brand pools, tenants, activity, NPCs). Evidence beats fill; every tenant/identity carries provenance `verified | named | simulated` in inspector/HUD; Tier A never gets `simulated` identity (`tests/tenant-provenance.test.mjs`, `tests/rdtr-class.test.mjs`, `window.__tenantAudit()`).

**Fidelity Tiers (compiler-assigned, promoted/demoted by evidence, never building type):** **A** individually reconstructed (landmarks, malls, hotels, superblocks, stations; site pack or bespoke owner, real identity only). **B1** chain identity from evidence (confidence >= 0.8 or `brand:wikidata`) on reusable kits. **B2** local named identity (warteg, RM Padang, cafe, civic) on typology kits, real name, no invented logo. **C** context-constrained procedural (real footprint, frontage, RDTR priors; sim fill allowed, labeled). **D** conservative inference (massing only from sparse data).

## Hard Rules (mechanically gated, never prose-only)

Every rule below lands in `tests/*.test.mjs`, `scripts/audit-*.mjs`, or a recorded manual evidence gate. Schemas and codes live in [docs/world-reconstruction.md](docs/world-reconstruction.md) and [docs/jaksim-contract.md](docs/jaksim-contract.md).

1. **Four-layer geography, fail closed.** Raw evidence -> normalized candidate -> curated world -> compiled runtime presentation. Lower layers are immutable authority; stale, ambiguous, missing or unreviewed data stops promotion and never enters the live atlas. Three.js never repairs geography.
2. **Topology-first roads.** Resolve junctions, decks, ramps, one-way and access rules on the graph before surfaces/corridors. A projected crossing or nearby endpoint never implies connectivity; unresolved turns block promotion.
3. **Building QC.** Every `k:"b"` row has explicit status and reason. `Conflicting`, `Invalid`, `Duplicate` and `Uncertain` rows never enter a release atlas; geometry, overlap and corridor audits must be error-free. Raw OSM is never the finished city.
4. **Height provenance.** Every building and part height carries explicit provenance (`hs` code plus `heightSource` when present). Exact evidence, levels-derived inference, heuristic estimate, and curated override are never silently relabeled or mixed. Unknown or missing heights are rejected, not guessed into certainty.
5. **Object provenance.** Every placed entity has stable ID, owner, support, purpose and source path. Generated or simulated instances count in coverage and are never hidden.
6. **Deterministic seeds.** Zero `Math.random()` in `src/world/`, `scripts/`, or deterministic `src/sim/` modules. Use `ctx.mulberry`, `ctx.hj(x, z)`, or isolated seeded PRNGs so unrelated schedulers never perturb each other's streams. Replays are reproducible.
7. **Simulation LOD.** Near: dynamic physics, suspension, wheel animation, detail. Mid: kinematic lanes, simplified reactions, colliders. Far: abstract flow with positions and destinations. Transitions preserve position, orientation, velocity and identity: no teleport, snap or velocity loss.
8. **Fixed-step time scaling.** Physics and agent decisions use a fixed timestep (60 Hz target), decoupled from render. Render interpolates and never mutates authoritative state. Accelerated playback advances extra fixed ticks through one coordinated scale, never per-animation speed multipliers. Pause freezes all world timers.
9. **Persistent destruction.** Damage, debris, fire, smoke, obstruction, injury and closures persist in world state until removal or reset. Camera distance changes detail only, never who survives, which supports fail or what is absorbed. One owner per contact.
10. **Event-driven emergence.** Systems interact via shared state mutation and pub-sub events with cascading consequences and persistent incident records; never special-case a chain in one scripted animation.
11. **Verified-vs-target status.** Label evidence: `Written, not rendered`, `Compiled, not visually inspected`, `Rendered, not compared with references`, `Visually inspected from listed views`, `Benchmarked under stated conditions`, `Verified against stated sources`. Never report an unimplemented target or candidate baseline as verified runtime behaviour; citywide physical destruction remains unverified.

## Mandatory Read-Before-Edit Router

Keep this file `<= 16 KB`. Read the matching playbook first. Visual work must follow [citywide rendering](docs/jaksim-contract.md#citywide-rendering) and report measured costs.

| Task / Paths Touched | Mandatory Read |
|---|---|
| Sandbox world, camera, rendering, visual budgets, AI, animation, physics, VFX, LOD, time scaling, destruction, emergence | [docs/jaksim-contract.md](docs/jaksim-contract.md) |
| Geography layers, admission, validation codes, curation, building QC, height and object provenance, migration gates | [docs/world-reconstruction.md](docs/world-reconstruction.md) |
| `src/sim/` (citizens, traffic, transit, occupancy, affordances, world state) | `docs/simulation-architecture.md` |
| `src/world/landmarks/`, `src/world/buildings/`, `src/world/streetscape/`, `src/world/ground.js`, `sites/` | `docs/reconstruction-playbook.md` |
| `sites/*.json`, site packs, `scripts/compile-sites.mjs` | `docs/site-reconstruction.md` |
| New Tier A / complex / corridor research dossier | `docs/research/_TEMPLATE.md` |
| `src/disaster/`, hazard responders, entity/archetype reactivity | `docs/world-reactivity-architecture.md` & `docs/disaster-contract.md` |
| Explicit agent-instruction audit/ablation only | `.agents/skills/jaksim-instruction-ablation/SKILL.md` (local/gitignored if present) |

## 1. Unified Simulation Stack & Repository Map

Inspect and reuse existing subsystems first; zero parallel subsystems.

```text
[Unified World Simulation]  world-context.js, world-state-store.js (single authoritative state)
  -> Agent Intelligence (unified-agent-kernel) | Spatial Intelligence (citywide-world-intel, site-context)
     Activity Planner (population-field, traffic-events) | Multimodal Mobility (trip-transactions)
  -> Shared Ledger  citizen-ledger.js, vehicle-ledger.js, building-occupancy-gpu.js
     -> Pedestrian | Road traffic & junctions | Rail | Busway | Outdoor life | Indoor occupancy
  -> Presentation  Three.js, GLSL, human-rig-bat.js, physics, architecture-lod.js (atomic swap)
```

*(Files live in `src/sim/` except `site-context.js` in `src/world/arch/` and `architecture-lod.js` in `src/world/buildings/`. The 24-hour causal chain is a target spec in `docs/simulation-architecture.md`; never describe unimplemented transitions as verified.)*

- **Commands & Mechanical Gates**:
  - `npm test`: native Node behavioral and mutation-proof suite (`tests/*.test.mjs`; `pretest` compiles world and sites).
  - `npm run audit:perf`: strict engine, lifecycle, shader-budget, hot-loop, determinism audit (`scripts/audit-invariants.mjs --strict`).
  - `npm run audit:geo`: geometry integrity gate (`scripts/audit-world-geometry.mjs`).
  - `npm run audit:world`: candidate admission audit (`scripts/audit-world-reconstruction.mjs`); fails on structural violations, reports Conflicts/Invalids/Uncertains/overlaps without claiming readiness.
  - `npm run audit:world:release`: strict cutover gate (`--release --variant all`); red until every variant has zero blockers, unresolved turns, overlaps and audit errors.
  - `npm run curate:world`: rebuild candidate snapshots (core + canonical); never writes the live atlas.
  - `npm run build`, `npm run dev` / `npm run preview` (`http://127.0.0.1:8098/`).
  - `npm run check`: `npm test && npm run audit:perf && npm run audit:geo && npm run audit:world && npm run build`.
  - `npm run e2e` / `npm run e2e:architecture` (Playwright; desktop WebKit is not Safari/iOS or real phone hardware).
  - **Ownership lookup (mandatory before editing a zone/building)**: `node scripts/who-owns.mjs <osm-id | name words>` (`--module <file>`, `--gaps`); `node scripts/inspect-zone.mjs --id <id> | --street "<name>" | --district <id> | --bbox x0,z0,x1,z1 [--json]`. Edit map: `docs/reconstruction-playbook.md`.

## 2. Engineering Contracts

- **Coordinates**: `1 Three.js unit = 1 meter`; `toXZ(lon, lat) = [(lon - LON0) * KX, -(lat - LAT0) * KZ]` (`+X` East, `+Y` Up, `+Z` South) in `src/data/osm-loader.js`; orient via `createEdgeFrame` / `fromParcelEdge` / `fromLandmarkFrame`.
- **OSM immutability**: Never alter raw OSM to fake visuals; anchor bespoke edits to OSM IDs and preserve terrain, roads, sidewalks, setbacks, sightlines, and portal continuity.
- **6-scale completeness**: Every building/zone edit checks OSM plus Google Maps (Satellite, Street View) across Object, Property, Environmental, Complex, Corridor & Network, District scales: zero bald terrain, complementary site elements, occupied rooftops/courtyards (`docs/reconstruction-playbook.md`).
- **Tectonic constants**: `PLINTH_EMBED_Y = -0.15 m`; recess glazing `>= 0.45 m`; `dominantWallAngle` + `safeRoofBox(margin >= 1.8 m)` (ban PCA roofs); close parapets and hip soffits; `fitBrandSign`, `registerParcelExclusion`, `EXTRA_TREES`; zero tree-into-building clipping via `tree-clearance.js` (ground tree distance `>= 1.30 m`, crown radius `+ 0.42 m <= signedDistToBuilding`, no wide park species on `< 5 m` commercial walks).
- **Determinism & hygiene**: Zero `Math.random()` in `src/world/`, `scripts/` and deterministic `src/sim/`; use `ctx.mulberry`, `ctx.hj(x, z)` or isolated seeded PRNGs. Never add mechanical rules as prose alone; land a test/audit first.

## 3. Simulation, Performance & Rendering Discipline

- **Clock, scrub & portals**: Freezing `ENV.hour` / `CITY_SCHED.dayMode` locks macro conditions only; simulation runs fixed steps and render interpolates. Time/weather scrubs reconverge without duplicating actors, stranding non-bus vehicles in CFD or leaking occupancy locks (`SEATS.occ`, `activePeds`, halte queues). Never shrink actor scale (`roleScale`/`scaleMul`); spawn/despawn only at valid portals.
- **Walkability, LHT & transit**: Pedestrians use connected sidewalks, plazas, JPOs, crosswalks (`PED_TILES`); vehicles use Indonesian LHT on `EDGE_TILES`. Bind `BUS_DWELLS`, `TRAINS`, `WORLD_ANCHORS.halteEvents` to doors, turnstiles, alighting before boarding. Couple rain gear, umbrellas, tire spray to `rainAtSafe(x, z)` and canopy footprints. Verify via `window.__tollTrafficAudit()`, `__npcAudit()`, `__railAudit()`.
- **Allocation & batching**: Zero hot-loop allocations or static rebuilds; no `Vector3/Matrix4/Color` or `.needsUpdate` per frame; no full scene traversal. Static shells via `LMK` or `InstancedMesh`; micro-detail in `LMK_DETAIL` (`minZ >= 0.60`, `castShadow = false`); batch signs via `registerArchSign`/`registerCanvasPBR`/`mkOfficialLogoMat` (zero per-building `CanvasTexture`, zero new literal `patch()` keys); preserve atomic LOD swaps (`architecture-lod.js`, no artificial rise).
- **Resources, streaming & cache**: Use `ctx.resources.createScope(name)` and `markShared(tex)`; under `geometry-cold-store.js` never read `attribute.array` or cache `boundingSphere` on static meshes. Route static fetches through `assetManager`, `public/sw.js`, L4 OPFS/IDB caches; enforced by `checkAssetBandwidthInvariants` and `tests/asset-cache-overhaul.test.mjs`.

## 4. Continuous Execution, Verification & Honest Reporting

Execute all stages continuously end-to-end without artificial waves or mid-way approval stops (stop only on irreversible destructive ambiguity or missing critical input). `npm run check` is the Math Gate (`npm test && npm run audit:perf && npm run audit:geo && npm run audit:world && npm run build`); complex assemblies also run `createGeoAuditSession` / `runGeoAudit` and `validateComplexContract`. Tier A, complex and corridor edits need an evidence record (OSM IDs, references, 6-scale sign-off) in `docs/research/<slug>.md` from `docs/research/_TEMPLATE.md`; never fabricate unseen elevations (`UNKNOWN` when blocked). Visual Gate: inspect X-ray modes (`window.__setArchDebugMode`), sweep `plan` / `oblique` / `grazingN/E/S/W` / `rooftop` / `courtyardUp` via `window.__inspectTarget` against references, run strip-down litmus tests. Delete temp captures (`.dev/*`, `tmp/`, `scratch/`, `.playwright-mcp/`, `playwright-report/`, `test-results/`, repo-root images); keep `docs/screenshots/` and `public/` (`audit:perf`: `[CLEAN-TEST-SCREENSHOTS]`). Apply Hard Rule 11 labels; never claim unverified visuals, runtime behaviour, speedups or hidden failures, and never call the candidate atlas release-ready while `npm run audit:world:release` reports blockers.


## 5. Handoff & Memory

**Retrieval.** At session initialization read `memory/INDEX.md` and current `HANDOFF.md`. Load only memory notes relevant to the task; never recursively load the whole vault. Follow linked notes only when their dependencies are relevant. Memory navigates; verify current source before trusting it.

**Consolidation.** `HANDOFF.md` is a rolling snapshot, not an append-only log. Rewrite and consolidate it instead of appending; target <= 1,000 tokens (`tests/handoff-memory.test.mjs`). Promote verified architectural findings, root causes, decisions and reusable lessons into existing memory notes before creating duplicates; mark outdated or unverified claims; archive obsolete history under `memory/archive/` outside default retrieval.

**Learning.** Preserve confirmed mistakes and prevention strategies. Cite real source paths, symbols, commits and verification evidence. Never store raw logs, full source files, transcripts or speculative conclusions as permanent knowledge.

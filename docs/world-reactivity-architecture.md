# JakSim Unified World Reactivity & Destruction Engine

The [world reconstruction contract](world-reconstruction.md) governs geographic ownership, admission, permanent topology and migration gates.

The canonical [JakSim sandbox world contract](jaksim-contract.md) defines the experience these systems must produce together and the replay used to evaluate it.

> **Honesty boundary:** This document defines the **Unified World Reactivity & Destruction Engine** architecture (proposed target combined with JakSim's existing `src/disaster/` substrate). We are executing an **incremental architectural migration, never a from-scratch rewrite**. Preserve all existing Jakarta architectural detailing (`src/world/`) and inspect existing `src/disaster/` and `src/sim/` modules before adding anything new. Never claim unimplemented target features (such as full-city repair, active ragdoll, or save/load persistence) are live in runtime.

Buildings are no longer just meshes. Trees are no longer just instances. Haltes are no longer just street furniture. Roads are no longer just asphalt polygons. Every interactive object in Jakarta is a **simulation entity** with identity, physical properties, state, and systemic consequences; its existing authored geometry is strictly its **visual representation**.

Long-term vision: **Cities: Skylines + Teardown + The Sims** in one unified, real-world-geography Jakarta sandbox.

## 1. Core Principle: Field Emitters vs Shared Responders

No disaster (meteor, nuclear, earthquake, alien tripod, or any future flood/storm/industrial event) may contain its own private destruction code for every building or prop. Disasters emit **hazard fields** into the world; each entity determines its own response from its **physical archetype**, material, mass, anchorage, and current state. Adding a new disaster or a new Jakarta region gives full destruction and systemic aftermath automatically.

```text
+-------------------------------------------------------------------------+
| DISASTER & HAZARD EMITTERS (emit fields only, never own destruction)    |
| Meteor (meteor.js) | Nuclear (nuclear-*.js) | Quake (quake*.js) |       |
| Alien (alien-*.js, tripod-rig.js) | Future disasters                    |
+-------------------------------------------------------------------------+
                                   |
                                   v
+-------------------------------------------------------------------------+
| UNIFIED HAZARD FIELD (src/disaster/hazard-field.js -> world-context.js) |
| Overpressure · Wind/impulse · Thermal flux · Fire heat · Ground PGA/MMI |
| Water depth/velocity · Toxic · Collapse risk · Outage · Blocked · Smoke |
+-------------------------------------------------------------------------+
                                   |
                                   v
+-------------------------------------------------------------------------+
| WORLD REACTIVITY KERNEL (simulation.js, runtime.js, systems.js,         |
| world-state-store.js, archetype.js)                                     |
| Spatial queries · Exposure · Archetype & material response · Propagation|
+-------------------------------------------------------------------------+
     |            |            |           |           |            |
     v            v            v           v           v            v
Structural   Rigid Body   Vegetation   Human       Vehicle     Infrastructure
structures   props.js     vegetation   mobility    vehicle-    terrain.js
damage-gpu   prop-motion  .js          npc-evac    wreck.js    road-support
damage-view  debris.js                 human-rig-  traffic.js  rail-damage*
fracture-*   (Rapier)                  bat.js      mobility    fountain-basins
collapse-*   attachments                                       world-damage
                                   |
                                   v
+-------------------------------------------------------------------------+
| PERSISTENT SPARSE WORLD STATE (world-damage.js, world-state-store.js,   |
| population-field.js, citizen-ledger.js, vehicle-ledger.js)              |
| Damage · Destruction · Displacement · Casualties · Network disruption   |
+-------------------------------------------------------------------------+
                 |                                      |
                 v                                      v
      [Visual Aftermath]                      [Systemic Aftermath]
  Geometry cuts, debris, char,            Evacuation, traffic rerouting,
  rubble, craters, particles,             APILL blackout, transit halts,
  3D fluid smoke, audio (same             4-zone occupancy loss, emergency
  ToD, weather & exposure)                response, shelter, recovery
```

## 2. Existing Substrate vs Target Gaps (Audit Before Building)

| Domain | Existing Substrate in Repo | Real Gap to Close Incrementally |
|---|---|---|
| **Hazard field** | `src/disaster/hazard-field.js` (`createHazardSample`, `HAZARD_THRESHOLDS`, 15+ channels incl. `overpressure`, `thermalFlux`, `groundPga`, `mmi`, `waterDepth`, `outage`, `collapseRisk`), bridged via `world-context.js` | Ensure every new disaster and environmental hazard (e.g., dense smoke/debris impulse) publishes through `hazard-field.js` with zero bespoke bypasses |
| **World Entity Registry** | `src/sim/world-state-store.js` (citizens, seats, buildings, reservations) + analytical `FT` proxies (`sim.query`) + `world-damage.js` (entity ID & physical span keys) + packed street-furniture cell order | Unify buildings, props, trees, haltes, road spans, rail spans, vehicles, and citizens under one addressable entity handle/ID registry (wrapping existing geometry, never rebuilding it) |
| **Physical Archetype Registry** | `src/disaster/archetype.js` (`ARCHETYPES`: `monument`, `dome`, `canopy`, `curtain`, `heritage`, `block`, `plaza`, `statue`, `ensemble`, `portal`, `tower`, `slab`, hall, etc.) | Currently covers **structures only**. Extend (or wrap in a unified registry) to cover props, vegetation, vehicles, NPCs, roads, and rail with per-landmark overrides |
| **Structural destruction** | `structures.js`, `damage-gpu.js`, `damage-view.js`, `collapse-view.js`, `fracture-geometry.js`, `fracture-lattice.js`, `fracture-support.js`, `fracture-view.js`, `ghost-fall.js`, `quake-fragility.js` | Deeper progressive collapse, facade detachment, glass shattering, and fatigue tied to structural support graphs (approximate solver only; never full FEA) |
| **Dynamic prop physics** | `props.js`, `prop-motion.js`, `debris.js`, `attachments.js`, `contact.js`, `sweep.js`, lazy-loaded Rapier WASM (`@dimforge/rapier3d-compat`) | Breakable anchor constraints, differentiated mass/friction across benches, fences, videotrons, lamp posts, planters, and signage; keep Rapier strictly lazy-loaded |
| **Vegetation dynamics** | `vegetation.js`, GPU wind (`TREE_V`, `uWindMeta.w`) | Expanded branch breakage, uprooting, foliage detachment, and persistent charred/broken state across streaming/unloads |
| **Human physical response** | `mobility.js`, `npc-evacuation.js`, `human-rig-bat.js` (28-clip `256x256` RGBA16F BAT with 6-mode disaster kinematics) | Target: IK, stumble recovery, panic/injury state coupling, and budgeted active ragdoll strictly inside the near full-physics bubble |
| **Vehicle dynamics & damage** | `vehicle-wreck.js`, `mobility.js`, `vehicle-ledger.js`, `vehicle-spatial-physics.js` | Target: suspension/traction loss, deformation, glass shatter, engine failure, and persistent passenger egress/rescue |
| **Terrain & infrastructure** | `terrain.js`, `crater-shader.js`, `quake-rift.js`, `road-support.js`, `rail-damage.js`, `rail-damage-view.js`, `fountain-basins.js`, `world-damage.js` (`surfaceRevision`) | Keep all navigation/route caches (`traffic.js`, `station-commuter-sim.js`, `PED_TILES`) reactive to `surfaceRevision` and rifts |
| **Environmental fluid dynamics** | `fluid-domain.js`, `fluid-boundaries.js`, `meteor-field.js`, `meteor-volume.js`, `meteor-dust.js`, `dust-wake.js`, `wake-volume.js`, `surge-layer.js`, `effects.js`, `vfx-view.js` | Extend GPU 3D fluid for dust sweep, smoke, wind advection, fire, obstacle interaction, and persistent atmospheric aftermath |
| **Multiphysics & soft deforms** | `ffd-mesh.js`, `granular-mpm.js`, `multiphysics.js` | Constrain to high-impact near zones only; evaluate PBD/XPBD only where strictly needed |
| **Persistence & recovery** | `world-damage.js` (session-only, survives LOD/streaming until `sim.reset()`), `population-field.js` (`_damageEpoch`), `building-occupancy-gpu.js` | Target: save/load snapshots with sparse state deltas, emergency dispatch (ambulance/fire/rescue), shelter demand, repair & reconstruction |

*(For exact runtime callback signatures, `sim.ledger` shapes, `sim.worldDamage` keys, and disaster E2E commands, see `docs/disaster-contract.md`.)*

## 3. Unified Physical Archetype Registry (Target Spec)

Never hardcode per-building or per-prop disaster reactions across 108,000+ Jakarta entities. Assign a **physical archetype** with default material, mass, anchoring, resistance, failure mode, and capabilities; custom Tier A landmarks may override specific fields based on real structure and material.

| Example Entity | Physical Archetype | Default Response Capabilities |
|---|---|---|
| Pacific Place (and Tier A superblocks) | Reinforced concrete + glass (overrideable) | Fracture, progressive collapse, facade/glass detachment |
| Office tower | Steel / concrete core-wall structure | Sway, curtain-wall shedding, upper-frame failure |
| House / ruko | Masonry / low-rise structure | Cracking, wall splay, roof detachment |
| Videotron / billboard | Anchored metal structure | Bending, detachment, blackout |
| Park bench | Anchored rigid body | Displacement, tipping, breakage |
| Street lamp / traffic pole | Breakable cantilever | Bending, snapping, falling |
| Tree / palm | Flexible rooted body | Bending, snapping, uprooting, foliage loss |
| Car / bus / motorbike | Wheeled dynamic body | Collision, rollover, deformation, traction loss, wreck |
| NPC | Articulated biological agent | Stumble, duck/cover, flee, blast throw, injury, recovery |
| Road / plaza | Deformable surface | Cracking, cratering, obstruction, route cut |
| Rail / MRT / LRT track | Constrained infrastructure | Deformation, span loss, traction blackout, service halt |

## 4. Persistent Damage Lifecycle

Damage is owned by the simulation (`world-damage.js` / `world-state-store.js`), **never** by a scene mesh, draw slot, or LOD chunk. It must survive camera exit, region unload/reload, cold-store eviction, and the end of the disaster animation (reset only by an explicit `sim.reset()` or future recovery/repair).

- **Discrete structural states** (matching `docs/disaster-contract.md` `state 0..4`): `0` Intact -> `1..3` Damaged (light / moderate / heavy, reduced `cutY`, partial displacement via `populationField`) -> `4` Collapsed (`cutY` at ground, `0` capacity).
- Each damage transition updates **both** visual state (damage masks, cut height, debris, char, darkened windows) and **logical state** (structural integrity, accessibility, operational capacity, occupancy, portal availability).

## 5. Systemic Aftermath & Emergent Chain Reactions

Do not script one-off cutscenes for every disaster outcome. Consequences emerge from cross-system reads of the same authoritative world state:

```text
Earthquake / Blast / Impact / Incursion
   +--> Structural damage ----> Building evacuation & shelter demand (citizen-ledger, population-field)
   +--> Road / rail damage ---> surfaceRevision bump -> traffic & busway reroute, rail halt
   +--> Power disruption -----> wCtx.isOutageAt -> APILL blackout yield, electric rail halt, 0 window glow
                                          |
                                          v
              Emergency response (target: ambulance, firefighters, rescue, shelter routing)
                                          |
                                          v
              Persistent changed city (target: recovery, repair, reconstruction)
```

## 6. Adaptive Multi-Fidelity Physics (Anti-OOM & 60 FPS Contract)

JakSim targets real browsers and must never regress into WebGL context loss or RAM spikes. **Never** promote the entire city into active Rapier rigid bodies.

| Tier | Where It Runs | Simulation Fidelity |
|---|---|---|
| **1. Full Physical** | Small active bubble around impact / visible camera zone | Active Rapier rigid bodies, collision, structural fracture, detailed debris, GPU fluid, near-field IK/ragdoll |
| **2. Approximate Physical** | Mid-range affected corridor | Analytical damage, simplified kinematics, GPU vertex deformation (trees/buildings), instanced debris |
| **3. Logical Only** | Far / off-screen / unloaded regions | Persistent sparse state (`world-damage.js`), network disruption (`surfaceRevision`), population/occupancy/trip consequences |

**Non-negotiable performance rules:**
- Sleeping bodies and event-driven lazy physics activation; deactivate physics immediately once bodies settle.
- Never download or initialize Rapier WASM or nuclear audio before a disaster is launched (`checkAssetBandwidthInvariants`).
- GPU instancing for debris and vegetation; cache and reuse fracture geometry variants.
- Spatial indexing (`FT` analytical picker, `COLLAPSE_CELL = 32 m`, `PED_TILES`, `EDGE_TILES`); zero full-world scans per frame.
- Fixed simulation timestep (`60 Hz` disaster step) with independent render interpolation (`render(alpha)`).
- Sparse persistent state deltas (store only changes, never duplicate intact city geometry).
- Zero new literal `patch()` shader keys (`31/40` cap); reuse existing `damage-gpu.js` / `material-roles.js` hooks.
- Every opaque world mesh must report `owned`, `spatial`, or `own-system` in `damageView.coverage()` (`unpatched`/`gated` is a bug).

## 7. Incremental 7-Step Migration Roadmap

Build the first three foundations cleanly so adding any new disaster, region, building, prop, or NPC type requires zero custom reaction code:

1. **World Entity Registry**: wrap existing authored geometry as addressable simulation entities without rebuilding visuals.
2. **Physical Archetype Registry**: unify material, mass, anchoring, structural properties, damage state, and response capabilities across structures, props, vegetation, vehicles, NPCs, roads, and rail (extending `src/disaster/archetype.js`).
3. **Unified Hazard & Reactivity Kernel**: route every disaster and environmental hazard through one contract (`hazard-field.js` + `docs/disaster-contract.md`).
4. **Physical Response Systems**: evolve structural destruction, props, vegetation, vehicles, human response, terrain/infrastructure, and GPU fluid within the 3-tier adaptive budget.
5. **Systemic Aftermath**: connect damage/outage/cuts to NPC activity replanning, transit rerouting, building access, and utilities.
6. **Persistence & Recovery**: save/load world snapshots (sparse state deltas), streaming parity, emergency response dispatch, shelter demand, repair, and reconstruction.
7. **Sandbox Interaction Layer**: entity inspector (`living-world-inspector.js`), simulation controls, scenario editor, time control, and world reset.

## 8. Foundation Tech Stack (Pragmatic Browser Targets)

- **Rendering**: Three.js r180 + WebGL2 (existing)
- **Rigid-body physics**: Rapier WASM, lazy-loaded (existing)
- **Structural destruction**: approximate support graph + cached Voronoi fracture (no full-city FEA)
- **Soft deformation**: FFD / MPM (existing prototypes) and budgeted PBD / XPBD where justified
- **Character animation**: 28-clip BAT + IK + procedural blending + budgeted active ragdoll in near bubble
- **Fluid dynamics**: GPU Eulerian fluid simulation (existing `fluid-domain.js` / `meteor-field.js`)
- **Material damage**: GLSL damage masks + geometry variants (existing)
- **Entity management**: data-oriented ECS / SoA typed arrays (existing `citizen-ledger.js`, `vehicle-ledger.js`)
- **Orchestration & persistence**: event-driven systems, Web Workers + transferable buffers, sparse state deltas

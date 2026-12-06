# AGENTS.md: JakSim Architectural & Engineering Constitution

JakSim is a real-time WebGL2 / Three.js r180 architectural diorama and living-city simulation of Jakarta built procedurally in ES modules (no Blender or `.glb` pipeline) on top of OpenStreetMap geometry.

**North Star:** Do not build a city-shaped pile of primitive meshes. Build a coherent 3D urban environment whose volumes, floors, voids, connections, rooftops, parcels, terrain, and vegetation understand each other spatially, structurally, and visually.

---

## 1. Repository Map, Commands & Mechanical Gates

Automated code checks enforce mechanical invariants; never rely on memory alone:

- `npm test`: Native Node behavioral & mutation-proof suite (`tests/*.test.mjs`) covering geometry topology, `EdgeFrame`, `safeInset`/`safeRoofBox`, `ParcelOccupancyLedger`, `tree-clearance`, `geo-audit`, `spatial-contract`, determinism, `ResourceRegistry` disposal, and engine-safety self-tests.
- `npm run audit:perf`: Strict engine, lifecycle, shader-budget, hot-loop, and determinism audit (`scripts/audit-invariants.mjs --strict`, exits `1` on violations).
- `npm run build` (`prebuild` auto-runs `compile:world` & `compile:parcels` if stale), `npm run dev` / `npm run preview` (`http://127.0.0.1:8098/`).
- `npm run check`: Runs `npm test && npm run audit:perf && npm run build`.

### Inspect & Reuse Base Systems First (Zero Parallel Subsystems)

- **Shared Tectonic Kernel & Validators (`src/world/arch/`)**: `tectonic-kernel.js`, `component-builders.js`, `parcel-ledger.js`, `material-roles.js`, `geo-audit.js`, `spatial-contract.js`.
- **Landmark & Site Builders (`src/world/landmarks/`)**: `toolkit.js` (`LMK` batcher, `LK`, `ORN`), `tectonic-grammar.js`, `ground-grammar.js`, `text-3d.js`, `official-logos.js`, plus district modules.
- **Procedural Buildings & Parcels (`src/world/buildings/`)**: `osm-buildings.js`, `facade-modules.js`, `arch-primitives.js`, `commercial-kits.js`, `jakarta-retail-kits.js`, `jakarta-apartment-kits.js`, `parcel-composer.js`, `place-emitter.js`, `place-streamer.js`, `building-mat.js`, `site-surface-mat.js`, `regional-grammars/`.
- **Core, Rendering & Simulation**: `src/data/osm-loader.js`, `src/world/{ground.js, terrain-engine.js, roads.js}`, `src/core/{math.js, resource-registry.js, bench-harness.js}`, `src/loop/{frame-loop.js, shadows-wind-aq.js}`, `src/post/pipeline.js`, `src/world-b/`, `src/world/streetscape/`.

### Hard JakSim Engineering Contracts

- **Coordinate System**: `1 Three.js unit = 1 meter`. Projection in `src/data/osm-loader.js`: `toXZ(lon, lat) = [(lon - LON0) * KX, -(lat - LAT0) * KZ]` (`+X = East`, `+Y = Up`, `+Z = South`). Always orient facade/parcel geometry via right-handed `createEdgeFrame` / `fromParcelEdge` / `fromLandmarkFrame` (never mix handedness or raw lat/lon).
- **OSM Immutability & Scope**: Never alter raw OSM source data to force visual beauty. Anchor bespoke refinements to OSM IDs / named anchors and scope changes strictly to the requested corridor or zone while preserving terrain, road, sidewalk, setback, and sightline continuity to neighbors.
- **Verified Tectonic Constants**: Embed grounded plinths/columns to `PLINTH_EMBED_Y = -0.15 m`; recess glazing `>= 0.45 m` behind spandrels/pilasters to clear `w1PO` depth-bias; enforce `dominantWallAngle` + `safeRoofBox(margin >= 1.8 m)` (ban PCA `obbOf()` rooftops); close parapets (`emitCappedHollowParapetToGB`) and hip soffits (`emitClosedHipRoofToGB`); lock brand signs via `fitBrandSign` (`2.0:1`) and `computeBrandNightGain` anti-blowout; register bespoke aprons via `registerParcelExclusion` (`ctx.CUSTOM_STERILE_RECTS`); route Stage-1 trees to `ctx.state.EXTRA_TREES` (never stale `TREEDATA`).
- **Zero Tree-into-Building Trunk & Canopy Penetration**: Enforce `src/world/vegetation/tree-clearance.js` across both Stage-0 (`TREEDATA` / yard / open-land) and Stage-1 (`ctx.flushStage1Trees`) pipelines plus `inBld` on ground shrubs (`window.__EXTRA_SHRUBS`). Ground trees (`yBase <= 1.0 m`) must satisfy `signedDistToBuilding >= MIN_TRUNK_WALL_CLEARANCE_M (1.30 m)` and `effectiveCrownRadius(sp, scGpu) + WALL_CLEARANCE_M (0.42 m) <= signedDistToBuilding` (treating multipolygon courtyard holes as exterior space bounded by inner courtyard walls) so zero branches or leaves ever clip into walls, parapets, or roofs. Ban wide park/jungle species (`beringin`, `trembesi`, `trembesi_agung`, `flamboyan`) on narrow `< 5 m` commercial sidewalks or ruko setbacks; use compact regional Jakarta street-corridor species (`ketapang_tier`, `glodokan`, `palem`, `tabebuya`, `tabebuya_yel`, `semak_tropis`).
- **Determinism**: Zero `Math.random()` inside `src/world/` or `scripts/`. Seed procedural variation stably via `ctx.mulberry` or `ctx.hj(x, z)` from feature/OSM IDs.

---

## 2. Reference-Driven Research & Epistemic Rigor

For any landmark, mall, superblock, hotel, campus, or distinct Jakarta corridor, research before modeling:

- Cross-check OSM footprints, `building:part` relations, levels, roads, parks, entrances, and access tags. Never treat one polygon as a single simple extrusion.
- Gather multi-angle visual evidence when tools allow: top-down/aerial, oblique aerial, street entrance, main facade, rooftop/terrace, and inner courtyard. Translate images into concrete spatial observations (massing, setbacks, floor bands, void proportions, materials, shadow overhangs).
- Classify non-obvious decisions explicitly as `VERIFIED` (OSM/official/visual proof), `INFERRED` (derived across evidence), `PROPOSED` (design fill), or `UNKNOWN`. Never upgrade `INFERRED`/`PROPOSED` to `VERIFIED`, and never fabricate tenants, logos, or brand layouts as real.
- **Regional Jakarta Identity**: Extract corridor-specific architecture (Thamrin/SCBD curtain-wall towers, Menteng/Kebon Sirih colonial/civic heritage, Tomang/Grogol commercial malls, Jakarta ruko/minimarket forecourts, pos satpam, pos parkir, kanstin curbs). Never fall back to a generic "Southeast Asian city" preset.

---

## 3. Irreducible Architectural Judgment

Automated geometry tests prove **topological legality**, never **architectural truth**. A skybridge with valid endpoints can still violate the real building; a valid polygon courtyard can still look like a fake green box. Apply these design standards to every architectural edit:

- **Shared Spatial Frame & Complex Composition**: Register towers, podia, courtyards, terraces, bridges, facades, and landscapes of a complex to one shared spatial frame so elevation or footprint updates propagate coherently. Keep intentional structural joints, voids, and material boundaries distinct instead of blindly unioning meshes.
- **Multi-Level Malls, Atriums & Inner Parks**: Never collapse a mall or mixed-use complex into one extruded shell, one flat roof slab, or one green rectangle.
  - Build floor-by-floor slabs with distinct outer street facades and courtyard-facing inner retail elevations.
  - Treat atriums and inner parks as primary designed voids: **never cap an open-air courtyard** simply because the outer footprint is closed, and preserve visual sightlines from surrounding galleries down into the park.
  - Model both the occupiable top and visible underside thickness/structure of elevated podium decks and terraces.
- **Terraced Galleries**: Use floor-aware curved or stepped profiles (splines, sampled contours, continuous slab fascia, soffits, glass balustrades, recessed shopfronts, structural columns), never stacked shifted boxes.
- **Skybridges & Pedestrian Bridges**: Must span two genuine host floors/wings with portal openings, landing geometry, structural deck depth, guardrails, and traversable approach circulation. Never invent decorative floating bridges or stretch a single box for curved spans.
- **Vertical Circulation**: Stairs, escalators, ramps, and elevator cores must visibly link real floor elevations with believable slope, landing clearances, and core integration rather than boxes pasted onto walls.
- **Fifth Facade (Rooftops)**: JakSim's elevated/ortho camera makes rooftops primary architecture. Match roof typology: group and screen mechanical HVAC/cooling yards with maintenance access; build recreational decks with real pool basins/coping/waterlines, layered planter roof gardens, and structurally coherent pergolas (never cyan boxes or green slabs).
- **Parcel, Entrance Sequence & Landscape Architecture**: Model complete ground-to-building transitions (`street -> sidewalk -> curb cut -> driveway -> gate/security -> forecourt -> drop-off -> canopy -> entrance portal`) with steps, ramps, and drainage. Design inner parks and grounds with curvilinear paths, paving transitions, planter walls, seating, water basins, and layered tropical Jakarta botany (canopy trees, palms, ornamentals, shrubs, groundcover, root/crown clearance; ban lollipop spheres or single-template scaling).
- **Coherent Assembly & Tectonic Load Paths**: Derive every component from its host surface and structural logic (windows with reveals/jambs/sills/mullions; canopies with columns, brackets, or point-to-point `tubeBetween` tie-rods; signage mounted to real fascia or grounded pylons). Preserve crisp hard joints where construction calls for them; apply bevels/chamfers selectively, never everywhere.
- **Material & Geometric Fidelity (Diorama Realism)**: Target believable diorama coherence rather than noisy photorealism. Differentiate physical surface response (concrete, plaster, stone, metal, ceramic tile, glass, asphalt, water, wet PBR) via `material-roles.js` and existing shaders; never fake missing silhouette, recess depth, or structural connections with flat stickers or shader tricks.
- **Anti-Primitive Standard**: Primitives (`BoxGeometry`, `CylinderGeometry`) are construction building blocks, not final silhouettes when the real architecture demands recessed openings, curved contours, stepped crowns, profiles, or layered tectonic assemblies.
- **Parametric Variation & Asset Tiers**: Vary buildings structurally (massing, floor rhythm, bay proportions, setbacks, roof form), never by randomizing paint colors or jittering offsets. Scale geometric cost to tier (Hero bespoke, Featured regional modules, Standard parametric, Background compiled/baked, Micro-detail instanced/shader).

---

## 4. Performance, Lifecycle & Rendering Discipline

Optimize representation without erasing architectural identity:

- Separate static build work, simulation ticks, and render work. Never rebuild static geometry, allocate `THREE.Vector3/Matrix4/Color`, set `.needsUpdate = true`, or traverse the entire scene inside hot per-frame loops.
- Batch static geometry (`LMK`, merged cell buffers, `InstancedMesh`, shared `patch()` keys via uniforms). Do **not** merge geometry that requires independent picking, animation, visibility, or disposal semantics without accounting for the trade-off.
- Own every dynamic geometry, material, private texture, render target, worker, and DOM listener inside `ctx.resources.createScope(name)` (`src/core/resource-registry.js`). Mark global textures with `markShared(tex)` so child scopes never dispose them.
- Measure performance before and after under identical camera, zoom, time-of-day, weather, and viewport via `?prof&bench=auto` and `?prof&bench=soak_all` (`src/core/bench-harness.js`). Never claim speedups without measured numbers.

---

## 5. Closed-Loop 3-Layer Refine & Verification Protocol

No visual or spatial edit is complete merely because code compiles. Run the full refine loop:

1. **Layer 1: Exact Pre-Merge Math Gate (`< 1s`)**: Run `npm run check`. For complex/bespoke assemblies, audit geometry before `LMK.flush()` via `createGeoAuditSession` / `runGeoAudit` (`?geoAudit=1` + `window.__runGeoAudit(bounds)`) and `validateComplexContract` to catch floating parts, disconnected bridge ends, coplanar z-fighting, `< 0.45 m` glass recess, illegal overlaps, inverted winding, and sterile-zone intrusions with exact `[x, y, z]` coordinates.
2. **Layer 2: X-Ray GPU Inspection Modes (`window.__setArchDebugMode(mode, opts)` or `?archDebug=...`)**:
   - `clay` (hotkey `g`) and `wire` (hotkey `w`): pure form, proportion, and topology (`{ hideTrees: true }` to remove foliage camouflage).
   - `xray`: additive overdraw heatmap where overlapping solids glow bright orange/white.
   - `normals`: exposes back-faces/open soffits in hot magenta and highlights a `0.02..0.24 m` cyan ground-contact band to expose floating plinths/columns.
   - `section` (`{ axis: 'y'|'x'|'z', pos }`): clips floors/walls to inspect atrium voids, inner slabs, bridge portals, and vertical circulation.
   - `audit`: renders color-coded 3D defect wire-boxes (red floating, magenta z-fight, yellow overlap, cyan bridge end) over the scene.
   - `mat` and `lit` (day, rain/wet, night + bloom): material transitions and lighting check.
3. **Layer 3: Surgical Multi-Angle Sweep (`window.__inspectTarget(cx, cz, radius, view, opts)`)**: Always inspect `plan`, `obliqueNE`/`obliqueSW`, all 4 low perspective grazing views (`grazingN/E/S/W` to expose vertical gaps), `courtyardUp` (for malls/atriums), and temporal z-fight flicker (`.dev/jaksim-flicker-harness.js`) when shimmer is suspected. Fix primary massing errors before adding micro-detail.

### Three Mandatory Strip-Down Litmus Tests & Stopping Criterion

1. **Strip Material & Signage**: Remove textures, lighting, and signage; massing, depth, voids, bridges, and junctions must still read convincingly.
2. **Strip Brand Colors**: Remove brand palettes; building typology must still be recognizable.
3. **Interrogate Any Element**: Pick any single part in isolation; its purpose, host, physical mount, and relation to neighbors must be unmistakable.

**Stopping Criterion:** Do not stop when a building looks busier. Stop when every component looks designed to belong to the same building.

### Honest Status Reporting

Separate verified facts from assumptions and always report exact verification status:
- `Written, not rendered` / `Compiled, not visually inspected` / `Rendered, not compared with references` / `Visually inspected from listed views` / `Benchmarked under stated conditions` / `Verified against stated sources`.
- Never claim visual verification without inspecting rendered views, never claim perf gains without benchmarks, and never hide failed checks or remaining limitations.

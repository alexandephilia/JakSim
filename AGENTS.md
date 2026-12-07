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
- **Core, Rendering & Simulation**: `src/data/osm-loader.js`, `src/world/{ground.js, terrain-engine.js, roads.js, road-corridor-intel.js, streetscape/}`, `src/sim/{traffic.js, trains-peds-life.js, transjakarta-npc-events.js, station-commuter-sim.js, rail-crossings.js}`, `src/core/{math.js, resource-registry.js, bench-harness.js}`, `src/loop/{frame-loop.js, shadows-wind-aq.js}`, `src/post/pipeline.js`, `src/world-b/`.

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

### Evidence Before Roadside Placement

- Before reconstructing a specific road or junction, check relevant OSM ways, nodes, relations, and mapped roadside features. Seek imagery that answers the placement question: aerial views for junction outlines and median openings; street-level views for planting strips, driveways, barriers, and stop access.
- For each location-specific decision, record the OSM ID, side relative to the original OSM way direction (or median), source link or reference, capture date if known, and what the evidence actually shows. Report unavailable, obscured, or conflicting evidence. A missing tag is `UNKNOWN`, not proof of absence.
- A stable seed may vary tree form within an established planting strip; it cannot establish that a tree, shelter, barrier, or crossing exists at a specific coordinate. Mark evidence-backed extrapolation `INFERRED` and undocumented design fill `PROPOSED`. Reserve `VERIFIED` for what the source supports, not every detail generated from it.
- A collision-only fix that makes no new claim about real-world placement needs geometry tests and rendered inspection, not new imagery. A clean render proves clearance, not geographic accuracy.

### Land Use, Building Use & Amenity Placement

- Before changing zoning, parcel dressing, or amenity placement, distinguish three things: the surrounding land use, the building's use (including ground-floor tenants), and the space that hosts each object. An apartment tower with a mapped pharmacy is still an apartment tower; the pharmacy sign belongs to the storefront, not the whole block.
- Check the loaded OSM extract and its source-specific tag mapping first. Compact `lu.t` codes differ between legacy and expansion data; never apply one legend citywide without checking it. Use `ZONEAT`, building shape, and regional grammars as inference, not proof of a building's use or tenant. Apply the evidence labels above to parcel decisions too.
- Reuse the existing parcel compiler, `solveParcelFrame`, and occupancy ledger. Choose supporting elements by host and function: a lobby approach belongs to its complex, a shop apron serves its frontage, and a public stop serves the street, not every adjacent building. Preserve pedestrian and driveway access; leave space open when no supported element fits.
- A mapped road name establishes the text, not the existence or position of a physical sign. A district brand pool is not evidence of a tenant. For a representative parcel in the change, report the host, source, and evidence status of its key elements so another agent can check the decision.

---

## 3. Irreducible Architectural Judgment

Automated geometry tests prove **topological legality**, never **architectural truth**. A skybridge with valid endpoints can still violate the real building; a valid polygon courtyard can still look like a fake green box. Apply these design standards to every architectural edit:

- **Shared Spatial Frame & Complex Composition**: Register towers, podia, courtyards, terraces, bridges, facades, and landscapes of a complex to one shared spatial frame so elevation or footprint updates propagate coherently. Keep intentional structural joints, voids, and material boundaries distinct instead of blindly unioning meshes.
- **Multi-Level Courtyards, Atriums & Podia**: This standard follows the architecture, not the building label. Apply it to apartments, malls, campuses, or other complexes where references show these spaces. Do not add retail, bridges, or public access merely because a courtyard exists.
  - Build floor-by-floor slabs with distinct street-facing and courtyard-facing elevations. Give each gallery its actual frontage and use: shop entrances for retail, dwelling access for a residential gallery. Distinguish a ground courtyard, a landscaped podium deck, and a roof garden by what lies beneath and how people reach it.
  - Treat atriums and inner parks as primary designed voids: **never cap an open-air courtyard** simply because the outer footprint is closed, and preserve visual sightlines from surrounding galleries down into the park.
  - Model both the occupiable top and visible underside thickness/structure of elevated podium decks and terraces.
- **Terraced Galleries**: Use floor-aware curved or stepped profiles (splines, sampled contours, continuous slab fascia, soffits, glass balustrades, recessed shopfronts, structural columns), never stacked shifted boxes.
- **Skybridges & Pedestrian Bridges**: Must span two genuine host floors/wings with portal openings, landing geometry, structural deck depth, guardrails, and traversable approach circulation. Never invent decorative floating bridges or stretch a single box for curved spans.
- **Vertical Circulation**: Stairs, escalators, ramps, and elevator cores must visibly link real floor elevations with believable slope, landing clearances, and core integration rather than boxes pasted onto walls.
- **Fifth Facade (Rooftops)**: JakSim's elevated/ortho camera makes rooftops primary architecture. Match roof typology: group and screen mechanical HVAC/cooling yards with maintenance access; build recreational decks with real pool basins/coping/waterlines, layered planter roof gardens, and structurally coherent pergolas (never cyan boxes or green slabs).
- **Parcel, Entrance Sequence & Landscape Architecture**: Model the ground-to-building transitions that match the site typology (for example, `street -> sidewalk -> curb cut -> driveway -> gate/security -> forecourt -> drop-off -> canopy -> entrance portal` on compounds, or compact threshold/apron transitions on tight urban lots) with steps, ramps, and drainage. Design inner parks and grounds with curvilinear paths, paving transitions, planter walls, seating, water basins, and layered tropical Jakarta botany (canopy trees, palms, ornamentals, shrubs, groundcover, root/crown clearance; ban lollipop spheres or single-template scaling).
- **Coherent Assembly & Tectonic Load Paths**: Derive every component from its host surface and structural logic (windows with reveals/jambs/sills/mullions; canopies with columns, brackets, or point-to-point `tubeBetween` tie-rods; signage mounted to real fascia or grounded pylons). Preserve crisp hard joints where construction calls for them; apply bevels/chamfers selectively, never everywhere.
- **Material & Geometric Fidelity (Diorama Realism)**: Target believable diorama coherence rather than noisy photorealism. Differentiate physical surface response (concrete, plaster, stone, metal, ceramic tile, glass, asphalt, water, wet PBR) via `material-roles.js` and existing shaders; never fake missing silhouette, recess depth, or structural connections with flat stickers or shader tricks.
- **Anti-Primitive Standard**: Primitives (`BoxGeometry`, `CylinderGeometry`) are construction building blocks, not final silhouettes when the real architecture demands recessed openings, curved contours, stepped crowns, profiles, or layered tectonic assemblies.
- **Parametric Variation & Asset Tiers**: Vary buildings structurally (massing, floor rhythm, bay proportions, setbacks, roof form), never by randomizing paint colors or jittering offsets. Scale geometric cost to tier (Hero bespoke, Featured regional modules, Standard parametric, Background compiled/baked, Micro-detail instanced/shader).

### Host-Driven Architectural Shape Grammar

- Derive geometry in the existing builders: footprint and typology determine massing; massing sets floor and roof levels; each facade bay defines its openings; each opening locates its frame, glazing, and sill. Use a host-local anchor, orientation, fit limits, and intended contact for attachments instead of independently positioning meshes in world space. For a changed parametric assembly, vary a relevant host dimension: narrowing a storefront must refit its fascia and glazing or omit an element that no longer fits, not leave it behind.
- Choose junction geometry and normals from the construction. A column meeting a beam needs end contact, not a smooth blend. A continuous curved canopy needs matching tangents at a smooth join; use curvature continuity only where the profile calls for it. Keep normals split at hard creases and smooth along continuous surfaces. Use a swept profile or small bevel when its silhouette or highlight reads at the intended zoom, not to raise the polygon count.
- Keep texture scale and orientation consistent across a continuous material, and break them at actual seams. Place damp staining where runoff collects and wear where people or water reach the surface. Normal maps and roughness can describe surface finish, but cannot supply a missing reveal, support, or slab edge.

---

## 4. Living City, Traffic & NPC Simulation Contracts

Keep urban life causally grounded across both running and manually locked clock states:

- **Clock Freeze vs. Simulation Tick (`ENV.hour` vs. `dt`)**: Pausing `live` / `PLAY` at a fixed hour (for example `17:45` weekday rush, `12:15` Friday Istiqlal, or `07:30` Sunday CFD) locks the macro environmental condition (`ENV.hour`, `CITY_SCHED.dayMode`, weather), never the city's motion. Vehicles, trains, and pedestrians must keep driving, queuing, walking, boarding, and reacting continuously under that condition unless explicit debug/bench freeze is active.
- **Scrub-Safe & Stateless Reconvergence**: Dragging the time slider, switching `dayMode`, or changing weather instantaneously must never break state machines, duplicate entities, strand non-bus vehicles inside active CFD closures, or leak occupancy locks (`SEATS.occ`, crosswalk `activePeds`, station/halte queues). Active populations must reconverge smoothly to the new schedule target.
- **Valid Portals & Zero Scale-Shrinking**: `CITY_SCHED` intensities govern spawn/despawn rates and active population caps, never actor geometry scale. Never shrink humans, umbrellas, or vehicles (`roleScale` / `scaleMul` hacks) when an event winds down. Spawn and despawn actors only at valid portals: building entrances/lobbies, halte/station turnstiles and open transit doors, alley mouths, parking gates, or map slab boundaries.
- **Walkability, Road Rules & Transit Causality**: Route pedestrians strictly on connected sidewalks, plazas, JPO stairs/decks, and crosswalks (`PED_TILES` spatial grid, zero full-array scan), obeying signal phases, vehicle yield, grade separation, and building/road clearances. Never walk on active carriageways outside crosswalks or active CFD corridors. Drive Indonesian left-hand traffic (`LHT`) on `EDGE_TILES` with signal queues, `jamK` rush-hour congestion, rain slowdown, and CFD evacuation. Bind transit choreography (`BUS_DWELLS`, `TRAINS`, `WORLD_ANCHORS.halteEvents`) to physical state: doors open at a valid platform before alighting passengers step out, waiting commuters board only after alighting clears, and gate taps occur at actual turnstile anchors.
- **Localized Weather & Simulation Verification**: Couple umbrellas, shelter-seeking, ojol rain gear, tire spray, and night street-food activity to local conditions (`rainAtSafe(x, z)`, `CITY_SCHED`, real canopy footprints); pedestrians caught mid-crosswalk when rain starts must finish crossing to a sidewalk before seeking cover. Verify simulation edits under live playback, locked manual hours, and rapid time/dayMode scrubbing using `window.__tollTrafficAudit()`, `window.__npcAudit()`, and `window.__railAudit()`.

---

## 5. Performance, Lifecycle & Rendering Discipline

Optimize representation without erasing architectural identity:

- Separate static build work, simulation ticks, and render work. Never rebuild static geometry, allocate `THREE.Vector3/Matrix4/Color`, set `.needsUpdate = true`, or traverse the entire scene inside hot per-frame loops.
- Batch static geometry (`LMK`, merged cell buffers, `InstancedMesh`, shared `patch()` keys via uniforms). Do **not** merge geometry that requires independent picking, animation, visibility, or disposal semantics without accounting for the trade-off.
- Own every dynamic geometry, material, private texture, render target, worker, and DOM listener inside `ctx.resources.createScope(name)` (`src/core/resource-registry.js`). Mark global textures with `markShared(tex)` so child scopes never dispose them.
- Measure performance before and after under identical camera, zoom, time-of-day, weather, and viewport via `?prof&bench=auto` and `?prof&bench=soak_all` (`src/core/bench-harness.js`). Never claim speedups without measured numbers.

---

## 6. Closed-Loop 3-Layer Refine & Verification Protocol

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

**Contact inspection:** For a suspect attachment, compare its endpoints or contact faces against its host in the same coordinate frame. Inspect the joint in section or from a grazing angle, then compare clay and lit views at the same camera and zoom. If there is a real gap, fix the anchor; if the faces meet but appear detached only when lit, inspect normals, shadow bias, and ambient occlusion. Do not bury a correctly mounted part or darken a real gap to hide it.

### Three Mandatory Strip-Down Litmus Tests & Stopping Criterion

1. **Strip Material & Signage**: Remove textures, lighting, and signage; massing, depth, voids, bridges, and junctions must still read convincingly.
   - For a multi-level courtyard, trace a continuous route in plan and section from an entrance to an upper gallery, across any documented bridge, and onto its receiving floor. Check the view back into the court. If that route or the open void only makes sense with labels, the reconstruction is incomplete.
2. **Strip Brand Colors**: Remove brand palettes; building typology must still be recognizable.
3. **Interrogate Any Element**: Pick any single part in isolation; its purpose, host, physical mount, and relation to neighbors must be unmistakable.

**Stopping Criterion:** Do not stop when a building looks busier. Stop when every component looks designed to belong to the same building.

### Honest Status Reporting

Separate verified facts from assumptions and always report exact verification status:
- `Written, not rendered` / `Compiled, not visually inspected` / `Rendered, not compared with references` / `Visually inspected from listed views` / `Benchmarked under stated conditions` / `Verified against stated sources`.
- Never claim visual verification without inspecting rendered views, never claim perf gains without benchmarks, and never hide failed checks or remaining limitations.

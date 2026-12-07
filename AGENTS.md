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
- **Who owns this building?** Run `node scripts/who-owns.mjs <osm-id | name words>` before editing. Start with `registers` (direct builder call) or `parent` (part of a larger site); `site refs` are leads, not proof of ownership. `--module <file>` lists references; `--gaps` explains conflicts checked by `tests/ownership-index.test.mjs` and reports missing extract IDs. An untraced record needs investigation, not another shell.

### Hard JakSim Engineering Contracts

- **Coordinate System**: `1 Three.js unit = 1 meter`. Projection in `src/data/osm-loader.js`: `toXZ(lon, lat) = [(lon - LON0) * KX, -(lat - LAT0) * KZ]` (`+X = East`, `+Y = Up`, `+Z = South`). Always orient facade/parcel geometry via right-handed `createEdgeFrame` / `fromParcelEdge` / `fromLandmarkFrame` (never mix handedness or raw lat/lon).
- **OSM Immutability & Scope**: Never alter raw OSM source data to force visual beauty. Anchor bespoke refinements to OSM IDs / named anchors and scope changes strictly to the requested corridor or zone while preserving terrain, road, sidewalk, setback, and sightline continuity to neighbors.
- **Verified Tectonic Constants**: Embed grounded plinths/columns to `PLINTH_EMBED_Y = -0.15 m`; recess glazing `>= 0.45 m` behind spandrels/pilasters to clear `w1PO` depth-bias; enforce `dominantWallAngle` + `safeRoofBox(margin >= 1.8 m)` (ban PCA `obbOf()` rooftops); close parapets (`emitCappedHollowParapetToGB`) and hip soffits (`emitClosedHipRoofToGB`); fit brand atlas panels via `fitBrandSign` (`2.0:1` is the atlas cell, not a bespoke logo's proportions) and `computeBrandNightGain` anti-blowout; register bespoke aprons via `registerParcelExclusion` (`ctx.CUSTOM_STERILE_RECTS`); route Stage-1 trees to `ctx.state.EXTRA_TREES` (never stale `TREEDATA`).
- **Zero Tree-into-Building Trunk & Canopy Penetration**: Enforce `src/world/vegetation/tree-clearance.js` across both Stage-0 (`TREEDATA` / yard / open-land) and Stage-1 (`ctx.flushStage1Trees`) pipelines plus `inBld` on ground shrubs (`window.__EXTRA_SHRUBS`). Ground trees (`yBase <= 1.0 m`) must satisfy `signedDistToBuilding >= MIN_TRUNK_WALL_CLEARANCE_M (1.30 m)` and `effectiveCrownRadius(sp, scGpu) + WALL_CLEARANCE_M (0.42 m) <= signedDistToBuilding` (treating multipolygon courtyard holes as exterior space bounded by inner courtyard walls) so zero branches or leaves ever clip into walls, parapets, or roofs. Ban wide park/jungle species (`beringin`, `trembesi`, `trembesi_agung`, `flamboyan`) on narrow `< 5 m` commercial sidewalks or ruko setbacks; use compact regional Jakarta street-corridor species (`ketapang_tier`, `glodokan`, `palem`, `tabebuya`, `tabebuya_yel`, `semak_tropis`).
- **Determinism**: Zero `Math.random()` inside `src/world/` or `scripts/`. Seed procedural variation stably via `ctx.mulberry` or `ctx.hj(x, z)` from feature/OSM IDs.
- **Instruction Hygiene**: Never add new mechanical rules to `AGENTS.md` as prose; enforce them first with mutation-proof tests (`tests/*.test.mjs`) or `scripts/audit-invariants.mjs` checks, then prune redundant prose. Retain only unique domain knowledge, irreducible architectural judgment, research/evidence rules, and failure modes not covered by tests. For full instruction audits or empirical ablations, load `.agents/skills/jaksim-instruction-ablation/SKILL.md`.

---

## 2. Reference-Driven Research & Epistemic Rigor

### Reconstruction Workflow: Six Gates

Use this sequence for landmark, site, and district reconstruction, whether bespoke or procedural. For a procedural family, show the rule on a representative site rather than requesting approval for each generated building. **At Gates 1 and 2, present the output and wait for explicit human approval before starting the next gate.** A passing audit is not approval.

| Gate | Work to review | Output |
| --- | --- | --- |
| 1. Research & Evidence | Bound the site or corridor. Gather footprint, site plan, imagery and architectural sources. Key each annotated view or plan to a reference manifest; distinguish what it shows from what remains unknown. | Research dossier + evidence board for human approval. |
| 2. Site & Massing Reconstruction | Place building volumes on the site plan at terrain level. Resolve podiums, towers, setbacks, roof volumes, courtyard voids and access relative to neighbors before facades. | Low-detail 3D massing preview in plan and oblique views for human approval. |
| 3. Architectural Grammar | Reconstruct structural bays, floor rhythm, openings, facade depth, material boundaries and roof articulation. Read the geometry without textures or signage. | Architectural geometry preview. |
| 4. Site Architecture & Environment | Trace approaches from the public street through the site. Reconstruct driveways, parking, plazas, drainage, planting, fountains, furniture and supporting elements where the site calls for them. | Complete site reconstruction, including its street edges. |
| 5. Materials & Micro-detail | Add physically based materials (PBR), glazing, facade joints, trims, signage, lighting and surface transitions to the approved forms, not in place of missing geometry. | Detailed landmark or site. |
| 6. Visual Verification | Compare renders against references from matching angles. Use Sections 5 and 6 for geometric audit, collision checks, material review, level of detail (LOD) and measured performance. | Rendered and inspected landmark or site; report what was verified and any discrepancies. |

### Which Source Answers Which Question?

| Source | What to read from it |
| --- | --- |
| OpenStreetMap (OSM) | Footprints, `building:part` relations, levels, entrances, access, roads, parks and surrounding parcels where mapped. One outline does not establish a single extrusion. |
| Aerial imagery and site plans | Roof outlines, courtyards, parcel layout, circulation, planting and open ground. Check whether a plan shows an intended or built condition. |
| Oblique aerial imagery | Heights relative to neighbors, stepped masses, setbacks and the podium-to-tower relationship that a roof plan can hide. |
| Street-level imagery | Facade bays, columns, window recesses, doors, canopy supports and where the sidewalk meets the entrance. |
| Architect's project documents | Design intent, program, plans and sections; a concept rendering is not proof of what was built. |
| Developer or management records | Facilities, service components, additions and dates of renovations. |
| Architectural photography | Materials, joints, facade patterns and ornament visible from the photographed side; do not mirror an unseen elevation by default. |

In the manifest, tie observations to a source link or reference, viewpoint, date if known, and evidence status. If a drawing and a later photograph disagree, identify the target period and record the conflict rather than combining both versions.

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

### Contextual Urban Environment Modeling: District to Door

When the brief says "detail the area", model the place, not just the buildings inside a radius. Name the bounds (block, corridor endpoints or parcel edges). **District character guides the choice of forms; it does not place individual objects.** Read the block through its terrain, drainage, open space and pattern of streets and lots. Read the street from frontage to frontage, including both sidewalks and the carriageway. At the parcel edge, show how a person or vehicle actually gets from that street to an entrance. Keep the block pattern and accesses legible at district zoom; reserve small attachments for closer views.

For a ruko or minimarket, follow three uses: a customer walks from the sidewalk across the paved apron to the door; a rider parks without blocking that path; a delivery reaches the service entrance **if there is one**. This tells you where to look for a curb cut, drain cover, bollard or loading space. A pylon sign serves the approach, an awning shelters the threshold, an AC condenser mounts to a service wall, and crates belong where goods are handled. These are questions for the evidence board, not a kit to stamp onto every Indomaret or Alfamart. A clear path or an intentionally empty yard can be the correct result.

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
- **Anti-Primitive Standard**: Judge the finished shape, not the mesh constructor. A straight rectangular curb can be correct. A textured plane cannot make a recessed window: the opening needs side returns, a sill, and glazing behind the wall face. A curved canopy needs its actual plan curve, edge depth, underside and attachments, not a row of beveled boxes. Model profiles and secondary forms where they change the outline, depth or shadow at the intended zoom. This applies to procedural kits, custom landmarks and site furniture alike.
- **Parametric Variation & Asset Tiers**: Vary buildings structurally (massing, floor rhythm, bay proportions, setbacks, roof form), never by randomizing paint colors or jittering offsets. Scale geometric cost to tier (Hero bespoke, Featured regional modules, Standard parametric, Background compiled/baked, Micro-detail instanced/shader).

### Host-Driven Architectural Shape Grammar

- Derive geometry in the existing builders: footprint and typology determine massing; massing sets floor and roof levels; each facade bay defines its openings; each opening locates its frame, glazing, and sill. Use a host-local anchor, orientation, fit limits, and intended contact for attachments instead of independently positioning meshes in world space. For a changed parametric assembly, vary a relevant host dimension: narrowing a storefront must refit its fascia and glazing or omit an element that no longer fits, not leave it behind.
- Choose junction geometry and normals from the construction. A column meeting a beam needs end contact, not a smooth blend. A continuous curved canopy needs matching tangents at a smooth join; use curvature continuity only where the profile calls for it. Keep normals split at hard creases and smooth along continuous surfaces. Use a swept profile or small bevel when its silhouette or highlight reads at the intended zoom, not to raise the polygon count.
- **Diagnose a prototype-looking building before adding texture.** First compare the massing in silhouette: an offset extension or partial renovation can matter more than another row of windows. Preserve documented asymmetry; do not add random damage to a deliberately clean building. Then read the facade in layers: primary mass, floor and bay divisions, shopfront and sign band, weather protection, service face and roof plant, as applicable. An added awning, mismatched rolling shutter or exposed cable should follow a specific bay and attachment, not float as generic noise. If the facade reads but the shop still feels like a mockup, inspect its connection to the parcel before adding more trim.
- **Material response follows exposure and use.** Keep texture scale and direction continuous until a real seam. Vary roughness and fine normals by finish; read sun bleaching on exposed paint, rain streaks below drip edges, humid staining on shaded damp surfaces, wear along traveled paths and wetness where water collects. Compare the sheltered and exposed sides of one assembly in dry and wet views. A uniform grime overlay explains neither, and no material map supplies missing depth.

### Facade Attachments & 3D Lettermarks

- **Mount to the built face, not the footprint.** Locate each custom canopy, bracket, trim or sign on its actual bay and floor, using the local baseline, tangent and outward normal at mounting height. Check the full part against corners, openings, slab edges and projecting fins, not just its center. A bracket may enter the wall; the visible face must not disappear into it. A stand-off gap is intentional only when a rail, pin or bracket spans it and meets the host.
- **Model the mark, not just its backing.** At architectural viewing distance a custom raised logo, emblem or lettermark needs its reference outline, proportions, letter spacing, open counters (the holes in letters such as O and P), front faces and side returns. Reuse `text-3d.js` for channel letters; use a shaped solid for a distinctive emblem instead of spelling the brand in a generic font. A textured box, alpha-cutout plane or glow on a fascia is not a 3D mark. A documented painted graphic or printed panel is a different construction; do not pass it off as raised lettering. A distant LOD may simplify the approved close-up form.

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
4. **Mandatory Post-Test Screenshot Cleanup**: Immediately delete all temporary verification/test screenshots and capture directories (`.dev/*` capture subfolders, `tmp/`, `scratch/`, `.playwright-mcp/`, `playwright-report/`, `test-results/`, and any repo-root `*.png`/`*.jpg`/`*.webp` files) once visual testing finishes. Keep only curated repository assets (`docs/screenshots/`, `public/`). Enforced mechanically by `npm run audit:perf` (`[CLEAN-TEST-SCREENSHOTS]`).

**Attachment and signage inspection (Gate 6):** For a changed assembly, compare its contact faces with the intended host in the same frame. From the intended approach, keep the whole facade visible: does a fin hide a stroke, does the mark read backwards, or does it cross into the next bay? Then inspect in section or at a grazing angle for contact, side depth and unsupported gaps. Compare clay (without texture or glow) and lit views at the same zoom. A valid `hostId` and `supportType` or contact with *some* connected mesh does not prove placement on the right face. Fix the anchor or mounting geometry; do not hide a gap or a buried mark with deeper embedding, `renderOrder` or depth bias. If geometry meets correctly but looks detached only when lit, inspect normals, shadow bias and ambient occlusion.

### Three Mandatory Strip-Down Litmus Tests & Stopping Criterion

1. **Strip Material & Signage**: Remove textures, lighting, and signage; massing, depth, voids, bridges, and junctions must still read convincingly.
   - For a multi-level courtyard, trace a continuous route in plan and section from an entrance to an upper gallery, across any documented bridge, and onto its receiving floor. Check the view back into the court. If that route or the open void only makes sense with labels, the reconstruction is incomplete.
2. **Strip Brand Colors**: Remove brand palettes; building typology must still be recognizable.
3. **Interrogate Any Element**: Pick any single part in isolation; its purpose, host, physical mount, and relation to neighbors must be unmistakable.

**Stopping Criterion:** Do not stop when a building or block looks busier. At street zoom, trace the approach to a real entrance and explain what supports each nearby detail. At district zoom, the street, parcel edges, open space and building masses should still describe the place after the small props disappear.

### Honest Status Reporting

Separate verified facts from assumptions and always report exact verification status:
- `Written, not rendered` / `Compiled, not visually inspected` / `Rendered, not compared with references` / `Visually inspected from listed views` / `Benchmarked under stated conditions` / `Verified against stated sources`.
- Never claim visual verification without inspecting rendered views, never claim perf gains without benchmarks, and never hide failed checks or remaining limitations.

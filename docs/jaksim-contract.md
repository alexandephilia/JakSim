# JakSim Contract: Sandbox World & Cinematic Miniature

**Real-time cinematic miniature urban simulation with multi-agent behaviour, physics-driven animation and persistent environmental destruction.** Aim for the photographic detail of a physical scale model shot through a macro lens while the underlying world stays a live, authoritative simulation sandbox. People move with brisk, varied timing. A quiet block should still make sense if nothing explodes.

This is the experience and engine acceptance contract. The geography, admission and reconstruction rules live in [world reconstruction](world-reconstruction.md), the simulation substrate in [simulation architecture](simulation-architecture.md), reactivity in [world reactivity](world-reactivity-architecture.md), and runtime callbacks in [disaster contracts](disaster-contract.md).

## Vocabulary and world model

- **Sandbox World** is the only world model: one live, authoritative, destructible Jakarta with stable entity identity, provenanced geography and continuing off-camera life.
- **Cinematic Miniature** is the presentation language only: optional camera optics, depth of field, materials, lighting and motion cadence. It never excuses fabricated geography, random props or decorative simulation.
- A static display model is not an accepted world representation. Retire that term and mental model from contracts, public copy and new code.
- **Priority 0 is geography admission.** No simulation feature may treat raw OpenStreetMap as the finished city. World reconstruction, curation and validation gate the runtime atlas. Keep the current live atlas authoritative until a candidate passes the gates and route parity.

The requirements below are targets. A passing unit test establishes only the behaviour it exercises. Record runtime evidence, unresolved defects and the device used in the project handoff. Never describe an unimplemented target as verified runtime behaviour.

## One street, one clock

The world owns identity, time, location, support, occupancy, intent, injury and damage. Citizen AI chooses an activity and route. Traffic AI chooses a lane, trajectory and safe speed. The physics solver resolves contact and constraints and writes contacts and damage back to world state. The environment supplies terrain, wind, rain, fire and visibility. Animation translates motion and injuries into poses. Three.js, GLSL and post-processing draw those poses, materials, lights, shadows and effects.

Use `world-context.js`, the existing ledgers, `trip-transactions.js`, `hazard-field.js` and `sim.worldDamage`. Transfer control of a body once: a driver, a collision solver and a render callback must never integrate the same pose independently. A contact needs an owner, source, clock tick, world position, surface or deck, normal, relative velocity, material and impulse. Downstream effects read that contact. Preserve stable IDs through promotion, sleep, wake, streaming and repeat events. Keep simulation in metres and seconds; the illusion of size comes from the camera and motion.

**Time contract (hard rule):**

- Physics and agent decisions run on a fixed timestep (60 Hz target), decoupled from render frame rate.
- Render frames interpolate between simulation states. No render callback may mutate authoritative simulation state.
- Accelerated cinematic playback advances extra fixed simulation ticks through a coordinated time scale. Never multiply every animation speed independently: that causes sliding feet, wrong wheel rotation and inconsistent vehicle speed.
- Derive walking phase and wheel rotation from committed distance and advanced simulation time.
- Pause freezes all world timers, including weather, waiting deadlines, activity durations and incident recovery.
- Simulation results must remain broadly consistent across rendering frame rates.

## Architecture boundaries

Three.js is the rendering engine, not the whole simulation engine. Map the requirements onto the existing JakSim substrate before adding anything new. Do not create a second engine or replace working modules just because an external specification suggests a different stack.

| Technology or existing subsystem | Responsibility |
|---|---|
| Three.js r180, WebGL2, GLSL, post pipeline | Geometry, instancing, lighting, camera, post-processing and presentation |
| Rapier3D WASM (lazy-loaded) | Rigid bodies, contacts, joints, constraints and debris physics |
| Existing navigation surfaces and lane graph | Walking, vehicle lanes, junction connectors, portals and avoidance |
| Existing `src/sim/` world state, registries and ledgers | Authoritative clock, entities, occupancy, trips, vehicles, damage and events |
| Web Workers | Heavy or reusable computation off the main thread |
| GPU instancing and vertex animation textures | Thousands of repeated objects and crowd animation within frame budget |
| WebGPU | Optional future acceleration; WebGL2 remains the baseline |

Hard boundaries: no runtime repair of broken geographic data inside Three.js, no second spatial index of buildings, no unrestricted per-frame iteration over every entity, no private subsystem copies of the city or clock. Inspect existing modules first and preserve existing functionality.

## Cinematic miniature visual language

The reference look is not constant-scale diagrammatic isometric. It uses elevated perspective views, selective focus, compressed distances and occasional wide compositions. Keep both perspective and orthographic camera modes. The miniature illusion comes from optics, lighting, material response and motion coherence, not from shrinking the simulated world.

| Term | Implementation expectation |
|---|---|
| Tilt-shift depth of field | Selective sharp focus region with gradual foreground and background blur |
| Circle of confusion (CoC) | Physically inspired defocus calculation, stable under camera movement |
| Lens compression | Distant perspective camera with narrower field of view for skyline and miniature density |
| Bokeh | Optical out-of-focus highlights that remain temporally stable |
| PBR materials | Believable metallic, roughness and light response with real relative scale |
| Contact shadows | Grounding shadows under wheels, feet and building bases |
| Ambient occlusion | Subtle darkening where surfaces meet |
| Atmospheric perspective | Reduced contrast and increased haze with distance |
| HDRI lighting | Environmental illumination and reflections |
| Filmic tone mapping | Natural highlights and cinematic contrast |
| Motion blur | Motion-dependent blur controlled independently from depth of field |
| Temporal coherence | Effects remain stable between consecutive frames; no bokeh popping |

Place a narrow, readable focus region around the subject. Defocus nearer and farther objects by depth, with stable silhouettes when panning. Keep distant air softer than foreground glass, concrete, corrugated roofs and painted metal. Keep sun direction, contact shadows and exposure continuous as geometry fractures. A moving facade keeps its original windows, signs, weathering and material. Reserve fresh fracture surfaces for newly exposed interiors.

Review from a street corner, an oblique district view and overhead. Disable bloom, tilt shift and grading for a second pass: architecture, surface detail, support and contact must still read. Restore selective focus for the motion review. Never use blur to hide sliding feet, floating rubble or missing shadows.

### Citywide rendering

Apply this workflow to terrain, architecture, landmarks, street furniture, vegetation and actors across districts. The goal is a tactile Jakarta miniature that holds up during motion at street, district and overview scales. Start with an existing representative scene and capture the baseline before changing it.

**Evidence and scope.** [BikeNYC credits](https://bikenyc.netlify.app/credits/) describe tiled geography, merged map sources, aerial roof colour, photographed materials, sky images and distinct distant scenery. These are references for asset production. They establish neither a frame rate nor an implementation for JakSim. Keep Jakarta-specific geometry and licensed sources. Record source, rights, date, physical dimensions, confidence and fallback for each input. Keep imagery-derived tint separate from measured height and curated parcel geometry.

1. **Photographic surfaces.** Reuse the ground atlas and its CC0 credits, wall and roof PBR maps and semantic material roles. Store albedo in sRGB, physical channels in linear space. Remove baked directional light from colour. Preserve metre scale, wrapped gutters, mip chains and stable filtering at grazing angles. Test compressed KTX2 variants against existing WebP on actual devices before replacing assets. Vary patina with runoff, shelter, traffic and contact.
2. **Geometry and baking.** Preserve eaves, recesses, bevels, access, supports and silhouette at close range. Bake unresolved trim and joints into normal, roughness and AO maps. Align roof courses to pitch. Inspect wet specular, glass and seams while slowly panning and reversing zoom with defocus disabled.
3. **Spatial cost.** Profile the actual visible batches. Split dispersed high-triangle layers at mount and share geometry. Check overhead and shadow draw costs too. For subsequent HLOD work, switch from individual lots to block proxies and then district silhouettes by projected pixel error with hysteresis. Verify identical anchors, transitions, state and destruction masks. A proxy must never resurrect a damaged building. Budget tile build, upload and eviction separately.
4. **Lighting and simulation.** Cache stable sky visibility and contact occlusion where measured beneficial. Invalidate affected cells after damage. Keep moving light, weather, hazard and shadow response coherent. Use simulation LOD independently from rendering. Retain owner IDs, activities, reservations, routes, collision and damage in authoritative state when detail streams out.
5. **Evidence before rollout.** Run the [benchmark protocol](perf/citywide-rendering.md). Record comparable frames, pass costs, memory and failures. Separate proposed techniques, implemented scope and measured results. Preserve existing release gates.

## Living pedestrians

Give each citizen a goal, route, companions, perceived threats and a reason for stopping. Use utility scoring for competing needs and explicit activity states for boarding, waiting, sheltering, fleeing, falling and recovery. A valid pause has a release condition: signal change, safe gap, service arrival, activity deadline or medical state. Observe actual displacement and accumulated turning across replans. A walker making no progress must try a different connected route, remember blocked exits and report when no safe exit exists. Preserve crossings, queues, clearance and occupancy.

Vary phase and cadence by person. Blend skeletal motion using speed, acceleration, direction, incline and carried load. Drive walking phase from committed distance; increase desired travel speed together with stride cadence. Keep planted feet anchored using terrain and stair samples. Use in-place locomotion for routed travel. If a clip supplies root motion, sweep and commit that displacement once. Let neighbours influence spacing and panic without erasing individual goals.

Use active joint targets for bracing and recovery and passive joints for loss of control. Resolve head, torso, hands, knees and feet against the same support as the pelvis, including decks, slopes and changed terrain. Preserve the final pose and injury after sleep. A second contact can move a body again. Make high-energy impacts deliberately exaggerated: wound location, directional spray, droplets, slide trails and pooling follow the impact and surface. Fire and ash follow heat exposure. Never emit blood from an uninjured idle pose.

| Character animation term | Meaning |
|---|---|
| Skeletal rigging | Bones and joints controlling the character |
| Animation blending / blend tree | Smooth transitions between clips driven by speed and state |
| Root motion | Movement derived from the animation clip, committed once |
| In-place locomotion | Animation controlled separately from entity translation |
| Inverse kinematics (IK) | Positioning feet and limbs against terrain and support |
| Foot locking | Preventing planted feet from sliding |
| Procedural animation | Runtime calculation or correction of movement |
| Animation phase randomization | Preventing crowds walking in sync |
| Active ragdoll / passive ragdoll | Physics body influenced by targets, then released to forces |
| Hit reaction / animation LOD | Contextual collision response and distance-based animation simplification |

| Citizen intelligence term | Meaning |
|---|---|
| Autonomous agent / utility AI | Individual goals scored against changing needs |
| Behaviour tree / finite state machine | Structured decision and activity transitions |
| NavMesh or navigation graph | Walkable routes and portals |
| Local avoidance / spatial hashing | Dense crowd separation without full scans |
| Herd behaviour / threat perception | Neighbour influence and hazard awareness |
| Dynamic replanning | Recalculate routes when access or safety changes |

Give citizens Jakarta-specific routines: crossing busy roads, visiting warung, waiting at TransJakarta stops, gathering outside offices, riding motorcycles and entering public buildings.

## Vehicles and transit

Follow connected lane splines with legal turns, jerk-limited acceleration, Ackermann wheel angles, suspension travel, roll, pitch, weight transfer and tire slip. Synchronize wheel rotation with traveled distance. On loss of control, transfer velocity and orientation to a freely moving body. Sweep fast objects between ticks (continuous collision detection). Preserve tangential velocity on a glancing hit. Deformation, detached wheels, broken glazing, fire and skid marks affect the same wreck, collision footprint and route closures. Resolve riders individually at the affected seat or carriage. A missing viaduct support can pitch a carriage, overload a coupler and cut service.

| Vehicle term | Requirement |
|---|---|
| Spline path following / lane graph | Connected legal trajectories and turning permissions |
| Ackermann steering geometry | Appropriate steering angle during turns |
| Jerk-limited acceleration | Smooth acceleration and braking curves |
| Suspension, body roll, pitch | Weight transfer and natural body motion |
| Tire slip / collision impulse | Traction loss and momentum transfer on contact |
| Continuous collision detection | Fast objects cannot tunnel through colliders |
| Kinematic-to-dynamic transition | Continuous transform and conserved velocity where practical |

**Simulation LOD (hard rule):**

- Near camera: dynamic vehicles with full collision response, suspension, wheel animation and detailed behaviour.
- Mid distance: kinematic lane following, acceleration curves, simplified reactions and colliders.
- Far distance: abstract traffic flow with positions and destinations at minimal cost.
- Transitions preserve position, orientation, velocity and identity. No teleportation, orientation snap or sudden loss of velocity. Reconcile the same entity when it returns near the camera.

## Persistent destruction

Meteor momentum and heat, nuclear pressure and return flow, seismic ground motion, Rift attraction and capture, and tripod foot loads enter shared responders. Foundation, frame, deck, facade and equipment failures follow geometry, support, material and accumulated damage. A damaged building can ignite, collapse later and obstruct a road. Previously settled fragments can move again. Camera distance can change detail; it cannot change who survives, which supports fail or what gets absorbed.

Destruction is localized, material-dependent and persistent. Prefer pre-fractured assets combined with runtime rigid-body activation, breakable constraints and simplified structural support graphs. Do not promise fully simulated structural engineering, arbitrary real-time mesh cutting or microscopic material physics across the whole city.

| Destruction term | Meaning |
|---|---|
| Pre-fractured geometry | Asset divided into fragments before runtime |
| Voronoi fracture | Spatial partition producing irregular fragments |
| Breakable constraints | Physical connections that can separate under load |
| Structural support graph | Simplified supporting and dependent component relations |
| Progressive failure / impulse propagation | Damage and load spread through connected components |
| Debris simulation / sleeping bodies | Independent fragments that rest and can wake again |
| Material-dependent damage | Different response for glass, metal, concrete and wood |
| Persistent world state | Damage, debris, fire and closure remain after the trigger ends |

Destructible families include architecture (facades, glass, walls, roofs, awnings, doors), vehicles (panels, windows, lights, detachable components), street infrastructure (traffic lights, barriers, signs, benches, stalls), vegetation (branches, trunks, foliage), rail infrastructure (articulated carriages, track disruption) and small props (bins, crates, furniture, merchandise, road debris).

## Emergent urban behaviour

Emergence comes from systems interacting through shared state, not from one giant scripted animation. Use an event-driven architecture with publish-subscribe messaging, shared world-state mutation, cascading consequences and persistent incident management.

Example chain: two vehicles collide at an intersection; physics settles their positions and produces debris; traffic agents detect obstructed lanes; nearby vehicles slow or reroute; pedestrians react and navigate around the hazard; emergency services receive an incident notification; congestion spreads; the world retains the incident until recovery or cleanup. Do not special-case the whole chain in a single script.

## Secondary effects

Use impact speed and material for sparks, shards and dust; use wheel slip for skid marks. Smoke follows wind and nearby obstructions. Fire transfers heat to neighbouring fuel and weakens structure; rain changes cooling, grip and residue. Ground marks stay on the contacted layer. A void removes captured matter and its marks and shadows. Reset clears active effects, injury history, collision owners and routing obstacles together.

## Performance, LOD and budgets

| Technique | Purpose |
|---|---|
| Frustum and occlusion culling | Skip invisible rendering work |
| GPU instancing / vertex animation textures | Fewer draw calls and cheap crowds |
| Spatial partitioning / chunk streaming | Bounded active regions and memory |
| Object pooling | Reuse temporary debris, particles and effects |
| Physics sleeping / broad-phase collision | Avoid simulating stationary or distant pairs |
| Simplified colliders / hierarchical LOD | Cheap collision and distant presentation |
| Adaptive simulation budgets | Spend computation by importance and frame budget |
| Frame-time profiling / deterministic seeds | Locate bottlenecks and reproduce behaviour |

Proposed starting budgets for development and benchmarking, not measured JakSim performance: 60 FPS target, 1,500 visible citizens, 200 active complex physics bodies, 600 debris budget, high rendering quality. Allocate detailed physics selectively. Profile CPU time, GPU time, draw calls and active physics bodies. Never iterate every entity per frame.

Measure simulation CPU cost, GPU frame time and memory separately. Targets: fixed 60 Hz simulation, 60 FPS desktop at 1080p, 30 FPS on a physical phone. Report percentiles, population, active bodies and reset drift. A CPU benchmark or desktop mobile preset alone cannot establish those frame rates.

## Acceptance run

1. Replay the same seed around Gambir, Monas and Istiqlal. Start in ordinary traffic. Count intended walkers, unexplained stops, repeated turns, legitimate waits, blocked exits and completed trips. Inspect individual IDs behind outliers.
2. Run each disaster separately, then a second event across older damage. Trace a causal chain such as glass striking a vehicle, a wreck diverting walkers, and a second impact moving the wreck. Verify only one transfer per contact.
3. Check minimum signed limb clearance on flat, sloped, elevated and newly excavated surfaces. Check pose continuity at active, passive, asleep and reactivated transitions. Compare dry and wet aftermath.
4. Repeat with the camera stationary, moving, zoomed out and after streaming away and back. Compare world IDs, support, casualties, obstacles and remaining damage. Test both colour and shadow passes.
5. Measure CPU simulation, GPU frame time and memory separately. Report percentiles, population, active bodies and reset drift.

Acceptance criteria for every delivered system:

- Characters do not visibly slide while walking; planted feet stay anchored.
- Vehicles accelerate, turn and stop continuously without teleportation.
- Simulation results remain broadly consistent across rendering frame rates.
- Objects do not visibly interpenetrate during ordinary interactions.
- Damaged objects and environmental obstructions persist appropriately.
- Citizens and traffic respond to changed environmental conditions.
- The same urban event produces varied, coherent outcomes from system interactions.
- Existing JakSim features continue to function and are not replaced without justification.

## Coverage audit and release criteria

For rubble, check live triangle height during deposition, after page compaction and after removal. Test a pedestrian approaching from the side, a falling body landing from above and an elevated crossing that stays open. The debris solver samples aggregate on a 4 m grid. Loose sleeping pieces use their world bounds for navigation. Persistence lasts until removal or simulation reset.

For combustion, verify that the ignition point follows a rotating facade or an identifiable deck into settlement. Test fresh and depleted fuel, rain and wind. The WebGL flame integrates eight samples through a wind-sheared volume. One available FRIDA grid accepts up to eight nearby sources. Primary disasters can reclaim it. Overflow fires use the particle smoke path. Compare smoke mass centroids at fixed source size, grid spacing and elapsed time; the centroid is distinct from plume top.

**Citywide physical destruction remains unverified.** Report capability per component and hazard. A rendered landmark, a registered damage receiver and a tested structural assembly establish three different facts. The architectural fidelity tier alone establishes none of the physics guarantees.

Inventory every region from the asset manifest and runtime registrations. Join by stable site, entity and component IDs. Include merged meshes, custom assets, entrances, attachments, occupied spaces and missing registrations. Record geometry source, damage owner, support links, collision layer, hazard, observed response, budget fallback reason and replay evidence. Count unregistered and untested components in the denominator. Publish counts by family and region with separate columns for expected, registered, exercised, passed, fallback and unknown. Require individual review of each named landmark and transit complex. Never extrapolate from one passing fixture.

| Evidence level | Observable result |
|---|---|
| Unknown | Missing registration, missing scenario or insufficient evidence |
| L1 | Damage changes the local surface, glass, soot or finish |
| L2 | A real opening or separation appears in geometry and persists |
| L3 target for breakable components | Detached mass carries position, rotation, momentum and collision shape, contacts other objects, rests and can wake again |
| L4 selected load paths | Removing a support redistributes load, overloads a connected member and produces a delayed local failure; an intact control and surviving adjacent bay demonstrate locality |

### Asset trials

These are proposed test sites. Verify presence, ownership and available geometry before recording results. Mark missing geometry explicitly. Each row requires a low-energy hit, a support failure, a repeat event and an unaffected control.

| Family and proposed trial | What the player should see |
|---|---|
| Five-storey ruko, regular and irregular footprints | Glazing releases first. A shopfront column yields, a slab rotates around remaining bonds and fragments strike the street. The next shop can remain open. |
| Terminal Blok M and Stasiun Gambir | Separate canopy, long-span roof, truss seats, platform, stairs and concourse. A fallen span blocks only affected bays and changes boarding, exits, queues and evacuation. |
| MRT Bundaran HI entrance and JPO | Separate street, stair, landing, deck and lower levels. A broken bearing drops a span onto traffic below. Retain the correct ground under each person. |
| Grand Indonesia and BCA Tower | Resolve podium, transfer floor, columns, core, facade anchors and roof equipment separately. A curtain wall can shed glass while the core continues carrying load. |
| Monas and GBK | Map actual pedestal, shaft and crown or radial roof supports and seating sectors. Test eccentric loads, torsion and local detachment against the recognisable silhouette. |

### Same site, different forcing

Replay from identical initial state. Vary incident direction, distance, occlusion and prior damage independently. Trace first contact, peak load, first failed bond, secondary impacts and final occupancy. Compare exposed and shielded targets.

| Forcing | Required causal signature |
|---|---|
| Meteor | Directional impact, excavation, timed ground motion, heat, pressure front and trailing wind. Derive visual sweep and impulse arrival from the same field. |
| Nuclear | Thermal exposure and shielding precede pressure, glazing failure, drag and return flow. Ignited fuel can drive a later collapse. |
| Earthquake | Base motion, storey drift and repeated cyclic loading accumulate damage around weak supports. |
| Local fire | Heat travels through exposed materials over time. Loss of capacity, sag and joint failure depend on fuel, cooling and load. |
| Rift | Inward acceleration, lift and swirl act on freed components, vehicles, people, vegetation, props and prior rubble. Remove captured matter, collision, marks, shadows and occupancy at capture. Audit the cleared volume for survivors or ghost surfaces. Track near misses separately. |
| Tripod | Foot contact loads the actual patch beneath each step. Local crushing, deck punching and propagated vibration depend on the substrate. |

## Implementation order

Each phase needs both a replay trace and a motion review in the same miniature street scene. The thresholds below are proposed acceptance gates. Record the baseline before tuning them.

1. **P0: Instrument the street and lock the camera reference.** Build the coverage inventory and a seeded ordinary commute through a station entrance. Capture near, oblique and district shots with fixed lens, subject, lighting, weather and population. Compare focus transitions, texture scale, reflections, atmospheric depth and moving shadows. Trace the same entity through the simulation and colour and shadow passes. Keep this shot for every later phase.
2. **P1: Fix unexplained stops and accelerated locomotion.** Log goal, wait reason, dependency, start tick, release condition, reservation, desired and actual velocity, route progress and recent edges across replans. Flag a mobile walker requesting travel with under 0.25 m progress in 3 simulation seconds or repeating an edge cycle twice. Inspect legitimate queues and slow crowds before intervention. Recheck portal reachability in both directions, release stale reservations, choose a safe alternate and apply a retry cooldown. Keep a trapped state until topology or help changes. Test a closed entrance reopening. Require zero unexplained stalls, forced teleports or repeated loops in a ten-minute seeded commute. Compare normal and brisk cadence with foot locking, turning, group spacing, overtaking, boarding and visible waiting gestures. For a 1.5x world playback trial advance extra fixed ticks, interpolate display poses and freeze all world timers on pause.
3. **P2: Reconcile body contacts and injury.** Compare flight, joint poses, segment contacts and rendered skin at each tick. Log support ID, character scale, signed clearance and pose deltas across promotion, slot exhaustion, death, sleep and LOD changes. Sweep limb capsules against the correct deck, stairs, curbs, rubble and moving terrain. Apply joint limits, mass and inertia, blend muscle targets down on injury and preserve momentum through death. Keep the clothed body and final joint pose. Test a second blast after settling. Flag penetration over 2 cm for two consecutive ticks and any passage through a deck. Check the visible mesh as well as collision proxies.
4. **P2 impact review: Make severe contacts visibly consequential by default.** Use wound location, contact energy, material and direction to drive exaggerated blood spray, local staining, droplets, drag smears and pooling. Attach each mark to its struck surface, including moving panels. Budget particles separately from persistent injury. Review blunt trauma, glass cuts, crushing and progressive clothing ignition side by side. Keep thermal charring distinct, with no skeletal replacement. Require no duplicate burst on replay, LOD swap or sleep. Verify clean controls and rain runoff.
5. **P3: Connect traffic and structural failure.** Implement the asset trials by load path, starting with the ruko and transit hall. Give fragments material density, friction, restitution, angular inertia, swept collision and sleep. Preserve the source geometry until the replacement is ready. Under load, aggregate distant pieces with retained mass, obstruction and damage ownership. Trace a slab striking a moving bus, suspension compression, tire slip, secondary glazing impacts, rider injury, blocked lanes, pedestrian replanning and emergency access. Test the reverse chain with a vehicle striking a column. Verify both chains with cameras facing away.
6. **P4: Expand and stress the city.** Run the hazard matrix across every family and named site. Revisit after streaming, then reset and repeat. Confirm persistent in-session rubble, fires, service interruptions and absorption. Measure fixed-step backlog, p95/p99 frame time, draw calls, active and sleeping bodies, pool saturation and memory on a Mac mini M4 16 GB and a physical phone. Record missing devices and untested cases. Keep the citywide claim open while any applicable row lacks evidence or silently falls back.

For every failed trial retain the seed, build, region, asset IDs, tick interval, camera path, expected behaviour, observed behaviour and first divergent event. Track visual quality and causal correctness independently. Both must pass.

## Contract gates

Every hard rule must land in a test, audit or recorded manual evidence gate. Prose alone is not enforcement.

| Rule | Gate |
|---|---|
| Vocabulary, no retired world-model term in contracts and README | `tests/agents-constitution.test.mjs` |
| Geography layers, validation codes, provenance and height rules | `tests/world-reconstruction-gates.test.mjs`, `docs/world-reconstruction.md` |
| Candidate world admission and strict cutover readiness | `npm run audit:world`, `npm run audit:world:release` |
| Fixed timestep, time scaling, no sliding, no teleport and persistence | Existing simulation/disaster test groups plus the acceptance run above |
| Honest status and unverified citywide claims | Handoff record with evidence level, device, seed and unresolved list |

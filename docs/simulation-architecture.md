# JakSim Simulation Architecture: Persistent Agent-Based Urban Life

JakSim is an **agent-based, open-world urban simulation sandbox** of Jakarta built on one authoritative, destructible world state. Its core paradigm is **Persistent Agent-Based Urban Life Simulation**, with **Activity-Based Mobility Simulation** as the transport foundation. The canonical experience and engine contract is [jaksim-contract.md](jaksim-contract.md); geography admission lives in [world-reconstruction.md](world-reconstruction.md).

Three.js, GLSL, skeletal animation, and physics presentation are strictly the **visual representation of simulation state**; physics writes contacts and damage back to world state. No subsystem may invent its own private version of the city, its own decorative population, or its own disconnected clock.

> **Honesty boundary:** This document distinguishes the **existing runtime substrate** in `src/sim/` from **target invariants** that all new simulation work must converge toward. Never report a target behavior as currently verified in production unless backed by a passing automated test or live runtime trace.

## 1. Layered Architecture & Module Ownership

```text
+-------------------------------------------------------------------------+
| 1. UNIFIED WORLD SIMULATION (single authoritative world state)          |
|    src/sim/world-context.js   |  src/sim/world-state-store.js           |
|    Clock, calendar, weather, rain/wind, outage zones, hazard field,     |
|    typed entity handles, resource reservations, shared world revisions  |
+-------------------------------------------------------------------------+
            |                  |                  |                 |
            v                  v                  v                 v
+--------------------+ +---------------+ +----------------+ +-------------+
| Agent Intelligence | | Spatial Intel | | Activity Plan  | | Multimodal  |
| unified-agent-     | | citywide-world| | population-    | | Mobility    |
| kernel.js          | | -intelligence | | field.js       | | trip-trans- |
| Needs, goals,      | | site-context  | | traffic-events | | actions.js  |
| bounded GOAP,      | | Places, access| | Routines,      | | Trips, xfer,|
| memory             | | affordances   | | events, social | | ownership   |
+--------------------+ +---------------+ +----------------+ +-------------+
            |                  |                  |                 |
            +------------------+------------------+-----------------+
                               v
+-------------------------------------------------------------------------+
| 3. SHARED ENTITY & TRANSACTION LEDGER                                   |
|    citizen-ledger.js  |  vehicle-ledger.js  |  building-occupancy-gpu.js|
|    Citizens, vehicles, passengers, buildings, 4-zone live occupancy     |
+-------------------------------------------------------------------------+
      |            |           |           |            |            |
      v            v           v           v            v            v
  Pedestrian    Road        Rail        Busway       Outdoor      Indoor
  trains-peds-  traffic.js  station-    transjakarta animal-      building-
  life.js       junction-   commuter-   -npc-events  ecology.js   occupancy-
  local-crowd-  control.js  sim.js      .js          parks, GBK,  gpu.js
  nav.js        vehicle-    rail-                    CFD, plazas  (4 zones)
                portals.js  crossings
                vehicle-    .js
                spatial-
                physics.js
                               |
                               v
+-------------------------------------------------------------------------+
| 4. PRESENTATION LAYER (read-only view of simulation state)              |
|    Three.js, GLSL, human-rig-bat.js, traffic-models*.js, car-bodies.js, |
|    architecture-lod.js (atomic swap), terrain/building/fx meshes        |
+-------------------------------------------------------------------------+
```

| Layer | Existing Module(s) | Core Responsibility |
|---|---|---|
| Authoritative state | `src/sim/world-context.js`, `src/sim/world-state-store.js` | Shared simulation time, `dayMode`, weather, outage queries (`isOutageAt`), universal hazard sampling (`sampleHazard`), entity handles, reservation ledger |
| Agent intelligence | `src/sim/unified-agent-kernel.js` | Needs integration, lifecycle evaluation, bounded GOAP planning, OD zones |
| Spatial intelligence | `src/sim/citywide-world-intelligence.js`, `src/world/arch/site-context.js` | `CitywideAffordanceRegistry`, semantic building/place tags, capacities, 4-zone occupancy arrays, access portals, parcel frames |
| Activity planner | `src/sim/population-field.js`, `src/sim/traffic-events.js` | Macro demand evolution, gravity-shaped OD, directional rush waves, 11 city event families (with isolated `cityRng`) |
| Multimodal mobility | `src/sim/trip-transactions.js` | Handshakes across walk, ride-hail (`TX_MODE_RIDE_HAIL`), TransJakarta (`TX_MODE_TJ`), rail (`TX_MODE_RAIL`), private vehicle (`TX_MODE_PRIVATE_VEH`), mikrolet (`TX_MODE_MIKRO`), stair paths, emergency egress |
| Entity ledgers | `src/sim/citizen-ledger.js`, `src/sim/vehicle-ledger.js`, `src/sim/building-occupancy-gpu.js` | SoA persistent citizen population, persistent vehicle ledger & routing/parking states, authoritative live 4-zone GPU window occupancy (`0` occupants = `0` fake glow) |
| Domain executors | `trains-peds-life.js`, `local-crowd-nav.js`, `traffic.js`, `junction-control.js`, `vehicle-portals.js`, `vehicle-spatial-physics.js`, `station-commuter-sim.js`, `transjakarta-npc-events.js`, `rail-crossings.js`, `animal-ecology.js`, `parked-cars.js` | Execute physical/kinematic movement, APILL signal control, door interlocks, curb/portal entry, and leashed/free fauna strictly against ledger state |
| Presentation | `human-rig-bat.js` (`256x256` RGBA16F, 28 clips), `traffic-models*.js`, `car-bodies.js`, `src/world/buildings/architecture-lod.js`, `src/ui/living-world-inspector.js` | Instanced rendering, GPU skinning, LOD promotion/demotion, and inspector telemetry |

## 2. Core Causal Rules (Zero Decorative Motion)

1. **Persistent Identity != Causal Simulation**: A citizen with a persistent ID whose trip picks a random sidewalk point, spawns a throwaway car, or terminates on a fake timer is still decorative. Retire and reject decorative shortcuts whenever editing `src/sim/`.
2. **6-Field Activity Contract**: Never add a bare animation state for an activity. Every simulated activity must specify:
   - **Purpose / goal** (why the citizen chose it: need, shift, routine, transfer, social, or emergency).
   - **Valid location / affordance** (real entry in `CitywideAffordanceRegistry`, portal, deck, or platform).
   - **Capacity & reservation** (checked against slot/seat/building/bay capacity; wait, reroute, or pick alternative when full).
   - **Duration** (bounded by activity logic, shift/schedule, transit dwell, or event completion, not arbitrary infinite loops).
   - **Prerequisites** (e.g., owns/reaches parked vehicle, taps turnstile, doors open, building open and powered, path unblocked).
   - **Consequences** (mutates needs, 4-zone building occupancy, vehicle location/parking lock, rider counts, or ledger conservation).
3. **Vehicle Ownership & Parking Conservation (Target Invariant)**: When a citizen drives or rides their own motorbike/car, the same vehicle entity moves with them, stays parked at the transfer/destination bay while they are indoors or on transit, and is retrieved on the return leg. No ghost vehicle duplication or teleport disposal.
4. **Off-Camera Continuity**: Leaving a citizen outside the camera frustum must not erase or freeze their lifecycle. Macro, meso, and micro representations are LOD tiers of the **same** ledger entity. Demoting preserves rider counts (`_macroRiders`), trip progress, and ownership; promoting resumes at the actual valid portal, doorway, deck, or road edge.
5. **Single-Pass Causal Priority**: When choosing between adding 50k extra actors/animations vs closing a broken causal link (e.g., doorway exit -> parked bay -> road -> station -> train -> office occupancy), always close the causal link first.
6. **Zero Fake Spawn/Despawn**: Spawn and despawn visual actors strictly at valid portals (building entrances, turnstiles, open bus/train doors, alley mouths, parking gates, map perimeter edges). Never shrink actor scale (`roleScale`/`scaleMul`) to hide or end an event.
7. **Determinism & Zero Hot-Loop GC**: Use pre-allocated scratch objects (`*Into` helpers), typed arrays (SoA), and isolated seeded PRNGs (e.g., `cityRng` separate from incident `rng` in `traffic-events.js`). Zero `Math.random()`, zero per-tick scene traversal, zero full-array scans (use `PED_TILES` / `EDGE_TILES`).

## 3. Semantic Environmental Affordances

Every place, building, and urban space carries machine-readable meaning so NPCs understand what it is for. World-building edits (`src/world/`) must register real entrances, portals, parking bays, and outdoor/rooftop zones so these affordances stay grounded to actual geometry.

| Environment | Activities | Key Prerequisites / Capacity | Consequences / Hooks |
|---|---|---|---|
| **Taman (Park)** | Jogging, sitting, picnic, exercise, socializing | Open daylight/evening, unblocked, not heavy storm; seat & area capacity | Restores rest/social needs; clears on storm/disaster (`AFF_PARK`, `SEATS`) |
| **GBK** | Stadium loop jogging, cycling, group sports, match surges | Operating hours / `gbk_match` calendar mode; plaza & track capacity | Boosts regional transit/feeder inflow & `EVT_GBK_NEIGHBORHOOD_SURGE` |
| **CFD (Car Free Day)** | Walking closed arterials, jogging, cycling, buying street food | `dayMode === 'cfd'` (`06:00-10:30` window); non-bus vehicles excluded | Reroutes/evacuates private traffic; activates pedestrian & PKL corridor life |
| **Trotoar (Sidewalk)** | Walking, crossing, obstacle avoidance, rain sheltering | Connected `PED_TILES` / crosswalk / JPO; canopy footprint for rain | Links portals; mid-crosswalk crossings finish before sheltering |
| **Cafe & Restoran** | Eating, chatting, ordering, working as staff | Open & powered (`!isOutageAt`); dining & staff-zone capacity | Satisfies hunger/social; updates `BLDG_ZONE_GROUND_PUBLIC` & `STAFF_DUTY` (`AFF_CAFE`) |
| **Mall** | Entering, shopping, dining, visiting outdoor terraces | Open & powered; multi-zone & gate capacity | Drives `AFF_MALL` 4-zone occupancy, ride-hail/porte-cochere drop-offs |
| **Terminal** | Queueing, boarding angkot/mikrolet, waiting for bus | Valid bay/access portal, door open, capacity | Updates bay/rider queues (`TX_MODE_MIKRO`, `TX_MODE_TJ`) |
| **Halte TransJakarta** | Tapping card, queueing, boarding, alighting, transit | Halte deck + gate/door anchor, alight-before-board interlock (`>= 2.4 m`) | `transjakarta-npc-events.js`, `BUS_DWELLS`, `WORLD_ANCHORS.halteEvents` |
| **Stasiun (KRL/MRT/LRT/ARS/KAI)** | Ticketing/tap-in, climbing stairs (`<= 30 deg`), waiting, boarding/alighting | Station portal, powered traction for electric rail, alight-before-board (`>= 2.6 m`), scheduled Ratangga consist for underground MRT | `station-commuter-sim.js`, `TRAINS`, `rail-crossings.js` (no `-2` hack) |
| **Parkiran (Parking)** | Parking, exiting vehicle, retrieving parked vehicle, walking to target | Free 1:1 bay capacity, valid curb/gate portal | Locks/releases bay; binds citizen ownership to parked vehicle entity |
| **Perkantoran (Office)** | Working shift, leaving for lunch, returning home | Powered, unblocked, work-zone capacity, shift schedule | Updates `AFF_OFFICE` `BLDG_ZONE_MID_WORK_STUDY` & directional AM/PM rush waves |
| **Perumahan (Residential)** | Resting, exiting home, retrieving owned vehicle, returning | Home assignment (`AFF_HOME` / `AFF_APARTMENT`), doorway portal | Restores rest need; anchors `BLDG_ZONE_UPPER_RES_GUEST` night occupancy |

## 4. Target 24-Hour Citizen Lifecycle (Design Spec, NOT a Current Runtime Trace)

> This example defines the **target behavioral standard** we are engineering toward, not a claim that every single transition below already executes end-to-end in the live runtime without gaps.

**Citizen #08421** (Office worker, Grogol, persistent identity, owns 1 persistent motorbike):
1. `06:15` **Exit home**: walks from home doorway portal to their own parked motorbike.
2. `06:25` **Ride motorbike**: enters road traffic (Indonesian LHT, signals, spatial physics) toward the nearest rail station and looks for an open parking bay.
3. `06:45` **Multimodal transfer**: parks and locks the motorbike in a bay, walks to the station portal, taps card, waits on platform aligned to track tangent, boards arriving train after alighting clears.
4. `08:00` **Arrive at SCBD office**: alights, exits turnstile, walks via connected sidewalks/crosswalks to their assigned office building portal; enters work zone.
5. `12:00` **Lunch break**: selects a cafe/restaurant based on distance, remaining capacity, and preference; updates hunger and restaurant ground-zone occupancy.
6. `17:30` **Weather shift**: rain begins via `world-context.js`; deploys umbrella or seeks nearest real canopy footprint (finishing any active crosswalk first).
7. `19:00` **Return home**: reverses transit leg, retrieves the **same** motorbike from the **same** station bay, rides home, parks, and enters residence.

Same citizen. Same motorbike. Same home and workplace. Consistent trip history across camera exits and revisits.

## 5. Cross-Context Reactivity

- **Time of Day & Calendar**: `Kerja`, `Jumat` (Istiqlal prayer surges), `CFD`, plus orthogonal modes (Ramadan/sahur/iftar, Lebaran, `gbk_match`, Saturday nightlife) flow from `world-context.js` into demand, venue open state, lighting, and schedules.
- **Weather**: `rainAtSafe(x, z)` and wind drive umbrellas/rain gear, canopy sheltering, road puddle slowdowns, tire spray, and `EVT_RAIN_SHELTER_RUSH`.
- **Localized Power Outages**: `wCtx.isOutageAt(x, z)` (from disasters or `EVT_LOCALIZED_POWER_OUTAGE`) simultaneously switches affected APILL junctions to blackout all-way yield, halts electric rail traction, closes affected commercial affordances, and zeroes live GPU window glow.
- **Disasters**: `src/disaster/hazard-field.js` and `docs/disaster-contract.md` feed `world-context.js`. Damage persists in `sim.worldDamage` and `populationField._damageEpoch`, triggering evacuation, wreck egress, collapsed-span route invalidation, and dimmed/darkened building occupancy without per-disaster hacks.

## 6. Runtime Audits & Contract Tests

- **Runtime console audits**: `window.__tollTrafficAudit()`, `window.__npcAudit()`, `window.__railAudit()`, `window.__tenantAudit()`.
- **Core simulation test suites**:
  - `tests/unified-living-world-engine.test.mjs` (520k/1M ledger conservation, `WorldStateStore`, zero-glow authoritative occupancy, GOAP, `PersistentVehicleLedger`, `aWheelPivot`, 28-slot BAT, animal ecology, 11-family events)
  - `tests/urban-agent-multimodal.test.mjs` (ride-hail, TransJakarta, rail/MRT, vertical stair slope, disaster egress, `WorldContext`)
  - `tests/massive-crowd-transit.test.mjs` (population field, door interlocks, step contracts)
  - `tests/traffic-deadlock-invariants.test.mjs` (full Jakarta graph, signals, rail crossings, traffic events)
  - `tests/unified-mobility-sim.test.mjs`, `tests/population-field.test.mjs`, `tests/urban-life-occupancy.test.mjs`, `tests/human-rig-nav.test.mjs`

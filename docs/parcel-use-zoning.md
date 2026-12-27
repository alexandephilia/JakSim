# Parcel Use, Destination Semantics & Motorized Incidence

Runtime contract for turning raw OSM shells into consistent citizens, destinations, driveways and road topology. No atlas coordinates, tags or IDs are modified by any rule here.

## Evidence order

1. **Physical structure exclusions** remove a shell from indoor destinations while keeping its geometry in `MODB` for collision, destruction and rendering:
   - `parking`, `garage`, `garages` -> `parking` (vehicle portal only)
   - `roof`, `rf === 2`, inferred `KANOPI` -> `canopy`
   - `construction`, `ruins`, `storage_tank`, `power_substation`, `pumping_station`, `substation` -> `utility-or-incomplete`
   - inferred `HELD` or `ANCILLARY` -> `held` / `ancillary`
   - Bespoke landmarks keep their authored kind.
2. **Explicit OSM shell function** (`t`) outranks tenant names, `civicKind` and height fallback.
   - Office/bank tenant heuristics read the shell's own `n`, never `placeName`.
   - `civicKind` 8 school / 9 campus outrank sub-unit names (`SMAK ...` inside a campus).
   - `place_of_worship` with `civicKind` 11 (church) classifies `civic`, not mosque.
   - `governor_office`, `townhall`, `public_building`, courts, customs and immigration classify `civic`.
3. **Mapped building identity is isolated from nearby POIs**: `queryBuildingSemantics(..., ownerOnly)` is used for every affordance carrying an `osmId`. A POI within 34 m can no longer supply a different shell's role, name or hours. Area searches without an `osmId` keep proximity lookup for parking and generic venue fallback.
4. **Canonical venue vocabulary**: `canonicalVenueKind` maps `university -> school`, `station/halte -> transit`, `mall/ruko/market/minimarket -> retail`, `cafe/pkl -> dining`, `hospital -> health`, `apartment -> home` both when stored and when queried, so `pickVenue` never silently misses a compatible pool. No all-venues fallback for an unmet preference; closed venues are excluded.

## Downstream consumers

- `CitywideAffordanceRegistry.ingestBuildings` skips excluded shells and records them in `excludedParcels`. `population-field` reads `registry.items`, so excluded shells receive no residents, jobs, visitors or traffic demand.
- Semantic catalog venues inherit the registry's skip; register-portal venues check `CITY_INTEL.excludedParcels`.
- `vehicle-portals.js` uses `drivewayUse`: `civicKind` 11 no longer becomes a terminal; church is `building`. Explicit `train_station`/`transportation` -> terminal, `hospital`/`clinic` -> health, industrial/warehouse/factory/hangar -> logistics, residential shells -> house, `parking` -> parking; non-driving structures yield `null`.
- `building-driveway-access.js` accepts only `groundMotorWay` service ways for mapped driveways.
- Short 4-10 m service curb cuts need exactly one legal host mouth within 8 m, at least 3 m from the mouth, legal access/width for the vehicle mode, a legal graph edge, and honor one-way direction. `allowedMask` and `enterOnly`/`exitOnly` follow legality instead of a fixed car mask.
- `compile-parcels.mjs` computes street incidence and dead ends with `groundMotorWay`, the same predicate used by junction pinning and runtime topology. Footways remain in the 20 m frontage grid with `PED_ONLY` access but cannot create motor junctions or hide motor dead ends.

## Audit

`node scripts/audit-parcel-use.mjs --strict` (read-only; also `--variant=core|canonical`).

| Metric | Core | Canonical |
| --- | ---: | ---: |
| Buildings | 108,368 | 112,872 |
| Excluded shells | 9,931 | 10,147 |
| parking / canopy / utility | 45 / 229 / 162 | 47 / 233 / 175 |
| held / ancillary | 4,963 / 4,532 | 5,072 / 4,620 |
| Excluded shells still given a destination | 0 | 0 |
| Explicit-tag mismatches | 0 | 0 |
| civicKind / OSM conflicts | 0 | 0 |
| Unmapped shells with a POI within 34 m | 5,704 | 5,740 |
| Motor junctions, ped-inclusive -> motor-only | 15,637 -> 13,698 | 16,761 -> 14,468 |
| Motor dead ends, ped-inclusive -> motor-only | 6,815 -> 5,593 | 5,504 -> 4,599 |

POI proximity overreach before isolation (core): 2,027 retail, 1,214 office, 957 civic, 693 school, 347 park, 326 dining, 140 hotel. Sample: The City Tower ICBC, Kedutaan Besar Jerman, Alfamidi and J.Co all received `school` from a job-listing POI within 34 m.

Regression coverage: `tests/parcel-use-zoning.test.mjs` (policy units, owner-only semantics, venue vocabulary, motor incidence, full-atlas invariants).

## Verified state and limits

- Focused suite (76 tests): 75-76 pass under serial runs; only the two wall-clock thresholds in `sim-property-invariants` flake when the host is loaded (system load average > 14 from concurrent browser/tooling), passing isolated (traffic median 8.65 ms, peds 3.47 ms/tick). All semantic, zoning, portal and access assertions pass.
- Native browser reload on `:8387` hydrated latest modules in 19.7 s with 0 console errors; 1,400 pedestrians, 1,075 moving in the sampled frame.
- The live parcel binaries were not replaced. The core and canonical candidate binaries were regenerated in `.cache/world-review`.
- Generic `t=commercial` / `t=retail` shells still let a tenant `placeName` refine the venue kind (289 core shells differ from a tag-only baseline), which is intended for mixed-use ruko. Explicit named institutional and office tags no longer flip.
- Full `npm run check`, geographic release gates and compiled parcel `placeName` reassignment audit are not covered by this pass.

## Automatic street frontage (candidate)

The compiler checks five positions on each usable wall, projects to the nearest indexed street surface and tests the approach against neighbouring footprints and courtyard boundaries. A road name can still supply address context on a lot without admitted access. Unknown, private and conditional rights do not grant unrestricted access. A narrow wall can face a pedestrian path without granting car access. The fallback wall or a distance-only runtime query cannot license a driveway.

Neighbour zoning votes count each building once and stop at mapped ground-road barriers. Curated identities and bespoke owners are locked during propagation. Four existing reviewed width adapters are reused from rendering (Thamrin, Sarinah, Pemuda and Saleh Ishak); runtime road splits, synthetic links and other local overrides are not all represented in the parcel compiler.

| Candidate result | Core | Canonical |
|---|---:|---:|
| Building parts audited | 108,368 | 112,872 |
| Vehicle / pedestrian only | 37,215 / 28,524 | 38,087 / 29,824 |
| No admitted frontage | 42,629 | 44,961 |
| Missing parcel / invalid access fields / explicit-use mismatch / civic conflict | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |

`parcels-meta*.json` records the furthest stage any sample reached for each unresolved building. Core: restricted or non-enterable nearest road 22,699; obstructed 11,045; outside range 7,086; orientation 1,794; overlap 5. These are rejection categories, not survey findings. A legal private entrance or a second road obscured by the nearest corridor can remain unresolved. No cadastral boundaries are inferred. Core mixed-use groups went from 2,698 / 14,508 live to 1,316 / 9,940 candidate; denominators changed, so this is not an accuracy score.

Replay `node scripts/compile-parcels.mjs --candidate` and repeat with `--canonical`; run `node scripts/audit-parcel-use.mjs --candidate --strict` for both. The native browser decoded the candidate pack; `w494105880` has 0.61 m of space on its fallback wall but no admitted frontage, and `w494142774` currently has vehicle frontage and 15.25 m clearance. The latter is not a verified example of an isolated house. Candidate 3D visual and route parity remain unverified.
## Runtime street rows and simulated parcels (23 December)

Rows already identified in the parcel pack use their strip/row identity rather than centroid proximity for their visual group. Group styling follows the parcel zone; broad, trusted street walls can orient a pitched ridge if the aligned box fits the original shell. Deep narrow lots retain the long ridge. Packed and streamed entrances use the same approach point and width when they resolve to the same wall.

The current reconstruction path can replace anonymous low-rise footprints with simulated lots. Their generated IDs and road-aligned shape are not evidence of real parcel boundaries. `hydrateCitywideBuildingPortals` now uses their planned front wall and labels that doorway `SIMULATED_PARCEL_FACE`. The regression in `tests/citywide-pedestrian-spatial-access.test.mjs` checks a diagonal shop with a short street wall. A shared door is not proof of a walkable route or a legal driveway.


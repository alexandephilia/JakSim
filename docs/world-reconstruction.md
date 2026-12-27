# JakSim world reconstruction and curation

JakSim reconstructs Jakarta from geographic evidence. Every street, entrance, structure and prop needs an owner, a spatial purpose and a reproducible path from its source to simulation. Preserve the density of kampung, shared walls, elevated rail, arcades, canals and irregular lots. An empty or uncertain site is preferable to fabricated infill.

This document is the geography authority referenced by [AGENTS.md](../AGENTS.md). The experience and engine contract lives in [jaksim-contract.md](jaksim-contract.md).

## Four-layer authority (fail closed)

1. **Raw evidence.** Preserve OSM geometry, IDs, tags and source versions alongside RDTR, Overture and surveyed references. Never edit an import.
2. **Normalized candidate.** Convert units once. Check rings, holes, levels, direction, duplicates and access. Retain distinct parts sharing a source ID. Every rejection needs a reason and evidence. Candidate output lives under `.cache/world-review/`, never in `public/compiled/` or `dist/`.
3. **Curated world.** A reviewed, versioned decision identifies a specific source part and its expected revision. Reapply decisions to a fresh import. Stop on stale or ambiguous matches. Record ownership, material, support, access and provenance. Keep unresolved changes outside the live atlas.
4. **Compiled runtime presentation.** Derive geometry, lanes, crossings, navigation, interaction points, colliders, structural connections and thermal properties from the same accepted entities. Publish all dependent tiles and indexes together. Keep the previous release available for rollback.

Lower layers are immutable authority for higher layers. Stale, ambiguous, missing or unreviewed data stops promotion and never auto-enters the live atlas. Runtime Three.js never repairs geography. Permanent geography stays separate from transient damage: a collapsed support invalidates affected surfaces and routes, changes fire spread and can redirect later agents. Streaming and zoom preserve damage; reset restores the accepted geography.

The existing live atlas (`public/compiled/world.json.gz`, `world-canonical.json.gz`, and dependent compiled outputs) remains authoritative until the candidate passes the admission gates, a frozen baseline is recorded and a pilot block passes route parity. `npm run curate:world` never overwrites the live atlas.

For imagery-derived finishes follow [citywide rendering](jaksim-contract.md#citywide-rendering). Join licensed observations to stable curated IDs, retain acquisition date, coverage and uncertainty, and keep visual fallbacks out of the navigation and height authorities.

## Candidate snapshot schemas

`npm run curate:world` runs `scripts/curate-world.mjs` for the `core` and `canonical` variants. Each snapshot is the report bundle written to `.cache/world-review/`:

| File | Contents |
| --- | --- |
| `world{,-canonical}.json.gz` | Row array. First row is `meta` with origin, quantum `q`, `slab`, timestamp and source. Curated kinds include `b` (building), `p` (part/podium piece), `r` (road), `l`, `w`, `a`, `hi` and metadata rows. |
| `coverage{,-canonical}.json.gz` | `sourceCount`, `accepted`, `rejected`, `entityAccounting`, `revisions`. `revisions[i]` is the phase revision key for `world[i]`; `revisions.length === world.length`. |
| `curation{,-canonical}.json.gz` | `{ report, inventory, graph, atlas, audit, q, footprints }`. `inventory` joins each world row with an `id` to its revision and building decision; `graph` is the quantized road topology and turn graph; `atlas` is compiled corridor output; `audit` holds overlap/pavement reviews. |
| `parcels*`, `site-audit*`, `site-trim*` | Derived parcel and site evidence snapshots produced by the same candidate compile. Never mixed with live atlas indices. |

`report` fields include `variant`, `entities`, `buildings`, `counts`, `roads`, `exactCopiesRemoved`, `vertices`, `segments`, `sharedSegments`, `separatedCoordinates`, `turns`, `unresolvedTurns`, `scheduled`, `viaWayPaths`, `surfaces`, `junctionPatches`, `overlap` (`checked`, `previous`, `confirmed`, `additional`, `small`, `errors`), `pavement` (`checked`, `clipped`, `shared`, `ramps`, `retried`, `errors`) and `narrowWalkOnly`.

`inventory` rows have `{ index, k, id, expected }` plus optional `{ status, reason, ref }` from building classification. Every `k:"b"` row must carry an explicit status and reason; non-building kinds may leave them undefined.

### Curation decisions

`world-curation/decisions.json` uses `version: 1` and per-variant arrays (`core`, `canonical`). Each decision requires `id`, kind `k` in `r | b | a`, a non-empty `reason`, a 64-hex `expected` revision hash, and `action` in `exclude | reshape | sourcePart`. `reshape` and `sourcePart` apply only to roads; `sourcePart` requires `source` and `requires` evidence. Duplicate expected hashes, stale or missing targets, ambiguous matches, protected-owner edits and disconnected source parts fail the compile. Rejections are recorded in `coverage.rejected` as `{ id, k, reason, evidence }`.

### Coverage and entity accounting

`coverage.entityAccounting` tracks each curated kind (`b`, `p`, `r`, `l`, `w`, `a`): `source = retained + rejected` and `accepted = retained + generated`. `generated` rows are listed in `generatedIds` and never hidden; generated geometry counts in coverage. `coverage.revisions` includes a `null` entry for world rows without a revision key (for example inline metadata rows). Every `world` row with an `id` has one inventory record at the same index with matching `k`, `id` and `expected` revision.

## Building classification and admission

`scripts/audit-osm-quarantine.mjs` classifies every building deterministically, offline, with `classifyOsmBuildings`. No runtime classifier or visual heuristic hides a record.

| Status | Reason codes | Meaning | Admission |
| --- | --- | --- | --- |
| `Verified` | `owned-site` | Owned site, landmark or bespoke record; protected from suppression. | Approved |
| `Corroborated` | `name-or-source` | Named building or corroborated by source evidence. | Approved |
| `Inferred` | `geometry` | Valid footprint with no stronger corroboration. | Approved as curated background; never promoted to verified identity or exact height. |
| `Delegated` | `held`, `roof-child` | Held site role or roof child owned by a bespoke/landmark assembly. | Approved only through its owner assembly. |
| `Uncertain` | `podium-tower` | Tower-on-podium part or ambiguous massing that needs review. | Needs review |
| `Conflicting` | `curated_cleanup_clash`, `road_centroid_overlap`, `road_area_overlap`, `verified_landmark_overlap` | Clashes with curated cleanup, ground carriageway or a verified landmark. | Needs review |
| `Invalid` | `invalid-ring`, `small-footprint` | Broken or degenerate ring, or valid ring under 10 m2. | Rejected |
| `Duplicate` | `overlapping-footprint` | Ground-level footprint largely covered by a larger valid footprint with similar or lower height. | Rejected |

`Uncertain`, `Conflicting`, `Invalid` and `Duplicate` rows are release blockers. `Conflicting` rows never enter a release atlas until reviewed, corrected or excluded through a versioned decision with evidence. Generated or simulated instances still carry provenance and count in coverage.

## Height provenance

Every building (`b`) and part (`p`) row carries `h > 0` and an `hs` code. Exact evidence, levels-derived inference, heuristic estimate and curated override are never silently relabeled, mixed or upgraded.

Core/canonical code mapping (`src/world/buildings/osm-buildings.js`, `src/ui/camera-picking-hud.js`):

| `hs` | Core meaning | UI / trust treatment |
| --- | --- | --- |
| `0` | Exact OSM height | Exact metres (`m`), locked against estimate overwrite. |
| `1` | Levels-derived inference | Estimate (`±`), provenance label `inferred_osm_levels` when present. |
| `2` | Legacy, heuristic or procedural estimate | Estimate (`±`), never presented as surveyed. |
| `3` | Curated bespoke override | Locked override, provenance `curated_bespoke_override`. |

Explicit `heightSource` strings take precedence over bare `hs`. Known values are `exact_osm_height`, `verified_overture_height`, `inferred_osm_levels`, `inferred_osm_levels_minlevel_conflict_repaired`, `inferred_overture_floors`, `heuristic_type_area_estimate`, `missing_procedural_estimate`, `legacy_compact_height_unprovenanced`, `curated_bespoke_override`, `curated_levels_estimate`, `curated_bespoke_estimate`, `procedural_roof_canopy_repair`, `overture_enrichment_height` and `estimated_seat_from_osm_layer_2`. `compile-parcels.mjs` (`canBindOvertureHeight`) never overwrites exact OSM, verified Overture or curated bespoke override heights; estimate sources bind Overture only on exact Overture height evidence, with `hs !== 0` as the unlabelled fallback.

Honest gaps to carry into promotion review:

- `legacy_compact_height_unprovenanced` is an explicitly labeled legacy height, not surveyed evidence. It covers most canonical candidate buildings and must be treated as estimate provenance.
- The expansion compilers (`compile-fusion-expansion.mjs`, `compile-fusion-expansion.py`, `expand_jaksel_osm.py`) currently use `hs: 2` for a height tag, `hs: 1` for levels and `hs: 0` for fallback, which conflicts with the core mapping above. They must be aligned before expansion rows enter a candidate snapshot. Current candidate core snapshots contain no expansion rows.
- Candidate core rows without an explicit `heightSource` rely on the `hs` mapping. The audit reports this distribution instead of inferring stronger provenance.

## Road topology first

`scripts/world-compiler/curation.mjs` builds the road graph before surfaces and corridor geometry: quantized vertices keyed by deck (`surface | bridge | tunnel`, layer, elevation), ramp endpoints joined to ground, one-way direction, duplicate segment detection and turn restrictions bound through `turn-paths.mjs`. A projected crossing or nearby endpoint never implies connectivity. Same-coordinate nodes on different decks appear in `separatedCoordinates` and stay distinct. Shared segments are counted as overlap conflicts. Unresolved turns block promotion. The corridor compiler then derives lanes, turns, surfaces and junction patches; pavement partitioning and corridor audits must finish with zero errors.

## Environmental objects and simulation boundary

Environmental objects (furniture, utilities, signs, vegetation, street activity) require a stable ID, owner, support, clearance and spatial purpose. Quarantine ungrounded, obstructive or unsupported placements. Tenant and identity provenance is `verified | named | simulated`, visible in inspector/HUD; Tier A sites never receive simulated identity (`tests/tenant-provenance.test.mjs`, `tests/rdtr-class.test.mjs`, `window.__tenantAudit()`).

Simulation consumes accepted entities and keeps a persistent damage overlay. It never mutates curated world files or repairs geography at runtime. Geometry, colliders, interaction points and structural support links must share stable IDs so destruction, streaming and reset agree on the same entity.

## Migration and gates

| Stage | Deliverable | Required evidence before promotion |
| --- | --- | --- |
| 0 | City inventory and inspector | Trace origin, part, owner, elevation, material and conflicts, including generated instances. Compare legacy and candidate counts. |
| 1 | Admission and versioned corrections | Every building has a classification, reason and admission state. Preserve protected sites, review ambiguous cases, replay edits and test rollback. |
| 2 | Road topology | Classify through, local, destination, private, emergency, busway, parking, cycle and walking access. Respect one-way, vehicle size, conditional access, turn rules, decks, tunnels and ramps. Validate swept paths and junction conflicts. |
| 3 | Terrain and surfaces | One continuous base, explicit grading, drainage, banks and structural offsets. Each surface has an owner. Remove accidental rectangles, raised overlays, seams and z-fighting. |
| 4 | Blocks and parcels | Reconcile footprints, shared walls, annexes, entrances, frontage, drop-offs, servicing, parking and landmark compounds without deleting legitimate vertical overlaps. |
| 5 | Environmental objects | Require support, clearance, ownership and function. Quarantine ungrounded or obstructive placements. |
| 6 | Mobility | Compile compatible vehicle and pedestrian networks. Verify accessible doors, crossings, transit transfers, parking, turning radius, median constraints, emergency routing and route parity against the live atlas. Retire runtime repairs only after parity. |
| 7 | Physical world | Check damage, support loss, debris, heat, smoke, navigation invalidation, reactivation, streaming and reset against the same IDs. |
| 8 | Material quality | Physically motivated variation in moisture, wear, dust, runoff and vegetation. Blend soil, grass and aggregate. Preserve real kerbs, joints, retaining walls and markings. No arbitrary parcel colours, floating plinths or tile edges. |
| 9 | Editor | Select an entity, inspect evidence, edit geometry, remove, merge, split, reclassify, reassign ownership, change elevation and restore. Preview impact on dependent systems before release. |
| 10 | Release | Frozen baseline, deterministic replay, full geographic and mobility validation, repeated disasters, memory soak, desktop 1080p 60 FPS and physical mobile 30 FPS. |

Zero tolerance at release: confirmed duplicate structures, illegal solid overlap, false cross-level junctions, lanes through buildings, orphan surfaces, unsupported objects, inaccessible active entrances or civic destinations, lost overrides, missing interactive IDs, unexplained visual/collider discrepancies and visible tile boundaries. Distinguish unreviewed candidates from confirmed defects. Missing coverage is an open gate.

## Validation matrix

Use the same compiler citywide. Exercise Gambir, Monas and Istiqlal for civic access; Kebon Sirih and Kwitang for dense alleys; Thamrin and Bundaran HI for junctions; Dukuh Atas for vertical transfers; Tanah Abang for service access; Sudirman and SCBD for private compounds; Senayan and GBK for plazas and open space. Check street and aerial views, day, night, rain, effects enabled and disabled. Keep numerical results without retaining captures or measurement dumps.

## Mechanical gates

| Command | Behaviour |
| --- | --- |
| `npm run curate:world` | Rebuilds core and canonical candidate snapshots under `.cache/world-review/`. Never touches the live atlas. |
| `npm run audit:world` | Runs `scripts/audit-world-reconstruction.mjs` over both candidate snapshots. Fails on structural violations: malformed snapshots, revision or inventory mismatches, missing building status/reason, invalid height provenance, graph/report count drift, coverage accounting errors and audit errors. Prints admission blockers without claiming release readiness. |
| `npm run audit:world:release` | Runs the same audit with `--release --variant all`. Fails while any variant has any admission blocker, overlap conflict, unresolved turn, height provenance error or audit/pavement error. |
| `node --test tests/world-reconstruction-gates.test.mjs` | Fixture and real-snapshot gate tests for the audit script and contract docs. |

### Road conflict inspector

Run `npm run curate:world` and open `/scripts/world-review/index.html` on the Vite development server. Select a variant and search by building name, source ID, or road name. Notes are local review evidence. Only revision-checked decisions in the curation book can alter the next candidate.

Orange shows the footprint intersecting ground carriageway polygons. Dark red shows the part inside the widest applicable vehicle body on each straight approach. The test uses the simulation half-widths, lane direction, vehicle access and separate connected intersections. A junction patch key includes its vertex, use and elevation class. Never treat the architectural style field `st` as clearance evidence.

Use the vehicle filter to prioritize conflicts. Inspect station platforms, canopies and other potentially elevated structures in section before approving a correction. The 2D test cannot certify support-column clearance, ramps, turning paths or the articulated rear sweep. The audit checks review counts, source revisions, footprints, owners and lane dimensions against the serialized candidate. A successful audit still requires a separate release check.

## Release status (snapshot of 2026-12-23)

Numbers below come from the generated candidate snapshots in `.cache/world-review/`. They record the honest baseline, not a claim of release readiness. **The live atlas remains authoritative and `npm run audit:world:release` is red.**

| Metric | Core candidate | Canonical candidate |
| --- | --- | --- |
| Source buildings -> accepted (rejected) | 108,389 -> 108,095 (294) | 112,890 -> 112,430 (460) |
| `Verified` / `Corroborated` | 2,996 / 2,502 | 2,989 / 2,521 |
| `Inferred` / `Delegated` | 97,095 / 4,969 | 101,243 / 5,078 |
| `Conflicting` / `Uncertain` / `Invalid` | 498 / 12 / 23 | 535 / 11 / 53 |
| Roads | 23,171 | 23,166 |
| Turns / unresolved / shared segments | 213 / 0 / 0 | 215 / 0 / 0 |
| Overlap confirmed / additional / small / errors | 470 / 8,528 / 7,388 / 0 | 504 / 9,019 / 7,832 / 0 |
| Projected straight-lane intrusions, including possible vertical crossings | 1,244 | 1,279 |
| Pavement errors | 0 | 0 |
| Coverage rejected records | 309 | 505 |
| Generated non-building entities | 2 (`monas_pelataran_ring`, `monas_west_arm`) | 2 |
| Height provenance blockers | 45,683: 12,310 `missing_procedural_estimate` + 33,373 bare `hs:2` (320 upgraded via Overture exact/floors evidence) | 108,713: 92,030 `legacy_compact_height_unprovenanced` + 12,309 `missing_procedural_estimate` + 4,298 heuristic + 76 conflict-repaired levels |

Open blockers before any cutover:

1. Resolve or exclude every `Conflicting`, `Uncertain` and `Invalid` building through reviewed decisions with evidence.
2. Close the confirmed and additional road overlap findings and prove the turn graph against route parity.
3. Replace or explicitly accept legacy/heuristic height provenance before treating candidate heights as promotion-grade.
4. Align the expansion compilers with the core `hs` mapping before expansion rows enter a candidate.
5. Freeze the baseline, pass the validation matrix, and run a pilot block with route parity before any live atlas replacement. Citywide physical destruction remains unverified.

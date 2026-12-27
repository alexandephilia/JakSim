# World reconstruction and contract gates

Status: verified 2026-12-22 on uncommitted working tree at HEAD `cac4760`. Runtime cutover is deferred and unverified; the live atlas remains authoritative.

Evidence: `npm run audit:world` exited 0 (structural pass, 181,862 blockers reported) and `npm run audit:world:release` exited 2 on fresh `.cache/world-review/` snapshots. Focused tests `tests/agents-constitution.test.mjs`, `tests/world-reconstruction-gates.test.mjs`, `tests/world-curation.test.mjs`, `tests/osm-quarantine-and-perf-purge.test.mjs`: 33/33 pass.

## Authority and documents

- `AGENTS.md` is the constitution and router (budget `<= 16 KB` in `tests/agents-constitution.test.mjs`). `CLAUDE.md` stays deleted.
- `docs/jaksim-contract.md` is the canonical experience/engine contract. `docs/cinematic-miniature.md` is only a compatibility pointer.
- `docs/world-reconstruction.md` is the geography authority: four layers, snapshot schemas, classification statuses/reasons, height provenance and migration gates.
- `docs/simulation-architecture.md`, `docs/world-reactivity-architecture.md` and `docs/disaster-contract.md` link to the canonical contract. README overview image is `docs/screenshots/jakarta-sandbox-world-overview.jpg`.

## Candidate data flow

- `scripts/curate-world.mjs` invokes `scripts/compile-parcels.mjs --candidate --if-stale` and writes `.cache/world-review/{world,coverage,curation}{,-canonical}.json.gz`. It never overwrites `public/compiled/`.
- `curation` keys: `report`, `inventory`, `graph`, `atlas`, `audit`, `q`, `footprints`. `inventory` joins world rows with `id` to `coverage.revisions[index]` and building decisions.
- `scripts/world-compiler/curation.mjs` enforces decisions (`world-curation/decisions.json`, `version: 1`): `id`, `k` in `r|b|a`, `reason`, 64-hex `expected`, `action` in `exclude|reshape|sourcePart`, protected-owner checks and stale-target failure.
- Accounting invariant from `scripts/compile-parcels.mjs`: `source = retained + rejected` and `accepted = retained + generated` (`generated` rows are listed in `generatedIds`).

## Audit gate

`scripts/audit-world-reconstruction.mjs` (wired as `npm run audit:world` and `npm run audit:world:release`, also in `npm run check`):

- Exit 1 for structural violations: missing snapshot, revision/inventory mismatch, missing or unknown building status/reason, invalid ring/height/`hs`/`heightSource`, road geometry/zero-length segment, report vs graph drift, overlap/pavement/audit errors, accounting errors.
- Exit 2 in `--release` mode while blockers remain: `Conflicting`, `Uncertain`, `Invalid`, `Duplicate` buildings; confirmed/additional overlaps; shared road segments; unresolved turns; estimate-only height provenance.
- Building statuses/reasons live in `scripts/audit-osm-quarantine.mjs` (`classifyOsmBuildings`). Admission labels: Approved (`Verified`, `Corroborated`, `Inferred`, `Delegated`), Needs review (`Uncertain`, `Conflicting`), Rejected (`Invalid`, `Duplicate`).

## Baseline snapshot (2026-12-22)

- Core: 108,389 source buildings, 108,368 accepted, 21 rejected; Verified 2,997, Corroborated 2,462, Inferred 94,143, Delegated 4,969, Conflicting 3,575, Uncertain 12, Invalid 210; 23,172 roads; 213 turns, 0 unresolved; overlaps confirmed 1,762 / additional 7,323 / small 7,389 / errors 0; 4 shared road segments; 46,064 height blockers.
- Canonical: 112,890 source buildings, 112,872 accepted, 18 rejected; Verified 2,990, Corroborated 2,480, Inferred 98,203, Delegated 5,078, Conflicting 3,714, Uncertain 11, Invalid 396; 23,169 roads; 215 turns, 0 unresolved; overlaps 1,834 / 7,790 / 7,835 / 0; 14 shared road segments; 109,153 height blockers.

## Height provenance

- Core `hs` mapping (`src/world/buildings/osm-buildings.js`, `src/ui/camera-picking-hud.js`): `0` exact OSM height, `1` levels-derived estimate, `2` legacy/heuristic/procedural estimate, `3` curated bespoke override. Explicit `heightSource` takes precedence. `scripts/compile-parcels.mjs` `canBindOvertureHeight` never overwrites `exact_osm_height`, `verified_overture_height` or `curated_bespoke_override`.
- Canonical baseline carries 92,285 `legacy_compact_height_unprovenanced`, 4,454 `heuristic_type_area_estimate`, 12,338 `missing_procedural_estimate` and 76 `inferred_osm_levels_minlevel_conflict_repaired`; these are blockers, not surveyed evidence.
- Confirmed gap: `scripts/compile-fusion-expansion.mjs`, `scripts/compile-fusion-expansion.py` and `scripts/expand_jaksel_osm.py` use `hs: 2` for a height tag, `hs: 1` for levels and `hs: 0` for fallback, opposite to the core mapping. Align before expansion rows enter a candidate. Candidate snapshots do not flag expansion rows separately; verify geometry bounds before assuming none are present.

## Confirmed mistakes and prevention

- Do not put candidate snapshots under `public/compiled/candidate/`; actual path is `.cache/world-review/` (gitignored).
- Entity accounting is `source = retained + rejected`, not `source = accepted + rejected`; generated rows add to `accepted`.
- Never claim candidate release readiness or runtime cutover. Cutover waits for frozen baseline, cleared blockers, validation matrix, pilot block and route parity.
- Repo-wide `diorama` rename (package name, UI strings, source comments) is undecided and not required by contract gates.

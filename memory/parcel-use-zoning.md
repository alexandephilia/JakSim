# Parcel Use, Destination Semantics & Motorized Incidence

Status: verified 2026-12-22; runtime and audit landed, parcels binaries not regenerated.
Evidence: `scripts/audit-parcel-use.mjs --strict` core/canonical 0 mismatches, 0 conflicts, 0 excluded-as-destination; `tests/parcel-use-zoning.test.mjs` 7/7; focused suite 75-76/76 serial (only traffic/peds wall-clock thresholds flake under host load >14; isolated run passes: traffic median 8.65 ms, peds 3.47 ms/tick).

## Decisions

- Excluded shells stay in `MODB` for collision/rendering but never become destinations or population sources: parking, canopy (`roof`, `rf=2`, `KANOPI`), utility/incomplete, `HELD`, `ANCILLARY`. Registry records `excludedParcels`; `population-field` reads `registry.items`.
- Evidence order: structural exclusion -> explicit OSM `t` -> `civicKind` campus/school -> tenant/name/height. Office/bank and `transportation` name heuristics use the shell's own `n`, not the parcel tenant `placeName`. Campus `civicKind` 9 outranks sub-unit names like `SMAK ...`; church `civicKind` 11 stays `civic`.
- `queryBuildingSemantics(..., ownerOnly=true)` is used whenever an affordance has an `osmId`; a 34 m POI cannot supply identity, name or hours for a mapped shell. Area queries without `osmId` keep proximity lookup.
- `canonicalVenueKind` normalizes venue vocab on insert and lookup; `pickVenue` has no cross-kind fallback and skips closed venues.
- Vehicle portals use `drivewayUse`; `civicKind` 11 is not a terminal. Short service portals require one legal host mouth, legal access/width and obey one-way direction.
- `compile-parcels.mjs` street incidence uses `groundMotorWay` (same predicate as runtime junction pins); footways stay in the frontage grid with `PED_ONLY` access.

## Verified numbers

- Core 108,368 buildings; 9,931 excluded (held 4,963, ancillary 4,532, canopy 229, utility 162, parking 45). Canonical 112,872; 10,147 excluded (5,072 / 4,620 / 233 / 175 / 47).
- POI within 34 m of unmapped shells: 5,704 core (retail 2,027, office 1,214, civic 957, school 693, park 347, dining 326, hotel 140), 5,740 canonical. Before owner isolation these inherited unrelated roles (e.g. The City Tower ICBC -> school).
- Motor-only incidence: core junctions 15,637 -> 13,698 and dead ends 6,815 -> 5,593; canonical 16,761 -> 14,468 and 5,504 -> 4,599.
- Native browser reload on `:8387`: 19.7 s boot, 0 console errors, 1,400 peds / 1,075 moving in sampled frame.

## Limits

- Both parcel candidates were rebuilt and passed `audit-parcel-use.mjs --candidate --strict`; live binaries unchanged. See `docs/parcel-use-zoning.md` for frontage reasons, denominator changes and remaining runtime corridor differences.
- Generic `t=commercial`/`t=retail` shells still let tenant `placeName` refine venue kind (289 core shells differ from tag-only baseline).
- Full `npm run check`, world release gates and compiled `placeName` reassignment audit remain outside this pass.

# Research Dossier: <Site / Complex / Corridor Name>

- **Slug / Module**: `src/world/landmarks/<slug>.js` (owner bundle: `stage1-{central|west|south}.js`)
- **Fidelity Tier**: `A | B1 | B2 | C`
- **OSM IDs**: `w...` (buildings / `building:part`), `w...` (roads / paths / areas / water)
- **JakSim Coords (m)**: `(cx, cz)`
- **Target Period**: `YYYY-MM` (note any renovations if older and newer photos conflict)
- **Inspection Commands Run**: `node scripts/who-owns.mjs ...`, `node scripts/inspect-zone.mjs ...`

## Source Ledger

Status tags: `VERIFIED` (multi-source or authoritative record), `OBSERVED` (directly visible in image), `INFERRED` (deduced from proportions/context), `UNKNOWN` (unseen or blocked; do not fabricate).

| # | Source | Viewpoint | Date | URL / Reference | Status | Key Observation |
|---|---|---|---|---|---|---|
| 1 | Local OSM atlas | plan / metadata | - | `world.json.gz` / `world-canonical.json.gz` | `VERIFIED` | Footprint, `building:part`, holes, road widths |
| 2 | Google Maps Satellite / Esri | `plan` / `oblique` | `YYYY-MM` | `<url>` | `OBSERVED` | Roof layout, courtyard voids, setbacks, paving vs turf |
| 3 | Google Maps Street View / Mapillary | `street-N` | `YYYY-MM` | `<url>` | `OBSERVED` | Bays, floor count, canopy, curb cut, signage |
| 4 | Google Maps Street View / Mapillary | `street-E/S/W` | `YYYY-MM` | `<url>` | `OBSERVED` / `UNKNOWN` | Side/rear elevations |
| 5 | Places photos / Official / Architect | `rooftop` / `courtyard` | `YYYY-MM` | `<url>` | `OBSERVED` / `UNKNOWN` | Inner court, terrace, pool, exact height, logos |

## 6-Scale Sign-Off Table

Every row is mandatory. If a feature genuinely does not exist (e.g., single-massing building or open lawn), write `N/A` or `open/clear (verified on satellite)` explicitly.

| Scale | What Was Observed & Built (or `N/A` / `open`) | Ground / Roof / Hole Classification | Source # & Status |
|---|---|---|---|
| **1. Object** (massing, bays, recesses, 5th facade, 3D signage) | | Roof: `occupied | mechanical | pitched | mixed` | |
| **2. Property / Parcel** (frontage, setback, apron, parking, gate, `pos satpam`, curb cut) | | Surfaces: `asphalt / paving / turf / open` | |
| **3. Environmental** (terrain, drainage, 3-layer vegetation, complementary elements, utilities) | | Tree clearance `>= 1.30 m` trunk + crown | |
| **4. Complex** (podium-tower, open-air atrium/courtyard, terraces, skybridges, vertical circ.) | | Open voids / holes preserved: `yes | N/A` | |
| **5. Corridor & Network** (street cross-section, junction, JPO, halte, rail/toll TOD link) | | Curb-to-door flow wired: `yes | N/A` | |
| **6. District** (morphology, regional grammar, shared-kit upgrades) | | Reusable lib updates (if any) | |

## Simulation Affordances & Portals

- **Semantic kind**: `AFF_...` (provenance: `verified | named | simulated`; Tier A never `simulated`)
- **Portals / access**: pedestrian entrances, drop-off / porte-cochere, parking gate/bays, transit links (note if ground-level vs elevated/underground)
- **Outdoor / rooftop zones**: accessible terraces, courtyards, seating, lawns (or `none`)
- **Tenants & logos**: verified tenants only on Tier A; note `public/logos/<id>.png` or `realworld-registry.js` slot and `signRenderMode`

## Conflicts, Gaps & Unseen Elevations

- List any conflict between drawings, older photos, and newer imagery, plus which date/source wins.
- List any unseen rear/side/rooftop elevation kept as conservative `UNKNOWN` massing (and whether a user screenshot is requested).

## Verification Log

- **Math gate**: `npm run check` (`pass/fail`), per-site test `tests/<slug>.test.mjs`, `runGeoAudit` defects (`0`).
- **Views inspected** (`window.__inspectTarget` / `__setArchDebugMode`): `clay`, `normals`, `audit`, `plan`, `obliqueNE`, `obliqueSW`, `grazingN/E/S/W`, `rooftop`, `courtyardUp` (day / rain / night).
- **Temp screenshots cleaned**: `yes` / `no` (not rendered).
- **Honest status**: `Written, not rendered | Compiled, not visually inspected | Rendered, not compared with references | Visually inspected from listed views | Verified against stated sources`.

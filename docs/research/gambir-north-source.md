# Gambir northern source: survey extent, not a placement permit

**Current runtime:** Both active atlases use the original world slab `[-4450,-1985,1185,7150]`. The northern packs are archived. The normal compiler only reads the in-bounds Stasiun Gambir passage and its two tagged approaches, plus source-backed placement/usage metadata where a matching entity is already active. The northern RDTR supplement is not loaded.

The archived full-district experiment used the official DPMPTSP six-kelurahan boundary (source URL and snapshot in `src/world/gambir-admin-scope.js`). The original compact source files remain immutable. The experimental extra 1.80 km² was the administrative geometry minus the old slab, NOT the northern envelope rectangle. Only that experiment's ground/bake/camera envelope extended to z=-2719. These are OSM footprints/ways, not surveyed cadastral property boundaries.

**Inputs.** Geofabrik Java OpenStreetMap snapshot (2026-12-08; OpenStreetMap contributors, ODbL); local complete-ways Gambir source extract SHA-256 `06ea923b41107d5ada0a068644185d0232e78c56dcd8febe9202abc6198245ba`. The six official ward rings are vendored at `src/world/data/gambir-admin-wards.json`. Generate using a complete-ways extract covering the entire district; keep the dated PBF, not a live Overpass response. Runtime and regular builds never fetch map data.

    uv run --no-project --python 3.12 --with osmium==4.4.0 --with shapely==2.2.0 python scripts/compile-gambir-source.py PATH_TO_GAMBIR_20261208.osm.pbf
    node scripts/compile-world.mjs --if-stale
    node scripts/compile-world.mjs --canonical --if-stale
    node scripts/compile-sites.mjs
    node scripts/compile-sites.mjs --check
    node --test tests/gambir-north-source.test.mjs

Both compact additions are checked in under `public/data/gambir-north-{core,canonical}.json.gz`; the build checks the decompressed base input SHA before applying the station exception. Unit tests exercise the archived full merge in memory; the commands above rebuild only the active slab. On a changed source edition, review the geometry and holds instead of bypassing the hash. The experimental `--expanded` historical compiler is not a selected user entry point and is unchanged.

**Seams and restraints.** Old rings are unioned with their own OSM northern continuation; fractional intersection points are allowed to retain the entire old shape. Lines keep all existing vertices, in order. An older noncoincident seam may only bridge via actual intermediate geometry on the same source way, within the ward, no doubling back over the existing line. District-boundary rounding is on the existing 0.5 m grid. An unresolvable seam is held, never bridged to whatever nearby road looks plausible. Missing source-ID controls at Gambir Station are limited to the mapped opening and customer approaches; they grant no public motor traffic right. Mapped pitch sports are carried through as explicit tags. No ecological grid, inferred tree row or decorative asset is added by this source supplement. Other existing ownership guards still decide whether a record should be displayed.

**2026-12-21 checks.** 5,961 building-tagged OSM IDs wholly outside the former slab appear on each atlas after this addition. The public source census counts 2,890 in Duri Pulo, 1,587 in Kebon Kelapa and 1,484 in Petojo Utara. Differences from total additions reflect seam straddlers, variants with different old inputs, and other OSM record kinds. Core source adds 6,063 `b` records; canonical 5,965. No old primary polygon area or old transport vertex sequence is removed by the supplement; previous curated drops stay in force. On the northern compact b/part cohort, 5 heights come from an OSM height, 140 from storeys and 5,922 from type/size priors. A footprint or a mapped service line does not validate building height, facade, rooftop, entrance direction, gate hours, or private parcel limits in the real world.

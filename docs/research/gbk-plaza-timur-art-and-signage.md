# GBK Plaza Timur public art, paving and Pintu 7 signage

- **Modules:** `gbk-plaza-timur-site.js`, `gbk-plaza-timur.js`, sections B/F/G in `gbk-precinct-detail.js`; existing South GBK venue/road owners.
- **Fidelity / coverage:** public realm reconstruction; GBK sports complex retains evidence-bound Tier A building registrations. Site camera: XZ -2450,3868 (axis) and -2078,4246 (Pintu 7 vicinity).
- **OSM:** w555901293 (Jalan Plaza Timur), w555817842 (outer cycleway), w167044070 (side walk); Pintu 7 service links w1109613965/66 and the crossing w458033708.
- **Target period:** December 2026 representation; actual image dates below. `who-owns.mjs --gaps`, `who-owns.mjs --module gbk-precinct-detail.js`, `inspect-zone.mjs --bbox -3450,3100,-2140,4640`; direct dual-atlas records.

| # | Source | View/date | Status | Observation |
|---|---|---|---|---|
| 1 | Both native compiled atlases | Plan / checked 2026-12-19 | VERIFIED in model | Existing through pedestrian carrier and adjoining routes; no graph rewriting. |
| 2 | [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer) | Ortho, 2024-11-23, Vivid Advanced WV02, 0.5 m; stated 8.47 m horizontal accuracy | OBSERVED | Two rows of six circular bases; quiet canopy belts; long transversely banded paving. Paired anchors traced to the native road datum; exact surveyed sizes unknown. |
| 3 | [Thinking*Room, with Han Awal & Partners and MALKA Metalworks](https://www.behance.net/gallery/107018651/Athlete-Sculptures-at-GBK-Stadium) | Installed project, 2018; scaled elevations, site photos | VERIFIED / OBSERVED | 12 bronze-finished tri-fold athlete plates, 3.5–6 m, rising toward stadium; cutouts and intentional shallow bowl-like bases. Independent simplified silhouette readings, not survey of each artwork or reproduction of exact textile/pattern. |
| 4 | [Setneg / PPKGBK](https://setneg.go.id/baca/index/ornamen_olahraga_berpadu_seni_dan_budaya_indonesia_di_gbk), [official runner sculpture image](https://cdn.setneg.go.id/_multimedia/photo/20190409/4413WhatsApp_Image_2019-04-09_at_15.21.02.jpeg), [operator axis photo](https://gbk.id/upload/1650343569-outdoor%20venue%201.jpg) | Ground, 2019 and undated operator gallery | VERIFIED / OBSERVED | Tan/stone paths; sports art rather than planted trees in 12 bases. No photographed pair of rectangular pools or giant GBK slab in this axis. Other plazas' structures are not relocated here. |
| 5 | [Ade Maulana Aji photo, Pintu 7](https://www.shutterstock.com/image-photo/jakarta-indonesia-december-7-2025-red-260nw-2720842307.jpg); [current GBK operator insignia](https://gbk.id/petagbk), inline header SVG title `logogbk` | Street, 2025-12-07 / operator inspected 2026-12-19 | OBSERVED | Thin sign body with red side, diagonal red-grey field, number 7, MASUK/ENTRANCE and a small logo. Cabinet width/height and mounting setback modeled, not measured. Only the operator's branding graphic is shipped; photographs are visual references, not textures. |
| 6 | [Lim et al., 2025, field photos Figs.1–3](https://ejournals.umn.ac.id/index.php/FSD/article/download/4193/1731/19091#page=3) and [Tenggara operator photo](https://dev-reservation.gbk.id/uploads/images/venue/venue_58.jpg) | Ground visits 2024–25 / public gallery | OBSERVED / UNKNOWN | Real sign designs differ. Red direction fingerpost photographed toward Istora/Tenggara but exact mount not established. Three previous 4.2 m bare GBK slabs not corroborated; remove instead of relocating a different sign. A student rebranding proposal is not evidence of installation. |

## Six scales

| Scale | What was built | Classification | Evidence |
|---|---|---|---|
| Object | 12 individuated, folded, closed bronze-finished silhouettes with true apertures; separate segmented face of the Pintu 7 cabinet and the operator mark. | Sculpture / printed facility ID on modeled cabinet | 2–5 |
| Parcel | Paved pedestrian wings meet the unchanged native footway; concrete-edged bed supports each sculpture. Remove two speculative pools and two permanently modeled Rombong kiosks with no anchored tenancy evidence. | Paving, low rim, turf; no new forecourt parking | 1–4 |
| Environmental | Canopy stays outside measured walk/pedestal exclusions; side lamps calibrated as approximate and generic poles suppressed on the custom section only. Drainage location and private gate instrumentation unknown. | Canopy, planted beds, open walk | 2–4 |
| Complex | Separate layout between stadium edge and east venue/walks. Existing Aquatic building, crossing and parking owners untouched here. | Outside / open | 1–4 |
| Corridor | w555901293 retains ownership at center, native pedestrian route and mapped connecting cycleway untouched. Pintu 7 sign vetoes a footway/drive overlap. | Native network; no inferred admission policy | 1, 2, 5 |
| District | Plaza Timur, Tenggara and Utara fabricated generic slabs removed. Distinct art remains distinct; no standardized decoration added. | Shared PBR/cabinet utilities | 3–6 |

**Affordances and gaps.** The modeled axis remains walkable through existing atlas links. Sign does not imply that a gate is open to visitors today. Exact sign coordinates, display texts below the observed area, identities of the twelve silhouettes by location, complete Wastra motif, and any exact Rombong locations are not surveyed. Unverified neighboring directional signage is not newly placed; preexisting empty cabinets outside the corrected subject remain out of scope.

**Verification.** `node --test tests/gbk-plaza-timur.test.mjs`: both atlases, actual sculpture submissions, no crossing the native walk, distinct silhouettes, no duplicated triangle faces. No external artwork photos retained in runtime.

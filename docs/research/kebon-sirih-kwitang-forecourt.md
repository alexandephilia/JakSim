# Kebon Sirih by the elevated KRL: Kwitang camera forecourts

- **Owner:** apartment-yard pass in `src/world/buildings/tpu-rth-kits.js`.
- **Scope:** `w506380007`, `w483365888`, and `w483365886`; existing camera `555,-67,10,2.55,0`. The frame points toward Kwitang; the affected frontage is on the Kebon Sirih side. This is a narrow admission correction, not a cadastral reconstruction.
- **Observed render:** the two bright rectangles in the same 900×600 A/B pose project to approximately `[580,-78]` and `[540,-79]`. Their pale deck, miniature white canopy and white MPV are the corresponding generated tall-apartment yards, not surfaces reported in the atlas. A source-row replay can instead select adjacent `w483365886` as a reserve candidate when intake/claims are ordered differently; its north patch is likewise unsupported. All three source buildings remain.
- **Local source:** `scripts/who-owns.mjs`, `scripts/inspect-zone.mjs`, and the shipped default and canonical atlas. Each source records the building footprint and an estimated height, not a boundary, pool, canopy, visitor parking, or lobby entrance. `w483365887` is the preserved ruko Kedai Pelangi, not a yard owner. Both atlases retain `w755769006` (Jalan Kebon Sirih), `w654671456` / `w1107190588` (Jalan Srikaya 2 in canonical), and existing service roads. The default atlas separately records `w487370072`, the real RPTRA Kebon Sirih; this patch does not change park admission in either version.

| Source | Status | Observation |
| --- | --- | --- |
| Esri/Vantor WorldView-2, [northwest](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/271165/417729), [northeast](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/271165/417730), [southwest](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/271166/417729), [southeast](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/271166/417730) | OBSERVED, 2025-07-21; 0.5 m source resolution, metadata estimates 8.47 m positional accuracy | Road-edge approach and paved/car-side strips, with tree cover and KRL shadow. No support for two identical swimming-pool compounds. Shade/resolution do not establish stall striping or exact curb or threshold geometry. |
| [Google Maps satellite](https://www.google.com/maps/@-6.183014,106.832536,180m/data=!3m1!1e3) and [Street View link](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-6.18278,106.83254) | UNKNOWN for detailed current ground geometry | Not independently available in this pass; no unseen gate or enclosure modeled. |
| [Beritajakarta RPTRA photo report](https://m.beritajakarta.id/potret-jakarta/album/3640/rptra-kebon-sirih-siap-diresmikan) | VERIFIED separate RPTRA facility | The project report identifies RPTRA Kebon Sirih as a discrete public space, not the apartment-yard compound. |

| Scale | Decision |
| --- | --- |
| Object / building | Keep shells, roof geometry, elevations and named tenant IDs unchanged. |
| Property / parcel | Hold only the inferred duplicate pool/sports/yard assembly of the three source hosts. Keep existing parcel and public surfaces; no replacement slab, invented booth, copied parking or new driveway. |
| Environmental | Remove synthetic pavilion, associated seats/vehicles and generated area cover together. Retain existing terrain, actual planting and grade. |
| Complex | No verified shared residential pool or common access relationship modeled. |
| Corridor & network | Keep existing Kebon Sirih, Srikaya and service ways. Do not publish the fake courtyard walk surface or pool/court affordance. |
| District | No global property placement, shape, road routing, street material or park ownership changes. |

Verification: two native atlas fixtures through the real macro entrypoint; the
false yard is withheld with all its generated geometry and anchors, even if the
old clearance probes would have accepted it. No production atlas regeneration.

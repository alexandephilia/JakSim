# Kebon Sirih: two sides of the elevated railway

**Extent:** the public streetscape between Jalan Medan Merdeka Selatan, Jalan M.I. Ridwan Rais and Jalan Kebon Sirih; cursor −6.18125, 106.83192. The cursor lands in the rail corridor, not at the centre of a single parcel. Sim origin / q come from each atlas. Target Dec 2026, but not presented as a 2026 survey.

**Owner:** `monas-ring-outer-blocks.js` registers six host callbacks, with the physical builders in `kebon-sirih-rail.js`. Expanded/canonical: west parking w492896438, long and articulated southern wings w483365953/w483365951, Plaza Pupuk Kaltim w483365954 and low companion w483365955; east Wisma Alia w483365944. No overwrite of the existing Chancery, rail deck, JPO, terrain or transit source.

## Source ledger

- **Verified, plan**: local OSM atlas and its compiled expanded and canonical records (q = 0.5 m). `inspect-zone --bbox 315,-368,605,-100` and `who-owns` for the parking structure, Plaza Pupuk Kaltim and Wisma Alia. OSM identified a parking structure, not an office. The narrow parcel on the other side of the rail has service ways w1052907034 / w1052907035; those roads, and their existing connectivity, are authoritative. An old tenant name in the raw map did not describe all seven floors.
- **Observed, overhead**: [Esri World Imagery, actual extent](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=106.83015,-6.18285,106.83320,-6.18005&bboxSR=4326&imageSR=4326&size=915,840&format=jpg&f=image). Identify at 106.83235,−6.18195: Vantor Vivid Advanced, **2025-07-21, 0.5 m**. Pale uninterrupted roof alongside the track versus previous dark roof and conjectural PV/HVAC. Compound of two partly separated warm/light roofs in the southwest; independent glazed block with lateral light roof fields, central raised strip, paved margins and groups of canopy trees on the other side. Image used only as a design reference, not shipped as an asset.
- **Verified, west parking use**: [project design team Spacesmith](https://www.spacesmith.com/united-states-embassy-compound-jakarta). Visible exterior silhouette only; no representation of private routes, internal operations or security infrastructure. No claim that this is a public car park or consular office.
- **Verified, west office identity**: [Pupuk Kaltim gallery and representative office](https://pupukkaltim.com/id/p/gallery), [KIE contact](https://kie.co.id/contacts-kie/). No. 6A, Kebon Sirih; the Bontang KIE office photo is **not** the Jakarta building. Adjacent wings are left unnamed: only their footprints and roof fields are asserted.
- **Verified, east office identity**: [Rucika](https://www.rucika.co.id/hubungi-kami/) confirms its main office on level 7, [Dusaspun](https://www.dusaspun.com/contact/) confirms level 5. Neither name implies the company owns the whole parcel.
- **Observed, commercial street façade**: [SGPC’s own exterior photograph](https://setiapgedung.id/wp-content/uploads/2023/07/19238317716_71b9e2467f_h.jpg), [firsthand photo and historical profile](https://setiapgedung.id/2023/07/wisma-alia-ridwan-rais.html) published 2023, updated Apr 2026. Seven floors; deep cool blue glass/opaque spandrel bands, pale horizontal aluminium, RUCIKA letters high on the public face. The minor historic oval and any newer co-brand were not reproduced without verification. Google Maps satellite not accessible in research browser; current Street View from all sides was not independently verified. Rear entrances, tenant signs and parking rows not inferred from the photo.

## Six scales

| Scale | Resolution | Evidence / uncertainty |
|---|---|---|
| Object | Seven-floor Alia, dark blue spandrels, two light roof fields and a raised strip; a single physical RUCIKA sign on a supported mounting. Garage exterior slabs, pale lid, no fake PV. Named west plaza and low adjoining wing, two darker west roofs. | Photo, operator, OSM, aerial; colour, height in metres, glazing module and parapet heights estimated. Not a brand vector survey. |
| Parcel | Two modest paved strips terminate before the **existing** service drive, rather than duplicating it. No guessed rows of cars or public parking entrances. | Atlas + aerial. Exact parking orientation and thresholds not demonstrated. |
| Environment | Eleven native-tree candidates across both sides, clustered on observed green verges rather than filling every open area; tree visibility remains subject to the global native filters. | Canopy character from aerial; species/count/spacing estimated. |
| Complex | The articulated west footprint and its intervening spaces remain open. One roof owner per host. No guessed skybridges/internal access. | Both atlas footprints + imagery. |
| Corridor | Original elevated rail, at-grade approaches, busway and intersections retained. No new crossing/garage path under the rail; private parking does not become a routable shortcut. | Existing topology. Regression checks test tree clearance versus road, rail and building edges. |
| District | Office cluster and service parking read differently from the separately treed mixed parcel; small/uncertain mapped footprints retained. | Current operators + local maps; excluded properties were not rebranded. |

## Verification

`node --test tests/kebon-sirih-rail.test.mjs`: eight checks on production builders / both compiled mapped atlases, including road clearance for the two aprons and roof containment. Local Chrome: isolated source preview on expanded and canonical, six matched views (overview, both frontages, garage, railway and night) and 42 pan/rotate/zoom steps on each. All six curated owners present in the runtime, both atlases HTTP 200, no WebGL errors, page errors or context loss. Native trees and public drives are unchanged systems; this was not a transit-lifecycle or physical-iPhone test. Vite production build passed without replacing the user's existing dist.

Combined focused and neighboring suites: 29/30. The older Monas source-scan test expects SMPN 4's 'w155110690' registration literally inside monas-ring-outer-blocks.js. The existing Perwira owner registers it in perwira-canal-buildings.js; the mismatch predates this change. 

The first integrated local boot failed in a concurrent traffic refactor (`ReferenceError: em is not defined`). That refactor is not part of the parcel patch. No traffic edits, staging, commit or publication as part of this task.

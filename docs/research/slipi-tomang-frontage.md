# Slipi–Tomang north — S. Parman, Twin Plaza to Harapan Kita

20 December 2026. The HUD cursor is −6.18345, 106.79786; it is not the
centroid of the complex. Traced hosts in both atlases, using
`scripts/who-owns.mjs` and `scripts/inspect-zone.mjs`.
Niche exact heights, current occupancy and plot lines were not surveyed.

| Scale | Evidence and model decision |
|---|---|
| District | Jl. Letjen S. Parman/ frontage east of the toll lanes; the hospital and business parcels have separate approaches. Street, Busway, sidewalks, rail and vehicle graph were not redrawn for visual convenience. |
| Parcel | Aerial and street photo show a green fenced tract between Panin's façade and the public road. Panin has the mapped southern driveway triangle. No office-block infill in that grass, no fake parking or new drive connection there. Bank uses a compact ground-level canopy. Twin Plaza keeps the north/rear drive and street setback; no invented pool or podium connecting towers. |
| Environment | Restore a grass/paving/palm/shade transition at existing open yard edges, keep native tree registration, allow mature tree groups to follow the aerial canopy. Selected model anchors are checked against raw mapped roads and building rings. Their placement and species are approximate. |
| Street/parking | RSAB's West parking has long north–south parking rows in aerial. Park only in rectangles inside the existing service aisles (not the former 'East–West' parking-and-planter pattern); markings/number of spaces and occupancy are model estimates. Removed two fabricated barrier/booth lines rather than perpetuate wrong access. |
| Buildings | `w122159970` office wing and `w122160058` hotel wing are Twin Plaza at Kav. 93–94, not Barito's Kav. 62–63 complex. Both have white wall fields and a red-to-violet progression of narrow solid ribbons; each maintains its own plan profile. `w122159934` CCB, `w500574525` Amaris and `w122159891` Panin each have separate, distinct profiles. Eleven low rear houses keep their mapped footprints and individually classed pitched/terraced roofs, not fabricated business identities. No claim of a precise survey across the entire area, and distant buildings outside the visible near-block scope are unchanged. |
| Details | Modeled Panin's ramped stone crown, green-blue reflective glass, small planted grounds and PaninDai-ichiLife raised letters in red/blue; Twin Plaza hotel entry letters, and a CCB blue square-notched coin emblem sculpted from the owner mark with a separate raised black wordmark at entrance. Amaris got four colored diagonal joints on its white endwall, dark AC trays and a restrained name. Exact marks and placements inferred from sources (Amaris & CCB placement is an estimate; CCB Chinese secondary copy not modeled). |

## Source ledger
- [23 Nov 2024 Esri World Imagery frame](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=106.7954,-6.18503,106.79924,-6.18165&bboxSR=4326&imageSR=4326&size=1110,980&format=jpg&f=image):
  identify at the supplied cursor returned 0.5 m imagery, stated positional
  accuracy 8.47 m; roof relief shifts tall volumes, so use local footprints and relative roof forms.
- [Google Maps pin for the frame](https://www.google.com/maps/@-6.18345,106.79786,305m/data=!3m1!1e3), location reference. No independent fresh 2026 Street View capture established.
- [Archived hotel-supplied exterior via Agoda](https://pix10.agoda.net/hotelImages/443/443853/443853_17021413450051017481.jpg?ca=6&ce=1&s=1024x768):
  actual narrow colored trim and the rounded southern crown. Do not infer current hotel
  operation from historical photos or templated booking portals. [Owner and operator handover statements, 2019](https://traveltext.id/2019/02/21/adonara-group-kelola-twin-plaza-hotel-office-tower/) confirm both use types.
- [Santika, official Amaris Slipi](https://www.mysantika.com/indonesia/jakarta/amaris-hotel-slipi) confirms Kav. 92A. [Hotel-supplied street exterior](https://images.trvl-media.com/lodging/46000000/45640000/45637100/45637012/c8f0eb4a.jpg) shows white and black trays on the side, four folded colored channels on the street end, and narrow frontage. It also shows the Twin and CCB profiles sharing the block edge.
- [CCB branch list](https://bankccbi.co.id/branches) identifies KCP Slipi at Kav. 92. [CCB's official logo](https://bankccbi.co.id/images/ccbi-logo.jpg) informed two separate relief shapes and separate text. The bank's public-exposure PDF shows the institutional lettering but may show another branch; don't claim exact onsite lettering dimensions.
- [Panin Dai-ichi Life contact](https://www.panindai-ichilife.co.id/id/kontak-index), [name/brand in 14 September 2026 report](https://panindai-ichilife.co.id/index.php/id/laporan-keuangan/download/189#page=1). [May 2024 street photograph](https://storage.googleapis.com/palma/mandau/7iQ_dARt4wkNmyJh5h5w.jpeg) records the two unequal glass masses and the red/blue physical lettering on pale granite, plus tree, fence and short threshold in front. [Architectural field photography/history](https://setiapgedung.id/2019/09/panin-life-center.html) records the former Gateway, nine stories.
- [Actual Barito Pacific office address](https://www.idx.co.id/id/perusahaan-tercatat/profil-perusahaan-tercatat/BRPT), not the eastern Twin Plaza site.

No reference photos or logos are redistributed as image assets; marks are
constructed using the existing meshes/material roles. Test measurements are
local architectural emissions, not a citywide FPS or triangle count.

## Verification
- 17 focused tests through the north/earlier Slipi cases, architecture
  constitution, Pejompongan approaches and Manggala/GP; a second test pass
  covers connector and measured stall envelopes after final minor edits.
- Fresh site ownership/index receipts generated through `npm run compile:sites`;
  no frontage-page key/membership change relative to HEAD.
- Production build; two local desktop Chrome/Metal atlas variants rendered
  at five positions per atlas (front, RSAB drive, opposite 3/4, dusk/night,
  rear). 100 RAF samples with no failed HTTP/JS/WebGL response and no
  lost renderer context. Final minor link and car orientation separately
  inspected at the two principal player camera poses in expanded.
- Geometry audit passed. Perf audit has no new patch keys; currently flags
  three unrelated untracked test screenshots in the shared workspace.
  No iPhone test, road fix by blanket bias, FPS comparison, or live deployment.

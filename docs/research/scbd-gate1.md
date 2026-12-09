# SCBD: Gate 1 research dossier (in progress)

Bounds (working): lon 106.8040 to 106.8145, lat -6.2200 to -6.2320, model x -2603..-1441, z 4023..5350.
Corridors inside: Jl. Jend. Sudirman frontage (west), Jl. Tulodong Atas / Tulodong Atas 2 loop, Jl. Senopati (south),
Jl. Tulodong Bawah residential grid (east), Semanggi interchange edge (north).

## Inventory

102 named or >= 18 m buildings in the extract. All main towers are already `own: true` in
`src/world/landmarks/scbd-semanggi.js` (SCBD_SEMANGGI_CURATION), `scbd-district-env.js` (SCBD_ENV_CURATION) or
`semanggi-quadrant.js`. The generic generator does not build them; the defects come from the bespoke builders.

## Defect diagnosis from code (VERIFIED by reading the builders)

- District 8 family (Prosperity, Infinity, Eternity, Residence 8 A/B, Revenue): every tower is `recessedShell` +
  `scaleR` glass block + `addVerticalFins` + ring bands + the same `addDistrict8ArtDecoCrown`, only colour swapped.
  That is why the user's render shows six identical gold crowns. The crowns are not tied to any evidence.
- 18 Parc Place Towers A to E (w528667341..45): `recessedShell` + cream ring bands every 4.2 m + `matGreenTer` flat
  slab on the roof. The green slab is the "green roof" in the user's second screenshot.

## Evidence manifest

| ID | Source | Viewpoint, date | Shows | Status |
| --- | --- | --- | --- | --- |
| S1 | Google Maps satellite | overview 800 m, 2026 imagery | lot layout, Tulodong Atas loop, District 8 block, Pacific Place, SCBD Park, 18 Parc Place row | VERIFIED layout |
| S2 | Google Maps satellite | 110 m over 18 Parc Place | each tower is a square ring plan with a central gridded glass skylight atrium and a light roof rim; no planted roof | VERIFIED |
| S3 | Street View | Jl. Tulodong Bawah VI, Jun 2025, heading 250 | rear of 18 Parc Place: white precast grid with punched windows; blue curtain wall tower beyond; narrow lane, iron fences, potted plants | VERIFIED |
| S4 | Street View | Jl. Tulodong Atas, Apr 2025, heading 80 | front of 18 Parc Place: full blue curtain wall, rounded corners, glazed lobby base with dark canopy; black-white kanstin, continuous hedge, manila palms, frangipani | VERIFIED |
| S5 | Street View | Jl. Tulodong Atas north end, Jul 2018 | Fatmawati City Center marketing gallery and a blue glass tower with stepped slab edges | VERIFIED for 2018 only, superseded |
| S6 | Google Maps satellite | 260 m over District 8 | roofs differ per tower (round roof on Treasury, flat white roof on Revenue/Pacific Century Place, landscaped podium decks); not one shared crown | VERIFIED plan only, heights UNKNOWN |
| S7 | Street View | Jl. Tulodong Atas, Mar 2020, heading 150 to 215 | Equity Tower white diagrid exoskeleton; Pacific Century Place horizontal louvre bands and citi crown logo; ketapang kencana and palms on the verge; granite sidewalk, black-white kanstin, dracaena/bromeliad strip, blue Sudirman/Blok M sign, BRC fence | VERIFIED |
| S8 | Street View | Jl. Tulodong Atas south, Oct 2019, heading 290 | Infinity (centre) and Eternity (left): silver glass, recessed vertical spine and dark band near 60 % height, flat top; no gold crowns anywhere in District 8; bus parking lot, mass motorbike parking, twin-arm grey street lamps, palms and banyan | VERIFIED type, spine and band sizes INFERRED |

## Changes made (2026-12-08)

- 18 Parc Place A to E rebuilt: white precast grid all round, blue curtain-wall skin with lobby canopy on west faces, roof parapet with atrium skylight and glazing bars. Green roof slab removed. Rendered and compared with S2 to S4.
- District 8 shared crown replaced by a flat glass screen, coping and plant deck (Treasury keeps its helipad). Gold lattice removed from all six towers.
- Infinity and Eternity rebuilt as silver glass with a carved 1.2 m spine notch per face and a recessed dark band. Rendered from the S8 bearing.
- Locked by tests/scbd-evidence.test.mjs.

## Open questions (need more Street View or photos)

- Facades of Prosperity, Revenue, Residence 8 A/B, Office 8 and Treasury from street level (only Infinity/Eternity identified so far).
- The empty paved lot east of District 8 that S8 shows full of coaches and motorbikes.
- Which 18 Parc Place faces are curtain wall and which are precast grid (S3 vs S4 suggest front glass, rear grid).
- Underpass: Jl. Tulodong Atas / Senopati approach and the SCBD underpass portal (`scbd-underpass.js`).
- Street planting species per corridor beyond S4.

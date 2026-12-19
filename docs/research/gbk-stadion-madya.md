# Stadion Madya GBK and public frontage
Reviewed 19 December 2026. Local X/Z metres, with bearing positive south. Primary host `r10398135` (renderer: `gbk-venues-detail.js`; legacy curation: `senayan-gbk-dpr.js`; Stage 1 override intentionally suppresses legacy renderer). `inspect-zone --bbox -3250,3525,-2915,3894`: 15 footprints, one Madya bespoke owner, two sports amenities and Asia Afrika arterial. Other unnamed OSM structures were not assigned invented occupants or folded into the stadium.

## Source ledger

| # | Reference and viewpoint | Status | Evidence used |
|---|---|---|---|
| 1 | Local expanded and canonical OSM atlas, same `q=0.5`: building [r10398135](https://www.openstreetmap.org/relation/10398135), pitch [w403720904](https://www.openstreetmap.org/way/403720904), west approach [w403720990](https://www.openstreetmap.org/way/403720990), internal road [w403721033](https://www.openstreetmap.org/way/403721033), southern Plaza Barat walk [w1487330973](https://www.openstreetmap.org/way/1487330973) | VERIFIED | Pitch datum from local footprint (-3089.75, 3724.75); at-grade routes stay the owners of their native ribbons and links. |
| 2 | [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=106.7981,-6.2186,106.8015,-6.2157&bboxSR=4326&imageSR=3857&size=850,740&format=jpg&f=image); adjacent WorldView-2 coverage dated 23 Nov 2024, 0.5 m nominal | OBSERVED | Two long north–south pale roofs, west roof visibly deeper; red oval and green center, mature perimeter trees; no tennis/parking additions within the field. Plan estimates include parallax and are not measurements. |
| 3 | [Medelam street photo, 2 Mar 2025](https://commons.wikimedia.org/wiki/File:Tampak_Luar_Stadion_Madya_GBK_(2025).jpg), [exterior photo header and east oblique from operator](https://gbk.id/venue/stadion-madya-gbk-33) | OBSERVED | White outer columns, continuous soffit, open upper gallery/rails, horizontal louvres over recessed lower doors, short planted islands broken by cross paths. The photographed facade does not have the old giant “STADION MADYA GBK” letters or red monolith. Image used only as visual reference; no photo asset bundled. |
| 4 | [PPKGBK east aerial, venue media uploaded 2022](https://gbk.id/upload/1641180529-WhatsApp%20Image%202021-12-23%20at%209.31.07%20AM(1).jpeg), [field view](https://gbk.id/upload/1641282390-galleryweb1madya.jpg) | OBSERVED | Back line of white roof stay pylons/bracing; long white fascia, predominantly grey stand seating (temporary banners/event signs omitted), low structures at ends, tall floodlights. |
| 5 | [Operator, official track and venue guidance](https://reservation.gbk.id/venue/stadion-madya) | VERIFIED | Two grandstands and supported amenities; track tickets sold at Pintu Kuning, no public access restriction changes in this patch. |

## Six scales

| Scale | Built / retained | Classification |
|---|---|---|
| 1. Object | Establish actual pitch centre and north–south bearing. Two 150 m approximate white cantilevers with one continuous skin/soffit each, visible roof stays, off-white colonnades, louvred/recessed lower bays, open upper gallery, grey seating and separate red track/white lines. | Roof: nonoccupied structural enclosures. No commercial tenants or unverified badge/wordmark. |
| 2. Property | Grounded west paved apron in the strip beside native road and existing colonnade plinth; narrow southeast court-to-Plaza Barat connection. | Pavers, existing drive asphalt, open central playing surface. No new parking. |
| 3. Environment | West short planting islands with breaks; retain tree and floodlight systems. No generic fences, planted rows or giant sign blocking the open apron. | Low vegetation; perimeter canopy, existing landscape unchanged. No assumed drainage grate or added billboards. |
| 4. Complex | Preserve open-air north/south ends and separate east/west stands; no new gate across a sporting approach. | Open sky and fields remain distinct from stands. |
| 5. Corridor | Native campus service ways continue toward Asia Afrika and Pintu 12, Plaza Barat footway keeps its exact terminus. The adjoining surface reaches its public walking seam. | Existing network records unchanged; no new simulation edge from context alone. |
| 6. District | Bounded Madya reconstruction: established Plaza Barat and tennis fixes, Asia Afrika through routes and neighboring sports regions maintained. | No new district scatter or toolkit outside Madya. |

## Affordances and limits

Verified venue and recreation role retained on the existing host ID. Lower facade broken into plausible open arcade bays; intermediate door hardware, the technical status of individual entrances and room functions are unknown. Native walking/road graphs remain unchanged; the visual turf and corridor treatment does not assert an accessible spectator route through private internal space. West planting density and roof height/cable sizes are estimates. Image acquisition in 2024 and photographed elevation in 2025 do not establish turnover after their dates. A 2023 student render with “Stadion Madya Atletik” is not evidence of built signage.

## Verification

Both render atlases independently exercise west site hardscape/vegetation clearance against the road grid and the southeast match to the native path. Venue topology audit verifies no degenerate triangles or neighboring SUGBK intrusion. Local visual status: reviewed source images, wrote and geometry-tested model, not personally rendered; integrated browser QA tracked separately.

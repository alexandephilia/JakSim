# Taman Monas / Medan Merdeka: Gate 1 research dossier

Status: **awaiting human approval** (AGENTS.md Gate 1). No code changed yet.
Bounds: park interior and its fence line, x -480..450, z -1340..-375 (JakSim metres, Monas tugu centre ~(-38, -908)), plus the four Jl. Medan Merdeka frontages up to the opposite kerb.
Target period: proposed April 2025 (latest Street View on the fence frontages). Satellite imagery (Airbus/Maxar, shown 2026) has MRT works on the west lawn; see open question 2.

## Evidence manifest

| # | Source | Viewpoint / position | Date | Shows | Status |
| --- | --- | --- | --- | --- | --- |
| E1 | OSM extract `public/data/jakpus.json.gz` (ts 2026-12-05) | `DX.bar` fence ways around park | 2026-12 | Perimeter fence mapped as ~25 separate `barrier=fence` ways, with breaks at gates; inner fences + 5 `hedge` ways around the tugu pelataran | VERIFIED (geometry) |
| E2 | OSM area `w628537709` Taman Monas | park polygon | 2026-12 | Park outline; matches fence for most samples but 26% of 5 m samples are >3 m off and ~225 m of it is >15 m off the fence | VERIFIED (measured) |
| E3 | OSM `service` ways inside park (names stripped in extract) | inner ring roads | 2026-12 | ~11 km of service ways = Jl. Tugu Monas, Jl. Pelataran Merdeka, Jl. Titian Indah, Jl. Silang Merdeka diagonals | VERIFIED (geometry); names from E5 |
| E4 | OSM trees in park bbox | `DX.trees` | 2026-12 | 6,222 points: 797 mapped `natural=tree` (src 0), 37 tree_row (src 1), **5,388 synthetic fill (src 2) whose species = `(x*3+y*5) % 4`** (`scripts/expand_jaksel_osm.py:936`) | VERIFIED (code) |
| E5 | Google Maps satellite, centre -6.17541, 106.82718, 100 m scale | top-down | imagery 2026 | Concentric rounded-square rings (Jl. Tugu Monas ~245 m, Jl. Pelataran Merdeka ~330 m, Jl. Titian Indah ~490 m across), X of Silang Merdeka diagonals, open lawn quadrants inside Titian Indah, dense canopy only in the outer band, coach parking along the SW ring, MRT works west of Titian Indah | VERIFIED (plan); dimensions INFERRED from scale bar |
| E6 | Street View, Jl. Medan Merdeka Barat, -6.17541, 106.82306, heading 90 | street to fence | Apr 2025 | **Fence grammar**: dark-green vertical-bar panels on a low concrete kerb, slim white round posts with ball caps between panels, larger white square piers with stepped pyramidal caps at gates, arched green pedestrian gate leaf, gold Garuda emblem on one panel. Sidewalk: grey concrete slabs with dark paver bands, angsana-type street trees in pits, low palms and ferns at the fence base | VERIFIED |
| E7 | Street View, Jl. Medan Merdeka Utara, -6.17146, 106.8257, heading 180 | street to fence | Mar 2020 | Same green panels and white square pillars on the north side, hedges inside the fence, tall mixed canopy | VERIFIED for 2020; INFERRED unchanged in 2025 |
| E8 | Street View, Jl. Medan Merdeka Selatan, -6.18025, 106.8268, heading 0 | south gate area | Apr 2025 | Green fence + white pillars continue; gate with gold-topped round pillar; open south plaza visible behind; vendors and parked tow/vans on the kerb | VERIFIED |
| E9 | Photo sphere (user upload), north pelataran lawn | inside ring, facing tugu | Jul 2025 | Wide open lawn, round clipped shrubs in cream pots, interpretive sign boards, low hedges, large cream urns on the pelataran wall | VERIFIED (user-contributed, single view) |
| E10 | Photo sphere, Silang Merdeka Barat Daya | diagonal avenue | Jan 2019 | Royal palms in single file along the diagonal, asphalt road, potted shrubs, mixed broadleaf canopy behind | VERIFIED for 2019 |
| E11 | Street View, west axis promenade | facing tugu | Nov 2015 | Patterned stone paving, conical cypress topiary rows, flower beds, low green post-and-chain edging with gold finials, green multi-globe heritage lamp posts, urn planters on pedestals, ketapang kencana on lawns | VERIFIED for 2015; INFERRED for 2025 |
| E12 | Photo sphere, Plaza Selatan | facing north | Jan 2023 | Large grey/brown granite plaza in random-length bond, tall flagpole, royal palms at the far edge, dense canopy both sides | VERIFIED |
| E13 | detik.com, "Pintu masuk Monas dari sebelah mana", Sep 2025 | text | 2025 | Five public entrances: Barat Laut, Timur Laut, Tenggara, Barat Daya, IRTI | VERIFIED (text); exact coordinates UNKNOWN until matched to OSM fence breaks |
| E14 | IPB repository / medcom 2014 reporting | text | various | ~35 tree species in Taman Monas; named: mahoni, trembesi, tabebuya, munggur | VERIFIED (species list partial) |
| E15 | Medcom (undated) | text | ? | Fence "about two metres" | weak; photo E6 reads closer to 2.3-2.5 m, height stays INFERRED |

## Defects in the current build (rendered baseline, headless, 10:00 clear)

1. **Two fences, neither correct.** `transit-decor.js:~541` draws a black-bar, marble-pillar, gold-spear fence along the *park polygon* (E2 offset) and drops bars wherever `roadNear`/`inBld` fires, so it has gaps along footways. `trees-wind-bakes.js:3141` separately draws every OSM fence way as a 1.9 m grey picket shader quad. Result at street zoom: a thin grey line, no green, no white pillars, doubled where the two lines diverge.
2. **Gates are guessed.** Four cardinal gates at hard-coded points (-452,-908), (-42,-1350), (-46,-455), (312,-908), each with an invented Paspampres-style guard hut and pyramid roof. E13 says the public gates are the four diagonal corners plus IRTI.
3. **Vegetation is a carpet.** 87% of park trees are synthetic fill with hash-chosen species, plus a code rule protecting Monas trees as "100% asli" (`trees-wind-bakes.js:514`). Open lawns inside Titian Indah (E5) are filled with canopy in places; royal-palm files on the diagonals (E10), topiary and urn planters on the axes (E9, E11) are missing or generic.
4. **Ring roads read as fragments.** Jl. Tugu Monas / Pelataran Merdeka / Titian Indah exist as OSM service ways but render as short grey slabs that dead-end; the rounded-square ring structure from E5 is not legible at district zoom.
5. Sidewalk frontage lacks the E6 grammar (slab + dark band paving, tree pits, low planting at the fence base).

## Proposed scope after approval (Gate 2 onwards)

- **Fence**: one builder fed by the OSM fence ways (E1) only; delete both current Monas fence paths for the park ring. Grammar from E6-E8: kerb plinth, green bar panels, white round posts, white square gate piers. Gates placed only at real breaks in the OSM fence, labelled by E13 name where matched, everything else UNKNOWN and left as plain fence. No invented guard huts.
- **Rings and lawns**: render the inner service ways as the concentric ring system with kerbs; clear synthetic trees off the open lawns that E5 shows as lawn.
- **Vegetation by zone**: royal-palm files on the Silang diagonals, conical topiary + urn planters + flower beds on the axial promenades, mahoni/trembesi/angsana mixed canopy only in the outer band, ketapang kencana on inner lawns, understory near the fence. Keep the 797 mapped trees at their OSM positions.
- **Frontage**: E6 sidewalk grammar on all four Jl. Medan Merdeka sides.

## Open questions for Alex

1. The code carries an earlier order "vegetasi Monas 100% dibiarkan utuh". This request reverses it. Confirm the synthetic Monas trees may be reworked.
2. Target period: April 2025 street condition, with or without the MRT construction site on the west lawn?
3. Fence height: take 2.4 m from photo proportion (INFERRED), unless you have a better source.

## Update 2026-12-08: gate count and central block

- Gate openings: OSM shows 4 real breaks in the perimeter fence (Barat Daya 29.6 m, IRTI 6.4 m and 5.7 m, Tenggara 13.1 m, Timur Laut 74 m). Pintu Barat Laut has no OSM break and stays UNKNOWN; this supersedes the 5-entrance reading of E13 for geometry.
- Central block (Esri z18, VERIFIED for layout, ±1 m on sizes): pelataran half 74 m of dark grey tile on a ~9 m light joint grid with eight 15 m lawns at (±24, ±60) and (±60, ±24); per axis two 15 m cobble paths centred 32 m off the axis from 74 m to the block edge; a 4 m border path on a rounded square, half 128.5 m, corner R 30 m; four large corner lawns.
- Street level: red concentric circle motifs on the axis cobble (Nov 2015, VERIFIED); white flat-roofed tunnel portal 85 m north (Nov 2015 plus z18, VERIFIED position, INFERRED dimensions); low dark stone wall on the inner tugu line and a gold urn at the pelataran edge (Mar 2020, VERIFIED type; urn count PROPOSED).
- Removed as unsupported by imagery: the 12.5 m andesite loop at half 128 m, the four corner medallions, the four corner reflecting pools, the axis pylons and the red/yellow flower beds on the axes.
- Still PROPOSED: lamp and bench rhythm on the paths, planter-box spacing, the red/yellow beds on the raised deck under the cawan (not visible from above).

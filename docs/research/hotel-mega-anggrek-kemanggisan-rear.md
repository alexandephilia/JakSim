# Hotel Mega Anggrek & Convention + Rear Kemanggisan Block

- **Slug:** `hotel-mega-anggrek-kemanggisan-rear`
- **Zone / BBox (JakSim XZ):** `x: [-4310, -4000], z: [100, 395]` (Kel. Kemanggisan, Jakarta Barat)
- **Primary Shared Frame:** `fM = frame(-4150, 175, -0.352)` (`+u` = ENE along Tol Jakarta-Merak, `+v` = SSE toward `Jl. Arjuna I A`)
- **Primary Modules:**
  - `src/world/landmarks/tol-merak-arjuna-corridor.js` (Section 7A)
  - `src/world/landmarks/arjuna-mega-rear-overhaul.js` (Section 12)
  - `src/world/landmarks/arjuna-corridor-details.js` (`w500836390`)
  - `src/world/landmarks/arjuna-residential-overhaul.js` (9 rear streets)
  - `src/world/buildings/regional-grammars/kemanggisan-tanjung-duren-grammar.js`
  - `src/world/buildings/osm-buildings.js`
  - `src/world/ground.js` (`FLAT_BOXES`)
  - `src/world/buildings/building-mat.js` & `src/world/buildings/building-albedo.js` (clay-tile matte roughness/spec)

## 1. Sources & Evidence

1. **Compiled OSM World Data** (`public/compiled/world.json.gz`, `q = 0.5`): verified building footprints, road centerlines, widths, and `w500853764` park polygon. (Overpass API timed out after 300s; all OSM footprints/tags taken directly from compiled world snapshot.)
2. **Esri World Imagery z19 (North Tile Stitch):** `N=-6.184246, S=-6.186977, W=106.788483, E=106.791229` (`1024x1024`). Confirmed U-shaped West wing, H-shaped East wing, raised terracotta south-spine core, east-side striped parking (~13 bays), west asphalt driveway, dense rear green tree belt, rear estate roof colors, and private backyard swimming pool (`~11.9 x 5.9 m` near `(-4081.5, 238.5)` adjusted cleanly into the open yard `(-4080.5, 228.5)` between `w500625404` and `w500625784` to account for satellite-to-OSM offset).
3. **Esri World Imagery z19 (South Tile Stitch):** `tx=417667..417669, ty=271171..271172` (`768x512`). Confirmed `Masjid Al-Amin Kemanggisan` (`w494561816`) weathered terracotta-red pitched roof with bright pale south veranda canopy and small NE corner tower, plus lush rectangular pocket park `w500853764`.
4. **Official Hotel Exterior Photos** (`megaanggrek.com`):
   - `gedung-depan-hma-w1200.jpg`: front north elevation of West U-wing, 6 guestroom floors above dark-stone podium, centered dark-brown pyramid-roofed courtyard pavilion, wide cantilevered warm-taupe balcony boxes, outer Juliette windows, tiny inner square windows, overhanging cream crown fascia with `HOTEL MEGA ANGGREK` 3D channel letters on the east arm, weathered matte taupe-brown hip roof with light-grey ridge caps.
   - `megaanggrek-building-profile-1.jpg`: 3/4 view confirming East H-wing sits ~1 story lower with muted dusty rose-terracotta matte hip roof, stepped classical parapet, and warm terracotta-orange vertical corner pilaster fins, plus front dark-iron perimeter fence and lush roadside trees.

## 2. Verified OSM / Overture IDs & Provenance

| ID | Name / Label | Provenance | Roof / Massing Evidence |
|---|---|---|---|
| `w156918981` | Hotel Mega Anggrek · Sayap Barat | `VERIFIED` (OSM + `megaanggrek.com`) | `OBSERVED` U-shaped 6F + podium + courtyard pavilion, matte taupe-brown `#6f5d51` |
| `w156917674` | Hotel Mega Anggrek · Sayap Timur & Convention | `VERIFIED` (OSM + `megaanggrek.com`) | `OBSERVED` H-shaped 6F (~1F lower), matte rose-terracotta `#8d5043`, orange corner fins |
| `w500836390` | Bangunan Komersial Jl. Arjuna Selatan | `VERIFIED` footprint, unnamed | `OBSERVED` matte dark-navy pitched roof `#2e3c4d` + pale apron; invented `ANGGREK OFFICE` sign removed |
| `ov_986a4bca85` | Pos Jaga Jl. Arjuna Selatan | `VERIFIED` footprint, unnamed | `INFERRED` 1F `2.9 m` kiosk (24 m² footprint, replaces generic 4F glass tower) |
| `w500836388` | Rumah Tinggal Jl. Arjuna Selatan | `VERIFIED` footprint, unnamed | `OBSERVED` terracotta matte roof `#a34a36`; street-level facade `UNKNOWN` (generic 2F) |
| `w500625787` | Rumah Tinggal Jl. Arjuna I A | `VERIFIED` footprint, unnamed | `OBSERVED` dark slate matte roof `#3f464d`; street-level facade `UNKNOWN` |
| `w500625793` | Rumah Tinggal Jl. Arjuna I A | `VERIFIED` footprint, unnamed | `OBSERVED` maroon-terracotta matte roof `#753528`; street-level facade `UNKNOWN` |
| `w500625415` | Rumah Tinggal Jl. Arjuna I A | `VERIFIED` footprint, unnamed | `OBSERVED` dark slate matte roof `#3f464d`; street-level facade `UNKNOWN` |
| `w500625404` | Rumah Tinggal Jl. Arjuna I A | `VERIFIED` footprint, unnamed | `OBSERVED` charcoal-slate matte roof `#353b42`, north of pool; facade `UNKNOWN` |
| `w500625789` | Rumah Tinggal Jl. Arjuna I C | `VERIFIED` footprint, unnamed | `OBSERVED` terracotta-red matte roof `#a34a36`; street-level facade `UNKNOWN` |
| `w500625792` | Rumah Tinggal Jl. Kemanggisan Jaya I | `VERIFIED` footprint, unnamed | `OBSERVED` modern dark-grey flat roof `#4c5156`; facade `UNKNOWN` |
| `w500625786` | Rumah Tinggal Jl. Kemanggisan Jaya I | `VERIFIED` footprint, unnamed | `OBSERVED` modern dark-slate flat roof `#4c5156`, west of pool; facade `UNKNOWN` |
| `w500625784` | Rumah Tinggal Jl. Kemanggisan Jaya I | `VERIFIED` footprint, unnamed | `OBSERVED` charcoal-slate matte roof `#353b42`, south of pool; facade `UNKNOWN` |
| `w494561816` | Masjid Al-Amin Kemanggisan | `VERIFIED` (OSM name) | `OBSERVED` terracotta limasan + pale south canopy + NE minaret; lower interior `UNKNOWN` |
| `w500853764` | Neighborhood pocket park (`t=pk`) | `VERIFIED` (OSM polygon) | `OBSERVED` rectangular green park + shade trees; bench/lamp placement `INFERRED` |

## 3. Root-Cause Fixes Recorded

1. **Glossy Roofs:** Replaced `archSolidPBR` (whose `_spAddAS` adds un-gated specular sheen) on Hotel Mega Anggrek roofs with `mkMatteTile` cloning `ctx.tileM` (`uTilePBR`, dry roughness `0.64..0.88`, explicitly copying `onBeforeCompile` and `customProgramCacheKey` required in Three.js r180, 0 new `patch()` keys). Updated procedural clay-tile `isRoof > 1.5` in `building-mat.js` (`0.36..0.60` -> `0.68..0.88`) and `building-albedo.js` (glint `0.20 -> 0.05`, sky spec `0.15 -> 0.04`), leaving zinc roofs and wet-rain gloss intact.
2. **Terrain Z-Fighting & Buried Asphalt:** Expanded `FLAT_BOXES` from `[-4225, 115, -4080, 230]` to `[-4310, 100, -4000, 395]`. Removed the 3 overlapping `matPedGranite`/`matAndesite` slabs (`yPad = 0.35..0.44`) and the road-slicing `fPorch` slab over `w1057556416`. Placed unified disjoint `groundMat` surfaces strictly below sidewalks (`0.222`) and service roads (`0.302`): park/median lawn `0.185..0.188`, estate aprons `0.192`, hotel asphalt `0.195`.
3. **Rear Flat-Box Gap:** Raised `kemanggisan-tanjung-duren-grammar.js` untagged pitched-roof recovery threshold from `420` to `620 m²` in `KM-KOMPLEK-BI` / `KM-KAMPUNG-JAYA` and added `KM_TD_INFILL_EXCL` boxes for the gated estate enclave and `w500853764`.

## 4. 6-Scale Sign-Off Table

| Scale | Status | Notes |
|---|---|---|
| Object | Done | Disjoint straight-skeleton U-hip & H-hip roofs, matte `tileM` clones, punched windows, 3D channel letters on fascia (no black roof billboard), Masjid Al-Amin limasan + canopy. |
| Parcel | Done | Unified disjoint hotel asphalt lot (`y = 0.195`), 13 east parking bays + 5 west bays + bus + lamps, perimeter walls/guard booths, `apronPad = 0.70 m` disjoint estate lots, recessed backyard pool. |
| Environmental | Done | Split front median strips (`y = 0.188`) around OSM connectors, continuous south tree belt (`EXTRA_TREES`, `tree-clearance.js` compliant), `w500853764` pocket park. |
| Complex | Done | West U-wing and East H-wing cleanly disjoint (`u = -0.6` vs `11.0`) linked by 2-story podium; courtyard podium deck + pavilion. |
| District | Done | 9 missing rear streets added to `arjuna-residential-overhaul.js` (PLN poles, wires, PJU, bins, pots, trees, signs, gapura), bounds widened to `x <= -4000, z <= 395`. |
| Unseen / Unknown | Documented | Rear south/interior hotel elevations and street-level facades of unnamed rear villas are `UNKNOWN` (modeled cleanly without invented brands or tenant signage). |

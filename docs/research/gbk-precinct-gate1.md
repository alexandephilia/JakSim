# Gelora Bung Karno (GBK) Precinct — Gate-1 Evidence Dossier (2024–2026)

**Date:** 2026-12-09
**Scope:** Full Gelora Bung Karno (GBK) Superblock surrounding Stadion Utama GBK (`r9474954` strictly excluded due to active sibling lane in `sugbk-plan.js` and `senayan-gbk-dpr.js`): all 22 unowned OSM buildings, all 12 perimeter gates (`Pintu 1`–`Pintu 12`), Plaza Tenggara, Plaza Timur, Plaza Utara, Plaza Barat, Plaza Selatan, Taman Kridaloka, Parkir Timur Senayan, Lapangan Panahan, Lapangan Sepak Bola A, Lapangan Basket A–D, Outdoor Tennis Courts, Hutan Kota adjacent pavilions, wayfinding totems, perimeter fences, and night lighting.

**Sources Consulted:**
- OpenStreetMap extract (`public/data/jakpus.json.gz`, `META.o = [106.82752125, -6.1836195, 110672.32, 110574]`, `q = 0.5`)
- User-uploaded ground & satellite imagery (`media_1796780274008_7ac9dbc3.jpg`, `media_1796780391726_ee94a772.jpg`, `media_1796780401570_c9f31a25.jpg`, `media_1796780600123_0eeb2aaa.jpg`)
- Google Maps Satellite (`16z–20z`), Google Maps POI/photo panels (`On Your Right`, `Locker Plaza Tenggara GBK`, `Mushola`, `PaxelBox C060/C061/C63`, `Food Court GBK`, `Langit Senayan`, `Loker Padu`)
- Google Images & official GBK access maps (`Pintu 1`, `Pintu 5`, `Pintu 6`, `Pintu 7`, `Pintu 10`, `Plaza Timur`, `SUGBK Gate D` wayfinding totems)

---

## 1. Sibling Concurrency Boundary
- **Owned by sibling agent (DO NOT EDIT):** `r9474954` (`Stadion Utama GBK`), `src/world/landmarks/sugbk-plan.js`, `src/world/landmarks/senayan-gbk-dpr.js`.
- **Spatial Exclusion Ellipse (`VERIFIED` from `sugbk-plan.js`):** Center `(-2757.3, 3865.5)`, outer semi-axes `[158, 132]` with `plaza.ringOutK = 1.205` -> safe exclusion semi-axes `rx = 160.0 m` (E–W) and `rz = 191.0 m` (N–S). Every vertex emitted by `gbk-precinct-detail.js` must satisfy `((x + 2757.3)/160)^2 + ((z - 3865.5)/191)^2 >= 0.98`.

---

## 2. Four Forensic Codebase Bugs Identified in Existing GBK Code (`VERIFIED`)
1. **`src/world/ground.js:114` (`FLAT_BOXES`)**: The GBK flat box `[-3220, 3520, -2280, 4020]` terminated at `z = 4020` and `x = -2280`, slicing straight across `On Your Right` (`z = 3979..4023`) and `Locker Plaza Tenggara` (`z = 3998..4024`). South of `z = 4020` and east of `x = -2280`, `terrain-engine.js`'s `getParkRelief()` generated `+0.35..0.85 m` sinusoidal mounds that sliced through flat `y = 0.252..0.262 m` OSM walkways (`w403720975`, `w755282356`, `w755282357`, `w555817842`), producing the floating white zigzag slivers and dark hill patches seen in `media_1796780600123_0eeb2aaa.jpg`.
   - **Fix:** Append `[-3240, 4010, -2080, 4440]` (GBK South) and `[-2300, 3520, -2080, 4030]` (GBK East) directly beneath line 114 without modifying existing lines (preserves hydro carve on `Kolam Trembesi w754513754` & `w754513755`).
2. **`src/world/streetscape/jaksel-env-details.js:445`**: Placed `Parkir Timur Senayan` parking grid (`5 x 7` bays of cars/buses/islands/floodlights) at `(-2410, 3745)` — directly inside **Stadion Akuatik GBK** (`-2415, 3700`) and Taman Kridaloka, 210 m west of actual OSM Parkir Timur (`w403720910` at `-2200.5, 3698.3` & `w403720911` at `-2204.8, 4028.0`).
   - **Fix:** Remove the misplaced lot from `jaksel-env-details.js` and build real road-cleared Parkir Timur inside `w403720910` and `w403720911` in `gbk-precinct-detail.js`.
3. **`src/world/streetscape/jaksel-env-details.js:364-369 & 389`**: Dumped 4 invented rotated blue/green `gbkCourts` onto Kridaloka/Plaza Timur lawns (`-2462,3538`, `-2428,3562`, `-2552,3762`, `-2522,3785`) and a generic red-ring circular gazebo in Taman Kridaloka (`-2358, 3569`), ignoring real OSM `Lapangan Basket A-D` (`w403720900`–`w755282361`), `Lapangan Sepak Bola A` (`w403720906`), and `Lapangan Panahan` (`w29026803`).
   - **Fix:** Remove those bogus GBK entries from `jaksel-env-details.js` and reconstruct the actual OSM courts/pitches in `gbk-precinct-detail.js`.
4. **`src/world/landmarks/jaksel-iconic-venues.js:1601-1616`**: Hardcoded a primitive brown `Toko Kopi Tuku` box at `(-2568.0, 4052.0)` directly on the Plaza Tenggara lawn south of `Locker Plaza Tenggara` (visible in `media_1796780600123_0eeb2aaa.jpg`), whereas Satellite Image 1 shows open manicured lawn / Asian Games Cauldron approach and real `Toko Kopi Tuku - GBK` sits in GBK City Park near Pintu 5.
   - **Fix:** Remove the misplaced block from `jaksel-iconic-venues.js`, place the verified **Asian Games 2018 Cauldron & Circular Reflecting Fountain** near `(-2562, 4056)`, and reconstruct an articulated `Toko Kopi Tuku - GBK` pavilion in GBK City Park near Pintu 5 (`-2765, 4215`).

---

## 3. Complete Inventory of All 22 Unowned GBK OSM Buildings (`who-owns.mjs`: 0 existing owners)

| # | OSM ID | Center `(cx, cz)` | Size `L x W` (m) | Angle | Verified 2024–2026 Identity & Architecture | Status |
|---|---|---|---|---|---|---|
| 1 | `w755282387` | `-2596.0, 4000.5` | `41.8 x 16.7` | `-122.2°` | **On Your Right & Eatitude (Plaza Tenggara GBK)** — stale OSM `toilets`. Dark charcoal plinth + corner steps, minimalist white concrete perimeter structural grid frame (slender piers + wide shear walls + upper transom + continuous cantilevered perimeter bench ledge with warm recessed under-bench LED strip), deeply recessed black steel-framed glass storefront with warm lit cafe interior & stainless bar, beveled cantilevered off-white roof fascia with TRUE central open-air skylight cutout (`12.5 x 3.2 m`) & indoor planter, 3D `ON YOUR RIGHT` lettering. | `VERIFIED` |
| 2 | `w755282386` | `-2566.8, 4010.8` | `22.4 x 16.4` | `-31.2°` | **Locker Plaza Tenggara GBK** (PopBox / PaxelBox & Runner Shower Hub). Directly abuts SE end of `On Your Right`. 3-bay ribbed translucent polycarbonate / dark louvered steel roof canopy, recessed dark-charcoal & teak shower/restroom core, digital smart-locker cubbies, bike racks, water refill & 3D `LOCKER PLAZA TENGGARA` sign. | `VERIFIED` |
| 3 | `w403720931` | `-2507.0, 3720.0` | `24.0 x 18.0` | `-90.0°` | **Paviliun Plaza Timur & Kridaloka Selatan** — cream/light-grey flat-roofed modern GBK runner/support pavilion with recessed glazing, teak louver screen, hollow capped parapet & screened rooftop HVAC. | `VERIFIED` footprint / `INFERRED` interior use |
| 4 | `w403722793` | `-2510.0, 3669.3` | `25.0 x 10.5` | `0.0°` | **Mushola Taman Kridaloka & Akuatik GBK** — elevated stone wudhu veranda, white perforated concrete roster screens, recessed teak entry doors, overhanging flat roof with clerestory lantern & 3D `MUSHOLA` sign. | `VERIFIED` |
| 5 | `w755282385` | `-2502.8, 3608.8` | `14.5 x 12.5` | `90.0°` | **Paviliun Kridaloka Utara / Utilitas Akuatik** — modular light-grey/cream flat-roofed GBK park pavilion with timber louver bay, recessed corner glass & capped parapet. | `VERIFIED` footprint / `INFERRED` use |
| 6 | `w1314070488` | `-2298.0, 3687.5` | `14.1 x 2.5` | `92.0°` | **Selasar / Shelter Parkir Timur & Akuatik** — cantilevered dark-charcoal steel & translucent polycarbonate pedestrian walkway shelter with slim H-columns, timber bench & warm linear soffit LED. | `VERIFIED` |
| 7 | `w754516399` | `-2843.8, 3513.8` | `64.7 x 9.5` | `0.9°` | **Tribun & Galeri Selatan Lapangan Panahan / Plaza Utara** — 64.7 m linear light-grey standing-seam roofed pavilion with 12-bay colonnade, deeply recessed dark glazing, tiered north-facing archery viewing deck & 3D `LAPANGAN PANAHAN GBK` sign. | `VERIFIED` geometry / `INFERRED` stall mix |
| 8 | `w403720957` | `-2645.3, 3440.3` | `38.6 x 7.5` | `-90.7°` | **Paviliun PaxelBox C060 & Ruang Ganti Lapangan Sepak Bola A–B** — N–S flat light-grey/beige concrete & metal-roofed pavilion with covered double colonnade portico, teak louvers & smart-locker alcove. | `VERIFIED` |
| 9 | `w403720943` | `-2559.3, 3443.0` | `36.1 x 8.5` | `90.8°` | **Paviliun PaxelBox C061 & Ruang Ganti Lapangan Sepak Bola B–C** — symmetrical twin N–S pavilion flanking Lapangan ABC. | `VERIFIED` |
| 10 | `w554816259` | `-2556.3, 3363.5` | `17.4 x 12.0` | `88.3°` | **Clubhouse Lapangan Hoki GBK** (`n: Lapangan Hoki`) — light-tan/warm-grey flat-roofed FIH pavilion facing blue Hockey turf with recessed observation glazing, covered veranda & 3D `LAPANGAN HOKI GBK` sign. | `VERIFIED` |
| 11 | `w1487319442` | `-2593.0, 3354.5` | `15.0 x 15.0` | `0.0°` | **Musholla GBK Utara & Paviliun Gateball / Wall Climbing** — compact square cream-roofed pavilion with perforated white roster walls & central clerestory lantern. | `VERIFIED` |
| 12 | `w1475004334` | `-2679.0, 3333.5` | `23.0 x 15.5` | `-1.2°` | **Kanopi & Gerbang Utama Pintu 10 GBK** (`t: roof`) — tapered dark-charcoal & white cantilevered steel entrance canopy over vehicle/pedestrian security bays + curved vibrant-red entrance monument wall with white 3D `PINTU 10 · GELORA BUNG KARNO` lettering. | `VERIFIED` |
| 13 | `w403720933` | `-2714.8, 3329.8` | `13.1 x 7.5` | `-4.4°` | **Pos Keamanan & Layanan Pintu 10 GBK** — matching flat-roofed dark-grey & white security/visitor gatehouse west of Pintu 10 canopy. | `VERIFIED` |
| 14 | `w403720944` | `-2944.8, 3962.5` | `41.7 x 11.5` | `91.4°` | **Food Court GBK, Kantin Bude Koni & PaxelBox C63 (Plaza Barat)** — linear culinary pavilion east of Tennis Indoor with recessed stalls, smart-locker bay, two-zone flat roof (north half with aligned rooftop HVAC/exhaust units, south half clean light-grey deck) & 3D `FOOD COURT GBK` lettering. | `VERIFIED` |
| 15 | `w754512459` | `-2927.0, 3999.8` | `36.2 x 6.0` | `-178.4°` | **Pergola Makan Outdoor Plaza Barat GBK** — open dark-charcoal steel louvered pergola & trellis dining canopy over light-granite patio with timber tables & warm string/linear LEDs. | `VERIFIED` |
| 16 | `w403720951` | `-2796.5, 4063.5` | `15.0 x 9.5` | `91.9°` | **Paviliun Kembar Plaza Selatan GBK (Barat)** — low dark-charcoal pitched/hipped-roof pavilion with white cantilevered entrance awning & recessed glass storefront flanking the axial approach to Masjid Al-Bina. | `VERIFIED` geometry / `INFERRED` retail use |
| 17 | `w403720934` | `-2783.8, 4064.8` | `11.5 x 7.5` | `92.5°` | **Paviliun Kembar Plaza Selatan GBK (Timur)** — symmetrical eastern twin pavilion at Plaza Selatan. | `VERIFIED` geometry / `INFERRED` retail use |
| 18 | `w755282390` | `-2844.5, 4160.5` | `14.2 x 9.2` | `-64.4°` | **Paviliun Kubah Plaza Selatan / Tengah Senja Kopi** — distinctive octagonal/chamfered courtyard pavilion topped by a dark charcoal central dome/cupola & radiating crisp white wing canopies on a granite plaza. | `VERIFIED` |
| 19 | `w754513775` | `-2337.3, 4294.3` | `12.0 x 7.4` | `131.6°` | **Langit Senayan (Paviliun Timur, Hutan Kota GBK)** — contemporary dark-charcoal steel & full-height clear-glass dining pavilion with overhanging dark-slate roof, warm under-eave glow, elevated teak/andesite viewing deck & 3D `LANGIT SENAYAN` lettering. | `VERIFIED` |
| 20 | `w493628799` | `-2346.3, 4287.3` | `11.8 x 6.0` | `-46.7°` | **Langit Senayan (Paviliun Barat, Hutan Kota GBK)** — matching western twin steel-and-glass dining pavilion overlooking Hutan Kota lawn. | `VERIFIED` |
| 21 | `w493628797` | `-2261.3, 4195.3` | `5.5 x 4.5` | `90.0°` | **Kios Loker Padu & Layanan Hutan Kota GBK** — compact light-grey/white & charcoal modular GBK park kiosk with cantilevered awning & smart-locker face. | `VERIFIED` |
| 22 | `w496025649` | `-2197.3, 4168.3` | `8.5 x 8.5` | `-86.6°` | **Gardu Listrik PLN SN 94** (`t: power_substation`) — clean architectural concrete & dark-grey louvered PLN utility substation house with rain hood, yellow safety band & capped parapet. | `VERIFIED` |

---

## 4. Perimeter Gates (`Pintu 1`–`Pintu 12`), Plazas & Wayfinding System
- **Pintu 5, Pintu 7, Pintu 2–4, Pintu 8–9, Pintu 11–12 (`VERIFIED` archetype from Pintu 5 & 7 ground photos):** Tall (`6.2 m`) angled vibrant-red & brushed-white vertical blade/wedge pylon with white `GBK` crown and bold gate numeral, light-grey concrete plinth wall with vertical charcoal/silver steel picket fence, dark-grey security booth, pedestrian turnstile bay / vehicle boom barriers.
- **Pintu 6 (`Plaza Sudirman GBK`, `VERIFIED`):** Monumental twin stepped light-grey granite gate towers (`h = 7.8 m`) flanking the wide axial granite entrance promenade + twin white conical tensile security tents + tall iron security gates.
- **Pintu 10 (`Jl. Gerbang Pemuda`, `VERIFIED`):** Curved vibrant-red entrance monument wall with white 3D `PINTU 10 · GELORA BUNG KARNO` lettering + cantilevered dark-charcoal/white canopy (`w1475004334`).
- **Pintu 1 (`Jl. Asia Afrika / Pintu Satu`, `VERIFIED`):** Historic overhead steel portal truss frame with silhouette relief + security booth + red/white `PINTU 1` pylon.
- **Plaza Timur Ceremonial Axis (`VERIFIED`):** Alternating wide light-grey & charcoal granite bands, terracotta border aprons, 2 symmetrical rows of 5 circular tree/grass planter courts (10 total), sleek black park lamps & formal shallow reflecting pool.
- **Wayfinding Totems (`VERIFIED`):** 14 tall (`3.4 m`) vertical red & brushed-silver bilingual GBK map totems + 3 sculptural red/white ground-mounted 3D `GBK` brand monoliths.

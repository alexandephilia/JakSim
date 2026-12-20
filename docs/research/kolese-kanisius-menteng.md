# Research Dossier: Kolese Kanisius Jakarta (Jl. Menteng Raya No. 64)

- **Slug**: `kolese-kanisius-menteng`
- **District**: Menteng / Kebon Sirih / Gondangdia (Jakarta Pusat)
- **Address**: Jl. Menteng Raya No. 64, Kebon Sirih, Menteng, Jakarta Pusat 10340 (`-6.18581, 106.83423`)
- **Date**: 2026-12-20
- **Owner Modules**: `src/world/landmarks/kolese-kanisius.js` (re-exported via `src/world/landmarks/kebon-sirih-hotels.js`)

## Verified OSM Footprints (`public/data/jakpus.json.gz`)

| OSM ID | Role / Real Name | Tag | Height (m) | Status |
|---|---|---|---|---|
| `w485291148` | Sayap Barat, Utara & Selatan (1927, Fermont-Cuypers) | `school` | `13.8` (ridge) | VERIFIED (decomposed into 3 rectangular wings; removes concave triangular roof artifact) |
| `w155108683` | Gedung Aula & Sport Hall (tengah halaman barat) | `school` | `15.0` (ridge) | VERIFIED |
| `w485291147` | Gedung Santo Ignatius Loyola (7 lantai, ~2021) | `school` | `29.6` (penthouse) | VERIFIED |
| `w485291143` | Kapel Santo Petrus Kanisius (1927) | `church` | `12.1` (cross peak) | VERIFIED |
| `w485291145` | Gedung Utama Timur (Jl. Menteng Raya) | `school` | `18.8` (corner tower) | VERIFIED |
| `w485291144` | Sayap Selatan Timur (+ link SE) | `school` | `11.6` (ridge) | VERIFIED |
| `w485291150` | Gedung Penghubung Utara | `school` | `13.0` (ridge) | VERIFIED |

## Suppressed Synthetic Overture Gapfill (`src/world/buildings/regional-suppress.json`)

Confirmed absent on 2026 Google Maps Satellite (spurious boxes inside courtyards/sports fields):
- `ov_093ff9f504`, `ov_0b81009f18`, `ov_280485ec5f`, `ov_48c25139cd`, `ov_4cd64caaee`, `ov_6c93590e1a`, `ov_a6e643b05b`.

## Visual Evidence Sources

1. **Google Maps Satellite (2026)** (`-6.18581, 106.83423`, ~220 m aerial): confirms U-shaped terracotta roofs around West Courtyard + central Aula, outdoor basketball courts west of Gedung Santo Ignatius, striped green soccer field + blue running track east of Gedung Santo Ignatius, flat planted roof on Gedung Santo Ignatius, and angled East Wing + herringbone forecourt on Jl. Menteng Raya.
2. **Wikimedia Commons `File:Kolese Kanisius Desember 2024 14.jpg`**: confirms 4-story cream East Wing w/ vertical brise-soleil fins, `KOLESE KANISIUS` parapet lettering, dark steel-and-glass porte-cochère on 4 round white columns + 2 beige stone end piers, south corner crest tower, and yellow-black striped driveway curbs.
3. **Wikimedia Commons `File:Kolese Kanisius Desember 2024 04.jpg`**: confirms 7-story Gedung Santo Ignatius dark stacked-stone double-height base piers, cantilevered white cornice, dark brown horizontal/vertical louver cage on floors 3-6, black LED videotron screen on SE face, pale lime-green 7th-floor crown with vertical slots & dual circular oculus windows.
4. **Wikimedia Commons `File:Eksterior Kapel Kolese Kanisius Januari 2025.jpg` & `File:Kapel Kolese Kanisius Desember 2024 (01).jpg`**: confirms two-tier bright terracotta clay roofs, whitewashed clerestory band, East Gothic gable with 3 vertical slits, brick-rimmed circular rose window, Latin cross, and dark lower veranda along the blue running track.
5. **Google Maps Street View (May 2025, `64 Jl. Menteng Raya`)**: confirms low white plinth wall, evenly spaced square white masonry pillars, black wrought-iron fence panels, sidewalk with yellow tactile strip, and green bike lane.

## 6-Scale Sign-Off

| Scale | Key Elements Delivered | Status |
|---|---|---|
| Object | 7 owned buildings (`w485291148` decomposed into 3 wings, Aula, 7-story Gedung Ignatius, Gothic Kapel, East Wing w/ 3D `KOLESE KANISIUS` lettering & porte-cochère, South & North wings) | OBSERVED |
| Property | Jl. Menteng Raya herringbone paving forecourt, yellow-black curbs w/ gate opening, white-pillared wrought-iron perimeter fence, 3 sterile exclusions | OBSERVED |
| Environmental | Curated `ketapang_tier`, `tabebuya`, `palem`, `glodokan` shade trees via `EXTRA_TREES` clear of walls & sports turf | INFERRED |
| Complex | Historic 1927 U-shaped courtyard preserved open (zero Dorito cap), East soccer turf + blue track w/ orange lanes, West basketball courts | OBSERVED |
| Corridor | East Wing & fence aligned to `w485291145` street edge; West Wing clears Jl. Menteng Kecil (`u = -11..-9`); East fence clears Jl. Menteng Raya (`n = -24..-28`) | VERIFIED |
| District | Menteng heritage terracotta & cream colonial grammar juxtaposed with modern Gedung Santo Ignatius | OBSERVED |

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/badges/jaksim-crest-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/badges/jaksim-crest-light.svg" />
  <img src="docs/badges/jaksim-crest-dark.svg" alt="JakSim · Jakarta Real-Time 3D Architectural Diorama" width="240" />
</picture>

<p>
  <strong>Jakarta Real-Time Architectural Diorama &amp; Living-City Simulation</strong><br/>
  Pure WebGL2 &amp; Three.js r180 · Real OpenStreetMap &amp; Copernicus DEM · Modular Vite ESM
</p>

<p>
  <img src="docs/badges/status-active-deploy.svg" alt="Status: Active Deploy" height="30" />&nbsp;
  <img src="docs/badges/license-open-source.svg" alt="License: Open Source" height="30" />&nbsp;
  <img src="docs/badges/engine-three-webgl2.svg" alt="Engine: Three.js r180 WebGL2" height="30" /><br/>
  <img src="docs/badges/spatial-osm-dem.svg" alt="Spatial: OSM &amp; Copernicus DEM" height="30" />&nbsp;
  <img src="docs/badges/workflow-ai-ready.svg" alt="Workflow: Gemini &amp; Claude Ready" height="30" />
</p>

<p>
  <a href="#visual-showcase">Showcase</a> &nbsp;·&nbsp;
  <a href="#simulation-architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#contribute-procedural-assets">Build with AI</a> &nbsp;·&nbsp;
  <a href="#run-locally">Run Locally</a>
</p>

<br/>

<img src="docs/screenshots/jakarta-diorama-overview.jpg" alt="Jakarta Real-Time 3D Architectural Diorama Overview" width="100%"/>

<br/>

<table>
  <tr>
    <td align="center"><strong>23,322</strong><br/><sub>OSM Buildings</sub></td>
    <td align="center"><strong>10,480</strong><br/><sub>Road Segments</sub></td>
    <td align="center"><strong>5-Phase</strong><br/><sub>Physical Sky & ToD</sub></td>
    <td align="center"><strong>100% Code</strong><br/><sub>Procedural Three.js / GLSL</sub></td>
  </tr>
</table>

</div>

<br/>

> [!NOTE]
> **Under Active Development & Deployment · Open Source**
> JakSim is actively being built and deployed in the open. Anyone can fork this repo, customize Central Jakarta, or submit Pull Requests for new architectural landmarks and procedural street assets, either by hand or paired with **Gemini** / **Claude**.

<br/>

## Visual Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/monas-istiqlal-katedral.jpg" alt="Monas, Masjid Istiqlal & Gereja Katedral" width="100%"/>
      <p align="center"><strong>Monas · Masjid Istiqlal · Gereja Katedral</strong><br/><sub>Medan Merdeka, Lapangan Banteng, Stasiun Gambir &amp; elevated Stasiun Juanda rail corridor</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/bundaran-hi-thamrin-cbd.jpg" alt="Bundaran HI, Plaza Indonesia & Thamrin Nine" width="100%"/>
      <p align="center"><strong>Bundaran HI · Plaza Indonesia · Thamrin Nine</strong><br/><sub>7-tier Plaza Indonesia &amp; Grand Hyatt complex, Grand Indonesia, Autograph &amp; Luminary towers</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/scbd-simpang-semanggi.jpg" alt="SCBD & Simpang Susun Semanggi" width="100%"/>
      <p align="center"><strong>SCBD · Simpang Susun Semanggi</strong><br/><sub>Cloverleaf interchange, Polda Metro Jaya, District 8, Pacific Place &amp; volumetric cumulus shadows</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/senayan-gbk-complex.jpg" alt="Gelora Bung Karno & Senayan Complex" width="100%"/>
      <p align="center"><strong>Gelora Bung Karno · Senayan</strong><br/><sub>Stadion Utama GBK, Istora, Stadion Madya, Senayan Park lake, TVRI &amp; parliamentary axis</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/dpr-mpr-parlemen-senayan.jpg" alt="Kompleks Parlemen DPR/MPR RI Senayan" width="100%"/>
      <p align="center"><strong>Kompleks Parlemen DPR/MPR RI · Senayan</strong><br/><sub>Twin split-shell Nusantara dome, reflective fountain court, solar roof arrays &amp; sculpted grounds</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/stasiun-tanah-abang-jpm.jpg" alt="Stasiun Tanah Abang Baru & JPM Skybridge" width="100%"/>
      <p align="center"><strong>Stasiun Tanah Abang Baru · JPM Skybridge</strong><br/><sub>Curved concourse rotunda, commuter KRL &amp; KAI rail yards, elevated flyover &amp; drifting cumulus</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/tomang-taman-anggrek-podomoro.jpg" alt="Simpang Susun Tomang, Mall Taman Anggrek & Podomoro City" width="100%"/>
      <p align="center"><strong>Simpang Susun Tomang · Taman Anggrek · Podomoro City</strong><br/><sub>Multi-level Tol Jakarta-Merak interchange, 8-tower Taman Anggrek, Central Park &amp; jet contrails</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/jakarta-tropical-thunderstorm.jpg" alt="Localized Tropical Thunderstorm over Sudirman-SCBD" width="100%"/>
      <p align="center"><strong>Localized Tropical Thunderstorm · Sudirman-SCBD</strong><br/><sub>Isolated cumulonimbus rain cells, live lightning strikes &amp; dynamic wet PBR reflections</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/scbd-senayan-perspective.jpg" alt="SCBD to GBK Senayan Perspective View" width="100%"/>
      <p align="center"><strong>SCBD to GBK Senayan · Perspective Mode</strong><br/><sub>Wide skyline depth from District 8 &amp; Energy Tower across Simpang Semanggi to Stadion Utama GBK</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/cideng-petojo-localized-rain.jpg" alt="Cideng, RSUD Tarakan & Petojo Selatan Localized Rain" width="100%"/>
      <p align="center"><strong>RSUD Tarakan · Cideng &amp; Petojo Selatan</strong><br/><sub>District area markers, commercial aviation contrails &amp; micro-localized tropical rain shafts</sub></p>
    </td>
  </tr>
</table>

<br/>

## Simulation Architecture

### Architectural & Visual Engine
- **OSM Urban Fabric**: 23,322 buildings and 10,480 road segments clipped cleanly to an architectural diorama slab.
- **Handcrafted Landmarks & Superblocks**: Monas, Bundaran HI, Plaza Indonesia & Grand Hyatt, Grand Indonesia, Thamrin Nine (Autograph & Luminary), Sarinah, Istiqlal, Cathedral, Istana Merdeka, Stasiun Tanah Abang Baru (JPM & CC206 depot), Gambir & elevated Juanda, SCBD & Simpang Susun Semanggi, GBK Senayan, Kompleks Parlemen DPR/MPR RI, ITC Kuningan & Mall Ambasador, RSUD Tarakan, Mall Taman Anggrek, Central Park / Podomoro City & Tol Jakarta-Merak.
- **Dual Render Modes**: Switch live between **Realism** (PBR, PCSS contact-hardening shadows, GTAO, Kawase Bloom, AgX) and **Ilustrasi (Cel)**, in **Ortho** or **Perspective**.
- **Pixel-Footprint LOD**: Geometry-to-shader facade handoff driven by screen-space pixels-per-meter (`uPpm`) with TAA IGN dithering.

### Living Jakarta & Weather
- **Jakarta Multi-Modal Fleet**: Cars, Bluebird / Green SM EV / Silverbird taxis, Gran Max / L300 vans, Colt Diesel / Fuso trucks, TransJakarta buses (busway + mixed arteries), Bajaj, Mikrolet & Gojek / Grab / ShopeeFood / Maxim motorbikes with strict toll bans.
- **City Schedules (`Kerja` | `Jumat` | `CFD`)**: Rush-hour arteries, Tanah Abang *ngetem*, Friday Istiqlal crowds, Sunday Thamrin-Sudirman Car Free Day, night PKL stalls & station ojol queues.
- **Living Pedestrians & Transit**: GPU skeletal walk / sit / chat / phone / jog states, umbrellas in rain, KRL & KAI Executive trains, commercial jets with contrails, helicopters & Ciliwung riverboats.
- **Volumetric Sky & Weather**: 6 procedural cloud archetypes, living cirrostratus with anvil blow-off, localized rain cells & storm lightning.

<br/>

## Contribute Procedural Assets

Because JakSim has **no external `.glb` / Blender dependency** and builds every tower, facade, prop, vehicle, and shader in **pure procedural Three.js + GLSL** across modular ES files in [`src/`](src/), anyone can extend the city rapidly using **Gemini** or **Claude**.

<table>
  <thead>
    <tr>
      <th align="left">Asset Track</th>
      <th align="left">Examples You Can Add</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Architectural Landmarks</strong></td>
      <td>Towers, hotels, malls, ministries, colonial heritage buildings, mosques/churches, MRT/KRL/LRT stations, TransJakarta shelters, JPO/JPM skybridges, flyovers & toll gates.</td>
    </tr>
    <tr>
      <td><strong>Facade & Rooftop Modules</strong></td>
      <td>Curtain-wall fins, louvers, balconies, ruko shophouses, Indonesian brand signboards, awnings, rooftop penthouses, helipads, cooling towers, billboards & water tanks (<em>toren</em>).</td>
    </tr>
    <tr>
      <td><strong>Street & Urban Props</strong></td>
      <td><em>Warung</em> stalls, PKL tents, <em>gerobak</em> carts, traffic lights, streetlamps, plazas, fountains, river embankments & tropical tree species.</td>
    </tr>
    <tr>
      <td><strong>Mobility & Living Systems</strong></td>
      <td>Indonesian vehicle models & liveries, train sets, riverboats, pedestrian animations, Jakarta cultural events & shader/LOD optimizations.</td>
    </tr>
  </tbody>
</table>

<details>
<summary><strong>Example prompt for Gemini / Claude to add a new Jakarta landmark</strong></summary>

```text
Inspect the landmark builders in src/world/landmarks/ (and shared helpers in src/world/landmarks/toolkit.js).
Add a procedural architectural model for [Building Name] at its real OSM footprint
in Central Jakarta, using merged BufferGeometry, vertex colors, physical frame-glass offsets,
rooftop details, night emissive windows, and consistent castShadow/receiveShadow flags.
Verify with npm run build before finishing.
```

</details>

<br/>

## Run Locally

Requires Node.js 18+. Install dependencies and launch the Vite dev server:

```bash
npm install
npm run dev
```

Open **[http://127.0.0.1:8098/](http://127.0.0.1:8098/)** in a WebGL2-capable browser.

For a production build and local preview:

```bash
npm run build
npm run preview
```

<details>
<summary><strong>Controls & Shortcuts</strong></summary>

<br/>

| Action | Input |
|---|---|
| **Pan** | Left-drag / `W` `A` `S` `D` / Arrow keys |
| **Zoom** | Mouse wheel / `+` `-` buttons |
| **Rotate 90°** | `Q` / `E` or dock rotate buttons |
| **Time of Day** | Bottom dock slider, Play, or `LIVE` (WIB) |
| **Weather & Schedule** | `Auto` / `Cerah` / `Hujan` / `Badai` · `Kerja` / `Jumat` / `CFD` |
| **Projection & Style** | `Ortho` / `Persp` · `Realism` / `Ilustrasi` (`C`) |

</details>

<br/>

<div align="center">
  <sub>Map geometry & building footprints derived from <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors · Open Source Jakarta Diorama Project</sub>
</div>

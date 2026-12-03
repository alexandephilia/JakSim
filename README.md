<div align="center">

<h1>JakSim</h1>

<p>
  <strong>Central Jakarta Real-Time Architectural Diorama & Living-City Simulation</strong><br/>
  Pure WebGL2 & Three.js r180 · Built from Real OpenStreetMap Geometry · Zero Build Step
</p>

<p>
  <img src="https://img.shields.io/badge/STATUS-UNDER%20DEPLOYMENT-d97706?style=flat-square" alt="Status: Under Deployment"/>
  <img src="https://img.shields.io/badge/LICENSE-OPEN%20SOURCE-16a34a?style=flat-square" alt="Open Source"/>
  <img src="https://img.shields.io/badge/ENGINE-THREE.JS%20r180%20%2F%20WEBGL2-18181b?style=flat-square" alt="Three.js r180 WebGL2"/>
  <img src="https://img.shields.io/badge/WORKFLOW-GEMINI%20%2F%20CLAUDE%20READY-2563eb?style=flat-square" alt="AI-Friendly Procedural"/>
</p>

<p>
  <a href="#visual-showcase">Showcase</a> &nbsp;·&nbsp;
  <a href="#simulation-architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#contribute-procedural-assets">Build with AI</a> &nbsp;·&nbsp;
  <a href="#run-locally">Run Locally</a>
</p>

<br/>

<img src="docs/screenshots/jakarta-sunrise-overview.jpg" alt="Central Jakarta Sunrise Overview" width="100%"/>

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
      <img src="docs/screenshots/bundaran-hi-cbd.jpg" alt="Bundaran HI & Thamrin CBD" width="100%"/>
      <p align="center"><strong>Bundaran HI · Jl. M.H. Thamrin CBD</strong><br/><sub>Golden-hour raking light, Fresnel glass glints, Monumen Selamat Datang & TransJakarta corridor</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/tomang-taman-anggrek.jpg" alt="Simpang Susun Tomang & Taman Anggrek" width="100%"/>
      <p align="center"><strong>Simpang Susun Tomang · Mall Taman Anggrek</strong><br/><sub>Multi-level Tol Jakarta-Merak interchange, elevated ramps & strict tollway traffic rules</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/central-park-podomoro.jpg" alt="Central Park & Podomoro City" width="100%"/>
      <p align="center"><strong>Central Park · Podomoro City</strong><br/><sub>Custom tower massing, curved podiums, pedestrian skybridge & pixel-footprint facade LOD</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/jakarta-localized-rain.jpg" alt="Localized Rain over Monas" width="100%"/>
      <p align="center"><strong>Localized Tropical Rain · Monas</strong><br/><sub>Volumetric cumulus & cirrostratus veil, isolated rain cells, wet reflections & lightning</sub></p>
    </td>
  </tr>
</table>

<br/>

## Simulation Architecture

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Architectural & Visual Engine</h3>
      <ul>
        <li><strong>OSM Urban Fabric</strong>: 23,322 buildings and 10,480 road segments clipped cleanly to an architectural diorama slab.</li>
        <li><strong>Handcrafted Landmarks</strong>: Monas, Bundaran HI, Grand Indonesia, Plaza Indonesia, Sarinah, Istiqlal, Cathedral, Istana Merdeka, Stasiun Tanah Abang Baru (JPM & CC206 depot), Gambir, MRT Bundaran HI, Mall Taman Anggrek, Central Park & Tol Jakarta-Merak.</li>
        <li><strong>Dual Render Modes</strong>: Switch live between <strong>Realism</strong> (PBR, PCSS contact-hardening shadows, GTAO, Kawase Bloom, AgX) and <strong>Ilustrasi (Cel)</strong>, in <strong>Ortho</strong> or <strong>Perspective</strong>.</li>
        <li><strong>Pixel-Footprint LOD</strong>: Geometry-to-shader facade handoff driven by screen-space pixels-per-meter (<code>uPpm</code>) with TAA IGN dithering.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Living Jakarta & Weather</h3>
      <ul>
        <li><strong>Jakarta Multi-Modal Fleet</strong>: Cars, Bluebird / Green SM EV / Silverbird taxis, Gran Max / L300 vans, Colt Diesel / Fuso trucks, TransJakarta buses (busway + mixed arteries), Bajaj, Mikrolet & Gojek / Grab / ShopeeFood / Maxim motorbikes with strict toll bans.</li>
        <li><strong>City Schedules (<code>Kerja</code> | <code>Jumat</code> | <code>CFD</code>)</strong>: Rush-hour arteries, Tanah Abang <em>ngetem</em>, Friday Istiqlal crowds, Sunday Thamrin-Sudirman Car Free Day, night PKL stalls & station ojol queues.</li>
        <li><strong>Living Pedestrians & Transit</strong>: GPU skeletal walk / sit / chat / phone / jog states, umbrellas in rain, KRL & KAI Executive trains, commercial jets with contrails, helicopters & Ciliwung riverboats.</li>
        <li><strong>Volumetric Sky & Weather</strong>: 6 procedural cloud archetypes, living cirrostratus with anvil blow-off, localized rain cells & storm lightning.</li>
      </ul>
    </td>
  </tr>
</table>

<br/>

## Contribute Procedural Assets

Because JakSim has **no external `.glb` / Blender dependency** and builds every tower, facade, prop, vehicle, and shader in **pure procedural Three.js + GLSL** inside [`index.html`](index.html), anyone can extend the city rapidly using **Gemini** or **Claude**.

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
Inspect the landmark builder (LK) in index.html.
Add a procedural architectural model for [Building Name] at its real OSM footprint
in Central Jakarta, using merged BufferGeometry, vertex colors, rooftop details,
night emissive windows, and consistent castShadow/receiveShadow flags.
Verify syntax with node --check before finishing.
```

</details>

<br/>

## Run Locally

No bundler or install step required. Serve the repo root with any static HTTP server:

```bash
python3 -m http.server 8090 --bind 127.0.0.1
```

Open **[http://127.0.0.1:8090/](http://127.0.0.1:8090/)** in a WebGL2-capable browser.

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

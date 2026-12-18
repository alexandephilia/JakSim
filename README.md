<div align="center">

<img src="docs/logo/jaksim-logo.jpg" alt="JakSim · Jakarta Open-World Urban Simulation Sandbox" width="320" />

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

<details open>
<summary><strong>1. Detailing &amp; Reconstruction (building, parcel, complex, corridor, park, rooftop)</strong></summary>

```text
Read AGENTS.md, docs/reconstruction-playbook.md, and docs/research/_TEMPLATE.md first
(plus docs/site-reconstruction.md if touching sites/*.json).

Task: Reconstruct and detail [Target: building / parcel / mixed-use complex / ruko strip /
street corridor / park / civic anchor] at [Area / Street / OSM IDs].

Follow all requirements continuously end-to-end:
- Ownership & OSM first: run `node scripts/who-owns.mjs <query>` and `node scripts/inspect-zone.mjs`
  before editing. Never alter raw OSM data or duplicate an existing owner.
- Evidence-driven (3-pass tiered): use local OSM atlas, Google Maps satellite/3D oblique,
  Google Maps Street View (all accessible N/E/S/W sides), and Google Maps Places user photos
  (courtyards, rooftops, terraces). If blocked or outdated, fall back to Mapillary/KartaView,
  Esri/Bing/Apple imagery, Overture/RDTR, or official/architect/Wikimedia sources. Never bypass
  a CAPTCHA and never invent unseen elevations (mark them UNKNOWN).
- All 6 coupled spatial scales (never facade-only):
  1. Object: whole-assembly massing (front, sides, visible rear), architectural & facade
     articulation (recessed glazing >= 0.45 m), fifth-facade roof (occupied terrace/pool/garden
     with railings & furniture vs mechanical roof with capped parapets & screened HVAC).
  2. Property / Parcel: full lot via getBuildingSiteContext() & ParcelOccupancyLedger
     (frontage orientation, setback, apron, driveway, curb cut, parking bays, gate, pos satpam).
  3. Environmental: zero-unclassified-terrain (every m^2 assigned a real surface role; open/clear
     is valid when verified on satellite, no prop dumping), 3-layer vegetation obeying
     tree-clearance.js, drainage, utilities, and complementary site elements.
  4. Complex: podium-tower relationship, floor-by-floor slabs, open-air atriums & inner
     courtyards (cut real holes, never cap), terraced galleries, skybridges, vertical circulation.
  5. Corridor & Network: street cross-section, sidewalks, kanstin, junction/JPO/halte/rail links.
  6. District: regional Jakarta grammar; prefer upgrading shared kits over throwaway meshes.
- Authentic signage & tenants: verified tenants only on Tier A (no simulated fill). Use
  3d_sculpted_emblem, 3d_channel_letters (text-3d.js), or framed official_lightbox via
  realworld-registry.js and public/logos/ (never lazy flat PNG stickers).
- Simulation-ready: keep real pedestrian entrances, drop-offs, parking bays, and outdoor zones
  aligned with semantic affordances, and keep meshes disaster-coverage compliant.
- Document & verify: record OSM IDs, sources, viewpoints, dates, and the 6-scale sign-off table
  in docs/research/<slug>.md. Keep 0 new literal patch() shader keys and 0 Math.random().
  Run `npm run check` (and a per-site test if Tier A), inspect all angles with
  window.__setArchDebugMode & window.__inspectTarget (plan, oblique, grazingN/E/S/W, rooftop,
  courtyardUp) against references, delete temporary screenshots, and report honest status.
```

</details>

<details>
<summary><strong>2. Streetscape, Public Realm, Props &amp; Shared Procedural Grammar</strong></summary>

```text
Read AGENTS.md and docs/reconstruction-playbook.md first.

Task: Upgrade [Target: streetscape / sidewalk / park / ruko typology / retail kit / civic kit /
shared prop or vegetation species] for [District / Corridor / Citywide].

- Sample representative locations via OSM + Street View/Mapillary/satellite (Pass 1-2; do not
  browse every individual house) and check scripts/who-owns.mjs & scripts/inspect-zone.mjs.
- Put reusable assets into the single-source libraries (arch-primitives.js, parcel-composer.js,
  regional-grammars/, jakarta-retail-kits.js, jakarta-civic-kits.js, jakarta-urban-props.js,
  street-furniture.js, trees-wind-bakes.js, tree-clearance.js) so all matching parcels and
  future map expansions inherit the upgrade automatically.
- Enforce zero-unclassified-terrain, no prop dumping, PLINTH_EMBED_Y = -0.15 m, tree clearance
  rules, deterministic seeding (0 Math.random()), <= 7 draw calls/cell where packed, and
  0 new literal patch() shader keys.
- Verify with `npm run check`, inspect representative blocks across day/rain/night, clean up
  temporary screenshots, and report exact metrics and honest status.
```

</details>

<details>
<summary><strong>3. Living-City Simulation, NPCs, Transit &amp; Semantic Affordances</strong></summary>

```text
Read AGENTS.md and docs/simulation-architecture.md first.

Task: Implement or fix [Target: citizen lifecycle / activity / affordance / traffic / parking /
ride-hail / TransJakarta / rail / occupancy / weather or outage reaction] in src/sim/.

- Single authoritative world state: read/mutate world-context.js, world-state-store.js, and the
  shared ledgers (citizen-ledger.js, vehicle-ledger.js, building-occupancy-gpu.js). Never create
  a parallel world copy or decorative NPC pool.
- Zero decorative movement: satisfy the 6-field activity contract (purpose, valid affordance/
  location, capacity/reservation, duration, prerequisites, consequences). Preserve vehicle
  ownership, off-camera macro/meso/micro continuity, and portal-only spawn/despawn.
- Zero hot-loop allocations (use scratch *Into helpers & SoA typed arrays), deterministic
  isolated seeded PRNGs (0 Math.random()), and scrub-safe reconvergence across time/weather.
- Add or update regression tests in tests/, run `npm run check`, and verify relevant runtime
  audits (window.__tollTrafficAudit, __npcAudit, __railAudit). Clearly separate verified runtime
  behavior from target spec.
```

</details>

<details>
<summary><strong>4. World Reactivity, Destruction, Archetypes &amp; Disasters</strong></summary>

```text
Read AGENTS.md, docs/world-reactivity-architecture.md, and docs/disaster-contract.md first.

Task: Evolve [Target: entity registry / physical archetype / hazard channel / responder /
new disaster / systemic aftermath] incrementally (no from-scratch rewrite).

- Field emitters emit hazards through src/disaster/hazard-field.js only; shared responders and
  archetype.js resolve entity-specific reactions. Preserve existing Jakarta architectural meshes
  as visual representations of simulation entities.
- Enforce Adaptive Multi-Fidelity Physics (Full / Approximate / Logical), lazy-loaded Rapier
  WASM (never preloaded before launch), sleeping/deactivated bodies, fixed timestep, sparse
  persistent state in world-damage.js (survives LOD swaps & streaming), and 0 new patch() keys.
- Ensure every opaque world mesh stays owned/spatial/own-system in damageView.coverage(), and
  wire systemic aftermath (evacuation, surfaceRevision rerouting, outage blackout, occupancy)
  through the same authoritative world state.
- Add or update tests/disaster-*.test.mjs, run `npm run check`, and run the relevant disaster
  E2E check if applicable.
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

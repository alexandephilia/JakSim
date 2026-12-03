# JakSim — Central Jakarta Real-Time Architectural Diorama

An interactive WebGL2 / Three.js r180 architectural diorama and living-city simulation of **Central Jakarta (Jakarta Pusat)** built from real OpenStreetMap geometry: **23,322 buildings**, **10,480 road segments**, custom Jakarta landmarks, volumetric weather, and real-time multi-modal traffic.

![Central Jakarta Sunrise Overview](docs/screenshots/jakarta-sunrise-overview.jpg)

## Visual Showcase

### Bundaran HI · Jl. M.H. Thamrin CBD
![Bundaran HI & Thamrin CBD](docs/screenshots/bundaran-hi-cbd.jpg)

### Simpang Susun Tomang · Mall Taman Anggrek · Tol Jakarta–Merak
![Simpang Susun Tomang & Taman Anggrek](docs/screenshots/tomang-taman-anggrek.jpg)

### Central Park · Podomoro City · West Corridor
![Central Park & Podomoro City](docs/screenshots/central-park-podomoro.jpg)

### Localized Tropical Rain & Volumetric Clouds over Monas
![Localized Rain over Monas](docs/screenshots/jakarta-localized-rain.jpg)

## Key Systems & Features

### Architectural & Landmark Geometry
- **Real OSM Urban Fabric**: 23,322 buildings and 10,480 road segments scaled cleanly on an isometric/perspective diorama slab with pixel-footprint (`ppm`) Geometry-to-Shader facade handoff and TAA IGN dithered transitions.
- **Handcrafted Jakarta Landmarks**: Monas & Silang Monas, Bundaran HI & Monumen Selamat Datang, Grand Indonesia, Plaza Indonesia, Sarinah, Istiqlal Mosque & Jakarta Cathedral, Istana Merdeka, Stasiun Tanah Abang Baru (with Skybridge JPM & PT KAI CC206 locomotive depot), Stasiun Gambir, MRT Bundaran HI, Mall Taman Anggrek, Central Park, and the Tol Jakarta–Merak + Arjuna frontage corridor.
- **Dual Visual Modes**: Switch seamlessly between **Realism** (PBR + PCSS contact-hardening shadows + GTAO + Kawase Bloom + AgX tone mapping) and **Ilustrasi (Cel)** mode, plus **Ortho** and **Perspective** camera projections.

### Living Jakarta Simulation
- **Jakarta Fleet & Tollway Rules**: Cars, Bluebird / Green SM EV / Silverbird taxis, Gran Max / L300 box vans, Colt Diesel / Hino Fuso cargo trucks, TransJakarta articulated buses (seamlessly merging between dedicated busway lanes and general arteries), Bajaj, Mikrolet, and Gojek / Grab / ShopeeFood / Maxim motorbikes. Strict tollway ban keeps 2-wheelers, bajaj, and mikrolet off Tol Dalam Kota and Tol Jakarta–Merak.
- **Regional Character & City Schedule (`Kerja` | `Jumat` | `CFD`)**: Perpetual busy corridors (Bundaran HI, Monas, Tanah Abang, Tol), Tanah Abang bajaj/mikro *ngetem*, CBD taxi drop-offs, Friday Istiqlal congregation flows, Sunday morning Thamrin–Sudirman Car Free Day joggers & cyclists, night PKL stalls, and station ojol queues.
- **Living Human State Machine**: GPU skeletal pedestrian animations with smooth walk, sit/stand, chat, phone/photo, and jogging states, plus automatic umbrellas and rain sheltering.
- **Rail, Sky & River Depth**: KRL Commuter Line & PT KAI Executive trains with official livery decals, commercial airliners with golden-hour contrails, patrolling helicopters, and Ciliwung / Banjir Kanal Barat river boats with Kelvin V-wakes.

### Atmosphere & Weather
- **Physical 5-Phase Time of Day**: Dawn, crisp high-CRI midday, warm golden hour with Fresnel glass specular glints and raking facade light, twilight, and sodium-amber Jakarta night glow.
- **Procedural 3D Clouds & Living Cirrostratus**: 6 procedural cloud archetypes (including classic fluffy cumulus domes, cloud streets, congestus towers, and storm Cumulonimbus anvils) paired with a living cirrostratus veil featuring birth/dissolve cycles and downwind anvil blow-off.
- **Dynamic Weather (`Auto` | `Cerah` | `Hujan` | `Badai`)**: Localized rain cells, volumetric lightning bolts illuminating storm clouds from within, wet asphalt reflections, and vehicle tire spray.

## Running Locally

No build step required. Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8090 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8090/](http://127.0.0.1:8090/) in a WebGL2-capable browser.

## Controls

| Action | Control |
|---|---|
| Pan | Left-drag / WASD / Arrow keys |
| Zoom | Mouse wheel / `+` `-` buttons |
| Rotate 90° | `Q` / `E` or dock rotate buttons |
| Time of Day | Bottom dock slider, Play, or `LIVE` (WIB) |
| Weather & Day Mode | `Auto` / `Cerah` / `Hujan` / `Badai` · `Kerja` / `Jumat` / `CFD` |
| Camera / Style | `Ortho` / `Persp` · `Realism` / `Ilustrasi` (`C`) |

## Data Attribution

Map geometry and building footprints derived from [OpenStreetMap](https://www.openstreetmap.org/) contributors.

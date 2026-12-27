# Citywide rendering benchmark

Follow the [world contract](../jaksim-contract.md#citywide-rendering). Compare the same build and seed on the same device, viewport, pixel ratio, browser, camera pose, time, weather and quality. Record actual AQ level. Reject comparisons where the quality or resolution changed. Leave the tab foregrounded.

## Camera matrix

Start with `/?envBench=1&envSlice=suropati_corner&envView=closeup&envCond=midday&envFrames=180`. Repeat with `&lotBatch=coarse` for the original lot grouping. This isolates grouping only. Use a pre-change build for shader comparisons.

| envSlice | Check |
|---|---|
| suropati_corner | Lawn and paths, tree bases, nearby roofs, curb contact |
| bundaran_hi | Tower glass, podiums, reflections, traffic and skyline |
| gambir_station | Platform edges, canopy, station entrances and grade separation |

Run closeup and isometric, midday and post_rain. Include a wide pan out and back, a slow roof zoom, and one repeat after destruction. Inspect morning, midday and afternoon with tilt shift off, then restore the intended optics. Check for shimmer, seams, popping, missed shadows, buried paths, disappearing occupants and geometry returning after damage.

## Record

- Separate cold load, steady rendering and moving camera. After warmup collect three runs per case. Keep the median run and worst p95. The HUD is a single sample window. Reload to repeat or call `await window.__envBench.measureFrames(180)` in the development console.
- Report average FPS and p95 frame interval, p95 scene draws and triangles, final AQ CPU/GPU estimates and available pass timings. AQ estimates are smoothed snapshots. Missing timers are unknown. Record heap, texture memory where available, body and population counts separately. Check resets for growth.
- Desktop goal is 60 FPS at 1080p, physical mobile 30 FPS. Investigate regular gameplay above 500 scene draws or 2.5M triangles and disaster frames above 33.3 ms. These are engineering targets. Never hide actors, lower resolution silently or weaken disaster state to reach them.
- Run `node --test tests/lot-render-budget.test.mjs tests/road-zoning-and-lot-assets.test.mjs tests/terrain-realism-system.test.mjs`. The synthetic frustum test measures submitted geometry only. Review full-view draw growth, shadows and on-device frame times separately.

## First live comparison, 2026-12-27

Working tree based on `cac4760`, in-app browser, Suropati closeup midday, 180 intervals after warmup per mode. Both runs ended at AQ 2 with 5,329 grass instances. Original grouping ran first. The roof shader was identical in both runs.

| Grouping | FPS | Mean ms | p95 ms | p95 draws | p95 triangles | Final CPU / GPU estimates (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Coarse | 25.0 | 39.94 | 53.9 | 1,165 | 8.36M | 24.32 / 29.45 |
| Adaptive | 25.9 | 38.68 | 53.4 | 1,163 | 7.60M | 23.10 / 27.67 |

One exploratory pair with automatic quality active. Resolution and per-frame AQ were not logged. The observed 9% reduction in p95 triangles supports more testing. Frame-rate improvement is inconclusive. The reported GPU post timer wraps the composite render path including scene work. Profile individual passes before attributing that time to image effects. Check wide views and shadow costs before tuning split limits. Thin dark hip seams remain visible on the tan Suropati roof. Recheck in motion.

## Orthographic lot LOD and photographic roads, 2026-12-27

The new level in `src/world/zoning/lot-lod.js` keeps the same mesh, owners and instance state. It switches triangle lists for thin box components below 1.85 render pixels/m and restores them at 2.35 pixels/m or on entering perspective. The benchmark proxy counts are eligible batches across the scene, including off-camera ones. Landmark models and whole-block draw merging are outside this level.

Use `&lotLOD=0` to disable wall simplification and `&hardPhoto=0` separately to disable baked hardscape. Desktop with GPU tier 1+ streams the two photographed hardscape strips alongside the softscape maps. The renderer retains the procedural fallback and the existing two texture arrays. See `public/assets/ground/CREDITS.txt` for input rights and the bake command. The new files add about 1.7 MiB to initial uncached downloads. Verify the HUD says Hardscape photo before comparing.

| Midday, 180 intervals | AQ | FPS | p95 ms | p95 draws | p95 triangles |
|---|---:|---:|---:|---:|---:|
| Suropati closeup, full walls | 2 | 25.1 | 54.4 | 1163 | 7.60M |
| Bundaran HI isometric, LOD disabled | 3 | 10.2 | 106.7 | 2836 | 18.94M |
| Bundaran HI isometric, LOD active | 3 | 12.2 | 93.7 | 2836 | 16.55M |
| Gambir station isometric, LOD active | 3 | 16.4 | 93.3 | 1581 | 8.62M |

Single exploratory IAB runs, not a performance guarantee. All used photo hardscape. No image-only timing comparison. The Gambir full-detail reload crashed before sampling after consecutive scene loads. Cause unknown. A fresh Suropati tab completed at 25.8 FPS. Profile memory and context lifetime over repeated loads and the cost of district draws before promoting further tiers. Test mobile, wet and perspective separately.

## Instance-aware lot visibility, 2026-12-27

The ENV panel now switches districts without rebuilding the scene. Expand it and select Suropati, Bundaran HI or Gambir. Repeat samples the current pose. The label is the requested preset. If you pan manually, describe the actual pose. Entries and estimated triangles come from the last main camera render list, outside the timed loop. They are not GL call counts or a per-pass GPU timing. Geometry and texture counts are resource counts, not byte sizes. The heap excludes GPU memory.

Use `&lotCull=0` to disable the additional member test. It runs for main scene submissions and bypasses changed transforms, replacement geometry and casters during shadow refresh. Keep the restore in the render pass finally block. Tests in `tests/lot-visibility.test.mjs` cover both projections and depth conventions.

| 180-frame sample | AQ at end | FPS | p95 ms | p95 draws | p95 M triangles |
|---|---:|---:|---:|---:|---:|
| Suropati before | 3 | 24.5 | 66.7 | 1163 | 7.60 |
| Suropati after | 1 | 42.0 | 40.1 | 251 | 2.65 |
| HI before | 3 | 12.1 | 93.4 | 2784 | 16.38 |
| HI after switch | 3 | 15.2 | 120.1 | 1471 | 11.17 |
| HI after Repeat | 3 | 16.2 | 67.5 | 1477 | 11.16 |
| Gambir after | 3 | 24.5 | 54.3 | 745 | 6.19 |
| Suropati return | 3 | 44.0 | 53.3 | 256 | 2.65 |
| Suropati after reload | 1 | 47.7 | 40.0 | 251 | 2.65 |

Exploratory results. Automatic quality changed in Suropati, so avoid attributing the FPS difference solely to culling. HI p95 worsened on the first switch and recovered on repeat. Investigate streaming stalls separately. The circuit ended at 3911 geometries, 83 textures and 3137 MiB JS heap. A single reload completed, with 2651 geometries, 68 textures and 3324 MiB JS heap after warmup. The renderer retires on non-persisted pagehide. No root cause for the earlier crash is established. Profile repeated circuits before claiming leak freedom.

## 400 m merged district lot tile proxy, 2026-12-27

`src/world/zoning/lot-tile-proxy.js` pre-merges all zoned lots into spatially frustum-cullable `400 m × 400 m` tiles (`307` tiles, `920` static meshes total across the compiled atlas: `wall` on `archC`, `tile` on `tileLM`, `slate` on `roofLM`; zero new shader `patch()` keys, quantized normals/colors, CPU arrays dropped on GPU upload). Orthographic views below `2.6` CSS px/m enter proxy mode (`detailGroup.visible = false`, `proxyGroup.visible = true`) and restore full detailed `InstancedMesh` lots at `>= 3.1` CSS px/m or in perspective. `lot-visibility.js` now O(1) short-circuits when `detailGroup` is hidden, and `src/engine/renderer.js` invokes `ctx.resources?.disposeAll?.()` before `renderer.dispose()` on non-persisted `pagehide`. Use `&lotProxy=0` to disable the tile proxy for A/B comparisons.

| Midday, IAB (`924×893` except Gambir `1280×800`) | AQ | FPS | Mean / p95 ms | p95 draws | p95 M tris | CPU / GPU ms | JS heap (MiB) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Bundaran HI isometric, `lotProxy=0` (1st reload) | 1 | 13.8 | 72.69 / 107.5 | 1,369 | 10.62 | 49.04 / 56.45 | 2,955 |
| Bundaran HI isometric, `tileProxy ON` (cold boot) | 1 | 4.8* | 207.53* / 106.7 | 691 | 7.42 | 36.62 / 46.83 | 2,510 |
| Bundaran HI isometric, `tileProxy ON` + RDTR/Civic 110k lots (90f) | 1 | 19.3 | 51.87 / 106.7 | 690 | 7.13 | 42.29 / 48.10 | 4,135 |
| Bundaran HI isometric, lush Jakpus canopy + frustum-culled far tree tiles (90f, `1280×800`) | 3 | 17.7 | 56.61 / 120.1 | 936 | 6.68 | 38.17 / 39.16 | 3,553 |
| Suropati closeup, `tileProxy OFF` (same tab switch) | 3 | 26.5 | 37.68 / 66.8 | 260 | 2.52 | 30.67 / 20.64 | 3,085 |
| Gambir isometric, `tileProxy ON` (fresh tab, `1280×800`) | 0 | 10.8 | 92.48 / 107.7 | 748 | 6.42 | 35.22 / 56.07 | 3,220 |

*Exploratory single-window runs (`120` frames Bundaran HI/Suropati, `90` frames Gambir). On Bundaran HI isometric at matched `924×893` / `AQ 1`, `tileProxy ON` cut p95 draws `-49.5%` (`1,369 -> 691`), p95 triangles `-30.1%` (`10.62M -> 7.42M`), CPU `-25.3%` (`49.04 -> 36.62 ms`), GPU `-17.0%` (`56.45 -> 46.83 ms`), and JS heap `-445 MiB` (`2,955 -> 2,510 MiB`), completely removing `zlot_*` from the top draw/triangle lists. The `4.8 FPS` / `207.53 ms` mean on the cold first boot reflects initial hydration/GC stall spikes (`mean > p95`), not steady per-frame draw cost. Remaining isometric bottlenecks exposed by `sceneCost` are now `veh` (`1,547k` tris), `tree3LF` (`1,389k` tris), `gnd2` (`772k` tris), `roadSkirt` (`770k` tris), `archSolidMerged` (`91` draws), and `apill` (`60` draws). Reload stability: the 1st consecutive reload after `pagehide` succeeded cleanly; the 2nd consecutive reload in the same tab still hung when JS heap climbed near `~3.2 GiB` (residual non-GPU heap retention in lot arrays/workers remains open). Desktop GPU, physical mobile, rain/wet, and destruction paths remain unverified.

## Bundaran HI geometry and residency, 2026-12-27

Benchmarked in the in-app browser at 1280 × 720 CSS pixels on the local Vite server. Use `/?envBench=1&envSlice=bundaran_hi&envView=isometric&envCond=midday&envFrames=90`. Select Bundaran HI after presentation, then Repeat twice. Each window has 30 warmup frames and 90 measured frames. The table uses the 318-tile atlas, orthographic 1.5×, AQ 3, photo hardscape, tile proxy on. A pre-presentation result from the old automatic sampler was discarded. The new sampler waits for presentation and reapplies the requested district.

| Window | FPS | Mean / p95 ms | p95 draws | p95 M triangles | Vehicle k triangles | Tree wood + leaf entries | Heap MiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| Before 1 | 10.9 | 91.90 / 159.1 | 1034 | 6.89 | 1566 | 246 | 2929 |
| Before 2 | 11.8 | 84.78 / 145.9 | 1057 | 6.87 | 1527 | 246 | 2705 |
| Before 3 | 13.7 | 72.92 / 120.1 | 1057 | 6.86 | 1525 | 246 | 2751 |
| After 1 | 20.0 | 50.09 / 80.0 | 971 | 5.90 | 670 | 168 | 2631 |
| After 2 | 22.1 | 45.21 / 66.7 | 974 | 5.94 | 666 | 168 | 3228 |
| After 3 | 22.4 | 44.61 / 80.1 | 975 | 5.94 | 663 | 168 | 3400 |

Last-frame render lists give the category counts. The three-window median FPS rose from 11.8 to 22.1. The median window's CPU / GPU estimates were 60.13 / 51.13 ms before and 34.77 / 34.12 ms after. Streaming, traffic and shadow timing varied. The result remains below 60 FPS. Merged solid geometry held at about 750k triangles, with 125 to 122 entries in the median windows. Road skirts and gnd2 remained at 1.035M and 937k triangles. Visually inspected the HI isometric view. Close-up parity and physical mobile performance remain unverified.

The subsequent close-up subdivision for dense wall batches was tested separately. A 32 × 32 grid of minimarkets spaced 50 m apart in one 1.6 km cell, with a 90 m square top-down crop at the first lot, went from 227,072 wall triangles to 56,768 in one visible draw. Total wall batches for this dense synthetic case grew from 8 to 32.

A Node 26 process built 40,000 synthetic lots across 256 tiles using the lot-tile-proxy test fixture, 200 lots per row at 30 m spacing. Both versions emitted 1,640,912 triangles. Attribute and index arrays fell from 104.27 to 79.22 MiB. Median process peak RSS across three launches fell from 530 to 234 MiB. A separate 4,096-lot comparison with ten asset types preserved indices, positions, colors, normals, UVs, decoded material roles and fade values. Browser heap includes unrelated simulation data and fluctuates with garbage collection.

A separate run used a changed zoning dataset (306 tiles) during a world compilation. Three circuits of HI → Suropati close-up → Gambir → HI completed without a crash. The sampled JS heap reached 3,746 MiB in Suropati and ended at 2,388 MiB. Static GPU cache on return to HI measured 739, 803.1 and 803.1 MiB with zero reported failures or waiting entries. The cache counters cover managed geometry only. This short run cannot establish long-term stability or a lower browser heap ceiling.

After recompiling both parcel variants, the first reload stopped at 66% because the generated site cohorts still referenced the previous parcel keys. Rebuilding the matching cohorts and running the site check restored loading. A fresh HI sampler completed with 17 FPS at AQ 2. A repeat during the concurrent repository test suite fell to 7.8 FPS at AQ 3 with a 105 ms CPU estimate. Both samples had zero failed cache requests. These windows use different workloads and are excluded from the 318-tile comparison.

## Citywide opening prototype, 27 December 2026

`?citywide=1` starts at a fixed orthographic fit of the compiled slab. Explicit `cam` and `ll` take precedence. No automatic zoom. The ordinary opening stays at Gambir. Central boot work still runs. Overview defers speculative regional geometry, parcel detail and desktop/mobile shell replay while retaining the existing skyline, forced requests and bundle prefetch. Bespoke regions and their dependent shells still publish together. Some bespoke details will first appear after entering the district.

At interactive detail scales the shared scheduling target is at most 1.8 ms in motion or 3.6 ms at rest, with 30% initially reserved for region activation and LOD replacements. Unused time goes to uploads. The benchmark counts measured overruns. These are cooperative limits on scheduled work. First-use draws, async landmark tasks, cold storage, simulation, shaders and individual non-interruptible operations can still extend a frame. Desktop replay keeps distant compact operations queued. Already built regional content remains subject to existing residency mechanisms.

### Benchmarked under stated conditions

Node 26.12.1, core `world.json.gz`, Three.js orthographic frustum at 924 × 893, yaw 45°, zoom 1.5, Bundaran HI and the benchmark district centers. An isolated road fixture used the atlas, `initRoads`, ground ribbons, merged indexed asphalt and quantized kerbs. It stubbed unrelated builders, terrain draping and material setup. Counts below are sphere-selected geometry before renderer passes or secondary culling. Baseline ff2c8b7. The new grid uses 630 m pavement cells and 420 m kerb cells. Every kerb quad retains its own colour gradient and normals while sharing the diagonal vertices.

| View | Earlier triangles | Prototype triangles | Earlier → prototype batches |
|---|---:|---:|---:|
| Bundaran HI | 2,489,712 | 391,166 | 20 → 35 |
| Grogol | 1,637,681 | 283,750 | 13 → 31 |
| Senayan | 1,936,688 | 403,558 | 16 → 41 |
| SCBD | 2,814,713 | 476,663 | 23 → 39 |
| Blok M | 1,158,259 | 369,554 | 15 → 35 |

At HI, `roadSkirt` fell from 1,721,594 to 240,116 and `gnd2` from 768,118 to 151,050. Whole-slab totals stayed at 4,090,472 and 2,039,045 respectively. Order-independent triangle checksums matched using sorted attribute names and values rounded to four decimals. Combined typed attribute and index storage fell from approximately 288.6 to 234.5 MiB in this fixture. A full-slab frustum alone admits all 601 new batches compared with 72 earlier. The opt-in overview additionally culls subpixel kerbs via the live MODS list. Confirm wide-view draw cost on the GPU before rollout.

`node tests/tile-replay-benchmark.mjs` used a 0.8 ms slice and ten measured iterations after two warmups. A 10,000-wall synthetic replay needed 11 pumps per iteration, with a longest observed pump of 1.035 ms.

### Compiled, not visually inspected

Fresh WebGL measurements were blocked by unavailable localhost previews and a denied listener. The Node fixture does not establish in-game heap, FPS or GPU improvements. For a same-device run open `?citywide=1&envBench=1&envCond=midday&envFrames=120&prof=1`. Use the district buttons, then Repeat after settling. Record the initial and settled windows separately at matched resolution and AQ, and revisit Citywide after each circuit. Compare against a normal boot on the same build to isolate the streaming policy. The grid and indexed kerb changes apply to both modes. The FX subtotal uses individual GPU effect timers and excludes scene, GI grid, weather LUT and shadows. An unavailable timer reports n/a. Browser heap peaks are sampled per window and exclude GPU memory.

### HI crown pilot (opt-in)

Use `?envBench=1&envSlice=bundaran_hi&envView=isometric&envCond=midday&envFrames=120&prof=1`, then repeat with `&hiTrees=1` at the same resolution. Check the HI crowns row for submitted far batches. The first number estimates stock triangles for the same submitted instance counts. Neither number measures visible pixels. The pilot affects only far crowns in the 840 m tile at (-1, 1). The original near trees, trunks, city overview, tree IDs and simulation remain in place. Missing atlas or unsupported bitmap decode keeps stock geometry.

Run `node scripts/bake-crowns.mjs` with ImageMagick 7 after changing tree prototypes or the foliage atlas. The 640 × 1280 RGBA atlas contains 25 views per species, with coverage-weighted colour, normals and depth. The bake checks all 400 frames at the three sampled mip levels. The PNG is about 525 KiB, with an estimated 4.17 MiB for the GPU texture including mips, excluding CPU bitmap and driver overhead.

Measured offline with one instance of each of 16 species, including trunks, the far prototypes use 454 triangles in total with stock foliage and 146 with impostors. This distribution does not represent actual HI tree counts. The atlas was inspected offline. Hardware rendering and timings remain unverified. Before widening coverage, compare idle and orbit frame times, heap, shadow alignment, silhouette jumps on view changes, palm coverage, alpha overdraw and transitions to near trees. The pilot introduces colour and depth material variants and an extra texture lookup for relighting.

### HI window pilot (opt-in)

Add `&hiFacade=1` to the same HI benchmark. Compare stock, windows only, crowns only and both flags together. The HUD counts eligible window modules in submitted batches, including any suppressed by vertex fade. A zero count means this view cannot establish the window cost change. Only streamed `win` primitives in the crown tile use the trimmed template. Landmark glass, shopfronts, neighbouring windows and the macro skyline stay unchanged. The pilot has its own place cache key.

The CPU fixture in `tests/hi-window.test.mjs` uses the real template and packer. One window with 16-bit indices went from 62 to 34 triangles and 3,720 to 2,040 bytes of packed attributes and indices. The mixed batch retained one draw. The opening, projecting sill and outer bounds are preserved. The central sash uses filtered pane coverage, including at close range, so its parallax needs a grazing-angle check. Compare daytime contact shading, rain and night emission, room identity across cache reloads, and frame times before rollout. These are geometry measurements only.

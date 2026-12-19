# JakSim Hybrid CPU and Native WebGPU Architecture

WebGL2 remains the default renderer. Use localhost or HTTPS. Remove the `backend` query parameter and reload to roll back. No world data, saved settings, or `package.json` dependencies change.

Default boot downloads **0 bytes** of WebGPU code (`dist/index.html` has zero WebGPU modulepreload tags; all Three.js r180 `three/webgpu` and `three/tsl` chunks load lazily only when opted in).

## Modes

| URL | Mode | `bridgeBytes` | WebGL2 `composer.render()` | Purpose |
| --- | --- | ---: | --- | --- |
| `/` (default) | `webgl2` | 0 | Active | Full authored Jakarta renderer (`7.48M` tris, full volumetric/cloud/GTAO/DOF post pipeline). |
| `/?backend=webgpu` | Per-pass mote bridge | `40 KiB` / batch (desktop) | Active | Legacy comparison baseline: WGSL computes spark/spray streaks and copies them into WebGL2 via `CanvasTexture` + `gl.copyTextureToTexture`. |
| `/?backend=webgpu-native` | 50/50 split-screen | 0 | Active (left half) | Live A/B comparator: WebGL2 on the left, zero-bridge Native WebGPU render graph on the right, locked to the exact same camera and authoritative simulation state. |
| `/?backend=webgpu-native&split=1` | Exclusive native WebGPU | 0 | Skipped when `ready` | Full-screen Native WebGPU render graph. `frame-loop.js` skips `renderDynShadow()` and `composer.render()` while keeping all CPU simulation ticks and the HUD alive. |

Use `window.__dio.setNativeSplit(0..1)` at runtime to scrub between full WebGL2 (`0`), split-screen (`0.5`), and exclusive Native WebGPU (`1`). Inspect telemetry via `window.__dio.backendAudit()`.

## Native WebGPU Render Graph and Compute Architecture

The core design principle established by the Mac mini M4 bridge benchmark is strict: **never expand cross-API WebGPU to WebGL2 copies**. Producers and consumers share GPU-resident `GPUBuffer` storage directly inside one WebGPU device:

- **Backend controller** (`src/engine/render-backend.js`): parses `backend` and `split`, exposes `isExclusive()`, hands off boot-time bake views (`uEnvSdfTex`, `uLUTex`) without retaining CPU copies, forwards `syncMotes`, `syncVfx`, `emitDebris`, `damage`, and `resetMotes`, and guarantees immediate fallback (`isExclusive() -> false`, `#webgpu-native` detached, WebGL2 resumed on the next frame) on adapter/device denial, validation failure, synchronous render error, or `device.lost`.
- **Tectonic analytical block compiler** (`src/engine/webgpu-blocks.js`): compiles `512 m x 512 m` streaming tiles (`radius = 3` desktop = `49` tiles = `3.58 km x 3.58 km`, `radius = 1` lite = `9` tiles) directly from `ctx.analyticalPicker` and `ctx.FT` (never reading detached WebGL VBOs). Emits outward CCW analytical normals, deterministic OSM/Jakarta typology wall and roof palettes (glass curtain-wall towers, civic/heritage, mid-rise residential, terracotta-roofed ruko/houses), elevated road and rail viaduct decks, procedural domes, and Tugu Monas (smooth marble pelataran/cawan/obelisk + gold flame), plus smooth central-difference DEM terrain grids (`48x48` desktop / `32x32` lite).
- **Architectural and geophysical TSL render graph** (`src/engine/webgpu-city.js`):
  - **Ground**: samples captured `uEnvSdfTex` and sRGB-linearized `uLUTex` bakes for green parks, travertine/urban blocks, asphalt roads, and water canals/pools, modulated by wetness roughness (`uWet`), excavated parabolic crater bowls and raised ejecta rims (`uCraterCuts` / `sim.ledger.craters`), cooling magma fissures, and flooded craters.
  - **Buildings**: persistent `vec4` `cuts` storage buffer per feature ID (`cutY`, `damageState`, `charHeat`, `seed`) updated sparsely via `addUpdateRange`. Vertex TSL handles structural collapse cuts, jagged fracture rims, height-scaled earthquake modal sway (`uQk`), and Alien singularity tidal pull (`uVoidDome`). Fragment TSL renders procedural multi-story recessed glass mullions, spandrel AO, blast soot char, nearby fire light bounce, and deterministic night interior windows (`uNight`) extinguished automatically when damaged (`state >= 2`).
  - **Frame lifecycle and pre-warm**: because `createComputeRenderer` stops Three.js r180's internal RAF loop (`renderer._animation.stop()`), `present()` advances `renderer._nodes.nodeFrame.update()` manually so `NodeUpdateType.FRAME` nodes (`PassNode` and `ShadowNode`) update every frame. `createNativeCity` also pre-warms `ground`, `shells`, `ShadowNode`, and `PostProcessing` inside a `device.pushErrorScope('validation')` block before returning `ready`, eliminating Frame-1 missing-shadow pop-in and catching driver WGSL rejections during `prepare()`.
  - **Single-encoder compute fusion**: all active compute nodes for the frame (sparks, 4-stage alpha VFX sort, trees, GPU debris, Rapier debris mirror, vehicles, citizens) are appended into one reused array and submitted via **one `renderer.compute(computeBatch)` call** (`1` Metal `MTLComputeCommandEncoder` per frame).
  - **Native HDR post-processing**: desktop (`!mobileLite`) renders through `PostProcessing` + `pass(scene, camera)` with a thresholded 4-tap HDR glow (`max(0, rgb - 1.35)`) and `AgXToneMapping` (`exposure = 1.24`). All 6 reversed-edge `smoothstep(hi, lo, x)` calls were converted to `1.0 - smoothstep(lo, hi, x)` to satisfy `tests/unified-rendering-invariants.test.mjs`.
- **Full-resolution native clouds and cirrostratus** (`src/engine/webgpu-clouds.js`): evaluates at 100% native WebGPU resolution inside `PostProcessing` (before the HDR glow addition) with `0` downsampled cloud render targets and `0` `bridgeBytes`, synced 1:1 to `ctx.U.uCl`, `ctx.U.uClY`, `ctx.cloudU`, and `ctx.cloudVeilU` (dormant when `ctx.U?.uCl` is absent). Reconstructs WebGPU top-down NDC rays against scene depth (`depthTex.load(ivec2(screenCoordinate.xy)).r`), raymarches up to 8 closest active clouds over 28 steps of C2 quintic 3D FBM multi-lobe cumulus using pre-AgX HDR `uClLCol`/`uClAmbT`/`uClAmbB` lighting, directional `ndl` sculpting, dual-tap solar self-shadowing, multi-scattering, Henyey-Greenstein silver lining, and soft depth feathering. Composites 2-layer C2 quintic silk cirrostratus (`clY + 96 m` and `clY + 154 m`, all 4 morphologies: Fibratus, Uncinus, Floccus, Undulatus, plus 22 deg solar halo and diorama `uMapXf` perimeter feathering) using analytic `pxScale` instead of `fwidth()` inside non-uniform control flow. Modulates `ground` and `shells` via `createShadowTransmittance(worldPos)` gated by `belowDeck` so tall towers poking above `uClY` are never darkened by clouds underneath them.
- **Restored high-resolution WebGL2 cloud and cirrostratus quality**: `src/core/capabilities.js`, `src/post/pipeline.js`, and `src/loop/shadows-wind-aq.js` raise desktop `cloudScale` to `0.54..0.75` (removing the old `0.38` hard clamp), raise `cirrusScale` to `0.68..1.0` (up from `0.33`), lift `cloudSteps` to `28..44` (removing the `18/24` step chop while keeping 2-tap `uClShSteps` during desktop camera motion), upgrade desktop `bakeCloudNoise3D` from `64` to `96` (`3.37x` finer 3D noise), preserve both desktop cirrostratus layers across AQ levels (raising `clFloor` to `28` and `targetCloudSc` to `0.82/0.88/0.94/1.0`), and apply a 5-tap smooth bilinear tent upsample (`sampleCloudSmooth`) in `blitMat` and `GRADE` on `tCloud`/`tFuseCloud` to remove IGN stipple without blurring full-resolution `tCirrus`.
- **O(active) additive sparks** (`src/engine/webgpu-sparks.js`): tracks occupied slots with a dense active list and generation stamp (zero CPU scan on empty frames), exposes fused `nodes` for the frame-wide compute encoder, and renders via atomic compaction + `drawIndexedIndirect`.
- **GPU 256-bin counting-sorted volumetric alpha VFX** (`src/engine/webgpu-vfx-compute.js`): executes a 4-stage WGSL compute pipeline (`clearSortNode` -> `binNode` frustum cull + depth histogram -> `scanNode` exclusive prefix sum -> `scatterNode` back-to-front scatter) into `drawIndexedIndirect` for `SMOKE`, `DUST`, `FINES`, `WAKE`, `CROWN`, `FLAME`, physically lit `SPRAY`, and `HALO` (`6,144` desktop / `1,536` lite), using procedural 3D WGSL FBM shading, alongside instanced molten meteor rocks, incandescent plasma sheaths, and ground-conforming shockwave rings.
- **Unified GPU world simulation buffers** (`src/engine/webgpu-world-compute.js`):
  - **Vegetation**: up to `32,768` desktop (`8,192` lite) trees indexed from `ctx.TREES` with sparse damage sync from `ctx.disaster.ledger.trees`, frustum/horizon-culled and wind/blast-deformed in WGSL, rendered in `1` `drawIndexedIndirect` call with shadows.
  - **Debris**: persistent GPU ballistic ejecta/shattered-glass physics solver (gravity, ground bounce with restitution and tangential friction) combined with a zero-bridge mirror of top-level Rapier `disaster-debris-*` `InstancedMesh`es (`4,096` desktop / `1,024` lite total), frustum-culled and drawn indirectly.
  - **Living mobility**: discovers top-level vehicle (`aVehId`, `aBrake`) and pedestrian (`aAnim0`) `InstancedMesh`es in `ctx.scene.children` without `scene.traverse` or edits to `src/sim/*`, frustum-culls them on GPU, and renders vehicles (`4,096` desktop / `1,024` lite, with corner bumper brake/headlight dots) and citizens (`3,072` desktop / `1,024` lite, with procedural gait sway) via `drawIndexedIndirect`.

## Lazy Production Bundle Sizes

From `vite build` (`vite v6.4.6`, `1,109` modules):

| Chunk | Raw | Gzip | Loaded on default `/`? |
| --- | ---: | ---: | --- |
| `webgpu-motes-*.js` | `3.01 kB` | `1.67 kB` | No (only `?backend=webgpu*`) |
| `webgpu-city-*.js` | `84.33 kB` | `31.21 kB` | No (only `?backend=webgpu-native`) |
| `vendor-webgpu-*.js` | `568.59 kB` | `159.03 kB` | No (only `?backend=webgpu*`) |

## Empirical Benchmarks (Mac mini M4, Chrome 159.0.8154.110, Apple `metal-3`)

### 1. Micro-fixture: 1,280 sparks (`384 x 384` RGBA8, median of 12 batches x 20 redraws)

Max normalized RGB error vs reference GLSL remained `<= 0.0133%` (`0.000132`) for the bridge and `<= 0.0177%` (`0.000176`) for standalone native sparks.

| WebGL2 existing | WebGPU to WebGL2 bridge | Native WebGPU sparks |
| ---: | ---: | ---: |
| `0.130 ms` | `0.660 ms` (`40 KiB` copy/batch) | `0.253 ms` (`0 B` copy) |

*(Small-batch timing varies with GPU contention; a contended rebuild run measured `0.240 ms` / `1.455 ms` / `0.298 ms`. The fixed command-submission overhead dominates at 1,280 sprites.)*

### 2. High-scale scaling: GPU-resident compute + cull + indirect draw (`384 x 384`, 50% frustum-culled, 12 batches x 20 redraws)

Compares CPU JS cull + 256-bucket depth sort + `Float32Array` pack + WebGL2 `InstancedBufferAttribute` upload/draw against GPU-resident Native WebGPU compute cull + atomic compaction + `drawIndexedIndirect` (`0 B/frame` steady-state upload):

| Total entities (`N`) | Visible (`N/2`) | WebGL2 (ms) | WebGL2 upload / frame | Native WebGPU (ms) | Native upload / frame | Speedup |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `16,384` | `8,192` | `0.210 ms` | `131,072 B` | `0.253 ms` | `0 B` | `0.83x` |
| `32,768` | `16,384` | `0.445 ms` | `262,144 B` | `0.273 ms` | `0 B` | `1.63x` |
| `65,536` | `32,768` | `0.825 ms` | `524,288 B` | `0.300 ms` | `0 B` | `2.75x` |

*(Uncontended run above; under heavier background contention WebGL2 scaled to `1.035 ms` at `65,536` vs Native WebGPU `0.318 ms`, `3.26x` faster. Native WebGPU stays nearly flat from `16k` to `65k` while WebGL2 scales linearly with CPU sort and upload bandwidth.)*

### 3. Live Jakarta production probe (`1280 x 720`, `dist/`, `0` console/page/WebGPU/GL errors)

| Metric | Default WebGL2 (`/`) | Exclusive Native WebGPU (`/?backend=webgpu-native&split=1`) |
| --- | ---: | ---: |
| WebGPU chunks requested | `0` | `3` (lazy) |
| `bridgeBytes` | `0` | `0` |
| Steady FPS / frame time | `19 fps` / `52.4 ms` | `60 fps` / `16.7 ms` |
| Native WebGPU JS + submit (`cpuMsEMA`) | n/a | `1.002 ms` (`0.898 ms` during meteor entry) |
| Compute encoder batches / frame | n/a | `1.00` (`76` batches / `76` frames steady; `344 / 344` active) |
| Resident native geometry / entities | n/a (`684` calls, `7.48M` tris) | `15,766` buildings (`49` tiles), `32,768` trees, `1,204` vehicles, `1,085` citizens (`3` indirect draws steady, `5` in disaster) |
| JS heap (`perf.memory`) | `2,244.6 MB` | `2,880.4 MB` (keeps WebGL2 scene resident for 0-frame device-loss fallback) |

**Full-resolution cloud and cirrostratus gate (`tests/webgpu-pixels.test.mjs` Test 4 and live split-screen):** on the Chrome `159.0.8154.110` Apple `metal-3` fixture (`260 m` dark spire poking above a `100 m` cumulus deck and 2-layer cirrostratus), Test 4 passed with `validationErrors: []`, `bridgeBytes: 0`, `roofClear: 108` vs `roofCloudy: 108` (exact 0-delta confirming no cloud shadow is cast onto roofs above `uClY`), `groundClear: 507` vs `cloudPeak: 686` (`+179`), and `maxJump: 31` (`< 60` smooth adjacent-pixel gradient). Visually inspected from `http://127.0.0.1:8099/?backend=webgpu-native&v=3` (`08:00 Morning`, `Clear`, `Ortho`, `200 m` scale, host-verified screenshot `final_step_83.png`): smooth, bright sunlit, non-pixelated cumulus puffs on both WebGL2 (left) and Native WebGPU (right), with a silky diagonal cirrostratus wisp crossing the vertical 50/50 split seam in aligned position, angle, density, and texture. (Note: the live Jakarta FPS table above was measured before enabling `webgpu-clouds.js` and the higher WebGL2 cloud resolution scales; re-benchmarking live FPS with clouds active has not been run yet.)

**Honesty boundary on live FPS:** this is **not** an equal-fidelity apples-to-apples benchmark. WebGL2 renders `7.48M` authored detailed landmark/streetscape triangles plus JakSim's full volumetric wake/cloud/GTAO/tilt-shift post pipeline. Exclusive Native WebGPU currently renders procedural analytical building shells, `env` + `lu` ground bakes (without micro-noise grass/paving grain or wide custom Monas stone aprons), procedural tree/vehicle/citizen meshes, and thresholded HDR glow (without the volumetric raymarched meteor wake volume yet; during the `besar` meteor probe, `530` `WAKE` sprites were hidden because `hideWake` was set for WebGL2's wake volume, while `5` projectiles, `58` sparks, and `22` non-wake alpha VFX rendered with `0` errors). The live meteor probe ended at `sim.time = 5.2 s` during entry before touchdown; post-impact crater excavation, glowing bowls, GPU ballistic debris, and night-window damage blackout (`39,139 -> 771` / `36,919 -> 34`) were verified in the Chrome 159 Metal-3 fixture (`tests/webgpu-pixels.test.mjs` Test 3).

**Hardware still unvalidated:** physical **iPhone 16** (iOS WebKit WebGPU), thermal throttling, long-session memory pressure, and full-city authored landmark parity.

## Reproduce

```sh
node --test tests/webgpu-backend.test.mjs tests/disaster-effects.test.mjs tests/asset-cache-overhaul.test.mjs
JAKSIM_WEBGPU_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node --test tests/webgpu-pixels.test.mjs
node scripts/audit-invariants.mjs --strict
npm run audit:geo && npm run build
```

## Notes for Future Three.js Upgrades

- In Three.js r180 TSL, chained `a.mix(b, t)` passes `a` as the interpolant (`mix(b, t, a)`). Always use the standalone `mix(a, b, t)` helper from `three/tsl`.
- `wgslFn(code, includes)` parses the primary function and resolves helper functions via the `includes` array.
- Three.js r180 `WebGPURenderer` mutates `camera.coordinateSystem` and `projectionMatrix` in-place; always clone into dedicated `ortho`/`perspective` cameras (`syncCamera`) so WebGL2 reverse-Z and picking stay untouched.
- Recheck `renderer._animation.stop()` and manual `renderer._nodes.nodeFrame.update()` when upgrading past Three.js r180.

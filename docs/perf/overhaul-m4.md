# JakSim Engine Overhaul: Architecture & Verification Status (`perf/efficiency-overhaul`)

## Commit Chain (Phases 0 through 6)

| Phase | Commit | Scope |
| :--- | :--- | :--- |
| Phase 0 + 1 | `0f94dbd` | Fault-safe `tick()` with 10-fault/1s circuit breaker, wall-clock World B eviction, live reveal gate, split GPU timers, truthful RT inventory, `ResourceRegistry`, offline spatial compiler v2 (`jkst` / `jkbk` / `tile-decode.worker.js` / `compiled-loader.js`). |
| Phase 2 | `aa23096` | Prebaked `surf-height.bin.gz` & `core-bakes.bin.gz` fast paths, removed synchronous main-thread `solveDir()` / `requestIdleCallback` wind solver, packed `Float32Array` tree buffers, integer spatial hashes (`_k2`) + `O(N)` `compactTrees`, camera-first `TileStreamManager` (`REAL_BLDG` upload + `attachCpuDropOnUpload`). |
| Phase 3 | `8181719` | Collapsed 6,249 street-furniture `InstancedMesh` draws into 3 HLOD-banded static merged 840m tile meshes (`aStrAnchor`) + 3 unified hardware `InstancedMesh` pools; merged `archSolidPBR_shared` landmarks into 640m cells (`archSolidMerged`) with vertex-baked color & `aArchM`; shared `uRkEnable` program hook removing `_rkNoPiston` clones; fixed `_finalKey` suffix splitting; lean `pedGeo` (604 -> ~148 tris/ped); unified 5 dynamic landmark shader factories. |
| Phase 4 | `fddcace` | `EDGE_TILES` (512m) & incremental `VEH` / `SPBU_VEH` occupancy tracking eliminating all full-`VEH` scans in `stepTraffic`; `PED_TILES` (256m) grid eliminating 11,200-ped scans in `stepPeds`; zero-traverse `renderCityShadow` via dedicated layer 6 + `shadowRegistry`; continuous `time_scrub` shadow amortization (~10.5 Hz sun cascade / ~4.5 Hz city shadow + instant pause settle); staggered fixed-step simulation scheduler removing `frame % 6` pile-ups. |
| Phase 5 | `3d8cd80` | Zero-copy `SceneRenderPass` bypass when `CFG.msaa === 0` & GTAO off (with feedback-loop-safe `composer.swapBuffers` guard); `VolumetricPass` collapsed from 8 HalfFloat RTs to 3 HalfFloat + 2 RGBA8 RTs (`rt2`, `hF0`, `hF1` removed, static spatial IGN fan, midday blur skip, idle 4x4 auto-shrink); `CloudOverlayPass` zero-blit bypass at street level; `BokehPass.fastMode` pre-filter bypass under AQ pressure; independent Dual CPU/GPU AQ governor (`AQ.cpuLvl` + `AQ.lvl`). |
| Phase 6 | *(current)* | Automated regression harness modes (`soak_all`, `resize_storm`, configurable `worldb_soak` cycles) + `cpuMs` / `cpuLvl` / `loopFaults` telemetry in `src/core/bench-harness.js`. |

## Verified Invariants & Measurements So Far

- **Production Build (`npm run build`)**: Clean build (401 modules transformed, `dist/` built in 32.16s).
- **Strict Static Audit (`npm run audit:perf -- --strict`)**: `0 violation(s), 1 note(s)` across all 14 invariant checks (Phases 0 through 5).
- **Verified Native Browser Runs (Phase 2 & Phase 3)**:
  - `loopFaults`: `0`, console errors: `0`.
  - `world_b_soak deltaAfterDispose`: `{ geometries: 0, textures: 0, programs: 0 }`.
  - Boot subsystem cuts verified in Phase 2: `surfaceMaps: 0 ms`, `aoBake/greenBlur/smogBake/luBake/windField: 5 ms` each, `treePlace: 3,502 ms -> 358 ms` (9.8x), `vegAndBakes: 4,612 ms -> 1,321 ms`, `tileStream: 300/304` pumped incrementally at ~3.9 ms/frame.
  - Visual parity inspected on Monas, Bundaran HI, Thamrin, and Menteng/Kebon Sirih screenshots (`0` errors).

## Pending Final Quantitative Capture (Blocked on Hub Webview Re-Attach)

Following an Antigravity host restart, the built-in native browser subagent reported `conversation is not open in any Hub window; please open this conversation in a Hub window and try again`, so the final post-Phase-5 production benchmark (`?prof&bench=auto` + `?prof&bench=soak_all` + live Monas/World B parity screenshots) has not yet executed.

Once this conversation is open in a Hub window, run against the HMR-free production preview server (`http://127.0.0.1:8109/`):
1. `http://127.0.0.1:8109/?prof&bench=auto` (all 9 views + `time_scrub` + `world_b`)
2. `http://127.0.0.1:8109/?prof&bench=soak_all` (World B cycle soak + 16x `resize_storm` + `loopFaults === 0`)
3. `http://127.0.0.1:8109/` (live Realism & World B visual inspection)

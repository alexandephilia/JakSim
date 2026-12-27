# Destruction, contacts and building articulation

Status: verified findings from released lanes on 2026-12-22 (uncommitted working tree at HEAD `cac4760`). Limits below remain unverified.

Evidence: lane test receipts recorded in the 2026-12-22 handoff archive (`memory/archive/handoff-2026-12-22.md`): 483 focused passes + 8 skipped, Chrome 17/17, `tests/building-city-loads.test.mjs` 108,368 isolated compiled footprints / 20,961 frame plans / 87,406 segmented plans / zero invalid loads, focused physics 469 passed + 7 skipped, build 7.99 s and 9.22 s.

## Rubble and combustion

- Source: `src/sim/` navigation and debris terrain paths, `src/disaster/` responders, `public/` WebGL volume flames and FRIDA fire field wiring.
- Live rubble triangles feed navigation, pedestrian impacts, debris terrain and fire support. Mass-sensitive pile height and friction-dependent deck travel are implemented. Fire attaches to moving decks and facades. One reclaimable FRIDA fire field accepts eight local sources; overflow uses particle smoke.
- Smoke centroid checks at 3 s: oil 14.21 m, wood 16.09 m (fixed source, spacing, elapsed time).
- Unverified: simultaneous citywide rigid destruction, GPU frame cost, physical mobile frame rates, visual capture sign-off.

## Building articulation and structural loads

- Source: `tests/building-city-loads.test.mjs`, `docs/cinematic-miniature.md` (now pointer to `docs/jaksim-contract.md`).
- Courtyard-aware inertia, breakable section joints, directional floor loads and mass transfer feed released plates and cladding. Regular houses, ruko and apartment frames use rigid pieces when admitted. Staged sections preserve source geometry where available.
- The load test covers isolated compiled footprints and plans, not simultaneous solver admission or streamed runtime geometry.
- Known failing wider building tests as of 2026-12-22: four renderer failures (facade filtering, cavity, PBR, roof). Do not report them as fixed.

## Citizens, contacts and impact effects

- Source: `docs/jaksim-contract.md`, disaster contact probes and pedestrian mobility paths (`src/sim/`, `src/disaster/`).
- Pedestrians check connected exits at spawn, release stale reservations, approach along walkable pavement while awaiting A*, and take constrained turns. Ordinary walking pace increased 16%. Temporary local routes never count as completed trips.
- Contact probes account for instance scale and residual penetration after joint corrections; both LODs retain falls. Bounded directional impact spray exists. Contact samples do not prove vertex clearance throughout interpolation.
- Observed samples at 1920x1080 with 1,400 people: 0/1012, 1/986 and 1/1020 continuous walkers stayed within 0.5 m of start across three 260-frame windows; unresolved ID 1370 near (-475.31, -352.92) retried without nearby people. Sampled FPS 14 to 31, not a performance signoff. Samples predate extracting the arrival handler.

## Destruction shadows and physical ownership

- Source paths: `src/disaster/{destruction-shadow,ghost-fall,collapse-view,slab-fracture,fracture-view,debris,fracture-lattice,multiphysics,structures,physical-piece}.js`, `src/loop/shadows-wind-aq.js`; secondary impacts touch `src/disaster/{quake,mobility,citizen-contact,fragment-vehicle,simulation}.js`; articulation in `src/disaster/citizen-articulation.js` and tests `tests/{citizen-articulation,physical-fracture,shadow-pan-stability}.test.mjs`.
- Keep the source mesh resident for the fall pass test. Dry terminal infall suspends fresh dust injection, strengthens angular flow and drives the existing volume outward on release. Ground test loads administrative JSON.
- Chrome 16/16 passed on damage, meteor field, terrain and Rift world light. Earlier full check retained traffic, world/site and renderer contract failures; no full-city performance or mobile signoff.

## Confirmed mistakes and prevention

- Never claim citywide physical destruction or full-city performance from focused fixtures or desktop samples.
- Never remove the fall pass source mesh early; it breaks shadow continuity checks.
- Keep new live Three roots owned via named `ctx.resources` scopes with `userData.dyn = true`; do not let cold store adopt them.
- Renderer contract failures in the wider building group are pre-existing scope limits, not silent passes.

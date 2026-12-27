# Junction clearance review

Run `node scripts/audit-junction-clearance.mjs` on the [candidate world](world-reconstruction.md). Add `--canonical` for the second snapshot or `--inspect w761763510_w0` for a specific incoming way. The audit reads the local review cache, prints JSON and never writes the live atlas.

For each vehicle class, select junctions with at least three eligible ground arms. Exclude steps, footpaths, private or conditional access, separated decks, and directions inconsistent with one-way travel. Each ordered pair of distinct arms counts once per vehicle class. The audit checks physical space independently of legal turn restrictions. A contained movement still needs route authorization.

The rear axle follows a circular arc tangent to the two lane centrelines. The minimum radius is wheelbase divided by the tangent of maximum steering angle. Try that radius, then 1.25, 1.5 and 2 times that radius. Use the larger of the simulation body and collision box dimensions, assuming the axle pair is centred on the body. Between samples, bound the swept rectangle with a convex hull inflated by the maximum corner chord error. Subtract convex approach and junction polygons. Uncovered area above 0.00001 square metres fails that interval.

| Result | Meaning |
| --- | --- |
| `contained` | At least one tested lane pair and radius fits. `widerOnly` counts the subset requiring a larger radius. |
| `footprintReview` | At least one arc fits the pavement, but every tested pavement fit intersects a projected building. The first witness includes source ID, inventory index, status and a vertical review hint. |
| `outside` | At least one arc could be tested, but none fit. Inspect the junction before changing roads. |
| `needsContinuation` | The approach geometry does not support a complete local test. Stop at a branch, reversal, sharp bend or change of way. |
| `partialPavement` | An excluded arm shares the patch. Verify the usable portion before rejecting the movement. |
| `axial` | Near-straight traversal or reversal requires a separate test. |

The audit uses final clipped pavement when present. Horizontal strips between consecutive polygon vertex heights preserve disconnected fragments and holes. A fully clipped approach contributes no pavement. A failed partition invalidates the audit. An uninterrupted approach can contribute up to six additional tangent sections, stopping once the approach reaches 60 m or the next turn exceeds about 20 degrees. Tangency points must land within their actual segments.

## Building clearance

Add `--conflicts` to print movements requiring footprint review. Add `--bends` to audit nodes with exactly two incident edges separately. The check reads the matching world and coverage packs, verifies inventory indices, IDs and source revisions, then indexes 108,368 buildings and 209 parts in core or 112,872 buildings and 232 parts in canonical, using 16 m cells. It respects courtyard holes. A positive intersection above 0.0000001 m² per convex piece triggers review. Boundary contact alone passes. The test includes uncertain, delegated and raised footprints. Confirm actual ownership, headroom and live geometry before treating an overlap as a blockage.

`--owners --conflicts` adds module references and registration evidence to every contact. The inventory index distinguishes a building and part even when both carry the same source ID. Each contact counts once per pavement-fitting arc. `common` counts movements with at least one record intersecting every fit. `multiple` counts movements touching several records. `parentOnly` and `raisedOnly` flag cases requiring child geometry or clearance measurements. A source minimum height alone cannot exclude columns, supports or low fixtures. A module lookup alone cannot confirm a mesh was built.

After a footprint conflict, try the remaining standard combinations, then fill gaps between radius factors in sixteenths. `alternate` counts successes after a conflict, including changes of lane or tangent. `refined` counts the subset requiring extra radius probes. No road is widened. At the 8 m right-angle test bend the centred car fails at minimum radius and fits at 1.25 times minimum in both directions.

Each cell below shows clear movements / footprint reviews. Other outcomes remain separate. Counts are per ordered movement and vehicle class, so the same building can appear repeatedly.

| Snapshot and node type | Car | Bus | Truck | Motorcycle |
| --- | ---: | ---: | ---: | ---: |
| Core junctions | 8,052 / 51 | 1,929 / 26 | 2,584 / 28 | 31,899 / 124 |
| Canonical junctions | 8,540 / 57 | 2,158 / 38 | 2,966 / 44 | 33,391 / 132 |
| Core two-arm nodes | 13,231 / 397 | 4,056 / 134 | 5,371 / 214 | 30,140 / 353 |
| Canonical two-arm nodes | 14,079 / 455 | 4,391 / 169 | 5,890 / 309 | 30,479 / 364 |

Of 8,103 core car junction movements that fit pavement, 54 needed review after the standard probes. Three passed refinement. Example remaining witness: `w203858740` to `w537586083` at `(-946,1240)` intersects the projection of `w974882100`. These are candidate geometry checks. Live route tracking, moving traffic, medians and disaster debris need separate verification.

## Runtime and release

The route planner checks approach-specific permissions, time windows and via-way history during search. Each search state combines a directed edge with the longest suffix of the trip that still matches a restriction prefix. A longer legal approach can survive a merge with a cheaper restricted approach. Repeated edges from one source way preserve the prefix. Search never commits driver history. Deadlock alternatives and entry checks use the same access and turn checks. Bounded expansion can still miss a distant destination.

`?junctionPilot=1` keeps shared ground-road vertices fixed during smoothing and supplies both interior arms to the crossing and apron builders. It does not enable the candidate atlas. Run `node --test tests/junction-pins.test.mjs` for both atlas geometries and both smoothing profiles. The full traffic fixture compares smoothed core roads with and without pins, using simplified elevations and no renderer. Run `JAKSIM_JUNCTION_RELEASE=1 node --test --test-name-pattern='compare directed road' tests/traffic-deadlock-invariants.test.mjs` for the strict gate.

The Node fixture retained all 18,942 road IDs and admitted three short private connectors and one public spur. Direct ordered way pairs increased from 43,366 to 43,804, with 469 additions and 31 removals. Dead ends decreased from 3,941 to 3,798. The split at `(-1185.5, -960.5)` now follows the canonical private junction. The original fragments must match before correction. Each short private gate must connect a service terminus to an interior vertex of a private service road. The gate retains its own access policy.

The 80 m diagnostic searches from any edge of the source way and ignores trip permissions. It found structural alternatives for 26 removals. This does not establish legal access or end-to-end route parity. Five pairs still lack a short alternative:

| Movement | Evidence and outstanding review |
| --- | --- |
| `w1347510295` to `w594820379` | The intervening `w674365422` runs the opposite way. Do not reinstate the direct gap jump. |
| `w28378193` to `w28378190` | Laksana I to III turns 141°. The tested motorcycle envelopes leave the pavement. |
| `w1109628071` to `w1386166569` and reverse | 148°. A motorcycle arc fits only in the first direction. Verify runtime connector tracking before enabling it. |
| `w1391075925` to `w1572153952` | Busway turn of 147°. No complete local bus arc was established. |

The sharp turns are suppressed by the runtime direction filter. A failed local arc test does not prove a movement is prohibited. Keep the strict release gate closed pending legal and physical review.

## Browser graph before rendering

Run `node scripts/audit-junction-clearance.mjs --runtime` against the core development server on port 8387. Add `--bends` for two-arm nodes or `--inspect w203858740` for individual matches. A different server URL may be passed as an argument. Match both road IDs, ground tags, endpoints within 0.75 m and direction dot products of at least 0.94. On continuous same-way edges, project onto the polyline and compare headings sampled 2 m before and after the projection. Multiple matches remain ambiguous. These tolerances are diagnostic choices. No matches are used to close roads automatically.

Monday 09:00, ordinary access with no prior turn history. Each value counts candidate footprint conflicts with one eligible graph match, including continuous lanes. A match identifies a place to test actual movement. It does not prove a live vehicle struck a building.

| Graph | Car | Bus | Truck | Motorcycle |
| --- | ---: | ---: | ---: | ---: |
| Default junctions | 29 | 6 | 5 | 106 |
| Pilot junctions | 32 | 6 | 5 | 117 |
| Two-arm nodes, both graphs | 208 | 25 | 13 | 326 |

Of 51 car junction reviews, the pilot matched 31 eligible transitions and one eligible continuous edge. Sixteen were restricted and three unmatched. At Grand Indonesia the West Mall part `w120691365` and parent both intersect the candidate arc. Neither graph admitted the car transition at the sampled time. The separate skybridge has authored support columns, so a raised minimum height cannot decide underpass clearance alone.

Run `node scripts/e2e/junction-parity.mjs http://127.0.0.1:8387 --graph-only`. The app stops after traffic initialization. Chrome measured 43,458 to 43,880 directed source pairs, 456 added and 34 removed, with dead ends falling from 3,881 to 3,742. Both graphs had zero invalid edge lengths. The strict comparison fails on any removal.

At Monday 09:00, 19 removed pairs had at least one eligible baseline transition under the four tested modes without special trip permissions. The search matches travel direction and endpoints within 3 m, counts distance across gaps and intermediate roads up to 80 m, and tracks restrictions starting with no prior trip history. Cars reached 6/8 baseline transitions, motorcycles 14/18, buses 0/1. No truck transition qualified. Counts overlap by mode. The remaining 15 pairs still need review for other modes, times and authorized trips.

The reviewed 3.35 m service spur `w1105574802` appears in both snapshots. Restoring it raised motorcycle alternatives from 12 to 14 via the tertiary road. The two unresolved car movements also fail for motorcycles at `(-1061,3863)`. The other motorcycle cases are Laksana and `w494970830` to `w485270642`, where `w684293795` is just 1 m wide. The busway remains unresolved. Graph reachability does not establish swept clearance, actual steering or trip completion.

Omit `--graph-only` for rendered parity. No captures are saved. Headless Chrome disconnected before full hydration on both Metal and SwiftShader. The native OpenCode browser completed full pilot hydration. A paired default/pilot render comparison remains open.

## Bundaran HI circulation

The original native pilot had 36 of 36 tracked vehicles stationary across consecutive observations. A motorcycle crossed two lanes on the 4 m west seam of `w1075646691`. Keeping lane indices on equal-width ring connections restored initial movement, but a second jam formed where an inner-lane car crossed an outer motorcycle on the way to Jalan Haji Mohammad Saleh Ishak. A 90 s sample then recorded 152 transitions and a 54.8 s hold. The fork check uses the previous edge and lane of vehicles on the other branch. It protects crossing traffic until the rear clears one approach width. This is a conservative distance estimate; the collision solver remains active.

Reproduce on the hydrated pilot at camera `(-540,1252,13.3,2.356,0)` and 14:00. Run `await (await import('/scripts/e2e/hi-flow.js')).observeHI(__dio,240)` in the development tab. Every 500 ms the probe checks all ring edges with midpoints within 85 m of `(-496,1256)`. It counts observed edge changes and the longest time within 1 m of an anchor on the same edge. Leaving the sample includes portals and wrecks. Browser time is wall time.

The fork fix alone left a separate conflict at `w1075646690`. Bus 53 entered the ring while motorcycle 3036 was crossing, leaving truck 1096 within 1 m of its position for 119.4 s during a 130 s observation. The busway and ring now check both approach queues and recently departed vehicles at a shared node. The hold line uses the two widths and final tangent angle. Vehicles already past it can clear, and trailing length includes the articulated section. This estimate assumes locally straight approaches and only tracks the immediate outgoing edges.

Bus followers also check the crossing while following a leader. A waiting ring queue gets a chance to restart between buses. On continuous ring lanes, riders retain longitudinal headway across the seam even when their lateral offsets would permit filtering. The latter covers the observed lock between motorcycles 3132 and 3062.

`JAKSIM_HI_SOAK=1 node --test --test-name-pattern='Bundaran HI' tests/traffic-deadlock-invariants.test.mjs` exercises 240 simulated seconds with simplified traffic and no rail geometry. Default: 29 vehicles, 89 transitions, longest hold 2.5 s. Pilot: 40 vehicles, 176 transitions, longest hold 6.5 s.

Native pilot, 260.46 s: 118 distinct IDs, 427 transitions, longest measured hold 58.93 s. A separate 120 s sample observed departures from all 12 ring edges and no road overshoot above 2 m. Only one of 29 vehicles exceeded 0.5 m/s at the end of the 260 s window. A merge queue between `w1105764510` and the Sudirman approach cleared after that window: car 1506, rider 3952 and follower 1420 were all seen on later edges. The window truncates ongoing waits. Long queues remain an open issue, especially at this merge. No vehicle was moved or removed by the probe.

## Grand Indonesia live geometry

On the development server open `/?e2e=landmark-clearance&junctionPilot=1#cam=-752.5,1277.5,5.5,0.785,0&t=14`. After hydration, disable tilt and bloom, select clear weather and call `window.__landmarkClearance()` once per animation frame. It measures new vehicle poses against 2,270 local triangles submitted by Grand Indonesia before CPU geometry release. It clips each triangle against a yaw-aligned vehicle footprint and reports the minimum height above the pose origin. The test excludes trailers, pitch, roll, other owners and wrecks. It samples poses, so it cannot establish continuous clearance or roof margins.

The first native run found 339 non-portal, non-wreck vehicles over 2 m beyond their road ends in one citywide snapshot. Box van 936 on `w567637538` reached the West Mall wall despite its road ending about 70 m away. A repeated minute recorded nine ground contacts. Terminal vehicles now hold at the road end if no legal continuation exists and retry as they approach. Median links distinguish opposing approaches from through traffic. The closure test blocks both exits and verifies recovery via `w567637535`.

Final native pilot run: 47.931 s to hydration, 47,909 directed edges. Over 60.015 s, 639 local pose samples, 313 beneath geometry across four vehicles, minimum 10.048 m above the pose origin. No ground contacts. Every tenth animation frame, zero vehicles exceeded the 2 m threshold. Van 936 proceeded from `w567637538` through `w567637535` to `w567637536`. At 656 × 800 the instrumented tab delivered 1,881 animation callbacks, about 31.3 per second. This does not establish 1080p or mobile performance.

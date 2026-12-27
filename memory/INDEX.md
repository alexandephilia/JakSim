# Memory Index

Navigation aid, not a source of truth. At session start read this file and the current `HANDOFF.md`. Load only notes relevant to the current task; never recursively load the whole directory. Follow linked notes only when their dependencies are relevant. Always verify current source code, generated snapshots and tests before acting on a note.

## Active notes

| Note | Use when | Status |
| --- | --- | --- |
| [world-reconstruction.md](world-reconstruction.md) | Sandbox world contract, candidate snapshots, building admission, height provenance, audit gates | verified 2026-12-22, cutover deferred |
| [parcel-use-zoning.md](parcel-use-zoning.md) | Parcel exclusions, frontage, driveways, motor incidence and zoning audit | verified 2026-12-22, candidates compiled; live unchanged |
| [destruction-runtime.md](destruction-runtime.md) | Rubble, combustion, building articulation, contact/impact behaviour, destruction shadows | verified 2026-12-22, scope limits listed |
| [rendering-and-geography-pilots.md](rendering-and-geography-pilots.md) | Rendering budget, lot batches, roof projection, opt-in pilots, bounds and access | 2026-12-27, see scope per entry |

## Writing rules

- `HANDOFF.md` is a rolling snapshot, never an append-only log. Rewrite and consolidate it to `<= 1,000` tokens; do not append session logs.
- Promote verified architectural findings, root causes, decisions, reusable lessons, confirmed mistakes and prevention strategies into the matching note above.
- Update existing knowledge before creating a duplicate note. Mark outdated or unverified claims explicitly.
- Every permanent note carries `Status:` and `Evidence:` lines, cites actual source paths, symbols, commits and verification evidence, and never stores raw logs, complete source files, conversation transcripts or speculation.
- Archive obsolete history under `memory/archive/` outside the default retrieval path. Do not load archives unless tracing history.

## Archive (do not load by default)

- `memory/archive/handoff-2026-12-22.md`: pre-consolidation snapshot of the rolling handoff log.

---
id: PBI-035
title: Generate in a worker and route by seed
phase: P4
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-034, PBI-027]
plan_ref: "Phase 4 → 4.6 Routing; Pipeline (Web Worker)"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-035 — Generate in a worker and route by seed

## Why
As a player, I want to open `/case/<seed>`, a random case from the title screen, or today's daily case, without the page freezing, so that there's always a new case to play and cases can be shared by link.

## Scope
**In:** the `worker` system (the back-end seam, [architecture.md](../../../architecture.md#seams)): `protocol.ts` (typed, serializable messages), `worker.ts` (runs `gen`), `client.ts` (`generateCase(seed)`); `/case/[seed]` generating in the worker behind a "Setting the scene…" loader; the title screen picking a random seed; a daily case seeded by today's date; "New case" in the status bar.

**Out:** the story intro (P7).

## Acceptance criteria
- [ ] Opening `/case/<seed>` shows the loader, then a playable case; the UI never freezes.
- [ ] The same URL always gives the same case.
- [ ] The title screen starts a random case; "Daily case" uses today's date ([Q-14](../../open-questions.md#q-14)).
- [ ] The static build serves `/case/<seed>` through the SPA fallback.

## Tasks
_Added at refinement._

## Technical notes
- Random seed for the title screen: the one place where a non-seeded source is fine (it *picks* a seed); keep it outside `#lib/gen`.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.

---
id: PBI-016
title: Add the seeded RNG with forks
phase: P2
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-003]
plan_ref: "Phase 2 → Seeded RNG"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-016 — Add the seeded RNG with forks

## Why
As a developer, I want one seeded RNG with independent forked streams, so that a seed always reproduces the same case and asset changes never change the puzzle ([ADR 0003](../../../decisions/0003-seeded-determinism.md)).

## Scope
**In:**
- `src/lib/shared/rng.ts`: `rngFromSeed(seed)` as in plan.md (string hash + mulberry32), returning `next`, `int`, `pick`, `shuffle`, `fork`.
- An exported `Rng` type; both exported from `shared/index.ts`.
- `shared/index.ts` system docstring and a short `fp.ts` with the helpers the RNG and P2 need (e.g. `pipe`), nothing speculative.

**Out:**
- Using it in generators (P4, P5).

## Acceptance criteria
- [ ] Given the same seed, two RNGs produce the same first 1,000 values.
- [ ] Given different seeds, the sequences differ.
- [ ] `fork('a')` gives the same stream no matter how many values the parent or another fork has drawn.
- [ ] `int(min, max)` stays within `[min, max]` inclusive and hits both ends over many draws.
- [ ] `pick` and `shuffle` don't mutate their input; `shuffle` returns a permutation.
- [ ] `pick([])` has defined behavior (throws, with a clear message) instead of returning `undefined` silently.
- [ ] A snapshot test pins the first values for a fixed seed, so an accidental algorithm change is caught.
- [ ] `rng.ts` is the only file allowed to use `Math.random` (lint), and it doesn't need to.

## Tasks
- [ ] PBI-016.T1 — Port `rngFromSeed` from plan.md with types
- [ ] PBI-016.T2 — Make `pick` on an empty array throw; type `Rng`
- [ ] PBI-016.T3 — Tests: determinism, fork independence, ranges, no mutation, snapshot
- [ ] PBI-016.T4 — Update docs and tracker

## Technical notes
- The plan puts the RNG in `case/rng.ts`; [ADR 0005](../../../decisions/0005-self-contained-systems.md) moves it to `shared`, because `gen` and `assets` need it too and it isn't a puzzle concept.
- Fork labels are part of the seed contract (ADR 0003): list the labels in a comment at the top of `rng.ts` as they get added.
- With `noUncheckedIndexedAccess`, `arr[i]` is `T | undefined`; `pick` should still return `T`.

## Test plan
- Vitest, as in the acceptance criteria. Includes a 10,000-draw range check for `int`.

## Log
- 2026-12-21 — Created.

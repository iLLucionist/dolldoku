---
id: "0003"
title: "Seeded determinism with forked RNG streams"
status: accepted
date: 2026-12-21
---

# 0003 — Seeded determinism with forked RNG streams

## Context
Cases are shared by URL (`/case/<seed>`) and there's a daily case. Everyone opening the same seed must get the same puzzle and the same look. Bugs must be reproducible from a seed. And asset code will keep changing long after the level generator is stable; those changes mustn't change which puzzle a seed produces.

See [plan.md](../plan.md), "Phase 2 → Seeded RNG".

## Decision
- **One seed reproduces the whole case:** layout, furniture, people, clues, models and colors.
- All randomness goes through `rngFromSeed(seed)` in `#lib/shared/rng.ts` (mulberry32 with a string hash). The plan put it in `#lib/case/rng.ts`; [ADR 0005](0005-self-contained-systems.md) moved it.
- **Each subsystem forks its own stream** with a fixed label: `fork('layout')`, `fork('furnish')`, `fork('solution')`, `fork('clues')`, `fork('assets')`… A fork depends only on the seed and its label, not on how much another stream was used.
- `Math.random`, `Date.now()` and other non-deterministic or order-dependent sources are banned in generation code. ESLint enforces the `Math.random` ban outside `rng.ts`.
- Fork labels are part of the contract: renaming one changes every seed's output for that subsystem, so it counts as a breaking change.

## Consequences
- Seeds are shareable and bug reports are reproducible.
- Changing asset code changes how a seed *looks*, never which puzzle it *is*.
- Generator tests can run thousands of fixed seeds and compare results.
- Changing the RNG algorithm, the hash, or a fork label changes existing seeds; that needs a new ADR.
- Developers must be careful with iteration order (sort with comparators, avoid relying on unsorted `Set`/`Map` input).

## Alternatives considered
- **One shared RNG stream for everything** — simpler, but any extra random call in asset code would shift every later value and change the puzzle.
- **Store generated cases instead of seeds** — works for a daily case, but loses infinite shareable cases and makes URLs heavy.
- **`crypto.getRandomValues` or `Math.random`** — not reproducible.

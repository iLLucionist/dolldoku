---
id: PBI-027
title: Add the status bar, accusation and win screen
phase: P3
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-024, PBI-025]
plan_ref: "Phase 3 → HUD (StatusBar); Done when"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-027 — Add the status bar, accusation and win screen

## Why
As a player, I want to accuse once my placement is complete and valid, and see who the murderer was, so that solving the case has an ending.

## Scope
**In:** `StatusBar.svelte` with case name, seed, rotate buttons, "New case" and **Accuse** (enabled only when the placement is complete and valid); a win screen naming the murderer; a route that loads `hand-01`.

**Out:** generated cases (P4).

## Acceptance criteria
- [ ] Accuse is disabled until the placement is complete with no violations.
- [ ] Given the solved `hand-01`, Accuse shows a win screen naming the murderer.
- [ ] The rotate buttons do the same as Q/E.
- [ ] `hand-01` can be solved start to finish in the browser (the P3 milestone).

## Tasks
_Added at refinement._

## Technical notes
- Which route serves the hand-written case and what "New case" does before P4: [Q-12](../../open-questions.md#q-12).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.

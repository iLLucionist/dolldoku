---
id: PBI-025
title: Add the suspect tray, clue cards and object legend
phase: P3
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-023]
plan_ref: "Phase 3 → HUD (SuspectTray, Notebook); docs/rules.md → Playing aids"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-025 — Add the suspect tray, clue cards and object legend

## Why
As a player, I want each suspect's portrait and clues together, and a legend naming the case's objects, so that I can read the case at a glance.

## Scope
**In:** `SuspectTray.svelte` (portrait cards; click to select), `Notebook.svelte` as clue cards per suspect (manual check-off; broken clues in red), and an object legend listing each object's name and icon.

**Out:** the notes grid (PBI-026).

## Acceptance criteria
- [ ] Clicking a portrait selects that suspect for placing.
- [ ] Each suspect's clues are shown together; I can tick them off by hand.
- [ ] A clue the current placement breaks shows in red; open clues don't.
- [ ] The object legend shows every object in the case by name.

## Tasks
_Added at refinement._

## Technical notes
- Uses the three-valued clue evaluation from PBI-017.
- Anonymous "someone in room X" clues: where their card goes is decided at refinement ([Q-22](../../open-questions.md#q-22)).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.

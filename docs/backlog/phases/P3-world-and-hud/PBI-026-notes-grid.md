---
id: PBI-026
title: Add the notes grid
phase: P3
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-023]
plan_ref: "docs/rules.md → Playing aids (notes grid); ADR 0004"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-026 — Add the notes grid

## Why
As a player, I want a blank copy of the board where I can put a cross where someone can't stand, or a person's initial, so that I can puzzle the way the rules sheet describes without placing anyone yet.

## Scope
**In:** a notes grid in the HUD (or a notes mode on the board: decided at refinement), per cell a cross or one or more initials; clear one cell or all notes.

**Out:** automatic candidate elimination (not in the rules sheet or plan).

## Acceptance criteria
- [ ] I can mark any cell with a cross or with a suspect's initial, and remove marks.
- [ ] Notes don't affect validation or the solution.
- [ ] Notes survive rotating the camera and picking people up.
- [ ] Usable on a phone-size screen.

## Tasks
_Added at refinement._

## Technical notes
- Added at the owner's request (2026-12-21) from the rules sheet.
- Whether notes persist across page reloads isn't decided; default no.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.

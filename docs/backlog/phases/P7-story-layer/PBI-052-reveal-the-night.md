---
id: PBI-052
title: Replay the night in a reveal
phase: P7
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: could        # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-027, PBI-041]
plan_ref: "Phase 7 → Reveal"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-052 — Replay the night in a reveal

## Why
As a player, I want a short replay after solving (figures walking to their cells, lights dimming, the victim's room spotlit), so that solving a case ends with a moment.

## Scope
**In:** a reveal animation after a correct accusation.

**Out:** cutscenes beyond the board.

## Acceptance criteria
- [ ] After accusing correctly, figures walk to their solved cells and the victim's room is spotlit.
- [ ] The reveal can be skipped.

## Tasks
_Added at refinement._

## Technical notes
- No per-frame allocations in the animation task.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.

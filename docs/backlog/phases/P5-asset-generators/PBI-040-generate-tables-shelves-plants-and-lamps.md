---
id: PBI-040
title: Generate tables, shelves, plants and lamps
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-037]
plan_ref: "Phase 5 → 5.3, categories/"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-040 — Generate tables, shelves, plants and lamps

## Why
As a player, I want the rest of the furniture to vary per case too, so that rooms look furnished and themed.

## Scope
**In:** generators and outline-safe `paramSpace` for table, shelf, plant and lamp, with the golden-room pieces as default presets.

**Out:** seating and soft furniture (PBI-038).

## Acceptance criteria
- [ ] Each generator's default params reproduce the golden-room piece.
- [ ] 100 random params per kind keep the kind's outline.
- [ ] A figure standing on any of these cells looks intentional ([Q-20](../../open-questions.md#q-20)).

## Tasks
_Added at refinement._

## Technical notes
- A furniture plant and an object plant can both exist; keep them visually distinct.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.

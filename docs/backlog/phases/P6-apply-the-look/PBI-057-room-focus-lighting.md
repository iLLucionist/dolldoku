---
id: PBI-057
title: Light the room in focus
phase: P6
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-044]
plan_ref: "Owner request 2026-12-21; Phase 6 → Lighting"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-057 — Light the room in focus

## Why
As a player, I want the room I'm looking at to light up warmly while the rest of the dollhouse dims a little, so that the house feels alive and I can concentrate on one room at a time.

## Scope
**In:** room-focus lighting in every case: when a room is in focus ([Q-30](../../open-questions.md#q-30)), its lamps glow and one extra warm light moves to it and fades in; the rest of the house dims slightly; everything tweens. Uses the values chosen in the P1 experiment (PBI-013, locked in PBI-014).

**Out:** the reveal spotlight on the victim's room (P7, PBI-052), which may reuse this.

## Acceptance criteria
- [ ] Focusing a room warms it and dims the rest, with a smooth transition; un-focusing restores the normal light.
- [ ] Free and blocked cells stay readable in the dimmed rooms.
- [ ] On low quality, the focus light casts no shadows and the frame rate holds on a mid-range phone.

## Tasks
_Added at refinement._

## Technical notes
- One shared extra light that moves between rooms, plus emissive lamp materials; no per-room lights.
- If P1 drops the effect, drop this PBI too (status `dropped`, reason in the Log).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft (owner request: immersive lighting when focusing on a room).

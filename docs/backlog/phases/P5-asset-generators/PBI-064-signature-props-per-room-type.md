---
id: PBI-064
title: Give every room type a signature prop
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-059, PBI-054, PBI-042]
plan_ref: "SPIKE-002 round 5 (owner question, 2026-12-22); Phase 4 → 4.2 Furnish; Phase 5 → 5.3 Category registry, 5.7 /lab route; docs/lookdev/aesthetic-layers.md → 3"
created: 2026-12-22
updated: 2026-12-22
---

# PBI-064 — Give every room type a signature prop

## Why
As a player, I want to recognise a room at a glance, from the main view and from Top, so that I can read
the floor plan before I read the room names.

In SPIKE-002 the rooms that read best had one big piece that says what the room is: the lodge's lit tree
in the great hall, the parlour's mantel with the crooked portrait, the Aether bridge's ship's wheel, the
office break room's foosball table. Rooms without one read as "a room with furniture".

## Scope
**In:**
- **A signature prop per room type**, spec'd per theme: a furniture kind (usually blocking) that names the
  room, with its footprint and placement (against a wall, in the centre, in a corner). A room type may list
  a few candidates; a room style ([PBI-061](PBI-061-room-styles-within-a-room-type.md)) picks and dresses
  one, but every candidate must name the same room.
- Examples to start from: manor library, a longcase clock; lodge nursery, a rocking horse; garden pond, the
  ice with skate scratches; Aether control deck, a console bank with dials and lamps; Aether engine room,
  the aether orb; office meeting room, the screen and story wall; 1980s office computer room, a row of tape
  drives.
- **Furnishing:** placed first in every room of its type, as recipe `[1, 1]`; it is blocking or standable
  furniture like any other ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)), so
  PBI-031's free-cell rules still hold and furniture clues may name it.
- **The check:** a "name the room" contact sheet per theme (PBI-054): every room type's signature prop at
  game scale from the main view and Top, plus silhouettes; the silhouette check (PBI-042) keeps signature
  props in one theme apart; the judge (PBI-056) is asked "which room is this?".

**Out:**
- Story props (round 4's spills and fallen things): those are decor, not signature props.
- Named objects for clues (PBI-039).

## Acceptance criteria
- [ ] Every room type in every shipped theme has a signature prop spec.
- [ ] On the "name the room" sheet, the judge names every room type from its signature prop alone, from
      the main view and from Top; the owner approves.
- [ ] Signature props within one theme are told apart by silhouette (overlap below the PBI-042 threshold).
- [ ] Furnishing places one in every room of its type, and PBI-031's free-cell tests still pass.

## Tasks
_Added at refinement._

## Technical notes
- The plan's POC footprint is one tile (`footprint: 'tile'`, plan 5.3). Several signature props want more
  (the lodge tree, a console bank); decide at refinement whether they get a 1×2 or 2×2 footprint, or stay
  one tile and grow upwards.
- Size M: the specs are data and the checks exist by then (PBI-042, PBI-054, PBI-056); the props
  themselves are built by the generator PBIs on PBI-059. `opus-medium`.

## Test plan
_Added at refinement._

## Log
- 2026-12-22 — Created as draft (SPIKE-002 round 5: signature props per room type; see
  [aesthetic layers](../../../lookdev/aesthetic-layers.md)).

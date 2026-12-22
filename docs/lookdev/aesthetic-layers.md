# The aesthetic layers

_Written 2026-12-22 in SPIKE-002 round 5, to answer the owner's question: is there a general aesthetic,
within it an aesthetic per theme, and within that variation per room type, so a generated board can have
different kinds of rooms and areas with different props?_

**Short answer: yes, in five layers, and the backlog covers three of them.** Each layer may change only
its own things and never what a layer above it owns. The game, theme and variation layers are in
[PBI-059](../backlog/phases/P5-asset-generators/PBI-059-spec-driven-asset-builder-with-theme-kits.md),
and room types are in [plan.md §4.1–4.2 and §5.6](../plan.md#41-layout-layoutts). Room styles,
outdoor areas, ambient animations and signature props were missing; they are now draft PBIs (below).

The examples come from the six themes on the spike: the Victorian manor, the Christmas lodge, the Christmas
garden, the Aether station, the office (Victorian with modern tech: LCDs, laptops and printers in brass and
walnut) and the 1980s mainframe office (cubicles, CRT terminals, tape drives).

## 1. Game: what never changes

**Owns:** the camera (the 57° main view, Top as the map), the light rig (warm key, cool fill, grazing
rim, practical lamps), post (AO, bloom, film grade, tilt-shift), `STYLE`, the palette role ranges, the
figure prototype (turned base, body, big head, two arms, one prop slot, one outline role per suspect) and
the **ornament roles**: room plates, the board rim with its letters and numbers, the hover tint, the doll
shelf and the tooltip. Also the readability rules: suspects read by outline, letters read in every theme.

**May not touch:** anything theme-specific (hues, materials, furniture, names).

**Where today:** [plan.md §5.1–5.2](../plan.md#51-style-rules-as-code-assetsstylets), PBI-012 to PBI-014
(locked by ADR), the game layer of PBI-059, PBI-044 and PBI-045 (every case lit and graded the same way).

**Missing:** the ornament roles are the game's, but only their _dressing_ is written down (PBI-036). Round 5
found the lodge's rim letters unreadable: a theme coloured them without a contrast rule. The readability
checks (PBI-013) should cover the ornaments in every theme.

## 2. Theme: a setting

**Owns:** the theme kit. Its room types and recipes, hues inside the role ranges, which material families
fill which slots, the modifier chain and dressing, the cast's dressing on the figure prototype, the
ornaments' dressing (the lodge's Advent cabinet shelf, the garden's potting-shed rack), moods (how the
light and grade are nudged by day and by night), name banks and **ambient effects** (snowfall in the
lodge, a fire in the manor, blinking console lamps on the Aether station).

**May not touch:** `STYLE`, role ranges, the light rig's setup, the figure prototype, the ornament roles.

**Where today:** [plan.md §5.6](../plan.md#56-themes-themests), PBI-029 (manor data), PBI-036 (palettes,
second theme, HUD dressing), the theme layer of PBI-059.

**Missing:** ambient effects have no owner ([PBI-063](../backlog/phases/P6-apply-the-look/PBI-063-ambient-animations-per-theme.md)).
**Theme families** are new: the two offices share one set of room types (open plan, private office, break
room, meeting room) and differ only in styles and modifier chain. That is a note in
[PBI-061](../backlog/phases/P5-asset-generators/PBI-061-room-styles-within-a-room-type.md), not its own PBI.

## 3. Room type: what a room is for

**Owns:** what the room means. Its name bank, size range, recipe (which furniture kinds, how many; required
and optional), its **signature prop** (the one piece that names the room at a glance: the lodge's lit tree,
the Aether control deck's console bank, the office break room's foosball table), footprint rules and
whether it is **indoor or outdoor**.

**May not touch:** concrete materials, colours or dressing; those come from the theme and the style.

**Where today:** [plan.md §4.1–4.2](../plan.md#41-layout-layoutts) (types by size, recipes), PBI-029
to PBI-031, PBI-059 (room types kept apart from object kinds).

**Missing:** signature props
([PBI-064](../backlog/phases/P5-asset-generators/PBI-064-signature-props-per-room-type.md)) and outdoor
areas ([PBI-062](../backlog/phases/P5-asset-generators/PBI-062-outdoor-areas-as-room-types.md)). The garden's
fir grove, glasshouse, frozen pond and snowman lawn are rooms with ground instead of floor, hedges and
railings instead of walls, and gates instead of doors. Whether an outdoor area counts as a room for the
rules is [Q-34](../backlog/open-questions.md#q-34).

## 4. Room style: one room type, several looks

**Owns:** how one room of a type looks: floor, walls and trim, lighting, decor, the signature prop's
variant, and small recipe swaps within the room type's ranges. Chosen per room from the seed.
Examples: the office's open plan as a warehouse (brick, plant wall) or as glass and carpet; its break room
as a 1970s den (foosball, neon) or a terrazzo café; a meeting room with a story wall. A Victorian library
might be panelled oak or green baize; the Aether galley a copper-boiler kitchen or a mess hall.

**May not touch:** the room type's meaning, its size range, the kinds its recipe allows, and anything above.

**Where today:** only in the spike (`RoomStyle` in `house.ts`: dado, wainscot, trim, pediment; the round 4
office). Not in the plan or the backlog.

**Missing:** all of it: [PBI-061](../backlog/phases/P5-asset-generators/PBI-061-room-styles-within-a-room-type.md).
It also touches [Q-09](../backlog/open-questions.md#q-09), which proposes each room type at most once a case.

## 5. Variation: no two pieces alike

**Owns:** per-instance variety inside a kind: shape parameters, material picks, wear, a seeded turn on
loose furniture. Parameters come from a seeded low-discrepancy sequence, near-duplicates are dropped, and
variety is measured, not hoped for.

**May not touch:** a kind's silhouette invariants, the palette role ranges, the puzzle.

**Where today:** PBI-059 (sampling, near-duplicates, coverage statistic), [ADR 0003](../decisions/0003-seeded-determinism.md)
(one fork per subsystem), PBI-042 and PBI-054 to PBI-056 (silhouette and sheet checks).

**Missing:** variety at the room level. PBI-059 measures variety per kind; nothing yet checks that two rooms
of one type on a board, or one room type across seeds, differ. That check is part of PBI-061.

## What's covered, what's not

| Layer | Covered by | Gap | Proposed |
|---|---|---|---|
| Game | PBI-012 to PBI-014, PBI-044, PBI-045, PBI-059 | ornament readability per theme | PBI-013 and PBI-036 at refinement |
| Theme | PBI-029, PBI-036, PBI-059 | ambient effects; theme families | PBI-063; note in PBI-061 |
| Room type | PBI-029 to PBI-031, PBI-059 | signature props; outdoor areas | PBI-064, PBI-062, Q-34 |
| Room style | nothing (spike only) | all of it | PBI-061 |
| Variation | PBI-059, PBI-042, PBI-054 to PBI-056 | variety between rooms | PBI-061 |

## Proposed draft PBIs

- [PBI-061](../backlog/phases/P5-asset-generators/PBI-061-room-styles-within-a-room-type.md): give room
  types style variants, chosen per room from the seed (with theme families).
- [PBI-062](../backlog/phases/P5-asset-generators/PBI-062-outdoor-areas-as-room-types.md): add outdoor
  areas as room types.
- [PBI-063](../backlog/phases/P6-apply-the-look/PBI-063-ambient-animations-per-theme.md): animate each
  theme with cheap ambient effects.
- [PBI-064](../backlog/phases/P5-asset-generators/PBI-064-signature-props-per-room-type.md): give every
  room type a signature prop.

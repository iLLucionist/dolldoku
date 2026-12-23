---
id: SPIKE-011
title: Does a Victorian museum work as a theme?
phase: P1
status: in-progress    # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 4h            # hard stop; report what you found when it runs out
depends_on: [SPIKE-002, SPIKE-007]
plan_ref: "Phase 5 → 5.6 Themes"
created: 2026-12-23
updated: 2026-12-23
---

# SPIKE-011 — Does a Victorian museum work as a theme?

## Question
A murder among the exhibits after closing time. Can the dollhouse carry a Victorian natural-history
and antiquities museum on every surface of the [theme checklist](../../../lookdev/theme-checklist.md)?

## The idea
- **Rooms:** a fossil hall (a dinosaur skeleton, the hero piece from Top), an Egyptian room
  (sarcophagus, canopic jars, hieroglyph panels), the curator's office (desk, globe, specimen
  jars), the archive (crates, shelving, a ladder). Glass cases everywhere: good places for clues.
- **World:** a marble floor round the house, velvet ropes on brass stanchions, a museum floor plan.
- **Light:** day skylights with shafts of light; night the watchman's lantern, display-case lights.
- **Dolls:** different characters: the curator, an explorer in a pith helmet, the night watchman
  with a lantern, an archaeologist with a brush, a lady patron, an Egyptologist.
- **Animations (4–5, on):** the watchman's lantern beam sweeping, a Foucault pendulum, dust in the
  skylight shafts, a moth round a display lamp, a mummy's loose wrapping stirring.
- **Shelf:** a tall glass vitrine with exhibit labels. It must not look like the aether station's
  brass-and-mahogany specimen cabinet.
- **Rim, plates, HUD:** marble and brass, engraved capitals, exhibit-card plates.
- **Reward:** an exhibit card, a magnifying-glass glint, catalogue tags filling.

## Approach
Built in the lookdev on the theme seam, own `theme-museum*.ts` files, registration lines only in
shared files ([checklist](../../../lookdev/theme-checklist.md)). `?theme=museum`.

## Findings
_To fill in._

## Decision and follow-up PBIs
_After the owner's review._

## Links
- [Theme checklist](../../../lookdev/theme-checklist.md), [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md)

## Log
- 2026-12-23: created; built by a sub-agent on its own branch.

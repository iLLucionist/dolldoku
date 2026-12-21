---
id: P5
name: Asset generators
status: planned        # planned | active | done
milestone: "Boxes replaced by real procedural models"
started:
finished:
---

# P5 — Asset generators

## Goal
Procedural furniture, objects and figures replace the placeholder boxes in-game, following the locked `STYLE` and palette roles, with two themes that look clearly different.

## Milestone ("done when")
- [ ] The placeholder boxes are replaced in-game by generated models.
- [ ] Two themes (manor, ski lodge) look clearly different.
- [ ] `/lab` shows no silhouette failures over 100 seeds per furniture and object kind, and the check runs in CI.

## Entry criteria
- P4 done. P1's `STYLE`, palette ranges, reference outlines and hand-built presets exist.

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|
| [PBI-036](PBI-036-palettes-and-themes.md) | Generate palettes and finish the themes | draft | must | L |
| [PBI-037](PBI-037-asset-registry-materials-and-cache.md) | Add the asset registry, materials and cache | draft | must | L |
| [PBI-038](PBI-038-generate-seating-and-soft-furniture.md) | Generate seating and soft furniture | draft | must | L |
| [PBI-039](PBI-039-generate-objects.md) | Generate objects | draft | must | M |
| [PBI-040](PBI-040-generate-tables-shelves-plants-and-lamps.md) | Generate tables, shelves, plants and lamps | draft | must | M |
| [PBI-041](PBI-041-generate-figures.md) | Generate figures | draft | must | L |
| [PBI-042](PBI-042-lab-route-and-silhouette-check.md) | Build the lab route and silhouette check | draft | must | L |
| [PBI-043](PBI-043-replace-placeholders-in-game.md) | Replace the placeholders in-game | draft | must | M |

## Out of scope
- Per-theme lighting and post tuning (P6).
- TSL / node materials (a later improvement in plan.md 5.4).

## Risks
- Asset generation is the biggest rabbit hole → time-box each generator; the hand-built preset is always a valid fallback.
- Outlines drift with random params → `paramSpace` stays within outline-safe ranges; `/lab` checks every kind.

## Demo
_Filled in at the end of the phase._

## Retro
- Went well:
- Went badly:
- Change for next phase:

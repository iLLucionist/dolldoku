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
- [ ] Every generated kind passes the deterministic asset checks in CI and has contact sheets approved through the judge review ([visual asset testing](../../../conventions/visual-asset-testing.md)).

## Entry criteria
- P4 done. P1's `STYLE`, palette ranges, reference outlines and hand-built presets exist.

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|
| [PBI-036](PBI-036-palettes-and-themes.md) | Generate palettes and finish the themes | draft | must | L |
| [PBI-037](PBI-037-asset-registry-materials-and-cache.md) | Add the asset registry, materials and cache | draft | must | L |
| [PBI-054](PBI-054-render-asset-sheets.md) | Render turnaround and contact sheets for assets | draft | must | M |
| [PBI-055](PBI-055-deterministic-asset-checks.md) | Run deterministic checks on generated assets | draft | must | L |
| [PBI-056](PBI-056-vlm-judge-asset-review.md) | Review asset sheets with a VLM judge and approve them | draft | must | M |
| [PBI-038](PBI-038-generate-seating-and-soft-furniture.md) | Generate seating and soft furniture | draft | must | L |
| [PBI-039](PBI-039-generate-objects.md) | Generate objects | draft | must | M |
| [PBI-040](PBI-040-generate-tables-shelves-plants-and-lamps.md) | Generate tables, shelves, plants and lamps | draft | must | M |
| [PBI-041](PBI-041-generate-figures.md) | Generate figures | draft | must | L |
| [PBI-042](PBI-042-lab-route-and-silhouette-check.md) | Build the lab route and silhouette check | draft | must | L |
| [PBI-043](PBI-043-replace-placeholders-in-game.md) | Replace the placeholders in-game | draft | must | M |
| [PBI-059](PBI-059-spec-driven-asset-builder-with-theme-kits.md) | Build assets from prototypes and theme modifiers, over one game aesthetic | draft | must | L |
| [PBI-060](PBI-060-amandelbrot-asset-cli.md) | Build amandelbrot, the asset command-line tool | draft | should | M |
| [PBI-061](PBI-061-room-styles-within-a-room-type.md) | Give room types style variants, chosen per room from the seed | draft | should | L |
| [PBI-062](PBI-062-outdoor-areas-as-room-types.md) | Add outdoor areas as room types | draft | could | L |
| [PBI-064](PBI-064-signature-props-per-room-type.md) | Give every room type a signature prop | draft | should | M |

## Out of scope
- Per-theme lighting and post tuning (P6).
- TSL / node materials (a later improvement in plan.md 5.4).

## Risks
- Asset generation is the biggest rabbit hole → time-box each generator; the hand-built preset is always a valid fallback.
- Outlines drift with random params → `paramSpace` stays within outline-safe ranges; `/lab` checks every kind.
- Style drifts across generators and themes → visual unit tests on every batch, with anchors, decoys and owner approval (PBI-054 to PBI-056), built before the generators.
- P5 now has 16 PBIs (three `should`/`could` drafts from SPIKE-002 round 5: room styles, outdoor areas, signature props), well above the 3–8 guideline → [Q-25](../../open-questions.md#q-25).

## Demo
_Filled in at the end of the phase._

## Retro
- Went well:
- Went badly:
- Change for next phase:

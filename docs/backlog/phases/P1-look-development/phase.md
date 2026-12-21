---
id: P1
name: Look development
status: planned        # planned | active | done
milestone: "Art style decided and locked in code"
started:
finished:
---

# P1 — Look development: the golden room

## Goal
One small diorama, hand-built at final quality, answers "what does this game look like?". The style values every later generator must follow are written into code and locked.

## Milestone ("done when")
- [ ] A screenshot of the golden room you'd happily put on a store page.
- [ ] `STYLE` values (bevel, minimum thickness, roughness, proportions) are in `src/lib/assets/style.ts` and locked by an ADR.
- [ ] Palette role ranges (lightness and chroma per role) are in `src/lib/assets/palette.ts` and locked.
- [ ] Lighting and post-processing presets exist in `Lighting.svelte` and `PostFX.svelte`.
- [ ] One reference outline per furniture and object kind built here, saved for the `/lab` silhouette check.
- [ ] 3–5 reference screenshots saved as the target for every generated case.
- [ ] Objects, furniture, figures, room names and row/column labels read clearly in silhouette, grayscale and phone-size checks.
- [ ] Standable and blocking furniture can be told apart at a glance ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)), and the room-focus lighting experiment has a keep-or-drop decision.

## Entry criteria
- P0 done: the app runs with Threlte, tooling and CI in place.

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|
| [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md) | Does the tilt-shift dollhouse look work, and roughly with which settings? | review | should | S |
| [PBI-007](PBI-007-collect-a-mood-board.md) | Collect a mood board | ready | must | S |
| [PBI-008](PBI-008-lookdev-route-camera-and-room-shell.md) | Build the lookdev route, camera rig and room shell | ready | must | L |
| [PBI-009](PBI-009-hand-build-furniture.md) | Hand-build the furniture | ready | must | L |
| [PBI-010](PBI-010-hand-build-objects-and-board-labels.md) | Hand-build objects, room names and board labels | ready | must | M |
| [PBI-011](PBI-011-hand-build-peg-figures.md) | Hand-build the peg figures | ready | must | M |
| [PBI-012](PBI-012-lighting-and-post-processing.md) | Light the scene and add post-processing | ready | must | L |
| [PBI-013](PBI-013-style-switchboard-and-readability-checks.md) | Add the style switchboard and readability checks | ready | must | L |
| [PBI-014](PBI-014-lock-the-look.md) | Lock the look in code | ready | must | L |
| [PBI-058](PBI-058-write-the-asset-spec-guide.md) | Write the asset-spec guide | draft | should | M |

## Out of scope
- Anything procedural: every size and color is hard-coded here (P5 makes generators).
- Game logic, case data, HUD (P2, P3).
- Per-theme tuning and applying the look to every case (P6).

## Risks
- Endless tweaking → time-box each PBI; the switchboard (PBI-013) makes choices explicit, and PBI-014 forces a decision.
- A look that only works at one zoom or angle → check all four rotations and the phone-size view in PBI-013.
- Heavy post-processing on phones → quality toggle from day one (PBI-012).
- Objects and furniture blur together, though only objects matter to the rules → PBI-010 and the grayscale/silhouette checks.

## Demo
_Filled in at the end of the phase._

## Retro
- Went well:
- Went badly:
- Change for next phase:

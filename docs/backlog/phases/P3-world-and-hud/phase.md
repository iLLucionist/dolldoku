---
id: P3
name: World and HUD
status: planned        # planned | active | done
milestone: "Playable POC (hand-written case)"
started:
finished:
---

# P3 — World and HUD (placeholder art)

## Goal
The hand-written case is playable in the browser: a 3D board built from case data with placeholder boxes, a HUD to place suspects, read clues, take notes and accuse.

## Milestone ("done when")
- [ ] You can solve `hand-01.json` start to finish in the browser.
- [ ] A win screen names the murderer.
- [ ] Clue cards show broken clues in red; the notes grid takes crosses and initials.

## Entry criteria
- P2 done (types, validator, hand-01). P1's camera rig, board labels and object treatment exist.

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|
| [PBI-021](PBI-021-build-the-board-from-case-data.md) | Build the board from case data | draft | must | L |
| [PBI-022](PBI-022-placeholder-furniture-objects-and-figures.md) | Show placeholder furniture, objects and figures | draft | must | M |
| [PBI-023](PBI-023-game-state.md) | Add the game state | draft | must | M |
| [PBI-024](PBI-024-place-people-on-tiles.md) | Place people by picking tiles | draft | must | M |
| [PBI-025](PBI-025-suspect-tray-clue-cards-and-legend.md) | Add the suspect tray, clue cards and object legend | draft | must | M |
| [PBI-026](PBI-026-notes-grid.md) | Add the notes grid | draft | must | M |
| [PBI-027](PBI-027-status-bar-accuse-and-win-screen.md) | Add the status bar, accusation and win screen | draft | must | M |

## Out of scope
- Generated cases and the `/case/[seed]` generator route (P4).
- Real models (P5) and final lighting/post on the game board (P6).

## Risks
- Picking on small tiles on phones is fiddly → test touch early (PBI-024).
- HUD crowds the board on small screens → design the phone layout first.

## Demo
_Filled in at the end of the phase._

## Retro
- Went well:
- Went badly:
- Change for next phase:

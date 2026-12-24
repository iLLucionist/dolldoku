# Tracker
_Last updated: 2026-12-24_

Mirrors the front matter of every phase, PBI, bug and spike; update it in the same commit as any status change. Maintained by hand until PBI-006 adds `yarn tracker`.

## Now
- Active phase: P0 — Project setup
- In progress: SPIKE-007 (all spikes merged into `spike/007-integration` to tune together; [findings](phases/P1-look-development/SPIKE-007-integrate-the-spikes.md)); four new themes merged into the integration branch and in review: SPIKE-008 haunted house, SPIKE-009 courthouse, SPIKE-010 ryokan, SPIKE-011 museum ([theme checklist](../lookdev/theme-checklist.md)); SPIKE-012 merged into the integration branch and in review (clue placement and variety: `?clues=variety` in the manor, haunted house and ryokan, seven different carriers each with interactions and covers, `?clues=gallery` with all 21; [findings](phases/P1-look-development/SPIKE-012-clue-variety.md)); the other spikes are in review (SPIKE-002 in review after round 5: waiting for the owner's verdict and the five-second test; [findings](phases/P1-look-development/SPIKE-002-tilt-shift-vibe-check.md), [mood board](../lookdev/mood-board.md)); SPIKE-003 in review (first-person walk: verdict a doll's-eye peek plus inspect, not walking; [findings](phases/P1-look-development/SPIKE-003-first-person-walk-and-inspect.md)); SPIKE-004 in review (searching for clues with a pencil journal: worth it for the campaign as a short phase, outline hover cue, the morning letter beside the journal; [findings](phases/P1-look-development/SPIKE-004-search-and-journal.md)); SPIKE-005 in review (holding a doll in first person: feels good, shrink to hand size; [findings](phases/P1-look-development/SPIKE-005-hold-a-doll-in-first-person.md)); SPIKE-006 in review (the clue-found reward: a ~1.2 s skippable moment, the polaroid flying into a themed per-suspect indicator, a climbing motif note, escalation per suspect and case; [findings](phases/P1-look-development/SPIKE-006-clue-found-reward.md))
- Next up (ready, in order): PBI-003, PBI-004, PBI-005, PBI-006
- Then: P1 (PBI-007 to PBI-014 `ready`, PBI-058 `draft`) and P2 (PBI-015 to PBI-020, `ready`)
- Blocked: none
- Rules: [docs/rules.md](../rules.md) overrides plan.md's rules ([ADR 0004](../decisions/0004-rules-sheet-supersedes-plan-rules.md), [ADR 0006](../decisions/0006-furniture-marks-free-cells.md): furniture marks free cells, rules are predicates)

## Phases
| Phase | Name | Status | PBIs done | Milestone |
|-------|------|--------|-----------|-----------|
| [P0](phases/P0-project-setup/phase.md) | Project setup | active | 2 / 6 | App runs, empty 3D canvas |
| [P1](phases/P1-look-development/phase.md) | Look development | planned | 0 / 9 | Art style decided and locked in code |
| [P2](phases/P2-case-model-and-rules/phase.md) | Case model and rules | planned | 0 / 6 | Rules covered by unit tests |
| [P3](phases/P3-world-and-hud/phase.md) | World and HUD | planned | 0 / 7 | Playable POC (hand-written case) |
| [P4](phases/P4-level-generation/phase.md) | Level generation | planned | 0 / 8 | Infinite, uniquely solvable cases from a seed |
| [P5](phases/P5-asset-generators/phase.md) | Asset generators | planned | 0 / 16 | Boxes replaced by real procedural models |
| [P6](phases/P6-apply-the-look/phase.md) | Apply the look | planned | 0 / 7 | Every seed looks like the golden room |
| [P7](phases/P7-story-layer/phase.md) | Story layer | planned | 0 / 5 | Clues are found in the world, not listed (stretch) |

## Backlog
| ID | Title | Phase | Status | Priority | Size | Model | Depends on | Updated |
|----|-------|-------|--------|----------|------|-------|------------|---------|
| [PBI-001](phases/P0-project-setup/PBI-001-set-up-docs-backlog-and-conventions.md) | Set up docs, backlog and conventions | P0 | done | must | M | opus-medium | — | 2026-12-21 |
| [PBI-002](phases/P0-project-setup/PBI-002-scaffold-the-sveltekit-app.md) | Scaffold the SvelteKit 3 app | P0 | done | must | M | opus-medium | SPIKE-001 | 2026-12-21 |
| [PBI-003](phases/P0-project-setup/PBI-003-configure-prettier-eslint-and-vitest.md) | Configure Prettier, ESLint and Vitest | P0 | ready | must | M | opus-medium | PBI-002 | 2026-12-21 |
| [PBI-004](phases/P0-project-setup/PBI-004-add-ci-workflow.md) | Add a CI workflow for lint, type-check and tests | P0 | ready | must | S | opus-medium | PBI-003 | 2026-12-21 |
| [PBI-005](phases/P0-project-setup/PBI-005-show-an-empty-3d-canvas.md) | Show an empty 3D canvas with an orthographic camera | P0 | ready | must | S | opus-medium | PBI-002 | 2026-12-21 |
| [PBI-006](phases/P0-project-setup/PBI-006-tracker-script.md) | Rebuild the tracker from front matter | P0 | ready | must | M | opus-medium | PBI-003 | 2026-12-21 |
| [PBI-007](phases/P1-look-development/PBI-007-collect-a-mood-board.md) | Collect a mood board | P1 | ready | must | S | opus-medium | — | 2026-12-22 |
| [PBI-008](phases/P1-look-development/PBI-008-lookdev-route-camera-and-room-shell.md) | Build the lookdev route, camera rig and room shell | P1 | ready | must | L | opus-medium | PBI-005, PBI-007 | 2026-12-22 |
| [PBI-009](phases/P1-look-development/PBI-009-hand-build-furniture.md) | Hand-build the furniture | P1 | ready | must | L | opus-medium | PBI-008 | 2026-12-21 |
| [PBI-010](phases/P1-look-development/PBI-010-hand-build-objects-and-board-labels.md) | Hand-build objects, room names and board labels | P1 | ready | must | M | opus-medium | PBI-008 | 2026-12-21 |
| [PBI-011](phases/P1-look-development/PBI-011-hand-build-peg-figures.md) | Hand-build the peg figures | P1 | ready | must | M | opus-medium | PBI-009 | 2026-12-22 |
| [PBI-012](phases/P1-look-development/PBI-012-lighting-and-post-processing.md) | Light the scene and add post-processing | P1 | ready | must | L | opus-high | PBI-008 | 2026-12-21 |
| [PBI-013](phases/P1-look-development/PBI-013-style-switchboard-and-readability-checks.md) | Add the style switchboard and readability checks | P1 | ready | must | L | opus-medium | PBI-009, PBI-010, PBI-011, PBI-012 | 2026-12-21 |
| [PBI-014](phases/P1-look-development/PBI-014-lock-the-look.md) | Lock the look in code | P1 | ready | must | L | opus-medium | PBI-013 | 2026-12-21 |
| [PBI-015](phases/P2-case-model-and-rules/PBI-015-define-case-types.md) | Define the case types | P2 | ready | must | M | opus-high | PBI-003 | 2026-12-21 |
| [PBI-016](phases/P2-case-model-and-rules/PBI-016-seeded-rng.md) | Add the seeded RNG with forks | P2 | ready | must | S | opus-medium | PBI-003 | 2026-12-21 |
| [PBI-017](phases/P2-case-model-and-rules/PBI-017-validate-board-rules.md) | Validate the board rules | P2 | ready | must | M | opus-medium | PBI-015 | 2026-12-21 |
| [PBI-018](phases/P2-case-model-and-rules/PBI-018-evaluate-position-and-room-clues.md) | Evaluate position and room clues | P2 | ready | must | M | opus-medium | PBI-017 | 2026-12-21 |
| [PBI-019](phases/P2-case-model-and-rules/PBI-019-evaluate-object-and-relative-clues.md) | Evaluate object, furniture and relative clues | P2 | ready | must | L | opus-high | PBI-017 | 2026-12-21 |
| [PBI-020](phases/P2-case-model-and-rules/PBI-020-hand-write-case-hand-01.md) | Hand-write case hand-01 | P2 | ready | must | M | opus-high | PBI-018, PBI-019 | 2026-12-21 |
| [PBI-021](phases/P3-world-and-hud/PBI-021-build-the-board-from-case-data.md) | Build the board from case data | P3 | draft | must | L | opus-medium | PBI-008, PBI-010, PBI-020 | 2026-12-21 |
| [PBI-022](phases/P3-world-and-hud/PBI-022-placeholder-furniture-objects-and-figures.md) | Show placeholder furniture, objects and figures | P3 | draft | must | M | opus-medium | PBI-021 | 2026-12-21 |
| [PBI-023](phases/P3-world-and-hud/PBI-023-game-state.md) | Add the game state | P3 | draft | must | M | opus-medium | PBI-017, PBI-018, PBI-019 | 2026-12-21 |
| [PBI-024](phases/P3-world-and-hud/PBI-024-place-people-on-tiles.md) | Place people by picking tiles | P3 | draft | must | M | opus-medium | PBI-022, PBI-023 | 2026-12-21 |
| [PBI-025](phases/P3-world-and-hud/PBI-025-suspect-tray-clue-cards-and-legend.md) | Add the suspect tray, clue cards and object legend | P3 | draft | must | M | opus-medium | PBI-023 | 2026-12-21 |
| [PBI-026](phases/P3-world-and-hud/PBI-026-notes-grid.md) | Add the notes grid | P3 | draft | must | M | opus-medium | PBI-023 | 2026-12-21 |
| [PBI-027](phases/P3-world-and-hud/PBI-027-status-bar-accuse-and-win-screen.md) | Add the status bar, accusation and win screen | P3 | draft | must | M | opus-medium | PBI-024, PBI-025 | 2026-12-21 |
| [PBI-028](phases/P4-level-generation/PBI-028-count-solutions.md) | Count solutions with a solver | P4 | draft | must | L | opus-high | PBI-020 | 2026-12-21 |
| [PBI-029](phases/P4-level-generation/PBI-029-manor-theme-for-generation.md) | Define the manor theme for generation | P4 | draft | must | M | opus-medium | PBI-015 | 2026-12-22 |
| [PBI-030](phases/P4-level-generation/PBI-030-generate-room-layouts.md) | Generate room layouts | P4 | draft | must | L | opus-medium | PBI-016, PBI-029 | 2026-12-22 |
| [PBI-031](phases/P4-level-generation/PBI-031-furnish-rooms-and-place-objects.md) | Furnish rooms and place objects | P4 | draft | must | L | opus-medium | PBI-030 | 2026-12-22 |
| [PBI-032](phases/P4-level-generation/PBI-032-generate-the-solution.md) | Generate the solution | P4 | draft | must | M | opus-medium | PBI-031 | 2026-12-21 |
| [PBI-033](phases/P4-level-generation/PBI-033-generate-and-minimize-clues.md) | Generate and minimize clues with text | P4 | draft | must | L | opus-medium | PBI-028, PBI-032 | 2026-12-21 |
| [PBI-034](phases/P4-level-generation/PBI-034-pipeline-and-difficulty.md) | Assemble the pipeline and grade difficulty | P4 | draft | must | M | opus-medium | PBI-033 | 2026-12-21 |
| [PBI-035](phases/P4-level-generation/PBI-035-worker-and-seed-routes.md) | Generate in a worker and route by seed | P4 | draft | must | M | opus-medium | PBI-034, PBI-027 | 2026-12-21 |
| [PBI-036](phases/P5-asset-generators/PBI-036-palettes-and-themes.md) | Generate palettes and finish the themes | P5 | draft | must | L | opus-medium | PBI-014, PBI-029 | 2026-12-22 |
| [PBI-037](phases/P5-asset-generators/PBI-037-asset-registry-materials-and-cache.md) | Add the asset registry, materials and cache | P5 | draft | must | L | opus-medium | PBI-014 | 2026-12-22 |
| [PBI-038](phases/P5-asset-generators/PBI-038-generate-seating-and-soft-furniture.md) | Generate seating and soft furniture | P5 | draft | must | L | opus-medium | PBI-037, PBI-056 | 2026-12-21 |
| [PBI-039](phases/P5-asset-generators/PBI-039-generate-objects.md) | Generate objects | P5 | draft | must | M | opus-medium | PBI-037, PBI-056 | 2026-12-21 |
| [PBI-040](phases/P5-asset-generators/PBI-040-generate-tables-shelves-plants-and-lamps.md) | Generate tables, shelves, plants and lamps | P5 | draft | must | M | opus-medium | PBI-037, PBI-056 | 2026-12-21 |
| [PBI-041](phases/P5-asset-generators/PBI-041-generate-figures.md) | Generate figures | P5 | draft | must | L | opus-medium | PBI-037, PBI-036, PBI-056 | 2026-12-21 |
| [PBI-042](phases/P5-asset-generators/PBI-042-lab-route-and-silhouette-check.md) | Build the lab route and silhouette check | P5 | draft | must | L | opus-high | PBI-054, PBI-038, PBI-039, PBI-040 | 2026-12-21 |
| [PBI-043](phases/P5-asset-generators/PBI-043-replace-placeholders-in-game.md) | Replace the placeholders in-game | P5 | draft | must | M | opus-medium | PBI-038, PBI-039, PBI-040, PBI-041, PBI-036 | 2026-12-21 |
| [PBI-044](phases/P6-apply-the-look/PBI-044-lighting-for-every-case.md) | Light every case like the golden room | P6 | draft | must | M | opus-medium | PBI-043 | 2026-12-21 |
| [PBI-045](phases/P6-apply-the-look/PBI-045-post-processing-for-every-case.md) | Add post-processing and quality settings to every case | P6 | draft | must | L | opus-high | PBI-044 | 2026-12-21 |
| [PBI-046](phases/P6-apply-the-look/PBI-046-tilt-shift-keyed-to-zoom.md) | Key the tilt-shift to camera zoom | P6 | draft | should | S | opus-medium | PBI-045 | 2026-12-21 |
| [PBI-047](phases/P6-apply-the-look/PBI-047-background-table-and-room.md) | Add the table and room background | P6 | draft | should | S | opus-medium | PBI-044 | 2026-12-21 |
| [PBI-048](phases/P6-apply-the-look/PBI-048-screenshot-regression-tests.md) | Add screenshot regression tests | P6 | draft | must | M | opus-medium | PBI-045, PBI-047 | 2026-12-21 |
| [PBI-049](phases/P7-story-layer/PBI-049-case-intro-card.md) | Show a case intro card | P7 | draft | could | M | opus-medium | PBI-035 | 2026-12-21 |
| [PBI-050](phases/P7-story-layer/PBI-050-clue-skins-and-discovery.md) | Skin clues and discover them in the world | P7 | draft | could | L | opus-medium | PBI-025, PBI-049 | 2026-12-21 |
| [PBI-051](phases/P7-story-layer/PBI-051-suspect-personas.md) | Give suspects flavor-only personas | P7 | draft | could | S | opus-medium | PBI-049 | 2026-12-21 |
| [PBI-052](phases/P7-story-layer/PBI-052-reveal-the-night.md) | Replay the night in a reveal | P7 | draft | could | L | opus-medium | PBI-027, PBI-041 | 2026-12-21 |
| [PBI-053](phases/P7-story-layer/PBI-053-story-safety-check.md) | Check story text against the clues | P7 | draft | could | M | opus-medium | PBI-050, PBI-051 | 2026-12-21 |
| [PBI-054](phases/P5-asset-generators/PBI-054-render-asset-sheets.md) | Render turnaround and contact sheets for assets | P5 | draft | must | M | opus-medium | PBI-037, PBI-014 | 2026-12-22 |
| [PBI-055](phases/P5-asset-generators/PBI-055-deterministic-asset-checks.md) | Run deterministic checks on generated assets | P5 | draft | must | L | opus-medium | PBI-054 | 2026-12-21 |
| [PBI-056](phases/P5-asset-generators/PBI-056-vlm-judge-asset-review.md) | Review asset sheets with a VLM judge and approve them | P5 | draft | must | M | opus-medium | PBI-055 | 2026-12-21 |
| [PBI-057](phases/P6-apply-the-look/PBI-057-room-focus-lighting.md) | Light the room in focus | P6 | draft | should | M | opus-medium | PBI-044 | 2026-12-21 |
| [PBI-058](phases/P1-look-development/PBI-058-write-the-asset-spec-guide.md) | Write the asset-spec guide | P1 | draft | should | M | opus-medium | PBI-014 | 2026-12-22 |
| [PBI-059](phases/P5-asset-generators/PBI-059-spec-driven-asset-builder-with-theme-kits.md) | Build assets from prototypes and theme modifiers, over one game aesthetic | P5 | draft | must | L | opus-high | PBI-014, PBI-058 | 2026-12-22 |
| [PBI-060](phases/P5-asset-generators/PBI-060-amandelbrot-asset-cli.md) | Build amandelbrot, the asset command-line tool | P5 | draft | should | M | opus-medium | PBI-059, PBI-054, PBI-055 | 2026-12-22 |
| [PBI-061](phases/P5-asset-generators/PBI-061-room-styles-within-a-room-type.md) | Give room types style variants, chosen per room from the seed | P5 | draft | should | L | opus-medium | PBI-059, PBI-036, PBI-031 | 2026-12-22 |
| [PBI-062](phases/P5-asset-generators/PBI-062-outdoor-areas-as-room-types.md) | Add outdoor areas as room types | P5 | draft | could | L | opus-medium | PBI-030, PBI-059, PBI-061 | 2026-12-22 |
| [PBI-063](phases/P6-apply-the-look/PBI-063-ambient-animations-per-theme.md) | Animate each theme with cheap ambient effects | P6 | draft | should | L | opus-medium | PBI-045, PBI-059 | 2026-12-22 |
| [PBI-064](phases/P5-asset-generators/PBI-064-signature-props-per-room-type.md) | Give every room type a signature prop | P5 | draft | should | M | opus-medium | PBI-059, PBI-054, PBI-042 | 2026-12-22 |

## Bugs and spikes
| ID | Title | Phase | Status | Severity / timebox | Model |
|----|-------|-------|--------|--------------------|-------|
| [SPIKE-001](phases/P0-project-setup/SPIKE-001-threlte-sveltekit3-vite8-compat.md) | Does Threlte work with SvelteKit 3 and Vite 8? | P0 | done | timebox 2h | opus-medium |
| [SPIKE-002](phases/P1-look-development/SPIKE-002-tilt-shift-vibe-check.md) | Does the tilt-shift dollhouse look work, and roughly with which settings? | P1 | review | timebox 1h + 2h + 3h + 4h + 3h + 4h | opus-medium |
| [SPIKE-003](phases/P1-look-development/SPIKE-003-first-person-walk-and-inspect.md) | Does a first-person walk-and-inspect mode work in the dollhouse? | P1 | review | timebox 3h + 1h | opus-medium |
| [SPIKE-004](phases/P1-look-development/SPIKE-004-search-and-journal.md) | Is searching the dollhouse for clues, with a pencil journal, fun? | P1 | review | timebox 4h + 2h + 2h | opus-medium |
| [SPIKE-005](phases/P1-look-development/SPIKE-005-hold-a-doll-in-first-person.md) | Can you hold a doll in first person and put it on a cell, and should it shrink to hand size? | P1 | review | timebox 2h | opus-medium |
| [SPIKE-006](phases/P1-look-development/SPIKE-006-clue-found-reward.md) | Does finding a clue feel like a reward? | P1 | review | timebox 3h | opus-medium |
| [SPIKE-007](phases/P1-look-development/SPIKE-007-integrate-the-spikes.md) | Do the look-development spikes work together in one scene? | P1 | in-progress | timebox open | opus-medium |
| [SPIKE-008](phases/P1-look-development/SPIKE-008-haunted-house-theme.md) | Does a haunted Victorian house work as a theme? | P1 | review | timebox 4h | opus-medium |
| [SPIKE-009](phases/P1-look-development/SPIKE-009-courthouse-theme.md) | Does a Victorian courthouse work as a theme? | P1 | review | timebox 4h | opus-medium |
| [SPIKE-010](phases/P1-look-development/SPIKE-010-ryokan-theme.md) | Does a Japanese ryokan in autumn work as a theme? | P1 | review | timebox 4h | opus-medium |
| [SPIKE-011](phases/P1-look-development/SPIKE-011-museum-theme.md) | Does a Victorian museum work as a theme? | P1 | review | timebox 4h | opus-medium |
| [SPIKE-012](phases/P1-look-development/SPIKE-012-clue-variety.md) | Where can clues live, and how can they look different? | P1 | review | timebox 4h | opus-medium |

## Open questions
See [open-questions.md](open-questions.md): 36 open, 9 answered.

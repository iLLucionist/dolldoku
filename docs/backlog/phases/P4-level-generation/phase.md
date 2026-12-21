---
id: P4
name: Level generation
status: planned        # planned | active | done
milestone: "Infinite, uniquely solvable cases from a seed"
started:
finished:
---

# P4 — Level generation

## Goal
Any seed produces a valid case with exactly one solution, generated in a Web Worker and playable at `/case/[seed]`.

## Milestone ("done when")
- [ ] 1,000 random seeds in a Vitest run each produce a valid case with exactly one solution.
- [ ] Timing and difficulty spread for those seeds are logged.
- [ ] `/case/[seed]` generates in a worker with a "Setting the scene…" loader; the title screen picks a random seed; a daily case uses today's date.

## Entry criteria
- P3 done (playable POC). P2's types cover every clue kind in [rules.md](../../../rules.md).

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|
| [PBI-028](PBI-028-count-solutions.md) | Count solutions with a solver | draft | must | L |
| [PBI-029](PBI-029-manor-theme-for-generation.md) | Define the manor theme for generation | draft | must | M |
| [PBI-030](PBI-030-generate-room-layouts.md) | Generate room layouts | draft | must | L |
| [PBI-031](PBI-031-furnish-rooms-and-place-objects.md) | Furnish rooms and place objects | draft | must | L |
| [PBI-032](PBI-032-generate-the-solution.md) | Generate the solution | draft | must | M |
| [PBI-033](PBI-033-generate-and-minimize-clues.md) | Generate and minimize clues with text | draft | must | L |
| [PBI-034](PBI-034-pipeline-and-difficulty.md) | Assemble the pipeline and grade difficulty | draft | must | M |
| [PBI-035](PBI-035-worker-and-seed-routes.md) | Generate in a worker and route by seed | draft | must | M |

## Out of scope
- A human-style deduction grader (a later improvement; the POC grades by backtracks and clue count).
- Real models and a second theme (P5).

## Risks
- Minimal clue sets feel arbitrary → weight toward object and room clues; cap row/column clues ([Q-13](../../open-questions.md#q-13)).
- The larger clue set slows the solver → domain filtering per person before backtracking; measure in PBI-034.
- Retry loops never end for some seeds → cap retries, and fail loudly in tests.

## Demo
_Filled in at the end of the phase._

## Retro
- Went well:
- Went badly:
- Change for next phase:

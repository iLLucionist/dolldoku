---
id: PBI-060
title: Build amandelbrot, the asset command-line tool
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-059, PBI-054, PBI-055]
plan_ref: "Owner request 2026-12-22; Phase 5 → 5.7 /lab route"
created: 2026-12-22
updated: 2026-12-22
---

# PBI-060 — Build amandelbrot, the asset command-line tool

## Why
As the owner, I want one command-line tool to generate, compare and check assets for any kind, theme and
seed, so that I can explore variety and catch problems without clicking through `/lab`.

The name is the owner's: *amandel* is Dutch for almond, a pun on Mandelbrot. The tool also uses the
Mandelbrot set where it fits: as a motif and texture source.

## Scope
**In:**
- `tools/amandelbrot/`, run with `yarn amandelbrot <command>`. It calls the same builder as the game
  ([PBI-059](PBI-059-spec-driven-asset-builder-with-theme-kits.md)), never its own copy.
- Commands (first take):

  ```
  yarn amandelbrot gen   --kind bookshelf --theme snow --seed 42 --count 16 --sheet
  yarn amandelbrot diff  --kind bookshelf --themes office,space,snow --seed 42
  yarn amandelbrot check --kind bookshelf --theme space --count 100
  yarn amandelbrot spec  --kind bookshelf            # print or validate the kind spec
  ```

  - `gen`: a reproducible batch with a contact sheet.
  - `diff`: the same seed across several themes, side by side.
  - `check`: the deterministic checks (PBI-055), the silhouette IoU, near-duplicate detection and the
    palette ranges, with a non-zero exit code on failure, for CI.
- Output under `tests/visual/out/` (never committed), with the file names from
  [visual asset testing](../../../conventions/visual-asset-testing.md).
- Renders through the headless setup chosen in [Q-28](../../open-questions.md#q-28) (proposed: Playwright
  driving a `(dev)/lab` view).

**Out:**
- Baking assets into files for the game: the game generates live ([Q-33](../../open-questions.md#q-33)).
- The VLM judge (PBI-056); the CLI only produces the sheets it reads.

## Acceptance criteria
- [ ] The same command with the same seed produces byte-identical renders and sheets.
- [ ] `check` fails, with a clear message, on a seeded batch that has a near-duplicate or a silhouette
      failure.
- [ ] `diff` shows one prototype in at least three themes on one sheet.

## Tasks
_Added at refinement._

## Technical notes
- Overlaps the planned `tools/asset-qa/` (Q-28) and `/lab` (PBI-042): at refinement, decide whether
  amandelbrot *is* that tool, which is likely.

## Test plan
_Added at refinement._

## Log
- 2026-12-22 — Created as draft (owner request: a CLI for the asset builder, named amandelbrot).

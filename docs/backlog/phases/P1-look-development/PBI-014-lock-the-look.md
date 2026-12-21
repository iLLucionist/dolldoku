---
id: PBI-014
title: Lock the look in code
phase: P1
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-013]
plan_ref: "Phase 1 → What this phase produces for later phases; Phase 5 → 5.1, 5.2"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-014 — Lock the look in code

## Why
As a developer of later phases, I want the chosen style written into code and locked, so that every generator, theme and case follows the same rules and the look can't drift.

## Scope
**In:**
- `src/lib/assets/style.ts`: `STYLE` with the chosen values (tile, bevel, minThickness, wallHeight, roughness, metalness, chunkiness, and any proportion the switchboard settled).
- `src/lib/assets/palette.ts`: OKLCH lightness and chroma ranges per palette role (floor, wall, decor, furniture, suspect, and an object role if PBI-010 needs one). Ranges only; the palette *generator* is P5.
- The chosen lighting and post presets set as defaults in `Lighting.svelte` and `PostFX.svelte`, including the room-focus values if PBI-013 keeps the effect.
- One reference outline (silhouette image) per furniture and object kind built in P1, saved for `/lab`.
- 3–5 reference screenshots of the golden room.
- The golden room switched to read from `STYLE` and the palette ranges where they apply.
- An ADR (the next free number) recording the locked values and the choices behind them, including the outline thickness and the key-light direction, because the visual asset review judges against both.
- The fixed **render setup** from [visual asset testing](../../../conventions/visual-asset-testing.md#1-fixed-render-setup) (views, lighting, background, scale reference, resolution), and a turnaround sheet of every hand-built furniture piece and object, approved by the owner as the first **reference assets** and **golden images** (see [Q-26](../../open-questions.md#q-26)).

**Out:**
- Generators, `paramSpace`, themes (P5).

## Acceptance criteria
- [ ] `STYLE` is exported `as const` from `style.ts` (and from `assets/index.ts`), with a comment linking the look ADR.
- [ ] Palette role ranges are exported from `palette.ts` and unit-tested to be valid OKLCH ranges (min ≤ max, within gamut limits).
- [ ] The golden room renders the same as the chosen variant after switching to `STYLE` (screenshot comparison in the Log).
- [ ] Reference outlines exist for every furniture and object kind built in P1, in a documented location.
- [ ] 3–5 reference screenshots are saved and linked from `docs/lookdev/`.
- [ ] The look ADR is `accepted` and listed in the ADR index; it says how to change a value (a new ADR).
- [ ] The P1 milestone screenshot (store-page quality) is in the phase Demo section.
- [ ] The render setup is written down (in the look ADR or `docs/lookdev/`) and reproducible: rendering the same piece twice gives identical images.
- [ ] Every hand-built furniture piece and object has a turnaround sheet; the owner has approved them, and they're stored as references and golden images.

## Tasks
- [ ] PBI-014.T1 — Write `style.ts` from the switchboard's final values
- [ ] PBI-014.T2 — Write palette role ranges in `palette.ts`
- [ ] PBI-014.T3 — Set lighting and post defaults
- [ ] PBI-014.T4 — Point the golden room at `STYLE` and the palette ranges
- [ ] PBI-014.T5 — Save reference outlines and screenshots
- [ ] PBI-014.T6 — Write the look ADR (next free number), including outline thickness and key-light direction
- [ ] PBI-014.T7 — Define the fixed render setup in `/lookdev` and render turnaround sheets of the hand-built pieces
- [ ] PBI-014.T8 — Owner approval of the turnarounds; store them as the first references and golden images
- [ ] PBI-014.T9 — Tests: unit tests for palette ranges; before/after screenshot comparison; render the same piece twice and compare
- [ ] PBI-014.T10 — Update docs and tracker (phase Demo and Retro, glossary if roles changed)

## Technical notes
- The plan's starting values (bevel 0.035, minThickness 0.06, roughness 0.75…) and palette table (plan.md 5.1, 5.2) are the baseline; the switchboard decides the final numbers.
- `style.ts` and `palette.ts` must stay free of Svelte (they're in `#lib/assets`). The ranges in `palette.ts` should be plain data so pure code can read them if needed.
- Reference outlines: rendered from the game camera angle, black on white, one per kind.
- The render setup here is done by hand in `/lookdev`; P5 automates it (PBI-054). Keep the setup's numbers (camera angles, light direction, resolution) in one plain-data file, so PBI-054 can reuse them instead of copying.

## Test plan
- Vitest: palette ranges valid; `STYLE` values positive and `minThickness` ≥ `bevel`·2 (or whatever relation the switchboard showed matters).
- Manual: before/after screenshots identical within noise.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Visual asset testing added: render setup, first reference turnarounds and golden images, outline thickness and key light in the look ADR. Size M → L.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.

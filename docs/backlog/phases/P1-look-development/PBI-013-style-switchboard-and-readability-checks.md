---
id: PBI-013
title: Add the style switchboard and readability checks
phase: P1
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-009, PBI-010, PBI-011, PBI-012]
plan_ref: "Phase 1 → Style switchboard; Readability checks, from day one"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-013 — Add the style switchboard and readability checks

## Why
As the developer, I want to compare style options live and check readability in one place, so that the final look is chosen on evidence, with screenshots of each variant.

## Scope
**In:**
- A Tweakpane panel on `/lookdev` with the plan's switchboard:
  - World material: painted wood · matte clay · felt and paper
  - Edges: bevel size; outline on/off and thickness
  - Color: theme hue, overall saturation, light/dark contrast
  - Light: candlelit night · overcast day · golden hour
  - Tilt-shift: blur strength, width of the sharp band
  - Figures: head size; simple peg vs. jointed doll
  - Room focus: on/off, how much the rest of the house dims, lamp warmth in the focused room (an experiment; built for real in PBI-057)
- Readability modes: **silhouette** (everything black on white), **grayscale**, and a phone-size preview hint.
- A screenshot button that saves the canvas as an image named after the current settings.

**Out:**
- Writing the chosen values into code (PBI-014).

## Acceptance criteria
- [ ] Every switchboard row above changes the scene live.
- [ ] Room focus works on the golden room's two rooms: focusing one warms it and dims the other; the Log says whether to keep it and with which values.
- [ ] Silhouette mode renders everything black on white; every furniture piece, object and figure can still be named.
- [ ] Grayscale mode shows suspects standing out from furniture, and objects distinct from furniture.
- [ ] The scene is checked in a phone-size window; findings in the Log.
- [ ] Screenshots of each variant tried are saved (location per [Q-04](../../open-questions.md#q-04)'s answer for images) and linked from the Log.
- [ ] Tweakpane is only loaded on `/lookdev` (it doesn't end up in the game bundle).

## Tasks
- [ ] PBI-013.T1 — Tweakpane panel scaffold, lazy-loaded on `/lookdev`
- [ ] PBI-013.T2 — Material, edge and color controls
- [ ] PBI-013.T3 — Light, tilt-shift and figure controls
- [ ] PBI-013.T4 — Silhouette and grayscale modes
- [ ] PBI-013.T5 — Screenshot button
- [ ] PBI-013.T5b — Room-focus experiment: one extra warm light that moves to the focused room, the rest dimmed, tweened
- [ ] PBI-013.T6 — Tests: run every readability check, record results; bundle check for Tweakpane
- [ ] PBI-013.T7 — Update docs and tracker (variant screenshots, findings)

## Technical notes
- Silhouette mode: override materials with flat black on a white background, post off. Keep the override reusable: `/lab` (P5) uses the same check.
- Grayscale: a final desaturation effect in `PostFX`.
- Screenshot: `renderer.domElement.toBlob` after a render, or `preserveDrawingBuffer` only while capturing.

## Test plan
- Manual: each control; each readability mode in four rotations; phone size.
- Build: confirm Tweakpane isn't in the main chunk.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates. Room-focus experiment added; size M → L.

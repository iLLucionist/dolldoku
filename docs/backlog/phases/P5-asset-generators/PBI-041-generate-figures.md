---
id: PBI-041
title: Generate figures
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-037, PBI-036, PBI-056]
plan_ref: "Phase 5 → 5.5 Figures"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-041 — Generate figures

## Why
As a player, I want every suspect to be a distinct, charming peg figure posed for where they stand, so that I can tell people apart at a glance, even without color.

## Scope
**In:** `figure.ts`: peg body, sphere head; hats (top hat, bowler, cap, beret, bun, feathered hat, none), accessories (pipe, monocle, scarf, apron), patterns (plain, stripes, check); poses standing, sitting and lying from the furniture under them; the victim treatment.

**Out:** animation (P7 reveal).

## Acceptance criteria
- [ ] Its assets pass the deterministic checks (PBI-055), and its contact sheets pass the judge review and are approved by the owner (PBI-056), as in [visual asset testing](../../../conventions/visual-asset-testing.md).
- [ ] Every person in a case has a unique hat (checked by the generator).
- [ ] Poses follow the furniture on the cell (sitting on chair/sofa, lying on bed, standing elsewhere).
- [ ] Figures stay distinguishable in grayscale.

## Tasks
_Added at refinement._

## Technical notes
- Figures are only ever on free cells ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)), so poses are standing, sitting and lying.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.

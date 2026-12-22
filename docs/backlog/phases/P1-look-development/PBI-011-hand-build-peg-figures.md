---
id: PBI-011
title: Hand-build the peg figures
phase: P1
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-009]
plan_ref: "Phase 1 → What to build (figures); Phase 5 → 5.5 Figures"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-011 — Hand-build the peg figures

## Why
As a player, I want suspects that are easy to tell apart and charming to look at, so that placing them is a pleasure and I never confuse two people.

## Scope
**In:**
- 3–4 peg figurines with different hats and colors: one sitting in the chair, one standing, one as the victim lying on the rug, with a chalk outline.
- Peg body (lathe), sphere head, about a 1.3× head-to-body ratio as a starting point.
- Each suspect distinguishable without color: a different hat and/or pattern.

**Out:**
- Accessories and the full hat set (P5).
- Animation (P7 reveal).

## Acceptance criteria
- [ ] 3–4 figures stand, sit and lie in the golden room as described.
- [ ] The victim lies on the rug with a chalk outline and is clearly the victim.
- [ ] In grayscale, every suspect can still be told apart (hat or pattern) and stands out from the furniture.
- [ ] A figure standing on a free cell next to an object never looks like it's on the object.
- [ ] Screenshots in the Log.

## Tasks
- [ ] PBI-011.T1 — Peg body and head; tune the head ratio
- [ ] PBI-011.T2 — 3–4 hats and two patterns
- [ ] PBI-011.T3 — Poses: standing, sitting on the chair, lying on the rug
- [ ] PBI-011.T4 — Victim treatment and chalk outline
- [ ] PBI-011.T5 — Tests: grayscale and phone-size screenshots
- [ ] PBI-011.T6 — Update docs and tracker

## Technical notes
- Figures are only ever on free cells: sitting on chairs and sofas, lying on beds, standing on rugs and floor ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md)).
- The victim has no clues and isn't placed by the player in the rules sheet; how it appears in the game is [Q-17](../../open-questions.md#q-17). Build the look either way.
- The switchboard (PBI-013) compares "simple peg" against "jointed doll"; keep the figure built so the head size and body type can be switched.

## Test plan
- Manual: grayscale and silhouette checks, phone-size view, four rotations.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Updated for [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is standable or blocking, objects are props on blocking furniture, rules are predicates.
- 2026-12-22 — Refined from SPIKE-002 round 4: start from the spike's `figures.ts` (Wendt & Kühn style turned, lacquered wooden figures; big painted heads; a small beech base) and its contact sheet (`/lookdev/sheet`). Acceptance should include the outline test: every figure told apart by black silhouette from the front and from above, with no colour and no cameo. Realistic proportions failed it in round 3. Each figure is prototype (base, turned body, head, two arms, one prop slot) plus theme dressing (hat, hair, trims, prop), for PBI-059.

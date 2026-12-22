---
id: PBI-059
title: Build assets from specs, with theme kits over one game aesthetic
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-014, PBI-058]
plan_ref: "Owner request 2026-12-22 (SPIKE-002 round 3 review); Phase 5 → 5.3 Category registry; 5.6 Themes"
created: 2026-12-22
updated: 2026-12-22
---

# PBI-059 — Build assets from specs, with theme kits over one game aesthetic

## Why
As the owner, I want furniture, objects and figures generated from written specs, with lots of variety
inside each kind, so that any theme (Victorian manor, snow lodge, space station…) gets its own local
look while every case still clearly looks like the same game.

The plan's registry (5.3) and themes (5.6) already have the pieces: `paramSpace`, recipes, hues. What's
missing is a clear split of *who may change what*, specs as data that can be reviewed before code, and
variety that is measured instead of hoped for.

## Scope
**In:**
- **Three layers**, each allowed to change only its own things:
  - **Game aesthetic** (global, locked by ADR in PBI-014): `STYLE`, the light rig, post, the palette
    role ranges, the **material families** and their rules (wood: grain, polish, wear; metal: brushed,
    patina; fabric: sheen, fuzz), and the readability rules.
  - **Theme kit** (local): hues inside the role ranges, motifs (damask, snowflake, hex panel), which
    material families are used and their tints, room types and recipes, name banks, HUD dressing (shelf,
    plates, tooltip, fonts; see PBI-036).
  - **Kind spec** (per kind): a part grammar (required parts, optional parts, part variants), silhouette
    invariants ("the back is always the tallest part"), parameter ranges, and named motif and material
    slots that the theme fills.
- Specs as plain data in a pure system (no Three.js), validated by type and by a schema. The builder
  turns them into meshes in `assets`.
- **Heterogeneity:** variety comes from grammar × parameters × theme motifs. It is checked on every
  batch with near-duplicate detection (silhouette and colour distance), next to the IoU check that
  keeps silhouettes on target (PBI-042).
- A proof: one kind (for example the chair) built from one spec in two theme kits.

**Out:**
- The individual generators (PBI-038 to PBI-041) beyond the proof kind; they move to this model when
  they're refined.
- Changing `STYLE` or the role ranges (ADR-only).

## Acceptance criteria
- [ ] A theme kit can't override anything owned by the game aesthetic; a type error or a test fails if
      it tries.
- [ ] A kind spec names slots only, never concrete materials or colours.
- [ ] One spec, two theme kits: a contact sheet shows clearly different, clearly same-game chairs
      (judge and owner approve, per [visual asset testing](../../../conventions/visual-asset-testing.md)).
- [ ] A batch of 100 seeds per kind has no near-duplicates under a set threshold and no silhouette
      failures.

## Tasks
_Added at refinement._

## Technical notes
- Draft thinking in the [round 4 handover](../../../handover/2026-12-22-lookdev-round-4.md), "Further down the road".
- Likely reshapes PBI-036 (themes), PBI-037 (registry, materials) and PBI-058 (the guide becomes the
  guide for writing kind specs); refine those together.
- Seeded through `fork('assets')` only ([ADR 0003](../../../decisions/0003-seeded-determinism.md)).
- SPIKE-002 round 4's hand-made or hand-tuned dolls and hero props are the first targets a spec must
  reproduce.
- P5 grows to 12 PBIs: see [Q-25](../../open-questions.md#q-25).

## Test plan
_Added at refinement._

## Log
- 2026-12-22 — Created as draft (owner request after the SPIKE-002 round 3 review: an asset builder for
  heterogeneous objects, spec-driven, fitting a local theme and a global game aesthetic).

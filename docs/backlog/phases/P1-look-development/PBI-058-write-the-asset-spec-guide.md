---
id: PBI-058
title: Write the asset-spec guide
phase: P1
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-014]
plan_ref: "Owner request 2026-12-21 (SPIKE-002 round 2); Phase 1 → Lock the look; Phase 5 → Asset generators"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-058 — Write the asset-spec guide

## Why
As the owner, I want a written guide that tells Claude how to specify a new procedural asset before building it, so that every generated chair, lamp or doll matches the locked look and can be checked against its spec, instead of each one being improvised.

## Scope
**In:** a conventions doc (`docs/conventions/asset-specs.md`) or a project skill, whichever fits better at the time, that explains how to write a spec for a new procedural asset:
- proportions against the 1-unit tile and the peg doll's height;
- parts and how they're built (rounded or puffy boxes, lathe turnings, bevelled extrusions, cloth), with the minimum thickness and bevel from `STYLE`;
- palette roles per part, never raw colors;
- silhouette: what makes the piece nameable from the game camera, in grayscale and at phone size; standable versus blocking ([ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md));
- materials (sheen for fabric, clearcoat for lacquer, glaze, brass) and which textures it may use;
- dos and don'ts, with examples from the golden room;
- a spec template, and one worked example.

Written once the look is locked (after PBI-014). Used by the P5 generators (PBI-038 to PBI-041) and by the visual asset tests ([visual-asset-testing.md](../../../conventions/visual-asset-testing.md), PBI-054 to PBI-056) as the thing a generated asset is judged against.

**Out:** writing specs for every asset (each generator PBI writes its own, following the guide); changing `STYLE` or palette ranges (ADR-only).

## Acceptance criteria
- [ ] The guide exists, is linked from `docs/README.md` and `visual-asset-testing.md`, and has a template plus one worked example.
- [ ] Every number in it points to `STYLE`, the palette roles or the golden room, not to a value written only in the guide.
- [ ] A spec written from the guide for one golden-room piece (for example the armchair) lets someone rebuild it close to the original.

## Tasks
_Added at refinement._

## Technical notes
- SPIKE-002 round 2 tried the building blocks (puffy boxes, lathe turnings, bevelled extrusions, sheen and clearcoat, seeded canvas textures); its Findings are a starting list of dos and don'ts, e.g. give backs of furniture some detail because free orbit shows them.

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft (owner request during SPIKE-002 round 2).
- 2026-12-22 — PBI-059 makes specs plain data with a part grammar, silhouette invariants and theme slots; this guide becomes the guide for writing those kind specs.

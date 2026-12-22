---
id: PBI-037
title: Add the asset registry, materials and cache
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-014]
plan_ref: "Phase 5 → 5.3 Category registry; 5.4 Materials; 5.7 Cache"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-037 — Add the asset registry, materials and cache

## Why
As a developer, I want one registry of furniture and object kinds with their generators, shared materials and a geometry cache, so that every generator plugs in the same way and nothing is built twice.

## Scope
**In:** `registry.ts` (per kind: `generate`, `paramSpace`, wall-hugging), `materials.ts` (`MeshStandardMaterial` from `STYLE` and palette roles, procedural `CanvasTexture`s: wood stripes, fabric check, tiles, wallpaper damask), `cache.ts` (geometry keyed by kind + hash(params), disposal).

**Out:** the individual generators (PBI-038 to PBI-041).

## Acceptance criteria
- [ ] A kind can be registered and generated through one API.
- [ ] Repeated requests for the same kind and params return cached geometry; eviction disposes it.
- [ ] Materials take roughness and metalness only from `STYLE`.

## Tasks
_Added at refinement._

## Technical notes
- Plain data the pure code needs (phrases, kind lists) stays outside this Three.js module: [Q-08](../../open-questions.md#q-08).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-22 — PBI-059 (spec-driven builder with theme kits) will likely reshape the registry and materials into material families and slots; refine together.

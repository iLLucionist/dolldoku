---
id: PBI-008
title: Build the lookdev route, camera rig and room shell
phase: P1
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-005, PBI-007]
plan_ref: "Phase 1 → What to build (board, house, camera); Phase 3 → Scene (camera)"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-008 — Build the lookdev route, camera rig and room shell

## Why
As the developer, I want the golden room's empty shell on its own route with the real isometric camera, so that furniture, objects and figures have a stage and every view is the one players will get.

## Scope
**In:**
- Route `src/routes/(dev)/lookdev/+page.svelte` (dev-only; URL `/lookdev`). Golden-room components live next to it in that folder: it's a tool, not a system.
- `src/lib/scene/CameraRig.svelte`: orthographic camera at the classic isometric angle (azimuth 45°, elevation ≈ 35.26°), rotating in 90° steps with Q/E (tweened with `svelte/motion`), zoom with wheel and pinch, clamped. No free orbit.
- The shell: a dark wooden tabletop; one 5×5 dollhouse floor (wooden), split into a library and a small bedroom joined by a door; low cutaway walls (≈0.5 units) with wallpaper on room borders; a window with light falling through.
- Walls nearest the camera fade (dollhouse cutaway) for each of the four rotations.

**Out:**
- Furniture, objects, figures (PBI-009 to PBI-011).
- Final lighting and post (PBI-012). Basic light only.
- HUD rotate buttons (P3).

## Acceptance criteria
- [ ] Given `/lookdev`, I see a 5×5 floor with two rooms, a door gap, low wallpapered walls and a window, on a dark tabletop.
- [ ] Given I press Q or E, the view rotates 90° with a smooth tween and ends exactly on the isometric angle.
- [ ] Given I scroll or pinch, zoom changes within fixed limits; there's no way to orbit freely.
- [ ] For each of the four rotations, the walls between the camera and the floor fade so every tile is visible.
- [ ] 1 tile = 1 world unit.
- [ ] Screenshots of all four rotations are in the Log.

## Tasks
- [ ] PBI-008.T1 — Lookdev route with `<Canvas>` and a placeholder light
- [ ] PBI-008.T2 — `CameraRig.svelte`: isometric orthographic camera, Q/E rotation with tween
- [ ] PBI-008.T3 — Zoom (wheel, pinch) with clamps
- [ ] PBI-008.T4 — Tabletop and 5×5 floor with two rooms
- [ ] PBI-008.T5 — Walls with wallpaper, door gap, window
- [ ] PBI-008.T6 — Cutaway: fade camera-side walls per rotation
- [ ] PBI-008.T7 — Tests: unit-test the camera math (angles, rotation steps, zoom clamp) as pure functions; manual checks below
- [ ] PBI-008.T8 — Update docs and tracker (screenshots in Log)

## Technical notes
- Hard-coded sizes and colors are allowed in `src/routes/(dev)/lookdev/` until PBI-014 ([code-style.md](../../../conventions/code-style.md#art-rules-in-code)).
- `CameraRig.svelte` lives in the `scene` system because P3 reuses it; export it from `scene/index.ts` and keep its math (angle per step, zoom clamp) in a pure `.ts` file next to it so it can be tested.
- Whether `/lookdev` ships in production builds: [Q-07](../../open-questions.md#q-07).
- Rotation interacts with clues that say "above" or "left of": [Q-16](../../open-questions.md#q-16). Nothing to build here yet, but notice how a rotated board reads.

## Test plan
- Vitest: rotation step → azimuth; zoom clamp.
- Manual: four rotations, zoom in and out, phone-size window. Screenshots.

## Log
- 2026-12-21 — Created.
- 2026-12-22 — Refined from SPIKE-002 round 4: the owner chose a high iso as the main view (57° above the table, 33° from straight down; the spike's Iso button and Reset), with Top as the map view. At that angle the `lower` cutaway is enough: no x-ray hole. Framing min(w, h) / 7.8. See Q-31 for orbit.

---
id: PBI-012
title: Light the scene and add post-processing
phase: P1
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-high       # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-008]
plan_ref: "Phase 1 → What to build (the full look); Phase 6 → Lighting, Post"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-012 — Light the scene and add post-processing

## Why
As a player, I want the board to look like a real miniature photographed up close, so that the game has its tilt-shift dollhouse charm. These presets become the lighting and post for every case in P6.

## Scope
**In:**
- `src/lib/scene/Lighting.svelte`: warm directional key light with soft shadows (PCF soft, tight shadow camera around the board), cool hemisphere fill, subtle ambient. Three presets: candlelit night, overcast day, golden hour.
- `src/lib/scene/PostFX.svelte`: `postprocessing` `EffectComposer` with ambient occlusion → tilt-shift → outline/edge pass → color grade → light grain and vignette. Auto-render off; the composer renders inside a `useTask`.
- A quality toggle (high / low) from day one: low turns off the heaviest effects (AO, outlines) and lowers shadow resolution.

**Out:**
- Per-theme LUTs and nudges (P6).
- Tilt-shift keyed to zoom (P6); a fixed band is fine here.

## Acceptance criteria
- [ ] The golden room renders with soft shadows, AO, tilt-shift, outlines, grade, grain and vignette.
- [ ] Switching between the three lighting presets works at runtime.
- [ ] The quality toggle switches between high and low at runtime without reloading; low keeps a steady frame rate on a mid-range phone (or the browser's phone emulation with CPU throttling, noted in the Log).
- [ ] Post-processing renders through `useTask` with auto-render off, as the current Threlte docs describe.
- [ ] No per-frame allocations in the render task; effects and render targets are disposed when leaving the route.
- [ ] Screenshots of each preset (high and low) in the Log.

## Tasks
- [ ] PBI-012.T1 — `Lighting.svelte` with key, fill, ambient and soft shadows
- [ ] PBI-012.T2 — Three lighting presets
- [ ] PBI-012.T3 — `PostFX.svelte`: composer in `useTask`, AO pass (package per [Q-05](../../open-questions.md#q-05))
- [ ] PBI-012.T4 — Tilt-shift, outline/edge pass
- [ ] PBI-012.T5 — Color grade, grain, vignette
- [ ] PBI-012.T6 — Quality toggle
- [ ] PBI-012.T7 — Tests: frame-time check on a throttled phone profile; dispose check
- [ ] PBI-012.T8 — Update docs and tracker (screenshots; plan.md notes if the Threlte API differs)

## Technical notes
- The plan names "SSAO or N8AO". N8AO ships as the separate `n8ao` package, not in the P0 install list: [Q-05](../../open-questions.md#q-05).
- `postprocessing` has `TiltShiftEffect`; outlines can be `OutlineEffect` (selection-based) or an edge-detection pass. Try both; outlines must not hide the object treatment from PBI-010.
- Shadow camera: fit it tightly to the 5×5 board.
- From SPIKE-001: the composer-in-`useTask` pattern works (`autoRender.set(false)`, task on `renderStage`, `autoInvalidate: false`; renders on demand). After a canvas resize the output went from black to transparent, so set the renderer clear color/alpha and call `composer.setSize` on resize explicitly, and check both. `postprocessing` 6.39 needs `three <0.188`.

## Test plan
- Manual: all presets × high/low, four rotations, phone-size window.
- Performance: Chrome DevTools, 4× CPU throttle, phone viewport; record frame time.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Refined from SPIKE-001.

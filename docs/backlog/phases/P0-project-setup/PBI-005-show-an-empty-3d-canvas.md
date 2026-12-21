---
id: PBI-005
title: Show an empty 3D canvas with an orthographic camera
phase: P0
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-002]
plan_ref: "Phase 0 → Done when"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-005 — Show an empty 3D canvas with an orthographic camera

## Why
As a developer, I want a Threlte canvas with an orthographic camera looking at a cube, so that the 3D pipeline is proven end to end before P1 builds on it. This is the P0 milestone.

## Scope
**In:**
- `src/lib/scene/GameScene.svelte`: a `T.OrthographicCamera` with `makeDefault`, looking at a single unit cube from an isometric-ish angle, with basic light.
- `src/routes/+page.svelte` renders `<Canvas>` with `GameScene` filling the viewport.
- The canvas resizes with the window.

**Out:**
- The real isometric camera rig with rotation and zoom (PBI-008).
- Post-processing, shadows, materials (P1).

## Acceptance criteria
- [ ] Given `yarn dev`, when I open `/`, then I see a cube rendered by Threlte through an orthographic camera (parallel edges stay parallel).
- [ ] Given I resize the window, the canvas fills it and the cube stays centered and undistorted.
- [ ] The browser console shows no errors or warnings from Threlte or Three.js.
- [ ] `yarn build` output serves the same page (`yarn preview`).

## Tasks
- [ ] PBI-005.T1 — `GameScene.svelte` with camera, cube and a simple light
- [ ] PBI-005.T2 — Mount `<Canvas>` in `+page.svelte`, full-viewport CSS
- [ ] PBI-005.T3 — Tests: a Vitest smoke test that the module imports (no WebGL needed), plus manual checks below
- [ ] PBI-005.T4 — Update docs and tracker (screenshot in the Log; tick the P0 milestone item)

## Technical notes
- Orthographic frustum: size it from the canvas aspect ratio; Threlte's `T.OrthographicCamera` with `zoom` is the simplest start.
- Use the versions from SPIKE-001; if the spike found API differences, follow those.
- Keep it throwaway-friendly: PBI-008 replaces the camera with `CameraRig.svelte`.
- From SPIKE-001 and PBI-002: the spike's scene worked as-is (`<Canvas>`, `T.OrthographicCamera makeDefault` with `zoom`, `oncreate={(c) => c.lookAt(0, 0, 0)}`). `GameScene.svelte` belongs in `src/lib/scene/` and is exported from `#lib/scene/index.ts` (the route imports only the seam); update `src/architecture.test.ts`'s "exports nothing yet" expectation for `scene` when it gets its first export. The home route is `src/routes/+page.svelte`; `ssr = false` is already set. Use `$app/env`, not `$app/environment`. A `<Canvas>` inside a `100vw` box gave a horizontal scrollbar in the spike; size it with `100%` of a full-viewport container instead.

## Test plan
- Manual: dev server, resize the window, check the console, take a screenshot.
- Manual: `yarn build && yarn preview`, same checks.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Refined from PBI-002.

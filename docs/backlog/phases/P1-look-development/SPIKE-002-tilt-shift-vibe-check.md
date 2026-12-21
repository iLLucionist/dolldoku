---
id: SPIKE-002
title: Does the tilt-shift dollhouse look work, and roughly with which settings?
phase: P1
status: in-progress    # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 1h            # hard stop; report what you found when it runs out
depends_on: [PBI-002]
plan_ref: "Phase 1 → Look development"
created: 2026-12-21
updated: 2026-12-21
---

# SPIKE-002 — Does the tilt-shift dollhouse look work, and roughly with which settings?

## Question
Before investing in PBI-005, PBI-007, PBI-008 and PBI-012 (two of them large, one on Opus high), the owner wants a quick look at the art style: does an isometric miniature room with warm light, soft shadows and a tilt-shift blur feel like the game? And which settings (blur band, light, color) get close, so those PBIs start from a known target instead of a guess? Added by the owner on 2026-12-21.

## Approach
Throwaway code on `spike/002-tilt-shift-vibe-check`, on the dev-only `/lookdev` route; it isn't merged (only this doc is).

1. One 5×5 dollhouse floor (wood planks) on a dark tabletop: a library and a bedroom, low cutaway walls with wallpaper, a window.
2. Placeholder furniture and peg figures from rounded boxes and cylinders (a toy-like bevel, no models).
3. Orthographic isometric camera (azimuth 45°, elevation ≈35.26°).
4. Warm directional key light with soft shadows, cool hemisphere fill.
5. `postprocessing`: render → ambient occlusion (`SSAOEffect` if it works quickly) → tilt-shift → color (saturation, contrast) → vignette, grain, tone mapping.
6. A Tweakpane panel for the main knobs, so the owner can tune live; screenshots for the owner to judge.

## Findings
_Filled in during the spike._

## Decision and follow-up PBIs
_Filled in at the end._

## Links
- [postprocessing TiltShiftEffect](https://pmndrs.github.io/postprocessing/public/docs/class/src/effects/TiltShiftEffect.js~TiltShiftEffect.html)
- [PBI-012](PBI-012-lighting-and-post-processing.md), [PBI-008](PBI-008-lookdev-route-camera-and-room-shell.md)

## Log
- 2026-12-21 — Created on the owner's request and started (timebox 1h).

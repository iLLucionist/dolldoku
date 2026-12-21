---
id: SPIKE-002
title: Does the tilt-shift dollhouse look work, and roughly with which settings?
phase: P1
status: review         # draft | ready | in-progress | review | done | blocked | dropped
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
Done in about 30 minutes of the 1-hour timebox. Code on `spike/002-tilt-shift-vibe-check` in `src/routes/(dev)/lookdev/` (`vibe.svelte.ts` holds every knob; `Block`, `Peg`, `Room`, `Scene`, `PostFX`, and a Tweakpane panel on the page).

**The look works.** Rounded boxes (toy bevel), wood planks, wallpapered low walls, warm key light with soft shadows, two glowing lamps, a cool hemisphere fill, and a tilt-shift blur on an isometric orthographic camera already read as a lit miniature on a dark table, with no models or textures at all.

Starting values (the panel's "Copy settings as JSON" button exports the current ones):

| Knob | Value | Notes |
|---|---|---|
| Camera | orthographic, position (10, 10, 10) → (0, 0.3, 0), zoom = min(w, h) / 8.8 | the 5×5 board plus its base fills about 70% of the view |
| Tilt-shift | `focusArea` 0.62, `feather` 0.32, `offset` 0, kernel large | keeps the whole board sharp; blurs table, near edge and wall tops |
| Tilt-shift, "strong" | `focusArea` 0.32–0.42, `feather` 0.28 | more photographic, but blurs the near corner of the board (furniture and figures there go soft) |
| Key light | directional, intensity 3.2, `#ffd29e`, azimuth −40°, elevation 52°, PCF soft shadows 2048², shadow box ±4.5 | from behind-right, so the window throws light into the bedroom |
| Fill | hemisphere `#b9cdf5` / `#5a3d2a`, 1.1 | |
| Lamps | point lights `#ffae5c`, 2.5 and 1.25, decay 2 | emissive shades sell the glow |
| Grade | AgX tone mapping, saturation +0.18, contrast +0.1, vignette 0.5, grain 0.05 (overlay) | |
| AO | `SSAOEffect` with a `NormalPass`, intensity 2.2, radius 0.06 | works with the orthographic camera; subtle |

Problems found and fixed:
- **Black blotches on brightly lit surfaces:** grading and overlay grain ran before tone mapping, on HDR values above 1. The overlay blend turned those negative, AgX turned them black, and the tilt-shift blur smeared them into blobs. Fix: tone mapping first in the color pass, then saturation, contrast, vignette, grain.
- **Tilt-shift vanished after the AO toggle:** changing the kernel or AO rebuilds the passes, and the new `TiltShiftEffect` started with its own defaults. `kernelSize` has no setter, so a kernel change always means a new effect; re-apply every knob after a rebuild.
- **`tweakpane` 4 has no `addFolder`/`addBinding` types** without `@tweakpane/core` (added as a dev dependency on the spike branch).
- A 0.9-tall interior wall hid half the library from the isometric view; 0.45 works. The interior wall reads as a dollhouse divider, not a wall.

Open points for the owner's judgment: strong blur versus readable board; whether the light from behind-right (shadows falling toward the camera) or a front key reads better; AO worth its cost or not.

## Decision and follow-up PBIs
_Waiting for the owner's verdict on the look (2026-12-21)._ Expected follow-ups, depending on it:
- PBI-012: start from the table above; tone-map before grading and grain; re-apply knobs on pass rebuilds; keep the quality toggle (AO is the obvious "low" cut).
- PBI-008: low interior walls (≈0.45), back walls ≈1.6 with a trim cap; frame the board at about min(w, h) / 8.8.
- PBI-013 and PBI-046: the readability-versus-blur tension is real; keying the blur to zoom (PBI-046) may be how to get both.
- PBI-013: add `@tweakpane/core` with `tweakpane`; build the pane once (`onMount`), never in an `$effect` that reads the knobs, or every change rebuilds the pane and cuts off the drag.
- **Camera (owner, 2026-12-21): free orbit wanted,** which changes PBI-008's "no free orbit". The spike now has `OrbitControls` (drag to orbit 360°, tilt limited to between straight down and ≈83°, wheel zoom to the cursor, right-drag pan, damping) plus eased presets: Top (1), Iso (2), Side (3), turn 90° (Q/E), zoom (+/−), Reset (R), also as buttons. Presets snap the azimuth to the nearest 90° (top, side) or 45° + 90° (iso). Actions chain onto the current flight's goal, so quick key presses add up. PBI-008 needs refining when the spike closes; see Q-31.
- **Asked by the owner, not built yet:** walls nearest the camera folding down as it orbits (PBI-008's cutaway, now for any angle), A–E / 1–5 labels beside the board edges that move to the edges facing the camera (city-builder style), and a very subtle grid line per cell. Candidates for a SPIKE-002 follow-up round or straight into PBI-008 and PBI-010.

## Links
- [postprocessing TiltShiftEffect](https://pmndrs.github.io/postprocessing/public/docs/class/src/effects/TiltShiftEffect.js~TiltShiftEffect.html)
- [PBI-012](PBI-012-lighting-and-post-processing.md), [PBI-008](PBI-008-lookdev-route-camera-and-room-shell.md)

## Log
- 2026-12-21 — Created on the owner's request and started (timebox 1h).
- 2026-12-21 — Built the throwaway room on `/lookdev`; fixed black blotches (tone-map order) and the tilt-shift reset; findings written. Set to `review`, waiting for the owner's verdict.
- 2026-12-21 — Owner feedback: sliders didn't work (pane rebuilt on each change; fixed) and the camera couldn't move. Added orbit, zoom, pan and view presets; asked-for cutaway, labels and grid recorded above.

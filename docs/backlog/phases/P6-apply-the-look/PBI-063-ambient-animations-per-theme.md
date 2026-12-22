---
id: PBI-063
title: Animate each theme with cheap ambient effects
phase: P6
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-045, PBI-059]
plan_ref: "SPIKE-002 round 5 (owner request, 2026-12-22); Phase 6 → Apply the look; docs/lookdev/aesthetic-layers.md → 2"
created: 2026-12-22
updated: 2026-12-22
---

# PBI-063 — Animate each theme with cheap ambient effects

## Why
As a player, I want each setting to move a little (a fire flickering, steam rising, console lamps
blinking), so that the diorama feels alive without distracting from the puzzle.

SPIKE-002 showed that motion sells a theme: the lodge's snowfall did more for "Christmas" than any prop.
In round 5 the owner approved ambient effects for every theme. No PBI owns them; P7 only has the reveal.

## Scope
**In:**
- **Anchors on props:** a kind spec ([PBI-059](../P5-asset-generators/PBI-059-spec-driven-asset-builder-with-theme-kits.md))
  names ambient anchors (a flame anchor in a hearth, a steam anchor on a pot, a lamp bank on a console, a
  paper slot on a printer, a path on a pond); the theme kit says which effect fills each anchor. In the
  spike this is `userData.ambient` on materials or marker objects.
- **A small effect toolbox**, shared by all themes: flicker (light and emissive), flames and embers,
  steam and smoke, blink and chase patterns, a slow glow pulse, a path follower, star drift in a viewport,
  a sheet feed, particles (the snowfall).
- **Per theme**, as approved in round 5: the manor's fireplace; the lodge's tree lights glowing slowly and
  glühwein or stew steaming on the stove; a duck on the garden pond; blinking consoles and drifting stars
  on the Aether station; a printer in the office that prints now and then; something of its own for the
  1980s office (for example tape reels turning).
- **Rendering:** in the cheap top layer, hidden by the house's depth, or as emissive-only changes. The
  cached house picture is never redrawn every frame because of an effect.
- **Budget:** at most 1 ms a frame for all of a theme's effects together at 1920×1080, and no allocations
  per frame.
- **Toggle and reduced motion:** a setting to switch effects off; off under `prefers-reduced-motion` and on
  the low quality setting (PBI-045). Off shows a still, pleasant state: flames lit, lamps on.
- **Determinism:** phases and timings seeded per anchor from the assets stream
  ([ADR 0003](../../../decisions/0003-seeded-determinism.md)); time comes from a clock passed in, so a frame
  at a given time is reproducible.
- **Never part of the puzzle:** an effect never hides a cell, a figure, an object or a board label.

**Out:**
- The reveal ([PBI-052](../P7-story-layer/PBI-052-reveal-the-night.md)) and clue discovery (PBI-050).
- Sound.
- Effects that respond to the player (beyond the existing drop puff).

## Acceptance criteria
- [ ] Every shipped theme declares at least one ambient effect, built from the toolbox, on anchors.
- [ ] All of a theme's effects together cost at most 1 ms a frame at 1920×1080 (measured with the P1
      benchmark), and a still frame costs the same with effects on.
- [ ] With reduced motion or the toggle off, nothing moves.
- [ ] Deterministic frame check: the same seed and time render identical pixels twice; another seed gives
      other phases.
- [ ] With effects on, the readability checks (PBI-013) still pass and no effect overlaps a label.

## Tasks
_Added at refinement._

## Technical notes
- Model to copy: the spike's snowfall (`src/routes/(dev)/lookdev/snowfx.ts`): animated on the GPU with one
  uniform a frame, hidden behind walls by the house's depth. Round 5's effects are being built the same
  way; their findings go into [SPIKE-002](../P1-look-development/SPIKE-002-tilt-shift-vibe-check.md).
- In P6 because it needs the final frame loop, quality settings and benchmark (PBI-045). Size L: toolbox,
  anchors, one effect per theme and the tests; split per theme if it grows. `opus-medium`: the hard part
  (top layer and depth) is already solved in the spike.

## Test plan
_Added at refinement._

## Log
- 2026-12-22 — Created as draft (SPIKE-002 round 5: the owner approved ambient animations per theme; see
  [aesthetic layers](../../../lookdev/aesthetic-layers.md)).

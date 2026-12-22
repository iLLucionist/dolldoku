---
id: P6
name: Apply the look
status: planned        # planned | active | done
milestone: "Every seed looks like the golden room"
started:
finished:
---

# P6 — Apply the look to every case

## Goal
The look decided in P1 holds across every seed and theme, with quality settings for phones and screenshot tests that catch regressions.

## Milestone ("done when")
- [ ] Screenshots of three different seeds look like the same game, and like the golden room.
- [ ] A quality setting keeps phones smooth.
- [ ] Playwright screenshot tests for fixed seeds × themes run in CI.

## Entry criteria
- P5 done: real models in-game for two themes.

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|
| [PBI-044](PBI-044-lighting-for-every-case.md) | Light every case like the golden room | draft | must | M |
| [PBI-045](PBI-045-post-processing-for-every-case.md) | Add post-processing and quality settings to every case | draft | must | L |
| [PBI-046](PBI-046-tilt-shift-keyed-to-zoom.md) | Key the tilt-shift to camera zoom | draft | should | S |
| [PBI-047](PBI-047-background-table-and-room.md) | Add the table and room background | draft | should | S |
| [PBI-048](PBI-048-screenshot-regression-tests.md) | Add screenshot regression tests | draft | must | M |
| [PBI-057](PBI-057-room-focus-lighting.md) | Light the room in focus | draft | should | M |
| [PBI-063](PBI-063-ambient-animations-per-theme.md) | Animate each theme with cheap ambient effects | draft | should | L |

## Out of scope
- New art: P6 applies the P1 look, it doesn't redesign it. A changed `STYLE` needs an ADR.
- Story features (P7).

## Risks
- Mobile performance (AO + tilt-shift + outlines) → quality toggle; measure on a real phone.
- Room-focus lighting costs another light → one shared light, no shadows on low quality (PBI-057).
- Screenshot tests flaky across GPUs → fixed viewport, deterministic seeds, tolerance thresholds, one CI browser.

## Demo
_Filled in at the end of the phase._

## Retro
- Went well:
- Went badly:
- Change for next phase:

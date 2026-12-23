---
id: PBI-036
title: Generate palettes and finish the themes
phase: P5
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: L                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-014, PBI-029]
plan_ref: "Phase 5 → 5.2 Palette; 5.6 Themes"
created: 2026-12-21
updated: 2026-12-22
---

# PBI-036 — Generate palettes and finish the themes

## Why
As a player, I want every case colored in a harmonious, readable palette, and a second setting to play in, so that cases feel varied but always look like the same game.

## Scope
**In:** palette generation in OKLCH with `culori` (hue from the theme, L and C from the locked role ranges, suspect hues spread by the golden angle); the manor theme's visual fields (hues, decor, lighting); a ski lodge theme.

**Out:** lighting tuning per theme (P6).

**Every surface a theme touches:** [theme checklist](../../../lookdev/theme-checklist.md) (2026-12-23).

**To think through at refinement (owner, 2026-12-22):** a theme is also how the "map" and the HUD look, not only the house: the tooltip (popover), the engraved brass nameplates, the suspects' bookcase, the board's rim labels and the fonts. SPIKE-002 round 3 has a first take for the Victorian manor (a perspective mahogany bookcase, brass plates, a dark gold-framed tooltip, Cinzel and Cormorant Garamond); see its Findings.

## Acceptance criteria
- [ ] Generated colors always fall within their role's locked L and C ranges.
- [ ] Suspects in a case have well-separated hues, and each also has a unique hat and pattern.
- [ ] The ski lodge theme has its own rooms, names, objects and recipes, and themes never override `STYLE`.

## Tasks
_Added at refinement._

## Technical notes
- Uses `fork('assets')`, never the puzzle streams ([ADR 0003](../../../decisions/0003-seeded-determinism.md)).

### Room variety (from SPIKE-002 round 5)
Finishing a theme now covers more than hues and decor ([aesthetic layers](../../../lookdev/aesthetic-layers.md)):
- **Room styles** per room type, so the ski lodge's rooms aren't the same in every case
  ([PBI-061](PBI-061-room-styles-within-a-room-type.md)); the palette picks hues per style, inside the role
  ranges.
- **Ambient effects** in the theme kit ([PBI-063](../P6-apply-the-look/PBI-063-ambient-animations-per-theme.md))
  and a **signature prop** per room type ([PBI-064](PBI-064-signature-props-per-room-type.md)).
- **Ornament readability:** round 5 found the lodge's rim letters unreadable against the snow. The HUD
  dressing here may colour the rim, plates and shelf, but letters and numbers must pass a contrast check in
  every theme, by day and by night (with PBI-013's readability checks).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.
- 2026-12-22 — Owner: the theme also covers the map and HUD dressing (tooltip, plates, shelf, labels, fonts); noted in Scope for refinement.
- 2026-12-22 — PBI-059 proposes three layers (game aesthetic, theme kit, kind spec); the theme kit here is its middle layer. Q-32 asks which themes prove it.
- 2026-12-22 — SPIKE-002 round 5: added the "Room variety" note (room styles, ambient effects, signature props, ornament readability; PBI-061, PBI-063, PBI-064). Scope and status unchanged.

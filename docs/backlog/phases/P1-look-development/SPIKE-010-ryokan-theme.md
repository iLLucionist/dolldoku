---
id: SPIKE-010
title: Does a Japanese ryokan in autumn work as a theme?
phase: P1
status: in-progress    # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 4h            # hard stop; report what you found when it runs out
depends_on: [SPIKE-002, SPIKE-007]
plan_ref: "Phase 5 → 5.6 Themes"
created: 2026-12-23
updated: 2026-12-23
---

# SPIKE-010 — Does a Japanese ryokan in autumn work as a theme?

## Question
A setting far from the Victorian ones: a traditional inn in autumn. Does the global look (lacquered
figures, photographed-miniature light, tilt-shift) hold, on every surface of the
[theme checklist](../../../lookdev/theme-checklist.md)? Done respectfully, no caricature.

## The idea
- **Rooms:** a tatami guest room with a tokonoma alcove (scroll, ikebana), a dining room with low
  tables and zabuton, an onsen bath (stone tub, steam), the engawa veranda with a view of the garden;
  shoji and fusuma for walls, tatami cells on the floor.
- **World:** a moss garden round the inn: red maples, a koi pond, raked gravel, stone lanterns,
  a small bridge, fallen leaves.
- **Light:** day soft low autumn sun; night shoji glowing from inside, andon lanterns, stone
  lanterns lit in the garden.
- **Dolls:** different characters: the okami (proprietress), a guest in a yukata, the inn's cook,
  a travelling poet, a gardener, a tea master. Kokeshi-like turned looks suit the figure kit.
- **Animations (4–5, on):** maple leaves drifting down, onsen steam, koi circling, a shishi-odoshi
  tipping and knocking, a wind chime or lantern swaying, a kettle steaming.
- **Shelf:** a tansu step chest (or the tokonoma itself).
- **Rim, plates, HUD:** dark lacquer with gold; A–E and 1–5 stay Latin, in a brush-like face.
- **Reward:** a red hanko stamp, a burst of maple leaves, a koto pluck or temple bell.

## Approach
Built in the lookdev on the theme seam, own `theme-ryokan*.ts` files, registration lines only in
shared files ([checklist](../../../lookdev/theme-checklist.md)). `?theme=ryokan`.

## Findings
_To fill in._

## Decision and follow-up PBIs
_After the owner's review._

## Links
- [Theme checklist](../../../lookdev/theme-checklist.md), [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md)

## Log
- 2026-12-23: created; built by a sub-agent on its own branch.

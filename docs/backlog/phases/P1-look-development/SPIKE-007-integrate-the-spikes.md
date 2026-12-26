---
id: SPIKE-007
title: Do the look-development spikes work together in one scene?
phase: P1
status: in-progress    # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: open          # tuning rounds are added as the owner plays
depends_on: [SPIKE-002, SPIKE-003, SPIKE-004, SPIKE-005, SPIKE-006]
plan_ref: "Phase 7 → Story layer (stretch)"
created: 2026-12-23
updated: 2026-12-25
---

# SPIKE-007 — Do the look-development spikes work together in one scene?

## Question
SPIKE-002 to SPIKE-006 were each built in their own worktree with their own dev server, so no single
server showed everything: the tilt-shift house and shelf, the first-person walk, searching with the
journal, the hand holding a doll, and the clue-found reward. Do they work together, and how should
they be tuned as one experience rather than one spike at a time?

## Approach
- Branch `spike/007-integration`, cut from `spike/002-tilt-shift-vibe-check`, with the spike branches
  merged in order: SPIKE-004 (which already held SPIKE-003's code and SPIKE-005's first round),
  SPIKE-005 round 2, SPIKE-006, SPIKE-003's round 2 docs.
- Only `docs/backlog/TRACKER.md` conflicted (both sides added rows); the code merged without overlap.
- One dev server, from the main checkout, for all tuning from here on.
- Like every spike, the code is throwaway: only findings (spike docs, PBIs) go to `main`; the real
  code is rebuilt in the PBIs in `src/lib/<system>/`.

## Findings
_To fill in as the owner plays the merged scene._ Things to watch, because the spikes never met:

- Input: walk mode, search, the held doll and the reward all use the mouse and pointer lock.
- HUD: the walk prompts, the search HUD, the journal dock and the reward indicator share the screen.
- Themes: SPIKE-006 gives every theme with a reward the search; SPIKE-005's hand was tuned in
  Victorian and space.

## Round 1: a first-person HUD to play with
The owner's notes after the merge: you want to see your progress in first person without the book,
you need a feel for the whole board when you put a doll down, and you need a quick way to get a doll
that is still on the shelf (a game now starts with every doll there, and walk mode hid the shelf, so
in first person no doll could be reached at all).

- **Clue counter:** SPIKE-006's indicator stays at the top in first person, see-through (38 %).
  A find lights it fully for the moment and about 2.6 s after, then it fades back over 1.2 s.
  "Got something right" means a clue found for now: the lookdev doesn't check a placement against
  the solution yet. When it does, a correct placement could light it the same way.
- **No book in first person:** after a find the journal page (SPIKE-004's docked page) slides in at
  the left for about 4.5 s, read-only, the new entry writing itself on, then fades. J pins it (J
  again folds it); the book itself is for the orbit view.
- **Minimap** (`WalkMap.svelte`): while a doll is held (or always, with M), a top view of the 5 × 5
  board at the upper right, north up: the rooms with their names, the furniture footprints, the
  dolls already standing (colour and initial), you as an arrow with a view cone, the aimed cell
  outlined in the held doll's colour, with its row and column lightly banded and its letter and
  number lit on the rim, and "Lady Wren → B2" under it.
- **Quick picker:** the shelf slimmed to a row above the help line: a portrait of every doll
  (rendered once per page by `walk-portraits.ts`), its key, and where it is: on the shelf (bright),
  in hand (raised, outlined in its colour) or on a cell (dimmed, with the cell's name). 1–6 or the
  mouse wheel take a doll off the shelf: it rises into the hand from below as the hand closes on it
  (Q's stow in reverse); one already held goes back to the shelf first. Dolls on the board are
  still picked up by pointing at them.

![Holding a doll: the minimap shows B2](../../../lookdev/spike-007/01-aim-b2.jpg)
![A find: the counter lights up, the journal page peeks in](../../../lookdev/spike-007/02-find-peek.jpg)
![At rest: the see-through counter, the quick picker](../../../lookdev/spike-007/03-at-rest.jpg)

- **Room title** (`WalkRoom.svelte`, owner's idea): stepping into a room (and staying 0.35 s, so a
  doorway doesn't flicker it) shows its name as a title card high in the view, in the theme's own
  lettering, entering the theme's way; after 2.4 s it settles into a quiet label at the lower left.
  The theme sets it in `roomTitle` (font, ink, shadow, spacing, capitals, entrance, ornament):
  Victorian unfurls engraved gilt capitals with ❦, the lodge rises in Cormorant with ✻, the garden
  fades in frosty capitals, the aether station and the mainframe flicker on, the steampunk office
  stamps. `?entrance=fade|rise|stamp|unfurl|flicker` tries the others. Row 19 of the
  [theme checklist](../../../lookdev/theme-checklist.md).

![The room title in the lodge's nursery](../../../lookdev/spike-007/04-room-title-nursery.jpg)

- **Bug (owner's screenshot): the lodge's stockings showed through a wall in first person.** The
  lodge's swinging stockings and rocking horse are lifted copies drawn in the top layer; its own
  `lifted` helper cloned their materials without the house-depth test that `mover()` applies, so
  nothing hid them. Fixed for every theme at once: the ambient system now gives every `mover`
  effect's materials the test when it is added (`ambient.ts`), so a theme's own mover can't forget it.

## Decision and follow-up PBIs
_After tuning._

## Links
- [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md), [SPIKE-003](SPIKE-003-first-person-walk-and-inspect.md),
  [SPIKE-004](SPIKE-004-search-and-journal.md), [SPIKE-005](SPIKE-005-hold-a-doll-in-first-person.md),
  [SPIKE-006](SPIKE-006-clue-found-reward.md)
- [Git workflow](../../../conventions/git-workflow.md): spike code is throwaway

## Log
- 2026-12-23: merged SPIKE-003 to SPIKE-006 into `spike/007-integration`. Svelte-check (0 errors) and
  the tests (21) pass; Prettier and ESLint are clean on the branch's own files (the spike worktrees
  under `.claude/worktrees/` trip `yarn lint`).
- 2026-12-23: round 1, the first-person HUD: the see-through clue counter, the peeking journal page
  instead of the book, the minimap while holding, the quick picker with portraits. Checked in the
  browser (take, aim, put, a find); svelte-check, eslint on lookdev and the tests pass.
- 2026-12-23: merged the haunted house (SPIKE-008), the courthouse (SPIKE-009) and the ryokan
  (SPIKE-010) into this branch (conflicts only where each theme registered itself: the theme list,
  skins, names, ceilings, reward kinds; resolved keeping every theme); the room title's corner label
  moved above the help line. Then the museum (SPIKE-011): its indicator kind `tags` clashed with the
  courthouse's (same name, different CSS) and is now `catalogue`. All ten themes on one server.
- 2026-12-23: the theme checklist and four theme spikes (SPIKE-008 to 011), started as sub-agents;
  the first-person room title with a lettering and entrance per theme; the lodge's stockings no
  longer show through walls (every mover is depth-tested against the house).
- 2026-12-24: merged the clue spike (SPIKE-012, `?clues=variety` and `?clues=gallery`) and main (the
  README) into this branch, both clean. The reward's per-suspect indicator now takes the varied
  case's names first (it showed the manor's in the haunted house). Svelte-check, the tests (21) and
  `yarn lint` pass (lint is whole again now `.claude/worktrees/` is ignored); checked in the browser.
- 2026-12-25: first session on the new machine (macOS). `/lookdev` showed "500 Internal Error" in
  Safari, which has no `requestIdleCallback`; the three uses now go through `when-idle.ts`, with a
  short delay as fallback. Four pages load in Safari; svelte-check, tests (21) and lint pass.
- 2026-12-25: a shrunken ghost of the house showed in the shadows on hi-DPI screens after leaving
  first person. Rebuilt passes got the canvas's size while the house picture is smaller (pixel
  budget), so the AO read the depth at the wrong scale; `buildPasses` now sizes them to the house
  picture. Reproduced and checked in the browser pane, also after resizing the window.

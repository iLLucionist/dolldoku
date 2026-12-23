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
updated: 2026-12-23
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

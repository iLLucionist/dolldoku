---
id: PBI-049
title: Show a case intro card
phase: P7
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: could        # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-035]
plan_ref: "Phase 7 → Case intro"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-049 — Show a case intro card

## Why
As a player, I want a telegram or newspaper card introducing the setting, the guests and the victim, so that each case starts with a bit of atmosphere.

## Scope
**In:** `CaseIntro.svelte`, templated from theme and case.

**Out:** clue discovery (PBI-050).

## Acceptance criteria
- [ ] Every case opens with an intro card naming the setting and the guest list.
- [ ] The text is deterministic per seed and passes the safety check (PBI-053).

## Tasks
_Added at refinement._

## Technical notes
- Whether the victim has a name and identity: [Q-17](../../open-questions.md#q-17).

## Test plan
_Added at refinement._

## Log
- 2026-12-21 — Created as draft.

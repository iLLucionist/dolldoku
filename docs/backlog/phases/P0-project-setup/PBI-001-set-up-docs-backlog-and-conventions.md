---
id: PBI-001
title: Set up docs, backlog and conventions
phase: P0
status: done           # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: []
plan_ref: "Build order; all phases"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-001 — Set up docs, backlog and conventions

## Why
As a developer (human or agent), I want the plan turned into phases, PBIs and tasks, with conventions and a tracker, so that anyone can answer "what's next, what's blocked, what's done" by reading a few files.

Documentation only: no scaffolding, packages or application code.

## Scope
**In:**
- Rename `docs/dollhouse-detective-poc.md` to `docs/plan.md`, content unchanged.
- `CLAUDE.md`, `docs/README.md`, glossary, conventions, ADRs 0001–0003 (and 0004 plus `docs/rules.md`, added on request).
- Backlog README, templates, phases P0–P7 with PBIs (P0–P2 `ready`, P3–P7 `draft`), tracker, open questions.

**Out:**
- `sv create`, package installs, any application code (PBI-002 onwards).
- The tracker script (PBI-006).

## Acceptance criteria
- [x] `docs/plan.md` exists with the original content; the old file name is gone.
- [x] The target structure from the setup prompt exists, including all six templates.
- [x] Every phase P0–P7 has a `phase.md` and 3–8 PBIs; P0–P2 PBIs are `ready`, P3–P7 are `draft`.
- [x] Every PBI in the tracker has a file, and every PBI file is in the tracker.
- [x] All front matter is valid YAML and every relative link between docs resolves.
- [x] `CLAUDE.md` is under ~60 lines.
- [x] The setup prompt is moved to `docs/backlog/archive/`.

## Tasks
- [x] PBI-001.T1 — Read the plan and the setup prompt
- [x] PBI-001.T2 — Create folder structure and templates
- [x] PBI-001.T3 — Write conventions, glossary, ADRs and `CLAUDE.md`
- [x] PBI-001.T4 — Write phases and PBIs
- [x] PBI-001.T5 — Write tracker and open questions
- [x] PBI-001.T6 — Tests: check links, tracker ↔ files, YAML front matter
- [x] PBI-001.T7 — Update docs and tracker; archive the setup prompt

## Technical notes
- `docs/` was untracked when this ran, so the rename used a plain move, not `git mv`.
- The setup prompt now lives at [archive/00-backlog-setup-prompt.md](../../archive/00-backlog-setup-prompt.md).
- `phase.md` front matter got one extra field, `milestone`, so the tracker script can fill the Phases table.
- Room names (a unique display name per room, shown on the board) were added on request during this PBI; see [Q-09](../../open-questions.md#q-09).
- During this PBI the owner supplied the rules sheet they were given. It became [docs/rules.md](../../../rules.md) and [ADR 0004](../../../decisions/0004-rules-sheet-supersedes-plan-rules.md), and P1–P5 were planned against it: objects block, furniture is decoration, the victim has no clues, there's a notes grid.

## Test plan
- Script check (throwaway, not committed): every relative Markdown link resolves; every `PBI-*`/`SPIKE-*` file appears in `TRACKER.md` and vice versa; front matter parses as YAML key/value pairs.
- Manual read-through of `CLAUDE.md` and the tracker's "Now" section.

## Log
- 2026-12-21 — Created and completed in one session, then reviewed by the owner.
- 2026-12-21 — Owner review: added functional style, project organization and docstring rules to code-style.md and CLAUDE.md; committed on branch `pbi/001-set-up-docs-backlog-and-conventions`. "Merged" in the Definition of Done is still open until the branch is merged into `main`.
- 2026-12-21 — Merged into `main`. Owner follow-up: self-contained systems with explicit seams ([architecture.md](../../../architecture.md), [ADR 0005](../../../decisions/0005-self-contained-systems.md)); PBI-002, 003, 006, 008, 014, 015, 016, 035 and 042 updated to match.
- 2026-12-21 — Owner follow-ups: visual asset testing convention (PBI-054 to PBI-056); [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md) (furniture marks free cells, named props anchor clues, rules as predicates) with P1–P5 PBIs updated; room-focus lighting (P1 experiment in PBI-013, PBI-057 in P6).

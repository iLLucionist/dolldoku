---
id: PBI-006
title: Rebuild the tracker from front matter
phase: P0
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-003]
plan_ref: "Backlog conventions (docs/backlog/README.md → Source of truth)"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-006 — Rebuild the tracker from front matter

## Why
As a developer, I want `yarn tracker` to rebuild `TRACKER.md` from the phase and PBI front matter, so that the tracker never drifts from the source of truth and nobody edits tables by hand.

## Scope
**In:**
- `tools/tracker/` (a self-contained tool, [ADR 0005](../../../decisions/0005-self-contained-systems.md)): `index.ts` reads `docs/backlog/phases/*/phase.md` and every `PBI-*.md`, `BUG-*.md`, `SPIKE-*.md`, and writes `docs/backlog/TRACKER.md` in the [tracker template](../../templates/tracker.md)'s layout.
- Validation: front matter parses; `id` matches the file name; status, priority, size, model and severity are allowed values; every `depends_on` ID exists; PBI IDs are unique.
- A `--check` mode that exits non-zero if `TRACKER.md` is out of date, added to CI.
- `yarn tracker` script.

**Out:**
- Editing PBI files (the script only reads them).
- Updating the PBI tables inside each `phase.md` (could be a later improvement; note it if it hurts).

## Acceptance criteria
- [ ] Given the current backlog, when I run `yarn tracker`, then `TRACKER.md` contains the same phases, PBIs, bugs and spikes as the files, with the template's sections and columns.
- [ ] "Now" shows the active phase, PBIs `in-progress`, the `ready` PBIs as "Next up" (ordered by phase, then priority, then ID, skipping those whose dependencies aren't done or listed earlier), and `blocked` items.
- [ ] The Phases table shows done/total PBI counts and each phase's `milestone` field; the Backlog and spike tables show each item's `model`.
- [ ] "Last updated" is the newest `updated` date in the backlog, so the output is deterministic.
- [ ] Given a PBI whose `id` doesn't match its file name, or with an unknown status, or a `depends_on` pointing nowhere, the script exits non-zero and names the file.
- [ ] Given a hand edit to `TRACKER.md`, `yarn tracker --check` fails; CI runs this check.
- [ ] Running the script twice produces no diff.

## Tasks
- [ ] PBI-006.T1 — Choose how to run TS scripts (Node type stripping or `tsx`, see [Q-02](../../open-questions.md#q-02)); add `yaml` as a dev dependency
- [ ] PBI-006.T2 — Read and validate front matter for phases, PBIs, bugs, spikes
- [ ] PBI-006.T3 — Render the tracker sections in the template's layout
- [ ] PBI-006.T4 — `--check` mode; add it to the CI workflow
- [ ] PBI-006.T5 — Tests: Vitest on a small fixture backlog (valid, bad id, bad status, missing dependency), plus a round-trip on the real backlog
- [ ] PBI-006.T6 — Update docs and tracker (backlog README, `CLAUDE.md` key commands, CLAUDE.md "by hand until then" line)

## Technical notes
- Keep the rendering logic in a pure, exported function (input: parsed items; output: Markdown string) so it's easy to test.
- The hand-written `TRACKER.md` from PBI-001 is the reference output; differences should be deliberate.
- Sort everything explicitly; never rely on file-system order (same rule as [ADR 0003](../../../decisions/0003-seeded-determinism.md)).
- Links: render IDs as relative links to their files, as the hand-written tracker does.
- From PBI-002: Node 26 strips TypeScript types without a flag, so `node tools/tracker/index.ts` should work without `tsx` (no enums or parameter properties; type-only imports with `import type`). Package scripts run with Yarn 4. Front matter values carry trailing comments (`status: review         # draft | …`), so the YAML parser must drop comments (the `yaml` package does).

## Test plan
- Unit tests on fixture backlogs, including each validation error.
- Run on the real backlog; diff against the hand-written tracker and explain or fix each difference.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Refined from PBI-002.

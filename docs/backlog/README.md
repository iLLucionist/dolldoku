# How the backlog works

The backlog turns [the plan](../plan.md) into work: **phases → PBIs (product backlog items) → tasks**.
To see what's next, what's blocked and what's done, read [TRACKER.md](TRACKER.md).

## Layout

```
backlog/
  TRACKER.md            the single overview (mirrors front matter)
  open-questions.md     things the plan leaves unclear, with the PBIs they affect
  templates/            copy these when you create something new
  phases/<P#-slug>/     phase.md + every PBI, bug and spike of that phase
  archive/              finished setup prompts and other retired docs
```

## IDs

- **Phases:** `P0`–`P7`, matching the plan's phases.
- **PBIs:** `PBI-001`, `PBI-002`…, numbered across the whole project and **never reused** (a dropped PBI keeps its number). File name: `PBI-001-short-kebab-slug.md`.
- **Tasks** live inside their PBI as a checklist: `PBI-001.T1`, `PBI-001.T2`…
- **Bugs** `BUG-001` and **spikes** `SPIKE-001` have their own number sequences and go in the folder of the phase they belong to.
- **ADRs:** `docs/decisions/0001-kebab-title.md`.

## Statuses

**Phase:** `planned` → `active` → `done`. Only one phase is `active` at a time (P0 for now).

**PBI, bug, spike:** `draft` → `ready` → `in-progress` → `review` → `done`, plus `blocked` and `dropped`.

- `draft` — the idea and rough acceptance criteria exist; no tasks yet.
- `ready` — meets the [Definition of Ready](../conventions/definition-of-ready.md).
- `in-progress` — someone is working on it. Keep this to one PBI at a time.
- `review` — work finished, waiting for review and merge.
- `done` — meets the [Definition of Done](../conventions/definition-of-done.md).
- `blocked` — can't continue; the Log says why and on what.
- `dropped` — won't be done; the Log says why. Keep the file.

## Size

`S` (up to half a day), `M` (up to 1 day), `L` (up to 2 days). Split anything bigger. No story points.

## Priority

`must` / `should` / `could`, within a phase. A phase's milestone needs all its `must` items.

## Model

The `model` field suggests which Claude model and effort level to run a PBI with. The owner's policy: **as much as possible on Opus at medium effort, Opus at high for the hard parts, Fable only when really needed.**

| Value | Use for |
|-------|---------|
| `opus-medium` | The default. Work the PBI spells out: scaffolding, tooling, components, wiring, data, most generators. |
| `opus-high` | Subtle logic where a wrong answer can look right, or tricky integrations: clue semantics, the solver, post-processing, the silhouette check. |
| `fable` | Only after `opus-high` has failed on the same problem twice. Never a starting value. |

How to use it:

- Start the session with the PBI's `model`. A coding agent can't switch its own model, so it tells the owner when it thinks a PBI needs a stronger one, and why.
- **Escalate** one step (medium → high → fable) when a PBI keeps failing in ways that look like reasoning mistakes, not missing information. Note it in the Log.
- **De-escalate** during refinement if a PBI turns out simpler than expected.
- Refinement (see below) also reviews the `model` field of the PBIs it touches.

## Source of truth

Each PBI's **YAML front matter** is the source of truth. [TRACKER.md](TRACKER.md) mirrors it and **must be updated in the same commit** as any status change. Until the tracker script exists (PBI-006), update it by hand; after that, run `yarn tracker`.

## Refinement

How much detail a phase has depends on how soon it starts:

- The active phase and the next one or two: PBIs are `ready`, with acceptance criteria, tasks, technical notes and a test plan.
- Later phases: PBIs are `draft`, with a title, why, 2–4 rough acceptance criteria and a size guess. They're refined into `ready` when the phase before them is nearly done.

**Refine after every PBI.** A `ready` PBI is a plan made before the code existed. Finishing a PBI teaches things (real file names, APIs that turned out different, what was harder or easier, new risks), so before starting the next one:

1. Re-read the PBIs that depend on the one just finished, and the next one or two in the tracker's "Next up".
2. Update them with what you now know: acceptance criteria, tasks, technical notes, test plan, size, `model`, `depends_on`. Split anything that grew past L.
3. Add a Log line to each one you changed: `YYYY-MM-DD — Refined after PBI-xxx: <what changed>`, and bump its `updated` date (and the tracker).
4. If what you learned changes a later phase, note it in that phase's PBIs or in [open-questions.md](open-questions.md), not just in your head.

Keep refinement to what the finished work actually showed: it adjusts the plan, it doesn't add features.

Don't invent features beyond the plan. If something is unclear, add it to [open-questions.md](open-questions.md) with the PBI it affects. New work becomes a new `draft` PBI, never silent scope creep.

## Creating things

1. Copy the matching file from [templates/](templates/).
2. Take the next free number (look at the tracker).
3. Fill in the front matter and sections; set `created` and `updated` to today.
4. Add a row to the phase's PBI table and to [TRACKER.md](TRACKER.md).

## Phases

| Phase | Folder |
|-------|--------|
| P0 — Project setup | [phases/P0-project-setup](phases/P0-project-setup/phase.md) |
| P1 — Look development | [phases/P1-look-development](phases/P1-look-development/phase.md) |
| P2 — Case model and rules | [phases/P2-case-model-and-rules](phases/P2-case-model-and-rules/phase.md) |
| P3 — World and HUD | [phases/P3-world-and-hud](phases/P3-world-and-hud/phase.md) |
| P4 — Level generation | [phases/P4-level-generation](phases/P4-level-generation/phase.md) |
| P5 — Asset generators | [phases/P5-asset-generators](phases/P5-asset-generators/phase.md) |
| P6 — Apply the look | [phases/P6-apply-the-look](phases/P6-apply-the-look/phase.md) |
| P7 — Story layer | [phases/P7-story-layer](phases/P7-story-layer/phase.md) |

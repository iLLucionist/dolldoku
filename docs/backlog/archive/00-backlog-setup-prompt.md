# Prompt: set up docs, backlog and conventions (run before Phase 0)

Paste everything below the line into Claude Code (or another coding agent), in the project folder where the plan already sits at `docs/dollhouse-detective-poc.md`.

---

You're setting up the planning and working docs for **Dollhouse Doku** (working title): a procedurally generated, tilt-shift, isometric murder-mystery logic puzzle built with SvelteKit 3, Svelte 5, Threlte and Three.js.

The full technical plan is in `docs/dollhouse-detective-poc.md`. Read all of it before you start. Rename it to `docs/plan.md` (with `git mv` if this is a git repo) and leave its content unchanged.

**This task is documentation only.** Do not run `sv create`, install packages or write application code. That's Phase 0's job, and it comes after this.

## Goal

Turn the plan into a working backlog: phases → PBIs (product backlog items) → tasks. Add a tracker, templates, a code style guide and workflow conventions. After this, anyone (me or an agent) should be able to answer "what's next, what's blocked, what's done" by reading a few files.

## Target structure

```
CLAUDE.md                         entry point for coding agents (short)
docs/
  README.md                       map of the docs folder
  plan.md                         the POC plan (renamed from docs/dollhouse-detective-poc.md, content unchanged)
  glossary.md                     domain terms
  conventions/
    code-style.md
    git-workflow.md
    definition-of-ready.md
    definition-of-done.md
  decisions/
    README.md                     ADR index
    0001-tech-stack.md
    0002-build-order.md
    0003-seeded-determinism.md
  backlog/
    README.md                     how the backlog works
    TRACKER.md                    the single overview
    open-questions.md
    templates/
      phase.md
      pbi.md
      bug.md
      spike.md
      adr.md
      tracker.md
    phases/
      P0-project-setup/
        phase.md
        PBI-001-<slug>.md
        ...
      P1-look-development/
      P2-case-model-and-rules/
      P3-world-and-hud/
      P4-level-generation/
      P5-asset-generators/
      P6-apply-the-look/
      P7-story-layer/
```

## Backlog conventions (write these into `docs/backlog/README.md`)

**IDs**

- Phases: `P0`–`P7`, matching the plan's phases.
- PBIs: `PBI-001`, `PBI-002`…, numbered across the whole project and never reused. File name: `PBI-001-short-kebab-slug.md`.
- Tasks live inside their PBI as a checklist: `PBI-001.T1`, `PBI-001.T2`…
- Bugs `BUG-001` and spikes `SPIKE-001` go in the folder of the phase they belong to.
- ADRs: `0001-kebab-title.md`.

**Statuses**

- Phase: `planned` → `active` → `done`. Only one phase is `active` at a time (P0 for now).
- PBI: `draft` → `ready` → `in-progress` → `review` → `done`, plus `blocked` and `dropped`.
  - `ready` = meets the Definition of Ready.
  - `done` = meets the Definition of Done.

**Size:** `S` (up to half a day), `M` (up to 1 day), `L` (up to 2 days). Split anything bigger. No story points.

**Priority:** `must` / `should` / `could`, within a phase.

**Source of truth:** each PBI's YAML front matter. `TRACKER.md` mirrors it and must be updated in the same commit as any status change. P0 gets a PBI for a small script that rebuilds the tracker from front matter.

## Templates

Create these. You may improve wording, but keep every field and section.

### `templates/phase.md`

```markdown
---
id: P0
name: Project setup
status: planned        # planned | active | done
started:               # YYYY-MM-DD
finished:
---

# P0 — Project setup

## Goal
One or two sentences: what is true after this phase that isn't true now.

## Milestone ("done when")
- [ ] Taken from plan.md, written as checkable items.

## Entry criteria
- Previous phase done, or what must exist first.

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|

## Out of scope
What this phase deliberately doesn't do, and which phase does it.

## Risks
- Risk → mitigation.

## Demo
Screenshots, a short clip or a link showing the milestone. Filled in at the end.

## Retro
- Went well:
- Went badly:
- Change for next phase:
```

### `templates/pbi.md`

```markdown
---
id: PBI-000
title: Short imperative title
phase: P0
status: draft          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
depends_on: []         # e.g. [PBI-003]
plan_ref: ""           # section of docs/plan.md, e.g. "Phase 4 → 4.5 Clues"
created: YYYY-MM-DD
updated: YYYY-MM-DD
---

# PBI-000 — Short imperative title

## Why
As a <player | developer>, I want <capability>, so that <benefit>.
One or two sentences of context.

## Scope
**In:**
-

**Out:**
-

## Acceptance criteria
- [ ] Observable, testable statements. Use "Given / When / Then" for behavior.

## Tasks
- [ ] PBI-000.T1 — …
- [ ] PBI-000.T2 — …
- [ ] PBI-000.T3 — Tests
- [ ] PBI-000.T4 — Update docs and tracker

## Technical notes
Files and modules touched, APIs, links to plan.md sections and ADRs.

## Test plan
Unit tests, visual checks (screenshot, silhouette mode), manual steps.

## Log
- YYYY-MM-DD — Created.
```

Tasks take 30 minutes to 2 hours each. The last two tasks are always tests, then docs and tracker.

### `templates/bug.md`

Front matter: `id`, `title`, `phase`, `status`, `severity` (blocker | major | minor), `found_in` (PBI or commit), `created`, `updated`.
Sections: Steps to reproduce · Expected · Actual · Seed, theme and browser · Cause (once known) · Fix tasks · Regression test.

### `templates/spike.md`

For time-boxed research, e.g. "Does Threlte work with SvelteKit 3 and Vite 8?". Same front matter as a PBI, plus `timebox` (e.g. `2h`).
Sections: Question · Approach · Findings · Decision and follow-up PBIs · Links.

### `templates/adr.md`

Standard ADR. Front matter: `id`, `title`, `status` (proposed | accepted | superseded by 000X), `date`.
Sections: Context · Decision · Consequences · Alternatives considered.

### `templates/tracker.md`

```markdown
# Tracker
_Last updated: YYYY-MM-DD_

## Now
- Active phase: P0 — Project setup
- In progress: PBI-00X — …
- Next up (ready, in order): PBI-00Y, PBI-00Z
- Blocked: none

## Phases
| Phase | Name | Status | PBIs done | Milestone |
|-------|------|--------|-----------|-----------|
| P0 | Project setup | active | 0 / 5 | App runs, empty 3D canvas |

## Backlog
| ID | Title | Phase | Status | Priority | Size | Depends on | Updated |
|----|-------|-------|--------|----------|------|------------|---------|

## Bugs and spikes
| ID | Title | Phase | Status | Severity / timebox |
|----|-------|-------|--------|--------------------|

## Open questions
See [open-questions.md](open-questions.md).
```

## Filling the backlog

1. Create one `phase.md` per phase, P0–P7, from the plan: goal, milestone (the plan's "done when" as checkable items), entry criteria, risks.
2. Split each phase into **3–8 PBIs**, following the plan's sections. Each PBI delivers something you can see, run or test. Respect the size limits.
3. **The level of detail depends on how soon the phase starts:**
   - P0–P2: complete PBIs with status `ready`: acceptance criteria, tasks, technical notes, test plan.
   - P3–P7: status `draft`: title, why, 2–4 rough acceptance criteria, a size guess. No tasks yet. They get refined when the phase before them is nearly done.
4. Set `depends_on` wherever order matters, especially across phases.
5. Besides what the plan lists, P0 must include:
   - `PBI-001 — Set up docs, backlog and conventions` (this task), status `done`.
   - A spike: Threlte + SvelteKit 3 + Vite 8 compatibility. The plan flags this as unverified.
   - Tooling: Prettier; ESLint, including a rule that bans `Math.random` outside `case/rng.ts`; Vitest; a CI workflow that runs lint, type-check and tests.
   - A small script, `scripts/tracker.ts`, that rebuilds `TRACKER.md` from PBI front matter, run with `npm run tracker`.
6. Don't invent features beyond the plan. Anything unclear goes in `open-questions.md`, with the PBI it affects.

## Code style (`docs/conventions/code-style.md`)

Write short rules, with a tiny good/bad example where it helps. Cover:

- **TypeScript:** `strict` mode, no `any` (use `unknown` and narrow it), explicit return types on exported functions, `type` for unions, `interface` for object shapes.
- **Svelte 5:** runes only (`$state`, `$derived`, `$effect`, `$props`). No legacy stores, `export let` or `$:`. Shared state lives in classes in `*.svelte.ts` files. Use `$effect` only to sync with the outside world (Three.js, DOM), never for derived values.
- **Imports:** `#lib/...` with file extensions (a SvelteKit 3 requirement). No deep relative paths like `../../..`.
- **Architecture boundaries:**
  - `#lib/case` and `#lib/gen`: pure TypeScript. No Three.js, Svelte or DOM imports. Deterministic and fully unit-tested.
  - `#lib/assets`: may use Three.js, never Svelte.
  - `#lib/scene` and `#lib/hud`: Svelte components, kept thin. Logic lives in the pure modules.
- **Determinism:** all randomness goes through the seeded RNG, with one `fork('label')` per subsystem. Never `Math.random`, `Date.now()` or anything order-dependent in generation code.
- **Art rules in code:** no hard-coded sizes, bevels or colors in render code. Use `STYLE` and palette roles. Themes never override `STYLE`.
- **Three.js hygiene:** dispose of geometries, materials and textures you create. Cache by key. No allocations (new vectors, arrays) inside per-frame tasks. Use `InstancedMesh` for repeated objects.
- **Naming:** components `PascalCase.svelte`; other files `kebab-case.ts`; functions and variables `camelCase`; types `PascalCase`; `SCREAMING_SNAKE_CASE` only for true constants.
- **Tests:** next to the code as `*.test.ts`. Generator tests run many seeds. Clue text uses snapshot tests.
- **Comments:** explain *why*, not *what*. Link the PBI or ADR for non-obvious decisions.
- **Formatting:** Prettier with `printWidth: 100` and single quotes. Don't argue with the formatter.

## Git workflow (`docs/conventions/git-workflow.md`)

- One branch per PBI: `pbi/014-layout-generator`.
- Conventional Commits that include the PBI ID: `feat(gen): region-growing room layout [PBI-014]`. Types: feat, fix, refactor, test, docs, chore, perf, style.
- Checklist for every PR or self-review: acceptance criteria met, tests pass, tracker updated, screenshots for visual changes, no `Math.random`, no new hard-coded art values.

## Definitions

- **Ready** (`definition-of-ready.md`): why and scope are clear; acceptance criteria are testable; tasks are listed; dependencies are done or scheduled; size is L or smaller.
- **Done** (`definition-of-done.md`): every acceptance criterion checked; tests written and passing; lint and type-check clean; docs and tracker updated; visual changes have a screenshot in the PBI log; merged.

## `CLAUDE.md` (under ~60 lines)

The entry point for any coding agent. It says:

1. Read `docs/backlog/TRACKER.md` first, then the PBI you're working on, then the matching section of `docs/plan.md`.
2. Work on one PBI at a time. Set it to `in-progress` when you start, tick tasks as you go, and add a log line each session.
3. Follow `docs/conventions/code-style.md` and `docs/conventions/git-workflow.md`.
4. Never change scope silently. New work becomes a new `draft` PBI or an entry in `open-questions.md`.
5. When finished: check the Definition of Done, set the PBI to `review`, and update the tracker (`npm run tracker` once it exists).
6. Never change `STYLE` values or palette ranges without an ADR.
7. Key commands: a placeholder section, filled in during Phase 0.

## Glossary (`docs/glossary.md`)

At least: case, seed, cell/tile, room, occupiable, object category, archetype/outline, parameters, theme, decor, suspect, victim, murderer, placement, solution, clue, clue kind, clue skin, solver, uniqueness, difficulty, golden room, palette role, `STYLE`.

## ADRs to write now (status `accepted`)

- **0001 Tech stack:** SvelteKit 3, Svelte 5, Threlte, Three.js, postprocessing, Vitest. Why not Godot: the game runs in the browser, is shared by link, works on phones, and Svelte suits the HUD.
- **0002 Build order:** golden room first, to settle the art direction; then a playable game with placeholder boxes; the level generator before the art generators.
- **0003 Seeded determinism:** one seed reproduces the whole case; each subsystem gets its own forked RNG stream, so changing asset code doesn't change which puzzle a seed produces.

## When you're finished

1. Check that every link between docs works, every PBI in the tracker has a file (and every file is in the tracker), and all front matter is valid YAML.
2. Show me the final file tree, the tracker's "Now" section, and the list of open questions.
3. Don't commit. I'll review first.

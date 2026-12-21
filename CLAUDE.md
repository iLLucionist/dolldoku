# CLAUDE.md

**Dollhouse Doku** (working title): a procedurally generated, tilt-shift, isometric murder-mystery
logic puzzle. SvelteKit 3 · Svelte 5 (runes) · Threlte · Three.js · TypeScript · Vitest.

## Start every session here

1. Read [docs/backlog/TRACKER.md](docs/backlog/TRACKER.md) first.
2. Then the PBI you're working on (`docs/backlog/phases/<phase>/PBI-…md`).
3. Then the matching section of [docs/plan.md](docs/plan.md) (the PBI's `plan_ref`).
4. For anything about the puzzle itself, [docs/rules.md](docs/rules.md). It overrides plan.md's rules
   and clue kinds ([ADR 0004](docs/decisions/0004-rules-sheet-supersedes-plan-rules.md); furniture marks
   free cells and rules are predicates, [ADR 0006](docs/decisions/0006-furniture-marks-free-cells.md)).

Docs map: [docs/README.md](docs/README.md). Terms: [glossary](docs/glossary.md). Systems: [architecture](docs/architecture.md).

## How to work

- **One PBI at a time.** Set its `status` to `in-progress` when you start (front matter and tracker),
  tick tasks as you go, and add a Log line every session.
- Follow [code style](docs/conventions/code-style.md) and [git workflow](docs/conventions/git-workflow.md).
- **Never change scope silently.** New work becomes a new `draft` PBI; anything unclear goes in
  [open-questions.md](docs/backlog/open-questions.md) with the PBI it affects.
- **When finished:** run the tests, lint and type-check; review the whole diff for bugs (`/code-review`)
  and fix or record every finding; check the [Definition of Done](docs/conventions/definition-of-done.md);
  set the PBI to `review`; update the tracker (`yarn tracker` once it exists; by hand until then).
- **Then refine** the next PBIs with what you learned ([how](docs/backlog/README.md#refinement)).
- **Never change `STYLE` values or palette role ranges without an ADR** in `docs/decisions/`.
- **Generated assets** are tested with [visual unit tests](docs/conventions/visual-asset-testing.md):
  deterministic checks in code first, then a VLM-as-judge review; a human approves.
- **Model:** each PBI's `model` field says what to run it on (Opus medium by default, Opus high for hard
  parts, Fable only if really needed). If you think a PBI needs more, tell the owner why
  ([Model](docs/backlog/README.md#model)).

## Code style in brief

Full rules in [code-style.md](docs/conventions/code-style.md). The owner's preferences:

- **Functional first:** small, pure functions; compose them; use higher-order functions for variation.
- **Classes only where idiomatic:** reactive state in `*.svelte.ts`, and Three.js objects.
- **Self-contained systems** in `src/lib/<system>/` (shared, case, themes, gen, worker, assets, state,
  scene, hud), each with an `index.ts` seam whose docstring describes it. Cross only at seams; routes wire.
  Dev tools in `src/routes/(dev)/`, Node tools in `tools/` ([architecture](docs/architecture.md)).
- **Docstrings:** a short, clear one at the top of every file and on every exported function.
- **One-liner comments** inside a function only where it isn't clear what happens.

## Hard rules

- No `Math.random`, `Date.now()` or order-dependent code in generation; use the seeded RNG with
  one `fork('label')` per subsystem ([ADR 0003](docs/decisions/0003-seeded-determinism.md)).
- `shared`, `case`, `themes`, `gen` are pure: no Three.js, Svelte or DOM imports.
- No hard-coded sizes, bevels or colors in render code: use `STYLE` and palette roles.
- Across systems import only `#lib/<system>/index.ts` (with extension); inside a system use `./`.
- Front matter is the source of truth; the tracker changes in the same commit as a status change.
- **No AI attribution** in commits or PRs: no `Co-Authored-By: Claude`, no "Generated with Claude Code".

## Key commands

**Yarn 4, never npm** (Node 26 LTS; Yarn via Corepack). _Rest filled in during Phase 0 (PBI-003 to PBI-006)._

| Task | Command |
|------|---------|
| Install | `yarn install` (`--immutable` in CI) |
| Dev server | `yarn dev` (dev-only routes: `/lookdev`, `/lab`) |
| Build / preview | `yarn build` (static SPA in `build/`) / `yarn preview` |
| Tests | `yarn test` |
| Lint | `yarn lint` (Prettier check + ESLint) |
| Type-check | `yarn check` |
| Format | `yarn format` |
| Rebuild tracker | _tbd_ |

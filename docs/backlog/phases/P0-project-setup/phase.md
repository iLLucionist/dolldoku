---
id: P0
name: Project setup
status: active         # planned | active | done
milestone: "App runs, empty 3D canvas"
started: 2026-12-21
finished:
---

# P0 — Project setup

## Goal
A SvelteKit 3 app with Threlte runs locally and in CI, with formatting, linting, type-checking, tests and the backlog tooling in place, so P1 can start building the golden room straight away.

## Milestone ("done when")
- [ ] `npm run dev` shows a Threlte `<Canvas>` with an orthographic camera looking at a single cube.
- [ ] Threlte's compatibility with SvelteKit 3 / Vite 8 is confirmed, or versions are pinned to what works and noted in `plan.md`.
- [ ] `adapter-static` with `fallback: 'index.html'` builds; SSR is off in `src/routes/+layout.ts`.
- [ ] Prettier, ESLint (with the `Math.random` ban) and Vitest run, and CI runs lint, type-check and tests on every push.
- [ ] `npm run tracker` rebuilds `TRACKER.md` from front matter.
- [ ] The "Key commands" section of `CLAUDE.md` is filled in.

## Entry criteria
- Docs, backlog and conventions exist (PBI-001).
- Node.js and npm are installed on the dev machine (see [Q-02](../../open-questions.md#q-02)).

## PBIs
| ID | Title | Status | Priority | Size |
|----|-------|--------|----------|------|
| [PBI-001](PBI-001-set-up-docs-backlog-and-conventions.md) | Set up docs, backlog and conventions | done | must | M |
| [SPIKE-001](SPIKE-001-threlte-sveltekit3-vite8-compat.md) | Does Threlte work with SvelteKit 3 and Vite 8? | ready | must | S |
| [PBI-002](PBI-002-scaffold-the-sveltekit-app.md) | Scaffold the SvelteKit 3 app | ready | must | M |
| [PBI-003](PBI-003-configure-prettier-eslint-and-vitest.md) | Configure Prettier, ESLint and Vitest | ready | must | M |
| [PBI-004](PBI-004-add-ci-workflow.md) | Add a CI workflow for lint, type-check and tests | ready | must | S |
| [PBI-005](PBI-005-show-an-empty-3d-canvas.md) | Show an empty 3D canvas with an orthographic camera | ready | must | S |
| [PBI-006](PBI-006-tracker-script.md) | Rebuild the tracker from front matter | ready | must | M |

## Out of scope
- Any game logic or art: the golden room is P1, the case model P2.
- The final folder contents: P0 creates the folder structure from the plan, later phases fill it.
- Deployment and hosting (not in the plan; see [Q-15](../../open-questions.md#q-15)).

## Risks
- Threlte doesn't support SvelteKit 3 / Vite 8 yet → SPIKE-001 runs first; pin versions and record an ADR if needed.
- SvelteKit 3 details (config in `vite.config.ts`, `#lib` imports with extensions) differ from older guides → check svelte.dev docs, not blog posts.
- Tooling churn eats the phase → keep configs close to the `sv create` defaults.

## Demo
_Filled in at the end of the phase._

## Retro
- Went well:
- Went badly:
- Change for next phase:

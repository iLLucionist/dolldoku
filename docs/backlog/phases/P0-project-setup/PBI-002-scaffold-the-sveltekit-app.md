---
id: PBI-002
title: Scaffold the SvelteKit 3 app
phase: P0
status: done           # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [SPIKE-001]
plan_ref: "Phase 0 → Project setup; Configuration; Folder structure"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-002 — Scaffold the SvelteKit 3 app

## Why
As a developer, I want a SvelteKit 3 app with every dependency from the plan installed and configured as a static SPA, so that later PBIs only add code, not setup.

## Scope
**In:**
- **Yarn** as the package manager (owner's choice, 2026-12-21): Yarn 4 via Corepack, `packageManager` pinned in `package.json`, `.yarnrc.yml` with `nodeLinker: node-modules`.
- `yarn dlx sv create` (TypeScript; add-ons Vitest, Prettier, ESLint; Yarn as package manager), as the plan says.
- Runtime deps: `three @threlte/core @threlte/extras postprocessing culori`, at the versions SPIKE-001 settled on.
- Dev deps: `@types/three @types/culori @sveltejs/adapter-static tweakpane`.
- `adapter-static` with `fallback: 'index.html'`; `export const ssr = false` in `src/routes/+layout.ts`.
- `#lib` subpath import working, with extensions; `tsconfig.json` extending `$app/tsconfig`.
- The system folders from [architecture.md](../../../architecture.md#systems): `src/lib/shared`, `case`, `themes`, `gen`, `worker`, `assets`, `state`, `scene`, `hud`, each with an `index.ts` that has only the system docstring (purpose, depends on, invariants) and no exports yet.
- Routes `case/[seed]`, `(dev)/lookdev` and `(dev)/lab`, with a `(dev)/+layout.ts` that returns 404 outside dev mode.
- An empty `tools/` folder for Node tools (PBI-006 adds `tools/tracker/`).

**Out:**
- Tool configuration beyond the `sv create` defaults (PBI-003).
- The 3D canvas (PBI-005).

## Acceptance criteria
- [x] Given a fresh clone, when I run `yarn install --immutable` and `yarn dev`, then the app starts without errors or peer-dependency warnings that SPIKE-001 didn't already accept.
- [x] `yarn build` produces a static build with an `index.html` fallback.
- [x] `src/routes/+layout.ts` exports `ssr = false`.
- [x] A file importing `'#lib/case/index.ts'` (a `#lib` path with extension) type-checks with `yarn check`.
- [x] Every system in [architecture.md](../../../architecture.md#systems) has a folder with an `index.ts` carrying its system docstring.
- [x] Given `yarn dev`, `/lookdev` and `/lab` respond; given the production build (`yarn preview`), both return 404.
- [x] Installed versions match SPIKE-001's findings, and `yarn.lock` is committed.
- [x] `.gitignore` covers `node_modules`, `.svelte-kit` and `build`.

## Tasks
- [x] PBI-002.T1 — Run `sv create` with TypeScript, Vitest, Prettier and ESLint (location and package name per [Q-03](../../open-questions.md#q-03))
- [x] PBI-002.T2 — Install runtime and dev dependencies at the spike's versions
- [x] PBI-002.T3 — Configure `adapter-static` (fallback) and `ssr = false` in `vite.config.ts` / `+layout.ts`
- [x] PBI-002.T4 — Verify `#lib` imports with extensions and the `$app/tsconfig` extend
- [x] PBI-002.T5 — Create the system folders with docstring-only `index.ts` files, the `(dev)` route group with its 404 guard, and `tools/`
- [x] PBI-002.T6 — Tests: `yarn build` and `yarn check` pass; one trivial Vitest test runs
- [x] PBI-002.T7 — Update docs and tracker (`CLAUDE.md` dev/build commands)

## Technical notes
- SvelteKit 3: config lives in the `sveltekit()` plugin call in `vite.config.ts`, **not** `svelte.config.js`. Check svelte.dev for current details.
- The plan's commands scaffold into a `dollhouse-detective/` subfolder. This repo already has `docs/` and `CLAUDE.md` at the root, so the default assumption is to scaffold into the repo root; confirm in [Q-03](../../open-questions.md#q-03).
- Node.js 26 LTS is installed on the dev machine ([Q-02](../../open-questions.md#q-02), answered).
- Yarn: enable it with `corepack enable` (if your Node version no longer ships Corepack, install it first with `npm i -g corepack`). Use the `node-modules` linker, not Plug'n'Play: Vite, svelte-check and editor tooling work with it out of the box. Commit `yarn.lock` and `.yarnrc.yml`; ignore `.yarn/*` except `.yarn/releases` if a release is checked in. Yarn 4 is needed because Yarn 1's built-in `yarn check` would shadow the `check` script.
- The folder layout follows [ADR 0005](../../../decisions/0005-self-contained-systems.md), which departs from plan.md's folder list (RNG in `shared`, a `worker` system, `(dev)` routes, `tools/`).
- A route group alone doesn't keep `(dev)` routes out of the build; the guard is `(dev)/+layout.ts` using `dev` from `$app/env` (Kit 3 renamed `$app/environment`; only `$app/env` type-checks) and `error(404)`.
- Empty folders: the docstring-only `index.ts` is the placeholder; use `.gitkeep` only for `tools/`.
- Consider a `.gitattributes` (`* text=auto eol=lf`) so line endings stay consistent on Windows.

## Test plan
- `yarn install --immutable && yarn build && yarn check` on a clean checkout.
- Open the dev server; the default page renders.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Done on `pbi/002-scaffold-sveltekit-app` (branched from `spike/001-threlte-sveltekit3-vite8`). Scaffolded with `yarn dlx sv@1.11.0 create . --template minimal --types ts --add prettier eslint vitest="usages:unit" sveltekit-adapter="adapter:static" --no-install --no-dir-check`, then `corepack use yarn@4.19.0` and the spike's dependencies; versions in the lockfile match SPIKE-001 exactly, 0 peer warnings.
  - Departures from the `sv create` output: moved `src/lib/assets/favicon.svg` to `static/` (it sat inside the `assets` system) and linked it from `app.html`; deleted `src/lib/index.ts` and the bare `"#lib"` import entry (a catch-all seam would bypass the system seams; `#lib/*` stays); deleted `vitest-examples/`, `.npmrc` (npm-only) and sv's README; dropped `prerender = true` from the root layout (SPA via the fallback instead).
  - Kit 3 renamed `$app/environment` to `$app/env`; the old name builds through a shim but fails `yarn check`.
  - Each `index.ts` is its docstring plus `export {};` so TypeScript treats it as a module.
  - Tests: `src/architecture.test.ts` (folders match architecture.md's Systems table; each seam has a docstring with Public API, Depends on, Used by, Invariants; every seam resolves through `#lib/<system>/index.ts` and exports nothing yet) and `src/routes/(dev)/dev-guard.test.ts` (load passes in dev, throws 404 otherwise). Each was shown to fail when its target is broken. 21 tests pass.
  - `.prettierignore` leaves `docs/`, `CLAUDE.md` and `.obsidian/` unformatted for now; PBI-003.T1 decides about docs. Added `.gitattributes` (`* text=auto eol=lf`); the index was already all LF, so no churn.
  - Checked: `yarn install --immutable`, `yarn check` (0 errors, 0 warnings), `yarn test`, `yarn lint`, `yarn build` on a fresh clone. In the browser: `/`, `/case/42`, `/lookdev`, `/lab` render in dev; in `yarn preview` `/` and `/case/42` render and `/lookdev`, `/lab` show 404.
  - Code review (`/code-review`): no important findings.
  - Set to `review`.
- 2026-12-21 — Merged into `main` (fast-forward, owner approved). Done.

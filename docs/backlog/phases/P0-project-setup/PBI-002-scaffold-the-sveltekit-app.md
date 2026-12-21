---
id: PBI-002
title: Scaffold the SvelteKit 3 app
phase: P0
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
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
- [ ] Given a fresh clone, when I run `yarn install --immutable` and `yarn dev`, then the app starts without errors or peer-dependency warnings that SPIKE-001 didn't already accept.
- [ ] `yarn build` produces a static build with an `index.html` fallback.
- [ ] `src/routes/+layout.ts` exports `ssr = false`.
- [ ] A file importing `'#lib/case/index.ts'` (a `#lib` path with extension) type-checks with `yarn check`.
- [ ] Every system in [architecture.md](../../../architecture.md#systems) has a folder with an `index.ts` carrying its system docstring.
- [ ] Given `yarn dev`, `/lookdev` and `/lab` respond; given the production build (`yarn preview`), both return 404.
- [ ] Installed versions match SPIKE-001's findings, and `yarn.lock` is committed.
- [ ] `.gitignore` covers `node_modules`, `.svelte-kit` and `build`.

## Tasks
- [ ] PBI-002.T1 — Run `sv create` with TypeScript, Vitest, Prettier and ESLint (location and package name per [Q-03](../../open-questions.md#q-03))
- [ ] PBI-002.T2 — Install runtime and dev dependencies at the spike's versions
- [ ] PBI-002.T3 — Configure `adapter-static` (fallback) and `ssr = false` in `vite.config.ts` / `+layout.ts`
- [ ] PBI-002.T4 — Verify `#lib` imports with extensions and the `$app/tsconfig` extend
- [ ] PBI-002.T5 — Create the system folders with docstring-only `index.ts` files, the `(dev)` route group with its 404 guard, and `tools/`
- [ ] PBI-002.T6 — Tests: `yarn build` and `yarn check` pass; one trivial Vitest test runs
- [ ] PBI-002.T7 — Update docs and tracker (`CLAUDE.md` dev/build commands)

## Technical notes
- SvelteKit 3: config lives in the `sveltekit()` plugin call in `vite.config.ts`, **not** `svelte.config.js`. Check svelte.dev for current details.
- The plan's commands scaffold into a `dollhouse-detective/` subfolder. This repo already has `docs/` and `CLAUDE.md` at the root, so the default assumption is to scaffold into the repo root; confirm in [Q-03](../../open-questions.md#q-03).
- Node.js isn't installed on the dev machine yet ([Q-02](../../open-questions.md#q-02)).
- Yarn: enable it with `corepack enable` (if your Node version no longer ships Corepack, install it first with `npm i -g corepack`). Use the `node-modules` linker, not Plug'n'Play: Vite, svelte-check and editor tooling work with it out of the box. Commit `yarn.lock` and `.yarnrc.yml`; ignore `.yarn/*` except `.yarn/releases` if a release is checked in. Yarn 4 is needed because Yarn 1's built-in `yarn check` would shadow the `check` script.
- The folder layout follows [ADR 0005](../../../decisions/0005-self-contained-systems.md), which departs from plan.md's folder list (RNG in `shared`, a `worker` system, `(dev)` routes, `tools/`).
- A route group alone doesn't keep `(dev)` routes out of the build; the guard is `(dev)/+layout.ts` using `dev` from `$app/environment` and `error(404)`.
- Empty folders: the docstring-only `index.ts` is the placeholder; use `.gitkeep` only for `tools/`.
- Consider a `.gitattributes` (`* text=auto eol=lf`) so line endings stay consistent on Windows.

## Test plan
- `yarn install --immutable && yarn build && yarn check` on a clean checkout.
- Open the dev server; the default page renders.

## Log
- 2026-12-21 — Created.

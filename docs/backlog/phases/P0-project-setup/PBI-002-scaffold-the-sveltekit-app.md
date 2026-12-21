---
id: PBI-002
title: Scaffold the SvelteKit 3 app
phase: P0
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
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
- `npx sv create` (TypeScript; add-ons Vitest, Prettier, ESLint), as the plan says.
- Runtime deps: `three @threlte/core @threlte/extras postprocessing culori`, at the versions SPIKE-001 settled on.
- Dev deps: `@types/three @types/culori @sveltejs/adapter-static tweakpane`.
- `adapter-static` with `fallback: 'index.html'`; `export const ssr = false` in `src/routes/+layout.ts`.
- `#lib` subpath import working, with extensions; `tsconfig.json` extending `$app/tsconfig`.
- The empty folder structure from the plan (`src/lib/case`, `gen`, `assets/categories`, `themes`, `scene`, `hud`, `state`; routes `case/[seed]`, `lookdev`, `lab`), with placeholder files only where a folder would otherwise be empty.

**Out:**
- Tool configuration beyond the `sv create` defaults (PBI-003).
- The 3D canvas (PBI-005).

## Acceptance criteria
- [ ] Given a fresh clone, when I run `npm ci` and `npm run dev`, then the app starts without errors or peer-dependency warnings that SPIKE-001 didn't already accept.
- [ ] `npm run build` produces a static build with an `index.html` fallback.
- [ ] `src/routes/+layout.ts` exports `ssr = false`.
- [ ] A file importing `'#lib/case/types.ts'` (or another `#lib` path with extension) type-checks with `npm run check`.
- [ ] The folders from plan.md "Folder structure" exist under `src/`.
- [ ] Installed versions match SPIKE-001's findings, and `package-lock.json` is committed.
- [ ] `.gitignore` covers `node_modules`, `.svelte-kit` and `build`.

## Tasks
- [ ] PBI-002.T1 — Run `sv create` with TypeScript, Vitest, Prettier and ESLint (location and package name per [Q-03](../../open-questions.md#q-03))
- [ ] PBI-002.T2 — Install runtime and dev dependencies at the spike's versions
- [ ] PBI-002.T3 — Configure `adapter-static` (fallback) and `ssr = false` in `vite.config.ts` / `+layout.ts`
- [ ] PBI-002.T4 — Verify `#lib` imports with extensions and the `$app/tsconfig` extend
- [ ] PBI-002.T5 — Create the folder structure from the plan with minimal placeholders
- [ ] PBI-002.T6 — Tests: `npm run build` and `npm run check` pass; one trivial Vitest test runs
- [ ] PBI-002.T7 — Update docs and tracker (`CLAUDE.md` dev/build commands)

## Technical notes
- SvelteKit 3: config lives in the `sveltekit()` plugin call in `vite.config.ts`, **not** `svelte.config.js`. Check svelte.dev for current details.
- The plan's commands scaffold into a `dollhouse-detective/` subfolder. This repo already has `docs/` and `CLAUDE.md` at the root, so the default assumption is to scaffold into the repo root; confirm in [Q-03](../../open-questions.md#q-03).
- Node.js isn't installed on the dev machine yet ([Q-02](../../open-questions.md#q-02)).
- Placeholders: prefer a short `README.md` or `.gitkeep` over stub code.

## Test plan
- `npm ci && npm run build && npm run check` on a clean checkout.
- Open the dev server; the default page renders.

## Log
- 2026-12-21 — Created.

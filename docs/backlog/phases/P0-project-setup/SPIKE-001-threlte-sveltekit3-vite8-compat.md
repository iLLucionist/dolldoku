---
id: SPIKE-001
title: Does Threlte work with SvelteKit 3 and Vite 8?
phase: P0
status: done           # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 2h
depends_on: []
plan_ref: "Phase 0 → SvelteKit 3 notes"
created: 2026-12-21
updated: 2026-12-21
---

# SPIKE-001 — Does Threlte work with SvelteKit 3 and Vite 8?

## Question
Do the current releases of `@threlte/core` and `@threlte/extras` install and run cleanly in a SvelteKit 3 app (Svelte 5, Vite 8), including `interactivity()`, `useTask` with auto-render off, and an `adapter-static` build? The plan flags this as unverified, and PBI-002 and all of P1 build on the answer.

## Approach
In a throwaway folder outside the repo, using Yarn 4 with the `node-modules` linker (as PBI-002 will):

1. `yarn dlx sv create` a SvelteKit 3 app (TypeScript). Note the versions of `@sveltejs/kit`, `svelte` and `vite`.
2. `yarn add three @threlte/core @threlte/extras postprocessing` and the dev types. Record any peer-dependency warnings or errors.
3. Render a `<Canvas>` with a `T.OrthographicCamera makeDefault` and a cube. Use a `#lib/...ts` import with the extension.
4. Check `interactivity()` (click the cube) and a `useTask` that renders a `postprocessing` `EffectComposer` with auto-render off.
5. `yarn build` with `adapter-static` (`fallback: 'index.html'`) and `export const ssr = false`; `yarn check`.
6. If something fails: try the latest Threlte prerelease, then older Vite/Kit pins. Stop at the timebox.

## Findings
Ran on 2026-12-21 in a throwaway app outside the repo (Windows 11, Node 26.15.1, Yarn 4.19.0, `nodeLinker: node-modules`). **Everything worked on the latest releases: no pins, prereleases or workarounds needed.**

Scaffold: `yarn dlx sv@1.11.0 create app --template minimal --types ts --add prettier eslint vitest="usages:unit" sveltekit-adapter="adapter:static" --no-install`.

| Package | Version | Notes |
|---|---|---|
| `@sveltejs/kit` | 3.5.3 | config in `sveltekit()` in `vite.config.ts`, as the plan says |
| `svelte` | 5.63.0 | the template forces runes on for project files |
| `vite` | 8.4.4 | |
| `three` / `@types/three` | 0.187.0 | |
| `@threlte/core` | 8.7.0 | peers: `svelte >=5`, `three >=0.172` |
| `@threlte/extras` | 9.25.1 | same peers |
| `postprocessing` | 6.39.6 | peer `three >=0.168 <0.188`: **caps three below 0.188** |
| `culori` / `@types/culori` | 4.0.2 / 4.0.1 | |
| `tweakpane` | 4.0.5 | |
| `@sveltejs/adapter-static` | 4.0.1 | |
| `typescript` | 6.0.3 | |
| `vitest` | 5.1.2 | |
| ESLint / Prettier | 10.15 / 3.10 | from `sv create` |

What was checked:
- **Install:** `yarn explain peer-requirements`: 113 of 113 satisfied, no warnings.
- **Render:** `<Canvas>` with `T.OrthographicCamera makeDefault` and a cube, sized from a `#lib/spike/cube.ts` import (with extension). Works in `yarn dev` and in the production build (`yarn preview`).
- **`interactivity()`:** clicking the cube fires `onclick` (two clicks counted 2; a click on empty space counted 0), in dev and in production.
- **`useTask` + `postprocessing`:** `autoRender.set(false)` and a task on `renderStage` calling `EffectComposer.render(delta)` (RenderPass + Bloom). It renders on demand (2 or 3 frames, no busy loop). For PBI-012: after a canvas resize the composer's output went from black to transparent (white page behind), so the composer's clear color, alpha and resize need explicit handling.
- **Build:** `adapter-static` with `fallback: 'index.html'` and `export const ssr = false`; `yarn build` writes `build/index.html`. The only warning is Vite's chunk-size warning (three.js), which is expected.
- **`yarn check`:** 0 errors, 0 warnings. **`yarn test`:** passes, including a Vitest test that imports `#lib/spike/cube.ts`.

Learned along the way:
- `sv create` already adds `"imports": { "#lib": …, "#lib/*": "./src/lib/*" }` to `package.json`, a `tsconfig.json` extending `$app/tsconfig`, and working Prettier, ESLint and Vitest configs (Vitest with `requireAssertions` and a `server` test project).
- `sv create` runs `prettier --write` through the package manager. Without a `packageManager` field Corepack picks Yarn 1 and that step fails; pin Yarn 4 first or run `yarn format` afterwards.
- On the dev machine Node needs `NODE_USE_SYSTEM_CA=1` (set machine-wide) because the network re-signs TLS. GitHub-hosted CI doesn't.
- Node 26 doesn't bundle Corepack; it was installed with `npm i -g corepack` into `C:\Program Files\nodejs`.

## Decision and follow-up PBIs
- **Threlte 8 works with SvelteKit 3 and Vite 8.** [Q-01](../../open-questions.md#q-01) is answered. The stack in [ADR 0001](../../../decisions/0001-tech-stack.md) stands, so no new ADR.
- PBI-002 installs the versions above with Yarn's default caret ranges. `three` stays at `^0.187.0`, which on a 0.x version already means `<0.188`, matching `postprocessing`'s peer range. Upgrading three past 0.187 waits for a `postprocessing` release that allows it.
- [plan.md](../../../plan.md) Phase 0 notes the result.
- Refined: PBI-002 (scaffold command and flags; `#lib` and the tsconfig come for free), PBI-003 (Prettier, ESLint and Vitest are already configured by `sv create`, so it adjusts rather than sets up), PBI-012 (composer clear color, alpha and resize).

## Links
- [Threlte docs](https://threlte.xyz/)
- [SvelteKit docs](https://svelte.dev/docs/kit)

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Ran the spike: everything works on the latest releases, no pins. Findings and decision written; set to `review`.
- 2026-12-21 — Merged into `main` (with PBI-002, fast-forward). Done.

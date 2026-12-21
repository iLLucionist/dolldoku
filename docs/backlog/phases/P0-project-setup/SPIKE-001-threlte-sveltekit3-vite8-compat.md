---
id: SPIKE-001
title: Does Threlte work with SvelteKit 3 and Vite 8?
phase: P0
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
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
_Filled in during the spike: versions, warnings, what worked, what didn't, links to issues._

## Decision and follow-up PBIs
_Filled in at the end._ Expected outputs:
- The exact versions PBI-002 installs (or pins).
- A note in [plan.md](../../../plan.md) Phase 0 ("pin to what works and note it here"), as the plan asks.
- If versions are pinned or a workaround is needed: a new ADR, and an update to [ADR 0001](../../../decisions/0001-tech-stack.md) if the stack changes.
- Close [Q-01](../../open-questions.md#q-01).

## Links
- [Threlte docs](https://threlte.xyz/)
- [SvelteKit docs](https://svelte.dev/docs/kit)

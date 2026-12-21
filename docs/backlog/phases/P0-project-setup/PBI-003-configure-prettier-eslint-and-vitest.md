---
id: PBI-003
title: Configure Prettier, ESLint and Vitest
phase: P0
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-002]
plan_ref: "Phase 0 → Project setup"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-003 — Configure Prettier, ESLint and Vitest

## Why
As a developer, I want formatting, linting and tests set up to match our conventions, so that style is automatic and rules like "no `Math.random`" are enforced by tools instead of by memory.

## Scope
**In:**
- Prettier: `printWidth: 100`, `singleQuote: true`, Svelte plugin.
- ESLint (flat config, TypeScript + Svelte), with:
  - `Math.random` banned everywhere except `src/lib/shared/rng.ts`.
  - `@typescript-eslint/no-explicit-any` as an error.
  - System boundaries from [architecture.md](../../../architecture.md#systems) ([ADR 0005](../../../decisions/0005-self-contained-systems.md)):
    - each system imports only the systems listed for it (type-only imports of `case` allowed everywhere);
    - across systems, only `#lib/<system>/index.ts`, never an internal file;
    - no `../` imports that leave a system;
    - no `three`, `svelte` or `@threlte/*` in `shared`, `case`, `themes`, `gen`; no `svelte` or `@threlte/*` in `assets`;
    - no `export *` in `index.ts`.
- Vitest for `src/**/*.test.ts`, with one sample test.
- package scripts: `format`, `lint`, `check`, `test`.

**Out:**
- CI (PBI-004).
- Linting hard-coded art values (no reliable rule; covered by review).

## Acceptance criteria
- [ ] `yarn format` formats the repo with the settings above; `yarn lint` checks formatting too.
- [ ] Given a file in `src/lib/gen/` that calls `Math.random()`, when I run `yarn lint`, then it fails with a message pointing to the seeded RNG.
- [ ] Given `src/lib/shared/rng.ts` uses `Math.random`, `yarn lint` does not complain about it.
- [ ] Given a file in `src/lib/case/` that imports `three`, `yarn lint` fails.
- [ ] Given a file in `src/lib/gen/` that imports `#lib/case/solver.ts` (an internal file), `yarn lint` fails; importing `#lib/case/index.ts` passes.
- [ ] Given a file in `src/lib/case/` that imports from `#lib/gen/index.ts` (a dependency pointing the wrong way), `yarn lint` fails.
- [ ] `yarn check` (svelte-check, strict TS) passes on the scaffold.
- [ ] `yarn test` runs Vitest once (no watch) and passes with the sample test.
- [ ] `CLAUDE.md` "Key commands" lists format, lint, check and test.

## Tasks
- [ ] PBI-003.T1 — Prettier config (`printWidth`, `singleQuote`, Svelte plugin) and `.prettierignore` (keep `docs/` formatted too, or exclude it: decide and note)
- [ ] PBI-003.T2 — ESLint flat config: TS + Svelte presets, `no-explicit-any`
- [ ] PBI-003.T3 — `no-restricted-properties` for `Math.random` with an override for `shared/rng.ts`
- [ ] PBI-003.T4 — System boundary rules (dependency direction, `index.ts`-only, no `export *`), mirroring architecture.md
- [ ] PBI-003.T5 — Vitest config and a sample test; package scripts
- [ ] PBI-003.T6 — Tests: temporary fixture files proving each lint rule fires (then delete them, or keep as ESLint rule tests)
- [ ] PBI-003.T7 — Update docs and tracker (`CLAUDE.md` key commands)

## Technical notes
- Start from what `sv create` generated in PBI-002; change as little as possible.
- From SPIKE-001: `sv create` (sv 1.11) already writes `prettier.config.js` (with the Svelte plugin), `.prettierignore`, a flat `eslint.config.js` (TS + Svelte + Prettier), and Vitest in `vite.config.ts` (a `server` project for `src/**/*.test.ts`, `requireAssertions: true`) with a sample test. Scripts `format`, `lint` (`prettier --check . && eslint .`), `check` and `test` (`yarn run test:unit --run`) exist too. So this PBI mostly compares settings and adds the custom rules. Versions: ESLint 10, typescript-eslint 8.72, Prettier 3.10; check `eslint-plugin-boundaries` supports ESLint 10.
- `no-restricted-properties`: `{ object: 'Math', property: 'random', message: 'Use the seeded RNG (#lib/shared/rng.ts, ADR 0003).' }`.
- Boundaries: `eslint-plugin-boundaries` expresses the allowed-dependency table directly (check it supports flat config and the `#lib` subpath import); plain `no-restricted-imports` patterns per folder are the fallback. Keep the config's table in the same order as architecture.md, so the two are easy to compare.
- `Date.now()` is banned by convention in generation code; add it to the same rule for `src/lib/case` and `src/lib/gen` if it doesn't get in the way.
- `tsconfig`: `strict: true` comes from `$app/tsconfig`; consider `noUncheckedIndexedAccess` (grids are indexed a lot). Note the choice in the Log.
- From PBI-002: `.prettierignore` currently skips `docs/`, `CLAUDE.md` and `.obsidian/` as a stopgap so `yarn lint` passes; T1 decides whether docs are formatted (formatting them reflows 90+ Markdown files). `sv create`'s ESLint config uses `recommendedTypeChecked` with `projectService`, and `includeIgnoreFile(.gitignore)`. The seams are `export {};` plus a docstring, and `src/architecture.test.ts` already checks folders and docstrings against architecture.md; the boundary rules cover what it can't (imports).

## Test plan
- Run `yarn lint`, `yarn check`, `yarn test` on the clean scaffold: all pass.
- Add a throwaway violation for each lint rule and confirm each one fails, then remove them.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Refined from SPIKE-001.
- 2026-12-21 — Refined from PBI-002.

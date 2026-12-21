# Architecture

How the code is organized: self-contained systems that interact only at explicit seams. Decided in [ADR 0005](decisions/0005-self-contained-systems.md); coding rules in [code-style.md](conventions/code-style.md).

## Principles

1. **One folder, one system.** Each system lives in `src/lib/<system>/` and has one job.
2. **`index.ts` is the seam.** It's a system's only public entry point. It names every export explicitly (no `export *`), and its file docstring describes the system: purpose, public API, dependencies, invariants. There are no per-system READMEs; this page is the overview.
3. **Talk only at the seams.** Across systems, import only from `#lib/<system>/index.ts`. Inside a system, files import each other with `./` paths and are private.
4. **Dependencies point one way.** The graph below has no cycles, and ESLint enforces it (PBI-003).
5. **Plain data crosses seams.** Values passed between systems are plain, read-only and serializable (`CaseDef` is just JSON), which also makes the Web Worker boundary free.
6. **Pure core, effects at the edges.** `shared`, `case`, `themes` and `gen` are pure and deterministic. Rendering, the DOM, the worker and caches live in the outer systems.
7. **Routes wire, systems don't.** Only `src/routes/` combines systems into pages. No system imports another system's components.
8. **Flat until it hurts.** Files inside a system stay in one folder; split into subfolders only past about 8–10 files.

## Systems

| System | Job | Pure? | May import |
|--------|-----|-------|------------|
| `shared` | Domain-free helpers: the seeded RNG (`rng.ts`), fp helpers (`fp.ts`: pipe, compose…). Nothing that mentions a case, room or clue. | yes | — |
| `case` | The puzzle: types, cell naming, shape check, rules validator, clue evaluation, solver, hand-written cases ([rules.md](rules.md)). | yes | `shared` |
| `themes` | Theme definitions as plain data: room types and names, recipes, object banks, name/job banks, hues. | yes | `case` (types) |
| `gen` | The level generator: layout → furnish → solution → clues → grade; `generate(seed)`. | yes | `case`, `themes`, `shared` |
| `worker` | The back-end: runs `gen` off the main thread. `protocol.ts` (messages), `worker.ts` (worker entry), `client.ts` (`generateCase(seed)`). | no | `gen`, `case` (types), `shared` |
| `assets` | 3D model building with Three.js (never Svelte): `STYLE`, palette, materials, cache, furniture, objects, figures. | no | `case`, `themes`, `shared`, `three` |
| `state` | Reactive session state: the `Game` class (`*.svelte.ts`). | no | `case`, `worker` (client), `shared` |
| `scene` | Threlte components: board, rooms, meshes, figures, camera rig, lighting, post-processing. | no | `assets`, `state`, `case` (types), `shared` |
| `hud` | Svelte UI components: suspect tray, clue cards, object legend, notes grid, status bar. | no | `state`, `case` (types), `shared` |

`case`'s types (`CaseDef`, `Placement`, `Clue`…) are the shared vocabulary: any system may `import type` them.

Outside `src/lib/`:

| Place | What | May import |
|-------|------|------------|
| `src/routes/` | Pages: the composition roots that wire `state`, `scene` and `hud` together. | `scene`, `hud`, `state`, `case` (types) |
| `src/routes/(dev)/` | Dev-only tools: `/lookdev` (golden room), `/lab` (asset gallery, silhouette check). A `(dev)/+layout.ts` returns 404 outside dev mode, because a route group alone doesn't exclude anything from the build. | any system's `index.ts` |
| `tools/<tool>/` | Node tools run from package scripts, e.g. `tools/tracker/` (`yarn tracker`) and `tools/asset-qa/` (asset sheets and image checks, see [visual asset testing](conventions/visual-asset-testing.md)). Self-contained; nothing imports them. | any system's `index.ts`, if needed |
| `tests/visual/` | Visual test data: golden images, decoys, review verdicts. Data only, no code. | — |

## Dependency graph

```mermaid
flowchart RL
  case --> shared
  themes --> case
  gen --> case
  gen --> themes
  gen --> shared
  worker --> gen
  assets --> case
  assets --> themes
  assets --> shared
  state --> case
  state --> worker
  scene --> assets
  scene --> state
  hud --> state
  routes --> scene
  routes --> hud
  routes --> state
```

An arrow means "imports from". Type-only imports of `case` are allowed everywhere and left out of the graph.

## Seams

| Seam | What crosses it |
|------|-----------------|
| `shared` → all | `rngFromSeed`, `Rng`, fp helpers |
| `case` → all | `CaseDef`, `Placement`, `Clue`, `Validation` types; `validate`, `evaluateClue`, `countSolutions`, `loadCase`, `cellName` |
| `themes` → `gen`, `assets` | `Theme` data; `getTheme(id)` |
| `gen` → `worker` | `generate(seed, options)`, a pure function returning a `CaseDef` and stats |
| `worker` → `state` | `generateCase(seed): Promise<CaseDef>`; typed, serializable messages in `protocol.ts` |
| `assets` → `scene` | `buildModel(kind, params, ctx)` returning a Three.js object; `STYLE`; palette functions; cache release |
| `state` → `scene`, `hud` | the `Game` class's public fields and methods |

## Example seam

```ts
/**
 * case — the puzzle itself: the case model, the rules and the solver (docs/rules.md).
 * Public API: case types, validate, evaluateClue, countSolutions, loadCase, cellName.
 * Depends on: shared. Used by: every system (types), gen, worker, state.
 * Invariants: pure and deterministic; no Three.js, Svelte or DOM.
 */
export type { CaseDef, Placement, Clue, Validation } from './types.ts';
export { validate } from './rules.ts';
export { evaluateClue } from './clues.ts';
export { countSolutions } from './solver.ts';
export { loadCase } from './load.ts';
export { cellName } from './cells.ts';
```

Elsewhere: `import { validate, type CaseDef } from '#lib/case/index.ts';`

## Tests

- Unit tests sit next to the file they test (`rules.test.ts` beside `rules.ts`).
- `case`, `gen`, `worker` and `assets` also have an `index.test.ts`: a contract test that uses only the public API. Internals can be refactored freely as long as it passes.

## Changing the architecture

- Adding a system, or a new allowed dependency: update this page and the ESLint boundary config in the same commit.
- Reversing a dependency, or merging or splitting systems: write an ADR first.

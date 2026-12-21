# Code style

Short rules. When a rule and the formatter disagree, the formatter wins. When a rule blocks you for a good reason, write an ADR instead of quietly breaking it.

## Functional style

The default is functional code: small pure functions, composed.

- **Small, pure functions.** One job each; output depends only on input; no hidden state, no mutation of arguments. If a function needs a comment to explain its sections, split it.
- **Compose.** Build bigger behavior by combining small functions (pipelines, `map`/`filter`/`reduce`, helpers that take and return functions), not by growing one function.
- **Higher-order functions** for variation: pass the behavior in (a predicate, a scorer, a clue evaluator) instead of branching on flags.
- **Data in, data out.** Prefer plain objects and `readonly` types; return new values instead of mutating. Keep side effects (Three.js, DOM, workers, storage) at the edges, in thin wrappers.
- **Classes only where they're idiomatic:** shared reactive state in `*.svelte.ts` (e.g. `Game`), and Three.js objects, which are classes by nature. No classes for logic that a function can do.

```ts
// Bad: one function, a flag, mutation
function filterCells(cells: Cell[], mode: string) {
  for (let i = cells.length - 1; i >= 0; i--) if (mode === 'free' && cells[i].object) cells.splice(i, 1);
  return cells;
}

// Good: small pure pieces, composed
const isFree = (cell: Cell): boolean => !cell.object;
const inRoom = (roomId: string) => (cell: Cell): boolean => cell.roomId === roomId;
const both = <T>(...ps: ((t: T) => boolean)[]) => (t: T): boolean => ps.every((p) => p(t));

const freeKitchenCells = cells.filter(both(isFree, inRoom('kitchen')));
```

Determinism still wins over style: a pure function that reads the RNG takes the `Rng` as an argument ([ADR 0003](../decisions/0003-seeded-determinism.md)).

## Project organization

The code is split into self-contained systems that interact only at their seams. The full map, dependency graph and seams are in [architecture.md](../architecture.md) ([ADR 0005](../decisions/0005-self-contained-systems.md)). In short:

| Kind | Systems | What |
|------|---------|------|
| **Components** | `scene`, `hud`; pages in `src/routes/` | Svelte components. Thin: render state and forward events; no game logic. Routes wire systems together. |
| **Code** (logic) | `shared`, `case`, `themes`, `gen`, `assets` | Plain TypeScript: RNG, rules, solver, generator, themes, model builders. Pure where possible (`assets` uses Three.js); fully unit-tested. |
| **State** | `state` | Reactive classes (`*.svelte.ts`) that connect components to logic. |
| **Back-end** | `worker`; later `src/lib/server/` | The POC has no server (static SPA, [ADR 0001](../decisions/0001-tech-stack.md)); the back-end is the generator running in a Web Worker. If a server is ever added, server-only code goes in `src/lib/server/` and `+server.ts` routes, as SvelteKit intends. |
| **Tools** | `src/routes/(dev)/`, `tools/` | Dev-only routes (`/lookdev`, `/lab`) and Node tools (`tools/tracker/`). Nothing imports them. |

One folder, one job. A file that mixes kinds (a component computing clue logic, a generator touching the DOM) gets split.

## TypeScript

- `strict` mode on. No `any`: use `unknown` and narrow it.
- Exported functions have explicit return types.
- `type` for unions and aliases, `interface` for object shapes.

```ts
// Bad
export function load(raw: any) { return raw.cells; }

// Good
export function load(raw: unknown): CaseDef {
  if (!isCaseDef(raw)) throw new Error('Not a CaseDef');
  return raw;
}
```

## Svelte 5

- Runes only: `$state`, `$derived`, `$effect`, `$props`. No legacy stores, no `export let`, no `$:`.
- Shared state lives in classes in `*.svelte.ts` files (e.g. `#lib/state/game.svelte.ts`).
- Use `$effect` only to sync with the outside world (Three.js objects, the DOM). Never to compute a value: that's `$derived`.

```svelte
<script lang="ts">
  let { game }: { game: Game } = $props();

  // Bad: effect used to derive state
  let solved = $state(false);
  $effect(() => { solved = game.result?.complete ?? false; });

  // Good
  const solved = $derived(game.result?.complete ?? false);
</script>
```

## Imports

- **Across systems:** only through the other system's `index.ts`, with the `#lib` subpath import and the file extension (a SvelteKit 3 requirement): `import { validate, type CaseDef } from '#lib/case/index.ts'`.
- **Inside a system:** `./` imports between its own files. Never `../` out of the system.
- Never import another system's internal file (`#lib/case/solver.ts` from outside `case`).

```ts
// Bad: reaches into another system's internals
import { countSolutions } from '#lib/case/solver.ts';

// Good: through the seam
import { countSolutions } from '#lib/case/index.ts';
```

## Architecture boundaries

Each system may import only the systems listed for it in [architecture.md → Systems](../architecture.md#systems); ESLint enforces it. The essentials:

- `shared`, `case`, `themes` and `gen` are pure: deterministic, fully unit-tested, no Three.js, Svelte or DOM. `gen` runs in a Web Worker.
- `shared` is domain-free: only code that knows nothing about cases, rooms or clues.
- `assets` may use Three.js, never Svelte.
- `scene` and `hud` are Svelte components, kept thin; logic lives in the pure systems.
- Any system may `import type` from `case`: its types are the shared vocabulary.
- `index.ts` names every export; no `export *`.
- Files stay flat inside a system until it passes about 8–10 files.

## Determinism

See [ADR 0003](../decisions/0003-seeded-determinism.md).

- All randomness goes through the seeded RNG in `#lib/shared/rng.ts`, with one `fork('label')` per subsystem (`'layout'`, `'furnish'`, `'clues'`, `'assets'`…).
- Never `Math.random`, `Date.now()`, `new Date()` or anything order-dependent (object key order you didn't create, `Set` iteration over unsorted input, `Array.prototype.sort` without a comparator) in generation code. ESLint bans `Math.random` outside `shared/rng.ts`.

```ts
// Bad
const room = rooms[Math.floor(Math.random() * rooms.length)];

// Good
const rng = root.fork('layout');
const room = rng.pick(rooms);
```

## Art rules in code

- No hard-coded sizes, bevels or colors in render code. Use `STYLE` (`#lib/assets/style.ts`) and palette roles (`#lib/assets/palette.ts`).
- Themes never override `STYLE`. They provide palettes, recipes and decoration only.
- Changing a `STYLE` value or a palette role range needs an ADR.
- **Exception:** the golden room in `src/routes/(dev)/lookdev/` hard-codes values while P1 is exploring the look. Once PBI-014 locks `STYLE`, it reads from `STYLE` too.

```ts
// Bad
new RoundedBoxGeometry(0.5, 0.06, 0.5, 2, 0.035);

// Good
new RoundedBoxGeometry(w, STYLE.minThickness, d, 2, STYLE.bevel);
```

## Three.js hygiene

- Dispose of every geometry, material and texture you create (in the component's cleanup or the cache's eviction).
- Cache by key, e.g. geometry keyed by `category + hash(params)`.
- No allocations (new vectors, arrays, objects) inside per-frame tasks (`useTask`). Reuse scratch objects declared outside.
- Use `InstancedMesh` for repeated objects.

## Naming

| Thing | Style | Example |
|-------|-------|---------|
| Svelte components | `PascalCase.svelte` | `SuspectTray.svelte` |
| Other files | `kebab-case.ts` | `game.svelte.ts`, `hand-01.json` |
| Functions, variables | `camelCase` | `countSolutions` |
| Types, interfaces | `PascalCase` | `CaseDef` |
| True constants | `SCREAMING_SNAKE_CASE` | `MAX_GRID_SIZE` |

`STYLE` is the one exception you'll see often: a frozen object of locked constants.

## Tests

- Next to the code as `*.test.ts` (Vitest).
- `case`, `gen`, `worker` and `assets` also get an `index.test.ts`: a contract test through the public API only.
- Generator tests run many seeds (the P4 milestone runs 1,000).
- Clue text uses snapshot tests.
- A bug fix comes with a regression test.

## Docstrings and comments

- **Every file starts with a docstring:** one or two sentences on what the file is for. In Svelte components, use `<!-- @component … -->` (it shows in editor hovers).
- **A system's `index.ts` docstring describes the whole system:** purpose, public API, depends on, used by, invariants. It replaces a per-system README (see the example in [architecture.md](../architecture.md#example-seam)).
- **Every exported function has a docstring:** concise but clear. What it does, what it returns, anything surprising (edge cases, throws). Use `@param` only when a name isn't self-explanatory.
- **One-liner comments inside a function** where it isn't clear what happens: a non-obvious step, a trick, a rule from rules.md. Not on obvious lines.
- Explain *why*, not *what*. Link the PBI, ADR or rules.md section for non-obvious decisions.

```ts
/** Clue evaluation for "beside" kinds: same-room orthogonal and diagonal adjacency (rules.md, rule 3). */

/**
 * Returns the cells orthogonally adjacent to `pos` that are in the same room.
 * Cells across a wall are never neighbors, even through a door.
 */
export function roomNeighbors(c: CaseDef, pos: Vec): Vec[] {
  const roomId = cellAt(c, pos).roomId;
  return ORTHOGONAL.map((d) => add(pos, d))
    .filter((p) => inBounds(c, p))
    .filter((p) => cellAt(c, p).roomId === roomId); // doors are visual only, so a wall always separates
}
```

```svelte
<!-- @component Clue cards for one suspect; broken clues are shown in red. -->
```

## Formatting

Prettier with `printWidth: 100` and single quotes. Don't argue with the formatter.

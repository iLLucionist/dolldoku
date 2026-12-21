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

Three kinds of code, kept apart:

| Kind | Where | What |
|------|-------|------|
| **Components** | `src/lib/scene/`, `src/lib/hud/`, `src/routes/` | Svelte components. Thin: render state and forward events; no game logic. |
| **Code** (logic) | `src/lib/case/`, `src/lib/gen/`, `src/lib/themes/`, `src/lib/assets/` | Plain TypeScript: rules, solver, generators, themes, model builders. Pure where possible; fully unit-tested. |
| **State** | `src/lib/state/` | Reactive classes (`*.svelte.ts`) that connect components to logic. |
| **Back-end** | `src/lib/gen/worker.ts`; later `src/lib/server/` | The POC has no server (static SPA, [ADR 0001](../decisions/0001-tech-stack.md)); the "back-end" is the generator running in a Web Worker. If a server is ever added, server-only code goes in `src/lib/server/` and `+server.ts` routes, as SvelteKit intends. |

One folder, one concern. A file that mixes kinds (a component computing clue logic, a generator touching the DOM) gets split.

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

- Use the `#lib/...` subpath import, **with the file extension** (a SvelteKit 3 requirement): `import { solve } from '#lib/case/solver.ts'`.
- No deep relative paths like `../../..`. One `./` sibling import is fine.

## Architecture boundaries

| Module | May import | Must not import |
|--------|-----------|-----------------|
| `#lib/case`, `#lib/gen` | each other, `#lib/themes` | Three.js, Svelte, the DOM, `#lib/assets`, `#lib/scene`, `#lib/hud` |
| `#lib/themes` | `#lib/case` (types) | Three.js, Svelte, the DOM |
| `#lib/assets` | Three.js, `#lib/case`, `#lib/themes` | Svelte |
| `#lib/scene`, `#lib/hud`, `#lib/state` | anything above | — |

- `#lib/case` and `#lib/gen` are pure TypeScript: deterministic and fully unit-tested. They run in a Web Worker (P4), so they can't touch the DOM.
- `#lib/themes` holds plain data. It's pure because the level generator reads it (see [open-questions.md](../backlog/open-questions.md), Q-08).
- `#lib/scene` and `#lib/hud` are Svelte components, kept thin. Logic lives in the pure modules.

## Determinism

See [ADR 0003](../decisions/0003-seeded-determinism.md).

- All randomness goes through the seeded RNG in `#lib/case/rng.ts`, with one `fork('label')` per subsystem (`'layout'`, `'furnish'`, `'clues'`, `'assets'`…).
- Never `Math.random`, `Date.now()`, `new Date()` or anything order-dependent (object key order you didn't create, `Set` iteration over unsorted input, `Array.prototype.sort` without a comparator) in generation code. ESLint bans `Math.random` outside `rng.ts`.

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
- **Exception:** the golden room in `src/routes/lookdev/` hard-codes values while P1 is exploring the look. Once PBI-014 locks `STYLE`, it reads from `STYLE` too.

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
- Generator tests run many seeds (the P4 milestone runs 1,000).
- Clue text uses snapshot tests.
- A bug fix comes with a regression test.

## Docstrings and comments

- **Every file starts with a docstring:** one or two sentences on what the file is for. In Svelte components, use `<!-- @component … -->` (it shows in editor hovers).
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

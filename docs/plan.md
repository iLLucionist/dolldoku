# Dollhouse Detective — POC Plan

A procedurally generated, tilt-shift, isometric murder-mystery logic puzzle in the spirit of Murdoku.
Working title only: use your own name, cases and art if this ever ships.

**Stack:** SvelteKit 3 · Svelte 5 (runes) · Threlte 8 (Three.js for Svelte) · `postprocessing` · Vitest · TypeScript

---

## Build order (and why it differs from the obvious one)

| # | Phase | Milestone |
|---|-------|-----------|
| 0 | Project setup | App runs, empty 3D canvas |
| 1 | **Look development:** one hand-built "golden room" | The art style is decided and locked in code |
| 2 | Case data model + one hand-written case + rules validator | Rules covered by unit tests |
| 3 | World + HUD from case data, **placeholder boxes** | **Playable POC** (hand-written case) |
| 4 | Solver + level generator (layout, furniture, solution, clues) | Infinite, uniquely solvable cases from a seed |
| 5 | Asset generators (style rules, categories, themes, figures) | Boxes replaced by real procedural models |
| 6 | Apply the look to every case: per-theme tuning, quality settings | Every seed looks like the golden room |
| 7 | Story layer (stretch) | Clues are found in the world, not listed |

**Why this order:**

- The golden room comes first because it's quick, settles the art direction before any code depends on it, and gives every later phase a visual target. It's deliberately hand-built: no generators, no game logic.

- The risky part is the puzzle: is it fun and is it uniquely solvable? Prove that first with colored boxes.
- The data model decides which object categories exist and what they must express ("occupiable", "beside a window"). Asset generators are much easier to write once those are fixed.
- Asset generation is the biggest rabbit hole. Do it last, so it can't block a playable game.

---

## Phase 0 — Project setup

```bash
npx sv create dollhouse-detective      # SvelteKit 3 template, TypeScript, choose Vitest + Prettier + ESLint
cd dollhouse-detective
npm i three @threlte/core @threlte/extras postprocessing culori
npm i -D @types/three @types/culori @sveltejs/adapter-static tweakpane
```

SvelteKit 3 notes (check against the current docs at svelte.dev; details may shift):

- Requires Svelte 5 and Vite 8. Config lives in the `sveltekit()` plugin call in `vite.config.ts`, **not** in `svelte.config.js`.
- `$lib` is replaced by the subpath import `#lib`. Imports include the extension: `import { solve } from '#lib/case/solver.ts'`.
- `tsconfig.json` extends `$app/tsconfig`.
- `$app/environment` is now `$app/env` (`dev`, `browser`, `building`, `version`); found in PBI-002.
- Confirm Threlte's current release supports SvelteKit 3 / Vite 8 before going further. If not, pin to what works and note it here.
  - **Checked 2026-12-21 ([SPIKE-001](backlog/phases/P0-project-setup/SPIKE-001-threlte-sveltekit3-vite8-compat.md)):** it works on the latest releases (Kit 3.5, Svelte 5.63, Vite 8.4, Threlte core 8.7 / extras 9.25, three 0.187). No pins needed, except that `postprocessing` 6.39 caps `three` below 0.188.

Configuration:

- Use `adapter-static` with `fallback: 'index.html'`, so `/case/[seed]` works as a static SPA route.
- Three.js only runs in the browser, so disable SSR for game routes: `export const ssr = false` in `src/routes/+layout.ts`.

### Folder structure

```
src/
  lib/
    case/        types.ts  rng.ts  rules.ts  solver.ts  cases/hand-01.json
    gen/         layout.ts  furnish.ts  solution.ts  clues.ts  generate.ts  worker.ts
    assets/      style.ts  palette.ts  materials.ts  registry.ts  cache.ts  figure.ts
                 categories/  chair.ts  bed.ts  rug.ts  table.ts  shelf.ts  plant.ts  sofa.ts
    themes/      index.ts  manor.ts  lodge.ts
    scene/       GameScene.svelte  Board.svelte  Room.svelte  ObjectMesh.svelte
                 Figure.svelte  CameraRig.svelte  Lighting.svelte  PostFX.svelte
    hud/         SuspectTray.svelte  Notebook.svelte  StatusBar.svelte  CaseIntro.svelte
    state/       game.svelte.ts
  routes/
    +layout.ts             (ssr = false)
    +page.svelte           (title screen → random seed)
    case/[seed]/+page.svelte
    lookdev/+page.svelte   (golden room, Phase 1)
    lab/+page.svelte       (asset gallery + silhouette checks, dev only)
```

**Done when:** `npm run dev` shows a Threlte `<Canvas>` with an orthographic camera looking at a single cube.

---

## Phase 1 — Look development: the "golden room"

Before any game logic, build one small diorama by hand at final quality. It answers "what does this game look like?" and fixes the style values that every later generator must follow. Nothing here is procedural yet: every size and color is hard-coded.

### Mood board first

Collect 10–20 reference images: dollhouse and miniature photography, tilt-shift photos, wooden toy furniture, painted figurines, cozy puzzle games. Pick the 3 that best define "the look" and keep them open while you work.

### What to build (`routes/lookdev/+page.svelte`)

- **The board:** one 5×5 dollhouse floor, e.g. a library and a small bedroom joined by a door, sitting on a dark wooden tabletop.
- **Furniture, one of each, built by hand:** chair, sofa, table, bookshelf, rug, bed, potted plant, lamp.
- **Figures:** 3–4 peg figurines with different hats and colors: one sitting in the chair, one standing, one as the victim lying on the rug (a chalk outline is a nice touch).
- **The house:** low cutaway walls with wallpaper, a wooden floor, a window with light falling through, a few decor props (books, candles, a portrait frame).
- **Camera:** the isometric orthographic rig from Phase 3, built here first: rotate in 90° steps, zoom.
- **The full look:** lighting setup, soft shadows, ambient occlusion, tilt-shift, outlines, color grade, grain and vignette.

### Style switchboard

Add a debug panel (Tweakpane) to compare options live, and save screenshots of each variant:

| Choice | Options to try |
|---|---|
| World material | painted wood · matte clay · felt and paper |
| Edges | bevel size; outline on/off and thickness |
| Color | theme hue, overall saturation, light/dark contrast |
| Light | candlelit night · overcast day · golden hour |
| Tilt-shift | blur strength, width of the sharp band |
| Figures | head size; simple peg vs. jointed doll |

### Readability checks, from day one

- **Silhouette mode:** everything black on white. Can you still name every object?
- **Grayscale mode:** do the suspects still stand out from the furniture?
- **Phone size:** check the scene in a small browser window.

### What this phase produces for later phases

- The values in `assets/style.ts`: bevel, minimum thickness, roughness, proportions. Locked from here on.
- Palette role ranges (lightness and saturation per role). Locked.
- Lighting and post-processing presets (`Lighting.svelte`, `PostFX.svelte`).
- One reference outline per furniture category, used later by the `/lab` silhouette check.
- 3–5 reference screenshots: the target every generated case is compared against.
- The hand-built objects become the default preset of each generator in Phase 5.

**Done when:** you have a screenshot you'd happily put on a store page, and the values above are written into code.

---

## Phase 2 — Case data model and rules

### Rules for our game

1. An N×N grid (N = 5–9), divided into rooms.
2. N people: N−1 suspects plus 1 victim.
3. Each row and each column holds exactly one person.
4. People stand only on **occupiable** tiles: empty floor, chair, sofa, bed or rug. Never on blocking furniture (table, shelf, plant…).
5. The murderer is the only suspect **alone in a room with the victim**. The victim's room holds exactly 2 people.
6. Every clue is true in the solution, and the clue set has exactly one solution.

### Core types (`case/types.ts`)

```ts
export type Vec = { x: number; y: number };           // x = column, y = row
export type CategoryId =
  'chair' | 'sofa' | 'bed' | 'rug' | 'table' | 'shelf' | 'plant';

export interface ObjectInstance {
  id: string;
  category: CategoryId;
  params: Record<string, number | string>;   // filled in by asset generator (phase 5)
  rotation: 0 | 1 | 2 | 3;                   // quarter turns
}

export interface Cell { pos: Vec; roomId: string; object?: ObjectInstance }

export interface Room {
  id: string;
  type: string;           // 'library', 'kitchen'… from the theme
  label: string;          // 'Library'
  cells: Vec[];
  doors: { a: Vec; b: Vec }[];
}

export interface Person {
  id: string;
  name: string;
  job: string;
  role: 'suspect' | 'victim';
  look: { hue: number; hat: string; pattern: string };
}

export type ClueKind =
  | { kind: 'inRoom'; roomType: string }
  | { kind: 'notInRoom'; roomType: string }
  | { kind: 'onObject'; category: CategoryId }
  | { kind: 'notOnObject'; category: CategoryId }
  | { kind: 'besideObject'; category: CategoryId }   // orthogonally adjacent
  | { kind: 'inRow'; row: number }
  | { kind: 'inCol'; col: number }
  | { kind: 'sameRoomAs'; other: string }
  | { kind: 'northOf'; other: string };              // smaller row index

export type Clue = ClueKind & { id: string; personId: string; text: string };

export interface CaseDef {
  seed: string;
  size: number;
  themeId: string;
  rooms: Room[];
  cells: Cell[][];                   // [row][col]
  people: Person[];
  clues: Clue[];
  solution: Record<string, Vec>;     // personId → cell
  murdererId: string;
  difficulty?: number;
}
```

### Seeded RNG (`case/rng.ts`)

Everything random flows through one seeded RNG, so a seed always reproduces the same case: layout, clues, models and colors.

```ts
export function rngFromSeed(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  const next = () => {                           // mulberry32
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(arr: T[]) => arr[Math.floor(next() * arr.length)],
    shuffle: <T>(arr: T[]) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    fork: (label: string) => rngFromSeed(seed + ':' + label), // independent streams
  };
}
```

Use `fork('layout')`, `fork('assets')` and so on, so changing the asset code doesn't change which puzzle a seed produces.

### Rules validator (`case/rules.ts`)

```ts
export function validate(c: CaseDef, placement: Record<string, Vec>): {
  complete: boolean;
  violations: { personId?: string; rule: string; cells?: Vec[] }[];
  murdererId?: string;
}
```

It checks row/column uniqueness, occupiable tiles, every clue, and the victim-room rule. Return violations with cells, so the HUD can light them up.

### Hand-written case

Write `cases/hand-01.json`: a 5×5 manor with 4 rooms, 5 people and about 6 clues. Solve it on paper first.

**Done when:** Vitest tests pass for a correct placement, each kind of violation, and every clue kind.

---

## Phase 3 — World and HUD (placeholder art)

### Scene

- **Camera (`CameraRig.svelte`):** a `T.OrthographicCamera` with `makeDefault`, at the classic isometric angle (azimuth 45°, elevation ≈ 35.26°). Rotate in 90° steps (Q/E keys and HUD buttons), tweened with `svelte/motion`. Zoom with wheel/pinch, clamped. No free orbit.
- **Board:** 1 tile = 1 world unit. Floor tiles are thin boxes colored per room. Walls are low (≈0.5 units) on room borders, with gaps for doors. Fade the walls nearest the camera (dollhouse cutaway).
- **Objects (placeholder):** one box per category with a fixed size and color (chair = small cube with a tall back slab, table = flat wide box…). Even placeholders keep a distinct outline per category.
- **People:** a capsule plus a sphere, colored by `look.hue`.
- **Picking:** `interactivity()` from `@threlte/extras`, with `onclick` / `onpointerenter` on tiles and figures.

### Game state (`state/game.svelte.ts`)

```ts
export class Game {
  case = $state<CaseDef | null>(null);
  placement = $state<Record<string, Vec>>({});
  selectedPersonId = $state<string | null>(null);
  hoverCell = $state<Vec | null>(null);
  result = $derived(this.case ? validate(this.case, this.placement) : null);

  place(personId: string, cell: Vec) { /* move or swap */ }
  clear(personId: string) { /* back to tray */ }
}
```

### HUD (plain Svelte over the canvas)

- **SuspectTray:** portrait cards. Click one to select it, then click a tile to place. Click a placed figure to pick it up again.
- **Notebook:** clues grouped per person. Check them off manually. Clues the current placement breaks show in red.
- **StatusBar:** case name, seed, rotate buttons, "New case", and **Accuse** (enabled when the placement is complete and valid).
- **Feedback:** when a tile is hovered, highlight its row, column and room. On conflict, tint the row/column red.

**Done when:** you can solve `hand-01.json` start to finish in the browser and get a win screen naming the murderer.

---

## Phase 4 — Level generation

Pipeline (in `gen/generate.ts`, run in a Web Worker so the UI never freezes):

```
seed → theme → layout → furnish → solution → candidate clues → minimize → grade → CaseDef
```

### 4.1 Layout (`layout.ts`)

- Room count ≈ N−1 … N+1.
- Region growing: drop K random seed cells, then grow rooms one cell at a time from random frontier cells until the grid is full.
- Reject and retry if any room has fewer than 2 cells or more than 2N.
- Assign room types from the theme by size (big rooms → hall or ballroom, small rooms → pantry or study).
- Doors: build the room-adjacency graph, pick a random spanning tree plus 1–2 extra edges, and put one door on each shared wall. Doors are visual only.

### 4.2 Furnish (`furnish.ts`)

- Each theme room type has a recipe, e.g. `library: { shelf: [2,4], chair: [1,2], rug: [0,1], table: [0,1] }`.
- Put blocking objects along walls first (shelves, plants), then tables, then occupiable objects (chairs next to tables, beds against walls).
- Constraints: every row and every column must keep at least one occupiable cell. Aim for 40–60% occupiable cells overall, so clues have something to do.

### 4.3 Solution (`solution.ts`)

1. Find a random permutation (row → column) using only occupiable cells: shuffled backtracking over rows.
2. Find rooms holding exactly 2 people. If there are none, retry (new permutation or re-furnish).
3. Pick one such room: one person there is the victim, the other the murderer.
4. Assign people from the theme's name/job banks to the cells.

### 4.4 Solver (`case/solver.ts`)

```ts
export function countSolutions(c: CaseDef, clues: Clue[], limit = 2): number
```

- Each person's domain = occupiable cells that pass that person's single-person clues.
- Backtrack, always picking the person with the smallest domain next. Track used rows and columns as bitmasks.
- Check two-person clues (`sameRoomAs`, `northOf`) as soon as both people are placed.
- At a full assignment, check the victim-room rule (exactly 2 people in it).
- Stop at `limit`; only "0, 1 or many" matters. N ≤ 9 runs in milliseconds.

### 4.5 Clues (`clues.ts`)

1. **Generate candidates:** every clue that is true in the solution, for every person and every clue kind. Weight toward interesting kinds: object and room clues over row/column clues.
2. **Minimize:** shuffle, then try removing each clue; keep it removed if `countSolutions === 1` still holds. Prefer leaving each person at least one clue.
3. **Text:** templates per kind and category, using the category's phrase from the registry:
   - `onObject` + chair → "{name} was sitting on a chair."
   - `besideObject` + plant → "{name} was standing beside a potted plant."
   - `notInRoom` → "{name} never set foot in the {room}."
4. **Grade (POC):** count solver backtracks plus clue count as a rough difficulty. Later, write a human-style deduction grader that rates puzzles by which reasoning techniques they need.

### 4.6 Routing

- `/case/[seed]` generates in a worker and shows a "Setting the scene…" loader.
- The title screen picks a random seed. A "Daily case" seed is today's date.

**Done when:** 1,000 random seeds in a Vitest run each produce a valid case with exactly one solution. Log the timing and difficulty spread.

---

## Phase 5 — Asset generators

### 5.1 Style rules as code (`assets/style.ts`)

```ts
export const STYLE = {
  tile: 1,
  bevel: 0.035,          // every edge rounded by this, everywhere
  minThickness: 0.06,    // nothing thinner, so it stays readable from far away
  wallHeight: 0.5,
  roughness: 0.75,       // matte painted-wood look
  metalness: 0,
  chunkiness: 1.15,      // proportions slightly oversized
} as const;
```

The values are the ones locked in Phase 1. The rule: themes may **never** override `STYLE`. They only provide palettes, recipes and decoration.

### 5.2 Palette (`assets/palette.ts`)

Work in OKLCH with `culori`. Hue comes from the theme; lightness (L) and chroma (C) ranges are fixed per role:

| Role | L | C | Notes |
|---|---|---|---|
| floor | 0.35–0.45 | 0.02–0.06 | calm |
| wall | 0.55–0.68 | 0.02–0.07 | calm |
| decor | 0.45–0.60 | 0.03–0.08 | quieter than gameplay objects |
| furniture | 0.45–0.65 | 0.05–0.11 | mid tones |
| suspect | 0.65–0.80 | 0.12–0.18 | brightest; hues spread by golden angle |

Never tell suspects apart by color alone: each gets a unique hat and pattern too.

### 5.3 Category registry (`assets/registry.ts`)

```ts
export interface CategoryDef {
  id: CategoryId;
  occupiable: boolean;
  phrase: string;                 // used in clue text: 'sitting on a chair'
  footprint: 'tile';              // POC: everything fits one tile
  wallHugging?: boolean;
  generate(params: Params, ctx: GenCtx): THREE.Group;
  paramSpace(rng: Rng, theme: Theme): Params;   // random params, always within outline-safe ranges
}
```

**An outline that never changes per category.** Example, chair = seat + back (always the tallest part) + legs:

| Param | Range | Never |
|---|---|---|
| legStyle | straight · turned · splayed · sled | no legs |
| backShape | slat · solid · spindle · rounded | lower than 1.6 × seat height |
| seatHeight | 0.30–0.38 | — |
| padding | none · cushion · upholstered | — |
| width | 0.45–0.6 | wider than 0.7 (that's a sofa) |

Build from `RoundedBoxGeometry` (three/examples), `CylinderGeometry` and `LatheGeometry` (vases, lamp bases, turned legs). Keep to these few base shapes.

### 5.4 Materials (`assets/materials.ts`)

- `MeshStandardMaterial` with `STYLE.roughness`, colored by palette role.
- Procedural `CanvasTexture`s for the POC: wood stripes, fabric check, tiles, wallpaper damask. Pattern scale is tied to tile size. No photo textures.
- Later: move to TSL / node materials for patterns made in shaders.

### 5.5 Figures (`assets/figure.ts`)

- Peg body (lathe), sphere head, ~1.3× head-to-body ratio.
- Parts to swap: hat (top hat, bowler, cap, beret, bun, feathered hat, none), accessory (pipe, monocle, scarf, apron), pattern (plain, stripes, check).
- Unique hat per person within a case, checked by the generator.
- Pose variants: standing, sitting (on chair/sofa) or lying (bed), chosen from the occupied object's category.

### 5.6 Themes (`themes/*.ts`)

```ts
export const manor: Theme = {
  id: 'manor',
  name: 'Blackwood Manor',
  era: '1920s',
  hues: { floor: [30, 50], wall: [20, 140], furniture: [15, 45] },
  rooms: {
    library: { label: 'Library', size: [3, 6], recipe: { shelf: [2, 4], chair: [1, 2], rug: [0, 1] } },
    kitchen: { label: 'Kitchen', size: [3, 6], recipe: { table: [1, 2], chair: [0, 2], shelf: [1, 2] } },
    bedroom: { label: 'Bedroom', size: [2, 5], recipe: { bed: [1, 1], rug: [0, 1], plant: [0, 1] } },
    hall:    { label: 'Great Hall', size: [5, 12], recipe: { sofa: [1, 2], rug: [1, 2], plant: [1, 3] } },
  },
  decor: ['portraits', 'candles', 'books'],
  lighting: 'candlelit',
  names: { first: [...], last: [...] },
  jobs: ['butler', 'heiress', 'colonel', 'cook', 'gardener', 'solicitor'],
};
```

Add a second theme (ski lodge) early. Two themes show quickly whether the outline rules hold.

### 5.7 `/lab` route (dev tool, worth the time)

- A grid of 100 seeds per category, with theme and seed controls.
- A **silhouette mode** toggle: black on white from the game camera angle.
- An automatic check: render each generated object's silhouette offscreen and compare it to the category's reference outline (overlap ratio, IoU). Flag anything below the threshold.
- Cache: geometry keyed by `category + hash(params)`. Use `InstancedMesh` when the same object appears many times.

**Done when:** the placeholder boxes are replaced in-game, two themes look clearly different, and `/lab` shows no silhouette failures over 100 seeds per category.

---

## Phase 6 — Apply the look to every case

The look was decided in Phase 1. This phase makes it hold up across every seed and theme.

- **Lighting (`Lighting.svelte`), ported from the golden room, the same setup for every case:** a warm directional key light with soft shadows (PCF soft, tight shadow camera around the board), a cool hemisphere fill and subtle ambient. Themes only nudge color and intensity.
- **Post (`PostFX.svelte`):** `postprocessing` `EffectComposer` with SSAO or N8AO → TiltShiftEffect → outline / edge pass → color grade (one LUT family, one LUT per theme) → light grain and vignette. In Threlte, turn off auto-render and render the composer inside a `useTask`. Check the current Threlte docs for the exact API.
- **Tilt-shift tuning:** sharp band over the board's center, keyed to camera zoom so it never blurs a tile the player is focused on.
- **Background:** a dark table surface under the dollhouse, with a hint of the room beyond.
- **Regression screenshots:** Playwright captures fixed seeds × themes and compares them against saved images.

**Done when:** screenshots of three different seeds look like the same game, and like the golden room.

---

## Phase 7 — Story layer (stretch)

- **Case intro (`CaseIntro.svelte`):** a telegram or newspaper card with setting, guest list and victim. Templated from theme + case.
- **Clue skins:** each logic clue gets a delivery (testimony, physical evidence, document) and a templated line. Clues unlock by clicking objects and figures, then go into the Notebook.
- **Suspect personas:** motive and secret as flavor only. **They never affect the logic.**
- **Reveal:** replay the night with figures walking to their solved cells, lights dimming, and the victim's room spotlit.
- **Safety check:** every factual sentence in story text must map to a known clue, or come from a "flavor-only" template list. If you use an AI to polish wording, run the result through this check.

---

## Risks and open questions

- **Clue quality:** minimal clue sets can feel arbitrary. Try weighting toward object and room clues, and capping row/column clues at about 1 per case.
- **Difficulty:** counting solver backtracks is a weak proxy. Plan for a human-style technique grader.
- **Readability vs looks:** the silhouette check in `/lab` is the safeguard. Run it in CI.
- **Mobile performance:** tilt-shift + SSAO + outlines is heavy. Have a quality toggle from day one.
- **Threlte + SvelteKit 3 compatibility:** verify in phase 0.

# Glossary

Domain terms used in the [rules](rules.md), the [plan](plan.md), the backlog and the code. Code names are in `backticks`. Where rules.md and plan.md disagree, rules.md wins ([ADR 0004](decisions/0004-rules-sheet-supersedes-plan-rules.md)).

| Term | Meaning |
|------|---------|
| **Ambient effect** | A small, cheap, looping animation that belongs to a theme: a fire in the manor, tree lights in the lodge, blinking console lamps on the Aether station. Drawn over the cached house picture, seeded, switchable, off under reduced motion. Props mark where it goes with anchors. See [PBI-063](backlog/phases/P6-apply-the-look/PBI-063-ambient-animations-per-theme.md). |
| **Archetype / outline** | The fixed silhouette that makes a furniture or object kind recognizable, whatever its parameters. A chair is always seat + back (the tallest part) + legs. Each kind has one reference outline from the golden room; `/lab` compares generated models against it. |
| **Blocked cell** | A cell holding blocking furniture or an object. Nobody can stand there (rule 2). |
| **Blocking / standable** | Every furniture kind is one or the other ([ADR 0006](decisions/0006-furniture-marks-free-cells.md)). Standable: floor, rug, chair, sofa, bed. Blocking: table, bookshelf, cabinet, plant, lamp, appliances. Fixed data per kind; the board must show it at a glance. |
| **Case** | One complete puzzle: grid, rooms, furniture, objects, people, clues, solution and murderer. Type `CaseDef`. Either hand-written (`cases/hand-01.json`) or generated from a seed. |
| **Cell / tile** | One square of the N×N grid, 1 world unit wide. Named by column letter and row number (`A1`, `H8`); in code `Vec` (`x` = column, `y` = row, 0-based). "Cell" is the data, "tile" the thing you see; they're the same square. |
| **Clue** | A statement that is true in the solution, e.g. "Bas stood beside the cake." Usually about one suspect (its subject); the anonymous kind is about "someone in room X". Type `Clue`: a clue kind plus `id`, subject and display `text`. A case's clues together have exactly one solution. |
| **Clue card** | The HUD card showing one suspect's clues. |
| **Clue kind** | The logical shape of a clue. The full list is in [rules.md](rules.md#clue-kinds): position (`inRow`, `onCorner`, `notOnEdge`…), room (`inRoom`, `aloneInRoom`, `roomEmpty`, `besideRoom`…), object (`besideObject`, `besideObjectCount`…) and furniture (`onFurniture`, `besideFurniture`…) and relative (`sameRoomAs`, `relative`, `diagonalTo`…). |
| **Clue skin** | (P7) How a logic clue is delivered in the story: testimony, physical evidence or a document, with a templated line. The skin never changes the clue's logic. |
| **Decor** | Small visual props (books, candles, portraits) that dress a room. Never part of the logic. Not the same as objects. |
| **Difficulty** | A rough score for how hard a case is. In the POC: solver backtracks plus clue count. Later: a human-style grader that rates which deduction techniques are needed. |
| **Free cell** | A cell that isn't blocked: free floor or standable furniture. A person may stand there (rule 2). The plan called this "occupiable". |
| **Furniture** | Beds, chairs, sofas, rugs, tables, shelves, plants, lamps, and theme kinds. Each kind is standable or blocking, so furniture marks where people can stand; furniture clues name a kind ("sitting on a chair", "beside a bookshelf"). Placed per room type from the theme's recipes. Furniture kinds have generators and outlines (P5). |
| **Golden room** | The hand-built diorama from P1 (`/lookdev`) at final quality. It fixes the art direction and is the visual target every generated case is compared against. |
| **Murderer** | The only suspect in the same room as the victim (rule 5). |
| **Notes grid** | A blank copy of the board where the player puts a cross where someone can't stand, or the first letter of a name. Part of the P3 HUD. |
| **Object** | A small named prop on one cell (the cake, the book, the running shirt), placed on blocking furniture or standing alone as a blocking item. Its cell is blocked, clues refer to it ("beside the cake"), and each appears once per case. Shown in an object legend. Dutch: *voorwerp*. |
| **Palette role** | A slot in the color scheme (`floor`, `wall`, `decor`, `furniture`, `suspect`, plus any role P1 adds for objects) with fixed OKLCH lightness and chroma ranges. Themes pick the hue; the role fixes how light and saturated it is. Locked in P1. |
| **Parameters** | The values a generator varies within a kind (`params`), e.g. a chair's leg style, back shape, seat height. Always within outline-safe ranges. |
| **Placement** | The player's current assignment of people to cells, possibly partial: `Record<personId, Vec>`. The validator checks a placement against the rules and clues. |
| **Outdoor area** | A room type outside the house (a garden's fir grove, pond or lawn): ground instead of floor, hedges or railings instead of walls, gates instead of doors. See [PBI-062](backlog/phases/P5-asset-generators/PBI-062-outdoor-areas-as-room-types.md) and Q-34. |
| **Room focus** | Lighting that warms the room the player is looking at (hovered, selected or zoomed in on) and dims the rest of the house a little. Tried in P1, built in P6. |
| **Room style** | One look for a room type (an office break room as a 1970s den or a terrazzo café): floor, walls, lighting, decor and the signature prop's variant, chosen per room from the seed. See [aesthetic layers](lookdev/aesthetic-layers.md) and [PBI-061](backlog/phases/P5-asset-generators/PBI-061-room-styles-within-a-room-type.md). |
| **Rule set** | A named list of board-rule predicates a case is played under: `default` (furniture and objects block) or `sheet` (only objects block). See [rules.md](rules.md#rule-sets). |
| **Room** | A connected group of cells with a type (`library`, `kitchen`…) from the theme, a **name** and doors to neighboring rooms. Doors are visual only. |
| **Room name** | A room's display name (`Room.label`, e.g. "Kitchen", "Great Hall"). Unique within a case, shown on the board inside the room, and how clues and the HUD refer to the room. See [open-questions.md](backlog/open-questions.md), Q-09. |
| **Seam** | The public boundary of a system: its `index.ts` and the plain data that crosses it. Systems interact only at seams. See [architecture.md](architecture.md#seams). |
| **Seed** | A string that reproduces a whole case: layout, people, clues, models and colors. Each subsystem forks its own RNG stream from it. See [ADR 0003](decisions/0003-seeded-determinism.md). |
| **Signature prop** | The one piece that names a room type at a glance from the main view and from Top (the lodge's lit tree, the control deck's console bank). See [PBI-064](backlog/phases/P5-asset-generators/PBI-064-signature-props-per-room-type.md). |
| **Solution** | The one placement that satisfies every rule and every clue: `solution: Record<personId, Vec>`. |
| **Solver** | `countSolutions` in `case/solver.ts`: counts solutions of a case under a clue set, stopping at a limit (usually 2). Only "0, 1 or many" matters. |
| **`STYLE`** | The locked art constants in `assets/style.ts`: tile size, bevel, minimum thickness, wall height, roughness, metalness, chunkiness. Fixed in P1; themes never override it; changes need an ADR. |
| **System** | A self-contained folder in `src/lib/` with one job (`shared`, `case`, `themes`, `gen`, `worker`, `assets`, `state`, `scene`, `hud`). See [architecture.md](architecture.md#systems). |
| **Suspect** | One of the N−1 people who aren't the victim. One of them is the murderer. "Someone" in a clue always means a suspect. |
| **Theme** | A setting (manor, ski lodge…): hue ranges, room types with names, size ranges and furniture recipes, an object bank, decor, lighting, name and job banks. Themes never override `STYLE`. |
| **Theme family** | Two or more themes that share one set of room types and differ in styles and dressing (the Victorian office with modern tech and the 1980s mainframe office). A note in PBI-061. |
| **Uniqueness** | The property that a case's clues allow exactly one solution: `countSolutions(case, clues) === 1`. Every case must have it. |
| **Victim** | The one person who isn't a suspect. Has no clues and lies on the last free cell; counts for rule 1 and for room clues ("nobody", "the only one"). |

## Visual asset testing

Terms from [visual-asset-testing.md](conventions/visual-asset-testing.md).

| Term | Meaning |
|------|---------|
| **Anchor / reference asset** | An approved asset placed in a contact sheet (labelled `REF`) so the judge compares new assets against a known-good example. |
| **Contact sheet** | A grid of rendered assets from one batch, at most 4 × 4 cells, each labelled with its asset id. What the judge reads. Also called an asset grid. |
| **Decoy** | A deliberately wrong asset (other style, wrong angle, wrong line thickness) mixed into a contact sheet to test that the judge catches it. |
| **Deterministic check** | A visual test a program can decide on its own: visual regression, dimensions, transparency, palette, pivot and ground line, polycount, file names, silhouette overlap. Runs in code and CI, never through a vision model. |
| **Golden image** | An approved render that later renders of the same asset must match (within a tolerance). Becomes golden only after human approval. |
| **Render setup** | The fixed way every asset is rendered: the same views (front, side, back, three-quarter, game camera), lighting, background, scale reference and resolution. |
| **Rubric** | The fixed, written list of criteria the judge scores each asset on, with what pass and fail look like. |
| **Turnaround sheet** | One image per asset showing all views of the render setup side by side, labelled with the asset id. |
| **Visual regression** | Comparing a new render against its golden image to catch unintended visual changes. |
| **Visual unit test** | Our name for the whole method: fixed renders of one asset or batch, deterministic checks, then the judge, then human approval. |
| **VLM-as-judge** | Using a vision-language model (here: Claude in the coding session) to judge what needs judgment (style, line thickness, light, readability, "same world") against a rubric, with a structured pass/fail verdict per criterion. |

Related terms used in the docs:

- **PBI:** product backlog item. See [backlog/README.md](backlog/README.md).
- **ADR:** architecture decision record. See [decisions/README.md](decisions/README.md).
- **Lookdev:** look development, the P1 work on the golden room.

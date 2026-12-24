# Open questions

Things the [plan](../plan.md) and the [rules](../rules.md) leave unclear. Each names the PBIs it affects and, where possible, a proposed answer that PBIs assume until it's decided. When a question is answered, move it to "Answered" with the date and the decision, and update the affected PBIs.

## Open

<a id="q-04"></a>
### Q-04 — Do mood-board images and lookdev screenshots go in the repo?
Reference images belong to others; screenshots are ours but add weight. **Affects:** PBI-007, PBI-013, PBI-014.
**Proposed:** commit links (not files) for references; commit our own screenshots under `docs/lookdev/`, compressed. Visual-test data (golden images, decoys, review verdicts) is ours too: commit it under `tests/visual/`, compressed; never commit `tests/visual/out/` ([visual asset testing](../conventions/visual-asset-testing.md#where-things-live)). **Affects also:** PBI-054, PBI-055, PBI-056.

<a id="q-05"></a>
### Q-05 — Which ambient occlusion implementation?
The plan says "SSAO or N8AO"; N8AO is the separate `n8ao` package, which isn't in the P0 install list. **Affects:** PBI-012, PBI-045.
**Proposed:** try N8AO first (add `n8ao` in PBI-012); fall back to `postprocessing`'s SSAO.
**SPIKE-002 round 2:** N8AO 2.1.2 works with the orthographic camera and looks cleaner than SSAO, at about 4 ms more per frame than SSAO (21.5 vs 17.1 ms at 1024×768 on a laptop); SSAO or off as lower quality tiers. Waiting for the owner.

<a id="q-06"></a>
### Q-06 — What language is in-game text in?
The rules sheet is Dutch; the plan, theme examples and clue templates are English. Clue text, room names, object names and the HUD depend on it. **Affects:** PBI-010, PBI-020, PBI-025, PBI-029, PBI-033, P7.
**Proposed:** English for the POC, with all player-facing strings in one place so Dutch can be added later.

<a id="q-07"></a>
### Q-07 — What happens to `/lookdev` after P1?
Keep it as a living visual reference (and screenshot test), or remove it? **Affects:** PBI-008, PBI-048.
Partly answered: it's dev-only, in `src/routes/(dev)/` behind a 404 guard ([ADR 0005](../decisions/0005-self-contained-systems.md)).
**Proposed:** keep it after P1 and include it in the P6 screenshot tests.

<a id="q-08"></a>
### Q-08 — Where does data that pure code needs live?
Clue text needs object and furniture phrases; the plan puts `phrase` and `occupiable` in `#lib/assets/registry.ts`, which imports Three.js, but `#lib/case` and `#lib/gen` must stay pure. Themes are read by the generator too. **Affects:** PBI-015, PBI-029, PBI-033, PBI-037.
**Proposed:** pure data (kinds, phrases, object banks) lives in the `case` or `themes` system and is exported from its `index.ts`; `assets` imports it, never the other way round ([architecture.md](../architecture.md#systems)).

<a id="q-09"></a>
### Q-09 — Room names: unique per case, and how do clues refer to rooms?
Partly answered: the owner asked for every room to have a name (2026-12-21), and the rules sheet's sample shows one unique name per room, displayed in the room. Still open: can two rooms of the same *type* appear in one case (e.g. two bedrooms with different names)? **Affects:** PBI-015, PBI-020, PBI-021, PBI-030, PBI-033.
**Proposed:** clues reference a room by id and show its unique name (`Room.label`); a case uses each room type at most once, so names never need disambiguating.
**Note (2026-12-22, SPIKE-002 round 5):** room styles ([PBI-061](phases/P5-asset-generators/PBI-061-room-styles-within-a-room-type.md)) give two rooms of one type their own look and name ("Blue Bedroom", "Nursery"), which would make repeating a type possible. **Affects also:** PBI-061.

<a id="q-12"></a>
### Q-12 — In P3, which route serves the hand-written case, and what does "New case" do?
The generator only arrives in P4. **Affects:** PBI-027.
**Proposed:** `/case/hand-01` loads the hand-written case; "New case" is hidden (or reloads hand-01) until PBI-035.

<a id="q-13"></a>
### Q-13 — How are clue kinds balanced?
The plan suggests weighting toward object and room clues and capping row/column clues at about 1 per case; the rules sheet adds many position kinds (corner, edge, "row 3 or 5"). **Affects:** PBI-033.
**Proposed:** weights per kind in one table; at most 1 plain `inRow`/`inCol` clue per case; tune after looking at 50 generated cases.

<a id="q-14"></a>
### Q-14 — Which date seeds the daily case?
Local date or UTC, and in what format? **Affects:** PBI-035.
**Proposed:** the player's local date as `YYYY-MM-DD`, prefixed (`daily-2026-12-21`), so it never collides with random seeds.

<a id="q-15"></a>
### Q-15 — Is deployment in scope for the POC?
The plan uses `adapter-static` but names no host. **Affects:** no PBI yet (would be new).
**Proposed:** out of scope until P3's playable POC exists; then add a PBI if wanted.

<a id="q-16"></a>
### Q-16 — What do "above", "left of" and "the very top" mean when the 3D board is rotated?
The rules use rows and columns ("above" = smaller row number). The camera rotates in 90° steps, so after a turn, row 1 may no longer be at the top of the screen. **Affects:** PBI-008, PBI-010, PBI-019, PBI-021, PBI-033.
**Proposed:** directions always mean grid directions; row and column labels stay on the board edges and rotate with it, so "above" means "towards row 1" in every view. Revisit if playtests confuse people (e.g. limit rotation or use compass words).

<a id="q-17"></a>
### Q-17 — Does the player place the victim, and does the victim have a name?
The rules sheet: the victim has no clues and lies on the last free cell; its sample shows the victim as an unnamed marker. The plan's people list gives the victim a name, job and look. **Affects:** PBI-011, PBI-017, PBI-023, PBI-024, PBI-027, PBI-049.
**Proposed:** the victim appears automatically on the last free cell once all suspects are placed; it has a name for the story layer, but the puzzle never needs it.

<a id="q-18"></a>
### Q-18 — May the solver use the victim-room rule to deduce?
The rules sheet says "you never need to guess: every step follows from the clues", and treats "the only suspect in the victim's room is the murderer" as the conclusion. If the solver counts the victim-room rule as a constraint, some cases would only be unique *because of* it. **Affects:** PBI-017, PBI-020, PBI-028, PBI-032.
**Proposed:** uniqueness must hold from rules 1–4 and the clues alone; the generator separately guarantees exactly one suspect in the victim's room.

<a id="q-19"></a>
### Q-19 — How many objects and blocked cells does a case have?
With [ADR 0006](../decisions/0006-furniture-marks-free-cells.md), blocking furniture blocks cells too, so the plan's "40–60% occupiable" target applies again, as free cells. The rules sheet's 8×8 sample has 7 objects, all different, spread over the rooms. **Affects:** PBI-015, PBI-029, PBI-031.
**Proposed:** 40–60% free cells overall (tune after playtests); about N−1 objects per case, each unique, from the theme's object bank, as props on blocking furniture; at most one or two per room.
A second sample board from the owner (2026-12-21, 6×6 office) agrees: 5 circled objects (a tent, a dress, a book, a running shirt, a plant), all different, on furniture-filled rooms, with some rooms having none.

<a id="q-21"></a>
### Q-21 — Is there a progression of cases?
The rules sheet says "the cases get harder" (a numbered series in a booklet). The plan only has random seeds and a daily case. **Affects:** no PBI yet (would be new, after P4).
**Proposed:** out of scope for the POC; difficulty grading (PBI-034) makes it possible later.

<a id="q-22"></a>
### Q-22 — Which clue kinds can have an anonymous subject ("someone in the kitchen")?
The rules sheet shows one example ("Someone in the kitchen stood exactly one row above Tom") and says "someone" is always a suspect. **Affects:** PBI-015, PBI-019, PBI-025, PBI-033.
**Proposed:** only `relative` clues, as in the sheet; such a clue is shown on the named person's card.

<a id="q-25"></a>
### Q-25 — P5 now has 13 PBIs: keep it, or split the phase?
Visual asset testing added three PBIs (PBI-054 to PBI-056) to P5, and PBI-059 and PBI-060 two more, above the 3–8 per phase the backlog aims for. **Affects:** P5, PBI-054 to PBI-056.
**Proposed:** keep them in P5, before the generators (they need PBI-037's registry, and every generator depends on them). Alternative: a separate "asset QA" phase between P4 and P5, which would renumber nothing but break the "phases match the plan" convention. **Owner to decide.**
**Note (2026-12-22, SPIKE-002 round 5):** room styles, outdoor areas and signature props (PBI-061, PBI-062, PBI-064) bring P5 to 16 drafts. A split into an asset pipeline phase and a theme content phase (themes, styles, signature props) now looks more natural than an asset QA phase.

<a id="q-26"></a>
### Q-26 — Fix the render setup and first references in P1, or wait until P5?
The method needs approved reference assets and golden images. The golden room's hand-built pieces are the natural first ones, but the automated sheets only arrive in P5. **Affects:** PBI-014, PBI-054.
**Proposed (already in PBI-014):** fix the render setup and render, by hand, a turnaround of each hand-built piece in P1, approved by the owner; P5 automates the same setup. This made PBI-014 size L. **Owner to decide.**

<a id="q-27"></a>
### Q-27 — Who sets the visual-test thresholds?
Pixel-diff tolerance, polycount budget per kind, and the silhouette IoU minimum aren't in the plan. They're QA settings, not `STYLE`. **Affects:** PBI-042, PBI-055.
**Proposed:** PBI-055 derives first values from the P1 hand-built pieces (e.g. budget = 1.5 × the hand-built piece's triangles) and records them in one QA config; changing them later is a normal reviewed commit, no ADR.

<a id="q-28"></a>
### Q-28 — How are sheets rendered headlessly, and is the judge automated?
WebGL needs a browser, and "Claude reads the grid" can mean the coding session or an API call in CI. **Affects:** PBI-054, PBI-056.
**Proposed:** `tools/asset-qa/` drives a `(dev)/lab` view with Playwright (headless Chromium) and saves PNGs. The judge is Claude in the coding session reading the sheets; automating it through the Claude API (cost, keys, CI) is a later decision.

<a id="q-30"></a>
### Q-30 — What puts a room "in focus" for the room-focus lighting?
Hover, a click on the room or its name, zooming in, or the room the camera is centered on? And does focus follow the selected suspect's hovered cell? **Affects:** PBI-013, PBI-057.
**Proposed:** try hover (after a short delay, so sweeping the mouse doesn't flicker) and zoom-in in the P1 experiment; keep whichever feels calm. A selected room stays in focus until you select another or click outside.

<a id="q-31"></a>
### Q-31 — Free camera orbit in the game, or only in the dev views?
In SPIKE-002 the owner asked for free orbit (all the way round, limited tilt), zoom, and Top / Iso / Side presets. [PBI-008](phases/P1-look-development/PBI-008-lookdev-route-camera-and-room-shell.md) says isometric with 90° turns and "no free orbit". Free orbit also means the cutaway walls and the row and column labels must follow any angle, not just four. **Affects:** PBI-008, PBI-010, PBI-021, PBI-024 (tile picking at any angle).
**Proposed:** free orbit everywhere, with the tilt limited between top-down and about 80°, eased Top / Iso / Side presets, and Q/E for 90° turns; walls nearest the camera fold down and labels follow the edges facing the camera.

<a id="q-32"></a>
### Q-32 — Which themes must the POC prove the asset layers with?
[PBI-059](phases/P5-asset-generators/PBI-059-spec-driven-asset-builder-with-theme-kits.md) splits assets into a global game aesthetic, theme kits with modifier chains, and kind prototypes. The plan has two close themes (manor, ski lodge); a theme in very different territory (a space station) would test whether the layers really hold. **Affects:** PBI-036, PBI-059, P5 size.
**Proposed:** manor and ski lodge as planned; office plus one far theme (snow or space) only as a contact-sheet proof for the bookshelf, not full themes. **Owner to decide.**

<a id="q-33"></a>
### Q-33 — Generate assets live in the game, or bake them into files?
[PBI-059](phases/P5-asset-generators/PBI-059-spec-driven-asset-builder-with-theme-kits.md) and the `amandelbrot` CLI ([PBI-060](phases/P5-asset-generators/PBI-060-amandelbrot-asset-cli.md)) can either share one builder that the game runs at load time, or the CLI can bake glTF files the game loads. **Affects:** PBI-037, PBI-043, PBI-059, PBI-060, load time.
**Proposed:** live: assets are small, every seed should look different, and one shared builder means the tool and the game never drift apart; cache geometry per kind and parameters (PBI-037). Bake only if load time on a phone proves too slow. **Owner to decide.**

<a id="q-34"></a>
### Q-34 — Does an outdoor area count as a room for the rules and clues?
SPIKE-002's Christmas garden splits the board into outdoor areas (a fir grove, a glasshouse, a frozen pond, a lawn) behind low hedges and railings. [PBI-062](phases/P5-asset-generators/PBI-062-outdoor-areas-as-room-types.md) makes outdoor areas room types. Open: do they count as rooms for rule 5 (the murderer is the only suspect in the victim's room), "beside" (rule 3) and the room clues; do hedges and railings count as walls; may a board mix indoor rooms and outdoor areas, and if so, where may the outdoor areas go? **Affects:** PBI-062, PBI-030, PBI-033 (clue text), [rules.md](../rules.md).
**Proposed:** an outdoor area is a room for every rule and clue; hedges, railings and low walls are walls; gates are doors (visual only). Nothing in the logic changes, only the look and the clue preposition ("by the pond", "on the lawn"). A board is either all indoors, all outdoors, or keeps its outdoor areas on the board's edge. **Owner to decide.**

<a id="q-35"></a>
### Q-35 — May rooms and areas be L-shaped, or only rectangles?
The owner wants rooms and areas to vary in their x × y shape (2026-12-22). Region growing (plan §4.1) makes irregular rooms; the spike's houses only had four rectangles. Non-rectangular rooms read less clearly as a dollhouse and need inner wall corners and smarter furnishing; rectangles of many sizes and aspect ratios may already give enough variety. **Affects:** PBI-030, PBI-031, PBI-059, PBI-061, PBI-062.
**Proposed:** rectangles of many sizes and aspect ratios first (1×2 up to 3×4 on a 5×5 board), plus L-shapes as a rarer option once the builder handles inner corners; outdoor areas may be free shapes since hedges bend easily. **Owner to decide.**

<a id="q-36"></a>
### Q-36 — Is first person a full way to play, or a mode for searching?
SPIKE-003 advised a doll's-eye peek, not walking; with ceilings and a quicker pace the owner liked walking, SPIKE-005 added holding and placing dolls, and SPIKE-007 tunes a first-person HUD (minimap, quick picker). A full way to play means every action (placing, notes, accusing) works in both views, and every theme needs ceilings and close-up quality. **Affects:** [game-loop.md](../design/game-loop.md), PBI-008, PBI-024, the proposed first-person and ceilings PBIs.
**Proposed:** the orbit view stays the main view and the only one needed to solve; first person is a full mode for searching and placing, but notes and the accusation stay in the journal, which both views share. Decide after the owner has played SPIKE-007. **Owner to decide.**

<a id="q-37"></a>
### Q-37 — Keep the dolls at about twice furniture scale?
The dolls are about 1.1 units tall against walls of 0.95 and door heads of 0.7 (SPIKE-003). From above it reads as toys in a dollhouse; in first person a true doll's-eye camera looks over the walls. **Affects:** PBI-011, PBI-041, the proposed first-person PBI.
**Proposed:** keep the toy scale (it is part of the charm and the readability from above) and keep the first-person eye at furniture scale (about 0.55), as SPIKE-003 did. **Owner to decide.**

<a id="q-38"></a>
### Q-38 — Does the game show broken clues live?
PBI-025 shows a clue in red as soon as the placement breaks it. That lets players drag dolls until nothing is red, which skips the deduction. **Affects:** PBI-025, PBI-027, [game-loop.md](../design/game-loop.md).
**Proposed:** row and column clashes and blocked cells show live; broken clues only on request (a "check" that counts as a hint); a setting may turn live clue checks on for players who want it. **Owner to decide.**

<a id="q-39"></a>
### Q-39 — Is there a fail state for mistakes?
Options: no fail state; a limited number of wrong accusations; a star rating. **Affects:** PBI-027, [game-loop.md](../design/game-loop.md).
**Proposed:** no fail state. Accuse is enabled only on a complete placement with no clashes; a quiet star rating per case rewards solving without hints, the case file or clue checks. **Owner to decide.**

<a id="q-40"></a>
### Q-40 — How do the dolls and the owner speak?
Options: a toy babble with text bubbles; lines generated once at build time with a neural voice (the recurring cast makes names finite) and shipped as files with a toy filter; recorded lines. Steam requires AI-generated content to be disclosed, and some players dislike AI voices. **Affects:** proposed sound and scene PBIs.
**Proposed:** prototype both the babble and build-time generated lines in a short spike, and pick by ear. **Owner to decide.**

<a id="q-41"></a>
### Q-41 — What does the game cost, and what is free?
**Affects:** the Steam plan in [game-loop.md](../design/game-loop.md).
**Proposed:** the daily case free on the web; on Steam about $12.99–14.99 for the campaign, endless cases, all themes and photo mode; new theme books free at first, paid later. Revisit after Next Fest. **Owner to decide.**

<a id="q-42"></a>
### Q-42 — Where do notes live: on the board, in the journal, or both?
rules.md's notes grid takes crosses and initials. Notes on the board (chalk crosses, name tags) keep the thinking in the dollhouse; a grid page in the journal is clearer and works in first person. **Affects:** PBI-026, the proposed journal PBI.
**Proposed:** both, mirrored: mark cells on the board in the orbit view, and see and edit the same notes on a grid page in the journal. **Owner to decide.**

<a id="q-43"></a>
### Q-43 — Details of the clue-found moment
From SPIKE-006: should a suspect with only one clue get the tier-2 flourish? Does the climbing motif span the case (7 steps) or the whole chapter? Do meta-mystery finds get a different, smaller reward? **Affects:** the proposed clue-found moment PBI.
**Proposed:** tier 2 only for suspects with two or more clues; the motif spans the case; meta-mystery finds get a smaller, different chime. **Owner to decide.**

<a id="q-44"></a>
### Q-44 — Do players need a hint to turn papers over?
SPIKE-004 guesses about half of players discover writing on the back without one. **Affects:** the proposed inspect and journal PBIs.
**Proposed:** test on a fresh player with `?hint=none`; meanwhile the tutorial's first back-side clue teaches it, and the journal's "1 of 2" tally is the hint. **Owner to decide after the test.**

<a id="q-45"></a>
### Q-45 — Does the campaign and retention work get its own phase?
The campaign (books, chapters from curated seeds, recurring cast, meta-mystery), the daily case with sharing, and photo mode have no phase; P7 is a stretch and already holds the story layer. **Affects:** P7, the proposed campaign, daily and photo-mode PBIs.
**Proposed:** a new phase P8 "Campaign and release" after P7, holding the campaign, daily case, photo mode, demo and Steam page work. **Owner to decide.**

## Answered

<a id="q-02"></a>
### Q-02 — Which Node.js version, and how do we run TypeScript scripts? — answered 2026-12-21
**Answer (owner accepted the proposal):** the current Node LTS, Node 26 (26.15.1 installed via Chocolatey on 2026-12-21), pinned in `.nvmrc`; Yarn 4 via Corepack; `tools/**/*.ts` run with Node's built-in type stripping, falling back to `tsx` if that's not enough. Node 25+ no longer bundles Corepack, so setup and CI install it first (`npm i -g corepack`, the only npm call). On the dev machine Node needs `NODE_USE_SYSTEM_CA=1` (set machine-wide) because the network re-signs TLS. **Affects:** PBI-002, PBI-004, PBI-006.

<a id="q-03"></a>
### Q-03 — Where does the app live, and what's the package called? — answered 2026-12-21
**Answer (owner accepted the proposal):** the app is scaffolded into the repo root; the package is `dolldoku`; "Dollhouse Doku" is the working title. **Affects:** PBI-002.

<a id="q-01"></a>
### Q-01 — Does Threlte support SvelteKit 3 and Vite 8? — answered 2026-12-21
**Answer:** yes, on the latest releases with no pins ([SPIKE-001](phases/P0-project-setup/SPIKE-001-threlte-sveltekit3-vite8-compat.md)): Kit 3.5, Svelte 5.63, Vite 8.4, `@threlte/core` 8.7, `@threlte/extras` 9.25, three 0.187. The one constraint is that `postprocessing` 6.39 needs three below 0.188. **Affects:** PBI-002, PBI-005, all of P1.

<a id="q-10"></a>
### Q-10 — Does "beside" count through a wall? — answered 2026-12-21
**Answer:** no. "Beside" is orthogonal and in the same room; diagonal and through-wall don't count (rules sheet, rule 3; [rules.md](../rules.md)). "Diagonally beside" is also same-room only. **Affects:** PBI-019, PBI-033.

<a id="q-11"></a>
### Q-11 — How are rows and columns labelled? — answered 2026-12-21
**Answer:** columns are letters (A, B, C…), rows are numbers (1, 2, 3…), row 1 at the top; cells are named like `A1` (rules sheet; [rules.md](../rules.md#board)). **Affects:** PBI-010, PBI-015, PBI-021, PBI-033.

<a id="q-23"></a>
### Q-23 — Which rules does the game follow: the plan's or the rules sheet's? — answered 2026-12-21
**Answer:** the rules sheet, written up as [rules.md](../rules.md); only objects block, furniture is decoration you can stand on, and the HUD gets a notes grid. Decided by the owner; recorded in [ADR 0004](../decisions/0004-rules-sheet-supersedes-plan-rules.md). Later partly changed by [Q-29](#q-29) and [ADR 0006](../decisions/0006-furniture-marks-free-cells.md). **Affects:** P1–P5.

<a id="q-24"></a>
### Q-24 — Is the golden room's lamp a category? — answered 2026-12-21
**Answer:** it's a furniture kind with a generator (PBI-040). Since [ADR 0006](../decisions/0006-furniture-marks-free-cells.md) it's blocking furniture: nobody stands on a lamp's cell. **Affects:** PBI-009, PBI-040.

<a id="q-20"></a>
### Q-20 — How does a figure look on a table, shelf or plant cell? — answered 2026-12-21
**Answer:** it never does. With [ADR 0006](../decisions/0006-furniture-marks-free-cells.md), tables, shelves and plants are blocking; figures only sit on chairs and sofas, lie on beds, and stand on rugs and floor. **Affects:** PBI-009, PBI-011, PBI-022, PBI-031, PBI-040, PBI-041.

<a id="q-29"></a>
### Q-29 — Make the game rules configurable as combinable predicates? — answered 2026-12-21
**Answer:** yes ([ADR 0006](../decisions/0006-furniture-marks-free-cells.md)). Every board rule and clue is a named predicate over a case and a placement (`satisfied | broken | open`); a rule set is a list of board-rule predicates that the case names. The owner's change of mind becomes the `default` rule set: furniture is standable or blocking and marks the free cells, and named objects are props on blocking furniture that anchor clues. The rules sheet's version stays available as the `sheet` rule set. Rule sets are per case for now. **Affects:** PBI-015, PBI-017 to PBI-020, PBI-028, PBI-031, PBI-033, [rules.md](../rules.md).

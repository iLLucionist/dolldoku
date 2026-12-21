# Open questions

Things the [plan](../plan.md) and the [rules](../rules.md) leave unclear. Each names the PBIs it affects and, where possible, a proposed answer that PBIs assume until it's decided. When a question is answered, move it to "Answered" with the date and the decision, and update the affected PBIs.

## Open

<a id="q-01"></a>
### Q-01 — Does Threlte support SvelteKit 3 and Vite 8?
The plan flags this as unverified. **Affects:** SPIKE-001, PBI-002, PBI-005, all of P1.
**Proposed:** answered by [SPIKE-001](phases/P0-project-setup/SPIKE-001-threlte-sveltekit3-vite8-compat.md); pin versions if needed.

<a id="q-02"></a>
### Q-02 — Which Node.js version, and how do we run TypeScript scripts?
Node.js isn't installed on the dev machine (checked 2026-12-21). CI and `tools/tracker/` need a fixed version. **Affects:** PBI-002, PBI-004, PBI-006.
**Proposed:** current Node LTS, pinned in `.nvmrc`; Yarn 4 via Corepack (decided: Yarn, 2026-12-21); run `tools/**/*.ts` with Node's built-in type stripping, falling back to `tsx` if that's not enough.

<a id="q-03"></a>
### Q-03 — Where does the app live, and what's the package called?
The plan runs `npx sv create dollhouse-detective`, which makes a subfolder; this repo is `dolldoku` with docs at the root. The setup prompt calls the game "Dollhouse Doku", the plan "Dollhouse Detective". **Affects:** PBI-002.
**Proposed:** scaffold into the repo root; package name `dolldoku`; "Dollhouse Doku" as the working title.

<a id="q-04"></a>
### Q-04 — Do mood-board images and lookdev screenshots go in the repo?
Reference images belong to others; screenshots are ours but add weight. **Affects:** PBI-007, PBI-013, PBI-014.
**Proposed:** commit links (not files) for references; commit our own screenshots under `docs/lookdev/`, compressed.

<a id="q-05"></a>
### Q-05 — Which ambient occlusion implementation?
The plan says "SSAO or N8AO"; N8AO is the separate `n8ao` package, which isn't in the P0 install list. **Affects:** PBI-012, PBI-045.
**Proposed:** try N8AO first (add `n8ao` in PBI-012); fall back to `postprocessing`'s SSAO.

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
### Q-19 — How many objects does a case have, and from which bank?
The plan's "40–60% occupiable" target no longer applies ([ADR 0004](../decisions/0004-rules-sheet-supersedes-plan-rules.md)). The rules sheet's 8×8 sample has 7 objects, all different, spread over the rooms. **Affects:** PBI-015, PBI-029, PBI-031.
**Proposed:** about N−1 objects per case, each unique, from the theme's object bank; at most one or two per room.

<a id="q-20"></a>
### Q-20 — How does a figure look on a table, shelf or plant cell?
People may stand on any furniture (rules sheet, rule 2), but a figure on top of a bookshelf looks odd. **Affects:** PBI-009, PBI-011, PBI-022, PBI-031, PBI-040, PBI-041.
**Proposed:** the decorator places tall furniture (shelves) against walls *between* cells or keeps it low; figures stand in front of or beside furniture on its cell. Settle the look in P1.

<a id="q-21"></a>
### Q-21 — Is there a progression of cases?
The rules sheet says "the cases get harder" (a numbered series in a booklet). The plan only has random seeds and a daily case. **Affects:** no PBI yet (would be new, after P4).
**Proposed:** out of scope for the POC; difficulty grading (PBI-034) makes it possible later.

<a id="q-22"></a>
### Q-22 — Which clue kinds can have an anonymous subject ("someone in the kitchen")?
The rules sheet shows one example ("Someone in the kitchen stood exactly one row above Tom") and says "someone" is always a suspect. **Affects:** PBI-015, PBI-019, PBI-025, PBI-033.
**Proposed:** only `relative` clues, as in the sheet; such a clue is shown on the named person's card.

## Answered

<a id="q-10"></a>
### Q-10 — Does "beside" count through a wall? — answered 2026-12-21
**Answer:** no. "Beside" is orthogonal and in the same room; diagonal and through-wall don't count (rules sheet, rule 3; [rules.md](../rules.md)). "Diagonally beside" is also same-room only. **Affects:** PBI-019, PBI-033.

<a id="q-11"></a>
### Q-11 — How are rows and columns labelled? — answered 2026-12-21
**Answer:** columns are letters (A, B, C…), rows are numbers (1, 2, 3…), row 1 at the top; cells are named like `A1` (rules sheet; [rules.md](../rules.md#board)). **Affects:** PBI-010, PBI-015, PBI-021, PBI-033.

<a id="q-23"></a>
### Q-23 — Which rules does the game follow: the plan's or the rules sheet's? — answered 2026-12-21
**Answer:** the rules sheet, written up as [rules.md](../rules.md); only objects block, furniture is decoration you can stand on, and the HUD gets a notes grid. Decided by the owner; recorded in [ADR 0004](../decisions/0004-rules-sheet-supersedes-plan-rules.md). **Affects:** P1–P5.

<a id="q-24"></a>
### Q-24 — Is the golden room's lamp a category? — answered 2026-12-21
**Answer:** it's furniture, and with ADR 0004 all furniture is decoration, so it doesn't need to be a rules category. It gets a generator like the other furniture (PBI-040). **Affects:** PBI-009, PBI-040.

---
id: SPIKE-009
title: Does a Victorian courthouse work as a theme?
phase: P1
status: review         # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 4h            # hard stop; report what you found when it runs out
depends_on: [SPIKE-002, SPIKE-007]
plan_ref: "Phase 5 → 5.6 Themes"
created: 2026-12-23
updated: 2026-12-23
---

# SPIKE-009 — Does a Victorian courthouse work as a theme?

## Question
A murder mystery in the place where murders are tried. Can the dollhouse carry a Victorian
courthouse on every surface of the [theme checklist](../../../lookdev/theme-checklist.md)?

## The idea
- **Rooms:** the courtroom (the judge's raised bench, the witness box, the dock, the gallery), the
  judge's chambers (desk, law books, a decanter), the jury room (long table, twelve chairs), the
  holding cells (bars, a cot, a barred window).
- **World:** the house on a green leather blotter: a giant gavel and block, a quill in an inkwell,
  ribboned briefs, wax seals.
- **Light:** day tall windows and dusty shafts; night gas lamps, green banker's lamps, a lantern
  in the cells.
- **Dolls:** different characters: a judge in a long wig, a barrister in a short wig, a court
  clerk, a constable, a defendant in plain clothes, a newspaper reporter with a notepad.
- **Animations (4–5, on):** the gavel tapping now and then, a punkah fan swinging, a clerk's quill
  writing, the cell keys swaying on their ring, pigeons on a window ledge.
- **Shelf:** the jury box, with the dolls on its benches.
- **Rim, plates, HUD:** oak with gilt lettering, a legal serif.
- **Reward:** a gavel strike, a red "EXHIBIT" stamp, evidence tags filling; "Evidence entered
  against …".

## Approach
Built in the lookdev on the theme seam, own `theme-courthouse*.ts` files, registration lines only in
shared files ([checklist](../../../lookdev/theme-checklist.md)). `?theme=courthouse`.

## Findings
**Yes, the courthouse carries a whole theme.** Built on the theme seam in its own files
(`theme-courthouse.ts` plus `-kit`, `-out`, `-tex`, `-cast`, `-ambient`, `-ui`, `-reward`, `-names`),
with only registration lines or additive blocks in shared files, each marked `// SPIKE-009`.

Per checklist row:
1. **Rooms**: COURTROOM (dark: bottle-green portcullis paper over tall fumed-oak panels, oak boards),
   JUDGE'S CHAMBERS (light: buff stripe, mahogany dado, pale herringbone), HOLDING CELLS (light:
   limewashed brick over a dark green dado, stone flags), JURY ROOM (dark: claret damask, walnut, dark
   boards). Dark and light alternate on the diagonal; all four read apart from Top.
2. **Walls and windows**: three Gothic lancets (leaded, no curtains) in the courtroom, a draped sash in
   chambers, a small barred cell window; the royal arms over the bench, four gas brackets, portraits,
   the key hook in the cells, clocks. Outside: Portland-stone ashlar, a stone plinth, oak caps.
3. **Furniture and hero props**: the judge's raised bench (high-backed scarlet chair, the gavel on its
   block), punkah, clerk's table, witness box, dock with iron spikes, counsel's table and bench, public
   bench, usher's desk; chambers: kneehole desk with a banker's lamp, glazed law books, wig stand and
   robe, green Chesterfield, decanter table, strongbox; cells: bars (one door ajar), cots, buckets,
   gaoler's table with his lantern; jury room: long table, eleven chairs and one knocked over, hat
   stand. Story props: spilt ink by the clerk's table, port spilt from a tipped glass, the open cell
   door, the knocked-over juror's chair.
4. **World**: the house stands on the judge's mahogany desk, on a green leather blotter with a gilt
   Greek-key border, among desk-sized things: a giant gavel and sound block, a cut-glass inkwell with a
   quill, briefs in pink tape, red wax seals and a desk seal, pince-nez, a giant green banker's lamp.
5. **Light**: day: high, cool north light and warm oak; night: blue-black outside, the court lit by its
   own gas, lanterns and banker's lamps, a stronger bloom.
6. **Lamps**: six: the courtroom's gas, the dock's gas, the judge's banker's lamp, the gaoler's
   lantern, the jury table's oil lamps, the giant desk lamp.
7. **Dolls**: new characters, ids kept: Mr Justice Ashby (the judge: scarlet robe, ermine mantle, a
   full-bottomed wig whose lappets give the wide outline, gavel raised), Lady Wren (the accused, dead
   before the verdict: plain dove-grey with mourning bands, the widest hat), Mr Pell QC (counsel: silk
   gown, blue waistcoat, tie-wig, a brief held out), Miss Hartley (a reporter: teal, a boater with a
   press card, her notebook raised high at her side), Constable Finch (the custodian helmet is the
   tallest point, a bullseye lantern at his side), Mrs Bramble (clerk of the court: the roundest, a
   black gown over green, the ledger across her front, a quill behind her ear). Distinct by outline
   from the front and from Top ([figures](../../../lookdev/spike-009/figures.jpg),
   [silhouettes](../../../lookdev/spike-009/figures-silhouettes.jpg)).
8. **Idles**: left as they are (seeded per theme).
9. **Ambient**: five of its own, on by default, each with its label: **Gavel** (two or three strikes
   every 9–22 s, a dust puff per strike), **Punkah** (swings over the clerk's table), **Quill** (writes
   lines in the ledger, then rests), **Keys** (sway, kicked now and then as by a slammed door),
   **Pigeons** (two movers hopping along the back wall's cornice; a new 'pigeon' model). Plus Gas
   lamps, Lanterns and Lamps (anchors), and the core mouse and dust motes. All effect updates together
   cost about 0.002 ms of CPU a frame.
10. **Rim**: a fumed-oak band between gilt fillets, a green-leather inlay tooled in gilt under each
    letter; gilt Cinzel letters, gas-lamp amber when lit. Readable by day and night, Iso and Top.
11. **Plates**: gilt capitals on green leather inlaid in a carved oak board, a gilt fillet, two pins.
12. **Shelf**: the jury box: panelled oak, turned corner posts with gilt finials, a scarlet-cushioned
    bench behind each row of dolls, a brass rail with a scarlet curtain and a crown on top.
13. **Fonts**: Cinzel (the legal serif) for plates, rim, tags, the page skin and the room title.
14. **HUD skin**: fumed oak and green leather, gilt accent, Cinzel (`SKINS.courthouse`).
15. **Reward**: a new indicator `tags` (manila evidence tags on a string over an oak rail; a found tag
    swings in and takes a red EX stamp; a suspect's name turns red when their tags are all in), a new
    voice `gavel` (two knocks and a low bell note that climbs with the progress, a rubber-stamp thud as
    the polaroid lands), a gilt-and-red sparkle burst, and the words "Evidence entered against …" and
    "The case for the Crown is complete".
16. **Search papers**: no clashes. The letter, card, photo, linen list, evening paper and telegram lie
    on the floor; the diary lies on the usher's desk (the manor's pedestal desk, kept at the manor's
    spot, which also keeps the search's live desk drawer inside a desk). Notes: the evening paper
    (0.62, 1.2) lies half under the jury table's edge and a juror's chair; the journal on the desk
    (-3.75, 1.6) overlaps the blotter's edge by about 0.1 and sits 1.6 mm into it. A first blotter (a
    full slab under the house) put the letter and card under the floor: `search-props` finds surfaces
    among the furniture, so any world piece under the house is a trap. The blotter is now an open frame.
17. **First person**: every piece has a name (`COURT_NAMES`, built from the same list that places the
    pieces, so names and positions cannot drift apart); ceilings: dark oak coffers (court), plaster
    roses (chambers, jury room), limewashed beams (cells).
18. **Effects**: no snowfall and no drop puff (the gavel's dust is the theme's own).
19. **Room title**: Cinzel capitals, gilt ink with an engraved shadow, wide tracking, entrance `stamp`
    (a gavel coming down), ornament ⚖. Data only; the renderer is on the main branch.

**Performance**: the orbit benchmark (B) can't finish while the shared Browser pane is hidden (no
animation frames), so I used `__benchSync` at 1920 × 1080 on this machine, with other agents' pages
running: the courthouse 98.7 fps pipelined and 70–75 fps read-back; the Victorian manor in the same
session 71 and 64.5. Same range or better.

**Seam gaps** (for PBI-036 and PBI-059):
- **Shelf**: rows are stacked shelves at a fixed spacing and the dolls stand, so a raked jury box with
  seated jurors isn't possible; a case style can only add parts around the rows.
- **Top-layer copies are lit brighter** than the house (they have their own lights): the lifted
  punkah looked bleached until its colours were scaled down; `lifted` takes a day and a night factor
  now. Worth a shared helper (the snow theme has its own copies of `lifted` and `standIn`).
- **A thin `slab` keeps its 0.012 bevel**, so a "4 mm" baize slab is 25 mm thick and swallows what
  lies on it; pass a bevel.
- **World pieces under the house are search surfaces** (see row 16).
- **Reward**: indicator, burst and voice are closed unions with their CSS and synth in shared files, so
  a new kind means edits in three shared files (done here additively: `tags`, `gavel`).
- **Fonts**: only Cinzel, Cormorant and Caveat are bundled; a legal blackletter or a court hand would
  need a new `@fontsource` package.
- The search's live desk drawer sits at the manor's desk spot in every theme (a theme without a desk
  there gets a floating drawer front); I kept a desk there.

## Decision and follow-up PBIs
_After the owner's review._

## Links
- [Theme checklist](../../../lookdev/theme-checklist.md), [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md)

## Screenshots
[Iso day](../../../lookdev/spike-009/iso-day.jpg) · [Iso night](../../../lookdev/spike-009/iso-night.jpg) ·
[Top night](../../../lookdev/spike-009/top-night.jpg) · [figures](../../../lookdev/spike-009/figures.jpg) ·
[silhouettes](../../../lookdev/spike-009/figures-silhouettes.jpg) ·
[first person, courtroom](../../../lookdev/spike-009/fp-courtroom.jpg) ·
[first person, cells](../../../lookdev/spike-009/fp-cells.jpg) ·
[animation: the key ring](../../../lookdev/spike-009/fp-keys.jpg) · [reward](../../../lookdev/spike-009/reward.jpg)

## Log
- 2026-12-23: created; built by a sub-agent on its own branch.
- 2026-12-23: built the courthouse on all 19 checklist rows (rooms, world, light, six new characters,
  five animations, the jury-box shelf, an oak-and-gilt rim and plates, an evidence-tag reward with a
  gavel voice, first-person names and ceilings, room-title data); check, eslint and test pass; set to
  review.

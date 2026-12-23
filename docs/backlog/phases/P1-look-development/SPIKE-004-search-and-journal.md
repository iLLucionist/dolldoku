---
id: SPIKE-004
title: Is searching the dollhouse for clues, with a pencil journal, fun?
phase: P1
status: review         # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 4h + 2h + 2h  # hard stop; report what you found when it runs out
depends_on: [SPIKE-002, SPIKE-003]
plan_ref: "Phase 7 → Story layer (stretch)"
created: 2026-12-23
updated: 2026-12-23
---

# SPIKE-004 — Is searching the dollhouse for clues, with a pencil journal, fun?

## Question
The owner decided the campaign's core loop is search plus logic: you are the dollhouse's owner, someone
stages murders in it at night, and you find the clues by searching the house (opening drawers, turning
things over, reading papers) before you place the dolls. The guardrails: the journal shows how many clues
are still missing, clues hide where they belong, no false clues, the rules are always known. Before this
shapes the HUD and the assets: is searching fun or a chore, which hover cue reads, does turning things
over get found, does a stand-out first clue work, and does a pencil journal with a photo per find feel
like a reward?

## Approach
Throwaway code in the lookdev scene, Victorian manor only, from the normal orbit view with the hand
(walk mode is untouched). New files in `src/routes/(dev)/lookdev/`:

- `search-case.ts`: a small fake case. Lady Wren is the victim; Colonel Ashby, Miss Hartley, Mrs Bramble
  and Mr Pell are the suspects; seven clues in the wording of [rules.md](../../../rules.md) (row,
  room, beside furniture, alone in a room, relative to someone). Intended solution: Ashby A1, Wren C2,
  Hartley D3, Bramble B4, Pell E5; Ashby is the murderer. Plausible, **not checked for a unique
  solution** (the lookdev furniture isn't laid out on cells).
- `search-paper.ts`: the text faces, painted on canvases: the morning letter and its envelope, the
  Colonel's calling card, Lady Wren's diary, a cabinet photograph, a linen list, the evening paper with
  a pencil note in the margin, a telegram; and two flavour props (the Strand Magazine, a recipe card).
- `search-props.ts`: the props built in the kit's style (sheets with a texture per face), placed on
  the furniture by ray, the desk's centre drawer as a live part (its front is left out of the merge),
  the morning letter's shaft and pool of light, the journal open on the table.
- `search-cue.ts`: three hover cues, all in the top layer (see below).
- `search-inspect.ts`: an inspect view for paper (SPIKE-003's, changed): the thing held up facing you,
  a slow sway until you touch it, drag turns it freely, it reports which side faces you.
- `search-snap.ts`: the polaroid, a render of the spot from a small perspective camera.
- `search-journal.ts`: the journal's four pages, painted on canvases: the case and a tally per
  suspect, two suspects per page, a notes grid of the board.
- `search-sound.ts`: sound stubs synthesized with Web Audio (pencil, shutter, page).
- `Search.svelte` (in the canvas) and `SearchHud.svelte` (the HTML: label, inspect card, reading view,
  toast, journal button), `search-state.svelte.ts` between them.
- Small changes to shared files: `PostFX.svelte` calls a `topLayer.search` hook after the overlay,
  `cursor.ts` declares it, `victorian.ts` hides the desk's centre drawer front from the merge,
  `Scene.svelte` and `+page.svelte` mount the two components. `@fontsource/caveat` added (see Fonts).

How to try it: `yarn dev`, open `/lookdev?play` (the dev UI hidden). Hover the props, click to
inspect, drag to turn, **J** journal, **←/→** turn pages, **Esc** back, **K** cycles the hover cue.
URL switches: `?cue=outline|glint|tint|none`, `?hint=none|late|always` (the "drag to turn it over"
hint: never, after 8 s, at once), `?journal=manual` (no journal popping up after a find).
`__search` in the console: `find(id)`, `open(id)`, `hover(id)`, `screen(id)`, `benchHover(id, n)`.

I checked it in the browser pane (Intel integrated graphics) and, for full-resolution screenshots and a
scripted play-through of all seven clues, in headless Edge driven over the DevTools protocol (NVIDIA
RTX PRO 2000). Screenshots are 1920 × 1080 scaled to 1280 × 720, or crops at full size.

## Findings

### The search, in pictures

| | |
|---|---|
| ![Overview](../../../lookdev/spike-004/overview.jpg) | ![First clue](../../../lookdev/spike-004/first-clue.jpg) |
| The house with the journal open on the table (top left) and the morning letter in its pool of light | The first clue: the letter beside the journal, a shaft of light and a sparkle every 3 s |
| ![Hover outline on the desk](../../../lookdev/spike-004/hover-outline-desk.jpg) | ![Drawer open](../../../lookdev/spike-004/drawer-open.jpg) |
| Hover: the outline cue on the pedestal desk (its drawer) | The drawer open, pale lining, the diary inside |
| ![Card back](../../../lookdev/spike-004/inspect-card-back.jpg) | ![Diary](../../../lookdev/spike-004/inspect-diary.jpg) |
| The calling card turned over: the back carries the clue; the card notes it with its polaroid | The diary, held open at the last entry |
| ![Journal, three clues](../../../lookdev/spike-004/journal-three-clues.jpg) | ![Journal writing](../../../lookdev/spike-004/journal-writing.jpg) |
| The journal with three clues found, at 1920 × 1080 | A clue writing itself on in pencil (the tip at "Ashb") |
| ![Journal on the table](../../../lookdev/spike-004/journal-on-table.jpg) | ![Narrow](../../../lookdev/spike-004/journal-narrow.jpg) |
| The journal in the world: you see polaroids land on its page | A narrow window (420 px): one page at a time |

![Hover cues compared](../../../lookdev/spike-004/hover-cues.jpg)
_The three hover cues on the photograph: outline, glint, tint._

### Is searching fun or a chore?
**Fun for the first four or five finds, then it leans toward a chore, unless the missing clues can be
found by reasoning rather than by sweeping the house.** A caveat: I played it through scripted and by
hand in the pane; nobody has played it cold yet. What I can say:

- **Every find is a small event**, and that carries it. Hover, the hand points, click, a period object
  fills the screen with real text, a shutter, the pencil writes the clue in your journal beside a photo
  of the very spot. The diegetic text ("Top of the house; nobody hears us up there") followed by the
  rules' wording in pencil ("Colonel Ashby stood at the very top, in row 1") is the best part: you
  translate a story into a constraint, and the journal does the bookkeeping.
- **Seven clues plus two flavour props across four rooms is about right.** At 20–40 s a find, the
  search is a 3–5 minute phase before the logic. Two dead ends ("Nothing to do with the case, it
  seems") add texture; many more would read as padding.
- **What makes it a chore is pixel hunting.** At the default zoom a paper prop is 20–40 px. The guard
  that keeps it fair is the journal's count per suspect *plus* "clues hide where they belong": "Mr Pell
  0 of 2" sends you to the parlour, where Pell was. Where that link is weak (the Colonel's card at the
  clock, not in "his" room) you sweep. Every clue's location should be derivable from its subject or
  object, and a room should never hold more than two or three clue props.
- **The journal opening by itself after every find interrupts by the third.** It is right for the first
  find (it shows what the journal is); after that a toast with the polaroid and the counter is enough.
  `?journal=manual` tries that.

### Which hover cue reads best: the outline
All three draw in the cheap top layer over the cached house picture: **hovering never redraws the
house** (`benchHover` counts zero house redraws).

| Cue | How | Reads? | Cost at 1920 × 1080 |
|---|---|---|---|
| **Outline** | the thing's visible pixels (a mask tested against the house's depth) grown by 2.5 px in a pass scissored to its screen box; a soft halo outside | **Yes**, clearly, on any background, and it shows the shape (a card, a desk) | +0.4 ms on Intel (top layer 6.4 ms), +0.04 ms on NVIDIA; static: one frame per hover change |
| Glint | a twinkling four-point star above the thing | Pretty, but small, it says "something" not "this", and it needs a frame every refresh while hovered | within noise; continuous top-layer frames |
| Tint | the thing again in pulsing warm additive light | Barely, on pale paper (already near white) | within noise; continuous frames |

Use the **outline** for hover, and keep sparkles for the one thing that should call you (the first
clue). Nothing sparkles on its own otherwise: no pinball table.

**The hand mattered more than the cue.** The doll "ready" pose (the open pinch hanging over the target)
covered a 30 px prop entirely. For props the hand keeps its pointing pose: the fingertip at the pointer,
the hand trailing down and right, so the prop and its outline stay visible. The hover label goes to the
*left* of the pointer for the same reason. A doll-sized hand over dollhouse-sized paper is a real
constraint: props must be big enough to peek out from under a fingertip (I made them 2–4× true scale) and the label must never sit where the hand is.

### Does turning things over get found without a hint?
**Not measurable by me; my prediction is "by about half of players".** Two of the seven clues are on a
back (the calling card, the photograph). What helps: the inspect view starts with a slow sway, so the
thing reads as held, not as a picture; a drag turns it at once. What is missing: nothing on the front
says "there is more" (a pencil mark bleeding through, a curled corner would). The likely
trigger in play is the journal: you've read everything visible and Colonel Ashby is still "1 of 2".
Built in to test: a hint after 8 s of inspecting without turning (`?hint=late`, the default), or never
(`?hint=none`). **Owner test:** give a fresh player `?hint=none` and watch whether they turn the card.
If not, a hint on the second visit to the same prop is cheap.

### Does the first clue work?
**Yes, after one fix.** The brightest thing outside the house, a pool of morning light with a shaft and a
sparkle every 3 s, pulls the eye there first. The fix: in front of the house (on a doormat, as first
tried) the letter fell in the tilt-shift blur band at the bottom of the screen and turned to mush, and
the dollhouse has no front door or letterbox anyway (its walls lift off). Beside the journal, at the
height of the house's middle, it is sharp, and it ties the letter to the hub book: **the morning letter
lies on the table by your journal**. The shaft reads a little like a lampshade from above; the pool and
the sparkle alone may be enough. Once read, the light goes and the sparkle stops.

### Does the journal feel rewarding?
**Yes; it's the strongest part.** The polaroid is a real render of the spot (the desk drawer, the
settee, the oil lamp's table), taken at the moment of finding, framed, taped and dropped in; the clue
writes itself on in pencil (1.9 s, the pencil's tip moving) with a scratch sound; a page turns with a
swish when the next entry is on the other spread. The tallies ("●○ 1 of 2") and "Clues: 3 found, 4 still
to find" give the guardrail the owner asked for without a HUD panel.

- **Readable at 1920 × 1080:** the reading view's spread is 86% of the window's height; Caveat at
  about 34 px for clue lines, 24 px for the "where" notes (the smallest text; still fine).
- **Folds to one page** below 900 px wide, with page buttons; at 420 px wide it reads well (shot).
- **The book in the world** works as a place, not as a page: its pages are about 165 px wide at the
  default zoom, so you see polaroids appear but can't read them. Click it (or **J**) to lift it.
- The case page holds the rules in three lines (one per row and column; nobody on blocking furniture;
  the murderer is the only one in the victim's room): "the rules are always known" fits in a box.

### Fonts
Caveat (handwriting, the owner's pencil): **SIL Open Font License 1.1**, self-hosted through
`@fontsource/caveat` (licence in its package). The ink hand on the letters is Cormorant Garamond italic,
already bundled (`@fontsource/cormorant-garamond`, OFL). Georgia and Courier New on the newspaper and the
telegram are system fonts (fallbacks only; the real game should bundle open ones).

### Frame cost
| | Intel integrated (pane) | NVIDIA RTX PRO 2000 (headless Edge) |
|---|---|---|
| Top-layer frame (cached house, overlay, hand), no hover | 6.4 ms | 1.9 ms |
| Hover cue on top: outline / glint / tint | +0.4 / ≈0 / ≈0 ms, **0 house redraws** | +0.04 / +0.2 / ≈0 ms, 0 house redraws |
| Drawer open or shut (0.38 s ease) | 16–23 full house redraws, 17–24 ms each | 28 redraws, ~14 ms each |
| Polaroid snapshot (render 320 × 320, read back, film look) | 15 ms once warm (58 and 164 ms for the first ones before warming) | 10–15 ms |

- The drawer redraws the house each frame it moves (it is in the house) and the shadow map once when it
  stops (a moving drawer's shadow lags a few frames; nobody will notice).
- The first polaroid hitched for 164 ms (allocating the target). It is now warmed once while idle at
  load. My first version switched tone mapping and the output colour space for the snapshot: that
  recompiled every house shader (**2.7 s** freeze). Rendering into a linear half-float target, exactly as
  the post chain's input is drawn, reuses the house's shaders; tone mapping and the film look are done
  on the 100k read-back pixels in JavaScript.

### What broke, and what it says about the assets
- **Placement must be checked from the camera.** The calling card in front of the clock was hidden by
  the four-poster's canopy from the main view; the recipe card fell into a bowl; the telegram missed its
  table (the lathed table top isn't hit by a ray from above, so it landed on the rug). Hand placement
  is fragile; a generator placing clue props must test that each is visible (and clickable) from the
  main view's four azimuths.
- **Openable parts must face the player, or the whole piece is the target.** The desk's drawer front
  faces away from the default view. Hovering the whole desk (an invisible hit box, outlined) and opening
  the drawer from it works; the drawer then slides out on the far side, still visible from 57° above.
- **The lookdev house is merged** into one mesh per material: every interactive part had to be built
  outside the merge (the drawer front hidden from it, a live tray, a hit box). A real asset needs these
  as named parts from the start.

### What the assets need
1. **Interactive metadata** on searchable things: id, kind (clue prop, flavour, openable, journal), name,
   a line, an anchor (for the cue, the snapshot, the label) and a hit volume.
2. **Clue slots** on furniture: surfaces where a paper prop can lie (height, size, facing), slots inside
   openables (drawer trays), each with its visibility from the four views. Clue props go only into slots.
3. **Openable parts** kept out of the merge: the moving node, its axis and travel, open and shut
   states, a hit volume for the whole piece when the part faces away.
4. **Text surfaces**: a front and a back texture per paper prop, painted from a template (letter,
   card, diary page, photo, list, newspaper, telegram per theme) plus the case's text; fonts bundled.
5. **States**: drawer open or shut, clue found or not (the light on the first letter goes out); the
   observation-clue states from SPIKE-003 belong to the same system.
6. **Scale**: paper props 2–4× true scale (as the dolls are twice furniture scale), so they are
   20–40 px at the default zoom and peek out from under the hand.

### What the HUD needs (for the HUD vibe check)
- **A journal button** with the total ("Journal · 3 of 7 clues", **J**), bottom left, near the book.
- **The per-suspect found/missing count lives in the journal**, not in a HUD panel; the case page
  holds the rules and the tallies.
- **A hover label** (name + verb: "click to look closer", "click to open or shut", "click to read")
  placed left of the pointer, never under the hand.
- **The inspect overlay**: the thing large on the left, a card on the right (name, a line, front or
  back, the found clue in pencil with its polaroid, "Put it back"), drag to turn, **Esc**.
- **A toast on a find** (polaroid thumbnail, "Noted in your journal · Colonel Ashby: 2 of 2").
- **The reading view**: a two-page spread above 900 px wide, one page below; page buttons and **←/→**;
  writes new entries on when opened.
- **Conflicts to solve**: the doll tooltip and the prop label share the pointer; the shelf and the journal
  both live beside the house (the right and left of the table here); the journal button and the dev
  toggles crowd the bottom left at narrow widths.

## Round 2: the owner's notes
The owner tried round 1 and asked for: walk mode looking round without a click again; hover that
highlights reliably; a nudge toward the next clue when the player is idle; both the open book and a
docked page; clues as papers in plain view; and only clues (and what holds them) selectable, in both
views.

| | |
|---|---|
| ![Docked page](../../../lookdev/spike-004/round2-dock.jpg) | ![Hunch](../../../lookdev/spike-004/round2-hunch.jpg) |
| The docked journal page, left, mirroring the doll shelf on the right | Idle for twice the nudge time: a hunch in red pencil |
| ![Nudge sparkle](../../../lookdev/spike-004/round2-nudge-sparkle.jpg) | ![Narrow dock](../../../lookdev/spike-004/round2-dock-narrow.jpg) |
| Idle: the next missing clue's place sparkles (here the desk, whose drawer holds the diary) | A narrow window: the docked page is a sheet along the bottom |
| ![Walk crosshair](../../../lookdev/spike-004/round2-walk-crosshair-paper.jpg) | ![Walk inspect](../../../lookdev/spike-004/round2-walk-inspect-paper.jpg) |
| Walk mode: the crosshair reads the clue paper, not the settee | E opens the paper; the polaroid is taken from where you stand |

![Hover from four sides](../../../lookdev/spike-004/round2-hover-four-sides.jpg)
_Every searchable thing hovered from each of the four camera sides (rows): 38 of 40 highlight._

**Walk mode.** This branch had been cut before SPIKE-003's round 2 (d686cef: the mouse stays locked
through an inspect, ceilings). Merged in, no conflicts. The crosshair now picks only clue papers, the
desk (its drawer) and the dolls; the furniture name tables no longer pick. E or a click opens the
search's own inspect view; the locked mouse turns the paper, the wheel brings it closer, a click or E
puts it back; J opens the journal (it frees the mouse for the page buttons). The first-clue sparkle is
off while walking (it showed through the walls).

**Hover.** Round 1 hit 34 of 40 (every thing from four sides). Causes and fixes:
- Some papers were hidden from some sides (the card behind the clock, the photo behind the mirror, the
  list under the canopy). They now lie in open spots (the card on the library carpet, the photo on the
  bedroom floor, the list at the foot of the bed, the telegram on the parlour carpet): **38 of 40**; the
  two misses are the letter off-screen from one side and the telegram half under the side table's skirt
  from another (moved since).
- A paper on a cushion failed the "is furniture in front?" test where the cushion pokes through it:
  what a thing lies on no longer hides it.
- The hover only updated on mouse moves: it now follows the camera (orbit keys, wheel, damping).
- Forgiving picking: the ray under the pointer, then four more 7 px round it, so a small paper doesn't
  flicker in and out at its edge under the fingertip; the outline is 3.5 px instead of 2.5.

**Only clues are selectable.** The magazine and the recipe card stay as decoration, not dead ends. That
makes the hover cue mean something: whatever lights up is worth reading. Papers in plain view, one
visual vocabulary ("paper means clue"), cuts most of the pixel hunting. **No drawers** (the owner, after
trying it): the diary now lies on the pedestal desk, selectable from all four sides, and the desk is no
longer clickable; the drawer test above stays as a record. Writing on the back (the card, the photo)
remains the one twist.

**The book and the docked page.** The book opens by itself only after the first find (the tutorial: the
case page with the rules, the first entry); closing it leaves the docked page open. Later finds write
themselves on in the docked page (the pencil line, a small polaroid dropping in) instead of opening the
book. The docked page shows the case, a tally and every clue per suspect; clicking a name opens the book
at that page; it folds to a red ribbon tab. On a narrow window it is a sheet along the bottom.
`?journal=first|every|manual` compares. Snags: the docked page covers the journal lying on the table
(in the real layout the docked page *is* that book's page pulled up, so the book should leave the table
or sit elsewhere); a two-line clue writes both lines at once (the CSS reveal clips the whole block); on a
phone the doll shelf and the sheet compete for the bottom half.

**The nudge.** After 45 s with no find, no hover of a searchable thing and no click (`?nudge=` seconds,
`0` off), the next missing clue sparkles (the shot is from before the drawer went: the desk sparkled
for the diary inside it). After twice that, the docked page gets a hunch in red pencil ("A hunch: have another look in the
library"), and the folded ribbon tugs. Any hover of a searchable thing or any find resets it. It costs
only top-layer frames while the sparkle flashes (0 house redraws). The clue order is the case's list:
a real game should nudge the clue that unblocks the next deduction (the step solver can say which).

**Verdict after round 2.** The loop holds up better with these rules: papers in plain view, only clues
selectable, a nudge for the stuck, the book for the tutorial and the story, the docked page for solving.
The open question is the docked page's place on the table (and on a phone) once the HUD vibe check lays
out the shelf, the board labels and the book together.

## Round 3: an animated cue in both views, and the flight into first person
The owner asked for: clues on top of other props selectable; an animated, inviting outline (a glowing
border with variation, sparkles) with the mouse and in first person; a pale ghost beside the papers
fixed; and continuity between the views: the camera flies down into first person and back out to where
the board was left.

| | |
|---|---|
| ![Walk outline](../../../lookdev/spike-004/round3-walk-outline.jpg) | ![Orbit outline](../../../lookdev/spike-004/round3-orbit-outline.jpg) |
| First person: the crosshair on the evening paper, the outline and its sparks | The board view: the same cue (the sparks are small at this zoom) |
| ![Walk floor paper](../../../lookdev/spike-004/round3-walk-floor-paper.jpg) | |
| The photograph on the bedroom floor, no shadow ghost | |

![Flight](../../../lookdev/spike-004/round3-flight.jpg)
_The flight, about 0.2 s apart: in (top row: the board view, the swoop, landing in the library), out
(bottom row: from the settee back up to the same board view)._

- **"Clues on other props"**: the paper in the owner's shot was the Strand Magazine, a flavour prop made
  unselectable in round 2. A paper you can't pick up only confuses, so **every non-clue paper is gone**:
  the magazine, the recipe card, the library's dropped papers and dog-eared book, the loose sheet and
  the book stack on the desk. In this house, paper now always means a clue.
- **The pale ghost** beside each paper was its shadow: a sheet a few millimetres thick on a surface
  confuses the shadow map. Papers no longer cast shadows (a flat sheet casts no visible one anyway).
- **The animated cue**: the outline now breathes (its width and halo pulse), light runs along it in
  waves (gold to white), and four sparks walk round the thing's edge, each flashing in turn. Same cue
  in first person (on the crosshair's clue) and from above. Still the cheap top layer only: no house
  redraws, but a top-layer frame every refresh while something is targeted.
- **The flight**: F starts the walk where the board view looks (the floor point at the centre of the
  screen, facing the same way). A camera with a 5° lens that frames exactly what the orthographic view
  shows swoops down while the lens widens to the walk's 62° (1.1 s, eased). The wall cutaway and the
  ceilings switch at landing, so the room stays open on the way down. F or Esc reverses it: the
  ceilings go and the walls open first, the camera rises back to the saved board view, then the
  orthographic camera takes over exactly where it was. Keys and mouse look wait for the flight. The
  mouse lock is asked for at the key press (a lock asked for after the flight would be refused).
  Felt continuity, from the frames: the swoop reads as diving into the dollhouse; landing where the
  screen's centre was keeps you oriented.

## Round 4: the owner's rules for clues, and first-person fixes
**Rules for clues** (the owner, after playing rounds 1–3; they hold for the game, not just this spike):
1. **Every clue lies inside the house, on the board.** Nothing on the table around it: the first-person
   view can't reach it, and it splits the search in two.
2. **A clue is a paper** (letter, card, book, diary, photograph, newspaper, telegram; a family per
   theme) **lying in plain view**: no drawers. Writing on the back is the one twist.
3. **Only clues are selectable**, and **no paper is ever just decoration**: paper means clue.

![Letter inside](../../../lookdev/spike-004/round4-letter-inside.jpg)
_The morning letter moved inside: the library floor near the house's middle, in its pool of light._

- **The morning letter** now lies on the library floor where the dropped papers were, near the middle
  of the house (inside the tilt-shift's sharp band), still in a pool of light with a sparkle. The light
  shaft is gone: in first person it read as a glass cone at eye height. Selectable from all four sides.
  This replaces round 1's placement beside the journal: the journal stays on the table, as the hub,
  not a clue.
- **The ghosts in first person were ambient occlusion**: the owner confirmed they vanish with it off.
  The board view's settings (0.35 units of reach, half resolution) darken whole furniture shapes onto
  the surfaces behind at eye height; a quarter of the reach at full resolution still ghosted. So AO is
  **off while walking** (O tries the close-up setting); the board view keeps its own. It also saves
  about a third of a frame.
- **The bluish glare** on floors and shelf tops was the rim light (a shadowless back light for
  silhouettes from above) shining through walls up close: off while walking, restored on the way out.
- **Free look**: Firefox refuses a mouse lock asked for from the F key, so the view only turned after a
  click. Moving the mouse now turns the view without a lock; a click still locks it for turning without
  limits (the prompt: "Move the mouse to look · click: keep it").

## Decision and follow-up PBIs
**Verdict: searching is worth building for the campaign, as a short phase (5–7 clue papers in plain
view, only clues selectable), with the outline hover cue, the morning letter beside the journal, an idle
nudge, and the pencil journal with polaroids (the book for the tutorial and the story, a docked page for
solving)
as the hub and the reward.** Keep it off in daily and endless cases (a case file instead), as the owner
proposed. The risk is pixel hunting; the counts in the journal and clues that hide where they belong
are what keep it fair, so the generator has to guarantee the second.

Proposed draft PBIs (for the owner to accept; not created as files):

- **Searchable props and clue slots** (themes/assets, P5 or P7): interactive metadata, clue slots on
  furniture and in openables, openable parts outside the merge, a visibility check from the four views,
  paper props from templates. Merges with SPIKE-003's "piece metadata" proposal.
- **Inspect and pick from the orbit view** (HUD, P3): picking against the house's depth, the outline cue
  in the top layer, the pointing hand over props, the hover label, the inspect view with turning over
  (and SPIKE-003's peek). One PBI with SPIKE-003's "peek and inspect".
- **The journal book** (HUD, P3 or P7): the hub book on the table: case page with rules and tallies,
  suspect pages with pencil entries and polaroids, a notes grid; write-on, page turns, one page on
  narrow windows; the in-world book showing its spread; and the docked page (round 2) for solving. Fits the owner's "a book is the hub" decision.
- **Clue text** (case/gen, P7): per clue kind and prop type, a diegetic text and the rules' wording, so
  the story line translates unambiguously into the pencil line.
- **Nudge** (P7, with the step solver): after an idle spell, the next clue that unblocks a deduction
  sparkles, then a hunch in the docked page; a setting (off, gentle, eager).
- **Search mode** (P7): searching on in the campaign, off in daily and endless (all clues in the
  journal at once).
- **Open questions** (for `open-questions.md`): does the journal open itself after every find or only
  the first? Is a turn-over hint needed (owner's `?hint=none` test)? How many clue props per room at most?

## Links
- Code: branch `claude/spike-004-search-journal-81465e`, `src/routes/(dev)/lookdev/Search.svelte`,
  `SearchHud.svelte`, `search-*.ts`
- [SPIKE-003](SPIKE-003-first-person-walk-and-inspect.md): the inspect view this builds on
- [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md): the lookdev scene and its top layer
- Screenshots: [docs/lookdev/spike-004/](../../../lookdev/spike-004/)

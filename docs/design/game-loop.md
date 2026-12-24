# Game loop: how Dollhouse Doku is played and why it's fun

_Written 2026-12-24 from the owner's game-design discussion (2026-12-23/24) and the spikes it started
(SPIKE-003 to SPIKE-006, merged in SPIKE-007). Status: **draft for the owner's review.** Decisions marked
"decided" are the owner's; "proposed" ones are waiting for a yes or no; open ones are in
[open-questions.md](../backlog/open-questions.md)._

The rules of the puzzle stay as in [rules.md](../rules.md). This document is about everything around them:
how a case is presented, played and ended, what brings players back, how it sells, and what the HUD needs.

## The pitch

> **Every morning, the dolls in your dollhouse stand in new places, and one of them lies still.
> Someone is staging murders in your dollhouse. Search the rooms, read the clues, put every doll where
> it stood, and find out who did it.**

Short hook for the store page and the trailer: **"A new murder in your dollhouse every day."**

**What makes it different** from the paper genre it grew from (Manuel Garand's
[Murdoku](https://murdoku.com) puzzles, the "murder sudoku") and from daily grid puzzles like LinkedIn's
Queens:

1. **The dollhouse is part of the puzzle.** You search it for clues, inspect things, and some clues are
   about what you can see (a stopped clock, a lit lamp).
2. **The suspects are characters.** A recurring cast per theme, with faces, voices and personas. One
   review of Murdoku calls its suspects "mere ciphers"; ours are not.
3. **Endless fair cases** from a seed, plus hand-picked story chapters.
4. **Its own rules variant** (decided): blocking and standable furniture, poses (sitting, lying), rule
   sets ([ADR 0006](../decisions/0006-furniture-marks-free-cells.md)), observation clues and clue search.
   Never use the name "Murdoku".

## The framing: you are the dollhouse's owner (decided)

You are a real, full-size person. The dollhouse is your toy and the hand on screen is your hand. The
strange thing in the story: overnight, someone sets your dolls up as a murder scene. Each case is you
working out what the toys "did" last night; the story across cases asks **who keeps doing this**.

Why: it makes you the one who acts (the owner said it "makes you an agent", like an FPS), it explains the
hand, the table and why there are endless cases, and it gives the campaign its meta-mystery. First person
is you imagining yourself small: you walk through your own dollhouse.

## The core loop

### A campaign case, minute by minute (decided: search plus logic)

| Time | What happens | What it feels like |
|---|---|---|
| 0:00 | **The morning.** The camera settles on the dollhouse; every suspect doll stands on the shelf. A short intro scene (the chapter's line, the victim found). | "What happened here?" |
| 0:30 | **The morning letter** lies inside the house in a pool of light, the one clue that always starts a case. You read it; it lands in your journal. | A clear first step. |
| 1–5 min | **Search.** You look around (orbit view or first person), hover papers, inspect them, turn them over. Each new clue plays the clue-found moment and fills a slot in the theme's indicator. The journal shows per suspect how many clues are still missing. | Discovery, small rewards. |
| along the way | **Logic.** As soon as a clue settles something, you place a doll: from the shelf in the orbit view, or holding it in first person. Search and logic alternate: a placement tells you where to look next. | The "aha", then "found it!". |
| end | **Every doll placed.** The victim appears on the last free cell; the only suspect in that room is the murderer. You accuse. | Certainty. |
| after | **The reveal**, a short replayable scene (below); the journal closes the chapter; a piece of the meta-mystery is added. | Payoff. |

### Search on or off (proposed)

Searching is the heart of the campaign, but nobody should get stuck and logic-only players should get
straight to the puzzle. One mode with a way out, not two games:

- **Investigate** (search plus logic) is the default in the campaign.
- **"Open the case file"** can be used at any time: the clues still missing appear in the journal at once.
  It counts like a hint ("solved with the case file"), with no other penalty.
- **A setting, "Start with the case file open",** is for players who only want logic.
- **Daily case:** the case file is open by default (a short, fair, comparable daily). The share card says
  which mode you played.
- **Endless:** whatever you chose last.
- **Difficulty is graded on the logic only;** where clues hide is a separate layer with its own seed fork
  (`fork('hide')`), so a seed gives the same puzzle in both modes.

### Clues in the world (decided by the owner in SPIKE-004 round 4)

1. **Every clue lies inside the house, on the board.** Nothing on the table around it.
2. **A clue is a paper lying in plain view** (letter, card, book, diary, photograph, newspaper, telegram;
   a family per theme: Christmas cards in the lodge, punch cards and printouts in the mainframe office, a
   ship's log on the station). No drawers. Writing on the back is the one twist.
3. **Only clues are selectable, and no paper is ever decoration:** paper means clue.
4. **Clues hide where they belong:** a clue about the clock lies by the clock. The generator must
   guarantee this.
5. **Never a false clue** (rule 6). The rules themselves are always known.
6. **Observation clues** (decided, needs assets): clues about visible states ("stood beside the clock that
   stopped", "sat by a lit lamp"). States differ by shape, motion or light, never by colour alone, read
   from the main view and from the inspect view. Assets need state variants: clock, lamps, kettle and fire
   first (SPIKE-003).

### Placing dolls

- **Orbit view** (the main view, about 57°, Top as the map): pick a doll from the shelf, drop it on a
  cell; the rim lights the row and column.
- **First person** (SPIKE-003 to SPIKE-007): walk with WASD, inspect papers, pick up a doll (the hand
  pinches it by the head, it shrinks to hand size), aim at a cell with a minimap, put it down. The
  verdict on walking moved during the discussion: SPIKE-003 said "a doll's-eye peek, not walking"; with
  ceilings and a quicker pace the owner liked walking, and SPIKE-007 now tunes it as a place to play.
  **Open:** whether first person is a full way to play or a mode for searching
  ([Q-36](../backlog/open-questions.md#q-36)), and the doll scale (dolls are about twice furniture
  scale, [Q-37](../backlog/open-questions.md#q-37)).

### Feedback, mistakes and hints (proposed)

- **Live:** row and column clashes (bookkeeping) and blocked cells. **On request:** whether a clue is
  broken. Showing broken clues live (as PBI-025 says now) lets players drag dolls until nothing is red,
  which kills the "aha". **Open:** [Q-38](../backlog/open-questions.md#q-38).
- **No fail state.** A wrong accusation can't happen if Accuse only enables on a complete, valid
  placement; instead a quiet star rating per case: no hints, no case file, no clue checks.
  **Open:** [Q-39](../backlog/open-questions.md#q-39).
- **Hints in steps,** delivered as the owner thinking aloud: (1) a nudge, the next useful clue sparkles
  after an idle spell or "Wonder where the colonel stood…"; (2) which clue matters; (3) what it rules out
  (crosses appear on the board); (4) place one doll. A setting: off, gentle, eager.
- **This needs a step solver that thinks like a person:** one engine that finds and explains the next
  deduction powers hints, difficulty grading and the generator's quality check. Today PBI-028 only counts
  solutions. (Decided: needed.)

### The ending: a replayable little scene (decided)

The murderer falls out of the placement by the rules, so the game must make the ending a moment:

- **The reveal** is generated from the solution, for any seed: the dolls walk in one by one to where they
  stood, the lights go down, a sound, a thud, a spotlight on the victim's room, the murderer turns. Dolls
  make small sounds.
- **Replayable** from the journal, and usable for the case intro, scenes between chapters and the trailer.
- Built on **one timeline system** (move a doll, change a light, move the camera, play a sound, show a
  line). Moves PBI-052 ("Replay the night") from "could" to "must".
- After the reveal the journal writes the chapter's ending; in the campaign, a piece of the meta-mystery
  goes on the corkboard.

### Difficulty and session length (proposed, to test)

| Case | Board | Clue kinds | Time (guess) |
|---|---|---|---|
| Tutorial chapter | 5×5 | room, beside an object, row/column; one new kind per case | 3–5 min |
| Daily | 6×6 or 7×7 | the full set, one hard step at most | 8–15 min |
| Campaign, later chapters | 7×7 to 8×8 | all kinds, observation clues, anonymous "someone" clues | 15–30 min |
| Endless | player's choice of size and difficulty | graded by the step solver | any |

New clue kinds are introduced one at a time in the tutorial chapter, each with a hand-picked case that
needs it.

## What brings players back

- **The daily case** (web and Steam): the same seed for everyone, one a day, a streak, a share card (a
  small picture of the solved dollhouse, the time, the mode, hints used). Seed date:
  [Q-14](../backlog/open-questions.md#q-14).
- **The campaign as books (decided):** each season is a book, each case a chapter. Chapters are
  **hand-picked generated seeds** dressed with hand-written intro and reveal lines: cheaper than hand-made
  cases and still fair, because the generator proved them.
- **A recurring cast per theme (decided):** 12–20 dolls per theme the generator picks from, so you get to
  know Colonel Ashby across cases. Personas (motive, secret) are flavour only and never touch the logic.
- **The meta-mystery:** who stages the murders? Each solved chapter adds evidence to a corkboard in the
  journal; a book ends with a special case that uses it.
- **Collections:** cast pages with portraits and personas you unlock, themes (new books), the polaroids
  of every find.
- **Photo mode** (proposed): pause, a free camera, tilt-shift and depth of field, time of day, hide the HUD,
  pose dolls, frames, save a picture. Steam screenshots are free marketing for a game this photogenic.
- **Seasons as content drops:** the Christmas lodge and garden for the winter sale, a haunted house for
  Halloween, then the courthouse, museum and ryokan (SPIKE-008 to SPIKE-011). Free updates first, for
  visibility and goodwill; paid theme books once there is an audience.

## Sound and voice

- **Wooden clacks** when dolls are picked up and put down, a room tone per theme, a music box in menus.
- **The clue-found moment** (SPIKE-006): about 1.2 s, skippable, the polaroid flies into the theme's
  indicator, a note that climbs with progress, bigger for a suspect's last clue and the case's last clue.
  Synthesized sound is good enough for mechanical and electronic themes; plan recorded one-shots for the
  acoustic ones (music box, bells, wax seal, pencil).
- **The owner's voice** (thinking aloud): barks that react to the case ("Stopped at ten past nine…"), never
  the same line twice in a session, mutable, also used as hint level 1.
- **Dolls' voices:** the cast is finite, so every line can be generated **once, at build time**, with a
  neural TTS (in-browser options like Kokoro or Piper, or a cloud voice) and shipped as files, with a toy
  filter; or a toy babble with text bubbles. **Open:** [Q-40](../backlog/open-questions.md#q-40). Steam
  requires AI-generated content to be disclosed on the store page.

## The Steam plan (proposed)

**Who the player is (decided: both),** as a funnel:

- **Web, free:** the daily case, in the browser (the tech already runs there). Habit, sharing, word of
  mouth. It can go live soon after P4 as a living demo that tests whether the puzzle is fun.
- **Steam, premium:** the story campaign (books), endless cases, all themes, photo mode, search with
  first person. One codebase.
- **Mobile later:** the daily case fits a phone; needs the one-page layouts and touch placing.

**Comparable games:**

| Game | What it shows |
|---|---|
| Murdoku (books and a free web version, new cases twice a week) | The rules work and people like them; thin characters and story are the gap we fill. The free web niche is partly taken. |
| LinkedIn's Queens (daily) | The board shape (one per row, column and region) is a daily habit at huge scale. |
| Murdle (books and a daily web puzzle) | Recurring suspects and a light comic story sell deduction puzzles. |
| The Case of the Golden Idol | Observation plus deduction in hand-made scenes; the "find it in the scene" pleasure. |
| Hexcells, Islanders | Small, cheap, very polished puzzle games sell steadily. |
| Unpacking, Lumino City | Miniature, readable worlds and a photographed-model look in games. |
| Shadows of Doubt | Procedural cases can feel samey: the reason for chapters, cast and story. |

**Price:** about **$12.99–14.99** at launch (more content than Hexcells, less than Golden Idol). Open:
[Q-41](../backlog/open-questions.md#q-41).

**Demo and Next Fest:** a demo with the tutorial chapter (3–4 cases in the manor) and that week's daily
case; the Steam page up early to collect wishlists from diorama GIFs (searching, the clue-found moment,
the reveal).

**Capsule and trailer:** the capsule is the dollhouse at night with a doll lying still and the hand
reaching in. Trailer (30–45 s): the dollhouse in the morning, the hand, a paper turned over, the
clue-found moment, dolls placed with wooden clacks, the "aha", the reveal scene, the hook line.

**Before the Steam page:** a trademark check on "Dollhouse Doku".

## What the HUD needs

The table is the HUD: the dollhouse in the middle, **the doll shelf** on one side, **the journal** on the
other. Everything else stays small and themed, and the board stays readable first (clarity beats charm).
Elements, by when you meet them:

### At the start of a case
- **Doll shelf** (exists): every suspect starts on it. A doll's state shows on the shelf: on the shelf,
  in hand (raised, outlined), on a cell (dimmed, with its cell's name). Hover shows its name.
- **Case intro** (PBI-049): a short scene and a card in the theme's words (chapter, setting, cast); ends
  on the morning letter.
- **The morning letter:** inside the house, in a pool of light with a sparkle; always selectable.

### While searching
- **Hover cue:** an animated outline on clue papers (SPIKE-004), only on clues.
- **Hover label and action prompt, one verb:** "click to read", "click to pick up Lady Wren",
  "click to put Colonel Ashby on C5", and a greyed reason when it can't ("Miss Hartley stands on E3").
  Placed left of the pointer, never under the hand.
- **Inspect view:** the paper large on the left, a card on the right (name, a line, front or back, the
  clue in pencil with its polaroid, "Put it back"); drag to turn it over; Esc or E closes.
- **Clue-found moment** (SPIKE-006): glow, themed burst, the polaroid flying into the indicator, a slot
  filling, a climbing note; tier 2 for a suspect's last clue, tier 3 for the case's last; skippable;
  a reduced-motion variant.
- **Progress indicator:** themed per theme (wax seals, console lamps, baubles; the punch card needs
  work), top centre, grouped per suspect; see-through in first person and lit on a find.
- **Toast on a find:** "Noted in your journal · Colonel Ashby: 2 of 2".
- **Idle nudge:** after a quiet spell the next useful clue sparkles (hint level 1).

### The journal (the hub)
- **Case page:** the rules in short, the per-suspect tallies ("Colonel Ashby: 1 of 2"), the mode
  (investigate or case file), the "Open the case file" button.
- **Suspect pages:** portrait, persona, each found clue written in pencil with its polaroid.
- **Notes:** crosses and initials per cell (rules.md's notes grid). **Open:**
  [Q-42](../backlog/open-questions.md#q-42), notes on the board itself (chalk crosses, name tags) or a
  grid page in the journal, or both mirrored.
- **Story pages:** the chapter text, the cast pages, the meta-mystery corkboard, replays of past reveals.
- **Views:** the book on the table (shows polaroids landing; for the tutorial and the story), a
  **docked page** for solving, a reading view (two pages above 900 px wide, one below; ←/→, **J**). In
  first person the docked page slides in for a few seconds after a find, read-only; J pins it.
- **Opens itself only after the first find**, not every find (SPIKE-004).

### While placing
- **Board feedback:** hover lights the cell, its row, column and room, and the row letter and column
  number on the rim; row and column clashes tint red live; blocked cells refuse a drop with a reason;
  an optional "show free cells" setting (ADR 0006).
- **Clue check on request** (proposed): a button that marks broken clues; counts as a hint.
- **In first person:** the held doll is the inventory (no extra HUD); a **minimap** (top view, rooms,
  dolls placed, you as an arrow, the aimed cell and "Lady Wren → B2"); a **quick picker** row with every
  doll's portrait, key (1–6 or the wheel) and where it is; **Q** puts the held doll back; a **room title**
  when you enter a room, in the theme's lettering (SPIKE-007).
- **Camera:** Top / Iso, turn 90° (Q/E in the orbit view), zoom, and the switch to first person (F).

### Case status (always, quietly)
- Chapter and case name, clues found x of y, dolls placed x of N, hints used. Time only in the daily
  case, and only on the share card.

### The ending
- **Accuse:** enabled only when every doll is placed with no clashes; the victim appears on the last free
  cell ([Q-17](../backlog/open-questions.md#q-17)); a themed confirm ("Accuse Colonel Ashby?").
- **Reveal scene,** skippable, replayable from the journal.
- **Result card:** the murderer, stars (no hints, no case file, no checks), the share card in the daily,
  "next chapter".

### Settings that touch the HUD
Search on or off ("Start with the case file open"), nudge level (off, gentle, eager), live clue checks
on or off (if Q-38 allows it), show free cells, sound and voice volume, mute, reduced motion, first-person
mouse sensitivity.

### Layout rules
- Readable at 1920×1080 and on a narrow window: the journal folds to one page, the shelf becomes a tray.
- The hover label, the doll tooltip and the prompt share one slot near the pointer, never two at once.
- Dev toggles stay out of the player's layout (H hides them; `?play` starts hidden).
- Everything themed through the theme seam (fonts, ink, ornaments), within the game layer's ornament roles
  ([aesthetic layers](../lookdev/aesthetic-layers.md)).

## Engines this needs

1. **A step solver that thinks like a person** (hints, difficulty, generator quality).
2. **Piece metadata** on everything placed: name, kind, blocking or standable, text, states, clue slots
   (SPIKE-003, SPIKE-004). It also feeds the rules' blocked cells and the legend.
3. **A clue-placement layer** in generation: which paper carries which clue, where it lies (where it
   belongs, visible from all four views, inside the board), its own seed fork.
4. **A timeline system** for scenes: intro, reveal, chapter scenes, trailer shots.
5. **A sound seam:** synthesized voices plus recorded one-shots, a pitch ladder, volume and mute.

## How this becomes PBIs (proposal, not done yet)

**No PBIs have been made from this document.** When the owner likes the design, they ask a session to
"make PBIs from `docs/design/game-loop.md`", and it follows this recipe and the
[backlog rules](../backlog/README.md#creating-things).

### What the spikes already give, and what they don't

- **The spikes (SPIKE-003 to SPIKE-007) prove the feel** of searching, inspecting and turning papers, the
  journal with polaroids, the clue-found moment, walking, holding dolls and the first-person HUD. Their
  code is throwaway ([git workflow](../conventions/git-workflow.md)): it lives in the dev route, uses
  position tables instead of piece data, and fakes object states and the case.
- **Not in any spike:** the story (the owner frame, chapters, books, cast, meta-mystery), search on or off
  and the case file, how mistakes and clue checks work, hints and the step solver, the reveal scene, the
  daily case and sharing, photo mode, voices, the Steam plan.
- So every PBI **builds the real thing in its own system** (`src/lib/hud`, `scene`, `gen`, `themes`,
  `assets`), and names the spike files it may start from (for example SPIKE-004's `search-journal.ts`).

### The recipe

1. **Settle the questions that change scope first:** Q-36 (how far first person goes) and Q-45 (a new
   phase). The others (Q-37 to Q-44) can stay open and be noted in the PBIs they affect.
2. **Refine the existing PBIs** the design changes, with a Log line each:
   - PBI-025: broken clues only on request (Q-38); clue cards move into the journal.
   - PBI-026: notes on the board and in the journal (Q-42).
   - PBI-027: Accuse, the result card and stars (Q-39).
   - PBI-034: difficulty from the step solver.
   - PBI-049: the intro as a scene ending on the morning letter.
   - PBI-050: clue discovery follows the owner's clue rules (papers in plain view, only clues selectable).
   - PBI-051: personas belong to a recurring cast per theme.
   - PBI-052: the reveal from "could" to "must", built on the scene timeline.
   - PBI-008 and PBI-024: first person, depending on Q-36.
3. **Create the new drafts** below, numbered from PBI-065 (check the tracker for the next free number
   first). Each gets a why, 2–4 rough acceptance criteria, a size, a `model`, `depends_on`, and
   `plan_ref: "docs/design/game-loop.md → <section>"`. Add each to its phase table and to the tracker
   in the same commit.
4. **Split anything above L** (the journal, first-person play and the campaign are likely splits).
5. **Then refine the next phase's PBIs** as usual; the rest stay `draft` until their phase is near.

### The proposed new PBIs

| Proposed PBI | Phase | Size | Model | Depends on | Design section |
|---|---|---|---|---|---|
| Step solver that finds and explains one deduction | P4 | L | opus-high | PBI-028 | Feedback, mistakes and hints |
| Clue placement in generation (which paper, where it lies) | P4 | M | opus-medium | PBI-033, piece metadata | Clues in the world |
| Daily case with share card and streak | P4 (or P8) | M | opus-medium | PBI-035 | What brings players back |
| Piece metadata and clue slots on placed pieces | P5 | L | opus-medium | PBI-037, PBI-059 | Engines this needs |
| Paper clue props per theme, front and back text | P5 | M | opus-medium | piece metadata | Clues in the world |
| Observation-prop states (clock, lamps, kettle, fire first) | P5 | M | opus-medium | piece metadata | Clues in the world |
| Ceilings per theme | P5 | M | opus-medium | PBI-061 | Placing dolls |
| Inspect and pick from the orbit view | P3 | M | opus-medium | PBI-024 | What the HUD needs → while searching |
| The journal (case page, suspect pages, docked page, reading view) | P3 | L, split | opus-medium | PBI-023 | What the HUD needs → the journal |
| Sound seam and reward sounds | P6 | M | opus-medium | none | Sound and voice |
| Search mode and the case file | P7 | M | opus-medium | clue placement, the journal | Search on or off |
| Clue-found moment and the themed progress indicator | P7 | M | opus-medium | the journal | What the HUD needs → while searching |
| Hints in steps and the idle nudge | P7 | M | opus-medium | step solver, the journal | Feedback, mistakes and hints |
| Scene timeline system (intro, reveal, chapter scenes) | P7 | L | opus-medium | PBI-041 | The ending |
| First-person play (hold and place dolls, minimap, quick picker, room titles) | P7 or P8 | L, split | opus-medium | inspect, Q-36 | Placing dolls |
| Campaign: books, chapters from curated seeds, recurring cast, meta-mystery | P8 | L, split | opus-medium | PBI-049, PBI-051 | What brings players back |
| Photo mode | P8 | M | opus-medium | PBI-045 | What brings players back |
| Steam page, demo and Next Fest build | P8 | M | opus-medium | campaign | The Steam plan |

P8 ("Campaign and release") exists only if the owner says yes to Q-45; otherwise those rows go to P7 as
`could`.

## Open questions

New ones are in [open-questions.md](../backlog/open-questions.md): Q-36 (first person: full play or
search mode), Q-37 (doll scale), Q-38 (live clue checks), Q-39 (mistakes and stars), Q-40 (voices),
Q-41 (price), Q-42 (where notes live), Q-43 (the clue-found moment's details: one-clue suspects, the
motif's span, smaller rewards for meta-mystery finds), Q-44 (a turn-over hint), Q-45 (a new phase for the
campaign and retention work).

## Sources

- [murdoku.com](https://murdoku.com); [Destructoid on Murdoku](https://www.destructoid.com/this-murder-mystery-sudoku-might-be-my-new-puzzle-game-obsession/);
  [Murdoku, the book](https://mitpressbookstore.mit.edu/book/9781454961796)
- [LinkedIn Queens rules](https://mspiegel.github.io/queens-without-backtracking/QUEENS.html)
- Spikes: [SPIKE-003](../backlog/phases/P1-look-development/SPIKE-003-first-person-walk-and-inspect.md),
  [SPIKE-004](../backlog/phases/P1-look-development/SPIKE-004-search-and-journal.md),
  [SPIKE-005](../backlog/phases/P1-look-development/SPIKE-005-hold-a-doll-in-first-person.md),
  [SPIKE-006](../backlog/phases/P1-look-development/SPIKE-006-clue-found-reward.md),
  [SPIKE-007](../backlog/phases/P1-look-development/SPIKE-007-integrate-the-spikes.md)

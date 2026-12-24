---
id: SPIKE-012
title: Where can clues live, and how can they look different?
phase: P1
status: review         # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 4h            # hard stop; report what you found when it runs out
depends_on: [SPIKE-004, SPIKE-006, SPIKE-007]
plan_ref: "Phase 7 → Story layer (clues found in the world)"
created: 2026-12-24
updated: 2026-12-24
---

# SPIKE-012 — Where can clues live, and how can they look different?

## Question
The owner, after playing SPIKE-004's search: the clues are "way too dull and repetitive". Every clue
is a paper prop lying on a surface, and the seven look much the same. Two questions:
1. **Where can clues be placed**, using props and objects too, not only paper on a surface?
2. **How can their look vary**?

"I know we are just doing a spike, but I need to see it in front of me." So the deliverable is
something to play, not a document.

## Approach
Built in the lookdev on the integration branch's search (SPIKE-004, SPIKE-006, SPIKE-007), in its
own files, behind a URL switch so nothing else changes:

| URL | What it shows |
|-----|---------------|
| `/lookdev?clues=variety` | The manor with seven varied clue carriers in place of the papers. |
| `/lookdev?clues=variety&theme=haunted` | The haunted house, its own seven. |
| `/lookdev?clues=variety&theme=ryokan` | The ryokan, its own seven. |
| `/lookdev?clues=gallery` | All 21 carriers side by side on one table; click one to pick it up. |

- **The case stays SPIKE-004's** (the same seven slots, suspect ids and intended solution), but each
  theme gets its own people, room names, journal title and opening note and its own clue texts in
  [rules](../../../rules.md) wording (`clue-case.ts`). So the journal, the toasts and the reward
  now read in the theme's names in these three themes (they used the manor's everywhere before).
- **Carriers** (`clue-carriers.ts`, faces in `clue-faces.ts`): seven per theme, no two alike. Each
  builds a model for the house and a fresh one for the inspect view, with its readable face up,
  plus its **interaction** (an `Act` in `search-inspect.ts`):
  - `anim`: click (or the button, or Space) plays an animation: open a lid, untie, put two halves
    together, hold to the light. The clue is noted when it ends.
  - `wipe`: drag over the surface to rub off dust, steam or moss; the clue is noted when most of
    it is clear. Space wipes it by itself (needed in first person, where the mouse is locked). The
    film is shared with the house, so the mirror stays wiped where it lies.
  - plus SPIKE-004's `turn` (read on the back) and `read` (read on the face).
- **Placement is explicit, per clue and per theme** (`clue-variety.ts`): a spot and a turn, with
  the surface found by a ray cast from a chosen height (so a ray never lands on the wrong piece),
  or a height given outright (a wall, a lathed table top a ray can't hit, the drawer tray).
- **Covers** in the house: a hidden clue sits under something the player lifts first (the desk
  drawer, a settee cushion, a bell jar, a zabuton, a stone lantern's cap). The clue can only be
  picked once its cover is open; the idle nudge points at the cover.
- **The opener** keeps SPIKE-004's pool of light, tinted per theme: morning sun, moonlight,
  lantern amber.
- **Gallery** (`ClueGallery.svelte`): its own renderer over the page, a row per theme, each carrier
  labelled with its name and its tag (interaction · look · placement). Click one: the same inspect
  view and interaction as in the house.

Not done (timebox): the other seven themes keep the papers; carriers have no hover or found state
of their own beyond the existing cues; no sound per interaction; `reset` doesn't put covers back.

## Findings

### 1. The carriers built, per theme

| Slot | Clue (rules kind) | Manor | Haunted house | Ryokan |
|------|-------------------|-------|---------------|--------|
| letter | in room (`inRoom`) | **sealed letter**: break the seal, it slides out · floor, in a sunbeam | **two spirit slates** tied face to face: untie, open, chalk writing · floor, in a moonbeam | **knotted letter** (musubi-bumi): untie, it unfolds · tatami, in lantern light |
| card | top row (`inRow` edge) | **gold pocket watch**: open the lid, engraved inscription · up high, on top of the bookcase | **planchette**: turn it over, letters scratched underneath · on the séance table, on the spirit board | **ema plaque**: turn it over, a wish brushed on the back · hung on the back wall by the tokonoma |
| diary | in room | **cigar case**: turn it over, gilt stamping · inside the desk drawer (open the drawer first) | **muddy hobnail boot prints**: no writing, physical evidence · on the floor | **folding fan**: open it, a poem signed · under a zabuton (lift it first) |
| photo | beside a bed / bath (`besideFurniture`) | **lady's glove**, monogrammed E H in chain stitch · on the floor beside the bed | **music box**: open the lid, an engraved plate, a dancer rises · on the floor beside the cot | **camellia hairpin**: no writing, hana is her name · on the rim of the bath |
| linen | in room | **hand mirror** under dust: wipe it, a name scratched in the glass · on the dressing table | **sampler**: cross-stitch name and date · framed on the nursery wall | **bronze mirror** steamed over: wipe it, rouge writing · on the towel bench |
| paper | only one in room (`aloneInRoom`) | **briar pipe**, J·P on its silver band · under the settee cushion (lift it first) | **glass plate negative**: hold it to the light, one figure at the table · under a bell jar (lift it first) | **wind chime's poem slip** (tanzaku) · hanging high on a bamboo stand |
| telegram | relative (`relative`, below) | **torn photograph**: put the scorched halves together · in the parlour hearth's ashes | **mossy headstone**: wipe the moss, an epitaph · outside, in the graveyard on the world table | **clerk's seal** (hanko), red-inked, with its impression · outside, inside a stone lantern (lift the cap first) |

Kinds per theme: seven of seven distinct carriers in each theme. Interactions per theme: the manor
has open ×1, untie/break ×1, turn ×1, read ×2, wipe ×1, join ×1; the haunted house open ×2, turn
×1, read ×2, light ×1, wipe ×1; the ryokan open ×2, turn ×1, read ×3, wipe ×1. Placements per theme:
floor, table top, up high, wall, inside a drawer or under/inside a cover, and outside the house.

### 2. Catalogue: where clues can live

What reads as a **fair** clue in a logic puzzle: the player must be able to see where it is (the
room, the piece of furniture) and who it points to (a name, a monogram, a possession), and the
journal line must say exactly what it means. Everything below was judged against that.

| Placement | Examples (built in **bold**) | Fair? | Notes |
|-----------|------------------------------|-------|-------|
| **On the floor** | **sealed letter, slates, knotted letter, glove, music box, boot prints** | yes | The default. Works best with a light pool or a strong colour against the floor (the first clay prints vanished on dark boards; pale clay reads). |
| **On a table or surface** | **planchette, hand mirror, steamed mirror, hairpin** | yes | The classic. Lathed or cloth tops are not hit by a downward ray: give the height. |
| **Up high** | **watch on the bookcase**, **wind chime** | yes | Ties in nicely with "top row" clues. From the orbit view it is easy to see; in first person you look up. Chandelier, curtain pelmet, top of a wardrobe: same family. |
| **On a wall** | **sampler, ema**; a mirror written on, a plaque, a pinned exhibit card, a portrait | yes | Walls fold and lower in the orbit view: a wall clue must hang on a wall that stays up (the back and left walls) or on an interior wall. |
| **Inside furniture** | **cigar case in the desk drawer**; a box, a book, a vase, a clock case, a wardrobe | yes, with a cue | The container needs a hover label that says "open the drawer", and the nudge must point at the container. One level deep only: a box in a drawer is too much. |
| **Under something** | **pipe under a cushion, fan under a zabuton, plate under a bell jar**; a rug corner, a pillow, a cloche | yes, with a cue | Reads well: lifting is satisfying and the cover stays lifted (proof you searched there). Covers must contrast with what they sit on (a mustard cushion on a mustard settee vanished; dark green reads). |
| **Behind something** | a painting that swings, a screen, a hanging scroll | probably | Not built: a painting on a folding wall moves with the wall. Needs the wall rig to carry it. |
| **In a fireplace, ashes, a bin** | **torn photo in the hearth** | yes | "Destroyed but not quite" is a good story beat; scorched edges sell it. |
| **Outside the house** | **headstone in the graveyard, seal in a stone lantern** | yes, sparingly | Breaks SPIKE-004's round 4 rule (every clue inside, so first person can reach it). One per case at most, on a theme whose world has a story (graveyard, garden). Not where the board sits under the house. |
| **On a doll's own cell / in a pocket** | a coat pocket, a dropped handkerchief beside a chair | not built | Tempting, but it points at a cell, which is the solution itself. Avoid in the generator. |

### 3. Catalogue: what carries a clue

| Family | Examples (built in **bold**) | Suits rule kinds |
|--------|------------------------------|------------------|
| **Writing on paper** | **sealed letter, knotted letter, tanzaku**, a telegram, a diary | anything: can say anything. Keep it for the opener and one or two more. |
| **Writing on an object** | **engraved watch lid, gilt-stamped case, scratched mirror, slate chalk, epitaph, ema, sampler, scratched planchette, silver band** | names and places (`inRoom`, `inRow`, `aloneInRoom`): an object can carry a short line. |
| **Marks of ownership** | **monogrammed glove, camellia hairpin (her name), pipe initials, a clerk's seal** | "X was here" (`inRoom`), "X beside Y" (`besideFurniture`, `besideObject`) when its spot is the clue. |
| **Physical evidence (no writing)** | **boot prints**, a stopped clock, a spilled glass, a burnt-down candle, a wet umbrella | presence (`inRoom`, `besideFurniture`); the journal line carries the meaning. Needs an identity marker (hobnails = the gravedigger). Fairest when the theme's cast has visible trades. |
| **Pictures** | **torn photo, glass negative**, a portrait, a silhouette | relations (`relative`, `sameRoomAs`, `aloneInRoom`): a picture shows two people at once, or one alone. The best carrier for relative clues found so far. |
| **Mechanisms** | **music box, watch, fan**, a locket, a clock case | anything short; the interaction is the reward. |

### 4. Catalogue: how the look varies

- **Material**: paper, wax, gold, leather, kid, glass, briar, slate, porcelain, lacquer, washi,
  bronze, stone, embroidery. In one theme, aim for no two clues in the same material.
- **Shape and size**: flat sheet, disc, block, figure, hanging strip, upright stone. From the orbit
  view, silhouette is what tells them apart: a disc, a cross, a fan shape, a hanging strip.
- **Colour and age**: fresh vs scorched (torn photo), dusty (mirror), steamed (bronze mirror),
  mossy (headstone), wax-sealed (letter), red ink (seal), gold leaf.
- **Hand**: ink copperplate (letter), engraving (watch, epitaph), gilt stamping (cigar case), chalk
  (slates), cross-stitch (sampler), brush (ema, fan, tanzaku), a seal (hanko), a pictogram
  (the photo, the negative) and none at all (prints, hairpin).
- **How the find is shown**: a pool of light tinted per theme (sun, moon, lantern; built), the
  existing outline/glint/tint hover cue, the found card's polaroid. Not built, worth trying: dust
  motes in a shaft, a cat that sits on a clue and moves when clicked (the manor's cat did this by
  accident in one screenshot), a draught that flutters a paper, a moth at a candle.
- **Per-theme carriers** (the ideas behind the three built sets, and for the others):
  - Manor: sealed letters, calling cards, pocket watches, cigar cases, gloves, fans, lockets.
  - Haunted: spirit slates, planchettes, automatic writing, spirit photographs, mourning brooches,
    headstones, writing that appears in frost.
  - Ryokan: knotted letters, ema, sensu, tanzaku, hanko, folded paper, noren, tenugui.
  - Courthouse: exhibit bags with tags, dockets, a gavel, a stenographer's tape, a sworn affidavit.
  - Museum: specimen labels, catalogue cards, a pinned insect's tag, a cracked vitrine.
  - Lodge: gift tags, tree cards, a stocking with a name, frost on a window, a snow print.
  - Space: a punch card, a logbook tape, a pressure gauge stopped, a holo-slate.

### 5. What worked
- **Interactions** are the biggest win: break a seal, open a watch, wipe a mirror, hold a plate to
  the light, join two halves. Each is a second or two and makes the find feel earned. The wipe is
  the most tactile; the light is the most magical (the negative appears).
- **Covers** in the house (drawer, cushion, jar, zabuton, lantern cap): lifting something is a good
  search verb, and the lifted cover stays lifted, a record of where you have looked.
- **Per-theme carriers** sell the theme much more than per-theme paper colours would: the slates
  and the glass negative are pure séance, the ema and hanko pure ryokan.
- **Explicit placement** (spot + ray height, or given height) ends the "swallowed paper" problem:
  nothing is dropped on whatever happens to be under it.
- **Pictures for relative clues**: the torn photo and the negative show a relation at a glance.
- **The gallery** makes the variety obvious: 21 silhouettes on one table, no two alike.

### 6. What didn't (or not yet)
- **Small carriers vanish from the orbit view** (the pipe, the hairpin, the glove): some needed
  scaling up past dollhouse scale (×1.4–1.5). The generator needs a minimum on-screen size.
- **Lacquered materials read grey in the inspect view**: the kit's clearcoat mirrors the inspect
  view's bright room on a face turned to the viewer. Carriers use satin paint instead. A real
  inspect view needs its own environment.
- **Dark on dark** (clay prints on dark boards, a cushion the colour of its settee): every carrier
  needs a value step from its surface; this is a check the generator can run.
- **Two planchettes**: the haunted séance table already has one as dressing. A prop that is a clue
  carrier must not also appear as dressing.
- **Inspect framing**: the camera fits the closed state; opened things (the letter, the joined
  photo, the opened slates) can end too big or too small. Fit to the bounds of both states.
- **Fonts**: the ryokan's brush hand falls back to a local Mincho; a real brush face is needed.

### 7. What the real game's generator needs to know
- A **carrier catalogue per theme**, each entry with: material family, silhouette, size, the
  interaction (read, turn, open, wipe, light, join), which **rule kinds** it can carry (table above),
  and which **placements** it fits (floor, surface, high, wall, inside, under, outside).
- **Placements are anchored to furniture**, not to free space: "on the dressing table", "inside the
  desk", "under the settee's cushion", "on the bookcase top". That matches
  [ADR 0006](../../../decisions/0006-furniture-marks-free-cells.md): furniture is already in the case
  model; the clue anchor is a slot on a furniture piece (a named surface, a drawer, a cover).
- **Rule kind ↔ placement fit**: a "top row" clue up high on the back wall, a "beside a bed" clue on
  the floor by the bed, an "in room" clue anywhere in that room, a relation as a picture. The
  generator should prefer placements that echo the clue; never place a clue on a suspect's own
  answer cell.
- **Variety constraints per case**: no two carriers of one family, at most one outside, at most two
  behind covers, at least three different interactions, one opener in a pool of light.
- **Checks**: a minimum on-screen size from the main view; a value step against the surface; not
  under a wall that folds; not the same prop as the dressing; reachable in first person.
- **The clue text and the carrier are separate**: the journal line is always the rules wording;
  the carrier only has to point at it (a name, a place, a picture). Physical evidence needs the
  journal line to explain it.

## Decision and follow-up PBIs
Recommendation (owner to decide):
1. **Adopt interactions as a first-class part of a clue** (open, turn, wipe, light, join), with
   covers in the house. Draft a PBI for the clue-carrier model (carrier, interaction, placement
   slot on furniture) in the story layer (P7).
2. **Each theme gets a carrier set of 8–12**, picked from the catalogues above; papers become one
   family among several. Draft a PBI per theme pack when themes are built for real (P5/PBI-036).
3. **Placement slots on furniture** in the asset spec (PBI-058): every furniture piece names its
   surfaces, its drawers and its covers.
4. **An inspect view with its own environment** so materials read true (folds into the inspect
   work after SPIKE-003/004).

## Links
- [SPIKE-004: searching with a pencil journal](SPIKE-004-search-and-journal.md)
- [SPIKE-006: the clue-found reward](SPIKE-006-clue-found-reward.md)
- [SPIKE-007: integrating the spikes](SPIKE-007-integrate-the-spikes.md)
- Screenshots: [docs/lookdev/spike-012/](../../../lookdev/spike-012/): `gallery.jpg`,
  `manor-house.jpg`, `manor-watch-opened.jpg`, `haunted-house.jpg`, `haunted-spirit-slates.jpg`,
  `haunted-glass-plate-lit.jpg`, `ryokan-house.jpg`, `ryokan-fan-opened.jpg`
- Code: `src/routes/(dev)/lookdev/clue-case.ts`, `clue-carriers.ts`, `clue-faces.ts`,
  `clue-variety.ts`, `ClueGallery.svelte`; small seams in `search-inspect.ts` (`Act`),
  `search-props.ts` (`Cover`), `Search.svelte`, `SearchHud.svelte`, `search-case.ts`
  (`JOURNAL`), `Scene.svelte` (`__cam.focus`, dev)

## Log
- 2026-12-24: built on branch `claude/spike-012-clue-variety-254975` (from the integration branch):
  `?clues=variety` in the manor, haunted house and ryokan (seven distinct carriers each, five
  interactions, covers in the house, explicit placement), `?clues=gallery` with all 21; journal,
  toasts and reward use the theme's names in these three. Checked in the browser (every carrier
  opened and played in the house's inspect view and in the gallery); screenshots in
  `docs/lookdev/spike-012/`; `yarn check`, `yarn test` and eslint on the lookdev clean; set to
  review.

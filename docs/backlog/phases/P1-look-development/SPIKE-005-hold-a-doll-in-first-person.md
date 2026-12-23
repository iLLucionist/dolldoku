---
id: SPIKE-005
title: Can you hold a doll in first person and put it on a cell, and should it shrink to hand size?
phase: P1
status: review         # draft | ready | in-progress | review | done | blocked | dropped
priority: could        # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 2h            # hard stop; report what you found when it runs out
depends_on: [SPIKE-003, SPIKE-004]
plan_ref: ""
created: 2026-12-23
updated: 2026-12-23
---

# SPIKE-005 — Can you hold a doll in first person and put it on a cell, and should it shrink to hand size?

## Question
The owner, after trying the walk mode: "First person: I think it would be really cool that you can pick
up a doll and that you hold it in your hand (like a gun, but different). That when you point, it shows
where you might put it (like row + column), like 'click to put Colonel in C5' or something. I am, for
continuity, only wondering whether there should be an animation where the doll becomes hand size or not."

So: does holding a doll and placing it from first person feel good or awkward, and does the doll shrink
to hand size on the way to the hand (and grow back on the way down), or simply appear there?

## Approach
Throwaway code in the lookdev scene (`/lookdev`), on top of SPIKE-004's walk mode. The flight in and out
of first person and the clue-paper picking are untouched; so is the orbit view's pick-up and drop.

- `walk-hold.ts` (new): the held doll and the floor marker. Picking up makes a copy of the board doll and
  draws it in the top layer's hand scene (drawn last, depth cleared: walls and furniture never cut it),
  at the lower right of the walk camera, turned three-quarters toward the middle of the view. It bobs
  while walking and lags behind (a damped spring) when the view turns. Tone mapped with AgX while held,
  like the house's post chain, so it matches the board doll. The marker is the board's cell marker
  texture in the doll's colour, pulsing, drawn in the overlay and seen fainter through furniture.
- `Walk.svelte`: a click or E on a doll picks it up (instead of the inspect view). While holding, the
  centre ray hits the floor (or the piece of furniture in front of it: the cell it stands on); the
  popover says "Click to put Colonel Ashby on C2", or "Miss Hartley stands on E3", "C5 is too far"
  (beyond 3 units), "Step aside to put Lady Wren on D2" (the cell you stand in). A click or E puts it
  there; Q (or Esc when the mouse isn't locked) puts it back on the shelf; leaving the walk returns it
  to the cell it came from. X switches the A/B.
- `Cast.svelte`: two hooks (`castActions.lift` and `land`): lift a doll off the board (stops its idle or
  its fall), and let it land on a cell from a point in the air with the orbit view's fall, bounce and
  rock.
- The A/B (`X` in walk mode, `?holdscale=shrink|none`, shrink by default):
  - **shrink:** on pick-up the doll shrinks to a quarter of its height while it rises off its cell, then
    flies to the hand (0.32 s); on putting down it flies from the hand to just above the cell and grows
    to board size in the last part of the flight, then falls the last 0.2 units and bounces.
  - **none:** it vanishes from the board and is in the hand at once; on putting down it vanishes from the
    hand and drops onto the cell from just above it.

Try it: `/lookdev?play&dolls=board`, F to fly in, point at a doll, click. Add `&holdscale=none` for B.
Dev: `__walk.take(id)`, `__walk.put()`, `__walk.stow()`, `__walk.aim()`, `__walk.holdMs(ms)` (slow motion).

## Findings

### In pictures

| | |
|---|---|
| ![Pointing at a doll](../../../lookdev/spike-005/01-point-at-doll.jpg) | ![Shrinking off its cell](../../../lookdev/spike-005/02-shrink-mid.jpg) |
| 1. Pointing at a doll: "E or click: pick up". | 2. Shrink, mid-flight (slowed down): it shrinks while it rises off its cell... |
| ![On its way to the hand](../../../lookdev/spike-005/03-shrink-later.jpg) | ![The placement prompt](../../../lookdev/spike-005/04-placement-prompt.jpg) |
| 3. ...then swoops to the hand. | 4. Held, aiming: the pulsing marker on C2 and "Click to put Colonel Ashby on C2". |
| ![Growing on the way down](../../../lookdev/spike-005/05-grow-mid.jpg) | ![Dropped](../../../lookdev/spike-005/06-dropped.jpg) |
| 5. Put down (slowed down): it flies out small and only grows near the cell. | 6. Landed on C2: back at board size, twice your height. |
| ![Held](../../../lookdev/spike-005/07-held.jpg) | ![A taken cell](../../../lookdev/spike-005/08-cell-taken.jpg) |
| 7. Lady Wren in hand, in the bedroom. | 8. A taken cell: grey marker, "Miss Hartley stands on E3", no click. |

All taken in headless Edge at 1920 × 1080 (halved), the camera driven from the console; the "Click to
look around" line is there because headless Edge has no pointer lock.

### Does holding a doll and placing it from first person feel good?
Good, not awkward, and it changes what the walk mode is. SPIKE-003 concluded the walk is a peek, not a
way to play; with a doll in hand it becomes a way to play. Picking up is one click on what you look at;
the doll in the corner is a clear "you are carrying this"; the marker plus the cell's name answers the
owner's "row + column" exactly, and it is the only place first person shows the grid's language at all
(the board's labels are off in first person). Naming the cell is what makes it work: you can't count
cells from the floor, but you can read "C2".

What is less good:
- **You look down to place.** At the walk's eye height (0.55) a cell one or two units away is 15 to 30°
  below the horizon, so placing is look down, click, look up. It reads fine, but it is a lot of mouse for
  six dolls; cells further than about 2 units are thin slivers of floor (the 3-unit reach is the limit
  where the marker is still readable).
- **Furniture decides less than it should.** Aiming at an armchair or a piano names its cell (the ray
  steps into the piece), and the doll is put down standing inside the armchair (the orbit view does the
  same today). The real game needs ADR 0006's free and blocked cells here: "C3: the table is in the way".
- **No hand.** The doll floats at the lower right; it reads as a held item, but nothing holds it. The
  orbit view's gloved hand, pinching the doll by the head, would tie both views together (a follow-up,
  not tried in this timebox).

### Shrink or none?
**Shrink.** The scale question is sharper than it sounds: dolls are about 1.1 units tall and the walk's
eye is at 0.55 (furniture scale), so a doll on the board is twice your height, and in your hand it's a
figurine. Something has to change its size; the only choice is whether you see it happen.

- **Shrink** shows where the doll went: it leaves its cell, gets small and comes to you; putting down,
  it leaves your hand, flies to the cell and grows into place. At 0.32 s it doesn't slow play. It
  reads as toy magic, which suits a dollhouse.
- **None** is a cut: the doll vanishes from the board and is in the corner; you lose where it went
  unless you were looking right at it. Putting down is better than picking up (the doll appears above
  its cell and falls, so you see where it landed), but the pick-up is a jump.

How the shrink is timed matters more than whether it's there. A first version scaled evenly along the
flight; putting down, the doll reached board size while still near your face and filled the top of the
screen for a moment. Now the size changes near the cell: it shrinks early while still on its cell and
grows only in the last part of the flight down (cubic). A second seam: the held doll first drew without
tone mapping and was visibly brighter and redder than on the board, and it popped when it landed; drawing
it with AgX (as the post chain does the house) fixed most of it. What's left: the house's grade
(contrast, film, vignette) isn't on the held doll, so there is still a slight shift when it lands, and
while flying it draws in front of furniture it should pass behind (about 0.1 s; nobody will notice).

The doll's eye (Y, 1.02) makes the jump smaller (dolls are your height there), but a figurine in hand
still needs the shrink.

### What it means for the controls and the HUD
- **One verb.** Click (or E) does what the crosshair's prompt says: inspect a paper, pick up a doll, put
  the held doll down. The popover under the crosshair becomes the action prompt: verb, object, target,
  and a greyed reason when it can't ("Miss Hartley stands on E3", "C5 is too far", "Step aside").
- **Putting back needs its own key.** Esc is the browser's under pointer lock (it releases the mouse), so
  "Esc puts it back on the shelf" only works unlocked; Q is the dependable key. The orbit view's
  right-click-to-shelf has no first-person equivalent (right-click is free, though: it could be it).
- **The shelf is missing in first person.** The bookcase is hidden while walking, so you can only pick
  up dolls already on the board; a doll on the shelf can't be reached. A first-person shelf (or picking
  from a small doll tray in the HUD) is needed if placing in first person is a real mode.
- **The held doll is the inventory.** No extra HUD needed for what you carry.
- A rules readout belongs in the prompt later: "Click to put Colonel Ashby on C2 (breaks: one per row)".

### Bugs found (and fixed in the spike)
- The walk's centre ray didn't see a doll while it played an idle (idles move it to its own layer): you
  couldn't point at a doll for a few seconds now and then. Fixed: the ray sees the idle layer.
- Putting a doll on the cell you stand in put it around the camera (you saw the inside of the doll).
  Now refused with "Step aside".
- Leaving the walk, or picking up another doll, while one was still flying down lost it to the shelf.
  Now it lands at once.
- Left open: a doll put on a furniture cell stands inside the furniture (both views); the "too far"
  prompt shows whenever you look at distant floor while holding (a little noisy); the walking bob and the
  turn sway are untested with a real mouse (headless has no pointer lock): the owner should try them.

## Round 2: a hand holds it

The owner, on round 1: in first person the held doll "just floats" at the lower right. Now the orbit
view's procedural hand (`hand.ts`) holds it by the head, in the pinch pose, at the orbit view's ratio
(hand 2.6 against a board-size doll, so 0.65 against the quarter-size held doll). It slides in from the
lower right as you pick up, waits open while the doll flies in, and pinches as it arrives; putting down
or back on the shelf, it opens, then slides away. In `none` mode it is there at once, pinching. It is
drawn in the hand scene without tone mapping, so it looks like the orbit hand (the doll keeps AgX).
Tune from the console: `__walk.tune.GRIP` / `__walk.tune.HOLD`.

| | |
|---|---|
| ![The hand reaches](../../../lookdev/spike-005/09-hand-reaches.jpg) | ![Held by the head](../../../lookdev/spike-005/10-held-by-the-head.jpg) |
| 9. Picking up (slowed down): the hand comes in open as the doll flies off its cell. | 10. Held: thumb and index on the hat, the arm out at the lower right. |
| ![Aiming](../../../lookdev/spike-005/11-aiming.jpg) | ![Letting go](../../../lookdev/spike-005/12-letting-go.jpg) |
| 11. Aiming: the crosshair and the prompt stay clear. | 12. Put down: the hand opens and the doll leaves it. |
| ![Day, Miss Hartley](../../../lookdev/spike-005/13-day-hartley.jpg) | ![Space](../../../lookdev/spike-005/14-space.jpg) |
| 13. Day (`mood=cozy`), Miss Hartley: held by the head, not by her duster. | 14. Space theme: works, but a tweed sleeve on a starship. |

What it took:
- **The arm, not just the hand.** The orbit hand's coat sleeve ends in a cap at the wrist; in first person
  that is a stump. A long tweed tube now carries the sleeve on past the edge of the view.
- **Fingers forward, not down.** The suggested fingers-down grip put the wrist and sleeve above the doll:
  it read as someone else's hand reaching in from above. Fingers pointing forward and a little up, palm
  down on the head, run the arm back toward you and out at the lower right: your own arm.
- **The head, not the top.** The top of the doll's bounding box is Miss Hartley's raised duster; the
  pinch goes on the highest point near the doll's axis instead.

**Verdict: yes, keep it.** The doll stops floating; it is something you carry, and the same
detective's hand now works both views. Picking up and putting down read better too: the hand closing as
the doll arrives and opening as it leaves says "took" and "let go" without words. Left open: the hand has
its own fixed light (it doesn't follow the mood or the room), the sleeve is the detective's tweed in every
theme (a per-theme sleeve is a small job), a wide hat gets pinched by the brim, and the walking bob and
turn sway still want a real mouse to judge (they move hand and doll together).

## Decision and follow-up PBIs
Recommendation: if first person stays a peek (SPIKE-003), skip this; if it becomes a place where you play
(the campaign's search in SPIKE-004 points that way), holding and placing dolls there is worth doing,
with the shrink. Proposed, not yet created (owner's call):
- a first-person "place a doll" story: one action prompt for inspect, pick up and put down; the shrink
  flight; the cell marker; free and blocked cells from the case (ADR 0006); Q (and right-click) to put
  back;
- the gloved hand holding the doll in first person (the orbit view's hand, pinching), so both views share
  one hand;
- a way to take a doll from the shelf in first person.

## Links
- Code: `src/routes/(dev)/lookdev/walk-hold.ts`, `Walk.svelte`, `WalkHud.svelte`, `Cast.svelte`
  (`castActions`), `walk-state.svelte.ts`
- Screenshots: [docs/lookdev/spike-005/](../../../lookdev/spike-005/)
- [SPIKE-003](SPIKE-003-first-person-walk-and-inspect.md), [SPIKE-004](SPIKE-004-search-and-journal.md)

## Log
- 2026-12-23: built and checked in one session (about 1.5 h of the 2 h). Svelte-check, eslint on the
  changed files and the tests pass.
- 2026-12-23: round 2, the hand holding the doll (owner's note: "it just floats"). Lint, check and
  tests pass.

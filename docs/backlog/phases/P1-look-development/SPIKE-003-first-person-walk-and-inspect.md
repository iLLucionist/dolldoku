---
id: SPIKE-003
title: Does a first-person walk-and-inspect mode work in the dollhouse?
phase: P1
status: review         # draft | ready | in-progress | review | done | blocked | dropped
priority: could        # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 3h + 1h       # round 1: 3h; round 2 (owner, 2026-12-23): ceilings per theme, faster, inspect keeps the mouse
depends_on: [SPIKE-002]
plan_ref: "Phase 1 → Look development"
created: 2026-12-23
updated: 2026-12-23
---

# SPIKE-003 — Does a first-person walk-and-inspect mode work in the dollhouse?

## Question
The owner wants the dollhouse itself to be part of the puzzle: observation clues point at visible
object states (a stopped clock, a lit lamp, a steaming kettle). Would a first-person mode help, where
you walk through the house and inspect things up close, as in Resident Evil? The assets were built
to be seen from above through tilt-shift, so these worries had to be tested, not assumed: missing
ceilings, back faces, low-resolution canvas textures, motion sickness, collision.

## Approach
Throwaway code in the lookdev scene (`src/routes/(dev)/lookdev/`), mostly in new files:

- `Walk.svelte`: **F** (or the toolbar's **Walk** button) swaps in a perspective camera at eye height,
  62° vertical field of view. It switches off the wall cutaway, labels, grid, bookcase and hand, and
  restores them and the orbit camera on **F** or **Esc**. **WASD** to walk (Shift runs); mouse look
  through pointer lock, or drag to look where the browser refuses the lock. A centre ray picks the
  thing under the crosshair. **E** or a click opens the inspect view. Dev keys: **G** collision mode,
  **T** tilt-shift off or weak, **U** what you see above the house, **Y** doll's eye, **[ ]** eye height.
  `__walk` in the console drives it for screenshots and timing.
- `walk-collide.ts`: 2D collision. The walker is a circle; walls are the house's fixed wall segments
  (door gaps are gaps); furniture is either each piece's footprint or whole blocked grid cells; other
  dolls are circles.
- `walk-names.ts`: names, kinds, a line of text and states for the Victorian manor and the Christmas
  lodge, found by where each piece stands (the pieces carry no names).
- `walk-inspect.ts` and `WalkHud.svelte`: the crosshair, the popover and the inspect view, a copy of
  the piece alone on a dark backdrop, drawn by its own small renderer. Drag turns it and the wheel
  brings it closer. Lit lamps get a warm light inside. The kettle steams from its ambient steam anchor.
- Small changes to shared files: `house.ts` exports the unmerged pieces (`houseItems`), `Scene.svelte`
  mounts the walk and pauses the orbit controls, `PostFX.svelte` rebuilds its passes when the walk
  starts or ends, and `+page.svelte` adds the button and the HUD.

I checked it in the browser pane in the Victorian manor (night and day) and the Christmas lodge
(night and day), at 1600 × 900, with `?dolls=board`.

## Findings

### It works, and it looks better than expected
Up close the procedural pieces hold up. The rounded boxes, lathed copper and brass, glass-fronted
bookcase, panelled dado and tiled wallpaper read as a real miniature room, and the night mood's lamps
and fires carry the light. Day and night both work. The Christmas lodge's hearth, garlands and tree
are the best shot of the spike.

| | |
|---|---|
| ![Library, night](../../../lookdev/spike-003/victorian-night-library.jpg) | ![Kitchen range, night](../../../lookdev/spike-003/victorian-night-kitchen-range.jpg) |
| Victorian library at night, eye at furniture scale (0.55) | The kitchen range: copper kettle, firebox glow |
| ![Bedroom, day](../../../lookdev/spike-003/victorian-day-bedroom.jpg) | ![Great hall, night](../../../lookdev/spike-003/snow-night-great-hall-hearth.jpg) |
| Victorian bedroom by day | Christmas lodge great hall at night, popover on the hearth |
| ![Kitchen, day](../../../lookdev/spike-003/snow-day-kitchen.jpg) | ![Parlour with dolls](../../../lookdev/spike-003/victorian-night-parlour-doll-popover.jpg) |
| Christmas lodge kitchen by day, a doll by the stove | Parlour at night: a doll's popover, another doll beside the birdcage |

### What breaks up close
- **Scale: the dolls are giants.** A standing doll is about 1.1 units tall. Interior walls are 0.95,
  door heads 0.7, a sofa 0.8 long. Next to the furniture the dolls are about twice life size. A
  "doll's eye" camera (eye 1.0) looks over the interior walls into the next room
  ([shot](../../../lookdev/spike-003/victorian-night-library-doll-eye.jpg)) and couldn't fit through a
  door. I made the default eye height a person at the furniture's scale (0.55, about 1.5 m if a door is
  2 m). From there the dolls tower over the room like toys left in a dollhouse
  ([shot](../../../lookdev/spike-003/victorian-night-kitchen-doll-scale.jpg)). That's charming, but it
  isn't the dolls' own world. Top-down the dolls must be big to read, so this conflict is built in.
- **Dolls turn to face you.** They face the camera, which is right from above. In first person they
  turn to watch you as you walk past.
- **No ceilings.** Looking up shows whatever is behind the house. At night that's the flat navy
  background: it reads as a night sky and is fine. By day the brown background looks like night too. I
  tried the studio environment map as the background
  ([night](../../../lookdev/spike-003/victorian-night-look-up-studio.jpg),
  [day](../../../lookdev/spike-003/victorian-day-look-up-studio-blur-off.jpg)): a blurry grey room with
  ceiling lights. It hints at a giant room but isn't one. Wall tops (caps, crown mouldings) are modelled
  and look fine from below.
- **Back faces:** I found none. The pieces are procedural solids, modelled all round. The backs of
  wall-hugging pieces can't be reached anyway.
- **Textures:** tiled wallpaper and floors stay crisp at 1080p. The single canvas textures soften: the
  128 px clock dial, the lodge's fieldstone (blobby ellipses, which reads as a style), rug centres.
  Nothing looks broken. Picture frames and windows hang in the wall groups, so they can't be picked.
- **Ambient effects:** the fire glows, flames flicker and the candles all work. The kitchen kettle's
  steam (a point-sprite effect in the top layer) didn't show in the walk view. I didn't chase why
  (follow-up).

### Looking up at the giant room: a feature, but only once there is a room
As built, it's a problem by day and neutral at night: there is nothing up there. It becomes a feature
only if the room around the table is modelled: a ceiling with a lamp, the table's edge, and the
player's giant hand (the hand cursor already exists) reaching in above the walls. Without that, a
ceiling or a dark sky is better.

### Collision: simple, about 30 minutes
About 100 lines of 2D geometry. Twelve wall segments copied from `buildHouse`, circle push-out with
four iterations a step, and sub-steps so a run can't tunnel through a wall. It slides along walls,
passes door gaps (0.6 wide), stops at wall ends and stops at the other dolls.

- **Footprints** (29 boxes in the Victorian house: pieces standing on the floor, taller than 0.1,
  smaller than a room) feel right. You walk up to the furniture.
- **Grid cells** (a cell is blocked where a blocking footprint covers its centre: 7 of 25 cells) are
  wrong both ways. You can walk through the wall-hugging bookcase, whose footprint misses its cell's
  centre, and you stop half a cell short of the desk. The lookdev furniture isn't laid out on cells.
- In the real game cells are authored as blocked or free, so cell collision would match the rules but
  still look wrong unless furniture fills its cell. **Walk on footprints, puzzle on cells.**

### Picking: about an hour, mostly plumbing
The house is merged into one mesh per material, so a ray hit can't say which piece it hit.
`buildHouse` now keeps the unmerged pieces. The ray first finds the nearest house surface (BVH, walls
included) so nothing behind a wall is picked, then tests the pieces' boxes, then their own meshes (a
BVH built when the walk starts). Dolls come from Cast's group. **Names were the real gap:** no asset
has a name or kind, so I wrote tables keyed by position for two themes (about 80 entries). That's
brittle; the real game needs this metadata on the asset.

### Frame rate at 1920 × 1080: about the same as orbiting
Intel integrated graphics (ANGLE D3D11). Same method as round 5's `__benchSync`: a full house redraw
every frame, timed to GPU completion with a one-pixel read-back.

| View | fps (avg) | avg ms | p95 ms |
|---|---|---|---|
| Orbit, moving (AO skipped) | 43 / 52 | 23.2 / 19.3 (GPU 14.5 / 11.0) | 49 / 24 |
| Orbit, still quality (AO on) | 38 | 26.1 (GPU 15.9) | 34 |
| Walk, moving (AO skipped), 96 frames along a walk | 41 / 43 | 24.2 / 23.3 | 35 / 30 |

Walking costs what orbiting costs. The difference: you move for long stretches, so the cached house
picture, which makes standing still free, helps less. A walk is ~40 fps on this GPU, with ambient
occlusion popping back in when you stop.

### Motion comfort: not judged first-hand
I can't feel it: the owner should try five minutes of it. The design avoids the usual causes: no head
bob, instant start and stop, 62° vertical FOV (about 95° horizontal at 16:9), walking at 0.45 units/s (about 1.2 m/s at furniture
scale), mouse look only. The risks are the house itself. Rooms are only 2–3 units across (5–7 s to
cross), so walls are always close and fill the view when you turn in a doorway: lots of optical flow.
You're always sliding along something. And ~40 fps with 30–35 ms p95 frames judders in turns, a known
sickness factor. The embedded browser pane refuses pointer lock, so there it falls back to drag to look.

### Tilt-shift: off in first person
Tilt-shift is a band across the screen, not a depth. In perspective a weak band just smears the floor
and the wall tops: it reads as a dirty lens, not as a miniature
([weak](../../../lookdev/spike-003/victorian-day-blur-weak.jpg) vs
[off](../../../lookdev/spike-003/victorian-day-look-up-studio-blur-off.jpg)). Up close the miniature
feel comes from the scale cues already there. If a toy-photo feel is wanted, the right tool is a real
depth of field focused at the crosshair's distance (not tried).

### Inspect with states: the engaging part
The inspect view is where observation clues click: the stopped clock with its trunk door open, the
range with its kettle steaming, the lodge's hearth roaring, a suspect turned in the hand with "Standing
on D5". Turning a piece and reading one line about it feels like a detective's close look.

| | |
|---|---|
| ![Inspect clock](../../../lookdev/spike-003/victorian-night-inspect-clock.jpg) | ![Inspect range](../../../lookdev/spike-003/victorian-night-inspect-range-steam.jpg) |
| The stopped clock (state text) | The range: the kettle steams (puffs from its steam anchor) |
| ![Inspect hearth](../../../lookdev/spike-003/snow-night-inspect-hearth.jpg) | ![Inspect doll](../../../lookdev/spike-003/victorian-night-inspect-doll.jpg) |
| The lodge's hearth (fire state) | A suspect, with where she stands |

But:

- **The states are mostly faked text.** The lamps are lit in both moods, and the clock's state text
  ("ten past ten") doesn't even match its dial, which nobody set to a meaningful time. Real observation clues need state
  variants on the assets: hands at a chosen time, a lamp on or off with its light, steam on or off.
- **The inspect view looks plainer than the house.** It has no ambient occlusion, bloom or grade, so
  flames are flat emissive shapes.
- **It doesn't need walking.** The same view could open from the orbit view by clicking a prop.

### What the assets would need for walk mode to ship (rough size)
1. **Metadata on every piece:** name, kind, blocking or standable, a line of text, states. Six
   themes × about 40 pieces: **M** (mostly writing).
2. **A scale decision:** dolls at furniture scale (and still readable from above), or everything else
   scaled up to the dolls: **L**, it touches every theme.
3. **State variants** for observation props (clock time, lamp on/off, steam, fire, curtains, doors):
   **M** per prop family.
4. **Above the house:** a ceiling per room (hidden from above) or a modelled giant room with the hand:
   **M**.
5. **Inspect polish:** its own small post chain (bloom, grade), effects in the inspect view: **S–M**.
6. **Walk polish:** authored footprints and cells, comfort options (FOV, speed, vignette, snap turn),
   dolls that stop facing the camera, touch and controller input: **M**.

**Total for a shippable walk mode: L**, across all six themes, on top of the puzzle game.

### Verdict (round 1; see round 2 below)
**Not walk mode; a doll's-eye "peek" plus the inspect view: yes.** Walking costs collision, comfort,
input and the scale conflict, and it competes with the puzzle: you place dolls from above. Most of the
charm in these screenshots needs no walking at all. A peek: from the orbit view, drop the camera into a
room at a fixed spot (its doorway, or a hovered cell), at furniture eye height. Look round by dragging,
click a piece to inspect it, Esc to rise back up. That gets the screenshots' feel without collision or
walking sickness. The inspect view should also open straight from the orbit view. Both still need the
piece metadata and the state variants, which observation clues need anyway.

### Round 2 (owner, 2026-12-23): ceilings, speed, the mouse after inspecting
The owner tried it ("I love it") and asked for three things: a ceiling that fits each theme, the
mouse working again after an inspect, and more pace ("the goal is to do a puzzle, it should feel fast
paced").

- **Ceilings per theme** (`walk-ceiling.ts`, shown only in first person; **U** cycles ceiling, void,
  studio room). Each room gets a ceiling at the outer walls' height (1.5) with a cornice. The interior
  walls (0.95) are raised to meet it in each side's own wallpaper, so the rooms close. The textures
  are painted in code; nothing casts a shadow, so the key light still reaches the floor. It changes the
  feel completely: the rooms become rooms. Per theme:
  - **Victorian:** a coffered oak library, plaster roses in the bedroom and parlour (gilt cornice), a
    beamed whitewashed kitchen, brass pendant globes.
  - **Christmas lodge:** timber boards and log beams, a coffered dining room.
  - **Steampunk office:** pressed tin with copper pendants.
  - **Mainframe office:** acoustic tiles with glowing fluorescent panels.
  - **Space station:** riveted hull plates with lit strips.
  - **Christmas garden:** outdoors, so it gets a sky dome instead (stars at night, a pale winter sky by
    day), with the snow falling through it.

| | | |
|---|---|---|
| ![Library](../../../lookdev/spike-003/ceiling-victorian-library.jpg) | ![Parlour](../../../lookdev/spike-003/ceiling-victorian-parlour.jpg) | ![Kitchen](../../../lookdev/spike-003/ceiling-victorian-kitchen.jpg) |
| Victorian library: coffers | Parlour: a plaster rose | Kitchen: beams |
| ![Lodge](../../../lookdev/spike-003/ceiling-snow-great-hall.jpg) | ![Steampunk office](../../../lookdev/spike-003/ceiling-office.jpg) | ![Mainframe office](../../../lookdev/spike-003/ceiling-retro.jpg) |
| Christmas lodge: log beams | Steampunk office: pressed tin | Mainframe office: fluorescent panels |
| ![Space](../../../lookdev/spike-003/ceiling-space.jpg) | ![Garden, night](../../../lookdev/spike-003/sky-garden-night.jpg) | ![Garden, day](../../../lookdev/spike-003/sky-garden-day.jpg) |
| Space station: hull plates | Garden at night: stars and snow | Garden by day |

  Cost: one plane and four cornice boxes a room, five raised wall pieces, one or two 256–512 px
  canvas textures a room. In a real build, each theme's room styles would carry a ceiling, like they
  carry a wallpaper and a floor.
- **The mouse after inspecting:** inspecting used to release the mouse lock, and back in the walk the
  page still hid the system cursor (the hand cursor's style), so nothing seemed to answer until a
  click. Now the lock stays on through the inspect: moving the mouse turns the piece, the wheel brings
  it closer, and a click (or **E**) goes back with the lock still held. **Esc** releases the lock, as
  the browser always does; it now also closes the inspect. Whenever the mouse isn't locked, the cursor
  shows over the view and a "Click to look around" prompt appears. I verified the unlocked path in the
  browser pane. The pane refuses pointer lock, so the locked path still needs checking in Chrome.
- **Pace:** walking is now 0.95 units/s, the old run speed doubled (about 2.6 m/s at furniture scale:
  a brisk trot, a room in 2–3 s). **Shift** sprints at 1.7. More pace means more optical flow in the
  small rooms, so the comfort question above matters more now: try it for a few minutes.
- **What this does to the verdict:** the owner's reaction shifts it. With ceilings and pace, walking
  works as an experience. The open questions are whether it serves the puzzle (placing dolls happens
  from above) and the cost of the scale decision and the metadata. Those are unchanged.

## Decision and follow-up PBIs
For the owner to decide. Proposed:

- **Ceilings per theme** (new draft PBI, themes): a ceiling in every room style, shown in any
  camera that sees up (peek, walk), built from `walk-ceiling.ts`.
- **Peek and inspect** (new draft PBI, Phase 1 or the HUD phase): the peek camera from the orbit view,
  and the inspect view from both views, on this spike's code (`Walk.svelte` minus the walking,
  `walk-inspect.ts`).
- **Piece metadata** (new draft PBI, themes or assets): name, kind, blocking or standable, a line of
  text and states on each placed piece, instead of position tables. It also feeds the rules' blocked
  cells and the legend.
- **Observation-prop states** (new draft PBI, with `docs/design/game-loop.md`): state variants for the
  clock, lamps, kettle and fire first.
- **Open question:** dolls at twice furniture scale. Keep it (toys in a dollhouse) or close the gap?
  Peek mode makes it visible.
- **Small follow-up:** the kettle's ambient steam didn't show in the perspective view; check the steam
  effect with a perspective camera.

## Links
- Code: branch `claude/spike-003-walk-mode-d647ea`, `src/routes/(dev)/lookdev/Walk.svelte`,
  `WalkHud.svelte`, `walk-*.ts`
- [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md): the lookdev scene this builds on
- Screenshots: [docs/lookdev/spike-003/](../../../lookdev/spike-003/)

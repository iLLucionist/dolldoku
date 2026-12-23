---
id: SPIKE-008
title: Does a haunted Victorian house work as a theme?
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

# SPIKE-008 — Does a haunted Victorian house work as a theme?

## Question
The owner would love a horror house in the Victorian style. Can the same dollhouse, dolls and
tilt-shift look carry a cosy-creepy haunted house (spooky, not gory), on every surface of the
[theme checklist](../../../lookdev/theme-checklist.md)?

## The idea
- **Rooms:** a séance parlour (round table, crystal ball, planchette), an abandoned nursery
  (rocking chair, cracked porcelain toys, a dusty crib), a dining hall with a rotting banquet under
  cobwebs, a bedroom or attic with furniture under dust sheets. Peeling wallpaper, warped boards.
- **World:** the house on an overgrown graveyard: tilted headstones, dead trees, an iron fence,
  low fog, dead leaves; the table a dark, scratched wood.
- **Light:** day a cold overcast grey; night moonlight through the windows, candles, a sickly green
  accent; lightning flashes faked in the windows (top layer, never a lamp change).
- **Dolls:** different characters: a medium with a crystal ball, a veiled widow, a gravedigger
  with a spade, a ghost-hunting professor, a pale governess, an undertaker. Cracked porcelain looks.
- **Animations (4–5, on):** candles guttering, a ghost drifting through a wall now and then, a
  rocking chair rocking on its own, lightning in the windows, bats or a cobweb swaying.
- **Shelf:** a cracked glass curio cabinet with cobwebs (or a coffin stood upright).
- **Rim, plates, HUD:** tarnished iron, bone-white lettering, a gothic face.
- **Reward:** a ghostly wisp burst, an eerie organ or glass-harp note; "The spirits speak of …".

## Approach
Built in the lookdev on the theme seam, own `theme-haunted*.ts` files, registration lines only in
shared files ([checklist](../../../lookdev/theme-checklist.md)). `?theme=haunted`.

## Findings
**Yes, it works.** The haunted house reads as the same game (turned lacquered dolls, a model on a
table, tilt-shift, warm practical light against cool ambient) and as its own theme at a glance,
by day and by night. Cosy-creepy holds: candles, cobwebs, dust sheets, a sheet ghost with two dark
eyes, a graveyard with jack-o'-lanterns; nothing gory. Built in `theme-haunted*.ts` on the theme
seam; `?theme=haunted`.

Screenshots (1240×860, `docs/lookdev/spike-008/`): [Iso night](../../../lookdev/spike-008/haunted-iso-night.jpg),
[Iso day](../../../lookdev/spike-008/haunted-iso-day.jpg), [Top night](../../../lookdev/spike-008/haunted-top-night.jpg),
[figures](../../../lookdev/spike-008/haunted-figures.jpg), [first person, séance room](../../../lookdev/spike-008/haunted-walk-seance.jpg),
[first person, nursery](../../../lookdev/spike-008/haunted-walk-nursery.jpg), [the ghost through a wall and a lightning strike](../../../lookdev/spike-008/haunted-ghost-lightning.jpg),
[reward: wisps](../../../lookdev/spike-008/haunted-reward-wisps.jpg), [reward: candles and banner](../../../lookdev/spike-008/haunted-reward-banner.png).

**Per checklist row:**
1. Rooms: séance room (dark plum damask, ebonised panelling, grey warped boards, threadbare carpet), nursery (dusty pink-and-dove stripe, pale boards), bedchamber (faded trellis, grey boards), dining hall (mildewed green flock, cracked black-and-bone tiles). Dark rooms diagonal, pale between; all papers stained, streaked and peeling to plaster.
2. Walls and windows: three lancet windows (pointed arch, leaded lights, moonlit glass with a dead branch across the moon as an emissive map, tattered drapes on iron poles); pale portraits with dark eyes; corner cobwebs; sooty brick outside.
3. Furniture and hero props: séance table (velvet cloth, spirit board, planchette, crystal ball, candles), rocking chair, cot with a doll, rocking horse, dust-sheeted four-poster, banquet table with a collapsed wedding cake under a cloche. Story props: a séance chair thrown over, blocks spelling HUSH, a sprung jack-in-the-box, a goblet knocked over in a plum spill, a mirror's sheet slid off the cracked glass, the clock stopped.
4. World: a graveyard board round the base (moss, soil, dead leaves) on a dark scratched oak table: leaning headstones and crosses, an obelisk, two dead trees, a spiked railing, an open grave with a spade, jack-o'-lanterns, a lantern post, low fog. Tall things behind the house; the table's left front stays bare for the journal.
5. Light: day a cold, soft overcast grey (desaturated); night moonlight, candles, a sickly green split-tone in the shadows, deep vignette.
6. Lamps: five, shadowless: the séance candles (off-centre over the table), the moon in two windows, the bedchamber candle, the banquet candelabra.
7. Dolls: gravedigger (spade across the shoulders), widow (widest black hat, veil), ghost-hunting professor (bald, spectacles, a spirit-meter held out), governess (small, candlestick raised), undertaker (tallest stovepipe with a weeper, lantern at his side), medium (roundest, turban, crystal ball). Pale porcelain faces, each with a painted hairline crack. All six distinct from Top (contact sheet).
8. Idles: left as they are.
9. Ambient: five of its own, on by default (below).
10. Rim: tarnished cast iron, bone inlay lines, bone Cinzel letters edged black, lit sickly green; spear-headed railing posts at the corners. Readable in Iso and Top, day and night (by eye; not measured).
11. Plates: little iron headstones on a verdigris backing, bone capitals faintly aglow, rusty rivets.
12. Shelf: a coffin stood on end: ebonised six-sided case, tufted plum silk, brass handles, cobwebs in the shoulders, a candle on the crown.
13. Popovers and fonts: Cinzel (plates, rim, banner), Cormorant (indicator, page chrome).
14. HUD: `SKINS.haunted`: soot and bone with a pale green accent.
15. Reward: new kinds, additive: indicator `candles` (bone candles on a black mantel strip that kindle with a green-hearted flame), burst `wisps` (pale green and lilac wisps drifting up and swelling), voice `glassharp` (a wet-rim glass note with vibrato, climbing a minor pentatonic). Words: "The spirits speak of …", "The spirits have told you everything".
16. Search papers: none buried (checked from the console: letter on the carpet's edge, card, photo and linen on rugs, diary on the desk, evening paper on the banquet cloth, telegram on the floor, journal on the bare table). One clash found and fixed: a graveyard board laid under the whole house made the search drop the letter and the telegram under the floor (its raycast ignores floors and hit the board); the board is now a frame round the base.
17. First person: `TABLES.haunted` names 18 pieces (with night/animated lines for the candles and the rocking chair); ceilings of cracked, stained plaster with corner cobwebs, a tarnished pendant in the dark rooms.
18. Effects: no snowfall, no drop puff (they don't suit).
19. Room title: Cinzel capitals in bone with a green glow, `flicker` entrance, ornament "— ☾ —".

**The five animations** (✦ Ambient menu labels): **Candles** (every candle's flame gutters now and then: it shrinks, quickens, nearly goes out and steadies; 20 candles plus a flicker pool under each cluster), **Ghost** (every 18–40 s a sheet ghost drifts through the house on one of three routes, bobbing, faintly visible through the walls it passes, `occludeByHouse` x-ray), **Rocking chair** (the nursery chair rocks by itself now and then and dies away; the chair in the house is a `hide` stand-in), **Lightning** (one storm for the house: two or three flickers per strike every 9–24 s; each window's glass flashes and throws its pointed shape across the floor; brighter at night), **Bats** (three bats each loop round the two dead trees, wings beating). All in the top layer, seeded, no `Math.random`. The shared mouse and dust motes stay on.

**Benchmark** (`__benchSync`, 1920×1080, orbiting, same session; the GPU was shared with three other agents' dev servers, so the numbers are noisy): haunted 62–72 fps (14.0–16.0 ms), Victorian 70–74 fps, mainframe office 58–72 fps. In the same range as the other themes.

**Seam gaps hit** (for PBI-059):
- A new reward indicator, burst or voice means editing four shared files (`search-reward.ts` types and emitter, `search-reward-sound.ts`, `SearchReward.svelte` CSS); they are union types and switch blocks, so parallel themes will conflict there. A registry (kind → painter, voice, CSS class) per theme would keep them in the theme's files.
- The search places its papers by raycasting the furniture only, so any theme piece under the floor (a ground board) swallows them. The search should place against the floors too, or themes need a "world, not furniture" list.
- `sashWindow`'s glass glows warm daylight with no way to change it; the theme built its own window to get a moonlit view.
- Lamps can't change per mood (the moon lamps are also on by day).
- `clothTable`'s doily is not optional (a bright disc under the séance lamp).
- `walk-ceiling.ts`'s `Look` type isn't exported, so the theme returns a structurally matching object.
- Background panes throttle frames, so the ambient clock barely runs in a hidden pane: animation screenshots needed the effects' update pinned to a time from the console.

Not done: the rim contrast is judged by eye, not measured; the fog is a static decal (drifting fog would be a sixth animation); the room-title renderer is the main session's.

## Decision and follow-up PBIs
_After the owner's review._

## Links
- [Theme checklist](../../../lookdev/theme-checklist.md), [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md)

## Log
- 2026-12-23: created; built by a sub-agent on its own branch.
- 2026-12-23: built `?theme=haunted` on the theme seam (rooms, world, light, cast, five animations, shelf, rim, plates, HUD, reward with three new kinds, walk names and ceilings, room title); checked in the browser (screenshots, papers, benchmark); check, eslint and tests pass. Set to `review`.

---
id: SPIKE-011
title: Does a Victorian museum work as a theme?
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

# SPIKE-011 — Does a Victorian museum work as a theme?

## Question
A murder among the exhibits after closing time. Can the dollhouse carry a Victorian natural-history
and antiquities museum on every surface of the [theme checklist](../../../lookdev/theme-checklist.md)?

## The idea
- **Rooms:** a fossil hall (a dinosaur skeleton, the hero piece from Top), an Egyptian room
  (sarcophagus, canopic jars, hieroglyph panels), the curator's office (desk, globe, specimen
  jars), the archive (crates, shelving, a ladder). Glass cases everywhere: good places for clues.
- **World:** a marble floor round the house, velvet ropes on brass stanchions, a museum floor plan.
- **Light:** day skylights with shafts of light; night the watchman's lantern, display-case lights.
- **Dolls:** different characters: the curator, an explorer in a pith helmet, the night watchman
  with a lantern, an archaeologist with a brush, a lady patron, an Egyptologist.
- **Animations (4–5, on):** the watchman's lantern beam sweeping, a Foucault pendulum, dust in the
  skylight shafts, a moth round a display lamp, a mummy's loose wrapping stirring.
- **Shelf:** a tall glass vitrine with exhibit labels. It must not look like the aether station's
  brass-and-mahogany specimen cabinet.
- **Rim, plates, HUD:** marble and brass, engraved capitals, exhibit-card plates.
- **Reward:** an exhibit card, a magnifying-glass glint, catalogue tags filling.

## Approach
Built in the lookdev on the theme seam, own `theme-museum*.ts` files, registration lines only in
shared files ([checklist](../../../lookdev/theme-checklist.md)). `?theme=museum`.

## Findings
**Yes, it carries.** `?theme=museum` dresses every row of the checklist; the turned figures, the
tilt-shift and the photographed-miniature light hold. The theme reads as "museum after hours" in one
glance: a dinosaur skeleton behind crimson ropes, glass cases, a mummy, gas standards, the house
itself shown as an exhibit on an ebony plinth in a marble hall.

Screenshots (1024 × 768, the shared pane): [Iso day](../../../lookdev/spike-011/iso-day.jpg),
[Iso night](../../../lookdev/spike-011/iso-night.jpg), [Top night](../../../lookdev/spike-011/top-night.jpg),
[figures contact sheet](../../../lookdev/spike-011/figures-contact-sheet.jpg),
[first person, fossil hall](../../../lookdev/spike-011/first-person-fossil-hall.jpg),
[first person, Egyptian room](../../../lookdev/spike-011/first-person-egyptian-room.jpg),
[animation: the watchman's lantern beam at night](../../../lookdev/spike-011/anim-lantern-beam-night.png),
[animation: skylight shafts with dust, day](../../../lookdev/spike-011/anim-skylight-shafts-day.jpg).

**What was built, per checklist row** (files: `theme-museum.ts` and `theme-museum-*.ts`):
1. Rooms: FOSSIL HALL (grey marble slabs, Waterhouse terracotta with a slate band of ammonites and ferns),
   EGYPTIAN ROOM (sandstone flags, ochre glyph-frieze paper over a lapis dado), ARCHIVE (scrubbed boards,
   distempered green), CURATOR'S OFFICE (oak parquet, oxblood damask, panelled dado). Warm and cool,
   light and dark alternate, so they read apart from Top.
2. Walls and windows: two tall arched windows (painted glazing, stone architraves) in the left wall;
   a plesiosaur slab, painted stelae, a lithograph, a butterfly case and a portrait on the walls;
   Portland stone ashlar outside on a granite plinth.
3. Furniture and heroes: a mounted theropod skeleton on a slate plinth (the hall's hero, ribcage and tail
   read from Top), the open coffin with its mummy and the painted lid upright behind (Egypt), racks,
   ladder, crates and a dodo under glass (archive), a partners' desk, cabinet of curiosities, owl,
   chesterfield, globe (office); a Foucault pendulum, a mineral case, table cases, Anubis, canopic jars,
   an obelisk, a sphinx. Story props: a stanchion knocked down with its rope on the floor, a rib fallen
   from the skeleton, the jackal canopic jar smashed, a crate jemmied open with the crowbar left by it.
4. World: the house as an exhibit on an ebony plinth with a gilt trim, a polished grey marble hall with
   slate keys, crimson ropes on brass stanchions round it (left open on the journal's side), the plan of
   the galleries on an easel, a gas standard outside.
5. Light: day is even skylight from high up (key 2.7 at 64°, soft), the gas low; night is thin blue
   moonlight (key 0.45) with the gas standards, the coffin's display light and the study lamp as warm pools.
6. Lamps: six point lights (two hall gas standards, the coffin's display light, the archive standard, the
   study lamp, the one outside); the coffin light was a blown disc at first, now lower and further off.
7. Dolls: six new characters on the shared kit, same ids and signature colours (see the cast below);
   all six distinct by outline from Top and front (contact sheet, silhouette row).
8. Doll idles: left as they are (the shared idle set suits them).
9. Ambient: five of its own, on by default, each with a label (below); plus the shared mouse, dust motes,
   and 'Gas lamps' glows at the globes.
10. Rim: black Belgian marble band between two brass lines, cream capitals with a dark edge, lit crimson
    (the velvet ropes) with a glow; reads light-on-dark in Iso and Top, day and night.
11. Plates: exhibit cards: cream card, thin black rule, black Cinzel capitals, slim brass frame on ebony.
12. Shelf: a tall glazed vitrine: ebony posts and cornice, glass sides and front with a centre mullion,
    glass shelves on nickel brackets, green velvet back, a drawer base on bracket feet, and a catalogue
    card ("No. 1" to "No. 6") on a brass stand beside each doll. Mostly glass and black, cool: nothing
    like the aether station's mahogany-and-brass porthole cabinet.
13. Popovers and fonts: plates and rim in Cinzel (the bundled faces); the HUD skin uses the serif.
14. HUD and page chrome: `SKINS.museum`: ebony grounds, ivory ink, brass accent.
15. Reward: a new indicator kind `tags` (buff catalogue tags hung on a mahogany rail, numbered when
    filled, swinging in; the banner an exhibit card in a brass frame), a new burst `glint` (one big
    slow-turning lens star, fine gilt dust settling), a new voice `museum` (a brass hand-bell and a
    rubber accession stamp); words "<name>: catalogued" and "Every exhibit is catalogued".
16. Search papers: checked against the furniture at the manor's coordinates: no clash. The morning letter
    lies on the ammonite case's glass top, the card on the hall floor in front of the ropes, the diary
    on the enquiries desk (the Victorian pedestal desk stands at the same spot, so the search's drawer
    tray still sits inside it), the photograph and the linen list on the Egyptian room's floor, the
    evening paper on the chesterfield, the telegram on the office carpet. The journal lies on the hall
    floor outside, clear of the ropes.
17. First person: `walk-names` table for the museum's pieces (`theme-museum-names.ts`); ceilings: a
    glazed skylight over the fossils, a night-blue tomb ceiling with gold stars over Egypt, beams in the
    archive, a plaster rose in the office.
18. Effects: no snowfall, no drop puff (they don't suit it).
19. Room title: `roomTitle`: Cinzel capitals in ivory with an engraved edge and a faint gilt glow,
    tracking 0.22 em, entrance `rise`, ornament "— ❦ —", matching the exhibit-card plates.

**The five animations** (`theme-museum-ambient.ts`, labels in the ✦ Ambient menu):
- *Watchman's lantern*: a bull's-eye beam sweeps the floor, a warm pool and a faint cone. It comes from
  Old Hartley's raised lantern when he stands on the board, else from the lantern on the enquiries desk.
  Strong at night, a ghost by day.
- *Foucault pendulum*: the bob swings (2.25 s) on its wire from the tripod, its plane turning a full
  circle in three minutes; the baked bob is a `hide` stand-in.
- *Skylight dust*: three slanting shafts of skylight with dust drifting down through them, warm by day,
  moonlight blue at night; GPU only.
- *Moth*: a moth on a wandering loop round the study's green-shaded lamp, wings beating, now and then
  bumping the shade (a seeded schedule).
- *Loose wrapping*: the mummy's loose end of linen stirs over the coffin's edge, and every 9 to 20 s
  (seeded) a slow gust lifts it "as if something breathed".

**The cast** (`theme-museum-cast.ts`): Major Ashby, the explorer (scarlet Norfolk jacket, pith helmet,
an elephant gun across his shoulders: the bar); Lady Wren, the patron (violet silk, lorgnette, the widest
plumed hat: the disc); Mr Pell, the curator (bald, blue frock coat, a glazed drawer of butterflies held
out: the tray); Old Hartley, the night watchman (small, teal greatcoat and cape, peaked cap, white beard,
lantern raised high on a crook); Dr Finch, the Egyptologist (mustard linen, a tall red tarboosh: the
tallest point, a satchel at his side); Mrs Bramble, the archaeologist (roundest, green dust coat, a
cream spotted headscarf, a long soft brush across her front). The first Bramble had a red headscarf,
which from Top read like Finch's tarboosh: changed to cream.

**Performance.** The toolbar's orbit benchmark (B) does not finish in the shared, hidden browser pane
(rAF is paused while the pane isn't composited), so I used the dev hook `__benchSync()` (48 frames,
1920 × 1080, the same orbit idea), with other agents' dev servers loading the same GPU: museum 75.5 and
54.8 fps (GPU 10.3 / 14.4 ms), the aether station in the same session 54.3 and 65.7 fps (GPU 14.7 /
11.5 ms). Same range as the station; worth a clean run on the owner's machine.

**Seam gaps hit.**
- `walk-ceiling.ts`'s `lookOf` gets no day/night, so a skylight can't show a night sky (the
  museum's skylight is lit like a plain ceiling); the glazing reads fine either way.
- Adding a reward indicator, burst or voice means editing three shared files
  (`search-reward.ts` types and emitter, `search-reward-sound.ts`, `SearchReward.svelte` CSS and
  markup); the CSS block and voice could live in the theme's own file if the seam took them as data.
- `walk-names.ts`'s `Entry` type isn't exported (the museum's table types it structurally).
- `ui-rim.ts`'s `ring` isn't exported, so each theme copies it (retro did too).
- Top-layer copies need `occludeByHouse` on their materials by hand (the guide says it, the lodge's
  lifted pieces skip it); a `solid(color)` helper in `ambient-core` would save each theme writing one.
- The search's desk-drawer tray is placed at the manor's desk in every theme; a theme must put a desk
  there or the tray floats (the museum reuses the pedestal desk as its enquiries desk).

**Not finished / left rough.** The orbit benchmark itself (see above); the reward burst was checked by
the indicator only (the tag fills and numbers itself), not by eye mid-burst; a few one-off materials in
the kit (spirit-jar liquids, the case glass) are not freed with the kit (a theme switch reloads the page).

## Decision and follow-up PBIs
_After the owner's review._

## Links
- [Theme checklist](../../../lookdev/theme-checklist.md), [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md)

## Log
- 2026-12-23: created; built by a sub-agent on its own branch.
- 2026-12-23: built on branch `worktree-agent-a9e8a6369224aeda6`: all 19 checklist rows, five animations, a new cast, a new reward indicator (`tags`), burst (`glint`) and voice (`museum`); screenshots in `docs/lookdev/spike-011/`; set to review.

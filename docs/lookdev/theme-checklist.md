# What a theme touches: the checklist

A theme is more than the house's decor. It dresses everything the player sees: the house and the
world round it, the light by day and night, the dolls, the shelf, the board's rim, the popovers and
the HUD, the small animations, the clue reward, and the first-person view. This page lists every
surface, where it lives in the lookdev today (`src/routes/(dev)/lookdev/`, throwaway spike code), and
what "done" means for it. Use it to scope a new theme, to brief an agent that builds one, and to
review one. The real game will move these into `src/lib/themes` (data) and `src/lib/assets`
(models): [PBI-036](../backlog/phases/P5-asset-generators/PBI-036-palettes-and-themes.md) and PBI-059.

Owner, 2026-12-23: "a theme affects the models, the lighting, day/night, the popovers, the shelf,
the hud, the world, the board, and so forth". Earlier notes: [SPIKE-002 findings](../backlog/phases/P1-look-development/SPIKE-002-tilt-shift-vibe-check.md)
(the theme test, round 4 and 5), [aesthetic layers](aesthetic-layers.md).

## How to add one in the lookdev

- Own files: `theme-<id>.ts` (the `LookTheme`) plus `theme-<id>-*.ts` (kit, textures, cast, ambient,
  reward, ui…). Shared files get only **registration lines** (the list, a record entry), so several
  themes can be built in parallel and merged.
- Register it in `ALL` in `themes.ts`; `?theme=<id>` picks it; the toolbar's switcher shows it.
- Every value comes from the theme, never from a hard-coded branch elsewhere (`THEME.id === 'x'`).

## The surfaces

| # | Surface | Lookdev seam | Done when |
|---|---------|--------------|-----------|
| 1 | **Rooms** | `HouseDressing.rooms`: name, x/z extent on the 5 × 5 board, floor, wallpaper, dado and trim style | Four (or so) rooms with their own floor and walls, each readable from Top as a different room; shapes may vary (not always four squares) |
| 2 | **Walls and windows** | `hang` (things on walls by wall index), `holes` (windows, doors), `exterior` (outside face, plinth), wall shell and caps | Windows and doors where they make sense; the outside of the walls dressed |
| 3 | **Furniture and hero props** | `furniture` (placed with `at`, `rugAt`), the theme's kit files | Each room has a hero piece that says what the room is at a glance; story props (a spill, a fallen object) in the theme's own terms |
| 4 | **The world** | the table the house stands on, `base`, `baseTrim`, anything outside the walls | The table and surroundings sell the theme at a glance (snow felt, a cutting mat, a desk mat) |
| 5 | **Light by day and night** | `mood(m, vibe)`: both moods (`cozy` day, `gaslight` night): key, fill, sky, ground, lamp colour and reach, rim, grade, bloom, vignette, background | Day and night both look deliberate; Iso and Top both readable; night lit by the theme's own lamps |
| 6 | **Lamps** | `lamps` (point lights: lamps, fires, screens) | Light sources where the props are; no blown-out discs |
| 7 | **The dolls** | `cast` (figure per suspect id, on the shared figure kit in `figures.ts`), `people` (name and role per id) | Six dolls dressed for the theme, **different looks and, where it fits, different characters** (a judge, a curator, a ghost…); each keeps its outline role so all six stay distinct from Top; the suspect **ids** stay (the clue case uses them) |
| 8 | **Doll idles** | `idle.ts` (seeded per theme) | The dolls' small idle moves suit the characters (or are left as they are) |
| 9 | **Ambient animations** | `effects.ambient` (`ambient.ts` is the guide: anchors, tags, hooks, labels) | **4–5 animations of its own**, switched on by default, each with a label in the ✦ Ambient menu; under 1 ms a frame; deterministic |
| 10 | **Board rim and markers** | `ui-themes.ts` (`UiTheme.rim`: band, lettering, ink, lit colour, glow; `marker` tint), `ui-rim.ts` | A–E / 1–5 readable in Iso and Top, day and night, with a clear value step; the hovered cell's letter and number lit in the theme's colour |
| 11 | **Room plates** | `UiTheme.plate` (`ui-plates.ts` builders) | The room names on plates in the theme's material |
| 12 | **The shelf** | `UiTheme.shelf` (`ui-shelf.ts` `CASES`) | The suspects' case is the theme's own piece of furniture, not the mahogany bookcase |
| 13 | **Popovers and fonts** | the doll tooltip, the plate and rim lettering (`ui-text.ts` `FONTS`) | Tooltip and lettering in the theme's type; readable |
| 14 | **HUD and page chrome** | `SKINS` in `+page.svelte` (bg, ink, dim, accent, font of the toolbar, panel, switcher) | The bars and panel read as part of the theme, readable over its table |
| 15 | **Clue reward** | `effects.reward` (`RewardSpec`: indicator kind, burst, voice, colours, glow, words), `search-reward.ts` | A find feels like the theme (its own burst, sound and indicator), with its own words for a suspect's last clue and the case's |
| 16 | **Clue carriers** (were: search papers) | `search-props.ts` (the seven papers and the journal lie at the manor's coordinates); SPIKE-012: `clue-carriers.ts` (seven carriers per theme, each with an interaction) placed per clue in `clue-variety.ts` (`?clues=variety`; manor, haunted, ryokan so far) | The theme's own carriers ([SPIKE-012 catalogue](../backlog/phases/P1-look-development/SPIKE-012-clue-variety.md)): no two alike, each placed explicitly on its furniture, none inside a piece or under a wall, each with a value step from its surface |
| 17 | **First person** | `walk-names.ts` (`TABLES[theme]`: what each piece is called), `walk-ceiling.ts` (ceiling or sky per theme) | The crosshair names the theme's pieces; looking up shows a fitting ceiling |
| 18 | **Effects** | `effects.snowfall`, `effects.dropPuff` | Only where they suit the theme |
| 19 | **Room title in first person** | `roomTitle` (`RoomTitle` in `themes.ts`: font, ink, shadow, spacing, capitals, entrance, ornament) | Stepping into a room shows its name as a title card in the theme's own lettering (the same type as its room plates), entering in the theme's way, then settling into a quiet corner label (owner, 2026-12-23) |

## Checks before it's done

- Screenshots: Iso day, Iso night, Top night, the figures contact sheet, first person in one room.
- From Top, all six dolls distinct by outline (the dolls' outline roles, SPIKE-002).
- Frame rate: the orbit benchmark (B) in the same range as the other themes (about 85 fps at
  1920 × 1080 on the owner's machine); ambient under 1 ms a frame.
- No console errors; `yarn check`, eslint on the lookdev and `yarn test` pass.
- No `Math.random` or `Date.now()` in anything generated (seeded, [ADR 0003](../decisions/0003-seeded-determinism.md)).

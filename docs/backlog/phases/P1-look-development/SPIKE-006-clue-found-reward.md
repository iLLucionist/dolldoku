---
id: SPIKE-006
title: Does finding a clue feel like a reward?
phase: P1
status: review         # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: M                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 3h            # hard stop; report what you found when it runs out
depends_on: [SPIKE-004]
plan_ref: "Phase 7 → Story layer (stretch)"
created: 2026-12-23
updated: 2026-12-23
---

# SPIKE-006 — Does finding a clue feel like a reward?

## Question
SPIKE-004 made searching work: you find clue papers, a polaroid and a pencil line go into your journal.
The owner wants each **new** find to land as a small hit of pleasure: a short hero moment with a
fitting sound, and a quiet indicator of how far you are. Both have to **fit the theme**. Which reward
elements work, how long should it last, does escalation work (a suspect's last clue, the case's last
clue), which indicator reads best per theme, and are synthesized sounds good enough?

## Approach
Built on SPIKE-004's search flow in the lookdev scene, in new files, hooking into SPIKE-004 only where
needed:

- `search-reward.ts`: the `RewardSpec` type a theme declares (`effects.reward`, next to
  `effects.ambient`), the escalation tiers, and the painter: a full-screen **2D canvas** over the page
  with a bloom, a themed burst and the polaroid's flight. No WebGL, so the cached house is never redrawn.
- `search-reward-sound.ts`: four synthesized Web Audio voices (no files), a motif note that climbs a
  major pentatonic ladder with each find, a flourish per tier, a per-moment gain so a skip fades it,
  a remembered mute.
- `SearchReward.svelte` (mounted in `+page.svelte`): runs the moment and draws the indicator in the
  theme's dress; a click anywhere skips; `prefers-reduced-motion` (or `?motion=reduce`) drops the
  burst and flight but keeps the slot filling and the sound.
- Variants: `victorian-reward.ts`, `theme-space-reward.ts`, `theme-retro-reward.ts`,
  `theme-snow-reward.ts`, each declared in its theme. A theme with a reward also gets the search: the
  seven papers lie at the manor's coordinates (`Search.svelte`/`SearchHud.svelte`: `on` is now
  "has a reward"). Garden and modern office have none.

The moment, about 1.3 s (tier 1):

| t (s) | what happens |
|------|---------------|
| 0 | the find (front read, or the back turned over): the paper glows (an additive bloom that also lights the dark around it), a burst runs out of it; the hit sound with the motif note; SPIKE-004's shutter and pencil play on top |
| 0.3 | the polaroid lifts off the inspect card's "noted" photo and arcs into its slot in the indicator |
| 0.95 | it lands: the slot fills (seal pressed, lamp flickers on, hole punched, bauble swings on), the landing sound, a small glow on the slot |
| 1.15 | tier 2 and 3 only: the flourish (sound cadence, the suspect's group marked, a line in the theme's words; tier 3 also a second, bigger burst from the indicator and the whole indicator glowing) |
| on put-back | the world beat: a small glow and a few particles where the paper lies in the house (not when the book opens itself on the first find) |

Try it: `yarn dev`, then `/lookdev?play` (manor), `&theme=space`, `&theme=retro`, `&theme=snow`;
`&mood=cozy` for day. `?reward=off` is the SPIKE-004 baseline; `?slow=4` slows the moment down;
`?manual` plus `__reward.advance(s)` steps it by hand; `__reward.bench()` and `await __reward.levels()`
measure paint cost and loudness.

## Findings

### The reward, in pictures
Frame strips per theme (night, then day), and the indicators side by side:

- Manor: [night hero moment](../../../lookdev/spike-006/victorian-night-hero.jpg),
  [day](../../../lookdev/spike-006/victorian-day.jpg),
  [world beat at night](../../../lookdev/spike-006/victorian-world-beat.jpg)
- Aether station: [night](../../../lookdev/spike-006/space-night-hero.jpg),
  [day](../../../lookdev/spike-006/space-day.jpg)
- Mainframe office: [night](../../../lookdev/spike-006/retro-night-hero.jpg),
  [day](../../../lookdev/spike-006/retro-day.jpg)
- Christmas lodge: [night](../../../lookdev/spike-006/snow-night-hero.jpg),
  [day](../../../lookdev/spike-006/snow-day.jpg)
- [All indicators, night and day](../../../lookdev/spike-006/indicators.jpg)

How it was checked: every theme was loaded and played through all three tiers at night (gaslight)
and by day (`?mood=cozy`), with the hero moment stepped by hand (`?manual`) for exact frames. The
session's browser pane was hidden the whole time, so the page ran as a background page (animation
frames and timers throttled). **Nobody watched it run in real time and nobody heard it**: the
impressions on timing and sound below are design reasoning plus measurements, not a play test. The
owner's own ten minutes with it are the real test.

### Before and after
- **Before** (`?reward=off`, SPIKE-004): a find is a shutter click, a pencil scratch, the "noted" card on
  the inspect view and a toast after you put it back. It reads as bookkeeping: correct, quiet, nothing
  to look forward to. The only progress is "3 of 7" on the journal ribbon.
- **After**, manor: the paper warms up from within, gilt sparkles drift up, the polaroid arcs to the top
  of the screen and a red wax seal is pressed into a strip of journal paper. It looks like the journal
  and the house, not a game UI. The seal row turns "3 of 7" into a picture you take in at a glance.
- **After**, Aether station: the scan rings and blue sparks are the most "game-like" of the four, and
  they suit a station; the brass lamp strip with enamel name plates reads like a real console. Of the
  four this one has the clearest "lamp lights up" payoff.
- **After**, mainframe office: green phosphor cells and characters on a grid, then a hole punched in a
  case card. The phosphor bloom tints the whole inspect view green for a moment, which sells the CRT
  but is the strongest of the four; tone it down if it feels loud.
- **After**, Christmas lodge: snowflakes and stars, and a bauble swinging onto a garland; warm and
  obvious. By day its white labels disappeared against the snow, fixed with a soft dusk behind it.

### Which reward elements felt best
1. **The polaroid flying into the indicator.** It ties the find to the progress: you see *this* clue
   become *that* seal. It is also the beat that carries the theme least, so it works everywhere.
2. **The slot filling with a theme gesture** (seal pressed, lamp flicker, hole punched, bauble swing).
   Small, cheap, and the most theme-specific part.
3. **The bloom on the paper.** It is what makes it feel like a "find" rather than a read; in the dark
   moods it lights the room around the paper. On pale paper by day it is subtler.
4. The burst matters less than expected: it frames the moment, but more particles don't make it feel
   better. Spreading them over the whole paper (not one point) was the change that mattered; a ring on
   the paper looked like a target and was dropped except for the station (where scan rings fit).
5. The **world beat** (a glow where the paper lies after you put it back) is nice but easy to miss; it
   is the right place for a reward that has to live in the world (walk mode, a future "search without
   inspecting"). Keep it small.

### How long it should last
About **1.2–1.3 s** for an ordinary find, never blocking: the inspect view stays usable, the card's
text is readable throughout, and a click anywhere jumps to the landed state (the click still does what
it does). Tier 2 adds about 0.5 s of flourish, tier 3 about 1.5 s. The polaroid landing at ~0.95 s is
the beat to keep; shorter and the flight becomes a blur, longer and it starts to feel like waiting.
The sound rings on for 1–1.2 s (tier 1) to 3.9 s (tier 3) under whatever you do next, which is fine
because it never asks for anything.

### Does escalation work?
Yes, on paper and in the frames: tier 2 (a suspect's last clue) is clearly "more" without stealing
the screen (the group is marked: red underline, green pilot lamp, stamped name, a bow; a one-line
banner in the theme's words), and tier 3 (the case's last clue) adds a second burst from the indicator
itself and the whole indicator glowing, which reads as "done". Two notes:
- The first find (the morning letter) is always tier 2, because Mrs Bramble has only that one clue.
  That turned out well for the tutorial (the first find is the biggest ordinary moment), but a real case
  should decide on purpose whether a one-clue suspect gets the flourish.
- The climbing motif is the escalation you hear on every find, not only at the tiers; that is the
  dopamine trick worth keeping (see sound).

### Which indicator reads best, per theme
- **Manor: wax seals in a journal strip.** Best of all: it says "journal" and "evidence" at once, the
  initials on the seals help, empty slots are dashed pencil circles. Keep.
- **Aether station: console lamps.** Reads instantly (lit vs dark is the strongest contrast of the four);
  the green pilot per finished suspect is a clean tier-2 sign. Labels needed enamel plates to read.
- **Mainframe office: a punch card.** Charming and on theme, the punched holes read well, but it is the
  weakest at a glance: printed digits, holes and labels compete at this size. A stamped name for a
  finished suspect works; a separate "OK" stamp over the holes was noise and was dropped. A tally on a
  green-bar printout might read better; not tried.
- **Lodge: baubles on a garland.** Very readable at night, needed a backing by day; the bow per
  finished suspect is the cutest tier-2 sign.

All four sit top centre, quietly, and stay visible over the inspect view (so the flight lands somewhere
you can see); they hide while the full journal is open and in walk mode (except during a moment). They
duplicate the docked page's per-suspect tallies on purpose: the dock is for solving, the indicator for
glancing. Per-suspect grouping works in all four.

### Sound: synthesized, good enough?
Four voices, all from oscillators and filtered noise (`search-reward-sound.ts`):
- manor: a music-box tine (pure tone, an octave and an inharmonic partial dying fast, a tiny pluck),
  its octave a breath later; the landing is a wax seal's soft thump and a pencil tick;
- Aether: two relay clicks, a glassy FM chime and a short power-up whine; the landing is a heavier
  relay clack with a filament buzz; tier 2 adds telegraph dits;
- mainframe: dot-matrix chatter and a carriage return, then a square-wave terminal beep; the landing is
  a card punch's solenoid; tier 3 plays a "job complete" phrase;
- lodge: sleigh bells (a cluster of tiny metallic tinkles) and a celesta note; the landing is a glass
  bauble's clink.

Each find plays the next note of a major pentatonic ladder (any note follows any other), so the
seventh find is audibly higher than the first; tier 3 runs the whole ladder and ends on a chord.
Measured offline (`__reward.levels()`): after per-voice trims every voice sits at **RMS −32 to −34 dBFS,
peaks −10 to −18 dBFS** for an ordinary find (tier 3 up to −9.6 dBFS peak), no clipping (a gentle
compressor on the master); quiet next to the scene. The mute button sits at the end of the indicator
and is remembered.

Verdict, with the caveat that it was not listened to in this session: **synthesis is good enough for
the clicky, mechanical and electronic voices** (relay, telegraph, dot-matrix, card punch, beep, FM
chime) and for the motif idea itself. It will be **weakest for the acoustic ones**: a music box, sleigh
bells and paper/wax foley are exactly what synthesized sound does least convincingly. Expect to want
recorded (or properly sampled, licensed) one-shots for the music-box tine, the sleigh bells and the
paper/seal/pencil foley; keep synthesis for the station and the mainframe, and for the pitch ladder
(a sampled tine can be repitched).

### Frame cost
- **House redraws during a moment: 0** (`__reward.perf.last.houseRedraws` after each moment). The
  effects are not in the WebGL top layer at all but in a separate 2D canvas over the page, which only
  runs its loop while something moves.
- **Paint cost of the 2D canvas** (`__reward.bench()`, 90 frames back to back, 1024×768, CPU side):
  tier 1 bursts 0.03–0.06 ms a frame on average (p95 0.1–0.2 ms), tier 3 0.08–0.25 ms (p95 0.2–0.5 ms,
  max 0.6 ms; snowflakes are the dearest). Negligible next to the top layer.
- The browser composites one more full-screen layer while a moment runs; on the Intel laptop that
  should be invisible, but it was **not measured in real time** (the hidden pane throttles frames).
  Check with the frame counter on a visible window.

### What broke, and what it says
- The papers lie at the manor's coordinates in every theme, so on the station and in the office some
  land on the floor or on odd furniture, and the clue texts (and the idle nudge's hunch, "have another
  look in the library") still name the manor's furniture and rooms. Fine for a reward test; real cases
  need clue slots per theme (SPIKE-004's asset needs).
- In a hidden or background tab the 2D loop stalls with the page, so a flight can "hang" until the next
  frame; harmless (a click or the next find lands it), but the indicator should never depend on the
  animation finishing: the slot fill is tied to the landing callback and a skip calls it.
- The first find opens the full journal on put-back (SPIKE-004's tutorial), and the world-beat glow
  first painted over the open book; it now skips then.

## Decision and follow-up PBIs
**Verdict: yes, it works and it is cheap. Keep a short (~1.2 s), skippable, layered moment: the paper
glows, a themed burst, the polaroid flies into a themed per-suspect indicator, the slot fills with a
theme gesture, and a note that climbs with progress; escalate for a suspect's last clue and the
case's last clue. Make the indicator an object of the theme (seals, lamps, baubles; punch card needs
work).** Synthesis is enough for mechanical and electronic voices; plan recorded one-shots for the
acoustic ones (music box, bells, paper foley).

Proposed draft PBIs (for the owner to accept; not created as files):

- **Clue-found moment** (HUD, P7 with the search): the hero moment as a HUD system: bloom, burst,
  polaroid flight, slot fill, world beat, skip on click, reduced-motion variant, three tiers; driven
  by the theme's reward spec; a 2D or top-layer overlay that never redraws the house.
- **Progress indicator per theme** (HUD + themes, P7): an indicator component with per-suspect groups
  and theme skins declared in the theme (`reward.indicator`), readable by day and night; sits top centre
  and stays visible over the inspect view; fold into the HUD vibe check's layout.
- **Reward sound set** (assets/audio, P6 or P7): a sound seam with synthesized voices for mechanical and
  electronic themes and slots for recorded one-shots (music box tine, sleigh bells, wax seal, pencil
  flourish), a progress pitch ladder, master volume and mute in settings, loudness checked offline.
- **Reward variant per theme** (themes, P6): every theme declares `effects.reward` (burst look, colours,
  glow, indicator skin, voice, words), like ambient effects; garden and modern office still need theirs.
- **Open questions** (for `open-questions.md`): should a one-clue suspect get the tier-2 flourish? Is
  the climbing motif tied to the case (7 steps) or to the whole chapter? Do extra finds for the
  meta-mystery get a different, smaller reward?

## Links
- [SPIKE-004: searching with a pencil journal](SPIKE-004-search-and-journal.md)
- [SPIKE-002: the tilt-shift vibe check](SPIKE-002-tilt-shift-vibe-check.md) (cached house, top layer)
- Screenshots: [docs/lookdev/spike-006/](../../../lookdev/spike-006/)
- Code: `src/routes/(dev)/lookdev/search-reward*.ts`, `SearchReward.svelte`, `*-reward.ts`

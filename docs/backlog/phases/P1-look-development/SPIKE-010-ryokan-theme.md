---
id: SPIKE-010
title: Does a Japanese ryokan in autumn work as a theme?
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

# SPIKE-010 — Does a Japanese ryokan in autumn work as a theme?

## Question
A setting far from the Victorian ones: a traditional inn in autumn. Does the global look (lacquered
figures, photographed-miniature light, tilt-shift) hold, on every surface of the
[theme checklist](../../../lookdev/theme-checklist.md)? Done respectfully, no caricature.

## The idea
- **Rooms:** a tatami guest room with a tokonoma alcove (scroll, ikebana), a dining room with low
  tables and zabuton, an onsen bath (stone tub, steam), the engawa veranda with a view of the garden;
  shoji and fusuma for walls, tatami cells on the floor.
- **World:** a moss garden round the inn: red maples, a koi pond, raked gravel, stone lanterns,
  a small bridge, fallen leaves.
- **Light:** day soft low autumn sun; night shoji glowing from inside, andon lanterns, stone
  lanterns lit in the garden.
- **Dolls:** different characters: the okami (proprietress), a guest in a yukata, the inn's cook,
  a travelling poet, a gardener, a tea master. Kokeshi-like turned looks suit the figure kit.
- **Animations (4–5, on):** maple leaves drifting down, onsen steam, koi circling, a shishi-odoshi
  tipping and knocking, a wind chime or lantern swaying, a kettle steaming.
- **Shelf:** a tansu step chest (or the tokonoma itself).
- **Rim, plates, HUD:** dark lacquer with gold; A–E and 1–5 stay Latin, in a brush-like face.
- **Reward:** a red hanko stamp, a burst of maple leaves, a koto pluck or temple bell.

## Approach
Built in the lookdev on the theme seam, own `theme-ryokan*.ts` files, registration lines only in
shared files ([checklist](../../../lookdev/theme-checklist.md)). `?theme=ryokan`.

## Findings
**Yes, it works.** The global look (lacquered turned figures, photographed-miniature light,
tilt-shift) holds for a setting far from the Victorian ones: kokeshi-like columnar kimono suit the
turned-figure prototype better than the crinolines do, and tatami, shoji and paper lamps read at
board zoom from Iso and Top, by day and by night. Built on the theme seam only (`?theme=ryokan`,
own files `theme-ryokan*.ts`, registration lines and additive blocks in shared files, each marked
`// SPIKE-010`).

Screenshots ([docs/lookdev/spike-010/](../../../lookdev/spike-010/)):
[Iso day](../../../lookdev/spike-010/iso-day.jpg) ·
[Iso night](../../../lookdev/spike-010/iso-night.jpg) ·
[Top night](../../../lookdev/spike-010/top-night.jpg) ·
[Top night, dolls on the board](../../../lookdev/spike-010/top-night-dolls.jpg) ·
[the figures on the shelf](../../../lookdev/spike-010/figures-shelf.png) ·
[first person, guest room](../../../lookdev/spike-010/walk-guest-room.jpg) ·
[first person, onsen steam](../../../lookdev/spike-010/walk-onsen-steam.jpg) ·
[clue reward: maple leaves and a hanko](../../../lookdev/spike-010/reward-leaves-hanko.jpg)

Per checklist row:
1. **Rooms:** GUEST ROOM (tatami, celadon karakami fusuma with a seigaiha print), ONSEN (river
   stones, hinoki boards), DINING ROOM (aged tatami under a red mōsen, clay plaster), ENGAWA
   (honey boards, shoji). Light/dark alternate on the diagonal; all four read apart from Top.
2. **Walls and windows:** shoji windows (paper faintly lit, glows at night) in the guest room,
   dining room and over the bath; the engawa's front and right walls opened into sliding glass
   doors; a noren in the onsen doorway, a gaku, a hanging bamboo vase; charred-cedar (yakisugi)
   outside on a stone plinth under a tiled eave.
3. **Furniture and hero props:** tokonoma (log post, lintel, scroll, incense) + chigaidana; the
   rock bath with a bamboo spout; low lacquer tables laid with zen trays + hibachi and kettle;
   rattan window-nook chairs, a go board, a fūrin. Story props two a room: teacup knocked over,
   maple vase fallen out of the tokonoma; bucket overturned, towel dropped; sake spilt, bowl
   broken; tea tray upset, geta kicked over.
4. **World:** moss table strewn with fallen maple leaves; red maples behind the house, a koi pond
   and a shishi-odoshi in front, three stone lanterns, stepping stones, raked gravel, moss
   mounds, a bamboo fence; dark stone base.
5. **Light:** day a low golden autumn sun; night indigo moonlight with the paper lamps and stone
   lanterns as the light. Both read in Iso and Top.
6. **Lamps:** six point lights (two andon, the bonbori, the hibachi, two stone lanterns).
7. **Dolls:** six new characters on the shared kit, same ids, signature colours and outline
   roles: Mr Ashida the gardener (carrying pole with two leaf baskets: the bar), Madam Wakana the
   okami (open wagasa: the widest disc), Mr Seki the head clerk (tall, bare-headed, tea tray held
   out), Miss Hana a guest in a yukata (small, uchiwa raised), Master Fujita the travelling poet
   (staff the tallest point, bundle at his side), Mrs Mori the cook (roundest, soba rolling pin
   across her front). Distinct from Top (screenshot).
8. **Idles:** left as they are.
9. **Ambient (on by default, own labels):** *Falling maple leaves* (GPU points from every maple's
   crown, one draw call a tree), *Onsen steam*, *Koi* (three movers, `koi`/`koi-white` models),
   *Shishi-odoshi* (fills, tips, pours with a splash, knocks back), *Wind chime* (the fūrin sways,
   gusts now and then). Also *Kettle*, *Incense*, *Lamplight*, *Stone lanterns*. All seeded.
10. **Rim:** black urushi band, two gold lines, vermilion corner squares; gold Cormorant letters
    with a dark edge, maple orange when lit. Readable Iso/Top, day/night.
11. **Plates:** kanban: sumi capitals on a pale hinoki board, dark frame, a red seal.
12. **Shelf:** a kaidan-dansu (stepped chest) in keyaki with iron fittings, a lit shoji back,
    a maple bonsai and lacquer boxes on its steps.
13. **Popovers and fonts:** Cormorant Garamond throughout (Latin board letters stay Latin).
14. **HUD skin:** black lacquer, washi ink, vermilion accent.
15. **Reward:** new kinds (additive): indicator `hanko` (red seals stamped on a washi strip),
    burst `leaves` (maple leaves thrown out and fluttering down), voice `koto` (plucks up the in
    scale, a hanko thump on landing, a temple bell for the case). Words: "… · sealed",
    "Every clue bears the seal".
16. **Search papers:** no clashes. All seven lie on the floor except the diary, which lands on the
    writing desk (y 0.22) where the Victorian pedestal desk stood; the journal lies on the moss.
    (The SPIKE-004 desk drawer tray is still built at (0.22, -0.95) beside the writing desk.)
17. **First person:** `RYOKAN_NAMES` (30 pieces named, from the same `AT` table the furniture is
    placed from, so they cannot drift); sao-buchi board ceilings with paper globe lamps.
18. **Effects:** no snowfall, no drop puff.
19. **Room title:** Cormorant Garamond, warm washi ink, capitals tracked 0.22 em, `unfurl`
    entrance (a scroll), ornament '—'.

**Frame rate:** `__benchSync` at 1920 × 1080 (moving, pipelined): ryokan 94 fps vs snow 87 fps in
the same tab on this machine (sync: 60.6 vs 61.3). The B button's rAF benchmark read 1 fps
because the shared Browser pane was hidden/throttled by four agents; `__benchSync` is rAF-free.

**Seam gaps hit:**
- A lathe profile that doubles back on itself (the kettle's bail) gives zero normals → NaN
  pixels, which the bloom spreads over the whole house picture: the screen goes black with no
  error. Worth a dev check in `merge` (or `lathe`) for zero-length normals.
- `group([])` (an empty child list) calls `Object3D.add()` with nothing and logs an error; the
  kit could guard it.
- Fonts: only Cinzel, Cormorant and Caveat are bundled; a brush face (e.g. Yuji Syuku) would mean
  a new `@fontsource` dependency (package.json + yarn.lock), which would conflict across the four
  parallel branches, so Cormorant stands in. A theme-owned font seam would help.
- Reward kinds are closed unions (`IndicatorKind`, `BurstKind`, `VoiceKind`) with the painters,
  voices and CSS in shared files, so every new theme edits the same lines (merge conflicts, easy).
- Room footprints are fixed, so the engawa cannot be the long, narrow veranda it really is.
- The ambient switches are saved per theme in localStorage: switching the layer off from the
  console during a check survives reloads (worth knowing when taking screenshots).
- HMR kept a half-edited module (`?t=`) after a multi-step shared-file edit; `touch` fixed it.

**Not done / to refine:** maples are stylised blobs (fine as toys, could use leaf clusters);
steam is faint by day; the engawa is still a little bare; tatami mats are about 1.5× real size.
## Decision and follow-up PBIs
_After the owner's review._

## Links
- [Theme checklist](../../../lookdev/theme-checklist.md), [SPIKE-002](SPIKE-002-tilt-shift-vibe-check.md)

## Log
- 2026-12-23: created; built by a sub-agent on its own branch.
- 2026-12-23: built on branch `worktree-agent-abb3b7ce082332866`: rooms, garden, light, cast, five ambient animations, rim, plates, shelf, HUD skin, reward (hanko, leaves, koto), walk names and ceilings, room title; screenshots and bench in Findings; status review.

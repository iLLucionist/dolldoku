---
id: SPIKE-002
title: Does the tilt-shift dollhouse look work, and roughly with which settings?
phase: P1
status: review         # draft | ready | in-progress | review | done | blocked | dropped
priority: should       # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
timebox: 1h + 2h + 3h + 4h + 3h + 4h  # round 1: 1h; round 2 (owner, 2026-12-21): about 2h; round 3: performance, hand, shelf, rooms; round 4: art direction, dolls, main view, hero props; round 4 follow-ups (owner): lighting pass, theme test; round 5: shelf, letters, sharp motion, space station, ambient animations, offices
depends_on: [PBI-002]
plan_ref: "Phase 1 → Look development"
created: 2026-12-21
updated: 2026-12-22
---

# SPIKE-002 — Does the tilt-shift dollhouse look work, and roughly with which settings?

## Question
Before investing in PBI-005, PBI-007, PBI-008 and PBI-012 (two of them large, one on Opus high), the owner wants a quick look at the art style: does an isometric miniature room with warm light, soft shadows and a tilt-shift blur feel like the game? And which settings (blur band, light, color) get close, so those PBIs start from a known target instead of a guess? Added by the owner on 2026-12-21.

## Approach
Throwaway code on `spike/002-tilt-shift-vibe-check`, on the dev-only `/lookdev` route; it isn't merged (only this doc is).

1. One 5×5 dollhouse floor (wood planks) on a dark tabletop: a library and a bedroom, low cutaway walls with wallpaper, a window.
2. Placeholder furniture and peg figures from rounded boxes and cylinders (a toy-like bevel, no models).
3. Orthographic isometric camera (azimuth 45°, elevation ≈35.26°).
4. Warm directional key light with soft shadows, cool hemisphere fill.
5. `postprocessing`: render → ambient occlusion (`SSAOEffect` if it works quickly) → tilt-shift → color (saturation, contrast) → vignette, grain, tone mapping.
6. A Tweakpane panel for the main knobs, so the owner can tune live; screenshots for the owner to judge.

## Findings
Done in about 30 minutes of the 1-hour timebox. Code on `spike/002-tilt-shift-vibe-check` in `src/routes/(dev)/lookdev/` (`vibe.svelte.ts` holds every knob; `Block`, `Peg`, `Room`, `Scene`, `PostFX`, and a Tweakpane panel on the page).

**The look works.** Rounded boxes (toy bevel), wood planks, wallpapered low walls, warm key light with soft shadows, two glowing lamps, a cool hemisphere fill, and a tilt-shift blur on an isometric orthographic camera already read as a lit miniature on a dark table, with no models or textures at all.

Starting values (the panel's "Copy settings as JSON" button exports the current ones):

| Knob | Value | Notes |
|---|---|---|
| Camera | orthographic, position (10, 10, 10) → (0, 0.3, 0), zoom = min(w, h) / 8.8 | the 5×5 board plus its base fills about 70% of the view |
| Tilt-shift | `focusArea` 0.62, `feather` 0.32, `offset` 0, kernel large | keeps the whole board sharp; blurs table, near edge and wall tops |
| Tilt-shift, "strong" | `focusArea` 0.32–0.42, `feather` 0.28 | more photographic, but blurs the near corner of the board (furniture and figures there go soft) |
| Key light | directional, intensity 3.2, `#ffd29e`, azimuth −40°, elevation 52°, PCF soft shadows 2048², shadow box ±4.5 | from behind-right, so the window throws light into the bedroom |
| Fill | hemisphere `#b9cdf5` / `#5a3d2a`, 1.1 | |
| Lamps | point lights `#ffae5c`, 2.5 and 1.25, decay 2 | emissive shades sell the glow |
| Grade | AgX tone mapping, saturation +0.18, contrast +0.1, vignette 0.5, grain 0.05 (overlay) | |
| AO | `SSAOEffect` with a `NormalPass`, intensity 2.2, radius 0.06 | works with the orthographic camera; subtle |

Problems found and fixed:
- **Black blotches on brightly lit surfaces:** grading and overlay grain ran before tone mapping, on HDR values above 1. The overlay blend turned those negative, AgX turned them black, and the tilt-shift blur smeared them into blobs. Fix: tone mapping first in the color pass, then saturation, contrast, vignette, grain.
- **Tilt-shift vanished after the AO toggle:** changing the kernel or AO rebuilds the passes, and the new `TiltShiftEffect` started with its own defaults. `kernelSize` has no setter, so a kernel change always means a new effect; re-apply every knob after a rebuild.
- **`tweakpane` 4 has no `addFolder`/`addBinding` types** without `@tweakpane/core` (added as a dev dependency on the spike branch).
- A 0.9-tall interior wall hid half the library from the isometric view; 0.45 works. The interior wall reads as a dollhouse divider, not a wall.

Open points for the owner's judgment: strong blur versus readable board; whether the light from behind-right (shadows falling toward the camera) or a front key reads better; AO worth its cost or not.

### Round 2 (2026-12-21): cozier, rounder, readable
The owner's verdict on round 1: "very 2000s 3D graphics"; wanted it livelier, more intimate, fluffier, rounder, cuter, more dollhouse, more polished and detailed. Mid-round the owner added the board-reading parts as must-haves (with a reference image of a top-down 6×6 board): **column letters, row numbers, clearly walled rooms, room name tags, a cell grid with a hover highlight, and walls that open up as the camera orbits.** Built in about 2 hours; commit `b1a1f69` on the spike branch. Still procedural only: no models, no photo textures, no `Math.random` (a seeded mulberry32 draws the canvas textures).

**What changed the look most**, roughly in order:
1. **Image-based light** (`RoomEnvironment` baked into a PMREM, `scene.environmentIntensity` 0.55) with the hemisphere fill cut to 0.35. Soft bounce on every surface and real reflections on lacquer and glaze; the single biggest step away from the "2000s" look.
2. **Procedural canvas textures** instead of flat colors: plank floors with staggered joints, grain and a bump map (three species), flowered and striped wallpaper per room, wainscoting, a checkerboard kitchen, an oriental rug, a braided round rug, a patchwork quilt, gingham, book spines, two tiny paintings.
3. **Soft, rounded shapes**: "puffy" boxes (a rounded box whose top bulges) for cushions, mattress, quilt and pillows; turned legs, posts, pedestals, lampshades, pots, teapots and the peg bodies from `LatheGeometry`; arched headboards and chair backs from bevelled `ExtrudeGeometry`; bent leaves for the plants; folded curtains.
4. **Materials**: `MeshPhysicalMaterial` everywhere; sheen on fabric (plush at grazing angles), clearcoat on wood and on the varnished pegs, glossy glaze on ceramics, metal brass.
5. **Warm glow**: emissive shades, window and fire plus a gentle bloom (`BloomEffect`, mipmap blur, intensity 0.7, threshold 0.82); four lamp point lights including the fireplace.
6. **Peg dolls with character**: lathe body with collar and belt, little arms and hands, eyes, blush, a smile, and hair or a hat (bowler with a band and a mustache, bun, maid's cap with apron, curls).
7. **N8AO** (`n8ao` 2.1.2, works with the orthographic camera; `gammaCorrection` off because tone mapping comes later) gives tighter, cleaner contact shading than `SSAOEffect`. This answers Q-05: N8AO, with SSAO or off as cheaper tiers.

**Board readability** (all on by default):
- **Four tile-aligned rooms** on the 5×5 board: Library A1–C3, Bedroom D1–E3, Kitchen A4–B5, Parlour C4–E5, each with its own floor and wallpaper, separated by walls with door gaps and dark wood caps. From the top they read like the owner's reference.
- **A–E and 1–5 labels** as round cream badges just outside the board, on the two edges facing the camera; they jump edges as the camera turns, and a label row seen edge-on (Side view) fades out instead of stacking.
- **Room name tags** (cream pills, dark outline) on each room's camera-facing wall, height 0.26.
- **Labels and tags are drawn after the post chain**, straight onto the screen, so the tilt-shift never blurs them and the grade doesn't tint them.
- **Cell grid**: a dashed line per cell edge with small crosses at the corners, opacity 0.5, on top of floors and rugs, under furniture.
- **Hover marker**: a glowing rounded square on the cell under the pointer; the toolbar shows the cell and room ("D4 · parlour").
- **Cutaway** (panel: Board → cutaway), driven by the orbit: walls whose outside faces the camera, and interior walls seen face-on, ease down. Modes: **lower** (default; walls drop to low stubs, clean and readable), **fold** (outer walls hinge outward flat onto the table like a real dollhouse front, interior walls lower; charming but the flat walls are a large pale area round the board), **fade** (walls go 15% opaque; murky), **off**. From straight above every wall stands, like the reference.

**Settings** (round 2 defaults; "Copy settings as JSON" exports the rest):

| Knob | Value | Notes |
|---|---|---|
| Tilt-shift | `focusArea` 0.8, `feather` 0.3 | the board is larger in frame now; 0.62 blurred the front row of dolls |
| Key light | 2.4, `#ffd7a8`, azimuth −40°, elevation 50° | `PCFShadowMap` with `shadow.radius` 3 (three 0.187 removed `PCFSoftShadowMap`) |
| Fill | hemisphere 0.35; environment 0.55 | |
| Lamps | 2.2, `#ffb46b`; fireplace `#ff8a3a` | |
| AO | N8AO, intensity 2.5, radius 0.35 world units, quality High | |
| Bloom | 0.7, threshold 0.82 | |
| Grade | saturation +0.12, contrast +0.08, vignette 0.45, grain 0.04 | |
| Walls | outer 1.5 high, interior 0.95; stubs 0.22 / 0.14 | |

**Costs** (1024×768, DPR 1, this laptop's GPU, render forced to finish with a pixel read-back): **N8AO 21.5 ms per frame, SSAO 17.1 ms, AO off 12.6 ms**; 363 geometries, about 80 textures, roughly 1 000 meshes. Rendering is on demand, so a still view costs nothing; the numbers matter while orbiting. N8AO is the obvious first cut for PBI-012's low quality, then bloom and shadow size. Geometry is memoized by size, so many pieces share it; a real build should also merge static meshes per room.

Problems found and fixed:
- **Labels vanished with AO off**: an overlay `RenderPass` plus `CopyPass` at the end of the chain only worked with an even number of effect passes (buffer ping-pong). Fix: render the overlay scene straight to the screen after `composer.render` (`autoClear` off).
- **Tilt-shift blurred the near labels and front-row dolls**: labels moved out of the post chain; `focusArea` raised to 0.8.
- **Room tags covered dolls** when they floated over the room; moved onto the room's camera-facing wall.
- **The fireplace's plain back faced the camera** against an outer wall; moved to face the camera from an interior wall. Furniture whose back faces the camera will happen at other angles; the generators should give backs some detail.
- **`map: undefined` warnings** from three for every untextured material; pass `null`.
- **Wall pivots need Euler order `YXZ`** so the fold turns about the wall's own axis, not the world x-axis.

Not done this round: walls that fold toward any camera angle are in, but door frames, a room-focus light (PBI-057), the room-in-focus behaviour and phone-size checks are not; the board is still the spike's hard-coded layout.

### Round 2, owner follow-ups (2026-12-21)
- **"Ridiculously low res" was a bug**: after a window resize the post buffers kept their old size (420×925 under a 1748×895 canvas). The render task now resizes the composer whenever the drawing buffer and the post buffers disagree (also covers DPR changes).
- **Label styles, switchable** (Board → label style):
  - **world**: A–E / 1–5 painted in cream on a wider wooden rim (base 6.2 wide), on all four sides, each readable from its own side like a printed board, with pinstripes. Brass room nameplates on each room's camera-facing wall. Text is SDF (`troika-three-text`, Fredoka 600 from `@fontsource/fredoka`, no network), so it stays sharp at any zoom. The plaques are drawn after the post chain on top of everything (the owner wanted them never hidden by walls), with their own light and environment, and tilt to face the camera's elevation.
  - **screen**: HTML pills (Fredoka, cream gradient, soft shadow) pinned to projected anchors; crispest, reads as interface.
  - **badges**: round 2's canvas sprites, for comparison.
- **Hover grid, SimCity style**: the grid is faint everywhere (0.12) and strong (0.9) in a soft circle round the cursor (radius 1.6 cells), in a patched `MeshBasicMaterial`. Grid lines were too thin to see before (about half a screen pixel); now light dashed lines with a dark halo on a 1024² texture.
- **Low-angle fixes**: the glossy tabletop mirrored the studio light at grazing angles (matte now); a black band where the 60-unit table ended (400 units, camera far 600); outer walls lower more decisively; room tags of rooms behind other rooms hide below about 57° from vertical instead of stacking.
- **fps read-out** (frames in the last second; "idle" when nothing renders) and a **benchmark** (B): a 12 s flight round the full orbit through Top, Iso and Side with zoom in and out, rendering every frame; reports average fps, worst 1%, GPU, resolution and settings (also in the console as `[bench]`).
- **Frame rate**: the browser pane runs on the laptop's **Intel integrated GPU** ("ANGLE (Intel, Intel(R) Graphics … D3D11)"), not the discrete one; Windows picks the power-saving GPU for the app unless it's set to High performance in Settings → System → Display → Graphics. Benchmarks at 2276×1126 on the Intel GPU:

| Settings | Avg fps | Worst 1% |
|---|---|---|
| Round 2 defaults (N8AO High full-res, MSAA 4×) | ≈18 (56 ms a frame) | — |
| N8AO Medium half-res, MSAA 2× | 32–33 | 14–24 |
| … blur kernel medium instead of large | 33 | 14 |
| … MSAA off | 47 | 24 |
| **N8AO Medium half-res, MSAA off, SMAA on (new default)** | **40** | **17** |
| … N8AO Low | 41 | 18 |
| … AO off | 58 | 24 |

  Multisampling on the half-float post buffers is the biggest single cost on this GPU; SMAA costs about 7 fps; the blur kernel size costs nothing measurable. The plain 3D scene takes about 11 ms: about 1 060 draw calls and 760 000 triangles (lathe and sphere segment counts, rounded-box segments), which a real build should cut by merging static meshes per room and lowering segment counts. The worst-1% dips are not explained yet (candidates: garbage from per-frame arrays, shadow-map updates, material recompiles when the cutaway changes).

### Round 3 (2026-12-21/22): performance, hand and shelf, room colours
Owner: performance "really sucky", the UI lagged all the time (Intel integrated GPU). Then: one hand over house and shelf, a shelf with a place in the world, distinct Victorian rooms. Mid-round: a realistic wooden bookcase in perspective with brass plates (the first flat one was "ugly"), a serif theme font instead of the rounded one, a better tooltip, drag-and-drop from the shelf, something for Top view where dolls all look alike, a clear drop target, and the hovered tile's column and row lit on the rim.

**Measured first, then fixed** (Chrome, Intel Graphics via ANGLE D3D11, DPR 1; frames timed to completion with `gl.finish`, so CPU and GPU both count; `?legacy` in the URL restores the round 2 behaviour for a fair before/after in one session):

| | Before | After |
|---|---|---|
| Frame while only the mouse moves (1898×970) | 14.7 ms, every frame redraws the house | **0.5 ms** (the house redraws at most about 11 times a second, for the x-ray hole) |
| Real frame rate while moving the mouse | 32 fps, hitches up to 250 ms | 108–118 fps, no long frames |
| Orbit benchmark (B), 1898×970, avg / worst 1% | 49 / 12 fps | **74 / 28 fps** |
| Draw calls per orbit frame / meshes | 814 / 321 | 497 / 246 |
| Hover raycast | 4–6 ms | well under 1 ms (BVH) |
| First frame / first picture since navigation | 1.27 s / 3.5 s | 0.72 s / 1.9–2.7 s |
| Shader programs | 76 | 53 |

What was wrong, worst first:
1. **Every mouse move redrew the whole house** through AO, bloom and blur (about 926 draw calls, 20–40 ms of CPU per frame). Now the post chain's result is cached and a mouse move only redraws a cheap top layer: the cached picture, the hand's shadow, the hover grid and marker, plaques, the bookcase and the hand. The grid and marker still hide behind furniture by testing the house's depth picture.
2. **The hand's shadow came from an invisible second hand in the house**, so it forced full redraws. Now it's a decal: a 512² depth map of the hand alone from a steep light, tested against the house's depth.
3. **Shadows were redrawn every frame**, though the key light never moves; now only when something that casts one moves (not while orbiting).
4. **Merging saved nothing**: every mesh had its own material. Merging now groups by material *look* (colour moved into the vertices), also inside each wall.
5. **Every shader compiled twice**: the early compile built programs for the screen's colour format, but the house renders into the linear post buffer. Compiling for the right target cut programs from 76 to 53 and the first frame from 1.1 s to 0.7 s.
6. **AO is skipped while the camera moves** and comes back the moment it stops (panel: "AO only when still"); about a third of a frame on this GPU.
7. Smaller: a BVH (`three-mesh-bvh`) for hover raycasts; no Svelte state written every frame; the orbit controls' damping nudges the camera microscopically for seconds, so camera changes under 1e-5 don't count; the gaslight room light glides faster (each step is a house redraw); the second WebGL context (the shelf hand) and the 0.7 s of shelf thumbnails are gone.

Firefox was not measured: the browser pane is Chromium.

**Hand and shelf.** One hand, in the top layer with the main camera. Over the house it hovers just above whatever is under the cursor and casts a shadow; toward the shelf it rises, grows and turns north-east, and in the shelf it moves freely. The "ready to pinch" pose turns its thumb side toward the camera, so the open C reads; on the board the open pinch waits above the hovered doll's head. Pressing on a doll (board or shelf) grabs it at once and the orbit controls never see the press, so dragging carries it and releasing over a tile drops it; click-then-click still works. While carrying, the target tile is outlined in the suspect's colour, a faint ghost of the doll stands where it will land, and a dashed line runs from its feet to it.

**The bookcase** is a 3D object with its own perspective camera, drawn in the top layer at the top right, turned toward the centre and tipped back so you look into it: procedural figured, French-polished mahogany (wavy grain, flame figure, pores, bump and roughness maps, clearcoat), a stepped cornice with a broken pediment and turned finials, a plinth on bun feet, engraved brass plates with screws, soft shading in the corners, its own shadowed lamp light. The real dolls stand on it; a doll on the board leaves its place empty (a faded ghost showed the dolls' inner parts as red blobs).

**Theme type and tooltip.** Cinzel (engraved Roman capitals) for plates, rim letters and names; Cormorant Garamond for the role line, upright (the owner found the italic hard to read). The tooltip is a dark card with a gold hairline frame under the doll, not a speech bubble over it (the hand waits there). The owner wants this dressing (tooltip, plates, shelf, labels, fonts) treated as part of the theme: noted in PBI-036.

**Reading the board.** In Top view every doll looks like a hat, so as the camera tilts down each placed doll gets a brass-framed cameo with a three-quarter bust of its model (painted once into a small texture), rimmed in the suspect's colour, plus a ring of that colour round its base. Hovering a tile lights its column letter and row number on the rim in glowing amber. Plaques, cutaway and doll facing now use the camera's own axes: after panning, or in Top view, the camera's *position* gave diagonal plaques.

**Rooms.** The room-colour pass gave each room its own Victorian scheme (Gothic Revival library: green diaper paper, oak; Aesthetic bedroom: teal floral stripe, coral; Arts & Crafts kitchen: buttermilk, Prussian blue, checker floor; High Victorian parlour: crimson damask, gilt, honey herringbone). Library and parlour still read alike from above (warm wood, two red Persian rugs): the library now has ebonised boards and an oxblood-and-green rug, the parlour a sapphire carpet. Checked in Iso, Top and Side, in both moods.

Not done: a Firefox measurement; the drop target and cameos are first takes; the shelf's position is screen-fixed (it doesn't move with orbiting), which suits a HUD-like shelf but is the owner's call.

### Round 4 (2026-12-22): art direction, dolls, one main view, story props
Brief: [handover](../../../handover/2026-12-22-lookdev-round-4.md). Round 3's honest score was about 5–6/10: weak dolls, a realistic bookcase next to a toy house, too many helper overlays, no hero props.

**Art direction: A, photographed miniature** (owner, 2026-12-22). Reference board with the top 3 in [docs/lookdev/mood-board.md](../../../lookdev/mood-board.md), written so PBI-007 can reuse it: the _Nutshell Studies of Unexplained Death_ (subject and detail), Wendt & Kühn turned figures (the dolls), _Lumino City_ (a game that is a photographed model). Owner also chose procedural dolls only for now (no bought or hand-made model to compare against) and a high iso as the main view with Top as the map.

**What changed the look most**, in order:
1. **The dolls are now turned, lacquered wooden figures** after Wendt & Kühn (`figures.ts`), not seven-heads-tall bisque dolls. Big painted heads (dot eyes with a glint, one-stroke brows, round rosy cheeks), chunky lathe bodies, spirit-lacquer gloss with seeded brush marks in the coat, a bare beech base with a band in the suspect's colour. The realistic proportions were the real problem: at board scale a slim doll is a hat from above and a thin stick from the side. At most five draw calls a figure; `?bisque` shows round 3's dolls.
2. **Each suspect has its own outline from every view**, designed from above first: Ashby's bicorne worn athwart (a crescent) plus a sabre trailing back; Wren's picture hat (the widest disc) worn tipped back like a halo so her face shows from the main view; Pell bare-headed and tallest of the hatless, a silver tray held out; Hartley small with a feather duster raised; Finch's top hat (the tallest point) and a doctor's bag at his side; Bramble the roundest, a rolling pin across her front. Lesson: the bases first swallowed every outline from above (all six read as circles), so the bases are now as small as the figure allows and hats and props overhang them.
3. **A contact sheet** at `/lookdev/sheet` (`?cell=`, `?rows=`, `?ids=`, `?bisque`) renders all six at one scale from the front, three-quarter, the main view and the top, plus black silhouettes from the front and the top: the "name them by outline" test as a page ([screenshot](../../../lookdev/round-4/figures-contact-sheet.jpg)). It is the seed of PBI-054's visual unit tests.
4. **The main view is a high iso**: 57° above the table (was the classic 35.26°), the Iso button and Reset go there, the board frames slightly larger (min(w, h) / 7.8). Walls hide far less, so the cutaway can be the plain `lower` mode.
5. **Story props after the _Nutshell Studies_** (`story.ts`), two per room: the library's longcase clock stopped with its trunk door swung open and the pendulum still, the desk chair knocked over backwards, a book and papers dropped, a rug corner turned up; the late master's portrait hanging crooked over the parlour mantel (replacing the mirror) and tea spilt by the wingback; a dented copper pan fallen in a spill of flour in the kitchen; a broken string of pearls by a smashed vase in the bedroom. Loose furniture (chairs, stool, globe, club chair, wingback) gets a seeded turn of a few degrees.

**Overlays: from 9 to 5.** At the start of round 4: glowing rim letters, Top-view cameos with base rings, the ghost doll, the dashed plumb line, the tile outline while carrying, the x-ray hole, the cutaway, the hover grid, the hover marker. Now:

| Overlay | Round 4 |
|---|---|
| Cameos and their base rings | **off** (panel: Board → cameos, round 3); the figures read by outline |
| Ghost doll while carrying | **removed** |
| Dashed plumb line while carrying | **removed**; the tile outline in the suspect's colour plus the hand's shadow say where it lands |
| X-ray hole round the cursor | **off**: the cutaway default is `lower` (walls nearest the camera drop to stubs); x-ray is still in the panel |
| Rim letter highlight, hover grid and marker, tile outline, cutaway | kept |

**Numbers** (orbit benchmark B, Chrome, Intel Graphics via ANGLE D3D11, 1280×800, gaslight; one session): round 4 figures **77–94 fps average, 33–54 worst 1%** over two runs; round 3's bisque dolls on the same build (`?bisque`) 79 / 31. The figures cost nothing measurable; run-to-run spread on this GPU is about ±10 fps. A before/after against round 3's whole code in the same session failed (checking the old route out under the running dev server gave a 500), so the comparison is per change, not per round. Mouse-move frames were not re-timed; with the x-ray hole off, a mouse move no longer redraws the house at all (round 3: up to about 11 times a second for the hole).

**Screenshots** (1280×800 shown at 722×451, the pane's size): [Iso gaslight](../../../lookdev/round-4/iso-gaslight.jpg), [Top gaslight](../../../lookdev/round-4/top-gaslight.jpg), [Side gaslight](../../../lookdev/round-4/side-gaslight.jpg), [Iso cozy](../../../lookdev/round-4/iso-cozy.jpg), [Top cozy](../../../lookdev/round-4/top-cozy.jpg), [Side cozy](../../../lookdev/round-4/side-cozy.jpg).

**Prototype versus theme dressing** (for PBI-059): a figure's prototype is base, turned body, big head, two arms and one hand-held prop slot; Victorian dressing is the hats, hair, trims and props. A story prop's prototype is "a spill", "a fallen object", "a crooked frame", "a door ajar"; tea, flour, pearls and the portrait are this theme's dressing.

**The five-second test: waiting for the owner.** Show [Iso day](../../../lookdev/round-4/iso-cozy.jpg), [Iso gaslight](../../../lookdev/round-4/iso-gaslight.jpg) and [Top](../../../lookdev/round-4/top-gaslight.jpg) for five seconds to someone who has never seen the game, then ask: "What kind of game is this? Cozy or creepy? Would you click it?" Answers go here.

**Lighting and atmosphere pass** (owner: "evaluate and optimise the entire scene"). Critique at the main view, gaslight: uneven exposure (blown lamp hotspots next to crushed black corners), a low bloom threshold spreading a milky haze, the cold white bedroom competing with the warm rooms, dolls not separated from the floor, a tilt-shift band too narrow for the high view. Day: lit from behind, so the camera saw shadowed sides; flat and lilac. Changes:
- **Film grade** (`grade.ts`, after tone mapping): blacks lift to a tinted ink instead of crushing, and a luminance-neutral split tone (cool shadows, warm highlights). Panel: Grade → film lift, black tint, split tone, shadow and highlight tints.
- **A shadowless rim light** from the window walls at 10° (`vibe.rim`): edges of dolls and furniture catch it. At 28° it washed the floors and table blue.
- **Gaslight**: lamps 4.0 with reach ×1.3 (bigger, softer pools), bloom 0.8 at threshold 0.78 (on the flames, not the room), environment 0.17, vignette 0.6 (was 0.78), film split 0.22.
- **Cozy**: key from the front-left (azimuth 110°, elevation 40°) so things are modelled and shadows fall toward the back walls; less fill; bloom 0.45 at 0.9; saturation +0.16; split 0.07.
- Tilt-shift focus area 0.9, feather 0.35 for the high view.
- Benchmark after: **101 avg / 59 worst 1%** (1280×800, gaslight), no measurable cost.

**The theme test** (owner: "the general aesthetic: try a snowy Christmas theme, space and a modern office; I need three scenes to decide whether this is going to work"). `buildHouse(theme)` now takes a `HouseDressing` (rooms, wall dressing and windows by wall index, exterior, wall shell and caps, table, base, furniture, lamps); a `LookTheme` (`themes.ts`) adds a cast on the same figure kit, per-theme names and roles, and a mood hook. `?theme=snow|space|office`, plus `?mood=cozy` and `?clean` (panel folded) for screenshots; the contact sheet follows `?theme=` too. Three sub-agents built the themes in parallel, each in its own `theme-<id>*.ts` files; the main session reviewed each in the browser and fixed what was broken (an unscaled unit-radius glowing disc blew out the office's corner office).
- **Christmas lodge** (`theme-snow*.ts`): great hall with a fieldstone hearth and a decorated tree, bunkroom, folk-painted kitchen, tartan ski room; a snow-felt table with little firs; parkas, ushanka, a picture hat with holly, earmuffs, bobble hat, stocking cap. Story: spilt cocoa, a smashed bauble, a caved-in gingerbread house, a snapped ski pole, wet boot prints. [Iso night](../../../lookdev/round-4/themes/snow-iso-night.jpg), [Iso day](../../../lookdev/round-4/themes/snow-iso-day.jpg), [Top](../../../lookdev/round-4/themes/snow-top-night.jpg), [figures](../../../lookdev/round-4/themes/snow-figures.jpg).
- **Space station** (`theme-space*.ts`): command deck, quarters with bunk pods, a checkered galley, hydroponics with grow lights; portholes with a starfield; a cutting mat on a workbench; a peaked cap, a flying-saucer hat, a headset, antennae, a medic's helmet with an antenna. Story: a spilt coffee bulb, a cracked tablet and helmet, an upside-down tray in green paste, a sparking open panel. [Iso night](../../../lookdev/round-4/themes/space-iso-night.jpg), [Iso day](../../../lookdev/round-4/themes/space-iso-day.jpg), [Top](../../../lookdev/round-4/themes/space-top-night.jpg), [figures](../../../lookdev/round-4/themes/space-figures.jpg).
- **Modern office** (`theme-office*.ts`): open plan, a walnut corner office, a terrazzo break room, a sage meeting room; big windows with blinds; headphones, an umbrella, a laptop held out, a tower of takeaway cups, a mop, a cloud of curls. Story: coffee over documents, a toppled chair, a jammed shredder, a smashed mug, a knocked-over plant, a half-erased org chart with one box circled. [Iso night](../../../lookdev/round-4/themes/office-iso-night.jpg), [Iso day](../../../lookdev/round-4/themes/office-iso-day.jpg), [Top](../../../lookdev/round-4/themes/office-top-night.jpg), [figures](../../../lookdev/round-4/themes/office-figures.jpg).
- Victorian with the new lighting, for comparison: [Iso night](../../../lookdev/round-4/themes/victorian-iso-night.jpg), [Iso day](../../../lookdev/round-4/themes/victorian-iso-day.jpg), [Top](../../../lookdev/round-4/themes/victorian-top-night.jpg).

**What the theme test shows** (my read; the owner decides):
- **The global look holds.** All four read as the same game: a hand-made model on a table, lacquered wooden suspects, warm practical light against cool ambient, tilt-shift. What carries it is the camera, the light and grade, and the figures, not the furniture style.
- **The figure prototype transfers.** Same base, body, head, arms and one prop slot; the outline roles (crescent, widest disc, bare with something held out, small with something raised, tallest with something at the side, roundest with something across) survive restyling. Snow and space keep six distinct outlines from above; **the office is weakest**: Ashby's headphones, Hartley's cups and Finch's mop read as small round blobs from above. The outline test should be an automatic check per theme (PBI-054).
- **The table sells the theme at a glance**: snow felt with firs, a cutting mat, a desk mat. A white table washes out the HTML toolbar text (theme HUD dressing, PBI-036).
- **Still Victorian in every theme**: the mahogany bookcase shelf and its brass plates, the plaque and rim font. They belong to the theme kit (PBI-036, PBI-059).
- **Seam gaps the agents hit** (for PBI-059): window glass takes no map (no view outside); no per-wall paint (accent walls); lamps can't be spots or cast shadows, and can't change per mood; no per-room fill; the kit's `glow` takes no emissive map; no theme reset hook. Added during the test: theme wall shell, inner shell and caps, base trim, names and roles per theme.
- Performance is the same across themes: snow 101 avg / 54 worst 1%, like Victorian.

**Performance, measured properly** (owner: "fps has significantly worsened … this shouldn't be that heavy"). The browser pane throttles animation frames when the app is in the background (2 a second while unfocused), so rAF-based benchmarks lied. New standard harness: `__benchSync({ w, h, still })` in the console renders frames synchronously at exactly 1920×1080 (pixel ratio 1), each timed to GPU completion with a pixel read-back, whatever the window size. Findings: the scene is bound by shaded pixels (nine lights and shadows on every pixel), not by geometry or materials (half resolution: 5.5 ms instead of 13.5; clearcoat and sheen off: no change); and nothing capped the device pixel ratio, so a 150 % display rendered 2.25× the pixels. Fix: the cached house picture renders at a pixel budget (`res.budget`, 2.1 Mpx: full sharpness at 1080p) and at 60 % while the camera moves (`res.moving`); labels, hand and shelf stay at full resolution in the top layer.

| 1920×1080 | Before | After |
|---|---|---|
| Orbiting, 100 % display | 16.5 ms (61 fps) | **10.2 ms (98 fps)** |
| Orbiting, 150 % display | 32.3 ms (31 fps) | **12.2 ms (82 fps)** |
| A still frame (drawn once, then cached) | 21 ms | 21 ms |
| Mouse moves only (top layer) | | 3.6 ms (6.3 at 150 %) |

Per theme at 1920×1080, after all the theme work: Victorian 101 fps orbiting (19.9 ms still), Christmas lodge 85 (21.6), Christmas garden 84 (20.2), Aether station 85 (20.1), office 87 (21.8).

**Five themes, built by five sub-agents in parallel** (owner: Christmas needs real Christmas atmosphere and a garden split into areas, launch is around Christmas; a Victorian steampunk "space"; a more varied office; themed plates, board and shelf; the dolls matching each scene; a theme switcher; a usable, themed panel). Each agent owned its own files on the theme seam; the main session added the seam pieces they needed (low walls for gardens, snow on outer wall tops, `snowCapInner`, hangings that hide on a lowered wall instead of squashing, an effects hook), the snow effects and the page chrome, and checked every theme in the browser. Screenshots: `docs/lookdev/round-4/themes-2/` (Iso night, Iso day, Top for each).
- **Christmas lodge** (`?theme=snow`): great hall with a big lit tree (scalloped tiers that read as a star from above, presents) and a fieldstone hearth with knitted stockings on the mantel; a nursery with a rocking horse; the kitchen; a dining room laid for Christmas dinner. Outside: snow on the wall tops, icicles, drifts, a glittering snow field with lit firs, a snowman, a lamp post, a sled, footprints. Story: a stocking pulled down with its contents spilt, a torn-open present, a broken nutcracker, spilt wine, a caved-in gingerbread house.
- **Christmas garden** (`?theme=garden`): four areas behind snow-capped low hedges, railings and palings with brick gateposts: fir grove with the big outdoor tree, a lit glasshouse, a frozen pond with skate scratches, a snowman lawn with sled tracks. Story: a hole in the ice and a lost glove, a knocked-over snowman, footprints that stop at a dropped scarf, a brick through the glasshouse.
- **Aether station** (`?theme=space`, Victorian retro-futurism): a mahogany-and-brass bridge with a ship's wheel facing a porthole and an orrery, cabins with a diving-helmet pressure suit, a copper-boiler galley, an engine room with a glowing aether orb, a Tesla coil and amber vacuum tubes; on star-embroidered velvet with a brass instrument tray. The crew: a commodore with a ray pistol, an astronomer with a telescope, a monocled steward, an engineer's mate with a spanner, a surgeon with a head lamp, a cook with a stockpot.
- **Modern office** (`?theme=office`): a warehouse open plan with a plant wall and a sleeping corgi, a walnut corner office with a city view and a globe bar, a 1970s break room with foosball, a vending machine, a neon sign and a birthday cake, a pink meeting room whose screen shows revenue crashing −62 % and a whiteboard of the evening's timeline. It stands on a giant architect's desk (mug, pencils, rule). Outlines from above fixed (headset, balloons, mop bucket).
- **Ornaments per theme** (`ui-*.ts`): room plates, the board rim and its letters, the hover tint and the doll shelf: an Advent cabinet for the lodge, a potting-shed rack for the garden, a porthole specimen cabinet for the Aether station, an oak-and-steel bookcase for the office; Victorian unchanged.
- **Snow effects** (Christmas themes only, `snowfx.ts`): light snowfall over the board like a snow globe, around the house for the lodge and everywhere in the garden, hidden behind walls by the house's depth, computed on the GPU (one uniform a frame); a puff of snow where a doll lands. ❄ in the theme bar switches the snowfall.
- **Page chrome**: a theme bar (the five themes, Day/Night live, Snow), a fully opaque, wider, larger knob panel and toolbar and tooltip in each theme's colours and type.

What I'd look at next, per theme: the Aether station's velvet goes greyish by day; the office's shelf back is very bright; the garden's hedges read low and plain from the main view; the first frame sometimes waits for a frame request when the pane is in the background.

Not done, or open:
- Materials are not yet one family with the bookcase everywhere: the house's wood and paint still look cleaner than the bookcase's French polish. Wear on edges (worn paint, scuffed corners) is not in yet.
- The story props are small at board zoom; from the main view the toppled chair, the flour and the papers read, the pearls and the dog-ear need zooming in.
- The room tags still sit on walls; at the high view they read, but placing them for the main view (the handover's "room tags placed where they read") was not reworked.
- Hero screenshots are at the pane's 722-pixel width; the owner should judge the look on a full-size window.
- Procedural figures have not hit a ceiling yet; faces at board zoom are a few pixels, which suits the Wendt & Kühn style (it is designed to read small).

### Round 5 (2026-12-22): shelf, letters, sharp motion, a space station, ambient animations, six themes
Brief: [handover](../../../handover/2026-12-22-lookdev-round-5.md). Run as an orchestrated round: one plan with file ownership per piece, nine sub-agents in parallel (shelf, letters, performance, Aether station, ambient system, Christmas effects, office restyle, a sixth theme, docs), the main session forwarding seam changes and perf rules between them, reviewing in the browser and committing each piece.

**1. The doll shelf works again** (`7c116d4`). Not the geometry and not the house buffer size (all picking is in CSS px): four bugs in the interaction logic. A press and a release used the pointer state of the last _move_, so a quick flick and click picked the wrong slot or dropped on the wrong cell; empty places still picked (pressing one pulled that suspect off the board); the hand turned toward the shelf on x alone, so anywhere right of the case's left edge it took the shelf pose; a press on the case while carrying also started an orbit. Now every press and release probes its own position, empty places are ignored, the hand's approach follows the distance to the case's screen rectangle, presses on the case never orbit, the hovered doll lifts a little. A scripted test of 14 interactions passes in every theme.

**2. Rim letters read in every theme** (`9974492`). The lodge's letters were buried under snow slabs laid over the whole rim band. Everywhere else the main cause was the tilt-shift blur, not colour: the near and far letters sit in the blur ramp (office, near corner: 1.1–1.9:1 blurred, 6.2–6.6:1 sharp). The letters now draw in the top layer after post, sharp and hidden behind walls by the house's depth; the band stays in the house. A hover highlight no longer re-renders the house. Bands got darker where they were pale or glossy (Victorian ebonised inlay, satin oxblood lodge, slate garden kerb, satin retro tape), plaques slide off letters they would cover, and big table props moved out of the letters' sightlines. Measured on rendered pixels (WCAG formula, lowest letter per view, 1920×1080):

| Theme | Day Top | Day Iso (4 turns) | Night Top | Night Iso (4 turns) |
|---|---|---|---|---|
| Victorian | 8.5 (was 2.4–4.3) | 7.3–11.4 | 13.7 (was 2.5) | 11.4–15.1 |
| Christmas lodge | 4.6 | 4.7–5.5 | 8.4 | 8.4–13.8 (was invisible) |
| Christmas garden | 5.6 (was 1.7) | 5.7–6.3 | 11.4 | 11.3–12.5 |
| Aether station | 8.4 (against the dial under the letter) | 9.2–12.6 | 12.8 | 14.0–18.1 |
| Steampunk office | 7.2 | 5.5–9.0 | 14.4 | 13.3–16.2 |
| Mainframe office | 8.0 against its tape (was 3.6) | 7.9–10.5 | 18.3 | 17.4–18.2 |

Measured with the real Top / Iso / turn buttons in a front tab. Left: the lodge by day is closest to the line (4.6–4.7, the snow's bloom veil); the letters are lit by the top layer's own lights, so they don't follow day and night.

**3. Full sharpness while moving** (`a40850d`). `res.moving` is gone; the picture is at full resolution always (the DPR budget stays). Measured by ablation, the frame time was not where round 4 thought: the six lamps together cost only 0.5–1.5 ms, so baking them would buy little. The real costs: the bookcase shelf, its own scene redrawn every frame (≈ 3.5 ms; now a cached picture, bit-identical, redrawn only when it changes); the table, a physical material filling most of the screen (≈ 3.5 of ≈ 7 ms house shading; now `MeshStandard`, the same at the main view); four full-screen post passes (now one `EffectPass`, ≈ 1 ms); and three's light loop shading every lamp on every pixel (now skipped where a lamp's range ends or the surface faces away, picture identical, ≈ 1.2 ms). Perf rules for themes: big planes (table, ground) on `MeshStandard`, lamps shadowless with a tight `distance`, emissive for every small light, few shadow-casting triangles.

Then, in a quiet window (no other agent rendering), one more: the house draws front to back with the table last (`eeaeb5a`; three sorts opaque meshes by origin, which merged meshes share, so hidden pixels were shaded; picture identical except a few coplanar contact pixels), ≈ 0.4–1.9 ms. Final sweep, 1920×1080, full sharpness, ambient on, medians of 3 (ms; "sustained" overlaps CPU and GPU as a real frame loop does, "serial" adds them per frame):

| Theme (night / day) | Before: serial avg · still | After: serial avg · p95 | GPU | Sustained | Still |
|---|---|---|---|---|---|
| Victorian | 16.8 / 17.0 · 20.8 | 12.7 / 12.8 · 13.9 | 10.5 | 9.5 (105 fps) | 17.7 |
| Christmas lodge | 18.3 / 18.5 · 22.6 | 14.2 / 14.3 · 15.5 | 11.9 | 11.0 (91 fps) | 19.3 |
| Christmas garden | 15.7 / 15.9 · 20.7 | 12.5 / 12.7 · 13.9 | 10.3 | 9.6 (104 fps) | 18.1 |
| Aether station | 16.3 / 16.4 · 20.4 | 12.1 / 12.1 · 13.1 | 9.8 | 8.8 (114 fps) | 17.0 |
| Steampunk office | 18.9 / 18.9 · 23.3 | 14.1 / 14.0 · 16.1 | 11.3 | 10.2 (98 fps) | 19.1 |
| Mainframe office | 17.0 / 17.6 · 21.4 | 12.8 / 12.7 · 14.5 | 10.1 | 9.3 (108 fps) | 17.2 |

"Before" is round 4's code at full resolution (round 4 hid this cost behind the blurry 60 % render while moving). **Verdict:** 60+ fps at full sharpness holds with about 50 % margin in every theme (91–119 fps sustained, 9.1–11.8 ms even with the shadow map redrawn every frame); still frames are 2–4 ms faster. The stricter serial average stays at 12.1–14.2 ms: the rest is about 2.4 ms of CPU draw submission (≈ 390 draws), so merging more draw calls is the next lever. `__benchSync` now also reports GPU time (timer queries) and a `pipelined` mode; the sweep script is `__sweep`.

**4. The Aether station is a space station** (`fc92c12`, `f452f5b`). Reworked, not tweaked, toward Wolfenstein II's retro-futurism in Victorian craft: a control deck with a 1.1 m round viewport (brass mullions, deep space, a ringed planet), a curved bank of five green-enamel consoles with ivory faces, gauges, toggles, lamp rows and a phosphor scope, the captain's chair on a compass rose, tape-reel mainframes, a chart table and a periscope; crew quarters with berths in a riveted niche, a galley, a reactor with the aether core in a brass cage. Bulkhead ribs, cable trays, airlock frames and hazard-striped coamings in every doorway (the coamings carry the airlock read when walls are lowered); a docking platform with beacons on a black starfield table (unlit, so it can't go grey by day). Five lamps; every other light is emissive. Story props kept. The ornaments (porthole cabinet, dial rim, brass plates) still fit.

**5. Ambient animations** (`e7ef291`, `fdbefaa`, and per theme). The owner picked from a list of ideas; everything is in the cheap top layer, so the cached house never redraws: a toolbox (`ambient*.ts`) of flame, glow (a fake moving light), steam, smoke, embers, lamp rows with patterns, Tesla arcs, starfields behind glass, procedural screens, spinning reels and small movers; props mark where effects go with anchors (`anchor()`, `tagged()`, kept through merging); a theme declares `effects.ambient`. Seeded, ✦ Ambient toggle plus a switch per kind, off under `prefers-reduced-motion`, paused when the tab is hidden. Cost within noise (≈ 0.2–0.5 ms).
- Victorian manor: the parlour fire with embers up the flue and a flickering hearth glow, candles on the mantel and piano, kettle steam, the canary hopping between perches. The library clock stays stopped (a clue).
- Christmas lodge: tree lights breathing out of step, a twinkling star, the hearth fire, a pot of glühwein steaming on the cookstove, the kettle puffing now and then, eleven candles.
- Christmas garden: a toy mallard paddling slow loops in its own patch of open water (not the story's ice hole) with ripples and a head dip now and then, tree and hedge lights, lanterns, frosty breath from the dolls.
- Aether station: console lamp banks in seeded patterns, tape reels stepping, scope traces, drifting stars with shooting stars, the core pulsing, Tesla arcs, a hissing valve, red and green beacons.
- Steampunk office: a printer that slides out a page every 20–40 s and jams about one time in four (red blink), espresso steam, a marquee chaser, Edison bulbs, flickering screens. The corgi doesn't breathe yet.
- Mainframe office: terminals with text and a blinking cursor, tape drives stepping, lamp panels, a flickering strip light, percolator steam. The line printer's paper feed is not built.

**6. Two offices, one room-type set** (`7812ba9`, `79237c2`). The owner asked for the office to stay Victorian/steampunk "infused with modern tech", and for a 1980s mainframe variant. The **steampunk office** (Gearwright & Co.): an engine hall of glazed brick and cast iron with green-leather desks and LCDs on brass arms, a walnut director's study, a mess with a copper espresso machine and walnut foosball, a board room behind etched glass; restyled cast (waistcoats, goggles, bustles, each with a modern item); oxblood enamel plates, a walnut rim with ebony cartouches, a pigeonhole shelf. The **mainframe office** (`?theme=retro`, an original design: invented names, no brands or series references): a data-entry cubicle pod with beige terminals, a computer room on a raised floor with tape drives and a line printer, a vinyl-checked break room, a walnut manager's office; an 80s cast that keeps the outline roles; door-sign plates, putty rim with embossing tape, a steel cabinet shelf. Both share the office's four room types: a first **theme family**.

**7. The aesthetic layers** (`772a36d`, `424a13b`). Answer in [docs/lookdev/aesthetic-layers.md](../../../lookdev/aesthetic-layers.md): game → theme → room type → room style → variation. Game, theme, room types and per-kind variation were covered; room styles, outdoor areas, ambient effects, signature props and variety between rooms were not. New drafts: [PBI-061](../P5-asset-generators/PBI-061-room-styles-within-a-room-type.md) (room styles, with theme families), [PBI-062](../P5-asset-generators/PBI-062-outdoor-areas-as-room-types.md) (outdoor areas; Q-34), [PBI-063](../P6-apply-the-look/PBI-063-ambient-animations-per-theme.md) (ambient effects), [PBI-064](../P5-asset-generators/PBI-064-signature-props-per-room-type.md) (signature props); variety notes in PBI-029, PBI-031, PBI-036 and PBI-059.

**How the orchestration went** (for the next multi-agent round): disjoint file ownership worked; two agents broke the shared route for everyone with a half-finished rename (every theme is imported statically), so the rule "keep the module graph importable at every save" belongs in the brief from the start. Benchmarks are worthless while several agents' tabs render on one GPU (single runs swung 15–35 ms): decide by back-to-back A/B, and take the final numbers in a quiet window. Background tabs get 1–2 frames a second, so motion can only be judged in the front tab.

Screenshots (1280×800 shown at 768×480; Iso night, Top night and Iso day per theme): [docs/lookdev/round-5/](../../../lookdev/round-5/), e.g. [Aether station](../../../lookdev/round-5/aether-iso-night.jpg), [steampunk office](../../../lookdev/round-5/office-iso-day.jpg), [mainframe office](../../../lookdev/round-5/retro-iso-night.jpg), [lodge](../../../lookdev/round-5/lodge-iso-night.jpg).

Left or open: the five-second test; the lodge by day at 4.6:1; letters don't follow day/night; the corgi's breathing and the mainframe printer's paper feed; the duck's head dip and the frosty breath were checked in code, not watched; Finch's bowler reads like a helmet in the steampunk office.

## Decision and follow-up PBIs
_Waiting for the owner's verdict on the look (2026-12-21)._ Expected follow-ups, depending on it:
- PBI-012: start from the table above; tone-map before grading and grain; re-apply knobs on pass rebuilds; keep the quality toggle (AO is the obvious "low" cut).
- PBI-008: low interior walls (≈0.45), back walls ≈1.6 with a trim cap; frame the board at about min(w, h) / 8.8.
- PBI-013 and PBI-046: the readability-versus-blur tension is real; keying the blur to zoom (PBI-046) may be how to get both.
- PBI-013: add `@tweakpane/core` with `tweakpane`; build the pane once (`onMount`), never in an `$effect` that reads the knobs, or every change rebuilds the pane and cuts off the drag.
- **Camera (owner, 2026-12-21): free orbit wanted,** which changes PBI-008's "no free orbit". The spike now has `OrbitControls` (drag to orbit 360°, tilt limited to between straight down and ≈83°, wheel zoom to the cursor, right-drag pan, damping) plus eased presets: Top (1), Iso (2), Side (3), turn 90° (Q/E), zoom (+/−), Reset (R), also as buttons. Presets snap the azimuth to the nearest 90° (top, side) or 45° + 90° (iso). Actions chain onto the current flight's goal, so quick key presses add up. PBI-008 needs refining when the spike closes; see Q-31.
- **Asked by the owner and prototyped in round 2:** walls nearest the camera lowering or folding as it orbits (PBI-008's cutaway, now for any angle), A–E / 1–5 labels on the edges facing the camera, a subtle grid per cell with a hover highlight, walled rooms with name tags. PBI-008 (cutaway, camera), PBI-010 (labels, room names) and PBI-024 (tile picking) should start from the round 2 code and notes; the cutaway mode is for the owner to pick.
- **PBI-012** (round 2): environment light first, then N8AO (Q-05), bloom on emissive lamps, `PCFShadowMap` + `shadow.radius`; draw labels after the post chain; low quality drops N8AO first.
- **PBI-009 and PBI-011**: the kit (puffy boxes, lathe turnings, bevelled extrusions, sheen and clearcoat materials, canvas textures) is a good start for the hand-built golden room.
- **New:** [PBI-058](PBI-058-write-the-asset-spec-guide.md), a guide for writing specs of new procedural assets, once the look is locked.

## Links
- [postprocessing TiltShiftEffect](https://pmndrs.github.io/postprocessing/public/docs/class/src/effects/TiltShiftEffect.js~TiltShiftEffect.html)
- [PBI-012](PBI-012-lighting-and-post-processing.md), [PBI-008](PBI-008-lookdev-route-camera-and-room-shell.md)

## Log
- 2026-12-21 — Created on the owner's request and started (timebox 1h).
- 2026-12-21 — Built the throwaway room on `/lookdev`; fixed black blotches (tone-map order) and the tilt-shift reset; findings written. Set to `review`, waiting for the owner's verdict.
- 2026-12-21 — Owner feedback: sliders didn't work (pane rebuilt on each change; fixed) and the camera couldn't move. Added orbit, zoom, pan and view presets; asked-for cutaway, labels and grid recorded above.
- 2026-12-21 — Round 2 (owner: "very 2000s 3D"; then labels, rooms, tags, grid and cutaway as must-haves): environment light, N8AO, bloom, canvas textures, rounded and puffy shapes, sheen and clearcoat, peg dolls with faces; four walled rooms, A–E / 1–5 labels, room tags, grid with hover, lower/fold/fade cutaway. Checked Iso, Top and Side in the browser; frame costs above. Added PBI-058. Back to `review`, waiting for the owner's verdict.
- 2026-12-21 — Owner follow-ups: fixed the low-resolution bug, added switchable label styles (painted rim and brass plaques, HTML, badges), the hover-spotlight grid, low-angle fixes, an fps read-out and a benchmark; measured on the Intel GPU and moved to cheaper defaults (40 fps avg, from about 18).
- 2026-12-22 — Round 3: profiled first (mouse moves redrew the whole house; shadows every frame; merging a no-op; every shader compiled twice), then fixed: a cached house picture with a cheap top layer, a decal hand shadow, shadows and AO only when needed, merge by look, BVH hover. Mouse-move frames 14.7 → 0.5 ms, orbit 49 → 74 fps avg, first frame 1.27 → 0.72 s. One hand over house and shelf; a perspective mahogany bookcase with brass plates; serif theme type; drag-and-drop; drop target; Top-view cameos; rim highlight; library and parlour set apart. PBI-036 notes the theme covers the map and HUD dressing. Back to `review`, waiting for the owner's verdict.
- 2026-12-22 — Honest review of the look (about 5–6/10: dolls weakest, realistic bookcase versus toy house, too many overlays, no hero props). Owner asked for round 4 to fix it: [handover](../../../handover/2026-12-22-lookdev-round-4.md). Added PBI-059 (spec-driven asset builder with theme kits) and Q-32.
- 2026-12-22 — Owner refined the asset builder: prototypes per kind, theme modifier chains (shape, material, colour, dressing), seeded low-discrepancy variety, the amandelbrot CLI (PBI-060), Q-33.
- 2026-12-22 — Round 4 started (timebox 4h): reference board in [docs/lookdev/mood-board.md](../../../lookdev/mood-board.md). Owner confirmed direction A (photographed miniature), procedural dolls only for now, and a high iso (about 55°) as the main view with Top as the map.
- 2026-12-22 — Round 4 built: turned lacquered figures that read by outline from every view (`figures.ts`, contact sheet on `/lookdev/sheet`), the main view at 57°, overlays from 9 to 5 (cameos, ghost doll, plumb line and x-ray hole gone), two story props per room and seeded turns on loose furniture (`story.ts`). Benchmark unchanged within noise. Back to `review`: waiting for the owner's verdict and the five-second test.
- 2026-12-22 — Round 4, owner follow-ups: a lighting and atmosphere pass (film grade with lifted blacks and split tone, a grazing rim light, both moods retuned; no measurable cost) and the theme test: a theme seam on the house and the cast, and three scenes built in parallel by sub-agents (Christmas lodge, space station, modern office) on `?theme=`. The look holds across all four; the office figures are the weakest from above. Back to `review` for the owner's verdict.
- 2026-12-22 — Owner follow-ups: frames were pixel-bound and uncapped on hi-DPI; a pixel budget and lower resolution while moving (61 → 98 fps orbiting at 1920×1080, 31 → 82 at 150 %), with a synchronous 1920×1080 benchmark. Five sub-agents built the Christmas lodge rework, a Christmas garden, a Victorian steampunk Aether station, a more varied office and per-theme plates, rim and shelf; snowfall and a drop puff for Christmas; a theme bar and a themed panel. Back to `review`.
- 2026-12-22 — Round 5 (orchestrated, nine sub-agents in parallel): shelf picking fixed (stale pointer state, empty slots, hand approach), rim letters sharp and readable in every theme (≥ 4.5:1), full sharpness always at 91–119 fps sustained (shelf cache, light culling, one post pass, standard table, front-to-back drawing), the Aether station rebuilt as a space station, ambient animations in every theme (owner picked the ideas), the office restyled as Victorian steampunk with modern tech and a sixth theme (a 1980s mainframe office), the aesthetic-layers answer with PBI-061 to PBI-064. Back to `review`.
- 2026-12-23 — Round 5 follow-ups (owner): room and area shapes must vary (PBI-030 criterion, Q-35); click-to-drop fixed for a real mouse (the orbit controls capture the pointer, so the release's target was never the canvas), the drop outline shows through furniture, the shelf's hit area no longer covers the board corner, a contact shadow under the carried doll; a second round of ambient animations built by seven agents in parallel (cat, moth, curtains, rocking horse, stockings, robin, fox, passing ships, pneumatic posts, gauge needles, automaton, corgi, ceiling fan, line printer, desk fan, clocks, a mouse and dust motes in every theme, doll idles) with a per-theme switch menu next to ✦ Ambient. Motion mostly checked by stepping frames; the owner to judge it live.

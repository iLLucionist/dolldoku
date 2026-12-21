# Visual asset testing

How we test generated 3D assets (furniture, objects, figures) visually: a **visual unit test** per asset and per batch. It applies to every generator in P5 and to the golden room's hand-built pieces, which become the first references. Terms are in the [glossary](../glossary.md).

The order is fixed:

```
render (fixed setup) → deterministic checks → VLM-as-judge → human approval → references and golden images
```

An asset that fails a deterministic check never reaches the judge. Nothing becomes a reference without a human approving it.

## 1. Fixed render setup

Every asset is rendered the same way, so differences between images come from the asset, never from the setup.

- **Views, always in this order:** front, side, back, three-quarter, and the isometric **game camera** (azimuth 45°, elevation ≈ 35.26°). All orthographic.
- **Same lighting** for every render: the key light direction and color from the locked look ([PBI-014](../backlog/phases/P1-look-development/PBI-014-lock-the-look.md)), plus fixed fill.
- **Same background:** transparent in the raw renders; a flat neutral color when composited onto a sheet.
- **Same scale reference:** a fixed frame of one tile (1 × 1 world unit) with a tile outline and a standard peg-figure height marker. No auto-fit framing: a too-big chair must look too big.
- **Same resolution** per view, fixed pixel ratio, post-processing off, and nothing time-based (no animated grain), so renders are reproducible pixel for pixel.
- **Plus one "game look" render:** the game camera with the full look (lighting, outlines, tilt-shift) at game zoom, for the readability criterion.

## 2. Sheets

- **Turnaround sheet:** one per asset. All views side by side plus the game-look render, labelled with the asset id and view names.
- **Contact sheet** (asset grid): one or more per batch. **At most 4 × 4 cells**, so detail stays visible. Each cell shows one asset (game camera by default) labelled with its asset id. Approved reference assets sit in the grid as anchors, labelled `REF`.
- **Asset id:** `<theme>/<kind>-<seed>`, e.g. `manor/chair-a3f9`.
- **File names:** `<theme>__<kind>__<seed>__<view>.png` for renders; `turnaround__<theme>__<kind>__<seed>.png` and `contact__<batch>__<nn>.png` for sheets. The deterministic checks enforce the pattern.

## 3. Deterministic checks (in code)

These run first, in Vitest or in a Node tool in `tools/`, and in CI. **They never go to a vision model**: anything a program can measure, a program measures.

| Check | What passes | Where |
|-------|-------------|-------|
| **Visual regression** | Render matches its golden image within a pixel-diff tolerance (only where a golden image exists). | `tools/asset-qa/` |
| **Dimensions** | Bounding box within the one-tile footprint; height within the kind's range. | Vitest (geometry) |
| **Transparency** | Background pixels fully transparent; no stray pixels outside the asset. | `tools/asset-qa/` |
| **Palette** | Every material color within its palette role's OKLCH lightness and chroma range, and the theme's hue range. | Vitest |
| **`STYLE`** | Bevel and minimum thickness respected where measurable. | Vitest |
| **Pivot and ground line** | Origin at the footprint's center; lowest point exactly on the floor (y = 0). | Vitest (geometry) |
| **Polycount** | Triangle count within the kind's budget. | Vitest (geometry) |
| **File names** | Every render and sheet matches the naming pattern. | `tools/asset-qa/` |
| **Silhouette** | Silhouette overlap (IoU) with the kind's reference outline above the threshold ([PBI-042](../backlog/phases/P5-asset-generators/PBI-042-lab-route-and-silhouette-check.md)). | `tools/asset-qa/` |

Thresholds (pixel-diff tolerance, polycount budgets, IoU minimum) live in one QA config next to the tool, not in `STYLE`.

## 4. VLM-as-judge (only for judgment)

A vision-language model judges only what needs judgment. In the POC, **Claude, in the coding session, reads the contact sheets as the judge**; there's no API integration.

- **Criteria** (the rubric):
  1. **Style consistency:** looks made by the same hand as the anchors.
  2. **Line thickness:** outlines and edges match the anchors.
  3. **Light direction:** shading agrees with the fixed key light.
  4. **Readability under tilt-shift:** recognizable as its kind at game zoom with the full look.
  5. **Same world:** belongs in the same game as the anchors and the golden room.
  6. **Standable or blocking at a glance** (furniture only): a player can tell instantly whether a person can stand there ([ADR 0006](../decisions/0006-furniture-marks-free-cells.md)). Objects must read as props.
- **Fixed rubric:** a written rubric (`docs/lookdev/asset-rubric.md`, created by PBI-056) with a pass/fail description per criterion. It changes only through a reviewed commit, never during a review.
- **Anchors:** every contact sheet contains approved reference assets, labelled `REF`, that the judge compares against.
- **Structured verdict** per asset and per criterion, with a one-line reason:

```json
{
  "batch": "p5-chairs-01",
  "asset": "manor/chair-a3f9",
  "criteria": {
    "style": { "pass": true, "reason": "Same rounded edges and painted-wood finish as REF chair." },
    "lineThickness": { "pass": true, "reason": "Outline weight matches REF." },
    "lightDirection": { "pass": true, "reason": "Lit from upper left like REF." },
    "tiltShiftReadability": { "pass": false, "reason": "Spindle back blurs into a solid block at game zoom." },
    "sameWorld": { "pass": true, "reason": "Fits the manor set." }
  }
}
```

- The judge sees the images and the rubric only, not the deterministic check results, so it judges what it sees.

## 5. Test the judge

Every review batch contains **decoys**: deliberately wrong assets mixed into the grid at seeded positions:

- a different style (e.g. glossy or photo-textured),
- a wrong camera angle,
- a wrong line thickness,
- optionally, wrong light direction.

The judge must fail every decoy on the right criterion. If it misses one, the batch's verdicts don't count: fix the rubric or the anchors and review again. Record the decoy catch rate in the review file.

## 6. Human approval

- **The judge flags, a human approves.** The owner approves or rejects every asset; the review file records who and when.
- **Approved assets become the references** (anchors for the next batch) **and golden images** (for visual regression).
- Changing a golden image means approving it again, with the before/after diff shown.

## Where things live

| What | Where |
|------|-------|
| Geometry checks (dimensions, pivot, palette, `STYLE`, polycount) | `src/lib/assets/*.test.ts` |
| Sheet rendering | `src/routes/(dev)/lab/` (views), driven headlessly by `tools/asset-qa/` |
| Image checks, visual regression, silhouette check, file names | `tools/asset-qa/` |
| Golden images and approved references | `tests/visual/golden/` |
| Decoys | `tests/visual/decoys/` |
| Review verdicts and approvals | `tests/visual/reviews/<batch>.json` |
| Render output | `tests/visual/out/` (not committed) |

These paths are proposals until [Q-04](../backlog/open-questions.md#q-04) and [Q-28](../backlog/open-questions.md#q-28) are answered.

## `STYLE` and palette roles

The checks **read** `STYLE` and the palette role ranges; they never change them. If a check shows a locked value or range is wrong, that needs a new ADR superseding the look ADR from PBI-014. Outline thickness and key-light direction, which the judge checks against, are locked in that same look ADR.

## Backlog

- [PBI-014](../backlog/phases/P1-look-development/PBI-014-lock-the-look.md) fixes the render setup and renders the hand-built pieces as the first approved references.
- [PBI-054](../backlog/phases/P5-asset-generators/PBI-054-render-asset-sheets.md) builds the sheet rendering, [PBI-055](../backlog/phases/P5-asset-generators/PBI-055-deterministic-asset-checks.md) the deterministic checks, and [PBI-056](../backlog/phases/P5-asset-generators/PBI-056-vlm-judge-asset-review.md) the judge review with decoys and approval.
- Every generator PBI (PBI-038 to PBI-041) is done only when its assets pass the checks and its contact sheets are approved.

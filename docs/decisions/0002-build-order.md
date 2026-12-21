---
id: "0002"
title: "Build order: golden room, playable boxes, then generators"
status: accepted
date: 2026-12-21
---

# 0002 — Build order: golden room, playable boxes, then generators

## Context
The obvious order is "build the world, make it pretty, then add the puzzle". That puts the biggest risks last: whether the puzzle is fun and uniquely solvable, and how much time procedural art eats. It also means art code gets written before anyone knows what the game should look like.

See [plan.md](../plan.md), "Build order (and why it differs from the obvious one)".

## Decision
We build in this order:

1. **P0** project setup.
2. **P1** a hand-built **golden room** at final quality, to decide the art direction and lock `STYLE` and palette ranges in code before anything depends on them.
3. **P2** the case data model and rules validator, then **P3** a **playable game with placeholder boxes**, to prove the puzzle first.
4. **P4** the **level generator** (layout, furniture, solution, clues) **before** **P5** the asset generators.
5. **P6** apply the golden room's look to every case; **P7** story layer as a stretch.

## Consequences
- The art direction is settled early and cheaply; every later phase has a visual target and fixed style values.
- A playable POC exists by the end of P3, before any procedural art.
- The data model fixes which object categories exist and what they must express ("occupiable", clue phrases) before asset generators are written.
- Asset generation, the biggest rabbit hole, can't block a playable game.
- For a while the game looks worse than the golden room (boxes). That's intended.
- Some golden-room work is redone procedurally in P5; the hand-built objects become each generator's default preset, so it isn't wasted.

## Alternatives considered
- **World and art first, puzzle last** — risks a beautiful game that isn't fun or isn't solvable, and art code built on guesses about categories.
- **Asset generators before the level generator** — the level generator decides which categories and properties matter; generators written first would likely need rework.
- **Skip the golden room, decide the look while building generators** — style would drift between categories and themes with no fixed target.

---
id: "0001"
title: "Tech stack: SvelteKit 3, Svelte 5, Threlte, Three.js"
status: accepted
date: 2026-12-21
---

# 0001 — Tech stack: SvelteKit 3, Svelte 5, Threlte, Three.js

## Context
Dollhouse Doku is a browser game: a 3D isometric diorama with a puzzle HUD on top. It should be shared by a link, open instantly without an install, and work on phones. Most of the code is puzzle logic and procedural generation (plain TypeScript); the rest is a 3D scene and a fairly rich 2D interface (suspect tray, notebook, status bar).

See [plan.md](../plan.md), "Stack" and "Phase 0".

## Decision
We use:

- **SvelteKit 3** with `adapter-static` (SPA fallback), SSR off for game routes.
- **Svelte 5** with runes, for the HUD and for scene components.
- **Threlte 8** (`@threlte/core`, `@threlte/extras`) to write the Three.js scene as Svelte components.
- **Three.js** for rendering, and **`postprocessing`** for the effect chain (AO, tilt-shift, outlines, grade).
- **`culori`** for OKLCH palette math, **Tweakpane** for the P1 debug panel.
- **TypeScript** (strict) everywhere and **Vitest** for tests.
- **Yarn 4** (via Corepack, `node-modules` linker) as the package manager; added by the owner on 2026-12-21.

The plan flags Threlte + SvelteKit 3 + Vite 8 as unverified. [SPIKE-001](../backlog/phases/P0-project-setup/SPIKE-001-threlte-sveltekit3-vite8-compat.md) checks it; if it fails, we pin to versions that work and record that in a new ADR.

## Consequences
- The game is a static site: any static host works, and a case is just a URL (`/case/<seed>`).
- The HUD is ordinary Svelte and HTML, so it's accessible, responsive and easy to style.
- Generation code is plain TypeScript, testable in Vitest without a browser, and runnable in a Web Worker.
- We depend on Threlte keeping up with SvelteKit and Svelte releases; that's the main stack risk.
- We build our own tooling (the `/lab` route, Tweakpane panel) instead of getting an editor for free.

## Alternatives considered
- **Godot (web export)** — a strong engine with an editor, but web builds are large and slow to start, mobile browser support is weaker, sharing by link is clumsier, and its UI system suits a text-heavy puzzle HUD less well than Svelte.
- **Plain Three.js with vanilla TS or another UI framework** — possible, but Threlte gives declarative scene components that share state with the Svelte HUD for free.
- **React Three Fiber** — mature, but we prefer Svelte 5's runes and smaller bundles; the plan is written for Svelte.
- **Babylon.js** — capable, but the plan's post-processing and geometry choices assume Three.js.

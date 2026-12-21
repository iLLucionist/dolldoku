---
id: "0005"
title: "Self-contained systems with explicit seams"
status: accepted
date: 2026-12-21
---

# 0005 — Self-contained systems with explicit seams

## Context
The plan lists folders (`case`, `gen`, `assets`, `themes`, `scene`, `hud`, `state`) but not how they may depend on each other. The owner wants clear code, file, system and directory organization: clearly separated, self-contained systems that interact only at the seams. No code exists yet, so this is the cheapest moment to decide. Much of the code will be written by coding agents, which work best with small systems that have a stated purpose and public API.

## Decision
We organize the code as self-contained systems, described in [architecture.md](../architecture.md):

- Each system is one folder in `src/lib/` with an `index.ts` as its only public entry point. Every export is named explicitly, and the file docstring describes the system. There are no per-system READMEs.
- Systems import each other only through `index.ts`, along a one-way dependency graph enforced by ESLint.
- Plain, serializable data crosses seams. The pure core (`shared`, `case`, `themes`, `gen`) never touches Three.js, Svelte or the DOM.
- Only routes wire systems together. Dev tools live in `src/routes/(dev)/`, guarded to dev mode; Node tools in `tools/`.
- Contract tests through the public API for `case`, `gen`, `worker` and `assets`.
- Files stay flat inside a system until it grows past about 8–10 files.

This moves four things away from the plan and the setup prompt:

| Was | Now | Why |
|-----|-----|-----|
| `src/lib/case/rng.ts` | `src/lib/shared/rng.ts` | The RNG isn't a puzzle concept; `gen` and `assets` both need it. The `Math.random` lint exception moves with it. |
| `src/lib/gen/worker.ts` | `src/lib/worker/` | The worker is the back-end seam; `gen` stays pure. |
| `scripts/tracker.ts` | `tools/tracker/` | Tools are self-contained systems too. |
| `src/routes/lookdev`, `src/routes/lab` | `src/routes/(dev)/lookdev`, `src/routes/(dev)/lab` | Dev tools grouped and guarded; URLs stay `/lookdev` and `/lab`. |

## Consequences
- Each system can be understood, tested and refactored on its own; its contract is one file.
- The worker boundary costs nothing, because seams already carry plain data.
- More files: one `index.ts` per system. Barrels with explicit exports keep the API readable and avoid the load-everything and circular-import costs of `export *`.
- `shared` must stay small and domain-free, or it becomes a junk drawer.
- Route groups don't exclude code from the build, so the `(dev)` guard is needed.
- ESLint boundary rules have to be kept in step with [architecture.md](../architecture.md).

## Alternatives considered
- **The plan's folders without rules** — simplest, but boundaries erode quickly, especially with several agents writing code.
- **Per-system README files** — more documentation in more places that drift apart; the `index.ts` docstring plus one overview page covers it.
- **A monorepo with packages per system** — strongest isolation, but heavy tooling for a POC; folder boundaries plus lint give most of the benefit.
- **Layer folders (`components/`, `logic/`, `services/`)** — groups by technical kind instead of by job, so one feature is spread over many folders.

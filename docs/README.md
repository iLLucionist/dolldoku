# Docs

Map of the `docs/` folder. Coding agents start at [CLAUDE.md](../CLAUDE.md) in the repo root.

| Path | What it is |
|------|-----------|
| [rules.md](rules.md) | **The game rules and every clue kind.** Authoritative: replaces plan.md's rules section ([ADR 0004](decisions/0004-rules-sheet-supersedes-plan-rules.md)). |
| [plan.md](plan.md) | The POC plan: stack, phases, generation pipeline, art and their "done when". The reference for every PBI, except where rules.md overrides it. |
| [architecture.md](architecture.md) | Code organization: self-contained systems, the dependency graph and the seams between them. |
| [glossary.md](glossary.md) | Domain terms: case, seed, clue kind, occupiable, golden room, `STYLE`… |
| [conventions/code-style.md](conventions/code-style.md) | TypeScript, Svelte 5, imports, module boundaries, determinism, art rules, Three.js hygiene. |
| [conventions/git-workflow.md](conventions/git-workflow.md) | Branches, commit messages, PR checklist. |
| [conventions/visual-asset-testing.md](conventions/visual-asset-testing.md) | Visual unit tests for generated assets: fixed render setup, turnaround and contact sheets, deterministic checks, VLM-as-judge, human approval. |
| [conventions/definition-of-ready.md](conventions/definition-of-ready.md) | When a PBI may move to `ready`. |
| [conventions/definition-of-done.md](conventions/definition-of-done.md) | When a PBI, spike or phase is `done`. |
| [decisions/](decisions/README.md) | Architecture decision records (ADRs) and their index. |
| [backlog/README.md](backlog/README.md) | How the backlog works: IDs, statuses, sizes, priorities. |
| [backlog/TRACKER.md](backlog/TRACKER.md) | **The single overview**: what's active, next, blocked and done. |
| [backlog/open-questions.md](backlog/open-questions.md) | What the plan leaves unclear, and which PBIs it affects. |
| [backlog/templates/](backlog/templates/) | Templates for phases, PBIs, bugs, spikes, ADRs and the tracker. |
| [backlog/phases/](backlog/phases/) | One folder per phase (P0–P7): `phase.md` plus its PBIs, bugs and spikes. |
| [backlog/archive/](backlog/archive/) | Retired docs, such as the prompt that set up this backlog. |
| [lookdev/mood-board.md](lookdev/mood-board.md) | The art direction's references (links only) and the top 3 that define the look. |
| [lookdev/aesthetic-layers.md](lookdev/aesthetic-layers.md) | The five aesthetic layers (game, theme, room type, room style, variation): what each owns, where it lives in the backlog, what's missing. |
| [handover/](handover/) | Handover notes between sessions, e.g. the [look development round 4 brief](handover/2026-12-22-lookdev-round-4.md). |

## Where do I…

- **…find what to work on?** [backlog/TRACKER.md](backlog/TRACKER.md), "Now".
- **…understand a requirement?** The PBI, then the `plan_ref` section of [plan.md](plan.md).
- **…record a decision?** Copy [the ADR template](backlog/templates/adr.md) into `decisions/` and add it to the index.
- **…report a bug?** Copy [the bug template](backlog/templates/bug.md) into the phase folder.
- **…ask about something unclear?** Add it to [backlog/open-questions.md](backlog/open-questions.md).

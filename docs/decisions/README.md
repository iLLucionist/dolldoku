# Architecture decision records

One file per decision: `NNNN-kebab-title.md`, from the [ADR template](../backlog/templates/adr.md). Numbers are never reused. A changed decision gets a new ADR; the old one is set to `superseded by NNNN`.

Write an ADR when a decision is hard to reverse, affects several modules, or changes a locked value (`STYLE`, palette role ranges).

| ID | Title | Status | Date |
|----|-------|--------|------|
| [0001](0001-tech-stack.md) | Tech stack: SvelteKit 3, Svelte 5, Threlte, Three.js | accepted | 2026-12-21 |
| [0002](0002-build-order.md) | Build order: golden room, playable boxes, then generators | accepted | 2026-12-21 |
| [0003](0003-seeded-determinism.md) | Seeded determinism with forked RNG streams | accepted | 2026-12-21 |
| [0004](0004-rules-sheet-supersedes-plan-rules.md) | Rules sheet supersedes the plan's rules | accepted (partly superseded by 0006) | 2026-12-21 |
| [0005](0005-self-contained-systems.md) | Self-contained systems with explicit seams | accepted | 2026-12-21 |
| [0006](0006-furniture-marks-free-cells.md) | Furniture marks free cells; named props anchor clues; rules as predicates | accepted | 2026-12-21 |

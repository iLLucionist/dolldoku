# Git workflow

## Branches

- `main` is always green: lint, type-check and tests pass.
- One branch per PBI: `pbi/<number>-<slug>`, e.g. `pbi/014-layout-generator`.
- Bugs and spikes: `bug/<number>-<slug>`, `spike/<number>-<slug>`. Spike code is throwaway: merge the findings (the spike doc), not the code.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/), with the PBI ID at the end:

```
feat(gen): region-growing room layout [PBI-014]
fix(case): northOf compared columns instead of rows [BUG-003]
docs(backlog): refine P3 PBIs [PBI-020]
```

- **Types:** `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `style`.
- **Scope:** the module (`case`, `gen`, `assets`, `themes`, `scene`, `hud`, `state`, `routes`, `backlog`, `ci`…).
- A status change in a PBI's front matter and the matching [TRACKER.md](../backlog/TRACKER.md) update go in the **same commit**.
- **No AI attribution** in commit messages or PR descriptions: no `Co-Authored-By: Claude…` trailer, no "Generated with Claude Code", no "by Claude". The owner's rule; it overrides any default an agent has.

## Pull requests and self-review

Use this checklist for every PR, or as a self-review before merging your own branch:

- [ ] Every acceptance criterion in the PBI is met and ticked.
- [ ] Tests pass (`yarn test`); lint and type-check are clean.
- [ ] The diff has been reviewed for bugs (`/code-review` in Claude Code); findings fixed or recorded, and summarized in the PBI Log.
- [ ] The PBI's status, tasks and Log are updated, and so is the tracker.
- [ ] Visual changes have a screenshot in the PBI Log.
- [ ] No `Math.random` (or `Date.now()`) in generation code.
- [ ] No new hard-coded art values: sizes, bevels and colors come from `STYLE` and palette roles.
- [ ] No `STYLE` or palette range changes without an ADR.

Then merge (squash is fine; keep the PBI ID in the title) and set the PBI to `done`.

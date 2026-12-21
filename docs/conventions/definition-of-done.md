# Definition of Done

A PBI (or bug) is `done` when all of these hold:

- [ ] **Every acceptance criterion is checked** in the PBI file.
- [ ] **Tests are written and passing** (`yarn test`). Bugs have a regression test.
- [ ] **Lint and type-check are clean** (`yarn lint`, `yarn check`).
- [ ] **The diff has been reviewed for bugs** before the PBI goes to `review`: a dedicated pass over the whole change (in Claude Code, the `/code-review` command), looking at edge cases, error paths, determinism (no unseeded randomness, stable ordering), disposal of Three.js resources, and system boundaries. Every finding is fixed, or recorded as a `BUG-xxx` or an open question. The Log says what was found.
- [ ] **The next PBIs are refined** with what this one taught (see [backlog README → Refinement](../backlog/README.md#refinement)).
- [ ] **Docs and tracker are updated:** the PBI's tasks, status and Log; [TRACKER.md](../backlog/TRACKER.md); any doc the change affects (glossary, conventions, ADRs, `plan.md` notes).
- [ ] **Visual changes have a screenshot** linked or embedded in the PBI Log.
- [ ] **Merged** into `main`.

A spike is `done` when its question is answered, its Findings and Decision sections are filled in, and its follow-up PBIs or ADRs exist.

A phase is `done` when every `must` PBI is `done`, its milestone items are all checked, and its Demo and Retro sections are filled in.

Until the scripts exist (P0), "lint", "type-check" and "tests" mean whatever applies; PBI-001 is documentation only.

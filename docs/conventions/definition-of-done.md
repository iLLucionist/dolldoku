# Definition of Done

A PBI (or bug) is `done` when all of these hold:

- [ ] **Every acceptance criterion is checked** in the PBI file.
- [ ] **Tests are written and passing** (`npm test`). Bugs have a regression test.
- [ ] **Lint and type-check are clean** (`npm run lint`, `npm run check`).
- [ ] **Docs and tracker are updated:** the PBI's tasks, status and Log; [TRACKER.md](../backlog/TRACKER.md); any doc the change affects (glossary, conventions, ADRs, `plan.md` notes).
- [ ] **Visual changes have a screenshot** linked or embedded in the PBI Log.
- [ ] **Merged** into `main`.

A spike is `done` when its question is answered, its Findings and Decision sections are filled in, and its follow-up PBIs or ADRs exist.

A phase is `done` when every `must` PBI is `done`, its milestone items are all checked, and its Demo and Retro sections are filled in.

Until the scripts exist (P0), "lint", "type-check" and "tests" mean whatever applies; PBI-001 is documentation only.

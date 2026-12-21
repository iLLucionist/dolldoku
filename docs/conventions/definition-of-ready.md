# Definition of Ready

A PBI (or bug, or spike) may move from `draft` to `ready` when all of these hold:

- [ ] **Why and scope are clear.** The Why section says who benefits and how; Scope lists what's in and out.
- [ ] **Acceptance criteria are testable.** Each one can be checked by a test, a screenshot or a short manual step. Behavior uses Given / When / Then.
- [ ] **Tasks are listed.** 30 minutes to 2 hours each; the last two are tests, then docs and tracker.
- [ ] **Dependencies are done or scheduled.** Everything in `depends_on` is `done`, or comes earlier in the tracker's "Next up".
- [ ] **Size is L or smaller.** Anything bigger is split first.
- [ ] **A model is suggested** (`model`: `opus-medium` by default, `opus-high` for the hard parts; see [backlog README → Model](../backlog/README.md#model)).

Also check that any [open question](../backlog/open-questions.md) affecting the PBI is answered, or that the PBI states the assumption it works under.

For a spike: the question is stated and a `timebox` is set. Spikes don't need acceptance criteria beyond "the question is answered".

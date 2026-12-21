---
id: PBI-004
title: Add a CI workflow for lint, type-check and tests
phase: P0
status: ready          # draft | ready | in-progress | review | done | blocked | dropped
priority: must         # must | should | could
size: S                # S | M | L
model: opus-medium     # opus-medium | opus-high | fable (backlog README → Model)
depends_on: [PBI-003]
plan_ref: "Phase 0; Risks → silhouette check in CI"
created: 2026-12-21
updated: 2026-12-21
---

# PBI-004 — Add a CI workflow for lint, type-check and tests

## Why
As a developer, I want every push and pull request checked automatically, so that `main` stays green and agents get fast feedback.

## Scope
**In:**
- A GitHub Actions workflow (the repo's remote is on GitHub) running `yarn install --immutable`, `yarn lint`, `yarn check`, `yarn test` and `yarn build`.
- Triggers: push to `main`, pull requests.

**Out:**
- The tracker `--check` step (added in PBI-006).
- Silhouette checks (P5) and screenshot regression tests (P6), which extend this workflow later.
- Deployment ([Q-15](../../open-questions.md#q-15)).

## Acceptance criteria
- [ ] Given a push to `main` or a pull request, when CI runs, then lint, type-check, tests and build each run as a visible step.
- [ ] Given a lint error, the workflow fails.
- [ ] The Node version in CI matches the one chosen in [Q-02](../../open-questions.md#q-02) (via `.nvmrc` or `engines`).
- [ ] Yarn dependencies are cached between runs.

## Tasks
- [ ] PBI-004.T1 — Pin the Node version (`.nvmrc` and/or `package.json` `engines`)
- [ ] PBI-004.T2 — Write `.github/workflows/ci.yml` with `actions/setup-node` and the Yarn cache
- [ ] PBI-004.T3 — Tests: push a branch with a deliberate lint error, see it fail; fix, see it pass
- [ ] PBI-004.T4 — Update docs and tracker (mention CI in `CLAUDE.md` and git-workflow.md)

## Technical notes
- Yarn in CI: run `corepack enable` before `actions/setup-node` with `cache: yarn`, so the pinned `packageManager` version is used.
- One job is enough; split into parallel jobs only if it gets slow.
- Keep the workflow small, so P5 and P6 can add steps.
- From PBI-002: pin `.nvmrc` to `26` (Node 26 LTS, [Q-02](../../open-questions.md#q-02)). Node 25+ doesn't bundle Corepack, so the workflow needs `npm i -g corepack` (the one npm call) before `corepack enable`; or use `actions/setup-node`'s own package-manager support if it reads `packageManager`. The `.yarn/install-state.gz` is ignored, so cache `node_modules` via the Yarn cache only. `NODE_USE_SYSTEM_CA` isn't needed on GitHub-hosted runners.

## Test plan
- Open a test PR with a lint error: CI fails at the lint step. Remove it: CI passes.

## Log
- 2026-12-21 — Created.
- 2026-12-21 — Refined from PBI-002.

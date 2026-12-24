# Handover: Claude memory files

_Written 2026-12-24, before moving work to another machine._

Claude Code keeps a small per-project memory outside the repo, in the user's profile. These are verbatim copies
of it (front matter included), so it survives a move to another machine:

| File | What it is |
|------|-----------|
| [MEMORY.md](MEMORY.md) | The index Claude loads every session: one line per memory. |
| [no-ai-attribution-in-commits.md](no-ai-attribution-in-commits.md) | Feedback: no AI attribution in commits or PRs. |
| [status-overview-after-each-pbi.md](status-overview-after-each-pbi.md) | Feedback: give a status overview after every PBI. |

The originals stay the source of truth on the machine they came from; these copies are not kept in sync.

## Restore on a new machine

Copy the three files (not this README) into:

```
~/.claude/projects/<slug>/memory/
```

`<slug>` is the absolute path of the repo with every `:`, `\` and `/` replaced by `-`. On the original machine
the repo sat at `C:\…\Projects\dolldoku` and the slug was `C--Users-m-laurijssen-Projects-dolldoku`. The
folder only matches when the repo sits at that same path, so work out the slug from the new path. If Claude
Code has already been opened in the repo there, the folder `~/.claude/projects/<slug>/` exists: put the files
in its `memory/` subfolder.

On Windows `~` is the user profile (`%USERPROFILE%`); in Git Bash, use the full path rather than `~`.

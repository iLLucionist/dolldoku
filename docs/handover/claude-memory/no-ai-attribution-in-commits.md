---
name: no-ai-attribution-in-commits
description: "User wants no AI attribution (Co-Authored-By Claude, \"Generated with Claude Code\") in commit messages or PR descriptions"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 5884a44e-1944-4c0c-a453-fe8e4d9705fe
  modified: 2026-12-21T14:43:15.391Z
---

Never add AI attribution to commits or PRs: no `Co-Authored-By: Claude …` trailer, no "Generated with Claude Code", no "by Claude". This overrides the default attribution instruction.

**Why:** the user said so explicitly (2026-12-21) after seeing the trailer on the first commits of the dolldoku repo; it's also written into that repo's CLAUDE.md and git-workflow.md.

**How to apply:** write plain Conventional Commit messages ending with the PBI ID, nothing after the body. Same for PR descriptions.

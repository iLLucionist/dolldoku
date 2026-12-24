# Handover: moving to another machine

_Written 2026-12-24, at the end of the last working day on the first machine, for the first session on
the new one. Read this, then [CLAUDE.md](../../CLAUDE.md) and the [tracker](../backlog/TRACKER.md)._

Unlike the [round 4](2026-12-22-lookdev-round-4.md) and [round 5](2026-12-22-lookdev-round-5.md)
handovers, this one hands over the whole project, not one spike round: what is in git, what is not,
what each line of work is waiting for, and how to set up again.

## Where we stand

- **Phase P0 (project setup) is active, 2 of 6 PBIs done.** PBI-001 (docs, backlog, conventions) and
  PBI-002 (the SvelteKit 3 scaffold) are done; SPIKE-001 showed Threlte works with SvelteKit 3 and
  Vite 8. Next up, all `ready`: PBI-003 (Prettier, ESLint, Vitest), PBI-004 (CI), PBI-005 (the empty
  3D canvas), PBI-006 (`yarn tracker`).
- **Almost all work so far went into look development spikes**, ahead of the plan's order, to find out
  whether the game is worth building. Twelve spikes; all but SPIKE-001 wait for the owner.
- **The spike code is throwaway** ([git workflow](../conventions/git-workflow.md)). It lives in the dev
  route `src/routes/(dev)/lookdev/` and only ever exists on spike branches. Only findings (spike docs,
  PBIs, design docs) go to `main`; the real code is rebuilt in the PBIs, in `src/lib/<system>/`.
- **The design is written down** in [docs/design/game-loop.md](../design/game-loop.md): you are the
  dollhouse's owner, a campaign case is search plus logic, what the HUD needs, the Steam plan, and a
  recipe for turning it into PBIs. No PBIs have been made from it yet.
- **36 questions are open**, 9 answered ([open-questions.md](../backlog/open-questions.md)). Q-36 to
  Q-45 are the newest and come from the game-loop doc.

## What is in git, and where

Everything below is pushed to `origin` (github.com/iLLucionist/dolldoku) as of 2026-12-24.

| Branch | Head | What it holds |
|--------|------|---------------|
| `spike/007-integration` | `063fbd0`, plus this doc | **The branch to work on.** Every spike (SPIKE-002 to SPIKE-012), every doc, `main`'s README, the launch config and the memory copies. |
| `main` | `ec99db6` | PBI-001, PBI-002, SPIKE-001 and the README. 100+ commits behind the integration branch. |
| `spike/music-demo` | `c9d8676` | The background-music demo sources in `tools/music-demo/`. One commit that is on no other branch. |

The other local branches (`spike/001-…`, `spike/002-…`, `pbi/002-…`, five `claude/spike-0xx-…` and five
`worktree-agent-…`) are **not pushed and don't need to be**: every one is fully contained in
`spike/007-integration`. Their worktrees under `.claude/worktrees/` don't need recreating either.

**`main` has none of the spike findings yet.** The convention says to merge the findings, not the code.
How and when to bring the spike docs to `main` (and what to do with ten themes of throwaway code) is
an open point for the owner; nothing has been decided.

## What is not in git

Copy these by hand if you want them. Nothing below is needed to keep working.

| What | Where on the old machine | Size | Worth keeping? |
|------|--------------------------|------|----------------|
| Claude session transcripts | `%USERPROFILE%\.claude\projects\`, the six folders with `dolldoku` in the name | about 450 MB | As an archive only. The repo docs carry the state. Never commit them: they hold full tool output and local paths. |
| Rendered music | `dolldoku-music-demo\tools\music-demo\.cache\out\` | 373 MB | Yes if you want to hear versions 1 to 3 again without rebuilding. |
| Piano samples and synths | same folder, `.cache\salamander`, `.cache\sfizz`, `.cache\fs`, `GeneralUser-GS.sf2` | about 380 MB | No: they are downloads; the README lists them. |
| `.obsidian/` | repo root, untracked | small | Only if you read the docs in Obsidian. |
| The music demo plan | a Claude artifact, "Dollhouse Doku background music: demo plan" | n/a | It lives on the owner's claude.ai account, so it is reachable from any machine once signed in. |

Whether copied transcripts show up as sessions in the Claude desktop app on the new machine is
**untested**. With the repo at the same absolute path, `claude --resume` in a terminal should find
them. Plan as if the old conversations are gone, and start new sessions from this doc.

## The first session on the new machine: do this, in order

This section is written for the session (the coding agent) that opens the repo on the new machine.
The owner asked for exactly these three things on 2026-12-24: **install the tools locally, run a server
on the spike branch so the owner can see where we left off, then continue working on the clues.**

### 1. Install the tools

Check what is already there first (`git --version`, `node -v`, `corepack --version`, `yarn -v`,
`gh --version`), install only what is missing, and check the versions again afterwards.

| Tool | Version | Needed for |
|------|---------|-----------|
| Git | any recent (2.55 on the old machine) | everything |
| Node.js | **26 LTS** (26.15.1 on the old machine; [Q-02](../backlog/open-questions.md)) | everything |
| Corepack | any recent (0.37 on the old machine) | providing Yarn. Node 25 and later no longer bundle it. |
| Yarn | **4.19.0**, pinned in `package.json` (`packageManager`); Corepack fetches it | everything. **Yarn, never npm.** |
| GitHub CLI (`gh`) | any | pull requests; not needed to run the game |
| Python 3.13 | only for the music demo | see `tools/music-demo/README.md` on `spike/music-demo` |

Which package manager to use depends on the system. **Use the one named here, not another:**

- **macOS: Homebrew.**
  `brew install git node@26 corepack gh`. `node@26` is keg-only, so put it on the `PATH` as Homebrew
  prints after installing (or `brew link --overwrite node@26`). If `brew info node` shows that the plain
  `node` formula is 26, that works too. Then `corepack enable`.
- **Windows: Chocolatey.**
  `choco install git nodejs-lts gh -y`, in an **elevated** shell (if `nodejs-lts` is no longer 26, pin
  it with `--version`). Then `npm install --global corepack` and `corepack enable`. That is the only npm
  call in the project (Q-02). Open a new shell afterwards so the `PATH` is fresh.
- **Linux: ask the owner which tool to use** (apt, dnf, pacman, nvm, mise, …) before installing
  anything. Don't pick one yourself.

Rules for this step:

- **If Homebrew or Chocolatey itself is missing, ask the owner to install it.** Both installers run a
  downloaded script with the owner's password or admin rights; that is theirs to do. The same goes for
  an elevated shell on Windows: give the owner the command to run if the session can't elevate.
- Don't add a version manager (nvm, fnm, volta) unless the owner asks. There is no `.nvmrc` in the repo
  yet, although Q-02's answer mentions one.
- Old machine only: the network there re-signs TLS, so `NODE_USE_SYSTEM_CA=1` was set machine-wide
  (Q-02). Set it on the new machine only if `yarn install` fails on certificates.

### 2. Get the repo and show the owner where we left off

1. Clone and switch to the working branch (skip if the app already opened a checkout):
   `git clone https://github.com/iLLucionist/dolldoku.git`, then `git switch spike/007-integration`.
   Stay on this branch; `main` has no game to look at.
2. `yarn install`.
3. Check the baseline: `yarn check`, `yarn test` (21 tests) and `yarn lint` all passed on `063fbd0`.
4. **Restore Claude's memory** for the project: follow [claude-memory/README.md](claude-memory/README.md).
   Two rules live there: no AI attribution in commits (also in CLAUDE.md) and **a status overview after
   every PBI or commit point** (only there).
5. **Start one dev server, from this checkout, and leave it running** (see "The dev server" below): in
   the Claude desktop app, the `dev` config from `.claude/launch.json`; in a terminal,
   `yarn dev --port 5173 --strictPort`.
6. Open it for the owner and walk through where we left off. Suggested tour, one URL each:

   | URL | What it shows |
   |-----|---------------|
   | `/lookdev` | The Victorian manor in the tilt-shift look; every doll starts on the shelf. **F** enters first person (the HUD from SPIKE-007: clue counter, minimap, quick picker, room titles). |
   | `/lookdev?clues=variety` | **The newest work:** seven varied clue carriers in the manor, each with its own interaction. |
   | `/lookdev?clues=variety&theme=haunted` and `&theme=ryokan` | The same, in the haunted house and the ryokan. |
   | `/lookdev?clues=gallery` | All 21 clue carriers side by side; click one to pick it up. |
   | `/lookdev?theme=museum` (or `courthouse`, `snow`, `garden`, `space`, `office`, `retro`) | The other themes. |

   Check the console for errors and take a screenshot as proof that it runs, rather than asking the
   owner to check.

### 3. Continue working on the clues

The owner wants to pick up the clue work next (said on 2026-12-24). It is
[SPIKE-012](../backlog/phases/P1-look-development/SPIKE-012-clue-variety.md), which answered the
owner's complaint after SPIKE-004 that the clues were "way too dull and repetitive".

- **Ask the owner what they want to change before building anything.** No next round has been
  specified; the list below is what the spike itself left open, not a plan.
- **Where it is:** on `spike/007-integration`, in `src/routes/(dev)/lookdev/`: `clue-carriers.ts`,
  `clue-case.ts`, `clue-faces.ts`, `clue-variety.ts` and `ClueGallery.svelte`, on top of SPIKE-004's
  search (`search-*.ts`, `Search.svelte`) and SPIKE-006's reward. The old branch
  `claude/spike-012-clue-variety-254975` is merged and was not pushed; don't look for it.
- **What exists:** seven carriers each for the manor, the haunted house and the ryokan (21 in all),
  with open, turn, wipe, light and join interactions, covers in the house (drawer, cushion, jar,
  zabuton, lantern cap) and explicit placement.
- **What the spike left open** (its "What didn't" and "Decision" sections):
  - seven of the ten themes have no varied carriers yet (lodge, garden, Aether station, office,
    mainframe, courthouse, museum);
  - small carriers vanish from the orbit view (a minimum on-screen size);
  - lacquered materials read grey in the inspect view (it needs its own environment);
  - dark carriers on dark surfaces (a value step against the surface);
  - a clue carrier that also appears as dressing (the haunted house's two planchettes);
  - the inspect camera fits only the closed state of things that open;
  - the ryokan's brush lettering falls back to a local font;
  - four recommendations that wait for the owner's decision (the SPIKE-012 row under "What each line
    of work is waiting for").
- **How to book it:** SPIKE-012 is in `review` with its 4h timebox used. A further round means setting
  it back to `in-progress` (front matter and tracker in the same commit), extending the timebox, adding
  a "Round 2" section and a Log line, and commits ending in `[SPIKE-012]`. It stays throwaway spike
  code. If the owner wants the real thing instead, that is new `draft` PBIs (the game-loop doc proposes
  "Clue placement in generation" and "Paper clue props per theme"), not more spike.

### Optional: the music demo

`git worktree add ../dolldoku-music-demo spike/music-demo`, then the setup in `tools/music-demo/README.md`
(Python 3.13 and a few packages). That README describes version 2; the code is version 3 and also
needs sfizz and the Salamander piano samples in `.cache/`.

## The dev server

- On the old machine the owner's tuning server ran on **:5199** from the main checkout
  (http://localhost:5199/lookdev), and every session was told **never to start a second Vite server**.
  Keep that rule: one server, from the main checkout. The port is not set in the repo's config, so it
  was passed when starting it (`yarn dev --port 5199` does that).
- `.claude/launch.json` (now tracked) has a `dev` config on **:5173** for Claude's preview pane. No doc
  says why the two ports differ. **On the new machine, use :5173**, so the tracked launch config and
  the terminal command agree; the older handovers and spike docs that say :5199 describe the old
  machine.
- Useful URL parameters on `/lookdev` (each spike doc lists its own):
  - `?theme=` one of `victorian`, `snow` (Christmas lodge), `garden`, `space` (Aether station),
    `office`, `retro` (the mainframe), `haunted`, `courthouse`, `ryokan`, `museum`;
  - `?mood=cozy` for day; `?play` starts with the dev UI hidden (H toggles it);
  - `?dolls=board` keeps the dolls spread on the board (a game now starts with all of them on the shelf);
  - `?clues=variety` (manor, haunted house, ryokan) and `?clues=gallery` (all 21 clue carriers);
  - `?entrance=fade|rise|stamp|unfurl|flicker` tries the room-title entrances.
- Benchmarks: `__benchSync({ w: 1920, h: 1080 })` in the console (rAF numbers lie in the browser pane).

## What each line of work is waiting for

Everything here waits for **the owner**, not for code.

| Item | Status | Waiting for |
|------|--------|-------------|
| [SPIKE-002](../backlog/phases/P1-look-development/SPIKE-002-tilt-shift-vibe-check.md) tilt-shift look | review, after round 5 | The owner's verdict on the look, and the five-second test. |
| [SPIKE-003](../backlog/phases/P1-look-development/SPIKE-003-first-person-walk-and-inspect.md) first-person walk | review | Verdict: a doll's-eye peek plus inspect, not walking. Feeds Q-36. |
| [SPIKE-004](../backlog/phases/P1-look-development/SPIKE-004-search-and-journal.md) search and journal | review | Verdict: worth it as a short phase in the campaign. |
| [SPIKE-005](../backlog/phases/P1-look-development/SPIKE-005-hold-a-doll-in-first-person.md) holding a doll | review, after round 2 | Open in the findings: the hand's lighting is fixed, the sleeve is tweed in every theme, wide hats get pinched by the brim, bob and sway untried with a real mouse. |
| [SPIKE-006](../backlog/phases/P1-look-development/SPIKE-006-clue-found-reward.md) clue-found reward | review | Details in Q-43. |
| [SPIKE-007](../backlog/phases/P1-look-development/SPIKE-007-integrate-the-spikes.md) integration | **in-progress**, timebox open | The owner plays the merged scene; tuning rounds follow. Round 1 (the first-person HUD) is done. "Decision and follow-up PBIs" is still empty. |
| SPIKE-008 to SPIKE-011: haunted house, courthouse, ryokan, museum | review | The owner's look at each theme ([theme checklist](../lookdev/theme-checklist.md)). |
| [SPIKE-012](../backlog/phases/P1-look-development/SPIKE-012-clue-variety.md) clue variety | review | Four recommendations for the owner to decide: interactions as part of a clue, 8 to 12 carriers per theme, placement slots on furniture (PBI-058), an inspect view with its own environment. |
| [game-loop.md](../design/game-loop.md) | written, not turned into PBIs | The owner's yes, and answers to **Q-36** (first person: full play or a search mode) and **Q-45** (a new phase P8 for campaign and release). Then a session follows the doc's recipe; new PBIs are numbered from PBI-065. |
| Music demo | version 3 rendered | The owner's verdict on version 3 (generative ambient piano). 7 of 8 checks pass; the tonal-balance check waits for a reference track the owner likes. Its README and the plan artifact still describe version 2. It has no backlog item. |

## After the clues

The first session's order is fixed above: tools, the server, then the clues. For what comes after,
the owner decides; this is the order that unblocks the most.

1. **Finish P0** (PBI-003 to PBI-006). It is `ready`, needs no decisions, and the plan's order starts
   there. The scaffold (PBI-002) already installed Prettier, ESLint and Vitest, so read PBI-003 for
   what is still to do.
2. **Answer Q-36 and Q-45**, then make the PBIs from the game-loop doc.
3. **Give the verdicts** on SPIKE-002 to SPIKE-012 so each can go to `done` and its follow-ups can be
   written into the PBIs it names. SPIKE-007 closes last.
4. **Decide how the spike findings reach `main`.**

## How we work (short; CLAUDE.md is the rule book)

- One PBI or spike at a time; front matter is the source of truth and the tracker changes in the same
  commit; a Log line every session; never change scope silently.
- `yarn check`, `yarn lint` and `yarn test` pass at every commit. Conventional commits ending in the
  item's ID. **No AI attribution** in commits or PRs. Push only when the owner says so.
- Each PBI names the model to run it on: Opus medium by default.
- For larger work the owner wants **orchestration**: one plan, pieces with clear file ownership,
  parallel sub-agents or sessions, and two writers never on the same files. The theme spikes
  (SPIKE-008 to 011) were built that way.
- After every PBI or commit point: a short status overview (where we stand, done, next, left).

## Sessions on the old machine, for reference

The conversations themselves stay behind. What each produced is in the repo:

| Session | Produced |
|---------|----------|
| Dollhouse Detective POC documentation; Dollhouse Doku development | The docs, backlog and conventions (PBI-001), the scaffold (PBI-002), SPIKE-001. |
| SPIKE-002 rounds 2, 4 and 5; lookdev performance | SPIKE-002, the mood board, the first five themes, the two older handovers. |
| Vibe checks: walk mode, search and journal, clue reward, the hand holding a doll | SPIKE-003 to SPIKE-006. |
| Merge sub-conversation features | SPIKE-007: the integration branch, the first-person HUD, the four theme spikes, the SPIKE-012 merge. |
| Clue placement and look variation spike | SPIKE-012. |
| Game design: what makes it fun on Steam | `docs/design/game-loop.md`, Q-36 to Q-45. |
| GitHub README with visuals | `README.md` and `docs/readme/` on `main`. |
| Music generation from code | `tools/music-demo/` on `spike/music-demo`, and the plan artifact. |
| Handover (this one) | This doc, `claude-memory/`, the tracked launch config, the pushes. |

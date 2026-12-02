# Tennis101 HQ handoff pack

Written Dec 1-2, 2026 and refreshed on Dec 2, 2026 (Eastern time, ET) for the two AI assistants that will **continue the work**, Claude and Gemini, when Ryan's credits for the current HQ agents run out. Ryan (the CEO, GitHub `ryanli0819`) asked for three things: split the open work between the continuing assistants, keep that split documented on GitHub, and put every agent's information here so nothing is lost.

**State of this pack:** built from the HQ working files on Kyle's box (Kyle is the HQ executive; the box may not persist) and from `origin/main` at `c81abbf` (round 1 of this pack was merged as PR #69; this is refresh r2, information as of **Dec 2, 2026, about 9:50 AM ET**). **The pack is refreshed every time Ryan decides something or a branch merges** (WORKFLOW.md section 9, Ryan's instruction t207u): if the time above is old, treat the pack as stale and check `git log origin/main` first. Nothing here changes game code. Every fact carries its source; anything not in a real file is written `unknown`. The Claude / Gemini split is a **proposal**: Ryan or Kyle can change it.

## Read in this order
1. [STANDING-RULES.md](STANDING-RULES.md): Ryan's rules. They override everything else in this folder.
2. [WORKFLOW.md](WORKFLOW.md): how to test, how to hand code over without GitHub credentials (`git format-patch`), the performance gate, the refresh rule.
3. [TASKS-OPEN.md](TASKS-OPEN.md): every open request from Ryan with its status and the decisions that only Ryan can make. [DECISIONS-LOG.md](DECISIONS-LOG.md): what Ryan has already decided (newest first), including what overrides the Dec 1 orders.
4. Your task list: [CLAUDE-TASKS.md](CLAUDE-TASKS.md) or [GEMINI-TASKS.md](GEMINI-TASKS.md). Each item has an id, a branch or sha, the next step, a due time (ET) and acceptance criteria.
5. The agent you are taking over: [AGENTS/](AGENTS/) has one file per agent (27 files: Kyle, 5 managers, 21 specialists). Start with the agent whose task you hold.
6. Full scripts: [ORDERS-002.md](ORDERS-002.md) (the Dec 1 order set: step-by-step script, acceptance criteria and prompt wording for 26 agents) and [PVP-PLAN.md](PVP-PLAN.md) (online PvP plan).

## How to continue (short form)
1. `git fetch origin` and check `git ls-remote origin main`. Base all work on the current `main` tip (it was `c81abbf` at the Dec 2 refresh).
2. Run `node --test` first and write down the counts (baseline in WORKFLOW.md section 2).
3. Pick a task id from your list, read the agent file(s) it names, then read the matching section of ORDERS-002.md.
4. Put a PRIORITIES list (at most 5 lines, ordered, each with a due time in ET and a file) at the top of your own notes. Re-sort it when anything changes.
5. Work on a branch named `agent/<slug>-20261201-002<letter>` (or the branch the task names). Commit locally.
6. Hand in **one combined report** per round: branch and tip sha, `git diff --stat`, patch sha256, test counts before and after (same command), performance and allocation numbers, screenshots or clips, a self-review with at least 3 red-team points, confidence.
7. Do not push and do not merge. Give the patch to the executive (Kyle) who tests and pushes after Ryan approves.

## Who is who
- **Ryan**: CEO. His orders override all. Only Kyle messages him.
- **Kyle**: the executive. Routes orders, re-checks every result, and is the only one who pushes (after testing and Ryan's approval).
- **5 managers**: Research & Data (RD), Players & Motion (PM), Gameplay & Physics (GP), World & Front-end (WF), Release & Records (RR).
- **21 specialists** (see the table below). Chain of command: Ryan -> Kyle -> manager -> agent; hand-ins go agent -> manager -> Kyle -> Ryan.

| Dept | Manager | Specialists |
|---|---|---|
| RD | [research-data-manager](AGENTS/research-data-manager.md) | [player-scout](AGENTS/player-scout.md), [anatomy-lab](AGENTS/anatomy-lab.md), [motion-capture-analyst](AGENTS/motion-capture-analyst.md), [stroke-motion-analyst](AGENTS/stroke-motion-analyst.md), [match-film-analyst](AGENTS/match-film-analyst.md), [racket-spectator](AGENTS/racket-spectator.md) |
| PM | [players-motion-manager](AGENTS/players-motion-manager.md) | [body-motion-engineer](AGENTS/body-motion-engineer.md), [racket-coach](AGENTS/racket-coach.md), [player-artist](AGENTS/player-artist.md) |
| GP | [gameplay-physics-manager](AGENTS/gameplay-physics-manager.md) | [ball-physicist](AGENTS/ball-physicist.md), [serve-controller](AGENTS/serve-controller.md), [skills-progression-coach](AGENTS/skills-progression-coach.md), [controls-designer](AGENTS/controls-designer.md), [camera-director](AGENTS/camera-director.md) |
| WF | [world-frontend-manager](AGENTS/world-frontend-manager.md) | [court-venue-designer](AGENTS/court-venue-designer.md), [frontend-menus-builder](AGENTS/frontend-menus-builder.md), [guide-writer](AGENTS/guide-writer.md), [rules-guide](AGENTS/rules-guide.md) |
| RR | [release-records-manager](AGENTS/release-records-manager.md) | [records-release-keeper](AGENTS/records-release-keeper.md), [integration-qa-tester](AGENTS/integration-qa-tester.md), [usage-efficiency-officer](AGENTS/usage-efficiency-officer.md) (proposed; no bot found) |
| Exec | [kyle-executive](AGENTS/kyle-executive.md) | - |

The racket-spectator, match-film-analyst and rules-guide agents exist (they have transcripts and work folders) but are missing from the older registry `agents/agents.json`; their department placement here follows the Dec 1 order set.

## What was already on GitHub (audit at `8c48d4b`; nothing duplicated)
| Where | What it is | Relation to this pack |
|---|---|---|
| `CLAUDE.md` (about 19 KB) | Game rules and conventions for Claude Code: scoring, scoreboard, units, phone width, perf, GitHub Pages. Its "Agent team" paragraph and "Next task for Claude Code" describe the early nightly-agent setup; the "next task" (footwork step 2) is stale. | Still authoritative for the game's rules. This pack does not repeat it; it adds the HQ rules and the open work. |
| `agents/README.md`, `agents/_shared/RULES.md`, `agents/<old name>/` | The **old** nightly team of 18-19 cloud agents (Ball Physicist, Court Designer ...), their branches `agent/<name>`, owned folders, and the shared code contracts (Ball, Court, Pose, Serve motion ...). | The contracts are still useful. The team table is superseded by the HQ structure documented here; the file was not edited. |
| `agents/agents.json`, `agents/supervisors.json`, `agents/dashboard.html`, `agents/command-center/` | Registry and dashboard of the old team and the Claude command-center page. | Superseded by the HQ roster in this folder; not edited. |
| `agents/frontend-menus-builder/LOG.md`, `agents/body-motion-engineer/LOG.md`, `agents/controls-designer/{LOG,PROMPT}.md` | The only HQ-agent logs that reached `main`. | Linked from the matching AGENTS file. |
| `agents/grokbot/` | Instructions for an outside appearance-research agent and per-player task briefs. | Feeds gallery/appearance work (see player-scout). |
| `docs/agents/ROUTINES.md`, `docs/agents/TEAM.md`, `docs/agents/prompts/` | Old routine list and prompts (TEAM.md only says "Moved to agents/README.md"). | Obsolete; left as is. |
| `docs/research/competitor-tennis-games.md` | Competitor research. | Unrelated to HQ. |
| origin branch `records/log` @ `193d6c4` | The HQ records (31 files under `records/`, up to Nov 11, 2026). | The records written since Nov 11 (about 2.6 MB for Nov 18 - Dec 1) exist only on Kyle's box; see WORKFLOW.md section 6. |
| `main` history | Recent changes were made directly on `main` from Ryan's account with Claude as co-author, outside the HQ records: `4d4d686` (Nov 30), `6e37cfa` (Nov 30), `c378fa5` (Dec 1). | The pace work builds on them (see TASKS-OPEN.md, KYL-19). |
| (nothing) | No HQ org chart, protocol, per-agent file, open-task list or Claude/Gemini split existed before this pack. | This folder is new. |

## Files in this folder
`README.md`, `STANDING-RULES.md`, `WORKFLOW.md`, `TASKS-OPEN.md`, `DECISIONS-LOG.md`, `CLAUDE-TASKS.md`, `GEMINI-TASKS.md`, `ORDERS-002.md`, `PVP-PLAN.md`, `AGENTS/*.md`, and `reference/` (the performance harness source and the speed baseline, kept as plain text so no test runner picks them up).

## Redactions
No credentials, tokens, emails, phone numbers, personal data or cloud-agent links are in this folder. Internal bot ids were removed from the copy of the orders. Paths that start with `/workspace` or `/cursor` are on Kyle's box and may not persist.

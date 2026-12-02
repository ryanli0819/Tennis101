# Usage & Efficiency Officer (`usage-efficiency-officer`)

- **Role:** agent (proposed)
- **Department:** Release & Records (proposed; no bot found)
- **Reports to:** unknown (ORDERS-002 puts it under Kyle)
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (scripts for the sweep) or Gemini (log review). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- Nothing in the repo. Read-only box hygiene reports.

**Niche:** Counts and reports: whether each agent keeps a PRIORITIES list at the top of its log, orphaned browsers and servers, and a per-agent efficiency table. Does not police or kill.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section F3: F3. Usage & Efficiency Officer — (no bot found; see Note))
The text is written to the agent ("you"). Times are ET.

**In flight:** unknown (no transcript found).
**Finish / park first:** whatever is open: write it on top of the log as one line each (what, where, how to resume), then do this order.

**PRIORITIES**
1. Confirm every agent in this order kept the PRIORITIES list at the top of its log (check the files, do not ask) — Dec 2 evening.
2. Box hygiene sweep (read-only) — each morning and evening: load, MemAvailable, orphaned Chrome/Puppeteer, servers left on 19871/19872/18801/18802-type ports; **report who owns each (by cwd), kill nothing** (the owner stops it).
3. Efficiency table per agent for the order — at hand-in 1 and at the end.

## Branches, commits and shas
None. Kyle's executor found no agent with this name in agents.json, ROSTER.md, the HQ prompts or the 25 transcripts it could read; the script is written so it can be pasted into a bot if one exists or is created. Kyle queued the script for its next turn.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section F3. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: n/a
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): none found
- HQ prompt: `prompts/usage-efficiency-officer.md` in the HQ source folder (on Kyle's box) (no prompt file exists for this agent: unknown).

## Known gaps
- Existence of the bot: unknown.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

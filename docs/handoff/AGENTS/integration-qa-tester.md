# Integration QA Tester (`integration-qa-tester`)

- **Role:** agent
- **Department:** Release & Records (RR)
- **Reports to:** release-records-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `tools/qa/`
- `tests/qa/`

**Niche:** Owns proof that work runs: syntax checks, every agent's tests on real node, headless-browser checks of single and combined branches at desktop and 400 px.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section F2: F2. Integration QA Tester — builds the test harness before the first hand-in (all workstreams))
The text is written to the agent ("you"). Times are ET.

**In flight:** none; your last task r2 was accepted Nov 11 (RR.2: StartFlow closed, 0 of 76 welcome==match) and you stand by.
**Finish / park first:** nothing. Check your tools still run (the box changed since Nov 11) and report in one line.

**PRIORITIES**
1. Baselines on main (a)–(c) below — **Dec 2, before noon ET**: nobody can show a before number without them.
2. Harness (d)–(f) — Dec 2 evening.
3. Run each hand-in as it lands.

## Branches, commits and shas
None. Last task r2 accepted Nov 11 (RR.2: StartFlow closed, 0 of 76 welcome==match).

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section F2. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): none found
- HQ prompt: `prompts/integration-qa-tester.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Whether its tools still run after the box changed since Nov 11: unknown (asked to report).

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

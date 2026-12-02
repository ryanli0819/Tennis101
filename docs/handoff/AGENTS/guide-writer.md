# Guide Writer (`guide-writer`)

- **Role:** agent
- **Department:** World & Front-end (WF)
- **Reports to:** world-frontend-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/guide/`

**Niche:** Owns the in-game How to play guide and audits it against the live code so it is never out of date.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section E3: E3. Guide Writer — audits the rules/how-to text for the new controls and pace (002.A, 002.E))
The text is written to the agent ("you"). Times are ET.

**In flight:** AUDIT-PASS r6 of the rules screen (record HQ-20261118-004 Event 16): the Rules guide fixed all seven issues; clean with the Builder's scoreboard-only change; tests 69/71, the 2 failures are the known serve-motion ones that also fail without the change; the audit was read from code and tests; **no browser render because your computer was short on memory**; the write-up is `AUDIT-r6.md`; the hand-in goes on to the WF manager.
**Finish / park first:** nothing open. Park "render check in a browser" with a one-line reason (memory) — it is picked up in step 3 when memory allows.

**PRIORITIES**
1. After B1 lands: audit the pace wording (anything that states or implies player speed) — Dec 3.
2. After B3's proposal: audit the controls text for two players — Dec 4.
3. Browser render check of the rules screen at 400/800×400/1280 (the one you could not do) — when memory ≥ 3 GiB.

## Branches, commits and shas
AUDIT-r6 of the rules screen (HQ-20261118-004): the rules guide fixed all seven issues; tests 69/71 (the 2 failures are the known serve-motion ones). Write-up AUDIT-r6.md in work/HQ-20261118-004/guide-writer/. Nothing pushed.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section E3. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261118-004`
- HQ prompt: `prompts/guide-writer.md` in the HQ source folder (on Kyle's box).

## Known gaps
- No browser render of the rules screen (computer was short on memory); to be done when memory allows.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

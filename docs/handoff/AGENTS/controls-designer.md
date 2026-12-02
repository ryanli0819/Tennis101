# Controls Designer (`controls-designer`)

- **Role:** agent
- **Department:** Gameplay & Physics (GP)
- **Reports to:** gameplay-physics-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/controls/`

**Niche:** Owns every input scheme (WASD, arrows, touch, gamepad), their bindings and showing only the chosen scheme's UI.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section B3: B3. Controls Designer — seat controls for two humans (002.E) and stick feel at the new pace (002.A))
The text is written to the agent ("you"). Times are ET.

**In flight:** r3 hand-in queued: a browser re-check scheduled to run after the 12:50 PM ET hold (transcript at 11:32 AM Dec 1); you handled the touch gestures for slide, split step and slice (HQ-20261118-002.GP, no visible buttons, no two-finger tap, not swipe-toward-target) and the shot-route aiming compatibility.
**Finish / park first:** **run the queued browser re-check now (the hold ended at 12:50 PM) and hand in r3.** Park nothing else; this order's work starts after r3 is in.

**PRIORITIES**
1. Hand in r3 (re-check done) — Dec 2 AM.
2. Seat-control proposal (keys, ghosting test, touch policy) — Dec 2 evening.
3. Stick feel check at the slower pace — Dec 3.

## Updates after ORDERS-002.md was written
- Due Dec 2 evening: seat-control proposal for PvP (GP manager B3). PvP stays plan-only until Ryan answers 7a-7d.

## Branches, commits and shas
r3 hand-in (touch gestures for slide, split step, slice; shot-route compatibility) queued behind a browser re-check. Earlier patches: store push/ctl-002/, push/shot-routes/ (already on main via kyle/shot-routes). Branch name for r3: unknown.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section B3. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: agents/controls-designer/LOG.md (also in the GitHub repo)
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-006.GP.1`, `HQ-20261118-002.GP.1`, `HQ-20261129-001.GP.2`, `HQ-20261129-003.GP.1`
- HQ prompt: `prompts/controls-designer.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Transcript read for ORDERS-002 ended Dec 1, 11:32 AM ET. The P2 key set is a GAME-DESIGN proposal that needs Ryan's approval.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

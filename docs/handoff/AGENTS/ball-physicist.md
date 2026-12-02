# Ball Physicist (`ball-physicist`)

- **Role:** agent
- **Department:** Gameplay & Physics (GP)
- **Reports to:** gameplay-physics-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/ball/`
- `tests/ball.test.mjs`

**Niche:** Owns real ball flight and bounce: drag, Magnus lift, spin decay, net collisions and the per-surface bounce table.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section B2: B2. Ball Physicist — measures what the slowdown does to rallies (002.A) and owns shot events for online play (002.E))
The text is written to the agent ("you"). Times are ET.

**In flight:** ball-visibility order HQ-20261129-006.GP.1 — r3 non-timing arms rebased on `ef76300` (after PR #67 merged by Ryan, 1:47 PM ET Dec 1); the 4:30 PM ET timing window for the ball cue (unchanged per the GP manager); `timing4.mjs` runs with Chrome (they ran during the 12:00–12:50 PM ET hold, which the PM manager flagged); you relayed Ryan's viewer request (now HQ-20261201-001, owned by RD and the Motion Capture Analyst).
**Finish / park first:** finish the timing window and the r3 hand-in; **do not start 002.A measurements until your timing window is closed** (one box, quiet). Park nothing else.

**PRIORITIES**
1. Close ball-visibility r3 (timing window, hand-in) — as scheduled.
2. 002.A reach/rally measurement before/after — Dec 2 evening (needs B1's branch).
3. 002.E `SHOT` event design (what the host sends per contact) — Dec 4.

## Updates after ORDERS-002.md was written
- Due Dec 2 evening: reach before/after on the Skills Coach's branch (GP manager B2). No hand-in found as of Dec 2, about 9:50 AM: unknown.

## Branches, commits and shas
Ball-visibility order HQ-20261129-006.GP.1: r3 non-timing arms rebased on ef76300 (after PR #67 merged by Ryan Dec 1, 1:47 PM ET). Branch name: unknown.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section B2. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-007.GP.1`, `HQ-20261111-009.GP.1`, `HQ-20261118-003.GP.1`, `HQ-20261129-003.GP.2`, `HQ-20261129-003.GP.3`, `HQ-20261129-003.GP.4`, `HQ-20261129-006.GP.1`
- HQ prompt: `prompts/ball-physicist.md` in the HQ source folder (on Kyle's box).

## Known gaps
- The code comment claims 97.6 % of contacts are reachable; unverified (assigned to this agent for 002.A). Timing window for the behind-player ball cue (4:30 PM ET Dec 1) outcome: unknown.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

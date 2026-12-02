# Gameplay & Physics Manager (`gameplay-physics-manager`)

- **Role:** manager
- **Department:** Gameplay & Physics (GP)
- **Reports to:** kyle-executive
- **Leads:** `ball-physicist`, `serve-controller`, `skills-progression-coach`, `controls-designer`, `camera-director`
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (gameplay code, tests, perf gate). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `agents/_departments/gp/BRIEF.md` (department brief)

**Niche:** Runs the department that decides how the game plays: ball, serve, skills, controls and cameras. Rejects anything that breaks physics honesty, the scoring rules or playability.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section A1: A1. Gameplay & Physics Manager — leads 002.A (slowdown) and 002.E (PvP))
The text is written to the agent ("you"). Times are ET.

**In flight (HQ records + last turn):** HQ-20261201-001 viewer clarity (Ball/Mocap/RD own it; Kyle tests live); Ball Physicist's r3 non-timing arms rebased on `ef76300` (PR #67 merged by Ryan Dec 1, 1:47 PM ET, per the ball-visibility record) with the 4:30 PM ET timing window for the ball cue; Controls Designer r3 hand-in waiting on a browser re-check; Camera Director r4 local tip rebased on `b1997f3`, full suite pending; Serve Controller r2 audit handed in; Skills Coach readiness note handed in (idle on profile/XP); Rules guide Controls-line recheck (coin-toss wording) came to you at 10:45–10:54 PM Nov 29.
**Finish / park first:** (1) Close the open reviews above in one pass: pass or return each with one line; do not start new reviews for them tonight. (2) Anything unfinished that touches `bodyStats`, `moveBody`, `planShot` reach or camera follow is **parked behind 002.A** (one line in log each). (3) Ball timing work continues; it is not blocked by this order.

**PRIORITIES (top of your log)**
1. 002.A: Skills Coach lands `MOVE_PACE` + ratio test; Ball Physicist measures reach before/after — due Dec 2 evening ET.
2. 002.A: Ryan's three-build comparison (k = 0.90 / 0.85 / 0.80) ready for Kyle — Dec 3 noon ET.
3. 002.E: Controls Designer's seat-control proposal + Serve Controller's per-seat aim audit — Dec 3.
4. 002.E Phase 0 plan with a go/no-go on Ryan's answers — Dec 4.
5. Existing reviews closed (above).

## Updates after ORDERS-002.md was written
- Record work folder: work/HQ-20261201-002.GP/gp-manager (order 002 acknowledgement and assignments). Contents not summarised here: unknown.
- Dec 2, about 4:50 AM ET: sent the five assignments B1 Skills, B2 Ball, B3 Controls, B4 Serve, B5 Camera (files in work/HQ-20261201-002.GP/gp-manager/dm/). Standing due dates: Skills MOVE_PACE + ratio test Dec 2 6 PM; Ball reach before/after Dec 2 evening; Controls seat proposal and Serve per-seat audit Dec 2 evening; three builds k 0.90/0.85/0.80 by 8 AM Dec 3 for Kyle at noon; Camera per-seat view Dec 4; PvP Phase 0 plan Dec 4 (plan only until Ryan answers 7a-7d). No Skills Coach hand-in was found in the files as of Dec 2, about 9:50 AM: unknown.
- Dec 2, 12:50 AM ET relay (record 002): Camera Director's gallery numbers sent to WF; GP manager reproduced the spring constants (zeta 1, omega 14.583 rad/s, 2 % left at 0.40 s). The body-motion run-cycle foot-skate fix (6c09ca9, parked) waits for MOVE_PACE.

## Branches, commits and shas
No branch of its own; reviews the five GP agents. Open reviews at the time of ORDERS-002: Ball r3 non-timing arms (rebased on ef76300), Controls r3 hand-in, Camera r4 (rebased on b1997f3, full suite pending), Serve Controller r2 audit, Skills Coach readiness note.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section A1. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): none found
- HQ prompt: `prompts/gameplay-physics-manager.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Which of those reviews have closed since ORDERS-002 was written: unknown.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

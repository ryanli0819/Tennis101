# Camera Director (`camera-director`)

- **Role:** agent
- **Department:** Gameplay & Physics (GP)
- **Reports to:** gameplay-physics-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/camera/`

**Niche:** Owns every camera: broadcast, close serve cam, first person at the pro's real eye height, net cam, opponent serve inset; also the walk-on camera.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section B5: B5. Camera Director — follow camera at the new pace (002.A), gallery camera (002.B), per-seat view (002.E))
The text is written to the agent ("you"). Times are ET.

**In flight:** r4 camera work passed the manager; local pre-push chores done: rebased onto `b1997f3`, evidence README fixed, outcome line added; only 5 files differ from main; the **full suite on the rebased branch has not run** (waits for box load < 6; a 30-minute routine retries); push waits for Kyle's check and Ryan's approval.
**Finish / park first:** run the full suite when load allows and hand in; keep the routine only until it runs once, then delete it. Park nothing else.

**PRIORITIES**
1. Full suite on the rebased branch → final r4 hand-in.
2. Camera follow at k = 0.85 (before/after) — Dec 3.
3. Gallery carousel camera parameters (turn timing, snap easing, depth scale) — Dec 3.
4. Per-seat view spec (guest sees itself near; 180° court rotation at the network edge) — Dec 4.

## Updates after ORDERS-002.md was written
- Dec 2 (Events 40, 43, 74): gallery camera numbers delivered (critically damped spring snap with velocity carry-over, turn starts at 60 % of the snap, TURN_S 0.9 s, FLOOR_RISE 0.10, no camera height or look-at). Re-select ruling: B (hold about 0.23 s then continue) is now SUPERSEDED by Ryan's RESELECT="stay". Walk-on reduced-motion TUNNEL/PHOTO cuts kept as they are. The follow camera at the slower pace waits for the Skills Coach's MOVE_PACE branch (Dec 2, 6 PM); per-seat view Dec 4.

## Branches, commits and shas
r4 local tip rebased on b1997f3; only 5 files differ from main; the full suite on the rebased branch had not run (waits for box load < 6; a 30-minute retry routine existed). Branch name: unknown. Push waits for Kyle's check and Ryan's approval.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section B5. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-011.GP.2`, `HQ-20261118-003.GP.2`, `HQ-20261129-001.GP.1`, `HQ-20261201-002.GP`
- HQ prompt: `prompts/camera-director.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Camera follow at the slower pace and the gallery camera parameters (turn timing, snap easing, depth scale) are not yet measured.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

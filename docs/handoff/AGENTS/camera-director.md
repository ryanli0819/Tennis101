# Camera Director (`camera-director`)

- **Role:** agent
- **Department:** Gameplay & Physics (GP)
- **Reports to:** gameplay-physics-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 1, 2026, about 11:59 PM ET (HQ files and the Dec 1 messages relayed to Kyle). Anything newer is not in this pack.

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

## Branches, commits and shas
r4 local tip rebased on b1997f3; only 5 files differ from main; the full suite on the rebased branch had not run (waits for box load < 6; a 30-minute retry routine existed). Branch name: unknown. Push waits for Kyle's check and Ryan's approval.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section B5. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-011.GP.2`, `HQ-20261118-003.GP.2`, `HQ-20261129-001.GP.1`
- HQ prompt: `prompts/camera-director.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Camera follow at the slower pace and the gallery camera parameters (turn timing, snap easing, depth scale) are not yet measured.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

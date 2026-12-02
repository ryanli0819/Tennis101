# Skills & Progression Coach (`skills-progression-coach`)

- **Role:** agent
- **Department:** Gameplay & Physics (GP)
- **Reports to:** gameplay-physics-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/skills/`
- `src/profile/`
- `tests/skills.test.mjs`

**Niche:** Owns the 8 skill points, their constant per-point steps, each pro's starting values, XP and the saved profile. Owns the MOVE_PACE slowdown change (002.A).

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section B1: B1. Skills & Progression Coach — OWNS the slowdown change (002.A))
The text is written to the agent ("you"). Times are ET.

**In flight:** nothing active. Last: readiness note for HQ-20261111-006.GP.1 handed to the GP manager (Skills contract matches `agents/README.md` line 53; the intended Profile contract line is not in that file and you did not add it); idle on profile/XP work.
**Finish / park first:** nothing to finish. Park profile/XP work with one log line (it is not touched by this order).

**PRIORITIES**
1. `MOVE_PACE` change + ratio test + before/after table — Dec 2, 6:00 PM ET.
2. Speed/agility ratings for all 22 pros (proposal with evidence, GAME-DESIGN) — Dec 3, noon ET.
3. Three comparison builds k = 0.90 / 0.85 / 0.80 for Ryan — Dec 3.

## Updates after ORDERS-002.md was written
- MOVE_PACE (002.A) and the ratio test are due Dec 2, 6 PM ET; the three builds k 0.90 / 0.85 / 0.80 are due to the GP manager by 8 AM Dec 3 (GP LOG). The pace k and the ratings table are open for Ryan. No hand-in found as of Dec 2, about 9:50 AM: unknown.

## Branches, commits and shas
None active. 002.A branch to be named agent/skills-progression-coach-20261201-002a from main 8c48d4b. Facts it builds on (MEASURED by Kyle's executor): bodyStats at index.html:256-267, applySkills at src/skills/skills.js:46-62, only Sinner and Alcaraz have PLAYER_SKILLS.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section B1. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): none found
- HQ prompt: `prompts/skills-progression-coach.md` in the HQ source folder (on Kyle's box).

## Known gaps
- The 20 other pros are all 10/10 so their agility differs only through height and weight; ratings need Ryan's approval (Decision 3). Slowdown 0.90/0.85/0.80 speeds were computed, not re-run.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

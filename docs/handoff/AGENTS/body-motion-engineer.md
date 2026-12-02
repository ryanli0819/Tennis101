# Body Motion Engineer (`body-motion-engineer`)

- **Role:** agent
- **Department:** Players & Motion (PM)
- **Reports to:** players-motion-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (skeleton and pose code, tests). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/body/`
- `src/animation/`
- `tests/animation.test.mjs`

**Niche:** Owns the one skeleton every pro moves with: joints, IK, gait cycles, direction changes, stroke bodies and blends, always following the physics.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section C2: C2. Body Motion Engineer — turn-around + pose library (002.B, 002.C) and foot-skate at the new pace (002.A))
The text is written to the agent ("you"). Times are ET.

**In flight:** whole-body swing HQ-20261129-007 (milestones 3 and 4 accepted by the PM manager Dec 1 10:55 AM: head `9dbf8bd`, snapping fix, Phase 1 read; the manager's rule: perf only at load ≤ 8 and MemAvailable ≥ 3 GiB); serve rebuild HQ-20261118-001 feet-integration **plan** (paper draft; the serve fix waits for RD's serve set and the blind check; heel-float: lift locally per-frame at ankle/toe or foot IK, ~0.058 m for Shelton's 2nd serve); speed tests and clip renders resume after the 12:50 PM hold.
**Finish / park first:** (1) Park feet integration and the whole-body swing prototype **at a clean point**: write the resume command and the last good commit sha in your log (the work waits on RD's data anyway). (2) Finish any render already running; start none.

**PRIORITIES**
1. Joint-limit audit for the gallery pose (shrug, arms crossed) — Dec 2.
2. `GalleryPose` (2.3) with default pose + turn on Sinner, Alcaraz, Shelton — Dec 3.
3. Foot-skate check at k = 0.85 — Dec 3.
4. Pose library for all 22 (needs bone tables) — Dec 5.

## Updates after ORDERS-002.md was written
- Dec 2, 12:00 AM ET: ACK to the PM manager (record 007 whole-body swing Event 32); Dec 2, 12:05 AM ET: NOTE on the viewer record (HQ-20261201-001 Event 36). Contents not summarised here: unknown.
- Branch agent/body-motion-engineer-20261201-002c: registry for all 22 pros at HEAD 189cd2c (9 commits on c81abbf; tests 122 tests, 121 pass, 0 fail, 1 todo; overrides sha 7c57f81e, generated file sha 0f7c4608, format-patch sha 2e1d6532, as logged). Earlier tips on c81abbf: c652ffa (step 2/3, src/body/gallery-pose.js) and 7da1c9d (items A, B, C and foot-skate tests; run-cycle fix 6c09ca9 parked: it must read MOVE_PACE directly, no typeof or default).
- NEW PRIORITY 1 (PM Event 81, Dec 2, 9:36 AM, due Dec 3 noon): apply the 0.87 H anchor to every bone table in one overrides step, regenerate gallery-skeletons.js, recompute k for all 22 (table old k, new k, % change), check every dependent (fitWorld, foot contact, racket reach and contact height, serve and stroke poses, walk-on figure-to-camera gap at most 0.10 m, Fils shoulder), update tests, match-path pixel and perf check if main's SKELETONS changes. Make "anchor 0.87" its own last commit.
- Fils: after the neck swap the crossed-wrist pose exceeds the 30 degree shoulder limit in 7 of 601 frames (30.04-30.66 deg; 23.3 deg without the swap). PM ruled "No pose data yet" for Fils (test todo). Only one pose id exists (arms_crossed_shrug; others throw UNKNOWN_POSE). Open: the internal-rotation limit -70 deg (crossed forearms reach -61.6 deg); step 5 pose library; step 4 foot-skate at k=0.85 due Dec 3.

## Branches, commits and shas
Whole-body swing (HQ-20261129-007): head 9dbf8bd (milestones 3 and 4 accepted by PM Dec 1, 10:55 AM ET). Serve rebuild feet-integration plan is paper only (heel-float about 0.058 m for Shelton's 2nd serve). Walk-on motion file walkon-motion.js (PM's file) is in kyle/walkon-int. 002 branch to be named agent/body-motion-engineer-20261201-002<letter>.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section C2. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: agents/body-motion-engineer/LOG.md (this log is also in the GitHub repo)
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-005.PM.1`, `HQ-20261111-011.PM.1`, `HQ-20261117-002.PM.1`, `HQ-20261118-001.PM.1`, `HQ-20261129-001.PM.1`, `HQ-20261129-001.PM.2`, `HQ-20261129-002.PM.2`, `HQ-20261129-007.PM.1`, `HQ-20261201-001.PM`, `HQ-20261201-002.PM.C`, `HQ-20261201-002.PM.E`
- HQ prompt: `prompts/body-motion-engineer.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Shrug / arms-crossed joint limits are not yet audited (Lab answers due Dec 2 noon). No arms-crossed pose exists today. Foot-skate at the slower pace is unmeasured.
- Transcript read for ORDERS-002 ended Dec 1, 12:02 PM ET.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

# Players & Motion Manager (`players-motion-manager`)

- **Role:** manager
- **Department:** Players & Motion (PM)
- **Reports to:** kyle-executive
- **Leads:** `body-motion-engineer`, `racket-coach`, `player-artist`
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (code review of src/body, src/racket, src/players; pose and portrait integration). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `agents/_departments/pm/BRIEF.md` (department brief)

**Niche:** Runs the department that makes every pro move and look like himself on one shared skeleton, and rejects anything that breaks anatomy or the shared pose.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section A2: A2. Players & Motion Manager — leads 002.B (portrait/turn/poses), 002.C, 002.D)
The text is written to the agent ("you"). Times are ET.

**In flight:** HQ-20261129-007 whole-body swing (Event 30: 12:01 PM hold check; Racket Coach inventory fixes accepted; Body Motion Engineer feet-integration plan is paper only and waits for RD's serve set and the blind check); HQ-20261129-002 player anatomy (Player Artist hand-in and your return, Event 25–26); Player Artist walk-on looks (001.PM.1); the Player Artist's re-pin of the walk-on paint data sha (`0390b988` → landed `f0d65dc6`) was asked by WF/Menus Builder and not yet answered.
**Finish / park first:** (1) Tell the Player Artist to **re-pin the walk-on paint test first** (15-minute job, unblocks 29 skipped tests). (2) Body Motion Engineer: whole-body swing remains on its hold; the gallery pose work is **additional**; park feet integration with its resume command. (3) Racket Coach stays on the stroke-path build; its gallery request is 1 small item.

**PRIORITIES**
1. Player Artist: re-pin walk-on paint sha (Dec 2 AM).
2. Skeleton readiness for the gallery: bone tables for all 22 (Anatomy Lab via RD) and `joints.json` shrug range check (Body Motion Engineer) — Dec 2.
3. Head/portrait painter extraction with pixel-diff proof (Player Artist) — Dec 3.
4. `GalleryPose` + turn-around prototype on Sinner, Alcaraz, Shelton (a lefty) — Dec 3–4.
5. Pose library for all 22 and per-court outfit import — Dec 5–6.

## Updates after ORDERS-002.md was written
- Dec 1, 11:52 PM ET (record 002 Events 6-7): sent the Body Motion Engineer and the Racket Coach their notes (pose ids, joint names; answers on the RD dates: bone tables Dec 4, first five gallery.json Dec 3 6 PM, the others Dec 4-5, clay film Dec 5, Lab shrug/arms-crossed ranges Dec 2 noon, all ESTIMATED). Artist ACK received.
- WF asked this manager (via the Player Artist) to re-pin the walk-on paint test to the landed walkon.json (f0d65dc6); PM assigned re-pin and proposed a 0.10 m maximum figure/camera gap with easing in the walk-on motion file (WF Dec 1 message to Kyle).
- Dec 2, 9:36 AM ET (Events 80-82): ACK of the 0.87 anchor ship-first. One patch on c81abbf: the registry stack (9 commits, tip 189cd2c) plus ONE final commit "anchor 0.87" that can be dropped; due Dec 3 noon. PM recomputes k for all 22 after the weak-key swaps; Fils stays "No pose data yet". Racket Coach re-checks the grip table at the new scale, due Dec 3 9 AM. The same pro may be picked by both players (no registry change). Source: record 002 Events 80-83.
- Fils ruling (Events 55, 59): option 3 "No pose data yet", a test marked todo, no rescale of targets, no deletion of the neck override. The Engineer's options: (1) delete the neck override line, (2) scale crossed-wrist targets by arm length, (3) show "No pose data yet"; the Engineer leans to a second neutral pose. The lettered options (a)-(d) that Ryan was shown are in Kyle's report to Ryan and are not in the HQ files: unknown here.
- Reviews passed on Dec 2: Engineer's items A, B, C plus foot-skate (run-cycle fix RETURN 1: no typeof/default; wait for MOVE_PACE); registry for 22 pros HEAD 189cd2c; Artist P2+P3 (ace544c) and its delta (d0b605c). Federer / Fritz hair and headband: PM asked the RD manager (Event 83) whether the Scout is on it; sourced data, no Ryan decision (Kyle).

## Branches, commits and shas
No branch of its own. Reviews hand-ins of the Body Motion Engineer (whole-body swing head 9dbf8bd; walk-on motion), the Racket Coach (agent/racket-coach-20261129-007 fe9a406) and the Player Artist.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section A2. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-005`, `HQ-20261111-005.PM.1`, `HQ-20261111-005.PM.2`, `HQ-20261111-005.PM.3`, `HQ-20261111-007.PM.1`, `HQ-20261111-011.PM.1`, `HQ-20261116-001.PM.1`, `HQ-20261117-002.PM.1`, `HQ-20261118-001.PM.1`, `HQ-20261129-001.PM.1`, `HQ-20261129-001.PM.2`, `HQ-20261129-002.PM.1`, `HQ-20261129-007.PM`, `HQ-20261201-002.PM`
- HQ prompt: `prompts/players-motion-manager.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Whether the walk-on re-pin has been done: unknown (asked Dec 1, not confirmed in the files read).

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

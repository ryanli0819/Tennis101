# Front-end Menus Builder (`frontend-menus-builder`)

- **Role:** agent
- **Department:** World & Front-end (WF)
- **Reports to:** world-frontend-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 1, 2026, about 11:59 PM ET (HQ files and the Dec 1 messages relayed to Kyle). Anything newer is not in this pack.

## What it owns
- `src/start/`
- `src/lockerroom/` (to be deleted by the gallery order)

**Niche:** Owns everything around a match: title page, match setup, court choice, the player-pick scene and the pause/home flow; builds the gallery (002.B).

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section E1: E1. Front-end Menus Builder — BUILDS the gallery scene and rewrites the start flow (002.B); seats UI (002.E))
The text is written to the agent ("you"). Times are ET.

**In flight (record Events 202–206):** walk-on integration on `/workspace/Tennis101-fmb-walkspeed`, branch `agent/frontend-menus-builder-20261129-001-walkspeed`, base `62ed4ed`, **tip `33b043a`** (local, not pushed; 13 files): Court's r4.1 changes applied as is (`b47538a`, `c93d707`), walkSpeed = mean (`walkS = max(HOLD.minWalk, pathLen/speed)`, 5.005 s for the filmed 6.78 m segment), keyed benches, rotDeg narrowing; tests walkon 52/52, venue 18/18, shipped 8/8, walkon-paint fails only on the data-sha pin (Player Artist re-pins; 29 skips); your hand-in is with the WF manager, waiting on two answers (who writes `benchSide`; re-pin).
**Finish / park first:** nothing more on the walk-on until the WF manager's answers come back; **park** it with a one-line log (branch, tip, the one command to resume). The gallery is your next job and does not touch walk-on files.

**PRIORITIES**
1. Gallery prototype: carousel with placeholder figures (flat coloured bodies from `looks`), keyboard/drag/wheel, snap, perf numbers — **Dec 3, noon ET**.
2. Interface sign-off with the Artist (`HeadPaint`, `Portrait`, `GalleryData`), the Body Motion Engineer (`GalleryPose`), the Camera Director (parameters).
3. Flow rewrite: delete step 3 + `lockerroom.js`, mount the gallery in step 4, seat-aware output — **Dec 4**.
4. Real figures wired in as the Artist and the Body Motion Engineer deliver — Dec 5–6.
5. Walk-on resume when answered.

## Updates after ORDERS-002.md was written
- Dec 1, 11:58 PM ET ACK (record 002 Event 2): priorities: (1) gallery prototype Dec 3 noon in src/lockerroom/gallery.js; (2) interface sign-off Dec 3; (3) flow rewrite Dec 4 (src/start/flow.js, index.html); (4) real figures Dec 5-6; (5) walk-on a296eec RETURN first, then park. Duplicate-pick rule and tint stay single constants for Ryan to decide.

## Branches, commits and shas
Walk-on: agent/frontend-menus-builder-20261129-001-walkspeed, tip 33b043a on 62ed4ed (13 files; mbox sha 27ae7b89, tree b4fb5b4c), PASSED WF review. Own-half bench tip a296eec (tree 4214d3d4, mbox sha 900909bd) is being reworked (RETURN round 1 of 3). Gallery: agent/frontend-menus-builder-20261201-002b to be created from main 8c48d4b (checked with git ls-remote on Dec 1); not started at 11:58 PM ET Dec 1.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section E1. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: agents/frontend-menus-builder/LOG.md (also in the GitHub repo)
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-007.WF.1`, `HQ-20261118-001.WF`, `HQ-20261118-002.WF`, `HQ-20261118-004.WF`, `HQ-20261129-001.WF`
- HQ prompt: `prompts/frontend-menus-builder.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Gallery perf is argued from the code (separate scene, ESTIMATED), not benchmarked.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

# Motion Capture Analyst (`motion-capture-analyst`)

- **Role:** agent
- **Department:** Research & Data (RD)
- **Reports to:** research-data-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Gemini for film checks and turn reference; Claude for viewer code. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/serve/motion/`
- `datasets/serves/`
- `datasets/video/` (layout + README; media local only)
- `tools/intake/`

**Niche:** Turns serve footage into clean, body-height-normalized joint motion: every pro's first and second serve and serve routine. Groundstrokes belong to the Stroke Motion Analyst.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section D3: D3. Motion Capture Analyst — viewer fixes land; then portrait-turn film check (002.B))
The text is written to the agent ("you"). Times are ET.

**In flight:** viewer clarity HQ-20261201-001: **round 5 handed in to RD** (commit `9e43627`, local, nothing pushed; whole-figure grey hold back, legend entry, phone-width fixes kept, rebased on latest main). Honest caveat in your hand-in: Shelton's 2nd serve still freezes on a twisted pose for 0.14 s (a better source frame is 11 frames back; rule left alone). Kyle retests after 5:45 PM ET (Dec 1).
**Finish / park first:** wait for Kyle's test result on r5; answer any return in the same turn. Park viewer polish after r5 is accepted (one log line).

**PRIORITIES**
1. Respond to Kyle's r5 test (return or accept).
2. Turn-around reference check for the gallery: does MediaPipe/YOLO 3D give a trustworthy yaw about the vertical axis for a standing person turning? (ESTIMATED value of the check: decides whether any film can validate the turn animation) — Dec 3.

## Updates after ORDERS-002.md was written
- Dec 2: RD.2 handed in (retired the 25 Nakashima records from nakashima_dpHVCmdQzL4 and the Kyrgios key rKhZQVPkM5w; both clips were mislabelled). RD.3 turn-around check handed in and reviewed PASS: verdict CANNOT MEASURE (only 1 clean turn, at most 4 under the loosest reading; at least 5 needed; yaw jitter p95 about 11-15 deg), so the turn duration stays GAME-DESIGN 0.8-1.0 s. Source: work/HQ-20261201-002.RD.3/motion-capture-analyst/RESULT.md. Viewer-clarity r5 was merged (PR #68).

## Branches, commits and shas
Viewer clarity rounds (HQ-20261201-001, Ryan: make the visualisation clearer, Shelton frames glitching): r5 commit 9e43627 on c378fa5 (6 commits; viewer.html modified; new tools dump_runtime.js, scan_serves.py, serve-qa.js; tests viewer-smoke 26/26, pytest 9). Kyle tested PASS (Dec 1, about 7:55 PM ET) and the patches went to main as PR #68 (main 8c48d4b). Patches: store push/viewer-r5/ with SHA256.txt.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section D3. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: agents/motion-capture-analyst/LOG.md
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-003.RD.2`, `HQ-20261111-003.RD.3`, `HQ-20261111-003.RD.5`, `HQ-20261111-010.RD.1`, `HQ-20261118-001.RD.2`, `HQ-20261129-007.RD.2`, `HQ-20261129-007.RD.5`, `HQ-20261201-001.RD.1`, `HQ-20261201-001.RD.2`, `HQ-20261201-001.RD.3`, `HQ-20261201-001.RD.4`, `HQ-20261201-002.RD.2`, `HQ-20261201-002.RD.3`
- HQ prompt: `prompts/motion-capture-analyst.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Honest caveat from r5: Shelton's 2nd serve still freezes on a twisted pose for 0.14 s (a better source frame is 11 frames back; the hold rule was left alone).
- MediaPipe/YOLO yaw about the vertical axis from one camera is poor; the Dec 3 turn-reference check may end "cannot measure", in which case turn duration stays GAME-DESIGN (0.8-1.0 s).
- Earlier honest FAIL (Nov 18): no clip under 440 degrees/s pelvis yaw from film.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

# Stroke Motion Analyst (SMA) (`stroke-motion-analyst`)

- **Role:** agent
- **Department:** Research & Data (RD)
- **Reports to:** research-data-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Gemini (film reading, data takes); Claude to run tests and integrate commits. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `datasets/strokes/`
- `agents/stroke-motion-analyst/PROMPT.md`
- `agents/stroke-motion-analyst/LOG.md`

**Niche:** Turns footage into clean joint motion for every pro's forehand, backhand and slice with the full body chain, five takes each.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section D4: D4. Stroke Motion Analyst — finish the r4 commit; no new work on this order beyond one data check)
The text is written to the agent ("you"). Times are ET.

**In flight:** the RD manager accepted your r4 answers (6 of 8 reopened takes agree with the Lab; `shelton_fh_1` keeps its own contact frame, identity unresolved; `sinner_bh_6` unreadable) and asked for **a local commit on top of `57a4429`, no push**: restore 3 takes, move `fils_sl_1` 118 → 115, reject `kyrgios_sl_3` from slice and `sinner_bh_6`, plus two wording fixes; a background job was preparing it. One proposal pending for Kyle: `fils_bh_4` contact 1612 looks early (1621). Volley batch 1 rows (Tien, Shelton, Nadal) due ≈ noon Dec 2 for your **8 PM Dec 2** milestone.
**Finish / park first:** commit + test results for the RD manager (the commit job), then the 8 PM milestone. Nothing here is replaced.

**PRIORITIES**
1. Local commit on `57a4429` with tests — Dec 2 AM.
2. 8 PM Dec 2 milestone (volley rows in) — as dated.
3. Idle-stance check for the gallery (below) — Dec 3, after the milestone.

## Branches, commits and shas
Local commit e57b2b8 on 57a4429 (nothing pushed; worktree /workspace/stroke-pr50-update/repo on Kyle's box, may not persist): restored de-minaur_fh_2 (607), fritz_fh_4 (2490), jodar_fh_1 (1232); fils_sl_1 contact 118 -> 115; kyrgios_sl_3 and sinner_bh_6 removed. Counts: takes 94 -> 95, rejected 29 -> 28. SMA reports node --check 22/22 and verify 277 PASS / 0 FAIL. Fixups pending: jodar +-3 label, and fils_bh_4 1612 -> 1621 (ruled yes). Open PR #50 (agent/stroke-motion-analyst, data only) stays unpushed/unmerged.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section D4. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: agents/stroke-motion-analyst/LOG.md
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-008.RD.1`, `HQ-20261118-001`, `HQ-20261129-003.RD.1`, `HQ-20261129-007.RD.1`
- HQ prompt: `prompts/stroke-motion-analyst.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Shelton identity: shelton_fh_1 stays rejected (clip HI0bvG0pw4w shows the same kit as de-minaur_fh_2); the Scout decides the name; fh_2/3/4 flagged only.
- sinner_bh_6 unreadable. Volley rows depend on the Match Film Analyst adding them to clip-list-007.csv.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

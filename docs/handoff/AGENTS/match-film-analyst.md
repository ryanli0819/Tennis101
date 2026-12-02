# Match Film Analyst (MFA) (`match-film-analyst`)

- **Role:** agent
- **Department:** Research & Data (RD)
- **Reports to:** research-data-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Gemini (film watching, still logging). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- work/ outputs only (no repo paths recorded): watching plan, per-shot log, route tables, clip-list-007.csv, volley and lefty packages (not in agents.json; created Nov 29, 2026, 9:27 PM ET on Ryan's order t135u, HQ-20261129-005)

**Niche:** Watches real pro matches on YouTube and records how each roster player moves and which shot routes he hits, as a per-shot log and per-player route tables. No joint numbers.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section D5: D5. Match Film Analyst — volley batch 1 stays; idle-pose stills for the pose library (002.C))
The text is written to the agent ("you"). Times are ET.

**In flight (record Events 96–100, Dec 1, 11:30–11:32 PM ET):** (a) RD.4 second blind reader — hand-pick 20 joints on the same 20 raw frames, **due Dec 3, 12:00 PM ET**, hand-in 2 comes first if they collide; blind attestation required, picks frozen `chmod 444`; (b) volley batch 1 = Tien, Shelton, Nadal (target 5 real volleys each, then the other 19; rows to the SMA by ≈ noon Dec 2); (c) slice cells for Tien/Shelton/Nadal may end as "not enough film" with a search-evidence file the RD manager can re-open (they will spot-check three windows); (d) lefties package + hand-in 2 at **Dec 2, 6:00 PM ET**; clip-list-007.csv has 25 lefty rows (Nadal 10, Tien 12, Shelton 3).
**Finish / park first:** nothing is replaced; all dates stand. The new item is **light** and rides on films you already have open.

**PRIORITIES**
1. Volley batch 1 rows → SMA (noon Dec 2).
2. Lefties package + hand-in 2 (Dec 2, 6:00 PM).
3. Idle-pose stills (new, below) — alongside, from the same films, for Tien, Shelton, Nadal first.
4. Second blind reader (Dec 3, noon).

## Branches, commits and shas
No git branch. Files: work/HQ-20261129-007.RD.3/match-film-analyst/{clip-list-007.csv, volley-search-log.md, lefty-cell-status.md, slice-search-evidence.csv, idle-pose-stills.csv}.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section D5. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: agents/match-film-analyst/LOG.md (and PROMPT.md)
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261129-005.RD.1`, `HQ-20261129-007.RD.3`, `HQ-20261129-007.RD.4`
- HQ prompt: `prompts/match-film-analyst.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Slice cells for Tien, Shelton, Nadal may end "not enough film" (search evidence file required). Highlights over-sample winners: say whether footage is full match.
- clip-list-007.csv has 25 lefty rows (Nadal 10, Tien 12, Shelton 3).

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

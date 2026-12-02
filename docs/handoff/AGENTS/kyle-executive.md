# Kyle (`kyle-executive`)

- **Role:** executive
- **Department:** Executive
- **Reports to:** Ryan (CEO, GitHub account ryanli0819)
- **Leads:** `research-data-manager`, `players-motion-manager`, `gameplay-physics-manager`, `world-frontend-manager`, `release-records-manager`
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (executive duties: integration, pushing, testing) with Gemini supporting on long-context review. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `CLAUDE.md`
- `README.md`
- `agents/README.md` (structure)
- `agents/_shared/RULES.md`
- `presentation/` (changes to these need Ryan's OK)

**Niche:** The only executive under the CEO: routes every order, does the final independent check, and is the only one who messages Ryan.

## In flight
Not a worker agent; Kyle routes orders and pushes. Open orders and what Kyle is holding are in ../TASKS-OPEN.md. Kyle wrote ORDERS-002.md (26 customised sections: 5 managers and 21 specialists; Kyle reported sending scripts to the 22 agents that exist as bots) and the PvP plan (PVP-PLAN.md), sent the five manager scripts, and queued the Usage & Efficiency Officer script (no bot found for that role).

## Updates after ORDERS-002.md was written
- Dec 2, about 9:34 AM ET (Ryan, message t206u, relayed as WF-ev26 / Event 84): body-proportion anchor 0.87 H chosen (ESTIMATED, range 0.86-0.87), applied to all 22 bone tables in one overrides step and pushed FIRST; DUPLICATE_PICK="allow"; accent = white text with colour on fills; RESELECT="stay"; new task KYL-21 (remove all transient in-match text). Full list with sources: ../DECISIONS-LOG.md.
- Gallery tip 957d39d: Kyle's own retest PASS (0 mismatches, 117/114/3 tests, p95 -0.30 ms, formula values kept for pros without ratings). It stays UNMERGED until the pose modules land (Dec 3). Source: WF-ev26.
- Kyle ruled on Dec 2: (a) first-serve choice goes back to the pick screen (WF-ev12; builder implemented a row on the pick screen); (b) real GalleryPose figures for every pro with a bone table and a visible "No pose data yet" card for any pro without one, no stand-in (WF-ev8, 5:55 AM); (c) the gallery panel TOP/ACCEL must go through applySkills like the game does (Sinner panel 6.7/22.0 vs in-game 7.33/24.8 was the defect in ad30ef9).
- Pack history: round 1 (this folder) was merged as PR #69 (main c81abbf); this refresh (round 2) is the first update after it. Ryan (t207u) asked that the hand-off pack be kept constantly up to date: WORKFLOW.md section 9.
- Waiting on Ryan: Fils pose options, Nadal tails / Zverev headband / Kyrgios cap, MOVE_PACE k, ratings table, pose per pro, PvP 7a-d, flow decision Dec 4 (TASKS-OPEN.md). Waiting on Kyle himself: the Mensik top20.json patch (RD manager takes it to him), PM item A (registry versus wiring into skeleton.js).

## Branches, commits and shas
Local integration branch `kyle/walkon-int` @ 62ed4ed (9 patches on 8c48d4b, tree 4818f7ee505300fb828d543f4ca50d0cd7d3f713; patches in the store push/walkon-int/ with SHA256.txt). Test-clamp patch in push/test-clamp-fix/. Remote branches by Kyle: kyle/hand-harness-fix, kyle/shot-routes, kyle/viewer-r5 (all merged into main before 8c48d4b). This handoff: `kyle/handoff-docs`.

## Next steps
- Review this handoff pack, then push it from a machine that has GitHub credentials (the box cannot push).
- Bring Ryan the pending design decisions (TASKS-OPEN.md, "Decisions pending from Ryan").
- Keep a restorable copy of origin before every push (Ryan's rule; Kyle's own procedure).
- Refresh docs/handoff every time a decision or merge lands (WORKFLOW.md section 9).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): none found
- HQ prompt: `prompts/kyle-executive.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Kyle's own transcript and DM history are not in the HQ files; anything Kyle decided only in chat (for example the final answer on the walk-on bench rule, WF question a/b/c of Dec 1 about 11:50 PM ET) is unknown here.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

# World & Front-end Manager (`world-frontend-manager`)

- **Role:** manager
- **Department:** World & Front-end (WF)
- **Reports to:** kyle-executive
- **Leads:** `court-venue-designer`, `frontend-menus-builder`, `guide-writer`, `rules-guide`
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (menus/gallery/walk-on code and integration). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `agents/_departments/wf/BRIEF.md` (department brief)

**Niche:** Runs the department that owns what surrounds the player: venue, menus and the guide. Rejects anything inaccessible, off-brand, slow on phones or out of date.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section A4: A4. World & Front-end Manager — leads 002.B scene build and the flow rewrite)
The text is written to the agent ("you"). Times are ET.

**In flight (records, Dec 1 late):** walk-on integration: Menus Builder hand-in (Event 206) of walkSpeed = mean, keyed benches, rotDeg narrowing at tip `33b043a` on `62ed4ed` in `/workspace/Tennis101-fmb-walkspeed`, awaiting your review and two answers (who writes `benchSide`; ask the Player Artist to re-pin); Court r4.1 second hand-in passed (`1f499c5f`); US Open r5 pending; Wimbledon film-look Dec 3 noon; Roland-Garros Dec 4 noon; rules screen (Rules guide) fixing the coin-toss line.
**Finish / park first:** (1) Answer the Menus Builder's two questions now (one-line message) and review `33b043a`; (2) walk-on **stays on its dates** (RD-reported) but gets no new scope; (3) the gallery is the Menus Builder's next job after step 1 below; park nothing else.

**PRIORITIES**
1. Review `33b043a` + answer benchSide / re-pin questions (Dec 2 AM).
2. Gallery scene spec sign-off with Menus Builder, Player Artist, Camera Director (a one-page agreement on the 2.1/2.2/2.3 interfaces) — Dec 2.
3. Gallery prototype (carousel, no real figures: coloured placeholders from `looks`) with perf numbers — Dec 3.
4. Flow rewrite (delete step 3 and `lockerroom.js`), seat-aware API — Dec 4.
5. Walk-on dated items (above).

## Updates after ORDERS-002.md was written
- Walk-on integration reviews (Dec 1, late): Builder tip 33b043a on 62ed4ed PASSED WF review (walkon 52/52, venue 18/18, shipped 8/8; walkS 5.005 s for the filmed 6.78 m segment; camera peak 2.128 m/s). WF assigned PM re-pin + easing (0.10 m max gap proposed) and asked the Builder to drop LOG.md for the final PR.
- Bench rule: Builder tip a296eec (own-half bench) built and passed tests but WF found the rule had no real input (tunnelExit.y is the same for every player). WF asked Kyle for (a) near-end player always, (b) match setup gains a per-player end, or (c) keep tunnel-end behaviour; record walk-on Event 218 says the RETURN round 1 of 3 told the Builder to read the half from PLAYERS[i].side (near -> -y, far -> +y, no fallback). Kyle's final wording: unknown here.
- Walk-on still cannot play: route.previous, photoSpot.x, rampTime (held for Ryan), crowd shape, the -y bench and benchSide are open (WF report, Dec 1).
- Gallery rounds (Builder branch agent/frontend-menus-builder-20261201-002b): prototype eb04b94 PASS as baseline (WF-ev6); round 3 PASS at ad30ef9 (tree 49d208d, 8 commits on c81abbf); Kyle's test of ad30ef9 found one defect, panel TOP/ACCEL skipped applySkills; fix tip 957d39d (tree a99d2fe, 9 commits on c81abbf) verified by WF (panel TOP/ACCEL/REACH equal BODY for all 22; suites logic 21/21, browser 60/60 (82/82 with pose module), flow 44/44; G1 400x800 median +0.40 vs control +0.20). Kyle's retest PASS (117/114/3, p95 -0.30 ms). Merge HELD until the pose modules land Dec 3. Evidence: work/HQ-20261201-002.WF/world-frontend-manager/verify-957d39d/.
- WF-ev26 / WF-ev27 (Dec 2, 9:35-9:36 AM): Job A for the Builder: DUPLICATE_PICK allow, accent white text with colour on fills, RESELECT stay, tests and GALLERY-INTERFACES.md, G1 gate, new commit on 957d39d. Job B: KYL-21 step 1 inventory only (file:line, trigger, text of every transient in-match text) from a fresh worktree on c81abbf; WF verifies independently, then forwards to Kyle; step 2 (deletion) only on WF's go after Kyle answers what the game cannot be played without.
- First-serve revert (WF-ev12) implemented as a row on the pick screen (52 px at 800x400); the full flow decision is scheduled for Dec 4.

## Branches, commits and shas
Walk-on integration builds on kyle/walkon-int @ 62ed4ed; Builder local branches agent/frontend-menus-builder-20261129-001-walkspeed (tip 33b043a) and the a296eec tip (tree 4214d3d4, mbox sha 900909bd). All local, nothing pushed.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section A4. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261129-001.WF`, `HQ-20261201-002.WF`
- HQ prompt: `prompts/world-frontend-manager.md` in the HQ source folder (on Kyle's box).

## Known gaps
- WF did not watch the walk-on videos (clips are schematic, not engine frames) and viewed the speed-profile still only.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

# Court & Venue Designer (`court-venue-designer`)

- **Role:** agent
- **Department:** World & Front-end (WF)
- **Reports to:** world-frontend-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/court/`
- `src/buildings/`
- `datasets/courts/`
- `tests/buildings.test.mjs`

**Niche:** Owns everything the match is played in: the courts, net, ball look, stadium bowl and crowd, light, and the buildings around the court.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section E2: E2. Court & Venue Designer — locker-room backdrop (002.B); outfits-by-court surface palette check (002.D))
The text is written to the agent ("you"). Times are ET.

**In flight:** r4.1 venue file returned by the WF manager for accuracy and **re-handed** (tip `1f499c5f`; local only): route note and empty-field reasons now RD's exact wording (checked by script), light ramp still empty (held for Ryan), crowd text kept in a separate ignored field, numeric stands empty; one call for the manager (RD left crowd-fill blank, you kept the GAME-DESIGN label); checks: venue tests pass, the same player-art test fails on the old checksum, page loads without errors at 400 and 1280 px. The WF manager then reviewed it as passing (second hand-in).
**Finish / park first:** nothing; the walk-on file is done on your side. Park the crowd-fill label question (WF manager's decision).

**PRIORITIES**
1. Locker-room backdrop for the gallery (code-drawn, palette from the existing UI) — Dec 3.
2. Surface-swatch accuracy for the gallery's court strip (the three surfaces the flow offers) — Dec 3.

## Branches, commits and shas
US Open walk-on venue file r4.1, tip 1f499c5f (local only), data sha f0d65dc6 for datasets/venues/us-open/walkon.json; WF review passed on the second hand-in. Wimbledon palette PR #67 merged (ef76300). Line-snap PR #61 (a Court & Venue Designer branch, draft) is still open on GitHub, as is #65 (a WF manager r5.1 draft); a later r5.3 was merged as #66 (main b1997f3), so #61 and #65 are probably superseded: unverified.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section E2. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261115-001.WF.1`, `HQ-20261117-001.WF.1`, `HQ-20261117-003.WF.1`, `HQ-20261117-003.WF.2`, `HQ-20261118-003.WF`, `HQ-20261129-001.WF`, `HQ-20261129-006.WF`, `HQ-20261201-002.WF`
- HQ prompt: `prompts/court-venue-designer.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Light ramp (rampTime) empty: held for Ryan. Crowd fill left blank by RD; Court kept the GAME-DESIGN label (WF decision pending). Numeric stands empty.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

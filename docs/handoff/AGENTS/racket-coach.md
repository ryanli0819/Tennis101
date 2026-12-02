# Racket Coach (`racket-coach`)

- **Role:** agent
- **Department:** Players & Motion (PM)
- **Reports to:** players-motion-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (src/racket code and tests); Gemini for the visual rest-grip table. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/racket/`
- `datasets/racket/`
- `tests/racket.test.mjs`

**Niche:** Owns how each pro carries and swings his racket: grip, takeback, contact point, face angle, follow-through and slice path, measured per player.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section C3: C3. Racket Coach — rest grip and racket for the gallery poses (002.C); stroke builds stay)
The text is written to the agent ("you"). Times are ET.

**In flight (his own log, Dec 1 11:38 AM ET):** branch `agent/racket-coach-20261129-007`, commit `fe9a406`: inventory tally corrected (bh2h 7 DATA / 14 GAP / 1 N/A; a separate `bhStyleTally` = 21 two-handed, 1 one-handed, 0 null), nine "second serves" marked as not independent (shelton, medvedev, de-minaur, auger-aliassime, paul, nakashima, tien, nadal, kyrgios; Zverev's own window unverified); RD's Phase 1 serve set not used (no timing, none of the 9 gaps filled); tests not re-run after the hold (last 32/32 for racket-serve + clip-hand).
**Finish / park first:** re-run the two test files once the box is quiet and report; then continue stroke paths. This order adds one small job; do not drop the stroke work.

**PRIORITIES**
1. Re-run `racket-serve` and `clip-hand` tests (confirm 32/32) — Dec 2 AM.
2. Rest grip + racket pose for the gallery (hand, face orientation, racket tip) — Dec 3.
3. Stroke paths per the whole-body order (unchanged dates).

## Updates after ORDERS-002.md was written
- Dec 2, 9:36 AM ET (PM Event 82): re-check the grip table and anything depending on arm or racket-to-hand geometry at the 0.87 anchor (bones shrink about 3.3-3.6 %), for Sinner, Alcaraz and the 20 gallery pros; due Dec 3 9 AM so the Engineer can stack it; if nothing needs to change say so with evidence. Pose id list stays arms_crossed_shrug only; the 32/32 tests must still pass.

## Branches, commits and shas
agent/racket-coach-20261129-007, commit fe9a406: inventory tally corrected (bh2h 7 DATA / 14 GAP / 1 N/A; bhStyleTally 21 two-handed, 1 one-handed, 0 null); nine "second serves" marked not independent (shelton, medvedev, de-minaur, auger-aliassime, paul, nakashima, tien, nadal, kyrgios; Zverev's own window unverified). Last tests 32/32 (racket-serve + clip-hand) before the Dec 1 12:00-12:50 PM ET hold; not re-run after.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section C3. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown (no agents/racket-coach/LOG.md in the HQ copy)
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-005.PM.3`, `HQ-20261118-001.PM.1`, `HQ-20261129-007.PM`, `HQ-20261201-002.PM.F`
- HQ prompt: `prompts/racket-coach.md` in the HQ source folder (on Kyle's box).

## Known gaps
- RD's Phase 1 serve set was not used (no timing, none of the 9 gaps filled). Transcript read for ORDERS-002 ended Dec 1, 11:38 AM ET.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.

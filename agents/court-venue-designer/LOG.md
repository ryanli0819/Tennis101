# Court & Venue Designer · log

The Court & Venue Designer writes here at the end of every run: what is done, open problems, and the exact next step.

Task: HQ-20261118-003.WF
briefSeen: none (no WF department brief found under tennis101-hq/agents/_departments/; worked from the WF manager's orders in records/2026-11-18/HQ-20261118-003.md)

- 2026-11-29 r5 (local branch agent/court-venue-designer-20261118-003, on main 75dc4f5, not pushed): court lines share the ball's 1/AS grid (r1/r2), are chosen by court geometry so tapered sidelines stay slanted lines instead of bars (r4, fixes PR #61's blocker), and the stands' shade falls on them again (r5: drawStandShade() drawn source-atop over the lines, x clamped to the doubles lines + 0.3 m). tests/line-snap.test.mjs (3/3; 0/3 on #61's head).
- Manager's gate (footprint vs line() stubbed, T = 1 buffer px): tip PASS 32/32 hard (named exception serve 375x667 DPR2, 20 px), 4/4 clay, 4/4 grass; #61 head fails 40/40. Evidence and HANDIN-r5: tennis101-hq/work/HQ-20261118-003.WF/court-venue-designer/.
- Decisions: the strict "within 1 device px of main" rule was replaced by the manager's gate (snap moves lines up to 1 buffer px by design). Speed stays ESTIMATED (the box was heavily loaded).
- Open: clay broadcast 1280x800 DPR1 left-third sideline p95 is +6 vs main (218 vs 212), 1 over the ±5 target; DPR2 is equal. The gap is the base line brightness (+5 on unshaded sidelines too), not the shade. Rebase onto the GP far-ball fix is pending (not on origin/main 62e7a72 at 9:15 PM ET).
- Next step: when GP's far-ball fix lands, rebase onto it (keep both CHANGELOG lines, ours on top), re-run the gate and the timing, then hand the mbox to the WF manager; Ryan merges.
- 2026-11-29 r5.1: rebased onto origin/main ec11e2a (CHANGELOG: both kept, ours on top). Manager's gate on the rebased tip: hard 32/32, clay 4/4, grass 4/4; #61 head 0/40. Shade control (shaded Δ − unshaded Δ ≤ 2): clay broadcast DPR1 +1, clay serve DPR1 0 (PASS); grass broadcast DPR1 +10 (FAIL, context only, DPR2 0). Next: GP's far-ball fix is not on main yet; re-run when it lands.

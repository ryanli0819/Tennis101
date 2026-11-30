# Court & Venue Designer · log

The Court & Venue Designer writes here at the end of every run: what is done, open problems, and the exact next step.

Task: HQ-20261129-006
briefSeen: none (no WF department brief found under tennis101-hq/agents/_departments/; worked from the WF manager's orders via the parent Court & Venue Designer)

- 2026-11-29 (local branch agent/court-venue-designer-20261129-006-contrast, on origin/main ec11e2a, not pushed): grass court colours darkened and slightly desaturated (GAME-DESIGN) so the optic-yellow ball meets WCAG 2.1 SC 1.4.11 contrast of 3:1 in all 12 grass ball cells (min 3.52 at serve 1280×800 near; was 1.78). New colours: runoff #586e39, court #60753d, stripe #4e6734, worn #947f4a. Pace and bounce unchanged. Clay and hard palettes, drawCourt(), frame() and ball-draw code untouched (clay/hard ball ratios identical to main, all 36 design radii identical). Line-geometry gate on grass 32/32; the same gate fails 40/40 on 7324cfc, as required. Zero new per-frame allocations (constants only).
- Timing (MEASURED, paired p95 of frame workMs, 4 rounds, 200 frames after 30 warmup, DPR1): all 6 cells (grass/clay/hard × 400×800 and 1280×800) within +1 ms of main; worst +0.84 ms at hard 1280×800. fpsTier stayed 60. A first 2-round pass had two noisy misses (+1.17, +1.10) on a loaded box; clay was unchanged in the palette, so those were contention, not the change. Evidence and HANDIN: tennis101-hq/work/HQ-20261129-006.WF/court-venue-designer/.
- Open: some grass shadow cells remain below 3:1 (informational; no target). The measure pose sits 1.5 m inside the baseline so the annulus is mown court, not the worn tan patch; worn was darkened but not measured as its own cell. node --test is 17 pass / 2 fail, the same two pre-existing serve-motion failures as on clean ec11e2a.
- Next step: hand the mbox to the WF manager for review; do not push. Ryan merges.

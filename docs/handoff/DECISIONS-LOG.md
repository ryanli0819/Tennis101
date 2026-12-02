# Ryan's decisions and rulings, newest first

Information as of Dec 2, 2026, about 9:50 AM ET. Times ET. This file is updated every time Ryan decides something (WORKFLOW.md section 9). Where a decision **overrides** a line in [ORDERS-002.md](ORDERS-002.md) or an agent file written earlier, the override is stated; the decision wins. The sources are HQ record files on Kyle's box (may not persist); ids are record event ids.

## Dec 2, 2026 (Ryan, message t206u, relayed by Kyle at 9:34-9:35 AM; WF-ev26, Events 80-86)
| # | Decision | What it changes | Status |
|---|---|---|---|
| 1 | **Body-proportion anchor 0.87 H** (nose-to-ankle as a share of height; ESTIMATED, range 0.86-0.87), applied to ALL 22 pros' bone tables in ONE overrides step, and **pushed first** so Ryan can test it himself | Replaces the engine's 0.90 H (`NOSE_TO_ANKLE_H`, `src/body/skeleton.js`, ESTIMATED). Every bone length shrinks 3.3-3.6 %, k_new = k_old x 0.96667, ratios and heights unchanged. Examples: Sinner k 0.9374 to 0.9041, Alcaraz 0.9448 to 0.9112, Shelton 0.9004 to 0.8684, Tien 0.9878 to 0.9527, Nadal 0.9789 to 0.9441. Evidence: 21 stills of 12 pros (Lab), Winter Fig 4.1 (SOURCED); Medium confidence on direction, Low on per-pro size | Engineer's patch due Dec 3 noon (CLAUDE-TASKS.md C-16); not pushed |
| 2 | **`DUPLICATE_PICK="allow"`**: both players may pick the same pro | Overrides the order's recommendation "block duplicates in v1" | Builder implementing (C-05, Job A) |
| 3 | **Accent colour = white text with the colour on fills** (and underline); no lightened tint | Settles old open decision 5. Dark kits no longer fail text contrast | Builder implementing; the Artist's accent step follows (C-06) |
| 4 | **`RESELECT="stay"`**: a pro who is already turned around just stays turned around: no replay, no hold, no restart | Supersedes the Camera Director's earlier option B (hold about 0.23 s then continue) and the spec default "restart". Update OPEN_DECISIONS, the RESELECT test and `GALLERY-INTERFACES.md` | Builder implementing (C-05, Job A) |
| 5 | **New task KYL-21: remove ALL transient in-match text** on the match screen; keep the persistent scoreboard HUD | Step 1 inventory to Kyle (file:line, trigger, text); step 2 delete everything except the HUD and anything the game cannot be played without (ask Kyle; do not decide silently). No fallbacks or dead code; tests, G1 against main, zero new per-frame allocations; separate commit on current `main`, independent of the gallery | Step 1 running (C-17) |

## Dec 2, 2026 (Kyle's rulings and tests, not Ryan's)
- **Gallery tip `957d39d` passed Kyle's own retest:** 0 mismatches, 117 / 114 / 3 tests, p95 -0.30 ms, formula values kept for pros without ratings. Held unmerged until the pose modules land Dec 3.
- **Panel TOP/ACCEL must use `applySkills`** (same function path as the game). Kyle's test of `ad30ef9` found Sinner's panel at 6.7 / 22.0 against 7.33 / 24.8 in the game; fixed in `957d39d`.
- **First-serve choice goes back to the pick screen** (Kyle, WF-ev12; the Builder added a row on the pick screen). The flow decision is scheduled Dec 4.
- **No fallbacks for pros without a bone table** (WF-ev8, 5:55 AM): real figures where a table exists; otherwise a visible "No pose data yet" card with name, stats and kit; no stand-in figure. Fils is in that state because of one failed joint-limit test (PM ruling).
- **No anchor number changed until Ryan decided** (Kyle's ruling, Dec 2, 4:35 AM). After Ryan's choice the Lab's Dec 3 browser pass was stood down (Event 79; Tien has no stills).

## Still waiting on Ryan (full list: TASKS-OPEN.md)
Fils pose options (a)-(d), Nadal's tails / Zverev's headband / Kyrgios's cap, `MOVE_PACE` k and the ratings table, pose per player, clay outfits, PvP 7a-7d, the Dec 4 flow decision.

## Earlier standing decisions (details in STANDING-RULES.md)
Test before push; no lag (p95 within +1 ms, zero new per-frame allocations); no fallbacks or back-compat; left-handers only Shelton, Tien and Nadal; never merge PRs #43 and #44; only Kyle pushes, after testing and Ryan's approval; one combined report per round; agents work visibly on a desktop; the old locker room is deleted with no back-compat.

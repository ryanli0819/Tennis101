# HQ-20261201-002.RD.2 Part 3, Stage A: bone tables for Shelton, Tien, Nadal

Written by anatomy-lab, Dec 2, 2026 (box clock, ET). Headless, no push, shared Tennis101 untouched, nothing sent. Drafts only.

## ESTIMATED-ONLY pros (read this first)
- **Stage A: none.** All three have all 9 ratios MEASURED-3D from their own serve clips (n per key below). No ratio in these tables is a borrowed population number.
- **But three parts of every table are ESTIMATED, for all three pros, exactly as in main's Alcaraz and Sinner entries:** `pelvisM` (PR #42), `radiiM` (PR #42, hand/foot = GAME-DESIGN), and the scale anchor `k` (0.90 H nose-to-ankle, from export_motion.py). Heights and weights are SOURCED (ATP).
- **Weakest evidence, in order:** (1) **Nadal**: no front-on or side still exists (RD.3 found none), only two serve clips from two videos; identity of those clips rests on the Serve Analyst's label, not on a check by me. (2) **Tien**: the RD.3 still is low confidence; his serve numbers disagree with it by 4-11 % (below), so his table has no strong second witness. (3) **Shelton**: best covered, still medium confidence.
- **Low-n or outlier keys** (kept MEASURED, flagged so nobody trusts them blindly; if you would rather not trust them, swap in the five-pro mean from `_meta.priorFiveMeasuredPros`): Shelton shoulder n=10 (low-n); Shelton hand +13 % and foot +12 % vs the five-pro mean; Tien hand -14 %; Nadal shoulder n=17 and -11 %; Nadal hand -15 %. `hand` (wrist to index finger) swings widely across all five pros (0.041 to 0.056 H) because a racket grip hides the finger.

## One decision you should know about
The brief says ratios are MEASURED from front-on or side film by hand picks (MEASURED-2D). RD.3's `bones.json` has such a still for Shelton (medium) and Tien (low) but **none for Nadal**, and its 2D lengths are not in the convention of main's SKELETONS: they are vertical stature fractions of a standing still, while SKELETONS ratios are 3D MediaPipe world-landmark medians over serve frames, in clip units, then scaled by k. Dropping the 2D numbers into `ratio` would make the three new pros incompatible with Alcaraz and Sinner (e.g. Alcaraz trunk is 0.315 H in main vs 0.284 H on his 2D still).
So the tables use the **same measurement as Alcaraz and Sinner**: `SK.measureBoneRatios` / `measureNeckNeutral` / `measureAnkleNeutral` from main's own `skeleton.js`, run over each pro's `roster-serves.js` serves (first + second; Tien and Nadal and Shelton are in that file). The label is MEASURED-3D (not MEASURED-2D). The RD.3 2D stills are kept as the **second, independent witness** (cross-check table below) and as the source of Shelton's head height and neck figures for the Player Artist. I did not redo any RD.3 measurement. If you want the 2D-still route instead, say so; it would need a convention bridge that does not exist yet.

## The three tables (exact shape of SKELETONS, values in `stageA_skeletons.json` → `skeletons`)
Paste-ready code in the repo's style: `stageA_skeletons.snippet.js`.

| pro | hand | heightM | weight | ratio trunk / neck / shoulder / upperArm / forearm / hand / thigh / shank / foot | neckNeutralDeg | ankleNeutralDeg | pelvisM | k |
|---|---|---|---|---|---|---|---|---|
| shelton | left | 1.93 | 88 kg | 0.3388 / 0.1612 / 0.226 / 0.1792 / 0.1642 / 0.0542 / 0.2658 / 0.2578 / 0.1143 | 31.7 | 59.9 | 0.183 | 0.9004 |
| tien | left | 1.8 | 73 kg | 0.3202 / 0.139 / 0.2079 / 0.1583 / 0.1416 / 0.041 / 0.2516 / 0.2336 / 0.099 | 40.5 | 63.9 | 0.171 | 0.9878 |
| nadal | left | 1.85 | 85 kg | 0.3226 / 0.1472 / 0.1899 / 0.1523 / 0.1428 / 0.0409 / 0.2471 / 0.2345 / 0.0963 | 38.5 | 61.6 | 0.176 | 0.9789 |

Bone lengths the game will build (`L = ratio × k × heightM`, metres, computed this pass; `pelvis = pelvisM`):

| pro | trunk | neck | shoulder | upperArm | forearm | hand | thigh | shank | foot | pelvis |
|---|---|---|---|---|---|---|---|---|---|---|
| shelton | 0.5888 | 0.2801 | 0.3927 | 0.3114 | 0.2853 | 0.0942 | 0.4619 | 0.448 | 0.1986 | 0.183 |
| tien | 0.5693 | 0.2472 | 0.3697 | 0.2815 | 0.2518 | 0.0729 | 0.4474 | 0.4154 | 0.176 | 0.171 |
| nadal | 0.5842 | 0.2666 | 0.3439 | 0.2758 | 0.2586 | 0.0741 | 0.4475 | 0.4247 | 0.1744 | 0.176 |

radiiM (m), all ESTIMATED (PR #42), hand/foot GAME-DESIGN 0.03:

| pro | thigh | shank | upperArm | forearm | neck | torsoDepth |
|---|---|---|---|---|---|---|
| shelton | 0.0975 | 0.0618 | 0.056 | 0.0463 | 0.0637 | 0.263 |
| tien | 0.0882 | 0.0558 | 0.0459 | 0.0378 | 0.0576 | 0.239 |
| nadal | 0.0953 | 0.0601 | 0.0564 | 0.0463 | 0.062 | 0.258 |

## Where each ratio came from (MEASURED-3D, n = frames or samples kept by the 25-degree rule, left and right pooled)
Clips: Shelton `shelton_YwBC3QeCnvc_0324-0421_serve05` (first) and `_serve02` (second); Tien `tien_YwBC3QeCnvc_serve02` and `_serve01`; Nadal `nadal_src_VXTxuWxafKg_serve01` and `nadal_src_DLnSZHazXlY_serve01`. Source file: `src/serve/motion/roster-serves.js` (sha256 ceab6fa2…2b753) at worktree HEAD 5f0faa0. Method: median 3D length of the bone over frames where the bone is within 25° of the image plane; this is the repo's own `measureBoneRatios`, the same method that produced Alcaraz's and Sinner's rows (re-run here, it reproduces both of main's tables to 4 decimals).

| pro | trunk | neck | shoulder | upperArm | forearm | hand | thigh | shank | foot |
|---|---|---|---|---|---|---|---|---|---|
| shelton | 0.3388 (n=54) | 0.1612 (n=28) | 0.226 (n=10) | 0.1792 (n=97) | 0.1642 (n=95) | 0.0542 (n=72) | 0.2658 (n=100) | 0.2578 (n=110) | 0.1143 (n=53) |
| tien | 0.3202 (n=62) | 0.139 (n=21) | 0.2079 (n=47) | 0.1583 (n=101) | 0.1416 (n=61) | 0.041 (n=70) | 0.2516 (n=141) | 0.2336 (n=113) | 0.099 (n=73) |
| nadal | 0.3226 (n=52) | 0.1472 (n=43) | 0.1899 (n=17) | 0.1523 (n=88) | 0.1428 (n=64) | 0.0409 (n=47) | 0.2471 (n=119) | 0.2345 (n=111) | 0.0963 (n=65) |

Per-key confidence bands: n≥40 good, 20-39 fair, 8-19 low-n. n<8 would have become ESTIMATED = mean of the five measured pros (none needed here). Five-pro mean used as the outlier reference: trunk 0.3298, neck 0.1483, shoulder 0.2136, upperArm 0.1639, forearm 0.1535, hand 0.0479, thigh 0.2588, shank 0.2452, foot 0.1022; neckNeutral 39.2°, ankleNeutral 64.1°.

neckNeutralDeg / ankleNeutralDeg are MEASURED-3D medians over the same clips (Shelton 64 frames / 128 samples; Tien 73 / 146; Nadal 64 / 128). They are serve-frame statistics, not a resting posture, and they spread widely (neck 31.7° to 40.5° here, 37.0° and 48.2° for Sinner and Alcaraz).

## Field mapping (how the three entries are compatible with `src/body/skeleton.js`)
| field | definition in main | how it is filled here | label |
|---|---|---|---|
| `heightM` | game height, ATP | ATP profile cm / 100 (canonical atptour.com URL, read through the `bucharest-www` mirror because www returns Cloudflare 403; RD.3 re-read it Dec 1) = PR #42 `game.heightM` | SOURCED |
| `ratio.*` | median 3D bone length in the clip's own body-height unit (not stature): trunk hipMid→shoulderMid, neck shoulderMid→nose, shoulder L↔R shoulder, upperArm shoulder→elbow, forearm elbow→wrist, hand wrist→index, thigh hip→knee, shank knee→ankle, foot ankle→toe | `measureBoneRatios` on the player's serves | MEASURED-3D |
| `k` (computed, not stored) | `0.90 / (shank + thigh + trunk + neck·cos(neckNeutralDeg))` | same formula, unchanged | ESTIMATED |
| bone length | `ratio × k × heightM` | same | MEASURED × ESTIMATED × SOURCED |
| `pelvisM` | PR #42 `segments.hipJointSpacingM` (femoral-head spacing; the tracker's hip width ≈ 0.14 H is not it) | same field for the three pros | ESTIMATED |
| `neckNeutralDeg` | median angle of shoulderMid→nose against the trunk axis in the thorax frame (0° = nose straight up the spine) | `measureNeckNeutral` | MEASURED-3D |
| `ankleNeutralDeg` | median angle between knee→ankle and ankle→toe | `measureAnkleNeutral` | MEASURED-3D |
| `radiiM.thigh/shank/upperArm/forearm/neck` | half of PR #42 `proportions.thighW/calfW/upperArmW/forearmW/neckW` × heightM (reproduces main's Alcaraz and Sinner to ≤0.0006 m; main rounds to 3 decimals in places) | same | ESTIMATED |
| `radiiM.torsoDepth` | PR #42 `segments.chestDepthM` | same | ESTIMATED |
| `radiiM.hand/foot` | 0.03 | same | GAME-DESIGN |

Left and right are pooled (one length per bone), as in main. `heightLabel`, `ratioLabel` (string in `labels[id].ratioLabel`, per-key detail in `labels[id].ratioKeys`) and `pelvisLabel` are in the JSON. PR #42 = commit 291918c `src/players/bodies.js` (copied to `inputs/bodies_pr42_291918c.js`, sha256 a4038391…0c24). PR #42's heights equal the ATP heights for all three (the test asserts it).

## Acceptance check: head-to-ankle bone sum vs SOURCED height (computed this pass, from each table's own numbers)
Implied stature = floor-to-ankle + (shank + thigh + trunk + neck·cos(neckNeutral)) + vertex-to-nose. Two cap definitions:
- **(a) Drillis & Contini caps** (Winter 2009 Fig 4.1 p.83: ankle height 0.039 H and eye height 0.936 H, both SOURCED ratios; eye-to-nose-tip 0.03 m ESTIMATED).
- **(b) Tracker-landmark caps** measured on the 17 front-on stills in player_anatomy.json (MEASURED-2D, low/medium confidence; same tracker points as the table): ankle-point height median 0.0689 H (n=17), vertex-to-nose median 0.0887 H (n=7).

| pro | sourced H (m) | chain after k (m) | implied stature (a) | error (a) | verdict (a) | implied (b) | error (b) | verdict (b) | raw clip chain vs 0.90 | thigh+shank vs Drillis hip-ankle |
|---|---|---|---|---|---|---|---|---|---|---|
| shelton | 1.93 | 1.737 | 1.9658 | +1.85 % | PASS | 2.0412 | +5.76 % | FAIL | +11.1 % | -4.0 % |
| tien | 1.8 | 1.62 | 1.8354 | +1.97 % | PASS | 1.9037 | +5.76 % | FAIL | +1.2 % | -2.4 % |
| nadal | 1.85 | 1.665 | 1.8856 | +1.92 % | PASS | 1.9566 | +5.76 % | FAIL | +2.2 % | -4.0 % |

**Read this loudly.** Check (a), the one the brief describes, passes for all three (+1.9 to +2.0 %). But the chain is **0.90 H by construction** (the k anchor), so (a) is nearly the same number for every pro; it tests the anchor and the caps, not the player. Check (b), which uses the same tracker landmarks as the table, **fails for all three (+5.8 %)**. Cause: the 17 front-on stills put the tracker's nose-to-ankle at a median **0.8462 H** (range 0.8226 to 0.8537), not 0.90 H. So the 0.90 anchor in main (ESTIMATED, export_motion.py:76) looks about 6 % too large, and every SKELETONS entry built on it, including Alcaraz and Sinner, has a head-to-ankle chain about 6 % long. Where the excess sits, from the 17 stills' medians (vertical, tracker points): hip-to-ankle 0.449 H vs the table's thigh+shank 0.47 to 0.48 H (+5 %); shoulder-to-hip 0.302 H vs the table's trunk 0.305 to 0.316 H (+1 to +5 %); vertical nose-above-shoulder about 0.100 H vs the table's neck·cos(neutral) 0.104 to 0.123 H (+4 to +23 %). So it is spread over legs and neck, not one bone, and a uniform 0.94 factor would be a crude fix. The stills are 2D, mostly low confidence, and standing; the serve clips are 3D, mid-motion; I have not resolved which is right. Not changed here: `skeletonFor` hard-codes 0.90 and this task asks for compatible tables. A decision for the Body Motion Engineer / PM.
- The "raw clip chain" column is the honest per-player scale error of the clip unit: Shelton's clips run 11 % above the anchor, Tien 1 %, Nadal 2 % (main: Alcaraz +5.8 %, Sinner +6.7 %). k removes it, so Shelton's bones shrink 10 %.
- Thigh+shank vs Drillis hip-to-ankle (0.53 − 0.039 H) is 2 to 4 % short (informational; the tracker ankle sits above the malleolus in shoes).

## Second witness: the RD.3 2D still vs the table (second measurement, different method)
Table length / H against the still's vertical length / stature (still pixel points from `bones.json`; recomputed this pass in `scripts/second_way_A.py`):

| pro (still confidence) | thigh | shank | trunk | shoulder |
|---|---|---|---|---|
| shelton (medium) | 0.2393 vs 0.2384 (+0.4 %) | 0.2321 vs 0.2271 (+2.2 %) | 0.3051 vs 0.276 (+10.5 %) | 0.2035 vs 0.2003 (+1.6 %) |
| tien (low) | 0.2485 vs 0.2239 (+11.0 %) | 0.2308 vs 0.2153 (+7.2 %) | 0.3163 vs 0.3029 (+4.4 %) | 0.2054 vs 0.193 (+6.4 %) |
| nadal | no still exists (RD.3: population only) | | | |

Shelton: thigh, shank and shoulder agree within 2.2 %; the **trunk is 10.5 % longer in 3D than on the still** (the same gap exists in main for Alcaraz: 0.315 H vs 0.284 H). Cause not resolved (hip and shoulder midpoints of a tracker in a flexed serve vs a standing still; spine flexion). Tien: the low-confidence still is 4 to 11 % under the serve-based table; do not use his 2D arm numbers (RD.3 already says so).

## Handedness (Gate G4)
All three are LEFT-handed. RD.3 (`/workspace/tennis101-hq/work/HQ-20261129-001.RD.3/anatomy-lab/README.md`, "Left-hand check", and `bones.json` → `handedness`) confirmed it on raw frames, film unflipped: Shelton `stills/shelton_Sz6jQdJVIBM_t046.9_raw.png` racket in the image-right hand = left; Tien `stills/tien_w_C7WCf0Q2Y_t277.3_raw.png` same; Nadal `stills/nadal_dDg0kxn-xZg_t400.0_raw.png` same (Swoosh hook test for unflipped film). I cite that gate; I did not repeat it. The roster file marks all three `hand: "L"` (the test asserts it). My own attempt to read handedness from the 3D joints (which wrist peaks higher) was confounded by the tossing arm and is discarded; it is not evidence. Because the tables pool left and right, handedness does not change any number here; the dominant-arm difference (+0.07 to +0.5 cm, ESTIMATED, direction SOURCED from Haapasalo 1996) is below what the game models.

## For the Player Artist (per pro; cm of a SOURCED height; labels per line)
Two different "necks" exist, do not mix them: the **visible neck** (chin to shoulder-joint line, player_anatomy.json) and the **skeleton neck** (shoulder midpoint to nose tip, a 3D bone that leans forward by `neckNeutralDeg`).

| pro | head height | heads tall (head-to-body) | visible neck (chin→shoulder line) | skeleton neck (shoulderMid→nose) | PR #42 neck / neck width |
|---|---|---|---|---|---|
| shelton | 25.9 cm = 0.1344 H | 7.439 | 12.6 cm = 0.0653 H | 28 cm = 0.1451 H | 10 / 12.7 cm |
| tien | 23.4 cm = 0.13 H | 7.69 | 9.4 cm = 0.052 H | 24.7 cm = 0.1373 H | 9.4 / 11.5 cm |
| nadal | 24.1 cm = 0.13 H | 7.69 | 9.6 cm = 0.052 H | 26.7 cm = 0.1441 H | 9.6 / 12.4 cm |

Labels: Shelton head and visible neck = MEASURED-2D (RD.3 still, medium confidence; shirtless, curly hair adds height; BlazePose joint centres, chin picked by hand) and heads-tall = MEASURED-2D. **Tien and Nadal head and visible neck = ratio SOURCED (Drillis & Contini 1966 via Winter 2009 Fig 4.1 p.83: head 0.130 H, neck 0.052 H), applied value ESTIMATED** (×SOURCED height); they are the same fraction for every un-measured pro, so they show no individual difference. Skeleton neck = MEASURED-3D ratio × ESTIMATED k × SOURCED height. PR #42 neck/neck width = ESTIMATED. For comparison, the skeleton neck is two to three times the visible neck because it runs from the shoulder midpoint to the nose tip.

## Sources and labels in one place
- Height, weight: ATP Tour profiles (SOURCED; canonical URLs and mirror reason in each `heightLabel`; Tien weight conflict recorded and not chosen: ATP media guide 72 kg vs profile 73 kg; Nadal values are career-end).
- Ratios, neckNeutral, ankleNeutral: MEASURED-3D (this pass, reproducible: `node scripts/measure3d.mjs <worktree> shelton,tien,nadal`).
- k: ESTIMATED. pelvisM, radiiM: ESTIMATED (PR #42). hand/foot radius: GAME-DESIGN.
- Drillis & Contini 1966 via Winter 2009 Fig 4.1 p.83 (SOURCED ratios) for the check (a) caps, the leg comparison and the un-measured head/neck.

## Gaps and nulls
- Nadal: no still, so no second witness for any number. Tien: second witness is low confidence.
- The 0.90 anchor question (above). The trunk 3D-vs-still gap (above).
- Pelvis width is not measured (the tracker's hip width is not the femoral-head spacing), so `pelvisM` stays an ESTIMATE.
- Left-right asymmetry not modelled (pooled).

## Reproduce
`cd bone_tables && node --test tests/anatomy_bones.test.mjs` (23 tests; reads the worktree read-only, writes nothing). Build chain: `scripts/measure3d.mjs` → `scripts/build_stage.mjs` → `scripts/gen_snippet.mjs`; second way: `scripts/second_way_A.py`. Result of the last run: `scripts/test_result_A.txt`.

# HQ-20261201-002.RD.2 Part 3, Stage B: bone tables for the other 17 roster pros

Written by anatomy-lab, Dec 2, 2026 (box clock, ET). Headless, no push, shared Tennis101 untouched, nothing sent; drafts only. Same method, shape, labels and mapping as Stage A (`README_A.md` has the field-mapping table and the full discussion of the 0.90 anchor; this file does not repeat it).

## ESTIMATED-ONLY pros, and every ESTIMATED key (read this first)
- **ESTIMATED-ONLY pros (all 9 ratios borrowed): none.** All 17 have two roster serve clips (Fils: one usable clip, see below), so every pro has measured keys.
- **Keys that fell below minNForMeasured (n < 8 usable frames) and are therefore ESTIMATED = mean of the five measured pros** (Alcaraz, Sinner, Shelton, Tien, Nadal; method: Drillis & Contini 1966 via Winter 2009 Fig 4.1 p.83 treat segment length as a near-constant fraction of stature, so the ratio transfers, applied length = ratio × k × SOURCED height). The ratio used is the five-pro mean shoulder = 0.2136:
  - **zverev: shoulder** (measured n = 3, needs 8)
  - **fils: shoulder** (measured n = 3, needs 8)
  - **tiafoe: shoulder** (measured n = 3, needs 8)
  - **fritz: shoulder** (measured n = 7, needs 8)
  - **mensik: shoulder** (measured n = 6, needs 8)
  - **kyrgios: shoulder** (measured n = 7, needs 8)
- **Everything else is MEASURED-3D** from that pro's own serves, by main's `measureBoneRatios` (the Alcaraz/Sinner method; the n for every key is in the table below).
- **SUSPECT keys** (MEASURED but more than 25 % from the five-pro mean; I kept them because the rule is n ≥ 8, and each carries `alternativeEstimated` = five-pro mean in the JSON; replace them if you prefer):
  - zverev: hand 0.0343 (n=41, -28 % vs mean 0.0479), foot 0.0726 (n=47, -29 % vs mean 0.1022)
  - cobolli: shoulder 0.1312 (n=15, -39 % vs mean 0.2136)
  - fils: neck 0.0864 (n=14, -42 % vs mean 0.1483), hand 0.0216 (n=25, -55 % vs mean 0.0479)
  - jodar: hand 0.0318 (n=43, -34 % vs mean 0.0479)
  - nakashima: hand 0.035 (n=64, -27 % vs mean 0.0479)
- **Angle outliers** (neckNeutralDeg or ankleNeutralDeg more than 15° from the five-pro mean 39.2° / 64.1°; kept MEASURED, alternative = the mean): tiafoe neck 19.7°; davidovich-fokina neck 21.3°; nakashima neck 55.8°; nakashima ankle 37.4°. Nakashima's ankle angle (37.4°, against 54° to 69° for everyone else) is most likely a tracker artefact; I would not trust it.
- **Fils is the weakest table**: his roster has one checked serve (front / across-net view, depth weaker, `thin`), and the second serve is that same clip played again (`reused: true`). I dropped the duplicate so n is not doubled. His neck (n=14, -42 %), hand (-55 %), upperArm and forearm (-20 %, -24 %) are far from the other pros.
  - **Knock-on effect of one bad key:** k divides by the chain, and Fils's tiny measured neck makes his chain short, so k = 1.0379 (> 1, the only pro above 1) and every other bone is inflated. With the five-pro mean neck instead, k would be 0.9874 and his thigh 0.468 m instead of 0.4923 m (-4.9 %). I kept the MEASURED neck by the n ≥ 8 rule; the swap is a one-key change.
- **Most unreliable key across all 17: `hand`** (wrist to index finger; the racket grip hides the finger): 11 of 17 are more than 10 % from the mean, 4 more than 25 %. `foot` is next (toe landmark): 8 of 17 flagged.
- **Lowest-quality clips** (roster flags): Medvedev's second serve is `lowConfidence`. Federer is retired (ATP height is career-end).

## Handedness (Gate G4 for this stage)
**All 17 are right-handed. There is no left-hander in Stage B, so no film hand check was needed.** The flag is the roster's `hand: "R"` in `roster-serves.js` (all 17), confirmed by PR #42 `bodies.js` (`hand: right`, `racketArm: right`, all 17); the test asserts both. I did not verify these on film (rule: right-handers use the roster flag; the dominant-hand rule is once per player, independent of deuce or ad side). The three left-handers (Shelton, Tien, Nadal) are in Stage A, cited from RD.3's raw-frame check. Left and right bones are pooled, so handedness changes no number here.

## Height and weight (SOURCED, ATP), conflicts recorded
Source for every pro: `datasets/anatomy/player_anatomy.json` (live ATP player profile, canonical atptour.com URL, read through the `bucharest-www` mirror because www returns Cloudflare 403; `mirror_reason` is carried in each `heightLabel`). Rule used (prior RD-passed): the live ATP profile wins, other sources are recorded and not chosen. **No height or weight was null, so nothing was re-sourced.** PR #42's `game.heightM` equals the used height for all 17 (the test asserts it).

| pro | height used | weight | open conflicts (recorded, not chosen) | effect if the other height were true |
|---|---|---|---|---|
| zverev | 198 cm (6'6" (198 cm)) | 90 kg | weight 89 (atp media guide 2026) |  |
| medvedev | 198 cm (6'6" (198 cm)) | 83 kg | weight 82 (atp media guide 2026) |  |
| cobolli | 183 cm (6'0" (183 cm)) | 74 kg | height 173 (atp media guide 2026) | every length scales by 173/183 = 0.945 (-5.5 %) |
| fils | 185 cm (6'1" (185 cm)) | 83 kg | weight 82 (atp media guide 2026) |  |
| tiafoe | 188 cm (6'2" (188 cm)) | 86 kg | none |  |
| de-minaur | 183 cm (6'0" (183 cm)) | 69 kg | weight 68 (atp media guide 2026) |  |
| jodar | 191 cm (6'3" (191 cm)) | 70 kg | height 188 (atp hero json wayback) | every length scales by 188/191 = 0.984 (-1.6 %) |
| djokovic | 188 cm (6'2" (188 cm)) | 82 kg | weight 77 (atp media guide 2026) |  |
| fritz | 196 cm (6'5" (196 cm)) | 86 kg | none |  |
| auger-aliassime | 193 cm (6'4" (193 cm)) | 88 kg | none |  |
| paul | 185 cm (6'1" (185 cm)) | 82 kg | weight 81 (atp media guide 2026) |  |
| lehecka | 185 cm (6'1" (185 cm)) | 81 kg | none |  |
| mensik | 196 cm (6'5" (196 cm)) | 87 kg | weight 86 (atp media guide 2026) |  |
| davidovich-fokina | 180 cm (5'11" (180 cm)) | 82 kg | weight 80 (atp hero json wayback); height 183 (atp media guide 2026); weight 79 (atp media guide 2026) | every length scales by 183/180 = 1.017 (+1.7 %) |
| nakashima | 188 cm (6'2" (188 cm)) | 83 kg | none |  |
| federer | 185 cm (6'1" (185 cm)) | 85 kg | none |  |
| kyrgios | 193 cm (6'4" (193 cm)) | 85 kg | weight 84 (atp media guide 2026) |  |

**Height questions that are open:** Cobolli (ATP profile 183 cm; the 2026 media guide prints 1.73 m, a 10 cm gap, so his table could be 5 % off in every length if the guide is right; the live profile and PR #42 both say 183 and I kept it), Jódar (profile 191, an older ATP hero JSON 188), Davidovich Fokina (profile 180, media guide 183). All three used the live-profile value by the rule; I did not re-source.

## The 17 tables (shape of SKELETONS; values in `stageB_skeletons.json` → `skeletons`; paste-ready `stageB_skeletons.snippet.js`)

Ratios, MEASURED-3D unless marked **E** (= ESTIMATED, five-pro mean). `(n)` = frames kept.

| pro | trunk | neck | shoulder | upperArm | forearm | hand | thigh | shank | foot |
|---|---|---|---|---|---|---|---|---|---|
| zverev | 0.3175 (59) | 0.1581 (49) | 0.2136 **E** | 0.1391 (99) · | 0.1359 (74) · | 0.0343 (41) ⚠ | 0.2528 (128) | 0.2336 (103) | 0.0726 (47) ⚠ |
| medvedev | 0.3239 (45) | 0.1289 (25) · | 0.2411 (16) · | 0.1593 (80) | 0.1592 (88) | 0.0529 (71) · | 0.2563 (108) | 0.2382 (114) | 0.0964 (101) |
| cobolli | 0.3289 (48) | 0.1453 (45) | 0.1312 (15) ⚠ | 0.1613 (96) | 0.1579 (98) | 0.0436 (85) | 0.2547 (122) | 0.2452 (116) | 0.0934 (117) |
| fils | 0.3061 (32) | 0.0864 (14) ⚠ | 0.2136 **E** | 0.1308 (50) · | 0.1171 (53) · | 0.0216 (25) ⚠ | 0.2564 (82) | 0.2427 (71) | 0.0995 (67) |
| tiafoe | 0.3154 (65) | 0.1274 (42) · | 0.2136 **E** | 0.1502 (99) | 0.1386 (106) | 0.0387 (85) · | 0.2445 (136) | 0.239 (114) | 0.0775 (47) · |
| de-minaur | 0.3256 (54) | 0.1342 (43) | 0.213 (11) · | 0.1605 (79) | 0.1635 (80) | 0.0446 (94) | 0.2583 (127) | 0.239 (130) | 0.0979 (66) |
| jodar | 0.313 (60) | 0.1696 (49) · | 0.2179 (12) · | 0.1396 (122) · | 0.1391 (76) | 0.0318 (43) ⚠ | 0.2569 (132) | 0.2361 (121) | 0.082 (29) · |
| djokovic | 0.3226 (55) | 0.1449 (41) | 0.2395 (8) · | 0.1445 (75) · | 0.1617 (86) | 0.0491 (85) | 0.2571 (123) | 0.2447 (114) | 0.0997 (83) |
| fritz | 0.3199 (56) | 0.1494 (29) | 0.2136 **E** | 0.1605 (111) | 0.1513 (78) | 0.0514 (34) | 0.2522 (115) | 0.248 (95) | 0.0837 (29) · |
| auger-aliassime | 0.3373 (74) | 0.1704 (64) · | 0.2227 (15) · | 0.163 (141) | 0.1546 (91) | 0.0475 (120) | 0.265 (154) | 0.263 (126) | 0.0894 (70) · |
| paul | 0.3283 (54) | 0.1188 (30) · | 0.189 (15) · | 0.1579 (85) | 0.1493 (80) | 0.0369 (70) · | 0.2517 (112) | 0.2451 (108) | 0.0864 (42) · |
| lehecka | 0.3169 (44) | 0.1496 (20) | 0.2032 (17) · | 0.1585 (87) | 0.1592 (64) | 0.055 (58) · | 0.2556 (103) | 0.2358 (101) | 0.1048 (48) |
| mensik | 0.3308 (58) | 0.136 (45) | 0.2136 **E** | 0.1527 (84) | 0.1528 (81) | 0.0414 (69) · | 0.253 (125) | 0.2333 (124) | 0.0932 (65) |
| davidovich-fokina | 0.3394 (53) | 0.1266 (40) · | 0.211 (17) · | 0.1553 (100) | 0.1524 (85) | 0.0422 (70) · | 0.2535 (122) | 0.247 (106) | 0.0854 (49) · |
| nakashima | 0.329 (49) | 0.1586 (26) | 0.2006 (17) · | 0.1736 (79) | 0.1455 (65) | 0.035 (64) ⚠ | 0.2647 (115) | 0.2463 (116) | 0.0772 (69) · |
| federer | 0.3194 (57) | 0.1347 (28) | 0.2073 (16) · | 0.1712 (70) | 0.1401 (79) | 0.0419 (73) · | 0.2495 (122) | 0.2472 (106) | 0.0979 (70) |
| kyrgios | 0.3568 (56) | 0.1509 (43) | 0.2136 **E** | 0.1446 (74) · | 0.1569 (67) | 0.0444 (57) | 0.2736 (114) | 0.2554 (113) | 0.1094 (74) |

⚠ = SUSPECT (>25 % from the five-pro mean); · = outlier (>10 %) or low-n (n<20).

| pro | heightM | weight | hand | neckNeutralDeg | ankleNeutralDeg | pelvisM | k |
|---|---|---|---|---|---|---|---|
| zverev | 1.98 | 90 kg | R | 27.4 | 54.3 | 0.188 | 0.9531 |
| medvedev | 1.98 | 83 kg | R | 35.5 | 66 | 0.188 | 0.9747 |
| cobolli | 1.83 | 74 kg | R | 31.7 | 62.5 | 0.174 | 0.945 |
| fils | 1.85 | 83 kg | R | 44.2 | 62.1 | 0.176 | 1.0379 |
| tiafoe | 1.88 | 86 kg | R | 19.7 | 62.3 | 0.179 | 0.9795 |
| de-minaur | 1.83 | 69 kg | R | 37.1 | 60 | 0.174 | 0.9678 |
| jodar | 1.91 | 70 kg | R | 28.6 | 63.5 | 0.181 | 0.9425 |
| djokovic | 1.88 | 82 kg | R | 42.4 | 69.2 | 0.179 | 0.9663 |
| fritz | 1.96 | 86 kg | R | 37.4 | 61.6 | 0.186 | 0.9587 |
| auger-aliassime | 1.93 | 88 kg | R | 39.5 | 54.9 | 0.183 | 0.9029 |
| paul | 1.85 | 82 kg | R | 28.4 | 60.9 | 0.176 | 0.9682 |
| lehecka | 1.85 | 81 kg | R | 35.9 | 63.8 | 0.176 | 0.9683 |
| mensik | 1.96 | 87 kg | R | 35.5 | 63.9 | 0.186 | 0.97 |
| davidovich-fokina | 1.8 | 82 kg | R | 21.3 | 59.3 | 0.171 | 0.9396 |
| nakashima | 1.88 | 83 kg | R | 55.8 | 37.4 | 0.179 | 0.9686 |
| federer | 1.85 | 85 kg | R | 42.2 | 60.1 | 0.176 | 0.9827 |
| kyrgios | 1.93 | 85 kg | R | 38.8 | 58.8 | 0.183 | 0.8969 |

Bone lengths the game will build (`ratio × k × heightM`, metres, computed this pass):

| pro | trunk | neck | shoulder | upperArm | forearm | hand | thigh | shank | foot | pelvis |
|---|---|---|---|---|---|---|---|---|---|---|
| zverev | 0.5992 | 0.2984 | 0.4031 | 0.2625 | 0.2565 | 0.0647 | 0.4771 | 0.4408 | 0.137 | 0.188 |
| medvedev | 0.6251 | 0.2488 | 0.4653 | 0.3074 | 0.3072 | 0.1021 | 0.4946 | 0.4597 | 0.186 | 0.188 |
| cobolli | 0.5688 | 0.2513 | 0.2269 | 0.2789 | 0.2731 | 0.0754 | 0.4404 | 0.424 | 0.1615 | 0.174 |
| fils | 0.5877 | 0.1659 | 0.4101 | 0.2511 | 0.2248 | 0.0415 | 0.4923 | 0.466 | 0.1911 | 0.176 |
| tiafoe | 0.5808 | 0.2346 | 0.3933 | 0.2766 | 0.2552 | 0.0713 | 0.4502 | 0.4401 | 0.1427 | 0.179 |
| de-minaur | 0.5767 | 0.2377 | 0.3772 | 0.2843 | 0.2896 | 0.079 | 0.4575 | 0.4233 | 0.1734 | 0.174 |
| jodar | 0.5635 | 0.3053 | 0.3923 | 0.2513 | 0.2504 | 0.0572 | 0.4625 | 0.425 | 0.1476 | 0.181 |
| djokovic | 0.586 | 0.2632 | 0.4351 | 0.2625 | 0.2937 | 0.0892 | 0.4671 | 0.4445 | 0.1811 | 0.179 |
| fritz | 0.6011 | 0.2807 | 0.4014 | 0.3016 | 0.2843 | 0.0966 | 0.4739 | 0.466 | 0.1573 | 0.186 |
| auger-aliassime | 0.5878 | 0.2969 | 0.3881 | 0.284 | 0.2694 | 0.0828 | 0.4618 | 0.4583 | 0.1558 | 0.183 |
| paul | 0.588 | 0.2128 | 0.3385 | 0.2828 | 0.2674 | 0.0661 | 0.4508 | 0.439 | 0.1548 | 0.176 |
| lehecka | 0.5677 | 0.268 | 0.364 | 0.2839 | 0.2852 | 0.0985 | 0.4579 | 0.4224 | 0.1877 | 0.176 |
| mensik | 0.6289 | 0.2586 | 0.4061 | 0.2903 | 0.2905 | 0.0787 | 0.481 | 0.4436 | 0.1772 | 0.186 |
| davidovich-fokina | 0.574 | 0.2141 | 0.3569 | 0.2627 | 0.2578 | 0.0714 | 0.4287 | 0.4177 | 0.1444 | 0.171 |
| nakashima | 0.5991 | 0.2888 | 0.3653 | 0.3161 | 0.265 | 0.0637 | 0.482 | 0.4485 | 0.1406 | 0.179 |
| federer | 0.5806 | 0.2449 | 0.3769 | 0.3112 | 0.2547 | 0.0762 | 0.4536 | 0.4494 | 0.178 | 0.176 |
| kyrgios | 0.6177 | 0.2612 | 0.3698 | 0.2503 | 0.2716 | 0.0769 | 0.4736 | 0.4421 | 0.1894 | 0.183 |

radiiM (m), ESTIMATED (PR #42; hand/foot 0.03 GAME-DESIGN):

| pro | thigh | shank | upperArm | forearm | neck | torsoDepth |
|---|---|---|---|---|---|---|
| zverev | 0.098 | 0.0624 | 0.0545 | 0.0446 | 0.0644 | 0.266 |
| medvedev | 0.0891 | 0.0564 | 0.0475 | 0.0396 | 0.0614 | 0.255 |
| cobolli | 0.0888 | 0.0558 | 0.0494 | 0.0403 | 0.0576 | 0.241 |
| fils | 0.0944 | 0.0592 | 0.0564 | 0.0463 | 0.0611 | 0.255 |
| tiafoe | 0.0959 | 0.0602 | 0.0555 | 0.0451 | 0.062 | 0.26 |
| de-minaur | 0.086 | 0.054 | 0.0458 | 0.0375 | 0.0558 | 0.233 |
| jodar | 0.0869 | 0.0544 | 0.0478 | 0.0392 | 0.0563 | 0.234 |
| djokovic | 0.094 | 0.0592 | 0.0517 | 0.0423 | 0.0611 | 0.254 |
| fritz | 0.096 | 0.0608 | 0.0529 | 0.0431 | 0.0627 | 0.26 |
| auger-aliassime | 0.0975 | 0.0618 | 0.0531 | 0.0434 | 0.0637 | 0.263 |
| paul | 0.1018 | 0.062 | 0.0518 | 0.0426 | 0.0611 | 0.254 |
| lehecka | 0.0934 | 0.0592 | 0.0509 | 0.0416 | 0.0611 | 0.252 |
| mensik | 0.097 | 0.0608 | 0.051 | 0.0421 | 0.0627 | 0.261 |
| davidovich-fokina | 0.0936 | 0.0594 | 0.0513 | 0.0423 | 0.0612 | 0.254 |
| nakashima | 0.0949 | 0.0592 | 0.0517 | 0.0423 | 0.0611 | 0.255 |
| federer | 0.0953 | 0.0601 | 0.0527 | 0.0435 | 0.062 | 0.258 |
| kyrgios | 0.0955 | 0.0598 | 0.0521 | 0.0434 | 0.0618 | 0.258 |

Clips (roster-serves.js; first / second): zverev: zverev_fhn2ANDE4kA_back_serve01 / zverev_fhn2ANDE4kA_back_serve03; medvedev: medvedev_YwBC3QeCnvc_serve03 / medvedev_YwBC3QeCnvc_serve02; cobolli: cobolli_YwBC3QeCnvc_serve02 / cobolli_YwBC3QeCnvc_serve01; fils: fils_LvA9IJcS2ok_front_serve01; tiafoe: tiafoe_src_DnjZqPocLeM_serve02 / tiafoe_fhn2ANDE4kA_back_serve01; de-minaur: de-minaur_YwBC3QeCnvc_serve01 / de-minaur_J0BC_-opCRw_uso2025_serves_serve01; jodar: jodar_src_jNnhYeRfyYo_serve08 / jodar_src_jNnhYeRfyYo_serve07; djokovic: djokovic_src_cP-mufKFM8s_serve04 / djokovic_YwBC3QeCnvc_serve01; fritz: fritz_src_0HNI_bgRaBI_serve01 / fritz_fhn2ANDE4kA_back_serve01; auger-aliassime: auger-aliassime_src_Bdmb1ZOSQa8_serve04 / auger-aliassime_src_Bdmb1ZOSQa8_serve02; paul: paul_src_xww13FT9CaU_serve01 / paul_LvA9IJcS2ok_front_serve01; lehecka: lehecka_YwBC3QeCnvc_serve02 / lehecka_YwBC3QeCnvc_serve01; mensik: mensik_YwBC3QeCnvc_serve01 / mensik_N1yeOAveLLQ_serve02; davidovich-fokina: davidovich-fokina_src_VGGNcvuFjJo_serve01 / davidovich-fokina_src_ppsGgprXAiU_serve03; nakashima: nakashima_NLQh7wfMjnc_surbiton_serve02 / nakashima_NLQh7wfMjnc_surbiton_serve01; federer: federer_src_OIjfJrfIWnI_serve02 / federer_src_OIjfJrfIWnI_serve03; kyrgios: kyrgios_src_tKuLVB5F-Ac_serve04 / kyrgios_src_T4YlusgCKfs_serve06. Method, 25° rule, pooled sides, n bands and the mapping to SKELETONS fields are as in `README_A.md`. The reproduction of main's Alcaraz and Sinner rows is part of the test.

## Acceptance check: head-to-ankle bone sum vs SOURCED height, both ways (computed this pass)
(a) Drillis & Contini caps (ankle 0.039 H and eye height 0.936 H SOURCED ratios; eye-to-nose 0.03 m ESTIMATED), with the 0.90 H anchor chain. (b) tracker-landmark caps from the 17 front-on stills (ankle point 0.0689 H, vertex-to-nose 0.0887 H). Raw = un-anchored clip chain vs 0.90; leg = thigh+shank vs Drillis hip-to-ankle (0.491 H).

| pro | H | implied (a) | error (a) | verdict (a) | error (b) | verdict (b) | raw chain vs 0.90 | leg vs Drillis |
|---|---|---|---|---|---|---|---|---|
| zverev | 1.98 | 2.0159 | +1.81 % | PASS | +5.76 % | FAIL | +4.9 % | -5.6 % |
| medvedev | 1.98 | 2.0159 | +1.81 % | PASS | +5.76 % | FAIL | +2.6 % | -1.8 % |
| cobolli | 1.83 | 1.8655 | +1.94 % | PASS | +5.76 % | FAIL | +5.8 % | -3.8 % |
| fils | 1.85 | 1.8856 | +1.92 % | PASS | +5.76 % | FAIL | -3.7 % | +5.5 % |
| tiafoe | 1.88 | 1.9156 | +1.90 % | PASS | +5.76 % | FAIL | +2.1 % | -3.5 % |
| de-minaur | 1.83 | 1.8655 | +1.94 % | PASS | +5.76 % | FAIL | +3.3 % | -2.0 % |
| jodar | 1.91 | 1.9457 | +1.87 % | PASS | +5.76 % | FAIL | +6.1 % | -5.4 % |
| djokovic | 1.88 | 1.9156 | +1.90 % | PASS | +5.76 % | FAIL | +3.5 % | -1.2 % |
| fritz | 1.96 | 1.9959 | +1.83 % | PASS | +5.76 % | FAIL | +4.3 % | -2.3 % |
| auger-aliassime | 1.93 | 1.9658 | +1.85 % | PASS | +5.76 % | FAIL | +10.8 % | -2.9 % |
| paul | 1.85 | 1.8856 | +1.92 % | PASS | +5.76 % | FAIL | +3.3 % | -2.0 % |
| lehecka | 1.85 | 1.8856 | +1.92 % | PASS | +5.76 % | FAIL | +3.3 % | -3.1 % |
| mensik | 1.96 | 1.9959 | +1.83 % | PASS | +5.76 % | FAIL | +3.1 % | -3.9 % |
| davidovich-fokina | 1.8 | 1.8354 | +1.97 % | PASS | +5.76 % | FAIL | +6.4 % | -4.2 % |
| nakashima | 1.88 | 1.9156 | +1.90 % | PASS | +5.76 % | FAIL | +3.2 % | +0.8 % |
| federer | 1.85 | 1.8856 | +1.92 % | PASS | +5.76 % | FAIL | +1.8 % | -0.6 % |
| kyrgios | 1.93 | 1.9658 | +1.85 % | PASS | +5.76 % | FAIL | +11.5 % | -3.4 % |

**Result.** (a): all 17 PASS, errors +1.81 % to +1.97 %. (b): all 17 FAIL at +5.76 %. As in Stage A the chain is 0.90 H by construction, so both numbers are almost the same for every pro; they test the anchor and the caps, not the player. The 17 stills put tracker nose-to-ankle at a median 0.8462 H (range 0.8226 to 0.8537), about 6 % under the anchor; this is the same open question for the Body Motion Engineer / PM as in Stage A (it applies to Alcaraz and Sinner too) and I did not change the anchor. The per-player information is in the last two columns: the raw clip chain runs -3.7 % to +11.5 % from the anchor (Kyrgios +11.5 %, Auger-Aliassime +10.8 % are the largest; Fils -3.7 % is the only negative), and thigh+shank is -5.6 % to +5.5 % from Drillis.

## Second witness: front-on 2D still (player_anatomy.json pixel points) vs the table (table length / H vs still length / stature)
Stills exist for 14 of the 17; none for Tiafoe, Auger-Aliassime, Lehecka. Recomputed this pass in `scripts/second_way_B.py`.

| pro (still conf.) | thigh | shank | trunk | shoulder |
|---|---|---|---|---|
| zverev (low) | 0.2409 vs 0.2393 (+0.7 %) | 0.2226 vs 0.223 (-0.2 %) | 0.3026 vs 0.2995 (+1.0 %) | 0.2036 vs 0.2015 (+1.0 %) |
| medvedev (medium) | 0.2498 vs 0.2234 (+11.8 %) | 0.2322 vs 0.231 (+0.5 %) | 0.3157 vs 0.2899 (+8.9 %) | 0.235 vs 0.1952 (+20.4 %) |
| cobolli (low) | 0.2407 vs 0.2154 (+11.7 %) | 0.2317 vs 0.1999 (+15.9 %) | 0.3108 vs 0.3005 (+3.4 %) | 0.124 vs 0.2205 (-43.8 %) |
| fils (low) | 0.2661 vs 0.2377 (+11.9 %) | 0.2519 vs 0.2144 (+17.5 %) | 0.3177 vs 0.293 (+8.4 %) | 0.2217 vs 0.198 (+12.0 %) |
| tiafoe | no still | | | |
| de-minaur (low) | 0.25 vs 0.2447 (+2.2 %) | 0.2313 vs 0.2269 (+1.9 %) | 0.3151 vs 0.3038 (+3.7 %) | 0.2061 vs 0.2065 (-0.2 %) |
| jodar (low) | 0.2421 vs 0.2261 (+7.1 %) | 0.2225 vs 0.2161 (+3.0 %) | 0.295 vs 0.3038 (-2.9 %) | 0.2054 vs 0.1942 (+5.7 %) |
| djokovic (low) | 0.2484 vs 0.2373 (+4.7 %) | 0.2364 vs 0.2192 (+7.9 %) | 0.3117 vs 0.3097 (+0.6 %) | 0.2314 vs 0.2065 (+12.1 %) |
| fritz (medium) | 0.2418 vs 0.2251 (+7.4 %) | 0.2378 vs 0.2348 (+1.2 %) | 0.3067 vs 0.2865 (+7.1 %) | 0.2048 vs 0.2115 (-3.2 %) |
| auger-aliassime | no still | | | |
| paul (low) | 0.2437 vs 0.2269 (+7.4 %) | 0.2373 vs 0.2278 (+4.2 %) | 0.3178 vs 0.313 (+1.5 %) | 0.183 vs 0.1901 (-3.7 %) |
| lehecka | no still | | | |
| mensik (low) | 0.2454 vs 0.2269 (+8.2 %) | 0.2263 vs 0.2228 (+1.6 %) | 0.3209 vs 0.3017 (+6.4 %) | 0.2072 vs 0.2026 (+2.3 %) |
| davidovich-fokina (medium) | 0.2382 vs 0.2267 (+5.1 %) | 0.2321 vs 0.2163 (+7.3 %) | 0.3189 vs 0.3025 (+5.4 %) | 0.1983 vs 0.2002 (-0.9 %) |
| nakashima (low) | 0.2564 vs 0.2196 (+16.7 %) | 0.2386 vs 0.2224 (+7.3 %) | 0.3187 vs 0.3042 (+4.7 %) | 0.1943 vs 0.2096 (-7.3 %) |
| federer (low) | 0.2452 vs 0.2214 (+10.7 %) | 0.2429 vs 0.2136 (+13.7 %) | 0.3139 vs 0.3004 (+4.5 %) | 0.2037 vs 0.2109 (-3.4 %) |
| kyrgios (medium) | 0.2454 vs 0.2245 (+9.3 %) | 0.2291 vs 0.2199 (+4.2 %) | 0.32 vs 0.3039 (+5.3 %) | 0.1916 vs 0.2081 (-7.9 %) |

Median absolute gap over the 14: thigh 7.8 %, shank 4.2 %, trunk 4.6 %, shoulder 4.7 %. The 3D table is usually longer than the standing still (the same direction as the 0.90-anchor finding). Single-pro disagreements to know about: **Cobolli shoulder -43.8 % and Medvedev shoulder +20.4 %** (low-n 3D shoulders, n=15 and 16, disagree with their stills), Nakashima thigh +16.7 %, Fils thigh/shank +12 %/+17.5 %, Federer shank +13.7 %. Zverev agrees within 1 % on all four (low-confidence still).

## For the Player Artist (head-to-body ratio and neck length, per pro)
Visible neck = chin to shoulder-joint line (player_anatomy.json). Skeleton neck = shoulder midpoint to nose tip, a 3D bone leaning forward by `neckNeutralDeg`; it is two to three times the visible neck, do not mix them.

| pro | head height | heads tall | visible neck | skeleton neck | label (head, visible neck) |
|---|---|---|---|---|---|
| zverev | 25.7 cm = 0.13 H | 7.69 | 10.3 cm = 0.052 H | 29.8 cm = 0.1507 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| medvedev | 27.3 cm = 0.138 H | 7.246 | 11.3 cm = 0.0571 H | 24.9 cm = 0.1256 H | head: MEASURED-2D medium still; neck: MEASURED-2D |
| cobolli | 23.8 cm = 0.13 H | 7.69 | 9.5 cm = 0.052 H | 25.1 cm = 0.1373 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| fils | 24.1 cm = 0.13 H | 7.69 | 9.6 cm = 0.052 H | 16.6 cm = 0.0897 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| tiafoe | 24.4 cm = 0.13 H | 7.69 | 9.8 cm = 0.052 H | 23.5 cm = 0.1248 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| de-minaur | 23.8 cm = 0.13 H | 7.69 | 9.5 cm = 0.052 H | 23.8 cm = 0.1299 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| jodar | 24.8 cm = 0.13 H | 7.69 | 9.9 cm = 0.052 H | 30.5 cm = 0.1598 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| djokovic | 24.4 cm = 0.13 H | 7.69 | 9.8 cm = 0.052 H | 26.3 cm = 0.14 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| fritz | 24.8 cm = 0.1265 H | 7.908 | 12.9 cm = 0.066 H | 28.1 cm = 0.1432 H | head: MEASURED-2D medium still; neck: MEASURED-2D |
| auger-aliassime | 25.1 cm = 0.13 H | 7.69 | 10 cm = 0.052 H | 29.7 cm = 0.1539 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| paul | 24.1 cm = 0.13 H | 7.69 | 9.6 cm = 0.052 H | 21.3 cm = 0.115 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| lehecka | 24.1 cm = 0.13 H | 7.69 | 9.6 cm = 0.052 H | 26.8 cm = 0.1449 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| mensik | 25.5 cm = 0.13 H | 7.69 | 10.2 cm = 0.052 H | 25.9 cm = 0.1319 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| davidovich-fokina | 22.4 cm = 0.1245 H | 8.034 | 10.7 cm = 0.0592 H | 21.4 cm = 0.119 H | head: MEASURED-2D medium still; neck: MEASURED-2D |
| nakashima | 24.4 cm = 0.13 H | 7.69 | 9.8 cm = 0.052 H | 28.9 cm = 0.1536 H | head: ratio SOURCED (Drillis 0.130 H / 0.052 H), value ESTIMATED; neck: ratio SOURCED, value ESTIMATED |
| federer | 24.9 cm = 0.1345 H | 7.433 | 10.8 cm = 0.0583 H | 24.5 cm = 0.1324 H | head: MEASURED-2D low still; neck: MEASURED-2D |
| kyrgios | 26.2 cm = 0.1359 H | 7.358 | 10.1 cm = 0.0523 H | 26.1 cm = 0.1353 H | head: MEASURED-2D medium still; neck: MEASURED-2D |

Skeleton neck = MEASURED-3D (or ESTIMATED where flagged) ratio × ESTIMATED k × SOURCED height. Where a pro's head and neck are "ratio SOURCED, value ESTIMATED" they are the same Drillis fraction for everyone (head 0.130 H, 7.69 heads tall, neck 0.052 H): they carry no individual difference, so the artist should not read a real head size into them. The full set including PR #42 neck length and width is in the JSON (`playerArtist`).

## Gaps and nulls
- 0.90 anchor vs 0.846 (open; same as Stage A). Trunk and legs 3D vs still gap (above).
- Shoulder: 6 pros ESTIMATED, 3 more MEASURED at n 8 to 12 (Djokovic n=8). Hand and foot are unstable for many pros.
- Fils: one clip, weak depth. Nakashima: ankle angle suspect. No still for Tiafoe, Auger-Aliassime, Lehecka (no second witness).
- pelvisM and radiiM are PR #42 formula values, ESTIMATED, no individual information beyond height and build.
- Cobolli, Jódar, Davidovich Fokina height questions (above). Federer and Nadal are career-end ATP figures.
- Handedness of the 17 is the roster flag only (by rule).

## Reproduce
`cd bone_tables && node --test tests/anatomy_bones.test.mjs` (Stage A and B together; read-only on the worktree). Build: `scripts/measure3d.mjs` (17 ids in `scripts/stageB_ids.txt`) → `scripts/build_stage.mjs B ...` → `scripts/gen_snippet.mjs`; second way `scripts/second_way_B.py`; last test run `scripts/test_result_B.txt`.

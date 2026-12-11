# Player Artist · log

No runs yet. The Player Artist writes here at the end of every run: what is done, open problems, and the exact next step.

## PM.8 · re-lock of the 3 segment-paint tests on the 0.87 skeleton
Task: HQ-20261207-001.PM.8  briefSeen: PM v1  Written: Dec 8, 2026, 6:53 AM ET (Indianapolis clock)
- r1 (local branch agent/player-artist-20261207-pm8, base main 2ab1abe): test-only re-lock, segment-paint 8/8; RETURNED by the manager (5 fixes).
- r2 (one amended commit on 2ab1abe): (1) frame 333 is locked like the others (thigh-over raw, held=false, gap 0.0005 m); (2) this LOG; (3) mutation wording corrected: disabling the hold fails re-locked tests 1 and 3 plus hold(); the thr-0 flicker test passes because it forces thr 0; (4) CHANGELOG time set to the Indianapolis clock (6:53 AM); (5) arm/torso pair: no overlap on topDown at f150–170, but it DOES overlap on slantRight at f150–158 (MEASURED gap 0.0851–0.0860 m, torso far, nothing held), none on 159–170.
- Open: the 4 remaining suite failures (incl. the src/body "r4 re-lock" test, which needs an ASSIGN). Next step: manager review of r2.

## PM.17b · capture draw through the CaptureCourt helper (Kyle's ruling A, my half)
Task: HQ-20261207-001.PM.17b  briefSeen: PM v1  Written: Dec 8, 2026, 4:34 PM ET (Indianapolis clock)
- Local commit on 17a r1 3132c484 (AMEND 4:03 PM: rebased from 27a026d3). index.html + src/players/segment-paint.js + tests/capture-draw.test.mjs; src/body untouched.
- W = packFrame(real frame) -> ported rules -> toCourt -> courtJoints(…, id); fitCapture is the only fitWorld caller; flipAt calls guardFlip; all racket/toss names from HANDEDNESS; tie-break wired (capture passed), hold exemption only for tieBreak+capture.
- G2 (main b573eed vs patch, 88 combos, 19,098 frames): max 0 m. G1 88/88. Mutants 13/13 red.
- Open: the tie-break makes 0 decisions in live cameras (MEASURED, broadcast and serve cam; only measured-depth clips pass a capture); BAD_TRANSFORM (capture-court.js) does not name the player. Next step: manager review of HANDIN-17b.

## PM.17b-r1 · suite locks for 2 surviving mutants, serve-motion grep declaration
Task: HQ-20261207-001.PM.17b-r1  briefSeen: PM v1  Written: Dec 8, 2026, 5:27 PM ET (Indianapolis clock)
- Separate commit on top of the full stack 27a026d→17a r1 3132c484→r2 01594d1→r3 5b6b229→17b 1704ec6 (the 17b commit restacked by the Engineer; my files identical to 2f5999ad).
- tests/capture-draw-locks.test.mjs (new): borrowBounce donor-mirror lock (independent donor reference) and motionFacing tossing-wrist lock.
- Test-only; index.html and src/* unchanged. Next step: manager review of HANDIN-17b-r1.

## Real bodies in the locker room (Ryan, Dec 10: "make them seem like real people with normal body structures")
Written: Dec 10, 2026, 8:11 PM ET (Indianapolis clock). Branch player-artist/real-bodies (base claude/power-lob-stretch).
- New `src/lockerroom/figure-paint.js` (FigurePaint): a gallery-scale pixel painter (own Uint32 grid, no anti-aliasing, painted once per dress, nothing per frame). It draws along the SAME GalleryPose joints (his bone table, his gallery pose: arms crossed, Fils arms hanging): tapered thighs (inner quad teardrop), kneecaps / knee crease, calves bulging in the upper third, slim ankles, crew socks, 3D shoes (Winter foot length 0.152 H x 1.06, breadth 0.055 H) seen a little from above so their length shows; one-piece shorts; a torso with trapezius slope, round deltoids, Winter chest 0.174 H, GAME-DESIGN waist 0.156 H, Winter hips 0.191 H; set-in short sleeves (or tank top / arm sleeves / Alcaraz's forearm sleeve); forearms tapering to the wrist, wristband as a band, skin hands with fingers and thumb; a neck; a head 0.130 H (Winter) with skull, cheekbones, jaw, chin, ears, eyes (white, iris, lid, brow), nose shade, lips; hair by texture (short, buzz, wavy, curly, coily, long) and every look (caps front/back with brim or strap, Sinner's oversized cap + flaring curls, bands, Nadal's tails, Alcaraz's hair over the band + beard, fringes, long sides). Cylinder shading lit from the upper left, 4 tones + outline per colour.
- Sizes: crown at his real height (MEASURED drawn tops = height + 1-3 cm hair for all 22, none clipped); limb radii from his gallery bone table (ESTIMATED per pro); torso widths x sqrt(BMI / roster median 22.63) (clamped 0.9-1.1); shoulders = joint half-spacing + 1.2 upper-arm radius, x1.04 / x0.96 for Grokbot's "broad" / "narrow" shoulders. All labelled in the file.
- index.html: ProPaint.figure paints with FigurePaint when it is loaded (gallery only); rosterBmiMedian(); script tag figure-paint.js?v=0.1.0. The match sprite, walk-on (ProPaint.drawAt) and serve inset are unchanged.
- Measured (fractions of H): Tien 1.80 m / 72 kg: 7.7 heads, crotch 0.468, shoulders 0.256, chest 0.184, waist 0.155, hips 0.189, thigh 0.098, calf 0.072, knee 0.056, ankle 0.032, neck width 0.064, shoe 0.161. Zverev 1.98 m / 89 kg: crotch 0.482, shoulders 0.269 (broad), chest 0.186, waist 0.156, hips 0.191, thigh 0.099, calf 0.073.
- Shots: agents/player-artist/shots/ (before-front-6pros.png, after-front-6pros.png, real-bodies-usopen-sinner.png, real-bodies-rg-nadal.png). Checked at 1024x768, 390x844, 844x390.
- Open: node tests not run here (no node on this Mac); figure-paint has no unit test yet. The turn is still the old flip between the back and front paintings (FigurePaint could paint intermediate yaws from GalleryPose's turn joints). Face is 4-tone pixel art at ~40 px head height; phones show it at half that.
- Next step: manager review; then a small test (every pro paints, drawn top = height + hair, no clipped pixel rows).

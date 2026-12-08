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

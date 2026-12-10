# Skills Coach · log

No runs yet. First version of `src/skills/skills.js` was written by Claude for Ryan (Oct 25): 8 skills, constant step per point, starting values for Sinner and Alcaraz. The Skills Coach writes here at the end of every run: what is done, open problems, and the exact next step.

## 2026-12-10 · Power drives and full-stretch gets (docs/plans/POWER-LOB-STRETCH-PLAN.md §2)
Branch `skills-coach/power-stretch` (on top of `claude/power-lob-stretch` with the POV Camera, Animator and Body Animator merges).

Done
- `src/skills/power-shots.js` (window.PowerShots: `rate`, `styleFor`, `plan`, plus `stretchLob`, `lunge`, `stats`, `table()`), loaded right after skills.js. The rate rule and the table of all 22 are in its header (GAME-DESIGN from the SOURCED style words + Strength/Control; Ryan's named highs/lows as floors/caps). Kyrgios 0.60 … De Minaur / Medvedev / Tien 0.15.
- index.html hooks: `lockStyle(sh)` (called in stepRally; once per incoming ball when contactETA ≤ 0.25 s) sets `p.strokeStyle` / `p.stretchReach` / `p.styleAt`; cleared 1.0 s after contact and at startRally. `stretchOf(p)` adds the stretch reach in contactETA and the hit rule. hitBall reads it into `shotStyle` (like `shotPosture`); planShot makes the power drive (full FLAT, + speedAdd, line or cross, deep, `sh.power`) or the stretch floater (11–15 m/s, arc 7–9.5, `sh.stretch`); a stretch lob goes through planHigh / LobView (`stretch: true`). Your picked route still wins over the power target (shotToTarget uses the power out chance). Desktop "POWER" callout; phones nothing. Works for you, the computer and the real Sinner.
- K = 0.5, SET_SPEED 0.25, ACE_SAVE 0.35 (was 0.5 in the main sim), OUT_MUL 1.25, stretch out × 1.5.

Measured (computer vs computer in the page, 200 points per pair, hard court, best of 5; seat 1 = the game's own AI; seat 0 = a JS bot that runs to sh.end like aiInput but without the AI's split boosts, so it is "set" less often: ~30 % vs ~78 %)
- Power per eligible rally ball, seat 1: Kyrgios 15.1 % (267/1763, 1 in 6.6), Sinner 15.4 %, Fils 14.0 %, Alcaraz 16.9 %, Shelton 14.9 %, Mensik 15.4 %, the real Sinner (hard AI) 21.1 %; De Minaur 5.6 % (1 in 18), Medvedev 3.9 % (1 in 26), Tien 5.0 % (1 in 20), Nakashima 4.8 % (1 in 21), Djokovic 5.3 % (1 in 19).
- Power speed (mean flight): high-rate pros 38–42 m/s vs their normal drive 27–29 (+11..13); counterpunchers 33–36 vs 25–27 (+8..9).
- Power in-rate: 86–94 % per pro over whole long rallies (tired players); fresh (stamina > 85) pooled ~91 % (57 shots). Analytic fresh and set: 93.6 %. Normal drives 93–96 %.
- Stretch: ~1–3 % of balls for the AI seat, more for the slower bot seat; speed ~11 m/s, 30–50 % lobs, ~75–85 % in; points that end on the stretch ball are mostly lost by the stretcher (20 of 94 won) — a get, not a weapon. 167 stretch returns of serve across 2622 serves in.
- Aces: would-be aces reachable at full stretch are saved ACE_SAVE of the time. Pooled (ACE_SAVE 0.5): 52 would-be aces, 21 saved, 31 aces / 2622 serves in (2.0 % → 1.2 %). Mensik serving to Djokovic, 400 points: off 16 / 403 (4.0 %); on with 0.35: 6 / 411 (1.5 %; 10 would-be, 4 saved). Ace counts are small and noisy; the causal cost per run is ~1 point.

Open problems
- The counterpunchers' rate floor (0.15) gives ~1 in 20 only because the AI is set ~78 % of the time; a human who stops more often will see more.
- In-rate of power drives in long rallies dips below 88 % for tired players (by design: fatigue raises every out chance).
- The sim harness lives only in the browser console (Node is not installed); a vm rig in `tests/` would make it repeatable.

Next step
- Put the sim into `tests/power-shots-rig.mjs` (vm, like split-step-rig) and re-measure ACE_SAVE over 2000 serves; then tune K per Ryan's feel after he plays it.

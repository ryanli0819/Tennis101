# Power drives, playable lobs and smashes, full-stretch gets, side-on motion, agent treats (Ryan, Dec 10 2026)

Ryan's order, in short:
1. **Power drive.** When a pro is at the ball on time and set, he has many options and a fair chance to rip a monster flat
   forehand or backhand (Kyrgios-style: flat face, the ball squashed, straight down the line or across). Every pro has his
   own small factor. It needs its own animation: the body moves differently from a normal stroke.
2. **Lobs and smashes.** You can't see a high lob against the sky, and its path and speed are badly designed. Make it the
   best experience: you see where the lob will land and can smash it hard. First person is nice but not required.
3. **Full stretch.** On impossible balls and great serves the receiver fully extends to barely get a piece of it; that is
   usually when the lob (or a floater) comes back.
4. **Motion standards.** Players don't always face the court: running across the court they turn side-on, and swings use
   open, semi-open and closed stances. Analyse the standards and make the motion follow them.
5. **Treats.** When Ryan loves a feature, the agent or team that built it gets a "treat", the incentive for agents and
   supervisors to do great work.

Rules for every agent (as `agents/_shared/RULES.md` and `docs/handoff/STANDING-RULES.md`):
- Label numbers MEASURED / SOURCED (URL) / GAME-DESIGN. Never invent a "measured" value. Left-handers: Shelton, Tien, Nadal only.
- Phones: no new on-screen text during play (callouts are desktop only). No buttons during play.
- Respect `prefers-reduced-motion`. Units: metres, seconds.
- Read only what your section names; don't re-read files you have already read. Keep `index.html` hooks small.
- Scoring rules never change. `main` must stay playable.
- Before you finish: run your section's checks in the game page (`python3 -m http.server 8101 --bind 127.0.0.1`, open it in a browser
  you can drive, or the vm harness in `tests/game-page-rig.mjs` if Node is available) and report the numbers.
- End by writing what you did, open problems and the exact next step in `agents/<name>/LOG.md`.

## The contract between the agents (do not change it without saying so in your report)

```
window.PowerShots (src/skills/power-shots.js, Skills Coach)
  PowerShots.rate(id)                 -> 0..1, the pro's power-drive tendency (GAME-DESIGN rule, written in the file)
  PowerShots.styleFor(i, p, sh, ctx)  -> "power" | "stretch" | null
        called ONCE per incoming ball when the stroke kind locks (strokeFK, 0.25 s before contact);
        ctx = { reach, need, onTime, set, isServe, posture }; the answer is stored on the body: p.strokeStyle
  PowerShots.plan(i, p, sh)           -> { speedAdd, flat, target: "line"|"cross", outMul } for a power drive

Body fields (pos[i]):
  p.strokeStyle  "power" | "stretch" | null   (set at kind lock, cleared after contact + 1.0 s)
  p.stretchReach metres beyond the normal reach the stretch used (0..), set with "stretch"

Stroke chain kinds (src/body/stroke-chain.js, Body Animator):
  "fhPower", "bhPower"       the power drive (both hands; one-handed for ONE_HANDED_BH pros)
  "fhStretch", "bhStretch"   the full-stretch get (lunge / near-split, arm and racket at full length)
  strokeFK(i, p) picks them from p.strokeStyle; everything else unchanged.

Shot fields (rally.shot / the planned shot):
  sh.power = true            a power drive (flat, fast; the Ball Physicist's FLAT system already handles the flight)
  sh.stretch = true          a ball got at full stretch (slow, high: a defensive lob or floater)
```

## 1. Body Animator: `fhPower`, `bhPower`, `fhStretch`, `bhStretch` (owns `src/body/`)
Read: `src/body/stroke-chain.js`, `src/body/test/stroke-chain.test.html`, `datasets/anatomy/movements/STROKES-REPORT.md`,
the `strokeFK` function in `index.html` (search `function strokeFK`).
- **Power drive** (GAME-DESIGN, after the report's film where it helps): deeper load (lower hips, longer coil: shoulders
  turned further past the hips), the racket drop lower, contact further in front, racket face square (flat, no low-to-high
  brush: the path is nearly level through contact), a big hip-then-shoulder release, follow-through across the body and
  finishing high over the opposite shoulder (forehand) or a long extension then high finish (backhand); the back foot
  comes off the ground and the body lands forward on the front foot (a small hop allowed). Timing keys earlier than the
  normal stroke (a bigger backswing needs more time).
- **Stretch** (GAME-DESIGN): a long last stride to the ball side (lunge, front knee deep, back leg straight, almost a
  split on clay), the trunk leaning out, the hitting arm and racket fully extended at shoulder height or lower, a short
  block/flick (no follow-through), then a recovery push back. Contact at the edge of reach: the hand target sits at the
  reach limit + `p.stretchReach`.
- All existing test limits still hold for the new kinds (exact bones, twist ≤ 30°, knee ≤ 137°, elbow ≤ 145°,
  joint speed limits, no racket in the trunk, no arm through the chest). Add the 4 kinds to the test sweep. ALL PASS.
- Hook in `strokeFK`: pick the kind from `p.strokeStyle` (keep the 0.25 s kind lock and the cross-fades).

## 2. Skills Coach: the power factor, when it fires, and the stretch rule (owns `src/skills/`)
Read: `planShot`, `shotOutChance`, `FLAT`, `MOMENTUM`, `LOB` and `hitBall` in `index.html` (search the names),
`src/skills/skills.js`, `src/skills/player-skills.js`, `datasets/players/<id>/serve.json` and `appearance.json` (style).
- `src/skills/power-shots.js` with the contract above. `rate(id)`: a written GAME-DESIGN rule per pro from his style words
  and Strength/Control (Kyrgios, Fils, Shelton, Alcaraz, Sinner high; counterpunchers low); range 0.15..0.6.
- **When it fires**: only when the player is set and on time (slow feet at contact, the ball inside a comfortable reach,
  not stretched, contact between ~0.7 and 1.6 m). Then the chance is `rate × quality` (quality from the existing `q`).
  You (the human) get it on the same terms, automatically; the computer the same. The real Sinner (hard AI) may use it.
- **The shot**: flat (use `FLAT`: full flat), +8..14 m/s over a normal drive (GAME-DESIGN), lands deep, down the line or
  across (`target`), out chance ×1.25 (still ≥ 88 % in when fresh and set). Desktop shows a short "POWER" callout like
  "FLAT"; phones show nothing.
- **Stretch rule**: `styleFor` returns "stretch" when the ball can only just be reached (needed reach beyond the comfort
  reach, or the player is late: the run time needed > time left) and on serves the receiver can barely reach (aces that
  are reachable at full stretch). Then the return is slow and high: a defensive lob most of the time when the opponent is
  at the net or the ball is deep, otherwise a floater; error chance higher. Use the existing `LOB` / `planHigh` paths;
  the lob's flight itself is the POV Camera agent's (section 3).
- Measure: in a simulated set (both computer players, 200 rallies) report how often power drives fire per pro (target:
  Kyrgios ~1 in 6 eligible balls, counterpunchers ~1 in 20), their speed, in-rate; how often stretch fires and its outcome.

## 3. First-Person Camera (POV Camera): lobs you can read and smash (owns `src/camera/`, new)
Read: `LOB`, `SMASH`, `planHigh`, `smashSpot`, `CAMS`, `updateCamera`, `drawBall`, `drawSmashAim`, `drawOwnArm` in `index.html`.
- **See it**: while a lob is in the air, its landing spot is marked on the court (a soft ring that tightens as the ball
  comes down; your colour), the ball gets a dark outline and a short trail against the sky so it never vanishes, and its
  ground shadow is drawn. Phones keep the ring (it is not text).
- **Path and speed**: rework `LOB` so a lob reads well and stays real: apex ~6.5–9 m, 1.8–2.4 s in the air, lands 0.5–3 m
  inside the baseline (GAME-DESIGN, say why in the file). Defensive lobs from a stretch are higher and slower.
- **Smash**: the smash cam (first person at your eyes) tilts to keep the ball in view all the way down; the horizon may
  drop (the far court can leave the frame while the ball is high, it comes back for contact). Aim as now (←↑→, flick,
  tap). A well-timed smash is fast (≥ 36 m/s) and almost always wins the point; a late one is weaker.
  If first person is hard to read, a high third-person "over the shoulder" view is fine; pick what reads best and say why.
- Measure: screenshots of a lob coming to you at 3 moments; the ball's on-screen contrast against the sky (luminance
  difference); in a sim, smash success on lobs that land inside the service boxes.

## 4. Animator: side-on running and the stance standards (owns `src/animation/`)
Read: `src/animation/run-cycle.js` and the gait/turn parts of `drawPlayer` in `index.html` (search `Anim.frame`, `yaw`).
- Write `datasets/anatomy/movements/MOTION-STANDARDS.md` (SOURCED where a coaching or biomechanics page says it): how pros
  move across the baseline (crossover step, side shuffle, running side-on with hips and shoulders turned to the
  direction of travel, the turn-back recovery step), and the stances (open, semi-open, closed, neutral; which strokes
  and situations use which), with links. Then list what the game does differently today.
- Make the gait follow it: moving across the court over ~2 m the body turns side-on toward the direction of travel
  (hips and shoulders, not just the feet), squares back up as he plants; short moves stay a shuffle facing the net;
  backpedal vs turn-and-run for deep balls. The stroke chain gets a `stance` hint ("open" | "semi" | "closed") the Body
  Animator can read later (`Anim.stanceFor(p, ballSide, time)`), documented in the file.
- Measure: in the vm or the page, sample 100 cross-court runs: share of frames side-on during the run, no flicker
  between kinds (no more than 2 kind changes per run), and the existing animation tests still pass.

## 5. Command Center: treats (owns `agents/command-center/`, `agents/treats.json`, `tools/treats/`)
Read: `agents/README.md`, `agents/agents.json`, `agents/supervisors.json`, `agents/_shared/RULES.md`, `agents/dashboard.html`.
- `agents/treats.json`: a ledger. Each treat: `{ id, date, to: agent name or supervisor team, for: what Ryan loved (his
  words), size: "treat" | "big treat" | "golden racket", given_by: "ryanli0819", commit or PR }`.
- `tools/treats/give.py "<agent or team>" "<what Ryan loved>" [--size big]`: appends a treat (validates the name against
  agents.json / supervisors.json; a team treat counts for every member and for the supervisor), prints the new totals.
  `tools/treats/board.py`: the leaderboard (agents and teams).
- What a treat buys (the incentive, write it in `agents/_shared/RULES.md` and each supervisor brief): the agent with the
  most treats this week picks the next task from the backlog first; a "golden racket" (3 treats on one feature) puts the
  agent's name in the game's credits (`src/guide/` how-it-was-built page, as a pull request by the Guide Writer); teams
  with the most treats get a higher run effort the next night (`agents.json` `effort`). Every agent reads its treats at the
  start of a run (`agents/<name>/LOG.md` header line written by give.py).
- Show it: a "Treats" panel in `agents/dashboard.html` (and a note in `tools/command-center/SYNC.md` for the HQ artifact).
- CLAUDE.md line: when Ryan says he loves a feature, Claude runs `give.py` for the agent or team that built it.
- Check: give 2 sample treats in a dry run (`--dry-run`), show the board output; nothing written for real.

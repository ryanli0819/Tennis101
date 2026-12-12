# Motion standards: moving across the baseline, and stances (Animator, Dec 10 2026)

Ryan (Dec 10): "analyze more standards of motion, for example running across the court facing to a side of the
court instead of facing into the court at all times, the same with the swing."

Labels: **SOURCED** = a coaching or research page says it (link given; most are coaching pages, i.e. expert
opinion, not lab data). **GAME-DESIGN** = our choice for the game. Nothing here is MEASURED from film by us;
the one film observation is quoted from `STROKES-REPORT.md` (Biomechanics Coach).

## 1. How pros move along the baseline

| # | Standard | Label / source |
|---|---|---|
| M1 | Most tennis movement is lateral: a hand-notation study of 8 men at the 2003 French Open found 72 % lateral, 17 % forward, 8 % backward, 3 % diagonal (the paper that quotes it flags the citation and the method's limits). | SOURCED: Lester et al. 2023, J Sports Sci Med 22:133, https://www.jssm.org/jssm-22-133.xml-Fulltext |
| M2 | The split step comes before every opponent shot; the first step follows it. | SOURCED: https://www.sportplan.net/drills/Tennis/trends/movement-footwork-foundation-2025-04.jsp |
| M3 | First step: an open / pivot step or a drop ("gravity") step: the hips turn and the outside leg drops so the body falls toward the ball; the crossover follows. Evidence that one first step is faster than another is thin (a 2001 study compared jab, pivot and gravity steps; we could not read its results). | SOURCED (coaching): https://henryphamduc.github.io/tennis-wiki-en/technique/first-step-mechanics/ , https://us.humankinetics.com/blogs/excerpt/major-movements ; study: https://ojs.ub.uni-konstanz.de/cpa/article/view/3761/3483 |
| M4 | Crossover footwork is "the quickest, most commonly used lateral footwork pattern" in pro tennis for getting to the ball; a crossover step is often the first step after a change of direction along the baseline. | SOURCED: Pat Dougherty, https://www.tennisplayer.net/category/footwork/pat_dougherty/lateral_and_forward_movement/lateral_and_forward_movement.html/ ; Kovacs, https://www.lta.org.uk/siteassets/coach-hub/resources/off-court/mark-kovacs-movement.pdf |
| M5 | Shuffle (side steps, square to the net) when the ball is only a step or two away; run / cross over for longer distances. | SOURCED: Dougherty (above); https://www.playyourcourt.com/news/improve-tennis-footwork/ |
| M6 | On a long run to a wide ball the player turns sideways and runs (hips and shoulders turned to the direction of travel), but has to arrive able to set up the stroke, so the last steps are adjustment steps. | SOURCED: Dougherty (above, preview text); HEAD baseline drill: cross step + side/split step is the efficient way across, https://www.head.com/en/rs/stories/footwork-drills |
| M7 | Recovery: crossover step to cover ground while the chest stays toward the net, then side steps into the split step; the crossback step when inside the court with the recovery point behind; pulled past the doubles line: turn and run first, then shuffle. | SOURCED: https://columbiaassociation.org/blog/racquet-sports/tennis/recovery-footwork-101/ ; https://www.playyourcourt.com/news/improve-tennis-footwork/ |
| M8 | Deep balls and lobs: don't backpedal far; pivot (drop step) and run back, opening the hips first; the drop step is used by most pros. | SOURCED: https://www.sportplan.net/drills/Tennis/Movement/Drop-Step-DropStep.jsp ; https://tennisone.tennisplayer.net/club/lessons/eng/backfoot/hit.php |
| M9 | While running side-on the head stays on the ball (the eyes track the incoming ball). | GAME-DESIGN (common coaching cue; no single page quoted) |

## 2. Stances

| Stance | Feet | Strokes and situations | Label / source |
|---|---|---|---|
| Open | Feet parallel to the baseline, shoulders still turned on the backswing | Forehands mostly; rushed balls, fast or high balls, wide balls, deep in the court, defence; two-handed backhands when rushed or wide | SOURCED: https://tennisinstruction.com/tennis-stances ; https://www.active.com/tennis/articles/when-to-use-an-open-stance-groundstroke |
| Semi-open | Feet diagonal, back foot loaded | The main pro forehand stance when there is time; also two-handed backhands (Agassi) | SOURCED: https://tennisinstruction.com/tennis-stances ; https://henryphamduc.github.io/tennis-wiki-en/technique/forehand-stance-selection/ |
| Neutral (square) | Front foot steps toward the net, feet in line with the target | Stepping in to a short or low ball, approach shots (run through the shot), volleys; the forehand on a low ball or on the rise | SOURCED: https://tennisinstruction.com/tennis-stances ; https://www.tennisplayer.net/article/the-two-handed-backhand-the-hitting-stances/ (preview) |
| Closed | Front foot steps across the target line | Mainly backhands (one-handed especially; slices); running backhands when forced wide; rarely on the forehand | SOURCED: https://tennisinstruction.com/tennis-stances ; https://henryphamduc.github.io/tennis-wiki-en/technique/stance-biomechanics-neutral%2C-open%2C-and-closed/ |
| Film | Forehands open or semi-open in all 6 takes; Alcaraz's backhand steps in neutral, Shelton's backhand open on the run | SOURCED (our own film notes): `STROKES-REPORT.md` line 38 |

## 3. What the game does today vs the standard

| Topic | Before (v0.12) | Standard | Now (run-cycle v0.13.2) |
|---|---|---|---|
| Short lateral move | `shuffle` below 62 % of top speed | M5: shuffle for a step or two | `shuffle` for runs under 2 m (covered + still to go), square to the net |
| Long lateral move | `siderun` above 62 % of top speed: chosen by speed, not distance; a long run that slows flips back | M4, M6: cross over and run side-on | `siderun` when the run is ≥ 2 m, from the first step (crossover); turn ±0.9 (hips and shoulders), eased at 8/s (~0.37 s) |
| Arrival | the body turns forward only when the speed drops | M6: adjustment steps, square up to set the stance | squares up (back to `shuffle`) when < 0.55 m are left, or < 0.32 s with < 1.5 m left; no second side-on turn in the same run unless ≥ 1.8 m are left |
| Head | turns fully with the body (profile) | M9 | the head keeps 35 % of the body turn: it stays turned back to the ball (`A.headTurn`) |
| Deep ball | always `backpedal` | M8: drop step, turn and run | `droprun` for backward runs ≥ 2 m: the depth stride with the feet in one line and the body turned 0.7 toward the ball's side; short moves stay a backpedal |
| Recovery (no ball coming) | speed rule | M7 | only a clear sprint (≥ 62 % of top speed, ≥ 0.5 m covered) turns side-on; otherwise a shuffle |
| Flicker | speed threshold only, no memory | — | the run keeps one state: enter and exit thresholds differ; lateral vs depth needs 1.2× to start and 0.85× to stay |
| Stance | none (the stroke chain has one stance per kind) | section 2 | `Anim.stanceFor(p, ballSide, timeToContact, opts)` returns `open` / `semi` / `neutral` / `closed`, for the Body Animator to read later (not wired yet) |

### `Anim.stanceFor(p, ballSide, timeToContact, opts)`
`ballSide`: `"fh"` / `"bh"` or a number (> 0 forehand). `opts`: `{ top, oneHanded, slice, forward, wide }`.
The situations come from section 2; the thresholds are GAME-DESIGN:
- Forehand: rushed (< 0.35 s), wide (> 0.25 m beyond a comfortable reach) or sprinting sideways (> 0.6 × top speed) → `open`;
  stepping in (≥ 1.5 m/s toward the net) → `neutral`; otherwise → `semi`.
- Backhand: slice or one-handed → `closed` (a rushed two-handed slice under 0.25 s → `open`); rushed (< 0.35 s) or wide
  (> 0.35 m) → `open`; on the run sideways with time → `closed`; otherwise → `neutral`.

### Thresholds (`Anim.SIDE`, all GAME-DESIGN)
`enter` 2.0 m, `minLeft` 0.9 m, `minSpeed` 0.6 m/s, `exitLeft` 0.55 m, `exitT` 0.32 s, `lateLeft` 1.5 m, `exitSpeed` 1.1 m/s, `reenter` 1.8 m,
`turn` 0.9, `dropTurn` 0.7, `head` 0.35, `noGoalSpeed` 0.62 × top, `noGoalCovered` 0.5 m. The goal (the ball's end point
and the time to contact) comes from `animGoal(i)` in `index.html`.

## 4. Open questions
- Measure the share of crossover vs shuffle steps and the distance where pros switch, from film (Footage Scout clips).
- The stroke chain does not read `stanceFor` yet (Body Animator).
- A real crossover stride (the trail leg crossing in front) is not drawn: the side run shows a profile stride.

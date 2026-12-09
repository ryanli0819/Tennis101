# Tennis101 — instructions for Claude Code

## What this game is
A tennis game for phone, tablet, PC and console where the player plays **in a real pro's shoes**. Each pro's real body (height, weight, arm span, strength, speed) drives how they move, reach, serve and tire. No automated movement, no "animation lock" that carries the player to the ball, no stamina that refills every point. Every physical trait is a trade-off the player can feel, never just a bigger number.

Visual style: pixel art ("pixelized"). Long-term camera goal: first-person view at the pro's real eye height.

## Build order (from Ryan's notebook)
1. **Match screen + scoreboard** ← done in `index.html`
2. Footsteps (player-controlled movement, split-step, momentum, can be wrong-footed) ← done (first pass)
3. Positioning
4. Ball hitting (timing, contact point relative to the body)
5. Returns (read the serve; a wrong guess costs you)
6. Rally
7. Volleys
8. Home page ← first version done: `src/start/flow.js` (Welcome → Match → Court → Locker room), Ryan moved it up

Real physics engine covers three things: **ball** (spin, speed, bounce), **players** (body-driven movement and reach), **courts** (surface changes bounce and footing).

Player trait mapping:
- Height → reach length, stride length, serve angle (taller = steeper serve, different bounce), and camera eye height in first-person.
- Weight → speed / acceleration / change of direction.
- Play style → "hardcore" (aggressive) or "wise" (smarter placement); spin/control focus or power focus.

## Current file: `index.html` (single self-contained page, no build step)
Sections in the script, top to bottom:
1. `PLAYERS` — index 0 = **Jannik Sinner** (user's side, near court, 1.91 m, ITA), index 1 = **Carlos Alcaraz** (opponent, far court, 1.83 m, ESP). Sprite height is scaled from `heightM`. Keep these as the single source of truth for player data.
2. **Scoring engine** (pure state, no drawing): `freshState`, `awardPoint`, `finishGame`, `finishSet`, `pointLabels`, `umpireCall`. Do not mix rendering into these functions.
3. `renderScore` — builds the scoreboard DOM from state.
4. Court + camera — `proj(x, y, z)` maps court metres to screen. Court coords: x left/right, y along court (near baseline −11.885, far baseline +11.885, net at 0), z height. Everything is drawn into a low-res buffer (`buf`) and scaled up with smoothing off for the pixel look.
5. **Footwork** — `bodyStats` turns height/weight into `BODY[i]` (top speed, first-step accel, brake, reach, stamina drain). `moveBody` is the one physics step for both players (accel toward the wanted velocity, the higher brake rate when fighting momentum, tiredness scales speed and accel). `splitStep` / `gradeSplit`: a 0.22 s hop; landing within ±0.07 s of the opponent's contact = PERFECT (1.8× first step), ±0.16 s = GOOD (1.45×), otherwise EARLY/LATE and you just lost time in the air. WRONG-FOOTED shows when you are running the wrong way at contact. Alcaraz is driven by `aiInput` through the same physics (reaction delay, brakes to stop on target).
6. **Point flow** (`startRally`, `stepRally`, `hitBall`, `planShot`, `endPoint`). Ball flight is still a scripted arc (no physics yet). Contact is **placeholder hitting**: you hit automatically if the ball comes within your reach ring, at the ideal point or as it starts to pass you. Shot quality `q` rewards being set (slow feet, ball not at full stretch); error chance rises with stretch and tiredness. Out ball → point to receiver; ball bounces twice → point to hitter. Stamina only partly recovers between points (35%, changeover 65%, set break 80%) and its ceiling (`cap`) slowly drops with effort. Keep the hook `awardPoint(winner)` → `afterPoint()`.
7. Main loop `frame` — draws the court and stadium on the pixel buffer, then the actors (far player → net → reach ring → near player, ball sorted by y) on the 2× actor layer (`abuf`, `AS`), then `renderHud` (a slim stamina strip top-left; messages pop up above the buttons). No name tags over players and no height/weight box (Ryan's call).
8. UI wiring — buttons, keys, drag-to-move stick.

## Players, skills and the start flow
- `ROSTER` in `index.html` lists the pros. `choosePlayers(id)` puts your pick in `PLAYERS[0]` (near court), and the other pro in `PLAYERS[1]`. `BODY[i] = applySkills(bodyStats(P), getSkills(P.id))`.
- Skill points: `src/skills/skills.js` (8 skills, 1–20, 10 = neutral, a constant step per point). The locker room is `src/lockerroom/lockerroom.js`; the start flow is `src/start/flow.js`.
- Volleys: the ball can be hit before it bounces once it's on your side and inside your reach (`Net play` widens it). Serves must bounce.

## Data, motion capture and presentation
- Every pro serves his own way: `src/serve/motion/<id>-serve.js` (`servesOf(i)`, `motionFor(i, no)`, `stepMotion(i, dt)`), near or far. Alcaraz's 1st serve is captured from Ryan's clips (`export_motion.py` → `PLAYERS`, after `pick_server.py`); his 2nd is still hand-keyed (`datasets/serves/alcaraz/keyframes.json`). While you receive, a serve-cam inset (`drawServeInset`) shows the opponent's whole motion.
- `src/serve/motion/sinner-serve.js`: Sinner's real serve, generated by `datasets/serves/tools/export_motion.py` from the cleaned front clip. When Sinner serves, `stepMotion()` plays it, and `drawCapturedFigure()` draws him on those joints. Never edit the generated file by hand. Notes for the agents are in `src/serve/motion/MOTION_NOTES.md`.
- Racket: `racketPose(i, p, ago)` in `index.html` (Racket Coach) times each swing by the time until contact and joins poses with `poseTrack` (Catmull-Rom). Slice: racket top from ~2 o'clock to `SLICE_END[id]` (Sinner 4, Alcaraz 5) with shoulder tilt; a slice ball is ~half a drive's speed. Players and rackets are on the actor layer at `AS = 3`.
- Bodies: arms are drawn in depth order (`drawArms`: a hand in front of the body is hidden by the torso when seen from behind); the receiver drops into a low return stance (`p.receiving`, Anim kind `receive`, `bend`); the bounce routine moves the bouncing arm. Biomechanics Coach: `datasets/anatomy/`. New media: drop it in `datasets/inbox/` and run `tools/intake/intake.py`.
- Style from video: `datasets/players/<id>/style.json` (look, forehand, backhand, running, each observation with its video and time), written by the `watch-tennis-video` skill (`.claude/skills/watch-tennis-video/`): it watches YouTube in the hidden built-in browser frame by frame, never downloads. Done so far: Alcaraz, Ruud, Shelton (Paris 2026).
- Looks: `datasets/players/<id>/appearance.json` (Appearance Scout) for all top-20 players: signature look + how to exaggerate it, outfits for Wimbledon / US Open / clay, personality. In game: `ROSTER[].look` (`drawSignature`, `sigHead`): Sinner `cap-curls` (oversized cap, flaring ginger curls), Alcaraz `long-band` (long hair, white hairband, beard; black arm sleeve and grey-fade top at the US Open). Photos and video stay local.
- `datasets/footage/top20.json` (Footage Scout): links and time ranges for the live ATP top 20's serves, forehands and backhands. Video clips go in `datasets/video/<player>/<stroke>/` and stay local (git-ignored). Never commit video.
- `data/`: SQLite copy of the project's data (`schema.sql` is annotated). Rebuild it with `python3 -I data/build_db.py`, then run `python3 -I data/run_queries.py`.
- `agents/agents.json` + `agents/dashboard.html`: the agent registry and the live team view.
- `presentation/`: the interview deck, SQL explorer, talking points, and the annotated code tour (`CODE_TOUR.md`).

## Local agent pipeline
`source tools/pipeline/cwork.zsh` → `cwork` runs the agent team locally, stage by stage (order and effort from `agents/agents.json` via `tools/pipeline/stages.py`), each agent in `.worktrees/<name>` on `agent/<name>`. See `tools/pipeline/README.md`.

## Scoring rules (must stay exactly like this)
- Points in a game: **0 (said "love"), 15, 30, 40**. The board shows `0`; the umpire call line says `LOVE`.
- 40–40 is **DEUCE**. Next point gives advantage: **AD IN** if the server leads, **AD OUT** if the receiver leads. The player with advantage shows `AD` (highlighted ball-yellow), the other shows blank. Winning the next point after AD wins the game; losing it returns to DEUCE.
- Game is won at 4+ points with a 2-point lead.
- **Set**: first to 6 games with a 2-game lead (6–0 … 6–4, or 7–5). At **6–6** a tiebreak is played.
- **Tiebreak**: first to **7** or **10** (user picks before the match), win by 2. Tiebreak score shows as plain numbers. Set records as 7–6 with the loser's tiebreak points as a superscript (e.g. 7–6⁵).
- **Match**: user picks **3 sets (first to win 2)** or **5 sets (first to win 3)**.
- **Serve rotation**: server alternates every game. In a tiebreak, the player due to serve serves point 1, then serve changes after point 1 and every 2 points after. The player who received the first tiebreak point serves the first game of the next set.
- Deuce/ad court: even number of points played in the game (or tiebreak) → server stands on the deuce (right) side; odd → ad side. Near player's right is +x, far player's right is −x.
- Umpire call says the **server's score first** ("30–15", "15 ALL", "LOVE ALL").

## Scoreboard layout (must stay like this)
Ryan's decision (Nov 30, replaces the Nov 18 top strip): a **compact board in the top-left corner**, sized with the screen, that never covers the court, the players or the ball and takes no taps.
- Fixed top-left (6 px in from the safe area), text size `--sb` = `clamp(9px, 0.9vw + 0.35vh, 14px)` (≈ 86×41 px on a phone, ≈ 164×63 px on a 1280×800 desktop). `pointer-events: none`; text can't be selected. Stamina bars sit just under it.
- A small header line (`SET n` or `TIEBREAK · FIRST TO 7/10` in ball-yellow, `BEST OF 3/5`, and on larger screens the umpire call), then one row per player: serve dot (only next to the current server), colour stripe, surname, one cell per finished set (winner's games bright, loser's dim; tiebreak score as a superscript), current-set games (shaded), current points (light chip; `AD` in ball-yellow).
- Phones and screens ≤ 900 px: short words (`TB 7`, `BO3`), no umpire call. The full score is always in the `aria-label` (`aria-live="polite"`).
- During a point the backing darkens (`.live`) instead of fading out.

## Controls (temporary, for testing until real gameplay exists)
- Points serve **by themselves**: ~4 s after a point (`BETWEEN_POINTS`), with a 2 s READY countdown; 2.5 s after a fault or let. No key starts a point.
- Every serve: GET SET (~1 s, position) → the bounce routine (2 bounces; Sinner's 1st serve uses his real routine frames) → windup → contact; the camera moves close behind the server (serve cam) so the whole windup shows. Every serve is a **flat, slice or kick** (see Serve types below). `planServe` decides fault / net / let / ace; `ACE_CHANCE` stores the ace probability (perfect spot + receiver on the wrong side). Second serves use Sinner's real 2nd-serve motion.
- **Serve types** (Ryan, Dec 6; `SERVE_KIND`, `pickServeKind`, `serveSpeed`, `TOSS_BY_KIND`, `serveKindReach` in index.html): each serve is flat, slice or kick, picked at `startRally` from the server's own mix (`rally.serveKind`, sent online in the `serve` message; `sv.kind` rides in the shot JSON).
  - Data: `datasets/players/<id>/serve.json` (SOURCED average 1st / 2nd serve speeds for 15 of 22 pros, null with the reason for the rest; GAME-DESIGN mix by a written rule; form where a source exists), generated with `src/serve/serve-types.js` by `python3 -I datasets/serves/tools/serve_types.py`. Edit the table in that script, never the outputs.
  - Flight: speed = the pro's radar average × the type × `SERVE_FLIGHT_K` 0.76 (+ the Serve skill's part only; pros without a source keep the old body speed). Flat ≈ +4 %, lowest arc and bounce (~1.0 m), skids. Slice ≈ −7 %, bends the way his swing sweeps (a right-hander's to his left) and keeps going after the bounce (~0.65 m). Kick: high over the net (~1.55 m), bends a little one way, then jumps the other way (~0.75 m, toward a right-handed receiver's backhand from a right-hander) and up (~2 m on hard). A taller server bounces a bit higher; the surface still scales the bounce.
  - Per pro (GAME-DESIGN, Ryan): Nadal's slice and kick break ×1.6 and he never serves a flat 2nd; Kyrgios is 70 % flat, kicks 5–10 %, and his flat bounces ×0.8 (~0.8 m).
  - Form: the toss and hitting arm move per type (flat in front, slice out to the racket side, kick behind and over the head, back arched), eased in from the trophy; the clips stay untouched. Desktop shows `KICK SERVE` etc. when you receive; phones show nothing.
- **Phones** (`PHONE`: touch screen or ≤ 760 px wide; Ryan, Nov 30): no small subtitles or lines during play: no toasts, callouts, line under READY, serve-cam caption, or shot-route path lines (the route target markers stay).
- **Movement response** (Ryan, Nov 30: too laggy): `bodyStats` accel 23 / brake 30 (÷ weight, height factor as before) → ~0.25 s to full speed, ~0.2 s to stop, ~0.45 s to turn round; touch stick full at a 28 px drag with a 4 px dead zone (× screen scale, oval, curved: see Phone feel); pose cross-fade 0.1 s.
- **Close to the ball, slow down** (Ryan, Nov 30: `nearBallSlow`, `NEAR_BALL`): while a ball comes to you, your top speed eases from full (2 m out from a comfortable hitting spot near `sh.end`) to 35 % at that spot, never below 1.25× the speed you need to make it in time; it only caps speed, never moves you. In a simulated late-release player it cut running past the ball from 5 to 0 and raised hits from 40 % to 50 %.
- **Shot accuracy ≥ 90 % fresh for every pro** (Ryan, Dec 1: `shotOutChance`, `OUT_BASE`): out chance = corner 7 % / mid 5 % / centre 3.5 %, ×0.8 well set … ×1.4 at full stretch, Control a small ±. Fresh, corners land in 90–95 % for all 22. **Tiredness** (fatigue = 1 − stamina/100): out chance ×(1 + 1.2 × fatigue) (corners ~85–91 % at half stamina, ~80–89 % near empty), shots and serves up to 12 % slower (`legs` in planShot), and running speed/acceleration down to 62 % (`tire` in moveBody). `ShotRoutes.sampleLanding` takes the game's out chance as its 5th argument; err still sets the scatter.
- **Momentum and the flat line drive** (Ryan, Dec 4: `MOMENTUM`, `FLAT`, `shotMomentum`, `flatAt` in index.html; GAME-DESIGN, to be tuned from the Biomechanics Coach's film task `agents/biomechanics-coach/tasks/strokes-film.md`):
  - **Momentum.** Your speed toward the target at contact adds `1.1 ×` that speed `× √(kg/75)` m/s to the shot, capped at +6. Moving away from the target takes up to 2 m/s off. Running fast still lowers `q`, so a running shot is faster but less accurate.
  - **Flat drive.** A ball met above 1.1 m flattens gradually; at 1.8 m it is fully flat. The arc shrinks toward the straight line from contact to bounce, but always clears the tape (≥ 1.07 m over the net). At full flat the shot is +7 m/s, bends less, bounces 60 % lower and skids 30 % faster. Its out chance is × (1 + 0.3 × flat), so it is still ≥ 93 % in when fresh and well set. A "FLAT" callout shows on desktop.
  - Slices and serves are never flattened.
- **Full-body stroke chain** (Ryan, Dec 5: "not a single glitch"; `src/body/stroke-chain.js`, `strokeFK` in index.html):
  - One jointed skeleton per stroke: feet → knees → hips → chest → shoulders → elbows → wrists → racket. Kinds: `fh`, `bh2`, `bh1` (`ONE_HANDED_BH`: Federer, Tsitsipas), `slice` / `fhSlice`, `smash`, `fhLob` / `bhLob`. Keys are timed from film (`datasets/anatomy/movements/STROKES-REPORT.md`); joint limits from `datasets/anatomy/joints.json`; bone lengths from Winter's segment table, scaled to the sprite's height (`visHeight`).
  - Elbows: each key's bend is carried to the current arm line (parallel transport) and splined as an angle, so an elbow can't flip. Arms use a soft reach (no snap from locked to bent). Very low or high balls get a slightly longer follow-through.
  - `strokeFK(i, p)` runs from 1.05 s before contact (timed by `contactETA`, the ball's own path) to 1.0 s after. The kind locks 0.25 s before contact; every restart or change of mind cross-fades from the pose on screen; the blend weight eases in and out. drawPlayer blends the sprite toward it: legs (only while nearly planted), hips and shorts (hip yaw), jersey sheared from hip centre to shoulder centre (chest yaw), shoulders, elbows, hands, racket, head on the neck.
  - Tests: `src/body/test/stroke-chain.test.html` (every kind × 3 heights × both hands × 5 contact heights + blends at 240 Hz: exact bones, twist ≤ 30°, knee ≤ 137°, elbow ≤ 145°, joints ≤ 22 m/s × H/1.85, racket never in the trunk, no arm through the chest: depth ≤ 0.3 in an elliptic chest 0.09 H × 0.06 H). Must read ALL PASS. In-game sims (120 rallies: Sinner, Shelton left-handed, Federer one-handed): joints ≤ 21 m/s, blend weight ≤ 0.2 per frame.
  - Arms never pass through the body: a forehand ↔ backhand change of mind swings the hands (and racket) round the FRONT of the chest (`mix`), a hand target inside the chest is pushed to its surface (`handOut`), and an elbow that would go in turns out round the shoulder→hand line (`armOut`).
  - Review: `agents/biomechanics-coach/reviews/stroke-chain-review.md` (Biomechanics Coach).
- **Posture, lob and smash** (Ryan, Dec 5; `LOB`, `SMASH`, `shotPosture`, `planHigh`, `smashSpot` in index.html; GAME-DESIGN):
  - Posture 0 (set) … 1 (stretched, rushed, deep behind the baseline): a defensive drive is up to 3 m/s slower and its arc up to 1.5× higher.
  - Lob: chance 0.35 × posture (+0.25 × posture if the opponent is at the net); apex ~8–10 m, 2.2–2.7 s in the air, deep, high bounce. The real Sinner (hard AI) and your own route picks never lob.
  - Smash: any ball coming down between 1.85 m and your overhead reach (1.25 × height + 0.55 m racket, ESTIMATED), out of the air or off a high bounce. Fast (~33–42 m/s), steep, clears the tape, big bounce. The computer runs under a lob to `smashSpot`.
  - **Smash cam**: a lob coming to you switches to first person at your eyes (`CAMS.smash`, tilted up but capped so the far court stays in view). You see your own arm and racket (`drawOwnArm`), aim with ←↑→, a flick, or a tap on the court (`smashAim`, yellow cross), and watch your smash go down; back to the broadcast camera 0.45 s after contact.
- **How to play** (Ryan, Dec 7: few words, big letters; `src/hud/how-to-play.js`, `HowToPlay.open()`): every step of a match (start, move, serve, rally, net, smash, pause, play a friend) with big keycaps; Keys / Touch views (touch screens open on Touch). Opened from the welcome page and the pause overlay. Keep it in step with the key handler and the gestures.
- **No on-screen buttons or selectable text during play** (Ryan, Nov 18). Buttons exist only on the pause overlay, the game-over screen and the start flow / locker room. During play the court and HUD have `user-select: none` and `-webkit-touch-callout: none`.
- **E** held as you hit (or a sideways flick on touch, which arms one slice) = **slice / drop shot**: short, low and slow, so your opponent must come forward. `setSliceArmed(on)` is the only writer of the armed slice; it disarms after one shot and the reach ring turns white while armed.
- **Esc**, or a **two-finger tap** on touch, = pause (Resume / New match on the overlay; focus goes to Resume). Two fingers land within 0.25 s, move < 10 px and lift within 0.45 s (`src/hud/pause-tap.js`); it never moves your player. Exit buttons only on side screens (locker room ✕ Exit, help Close) — none on the welcome page or during a match (Ryan's rule).
- **Space** (touch: a short **flick down**) = slide in the direction you're moving (clay ~2.4 m, hard ~1.6 m, grass ~1.3 m; Agility adds a little; stamina cost, short recovery, cooldown).
- **WASD** (W forward toward the net, S back, A left, D right) or drag on the court (touch): move your player — always, including walking to your serving spot during GET SET (the server is held to the legal area behind the baseline). Speed comes from the body + the Speed skill.
- **Arrow keys** or click/tap the service box: aim your serve. **V**: serve cam ↔ first person.
- **Shot routes** (`src/controls/route-pick.js`, `openRoutes` / `syncRoutes`, `drawRoutes` / `drawCompass`): while a ball comes to you (from the opponent's contact to yours), the 2–4 routes from `routesFor(routeCtx(0, shot))` (Ball Physicist, `src/ball/routes.js`) are drawn; they are recomputed only when your forehand/backhand side flips (routeCtx's own side; the dead band `ROUTE_TUNE.sideHyst` is 0 = off, by measurement) or slice is armed / E pressed, never at contact. Pick with a flick up-left / up / up-right (touch) or ← ↑ → (only during that window; one pick per press; ↓ = back to default). Nothing picked = the center route. At your contact `shotToTarget` sends the ball there (`planShot(…, aim)`); the computer and every serve keep the random `planShot`.
- Past the service line toward the net, the camera switches to the **net camera** (low, behind you) for volleys; it switches back when you retreat.
- **Shift** (touch: a **tap of the free thumb** while the other holds the stick, or a **double-tap**) = split-step hop, timed from the touch, not the lift (`splitStep(0, since)`).
- **Q** (touch: **fling the stick thumb** past 2.2× its radius within 150 ms and keep it down) = **dash**: 0.35 s burst (`DASH`), stamina cost, cooldown.
- **Phone feel** (Ryan, Dec 2; `docs/controls/PHONE-CONTROLS.md`): every touch distance scales with the screen's short side (`TouchGestures.scaleFor`, 0.85–1.6 × the 390 px reference); the stick is oval along the long side and its speed follows `drag^1.35` (`STICK`); Android phones buzz on split, dash, slide and slice armed.
- Touch gestures (`src/controls/gestures.js`, Controls Designer; mapping as in the code, `gestureMoves` in index.html): **double-tap or a free-thumb tap = split step** (`splitStep(0, since)`), **stick fling = dash** (`dash(0)`), **flick down = slide** (`slide(0)`), **flick sideways = slice** (`toggleSlice`). A tap is < 250 ms and < 12 px; a double-tap's second tap starts ≤ 300 ms after the first and ≤ 80 px away; a flick is ≥ 40 px in ≤ 250 ms, 1.5× more along one axis. Flick up, diagonals, long press and holds do nothing. Two fingers that land within 300 ms of each other are never one of these; the **two-finger tap is pause** (`src/hud/pause-tap.js`).
- Test keys: **1** / **2** award a point to you / your opponent (A and L now move the player); **Z** undoes the last point (history stack of JSON snapshots).
- New match: Esc → New match (start flow at match length), or the game-over screen.
- An oval stadium bowl surrounds the court, packed with people (`STADIUM`, `drawStadium`, `crowdPattern`); players animate from `src/animation/run-cycle.js`: a 20-frame stride cycle per player (`Anim.GAIT`) for each direction — run away, run toward, back-pedal, side run (body turned, profile) and side-step shuffle — plus plant, ready, split and slide.
- Light: `LIGHTS[surface]` gives the shadow direction(s) (one sun by day, four floodlights at night), the stands' shade on the court and the sun glow; `drawShadows` casts body and ball shadows, `drawSunlight` adds the warm grade. The ball (`drawBall`, `BALL_R`) is round with felt, seam and highlight. `Anim.frame` cross-fades poses for 0.2 s when the movement changes.
- Each surface has its own sky and light (`SCENES`): grass = summer afternoon, clay = warm late afternoon, hard = night under floodlights. Each pro wears an outfit per court (`ROSTER[].outfits`).
- **POV walk-on**: OFF (`WALKON_ON = false`, Ryan Dec 3). Claude's first version (`src/walkon/walkon.js`) stays in the repo; the real one goes to Grokbot, who watches the film (`agents/grokbot/tasks/walkon-research.md` → `datasets/walkon/walkon.grok.json`).
- **Opponents** (Ryan, Dec 3; start flow step "Who do you play?", `cfg.opp`): **the computer** (`bot`, pick any pro in the locker room, the same pro too: `choosePlayers(you, surface, oppId)`), **the real Sinner** (`pro`, hard AI: `HARD()`, `hardShot`, `hardAim`, faster reads, perfect splits; same body physics and miss table as you), or **a player online** (`net`: `src/net/net.js`, one creates a room and shares the 4-digit code, the other joins; public MQTT relays first (works on mobile data; every message goes on ALL relays, first copy wins, per-relay send budget since EMQX drops >~10 msg/s; bodies are latest-wins via `conn.sendState`, never in the ordered stream), then a direct WebRTC link when possible (ordered channel for events, unordered no-resend channel for bodies); ping-measured delay (40th percentile of the last 9) hides lag: an incoming ball starts at the racket and flies ×1.8 until it has caught up (`sh.lag`, ≤ 0.45 s) and the other body is dead-reckoned; `?net=local` two tabs offline, `?net=relay` relay only; plan: `docs/play/ONLINE-PLAN.md`). Online, each device draws its own pro near (the other's world is turned round: x, y → −x, −y); the hitter's device sends each shot (`netHit`), the device the ball is coming to calls contact/out/fault/second bounce (`callPoint`, `callRetake`), the server's device starts each point, bodies go out ~30×/s (`netTick`), a pause stops both, and if one player leaves the computer takes over his pro. Numbers: `docs/play/OPPONENTS.md`.

## Conventions
- Units are metres and seconds everywhere in game logic.
- Colors are CSS tokens in `:root`; the page is a deliberate single dark look (night match).
- Keep it working at phone width (~320–400 px) and landscape phones as well as desktop; nothing in the HUD may cover the players or the ball.
- Respect `prefers-reduced-motion`.
- When this grows past one file, split into `scoring.js`, `render.js`, `players.js`, `rally.js` without changing the scoring behavior. Keep a quick test of the scoring rules (deuce, AD in/out, 7–5, tiebreak to 7 and 10, serve after tiebreak, best-of-3 and best-of-5 finish).

## Agent team
Nightly cloud agents build parts of the game in parallel. Each agent has a folder in `agents/` (instructions in `PROMPT.md`, running log in `LOG.md`). Ownership, branches, and shared contracts are in `agents/README.md`; read it before editing.

In the Claude app the demo is also an artifact (Tennis101 Demo, https://claude.ai/artifact/7mjj7wfUN25EXyJAWnGEVb): after each release run `python3 -I tools/build_demo_artifact.py` and republish `build/demo/index.html` with the files in `build/demo/files.json`. The command center is Tennis101 HQ (https://claude.ai/artifact/T2eXNa7ibx52NiDNAo9GoF, source `agents/command-center/hq.html`; player photos from Wikimedia Commons, credited on the page).

The game is published as a website by GitHub Pages straight from `main`: https://ryanli0819.github.io/Tennis101/ . Every push to `main` updates it within a minute or two, so `main` must always be playable.

## Next task for Claude Code
Footwork (step 2) has a first pass. Next: **positioning** (step 3), then replace the placeholder auto-hit with real **ball hitting** (step 4: swing timing and contact point relative to the body). The movement numbers in `bodyStats` are first guesses; tune them by feel. The file has `<!doctype html>` and a `[hidden]` rule so it also runs as a plain local file (`python3 -m http.server` in this folder). The pre-footwork version is in `backup/`.

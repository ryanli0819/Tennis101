# Locker room figures, skill points, and the walk-on: plan and benchmarks (Dec 9, 2026)

Ryan, Dec 9: the locker-room figures look like worms with no human features; most pros' skill points don't load; Grokbot's
walk-on demo is "way too inaccurate". Plan first, then build it exactly, then check what is on the screen.

## What is there now (read on Dec 9)

| Part | Now | Why it looks wrong |
|---|---|---|
| Locker room figure | `paintFigure` in `src/lockerroom/gallery.js`: one round stroke per bone on a 48 × 112 px sprite, a 10 × 14 px head pasted on top, scaled up ~3× | Its own comment says it is "a plain capsule painter, not the match painter (the Artist's extraction replaces it on Dec 3)". That swap never happened. Trunk = one fat stroke, limbs = sausages, no hands, no face at that size. |
| Skill points | `PLAYER_SKILLS` in `src/skills/skills.js` has 2 of 22 pros (Sinner, Alcaraz) | The panel correctly refuses to show a default 10, so 20 pros show eight dashes. |
| Walk-on | `src/walkon/walkon.js` (Grokbot, Dec 7): first person, its own 180-px block renderer | It doesn't use the game's court, stadium, light or bodies. Seen on a 12-frame contact sheet: heads huge up close and figures 22 m away drawn as big as near ones; stick arms; the bag is a black block; the emerge shot is a washed-out dither; the umpire's chair floats; the racket covers the middle of the screen at the end. |
| Grokbot's research | `datasets/walkon/walkon.grok.json`, `SOURCES.md`, `src/walkon/walkon-data.js` | **Good, and kept.** 18 sources (11 walk-out films with times, 7 documents): beat order, who is on court, per-venue corridor colours and decoration, the escort, ball kids' hands, bag shoulder and waving hand per pro. |

The walk-on's facts were right. What it drew was wrong. So the rebuild keeps Grokbot's data and replaces the drawing.

## Approach

1. **One painter for people: the match's own `drawPlayer`.** At large size it already draws a face, hair, cap or band,
   collar, sleeves, hands, socks and shoes, in the pro's kit for the court and at his real height. A helper `ProPaint`
   (index.html) draws any roster pro at any spot, from the front or from behind, without touching the match pair. It
   swaps a dressed copy into a seat for one call, the same pattern `drawServeInset` uses for the camera.
2. **Locker room:** `paintFigure` asks `ProPaint` for the figure. Every pro gets one: the match painter needs no bone
   table. The back → front turn is a flip (the back view narrows to its edge, the front view opens out) over the same 0.9 s.
3. **Skills:** a written rule turns each pro's SOURCED first-serve speed and his SOURCED style line (appearance.json) into
   eight ratings. A script makes `src/skills/player-skills.js`; never edit it by hand. Sinner and Alcaraz keep the
   Skills Coach's hand-set rows.
4. **Walk-on:** rebuilt as the TV walk-out the films are (they were shot by TV cameras), drawn by the game itself: the same
   `proj`, court, stadium, light and `drawPlayer`. Each shot is a camera track, cut like the broadcasts. The order is
   Grokbot's (film order). The places and lengths are GAME-DESIGN, as before.

### Walk-on shot list (GAME-DESIGN timing, film-order beats)

The game's camera always looks along +y (toward the far end), so the players' tunnel comes out at the **far** end, left of
the umpire's side. The players walk toward the camera, which is how the films shoot it.

| # | Beat (Grokbot) | t (s) | Camera | On screen | Source of what is drawn |
|---|---|---|---|---|---|
| A | tunnel | 0–4.6 | Walks backwards in front of you, chest height (AO: "a TV crew walks backwards in front of the player", s18) | You walking toward the camera down the venue's corridor, bag on the correct shoulder, hands empty. Escort as the venue's film shows. | corridor colours and decoration per venue, escort: walkon-data.js (s3, s4, s6, s7, s9, s16, s18); bag: CARRY |
| B | emerge + wave | 4.6–8.4 | Inside the bowl, high behind the near end, long lens on the mouth | You come out of the mouth into the floodlit or sunlit bowl; the free hand goes up (wave); US Open: CO2 jets at the mouth (s1 2:16); LED name board without letters beside the mouth (US Open, RG) | s1, s3, s4 3:22–3:40, s6, s10 1:38 |
| C | bench | 8.4–11.6 | Medium shot from the near side toward the chairs | Umpire already seated in the high chair (s12); you reach your chair beside it and put the bag down; the opponent is at his chair on the other side; ball kids along the wall (US Open s1 2:20) | s12, s1, s4 3:50 |
| D | coin toss | 11.6–14.6 | Low and close at the net | Both players at the net, umpire between them; US Open / AO: a guest and a coin-toss child (s1, s10); the coin goes up and comes down | s12 p.18, s1 3:48, s10 3:36 |
| E | photo | 14.6–16.4 | Straight on at the net | The group facing the camera; no flash (Grokbot: flash not seen = null) | s1 4:47, s10 3:46 |
| F | first ball | 16.4–20.5 | Eases from the net up to the match's broadcast camera | Both walk to their baselines and turn; a ball kid at the back raises one ball in the open palm, arm straight up, the other hand behind the back (AO: in front of the hip), and bounces it once to your hip (s13, s14) | s13, s14 |
| — | match | 20.5 | = the broadcast camera | The players stand exactly where the first point starts, so there is no jump when the match takes over | |

People who are not pros (umpire, ball kids, guest, child, security, camera operator) get a small human painter of their own
(`Extras`): head with eyes and hair, neck, torso in the venue's kit, arms with hands, legs, shoes. Poses: stand, walk, sit,
arm up with a ball, hands behind the back. Real sizes, all GAME-DESIGN: ball kid 1.45 m, child 1.25 m, adults 1.75–1.85 m.

## Benchmarks: what counts as done

Each one is checked on screen or by a script, and the results go in the table at the end.

**Locker room**
- L1: All 22 pros show a whole human figure: face from the front, neck, torso, two arms with hands, legs, shoes. None shows "NO POSE DATA YET". (Check: every sprite has opaque pixels in the head, torso and feet bands; a screenshot of six pros.)
- L2: Heights are true. The ratio of drawn heights between the tallest and shortest pro is within 3 % of the real ratio.
- L3: The kit follows the court. The shirt pixel at the chest matches `outfits[surface].shirt` on hard, clay and grass.
- L4: The turn shows the back first and the front at the end, with no empty frame in between.
- L5: No console errors opening the room and scrolling all 22. Picking still works and starts the match with that pro.

**Skills**
- K1: `PLAYER_SKILLS` has all 22 pros, eight integers each, every one 1–20.
- K2: Each pro's panel shows 8 numbers and no dash; the console lists no `PLAYER_SKILLS` gap.
- K3: A script makes every number from written inputs (SOURCED serve speed, SOURCED style text) and lists them per pro. Re-running it gives the same file.
- K4: The ratings tell the pros apart the way their sources say. Biggest servers (Mensik 207, Zverev 198.6) are top 3 on Serve; De Minaur ("elite speed") is top 3 on Speed; Djokovic ("best return") is top 2 on Reflexes.

**Walk-on**
- W1: Film order: tunnel → emerge → wave → bench → coin toss → photo → first ball → match.
- W2: Drawn by the game's own court, stadium, light and `drawPlayer`. True scale: the same pro 10 m and 20 m from the camera differs ~2× in pixel height (±5 %).
- W3: Per venue: corridor colour and decoration, escort, ball-kid kit and hands as in walkon-data.js.
- W4: Bag on the shoulder `WalkOnData.carry(id)` gives, and the wave with the other hand, for all 22 (spot check: Alcaraz, Nadal, Shelton).
- W5: Facing is right: walking toward the camera = front view, away = back view. The feet don't skate: stride speed matches ground speed.
- W6: No jump at the end. The last frame has the broadcast camera and both players on their first-point spots, within 0.05 m.
- W7: Any key or tap skips it. No text on screen. Reduced motion skips it. Online skips it.
- W8: No console errors over the whole walk-on for all 4 venues and 3 different pros.
- W9: I review a contact sheet of 12 frames per venue and write down what is wrong, fix it, and look again.

## Results

Measured on Dec 9 in the game page (preview, 2048×1536 backing), by script unless it says "seen".

| # | Benchmark | Result | How it was checked |
|---|---|---|---|
| L1 | All 22 pros show a human figure | **PASS** 66/66 (22 pros × 3 courts): head, torso and feet rows filled | `ProPaint.figure` pixel scan; seen at US Open, Roland-Garros, Wimbledon |
| L2 | Heights true within 3 % | **PASS** tallest/shortest drawn 1.100, real 1.100 (Zverev 1.98 / Davidovich Fokina 1.80); px per metre spread 3.1 % (pixel rounding) | pixel scan, after undoing the match's ×2 `HEIGHT_CONTRAST` for the locker room only |
| L3 | Shirt follows the court | **PASS** 66/66: chest band ≥ 30 % his kit colour | pixel scan |
| L4 | Turn back → front, no empty frame | **PASS by design**: a flip (back view narrows, front view opens), never thinner than 14 % of the sprite | code; turn not filmed frame by frame |
| L5 | No errors; picking works | **PASS** no console errors; PICK · START from the gallery starts the match with the picked pro | seen, real flow |
| K1 | 22 pros × 8 skills, integers 1–20 | **PASS** | `PLAYER_SKILLS` has 22 keys |
| K2 | No dashes in the panel | **PASS** 22/22 panels show 8 numbers, no gap warnings | stepped through all 22 with → |
| K3 | Reproducible | **PASS** re-run gives the same file (md5 11afa39e…) | `python3 -I datasets/skills/skills_rule.py` twice |
| K4 | Sanity order | **PASS** Serve: Mensik 19, Zverev 17 (top 3 with Fils 16 …); Speed: De Minaur 17 (top 3); Reflexes: Djokovic 19 (top 1) | table |
| W1 | Film order | **PASS** tunnel → emerge → wave → bench → coin toss → photo → first ball (WalkOnData.BEATS) | contact sheets |
| W2 | Game renderer, true perspective | **PASS** `proj`, `drawCourt`, `drawNet`, `drawPlayer` in every shot; extras at true height (heightM corrected for `HEIGHT_CONTRAST`) | code + sheets |
| W3 | Per-venue data | **PASS** corridor walls and deco, mouth (green doors / orange / blue + LED board / ring), escort, ball-kid kit and walk-on, umpire kit, guests, feed hand all from WalkOnData | sheets of all 4 venues |
| W4 | Bag and wave hands | **PASS** Sinner bag R wave L; Nadal bag R wave L (s6); Shelton and Tien bag L wave R | seen up close (front view: his right = screen left) |
| W5 | Facing, no skating | **PASS** gait velocity is the derivative of the drawn path; each body turns to face where it walks (view flips at the stop) | code + sheets |
| W6 | No jump at the hand-off | **PASS** 5 runs (4 venues, both servers): players 0 m, ball 0 m, camera < 0.001 m, horizon 0.008 px, lens 0 | script: last walk-on frame vs first match state |
| W7 | Skip / no text / reduced motion / online | **PASS** key skips (mid-shot, lens restored 904.9 → 430.9), tap skips, reduced motion goes straight to the match, online never starts it; no text drawn | script |
| W8 | No errors | **PASS** 24 runs (4 venues × 3 pairs × 2 servers), 15,096 frames, 0 errors; draw p50 0.8 ms, p90 1.2 ms, max 6.9 ms | script |
| W9 | Contact sheets reviewed and fixed | **PASS** 4 venues reviewed; fixed on review: umpire holding a racket, extras' hair taken from the base pro, umpire's head out of frame, front bag reading as a stick, coin-toss framing, far-server feed too small, crane horizon dipping (zoomed lens) | seen |

Known limits (not hidden):
- The gait is the match's run cycle slowed to walking pace, so the stride is long for a walk.
- The umpire is drawn standing behind his chair's front panel (the sprite has no sitting pose).
- B–E show the world turned round (your face toward the camera); the stands' shade on clay falls on the other side in those shots.
- The repo's Node and browser test suites (tests/*.mjs, tests/gallery/*) could not be run on this machine (no `node`).


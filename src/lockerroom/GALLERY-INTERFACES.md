# Gallery interfaces (HQ-20261201-002.B, `src/lockerroom/gallery.js`)

Matches `INTERFACE.md` of the work folder (sign-off of Dec 2, 12:51 AM ET, all three owners; agent-reported design) and Kyle's ruling
(no stand-in bodies: a pro without a bone table is a card). Spec: ORDERS.md 2.1, 2.2, 2.3, 2.4. Owner of the scene: Front-end Menus Builder.
Labels: SOURCED = quoted from the order, INTERFACE.md or a repo file; GAME-DESIGN = a number someone else tunes; ENGINEERING = a choice made to meet a gate; MEASURED = a number measured on this box.

## 0. How the scene calls things

```
Gallery.open({ venue: "wimbledon"|"roland-garros"|"us-open"|"australian-open", seats: 1|2, selected?: playerId, mount?: Element, extra?: Element, pickLabel?: string, onPick?(picks), onBack?(), onExit?() })
Gallery.close()                    // cancels the rAF, removes every listener, the DOM and the style; drops every reference
Gallery.setVenue(venue)            // re-dresses all 22 (the venue's surface outfits) and repaints the room live (online guest: the host's venue)
Gallery.isOpen()
picks = { "0": playerId }  or  { "0": id, "1": id }       // seat index → pro; the flow turns it into startMatch's seats
```
`open()` throws a named `GALLERY: …` error (and leaves nothing behind) for: an unknown or missing venue (`LOCKER VENUES: …`; passing `surface` throws), bad seats/selected id, a missing outfit or skin tone,
missing `ROSTER`/`bodyFor`/`getSkills`/`SKILLS`, **a `GalleryData.get(id)` that returns `null` for any of the 22** (INTERFACE.md: a null entry throws; no default accent),
and a pro `GalleryPose` has a bone table for but `BodySkeleton.skeletonFor(id)` has no `radiiM`/`L` for. G2: no default for missing data.
The gallery never closes itself: after the last pick it calls `onPick(picks)` and the flow calls `close()`.

Calls the scene makes:
- per `open()`: `GalleryPose.pose("arms_crossed_shrug", 0, id, 0)` once per pro, inside try/catch, **to ask whether a bone table exists** (see 4); `GalleryData.get(id)` once per pro;
- per selection: `Portrait.draw(...)` once (the panel image);
- per `open()`/`setVenue()`: `HeadPaint.prepare(P, outfit)` builds each pro's front/back 20×20 head once (cached); cards and figures `drawImage` it (no head painting per frame); `LockerVenues.draw` paints the room once per resize/venue;
- per frame, only while a pro **with a table** turns: `GalleryPose.pose(POSE_ID, t, id, t01)` once per turning pro (the selected one, and the one easing back).
**No stubs (locker-room build, Dec 7, 2026):** every seam (`HeadPaint`, `Portrait`, `GalleryData`, `GalleryPose`, `LockerVenues`) must be loaded before `open()`; a missing one throws `GALLERY: window.X is not loaded`. index.html loads `src/body/gallery-pose.js`, `gallery-skeletons.js` (+ `GalleryPose.registerSkeletons`), `src/lockerroom/venues.js`, `gallery-data.js`, `gallery.js`; `HeadPaint.prepare` and `Portrait.draw` are defined in index.html over the match's own head pixels (`headPixels`). Pose per pro: `arms_crossed_shrug`, Fils `arms_relaxed_hang` (`POSE_BY_PRO`, GAME-DESIGN: his crossed arms break the 30° shoulder limit). Accents come from `SigColors` via `GalleryData.get(id, surface)` (GAME-DESIGN); a name-hue fallback colour is a gap (no accent).

## 1. HeadPaint (Player Artist) — agreed

`HeadPaint.paintHead(g, P, outfit, view, x, y, w, h)`: an adapter over **the one match head painter** (no second copy), due Dec 3 (after the extraction and its pixel-diff-0 gate). **The Builder's stub stays until then.**
- `g`: a 2D context, nearest-neighbour, transform identity. Draw only inside `(x, y, w, h)`; leave nothing on `g` that matters.
- `P`: the ROSTER entry; `outfit`: `ROSTER[i].outfits[surface]` (never anything else); `view`: `"front"` or `"back"` (never the face).
- Returns nothing. Not called per frame by the cards; a posed figure calls it once per repaint (while it turns).

## 2. Portrait (Player Artist) — agreed

`Portrait.draw(g, P, outfit, view, 96)`: front-only head-and-shoulders, opaque, into `(0, 0, 96, 96)`; the panel shows it at **96 CSS px** (was 72). A wrapper over `Portrait.render(canvas, P, surface, yaw)`. Once per selection.

## 3. GalleryData (Player Artist) — agreed

`GalleryData.get(playerId)` → the `gallery.json` record, **accent only is read** (`accent.hex`); `null` for an unknown id. **A null entry for any of the 22 throws in `open()`** (this replaces the old neutral-accent path; the generator exits 1 if any of the 22 files is missing).
- **Accent policy (Ryan chose it Dec 2, 2026; supersedes the contrast-threshold rule 2.4 as first coded): white text, colour on fills.** Names, stat numbers and skill numbers are always white (`#eef3fb`); the accent (`accent.hex`) only fills the stat bars and the name underline, for light, mid and dark accents alike (no contrast test, no lightening). `accent: null` (the stub) → a gap and a neutral fill (`#8b9cbc`), never a tint. `accentStyle(acc)` returns `{ gap, hex, fill }`; the banner/text colour variables and the WCAG helpers are deleted.
- Outfits come only from `ROSTER[i].outfits[surface]`, not from here.
- GAP: 0 of 22 `gallery.json` files exist today.

## 4. GalleryPose (Body Motion Engineer) — contract as delivered, accepted

- **One turn curve**, inside the module: `yaw = π·(1 − smoothstep(u))`, `TURN_S = 0.9 s` (GAME-DESIGN). `turn()` is the **pelvis** yaw. **The scene never calls `turn()` and never rotates a joint again.** The yawFrom/π scaling is gone.
- `GalleryPose.pose(poseId, t, id, t01)` returns **already-turned** joints: 17 named `[x, y, z]` arrays (nose, left/right shoulder, elbow, wrist, index, hip, knee, ankle, toe), preallocated per player and **overwritten on every call** — the scene reads and uses them before the next call for the same id. No `Float32Array` variant. Stage frame: y up, camera at +z, x = the player's right when facing the camera (so screen x = −x).
- **The scene calls it from `t01 = 0` on the FIRST selection of a pro** (the pro starts with his back to the camera) and drives `t01` from 0 to 1 over `TURN_S`, starting at 60 % of the snap (unchanged). **RESELECT = "stay" — Ryan chose it Dec 2, 2026; this supersedes the Camera Director's "hold" ruling and ORDERS 2.1 item 3 / Camera's `resetTimeline()` (restart from the back view).** A pro who has turned around stays turned around: nobody eases back, so scrolling back to him finds him at `t01 = 1`, the turn is not replayed, held or restarted (his stats roll in again as for any selection). A pro left half-turned keeps that angle while he is not selected and, selected again, continues from it to 1 at the normal rate, never backwards (MEASURED: left at 604/1024, still 604 after 900 ms, no backwards frame, 1024 at the end). The state lives for one `open()` (a reopened gallery starts every pro on his back). The hold (0.6 × the snap), the interrupted-return rule, `"restart"`, the `"hold"`/`"restart"` constant and its throw-on-bad-value, `reselectBase()`, the ease-back (`EASE_BACK_Q`) and its loop are deleted. Re-pressing during the snap retargets the spring with Δv = 0 (MEASURED, unchanged).
- **Throws:** `NO_BONE_TABLE` (only `alcaraz` and `sinner` today) and `UNKNOWN_POSE` (only `arms_crossed_shrug` exists; the scene's `POSE_ID`). `UNKNOWN_POSE` or any other error is a bug and propagates.
- **Kyle's ruling, as built:** a pro without a table is a **card** — name, stats and kit (shirt and shorts swatches) in the panel, a visible "NO POSE DATA YET" on the stage, **no figure, no stand-in, no default pose, no fallback path**. Which pros have a table is **asked of `GalleryPose`** (`pose(POSE_ID, 0, id, 0)` once per pro at `open()`; `NO_BONE_TABLE` = no table). There is **no list of ids in `gallery.js`**: when Shelton, Tien and Nadal come in through the gallery-only registry they become figures with no change here.
- Left-handers (G4): the scene passes only the id; the pose's own handedness decides.
- Figure painter: capsules from the 17 joints (radii from `BodySkeleton.skeletonFor(id).radiiM`, bone lengths `.L`), far-first by z; head via `HeadPaint`. The figure is repainted into its sprite only while it turns (u changes), never at rest.

## 5. Camera numbers (Camera Director) — GAME-DESIGN, `Gallery.GD` (frozen)

| Name | Today | Meaning |
|---|---|---|
| `R_FRAC` | 0.5 | cylinder radius R as a fraction of the stage width; `x = cx + R·sin φ` |
| `C` | 1.1 | perspective constant; depth scale `(cos φ + C) / (1 + C)` |
| `CULL_DEG` | 70 | SOURCED (ORDERS 2.1): cards beyond ±70° are not painted |
| `FADE_FROM_DEG` | 50 | cards fade to nothing between this angle and the cull angle |
| `DIM_MIN` | 0.45 | brightness of a card at 90° off the front |
| **snap** | critically damped spring | **SOURCED (INTERFACE.md):** ζ = 1 (`SPRING_ZETA`), ω = 14.583 rad/s (`SPRING_OMEGA`) → 2 % of the distance left at 0.40 s; **velocity carry-over** (a re-press mid-snap keeps the velocity; a drag release hands over its own, limited so there is no overshoot) |
| `SNAP_MAX_S` | 0.5 | cap: at 0.5 s the position snaps to the integer (the spring has 0.56 % left there) |
| `SNAP_S` / `SNAP_EXTRA_S` | 0.40 / 0.03 | the nominal snap time (+0.03 s per extra card of a flick, capped by `SNAP_MAX_S`); **only used to place the turn start** (the spring itself sets the motion) |
| `TURN_START_FRAC` | 0.6 | **SOURCED:** the turn starts at 60 % of the snap (`0.6 × snapDuration`, 240 ms for one card) |
| `TURN_S` | 0.9 | back-to-front turn (ORDERS: 0.8–1.0 s); the curve is GalleryPose's |
| `SPRING_REST_POS`, `SPRING_REST_VEL` | 0.01 card, 0.08 card/s | ENGINEERING: the spring counts as at rest below both (the whole-number maths cannot get closer than 0.008 card; a 1-card snap reaches this at ≈ 0.5 s, about where the cap is) |
| `ROW_GAP_MS` | 70 | stat rows roll in this far apart, after the pose (ORDERS: 60–80 ms) |
| `FIG_H_FRAC`, `FLOOR_RISE` | 0.72, 0.10 | front figure height / stage height; how far up a back card stands (**FLOOR_RISE stays 0.10**) |
| `DRAG_STEP_FRAC`, `INERTIA_S`, `MAX_FLICK_STEPS` | 0.2, 0.18, 4 | drag width of one pro; coast time; most pros a flick may pass |
| `MAX_PAINTS` | 8 | SOURCED (ORDERS 2.1.10); over budget the furthest cards are dropped, a tied pair together (7 at rest) |
| `YAW_K` | 0.55 | GAME-DESIGN (Camera's table, ORDERS 2.1 item 2), **restored**: a neighbour is yawed toward the axis. Two numbers, not one: the **yaw-only factor** `|cos(0.55·φ)|` (the card's width for its height; never below 6 %) is 0.988 / 0.951 / 0.891 at 16.4 / 32.7 / 49.1° and 0.782 at the 70° cull (MEASURED width ÷ height against the front card: 0.984 / 0.94–0.95 / 0.88–0.89); the **painted width** ÷ the front card's is that × the depth scale (0.981 / 0.925 / 0.835, 0.687 at the cull) = 0.969 / 0.88 / 0.74 (MEASURED 0.963 / 0.87 / 0.74). The shadow and the hit box follow the painted card. The pose progress of every figure is still its own (no joint is rotated for it) |

`Gallery.OPEN_DECISIONS` (frozen, **one block, a RECORD of Ryan's three decisions of Dec 2, 2026**; no code reads it because each value is the only behaviour left): `DUPLICATE_PICK: "allow"` (both players may pick the same pro; the "block" path, `canPick()` and the "That pro is taken" message are deleted), `ACCENT: "white text, colour on fills"` (replaces `ACCENT_TINT: "auto"`; the "auto" tint and "neutral" branches are deleted, see §3), `RESELECT: "stay"` (see §4).
Answered by INTERFACE.md: snap curve (spring), turn start (60 %), camera height / look-at (none; `FLOOR_RISE` is enough), reduced motion (cut, no turn, rows at once).
Implementation note (ENGINEERING): the per-frame maths is whole-number fixed point (positions 1/1024 card, angles 1/16384 circle, time in ms, pixels in device px, tables for sin / cos / exp) because V8's baseline tiers box every double a function makes; see SELF-REVIEW for the measured bytes/frame and the sources that remain.

## 6. What the panel reads (no interface to sign)

`ROSTER[i]` (`first`, `last`, `code`, `heightM`, `weightKg`, `skin`, `hair`, `look`, `outfits`), **`bodyFor(P)`** (`reach`, `top`, `accel`: the body the pro RUNS with in a match), `getSkills(id)` + `SKILLS` (8 bars), `PLAYER_SKILLS[id]`, `HANDEDNESS.lefty(id)`.
A missing or non-numeric value shows "—" and is logged once as a GAP (`console.warn`). **A pro with no `PLAYER_SKILLS[id]` row shows "—" on all 8 bars** (no neutral 10s: `getSkills` would answer 10 for him) and a GAP `PLAYER_SKILLS(id)` is logged; today 20 of 22. **TOP, ACCEL and REACH are the game's own numbers.** `index.html` has ONE function, `bodyFor(P) = applySkills(bodyStats(P), getSkills(P.id))`; `choosePlayers` builds the match's `BODY = PLAYERS.map(bodyFor)` with it and the panel calls the same global `bodyFor` (injected as `src.bodyFor`, so tests pass doubles). So the panel follows any later change to `applySkills` (e.g. MOVE_PACE once Skills lands) with no copy of the formula in the gallery. There is no body-only fallback: if `bodyFor` is missing, throws, or returns a non-number, REACH / TOP / ACCEL show "—" and a GAP `bodyFor(id)` / `top(id)` is logged. `open()` throws if `window.bodyFor` is not a function. MEASURED example (displayed, 1 decimal): Sinner TOP 7.3 / ACCEL 24.8 (7.33 / 24.80 raw; the old panel said 6.7 / 22.0), Alcaraz 7.6 / 28.7 (7.64 / 28.71 raw; old 6.6 / 23.4). **Caveat:** only Sinner and Alcaraz have a `PLAYER_SKILLS` row today, so the game itself runs the other 20 at neutral skill 10, and their TOP / ACCEL are the same numbers as bodyStats gives; the panel shows exactly what the game runs for them (their 8 skill bars stay "—" and the `PLAYER_SKILLS(id)` gap stays listed). These are still bodyStats-style formula values, not the headless sprint measurement ORDERS 2.1.5 asks for after 002.A.
Type sizes (400 px wide): nothing under 11 px, in the DOM or on the canvas (the P1 badge is 13 px); the portrait is 96 CSS px.

## 7. For the flow (priority 3)

Mount: `Gallery.open({ venue: choice.venue, seats, mount: <step-4 element> })` (no `mount` = full-viewport modal on `document.body`). Keys while open are handled on `window` in the capture phase and stopped. Tab is trapped inside the scene. BACK → `onBack()` (the flow returns to the court step and re-dresses live via `setVenue`/`open`). **Exit (Ryan's rule: side screens have ✕ Exit and Esc to the welcome page):** with `onExit` given, the gallery shows a ✕ EXIT button (≥ 44 px, in the head) and Esc and that button call `onExit()` (the flow goes to the welcome page); without `onExit` there is no button and Esc = BACK. **Head layout (the FULL name, never an ellipsis):** the pro's name sits on its own row beside ✕ EXIT and wraps to a second line when it must (22 of 22 names fit at 320, 360 and 400 px; only Alejandro Davidovich Fokina wraps, at 400 px; MEASURED); the sub line and the seat banner share the row below (the banner gets its own line at ≤ 339 px); from 700 px up name, banner and EXIT share one row as before. **`extra`** (optional Element): the flow's own row, shown above the foot buttons (first serve: You / Opponent / Coin toss, which main had on the pick page); the gallery only hosts it, and its buttons are in the Tab trap. Script tags: after `skills.js`, `handedness.js`, `roster-serves.js`, `looks.js`, `src/body/joints.js` and `skeleton.js` (the figure needs `BodySkeleton`), and the real seam modules when they exist.

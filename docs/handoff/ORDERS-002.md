> **Copy for the handoff pack.** Source: Kyle's executor, `/workspace/out/kyl19-orders/ORDERS.md` on Kyle's box (sha256 of the original `2016130f476ef7c3a23863c409bd00750e31ebb9c71014f9e3ba183e2dc96864`). Changes made for the repository: internal bot ids removed from headings, and one sentence about an unrelated bot reworded. Nothing else is edited. These were **draft orders**; read the "Status" line below and [TASKS-OPEN.md](TASKS-OPEN.md) for what changed afterwards. Paths beginning `/workspace` are on Kyle's box and may not persist; the companion files named in the header are in `reference/` (speed baseline tools and results) or `PVP-PLAN.md`.

# HQ-20261201-002 — Orders from Kyle: PvP, slower movement with agility kept, rotating locker-room gallery

Author: executor for Kyle (Tennis101 HQ). Written: Dec 1, 2026, late evening ET (box clock; the records already carry stamps up to 11:50 PM ET, so treat HQ times as ±15 min).
**Status: DRAFT ORDERS. Nothing sent, nothing pushed, no game code changed.** Kyle sends each section, one DM per agent, after approving.
Source of the order: Ryan t190u (PvP, slower movement, gallery) and t191u (a customised script for every working agent).
Code read: `main` @ `8c48d4b` (extracted read-only to `/workspace/out/kyl19-orders/main/`). Line numbers are `index.html` at that commit unless a path is given.
Companion files: `BASELINE-speeds.json` (measured speeds), `speed_baseline.js`, `browser_baseline.mjs`, `outfits-probe.json`, `/workspace/out/pvp-plan/PLAN.md` (PvP plan).
Task ids (proposed, next free after HQ-20261201-001): umbrella **HQ-20261201-002**; workstreams **002.A** slowdown + agility, **002.B** gallery scene, **002.C** pose library, **002.D** per-court outfits + accent colours, **002.E** PvP. Sub-tasks use the usual `.PM.n / .GP.n / .WF.n / .RD.n / .RR.n` suffixes. Record file to open: `records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md`.

Labels used everywhere: **MEASURED** (read or run this session), **SOURCED** (a page or file opened, named), **ESTIMATED** (reasoning, method given), **GAME-DESIGN** (a choice that needs Ryan; never presented as a fact).

---

## 0. What I found (read-only, main @ 8c48d4b) — the facts every order stands on

### 0.1 Movement speed — where it lives and what it is today
| Fact | Where | Label |
|---|---|---|
| One function sets every body's speed numbers from height/weight: `bodyStats(P)` — `top = 6.6·√(h/1.85)/(w/75)^0.25` m/s, `accel = 23/w/√h` m/s², `brake = 30/w` m/s², `reach = 0.44·H + 0.69` m. | `index.html:256-267` (top :259, accel :263, brake :264) | MEASURED |
| `applySkills(body, skills)` multiplies on top: `top × (1 + 0.02·(speed−10))`, `accel` and `brake` × `(1 + 0.025·(agility−10))`. So Skills are multiplicative with the body. | `src/skills/skills.js:46-62` (lines 49-51) | MEASURED |
| **Only Sinner and Alcaraz have skill ratings.** The other 20 playable pros get speed 10 / agility 10 (the default), so for them "agility" differs only through height and weight. | `src/skills/skills.js:26-29` (`PLAYER_SKILLS` has 2 ids); runtime check in headless Chrome | MEASURED |
| Runtime `window.ROSTER` has **22** pros (2 hand-made + 20 pushed in by `src/serve/motion/roster-serves.js:1100-1125`, then dressed by `src/players/looks.js`). The earlier PvP plan said "2 entries"; that is the literal in `index.html:232` only. | headless Chrome `ROSTER.length` | MEASURED (corrects PLAN.md §0) |
| `moveBody(i, ix, iy, dt)` is Euler integration, uses `B.top`, `B.accel`, `B.brake`, a stamina "tire" factor, a split-step boost, a slide, and `p.precise` (a cap on your own speed near the ball). | `index.html:1829-1870` | MEASURED |
| Slide distance is an absolute number: `SLIDE.dist = {clay 2.4, hard 1.6, grass 1.3}` m, scaled by agility ±3 %/pt. | `index.html:1871-1872, 1879` | MEASURED |
| Other readers of `B.top / accel / brake` that a slowdown touches: ball plan reach prediction (`planShot` "run = min(dist, B.top·T)" :2580-2581; the comment at :2597 says 97.6 % of contacts are reachable at today's speeds), `nearBallSlow` cap (:2748-2751), AI stop distance (:1911), stamina drain (:1865, ratios only), run-cycle cadence (`src/animation/run-cycle.js:102`, uses `sp / B.top`, so it stays in proportion). | lines as given | MEASURED |
| The 22 pros' top speeds span 6.40 (Federer, Nadal) to 7.64 m/s (Alcaraz) = ×1.19; accelerations span 17.8 (Shelton, Auger-Aliassime) to 28.7 m/s² (Alcaraz) = ×1.53. | `BASELINE-speeds.json` | MEASURED |

**MEASURED baseline (headless Chrome, main @ 8c48d4b, real `moveBody` at 120 Hz from rest, straight run, hard court, full stamina).** `browser_baseline.mjs` → `BASELINE-speeds.json`. Seconds are to 90 % of top speed; "5 m" is time to cover 5 m from rest.

| Player | top m/s | accel m/s² | brake m/s² | t90 s | 5 m s | stop dist m |
|---|---|---|---|---|---|---|
| Sinner (speed 15, agility 15) | 7.33 | 24.8 | 32.9 | 0.267 | 0.833 | 0.79 |
| Alcaraz (speed 18, agility 19) | 7.64 | 28.7 | 37.2 | 0.242 | 0.792 | 0.76 |
| Federer / Nadal (1.85 m, 85 kg, skills 10) | 6.40 | 20.3 | 26.5 | 0.292 | 0.942 | 0.75 |
| Shelton / Auger-Aliassime (1.93 m, 88 kg) | 6.48 | 19.2 | 25.6 | 0.308 | 0.942 | 0.80 |
| de Minaur (1.83 m, 68 kg) | 6.73 | 25.5 | 33.1 | 0.242 | 0.875 | 0.66 |
| Tien (1.80 m, 72 kg, left-handed) | 6.58 | 24.3 | 31.3 | 0.250 | 0.900 | 0.67 |
| all 22 | in `BASELINE-speeds.json` | | | | | |

I did **not** find a sourced benchmark for real pro sprint speed in the repo, so I make no claim about realism. The task for Research (below) is to look for one; any factor remains GAME-DESIGN.

### 0.2 Proposed slowdown (exact constants) — GAME-DESIGN, needs Ryan's number
One new constant and four multiplications; nothing else changes:
```js
// index.html, just above bodyStats (≈ line 254)
const MOVE_PACE = 0.85;   // GAME-DESIGN (Ryan t190u "slow them down generally by a bit"). Ryan sets this number.
// bodyStats (:259, :263, :264)
top:   MOVE_PACE * 6.6 * Math.sqrt(h) / Math.pow(w, 0.25),
accel: MOVE_PACE * 23 / w / Math.sqrt(h),
brake: MOVE_PACE * 30 / w,
// slide (:1879): const dist = MOVE_PACE * (SLIDE.dist[cfg.surface] || 1.6) * (1 + 0.03 * (agility - 10));
```
Why this shape:
- **Ratios between players are kept by construction.** `applySkills` multiplies after `bodyStats`, so `top_i/top_j`, `accel_i/accel_j`, `brake_i/brake_j` are unchanged; every pro keeps his own gap.
- **Time-to-speed stays the same.** Scaling `top`, `accel` and `brake` by the same k keeps `t90` (≈0.24–0.32 s) and the feel Ryan fixed on Nov 30 ("too lagged"). If only `top` were scaled, the player would reach the cap sooner and feel snappier, not slower; if `accel` were scaled by k², it would feel laggy again. Stop distance and slide distance scale by k.
- Resulting top speeds (m/s, computed from the baseline, ESTIMATED until re-run): Sinner 7.33 → **6.60 / 6.23 / 5.86** at k = 0.90 / 0.85 / 0.80; Alcaraz 7.64 → 6.88 / 6.49 / 6.11; Federer 6.40 → 5.76 / 5.44 / 5.12; Shelton 6.48 → 5.83 / 5.51 / 5.18.
- **Recommended k = 0.85 (GAME-DESIGN, Ryan decides).** Reason: "a bit" ≈ 10–20 %; 0.85 puts Alcaraz at about Sinner's current top speed and the slowest pro at 5.4 m/s; Ryan can compare 0.90 / 0.85 / 0.80 builds side by side in one session.
- Side effects to measure, not guess: (1) the share of contacts a body can reach falls below the 97.6 % in the :2597 comment, so more balls become winners; (2) the AI is slowed by the same k (same `moveBody`); (3) the camera follows a slower body (Camera Director); (4) foot-skate in the run cycle (Body Motion Engineer).
- **Agility differences:** the 20 non-rated pros all have agility 10 today. "Some players are more agile" is therefore carried only by body numbers for 20 of 22. The Skills & Progression Coach proposes speed/agility ratings for all 22 with evidence (GAME-DESIGN, Ryan approves). Ratings multiply the same way, so they survive the slowdown.

### 0.3 The current player-select screen (delete it; no back-compat)
| Piece | Where | Action |
|---|---|---|
| Card grid module `window.Lockerroom.render` (CSS, `sprite()` 11×16 canvas, 8 skill bars, "SELECTED" tag) | `src/lockerroom/lockerroom.js` (87 lines); script tag `index.html:3289` | **Delete the file and the tag.** |
| Start flow steps: 0 welcome, 1 match, 2 court, **3 "locker room door" (`sfLockerdoor`, `#sfEnter`) — an extra click that does nothing but open step 4**, 4 locker room (`#sfLocker` + first-serve buttons) | `src/start/flow.js:96-110, 123, 128-129` | Delete step 3 and its CSS (`.sf-lockerdoor`), rewrite step 4 to mount the gallery. Court is chosen in step 2, so the gallery already knows the surface. |
| Opponent choice: `choosePlayers(youId, surface)` makes you slot 0 and "the first roster entry that is not you" slot 1 (`index.html:280-286`). With 22 pros the opponent is always Sinner (or Alcaraz if you are Sinner). | `index.html:281` | Replace with a seat list (two picks) — same change PvP Phase 0 needs. |
| `startMatch({bestOf, tbTo, surface, playerId, firstServer})` takes one `playerId` | `index.html:3167`, `flow.js:129` | Becomes `seats: [{id, controller}, {id, controller}]`. |
| Docs naming the old agent/module | `CLAUDE.md:38`, `agents/README.md:25`, `agents/agents.json:51,182,190-196`, `agents/supervisors.json:52,56`, `docs/agents/ROUTINES.md`, `agents/locker-room-designer/` | Update or remove in the same commit. |

### 0.4 3D rendering approach in use — and whether a rotating cylinder gallery fits the perf gate
- **There is no WebGL, no three.js.** The game is Canvas 2D (`index.html:407`, `getContext("2d")`; the only other canvases are small 2D buffers). "3D" is **software projection**: `proj(x,y,z)` (:471) plus a fixed-bone-length 3D skeleton (`src/body/skeleton.js`) whose joints are projected and painted as capsules in depth order (`SegmentPaint.order`, `src/players/segment-paint.js`; `drawCapturedFigure`, `index.html:718-1260`). The head is already a 3D skull with hair, cap, band, beard, painted from the camera's side (:1119-1230); "from behind: hair / cap, never the face" is already coded (:985, :1155).
- `lookOf(P)` (:1259) turns each pro's `look` data (hair texture, cap front/back, band, beard, curls, sleeves, wristbands) into the paint parameters. `src/players/looks.js` has the look + outfits per court for **all 22**.
- **Feasible without new libraries.** A cylinder carousel is a 2D draw of N cards placed at angle φ_i = i·2π/N − θ: x = cx + R·sin φ, depth scale (cos φ + c)/(1 + c), back-to-front. With 22 pros only the ±70° front arc (≈ 6–8 cards) needs painting. The turn-around is the **same skeleton yawed about the vertical axis** (back view → front view over ≈ 0.9 s, eased) and painted at low resolution (e.g. 120×168) then scaled with `image-rendering: pixelated` for the pixel look. Cost is a few dozen capsules per figure, painted only in the menu.
- **Perf gate (p95 within +1 ms of main, zero new per-frame allocations in the match path):** satisfiable because the gallery is a separate scene: its own `<canvas>` and its own `requestAnimationFrame` loop that exists **only while the gallery is open** and is cancelled on close. The existing `frame()` loop keeps running behind the start overlay today (`index.html:2899-2912` runs every rAF; `StartFlow.isOpen()` is only checked for input) — that is already true and must not get worse. Rule for Builder: **no edit inside `frame()`/`stepRally`/`moveBody` for the gallery**; shared figure-painting code is extracted to a `src/` module and the match path calls it with identical results (pixel-diff proof, see order to Player Artist).
- **Gaps that block a literal "3D turn" for all 22:**
  1. **Skeleton bone tables exist for only Alcaraz and Sinner** on main (`src/body/skeleton.js:44-66`, `SKELETONS`). The Anatomy Lab delivered bone tables for Shelton, Tien and Nadal on the walk-on chain (RD.3, per the RD manager's Dec 1 report). The other 17 need tables (SOURCED height/weight + ESTIMATED ratios, labelled) before they can be posed. → Anatomy Lab order.
  2. **No pose with arms crossed / a shrug exists** (`rg "shrug|crossed" src` finds nothing). It must be authored by forward kinematics inside `datasets/anatomy/joints.json` limits. Whether `joints.json` has a shoulder-elevation (shrug) range is **not yet checked** → Body Motion Engineer step 1.
  3. **No portrait photos are in the repo or on the box** (`datasets/players/*/images/` holds only `.gitkeep`; media is "local only"). Portraits must be rendered from the look data, not cut from photos.

### 0.5 Per-player appearance research in the repo
- `datasets/players/<id>/appearance.json` exists for **22 playable pros** plus Bublik and Cerundolo (24 files with `personality.mannerisms/celebrations` text). Rublev, Rune, Ruud, Tsitsipas have no `appearance.json` and are **not** playable.
- Looks in code (`src/players/looks.js`, 22 pros): `seen` says **14 from a clip** (outfit read from Ryan's footage, file named), **5 "signature"** (well-known look, no clip: Tiafoe, Djokovic, Federer, Nadal, Kyrgios), Zverev from Ryan's direction; Sinner and Alcaraz are hand-made in `index.html:232-250` from clips.
- **Per-court outfits:** grass is all-white for every pro (dress-code rule). **15 of 22 have clay identical to hard** (same shirt and shorts: copied forward, not from a clay clip); only Sinner, Alcaraz, Shelton, Lehecka, Djokovic, Federer, Nadal differ (MEASURED from `outfits-probe.json`). So "different courts → different appearance" is real for ≤7 players and a **GAP** for 15.
- **Favourite colour: GAP for all 22.** No repo file has a "favourite colour" or "most worn colour" field (search of `datasets/players/*/*.json` returned nothing). What is SOURCED is the colour of the kit seen in a named clip (hex per court). That is "colour worn in clip X", not "most worn". The gallery may use it only under that label.
- `src/players/looks.research.js` is an empty importer (`const R = {}`); no researched `appearance.grok.json` has landed.

### 0.6 PvP — where infrastructure stands
No PvP code exists. `/workspace/out/pvp-plan/PLAN.md` is a plan only (Phase 0 seats refactor 3–5 d, Phase 1 local hotseat 2–3 d, Phase 2 online 1v1 10–15 d after a 2-day spike, Phase 3 doubles). The 2-slot assumption sits on ~81 lines. A human today only **steers** (WASD/stick), split-steps (Shift), slides (Space), slices (E), aims serves (arrows), picks a shot route (arrows while a ball comes); **every hit is automatic** (`index.html:2784, 2806`). Ryan's three pending decisions from PLAN.md remain **unanswered**: (1) infrastructure (static WebRTC vs one small Cloudflare Worker), (2) roster size and duplicate picks, (3) online rules (host-authoritative, no pause, no host migration, dropped player not replaced by AI). t190u adds a fourth question: does "full control over their players" mean the same controls as today for both humans, or a new manual swing?

---

## 1. Rules that apply to every order (paste once into each DM, or point to this file)

**Gates (every hand-in must show evidence for each; "not run" is allowed only with the reason):**
- **G1 Perf.** p95 frame time within **+1 ms** of main with the existing harness (`/workspace/out/walkon-int-perf/perf.mjs`; ≥300 kept frames after 80 warm-up, 400×800 at DPR 2 and a desktop size, moving case, **ABBA order** over at least 3 passes) and **zero new per-frame allocations in the match path** (heap sample over 600 frames, main vs branch). The menu/gallery is a separate scene with its own loop that exists only while open.
- **G2 No fallbacks, no back-compat.** Delete the old code in the same commit. No feature flag, no shim, no "legacy path", no silent AI takeover, no default for a missing datum (an id missing from a table throws or the beat is skipped with a named gap).
- **G3 Labels.** Every number and every claim carries MEASURED / SOURCED / ESTIMATED / GAME-DESIGN with its method or URL; unknown is `null` plus a reason. Never a stand-in clip, never an invented value.
- **G4 Left-handers are only Shelton, Tien and Nadal** (`src/players/handedness.js`, SOURCED ATP "Plays:"). Any pose, portrait or control that mirrors must be checked on these three with a left-hand test (which hand holds racket, ball, wave), and must not mirror anyone else.
- **G5 Work visibly on your desktop** for anything that is looked at (films, stills, renders, the browser): one browser at a time, close what you open, box load ≤ 8 and MemAvailable ≥ 3 GiB before heavy work, honour any quiet window the managers announce, never kill a process you did not start.
- **G6 Delivery.** Local commits only, on a branch `agent/<your-slug>-20261201-002<letter>` based on the current `main` tip (check `git ls-remote origin main`; it was `8c48d4b` at writing). Hand-in = **one combined report** to your manager with: branch + tip sha, `git diff --stat`, sha256 of the patch/mbox, test counts before/after (same command both times), perf and allocation numbers, screenshots/clips with paths, a self-reflection with ≥ 3 red-team points, confidence level. **Never push, never open a PR.** Only Kyle pushes, after testing, and Ryan approves.
- **G7 Messaging.** Subject `[HQ][DEPT][from→to][TASKID][TYPE]`; one ask per message; reply to your manager only; do not message Ryan; log the event in the record file.
- **G8 Time.** Quote times in ET from `TZ=America/New_York date`, never from memory.

### Agent efficiency preamble (paste at the top of every DM, unchanged)
> **How to work this order — read once, then act.**
> 1. Open your own notes file (`agents/<your-slug>/LOG.md`) and put a **PRIORITIES list at the very top**: at most 5 lines, ordered, each line = one deliverable + its due time (ET) + the file it lives in. Re-sort it whenever anything changes. That is the only planning document you keep.
> 2. Do the finish-or-park step of this order first. Parking means one line in the log: what is half done, where, and the one command to resume. Nothing half-done stays unlabelled.
> 3. Start on priority 1 within your first turn. Do not wait for a reply unless you are blocked; if blocked, send one message with your default and keep working on priority 2.
> 4. Read before you ask: the files named in this order are the complete inputs. Do not re-open sources you already hold; cite them.
> 5. Batch independent commands in one call. Never poll; wait with a notification. Never leave a browser, server or render running when you stop.
> 6. Measure before you claim. Re-run any number you report once yourself; label it.
> 7. One combined hand-in per order, not a stream of notes. Report only decisions, evidence and gaps; keep it under one page above the evidence list.
> 8. If a number, date or fact in this order looks wrong or stale, say so in your ACK in one line and proceed on your best reading.
> 9. At the end of every turn: update the PRIORITIES list, log the next step and its time, and stop. Silence is correct when nothing needs anyone's action.

### Order of work (Kyle's sequence; durations ESTIMATED, working days)
1. **002.A Slowdown + per-player agility — small (1–2 d).** One constant, ratio test, re-measure, Ryan picks k from 3 builds.
2. **002.B Gallery scene (4–7 d)** — artist (head/portrait paint extraction), builder (carousel scene, flow), body motion (turn-around), after **002.A** merges its constants only for the stats numbers.
3. **002.C Pose library (3–5 d, parallel with B's second half)** — one pose per pro from sourced mannerisms, default arms-crossed + shrug.
4. **002.D Per-court outfits and accent colours (2–4 d, parallel)** — fill clay/hard gaps with film; accent colours with sources.
5. **002.E PvP (Phase 0 → Phase 1 first, 5–8 d; online later)** — after Ryan answers the three pending decisions plus "what is full control". The gallery is built seat-aware from day one (one or two seats), so PvP does not re-do it.

---

## 2. Shared specs (every order below points here — one definition, no copies)

### 2.1 Gallery scene spec (002.B) — what Ryan asked, turned into testable lines
1. **A separate scene.** `src/lockerroom/gallery.js` (new) mounts one `<canvas>` inside the start-flow step "LOCKER ROOM". Its own `requestAnimationFrame` loop starts on open and is cancelled on close; no code in `frame()`.
2. **Cylinder carousel, sideways scroll.** All playable pros stand on the rim of an imaginary cylinder; the selected one faces the camera at the front; neighbours curve away left and right (smaller, slightly dimmer, yawed toward the axis). Input: ←/→ and A/D (one step per press), drag/swipe (momentum, snaps to nearest pro), mouse wheel, Enter = pick, Esc/Back = leave. Snap animation 0.35–0.5 s eased (GAME-DESIGN, Camera Director tunes). Wrap-around.
3. **Turn-around on every new selection.** When a pro becomes the selected one he starts **facing away** (back to us, as on court), turns about the vertical axis to face us over 0.8–1.0 s (GAME-DESIGN), settles into his **pose** (2.3), then his **stats are revealed** one by one (typed/rolled pixel text, 60–80 ms apart). Skipping to another pro mid-animation restarts cleanly with no pop (the new pro starts from his own back view).
4. **A real head portrait, pixelised.** A large head-and-shoulders portrait panel (rendered live from the same skull/hair/cap/band/beard code as the match — **no photos**, none exist) drawn at ≈ 96×96 internal pixels, nearest-neighbour scaled, in the outfit for the chosen court. Name banner in the player's accent colour (2.4), country code, handedness (LEFT-HANDED only for Shelton/Tien/Nadal).
5. **Stats shown:** height (m, SOURCED ATP), weight (kg, SOURCED), reach (m, from `bodyStats`, MEASURED by formula), handedness, **top speed (m/s) and acceleration (MEASURED by the headless sprint after 002.A lands)**, and the 8 skills as bars. A stat whose source is missing is not drawn as a number; it shows "—" and is listed as a GAP in the report. Never an invented number.
6. **Per-court look.** The gallery receives the surface chosen in step 2 and dresses every pro in `outfits[surface]`; going Back and choosing another court re-dresses the carousel live. Where a pro's clay outfit is a copy of hard (15 of 22 today) the card carries a small "clay look not yet filmed" tag **in the report, not on screen**; on screen he simply wears the copied outfit. Grass is all-white by the dress-code rule.
7. **Seat-aware.** Opens with `seats = 1` (pick your pro) or `seats = 2` (P1 picks, then P2 picks; or two cursors in hotseat). Duplicate picks follow Ryan's roster decision (Decision 2 in the summary). Output is `{seatIndex: playerId}`; `startMatch` takes that.
8. **No old UI.** `src/lockerroom/lockerroom.js`, `.lr-*` CSS, `sfLockerdoor` and step 3 are deleted in the same commit (G2).
9. **Accessibility and sizes:** keyboard-only works; `prefers-reduced-motion` skips the turn and shows the pose; readable at 400 px wide, 800×400 landscape and 1280+; touch targets ≥ 44 px; no selectable text during the scene except the focused control (Ryan's no-selectable-text rule applies to play; keep the same user-select rules in the gallery).
10. **Perf for the scene itself (GAME-DESIGN targets, measured by QA):** ≥ 55 fps average on the box's headless run at 400×800 DPR 2 and at 1280×720; ≤ 8 figure paints per frame; no per-frame allocations after the first 30 frames (pooled arrays), checked by heap sampling.

### 2.2 Data contract (one file per pro, written by Research, imported by the Player Artist; same pattern as `looks.research.js`)
`datasets/players/<id>/gallery.json`:
```json
{
  "player": "shelton", "schema": 1,
  "accent": { "hex": "#e9ff5a", "label": "SOURCED|GAP", "from": "clip file / URL + timestamp, which garment", "kind": "kit colour seen in clip (NOT 'favourite' unless a page says so)", "contrastOnPanel": 7.9 },
  "favouriteColour": { "value": null, "reason": "no source found; searches tried: …" },
  "outfits": { "hard": { "from": "clip", "label": "SOURCED", "...": "garment hexes" }, "clay": { "label": "SOURCED|GAP", "from": "…" }, "grass": { "label": "SOURCED(dress code)", "from": "rule URL" } },
  "pose": { "id": "arms_crossed_shrug", "variantOf": null, "source": "appearance.json personality.mannerisms[0] / film still URL + time", "label": "SOURCED|ESTIMATED|GAME-DESIGN" },
  "stills": ["local path + URL + timestamp of the idle/pose reference frame (links only, stills local)"]
}
```
Generator `tools/grokbot/import_gallery.py` (Player Artist) writes `src/players/gallery-data.js` ("generated, do not edit"); the scene reads only that file. A missing file for a playable pro makes the build fail (G2: no default).

### 2.3 Pose + turn contract (owner: Body Motion Engineer)
`window.GalleryPose` (new file `src/body/gallery-pose.js`, pure like `WalkonMotion`): `pose(poseId, t, playerId) → joints` in the player's local frame (x = right, y = up, z = forward), `turn(t01, playerId) → yawRad` (π = back to camera → 0 = facing). Built from **joint angles by forward kinematics on the shared skeleton** (`src/body/skeleton.js`, fixed bone lengths) and checked with the skeleton's own `violations` against `datasets/anatomy/joints.json`. Default pose `arms_crossed_shrug`: forearms crossed over the chest, shoulders raised 2–3 cm and rolled slightly forward, weight on one leg, head level; shrug amplitude is **GAME-DESIGN** inside the anatomy limits. Left-handers: pose built from the player's own left/right (G4). Racket: held in the **racket-hand** only if the pose needs it (the Racket Coach supplies the rest grip; none is drawn crossing the body).

### 2.4 Accent colour rule (stats font + colours)
- Source order: (1) a colour a page says is his favourite/signature colour; (2) a garment colour from a named clip, per court (this is what exists today); (3) none → GAP (stats in neutral white, **no invented colour**). Today every pro is (2) or (3); (1) is empty for all 22.
- **Legibility is a gate, not a style:** WCAG contrast of text against the panel colour `#0e1729` ≥ 4.5:1 for stat text, ≥ 3:1 for large banner text and bars. Dark kits fail (e.g. Djokovic navy `#233a6e`, Fritz/Tien/Paul black): for those the accent is used for **fills, underline and bar colours** and the stat text is white. Lightening a colour to pass is a GAME-DESIGN choice and needs Ryan's yes (Decision 5); until then no tint is made.

### 2.5 Seat and control contract for PvP (002.E; full spec in PLAN.md §2–§6)
Seat table `{seat, team, controller: "human-kb-1"|"human-kb-2"|"human-touch"|"ai", playerId}`; `userInput/aiInput/ai/routePick/aim/slice` become per seat; `S.server` stays a team index in singles. Hotseat key sets (GAME-DESIGN, Controls Designer proposes in step 2 of his order, Ryan approves): P1 keeps WASD + Shift split + Space slide + E slice + arrows for aim and route pick (as today). P2 gets a disjoint set on the other half of the keyboard (move, split, slide, slice, aim, route pick) that two people can use at once. Constraints: no key shared with P1; none of Esc, V, 1, 2, Z (pause, camera, test keys); every key must register together with P1's keys (ghosting test on a standard keyboard).

---

# PART A — MANAGERS (5)

> Each manager: you receive the order, restate acceptance in an ACK within your first turn, assign the specialists below **only after** reading their section here (Kyle sends them their own copy too), review with your own evidence, and report once to Kyle. Reviews are re-runs, not reads: re-run ≥ 3 numbers and open ≥ 3 stills per hand-in.

---

## A1. Gameplay & Physics Manager — leads 002.A (slowdown) and 002.E (PvP)

**In flight (HQ records + last turn):** HQ-20261201-001 viewer clarity (Ball/Mocap/RD own it; Kyle tests live); Ball Physicist's r3 non-timing arms rebased on `ef76300` (PR #67 merged by Ryan Dec 1, 1:47 PM ET, per the ball-visibility record) with the 4:30 PM ET timing window for the ball cue; Controls Designer r3 hand-in waiting on a browser re-check; Camera Director r4 local tip rebased on `b1997f3`, full suite pending; Serve Controller r2 audit handed in; Skills Coach readiness note handed in (idle on profile/XP); Rules guide Controls-line recheck (coin-toss wording) came to you at 10:45–10:54 PM Nov 29.
**Finish / park first:** (1) Close the open reviews above in one pass: pass or return each with one line; do not start new reviews for them tonight. (2) Anything unfinished that touches `bodyStats`, `moveBody`, `planShot` reach or camera follow is **parked behind 002.A** (one line in log each). (3) Ball timing work continues; it is not blocked by this order.

**PRIORITIES (top of your log)**
1. 002.A: Skills Coach lands `MOVE_PACE` + ratio test; Ball Physicist measures reach before/after — due Dec 2 evening ET.
2. 002.A: Ryan's three-build comparison (k = 0.90 / 0.85 / 0.80) ready for Kyle — Dec 3 noon ET.
3. 002.E: Controls Designer's seat-control proposal + Serve Controller's per-seat aim audit — Dec 3.
4. 002.E Phase 0 plan with a go/no-go on Ryan's answers — Dec 4.
5. Existing reviews closed (above).

**Steps**
1. **ACK** to Kyle with restated criteria (below) and a committed date per priority.
2. **Assign 002.A** — Skills & Progression Coach (owner of the change), Ball Physicist (measure), Camera Director, Controls Designer, Body Motion Engineer (via PM manager request) per their sections. Acceptance for the whole workstream:
   - `MOVE_PACE` is the **only** new speed number; `top`, `accel`, `brake`, slide distance scale together (section 0.2). A unit test asserts for all 22 pros that `top_i/top_j`, `accel_i/accel_j`, `brake_i/brake_j` equal the main values within 1e-9 and `t90` is unchanged within 1 frame at 120 Hz.
   - A before/after table (`speed_baseline.js`-style, MEASURED, all 22) is in the hand-in.
   - Ball Physicist's reach share and rally stats before/after (seeded `Math.random`, ≥ 200 rallies per surface, AI vs AI) are in the hand-in, and any ball-speed retune is listed as GAME-DESIGN for Ryan, **not applied**.
   - G1 passes (p95 +1 ms, zero new allocations).
3. **Assign 002.E** per sections (Controls, Serve, Ball, Camera, Menus via WF). Hold implementation until Ryan answers Decisions 7a–7d; the spec work (inventories, proposals, measurements) starts now.
4. **Your own re-checks:** re-run `speed_baseline.js` / the browser baseline on the branch yourself; open the seat-control proposal and try the key set on a keyboard-ghosting list; read the diff of `moveBody` yourself (it must not change).
5. **Report** once per hand-in: result, evidence, gaps, confidence.

**Prompt wording for your assignments:** "Change one number, prove nothing else moved: the ratios between pros are the product. Show me the table before and after. If a measurement could be wrong, say what would show it." / "PvP is a plan until Ryan answers; do all the reading, measuring and proposing now, write no seat code yet."
**Gates:** G1–G8. Special: you reject any hand-in that edits `frame()`, `stepRally` or `moveBody` beyond the four lines in section 0.2.

---

## A2. Players & Motion Manager — leads 002.B (portrait/turn/poses), 002.C, 002.D

**In flight:** HQ-20261129-007 whole-body swing (Event 30: 12:01 PM hold check; Racket Coach inventory fixes accepted; Body Motion Engineer feet-integration plan is paper only and waits for RD's serve set and the blind check); HQ-20261129-002 player anatomy (Player Artist hand-in and your return, Event 25–26); Player Artist walk-on looks (001.PM.1); the Player Artist's re-pin of the walk-on paint data sha (`0390b988` → landed `f0d65dc6`) was asked by WF/Menus Builder and not yet answered.
**Finish / park first:** (1) Tell the Player Artist to **re-pin the walk-on paint test first** (15-minute job, unblocks 29 skipped tests). (2) Body Motion Engineer: whole-body swing remains on its hold; the gallery pose work is **additional**; park feet integration with its resume command. (3) Racket Coach stays on the stroke-path build; its gallery request is 1 small item.

**PRIORITIES**
1. Player Artist: re-pin walk-on paint sha (Dec 2 AM).
2. Skeleton readiness for the gallery: bone tables for all 22 (Anatomy Lab via RD) and `joints.json` shrug range check (Body Motion Engineer) — Dec 2.
3. Head/portrait painter extraction with pixel-diff proof (Player Artist) — Dec 3.
4. `GalleryPose` + turn-around prototype on Sinner, Alcaraz, Shelton (a lefty) — Dec 3–4.
5. Pose library for all 22 and per-court outfit import — Dec 5–6.

**Steps**
1. ACK to Kyle; request from RD (one message): bone tables for the 17 pros without one, `gallery.json` per pro (2.2), clay/hard film for the 15 copy-forward outfits.
2. Assign: Player Artist (portrait paint extraction + `import_gallery.py` + outfit dressing), Body Motion Engineer (`GalleryPose`, turn, per-pro pose build, foot-skate check for 002.A), Racket Coach (rest grip + racket orientation for poses that hold it).
3. Review each hand-in with **your own** renders: open the gallery at 400 px and 1280 px for Sinner, Alcaraz, Shelton (lefty), Djokovic (dark kit), Nadal (lefty, bandana) in all three surfaces (15 stills). Check the left-hand test on the three lefties yourself (G4). Reject any pose with a joint outside `joints.json` limits or a bone length change.
4. Check that the portrait painter used by the gallery is the **same function** the match uses (diff the call sites), and that a golden-frame pixel diff of the match shows 0 changed pixels outside the head region changes the Artist declared.
5. Report to Kyle once per hand-in.

**Prompt wording:** "He has to read as *that person* at a glance: the signature first (cap, headband, bandana, hair), then the kit for this court. If you cannot tell who it is with the name hidden, it is not done." / "One skeleton, no second figure model."
**Gates:** G1–G8, plus: portrait painter extraction is byte-for-byte equal on match frames (pixel-diff 0 on the 22 × 3 surfaces at the standard camera, tolerance 0).

---

## A3. Research & Data Manager — leads the data for 002.B/C/D

**In flight (records Dec 1, ET):** walk-on RD.2 (film pre-scan delivered; Batch A split: Shelton, Nadal, Auger-Aliassime Dec 3 11:00 PM; Tien, Cobolli, Lehecka, Nakashima Dec 4 6:00 PM; B Dec 5, C Dec 6, D Dec 7); US Open r5 (Scout draft built; captures needed; due Dec 4 10:00 AM); RD.4 second blind reader (Match Film Analyst, due Dec 3 noon); 007.PM.checks two film checks (Anatomy Lab, hand-in ≈ 1:00 AM Dec 2); volley batch 1 (Match Film Analyst, noon Dec 2 for the SMA 8 PM milestone); SMA commit on top of `57a4429` (3 takes restored, `fils_sl_1` 118→115, `kyrgios_sl_3` rejected); viewer clarity HQ-20261201-001.
**Finish / park first:** keep every dated item above. **Park** walk-on Batches B, C, D (Dec 5–7) one slot each behind the new data (priorities 1–3 below); one line in your log, tell Kyle which dates move (Kyle may overrule). Nothing else moves.

**PRIORITIES**
1. `gallery.json` (2.2) for the 22 playable pros: accent colour (SOURCED or GAP), pose proposal from sourced mannerism, outfit sources per court — **Dec 3, 6:00 PM ET** (ESTIMATED; Scout does the film reading).
2. Bone tables for the 17 pros missing one (Anatomy Lab) — Dec 4.
3. Clay/hard outfit film for the 15 copy-forward pros — Dec 5.
4. Sourced benchmark for pro movement speeds (for Ryan's k decision) — Dec 2.
5. Existing dated deliveries (above).

**Steps**
1. ACK with dates; tell Kyle which walk-on batches slide.
2. **Assign the Scout** `gallery.json` for all 22 with these exact rules: accent colour from a named clip garment per court (hex read from a still **viewed**, not guessed from a name), `favouriteColour.value = null` with the searches tried unless a page states it; per-court outfit: for the 15 pros where clay == hard, find a clay-court clip (Roland-Garros / Monte-Carlo / Madrid official channels are already cleared per your Dec 1 decision) — if none, `clay.label = "GAP"` with searches tried; **no stand-in clip**.
3. **Assign the Anatomy Lab** bone tables for the 17 missing pros using the same method and labels as Sinner/Alcaraz/Shelton/Tien/Nadal (SOURCED height/weight, MEASURED ratios where film allows else ESTIMATED with the method named), plus the shrug range question: does `datasets/anatomy/joints.json` list shoulder-girdle elevation? If not, the Lab sources one (ESTIMATED with citation) so the Body Motion Engineer can clamp.
4. **Assign the Match Film Analyst** (light work, between its volley batches): for each of Shelton, Tien and Nadal first, then the others, the **between-points idle pose** (standing, hands, shoulders, towel/ball handling) with film link + timestamp + a still, so poses are sourced from film, not invented.
5. **Assign the Scout/Match Film Analyst** a sourced look for pro movement speed: any official or peer-reviewed in-match top-speed figure for pro tennis (page opened, URL, number, conditions) — result is a SOURCED context line for Ryan, not a spec.
6. Review: reopen ≥ 3 players' stills per delivery; check that no accent hex was typed from a colour name; check a lefty's left-hand pose reference.
7. Report once per delivery to Kyle.

**Prompt wording:** "Every colour has a frame number. If you cannot show me the frame, it is null, not 'probably navy'." / "Favourite colour means a page says so; a kit colour in a clip is a kit colour. Label it so."
**Gates:** G2–G8; time-box film reading; one browser at a time on the desktop; boxes ≤ load 8.

---

## A4. World & Front-end Manager — leads 002.B scene build and the flow rewrite

**In flight (records, Dec 1 late):** walk-on integration: Menus Builder hand-in (Event 206) of walkSpeed = mean, keyed benches, rotDeg narrowing at tip `33b043a` on `62ed4ed` in `/workspace/Tennis101-fmb-walkspeed`, awaiting your review and two answers (who writes `benchSide`; ask the Player Artist to re-pin); Court r4.1 second hand-in passed (`1f499c5f`); US Open r5 pending; Wimbledon film-look Dec 3 noon; Roland-Garros Dec 4 noon; rules screen (Rules guide) fixing the coin-toss line.
**Finish / park first:** (1) Answer the Menus Builder's two questions now (one-line message) and review `33b043a`; (2) walk-on **stays on its dates** (RD-reported) but gets no new scope; (3) the gallery is the Menus Builder's next job after step 1 below; park nothing else.

**PRIORITIES**
1. Review `33b043a` + answer benchSide / re-pin questions (Dec 2 AM).
2. Gallery scene spec sign-off with Menus Builder, Player Artist, Camera Director (a one-page agreement on the 2.1/2.2/2.3 interfaces) — Dec 2.
3. Gallery prototype (carousel, no real figures: coloured placeholders from `looks`) with perf numbers — Dec 3.
4. Flow rewrite (delete step 3 and `lockerroom.js`), seat-aware API — Dec 4.
5. Walk-on dated items (above).

**Steps**
1. ACK; send the Menus Builder, Court & Venue Designer, Guide Writer and Rules guide their orders.
2. **Interface agreement** (message to the three owners): gallery reads `window.GalleryData` (generated), `GalleryPose` (BME), the shared head painter (Artist); the scene writes `choice.seats`. Nobody edits another owner's file.
3. **Review** the prototype with your own eyes at 400 px, 800×400, 1280: carousel snap, wrap-around, keyboard, drag; check the old step 3 and `lockerroom.js` are gone (`rg -n "Lockerroom|sfLockerdoor|lr-card" .` returns nothing); run the perf harness yourself ABBA ×3.
4. **Court & Venue Designer** supplies the locker-room backdrop (2D, in the existing palette) — no new assets over 100 KB, drawn in code.
5. Report to Kyle once per hand-in.

**Prompt wording:** "The old locker room is a web form. The new one is a place: you walk along a curved wall of players. Make that feel physical, and keep it light on the machine."
**Gates:** G1–G8; the match path is untouched (diff shows no change to `frame()`, `stepRally`, `moveBody`).

---

## A5. Release & Records Manager — records, QA, release hygiene for all five workstreams

**In flight:** you relayed the Dec 1 12:00–12:50 PM ET hold (passed to QA and the Records Keeper); QA has had no task since r2 was accepted (Nov 11); the Records Keeper's last task was the `records/log` fast-forward to `193d6c4` (Nov 11).
**Finish / park first:** nothing open that needs finishing. Confirm in one line to Kyle that no hold or browser job of yours or your two agents is still running.

**PRIORITIES**
1. Open `records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md` with the event table and the open-decisions list (Dec 2 AM).
2. QA harness for the five workstreams (below), ready before the first hand-in lands — Dec 2 evening.
3. Branch/base ledger: one table of every branch, base sha, tip sha, status, owner (updated each hand-in).
4. Release readiness checklist (what must be true before Kyle pushes) — Dec 3.

**Steps**
1. ACK. Assign the **Records & Release Keeper** (record file, ledger, `CLAUDE.md`/`CHANGELOG.md`/version entry text, removal of old agent docs) and the **Integration QA Tester** (harness).
2. **QA harness acceptance (assign to QA):** one command each for (a) speed baseline (`speed_baseline.js` style, 22 pros, JSON), (b) perf ABBA ×3 with p95 and heap-allocation sample, (c) golden-frame pixel diff of the match at 3 surfaces × 2 sizes, (d) gallery screenshot matrix (22 pros × 3 surfaces × {400×800, 800×400, 1280×720} = 198 stills, montage sheets of 22), (e) hotseat PvP script (two key sets pressed together), (f) left-hand test on Shelton, Tien, Nadal. Each prints PASS/FAIL and writes JSON.
3. **Your own check:** run (a) and (b) on main yourself so the baselines are yours, then on each branch.
4. Enforce **no push**; confirm to Kyle before each push request that: tests at or above baseline on the same command, G1 passes, version entry and docs are updated, every sha256 re-verified.
5. Report to Kyle.

**Prompt wording:** "A hand-in without a before number is not a hand-in. Get the baselines first, on main, written down, before anything else exists."
**Gates:** G1–G8.

---

# PART B — GAMEPLAY & PHYSICS SPECIALISTS

---

## B1. Skills & Progression Coach — OWNS the slowdown change (002.A)

**In flight:** nothing active. Last: readiness note for HQ-20261111-006.GP.1 handed to the GP manager (Skills contract matches `agents/README.md` line 53; the intended Profile contract line is not in that file and you did not add it); idle on profile/XP work.
**Finish / park first:** nothing to finish. Park profile/XP work with one log line (it is not touched by this order).

**PRIORITIES**
1. `MOVE_PACE` change + ratio test + before/after table — Dec 2, 6:00 PM ET.
2. Speed/agility ratings for all 22 pros (proposal with evidence, GAME-DESIGN) — Dec 3, noon ET.
3. Three comparison builds k = 0.90 / 0.85 / 0.80 for Ryan — Dec 3.

**Steps**
1. Branch `agent/skills-progression-coach-20261201-002a` from main tip. Read section 0.1–0.2 and `/workspace/out/kyl19-orders/speed_baseline.js`.
2. **Make the change exactly as section 0.2:** add `const MOVE_PACE` above `bodyStats` (`index.html:~254`), multiply `top`, `accel`, `brake` (:259, :263, :264), and the slide distance (:1879). **Touch nothing else.** `MOVE_PACE = 0.85` is a placeholder labelled GAME-DESIGN, Ryan decides.
   - Acceptance: the diff in `index.html` is ≤ 6 changed lines; `git diff -U0 | rg "moveBody|stepRally|frame\("` returns nothing.
3. **Ratio test** (new `tests/pace-ratios.test.mjs`, node, uses the same vm-extraction as the other tests or a `src/` module if you move `bodyStats` there — moving it is allowed only if the match path calls the same function with the same results): for all 22 pros assert `top`, `accel`, `brake` equal `MOVE_PACE ×` the main values (hard-code main's 22×3 numbers from `BASELINE-speeds.json`) within 1e-9, and `reach` unchanged.
4. **Re-run the headless sprint** (`browser_baseline.mjs` against your branch) and report t90, 5 m time, stop distance for 22 pros. Acceptance: t90 within one 120 Hz frame (8.3 ms) of main for all 22; top speed = k × main within 0.5 %.
5. **Ratings proposal (no code):** for the 20 pros at default 10/10, propose `speed` and `agility` (1–20) with evidence: build (height/weight from `bodyStats`), role (baseliner, serve-and-volley, counter-puncher), RD's `appearance.json` style notes, any film-based speed evidence the Scout finds. Table: pro, proposed speed, agility, evidence line, label GAME-DESIGN (ESTIMATED where it rests on a measurement). Keep the **spread** at least today's (top ×1.19, accel ×1.53) — Ryan said keep each pro's character. Alcaraz stays the most agile; Sinner's ratings stay.
   - Acceptance: every rating has a one-line evidence reference; no rating is justified by "feels right".
6. **Three builds** (k = 0.90, 0.85, 0.80) as three local commits or one branch with a one-line switch, each with the same table, so Ryan can try them. Not pushed.
7. Hand in once to the GP manager.

**Prompt wording:** "One knob, many bodies. If a pro's character shifts when you turn the knob, the knob is wrong. Prove the ratios, then show the table." / "A rating is a claim. Put the reason next to the number."
**Gates:** G1 (the change must not alter p95 or allocation: it is constants only), G2 (no per-player pace override, no flag), G3, G6.

---

## B2. Ball Physicist — measures what the slowdown does to rallies (002.A) and owns shot events for online play (002.E)

**In flight:** ball-visibility order HQ-20261129-006.GP.1 — r3 non-timing arms rebased on `ef76300` (after PR #67 merged by Ryan, 1:47 PM ET Dec 1); the 4:30 PM ET timing window for the ball cue (unchanged per the GP manager); `timing4.mjs` runs with Chrome (they ran during the 12:00–12:50 PM ET hold, which the PM manager flagged); you relayed Ryan's viewer request (now HQ-20261201-001, owned by RD and the Motion Capture Analyst).
**Finish / park first:** finish the timing window and the r3 hand-in; **do not start 002.A measurements until your timing window is closed** (one box, quiet). Park nothing else.

**PRIORITIES**
1. Close ball-visibility r3 (timing window, hand-in) — as scheduled.
2. 002.A reach/rally measurement before/after — Dec 2 evening (needs B1's branch).
3. 002.E `SHOT` event design (what the host sends per contact) — Dec 4.

**Steps**
1. **Before/after harness** (new `tools/rally-sim.mjs`, local): headless page, stub `Math.random` with a seeded PRNG (mulberry32; the game uses unseeded `Math.random` on 17 lines, PLAN.md §0, so this is the only reproducible way), run AI vs AI rallies for 200 points per surface on main and on B1's branch. Report per surface: share of contacts where `dist ≤ B.top × T` (the "97.6 %" claim at `index.html:2597`; check whether it still holds on main first, MEASURED), rally length distribution (mean, p50, p90), points ending in an unreachable ball, aces, double faults.
   - Acceptance: main numbers reproduce within noise in two runs (same seed ⇒ identical); branch numbers are in a table beside them.
2. **Do not retune ball speed.** If the reachable share falls materially, write a **GAME-DESIGN proposal** (which constants: `index.html:2539-2541` ball speeds, `planShot` reach margin) with the predicted effect from your harness, for Ryan. Not applied.
3. **PvP (spec only until Ryan answers):** from PLAN.md §2 write the exact `SHOT` payload (the `planShot` plan ≈ 25 numbers + hitter seat + clock) and confirm that `stepRally` computes the ball only from `sh.t` (PLAN claims it; re-read `2774-2803` yourself and say whether you agree). List every `Math.random` the host must own (17 lines).
4. Hand in to the GP manager: tables, harness, proposal.

**Prompt wording:** "Seed it, run it twice, get the same answer, then change one thing. If the reachable share moved, say by how much and what you would touch — but touch nothing." / "The ball plan assumes a body speed. Check the assumption on the new speed, in numbers."
**Gates:** G1, G3 (labelled), G5 (your timing runs use Chrome: honour quiet windows; close browsers after each run).

---

## B3. Controls Designer — seat controls for two humans (002.E) and stick feel at the new pace (002.A)

**In flight:** r3 hand-in queued: a browser re-check scheduled to run after the 12:50 PM ET hold (transcript at 11:32 AM Dec 1); you handled the touch gestures for slide, split step and slice (HQ-20261118-002.GP, no visible buttons, no two-finger tap, not swipe-toward-target) and the shot-route aiming compatibility.
**Finish / park first:** **run the queued browser re-check now (the hold ended at 12:50 PM) and hand in r3.** Park nothing else; this order's work starts after r3 is in.

**PRIORITIES**
1. Hand in r3 (re-check done) — Dec 2 AM.
2. Seat-control proposal (keys, ghosting test, touch policy) — Dec 2 evening.
3. Stick feel check at the slower pace — Dec 3.

**Steps**
1. **Seat-control proposal** (document only): list every current input from `userInput` (:1916), `aimInput` (:1924), keydown (:3206-3230), gestures (`src/controls/gestures.js`), route pick (`src/controls/route-pick.js`). For P2 propose a disjoint key set (rule in 2.5). Test **n-key rollover** on the keys P1 and P2 use together: the standard keyboard ghosting pairs — report which combinations fail on a typical membrane keyboard (list the known ghosting cases for the proposed keys from the keyboard matrix reasoning, ESTIMATED; real hardware test is Ryan's).
   - Acceptance: a table `action | P1 key | P2 key | touch`; no shared key; Esc/V/1/2/Z untouched; one key per action; both players can slide + move at once.
2. **Touch policy for PvP:** one stick and one screen means **no touch hotseat** (PLAN.md Phase 1); online touch is one seat per device. Write that as a rule; Ryan confirms.
3. **Full control — what it means today:** list the human's complete input set (move, split, slide, slice, serve aim, route pick) and state plainly that hits are automatic (`index.html:2784, 2806`). Prepare a **one-page option for Ryan:** (a) both humans get today's controls (recommended, no new mechanic) or (b) a swing/timing button (new design, large change). Do not build (b).
4. **Stick feel at k:** the touch stick reaches full speed at a 28 px drag (`index.html:3270`, Nov 30 change). With top speed ×k the same drag gives slower motion; check that a drag that used to map to "full speed" still does, and that the 4 px dead zone is unchanged. Report whether any number should move (GAME-DESIGN, not applied).
5. **Phase 0 + Phase 1 implementer (blocked until Kyle says go, after Ryan answers Decisions 7a–7d):** you are the single owner of the seats refactor in `index.html` (PLAN.md §6): seat table, `userInput/aiInput/ai/routePick/aim/slice` per seat, `S.server` as team + `S.serverSeat`, `choosePlayers(seats)`, `startMatch({seats})`, then the hotseat key set. Other agents give you specs and patches; **nobody else edits `index.html` seat code**. Until the go: write the exact change list (the ~81 slot-0/1 lines from `rg -n "pos\[0\]|server === 0|i === 0|\[0, 1\]|1 - hitter|aiInput|userInput" index.html`, grouped by function with the seat rule for each). Acceptance for the later build: single-player p95 within +1 ms and zero new per-frame allocations (G1), test suite at or above the baseline on the same command, hotseat script (QA (e)) passes, no 2-slot code left beside the seat code (G2).
6. Hand in to the GP manager.

**Prompt wording:** "Two people, one keyboard: nobody may block the other. Prove it with pairs, not hope." / "Full control is a promise. Say exactly what each player controls, and what the game still does for them."
**Gates:** G2 (no key aliases kept from the old scheme), G3, G6.

---

## B4. Serve Controller — per-seat serve aim and the serve start for two humans (002.E)

**In flight:** r2 audit handed in to the GP manager (playback does not add a lean away: the backward lean is already in the stored packages, 40 of 44 at contact; Alcaraz's live default is not Ryan's Video 1 take); nothing pushed; no playback change.
**Finish / park first:** nothing to finish. Park serve-rebuild follow-ups with a log line.

**PRIORITIES**
1. Serve-aim per-seat audit (which lines assume the human is the server) — Dec 2 evening.
2. Serve flow when seat 1 is human (who aims, who gets the pick window) — Dec 3.

**Steps**
1. List every place aim exists only for `S.server === 0`: PLAN.md names `index.html:2423, 2446, 2454, 2759`; re-read them yourself and add any it missed (`rg -n "server === 0|server == 0" index.html`).
2. Specify the serve flow for 2 humans: the server aims with their own keys; the receiver gets the existing route-pick window; timing of the toss/aim window when the server is the far-court seat (camera and screen mapping come from the Camera Director's seat view).
3. Serve clip contact event: the serve clip fires `hitBall(i, true)` from inside `stepMotion` (PLAN.md §0). For hotseat nothing changes; for online it needs a hook (Ball Physicist's event). Write the **minimum hook** as a proposal with line numbers.
4. Hand in (document + a small test that proves a far-seat human serve receives aim input headless) to the GP manager.

**Prompt wording:** "Wherever the code says 'the human is slot 0', say which seat should own it. List them all; I will count."
**Gates:** G2, G3, G6; no change to captured serve motion data.

---

## B5. Camera Director — follow camera at the new pace (002.A), gallery camera (002.B), per-seat view (002.E)

**In flight:** r4 camera work passed the manager; local pre-push chores done: rebased onto `b1997f3`, evidence README fixed, outcome line added; only 5 files differ from main; the **full suite on the rebased branch has not run** (waits for box load < 6; a 30-minute routine retries); push waits for Kyle's check and Ryan's approval.
**Finish / park first:** run the full suite when load allows and hand in; keep the routine only until it runs once, then delete it. Park nothing else.

**PRIORITIES**
1. Full suite on the rebased branch → final r4 hand-in.
2. Camera follow at k = 0.85 (before/after) — Dec 3.
3. Gallery carousel camera parameters (turn timing, snap easing, depth scale) — Dec 3.
4. Per-seat view spec (guest sees itself near; 180° court rotation at the network edge) — Dec 4.

**Steps**
1. **Follow camera at the new pace:** with k, the body moves slower while `updateCamera(dt)` follows (`index.html:442`; `CAMS` at :426). Record camera-to-player offset in metres over 20 s of AI-vs-AI play on main vs k = 0.85 (MEASURED). Acceptance: the player never leaves the safe region of the frame; if the camera's spring constants were tuned to the old speed, list which numbers (GAME-DESIGN proposal, not applied).
2. **Gallery camera:** propose, as numbers only, for `gallery.js`: cylinder radius R, perspective constant c, camera height and look-at, turn duration (0.8–1.0 s), snap duration (0.35–0.5 s), easing curves, neighbour yaw toward the axis. Provide a **headless motion plot** of x, scale, yaw over the snap (a PNG) so the Builder can match it. Label all GAME-DESIGN.
3. **Per-seat view:** specify the rule PLAN.md §2 gives (the camera is bound to `pos[0]`, `index.html:426-433, 443`; the guest sees itself near through a 180° rotation at the network edge) and list the camera code that must not change for singles.
4. Hand in to the GP manager.

**Prompt wording:** "The camera follows the body, not the speed. Show me the offset in metres before and after, and tell me which constant would have to move — then leave it alone." / "A carousel is a camera problem. Give me numbers and a plot, not adjectives."
**Gates:** G1 (any camera change), G2, G3, G6.

---

# PART C — PLAYERS & MOTION SPECIALISTS

---

## C1. Player Artist — head portrait, outfits per court, accent colours into the scene (002.B, 002.D)

**In flight:** walk-on looks (HQ-20261129-001.PM.1) and player anatomy (HQ-20261129-002.PM.1: skull, jaw, neck, proportions; your HANDIN Event 22, the manager's return Event 23, your question Event 25); you stopped four orphaned Chrome browsers left from walk-on test runs (confirmed to the PM manager around noon ET Dec 1); walk-on paint test pins the data sha `0390b988` but the landed file is `f0d65dc6`, so `walkon-paint.test.mjs` fails and 29 data tests skip.
**Finish / park first:** (1) **Re-pin the walk-on paint test to `f0d65dc6` and re-run it (31/32 expected, 1 todo, as on `/workspace/walkon-int`)**; hand in that one line to the PM manager. (2) Park walk-on look polish and anatomy follow-ups with a resume command each.

**PRIORITIES**
1. Re-pin walk-on paint sha — Dec 2 AM.
2. Extract the head/portrait painter into `src/players/head-paint.js` with **pixel-diff 0** on the match — Dec 3.
3. Portrait panel (head-and-shoulders, pixelised) renderable at any yaw — Dec 3.
4. `tools/grokbot/import_gallery.py` + `src/players/gallery-data.js` (generated) — Dec 4.
5. Outfit dressing per court + accent colour application with the contrast gate — Dec 5.

**Steps**
1. Branch `agent/player-artist-20261201-002b` from main tip. Read `index.html:1119-1260` (head, hair, cap, band, beard) and `lookOf` (:1259), `src/players/looks.js`.
2. **Extract** the head painting into `src/players/head-paint.js` exposing `HeadPaint.draw(ctx, W, P, camera, opts)`. The match path (`drawCapturedFigure`) calls it; behaviour is identical. No new per-frame allocation (G1): reuse the same locals/arrays; do not create objects or closures inside the call.
   - Acceptance: **golden-frame pixel diff = 0** for the match at 22 pros × 3 surfaces at the standard camera, including the 400 px inset; p95 within +1 ms; heap sample equal within noise. If any pixel differs, list it and why; the manager decides.
3. **Portrait renderer:** `Portrait.render(canvas, P, surface, yaw)` draws head-and-shoulders into an internal ≈ 96×96 buffer (no smoothing) and scales with `image-rendering: pixelated`. From behind (yaw ≈ π): hair/cap/band back; at yaw 0: face with jaw/chin; at in-between yaws the existing "face only on the camera's side" rule applies. **Signature first:** cap/headband/bandana/hair style must be the most visible shape. Acceptance: for 8 pros with the **name hidden**, a human reader (you, on screen) can identify who it is from the signature alone; list the 8 and your read for each (Sinner cap + ginger curls; Alcaraz long hair + band + beard; Nadal bandana + long hair + sleeveless; Federer white headband; Kyrgios backwards cap; Tiafoe headband; Zverev band; Fritz headband).
4. **Data import:** write `import_gallery.py` that reads `datasets/players/<id>/gallery.json` (contract 2.2) → `src/players/gallery-data.js` (header "generated, do not edit"; the same pattern as `looks.research.js`). A missing file for any of the 22 makes the script exit 1. **No default colours.**
5. **Outfits per court:** the gallery dresses each pro from `outfits[surface]` (SOURCED rows) and shows the copied clay outfit where clay is a GAP (15 pros, `outfits-probe.json`), and the all-white grass kit everywhere. Check every outfit renders: shirt, shorts, shoes, socks, cap, sleeves, wristbands (e.g. Auger-Aliassime purple wristbands, Fritz sleeveless, Nadal capri on clay).
6. **Accent colour application:** per 2.4; compute contrast ratios against `#0e1729` in the build script and fail on a violation. For failing kits use the accent for fills/underline only.
7. Hand in: 22 × 3 stills montage (name hidden version and name shown), pixel-diff report, perf, left-hand test on Shelton, Tien, Nadal.

**Prompt wording:** "Cover the name. Do you know who it is? If the answer needs the label, redraw the silhouette: the cap, the band, the curls, the beard." / "One head painter for match and menu — the match must not change by one pixel." / "No colour is typed from memory: it comes from the data file or it is neutral."
**Gates:** G1 (strict on the extraction), G2 (delete the old inline head code after extraction, no second copy), G3, G4, G6.

---

## C2. Body Motion Engineer — turn-around + pose library (002.B, 002.C) and foot-skate at the new pace (002.A)

**In flight:** whole-body swing HQ-20261129-007 (milestones 3 and 4 accepted by the PM manager Dec 1 10:55 AM: head `9dbf8bd`, snapping fix, Phase 1 read; the manager's rule: perf only at load ≤ 8 and MemAvailable ≥ 3 GiB); serve rebuild HQ-20261118-001 feet-integration **plan** (paper draft; the serve fix waits for RD's serve set and the blind check; heel-float: lift locally per-frame at ankle/toe or foot IK, ~0.058 m for Shelton's 2nd serve); speed tests and clip renders resume after the 12:50 PM hold.
**Finish / park first:** (1) Park feet integration and the whole-body swing prototype **at a clean point**: write the resume command and the last good commit sha in your log (the work waits on RD's data anyway). (2) Finish any render already running; start none.

**PRIORITIES**
1. Joint-limit audit for the gallery pose (shrug, arms crossed) — Dec 2.
2. `GalleryPose` (2.3) with default pose + turn on Sinner, Alcaraz, Shelton — Dec 3.
3. Foot-skate check at k = 0.85 — Dec 3.
4. Pose library for all 22 (needs bone tables) — Dec 5.

**Steps**
1. **Joint audit:** open `datasets/anatomy/joints.json` and `src/body/joints.js`. List which ranges you need: shoulder elevation (shrug), shoulder adduction/internal rotation (arms crossed), elbow flexion, forearm pronation/supination, head neutral. Mark each ready / missing. For missing ones, ask RD (Anatomy Lab) through the PM manager with the exact joint and motion; **do not invent a range**. Acceptance: a table, labels SOURCED / MISSING.
2. **`src/body/gallery-pose.js`** (pure, no clock, no window reads; same style as `WalkonMotion`): `pose(poseId, t, playerId)` and `turn(t01, playerId)`. Poses by **forward kinematics + two-bone IK** on `skeletonFor(playerId)` (bone lengths fixed). Default `arms_crossed_shrug`: forearms crossed on the chest, shoulders raised and rolled slightly forward (amplitude GAME-DESIGN, within limits), one hip loaded, a slow breath (≤ 2 mm chest rise) so he is alive. Turn: yaw about the vertical axis over `t01`, feet pivot (no foot slide), head leads the body by ~80 ms, arms crossing completes as the yaw reaches ≈ 0.
   - Acceptance: tests measure every bone length at 60 sampled instants (equal to table within 1e-6), every joint within `joints.json` (violations = 0), foot slip during the turn ≤ 5 mm (MEASURED), deterministic (two runs identical).
3. **Left-handers (G4):** Shelton, Tien, Nadal use their own left/right; write the left-hand test (the racket-side hand, the leading-arm in the cross) and show it on Shelton.
4. **Foot-skate at k:** with `MOVE_PACE` the run cycle's cadence follows `sp / B.top` (`src/animation/run-cycle.js:102`). Measure stride length vs ground speed at 1.0 and 0.85 over a sprint for Sinner, Alcaraz, Shelton: foot slip (m per stride) must not grow by more than 10 %. Report; fix only inside `run-cycle.js` if needed (small, labelled).
5. **Pose library:** one pose per pro from the Scout's `gallery.json.pose` (sourced mannerism): e.g. Shelton (SOURCED text in `appearance.json`, confidence "public"): "bounces on his toes between points" → a loose toe-bounce idle with arms crossed; Djokovic: hands-from-chest "heart" gesture as a variant; Nadal: tucking hair behind the ear; Kyrgios: head tilt, one arm out. **A variant is allowed only where the Scout has a film still or a source line; otherwise the default.** List each pro: pose id, source line, label.
6. Hand in to the PM manager (renders at 3 yaws × 6 pros, tests, skate numbers).

**Prompt wording:** "The skeleton is the law: bone lengths constant, joints inside the limits. A shrug is a few centimetres, not a cartoon." / "Turn the body like a person: feet first pivot, head leads, arms settle last. Show it as 12 frames in a row." / "If a range is missing, name the joint and ask. Never widen a limit to make a pose fit."
**Gates:** G1 (if you touch run-cycle), G2, G3, G4, G5 (load ≤ 8, ≥ 3 GiB before renders), G6.

---

## C3. Racket Coach — rest grip and racket for the gallery poses (002.C); stroke builds stay

**In flight (his own log, Dec 1 11:38 AM ET):** branch `agent/racket-coach-20261129-007`, commit `fe9a406`: inventory tally corrected (bh2h 7 DATA / 14 GAP / 1 N/A; a separate `bhStyleTally` = 21 two-handed, 1 one-handed, 0 null), nine "second serves" marked as not independent (shelton, medvedev, de-minaur, auger-aliassime, paul, nakashima, tien, nadal, kyrgios; Zverev's own window unverified); RD's Phase 1 serve set not used (no timing, none of the 9 gaps filled); tests not re-run after the hold (last 32/32 for racket-serve + clip-hand).
**Finish / park first:** re-run the two test files once the box is quiet and report; then continue stroke paths. This order adds one small job; do not drop the stroke work.

**PRIORITIES**
1. Re-run `racket-serve` and `clip-hand` tests (confirm 32/32) — Dec 2 AM.
2. Rest grip + racket pose for the gallery (hand, face orientation, racket tip) — Dec 3.
3. Stroke paths per the whole-body order (unchanged dates).

**Steps**
1. Tests as in priority 1; label the result MEASURED with the command.
2. **Gallery rest grip:** for the poses that carry a racket (e.g. "racket resting on shoulder", "racket held low in the racket-hand across the body"), specify hand position, grip, racket face normal and tip position in the player's local frame from `src/players/rackets.js` and your racket data; **left-handers hold it in the left hand (Shelton, Tien, Nadal only)**. Acceptance: a table per pose id with the numbers and labels; the racket never intersects the torso volume (check against skeleton radii).
3. Hand in to the PM manager with a 3-yaw render of each carrying pose for Sinner (right), Shelton (left).

**Prompt wording:** "In the menu the racket is a prop, but it is still a racket: right grip, right hand, right face. A left-hander holds it in his left hand — only those three."
**Gates:** G3, G4, G6.

---

# PART D — RESEARCH & DATA SPECIALISTS

---

## D1. Player Scout — the 22 `gallery.json` files: accent colours, outfits per court, idle poses (002.D, 002.C)

**In flight (record Event 205, Dec 1, 11:40 PM ET):** US Open `us-open.r5.json` draft built (810 checks pass; diff vs r4.1 = only intended leaves) but not finished: still null `route.photoSpot.x`, `route.previous`, `light.rampTime`; needs three desktop captures (VDb1hkvZDc4 4:36–4:46 and 4:55–5:10 for `photoSpot.x`; VDb1hkvZDc4 2:46–2:50, K6_sgG4epZM 2:15–3:45, XJ1rAalgfRY 0:50–1:25 for `route.previous`; the same K6/XJ1 windows for `rampTime`, stop after about an hour); Wimbledon stills being re-grabbed (first capture's clip times were wrong from ~140 s on, the player clock disagreed with the seek times: use clock readings); open flag: end board "…RAZ" in frame 006 vs "JANNIK SINNER" in frame 045; reword the two `bench.rotDeg` method strings before re-issue; due **Dec 4, 10:00 AM ET**; Wimbledon film-look Dec 3, 12:00 PM ET; batch A1 Dec 3, 8:00 PM ET (RD.2: Shelton, Nadal, Auger-Aliassime at 11:00 PM ET after RD's review).
**Finish / park first:** finish the Wimbledon re-grab (running), then the three US Open captures (bounded: one hour for `rampTime`). **Park** the r5 re-issue after the captures, and Batches B–D, per RD's rescheduling (A3 section). The gallery file comes **before** Batches B–D.

**PRIORITIES**
1. Wimbledon re-grab + film-look (Dec 3, noon) and the US Open captures (tonight/tomorrow AM) — as dated.
2. `gallery.json` for the 22: Shelton, Tien, Nadal, Sinner, Alcaraz first — **Dec 3, 6:00 PM ET**.
3. `gallery.json` for the other 17 — Dec 4–5.
4. r5 re-issue — Dec 4, 10:00 AM (unchanged).

**Steps**
1. **Read the contract (2.2) and 2.4.** Inputs you already hold: `datasets/players/<id>/appearance.json`, `src/players/looks.js` (outfits with `seen`), your own film stills.
2. **Accent colour (per pro):** open a still of the pro in a named clip, **view it**, read the hex of the garment (shirt first, then the colour he repeats: headband, shoes, wristbands) from pixels (median of a 5×5 patch in the lit area, state the frame number). Write `accent.hex`, `accent.from`, `accent.kind`, and compute contrast vs `#0e1729`. `favouriteColour.value = null` with the exact searches tried (interviews, brand bio pages) unless a page states a favourite colour — then `SOURCED` with the URL.
   - Acceptance: every non-null hex has a frame/timestamp; 0 colours typed from a colour name; the 14 clip-based pros use their clip garment; the 5 "signature" pros (Tiafoe, Djokovic, Federer, Nadal, Kyrgios) and Zverev need a clip or get `accent.label = GAP`.
3. **Per-court outfits:** for each of the **15 pros whose clay equals hard** (Zverev, Medvedev, Cobolli, Fils, Tiafoe, de Minaur, Jodar, Fritz, Auger-Aliassime, Paul, Mensik, Davidovich Fokina, Nakashima, Tien, Kyrgios), find a clay-court clip (Roland-Garros, Monte-Carlo, Madrid, Barcelona official channels; Roland-Garros is already cleared by RD, links only, stills local). Read the outfit from stills (shirt, shorts, shoes, cap/band, sleeves, wristbands). **No clay clip → `clay.label = "GAP"` with the searches tried.** Grass: record the dress-code rule URL once (Wimbledon "predominantly white" rule page, open it and quote the sentence), then `SOURCED(dress code)`; any visible coloured trim in a clip goes in as a note.
4. **Idle pose reference** (with the Match Film Analyst): for each pro, one still of a between-points idle (towel, bounce, headband adjust, hands on hips, arms crossed at the changeover) with link + timestamp. If none: `pose.id = "arms_crossed_shrug"`, `label = GAME-DESIGN` (default), not a made-up variant. Use `appearance.json` mannerism lines as **leads**, not as proof (they are labelled "public", several say "to confirm").
5. **Order of work:** the three lefties first (G4: record which hand holds what in the still), Sinner and Alcaraz (they already have kit data), then the rest.
6. Hand in to the RD manager: 22 files, one table (pro | accent hex | source | clay status | pose source), stills list (local paths).

**Prompt wording:** "Do not name a colour — measure it. Frame, timestamp, patch, hex. A colour you cannot show a frame for is null." / "Favourite means someone said so on a page. A shirt is a shirt. Label which one you have." / "No clay clip means no clay outfit. Say GAP and what you searched."
**Gates:** G3, G4, G5 (desktop, one film at a time, time-boxed), G6 (links only, stills local, nothing committed with copyrighted frames).

---

## D2. Anatomy & Biomechanics Lab — bone tables for the pros missing one; joint ranges for pose (002.B, 002.C)

**In flight (record Event 95, Dec 1, 11:36 PM ET):** two film checks for 007.PM.checks (headless, raw frames and hand picks only): (1) `alcaraz_fh_1` k549–553 elbow/wrist, forearm length and angle, verdict; (2) `shelton_fh_4` k705/712/720/727 shoulders/hips by the player's own left/right plus the contact check at k727. Hand-in expected **≈ 1:00 AM Dec 2**. Earlier: your 20 blind joint picks were scored (MediaPipe closer in 12 of 16 joints, suggestive not conclusive; b14 was an assignment error: no handedness given for the left-handed Shelton).
**Finish / park first:** finish the two film checks and hand them in. New work starts after that.

**PRIORITIES**
1. Two film checks hand-in (≈ 1:00 AM Dec 2).
2. Joint-range answers for the gallery pose (shrug, arms crossed) — Dec 2 noon.
3. Bone tables for the pros without one (17) — Dec 4.

**Steps**
1. **Joint ranges:** from `datasets/anatomy/joints.json` and your sources, answer the Body Motion Engineer's table: shoulder-girdle elevation (shrug) range, shoulder adduction/internal rotation for crossed arms, elbow flexion, forearm pronation. SOURCED where you can cite (textbook/paper with page), ESTIMATED with the method otherwise; never widen a limit to fit a pose.
2. **Bone tables** for the 17 pros without one (the 22 minus Sinner, Alcaraz, Shelton, Tien, Nadal): same schema as `src/body/skeleton.js` `SKELETONS` (ratio × SOURCED heightM, `pelvisM`, `neckNeutralDeg`, `radiiM`). Height/weight SOURCED (ATP); ratios MEASURED from film where a frontal/side view exists, else ESTIMATED from the 5 measured pros with the method named; **say which pros are ESTIMATED-only**. A table with `heightLabel`, `ratioLabel`, `pelvisLabel` per pro.
   - Acceptance: every table's bone sum is consistent with height (head-to-ankle check within 3 %, MEASURED), left/right pooled, and a unit test reproduces the numbers.
3. **Head-to-body ratio and neck length** for the portrait (the Player Artist needs them): per pro, with labels.
4. Hand in to the RD manager.

**Prompt wording:** "A table is a promise about someone's body. Show how you got each ratio, and say loudly which ones are estimates." / "If the limit is not in the book, write 'not found' — do not interpolate a number into a person's shoulder."
**Gates:** G3, G4 (left-handers' tables checked on film hands), G5, G6.

---

## D3. Motion Capture Analyst — viewer fixes land; then portrait-turn film check (002.B)

**In flight:** viewer clarity HQ-20261201-001: **round 5 handed in to RD** (commit `9e43627`, local, nothing pushed; whole-figure grey hold back, legend entry, phone-width fixes kept, rebased on latest main). Honest caveat in your hand-in: Shelton's 2nd serve still freezes on a twisted pose for 0.14 s (a better source frame is 11 frames back; rule left alone). Kyle retests after 5:45 PM ET (Dec 1).
**Finish / park first:** wait for Kyle's test result on r5; answer any return in the same turn. Park viewer polish after r5 is accepted (one log line).

**PRIORITIES**
1. Respond to Kyle's r5 test (return or accept).
2. Turn-around reference check for the gallery: does MediaPipe/YOLO 3D give a trustworthy yaw about the vertical axis for a standing person turning? (ESTIMATED value of the check: decides whether any film can validate the turn animation) — Dec 3.

**Steps**
1. For r5: if returned, fix and hand in once; if accepted, close the log.
2. **Turn reference (small):** find 2–3 clips (RD's film set; changeover or walk-on turns) of a player turning on the spot; extract hip/shoulder line yaw per frame with the existing pipeline (MEASURED-2D, state the yaw error you can claim: it is poor for yaw about the vertical axis from a single camera, say so in numbers). Output: yaw vs time curve and duration of a natural 180° turn (median over ≥ 5 turns with n stated). If the film cannot give it, say **"cannot measure"** and the turn duration remains GAME-DESIGN (0.8–1.0 s).
3. Hand in to RD.

**Prompt wording:** "State the error you can claim before you state the number. A yaw from one camera is a weak measurement; say how weak." / "If the film cannot answer, write that, and stop."
**Gates:** G3, G5 (one pose job at a time, memory ≥ 2 GB free, none during a quiet window), G6.

---

## D4. Stroke Motion Analyst — finish the r4 commit; no new work on this order beyond one data check

**In flight:** the RD manager accepted your r4 answers (6 of 8 reopened takes agree with the Lab; `shelton_fh_1` keeps its own contact frame, identity unresolved; `sinner_bh_6` unreadable) and asked for **a local commit on top of `57a4429`, no push**: restore 3 takes, move `fils_sl_1` 118 → 115, reject `kyrgios_sl_3` from slice and `sinner_bh_6`, plus two wording fixes; a background job was preparing it. One proposal pending for Kyle: `fils_bh_4` contact 1612 looks early (1621). Volley batch 1 rows (Tien, Shelton, Nadal) due ≈ noon Dec 2 for your **8 PM Dec 2** milestone.
**Finish / park first:** commit + test results for the RD manager (the commit job), then the 8 PM milestone. Nothing here is replaced.

**PRIORITIES**
1. Local commit on `57a4429` with tests — Dec 2 AM.
2. 8 PM Dec 2 milestone (volley rows in) — as dated.
3. Idle-stance check for the gallery (below) — Dec 3, after the milestone.

**Steps**
1. Finish priority 1 and 2 exactly as already ordered.
2. **Small data check for the pose library:** from your stroke clips, which of the 22 pros have a visible **ready/idle stance** frame (feet, hands, shoulders) that the Body Motion Engineer can use as a standing reference? List pro | clip | frame | what is visible. This is **reference listing only**, no new measurement. If a pro has none, `none`.
3. Hand in the list with the milestone report (one report).

**Prompt wording:** "Finish what the manager asked for, exactly as asked. The one new item is a list, not a study." 
**Gates:** G3, G6.

---

## D5. Match Film Analyst — volley batch 1 stays; idle-pose stills for the pose library (002.C)

**In flight (record Events 96–100, Dec 1, 11:30–11:32 PM ET):** (a) RD.4 second blind reader — hand-pick 20 joints on the same 20 raw frames, **due Dec 3, 12:00 PM ET**, hand-in 2 comes first if they collide; blind attestation required, picks frozen `chmod 444`; (b) volley batch 1 = Tien, Shelton, Nadal (target 5 real volleys each, then the other 19; rows to the SMA by ≈ noon Dec 2); (c) slice cells for Tien/Shelton/Nadal may end as "not enough film" with a search-evidence file the RD manager can re-open (they will spot-check three windows); (d) lefties package + hand-in 2 at **Dec 2, 6:00 PM ET**; clip-list-007.csv has 25 lefty rows (Nadal 10, Tien 12, Shelton 3).
**Finish / park first:** nothing is replaced; all dates stand. The new item is **light** and rides on films you already have open.

**PRIORITIES**
1. Volley batch 1 rows → SMA (noon Dec 2).
2. Lefties package + hand-in 2 (Dec 2, 6:00 PM).
3. Idle-pose stills (new, below) — alongside, from the same films, for Tien, Shelton, Nadal first.
4. Second blind reader (Dec 3, noon).

**Steps**
1. Keep (1)–(2) exactly as ordered.
2. **Idle-pose stills:** while on the films you already hold, whenever a **between-points or changeover idle** is visible (towel, bounce, hands on hips, headband adjust, arms crossed, shrug), log `pro | clip id | timestamp | description | handedness check (which hand holds racket/towel)`. Target: one per pro for Tien, Shelton, Nadal (left-handers: say left/right explicitly) in batch 1; others opportunistically. No extra search time (cap 10 minutes per film).
3. The blind reader job: do **not** open the other reader's picks or any model output; state the paths you opened in the attestation.
4. Hand in the idle list inside hand-in 2 (one report).

**Prompt wording:** "Log the idle when you see it; do not go hunting for it. The reader job is blind: if you have seen a model's output for these frames, say so first."
**Gates:** G3, G4, G5 (desktop, one job at a time, memory ≥ 2 GB), G6.

---

## D6. Racket Spectator — independent look at the racket in the gallery poses (002.C)

**In flight:** you were comparing racket-motion sheets and plots to send a verdict (last turn Dec 1, 10:27 AM ET) and then held the 12:00–12:50 PM ET quiet window; nothing running. Your local work dir `/workspace/racket-spectator-alcaraz-r1`.
**Finish / park first:** if the verdict you started was not sent to the RD/PM manager, send it now (it is a judgement from sheets already on disk, light work); park the rest in one log line.

**PRIORITIES**
1. Deliver the pending racket verdict if not yet delivered.
2. Review the Racket Coach's gallery rest-grip table and 3-yaw renders (Dec 3).

**Steps**
1. Verdict first, as already scoped.
2. **Spectator review:** on the Racket Coach's gallery renders (Sinner right-hander, Shelton left-hander), answer by looking: right hand? racket face plausible? tip not through the body? the left-hander's racket in his left hand? Mark each pose pass/return with the frame you looked at.
3. Report to the PM manager in one message.

**Prompt wording:** "You are the second pair of eyes. Look at the picture, not the numbers, and tell me what a tennis player would notice in one second."
**Gates:** G3, G4, G5.

---

# PART E — WORLD & FRONT-END SPECIALISTS

---

## E1. Front-end Menus Builder — BUILDS the gallery scene and rewrites the start flow (002.B); seats UI (002.E)

**In flight (record Events 202–206):** walk-on integration on `/workspace/Tennis101-fmb-walkspeed`, branch `agent/frontend-menus-builder-20261129-001-walkspeed`, base `62ed4ed`, **tip `33b043a`** (local, not pushed; 13 files): Court's r4.1 changes applied as is (`b47538a`, `c93d707`), walkSpeed = mean (`walkS = max(HOLD.minWalk, pathLen/speed)`, 5.005 s for the filmed 6.78 m segment), keyed benches, rotDeg narrowing; tests walkon 52/52, venue 18/18, shipped 8/8, walkon-paint fails only on the data-sha pin (Player Artist re-pins; 29 skips); your hand-in is with the WF manager, waiting on two answers (who writes `benchSide`; re-pin).
**Finish / park first:** nothing more on the walk-on until the WF manager's answers come back; **park** it with a one-line log (branch, tip, the one command to resume). The gallery is your next job and does not touch walk-on files.

**PRIORITIES**
1. Gallery prototype: carousel with placeholder figures (flat coloured bodies from `looks`), keyboard/drag/wheel, snap, perf numbers — **Dec 3, noon ET**.
2. Interface sign-off with the Artist (`HeadPaint`, `Portrait`, `GalleryData`), the Body Motion Engineer (`GalleryPose`), the Camera Director (parameters).
3. Flow rewrite: delete step 3 + `lockerroom.js`, mount the gallery in step 4, seat-aware output — **Dec 4**.
4. Real figures wired in as the Artist and the Body Motion Engineer deliver — Dec 5–6.
5. Walk-on resume when answered.

**Steps**
1. Branch `agent/frontend-menus-builder-20261201-002b` from the current main tip (not from walk-on).
2. **Scene shell** — `src/lockerroom/gallery.js` per 2.1: one canvas, own rAF, started in `open()`, cancelled in `close()`; no listener left behind (test: open/close 50 times, `getEventListeners`-style count and heap flat). Carousel geometry from the Camera Director's numbers; draw order back to front; cull to ±70°; **pre-allocated** arrays for card transforms.
3. **Interaction:** keys ←/→/A/D, drag with momentum snapping to the nearest pro, wheel, Enter, Esc; wrap-around; `prefers-reduced-motion`; focus rings; ≥ 44 px targets; `user-select: none` on the canvas.
4. **Stats panel** (DOM or canvas text, your choice; pixel font `--f-pix`, numbers `--f-num`): height, weight, reach, handedness, top speed, acceleration, 8 skill bars; rolled in one by one 60–80 ms apart after the pose settles; accent colour per 2.4 from `GalleryData`; a missing value shows "—". Numbers come only from `ROSTER`, `bodyStats`, `getSkills` — **do not hard-code a stat**.
5. **Flow rewrite** in `src/start/flow.js`: delete step 3 (`sfLockerdoor`, `#sfEnter`, :96-100) and its CSS; step 4 mounts `Gallery.open({surface: choice.surface, seats})`; `STEPS` becomes MATCH · COURT · PLAYERS; `go('back')` from the gallery returns to the court step (re-dresses live). `startMatch` takes `seats` (index.html:3167) — coordinate the minimal edit with the GP manager's Phase 0 order so there is **one** `choosePlayers` rewrite, not two.
6. **Delete** `src/lockerroom/lockerroom.js`, the script tag (`index.html:3289`), `window.Lockerroom` users, the `agents/locker-room-designer` docs/entries (with the Records Keeper, 0.3 table). Acceptance: `rg -n "Lockerroom|sfLockerdoor|lr-card|lr-skill" . --glob '!versions' --glob '!backup'` returns nothing.
7. **Perf:** G1 for the match path with the gallery code loaded but closed (must be no different: the file only defines things); gallery scene's own numbers per 2.1 item 10.
8. **Two seats:** `seats = 2` mode with a second cursor and a "P2 PICK" banner; duplicate rule from Ryan's Decision 2 (behind one constant, GAME-DESIGN).
9. Hand in to the WF manager: video (screen recording from your desktop browser) of a full pick sequence at 400 px and 1280 px, tests, perf, grep proof.

**Prompt wording:** "Build the place before the people: first a curved wall with grey figures that slides smoothly, then dress it. Measure it with the machine busy." / "Delete the old screen in the same commit — a new screen on top of an old one is how rot starts." / "Every number on the panel has a source in the code; if the source is missing, the panel shows a dash."
**Gates:** G1, G2, G3, G4 (handedness label from the table), G5, G6; no edit inside `frame()`/`stepRally`/`moveBody`.

---

## E2. Court & Venue Designer — locker-room backdrop (002.B); outfits-by-court surface palette check (002.D)

**In flight:** r4.1 venue file returned by the WF manager for accuracy and **re-handed** (tip `1f499c5f`; local only): route note and empty-field reasons now RD's exact wording (checked by script), light ramp still empty (held for Ryan), crowd text kept in a separate ignored field, numeric stands empty; one call for the manager (RD left crowd-fill blank, you kept the GAME-DESIGN label); checks: venue tests pass, the same player-art test fails on the old checksum, page loads without errors at 400 and 1280 px. The WF manager then reviewed it as passing (second hand-in).
**Finish / park first:** nothing; the walk-on file is done on your side. Park the crowd-fill label question (WF manager's decision).

**PRIORITIES**
1. Locker-room backdrop for the gallery (code-drawn, palette from the existing UI) — Dec 3.
2. Surface-swatch accuracy for the gallery's court strip (the three surfaces the flow offers) — Dec 3.

**Steps**
1. **Backdrop:** a calm, dark-navy locker-room wall that curves with the carousel: lockers, bench, a floor line, a soft light pool at the centre where the selected pro stands. Drawn in code (rectangles, gradients), **≤ 100 KB total, no images**, same palette variables as `index.html:10-22`. Provide `Backdrop.draw(ctx, w, h, angle)` that costs one pass with no allocation. Acceptance: p95 of the gallery scene with backdrop within 1 ms of without (MEASURED).
2. **Court strip:** the gallery shows the chosen surface as a small swatch + name; reuse `StartFlow.SURFACES` colours (`flow.js:67-71`); no new colour values.
3. Hand in to the WF manager (stills at 400/800×400/1280).

**Prompt wording:** "It should feel like a place you would stand in before walking out — quiet, a little light on the one who is chosen. Draw it with rectangles; it must cost almost nothing."
**Gates:** G1 (scene), G2, G6; no files over 100 KB.

---

## E3. Guide Writer — audits the rules/how-to text for the new controls and pace (002.A, 002.E)

**In flight:** AUDIT-PASS r6 of the rules screen (record HQ-20261118-004 Event 16): the Rules guide fixed all seven issues; clean with the Builder's scoreboard-only change; tests 69/71, the 2 failures are the known serve-motion ones that also fail without the change; the audit was read from code and tests; **no browser render because your computer was short on memory**; the write-up is `AUDIT-r6.md`; the hand-in goes on to the WF manager.
**Finish / park first:** nothing open. Park "render check in a browser" with a one-line reason (memory) — it is picked up in step 3 when memory allows.

**PRIORITIES**
1. After B1 lands: audit the pace wording (anything that states or implies player speed) — Dec 3.
2. After B3's proposal: audit the controls text for two players — Dec 4.
3. Browser render check of the rules screen at 400/800×400/1280 (the one you could not do) — when memory ≥ 3 GiB.

**Steps**
1. **Pace wording:** `rg -n -i "fast|speed|quick|slow" index.html src docs CLAUDE.md` for statements about movement; list the lines that become false or vague with the slower pace (e.g. "Alcaraz: fastest mover" in `src/skills/skills.js:25` comment is still true in relative terms — say so). No edits: findings for the Rules guide.
2. **Controls text for P2:** once the Controls Designer's table is accepted, list every line of the rules screen and `CLAUDE.md` that must name P2's keys, and state what the screen must say about "online" (not built: it must **not** advertise it).
3. **Render check** the rules screen in a real browser (desktop, visible) and attach 3 screenshots.
4. Hand in to the WF manager (one report).

**Prompt wording:** "The screen may only say what the game does. If a sentence stops being true, say which line and why."
**Gates:** G3, G5, G6.

---

## E4. Rules & How-to-Play Guide — writes the new-controls and gallery copy (002.A, 002.B, 002.E)

**In flight:** HQ-20261118-004 rules guide: GP passed the Controls lines except one; you started a **one-line fix** (the coin-toss line: every device gets the toss; computers just do not show the message naming the server; the corrected line says phones and tablets get a message naming who serves first); next: re-check by GP, then hand-in to the WF manager. Nothing pushed, no PR.
**Finish / park first:** finish the one-line fix → GP re-check → WF hand-in. Park everything else.

**PRIORITIES**
1. Coin-toss fix → GP re-check → WF hand-in.
2. "Choose your player" copy for the gallery (short) — after the Menus Builder's prototype (Dec 4).
3. Controls copy for P2 after Ryan approves the keys.

**Steps**
1. Finish priority 1 as already started.
2. **Gallery copy:** one line under the carousel ("← → to browse, Enter to pick"), plus the stats labels' tooltips (what reach means, what top speed means: from `skills.js` text, no new claims). Max 2 lines on phones.
3. **P2 controls copy** only after the key table is accepted; **no online mention** until Phase 2 exists.
4. Hand in to the WF manager.

**Prompt wording:** "Short, true, nothing promised that the game does not do. If a key is not decided, the sentence is not written."
**Gates:** G3, G6.

---

# PART F — RELEASE & RECORDS, EFFICIENCY

---

## F1. Records & Release Keeper — the order record, the branch ledger, doc cleanup, version entry

**In flight:** your last tasks were Nov 11: `records/log` fast-forwarded to `193d6c4` with no force and no PR while `main` was `a6bd5f1`; the transcript shows nothing newer, so assume **idle**. (`main` is now `8c48d4b`.)
**Finish / park first:** nothing to finish. Confirm in one line that `records/log` and any branches you hold are not behind the records the managers have been writing since (Dec 1 records exist up to HQ-20261201-001); if they are, say by how many events.

**PRIORITIES**
1. Create `records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md` with this file's section index and the open-decisions list — Dec 2 AM.
2. Branch/base ledger table (every `agent/*` branch for 002, base, tip, status).
3. Doc cleanup list for the gallery (locations in 0.3), applied in the Menus Builder's commit by agreement — Dec 4.
4. Version-history and `CHANGELOG.md` text per workstream, drafted — each hand-in.

**Steps**
1. Create the record from the template of the 001 record; one event line per message; include sha256 of every hand-in artefact.
2. Maintain the ledger: after each hand-in verify `git rev-parse` tip, base, `git diff --stat`, patch sha256 (recompute, do not copy).
3. List every doc/agent entry that names the old locker room (`CLAUDE.md:38`, `agents/README.md:25`, `agents/agents.json`, `agents/supervisors.json`, `docs/agents/ROUTINES.md`, `agents/locker-room-designer/`) and propose the exact edit; the Menus Builder applies it in his commit.
4. Draft the version entry and CHANGELOG lines per workstream (what changed, how measured). No claim without an evidence path.
5. Report to the Release & Records manager. **Never push**; `records/log` fast-forward only when Kyle says.

**Prompt wording:** "If a sha is in the record, you recomputed it. If a number is in the version note, it points at a file."
**Gates:** G3, G6, G7.

---

## F2. Integration QA Tester — builds the test harness before the first hand-in (all workstreams)

**In flight:** none; your last task r2 was accepted Nov 11 (RR.2: StartFlow closed, 0 of 76 welcome==match) and you stand by.
**Finish / park first:** nothing. Check your tools still run (the box changed since Nov 11) and report in one line.

**PRIORITIES**
1. Baselines on main (a)–(c) below — **Dec 2, before noon ET**: nobody can show a before number without them.
2. Harness (d)–(f) — Dec 2 evening.
3. Run each hand-in as it lands.

**Steps**
1. Read `/workspace/out/kyl19-orders/{speed_baseline.js,browser_baseline.mjs,BASELINE-speeds.json}` and `/workspace/out/walkon-int-perf/perf.mjs`; rebuild them as repo-local tools in a **local** branch `agent/integration-qa-tester-20261201-002` (no push).
2. **(a) speed baseline** command → JSON for 22 pros (must reproduce `BASELINE-speeds.json` exactly on main); **(b) perf ABBA ×3** with p95 and heap-allocation sample; **(c) golden-frame pixel diff** of the match, 22 pros × 3 surfaces × {400×800, 1280×720}, tolerance 0; **(d) gallery screenshot matrix** 22 × 3 × {400×800, 800×400, 1280×720} with montage sheets; **(e) hotseat PvP script** pressing P1 and P2 keys together (when it exists); **(f) left-hand test** on Shelton, Tien, Nadal (racket/ball/wave hands, no mirroring on anyone else).
3. Each command prints PASS/FAIL, exit code, and writes JSON with the commit sha it ran against.
4. **Before running anything heavy:** box load ≤ 8, MemAvailable ≥ 3 GiB, no one else's quiet window; one browser at a time; close it after.
5. Hand in to the Release & Records manager: baselines on main first (separate report), then one report per branch.

**Prompt wording:** "Write down main first. The easiest way to be wrong about a speed-up is not to know how it was before."
**Gates:** G1 (you own the numbers), G3, G4, G5, G6.

---

## F3. Usage & Efficiency Officer — (no bot found; see Note)

**Note for Kyle:** I could not find an agent with this name in `agents.json`, `ROSTER.md`, the HQ prompts, or among the 25 transcripts I could read. If it exists, send this section and give me its id; if it does not, skip it or create it. The text is written so it can be pasted as is.
**In flight:** unknown (no transcript found).
**Finish / park first:** whatever is open: write it on top of the log as one line each (what, where, how to resume), then do this order.

**PRIORITIES**
1. Confirm every agent in this order kept the PRIORITIES list at the top of its log (check the files, do not ask) — Dec 2 evening.
2. Box hygiene sweep (read-only) — each morning and evening: load, MemAvailable, orphaned Chrome/Puppeteer, servers left on 19871/19872/18801/18802-type ports; **report who owns each (by cwd), kill nothing** (the owner stops it).
3. Efficiency table per agent for the order — at hand-in 1 and at the end.

**Steps**
1. For each agent log named in this order (`agents/<slug>/LOG.md` or its HQ worktree copy): does the top of the file hold a ≤ 5-line ordered PRIORITIES list with times? Table: agent | present y/n | stale y/n.
2. Hygiene sweep with `uptime`, `/proc/meminfo`, `ps -eo pid,ppid,etimes,pcpu,args | rg -i "chrome|puppeteer|http.server|node"`; owners from `/proc/<pid>/cwd`; list those older than 2 h with ≤ 1 % CPU as "orphan candidates"; send the owner's manager the list.
3. Efficiency table: per agent, number of messages sent, number of hand-ins, number of returns, turns spent (from transcripts or the usage tool): flag any agent with 3 returns on the same item; suggest one change each. **Information only; no agent is told to cut quality.**
4. Report to Kyle (not to Ryan) once per sweep with only decisions needed.

**Prompt wording:** "Count and report; do not police. One table, who owns what is running, and who has their priorities written down."
**Gates:** G3, G7; read-only on the box.

---

# PART G — DECISIONS RYAN MUST MAKE (Kyle brings these; agents may not decide them)

| # | Decision | Recommended (label) | Who is waiting |
|---|---|---|---|
| 1 | **Slowdown factor `MOVE_PACE`** | 0.85 (GAME-DESIGN); Ryan tries 0.90 / 0.85 / 0.80 builds. Top speeds at 0.85: Sinner 6.23, Alcaraz 6.49, Federer 5.44 m/s (from 7.33 / 7.64 / 6.40). Also: scale slide distance by the same factor (yes). | Skills Coach (B1), GP manager |
| 2 | **Roster for the gallery and duplicates** (PLAN Decision 2): 22 playable now (all dressed), 28 researched; mirror matches allowed or blocked? | 22 now, block duplicates in v1 (ESTIMATED: avoids seat/tag confusion) — Ryan decides | Menus Builder, Controls Designer |
| 3 | **Speed/agility ratings** for the 20 pros at default 10/10 — approve the Skills Coach's table; keep at least today's spread (top ×1.19, accel ×1.53) | approve after reading evidence lines (GAME-DESIGN) | Skills Coach, Menus Builder (stats) |
| 4 | **Pose per player:** default arms-crossed + shrug for all, variants only where a film still or source line exists | default + sourced variants (GAME-DESIGN default) — or Ryan names a pose per pro | Body Motion Engineer, Scout |
| 5 | **Accent colour policy:** no source calls any pro's favourite colour, so the gallery uses a clip garment colour; dark kits (Djokovic, Fritz, Tien, Paul…) fail legibility: allow a **lightened tint** for text, or keep white text with the colour on fills? | fills/underline in the kit colour, white text; tint only if Ryan says yes | Artist |
| 6 | **Clay outfits for 15 pros are copies of hard**: accept "same outfit on clay" where no clay clip exists, or spend film time (Scout, ≈ 1 day ESTIMATED) | film pass for the five most-played pros first, rest stay copies, shown as GAP in the report | RD manager |
| 7 | **PvP:** (a) infrastructure: pure static WebRTC ($0, ≈ 1 pair in 5 can't connect without TURN, ESTIMATED from 2015–17 data) vs one small Cloudflare Worker; (b) online rules: host-authoritative, no pause, no host migration, no AI takeover of a dropped player; (c) **what "full control" means**: both humans get today's controls (move, split-step, slide, slice, serve aim, route pick; hits stay automatic) vs a new manual swing button; (d) **local hotseat first** (Phase 1, one keyboard) before any online work, and the P2 key set | (a) start static, measure; (b) accept; (c) today's controls (no new mechanic); (d) yes | GP manager, Controls Designer |
| 8 | **3D approach:** canvas 2D with the existing software-projected skeleton and a pixelised portrait; **no three.js / WebGL** (no such dependency exists; adds size and risk to the perf gate) | yes (feasible per section 0.4) | WF manager |
| 9 | **Delete the old locker room** and the `locker-room-designer` agent entries, no back-compat | yes (Ryan already said so) | Menus Builder, Records Keeper |

**Where PvP infrastructure stands:** plan only (`/workspace/out/pvp-plan/PLAN.md`, Dec 1); no seat code, no net code, no spike run; Phase 0 not started and blocked on decisions 7a–7d; main's player roster at runtime is 22; the opponent today is always the first roster entry that is not you (`index.html:281`).

---

# PART H — Kyle's send checklist and caveats

**Send list (one DM per agent; each message = its section + the preamble + section 1 gates).** Suggested order: Skills Coach, Ball Physicist, Camera Director, Controls Designer, Body Motion Engineer, Player Artist, Anatomy Lab, Scout, Match Film Analyst (002.A and the data first), then Menus Builder, Court & Venue, Guide Writer, Rules guide, Racket Coach, Racket Spectator, Stroke Motion Analyst, Mocap Analyst, Serve Controller, QA, Records Keeper, then the five managers (managers last: they read what their agents were told). Not sent by me.

**What I could not verify (so Kyle should):**
- Each agent's "in flight" is read from the **tail of that agent's own transcript and the HQ records**; several transcripts end at Dec 1 midday (Racket Coach 11:38 AM, Controls Designer 11:32 AM, Body Motion Engineer 12:02 PM, Racket Spectator 10:27 AM ET) and the Records Keeper's and QA's end Nov 11. Their current work may have moved since; each ACK must say so (efficiency preamble item 8).
- The records carry stamps up to 11:50 PM ET while the box clock was about 11:40 PM ET; times are taken as written.
- No agent named **Usage & Efficiency Officer** exists in `agents.json`, `ROSTER.md` or the 25 transcripts I could read; **Racket Spectator**, **Match Film Analyst** and **Rules & How-to-Play Guide** are not in `agents.json` either, but their transcripts exist (ids above). An unrelated bot also appeared among the readable agents; it gets no order.
- **Measured vs computed:** the baseline speeds are measured (headless Chrome, real `moveBody`, main @ 8c48d4b). The 0.90/0.85/0.80 values are **computed from the baseline by arithmetic, not re-run**; B1 re-runs them. I did **not** run the match, the perf harness, the test suite or an AI-vs-AI rally, so the reach-share claim ("97.6 %" in the code comment) is **unverified** (assigned to the Ball Physicist).
- The gallery's feasibility within the perf gate is argued from the code (separate scene, separate loop, ≤ 8 figure paints) — **ESTIMATED, not benchmarked**. The first measurement is the Menus Builder's prototype.
- Real-world sprint speeds: none sourced; I make no realism claim.
- Dates and durations are ESTIMATED; existing dated commitments (walk-on, blind reader, SMA milestone) are copied as reported in the HQ records.

**Files:** this file; `BASELINE-speeds.json`; `speed_baseline.js` (vm-extracted functions; check); `browser_baseline.mjs` (the measured run); `outfits-probe.json`; `main/` (read-only extract of 8c48d4b); `_tails.json` (raw last-turn extracts per agent); `/workspace/out/pvp-plan/PLAN.md`.

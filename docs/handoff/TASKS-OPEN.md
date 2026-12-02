# Open requests from Ryan: status, owners, next step

Information as of Dec 1, 2026, about 11:59 PM ET. Sources: HQ records, the Dec 1 order set ([ORDERS-002.md](ORDERS-002.md)), `origin` at `8c48d4b`, and messages relayed to Kyle. **Status words are what the files say; where a file is silent the entry says `unknown`.**

**About the `KYL-n` labels:** these are Kyle's own task labels. Their mapping to HQ task ids below is the pack author's reading of the HQ records; where the mapping is a guess it says so. The HQ task ids (HQ-YYYYMMDD-nnn) are exact.

Nothing listed here is pushed except what is stated as merged. Only the executive (Kyle) pushes, after testing and Ryan's approval.

| Label | HQ task id | Request (short) | Status |
|---|---|---|---|
| KYL-17 | HQ-20261129-001 | Interactive first-person walk-on | Integrated locally, cannot play yet (data open) |
| KYL-19 | HQ-20261201-002 (A-E) | Slower players with agility kept; rotating locker-room gallery; PvP | Orders sent Dec 1; first builds due Dec 2-4; decisions pending from Ryan |
| KYL-13 | HQ-20261129-007 | YOLOv11 body chain; whole-body swing | Research in progress; engine work waits on data |
| KYL-10 | HQ-20261129-005 | Match watching, routes and shot log | Watching plan and first batches delivered; volley/lefty work continues |
| KYL-11 | HQ-20261129-006 | Wimbledon ball visibility and behind-player cue (mapping is a guess) | Palette merged (#67); ball-cue arms were being rebased; final state unknown |
| KYL-9 | HQ-20261118-002 | Desktop shows only the scoreboard (mapping is a guess) | Hand-in passed WF review Nov 29-30; main has a later direct scoreboard commit; final state unknown |
| - | - | Test-clamp fix | Patch ready, waiting for Ryan |
| - | - | PRs #43 and #44 | Never merge |

## KYL-17 Walk-on (HQ-20261129-001, lead: World & Front-end)
Ryan's order (Nov 29, 7:00 PM ET): an in-engine pixel-style first-person walk-on after the player pick, skippable, six beats (look down at outfit and bag, tunnel and lights, wave, ball kid's hand, bench and umpire greeting, photo with opponent and dignitary), per player and per venue, then the match with no warm-up; labels on all data, no fallbacks, CHANGELOG entry, phone tap.
- **Integration branch** (Kyle, local): `kyle/walkon-int` head `62ed4edb9fadaa1344509cd8573c2f841a2b986e` on `8c48d4b`, tree `4818f7ee505300fb828d543f4ca50d0cd7d3f713`, 9 patches (store `push/walkon-int/`, `git am --keep-cr`). Tests: 281 / 278 pass / 2 fail / 0 skipped / 1 todo (the 2 are the serve-motion failures; main plus clamp fix is 96/94/2). Perf: p95 delta +0.6, +0.4, -1.4 ms (all within +1.0).
- **Builder hand-in** (passed WF review): `agent/frontend-menus-builder-20261129-001-walkspeed` tip `33b043a` on `62ed4ed` (tree `b4fb5b4c`, mbox sha 27ae7b89...; 13 files): Court's r4.1 data, walkSpeed = mean (5.005 s for the filmed 6.78 m segment; camera peak 2.128 m/s), keyed benches, `rotDeg` note narrowing; walkon 52/52, venue 18/18, shipped 8/8. Also local tip `a296eec` (own-half bench; tree 4214d3d4, mbox 900909bd; walkon 52/52, venue 19/19, shipped 8/8) which WF is returning (record walk-on Event 218: read the half from `PLAYERS[i].side`, near -> -y, far -> +y, no fallback).
- **Why it cannot play yet:** `route.previous`, `photoSpot.x`, `rampTime` (held for Ryan), crowd shape, the -y bench and `benchSide` are open. Player Scout's `us-open.r5.json` draft (810 checks pass) is due Dec 4, 10:00 AM ET after three desktop captures. Walk-on records Batch A1 (Shelton, Nadal, Auger-Aliassime) Dec 3, 8 PM ET; A2 (Tien, Cobolli, Lehecka, Nakashima) Dec 4, 3 PM ET; then B Dec 6, C Dec 7, D Dec 8 (each moved one day on Dec 1).
- **Open decisions (GAME-DESIGN, held for Ryan):** lighting fade time (proposed 3.5 s; `light.rampTime` stays empty until Ryan approves), the bench rule (each player uses the bench on his own half), where `benchSide` lives (per pair in the venue file versus per player in the player files), 0.10 m maximum figure/camera gap (PM easing proposal).
- **Next steps:** (1) Player Artist re-pins the walk-on paint test to data sha `f0d65dc6` (unblocks 29 skipped tests); (2) Builder finishes the a296eec return; (3) PM adds per-beat easing so figures and camera stay within 0.10 m; (4) data from the Scout (above); (5) Kyle re-runs tests and the perf gate, backs up, and pushes only after Ryan approves.
- **Records:** `records/2026-11-29/HQ-20261129-001-ORDER-walk-on.md` (about 600 KB, 219+ events) on Kyle's box.

## KYL-19 Gallery, pace and PvP (HQ-20261201-002; Ryan t190u and t191u)
Ryan's words (t190u, summarised): both players get full control in PvP; slow all characters generally by a bit but keep each pro's agility differences; replace the 2D locker-room page with a sideways-scrolling gallery (as if on a rotating cylinder) with a pixelised head portrait; each newly selected pro turns around from facing away to facing us in 3D, strikes a pose (for example arms crossed with a small shrug), then shows height, weight, reach and so on; fonts and colours in the player's favourite or most-worn colour; different courts give different outfits; the artist agent shows each pro's researched signature style. t191u: customise detailed scripts for every working agent. Detail: [ORDERS-002.md](ORDERS-002.md), [PVP-PLAN.md](PVP-PLAN.md).

| Workstream | What | Lead | Due / order |
|---|---|---|---|
| 002.A | `MOVE_PACE` constant scaling top, accel, brake and slide together (k default 0.85; builds at 0.90/0.85/0.80) | GP manager; Skills & Progression Coach builds | Change and ratio test Dec 2, 6 PM ET; three builds Dec 3 noon |
| 002.B | Gallery scene `src/lockerroom/gallery.js`, flow rewrite, delete the old locker room | WF + PM managers; Menus Builder builds | Prototype Dec 3 noon; flow rewrite Dec 4; real figures Dec 5-6 |
| 002.C | Pose library (default arms-crossed + shrug) and turn-around | PM manager; Body Motion Engineer | Joint audit Dec 2; `GalleryPose` on Sinner, Alcaraz, Shelton Dec 3-4; all 22 Dec 5-6 |
| 002.D | Per-court outfits and accent colours (`gallery.json` x 22) | RD manager; Player Scout | First five (Shelton, Tien, Nadal, Sinner, Alcaraz) Dec 3, 6 PM ET; the rest Dec 4-5; clay film Dec 5 |
| 002.E | PvP: seats and controllers, local hotseat first, online later | GP manager; Controls Designer | Seat-control proposal Dec 2-3; Phase 0 plan Dec 4; **blocked on Ryan's decisions** |

Support items: Anatomy Lab joint ranges Dec 2 noon, sprint-speed benchmark Dec 2 6 PM, 17 bone tables Dec 4; QA baselines on main Dec 2 before noon and harness Dec 2 evening; Records Keeper opens the order record Dec 2 AM.

Ryan's own recent tuning on `main` (direct commits from his account with Claude as co-author, outside the HQ records): `4d4d686` (Nov 30: snappier movement, accel 23, brake 30), `6e37cfa` (Nov 30: top speed eases to 35 % at the hitting spot), `c378fa5` (Dec 1: shot accuracy at least 90 % when fresh; tiredness also costs running speed). The pace work must keep that feel (time-to-speed unchanged).

Facts the work stands on (MEASURED by Kyle's executor in headless Chrome on main `8c48d4b`): all speed numbers come from `bodyStats(P)` (index.html:256-267) and `applySkills`; baseline top speeds Sinner 7.33, Alcaraz 7.64, Federer 6.40 m/s (at k = 0.85: about 6.23, 6.49, 5.44, computed not re-run); only Sinner and Alcaraz have speed/agility ratings (the other 20 are 10/10); the playable roster is 22 pros; the old picker is `src/lockerroom/lockerroom.js` plus start-flow step 3 (`sfLockerdoor`); no three.js/WebGL in the project, the gallery is planned as canvas 2D with the existing software-projected skeleton; no real pro sprint-speed benchmark and no sourced "favourite colour" exists in the repo.

### Decisions pending from Ryan (agents may not decide these)
1. **Slowdown factor** `MOVE_PACE`: default 0.85 (GAME-DESIGN); Ryan compares 0.90 / 0.85 / 0.80 builds. Slide distance scales too (recommended yes).
2. **Gallery roster and duplicates:** all 22 playable pros now (28 researched); may both players pick the same pro? Recommended: 22 now, block duplicates in v1.
3. **Speed/agility ratings for the 20 pros at default 10/10:** approve the Skills Coach's table after reading its evidence (keep at least today's spread, top x1.19, accel x1.53).
4. **Pose per player:** default arms-crossed + shrug for all, variants only with a film still or source line, or Ryan names a pose per pro.
5. **Accent colour policy:** no source names any pro's favourite colour, so the gallery uses a clip garment colour; dark kits (Djokovic, Fritz, Tien, Paul and others) fail legibility. Fills and underline in the kit colour with white text (recommended), or a lightened tint for text only if Ryan says yes.
6. **Clay outfits:** 15 pros' clay outfit is a copy of hard. Accept "same outfit" where no clay clip exists, or spend film time (about a day, ESTIMATED): five most-played pros first.
7. **PvP:** (a) static WebRTC ($0, roughly one pair in five cannot connect without a TURN server, ESTIMATED from 2015-17 data) versus a small Cloudflare Worker; (b) online rules: host-authoritative, no pause, no host migration, no AI takeover of a dropped player; (c) what "full control" means: both humans get today's controls (move, split step, slide, slice, serve aim, route pick; hits stay automatic) or a new manual swing button; (d) local hotseat first and the P2 key set.
8. **3D approach:** canvas 2D with the existing projected skeleton and pixelised portrait, no three.js/WebGL (recommended yes).
9. **Delete the old locker room** and the `locker-room-designer` entries, no back-compat (Ryan already said so).
Also held for Ryan: walk-on lighting fade time and bench rule (above).

## KYL-13 YOLO full-body / whole-body swing (HQ-20261129-007; Ryan t144u)
Ryan: use the YOLOv11 pose model like the serve clips to read players' movement and swings, and learn whole-body coordination, not only hands; do not add pull-backs that make the game lag.
- **RD side** (`records/2026-11-29/HQ-20261129-007-ORDER-yolo-body-chain.md`, 106+ events): Phase 0 gate run used yolo11m-pose at imgsz 960. Blind 20-point check (delivered Dec 1, 11:28 PM ET): against the Lab's frozen hand picks MediaPipe was closer in 12 of 16 scorable joints (median 4.6 px vs YOLO 7.9 px; p about 0.08 two-sided, suggestive only; the Lab's own uncertainty 4-7 px; 3 clips, 20 frames, one reader). It does not show YOLO is worse overall. A second reader was delivered (Event 102; numbers not in this pack: unknown). The Lab's two film checks (alcaraz_fh_1, shelton_fh_4) were delivered and passed (Events 104-106).
- **PM side** (`records/2026-11-29/HQ-20261129-007-ORDER-whole-body-swing.md`): Body Motion Engineer head `9dbf8bd` (milestones 3-4 accepted Dec 1, 10:55 AM ET); feet-integration plan is paper only and waits for RD's serve set and the blind check; Racket Coach on branch `agent/racket-coach-20261129-007` @ `fe9a406`.
- **Stroke data** (HQ-20261111-008.RD.1): Stroke Motion Analyst local commit `e57b2b8` on `57a4429`, takes 94 -> 95 (rejected 29 -> 28); Kyle ruled fils_bh_4 contact 1612 -> 1621 yes and the half-pose rounding rule adopted; fixups pending; PR #50 open and unpushed.
- **Next:** SMA fixups Dec 2 AM; lefties package Dec 2, 6 PM; volley batch 1 rows ~noon Dec 2 for the SMA 8 PM milestone; Body Motion Engineer resumes feet integration only after the data lands.

## KYL-10 Match watching (HQ-20261129-005; Ryan t135u)
Ryan: watch real matches on YouTube, find each pro's most recent games, make a watching plan covering all players, learn how bodies move and which routes they hit, record all routes and possibilities. Match Film Analyst created for it. Delivered: watching plan hand-in r1 (Nov 29, 9:57 PM ET), later amendments (most recent film for Federer/Nadal/Kyrgios with the year labelled; match_year column). Continuing: volley batch 1 (Tien, Shelton, Nadal; 5 real volleys each) Dec 2 noon; lefties package and hand-in 2 Dec 2, 6 PM ET; idle-pose stills for the gallery; route tables with n < 20 cells marked "not enough film". Record: `records/2026-11-29/HQ-20261129-005-ORDER-match-film.md`.

## KYL-11 Wimbledon ball cue (HQ-20261129-006; Ryan t135u) - mapping is a guess
Ryan: the Wimbledon court blends with the ball and the opponent overlaps it. Goals: ball and shadow contrast on grass at near and far on both cameras, the ball visible in front of a player with a labelled behind-player cue, ball size unchanged. Done: grass and worn-tan palette so the ball meets 3:1 contrast, merged by Ryan as PR #67 (`ef76300`, Dec 1, 1:47 PM ET). Open: the Ball Physicist's r3 non-timing arms (draw order, behind-player cue) rebased on `ef76300`; the 4:30 PM ET timing window for the ball cue on Dec 1; their outcome is unknown. A shot-accuracy change (`c378fa5`) also merged on Dec 1, 3:44 PM ET. The Wimbledon film-look notes for the Scout are due Dec 3, noon ET.

## KYL-9 Desktop HUD (HQ-20261118-002; Ryan t129u) - mapping is a guess
Ryan: on computers keep only the scoreboard for both players, no buttons; add the slides to the explanation page. History: the earlier HUD cleanup PR #59 merged Nov 29 (7:34 PM ET); rally scoreboard readability merged as #62 (Nov 29, 8:55 PM ET). The desktop scoreboard-only hand-in is branch `agent/frontend-menus-builder-20261118-002-desktop-scoreboard-only` (c1b085d on c5e1df2 passed WF review items 1-9; re-based tip `53873271a94714de429f97b5b083477af6229f08`, tree `ac5f373535b9a2edb6e6960a6480427676c64daa`, on ec11e2a; later hook stack 56e71e2). Whether it landed: **unknown**; `main` has a later direct commit `4d4d686` (Nov 30, 12:10 PM ET, "Scoreboard back to a compact top-left board scaled to the screen; phones drop subtitles and route lines; snappier movement"), which may supersede it. Aiming aids (route paths, aim cross, reach ring) were pending with Ryan at the Nov 29 review.

## Test-clamp fix (waiting for Ryan)
Since `c378fa5`, `planShot` uses a `clamp` helper that the test sandbox in `tests/shot-routes.test.mjs` does not define, so test 69 fails on main (96/93/3). The patch adds the helper to the sandbox (2 insertions, 1 deletion, one file). Verified: 96/94/2 with the patch. Patch in the store `push/test-clamp-fix/test-clamp-fix.patch` (sha256 `9fecec978f91c43f22c02fce122537e8d4313e6f473a8899cafb960baa488d0b`) and shown in CLAUDE-TASKS.md C-01.

## Open pull requests (public API listing, Dec 1-2, 2026): 20 open
- **#43 (`agent/hq-buildings`) and #44 (`agent/pixel-characters`): never merge.**
- #65 (`agent/world-frontend-manager-003-r5.1`, draft, WF-reviewed, awaiting Kyle) and #61 (`agent/court-venue-designer-20261118-003-line-snap`, draft) are line-snap work; a later r5.3 was merged as #66, so these two are probably superseded (unverified).
- #50 stroke motions (data only); the rest (#4, #16, #19-#21, #23-#31, #42) are early Nov PRs from the old nightly team, most never run in a browser; Kyle's Nov 11 plan assigned QA a health table (HQ-20261111-002). Do not merge any without a QA run and Ryan's word.

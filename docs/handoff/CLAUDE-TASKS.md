# Claude: proposed task list

**This split is a proposal.** Ryan or Kyle may change it. Claude's proposed strengths: code, tests, the performance gate, merging and integrating branches, and the game code for pace, gallery, PvP and walk-on. Gemini's proposed strengths are in [GEMINI-TASKS.md](GEMINI-TASKS.md).

Read first: [STANDING-RULES.md](STANDING-RULES.md), [WORKFLOW.md](WORKFLOW.md), [TASKS-OPEN.md](TASKS-OPEN.md). Times are ET. `main` was `8c48d4b` at writing; always base on the current tip. Local commits and patches only; the executive pushes after testing and Ryan's approval. Status is as of Dec 1, 2026, about 11:59 PM ET.

Each task: **[ ] id**, the HQ agent(s) whose file to read, current branch/sha, next step, due, acceptance.

## A. Land first

**[ ] C-01 Test-clamp fix.** Agent file: [integration-qa-tester](AGENTS/integration-qa-tester.md).
- Branch/sha: new branch from `main`; patch in the store `push/test-clamp-fix/test-clamp-fix.patch` (sha256 `9fecec978f91c43f22c02fce122537e8d4313e6f473a8899cafb960baa488d0b`). Waiting for Ryan's approval.
- Next step: after Ryan's yes, apply and run `node --test`. The change adds `clamp` to the sandbox in `tests/shot-routes.test.mjs`:
```diff
-    SURF: () => ({ pace: 1, bounce: 1 }), SERVE_SIDESPIN: {}, handed: () => false, sideSign: i => (i === 0 ? -1 : 1) };
+    SURF: () => ({ pace: 1, bounce: 1 }), SERVE_SIDESPIN: {}, handed: () => false, sideSign: i => (i === 0 ? -1 : 1),
+    clamp: (v, a, c) => Math.max(Math.min(a, c), Math.min(Math.max(a, c), v)) };   // same helper index.html defines; planShot uses it since c378fa5
```
- Due: when Ryan approves.
- Acceptance: only `tests/shot-routes.test.mjs` changes (2 insertions, 1 deletion); `node --test` gives 96 / 94 / 2 (the two serve-motion failures remain); update `EXPECT_PASS/EXPECT_FAIL` in the backup script to 94/2.

**[ ] C-02 Walk-on integration (KYL-17).** Agent files: [frontend-menus-builder](AGENTS/frontend-menus-builder.md), [world-frontend-manager](AGENTS/world-frontend-manager.md), [court-venue-designer](AGENTS/court-venue-designer.md), [player-artist](AGENTS/player-artist.md), [body-motion-engineer](AGENTS/body-motion-engineer.md), [camera-director](AGENTS/camera-director.md).
- Branch/sha: `kyle/walkon-int` @ `62ed4ed` (9 patches on `8c48d4b`, tree `4818f7ee505300fb828d543f4ca50d0cd7d3f713`, store `push/walkon-int/SHA256.txt`). Builder tip `33b043a` (walkSpeed, benches, rotDeg; passed WF review) and `a296eec` (own-half bench, being returned).
- Next step: (1) re-pin the walk-on paint test to data sha `f0d65dc6`; (2) finish the bench rule using `PLAYERS[i].side` (near -> -y, far -> +y, no fallback) once the -y bench measurement exists; (3) per-beat easing so figure and camera stay within 0.10 m; (4) rebuild the series on the current `main`, re-run everything.
- Due: data-dependent (Scout's US Open r5 Dec 4, 10 AM; Batch A1 Dec 3, 8 PM). Code items can proceed now.
- Acceptance: walkon 52/52, venue 19/19, shipped 8/8, walkon-paint 31/32 with 1 todo, full `node --test` equal to main plus the known failures; perf p95 within +1 ms (ABBA x3, 400x800 DPR 2 and desktop), zero new per-frame allocations; no fallback data; `rampTime` and the bench rule stay GAME-DESIGN until Ryan approves.

## B. Pace, gallery, poses (KYL-19)

**[ ] C-03 002.A `MOVE_PACE` slowdown.** Agent files: [skills-progression-coach](AGENTS/skills-progression-coach.md), [gameplay-physics-manager](AGENTS/gameplay-physics-manager.md), [ball-physicist](AGENTS/ball-physicist.md), [camera-director](AGENTS/camera-director.md).
- Branch: `agent/skills-progression-coach-20261201-002a` from the current `main` (not started).
- Next step: add `const MOVE_PACE = 0.85;` above `bodyStats` (index.html near line 254) and multiply `top`, `accel`, `brake` and the slide distance (index.html near line 1879) by it; nothing else changes (ORDERS-002.md section 0.2). Build 0.90 / 0.85 / 0.80 for Ryan to compare.
- Due: change and ratio test Dec 2, 6:00 PM; three builds Dec 3, noon.
- Acceptance: for all 22 pros `top_i/top_j`, `accel_i/accel_j`, `brake_i/brake_j` equal main within 1e-9 and `t90` unchanged within one frame at 120 Hz; before/after table (MEASURED, all 22) using `speed_baseline.js` style; reach share and rally stats before/after (seeded, at least 200 rallies per surface, AI vs AI) from the Ball Physicist; any ball-speed retune listed as GAME-DESIGN, not applied; `moveBody`, `frame()` and `stepRally` unchanged; perf gate passes.

**[ ] C-04 002.A support: speed/agility ratings table for the 20 pros at 10/10 (GAME-DESIGN).** Agent: skills-progression-coach. Next step: propose ratings with evidence lines (uses Gemini's sprint-speed benchmark G-04 if found); keep at least today's spread (top x1.19, accel x1.53). Due Dec 3, noon. Acceptance: Ryan approves (Decision 3); tests prove ratings multiply the same way after the slowdown.

**[ ] C-05 002.B Gallery scene and flow rewrite.** Agent files: [frontend-menus-builder](AGENTS/frontend-menus-builder.md), [court-venue-designer](AGENTS/court-venue-designer.md), [camera-director](AGENTS/camera-director.md), [rules-guide](AGENTS/rules-guide.md).
- Branch: `agent/frontend-menus-builder-20261201-002b` from the current `main` (not started).
- Next step: prototype carousel `src/lockerroom/gallery.js` (one canvas, own rAF loop started in `open()` and cancelled in `close()`, keys/drag/wheel/snap, wrap-around, pooled arrays) with placeholder figures; interface sign-off for `HeadPaint`, `Portrait`, `GalleryData`, `GalleryPose`; flow rewrite (delete step 3 `sfLockerdoor`, `src/lockerroom/lockerroom.js` and `.lr-*` CSS in the same commit; seat-aware output `{seatIndex: playerId}`); locker-room backdrop (code-drawn, at most 100 KB, no images).
- Due: prototype Dec 3, noon; flow rewrite Dec 4; real figures Dec 5-6.
- Acceptance: spec ORDERS-002.md section 2.1 (ten lines): at least 55 fps average at 400x800 DPR 2 and 1280x720, at most 8 figure paints per frame, no listener left after 50 open/close cycles, flat heap, `prefers-reduced-motion` shows the pose, 44 px targets, keyboard-only works; `rg -n "Lockerroom|sfLockerdoor|lr-card|lr-skill" . --glob '!versions' --glob '!backup'` returns nothing; G1 with the gallery code loaded but closed is identical to main.

**[ ] C-06 002.B/D Portrait and outfit import (Player Artist).** Agent file: [player-artist](AGENTS/player-artist.md). Next step: (1) re-pin walk-on paint sha (Dec 2 AM); (2) extract the head/portrait painter into `src/players/head-paint.js` with pixel-diff 0 against the match (Dec 3); (3) portrait panel renderable at any yaw (Dec 3); (4) `tools/grokbot/import_gallery.py` and generated `src/players/gallery-data.js` that reads Gemini's `gallery.json` files (Dec 4); (5) outfit dressing per court and accent colour with the contrast gate (Dec 5). Acceptance: a missing `gallery.json` for a playable pro fails the build (no default); stat text contrast at least 4.5:1 on panel `#0e1729`, large banner text and bars at least 3:1; dark kits use the accent for fills and underline with white text unless Ryan allows a tint (Decision 5); left-hand test on Shelton, Tien, Nadal.

**[ ] C-07 002.B/C `GalleryPose` and turn (Body Motion Engineer).** Agent file: [body-motion-engineer](AGENTS/body-motion-engineer.md). Next step: joint-limit audit for shrug and crossed arms (needs the Lab's ranges due Dec 2 noon); `src/body/gallery-pose.js` (pure, forward kinematics on the shared skeleton, checked with the skeleton's own violations against `datasets/anatomy/joints.json`) with default pose `arms_crossed_shrug` and the turn (0.8-1.0 s, GAME-DESIGN); first on Sinner, Alcaraz, Shelton; then all 22 (needs the 17 bone tables, Dec 4). Foot-skate check at k = 0.85. Due: audit Dec 2; prototype Dec 3-4; library Dec 5-6. Acceptance: no joint outside its limit; no mirroring except Shelton, Tien, Nadal; no pop when a new pro is picked mid-turn.

**[ ] C-08 Racket rest grip for the gallery poses.** Agent file: [racket-coach](AGENTS/racket-coach.md). Branch `agent/racket-coach-20261129-007` @ `fe9a406`. Next step: re-run `racket-serve` and `clip-hand` tests (expect 32/32) Dec 2 AM; rest grip and racket pose table Dec 3; stroke paths continue. Acceptance: the Racket Spectator (Gemini, G-08) passes the renders.

**[ ] C-09 Camera.** Agent file: [camera-director](AGENTS/camera-director.md). Next step: full suite on the r4 branch rebased on `b1997f3` (rebase again onto current main) and final hand-in; camera follow at k = 0.85 (Dec 3); gallery camera parameters (turn timing, snap easing, depth scale) (Dec 3); per-seat view spec (Dec 4). Acceptance: full suite equal to main plus known failures; before/after table.

## C. PvP (002.E) - blocked on Ryan's decisions 7a-7d

**[ ] C-10 PvP Phase 0/1.** Agent files: [gameplay-physics-manager](AGENTS/gameplay-physics-manager.md), [controls-designer](AGENTS/controls-designer.md), [serve-controller](AGENTS/serve-controller.md), [ball-physicist](AGENTS/ball-physicist.md). Plan: [PVP-PLAN.md](PVP-PLAN.md).
- Next step now (no seat code yet): Controls Designer finishes the r3 hand-in (browser re-check) Dec 2 AM and proposes the P2 key set (disjoint from P1, none of Esc, V, 1, 2, Z, ghosting test) Dec 2 evening; Serve Controller audits which lines assume the human is the server (Dec 2 evening); Ball Physicist designs the `SHOT` event for online play (Dec 4); GP manager writes the Phase 0 go/no-go (Dec 4). After Ryan answers: Phase 0 seats-and-controllers refactor (3-5 d ESTIMATED, no behaviour change), then Phase 1 local hotseat (2-3 d). Online is Phase 2 (10-15 d ESTIMATED after a 2-day spike).
- Acceptance: PVP-PLAN.md section 6 phase criteria; seat table `{seat, team, controller, playerId}`; `userInput/aiInput/ai/routePick/aim/slice` per seat; no key shared with P1; perf gate passes; no online wording in the rules screen until Phase 2 exists.

## D. Verification, integration, records

**[ ] C-11 QA baselines and harness (RR.2).** Agent file: [integration-qa-tester](AGENTS/integration-qa-tester.md). Baselines on main Dec 2 before noon; harness (ABBA perf x3, 600-frame heap sample, same command before and after) Dec 2 evening; run every hand-in as it lands. Acceptance: ORDERS-002.md F2.

**[ ] C-12 Branch ledger, release checklist, docs cleanup.** Agent files: [records-release-keeper](AGENTS/records-release-keeper.md), [release-records-manager](AGENTS/release-records-manager.md). Order record Dec 2 AM; ledger of every `agent/*` branch (base, tip, status, owner) updated each hand-in; release readiness checklist Dec 3; doc cleanup list for the old locker room applied in the Menus Builder's commit (Dec 4); CHANGELOG line per workstream.

**[ ] C-13 Stroke data commit review.** Agent file: [stroke-motion-analyst](AGENTS/stroke-motion-analyst.md). Local commit `e57b2b8` on `57a4429` plus two fixups (jodar label, `fils_bh_4` 1612 -> 1621). Re-run `node --check` (22 files) and the verify script (277 PASS / 0 FAIL reported by SMA), check the contacts yourself, then hand to the executive. Do not push before Ryan.

**[ ] C-14 Guide and rules copy.** Agent files: [guide-writer](AGENTS/guide-writer.md), [rules-guide](AGENTS/rules-guide.md). Coin-toss one-line fix to GP re-check to WF; pace wording audit after C-03 (Dec 3); P2 controls text after Ryan approves the keys (Dec 4); gallery copy ("<- -> to browse, Enter to pick") after the prototype; render check of the rules screen at 400/800x400/1280 when memory allows; no "online" mention until Phase 2 exists.

**[ ] C-15 Backups and push gate (every push).** Make a bundle (WORKFLOW.md section 5), verify tree hashes, run tests and the perf gate, then push. Never force-push main.

**[ ] C-16 Housekeeping.** Triage the 20 open PRs with Kyle (TASKS-OPEN.md); never merge #43 and #44; keep `records/log` fast-forward only; keep `agents/README.md` honest (it still describes the old nightly team: ask Ryan before editing, files under Kyle's ownership need Ryan's OK).

## Working agreement with Gemini
- Gemini writes data and research files (`gallery.json`, bone tables, clip lists, stills notes). Claude imports them through generators that fail on a missing file; Claude never invents a value to fill a gap.
- Contracts between you: ORDERS-002.md sections 2.2 (`gallery.json`), 2.3 (`GalleryPose`) and 2.4 (accent rule). Change a contract only in your own patch and say so in the hand-in.
- If a task needs film or a browser to look at stills, ask for it as a Gemini task; do not guess.

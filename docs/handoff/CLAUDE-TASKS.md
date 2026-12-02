# Claude: proposed task list

**This split is a proposal.** Ryan or Kyle may change it. Claude's proposed strengths: code, tests, the performance gate, merging and integrating branches, and the game code for pace, gallery, PvP and walk-on. Gemini's proposed strengths are in [GEMINI-TASKS.md](GEMINI-TASKS.md).

Read first: [STANDING-RULES.md](STANDING-RULES.md), [WORKFLOW.md](WORKFLOW.md), [TASKS-OPEN.md](TASKS-OPEN.md). Times are ET. Always base on the current `main` tip. Local commits and patches only; the executive pushes after testing and Ryan's approval. Status is as of Dec 2, 2026, about 9:50 AM ET (refresh r2; the pack was merged as PR #69, `main` `c81abbf`; the Dec 2 decisions are in [DECISIONS-LOG.md](DECISIONS-LOG.md)). `main` was `c81abbf` at writing.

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
- Acceptance: only `tests/shot-routes.test.mjs` changes (2 insertions, 1 deletion); `node --test` gives 96 / 94 / 2 (the two serve-motion failures remain); tell Kyle the new expected counts (96 / 94 / 2).

**[ ] C-16 Body-proportion anchor 0.87 H on all 22 pros (Ryan, Dec 2, 9:34 AM ET; ships FIRST).** Agent files: [body-motion-engineer](AGENTS/body-motion-engineer.md), [players-motion-manager](AGENTS/players-motion-manager.md), [research-data-manager](AGENTS/research-data-manager.md), [anatomy-lab](AGENTS/anatomy-lab.md), [racket-coach](AGENTS/racket-coach.md).
- Branch/sha: Engineer's `agent/body-motion-engineer-20261201-002c`, registry HEAD `189cd2c` (9 commits on `c81abbf`); the anchor goes in as ONE extra final commit "anchor 0.87" that can be dropped, so Kyle can take either the registry or the anchor alone.
- Next step: set `NOSE_TO_ANKLE_H` in `src/body/skeleton.js` from 0.90 to 0.87 (comment: ESTIMATED, range 0.86-0.87, cite the Lab's 21 stills and Winter Fig 4.1) and apply it to main's Sinner and Alcaraz tables and to the stage A/B tables of the other 20 pros in ONE overrides step; regenerate `gallery-skeletons.js`; pin new shas; recompute k from the final ratios after the weak-key swaps (k_new = k_old x 0.96667; Fils after the neck swap 0.9545, not the raw 1.0033). Check every dependent with a number: `fitWorld`, foot contact with the ground (all 22 at idle and mid-stride), racket reach and contact height (Sinner, Alcaraz, Shelton, Tien), serve and stroke poses, walk-on figure-to-camera gap at most 0.10 m, and the Fils shoulder check (7 of 601 frames over 30 degrees today). If main's SKELETONS changes match pixels, show before/after Sinner and Alcaraz (serve, forehand, idle) at 400x800 DPR 2; the golden hash is expected to change.
- Due: Dec 3, noon ET (Racket Coach grip re-check Dec 3 9 AM; Lab and RD review against `override_table_087`). Ryan will test it himself.
- Acceptance: the anchor constant is 0.87 and is the only scale change; every bone length and k equals RD's table within 0.0005 m / 0.0002; heights, ratios (outside the weak-key swaps), pelvis and angles byte-identical to the pinned stage A/B files; labels say ESTIMATED with the range; no missing-key fallback; gallery panel and in-game values both read the new k; perf p95 within +1 ms of main (ABBA, at least 4 passes, with a main-vs-main control) and no new per-frame allocation. Fils stays "No pose data yet".

**[ ] C-17 KYL-21 remove all transient in-match text (Ryan, Dec 2, 9:35 AM ET).** Agent file: [world-frontend-manager](AGENTS/world-frontend-manager.md), [frontend-menus-builder](AGENTS/frontend-menus-builder.md).
- Branch: a new branch from the current `main` (name unknown), ONE separate commit, independent of the gallery.
- Next step: (1) inventory every transient text on the match screen (file:line, trigger, exact text) and give it to Kyle; the Builder is running it (WF-ev27), result unknown; (2) after Kyle says what the game cannot be played without, delete everything else except the persistent scoreboard HUD. Do not decide the boundary silently.
- Due: step 1 as soon as possible; step 2 on Kyle's answer.
- Acceptance: no fallbacks and no dead code (grep the deleted strings and their helpers); tests updated; `node --test` equal to main except for removed tests; G1 against main p95 within +1 ms and zero new per-frame allocations; phone 400x800 DPR 2 and desktop screenshots of the match with no transient text; the scoreboard HUD unchanged.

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
- Branch/sha: `agent/frontend-menus-builder-20261201-002b`, tip `957d39d1001b01c96c9de6a18777bcd4d85af8b2` (tree `a99d2fe`, 9 commits on `c81abbf`; Kyle's retest PASS: 0 mismatches, 117 / 114 / 3 tests, p95 -0.30 ms). **Held unmerged until the pose modules land Dec 3.** Evidence (Kyle's box, may not persist): `work/HQ-20261201-002.WF/world-frontend-manager/verify-957d39d/`.
- Built so far: carousel scene `src/lockerroom/gallery.js` with spring snap and turn at 60 % of the snap, panel from `bodyFor` (TOP/ACCEL/REACH equal BODY for all 22), first-serve choice back on the pick screen, "No pose data yet" card for pros without a bone table.
- Next step now (Job A, new commit on 957d39d): `DUPLICATE_PICK="allow"`; accent = white text with colour on fills (no tint); `RESELECT="stay"` (a pro already turned around stays turned around: no replay, hold or restart; update OPEN_DECISIONS, the RESELECT logic test and `GALLERY-INTERFACES.md`); G1 gate. Then: flow rewrite (delete step 3 `sfLockerdoor`, `src/lockerroom/lockerroom.js` and `.lr-*` CSS in the same commit; seat-aware output `{seatIndex: playerId}`) Dec 4 (flow decision Dec 4); real figures wired in Dec 5-6 as the pose modules, bone tables and `gallery.json` land.
- Rule (from Kyle's retest): panel TOP/ACCEL must go through `applySkills` (the same function path as the game), never `bodyStats` alone. Formula values stay for pros without ratings.
- Due: Job A Dec 2-3; merge after the pose modules (Dec 3); flow rewrite Dec 4; real figures Dec 5-6.
- Acceptance: spec ORDERS-002.md section 2.1 (ten lines): at least 55 fps average at 400x800 DPR 2 and 1280x720, at most 8 figure paints per frame, no listener left after 50 open/close cycles, flat heap, `prefers-reduced-motion` shows the pose, 44 px targets, keyboard-only works; `rg -n "Lockerroom|sfLockerdoor|lr-card|lr-skill" . --glob '!versions' --glob '!backup'` returns nothing; G1 with the gallery code loaded but closed is identical to main; `node --test` 91 / 88 / 3 at 957d39d (the same 3 as main) plus the new tests.

**[ ] C-06 002.B/D Portrait and outfit import (Player Artist).** Agent file: [player-artist](AGENTS/player-artist.md). Done (reviewed PASS): `src/players/head-paint.js` extraction with pixel diff 0 against main over 924 frames, `paintHead` adapter, `Portrait` (branch `agent/player-artist-20261201-002b`, tip `d0b605c` on `ace544c` on `8c48d4b`; patch `HQ-patch-p2p3-full.mbox`; tests 105 / 102 / 3). Next step: (1) rebase on `c81abbf`; (2) `tools/grokbot/import_gallery.py` and generated `src/players/gallery-data.js` that reads the Scout's `gallery.json` files (Dec 4); (3) outfit dressing per court and accent (Dec 5). Acceptance: a missing `gallery.json` for a playable pro fails the build (no default); stat text contrast at least 4.5:1 on panel `#0e1729`, large banner text and bars at least 3:1; **accent = white text with colour on fills and underline (Ryan, Dec 2)**, no tint; left-hand test on Shelton, Tien, Nadal (0 pixels changed so far). Awaiting Ryan: Nadal's tails over the face in the match, Zverev's headband across the eyes in the front view, Kyrgios's cap reading as a fringe (do not change them before he answers).

**[ ] C-07 002.B/C `GalleryPose` and turn (Body Motion Engineer).** Agent file: [body-motion-engineer](AGENTS/body-motion-engineer.md). Done: `src/body/gallery-pose.js` and the gallery-only registry for all 22 pros (HEAD `189cd2c`, 9 commits on `c81abbf`; tests 122 / 121 / 0 / 1; main's table wins; a missing key throws); foot-skate tests (7da1c9d); the run-cycle fix `6c09ca9` is parked until `MOVE_PACE` exists (must read it directly, no `typeof`, no default). Next step: C-16 first; then Fils (PM ruled "No pose data yet", test todo; awaiting Ryan's pick of the Fils options); the pose library beyond `arms_crossed_shrug` (the only pose id; others throw `UNKNOWN_POSE`); the internal-rotation limit -70 degrees against crossed forearms at -61.6 degrees; foot-skate at k = 0.85 once C-03 lands (Dec 3); weak-key swaps decided by PM Dec 3 noon. Acceptance: no joint outside its limit (Fils excepted until Ryan decides); no mirroring except Shelton, Tien, Nadal; no pop when a new pro is picked mid-turn; the turn duration is GAME-DESIGN 0.8-1.0 s (the film cannot measure it).

**[ ] C-08 Racket rest grip for the gallery poses.** Agent file: [racket-coach](AGENTS/racket-coach.md). Branch `agent/racket-coach-20261129-007` @ `fe9a406`. Next step: re-check the grip table and racket reach at the 0.87 anchor (Dec 3, 9 AM ET; PM Event 82; say so with evidence if nothing changes); re-run `racket-serve` and `clip-hand` tests (expect 32/32); rest grip and racket pose table Dec 3; stroke paths continue. Acceptance: the Racket Spectator (Gemini, G-08) passes the renders.

**[ ] C-09 Camera.** Agent file: [camera-director](AGENTS/camera-director.md). Next step: full suite on the r4 branch rebased on `b1997f3` (rebase again onto current main) and final hand-in; camera follow at k = 0.85 (Dec 3); gallery camera parameters (delivered Dec 2: critically damped spring snap with velocity carry-over, turn at 60 % of the snap; re-select is now `RESELECT="stay"`, so the earlier hold-then-continue ruling is superseded); per-seat view spec (Dec 4). Acceptance: full suite equal to main plus known failures; before/after table.

## C. PvP (002.E) - blocked on Ryan's decisions 7a-7d

**[ ] C-10 PvP Phase 0/1.** Agent files: [gameplay-physics-manager](AGENTS/gameplay-physics-manager.md), [controls-designer](AGENTS/controls-designer.md), [serve-controller](AGENTS/serve-controller.md), [ball-physicist](AGENTS/ball-physicist.md). Plan: [PVP-PLAN.md](PVP-PLAN.md).
- Next step now (no seat code yet): Controls Designer finishes the r3 hand-in (browser re-check) Dec 2 AM and proposes the P2 key set (disjoint from P1, none of Esc, V, 1, 2, Z, ghosting test) Dec 2 evening; Serve Controller audits which lines assume the human is the server (Dec 2 evening); Ball Physicist designs the `SHOT` event for online play (Dec 4); GP manager writes the Phase 0 go/no-go (Dec 4). After Ryan answers: Phase 0 seats-and-controllers refactor (3-5 d ESTIMATED, no behaviour change), then Phase 1 local hotseat (2-3 d). Online is Phase 2 (10-15 d ESTIMATED after a 2-day spike).
- Acceptance: PVP-PLAN.md section 6 phase criteria; seat table `{seat, team, controller, playerId}`; `userInput/aiInput/ai/routePick/aim/slice` per seat; no key shared with P1; perf gate passes; no online wording in the rules screen until Phase 2 exists.

## D. Verification, integration, records

**[ ] C-11 QA baselines and harness (RR.2).** Agent file: [integration-qa-tester](AGENTS/integration-qa-tester.md). Baselines on main Dec 2 before noon; harness (ABBA perf x3, 600-frame heap sample, same command before and after) Dec 2 evening; run every hand-in as it lands. Acceptance: ORDERS-002.md F2.

**[ ] C-12 Branch ledger, release checklist, docs cleanup.** Agent files: [records-release-keeper](AGENTS/records-release-keeper.md), [release-records-manager](AGENTS/release-records-manager.md). Order record Dec 2 AM; ledger of every `agent/*` branch (base, tip, status, owner) updated each hand-in; release readiness checklist Dec 3; doc cleanup list for the old locker room applied in the Menus Builder's commit (Dec 4); CHANGELOG line per workstream.

**[ ] C-13 Stroke data commit review.** Agent file: [stroke-motion-analyst](AGENTS/stroke-motion-analyst.md). Local commit `e57b2b8` on `57a4429` plus two fixups (jodar label, `fils_bh_4` 1612 -> 1621). Re-run `node --check` (22 files) and the verify script (277 PASS / 0 FAIL reported by SMA), check the contacts yourself, then hand to the executive. Do not push before Ryan.

**[ ] C-14 Guide and rules copy.** Agent files: [guide-writer](AGENTS/guide-writer.md), [rules-guide](AGENTS/rules-guide.md). Coin-toss one-line fix to GP re-check to WF; pace wording audit after C-03 (Dec 3); P2 controls text after Ryan approves the keys (Dec 4); gallery copy ("<- -> to browse, Enter to pick") after the prototype; render check of the rules screen at 400/800x400/1280 when memory allows; no "online" mention until Phase 2 exists.

**[ ] C-15 Push gate (every push; executive only).** Verify tree hashes, run tests and the perf gate, keep the restorable copy Ryan requires (Kyle's own procedure), then push. Never force-push main.

**[ ] C-18 Housekeeping.** Triage the 20 open PRs with Kyle (TASKS-OPEN.md); never merge #43 and #44; keep `records/log` fast-forward only; keep `agents/README.md` honest (it still describes the old nightly team: ask Ryan before editing, files under Kyle's ownership need Ryan's OK).

## Working agreement with Gemini
- Gemini writes data and research files (`gallery.json`, bone tables, clip lists, stills notes). Claude imports them through generators that fail on a missing file; Claude never invents a value to fill a gap.
- Contracts between you: ORDERS-002.md sections 2.2 (`gallery.json`), 2.3 (`GalleryPose`) and 2.4 (accent rule). Change a contract only in your own patch and say so in the hand-in.
- If a task needs film or a browser to look at stills, ask for it as a Gemini task; do not guess.

# Workflow: test, hand over without credentials, performance gate, pack refresh

All times ET. Paths starting with `/workspace` or `/cursor` are on Kyle's box and may not persist.

## 1. Branch from the current main tip
```bash
git fetch origin
git ls-remote origin main        # was c81abbfdc60e421ff446f20db411aa311e2a6af6 at the Dec 2 refresh
git worktree add -b agent/<slug>-20261201-002<letter> ../<folder> origin/main
```
Use a separate worktree per branch. Never edit another agent's folder; ownership is in each `AGENTS/<slug>.md` ("What it owns"). Local commits only.

## 2. How to test (and the baseline)
```bash
node --check <each JS file you touched>
node --test --test-reporter=tap          # from the repo root; ends with "# tests / # pass / # fail"
```
| Tree | tests | pass | fail | Which fail |
|---|---|---|---|---|
| `main` @ `c81abbf` (docs-only merge over `8c48d4b`; same counts) | 96 | 93 | 3 | "every roster id has a first and a second captured serve" (56), "events and joints match the serve-motion contract" (60), "4b default ball: shotToTarget's aim is the bounce..." (69) |
| `main` + the test-clamp fix | 96 | 94 | 2 | the two serve-motion tests (56, 60) |

MEASURED by the author of this pack: main 96/93/3 and main plus the clamp patch 96/94/2 (Dec 1, 2026, about 11:55 PM ET, on `8c48d4b`); main 96/93/3 again on `c81abbf` (Dec 2, about 9:40 AM ET). The two serve-motion failures are pre-existing and known. Test 69 fails because the test's sandbox lacks the `clamp` helper that `planShot` has used since `c378fa5`; the fix is a two-line change in `tests/shot-routes.test.mjs` (see CLAUDE-TASKS.md, C-01) and waits for Ryan's approval. Python tests: `pytest tests/test_scan_serves.py` (9 passed at viewer r5). A docs-only change must give exactly main's counts.

Every hand-in compares the **same command before and after**. A new failing test is a return.

## 3. Performance gate (Ryan's rule: no lag)
Pass criteria: p95 frame time within **+1 ms** of main and **zero new per-frame allocations** in the match path. Method used so far:
- Harness: [reference/perf-moving-camera.mjs.txt](reference/perf-moving-camera.mjs.txt) (source copy; on Kyle's box `/workspace/out/walkon-int-perf/perf.mjs`). It drives headless Chrome through puppeteer-core, loads `main` and the branch from two local static servers, starts a match, moves the camera between broadcast and net views, and records frame times. Settings: 80 warm-up frames, 300 kept, 400x800 at device scale factor 2.
- Order: **ABBA** (pass A runs main then branch, pass B runs branch then main), at least 3 passes, plus a main-versus-main control to show the noise.
- Allocations: heap sample over 600 frames, main versus branch; no new per-frame allocations after the first 30 frames.
- Also run a desktop size. Box load must be at most 8 and MemAvailable at least 3 GiB (quiet window rules in STANDING-RULES.md).
- Recorded example (walk-on integration, branch `kyle/walkon-int` vs main): p95 delta +0.6, +0.4, -1.4 ms; main-vs-main control -0.5 ms; all within +1.0 ms (store `push/walkon-int/SHA256.txt`).

## 4. How to hand over code without GitHub credentials (the patch route)
The box cannot push. Hand-offs are patch files; the person with credentials applies and pushes.
```bash
# on the author's side, on the branch, after tests
git format-patch --keep-subject -o out/<name> origin/main..HEAD     # one .patch per commit
( cd out/<name> && sha256sum *.patch > SHA256.txt )
git rev-parse HEAD HEAD^{tree}                                      # record the head sha and TREE hash

# on the receiving side (has credentials)
git fetch origin && git checkout -b <branch> origin/main
git am --keep-cr out/<name>/*.patch
git rev-parse HEAD^{tree}        # must equal the tree hash in the hand-off note
node --test --test-reporter=tap  # counts must match the note
git push -u origin <branch>      # then open a PR; never push to main
```
Rules: the hand-off note carries the **base sha**, the **head sha**, the **tree hash**, each patch's sha256, the test counts (before and after) and the perf numbers. The tree hash is the proof that the receiver rebuilt the same content (commit shas differ after `git am`). Kyle's earlier series follow this layout in the store folder `push/<name>/` (for example `push/walkon-int/` with `SHA256.txt`, head 62ed4ed, tree 4818f7ee505300fb828d543f4ca50d0cd7d3f713, and `push/handoff-docs/`, which became PR #69).

## 5. Restorable copy before every push
Ryan's rule (STANDING-RULES.md section 9): before any push Kyle keeps a restorable copy of every version of `origin`, so a bad merge can be undone. The procedure is Kyle's and is not documented in this pack; assistants do not need it. What matters to you: never force-push `main`, and a roll-back is a new commit and a PR. Whoever changes the expected test counts (for example to 96 / 94 / 2 after the clamp fix) tells Kyle in the hand-in so his checks stay in step.

## 6. Records (the HQ memory)
- HQ records are append-only files `records/<date>/<task-id>-*.md` with numbered events (ORDER, ACK, ASSIGN, HANDIN, REVIEW-PASS/RETURN, REPORT, NOTE). On GitHub they exist only on branch `records/log` (@ `193d6c4`, up to Nov 11, 2026). The newer records (Nov 18 - Dec 1, about 2.6 MB) exist on Kyle's box in the HQ source folder `records/` and **are not on GitHub yet**: `records/log` is updated by fast-forward only (Nov 11 precedent: no force, no PR). Until that happens, if you continue the work, append your own events to a file named after the task id and keep the same format.
- Order record for the current round: `records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md`.
- Task ids: umbrella HQ-20261201-002; workstreams 002.A slowdown, 002.B gallery scene, 002.C pose library, 002.D outfits and accent colours, 002.E PvP; sub-tasks `.PM.n .GP.n .WF.n .RD.n .RR.n`.

## 7. Browser and box etiquette
One browser at a time on a visible desktop; close what you open; check `uptime` and `/proc/meminfo` first; do not kill processes you did not start; no servers left on test ports (19871/19872/18801/18802-type ports were used by earlier runs).

## 8. What a hand-in must contain (all gates)
G1 performance, G2 no fallbacks, G3 labels, G4 left-handers, G5 visible desktop work, G6 delivery (branch and tip sha, `git diff --stat`, patch sha256, test counts before/after, perf and allocation numbers, screenshots with paths, self-review with at least 3 red-team points, confidence), G7 messaging format, G8 times in ET. The full gate text is in [ORDERS-002.md](ORDERS-002.md) section 1.

## 9. Kyle refreshes this pack every time a decision or merge lands
Ryan's instruction (t207u): the hand-off pack is kept current at all times, because the next assistant may take over at any moment. Rule: **every time Ryan decides something, a branch merges, or an agent hands in or changes a due date, Kyle updates the affected files in `docs/handoff/` in the same working session** (TASKS-OPEN.md, DECISIONS-LOG.md, CLAUDE-TASKS.md / GEMINI-TASKS.md, the AGENTS files that changed, and the "information as of" line), then sends the patch for review like any other change (section 4). Each refresh is a docs-only patch on the current `main`; the first refresh is `push/handoff-docs-r2/` (r1 became PR #69). If you are reading this and the "information as of" time in README.md is old, assume the pack is stale: check `git log origin/main` and the HQ records before trusting a status line.

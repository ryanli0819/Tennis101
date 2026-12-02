# Standing rules (Ryan's rules; they override everything else in this folder)

Source: Ryan's messages to Kyle (CEO orders), the HQ protocol and the Dec 1 order set (ORDERS-002.md section 1). If a prompt, a plan or an agent file disagrees with this page, this page wins. If this page disagrees with an order from Ryan, Ryan wins.

## 1. No fabrication: every claim has a label
Every number, date and claim carries one of these labels with its method or source:
- **MEASURED**: read or run this session (name the file, command or frame).
- **SOURCED**: a page or file opened (name the URL or path).
- **ESTIMATED**: reasoning, with the method stated.
- **GAME-DESIGN**: a choice that needs Ryan; never presented as a fact.

Unknown is `null` (or the word `unknown`) plus the reason. Never a stand-in clip, never an invented value, never a default for a missing datum. A missing id in a table throws, or the beat is skipped with a named gap. Re-run any number you report once yourself before reporting it.

## 2. Test before push
Nothing is pushed until the executive has run the tests and checked the work independently. The same test command is run before and after, with counts written down (WORKFLOW.md section 2). "Not run" is allowed only with the reason.

## 3. Performance gate
- p95 frame time within **+1 ms** of `main`, measured with the existing harness (WORKFLOW.md section 3): at least 300 kept frames after 80 warm-up frames, at 400x800 DPR 2 and at a desktop size, a moving case, ABBA order over at least 3 passes.
- **Zero new per-frame allocations** in the match path (heap sample over 600 frames, main versus branch).
- Menus and the gallery are separate scenes with their own loop that exists only while open.
- Ryan's standing wish: no lag, no pull-backs that make the game lag (t144u).

## 4. No fallbacks, no back-compat
Delete the old code in the same commit. No feature flag, no shim, no "legacy path", no silent AI takeover, no default for a missing datum.

## 5. Left-handers
The only left-handers are **Shelton, Tien and Nadal** (`src/players/handedness.js`, SOURCED from ATP "Plays:"). Any pose, portrait or control that mirrors must be checked on these three with a left-hand test (which hand holds racket, ball, wave) and must not mirror anyone else.

## 6. Pull requests
- **Never merge PR #43 or PR #44.** (#43 `agent/hq-buildings`, #44 `agent/pixel-characters`.) Treat both as frozen.
- Agents never merge. Only the executive pushes, after testing and Ryan's approval. Ryan decides merges.

## 7. Reporting
- **One combined report per round**: result, evidence, gaps, confidence. No stream of notes.
- Message subject format `[HQ][DEPT][from->to][TASKID][TYPE]`; one ask per message; reply to your manager only; do not message Ryan.
- Quote times in ET (`TZ=America/New_York date`), never from memory.

## 8. Work visibly
Anything that is looked at (films, stills, renders, the browser) is done visibly on a desktop: one browser at a time, close what you open, box load at most 8 and MemAvailable at least 3 GiB before heavy work, honour any quiet window the managers announce, never kill a process you did not start. Never leave a browser, server or render running when you stop.

## 9. A restorable copy of every version
Before every push, Kyle keeps a restorable copy of `origin` (his own procedure; not documented here). Never force-push `main`; roll back with a new commit and a PR.

## 10. Open decisions are Ryan's
Ryan's decisions that are still open are listed in TASKS-OPEN.md ("Decisions pending from Ryan"); the ones he has made are in DECISIONS-LOG.md. Agents and assistants implement open ones as single named constants and may not decide them.

## 11. Keep the hand-off pack current
The pack in `docs/handoff/` is refreshed every time a decision or merge lands (WORKFLOW.md section 9). Ryan's words (t207u): keep updating the hand-off script for the other AI assistants constantly.

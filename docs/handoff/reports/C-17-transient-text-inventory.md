# C-17 (KYL-21) step 1: every transient text on the match screen

MEASURED: read from `index.html` on branch `claude/handoff-c01-c16` (base `main` `b2b3162`), Dec 2, 2026, by Claude. Line numbers are for that file. "Phone" = `PHONE` (touch or ≤ 760 px), which already hides some of these (Ryan, Nov 30).

Kept in every case (not transient): the scoreboard HUD (`renderScore`, `#bug`) and the stamina strip under it. Also kept, because they are not on the match screen during play: the pause overlay (`pauseScore`) and the game-over screen (`resultName`, `resultLine`).

| # | Element | Where (file:line) | Trigger | Exact text | Phone today |
|---|---|---|---|---|---|
| 1 | `#toast` via `toast()` | index.html:3179 (element :210) | end of every point, `endPoint` :2824 | the umpire call, e.g. `30–15`, `DEUCE`, `GAME SINNER` | hidden |
| 2 | `#toast` | retakeServe :2849 | fault or let | `FAULT`, `LET` etc. (the call string) | hidden |
| 3 | `#toast` | startMatch :3174 | coin toss, first server random | `Coin toss: <LAST> serves first` | hidden |
| 4 | `#toast` | keydown :3221 | V key | `FIRST-PERSON SERVE ON` / `SERVE CAM ON` | hidden (no V key on phone) |
| 5 | `#hudMsg` callout via `say()` | :1930 (element :179) | slide :1884 | `SLIDE` | hidden |
| 6 | `#hudMsg` | splitStep grade :1900-1902 | split step | `PERFECT SPLIT`, `GOOD SPLIT`, `EARLY SPLIT`, `LATE SPLIT` | hidden |
| 7 | `#hudMsg` | hitBall :2680 | a volley | `VOLLEY` | hidden |
| 8 | `#hudMsg` | planShot :2686 | your slice | `SLICE` | hidden |
| 9 | `#hudMsg` | serve aim :2695 | your serve, ace chance > 0 | `PERFECT SPOT · ACE CHANCE n%` / `ACE CHANCE n%` | hidden |
| 10 | `#hudMsg` | opponent contact :2709 | you run the wrong way | `WRONG-FOOTED` | hidden |
| 11 | `#camTag` | updateCamera :450 (element :181) | any non-broadcast camera | `NET CAM · VOLLEY`, `FIRST PERSON · V TO SWITCH`, `SERVE CAM · V FOR FIRST PERSON` | shown |
| 12 | `#readyBig` | renderReady :3016 (element :182) | GET SET before each serve | `GET SET` | shown |
| 13 | `#readySmall` | renderReady :3018-3020 | GET SET and the serve | `YOUR SERVE · 1ST SERVE` / `<LAST> TO SERVE · 2ND SERVE`, plus keyboard hints (`WASD: YOUR SPOT · ARROWS / CLICK: AIM` …) | hidden |
| 14 | serve-cam inset caption (canvas `fillText`) | drawServeInset :2992 | while you receive | `<LAST> · 1ST SERVE` | hidden |
| 15 | `labelPlayers` point-button labels | :3114 | match start | `Point Sinner` (buttons were removed in HQ-20261118-002; the code is null-safe dead code) | n/a |

Not text, so outside KYL-21: the shot-route target markers and chevrons (`drawRoutes`, `drawCompass`), the reach ring, the serve aim marker.

## Proposal for step 2 (Ryan or Kyle decides the boundary)
- Delete 1–15 everywhere, with their elements, CSS, helpers (`toast`, `say`, `msgTimer`, `toastTimer`, `renderReady`'s text, the inset caption) and the dead `labelPlayers` point-button branch, in one commit.
- The only candidate for "cannot be played without" is the GET SET cue (#12): it tells you the serve is coming. Without it, the server's bounce routine is the cue. Claude's suggestion: delete it too; the scoreboard's serve dot already says who serves.
- `ACE_CHANCE` (#9) stays as data; only its text goes.
- Nothing is deleted until this boundary is answered.

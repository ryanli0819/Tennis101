# Cross-check: before you call a feature done

Copy the table into your PR description (no PR: your `LOG.md` entry) and answer all nine rows. **Evidence** is something you ran or looked at
after your last edit: a test count, a number before → after, a picture you opened, a file and line. For a lane you left alone, write
`not touched because …` with the reason. An empty row means the feature is not done; a failing one means fix it or name it as an open problem.

| Lane | Question | Answer and evidence |
|---|---|---|
| look | On hard, clay and grass, are the players, ball and lines still the brightest, and does nothing else look like a ball? | |
| bodies-and-motion | Does it hold for all 22 pros, left-handers too, near and far, with contact and bone lengths unchanged? | |
| ball-and-rules | Do the game, the replay, the computer and the line call still share one rule, and did the balance hold? | |
| controls-and-phone | At 320–400 px, in landscape and on desktop: does it work without a button or text in play, and do the how-to cards still tell the truth? | |
| speed-and-fallbacks | What does one frame cost before → after, and what happens without WebGL2, on a slow device and with reduced motion? | |
| online-and-safety | Does the player on the other device see the same thing, and does every new message, saved value and server pass its check? | |
| film-and-data | Which label does each new number carry, and were generated files made by their script? | |
| mistakes | Which line in `mistakes.md` is closest to this change, and what did you do about it? | |
| shipping | Which tests ran after the last edit, with which counts, which did not run, and did `?v=`, installers and demo follow? | |

Learned something others will trip over? Add one line to its lane (`INDEX.md`, "Adding a line").

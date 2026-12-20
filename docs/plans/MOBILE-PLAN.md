# The phone game: plan (Dec 19, 2026)

Ryan: most people will play on a phone, so make it the most fun and interactive way to play, and choose the controls from the
player's screen size. Nothing below is built yet unless it says so. All numbers are GAME-DESIGN first guesses.

## The idea in one line
**One thumb runs, the other thumb is the racket.** Today the phone player only runs; the hit happens by itself. Swiping the
shot is what makes a phone feel better than a keyboard, not a smaller copy of it.

## Options compared

| Option | What you do | For | Against |
|---|---|---|---|
| **A. Swipe to hit (recommended)** | Left thumb runs. Right thumb swipes as the ball arrives: direction = aim, speed = power, a downward curl = slice | Feels like a stroke; no buttons; fits the "in a pro's body" idea; timing matters | Needs a good "nearly right" rule for beginners |
| B. Tap the target | Run, then tap the spot on the far court | Easiest to learn, most exact | Feels like a map, not tennis; your hand covers the court |
| C. Tilt to aim | Lean the phone | Novel | Tiring, imprecise, iPhones ask for permission, no use on a train |
| D. The pro runs, you only swing | Swipe only | Simplest, one hand | Breaks the main rule of this game: nothing moves you for you |
| E. Buttons on the glass | Virtual pad | Familiar | Ryan's rule: no buttons during play; thumbs miss them |

## How swipe to hit works
1. While the ball comes, your right thumb rests or hovers. A ring at the contact point closes, as the lob ring already does.
2. Swipe when it closes. **Direction** picks the route (it replaces the up-left / up / up-right flick, same routes underneath).
   **Speed** picks rally, drive or power, limited by the pro's own strength and by how well set he is.
3. **Curl down** = slice. **Long, slow, upward** = lob. Short and soft near the net = drop volley.
4. **Timing**: early pulls the ball across, late pushes it wide, by a few degrees. On time is the cleanest shot.
5. **No swipe = today's automatic safe shot** to the middle. A new player never misses a ball for not knowing the gesture.
6. Serve: the same thumb. Pull down to start the toss, swipe up through the ball at the top. Straight = flat, sideways = slice,
   low-to-high curl = kick.

## What changes by screen

The game reads the touch type and the window, not the phone's name, and checks again when it turns or is resized.

| Screen | How it is recognised | Layout |
|---|---|---|
| Phone, upright | touch, short side < 600 px, taller than wide | Camera higher and closer; court fills the width; bottom third is free for the thumbs. One-thumb play: run, lift, swipe |
| Phone, sideways | touch, short side < 600 px, wider than tall | Two thumbs: left half runs, right half swings. Best way to play |
| Tablet | touch, short side ≥ 600 px | As sideways phone, with every distance scaled up (built: `TouchGestures.scaleFor`) |
| Laptop / desktop | mouse or trackpad | Keyboard, as now |
| Touch laptop | mouse **and** touch | Keyboard first; the first touch switches to thumbs |

Already built and kept: thumb stick, dash fling, slide and split gestures, buzz on Android, 60 → 30 fps step-down, and the
how-to-play cards, which show gestures on touch screens and keys on computers.

## Short sessions
A phone game is played for three minutes. Add **Quick match**: first to 7 points (a tiebreak), one tap from the start page, same
pro as last time. Leaving the app pauses the match and it is still there when you come back.

## Build order
Each step is playable on its own, so it can go live on its own.

1. Swipe direction and "no swipe = safe shot", on the routes that exist. Test with three people who have never played.
2. Swipe speed (power) and curl (slice), then timing.
3. Upright camera and one-thumb play.
4. Swipe serve.
5. Quick match and come-back-where-you-left.
6. Add to Home Screen (icon, full screen, offline). An App Store version only after people keep coming back.

## How we know it works
- A new player wins a point within 2 minutes without help.
- 9 of 10 swipes do what the player says they meant.
- 60 frames a second on a 4-year-old phone, and never below 30.

## Ryan decides
- Swipe to hit replaces the sideways flick for slice. Your current mapping would change on phones only.
- Should timing be able to make you miss, or only make a shot weaker? Recommended: weaker only, for the first version.

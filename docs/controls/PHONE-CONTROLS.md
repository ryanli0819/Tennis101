# Phone controls: brainstorm and what is built (Dec 2, 2026)

Ryan's ask: make phone play the best it can be: parameters that follow the screen's pixels and its length vs width,
movement that follows the thumb's pixel travel, and ways to slice, dash, split step and choose the return direction.

Constraints that shape every idea: no on-screen buttons and no text during play (Ryan, Nov 18 and Nov 30; since Jan 1, 2027 he wants the hit pad: Slice over Left and Right, `src/hud/hit-pad.js`); the two-finger
tap is pause; the whole court must stay visible; one-thumb (portrait) and two-thumb (landscape) players both exist.

## 1. Screen and pixels (built)
- **Scale by the short side.** CSS px are already about the same physical size on every phone, so thresholds stay put on
  phones and grow on bigger glass: `k = clamp(short side / 390, 0.85, 1.6)` (`TouchGestures.scaleFor`). Every tap, flick,
  double-tap and stick distance is multiplied by `k`. Measured: iPhone-size 375×812 → k 0.96; tablet 768×1024 → k 1.6
  (stick 154 px, flick 64 px).
- **Oval stick.** The thumb travels further across the long side of the screen, so the stick's full-speed radius is
  longer that way by √(long/short), capped at 1.2× (`STICK.oval`). Portrait 375×812: 27 px across, 32 px up/down;
  landscape: the reverse.
- **Refit on every touch** if the screen size changed (rotation), not only on `resize`.

## 2. Movement from thumb travel (built)
- **Response curve** `speed = drag^1.35`: the first third of the drag is footwork (small adjusting steps to line up the
  ball), the rim is a sprint. Measured: a third of the radius gives 28 % speed (was 33 % linear, and less precise near 0).
- Your pro's body still decides what "full" means (top speed, first step, brake from height and weight, `MOVE_PACE`),
  so the same thumb makes Alcaraz quicker off the mark than Zverev. Near the ball `nearBallSlow` still caps speed.

## 3. Split step
Ideas considered:
| Idea | For | Against |
|---|---|---|
| Double-tap (old) | one thumb works | ~300 ms to perform, fires on the lift: the ±0.07 s window was a guess |
| **Tap with the free thumb while the other holds the stick** (built) | one quick touch, the natural "hop" rhythm | needs two thumbs |
| Lift the stick thumb and put it down | very fast | you stop moving to split; real players split while moving |
| Press harder (3D Touch / force) | expressive | gone from current iPhones; Android varies |
- **Built:** a free finger's single tap = split; the double-tap stays for one-thumb play. Both are **timed from the
  touch, not the lift** (`downTime()`, `splitStep(0, since)`): the hop lands as if it began when the finger hit the glass.
  Measured: a 90 ms tap gives a 0.127 s remaining hop (0.22 − 0.09).
- Feedback: a short buzz for GOOD, a double buzz for PERFECT (Android; iOS Safari has no vibration).

## 4. Dash (new move, built)
Ideas considered: double-tap-and-hold the stick; a second-finger swipe in the direction; **fling the stick thumb**;
shake the phone; a corner hot zone.
- **Built: fling the stick.** Throw the stick thumb past 2.2× its radius within 150 ms of starting from the centre and
  keep it down: a 0.35 s burst (top speed ×1.18, first step ×1.7), 4 stamina × body drain, 1.1 s cooldown. Measured:
  Sinner reaches 7.33 m/s in a dash against his 6.23 top. A flick that lifts at once stays a slide/slice (measured: it
  slid, no dash). Keyboard: **Q**. The stick knob flashes ball-yellow and the phone buzzes.
- Why: the direction is already in the thumb, it needs no second finger, and "push harder = go harder" maps the thumb's
  pixel speed onto the body.

## 5. Slice
Ideas considered: sideways flick (current); a downward "chop" swipe of the free thumb (the racket's high-to-low path);
hold the free thumb on the glass while you hit (like holding E); flick toward the side you're hitting from.
- **Kept:** sideways flick arms one slice (the reach ring turns white) and now buzzes. Strong alternative for Ryan:
  **free thumb held = slice** (mirrors E held), which frees the sideways flick; not built because it changes his mapping.

## 6. Return direction (shot routes)
Ideas considered: up-left / up / up-right flicks (current); drag the free thumb to the target on the court and let go;
tilt the phone; tap the route marker.
- **Kept:** the three up-flicks, now screen-scaled. Next best idea for Ryan: **tap the route's target marker on the
  court** while the ball comes (the markers are already drawn; on a phone a tap there is the most direct aim), with the
  flick as a fallback for players whose thumb is busy.

## Open for Ryan (GAME-DESIGN numbers, tune by feel)
`STICK` (dead 4, full 28, curve 1.35, oval 1.2, fling 2.2, flingMs 150, holdMs 60), `DASH` (dur 0.35, top 1.18,
accel 1.7, stamina 4, cooldown 1.1), `K_MIN/K_MAX` 0.85/1.6. Try them on a real phone: the browser test drives synthetic
touches, not a thumb.

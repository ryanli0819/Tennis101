# Biomechanics Coach: forehands, backhands and slices from film (Ryan, Dec 4, 2026)

Ryan's order: the body manager watches real film of forehands, backhands and slices and writes down how the body
moves and reacts through each stroke. Who runs it: Ryan's Google agent (Gemini) in the terminal, or Claude's
`watch-tennis-video` skill (`.claude/skills/watch-tennis-video/`), which watches YouTube frame by frame in the hidden
built-in browser. Same rules either way.

Rules (as in `docs/handoff/STANDING-RULES.md`):
- Public sources only.
- Every number carries its source: URL plus the player-clock time (mm:ss).
- Use `null` plus the reason when no film shows a value; never guess a number.
- Never download or commit video or stills. Keep links and times only.
- Label every value MEASURED (read from film), SOURCED (a page states it) or ESTIMATED (with the method).
- Left-handers are Shelton, Tien and Nadal only.

## Why now
The game just got **momentum** and the **flat line drive** (`MOMENTUM`, `FLAT`, `shotMomentum` in `index.html`):
- stepping into the ball adds shot speed;
- a high contact can be driven nearly straight to the bounce, which makes the ball fast and the bounce low.

Those numbers are game-design guesses. Your film numbers replace them. The bodies' stroke poses (`racketPose`,
`Anim`) should follow what you find.

## Watch
- **Forehand, two-handed backhand, one-handed backhand, slice.** At least 3 pros each, 5 clean takes per pro.
- Pros: Sinner, Alcaraz, and one left-hander (Shelton or Nadal); Federer for the one-handed backhand.
- Best footage is from behind the baseline or side-on, slow motion first (practice-court and Tennis TV slow-mo clips).
- Start with the clips already listed in `datasets/footage/top20.json` and `datasets/strokes/`.

## Measure, per stroke type
1. **Kinetic chain timing**, in seconds before or after contact: back-foot load, hip turn, trunk turn, shoulder, elbow, wrist, racket drop. Note which segment leads.
2. **Stance**: open, semi-open, neutral or closed. Note how often each appears and on which balls (wide, high, short).
3. **Momentum into the ball.** Estimate the body's speed toward the target at contact (m/s) from hip travel across frames, scaled by the player's height on screen. Note whether he is still moving forward, planted, or falling back. Compare a stepping-in ball against a defensive ball.
4. **Contact height versus shot shape.** Record contact height (fraction of body height) against the ball's path:
   - a flat drive: does it fly close to the straight line from contact to bounce?
   - topspin: does it travel in a high arc?

   Find the height at which pros start to flatten out (shoulder-high balls, the "sky hook", jumping forehands).
5. **High-ball reactions**: jump at contact (yes/no, feet off the ground), body lean, and the free arm.
6. **Slice body**:
   - shoulder tilt;
   - racket path, as clock positions (game uses ~2 o'clock → 4–5 o'clock);
   - knee bend;
   - weight forward or back;
   - how low the body gets.
7. **After contact**: follow-through end (over shoulder, wrapped round the neck, across the body), the recovery step, and the time to the next split step.
8. **Free arm and head**: where the free hand is at contact, and whether the head stays still.

## Deliver
Write to `datasets/anatomy/movements/forehand.json`, `backhand-2h.json`, `backhand-1h.json` and `slice.json`. Each file has:
```json
{
  "sources": [{ "id": "s1", "url": "...", "player": "sinner", "view": "behind|side|front", "slowmo": true, "what": "..." }],
  "chain": [{ "segment": "hips", "t_rel_contact_s": -0.18, "label": "MEASURED", "source": "s1", "time": "mm:ss" }],
  "stance": [{ "kind": "semi-open", "count": 4, "ball": "neutral", "source": "s1" }],
  "momentum_at_contact": [{ "player": "...", "ms": null, "state": "stepping-in|planted|falling-back", "source": "s1", "time": "mm:ss" }],
  "contact_height": [{ "frac_of_height": 0.55, "shape": "flat|topspin|slice", "path_note": "...", "source": "s1", "time": "mm:ss" }],
  "flat_threshold_frac": null,
  "high_ball": [{ "jump": true, "lean": "...", "free_arm": "...", "source": "s1", "time": "mm:ss" }],
  "follow_through": [{ "end": "...", "recovery_s": null, "source": "s1", "time": "mm:ss" }],
  "confidence": "high|medium|low",
  "notes": "..."
}
```
Also add a short `datasets/anatomy/movements/STROKES-REPORT.md` with:
- a table of the numbers that map to the game:
  - `MOMENTUM.k` (m/s of ball speed per m/s of body speed, if a source states ball speeds);
  - `FLAT.zLo` / `FLAT.zHi` in metres for a 1.85 m player;
  - slice end clock positions;
- three red-team points against your own numbers.

Claude reads these files and tunes the game from them. Nothing reaches the game before Ryan has looked at it.

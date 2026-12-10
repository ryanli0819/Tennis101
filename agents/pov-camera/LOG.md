# First-Person Camera · log

No runs yet. First version by Claude for Ryan (Oct 27): `CAMS.pov` + `povWanted()` in index.html, eye height 94% of height, own body hidden. Next: hands, ball and racket in view, look up with the toss.

## Dec 10 2026: readable lobs and smashes (docs/plans/POWER-LOB-STRETCH-PLAN.md section 3)
Ryan: "for the high lobs the players couldn't really see the ball due to the sky and the trajectory and speed is not well designed".
New: `src/camera/lob-view.js` (`window.LobView`), with small hooks in index.html (`planHigh`, `hitBall`, `CAMS.smash`, `smashTTC`, `frame` → `drawGround`, `drawBall` → `drawBallMarks`, `drawOwnArm` first person only).
- See it: landing ring in the receiver's colour (1.6 m → ball size at the bounce), a dark spot under the ball that darkens as it falls, a 1-design-px dark rim on the ball and a 0.22 s dark-edged trail (trail off under reduced motion). Phones keep all of it (no text).
- Flight (GAME-DESIGN, the why is in the file): topspin 6.5–7.2 m / 1.8–2.0 s, normal 7.3–8.2 m / 2.0–2.25 s, defensive (stretch or posture > 0.65) 8.2–9 m / 2.25–2.4 s, landing 0.5–3 m inside the baseline; a short mishit (0.3 × (1 − q), ×1.6 from a stretch) lands in the service box.
- Smash: `smashTiming` (sweet = contact near 92 % of the overhead reach, ball close) → `smashSpeed` sweet ≥ 36 m/s, mistimed ~27–33; `smashOutMul` 0.5 sweet … 2.2 mistimed. Same rules for the computer.
- Camera: default over the shoulder (5.5 m behind, 3.2 m up, beside the non-racket shoulder; pulls back up to 8 m when the high ball and the landing ring don't both fit). V = first person (tilt follows the ball, horizon may leave the screen, returns 0.5 s before contact). No slow motion: it would break online sync and make the smash's timing differ from the rest of the game; the shrinking ring already counts down.
Measured in the page (port 8113, game stepped by hand at 120 Hz because the hidden pane stops rAF):
- Contrast, WCAG ratio, ball vs background at the ball's spot, lowest over a lob's flight: grass day sky 1.04 → 3.5 (rim vs sky 10–11 at the apex frames), clay 1.04 → 3.4, hard night 6.0 → 5.5–6.1 (already fine; the rim adds nothing at night).
- Framing over 14 moments of the flight: over the shoulder: ball, feet and ring in view 14/14 on every surface (net player and baseline). First person: ring 0/14 and feet 0/14 (the ring is behind or under you), ball 13–14/14. So over the shoulder is the default.
- Smash sim, 150 lobs each landing inside the service boxes (hard court): you (Sinner, moved under smashSpot ± 0.6–0.8 m): 134 sweet (40.8–43 m/s, 0 out, all won outright), 16 mistimed (30.3–33 m/s, all won: the computer stands deep). Computer (Alcaraz): 150 sweet, 37.6–40 m/s, 10 out, 136 points won (90.7 %).
Open: the ball sits 2–5 % from the top edge at a defensive lob's apex (easing lag); mistimed smashes still win against a deep computer (riskier only through the out chance). Next: check the ring and the pulled-back camera on a phone in landscape, and let the Skills Coach's `p.strokeStyle === "stretch"` feed the defensive lob when it lands.

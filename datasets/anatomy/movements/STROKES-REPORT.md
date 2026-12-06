# Strokes from film: report (Biomechanics Coach, Dec 4, 2026)

This report answers `agents/biomechanics-coach/tasks/strokes-film.md`. I watched about 90 minutes of film in the hidden built-in browser, frame by frame. Nothing was downloaded. The data is in `forehand.json`, `backhand-2h.json`, `backhand-1h.json` and `slice.json`, which sit next to this file.

Clips used:
- Real speed at 60 fps, filmed from behind:
  - Sinner: [m7VvitGvm40](https://www.youtube.com/watch?v=m7VvitGvm40)
  - Alcaraz: [bt6dzSemFNM](https://www.youtube.com/watch?v=bt6dzSemFNM)
  - Shelton (left-handed): [997tjZIy_lg](https://www.youtube.com/watch?v=997tjZIy_lg)
  - Federer: [G7R7fLmlv2M](https://www.youtube.com/watch?v=G7R7fLmlv2M)
- Slow-motion slices:
  - Federer: [nocXg77xfTs](https://www.youtube.com/watch?v=nocXg77xfTs)
  - Alcaraz: [zhY7qi0lGFo](https://www.youtube.com/watch?v=zhY7qi0lGFo)

I also quote the repo's 2-D pose data in `datasets/strokes/STROKE_NOTES.md`. It is labelled SOURCED here and was MEASURED there.

## Numbers that map to the game

| Game value | Now | From film | Label / source | Use |
|---|---|---|---|---|
| `MOMENTUM.k` (m/s of ball per m/s of body) | 1.1 | **null** | No source used here states ball speeds. All rally takes were planted, and the only step-in (Alcaraz backhand, bt6dzSemFNM 00:24.55–00:24.91) moves along the camera axis, so its speed can't be read. | Keep the game-design guess. No film number exists. |
| `FLAT.zLo` (m, 1.85 m player) | 1.1 | **null** | No flattened ball was seen. The highest drive contacts seen are the hitting wrist at 0.64–0.81 H for Alcaraz forehands, about 1.18–1.50 m at 1.85 m (SOURCED, repo 2-D; a wrist, not the ball, and the shot shape was not judged). The ball contacts I measured were 0.45–0.65 H (0.83–1.20 m), all topspin. | The film shows topspin up to at least ~0.65 H (1.2 m), so `zLo` = 1.1 is not contradicted. It is not confirmed either. |
| `FLAT.zHi` (m, 1.85 m player) | 1.8 | **null** | No shoulder-high ball, sky hook or jumping forehand in the watched windows. | Unsupported. Needs high-ball film. |
| Slice clock, start | ~2 (FH side) / ~10 (BH side) | **11** (Federer, Alcaraz) | MEASURED, nocXg77xfTs 00:09.00 and zhY7qi0lGFo 00:01.90 | Starts about 1 h higher than the game. |
| Slice clock, contact | — | **8** Federer, **7.5** Alcaraz | MEASURED, nocXg77xfTs 00:09.90–00:10.50 and zhY7qi0lGFo 00:02.20 | Matches the game's "→ 8/7 on the backhand side". |
| Slice clock, finish (`SLICE_END`) | sinner 4, alcaraz 5 | **Alcaraz ~5, low; Federer ~3.5, chest high, held** | MEASURED, zhY7qi0lGFo 00:02.35–00:02.65 and nocXg77xfTs 00:11.40–00:14.80 | Alcaraz's 5 is borne out, but the finish is on the far side of the body, not the hitting side. No Sinner slice was found, so `SLICE_END.sinner` = 4 stays a guess. |

Swing timing for the Racket Coach (MEASURED at 60 fps, ±0.03 s, behind views):

| Event | Forehand (n) | 2H backhand (n) | 1H backhand (n) |
|---|---|---|---|
| Unit turn complete | −0.52 … −0.27 s (3) | −0.70 … −0.59 s (2) | held to −0.15 s (1) |
| Racket drop (lowest) | **−0.12 … −0.08 s, mean −0.10** (6) | −0.10 … −0.08 s (2) | −0.07 s (1) |
| Finish over the far shoulder | **+0.08 … +0.15 s** (5) | +0.09 … +0.16 s (3) | arms-apart at +0.06 s, held 0.5 s (1) |
| Back leg releases / hop | +0.15 s (Sinner, 02:37.35); hop +0.16 s (02:42.03) | back heel up through contact (Alcaraz) | — |

Body notes:
- **Stance.** Forehands: open or semi-open in all 6 takes. Backhands: Alcaraz steps in neutral, Shelton is open on the run.
- **Free arm.** On the forehand it points at the ball from about −0.2 s, then folds into the chest at contact. On the one-hander and the slice it flies straight back at contact.
- **Hips and shoulders.** Hip-versus-shoulder uncoil timing, elbow and wrist are **null**: they can't be separated at 60 fps from behind.

## Takes used

| Stroke | Sinner | Alcaraz | Left-hander | Federer | Total |
|---|---|---|---|---|---|
| Forehand | 3 | 2 | Shelton 1 (contact ESTIMATED) | — | 6 |
| 2H backhand | 1 | 1 | Shelton 1 (contact ESTIMATED) | — | 3 |
| 1H backhand | — | — | — | 1 | 1 |
| Slice | 0 | 1 (slow-mo) | 0 | 1 (slow-mo) | 2 |

The repo's 2-D data adds wrist heights only:
- Sinner: 5 forehands, 5 backhands.
- Alcaraz: 5 forehands, 5 backhands, 3 slices.
- Shelton: 5 forehands, 4 backhands.
- Federer: 5 slices.

## Gaps

- I didn't reach 5 takes per pro in this session.
- Momentum m/s:
  - No side-on real-speed take of a stepping-in or defensive ball.
  - No source states ball speed, so `MOMENTUM.k` can't be derived.
- Flat threshold: no high or flat balls, and no ball path followed after contact.
- No Sinner slice, and no left-hander slice. Nadal [Ril7Cq2iiK4](https://www.youtube.com/watch?v=Ril7Cq2iiK4) is in the catalog but was not watched.
- Slice times are order-only, because the slow-motion factor is unknown.
- Hip, trunk, elbow and wrist timing: null.
- Recovery to the next split step: one value only. Alcaraz is back at ready about 1.1 s after contact (bt6dzSemFNM 00:22.22 → 00:23.30); no split hop was seen.
- The catalog clip [hgHebqz4rA8](https://www.youtube.com/watch?v=hgHebqz4rA8) (Alcaraz slice) is now private.

## Red team (against my own numbers)

1. **Contact time is partly inferred.** In half the takes, the ball wasn't visible in the contact frame. In those takes I set contact from the racket position: the racket face passing in front of the body, or the ball's first frame after the strings. Both Shelton takes are labelled ESTIMATED. The "60 fps" titles were not checked against the real frame cadence. If the stream is 30 fps or has duplicated frames, every ±0.03 s becomes ±0.05 s, and the −0.08 vs −0.12 s spread in the racket drop could be noise.
2. **Contact heights are biased.** From behind, the ball is often closer to the net than the body when I read it, and a farther ball sits higher on the screen. My 0.45–0.65 H values may be read high. The repo values are wrist heights, not ball heights. Neither is a clean "ball height at contact" for `FLAT.zLo`.
3. **The sample is practice rallies.** All takes are cooperative practice: set, planted, waist-high balls. That is why momentum, high-ball jumps and flattening never appear. It says nothing about match play, where stepping in and high balls happen. Sinner was also identified by elimination: he is the right-hander, and his hitting partner Norrie is left-handed (ESTIMATED). One-take rows (Federer 1H, both slices) are anecdotes, not averages.

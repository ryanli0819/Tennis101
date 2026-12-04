# Grokbot: walk-on research (Ryan, Dec 3, 2026)

Ryan's call: the first-person walk-on before each match is yours, because it needs someone who watches the real footage.
Claude's first try (`src/walkon/walkon.js`) is switched off (`WALKON_ON = false` in `index.html`). Ryan's notes on it:
the pixels look bad, it was not built from film of how a walk-on really goes, and the ball kid does not hold out his hands.

Same rules as `appearance-research.md`: public sources only, every fact with its source (URL + the time in the video),
`null` when no source says it, never a guessed number. Do not download video; note links and times.

## Watch
Real walk-ons from the players' tunnel to the first ball: at least 2 each from Wimbledon (Centre Court), the US Open
(Arthur Ashe), Roland-Garros (Philippe-Chatrier) and the Australian Open (Rod Laver Arena), night and day sessions,
ideally ones filmed from behind or beside the player (tunnel cams, players' own POV clips, broadcast walk-out shots).

## Find exactly
1. **The order of beats** and how long each lasts (seconds), from the tunnel door to the first warm-up ball or the coin toss.
2. **The tunnel**: length, lighting, who walks with the player (security, a tournament official, a ball kid carrying the
   bag?), what the player carries (bag on which shoulder, rackets in hand?).
3. **Ball kids**: where they stand, how many, what they hold and how. Ryan's question: do they hold their hands out to
   the player, and how (palms up with a ball, a towel, behind the back)? When does a ball kid first hand a ball over?
4. **The crowd and the wave**: when the player first waves, with which hand, how long.
5. **The bench and the chair umpire**: where the player goes first, how long they sit or unpack, how the umpire greets them.
6. **The net**: the coin toss and the photo (who is in it: the umpire, a coin-toss guest, kids?), where everyone stands,
   how long it lasts, flash or no flash.
7. **The camera at eye level**: what a player sees (head down in the tunnel? looking up at the stands as they come out?).
8. **The look**: 3–5 stills per venue (link + time) that show the light, the tunnel and the people, so the pixel art can
   follow them.

## Deliver
`datasets/walkon/walkon.grok.json`:
```json
{
  "sources": [{ "id": "s1", "url": "...", "venue": "wimbledon|us-open|roland-garros|australian-open", "session": "day|night", "what": "..." }],
  "beats": [{ "name": "tunnel", "seconds": null, "what": "...", "who": ["..."], "source": "s1", "time": "mm:ss" }],
  "ball_kids": { "where": "...", "hands": "...", "first_ball_handover": "...", "source": "s1", "time": "mm:ss" },
  "photo": { "who": ["..."], "where": "...", "seconds": null, "source": "s1", "time": "mm:ss" },
  "eye_view": [{ "beat": "tunnel", "looking": "down|ahead|up", "source": "s1", "time": "mm:ss" }],
  "stills": [{ "venue": "...", "url": "...", "time": "mm:ss", "shows": "..." }],
  "confidence": "high|medium|low",
  "notes": "..."
}
```
Claude builds the walk-on from this file; nothing in it reaches the game before Ryan looks at it.

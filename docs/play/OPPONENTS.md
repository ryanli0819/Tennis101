# Opponents: the computer, the real Sinner, a player online (Dec 3, 2026)

Ryan: "create the PvP version ... both players have full control ... a mode where we can choose to play with a bot, or
actually make it play with the real Sinner. So we make the actual AI one really hard, and then we can also choose to play
with a player." Decided with Ryan: online on two devices, 1 vs 1.

## How hard is the real Sinner (MEASURED, Dec 3, Claude, physics stepped in the browser)
Test player: an autopilot that runs to every ball's contact spot after a 0.2 s reaction (a fast, tireless human; real
players are slower and pick worse spots). Alcaraz (you) vs Sinner, hard court.

| Opponent | Points | Points he won | His shots out | Shots per point |
|---|---|---|---|---|
| The computer | 80 | 59 % | 6.6 % | ~7.5 |
| The real Sinner | 100 | 67 % | 5.7 % | ~10 |

He is harder by choice and speed, not by a better miss table: he uses the same `shotOutChance` table (Ryan's ≥ 90 % rule)
and the same body physics as everyone. What changes: reads 2× sooner, splits on time every time, recovers to the middle
of your angles, picks the target (your own shot routes or the computer's angled ball) that makes you run furthest, minus
1.2 m per step of risk, and serves at the lines away from where you stand. Earlier tries that aimed deep corners lost to
the normal computer (41–60 %): deep balls give you time; short wide angles win points. GAME-DESIGN numbers, tune by feel.

## Online (MEASURED)
- Two games stepped together frame by frame (`?net=local`, BroadcastChannel): a whole best-of-3 match, 135 points with a
  tiebreak; host 6–4 7–6, guest 4–6 6–7 (the same score from each side); scores never disagreed between points; 0 errors.
- Real PeerJS link (two frames in one browser): room opened, guest joined, match started on both, first point scored the
  same on both sides. Not yet tested on two real devices on different networks: some strict networks (some offices,
  mobile carriers) block peer-to-peer without a TURN relay, which this first version does not have.
- One player leaving: the other sees "Your opponent left. The computer plays his pro now." and the match goes on.

/* THE TWEENER (Ryan, Dec 27: "if the ball lobs past the player, then the player can control the character to run backwards towards the screen and hit a
   tweener"). Pure rules, no drawing. You press T (phones: flick down) while a lob goes over you: he turns his back to the net, YOU run him back under
   the ball, and it is hit between the legs as it falls to shin height after the bounce. The LAST press before the ball gets there is the swing:
   the ring on the court closes at the right moment. Nothing moves him for you: not under the ball = the ball goes by.
   Trade-off: it is the only answer to a lob you did not get round, but a badly timed one mostly misses, and you stand with your back to the net.
   SEEN on film (Federer v Dabul, US Open 2010, youtube 51ZeCjns6rI, 330-333, slow motion): contact at shin height, the ball between the feet.
   All numbers GAME-DESIGN. */
(function (root) {
  const T = { z: 0.40, stand: 0.12, reach: 1.0, swing: 0.30, clean: 0.13, fair: 0.28, out: [0.62, 0.26, 0.08], speed: [15.5, 18.5, 21], scatter: [1.3, 0.8, 0.45], ahead: 0.8, turn: 0.34, hold: 0.55 };
  /* Where and when the ball has fallen to shin height after its bounce: { x, y, z, u, t } (t on the shot's own clock), or null if it never does in time. */
  function spot(sh, pace, dead) {
    if (!sh || !sh.bounce || !sh.end) return null;
    const k = 3.6 * pace * sh.kick.up, z = u => sh.end.z * u + k * u * (1 - u), top = Math.max(0.05, (sh.end.z + k) / (2 * k || 1));
    for (let u = top; u < dead; u += 0.004) if (z(u) <= T.z) return { x: sh.bounce.x + (sh.end.x - sh.bounce.x) * u + sh.kick.side * u, y: sh.bounce.y + (sh.end.y - sh.bounce.y) * u, z: z(u), u, t: sh.t1 + u * sh.t2 };
    return null;
  }
  /* Is it a ball for it? A lob, and he is still between the net and the place where it comes down (side = -1 near half, +1 far half). */
  const open = (sh, p, side, c) => !!(sh && sh.lob && c && (c.y - p.y) * side > -T.ahead);
  /* 2 = clean, 1 = fair, 0 = poor; lead = seconds from the last press to the ball */
  const grade = lead => { const d = lead == null ? 9 : Math.abs(lead - T.swing); return d <= T.clean ? 2 : d <= T.fair ? 1 : 0; };
  /* the chance it misses: timing first, then how far the ball is from his feet, then tired legs */
  const outChance = (g, d, fatigue) => Math.min(0.92, T.out[g] * (1 + 0.8 * Math.max(0, d - 0.4) / 0.6) * (1 + 0.5 * fatigue));
  const api = { T, spot, open, grade, outChance };
  root.Tweener = api; if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

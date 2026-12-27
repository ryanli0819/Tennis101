/* THE COMPUTER'S SHOT MIX (Ryan, Dec 27: "randomly generate the ball returning patterns of the bot since it always slices after a couple rallies").
   Pure rules, no drawing. Every rally rolls a new MOOD: how much he likes each kind of shot right now, so one rally is heavy topspin, the next flat
   down the line, the next short angles. A long rally rolls again. Hard rules: never two slices (or drop shots) in a row, and a kind he has just hit
   is much less likely to come again. The kind is chosen when YOU hit, so his body can show it before the ball leaves his racket.
   What a kind changes: where it lands, its speed (m/s), its height (arc ×) and how it jumps (up ×). It never changes the miss table. GAME-DESIGN. */
(function (root) {
  const K = {
    topspin: { w: 1.10, dir: "any",   x: [0.6, 3.2], y: [8.4, 10.8], speed: -0.4, arc: 1.35, up: 1.20, risk: 1 },   // high over the net, jumps up at you
    cross:   { w: 1.00, dir: "cross", x: [2.2, 3.7], y: [7.4, 10.4], speed: 0.4,  arc: 1.05, up: 1.00, risk: 1 },
    line:    { w: 0.80, dir: "line",  x: [2.4, 3.6], y: [8.4, 10.8], speed: 0.8,  arc: 0.88, up: 0.95, risk: 1 },
    flat:    { w: 0.80, dir: "any",   x: [1.6, 3.5], y: [8.6, 10.8], speed: 2.0,  arc: 0.74, up: 0.85, risk: 1 },   // hard and low
    angle:   { w: 0.50, dir: "cross", x: [3.0, 3.9], y: [4.8, 6.8],  speed: -2.5, arc: 1.20, up: 1.05, risk: 2 },   // short and wide: pulls you off the court
    body:    { w: 0.55, dir: "at",    x: [0, 0.6],   y: [9.0, 11.0], speed: 1.0,  arc: 1.00, up: 1.05, risk: 0 },   // deep, straight at you
    slice:   { w: 0.48, dir: "any",   x: [0.5, 3.2], y: [7.6, 10.2], speed: 2.5,  arc: 0.85, up: 1.00, risk: 0, slice: true },   // long and low
    drop:    { w: 0.34, dir: "any",   x: [1.0, 3.4], y: [2.0, 4.4],  speed: 0.0,  arc: 1.00, up: 1.00, risk: 2, slice: true },
    lob:     { w: 0.12, dir: "any",   x: [0, 2.6],   y: [9.4, 11.2], risk: 1, lob: true },
  };
  const NAMES = Object.keys(K), M = { lo: 0.25, hi: 1.6, love: 2.4, again: 0.3, every: [4, 7], net: [0, 0.4], dry: 0.45, away: 0.72, noise: 0.35 };
  const between = (a, b, r) => a + (b - a) * r();
  /* A rally's mood: weights, how often he comes to the net, how many shots until he changes his mind. */
  function mood(rnd = Math.random) {
    const w = {}; for (const n of NAMES) w[n] = K[n].w * between(M.lo, M.hi, rnd);
    const hits = NAMES.filter(n => !K[n].slice && !K[n].lob); w[hits[Math.floor(rnd() * hits.length) % hits.length]] *= M.love;          // the shot he loves in this rally (never a slice)
    if (rnd() < M.dry) w.slice = w.drop = 0;                                                            // almost half of the moods have no slice in them at all
    return { w, net: between(M.net[0], M.net[1], rnd), left: Math.round(between(M.every[0], M.every[1], rnd)), last: null };
  }
  /* c = { you: your distance from the net (m), wide: how far from the middle he hits from (m), ret: a serve return, noLob } */
  function weights(m, c) {
    const o = {}, sliced = m.last && K[m.last].slice;
    for (const n of NAMES) { let w = m.w[n]; const k = K[n];
      if (k.slice && sliced) w = 0;
      if (n === m.last) w *= M.again;
      if (n === "drop") w *= c.ret ? 0 : c.you > 12.6 ? 2 : c.you > 10.5 ? 1 : 0;                       // only when you are far back
      if (n === "angle") w *= c.ret ? 0.3 : c.wide > 1.2 ? 1.2 : 0.4;                                   // from out wide the angle opens
      if (n === "lob") w *= c.noLob || c.ret ? 0 : c.you < 7.5 ? 9 : 0.4;                               // you at the net: over your head
      if (n === "topspin" && c.you < 7.5) w *= 0.3;                                                     // a high ball is a gift to you at the net
      if (n === "slice" && c.ret) w *= 0.5;
      o[n] = w; }
    return o;
  }
  function pick(m, c, rnd = Math.random) {
    if (m.left-- <= 0) { const n = mood(rnd); m.w = n.w; m.net = n.net; m.left = n.left; }
    const w = weights(m, c); let s = 0; for (const n of NAMES) s += w[n]; let r = rnd() * s, got = "cross";
    for (const n of NAMES) { if (w[n] <= 0) continue; got = n; if ((r -= w[n]) < 0) break; }
    m.last = got; return { kind: got, slice: !!K[got].slice, lob: !!K[got].lob, comeIn: rnd() < m.net };
  }
  /* Where it goes. from = where he hits, you = where you stand, sign = your half (±1), wideX = the most he can reach out (Control skill). */
  function target(kind, o, rnd = Math.random) {
    const k = K[kind], own = Math.sign(o.from.x) || (rnd() < 0.5 ? 1 : -1), away = -Math.sign(o.you.x || rnd() - 0.5), n = () => (rnd() + rnd() - 1) * M.noise;
    const side = k.dir === "line" ? own : k.dir === "cross" ? -own : rnd() < M.away ? away : -away;
    const x = k.dir === "at" ? o.you.x * 0.7 + (rnd() < 0.5 ? -1 : 1) * between(k.x[0], k.x[1], rnd) : side * Math.min(o.wideX || 9, between(k.x[0], k.x[1], rnd)) + n();
    return { x: Math.max(-4.0, Math.min(4.0, x)), y: o.sign * between(k.y[0], k.y[1], rnd) };
  }
  const api = { K, M, NAMES, mood, weights, pick, target };
  root.ShotMix = api; if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

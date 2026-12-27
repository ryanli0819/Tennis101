/* TOWEL BREAKS (Ryan, Dec 26: "towel rubs", a common part of the game). Between some points a ball kid runs up with a towel, the player turns to him,
   wipes his face, then the forearm of his racket arm, hands it back and turns to the net again. Looks only: it dries the skin (Sweat.towel in
   src/body/skin-fx.js) and changes nothing about speed, stamina or the ball. A move of yours ends it at once.
     Towel.want(o)       who asks for the towel after this point
     Towel.T             the beats, seconds after the players are back at their places
     Towel.hands(...)    where both hands are at a moment (world points)
     Towel.cloth(...)    draws the cloth
   Times and shares are GAME-DESIGN. Test: jsc tests/towel.jsc.js */
(function (root) {
  "use strict";
  const T = { reach: 0.46, take: 0.80, face: 1.12, arm: 1.90, give: 2.48, back: 2.56, end: 3.22 };
  const TIME = 2.7;                                         // how much longer the pause is when someone takes the towel
  const GAP = 4;                                            // points between two breaks of one player
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k }), mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });

  /* o: { sweat, since (points since his last towel), long (seconds the point lasted), games: a game just ended with a change of ends, serving }, r = a random number 0..1 */
  function want(o, r) {
    if (o.since < GAP && !o.games) return false;
    const s = o.sweat || 0; if (o.games) return s > 0.25;
    return r < clamp((s - 0.28) * 0.42, 0, 0.25) * (o.long > 9 ? 1.7 : 1) * (o.serving ? 1.3 : 0.8);
  }
  /* the body's own directions, from its shoulders */
  function frame(J) { const x = J.shoulderR.x - J.shoulderL.x, y = J.shoulderR.y - J.shoulderL.y, l = Math.hypot(x, y) || 1; return { r: { x: x / l, y: y / l, z: 0 }, f: { x: -y / l, y: x / l, z: 0 } }; }
  const beat = (t, a, b) => ease((t - a) / (b - a));
  /* t = seconds into the break; J = his resting pose; rs, fs = racket and free side. Returns { [side]: point } and how much each job is on. */
  function hands(t, J, H, rs, fs) {
    const F = frame(J), sd = fs === "R" ? 1 : -1, at = (r, f, u) => add(add(add(J.chest, F.r, r * H), F.f, f * H), { x: 0, y: 0, z: 1 }, u * H);
    const w = Math.sin((t - T.face) * 11.5), face = at(0.030 * w + sd * 0.006, 0.108, 0.070 + 0.018 * Math.cos((t - T.face) * 6.3)), reach = at(sd * 0.055, 0.285, -0.115);
    const up = beat(t, T.arm - 0.18, T.arm + 0.12) * (1 - beat(t, T.give - 0.2, T.give + 0.1)), hold = at(-sd * 0.085, 0.215, -0.165), rk = mix(J["hand" + rs], hold, up);
    const el = mix(J["elbow" + rs], at(-sd * 0.135, 0.045, -0.165), up), rub = add(mix(el, rk, 0.52 + 0.24 * Math.sin((t - T.arm) * 10.5)), { x: 0, y: 0, z: 1 }, 0.030 * H);
    let p = J["hand" + fs]; p = mix(p, reach, beat(t, T.reach, T.take)); p = mix(p, face, beat(t, T.take + 0.06, T.face)); p = mix(p, rub, beat(t, T.arm - 0.14, T.arm + 0.12)); p = mix(p, reach, beat(t, T.give - 0.26, T.give)); p = mix(p, J["hand" + fs], beat(t, T.give + 0.04, T.give + 0.42));
    const onFace = beat(t, T.take + 0.10, T.face - 0.05) * (1 - beat(t, T.arm - 0.14, T.arm + 0.06)), onArm = beat(t, T.arm - 0.06, T.arm + 0.12) * (1 - beat(t, T.give - 0.26, T.give - 0.08));
    return { at: { [fs]: p, [rs]: rk }, skull: at(0, 0.088, 0.088), face: onFace, arm: onArm, has: t >= T.take && t < T.give, fore: mix(el, rk, 0.5), dir: F };
  }
  /* the cloth: a small sheet hanging from a hand. o: { at, r (its width direction), f (front), wide, top, len, up, both (hangs down behind as well), lag: { x, y, z } } */
  const KIT = { hard: ["#dbe2ec", "#2d4f86"], grass: ["#e4e5d8", "#3f6b4a"], clay: ["#e8dbc3", "#b5532e"] };
  function cloth(E, o) {
    const { b, proj, shade } = E, [base, band] = KIT[E.surface] || KIT.hard, N = 5, M = 4, lag = o.lag || { x: 0, y: 0, z: 0 };
    const wrap = (o.wrap || 0) * 0.34, P = (u, v, sd) => { const w = o.top + (o.wide - o.top) * Math.pow(v, 0.7), fold = Math.sin(u * 13 + (sd < 0 ? 2 : 0)) * 0.012 * (0.4 + v) - wrap * u * u; return proj(o.at.x + o.r.x * u * w + o.f.x * (sd * 0.022 * (0.4 + v) + fold) - lag.x * v * v, o.at.y + o.r.y * u * w + o.f.y * (sd * 0.022 * (0.4 + v) + fold) - lag.y * v * v, Math.max(0.03, o.at.z + o.up * (1 - v) + (o.r.z || 0) * u * w - o.len * v * (sd < 0 ? 0.62 : 1) - 0.012 * Math.abs(Math.sin(u * 9)) * v)); };
    for (const sd of o.both ? [-1, 1] : [1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const u0 = i / N - 0.5, u1 = (i + 1) / N - 0.5, v0 = j / M, v1 = (j + 1) / M, a = P(u0, v0, sd), c = P(u1, v0, sd), d = P(u1, v1, sd), e = P(u0, v1, sd), k = -0.05 - 0.15 * (0.5 + 0.5 * Math.sin((u0 + 0.1) * 13 + v0)) - (sd < 0 ? 0.16 : 0);
      b.fillStyle = shade(j === M - 1 ? band : base, k); b.beginPath(); b.moveTo(a.x, a.y); b.lineTo(c.x, c.y); b.lineTo(d.x, d.y); b.lineTo(e.x, e.y); b.closePath(); b.fill(); b.strokeStyle = b.fillStyle; b.lineWidth = 0.34; b.stroke(); }
  }
  /* the cloth in his hand, from what the hands are doing; memory for its swing in o.m */
  function held(E, h, fs, m, t) {
    const p = h.at[fs], dt = clamp(t - (m.t ?? t), 0, 0.1), F = h.dir; if (m.p && dt > 0) for (const k of ["x", "y", "z"]) m.v[k] += ((p[k] - m.p[k]) / dt * 0.045 - m.v[k]) * Math.min(1, dt * 14); else if (!m.p) m.v = { x: 0, y: 0, z: 0 };
    m.p = { ...p }; m.t = t; const a = h.face, c = h.arm, fore = h.at ? h.fore : p, l = Math.hypot(1, 0);
    const along = c > 0.01 ? (d => { const n = Math.hypot(d.x, d.y, d.z) || l; return { x: d.x / n, y: d.y / n, z: d.z / n }; })({ x: h.at[fs === "R" ? "L" : "R"].x - fore.x, y: h.at[fs === "R" ? "L" : "R"].y - fore.y, z: h.at[fs === "R" ? "L" : "R"].z - fore.z }) : F.r, r = mix(F.r, along, c);
    const spot = mix(add(p, F.f, 0.035), add(mix(p, h.skull, 0.55), F.f, 0.02), a);                      // on the face the cloth lies between the hand and the skin
    cloth(E, { at: spot, r, f: F.f, top: 0.09 + 0.15 * a + 0.05 * c, wide: 0.24 + 0.05 * a - 0.06 * c, up: 0.02 + 0.115 * a + 0.02 * c, len: 0.50 - 0.27 * a - 0.24 * c, wrap: a, both: c > 0.5, lag: { x: m.v.x * (1 - 0.7 * a), y: m.v.y * (1 - 0.7 * a), z: 0 } });
  }
  root.Towel = { T, TIME, GAP, KIT, want, hands, frame, cloth, held };
  if (typeof module === "object" && module.exports) module.exports = root.Towel;
})(typeof window !== "undefined" ? window : globalThis);

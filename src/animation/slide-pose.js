/* SLIDE POSE (Ryan, Dec 27: "when a player slides, they should almost split and go sideways for a dig"): how a slide looks. Looks only: how far and
   how long he slides is slide() in index.html.
   SEEN on film (Djokovic, Australian Open 2013, youtube cWxHJMhiEVo, slow motion): the lead heel goes in far out along the slide (34.4), the back
   leg stays long and nearly straight and drags on the inside of the toe (34.8-36.0), he sinks until the hips are near the lead knee with the chest
   tipped over it (35.6-36.0), and the racket arm reaches out low past the lead foot, the free hand low behind or near the floor. To the other
   side the same with the racket across him (39.8-41.0). Amounts ESTIMATED from those frames, in body heights H. */
(() => {
  "use strict";
  /* Inside a human's limits (Ryan, Dec 27: the first version had the thighs 170 deg apart and the hips on the floor): the front knee stays bent, the
     thighs open about 100 deg, the hips stop above the front knee, the trunk stays over them. A slide to the net or away from it is a deep lunge:
     the back hip can only go 17 deg behind him, so that leg is shorter and its knee bends. */
  const S = { sink: 0.45, lead: 0.30, trail: 0.33, drop: 0.15, bend: 0.03, lean: 0.05, turn: 0.58, hip: 0.66, deep: { lead: 0.34, trail: 0.25, drop: 0.13, bend: 0.055, hip: 0.75 } };   // sink: the share of the slide in which he gets down
  const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /* how deep he is in it now, 0..1; 0 = no slide. dur / rec: SLIDE.dur, SLIDE.recover */
  function depth(p, dur, rec) {
    if (!p.slideDir) return 0;
    if (p.slide > 0) return 0.25 + 0.75 * ss((1 - p.slide / dur) / S.sink);
    return p.slideRec > 0 ? ss(p.slideRec / rec) : 0;
  }
  /* which screen side leads: the foot on the side he slides to; straight forward or back, the foot under the racket */
  const leadSide = (d, RH) => Math.abs(d.x) > 0.3 ? (d.x > 0 ? 1 : 0) : (RH > 0 ? 1 : 0);
  /* the run cycle's frame. wd: his sprite width in H (0.30 x build); R +1 near / -1 far; RH screen side of the racket arm */
  function frame(p, k, wd, R, RH) {
    const d = p.slideDir, a = leadSide(d, RH), feet = [null, null], knees = [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }], e = Math.abs(d.y);
    const mix = n => S[n] + (S.deep[n] - S[n]) * e;
    for (const j of [0, 1]) { const lead = j === a, f = lead ? mix("lead") : -mix("trail"), w = (j ? 1 : -1) * (0.085 * (1 - k) + (0.03 + 0.07 * e) * k);
      feet[j] = { dx: (d.x * f * k + w) / wd, dy: d.y * f * k - (lead ? 0 : 0.13 * R * k * (1 - e)), lift: lead ? 0 : 0.05 * k, sole: lead ? 0 : k }; }
    knees[a] = { dx: 2.2 * d.x * k, dy: 1.1 * d.y * k };
    return { kind: "slide", dir: d.x > 0 ? "right" : "left", frame: 0, bob: 0, lean: d.x * S.lean * k, crouch: mix("drop") * k, bend: mix("bend") * k, feet, knees, arms: [0.6, -0.6],
             turn: d.x * S.turn * Math.min(1, k * 1.4), hip: ((Math.abs(d.x) > 0.3 ? Math.sign(d.x) * Math.abs(d.x) : 0) * S.hip + (a ? 1 : -1) * e * S.deep.hip * (d.y * R > 0 ? -0.55 : 1.6)) * Math.min(1, k * 1.4), headTurn: d.x * 0.3 };
  }
  /* where the racket hand and the free hand go while no stroke has them: { g, u, free } in court metres */
  function arms(p, H, R, RH) {
    const d = p.slideDir, own = d.x * RH > -0.3, out = own ? 0.60 : 0.46, v = (x, y, z) => ({ x, y, z });
    const g = v(p.x + d.x * out * H, p.y + d.y * out * H + R * (own ? 0.06 : 0.14) * H, (own ? 0.34 : 0.36) * H);
    return { g, u: v(d.x * 0.93, d.y * 0.93 + R * 0.12, -0.10), n: v(0, R, 0.25), free: v(p.x - d.x * 0.36 * H - (own ? RH : 0) * 0.05 * H, p.y - d.y * 0.3 * H - R * 0.04 * H, (own ? 0.52 : 0.62) * H) };
  }
  /* in a slide a stroke has the arms only round its contact (tau 0): 1 = the slide keeps them, 0 = the stroke does */
  const free = tau => (tau == null ? 1 : ss((tau < 0 ? -tau - 0.16 : tau - 0.2) / 0.2));
  window.SlidePose = { S, free, depth, leadSide, frame, arms };
})();

/* stroke-forms.js — each pro's own forehand and backhand (Ryan, Dec 19: "adjust the models for all players, take data from films").
   One shared motion (stroke-chain.js FH, BH2, BH1) with each pro's habits laid over the backswing and the finish. The contact key is never
   touched, so the ball, the timing and the reach stay the same for everyone: looks only.
   SEEN: which way each habit goes, from slow-motion film (links and seconds in datasets/players/<id>/style.json, "strokeForm").
   ESTIMATED: how much (metres, degrees). A habit that was not seen is left out, never guessed.
     up    racket hand higher (+) or lower (−) in the turn, m          tip   racket tip leaning toward the net (+) or back (−)
     lay   0..1, racket laid flat instead of standing up               long  hitting arm stretched further back, m
     low   sits lower into the legs, share of body height (− = taller) lean  trunk further forward, degrees (− = more upright)
     wide  stance width, × the shared one                              arm   free arm stretched further across, m (− = folded)
     fin   finish higher (+) or lower (−), m                           wrap  finish further round the neck, m
     hop   front foot leaves the ground through contact, m             kick  back foot dragged up behind after contact, m
     loop  racket raised high early in the turn, then dropped under the ball before the swing, m (a big circle of the whole arm)
     late  racket still standing up this high just before the drop (hand height, m, for a 1.85 m player): a late, fast drop
     wind  0..1, racket ends hanging down behind his back, hand beside the far ear
     fold  0..1, trunk bends down over the front leg after contact */
(function (root) {
  "use strict";
  const FORM = {
    zverev:            { fh: { up: 0.132, tip: 0.4, arm: 0.15, low: -0.009, wrap: 0.08, hop: 0.08 }, bh: { up: 0.156, low: 0.011, fin: 0.152 } },
    sinner:            { fh: { up: 0.048, wide: 1.096, fin: 0.114, hop: 0.08 }, bh: { up: 0.06, low: 0.014, fin: 0.095 } },
    alcaraz:           { fh: { up: 0.12, arm: 0.09, low: 0.014, wrap: 0.064, kick: 0.119 }, bh: { up: 0.12, fin: 0.152, kick: 0.102 } },
    shelton:           { fh: { up: -0.096, low: 0.018, wide: 1.16, long: 0.068, fin: 0.076 }, bh: { up: -0.096, fin: 0.152 } },
    /* medvedev (Ryan, Dec 21: his recording of the 2022 Cincinnati match against Shapovalov, "r" = seconds in it; Medvedev is the one in BLACK):
       forehand r168.75-169.85 (contact 169.32) and about 20 more: racket up over his head, hand beside the ear, still up 0.25 s before contact, then
       straight down and through; over the left shoulder, racket down his back 0.28 s after; he folds low over the front leg, right foot thrown out behind.
       backhand r171.05-172.2 (contact 171.62) and about 20 more: hands close to the chest, racket upright in front of his face until 0.2 s before;
       up high over the right shoulder, both hands by the ear 0.25-0.45 s after (his rally finish; the long flat one of youtube iuOvL1HdYOc was practice) */
    medvedev:          { fh: { up: 0.168, loop: 0.12, late: 1.5, lean: -3.2, arm: 0.12, wrap: 0.08, fin: 0.152, kick: 0.136, fold: 1, wind: 1 }, bh: { up: 0.1, late: 1.24, low: 0.014, wide: 1.192, lean: -3.2, wrap: 0.05, fin: 0.14, kick: 0.119, wind: 1 } },
    cobolli:           { fh: { up: 0.05, tip: 0.42, lean: 11.2, low: 0.014, wide: 1.224, kick: 0.068 } },
    fils:              { fh: { up: 0.096, lean: -4.8, low: -0.022, arm: 0.15, long: 0.068, fin: 0.133 }, bh: { low: -0.018, lean: -3.2 } },
    tiafoe:            { fh: { up: -0.168, lay: 0.825, long: 0.085, low: 0.009, wide: 1.16, arm: 0.06, fin: 0.114 }, bh: { up: -0.096, lay: 0.375, fin: 0.19 } },
    "de-minaur":       { fh: { up: 0.024, tip: 0.56, lean: -6.4, low: -0.022, wide: 0.872 }, bh: { up: -0.072, low: 0.022 } },
    jodar:             { fh: { up: 0.048, tip: 0.48, arm: 0.09, lean: 4.8 } },
    djokovic:          { fh: { up: 0.024, arm: 0.12, wide: 1.096, lean: -3.2 }, bh: { up: 0.024, lean: -4.8, low: -0.009, fin: 0.133 } },
    fritz:             { fh: { up: 0.144, low: -0.009, wide: 1.16 }, bh: { low: -0.018, lean: -3.2, fin: 0.19 } },
    "auger-aliassime": { fh: { up: 0.12, low: 0.022, wide: 1.224, lean: 6.4, arm: 0.15, fin: 0.19 }, bh: { up: 0.144, low: 0.014, lean: 4.8, kick: 0.068 } },
    paul:              { fh: { up: 0.024, tip: 0.64, low: 0.029, wide: 1.192, lean: 6.4, arm: -0.09 }, bh: { up: -0.12, lay: 0.45 } },
    lehecka:           { fh: { up: 0.036, lean: 6.4, low: 0.018, arm: 0.09 }, bh: { low: 0.018, up: 0.024 } },
    mensik:            { fh: { low: -0.018, lean: -4.8, long: 0.085, fin: 0.19 }, bh: { up: 0.144, low: 0.009, kick: 0.136 } },
    "davidovich-fokina": { fh: { up: 0.108, low: 0.029, wide: 1.256, lean: 4.8, fin: -0.133 }, bh: { up: 0.108, low: 0.022 } },
    nakashima:         { fh: { up: 0.048, tip: 0.48, arm: -0.12, lean: -3.2, low: -0.009, fin: 0.095 } },
    tien:              { fh: { up: -0.036, arm: -0.09, low: 0.014, fin: 0.133, hop: 0.096 }, bh: { up: -0.084, low: 0.011 } },
    federer:           { fh: { up: 0.024, lean: -8, low: -0.022, wide: 0.904, arm: 0.18, long: 0.068, fin: -0.19, wrap: 0.048 }, bh: { up: 0.06, lean: -4.8, low: -0.009, fin: 0.133 } },
    nadal:             { fh: { up: 0.096, low: 0.018, hop: 0.08 }, bh: { up: -0.096, low: 0.025, fin: 0.152, kick: 0.119 } },
    kyrgios:           { fh: { up: -0.144, tip: 0.64, lay: 0.675, long: 0.068, lean: 4.8, fin: 0.057 }, bh: { up: -0.036, lean: -4.8, low: -0.014, fin: 0.133, kick: 0.119 } },
  };
  const lerp = (a, b, w) => a + (b - a) * w;
  /* how much of the backswing habit each moment takes, and how much of the finish: 0 at contact */
  const IN = t => t <= -0.6 ? (t <= -1.05 ? 0 : 0.6) : t <= -0.4 ? 1 : t < -0.12 ? 0.55 : t < -0.06 ? 0.15 : 0;
  const OUT = t => t < 0.12 ? (t > 0.08 ? 0.4 : 0) : t < 0.25 ? 1 : t < 0.6 ? 0.7 : 0;
  /* the same keys with his habits; s = +1 forehand side, −1 backhand side */
  function apply(keys, f, s) {
    if (!f) return keys;
    const out = keys.map(([t, k]) => {
      const a = IN(t), b = OUT(t), o = Object.assign({}, k, { hand: Object.assign({}, k.hand), u: Object.assign({}, k.u), free: Object.assign({}, k.free), fL: Object.assign({}, k.fL), fR: Object.assign({}, k.fR) });
      const z = 1 - (k.zf || 0), base = a > 0 ? a : b;
      o.hand.z += (f.up || 0) * a * z + (f.fin || 0) * b * z; o.hand.y -= (f.long || 0) * (t > -0.5 ? a : 0); o.hand.x -= s * (f.wrap || 0) * b;
      if (f.up > 0) { const c = t < -0.6 ? 1 : 0.45; o.hand.y += f.up * 0.9 * a * c; o.hand.x += s * f.up * 0.7 * a; }   // a high takeback goes up in front of the face, clear of the shoulder (film)
      if (f.loop) o.hand.z += f.loop * (t <= -0.4 ? a : t < -0.06 ? -0.6 * a : 0);
      if (f.late && t > -0.25 && t < -0.15) { const w = 0.85, m = (q, x, y, z) => { q.x = lerp(q.x, x, w); q.y = lerp(q.y, y, w); q.z = lerp(q.z, z, w); }; o.zf = 0; o.hand.z = f.late; o.hand.y *= 0.8; m(o.u, s * 0.2, -0.15, 0.95); o.n = Object.assign({}, k.n); m(o.n, s * 0.2, 0.9, 0.1); }
      if (f.tip) o.u.y += f.tip * a * 1.2;
      if (f.lay) { o.u.z = lerp(o.u.z, 0.25, f.lay * a); o.u.y = lerp(o.u.y, f.tip ? 0.6 : -0.6, f.lay * a * 0.6); }
      { const l = Math.hypot(o.u.x, o.u.y, o.u.z) || 1; o.u.x /= l; o.u.y /= l; o.u.z /= l; }
      o.drop += (f.low || 0) * base; o.lean += (f.lean || 0) * Math.max(a, b * 0.6);
      if (f.wind && t > 0.25 && t < 0.6) { const w = f.wind; o.hand.x = lerp(o.hand.x, -s * 0.27, w); o.hand.y = lerp(o.hand.y, 0.16, w); o.hand.z = lerp(o.hand.z, 1.64, w); o.u.x = lerp(o.u.x, -s * 0.12, w); o.u.y = lerp(o.u.y, -0.88, w); o.u.z = lerp(o.u.z, -0.42, w); if (k.two) o.two = 1; else o.thr = 0; }
      if (f.fold && t > 0.1 && t < 0.6) { const h = t < 0.25 ? 0.5 : 1; o.lean += 14 * f.fold * h; o.drop += 0.03 * f.fold * h; }
      if (f.wide && Math.abs(t) < 0.75) { const w = 1 + (f.wide - 1) * (t < -0.6 || t > 0.25 ? 0.5 : 1); o.fL.x *= w; o.fR.x *= w; }
      if (f.arm && s > 0 && !k.two) { o.free.y += f.arm * 0.6 * a; o.free.x += f.arm * 0.4 * a; }
      if (f.hop && t >= -0.001 && t < 0.2) { const h = t < 0.02 ? 0.5 : t < 0.12 ? 1 : 0.3; o.fL.lift = (k.fL.lift || 0) + f.hop * h; o.fL.heel = Math.max(o.fL.heel, 0.8 * h); }
      if (f.kick && t > 0.04 && t < 0.6) { const h = t < 0.08 ? 0.4 : t < 0.25 ? 1 : 0.4, g = s > 0 ? "fR" : "fL"; o[g].lift = (o[g].lift || 0) + f.kick * h; o[g].y -= f.kick * h; o[g].heel = 1; }
      return [t, o];
    });
    /* the racket comes back round to the front before the free hand takes its throat again */
    if (f.wind && s > 0) { const e = out[out.length - 1][1], n = out.length - 1; out.splice(n, 0, [0.58, Object.assign({}, e, { thr: 0, hand: { x: 0.12, y: 0.42, z: 1.22 }, u: { x: -0.1, y: 0.3, z: 0.95 }, free: { x: -0.20, y: 0.34, z: 1.16 } })]); }
    return out;
  }
  root.StrokeForms = { FORM, apply, of: (id, kind) => { const F = FORM[id]; return !F ? null : kind === "fh" ? F.fh || null : kind === "fhLasso" && F.fh ? Object.assign({}, F.fh, { late: 0, wind: 0, fold: 0 }) : /^bh[12]$/.test(kind) ? F.bh || null : null; } };
})(typeof window !== "undefined" ? window : globalThis);

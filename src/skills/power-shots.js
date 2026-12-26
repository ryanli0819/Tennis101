// =====================================================================
// POWER DRIVES AND FULL-STRETCH GETS. Owner: Skills Coach (agents/skills-coach/). Plan: docs/plans/POWER-LOB-STRETCH-PLAN.md §2.
//
// window.PowerShots
//   rate(id)                -> 0.15..0.6, the pro's power-drive tendency (rule below)
//   styleFor(i, p, sh, ctx) -> "power" | "stretch" | null. Called ONCE per incoming ball when the stroke kind locks
//                              (0.25 s before contact by contactETA, lockStyle in index.html). The caller stores the answer
//                              on the body: p.strokeStyle (+ p.stretchReach for "stretch"); cleared 1.0 s after contact.
//   plan(i, p, sh)          -> { speedAdd, flat, target: "line" | "cross", outMul } for a power drive
//
// Every number here is GAME-DESIGN (Ryan, Dec 10: "a fair chance to rip a monster flat forehand or backhand, Kyrgios-style;
// every pro has his own small factor"; "on impossible balls and great serves the receiver fully extends to barely get a
// piece of it"). Nothing is MEASURED from film; the sim numbers in agents/skills-coach/LOG.md are measured in the game.
//
// RATE RULE (GAME-DESIGN, from SOURCED style words in datasets/players/<id>/appearance.json personality.style and the
// Strength / Control points in window.PLAYER_SKILLS):
//   0.28
//   + 0.10 power words      (huge / heavy / big / explosive forehand, "power", "explosive")
//   + 0.08 first strike     ("first-strike", "aggressive", "relentless pace", "early")
//   + 0.07 shot-maker       ("trick shots", "risky", "shot-maker", "flashy")
//   + 0.03 big serve        ("big serve", "huge ... serve")
//   + 0.02 "flat"
//   − 0.12 counterpuncher   ("counterpunch", "defender")
//   − 0.05 patient / low    ("crafty", "changes of pace", "far behind", "wears opponents down", "low")
//   + 0.02 × (Strength − 13) + 0.01 × (Control − 13)   (each phrase group counts once)
//   then Ryan's named list (plan §2 + the Skills Coach brief, Dec 10): Kyrgios is THE model of the shot ("Kyrgios-style"),
//   so 0.60; Fils, Shelton, Alcaraz, Sinner, Mensik at least 0.55; De Minaur, Tien, Nakashima, Medvedev at most 0.20.
//   Clamped to 0.15..0.60.
//
//   pro                rule   final  (Str/Ctl)   pro                rule   final  (Str/Ctl)
//   kyrgios            0.32   0.60   13/15       paul               0.44   0.44   16/13
//   mensik             0.59   0.59   17/15       jodar              0.42   0.42   15/13
//   davidovich-fokina  0.56   0.56   17/16       lehecka            0.38   0.38   14/13
//   sinner             0.53   0.55   17/17       nadal              0.32   0.32   15/13
//   alcaraz            0.53   0.55   16/15       auger-aliassime    0.31   0.31   13/13
//   fils               0.49   0.55   17/13       federer            0.31   0.31   13/16
//   shelton            0.46   0.55   17/13       zverev             0.28   0.28   13/15
//   cobolli            0.54   0.54   17/13       nakashima          0.34   0.20   14/15
//   tiafoe             0.52   0.52   16/14       djokovic           0.19   0.19   13/16
//   fritz              0.45   0.45   15/13       medvedev           0.14   0.15   13/14
//                                               de-minaur          0.14   0.15   13/14
//                                               tien               0.12   0.15   12/16
//
// WHEN POWER FIRES (GAME-DESIGN): only when he is SET and ON TIME at the lock: feet slow (speed < SET_SPEED × top), the
// ball inside a comfortable reach (need ≤ 0.8 × reach, the same 0.8 hitBall uses for "stretched"), contact 0.7–1.6 m, the
// incoming ball is a rally ball (not a serve) and he is not volleying or holding a slice. Then
//   chance = K × rate × q × (1 + 0.25 × stepping in) × (0.45 if his last stroke was a power drive) × (1 − 0.5 × fatigue)
//   stepping in = his speed toward the opponent's side, 0..1 at 1.5 m/s (a step into the ball, MOMENTUM in index.html).
//
// THE POWER DRIVE (plan): full FLAT (index.html FLAT: low arc, low skidding bounce), speedAdd 5..11 m/s (8..14 until Dec 19: the ball now keeps its speed after the bounce) over a normal
// drive (by rate and Strength), deep, down the line or cross-court, out chance × OUT_MUL (≥ 88 % in when fresh and set).
//
// STRETCH (GAME-DESIGN): the ball can only just be reached: need > 0.9 × reach and ≤ reach + lunge, or he is late
// (need > comfort reach) and still within reach + lunge. lunge = 0.30 m + 0.4 × (height − 1.85 m), the last long stride and
// the arm and racket at full length. A would-be ACE that is within reach + lunge becomes a stretch return ACE_SAVE of the
// time. The return is slow and high: a defensive lob (LOB_NET / LOB_DEEP of the time when the opponent is at the net or the
// ball came deep) or a floater; out chance × STRETCH.outMul.
// =====================================================================
(function (root) {
  const STYLE = {   // personality.style, copied from datasets/players/<id>/appearance.json (SOURCED there)
    "alcaraz": "all-court shot-maker: huge forehand, drop shots, rushes the net, plays for the crowd",
    "auger-aliassime": "big serve and forehand, all-court",
    "cobolli": "aggressive baseliner, heavy forehand, fast around the court",
    "davidovich-fokina": "creative, explosive shotmaker: drop shots, angles, big forehand",
    "de-minaur": "counterpuncher with elite speed and flat, low strokes",
    "djokovic": "elastic defender and returner: slides into splits on hard courts, best return in the game, deep two-handed backhand",
    "federer": "elegant attacker built around a one-handed backhand",
    "fils": "power baseliner with an explosive forehand and big serve",
    "fritz": "big serve and flat first-strike forehand; takes the ball early from the baseline",
    "jodar": "aggressive baseliner: flat-plus-topspin forehand, serve-forehand one-two, flat first and high kick second serve",
    "kyrgios": "huge, hard-to-read first serve (quick motion, low toss) and trick shots",
    "lehecka": "aggressive first-strike baseliner built on the serve: goes after the points instead of waiting",
    "medvedev": "flat, low counterpunching from far back; unorthodox technique",
    "mensik": "first-strike: big serve plus heavy forehand and a solid two-handed backhand",
    "nadal": "'King of Clay': 14 Roland-Garros titles; left-handed",
    "nakashima": "clean, flat baseline hitting from both wings, especially the backhand; solid serve",
    "paul": "athletic all-court player: great movement, heavy forehand, comfortable at the net",
    "shelton": "lefty serve-plus-forehand power, comes forward to finish",
    "sinner": "flat, early, aggressive baseline hitting from both wings; big serve; relentless pace",
    "tiafoe": "flashy all-court shot-maker, loves drop shots and big forehands",
    "tien": "crafty left-handed counterpuncher: changes of pace, angles and lobs, great anticipation; wears opponents down",
    "zverev": "big first serve and solid two-handed backhand from the baseline; plays far behind the baseline in long rallies",
  };
  const WORDS = [
    [/huge forehand|heavy forehand|explosive forehand|big forehand|\bpower\b|explosive/i, 0.10],
    [/first-strike|aggressive|relentless pace|\bearly\b/i, 0.08],
    [/trick shots|risky|shot-?maker|flashy/i, 0.07],
    [/huge.{0,12}serve|big serve|big first serve/i, 0.03],
    [/\bflat\b/i, 0.02],
    [/counterpunch|defender/i, -0.12],
    [/crafty|changes of pace|far behind|wears opponents down|\blow\b/i, -0.05],
  ];
  const NAMED = { kyrgios: [0.60, 0.60], fils: [0.55, 1], shelton: [0.55, 1], alcaraz: [0.55, 1], sinner: [0.55, 1], mensik: [0.55, 1],
                  "de-minaur": [0, 0.20], tien: [0, 0.20], nakashima: [0, 0.20], medvedev: [0, 0.20] };   // [floor, cap], Ryan's list

  const P = {
    K: 0.5,            // overall scale of the firing chance (tuned by the 200-rally sim, LOG.md)
    SET_SPEED: 0.25,   // "feet slow": speed < 25 % of his top speed at the lock
    COMFORT: 0.8,      // comfortable reach = 0.8 × reach (hitBall halves q beyond it)
    zLo: 0.7, zHi: 1.6,
    STEP_IN: 0.25, STEP_FULL: 1.5,
    AGAIN: 0.45,       // a second power drive in a row: × 0.45
    TIRED: 0.5,        // × (1 − 0.5 × fatigue)
    SPEED_ADD: [5, 11],
    OUT_MUL: 1.25,
  };
  const STRETCH = {
    EDGE: 0.9,         // need beyond 0.9 × reach = only just reachable
    lungeBase: 0.30, lungeH: 0.4,
    ACE_SAVE: 0.35,    // share of reachable would-be aces that become stretch returns
    LOB_NET: 0.75, LOB_DEEP: 0.6, LOB_ELSE: 0.15,
    outMul: 1.5,
    speed: [11, 15], arc: [7, 9.5],   // the floater: slow and high (m/s, arc metres over the straight line)
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const skillsOf = (id, side) => (root.getSkills ? root.getSkills(id, side) : (root.PLAYER_SKILLS || {})[id]) || {};
  const sideOf = i => (i === 1 ? "far" : "near");
  function rule(id, side) {
    const s = STYLE[id] || "", sk = skillsOf(id, side);
    let r = 0.28;
    for (const [re, d] of WORDS) if (re.test(s)) r += d;
    r += 0.02 * ((sk.strength ?? 13) - 13) + 0.01 * ((sk.control ?? 13) - 13);
    return r;
  }
  function rate(id, side) {
    let r = rule(id, side);
    const n = NAMED[id]; if (n) r = clamp(r, n[0], n[1]);
    return +clamp(r, 0.15, 0.6).toFixed(2);
  }
  const lunge = h => STRETCH.lungeBase + STRETCH.lungeH * ((h || 1.85) - 1.85);

  // stats for the sim (cheap counters; never read by the game)
  const stats = { balls: 0, eligible: {}, set: {}, power: {}, stretch: {}, aceSave: 0, aceSeen: 0 };
  const bump = (o, id) => (o[id] = (o[id] || 0) + 1);

  /* ctx (from lockStyle in index.html): { id, reach, need, onTime, set, isServe, posture, q, z, speedFrac, forward,
     fatigue, heightM, volley, slice, ace }. reach is the effective reach for this ball (× 1.15 on a serve). */
  function styleFor(i, p, sh, ctx) {
    const id = ctx.id; p.styleId = id; p.stretchReach = 0;
    stats.balls++;
    const maxReach = ctx.reach + lunge(ctx.heightM);
    let out = null;
    if (ctx.ace) {                                            // a would-be ace: reachable at full stretch?
      stats.aceSeen++;
      if (ctx.need <= maxReach && Math.random() < STRETCH.ACE_SAVE) { out = "stretch"; stats.aceSave++; }
    } else if (!ctx.volley && ctx.need <= maxReach && (ctx.need > STRETCH.EDGE * ctx.reach || !ctx.onTime && ctx.need > P.COMFORT * ctx.reach)) {
      out = "stretch";
    } else if (!ctx.isServe && !ctx.volley) {
      bump(stats.eligible, id);
      const ok = ctx.set && ctx.onTime && !ctx.slice && ctx.need <= P.COMFORT * ctx.reach && ctx.z >= P.zLo && ctx.z <= P.zHi;
      if (ok) {
        bump(stats.set, id);
        const step = clamp((ctx.forward || 0) / P.STEP_FULL, 0, 1);
        const chance = P.K * rate(id, sideOf(i)) * clamp(ctx.q ?? 1, 0, 1) * (1 + P.STEP_IN * step) * (p.powerStreak ? P.AGAIN : 1) * (1 - P.TIRED * clamp(ctx.fatigue || 0, 0, 1));
        if (Math.random() < chance) out = "power";
      }
    }
    if (out === "stretch") { p.stretchReach = clamp(ctx.need - ctx.reach + 0.05, 0, lunge(ctx.heightM)); bump(stats.stretch, id); }
    if (out === "power") bump(stats.power, id);
    p.powerStreak = out === "power" ? (p.powerStreak || 0) + 1 : 0;
    return out;
  }

  /* The power drive for the body that locked "power". Strength from getSkills (10 = neutral). */
  function plan(i, p, sh) {
    const id = p.styleId, r = rate(id, sideOf(i)), str = (skillsOf(id, sideOf(i)).strength ?? 10);
    const k = clamp(0.6 * (r - 0.15) / 0.45 + 0.4 * (str - 10) / 10, 0, 1);
    return { speedAdd: P.SPEED_ADD[0] + (P.SPEED_ADD[1] - P.SPEED_ADD[0]) * k, flat: 1, target: Math.random() < 0.5 ? "line" : "cross", outMul: P.OUT_MUL };
  }

  /* Which return a stretch makes: true = a defensive lob. */
  function stretchLob(oppAtNet, deep) {
    return Math.random() < (oppAtNet ? STRETCH.LOB_NET : deep ? STRETCH.LOB_DEEP : STRETCH.LOB_ELSE);
  }

  const api = { rate, styleFor, plan, stretchLob, lunge, STYLE, PARAMS: P, STRETCH, stats,
                resetStats() { Object.assign(stats, { balls: 0, eligible: {}, set: {}, power: {}, stretch: {}, aceSave: 0, aceSeen: 0 }); },
                table() { return Object.keys(STYLE).map(id => ({ id, rule: +rule(id).toFixed(2), rate: rate(id) })).sort((a, b) => b.rate - a.rate); } };
  root.PowerShots = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

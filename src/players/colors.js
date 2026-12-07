// SIGNATURE COLOURS (Ryan, Dec 6: "design niche colors for different players according to different courts, you could use
// the colors of the outfits of the players, for example, Jannik Sinner is known to be a fox, so his color could potentially
// be orange"). GAME-DESIGN. Used for the HUD only: the serve menu, the aim head's ring, the stamina strip and the
// scoreboard stripe (P.sig, set by choosePlayers in index.html). The sprite keeps its own kit colours (P.ui, P.outfits).
//
// Rule, per pro and court:
//   1. PERSONA: a colour Ryan named for the pro wins on every court (Sinner: fox orange).
//   2. Otherwise the most colourful piece of his outfit on THIS court (ROSTER[].outfits, from his clips / appearance.json):
//      score = saturation, for pieces that are neither near-black nor near-white.
//   3. Nothing colourful on this court (grass is all white; some kits are black and white): his most colourful piece on
//      any court, so he keeps his colour at Wimbledon.
//   4. Still nothing: a hue from his name, so every pro has one (marked "fallback" in sigInfo).
//   Then a court tint: clay a little deeper and warmer, grass a little lighter, hard as is. Lightness is lifted to at least
//   0.55 so it reads on the dark HUD.
//   Opponents: if the two colours are within 40° of hue, the far player's turns 150° round the colour wheel (a mirror
//   match too), so the two strips never look alike; a pro with a
//   PERSONA colour keeps it and the other one turns.
(function (root) {
  const PERSONA = {
    sinner: { color: "#ff7a1a", why: "Ryan (Dec 6): 'known to be a fox' - fox orange (also his ginger hair)" }
  };
  const PIECES = ["shirt", "shirtLow", "cap", "sleeve", "armSleeves", "shorts", "shoes", "socks", "wrist"];

  const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const rgb2hex = c => "#" + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
  function rgb2hsl([r, g, b]) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function hsl2rgb([h, s, l]) {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [r + m, g + m, b + m];
  }
  const isHex = v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  function best(outfit) {                                  // the most colourful piece, or null
    let top = null, score = 0.3;                           // below 0.3 saturation it's a grey / white / black kit
    for (const k of PIECES) {
      const v = outfit && outfit[k]; if (!isHex(v)) continue;
      const [, s, l] = rgb2hsl(hex2rgb(v));
      if (l < 0.12 || l > 0.92) continue;
      if (s > score) { score = s; top = v; }
    }
    return top;
  }
  function nameHue(id) { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
  const TINT = { hard: { dl: 0, dh: 0 }, clay: { dl: -0.06, dh: -6 }, grass: { dl: 0.08, dh: 0 } };

  function sigInfo(P, surface) {
    const outs = P.outfits || {};
    let base = null, from = null;
    if (PERSONA[P.id]) { base = PERSONA[P.id].color; from = "persona"; }
    if (!base && (base = best(outs[surface]))) from = "outfit:" + surface;
    if (!base) for (const s of ["hard", "clay", "grass"]) if ((base = best(outs[s]))) { from = "outfit:" + s; break; }
    if (!base && (base = best({ shirt: P.shirt }))) from = "shirt";
    if (!base) { base = rgb2hex(hsl2rgb([nameHue(P.id), 0.7, 0.58])); from = "fallback"; }
    let [h, s, l] = rgb2hsl(hex2rgb(base));
    const t = TINT[surface] || TINT.hard;
    h = (h + t.dh + 360) % 360; l = Math.max(0.55, Math.min(0.78, l + t.dl)); s = Math.max(s, 0.55);
    return { color: rgb2hex(hsl2rgb([h, s, l])), from, hue: h };
  }
  const sigColor = (P, surface) => sigInfo(P, surface).color;
  /* The two players' colours, kept apart. */
  function sigPair(P0, P1, surface) {
    const a = sigInfo(P0, surface), c = sigInfo(P1, surface);
    const dh = Math.abs(((a.hue - c.hue) + 540) % 360 - 180);
    if (dh < 40) {                                         // turn the one without a persona colour (Sinner stays orange); else the far one
      const t = PERSONA[P1.id] && !PERSONA[P0.id] ? a : c;
      const [h, s, l] = rgb2hsl(hex2rgb(t.color));
      t.color = rgb2hex(hsl2rgb([(h + 150) % 360, s, l])); t.from += "+apart";
    }
    return [a.color, c.color];
  }
  const api = { sigColor, sigInfo, sigPair, PERSONA };
  root.SigColors = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

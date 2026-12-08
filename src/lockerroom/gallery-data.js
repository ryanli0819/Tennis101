// =====================================================================
// GALLERY DATA — the accent colour each pro's panel uses in the pick-your-pro gallery (ORDERS 2.2 / 2.4).
// GalleryData.get(id, surface) → { accent: { hex, label, from } | null } for a pro in ROSTER, null for an unknown id (open() throws on null).
//
// Source: the pro's signature colour for that court from src/players/colors.js (SigColors.sigInfo, the HUD colour of the match),
// which is GAME-DESIGN under Ryan's Dec 6 rule ("design niche colors for different players according to different courts, you
// could use the colors of the outfits ... Sinner ... orange"). datasets/players/<id>/gallery.json (ORDERS 2.2) does not exist yet;
// when it does, a SOURCED accent replaces this. A pro whose colour colors.js could only derive from his NAME (sigInfo from
// "fallback") gets accent null: the gallery shows the neutral fill and lists the gap, no invented colour (G2).
// Ryan, Dec 2: text is always white; the accent only fills (bars, name underline).
// =====================================================================
(function (root) {
  "use strict";
  function get(id, surface) {
    const R = root.ROSTER, C = root.SigColors;
    if (!Array.isArray(R)) throw new Error("GALLERY DATA: window.ROSTER is not loaded");
    if (!C || typeof C.sigInfo !== "function") throw new Error("GALLERY DATA: src/players/colors.js (SigColors) is not loaded");
    if (surface !== "hard" && surface !== "clay" && surface !== "grass") throw new Error("GALLERY DATA: surface must be hard, clay or grass, got " + JSON.stringify(surface));
    const P = R.find(r => r.id === id); if (!P) return null;
    const s = C.sigInfo(P, surface);
    if (s.from === "fallback") return { accent: null, gap: "no outfit colour for " + id + " on any court (colors.js would use a name hue)" };
    return { accent: { hex: s.color, label: "GAME-DESIGN", from: "src/players/colors.js sigInfo " + s.from + " (" + surface + ")" } };
  }
  const api = Object.freeze({ get });
  root.GalleryData = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

// RACKETS: every pro plays the racket line of his contract (Ryan, Nov 29 2026: "change the racquets depending on their
// contracts"). Loaded after looks.js; fills RACKET_LOOK (index.html: drawRacket paints frame, accent along the top of
// the hoop, accent2 along the bottom, and the butt cap) for every roster pro.
//
// Contracts (brand + line) from: Tennisnerd, "What racquets do the ATP top 100 use in 2026" (Aug 2026)
//   https://www.tennisnerd.net/gear/racquets/what-racquets-do-the-atp-top-100-use-in-2026-a-full-brand-and-model-breakdown/68641
// and Tennis String Advisor (Oct 2026) for Mensik, Cobolli and Jodar
//   https://tennisstringadvisor.org/en/blog/next-gen-tennis-racquets-fonseca-mensik-cobolli-jodar.html
// Federer (Wilson Pro Staff RF97) and Nadal (Babolat Pure Aero) are their famous career frames; Kyrgios (EZONE 98, Tennis
// Warehouse player page) and Djokovic (Speed Legend paint) were corrected by the Dec 2 research (datasets/players/<id>/appearance.grok.json). Pros often play older frames painted as the current model, so the PAINT is what
// matters on screen. The colours are each line's well-known paint job, drawn as colours only (no logos, no brand marks
// in the game); exact paint per player is a Grokbot question (agents/grokbot/tasks).
(function () {
  const LINES = {   // line → paint (GAME-DESIGN colours of the line's recognisable paint job)
    "head-speed":      { frame: "#1b1b1f", accent: "#f2f2ef", accent2: "#f2f2ef" },   // black and white
    "head-gravity":    { frame: "#2a86c4", accent: "#d63a6a", accent2: "#2a86c4" },   // two-tone: aqua blue / magenta-red
    "head-radical":    { frame: "#24272e", accent: "#ff7a1a", accent2: "#ff7a1a" },   // dark grey with orange
    "head-extreme":    { frame: "#1d1f1c", accent: "#d4e83a", accent2: "#d4e83a" },   // black with lime yellow
    "babolat-aero":    { frame: "#1b1b1f", accent: "#f5c518", accent2: "#f5c518" },   // black with Aero yellow
    "yonex-ezone":     { frame: "#1f5fd6", accent: "#5fd0ff", accent2: "#1f5fd6" },   // bright blue
    "yonex-vcore":     { frame: "#c8102e", accent: "#1b1b1f", accent2: "#c8102e" },   // red
    "yonex-percept":   { frame: "#2f4a3a", accent: "#a6c95a", accent2: "#2f4a3a" },   // dark olive green
    "tecnifibre-tfight": { frame: "#1b1b1f", accent: "#e6e6e2", accent2: "#e0262a" }, // black, white, a red touch
    "wilson-blade":    { frame: "#24453a", accent: "#7fb069", accent2: "#24453a" },   // deep green
    "wilson-ultra":    { frame: "#1d3e8a", accent: "#5ec7ff", accent2: "#1d3e8a" },   // blue
    "wilson-prostaff": { frame: "#18181b", accent: "#a3122a", accent2: "#18181b" },   // black with red
    "head-speed-legend": { frame: "#111114", accent: "#2a2a30", accent2: "#c9a24a" }, // all black, gold details (Djokovic since Rome 2024)
    "wilson-rf97":     { frame: "#16161a", accent: "#e8e8e6", accent2: "#16161a" },   // all black, white trim
  };
  const PRO = {   // pro → [line, confidence, where]
    sinner: ["head-speed", "high", "Tennisnerd 2026 (Speed)"],
    alcaraz: ["babolat-aero", "high", "Tennisnerd 2026 (Pure Aero)"],
    zverev: ["head-gravity", "high", "Tennisnerd 2026 (Gravity)"],
    shelton: ["yonex-ezone", "high", "Tennisnerd 2026 (EZONE)"],
    medvedev: ["tecnifibre-tfight", "high", "Tennisnerd 2026 (T-Fight)"],
    cobolli: ["head-radical", "high", "Tennisnerd 2026 + Tennis String Advisor (Radical)"],
    fils: ["babolat-aero", "high", "Tennisnerd 2026 (Pure Aero)"],
    tiafoe: ["yonex-percept", "high", "Tennisnerd 2026 (PERCEPT)"],
    "de-minaur": ["wilson-ultra", "high", "Tennisnerd 2026 (99 Ultra Pro)"],
    jodar: ["head-speed", "high", "Tennisnerd 2026 + Tennis String Advisor (Speed)"],
    djokovic: ["head-speed-legend", "high", "all-black Speed Legend paint since Rome 2024, for the rest of his career (tennis.com, May 2024; head.com: golden details); Radical mold underneath (Tennisnerd 2026)"],
    fritz: ["head-radical", "high", "Tennisnerd 2026 (Radical)"],
    "auger-aliassime": ["babolat-aero", "high", "Tennisnerd 2026 (Pure Aero)"],
    paul: ["yonex-vcore", "high", "Tennisnerd 2026 (VCORE)"],
    lehecka: ["wilson-prostaff", "high", "Tennisnerd 2026 (Pro Staff)"],
    mensik: ["wilson-blade", "high", "Tennisnerd 2026 + Tennis String Advisor (Blade 98 18x20)"],
    "davidovich-fokina": ["head-extreme", "high", "Tennisnerd 2026 (Extreme)"],
    nakashima: ["yonex-vcore", "high", "Tennisnerd 2026 (VCORE)"],
    tien: ["wilson-ultra", "high", "Tennisnerd 2026 (Ultra)"],
    federer: ["wilson-rf97", "high", "career frame (Pro Staff RF97), iconic"],
    nadal: ["babolat-aero", "high", "career frame (Pure Aero), iconic"],
    kyrgios: ["yonex-ezone", "medium", "EZONE 98 (tennis-warehouse.com player page KYRGIOS; not in the Tennisnerd 2026 list)"],
  };
  window.RACKET_LINES = LINES; window.RACKET_CONTRACTS = PRO;
  if (typeof RACKET_LOOK === "undefined") return;
  for (const id in PRO) { const L = LINES[PRO[id][0]]; if (L) RACKET_LOOK[id] = Object.assign({ line: PRO[id][0], source: PRO[id][2] }, L); }
})();

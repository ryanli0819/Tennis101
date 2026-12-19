// RACKETS: every pro plays his own racket (Ryan, Nov 29 2026: "change the racquets depending on their contracts"; Dec 19: "every single one of
// them has their own signatures"). Loaded after looks.js; fills RACKET_LOOK for every roster pro. src/racket/paint.js draws it.
//
// Lines from: Tennisnerd, "What racquets do the ATP top 100 use in 2026" (Aug 2026)
//   https://www.tennisnerd.net/gear/racquets/what-racquets-do-the-atp-top-100-use-in-2026-a-full-brand-and-model-breakdown/68641
// PAINT: SEEN on the frame each pro's gear page shows, Tennis Warehouse ATP player gallery, read Dec 19 2026 (zones by eye, colours ESTIMATED)
//   https://www.tennis-warehouse.com/playersATP.html
// STRINGS: the strings named on the same pages, and Tennisnerd "ATP Top 50 String Setups" (Aug 2026) https://www.tennisnerd.net/?p=68882
//   The string's colour is SEEN only where its name gives it (red, yellow, silver, black, anthracite, natural gut); the rest is ESTIMATED.
// Pros often play an older frame painted as the current model; the PAINT is what shows on screen. Colours only: no logos, no brand marks.
// GAME-DESIGN, so that two pros with the same frame can be told apart: overgrip and dampener colours (exception: Tien's white overgrip is sourced,
//   datasets/players/tien/appearance.grok.json).
(function () {
  const W = "#f1f0ea", K = "#17171a", GUT = "#ecdcae", SIL = "#d3d8dc", ANT = "#4b4d55", BLK = "#26262b", LIME = "#d6f531";
  const two = (a, b, c) => [[a, b, c], [-b, -a, c]];                        // the same zone on both sides
  const EZ = { frame: "#1f5fd6", accent: "#5fd0ff", mould: "iso", paint: [[-70, 80, "#2346b8"], [110, 180, "#5a93f0"], [-180, -122, "#5a93f0"], [-122, -96, "#62dcf0"]], throat: ["#4d86ea", "#6ba0f4"], collar: "#1b358f" };
  const VC = { frame: "#c9192e", accent: "#f1f0ea", mould: "iso", paint: [[62, 128, "#8f0f20"], [-76, -62, W], [-96, -86, W]], throat: ["#b01528", "#c9192e"], collar: "#5c0a14" };
  const AERO = { frame: "#66757c", accent: LIME, paint: [[-60, 60, "#4b585f"], ...two(90, 113, LIME), ...two(124, 143, LIME)], throat: ["#66757c", "#55636a"], fleck: [LIME, 0], collar: K };
  const RAD = { frame: "#ff5f3f", accent: "#2a2c31", paint: [[0, 180, "#ef4527"]], throat: ["#ef4527", "#ff6f52"], collar: "#d93a1e" };
  const PRO = {   // pro -> [line, where, look]
    sinner: ["head-speed-sinner", "TW: Speed Sinner; Hawk Touch anthracite", { frame: K, accent: W, paint: [[132, 180, W], [-180, -160, W], [-64, -50, W]], throat: [W, W], collar: W, grip: W, butt: K, strings: [ANT, ANT] }],
    alcaraz: ["babolat-aero", "TW: Pure Aero 98 2026; RPM Team (Tennisnerd)", { ...AERO, grip: W, butt: K, strings: [BLK, BLK], damp: LIME }],
    zverev: ["head-gravity", "TW: Gravity Tour Zverev; natural gut / Hawk Touch", { frame: "#d9b876", accent: "#39406b", bag: "#39406b", paint: [[-52, 52, K], [-128, -52, "#2c3358"]], throat: ["#3a426e", "#d9b876"], collar: K, grip: BLK, butt: "#d9b876", strings: [GUT, ANT] }],
    shelton: ["yonex-ezone", "TW: EZONE 98 (2025); Polytour Force red", { ...EZ, grip: W, butt: "#1f5fd6", strings: ["#ea4a3c", "#ea4a3c"] }],
    medvedev: ["tecnifibre-tfight", "TW: TFight 305S, white; Razor Soft", { frame: W, accent: "#2746b4", paint: [[68, 79, "#dd3430"], [79, 94, W], [94, 106, "#2746b4"]], throat: [W, W], fleck: ["#dd3430", 1], collar: "#2746b4", grip: W, butt: "#2746b4", strings: [BLK, BLK] }],
    cobolli: ["head-radical", "TW: Radical MP 2025; Signum Firestorm", { ...RAD, grip: "#ff7358", butt: K, strings: ["#f2653f", "#f2653f"] }],
    fils: ["babolat-aero", "TW: Pure Aero 98 2026; RPM Blast", { ...AERO, grip: BLK, butt: LIME, strings: [BLK, BLK] }],
    tiafoe: ["yonex-percept", "Percept 97, Midnight Navy (tennis.com: its endorsers move to it); Polytour Pro yellow (TW)", { frame: "#1d2a4e", accent: "#5d7cc0", mould: "iso", paint: [[-180, -118, "#34497f"], [118, 180, "#34497f"], [-92, -80, "#8fb0ea"]], throat: ["#28386a", "#34497f"], collar: "#0f1730", grip: W, butt: "#1d2a4e", strings: ["#f2e03c", "#f2e03c"] }],
    "de-minaur": ["wilson-ultra", "TW: Ultra 99 Pro v5; natural gut / 4G Rough", { frame: "#1c2fe0", accent: "#8ea2ff", paint: [[-180, -100, "#2a45f0"], [-56, -44, "#8ea2ff"]], throat: ["#1c2fe0", "#2a45f0"], collar: "#10186e", grip: BLK, butt: "#1c2fe0", strings: [GUT, "#d0ab4c"] }],
    jodar: ["head-speed", "TW: Speed MP 2024", { frame: "#222227", accent: W, paint: [[70, 180, W], [-180, -96, W], [-60, -46, W]], throat: ["#222227", W], collar: K, grip: BLK, butt: W, strings: [ANT, ANT], damp: "#e2483d" }],
    djokovic: ["head-speed-legend", "TW: Speed Pro Legend 2025, all black, gold details (head.com); natural gut / ALU Power silver", { frame: "#131316", accent: "#c9a24a", paint: [[-78, -66, "#c9a24a"]], throat: ["#131316", "#131316"], fleck: ["#c9a24a", 0], collar: "#c9a24a", grip: "#1d1d21", butt: "#c9a24a", strings: [GUT, SIL] }],
    fritz: ["head-radical", "TW: Radical MP 2025; natural gut / Hawk", { ...RAD, grip: W, butt: "#ef4527", strings: [GUT, ANT] }],
    "auger-aliassime": ["babolat-aero", "TW: Pure Aero 98 2026; RPM Rough", { ...AERO, grip: "#e6eef2", butt: "#66757c", strings: ["#e6d53c", "#e6d53c"] }],
    paul: ["yonex-vcore", "TW: VCORE 98 8th gen; ALU Rough / gut (Tennisnerd, Houston 2026)", { ...VC, grip: W, butt: "#c9192e", strings: [SIL, GUT] }],
    lehecka: ["wilson-prostaff", "TW: Pro Staff 97 Classic; ALU Power silver", { frame: "#2b2b2f", accent: "#d08a3c", paint: two(84, 97, "#d08a3c"), throat: ["#2b2b2f", "#2b2b2f"], collar: "#d08a3c", grip: "#2f2d2c", butt: "#d08a3c", strings: [SIL, SIL], pattern: [16, 19] }],
    mensik: ["wilson-blade", "TW: Blade 98 18x20 v10; ALU Power", { frame: "#2c8a4e", accent: "#a9e6b4", paint: [[-70, 70, "#23743f"], [-150, -138, "#a9e6b4"]], throat: ["#2c8a4e", "#2c8a4e"], fleck: ["#c9f0cf", 1], collar: "#14502c", grip: "#1f6b3a", butt: "#a9e6b4", strings: [SIL, SIL], pattern: [18, 20] }],
    "davidovich-fokina": ["head-extreme", "TW: Extreme MP; Hawk Rough / Hawk Power", { frame: "#b4ee45", accent: K, paint: [[26, 90, K], [-82, -74, K], [-110, -104, K]], throat: ["#b4ee45", "#a5e035"], collar: K, grip: BLK, butt: "#b4ee45", strings: [ANT, ANT] }],
    nakashima: ["yonex-vcore", "TW: VCORE 98+ 8th gen; a gut hybrid (Tennisnerd)", { ...VC, grip: BLK, butt: W, strings: [GUT, BLK] }],
    tien: ["wilson-ultra", "TW: Ultra 100 v5; ALU Power silver, white overgrip", { frame: "#2a6cf0", accent: "#9fe4ff", paint: [[-70, 70, "#2258d8"], [-152, -122, "#9fe4ff"]], throat: ["#2a6cf0", "#2a6cf0"], fleck: ["#9fe4ff", 1], collar: "#143a94", grip: W, butt: "#2a6cf0", strings: [SIL, SIL] }],
    federer: ["wilson-rf97", "career frame, Pro Staff RF97, black with the white of the 2018 \"tuxedo\" (tennisnerd.net); natural gut / ALU", { frame: "#141417", accent: W, paint: two(112, 146, W), throat: ["#141417", "#141417"], collar: W, grip: "#f4f1e8", butt: "#141417", strings: [GUT, SIL] }],
    nadal: ["babolat-aero-rafa", "career frame, Pure Aero Rafa, yellow / orange / purple (tennisnerd.net, prodirectsport); RPM Blast", { frame: "#ffd21e", accent: "#7a35b5", paint: [...two(62, 92, "#ff7d1c"), ...two(92, 128, "#7a35b5")], throat: ["#ff7d1c", "#7a35b5"], collar: K, grip: W, butt: "#ffd21e", strings: [BLK, BLK] }],
    kyrgios: ["yonex-ezone", "TW: EZONE 98 (2025); Polytour Pro yellow", { ...EZ, grip: BLK, butt: "#5fd0ff", strings: ["#f2e03c", "#f2e03c"], damp: "#f2e03c" }],
  };
  window.RACKET_CONTRACTS = PRO; window.RACKET_LOOK_OF = id => (typeof RACKET_LOOK === "undefined" ? null : RACKET_LOOK[id] || null);
  if (typeof RACKET_LOOK === "undefined") return;
  for (const id in PRO) RACKET_LOOK[id] = { line: PRO[id][0], source: PRO[id][1], ...PRO[id][2] };
})();

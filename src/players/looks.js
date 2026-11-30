// LOOKS: every pro's skin tone, hair, signature headwear and match kit (Ryan, Nov 29 2026: "pull off appearance features
// and wearables from their matches that are iconic, everyone looks the same right now").
// Loaded after src/serve/motion/roster-serves.js, which adds the 20 pros the match roster did not list with one
// placeholder kit each; this file gives each of them his own look. Sinner and Alcaraz keep their hand-made entries in
// index.html (only a skin tone is added).
// Fields: skin; hair = [base, shadow, highlight]; look = { hair: short|buzz|wavy|curly|coily|long (texture), cap: "front"|"back", long, curly, band, bandThick, tails, beard } (read
// by lookOf() in index.html); outfits per court = { shirt, shirtLow, shorts, shoes, socks, cap, sleeve, armSleeves,
// sleeveless, wrist }. Grass is all white (Wimbledon dress code); accessories go white there too.
// seen: where the look comes from. "clip" = Ryan's footage (file named); "signature" = the player's well-known look.
(function () {
  const W = "#f4f4f0";
  const grass = (extra) => Object.assign({ shirt: W, shorts: W, shoes: W, socks: W }, extra || {});
  const LOOKS = {
    sinner:  { skin: "#f2cfae" },
    alcaraz: { skin: "#e3b48c" },
    zverev: { skin: "#f0caa6", hair: ["#e2c98e", "#b39a62", "#f4e6bd"],
      look: { hair: "short", band: "#f4f4f0", bandThick: true }, seen: "Ryan (Nov 29): the band wrapped round his forehead is his signature (colour and width: Grokbot to confirm); short blond hair; navy and white kit",
      outfits: { hard: { shirt: "#1f3f8c", shorts: W, shoes: W }, clay: { shirt: "#1f3f8c", shorts: W, shoes: W }, grass: grass() } },
    shelton: { skin: "#7a4e33", hair: ["#1c1612", "#0c0907", "#4a3626"],
      look: { hair: "curly", curly: true }, seen: "clip (US Open): light-grey to black fade top, black shorts; Ryan (Nov 29) + Appearance Scout: short dark curls, volume on top, faded sides (left-handed). Grokbot to confirm",
      outfits: { hard: { shirt: "#c9ccd0", shirtLow: "#2a2d33", shorts: "#18181c", shoes: "#e9ff5a" }, clay: { shirt: "#2fb6a6", shorts: "#1d2733", shoes: "#e9ff5a" }, grass: grass() } },
    medvedev: { skin: "#f2cfb0", hair: ["#6b4a32", "#3f2a1b", "#93704f"],
      look: { hair: "short" }, seen: "clip: Medvedev AD side serve.mov (Indian Wells): navy shirt, black shorts with a blue stripe, white shoes",
      outfits: { hard: { shirt: "#1f2440", shirtLow: "#2a335c", shorts: "#18181c", shoes: W }, clay: { shirt: "#1f2440", shorts: "#18181c", shoes: W }, grass: grass() } },
    cobolli: { skin: "#e6b993", hair: ["#4a301e", "#2a1a10", "#7a5638"],
      look: { hair: "wavy", curly: true }, seen: "clip: Laver Cup (Team Europe blue, white shorts); signature: dark curly hair",
      outfits: { hard: { shirt: "#2b59c3", shorts: W, shoes: W }, clay: { shirt: "#2b59c3", shorts: W, shoes: W }, grass: grass() } },
    fils: { skin: "#6a4532", hair: ["#141010", "#060404", "#2c2220"],
      look: { hair: "coily" }, seen: "clip: Fils First serve.mov (clay): red shirt, navy shorts, white sleeves on both arms",
      outfits: { clay: { shirt: "#e2302f", shorts: "#1b2240", shoes: W, armSleeves: W }, hard: { shirt: "#e2302f", shorts: "#1b2240", shoes: W, armSleeves: W },
                 grass: grass({ armSleeves: W }) } },
    tiafoe: { skin: "#5a3a2a", hair: ["#141010", "#060404", "#2c2220"],
      look: { hair: "short", band: "#f4f4f0" }, seen: "signature: white headband, bright Nike kit",
      outfits: { hard: { shirt: "#ff6a13", shorts: "#18181c", shoes: W }, clay: { shirt: "#ff6a13", shorts: "#18181c", shoes: W }, grass: grass() } },
    "de-minaur": { skin: "#e3b48a", hair: ["#2a1c14", "#120b07", "#4d3626"],
      look: { hair: "short" }, seen: "clip: de Minuar First serve.mov (Laver Cup, Team World red)",
      outfits: { hard: { shirt: "#d32f2f", shorts: W, shoes: W }, clay: { shirt: "#d32f2f", shorts: W, shoes: W }, grass: grass() } },
    jodar: { skin: "#e6b48c", hair: ["#5a3a24", "#33200f", "#8a6446"],
      look: { hair: "wavy", fringe: true }, seen: "clip: Jodar First serve.mov (ATP Finals): pink shirt, white shorts",
      outfits: { hard: { shirt: "#f0517a", shorts: W, shoes: W }, clay: { shirt: "#f0517a", shorts: W, shoes: W }, grass: grass() } },
    djokovic: { skin: "#e8c09a", hair: ["#2e2824", "#161210", "#7a726a"],
      look: { hair: "short" }, seen: "signature: short dark hair; Lacoste navy",
      outfits: { hard: { shirt: "#233a6e", shorts: "#233a6e", shoes: W }, clay: { shirt: "#233a6e", shorts: W, shoes: W }, grass: grass() } },
    fritz: { skin: "#efc6a0", hair: ["#7a5a3a", "#4e3620", "#a8845e"],
      look: { hair: "short", band: "#f4f4f0" }, seen: "clip: Taylor Fritz second serve.mov (Indian Wells): black sleeveless top, black shorts, white headband",
      outfits: { hard: { shirt: "#16161a", shorts: "#16161a", shoes: "#16161a", socks: "#16161a", sleeveless: true },
                 clay: { shirt: "#16161a", shorts: "#16161a", shoes: "#16161a", sleeveless: true }, grass: grass() } },
    "auger-aliassime": { skin: "#7a5038", hair: ["#141010", "#060404", "#2c2220"],
      look: { hair: "coily" }, seen: "clip: Felix Auger-Aliassime Serve.mov (US Open): lilac top, black shorts, purple wristbands",
      outfits: { hard: { shirt: "#d59ad6", shorts: "#18181c", shoes: "#1d2a4a", wrist: "#7d3c98" }, clay: { shirt: "#d59ad6", shorts: "#18181c", shoes: W, wrist: "#7d3c98" }, grass: grass() } },
    paul: { skin: "#efc6a0", hair: ["#4a3020", "#2a1a10", "#6e4c34"],
      look: { hair: "short", cap: "back" }, seen: "clip: Tommy Paul First serve back view.mov (US Open practice): white cap backwards, black shirt, white shorts",
      outfits: { hard: { shirt: "#1b1b1f", shorts: "#efede6", shoes: W, cap: W }, clay: { shirt: "#1b1b1f", shorts: "#efede6", shoes: W, cap: W }, grass: grass({ cap: W }) } },
    lehecka: { skin: "#f0caa6", hair: ["#5a3a22", "#341f10", "#80593a"],
      look: { hair: "short" }, seen: "clip: Lehecka First serve back.mov (US Open): light-blue shirt, black shorts; Lehecka Second serve .mov (Indian Wells): navy shirt, khaki shorts",
      outfits: { hard: { shirt: "#56b4e3", shorts: "#18181c", shoes: W }, clay: { shirt: "#1f2742", shorts: "#b5a88a", shoes: W }, grass: grass() } },
    mensik: { skin: "#f0caa6", hair: ["#5a3a22", "#341f10", "#80593a"],
      look: { hair: "short", cap: "back" }, seen: "clip: Mensik First serve.mov (Laver Cup, Team Europe blue): white cap, white shorts",
      outfits: { hard: { shirt: "#2b59c3", shorts: W, shoes: W, cap: W }, clay: { shirt: "#2b59c3", shorts: W, shoes: W, cap: W }, grass: grass({ cap: W }) } },
    "davidovich-fokina": { skin: "#efc6a0", hair: ["#d9b26a", "#a4823e", "#f2d998"],
      look: { hair: "long", long: true, band: "#1b1b1f" }, seen: "clip: Fokina First/Second serve.mov (Australian Open practice): long blond hair in a black band, white tee, black shorts, lime shoes",
      outfits: { hard: { shirt: W, shorts: "#18181c", shoes: "#c6f04a" }, clay: { shirt: W, shorts: "#18181c", shoes: "#c6f04a" }, grass: grass() } },
    nakashima: { skin: "#d9ac85", hair: ["#141010", "#060404", "#2c2220"],
      look: { hair: "short", cap: "front" }, seen: "clip: Nakashima First.mov (Indian Wells practice): white cap, navy shorts",
      outfits: { hard: { shirt: "#2a3550", shorts: "#24304d", shoes: W, cap: W }, clay: { shirt: "#2a3550", shorts: "#24304d", shoes: W, cap: W }, grass: grass({ cap: W }) } },
    tien: { skin: "#e8c4a0", hair: ["#16120f", "#070505", "#3a2e26"],
      look: { hair: "wavy", fringe: true }, seen: "clip: Tien first serve back view.mov: black shirt, neon-yellow shorts (left-handed)",
      outfits: { hard: { shirt: "#16161a", shorts: "#d7f25a", shoes: W }, clay: { shirt: "#16161a", shorts: "#d7f25a", shoes: W }, grass: grass() } },
    federer: { skin: "#efc6a0", hair: ["#5a3a22", "#341f10", "#80593a"],
      look: { hair: "wavy", band: "#f4f4f0" }, seen: "signature: the white headband; navy kit at Cincinnati (Federer second serve.mov), all white at Wimbledon",
      outfits: { hard: { shirt: "#1d2a4a", shorts: "#1d2a4a", shoes: W }, clay: { shirt: "#1d2a4a", shorts: W, shoes: W }, grass: grass() } },
    nadal: { skin: "#d6a77c", hair: ["#3a2618", "#1f140c", "#5d4130"],
      look: { hair: "long", long: true, band: "#2bb3c0", tails: true }, seen: "signature: the bandana with its tails, long hair, sleeveless top (left-handed)",
      outfits: { clay: { shirt: "#2bb3c0", shorts: "#f4f4f0", shoes: W, sleeveless: true, capri: true }, hard: { shirt: "#2bb3c0", shorts: "#1d2a4a", shoes: W, sleeveless: true },
                 grass: grass() } },
    kyrgios: { skin: "#c99a72", hair: ["#1a1410", "#0a0806", "#3a2a20"],
      look: { hair: "short", cap: "back" }, seen: "signature: the backwards cap, red and black kit",
      outfits: { hard: { shirt: "#c8102e", shorts: "#16161a", shoes: "#16161a", cap: "#16161a" }, clay: { shirt: "#c8102e", shorts: "#16161a", shoes: W, cap: "#16161a" },
                 grass: grass({ cap: W }) } },
  };
  // Nov 29: Appearance Scout review of all 22 close-ups (hair texture and colour, Shelton's kit from his US Open clip,
  // Nadal's knee-length clay shorts). Open questions go to Grokbot (agents/grokbot/tasks).
  window.LOOKS = LOOKS;
  const roster = window.ROSTER || [];
  for (const P of roster) {
    const L = LOOKS[P.id]; if (!L) continue;
    if (L.skin) P.skin = L.skin;
    if (L.hair) { P.hair = L.hair[0]; P.hairTone = L.hair; }
    if (L.look) P.look = Object.assign({}, P.look || {}, L.look);
    if (L.outfits) { P.outfits = L.outfits; P.shirt = (L.outfits.hard || L.outfits.clay).shirt; delete P.servePlaceholder; }
    if (L.seen) P.lookSeen = L.seen;
  }
})();

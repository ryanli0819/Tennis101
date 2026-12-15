/* WALK-ON DATA (Grokbot, Dec 7 2026): what the walk-on draws, taken from the film in datasets/walkon/walkon.grok.json.
   Every entry names its source id there (s1..s18) and a time in that clip, or says GAME-DESIGN.
   Labels: MEASURED = read off a frame of the clip (colours: median of a patch of a storyboard frame), SOURCED = a document
   says it, GAME-DESIGN = our choice where no source says it. No defaults: WalkOnData.venue / carry / beats throw on a key
   that is not here.
   The game has three courts and fixed light per court (grass = day, clay = late afternoon, hard = night; index.html
   SCENES). Venue per court: grass = Wimbledon Centre Court, clay = Roland-Garros Chatrier, hard = Arthur Ashe (New York) or
   Rod Laver Arena (Melbourne), picked on the Court step. */
(function (root) {
  /* BEATS in the order the film shows them (walkon.grok.json beats[]). t0 = start in the game's walk-on, seconds.
     The real beats take minutes (Wimbledon walk 2:20, s17; seat to coin toss at most 60 s and a 4-minute warm-up, s12), so
     the game's lengths are GAME-DESIGN: 21 s in all. look = where your eyes go (eye_view in the json). */
  const BEATS = [
    { name: "tunnel",     t0: 0.0,  look: "down",  lookSrc: "s7 00:25; s3 00:02" },   // head down in the corridor, then up at the door (GAME-DESIGN: up at 1.8 s)
    { name: "emerge",     t0: 5.0,  look: "ahead", lookSrc: "s4 03:30" },
    { name: "wave",       t0: 7.4,  look: "ahead", lookSrc: "s3 00:14" },
    { name: "bench",      t0: 9.6,  look: "down",  lookSrc: "s4 03:52" },
    { name: "coin_toss",  t0: 12.6, look: "ahead", lookSrc: "GAME-DESIGN (no clip from the player's eyes at the toss)" },
    { name: "photo",      t0: 15.2, look: "ahead", lookSrc: "GAME-DESIGN" },
    { name: "first_ball", t0: 16.9, look: "ahead", lookSrc: "GAME-DESIGN" },
  ];
  const T_END = 21.0;

  /* CARRY: which shoulder the racket bag hangs on and which hand waves. Seen in the film for Alcaraz, Djokovic and Nadal
     (Nadal carries it on his RIGHT shoulder although he plays left-handed). The others: GAME-DESIGN by the pattern every
     right-hander in the clips shows (bag on the right shoulder, the free left hand waves), mirrored for the two other
     lefties (Shelton, Tien), because no clip of them was watched. */
  const R = (src) => ({ bag: "right", wave: "left", label: src ? "MEASURED" : "GAME-DESIGN", src: src || "pattern of s3 00:14, s4 03:32, s7 00:35" });
  const L = () => ({ bag: "left", wave: "right", label: "GAME-DESIGN", src: "mirror of the right-handed pattern (lefty)" });
  const CARRY = {
    sinner: R(null), alcaraz: R("s4 00:03 (bag), 03:32 (wave); s10 01:38; s11 00:48"), zverev: R(null), shelton: L(), medvedev: R(null),
    cobolli: R(null), fils: R(null), tiafoe: R(null), "de-minaur": R(null), jodar: R(null), djokovic: R("s7 00:35"), fritz: R(null),
    "auger-aliassime": R(null), paul: R(null), lehecka: R(null), mensik: R(null), "davidovich-fokina": R(null), nakashima: R(null),
    tien: L(), federer: R(null), kyrgios: R(null),
    nadal: { bag: "right", wave: "right", bags: 2, label: "MEASURED", src: "s6 00:08-00:10 (bag on the right shoulder). Wave hand SOURCED, not the free-hand mirror: he carries the racket in the left hand and greets with the right (RMC Sport, 2 Jun 2022, https://rmcsport.bfmtv.com/tennis/roland-garros/roland-garros-du-placement-des-bouteilles-au-service-les-rituels-et-tocs-de-nadal-sur-le-court_AV-202206020451.html ; USA TODAY, 5 Jun 2014, https://ftw.usatoday.com/story/sports/tennis/2014/06/05/rafael-nadal-ritual-tic-pick-water-bottles/82150364007/). Two bags SOURCED: L'Internaute, https://www.linternaute.com/sport/tennis/1378391-les-tocs-surprenants-de-rafael-nadal/1378631-les-sacs-et-la-raquette" },
  };

  /* ENTRANCE. The common route is the film order and it is not changed: tunnel, then the court, then the
     chair (BEATS). A variant is added only where a published source describes this pro's own entrance.
     Everyone else is "common". paceShot is the walk-on shot letter that uses Öberg's fast gait (the
     sourced "sprint / run to the baseline" — a court jog, not a 100 m sprint). hopShot is a small
     in-place jump (height GAME-DESIGN, the fact of the jump is SOURCED). shoesShots: he carries his
     tennis shoes in his hand on those shot letters. */
  const COMMON = Object.freeze({ variant: "common", paceShot: "", hopShot: "", shoesShots: "", bags: 1,
    src: "film order: tunnel, court, then the chair (BEATS). No published entrance variant for this pro." });
  const VARIANTS = {
    nadal: Object.freeze({
      variant: "sprint-baseline", paceShot: "F", hopShot: "D", shoesShots: "", bags: 2,
      src: "SOURCED: after the coin toss he sprints from the net to the baseline to start the warm-up, and he jumps on the spot at the toss. RMC Sport, 2 Jun 2022, https://rmcsport.bfmtv.com/tennis/roland-garros/roland-garros-du-placement-des-bouteilles-au-service-les-rituels-et-tocs-de-nadal-sur-le-court_AV-202206020451.html ; USA TODAY, 5 Jun 2014, items 9 and 10, https://ftw.usatoday.com/story/sports/tennis/2014/06/05/rafael-nadal-ritual-tic-pick-water-bottles/82150364007/ ; EssentiallySports, 18 Feb 2021, https://www.essentiallysports.com/stories/unique-rafael-nadal-on-court-routine-and-rituals-atp-tennis-news/ . The fast gait numbers are Öberg 1993 fast gait (see src/animation/walk-gait.js), not a made-up sprint speed. Jump height is GAME-DESIGN.",
    }),
    kyrgios: Object.freeze({
      variant: "shoes-in-hand", paceShot: "", hopShot: "", shoesShots: "AB", bags: 1,
      src: "SOURCED: his own words, Tennis TV interview as reported by Punto de Break, 12 Apr 2020, https://www.puntodebreak.com/2020/04/12/manias-del-vestuario-atp — he walks on carrying his tennis shoes and changes into them on court. Shots A and B (tunnel and emerge) show the shoes in his free hand; from the chair onward they are on his feet.",
    }),
  };
  function entrance(id) {
    if (!Object.prototype.hasOwnProperty.call(CARRY, id)) throw new Error(`WalkOnData: no entrance for "${id}"`);
    return VARIANTS[id] || COMMON;
  }

  /* VENUES. Colours: m = MEASURED median of a storyboard patch (clip and time given), d = GAME-DESIGN shade drawn after the
     still named in the comment. Session = the game's light for that court; a venue without that session in the film throws. */
  const VENUES = {
    wimbledon: {
      surface: "grass",
      day: {
        // corridor: bright white clubhouse walls with framed photos (s4 00:03, m #d0ccab), then warm low-lit panelled rooms (s5 00:37)
        tunnel: { wall: "#d0ccab", wallDark: "#a8a487", floor: "#5a3a26", ceil: "#e6e3cf", light: "#fff8e0", deco: "frames", decoA: "#3b3326", decoB: "#7d8f6a",
                  door: "green-doors", doorCol: "#1f3a24", frame: "#422e1e", guards: 2, guardCol: ["#1d2233", "#5e5640"], src: "s4 00:03, 01:15-01:33; s5 01:13; s16" },
        escort: { who: "security", col: "#1b1f2a", src: "s16 (a security man leads); s15 (the Master of Ceremonies leads)" },
        bowl: { sky: "#cfd8de", roof: "#7f8a90", wall: "#1f4a2c", crowd: ["#ece6da", "#cdbba5", "#3b3a44", "#b04a4a", "#4f6d8f", "#f2efe8"], court: "#5f9443", courtB: "#4f7d3a", surround: "#5f9443",
                lights: false, src: "s4 03:22-03:40 (green wall and door, packed stands, striped lawn)" },
        ballKids: { kit: { shirt: "#1d2a4a", stripe: "#e8e8e8", shorts: "#1d2a4a" }, walkOn: "behind", src: "s4 03:30-03:40 (two kids in navy striped shirts walk on behind the players)" },
        umpire: { shirt: "#1f2a44", trousers: "#c9c3b0", src: "GAME-DESIGN (umpire kit not read at Wimbledon)" },
        guests: { adult: false, child: false, src: "GAME-DESIGN (no coin-toss guest seen in s4/s5; the clips cut before the toss)" },
        feed: { other: "behind", src: "s14 (Wimbledon BBG: arm snapped skyward, ball in hand); the other hand behind the back = s13's waiting position, GAME-DESIGN at Wimbledon" },
      },
    },
    "roland-garros": {
      surface: "clay",
      day: {
        // violet corridor with white light streaks and the big white crest, then an orange mouth wall (s7 00:17 m #7c46df, 00:35 m #b94924)
        tunnel: { wall: "#7c46df", wallDark: "#5a2fae", floor: "#3a1f5c", ceil: "#9a6cf0", light: "#ffffff", deco: "streaks", decoA: "#f4ecff", decoB: "#ffffff",
                  door: "orange-mouth", doorCol: "#b94924", frame: "#7a2e16", guards: 1, guardCol: ["#1b1b1f", "#f2f2ef"], src: "s7 00:00-00:41" },
        escort: { who: "ballkid-ahead", col: "#f2f2ef", src: "s7 00:43-00:49; s8 00:08-00:22; s6 00:44 (a ball kid walks with the player to his chair)" },
        bowl: { sky: "#e9d9c2", roof: "#b9a48e", wall: "#24452f", crowd: ["#f1e6d6", "#d7b98f", "#8f5b46", "#33343d", "#c9504a", "#5b7aa0"], court: "#bb6c4e", courtB: "#b0623f", surround: "#bb6c4e",
                lights: false, src: "s7 00:43-00:47 (clay m #bb6c4e, dark green walls, daylight)" },
        ballKids: { kit: { shirt: "#f2f2ef", stripe: "#2f6b4a", shorts: "#1d2a4a" }, walkOn: "ahead", src: "s7 00:35 (white shirt)" },
        umpire: { shirt: "#1d2a4a", trousers: "#1d2a4a", src: "GAME-DESIGN" },
        guests: { adult: false, child: false, src: "GAME-DESIGN (no toss seen in s6/s7/s8)" },
        feed: { other: "behind", src: "GAME-DESIGN (no RG drill source; Wimbledon's s14 used)" },
      },
      night: {
        // pale corridor with orange light streaks (s6 00:05 m #c29279), floodlit bowl
        tunnel: { wall: "#c29279", wallDark: "#9a6c58", floor: "#5a3a30", ceil: "#e2b9a0", light: "#ffe2c0", deco: "streaks", decoA: "#ff8a3a", decoB: "#ffd2a0",
                  door: "orange-mouth", doorCol: "#b94924", frame: "#7a2e16", guards: 1, guardCol: ["#1b1b1f", "#f2f2ef"], src: "s6 00:00-00:36, 01:16" },
        escort: { who: "ballkid-ahead", col: "#f2f2ef", src: "s6 00:44" },
        bowl: { sky: "#0d0f1a", roof: "#2a2430", wall: "#24452f", crowd: ["#5c574d", "#7a6a5a", "#3b3540", "#8a4a40", "#4a5a70", "#a89a88"], court: "#bb6c4e", courtB: "#b0623f", surround: "#bb6c4e",
                lights: true, src: "s6 00:37-00:48" },
        ballKids: { kit: { shirt: "#f2f2ef", stripe: "#2f6b4a", shorts: "#1d2a4a" }, walkOn: "ahead", src: "s6 01:16-01:20" },
        umpire: { shirt: "#1d2a4a", trousers: "#1d2a4a", src: "GAME-DESIGN" },
        guests: { adult: false, child: false, src: "GAME-DESIGN" },
        feed: { other: "behind", src: "GAME-DESIGN (Wimbledon's s14 used)" },
      },
    },
    "us-open": {
      surface: "hard",
      night: {
        // tunnel lined with black-and-white champion photos under strip lights (s3 00:00, m #9090a0), dark ramp, blue mouth wall with an LED board
        tunnel: { wall: "#9090a0", wallDark: "#5c5c6a", floor: "#22242c", ceil: "#2a2c36", light: "#f4f8ff", deco: "photos", decoA: "#e8e8e8", decoB: "#2a2a2a",
                  door: "blue-mouth", doorCol: "#1f3fa0", frame: "#0e1a4a", guards: 0, guardCol: ["#1b1b1f", "#1b1b1f"], src: "s3 00:00-00:13; s2 00:04-01:58" },
        escort: { who: "none", col: "#000000", src: "s3 00:09-00:12 (no escort in shot; fans' hands over the rail)" },
        bowl: { sky: "#0a0c16", roof: "#1a2440", wall: "#1f3fa0", crowd: ["#423c45", "#5a4f60", "#6b5a3e", "#7a7f92", "#9a8a6e", "#c7c2b6"], court: "#5864a6", courtB: "#4d5a99", surround: "#4f7a5a",
                lights: true, src: "s3 00:35 (blue court m #5864a6, green surround, floodlit stands)" },
        ballKids: { kit: { shirt: "#3f3d49", stripe: "#3f3d49", shorts: "#cfc8b8" }, walkOn: "wall", src: "s1 02:20 (kids line the wall), 03:55 (navy polo, light shorts; HQ US Open record)" },
        umpire: { shirt: "#3f4057", trousers: "#18192e", src: "s1 03:55 (navy polo, navy trousers; HQ US Open record)" },
        guests: { adult: true, child: true, adultCol: "#27212f", childCol: "#3f5f9a", src: "s1 03:48-05:02 (guest in a blazer and a coin-toss boy at the net and in the photo)" },
        feed: { other: "behind", src: "GAME-DESIGN (no US Open drill source; Wimbledon's s14 used)" },
      },
    },
    "australian-open": {
      surface: "hard",
      night: {
        // Walk of Champions: floor-to-ceiling LED screens, blue and white light, champions' names (s18; s9 00:24-00:59; s11 00:00-00:29), round ring portal (s10 01:33)
        tunnel: { wall: "#1a4fd0", wallDark: "#0c2a80", floor: "#0a1024", ceil: "#08122e", light: "#bfe8ff", deco: "led", decoA: "#5fd0ff", decoB: "#ffffff",
                  door: "ring", doorCol: "#e8f4ff", frame: "#0a1024", guards: 0, guardCol: ["#1b1b1f", "#1b1b1f"], src: "s18; s9 00:24-01:04; s10 01:33, 01:43" },
        escort: { who: "camera", col: "#1b1b22", src: "s18 (a cameraman walks backwards in front of the player)" },
        bowl: { sky: "#070a18", roof: "#141c38", wall: "#1a3fa0", crowd: ["#3a4d74", "#5a3f55", "#2f5b5a", "#6b5a3e", "#4b3a6e", "#c7c2b6"], court: "#2a7fd0", courtB: "#2474c2", surround: "#1f5aa8",
                lights: true, trophy: true, src: "s9 01:09-01:40 (trophy and flags by the mouth, blue court and surround, night)" },
        ballKids: { kit: { shirt: "#2a8fd8", stripe: "#2a8fd8", shorts: "#1b1b22" }, walkOn: "wall", src: "GAME-DESIGN colour; s9 02:42 kids at the net side" },
        umpire: { shirt: "#1b1b22", trousers: "#1b1b22", src: "s9 03:36 (dark jacket at the net); colour GAME-DESIGN" },
        guests: { adult: true, child: true, adultCol: "#22262e", childCol: "#2a6fd0", src: "s10 03:36-03:46 (guest in a suit, coin-toss boy in blue); s9 03:36 (photo behind the trophy)" },
        feed: { other: "front", src: "s13 (Tennis Australia: the other hand in front of the hip shows the ball count)" },
      },
    },
  };

  function venue(id, session) {
    const v = VENUES[id];
    if (!v) throw new Error(`WalkOnData: no venue "${id}"`);
    const s = v[session];
    if (!s) throw new Error(`WalkOnData: venue "${id}" has no "${session}" session in the film (walkon.grok.json)`);
    return s;
  }
  function carry(id) {
    const c = CARRY[id];
    if (!c) throw new Error(`WalkOnData: no bag/wave entry for "${id}"`);
    return c;
  }
  const venueFor = surface => ({ grass: ["wimbledon"], clay: ["roland-garros"], hard: ["us-open", "australian-open"] })[surface] ||
    (() => { throw new Error(`WalkOnData: no venue for court "${surface}"`); })();
  const api = { BEATS, T_END, CARRY, VENUES, venue, carry, venueFor, entrance, COMMON };
  root.WalkOnData = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

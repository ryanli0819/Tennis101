# Grokbot task: appearance research for every Tennis101 pro
Assigned 2026-11-29 by Ryan (CEO). Owner: Grokbot. Reviewer: Appearance Scout + Player Artist.

## Why
Tennis101 is a pixel-art tennis game where you play in a real pro's body. Right now every character looks the same:
same build at slightly different heights, hair that reads as braids on everyone, generic kits. Each pro must be
recognisable at a glance, even as a 40-pixel sprite, from his real build, hair, headwear, kit and pre-serve routine.

## Rules
- One look per player: the most recent (2025-26) for active players, the most iconic for Federer and Nadal (say which).
- Every value needs a source (ATP/tournament page, press photo, broadcast video with timestamp). Mark anything you could
  not confirm as `"confidence": "low"` instead of guessing. Do not invent.
- Describe only what is visible (hair, skin tone as a colour, build, clothing). No ethnicity labels, no health or private life.
- Colours and shapes only: no brand names or logos in the values (a brand may be named in `notes` to identify a kit).
- Do not download videos or images; links and timestamps only.
- Write one JSON file per player exactly in the schema below, UTF-8, no comments.

## Checklist for every player
For EVERY player, find and report (one value each, with a source):
1. **Look to use**: for active players their MOST RECENT look (2025-26 season); for retired players (Federer, Nadal) their
   MOST ICONIC one. Say which, the years, and why.
2. **Height and build**: verified height (ATP profile), weight, and how he looks next to the others: frame (lanky / slim /
   athletic / stocky / muscular), shoulder width (narrow / average / broad), limb length (long / average / short), anything
   that stands out (e.g. "very long arms", "thick thighs"). Height differences must be visible in the game: Tien (1.80 m)
   is a full 18 cm shorter than Zverev and Medvedev (1.98 m).
3. **Hair**: texture (straight / wavy / curly / coily / locs / braids), length on top and on the sides (buzz / short /
   medium / long / shoulder), volume, colour as a hex and any highlights or dye, how it is styled (swept back, fringe,
   tied, under a cap). State explicitly `"braids": true/false` — the game currently draws hair that reads as braids for
   everyone, which is wrong.
4. **Skin tone** as a hex read from a well-lit recent match photo (describe only what is visible; no ethnicity labels).
5. **Facial hair**: none / stubble / short beard / full beard / moustache, colour.
6. **Headwear**: none / cap forwards / cap backwards / visor / elastic headband / terry sweatband / tied bandana-style
   wrap — colour, width in cm, knot and tails (length), how high on the forehead, and how often he wears it.
7. **Accessories**: wristbands (which arm, colour), arm sleeves, necklace, sunglasses, tape, anything distinctive.
8. **Outfits** for the 2025-26 US Open (hard), Roland-Garros (clay) and Wimbledon (grass, all white: trims only):
   shirt (colours, any fade/panels, sleeveless?), shorts, socks, shoes — colours as hex. Colours and shapes only, no logos.
9. **Pre-serve routine** on 1st and 2nd serve: number of ball bounces (typical range), which hand bounces, bounces with
   the racket or hand, everything else in order (towel, touching face / hair / clothes, pauses, looking at the box) with
   rough durations in seconds, and ONE video link with a timestamp showing it.
10. **Between points / celebration**: one or two signature gestures.
11. **Exaggerate**: the 3 features that make him recognisable at 40 pixels tall, most important first.
12. **Racket**: his racket contract (brand and line) and the PAINT his frame shows in 2025-26 matches (pros often play an
    older frame painted as the current model): main frame colour, accent colours and where they sit (top of the hoop,
    throat, sides), string colour, grip colour — as hex, with a match photo. The game currently uses
    `src/players/rackets.js` (Tennisnerd 2026 list); confirm or correct it, especially Kyrgios (line unknown) and Djokovic.

## Roster by height (tallest first) — the height contrast must survive into the game
 1. Alexander Zverev — 1.98 m, 89 kg
 2. Daniil Medvedev — 1.98 m, 82 kg
 3. Taylor Fritz — 1.96 m, 86 kg
 4. Ben Shelton — 1.93 m, 88 kg
 5. Felix Auger-Aliassime — 1.93 m, 88 kg
 6. Jakub Mensik — 1.93 m, 86 kg
 7. Nick Kyrgios — 1.93 m, 84 kg
 8. Jannik Sinner — 1.91 m, 77 kg
 9. Rafael Jódar — 1.91 m, 70 kg
10. Frances Tiafoe — 1.88 m, 86 kg
11. Novak Djokovic — 1.88 m, 77 kg
12. Brandon Nakashima — 1.88 m, 83 kg
13. Arthur Fils — 1.85 m, 82 kg
14. Tommy Paul — 1.85 m, 81 kg
15. Jiri Lehecka — 1.85 m, 81 kg
16. Roger Federer — 1.85 m, 85 kg
17. Rafael Nadal — 1.85 m, 85 kg
18. Carlos Alcaraz — 1.83 m, 74 kg
19. Flavio Cobolli — 1.83 m, 74 kg
20. Alex de Minaur — 1.83 m, 68 kg
21. Alejandro Davidovich Fokina — 1.83 m, 79 kg
22. Learner Tien — 1.80 m, 72 kg

## Player by player

### Alexander Zverev (`zverev`)
- Roster: 1.98 m, 89 kg, right-handed — height rank 1 of the roster (0 cm below the tallest, 18 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: The band he wraps around his forehead is THE signature (Ryan). Identify it exactly: an elastic terry sweatband, a thin headband, or a tied cloth wrap? Width in cm, colour(s) at each 2025-26 Slam, does it sit on the forehead or the hairline, are there loose ends or a knot (where), and is the hair pushed up over it.
- He is the tallest (1.98 m, tied with Medvedev): long legs, long arms; is he broader through the shoulders than Medvedev? Rank the two by build.
- Hair: colour (light blond?) and length on top vs sides in 2026.
- Pre-serve: number of bounces on 1st and 2nd serve, bounce hand, any racket tap or sleeve pull.
- Already seen in Ryan's clips: Ryan's back-view practice clips: tall, long arms; navy/white kit.
- Deliver: `datasets/players/zverev/appearance.grok.json`

### Daniil Medvedev (`medvedev`)
- Roster: 1.98 m, 82 kg, right-handed — height rank 2 of the roster (0 cm below the tallest, 18 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Build is the signature: 1.98 m, very lanky and thin, narrow chest, long limbs. Give shoulder-width and limb proportions compared with Zverev (same height).
- Hair: brown, short, how styled in 2026.
- Pre-serve: long routine? bounce count, towel, does he hold the ball to his racket.
- Kit 2025-26 (Ryan's Indian Wells clip: navy shirt, black shorts with a blue stripe).
- Already seen in Ryan's clips: Ryan's Indian Wells clips (ad and deuce side).
- Deliver: `datasets/players/medvedev/appearance.grok.json`

### Taylor Fritz (`fritz`)
- Roster: 1.96 m, 86 kg, right-handed — height rank 3 of the roster (2 cm below the tallest, 16 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Headband: white? width, worn every match? Sleeveless tops: which events.
- 1.96 m, broad; compare with Zverev (1.98) and Medvedev (1.98).
- Hair: light brown, length.
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's Indian Wells clip: black sleeveless top, black shorts, white headband.
- Deliver: `datasets/players/fritz/appearance.grok.json`

### Ben Shelton (`shelton`)
- Roster: 1.93 m, 88 kg, left-handed — height rank 4 of the roster (5 cm below the tallest, 13 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Hair: texture (curly / coily / waves), length on top and sides, any colour or bleached tips, fade or not; skin tone hex from recent match photos. NO braids unless a 2025-26 photo shows them.
- Left-handed, 1.93 m, powerful build: shoulder width vs Fritz and Zverev.
- Headwear: none, headband or cap in 2025-26?
- Signature gesture: the 'hang up the phone' celebration (which hand, how long).
- Pre-serve: bounce count, quick or slow.
- Already seen in Ryan's clips: Ryan's clips: bright kit, serves from behind (left-handed).
- Deliver: `datasets/players/shelton/appearance.grok.json`

### Felix Auger-Aliassime (`auger-aliassime`)
- Roster: 1.93 m, 88 kg, right-handed — height rank 5 of the roster (5 cm below the tallest, 13 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Hair (short? fade?), headband or not, wristbands (colour, one or both).
- 1.93 m, athletic; skin tone hex.
- Kit 2025-26 by Slam.
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's US Open clip: lilac top, black shorts, purple wristbands.
- Deliver: `datasets/players/auger-aliassime/appearance.grok.json`

### Jakub Mensik (`mensik`)
- Roster: 1.93 m, 86 kg, right-handed — height rank 6 of the roster (5 cm below the tallest, 13 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Cap (forwards or backwards, colour), hair; 1.93 m and broad.
- Kit 2025-26.
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's Laver Cup clip: white cap, Team Europe blue.
- Deliver: `datasets/players/mensik/appearance.grok.json`

### Nick Kyrgios (`kyrgios`)
- Roster: 1.93 m, 84 kg, right-handed — height rank 7 of the roster (5 cm below the tallest, 13 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Cap worn backwards (colour), headphones on the walk-on, beard or stubble, hair; the underarm serve.
- 1.93 m, broad shoulders.
- Skin tone hex.
- Kit (red/black?).
- Pre-serve: very quick routine — how many bounces?
- Already seen in Ryan's clips: Ryan's clips (small wide shots).
- Deliver: `datasets/players/kyrgios/appearance.grok.json`

### Jannik Sinner (`sinner`)
- Roster: 1.91 m, 77 kg, right-handed — height rank 8 of the roster (7 cm below the tallest, 11 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: The cap: model shape (deep crown, long brim?), worn forward, colour per 2025-26 Slam; how much ginger curl shows under it at the sides and back (volume, colour hex).
- Skin: very fair, freckles? (hex).
- Build: 1.91 m, slim; how slim compared with Zverev and Medvedev.
- Pre-serve: bounces (count, hand), ball under the racket, sleeve or cap touch.
- Already seen in Ryan's clips: Ryan's clips: cap on, curls out the sides; serves from behind (clips used in game).
- Deliver: `datasets/players/sinner/appearance.grok.json`

### Rafael Jódar (`jodar`)
- Roster: 1.91 m, 70 kg, right-handed — height rank 9 of the roster (7 cm below the tallest, 11 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Young Spaniard, 1.91 m and light (about 70 kg): tall and thin. Hair colour/length, any headband or cap.
- Kit 2025-26 (Ryan's ATP Finals clip: pink shirt, white shorts).
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's ATP Finals clips.
- Deliver: `datasets/players/jodar/appearance.grok.json`

### Frances Tiafoe (`tiafoe`)
- Roster: 1.88 m, 86 kg, right-handed — height rank 10 of the roster (10 cm below the tallest, 8 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Hair in 2025-26 (short, twists, high top?) and whether he wears a headband (colour); NO braids unless shown.
- 1.88 m, solid build.
- Skin tone hex.
- Showman mannerisms: crowd pumping, celebration.
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's clips (1st and 2nd serve, from behind).
- Deliver: `datasets/players/tiafoe/appearance.grok.json`

### Novak Djokovic (`djokovic`)
- Roster: 1.88 m, 77 kg, right-handed — height rank 11 of the roster (10 cm below the tallest, 8 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Pre-serve is the signature: how many bounces (typical range on 1st and 2nd serve, the long ones), bounce hand, the pause with the ball held on the racket strings, any sleeve wipe.
- Hair: short, slicked; greying in 2025-26?
- 1.88 m, very lean and flexible.
- Kit 2025-26 colours by Slam.
- Already seen in Ryan's clips: Ryan's clips (1st and 2nd serve).
- Deliver: `datasets/players/djokovic/appearance.grok.json`

### Brandon Nakashima (`nakashima`)
- Roster: 1.88 m, 83 kg, right-handed — height rank 12 of the roster (10 cm below the tallest, 8 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Cap (worn forwards? colour) and hair under it; any visor.
- 1.88 m, slim.
- Skin tone hex.
- Kit 2025-26.
- Pre-serve: platform stance; bounce count.
- Already seen in Ryan's clips: Ryan's Indian Wells practice reel: white cap.
- Deliver: `datasets/players/nakashima/appearance.grok.json`

### Arthur Fils (`fils`)
- Roster: 1.85 m, 82 kg, right-handed — height rank 13 of the roster (13 cm below the tallest, 5 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Arm sleeves: one arm or both, colour, length (wrist to bicep?); hair: style, colour (any bleached top?), length.
- 1.85 m, explosive build.
- Skin tone hex.
- Pre-serve: bounce count; any celebration signature.
- Already seen in Ryan's clips: Ryan's clay clip: red shirt, navy shorts, white sleeves on both arms.
- Deliver: `datasets/players/fils/appearance.grok.json`

### Tommy Paul (`paul`)
- Roster: 1.85 m, 81 kg, right-handed — height rank 14 of the roster (13 cm below the tallest, 5 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Cap: worn backwards? colour; hair under it (length, colour).
- 1.85 m.
- Kit 2025-26.
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's US Open practice clip: white cap backwards, black shirt, white shorts.
- Deliver: `datasets/players/paul/appearance.grok.json`

### Jiri Lehecka (`lehecka`)
- Roster: 1.85 m, 81 kg, right-handed — height rank 15 of the roster (13 cm below the tallest, 5 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Hair (colour, length, style), headwear if any; anything that sets him apart from Mensik (also Czech).
- 1.85 m.
- Kit 2025-26.
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's clips: light-blue shirt (US Open), navy shirt and khaki shorts (Indian Wells).
- Deliver: `datasets/players/lehecka/appearance.grok.json`

### Roger Federer (`federer`)
- Roster: 1.85 m, 85 kg, right-handed — height rank 16 of the roster (13 cm below the tallest, 5 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Pick his MOST ICONIC look and say which years: the white headband with medium-length hair (and the 2003-06 ponytail era?); the hair flick behind the ear before serving; RF all-white at Wimbledon, the cardigan/jacket walk-on.
- 1.85 m, smooth athletic build.
- Pre-serve: bounce count (few), the ball held against the racket, the hair flick (which hand, how often).
- Already seen in Ryan's clips: Ryan's clips: back-view slow motion, Cincinnati 2nd serve (navy).
- Deliver: `datasets/players/federer/appearance.grok.json`

### Rafael Nadal (`nadal`)
- Roster: 1.85 m, 85 kg, left-handed — height rank 17 of the roster (13 cm below the tallest, 5 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Pick his MOST ICONIC look (Ryan: the bandana/headband): bandana colour per era, tied at the back with tails (tail length), hair under it (not thick: how long, how it sits), sleeveless tops + capri shorts era vs later kit — say which era to use and why. The full pre-serve ritual IN ORDER with rough timing: tugging the shorts at the back, touching left shoulder, right shoulder, nose, hair behind the left ear, nose, hair behind the right ear, wiping/licking the fingers (Ryan), how many ball bounces and with which hand, and the water bottles.
- 1.85 m, very muscular arms (left-handed).
- Skin tone hex (tanned).
- Give a YouTube link + timestamp for one full ritual so the Animator can time it frame by frame.
- Already seen in Ryan's clips: Ryan's Madrid clay clip (serve, from behind).
- Deliver: `datasets/players/nadal/appearance.grok.json`

### Carlos Alcaraz (`alcaraz`)
- Roster: 1.83 m, 74 kg, right-handed — height rank 18 of the roster (15 cm below the tallest, 3 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: 2026 look: hair length (long, outgrown?), beard density, hairband (white? width), and whether a black arm sleeve is still worn (which arm).
- Build: 1.83 m, muscular legs; compare with Sinner.
- Pre-serve: bounce count and rhythm, any ball-to-racket tap.
- Already seen in Ryan's clips: Ryan's US Open clips: grey-fade sleeveless top, black arm sleeve, hairband.
- Deliver: `datasets/players/alcaraz/appearance.grok.json`

### Flavio Cobolli (`cobolli`)
- Roster: 1.83 m, 74 kg, right-handed — height rank 19 of the roster (15 cm below the tallest, 3 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Hair: dark and curly? length, volume on top; any headband.
- 1.83 m, compact; compare with De Minaur (same height, De Minaur slighter).
- Kit by Slam 2025-26.
- Pre-serve: the long trophy hold; bounce count.
- Already seen in Ryan's clips: Ryan's clips incl. Laver Cup (Team Europe blue).
- Deliver: `datasets/players/cobolli/appearance.grok.json`

### Alex de Minaur (`de-minaur`)
- Roster: 1.83 m, 68 kg, right-handed — height rank 20 of the roster (15 cm below the tallest, 3 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Build: 1.83 m and the lightest in the top 20 (about 68 kg): slim, light frame. Hair: dark, short; cap or not.
- Kit 2025-26 (Ryan's Laver Cup clip: Team World red).
- Pre-serve: quick routine? bounce count.
- Already seen in Ryan's clips: Ryan's Laver Cup clips (small).
- Deliver: `datasets/players/de-minaur/appearance.grok.json`

### Alejandro Davidovich Fokina (`davidovich-fokina`)
- Roster: 1.83 m, 79 kg, right-handed — height rank 21 of the roster (15 cm below the tallest, 3 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: Hair is the signature: long blond hair, how long (shoulder?), tied back or loose, the black band (headband or hair tie?), and any beard.
- 1.83 m, stocky/strong legs?
- Kit 2025-26.
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's Australian Open practice clips: long blond hair in a black band, white tee, black shorts, lime shoes.
- Deliver: `datasets/players/davidovich-fokina/appearance.grok.json`

### Learner Tien (`tien`)
- Roster: 1.80 m, 72 kg, left-handed — height rank 22 of the roster (18 cm below the tallest, 0 cm above the shortest). Verify height and weight on his ATP profile.
- **Find exactly**: He is the SHORTEST pro here (1.80 m) and left-handed: give the height gap to Zverev/Medvedev (18 cm) and his build (slight?). Hair (black, length, any style), glasses or cap?
- Skin tone hex.
- Kit 2025-26 (Ryan's clip: black shirt, neon-yellow shorts).
- Pre-serve: bounce count.
- Already seen in Ryan's clips: Ryan's practice clips (back and side view).
- Deliver: `datasets/players/tien/appearance.grok.json`

## Answer schema (one file per player)
```json
{
 "id": "zverev",
 "name": "Alexander Zverev",
 "lookChoice": {
  "kind": "recent|iconic",
  "years": "2025-26",
  "why": "..."
 },
 "heightM": 1.98,
 "weightKg": 90,
 "heightSource": "url",
 "build": {
  "frame": "lanky|slim|athletic|stocky|muscular",
  "shoulders": "narrow|average|broad",
  "limbs": "long|average|short",
  "notes": "..."
 },
 "skinHex": "#f0caa6",
 "hair": {
  "texture": "straight|wavy|curly|coily|locs|braids",
  "braids": false,
  "lengthTop": "buzz|short|medium|long|shoulder",
  "lengthSides": "buzz|short|medium|long|shoulder",
  "volume": "flat|some|big",
  "hex": "#d8b46a",
  "highlightHex": null,
  "style": "swept back over the band",
  "visibleUnderHeadwear": "sides and back"
 },
 "facialHair": {
  "kind": "none|stubble|short beard|full beard|moustache",
  "hex": null
 },
 "headwear": {
  "kind": "none|cap-forward|cap-backward|visor|headband|sweatband|bandana",
  "hex": "#f4f4f0",
  "widthCm": 4,
  "knot": "none|back|side",
  "tailsCm": 0,
  "position": "mid forehead",
  "howOften": "every match"
 },
 "accessories": [
  {
   "kind": "wristband|sleeve|necklace|sunglasses|tape",
   "side": "left|right|both",
   "hex": "#f4f4f0"
  }
 ],
 "racket": {
  "brand": "...",
  "line": "...",
  "frameHex": "#...",
  "accentHex": "#...",
  "accent2Hex": null,
  "stringHex": "#...",
  "photo": "url"
 },
 "outfits": {
  "hard": {
   "event": "US Open 2025",
   "shirt": "#...",
   "shirtSecondary": null,
   "sleeveless": false,
   "shorts": "#...",
   "socks": "#...",
   "shoes": "#...",
   "notes": ""
  },
  "clay": {
   "event": "Roland-Garros 2025",
   "...": "..."
  },
  "grass": {
   "event": "Wimbledon 2025",
   "trim": "#..."
  }
 },
 "preServe": {
  "bouncesFirst": [
   3,
   5
  ],
  "bouncesSecond": [
   4,
   6
  ],
  "bounceHand": "left|right",
  "withRacket": false,
  "steps": [
   {
    "action": "bounce the ball",
    "durationS": 1.5
   },
   {
    "action": "...",
    "durationS": 0.4
   }
  ],
  "totalS": 6,
  "video": "https://www.youtube.com/watch?v=...&t=123"
 },
 "signatureGestures": [
  "..."
 ],
 "exaggerate": [
  "the white terry band wrapped round his forehead",
  "tallest body, long arms",
  "pale blond hair"
 ],
 "confidence": "high|medium|low",
 "sources": [
  {
   "url": "...",
   "shows": "what this source shows"
  }
 ]
}
```

## Done when
- Every player above has `appearance.grok.json` with all 11 checklist items filled or marked low confidence.
- Each file has at least 3 sources, including one video timestamp for the pre-serve routine.
- Then run `python3 -I tools/grokbot/import_appearance.py` (it validates the files and writes `src/players/looks.research.js` for the game).

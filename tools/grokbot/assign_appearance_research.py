"""GROKBOT TASK: research every pro's look, build and pre-serve routine so no two characters look alike.

    python3 -I tools/grokbot/assign_appearance_research.py            # writes agents/grokbot/tasks/appearance-research.md
    python3 -I tools/grokbot/assign_appearance_research.py zverev nadal   # only these players (one task file each, too)
    python3 -I tools/grokbot/assign_appearance_research.py --print    # also print the brief, to paste into Grok

Ryan, Nov 29 2026: "write a script to assign a task for Grokbot to do for the research of the players' appearances,
and make it really specific" — Zverev's wrapped forehead band, real height differences (Tien is not Zverev's height),
real hair (not everyone has braids; Shelton's curls), the most recent or most iconic look (Nadal: the bandana), and the
pre-serve gestures (Nadal's nose / ear / hair routine) and ball bounces.

The brief is built from the roster (height, weight, hand from src/serve/motion/roster-serves.js) and the per-player
questions below. Grokbot answers with one JSON file per player in datasets/players/<id>/appearance.grok.json, in the
schema at the end of the brief; tools/grokbot/import_appearance.py turns those into src/players/looks.research.js.
"""
import json, os, re, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(ROOT, "agents/grokbot/tasks")

# What to find out for each pro, beyond the common checklist. Questions, not facts: Grokbot confirms or corrects each
# one with sources. "seen" = what Ryan's own clips already show (keep unless a newer source contradicts it).
ASK = {
    "zverev": {
        "focus": "The band he wraps around his forehead is THE signature (Ryan). Identify it exactly: an elastic terry sweatband, "
                 "a thin headband, or a tied cloth wrap? Width in cm, colour(s) at each 2025-26 Slam, does it sit on the forehead "
                 "or the hairline, are there loose ends or a knot (where), and is the hair pushed up over it.",
        "also": ["He is the tallest (1.98 m, tied with Medvedev): long legs, long arms; is he broader through the shoulders than "
                 "Medvedev? Rank the two by build.", "Hair: colour (light blond?) and length on top vs sides in 2026.",
                 "Pre-serve: number of bounces on 1st and 2nd serve, bounce hand, any racket tap or sleeve pull."],
        "seen": "Ryan's back-view practice clips: tall, long arms; navy/white kit."},
    "sinner": {
        "focus": "The cap: model shape (deep crown, long brim?), worn forward, colour per 2025-26 Slam; how much ginger curl shows "
                 "under it at the sides and back (volume, colour hex).",
        "also": ["Skin: very fair, freckles? (hex).", "Build: 1.91 m, slim; how slim compared with Zverev and Medvedev.",
                 "Pre-serve: bounces (count, hand), ball under the racket, sleeve or cap touch."],
        "seen": "Ryan's clips: cap on, curls out the sides; serves from behind (clips used in game)."},
    "alcaraz": {
        "focus": "2026 look: hair length (long, outgrown?), beard density, hairband (white? width), and whether a black arm sleeve "
                 "is still worn (which arm).",
        "also": ["Build: 1.83 m, muscular legs; compare with Sinner.", "Pre-serve: bounce count and rhythm, any ball-to-racket tap."],
        "seen": "Ryan's US Open clips: grey-fade sleeveless top, black arm sleeve, hairband."},
    "shelton": {
        "focus": "Hair: texture (curly / coily / waves), length on top and sides, any colour or bleached tips, fade or not; "
                 "skin tone hex from recent match photos. NO braids unless a 2025-26 photo shows them.",
        "also": ["Left-handed, 1.93 m, powerful build: shoulder width vs Fritz and Zverev.",
                 "Headwear: none, headband or cap in 2025-26?", "Signature gesture: the 'hang up the phone' celebration "
                 "(which hand, how long).", "Pre-serve: bounce count, quick or slow."],
        "seen": "Ryan's clips: bright kit, serves from behind (left-handed)."},
    "medvedev": {
        "focus": "Build is the signature: 1.98 m, very lanky and thin, narrow chest, long limbs. Give shoulder-width and limb "
                 "proportions compared with Zverev (same height).",
        "also": ["Hair: brown, short, how styled in 2026.", "Pre-serve: long routine? bounce count, towel, does he hold the "
                 "ball to his racket.", "Kit 2025-26 (Ryan's Indian Wells clip: navy shirt, black shorts with a blue stripe)."],
        "seen": "Ryan's Indian Wells clips (ad and deuce side)."},
    "cobolli": {
        "focus": "Hair: dark and curly? length, volume on top; any headband.",
        "also": ["1.83 m, compact; compare with De Minaur (same height, De Minaur slighter).", "Kit by Slam 2025-26.",
                 "Pre-serve: the long trophy hold; bounce count."],
        "seen": "Ryan's clips incl. Laver Cup (Team Europe blue)."},
    "fils": {
        "focus": "Arm sleeves: one arm or both, colour, length (wrist to bicep?); hair: style, colour (any bleached top?), length.",
        "also": ["1.85 m, explosive build.", "Skin tone hex.", "Pre-serve: bounce count; any celebration signature."],
        "seen": "Ryan's clay clip: red shirt, navy shorts, white sleeves on both arms."},
    "tiafoe": {
        "focus": "Hair in 2025-26 (short, twists, high top?) and whether he wears a headband (colour); NO braids unless shown.",
        "also": ["1.88 m, solid build.", "Skin tone hex.", "Showman mannerisms: crowd pumping, celebration.",
                 "Pre-serve: bounce count."],
        "seen": "Ryan's clips (1st and 2nd serve, from behind)."},
    "de-minaur": {
        "focus": "Build: 1.83 m and the lightest in the top 20 (about 68 kg): slim, light frame. Hair: dark, short; cap or not.",
        "also": ["Kit 2025-26 (Ryan's Laver Cup clip: Team World red).", "Pre-serve: quick routine? bounce count."],
        "seen": "Ryan's Laver Cup clips (small)."},
    "jodar": {
        "focus": "Young Spaniard, 1.91 m and light (about 70 kg): tall and thin. Hair colour/length, any headband or cap.",
        "also": ["Kit 2025-26 (Ryan's ATP Finals clip: pink shirt, white shorts).", "Pre-serve: bounce count."],
        "seen": "Ryan's ATP Finals clips."},
    "djokovic": {
        "focus": "Pre-serve is the signature: how many bounces (typical range on 1st and 2nd serve, the long ones), bounce hand, "
                 "the pause with the ball held on the racket strings, any sleeve wipe.",
        "also": ["Hair: short, slicked; greying in 2025-26?", "1.88 m, very lean and flexible.", "Kit 2025-26 colours by Slam."],
        "seen": "Ryan's clips (1st and 2nd serve)."},
    "fritz": {
        "focus": "Headband: white? width, worn every match? Sleeveless tops: which events.",
        "also": ["1.96 m, broad; compare with Zverev (1.98) and Medvedev (1.98).", "Hair: light brown, length.",
                 "Pre-serve: bounce count."],
        "seen": "Ryan's Indian Wells clip: black sleeveless top, black shorts, white headband."},
    "auger-aliassime": {
        "focus": "Hair (short? fade?), headband or not, wristbands (colour, one or both).",
        "also": ["1.93 m, athletic; skin tone hex.", "Kit 2025-26 by Slam.", "Pre-serve: bounce count."],
        "seen": "Ryan's US Open clip: lilac top, black shorts, purple wristbands."},
    "paul": {
        "focus": "Cap: worn backwards? colour; hair under it (length, colour).",
        "also": ["1.85 m.", "Kit 2025-26.", "Pre-serve: bounce count."],
        "seen": "Ryan's US Open practice clip: white cap backwards, black shirt, white shorts."},
    "lehecka": {
        "focus": "Hair (colour, length, style), headwear if any; anything that sets him apart from Mensik (also Czech).",
        "also": ["1.85 m.", "Kit 2025-26.", "Pre-serve: bounce count."],
        "seen": "Ryan's clips: light-blue shirt (US Open), navy shirt and khaki shorts (Indian Wells)."},
    "mensik": {
        "focus": "Cap (forwards or backwards, colour), hair; 1.93 m and broad.",
        "also": ["Kit 2025-26.", "Pre-serve: bounce count."],
        "seen": "Ryan's Laver Cup clip: white cap, Team Europe blue."},
    "davidovich-fokina": {
        "focus": "Hair is the signature: long blond hair, how long (shoulder?), tied back or loose, the black band (headband or "
                 "hair tie?), and any beard.",
        "also": ["1.83 m, stocky/strong legs?", "Kit 2025-26.", "Pre-serve: bounce count."],
        "seen": "Ryan's Australian Open practice clips: long blond hair in a black band, white tee, black shorts, lime shoes."},
    "nakashima": {
        "focus": "Cap (worn forwards? colour) and hair under it; any visor.",
        "also": ["1.88 m, slim.", "Skin tone hex.", "Kit 2025-26.", "Pre-serve: platform stance; bounce count."],
        "seen": "Ryan's Indian Wells practice reel: white cap."},
    "tien": {
        "focus": "He is the SHORTEST pro here (1.80 m) and left-handed: give the height gap to Zverev/Medvedev (18 cm) and his "
                 "build (slight?). Hair (black, length, any style), glasses or cap?",
        "also": ["Skin tone hex.", "Kit 2025-26 (Ryan's clip: black shirt, neon-yellow shorts).", "Pre-serve: bounce count."],
        "seen": "Ryan's practice clips (back and side view)."},
    "federer": {
        "focus": "Pick his MOST ICONIC look and say which years: the white headband with medium-length hair (and the 2003-06 "
                 "ponytail era?); the hair flick behind the ear before serving; RF all-white at Wimbledon, the cardigan/jacket walk-on.",
        "also": ["1.85 m, smooth athletic build.", "Pre-serve: bounce count (few), the ball held against the racket, "
                 "the hair flick (which hand, how often)."],
        "seen": "Ryan's clips: back-view slow motion, Cincinnati 2nd serve (navy)."},
    "nadal": {
        "focus": "Pick his MOST ICONIC look (Ryan: the bandana/headband): bandana colour per era, tied at the back with tails "
                 "(tail length), hair under it (not thick: how long, how it sits), sleeveless tops + capri shorts era vs later "
                 "kit — say which era to use and why. The full pre-serve ritual IN ORDER with rough timing: tugging the shorts "
                 "at the back, touching left shoulder, right shoulder, nose, hair behind the left ear, nose, hair behind the right "
                 "ear, wiping/licking the fingers (Ryan), how many ball bounces and with which hand, and the water bottles.",
        "also": ["1.85 m, very muscular arms (left-handed).", "Skin tone hex (tanned).", "Give a YouTube link + timestamp for "
                 "one full ritual so the Animator can time it frame by frame."],
        "seen": "Ryan's Madrid clay clip (serve, from behind)."},
    "kyrgios": {
        "focus": "Cap worn backwards (colour), headphones on the walk-on, beard or stubble, hair; the underarm serve.",
        "also": ["1.93 m, broad shoulders.", "Skin tone hex.", "Kit (red/black?).", "Pre-serve: very quick routine — how "
                 "many bounces?"],
        "seen": "Ryan's clips (small wide shots)."},
}

COMMON = """For EVERY player, find and report (one value each, with a source):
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
"""

SCHEMA = {
    "id": "zverev", "name": "Alexander Zverev", "lookChoice": {"kind": "recent|iconic", "years": "2025-26", "why": "..."},
    "heightM": 1.98, "weightKg": 90, "heightSource": "url",
    "build": {"frame": "lanky|slim|athletic|stocky|muscular", "shoulders": "narrow|average|broad", "limbs": "long|average|short", "notes": "..."},
    "skinHex": "#f0caa6",
    "hair": {"texture": "straight|wavy|curly|coily|locs|braids", "braids": False, "lengthTop": "buzz|short|medium|long|shoulder",
             "lengthSides": "buzz|short|medium|long|shoulder", "volume": "flat|some|big", "hex": "#d8b46a", "highlightHex": None,
             "style": "swept back over the band", "visibleUnderHeadwear": "sides and back"},
    "facialHair": {"kind": "none|stubble|short beard|full beard|moustache", "hex": None},
    "headwear": {"kind": "none|cap-forward|cap-backward|visor|headband|sweatband|bandana", "hex": "#f4f4f0", "widthCm": 4,
                 "knot": "none|back|side", "tailsCm": 0, "position": "mid forehead", "howOften": "every match"},
    "accessories": [{"kind": "wristband|sleeve|necklace|sunglasses|tape", "side": "left|right|both", "hex": "#f4f4f0"}],
    "racket": {"brand": "...", "line": "...", "frameHex": "#...", "accentHex": "#...", "accent2Hex": None, "stringHex": "#...", "photo": "url"},
    "outfits": {"hard": {"event": "US Open 2025", "shirt": "#...", "shirtSecondary": None, "sleeveless": False, "shorts": "#...",
                         "socks": "#...", "shoes": "#...", "notes": ""},
                "clay": {"event": "Roland-Garros 2025", "...": "..."}, "grass": {"event": "Wimbledon 2025", "trim": "#..."}},
    "preServe": {"bouncesFirst": [3, 5], "bouncesSecond": [4, 6], "bounceHand": "left|right", "withRacket": False,
                 "steps": [{"action": "bounce the ball", "durationS": 1.5}, {"action": "...", "durationS": 0.4}],
                 "totalS": 6, "video": "https://www.youtube.com/watch?v=...&t=123"},
    "signatureGestures": ["..."],
    "exaggerate": ["the white terry band wrapped round his forehead", "tallest body, long arms", "pale blond hair"],
    "confidence": "high|medium|low",
    "sources": [{"url": "...", "shows": "what this source shows"}],
}


def roster():
    s = open(os.path.join(ROOT, "src/serve/motion/roster-serves.js")).read()
    out = []
    for m in re.finditer(r'id: "([a-z-]+)", name: "([^"]+)", hand: "([LR])",\s*heightM: ([0-9.]+), weightKg: ([0-9.]+)', s):
        out.append({"id": m.group(1), "name": m.group(2), "hand": m.group(3), "h": float(m.group(4)), "w": float(m.group(5))})
    if not out:   # fall back to the ids we ask about
        out = [{"id": k, "name": k, "hand": "?", "h": 0, "w": 0} for k in ASK]
    return out


def player_block(p, rank, tallest, shortest):
    a = ASK.get(p["id"], {"focus": "Signature look and build.", "also": [], "seen": "-"})
    rel = f"{p['h']:.2f} m, {p['w']:.0f} kg, {'left' if p['hand'] == 'L' else 'right'}-handed — height rank {rank} of the roster " \
          f"({(tallest - p['h']) * 100:.0f} cm below the tallest, {(p['h'] - shortest) * 100:.0f} cm above the shortest)."
    lines = [f"### {p['name']} (`{p['id']}`)", f"- Roster: {rel} Verify height and weight on his ATP profile.",
             f"- **Find exactly**: {a['focus']}"]
    lines += [f"- {x}" for x in a.get("also", [])]
    lines.append(f"- Already seen in Ryan's clips: {a.get('seen', '-')}")
    lines.append(f"- Deliver: `datasets/players/{p['id']}/appearance.grok.json`")
    return "\n".join(lines)


def brief(players):
    ps = sorted(players, key=lambda p: -p["h"])
    tallest, shortest = ps[0]["h"], ps[-1]["h"]
    rank = {p["id"]: k + 1 for k, p in enumerate(ps)}
    today = datetime.date.today().isoformat()
    head = f"""# Grokbot task: appearance research for every Tennis101 pro
Assigned {today} by Ryan (CEO). Owner: Grokbot. Reviewer: Appearance Scout + Player Artist.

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
{COMMON}
## Roster by height (tallest first) — the height contrast must survive into the game
""" + "\n".join(f"{rank[p['id']]:2d}. {p['name']} — {p['h']:.2f} m, {p['w']:.0f} kg" for p in ps) + "\n\n## Player by player\n\n"
    body = "\n\n".join(player_block(p, rank[p["id"]], tallest, shortest) for p in ps)
    tail = "\n\n## Answer schema (one file per player)\n```json\n" + json.dumps(SCHEMA, indent=1) + "\n```\n\n" \
           "## Done when\n- Every player above has `appearance.grok.json` with all 11 checklist items filled or marked low confidence.\n" \
           "- Each file has at least 3 sources, including one video timestamp for the pre-serve routine.\n" \
           "- Then run `python3 -I tools/grokbot/import_appearance.py` (it validates the files and writes " \
           "`src/players/looks.research.js` for the game).\n"
    return head + body + tail


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    players = roster()
    if args:
        players = [p for p in players if p["id"] in args] or players
    os.makedirs(OUT_DIR, exist_ok=True)
    text = brief(players)
    ps = sorted(roster(), key=lambda p: -p["h"]); tallest, shortest = ps[0]["h"], ps[-1]["h"]
    rank_of = {p["id"]: k + 1 for k, p in enumerate(ps)}
    path = os.path.join(OUT_DIR, "appearance-research.md" if not args else f"appearance-{'-'.join(args)}.md")
    open(path, "w").write(text)
    if not args:
        for p in players:   # one small file per player too, for one-at-a-time runs
            open(os.path.join(OUT_DIR, f"appearance-{p['id']}.md"), "w").write(
                 f"# Grokbot: appearance research — {p['name']}\nRead `appearance-research.md` (rules, checklist, schema) and do "
                 f"this player only.\n\n" + player_block(p, rank_of[p["id"]], tallest, shortest) + "\n")
    print(f"wrote {os.path.relpath(path, ROOT)} ({len(players)} players)")
    if "--print" in sys.argv:
        print(text)


if __name__ == "__main__":
    main()

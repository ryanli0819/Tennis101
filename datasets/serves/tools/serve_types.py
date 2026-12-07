#!/usr/bin/env python3 -I
"""Serve types per pro (Ryan, Dec 6: "make each pro's serves different": kick, slice, flat).

One table, two outputs:
  datasets/players/<id>/serve.json   the sourced data for each of the 22 roster pros (read this)
  src/serve/serve-types.js           window.SERVE_TYPES, what index.html uses (generated: never edit by hand)

Run:  python3 -I datasets/serves/tools/serve_types.py

Rules (CLAUDE.md, agents/README.md): every number has a label (MEASURED, SOURCED, ESTIMATED, GAME-DESIGN) and a
source, or is null with the reason. Nothing here is made up: where no public source gave a number, it is null and
the game falls back to the body-based serve speed it already had (bodyStats + POWER, labelled in index.html).

What the public sources give, and what they don't (searched Dec 6, 2026):
  - Average 1st / 2nd serve speeds: yes for 15 of 22 pros (tournament radar data, quoted below with the event).
  - Spin (rpm) per player: no public per-player serve spin was found (ATP / Tennis TV publish forehand spin only).
    Only Nadal has one secondary figure. Every other spin value is null.
  - Serve-type mix (share of flat / slice / kick): no public source counts it per player (the Match Charting
    Project charts direction: wide / body / T, not spin type). The mix is GAME-DESIGN, built by a written rule from
    the sourced speeds (a 2nd serve close to the 1st in speed cannot be a big kick) and handedness, plus Ryan's
    two calls (Nadal: kick and slice; Kyrgios: barely kicks). The rule is `mix_for` below.
"""
import json, os, statistics

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
MPH = 1.609344

# ---------------------------------------------------------------- sources
SRC = {
    "TC": {"title": "Tennis Creative, 'Fastest tennis serves ever recorded' (table 'How fast do ATP top 10 players serve?', "
                    "averages from Tennis Abstract data; fastest-vs-average table)",
           "url": "https://tenniscreative.com/fastest-tennis-serve/", "date": "2026-09-06", "read": "2026-12-06"},
    "TMR": {"title": "Too Many Rackets, 'Average tennis serve speeds - ATP and WTA tours' (2022 Australian Open organiser "
                     "data; footnoted players use their last Slam: Djokovic 2021 US Open, Alcaraz and Kyrgios 2022 US Open, "
                     "Federer 2021 Wimbledon)",
            "url": "https://toomanyrackets.com/average-serve-speeds-in-tennis/", "date": "2026-08-23", "read": "2026-12-06"},
    "ATP25": {"title": "ATP Tour, 'It all adds up: Mpetshi Perricard's serve sizzles above all others in tennis' "
                       "(2025 season, fastest average 1st and 2nd serve, top 5 each)",
              "url": "https://www.atptour.com/en/news/scorecards-mpetshi-perricard-first-serve-speed", "date": "2026-01-18", "read": "2026-12-06"},
    "AO22F": {"title": "Wikipedia, '2022 Australian Open - Men's singles final' (match statistics table)",
              "url": "https://en.wikipedia.org/wiki/2022_Australian_Open_%E2%80%93_Men%27s_singles_final", "read": "2026-12-06"},
    "AO24F": {"title": "Wikipedia, '2024 Australian Open - Men's singles final' (match statistics table)",
              "url": "https://en.wikipedia.org/wiki/2024_Australian_Open_%E2%80%93_Men%27s_singles_final", "read": "2026-12-06"},
    "AO17F": {"title": "Wikipedia, '2017 Australian Open - Men's singles final' (match statistics table)",
              "url": "https://en.wikipedia.org/wiki/2017_Australian_Open_%E2%80%93_Men%27s_singles_final", "read": "2026-12-06"},
    "WIKIFAST": {"title": "Wikipedia, 'Fastest recorded tennis serves' (men's table)",
                 "url": "https://en.wikipedia.org/wiki/Fastest_recorded_tennis_serves", "read": "2026-12-06"},
    "TA_FILS": {"title": "Tennis Abstract (Jeff Sackmann), 'The second-serve woes of Arthur Fils' (2024 US Open speeds)",
                "url": "https://www.tennisabstract.com/blog/2025/02/04/the-second-serve-woes-of-arthur-fils/", "date": "2025-02-04", "read": "2026-12-06"},
    "CONV14": {"title": "The Conversation (Georgia Giblin), 'Smashing success: the science behind Kyrgios' serve'",
               "url": "https://theconversation.com/smashing-success-the-science-behind-kyrgios-serve-28709", "date": "2014-07-02", "read": "2026-12-06"},
    "538": {"title": "FiveThirtyEight, 'Rafael Nadal is playing mind games with you' (quoted from a web-search summary on "
                     "2026-12-06; the page itself now redirects, so the figure could not be re-read: low confidence)",
            "url": "https://fivethirtyeight.com/features/rafael-nadal-is-playing-mind-games-with-you", "read": "2026-12-06 (summary only)"},
    "BGT_FOOT": {"title": "Brain Game Tennis (Craig O'Shannessy), '2024 US Open serve analysis: which is better, foot back or "
                          "foot up?' (free intro names Federer and Djokovic foot back, Murray and Nadal foot up; the full "
                          "per-player list is paywalled)",
                 "url": "https://braingametennis.com/2024-us-open-serve-analysis-which-is-better-foot-back-or-foot-up/", "date": "2024-10-01", "read": "2026-12-06"},
    "CROSS_KICK": {"title": "R. Cross, 'The kick serve in tennis' (Sports Technology, 2011): a kick serve spins at about "
                            "4000 rpm, mostly sidespin; at 80 mph it bounces to about 1.4 m whatever the spin and angle",
                   "url": "https://www.researchgate.net/publication/254368803_The_kick_serve_in_tennis", "read": "2026-12-06 (abstract / summary)"},
    "YANDELL": {"title": "John Yandell, 'Ball spin in pro tennis' (tennisplayer.net high-speed video study, 1990s): average "
                         "2nd-serve spin about 4600 rpm (Sampras) and 4650 rpm (Agassi)",
                "url": "https://media.tennisplayer.net/members/mystheavyball/john_yandell/Spintest/spin_test.html", "read": "2026-12-06 (summary)"},
    "TN_SLICE": {"title": "tennisnet (Marco Kuehn), 'The slice serve - as sure as Nadal's title win in Paris': a slice is 'a "
                          "little slower', turns to the side and stays flat after the bounce; lefties' wide slice",
                 "url": "https://www.tennisnet.com/en/news/the-slice-serve-as-sure-as-nadal-s-title-win-in-paris", "date": "2020-10-30", "read": "2026-12-06"},
    "MOTION": {"title": "Tennis101 serve capture (src/serve/motion/MOTION_NOTES.md, Nov 1, 2026: Alcaraz's feet come "
                        "together by the trophy, pinpoint stance confirmed from Ryan's clips)", "url": "src/serve/motion/MOTION_NOTES.md"},
    "STYLE": {"title": "Tennis101 watch-tennis-video notes, datasets/players/<id>/style.json (watched frame by frame)", "url": "datasets/players/<id>/style.json"},
    "LOOKS": {"title": "Tennis101 Appearance Scout, datasets/players/<id>/appearance.json", "url": "datasets/players/<id>/appearance.json"},
    "RYAN": {"title": "Ryan, Dec 6, 2026 (game design request): Nadal = kick and slice, drastic direction change and kick; "
                      "Kyrgios = barely kicks, very fast flat serves that bounce very low", "url": None},
}

def kmh(mph): return round(mph * MPH, 1)

# ---------------------------------------------------------------- per-player sourced values (km/h)
# each speed: (value_kmh, source_key, note). mph sources are converted (1 mph = 1.609344 km/h) and say so.
P = {
  "sinner":   {"lefty": False, "v1": [(kmh(118.1), "TC", "118.1 mph"), (187, "TMR", "2022 AO"), (196, "AO24F", "2024 AO final")],
                                "v2": [(kmh(94.5), "TC", "94.5 mph"), (151, "TMR", "2022 AO"), (159, "AO24F", "2024 AO final"), (kmh(91), "TA_FILS", "91 mph, 2024 US Open")],
               "fast": (kmh(139), "TC", "139 mph, 'verified from official tournament data'")},
  "alcaraz":  {"lefty": False, "v1": [(kmh(115.1), "TC", "115.1 mph"), (177, "TMR", "2022 US Open")],
                                "v2": [(kmh(96.9), "TC", "96.9 mph"), (151, "TMR", "2022 US Open")],
               "fast": (kmh(136), "TC", "136+ mph")},
  "zverev":   {"lefty": False, "v1": [(kmh(125.9), "TC", "125.9 mph"), (186, "TMR", "2022 AO"), (kmh(128.8), "ATP25", "128.8 mph, 2025 season, 4th on tour")],
                                "v2": [(kmh(101.4), "TC", "101.4 mph"), (142, "TMR", "2022 AO")],
               "fast": (236.6, "WIKIFAST", "2021 Indian Wells")},
  "djokovic": {"lefty": False, "v1": [(kmh(114.9), "TC", "114.9 mph"), (186, "TMR", "2021 US Open")],
                                "v2": [(kmh(93.7), "TC", "93.7 mph"), (148, "TMR", "2021 US Open")],
               "fast": (kmh(136), "TC", "136 mph, 2009 Madrid")},
  "fritz":    {"lefty": False, "v1": [(kmh(119.6), "TC", "119.6 mph"), (193, "TMR", "2022 AO")],
                                "v2": [(kmh(94.5), "TC", "94.5 mph"), (157, "TMR", "2022 AO")],
               "fast": (236.6, "WIKIFAST", "2020 US Open")},
  "de-minaur": {"lefty": False, "v1": [(kmh(113.3), "TC", "113.3 mph")], "v2": [(kmh(91.8), "TC", "91.8 mph")], "fast": None},
  "medvedev": {"lefty": False, "v1": [(kmh(118.3), "TC", "118.3 mph"), (195, "TMR", "2022 AO"), (192, "AO22F", "2022 AO final"), (193, "AO24F", "2024 AO final")],
                                "v2": [(kmh(94.2), "TC", "94.2 mph"), (153, "TMR", "2022 AO"), (140, "AO22F", "2022 AO final"), (151, "AO24F", "2024 AO final")],
               "fast": (214, "AO22F", "fastest in the 2022 AO final")},
  "shelton":  {"lefty": True,  "v1": [(kmh(117.5), "TC", "117.5 mph")],
                                "v2": [(kmh(103.1), "TC", "103.1 mph"), (kmh(107.8), "ATP25", "107.8 mph, 2025 season, 5th on tour")],
               "fast": (241.4, "TC", "150 mph, 2025 Indian Wells")},
  "tiafoe":   {"lefty": False, "v1": [], "v2": [], "fast": (237.0, "WIKIFAST", "2018 Estoril final")},
  "paul":     {"lefty": False, "v1": [], "v2": [], "fast": None},
  "auger-aliassime": {"lefty": False, "v1": [(kmh(119.9), "TC", "119.9 mph"), (198, "TMR", "2022 AO")],
                                       "v2": [(kmh(101.2), "TC", "101.2 mph"), (166, "TMR", "2022 AO")], "fast": None},
  "mensik":   {"lefty": False, "v1": [(kmh(128.6), "ATP25", "128.6 mph, 2025 season, 5th on tour")], "v2": [], "fast": None},
  "lehecka":  {"lefty": False, "v1": [], "v2": [], "fast": None},
  "fils":     {"lefty": False, "v1": [], "v2": [(kmh(91), "TA_FILS", "'at the same speed' as Sinner's 91 mph, 2024 US Open")], "fast": None},
  "cobolli":  {"lefty": False, "v1": [(kmh(109.3), "TC", "109.3 mph")], "v2": [(kmh(86.5), "TC", "86.5 mph")], "fast": None},
  "davidovich-fokina": {"lefty": False, "v1": [], "v2": [], "fast": None},
  "nakashima": {"lefty": False, "v1": [], "v2": [], "fast": None},
  "tien":     {"lefty": True,  "v1": [], "v2": [], "fast": None},
  "jodar":    {"lefty": False, "v1": [], "v2": [], "fast": None},
  "kyrgios":  {"lefty": False, "v1": [(kmh(121.2), "TC", "121.2 mph"), (196, "TMR", "2022 US Open")],
                                "v2": [(kmh(101.7), "TC", "101.7 mph"), (164, "TMR", "2022 US Open")],
               "fast": (kmh(143), "TC", "143 mph; also a 143 mph SECOND serve at 2019 Wimbledon (same page)")},
  "nadal":    {"lefty": True,  "v1": [(kmh(112.2), "TC", "112.2 mph"), (187, "TMR", "2022 AO"), (187, "AO22F", "2022 AO final"), (177, "AO17F", "2017 AO final")],
                                "v2": [(kmh(92.5), "TC", "92.5 mph"), (162, "TMR", "2022 AO"), (159, "AO22F", "2022 AO final"), (150, "AO17F", "2017 AO final")],
               "fast": (kmh(135), "TC", "135 mph, 2010 US Open")},
  "federer":  {"lefty": False, "v1": [(kmh(115.4), "TC", "115.4 mph"), (182, "TMR", "2021 Wimbledon"), (185, "AO17F", "2017 AO final")],
                                "v2": [(kmh(96.3), "TC", "96.3 mph"), (154, "TMR", "2021 Wimbledon"), (147, "AO17F", "2017 AO final")],
               "fast": (230.0, "TC", "143 mph, 2010 Halle")},
}

NO_SPEED = ("no public average found (searched ATP 2025 season leaders (top 5 only), Wikipedia Slam-final statistics, "
            "Tennis Abstract, Tennis Creative, Too Many Rackets on 2026-12-06); the game keeps its body-based serve speed "
            "(bodyStats + POWER in index.html)")

# ---------------------------------------------------------------- form (toss, stance, motion)
FORM = {
  "alcaraz": {"stance": ("pinpoint", "MEASURED", "MOTION")},
  "nadal": {"stance": ("pinpoint (back foot comes up)", "SOURCED", "BGT_FOOT")},
  "federer": {"stance": ("platform (back foot stays back)", "SOURCED", "BGT_FOOT")},
  "djokovic": {"stance": ("platform (back foot stays back)", "SOURCED", "BGT_FOOT")},
  "kyrgios": {"toss": ("low toss, very quick and compact motion", "SOURCED", "LOOKS")},
  "shelton": {"toss": ("right (tossing) arm straight up, high toss", "MEASURED", "STYLE"),
              "motion": ("very deep knee bend at the trophy, racket dropped behind the back; jumps up and into the court", "MEASURED", "STYLE")},
}

# ---------------------------------------------------------------- the GAME-DESIGN mix rule
def mix_for(pid, v1, v2, lefty):
    """Share of flat / slice / kick on 1st and 2nd serves. GAME-DESIGN, by rule:
    1st: base flat .50 / slice .35 / kick .15; a fast 1st serve (>= 195 km/h) is flatter (+.10 flat), a slow one
         (<= 182) slices and kicks more (-.15 flat); a left-hander slices more (+.15 slice) (TN_SLICE: the lefty's wide slice).
    2nd: ratio r = v2 / v1. The slower the 2nd serve against the 1st, the more it is a kick (spin, not pace):
         kick = clamp(.75 - (r - .80) * 4, .30, .90); the rest is 70 % slice / 30 % flat (lefty: 85 % slice).
    Unknown speeds: r = .80 (the tour ratio in TC: 95.8 / 117.2 mph = .82)."""
    f = {"flat": .50, "slice": .35, "kick": .15}
    if v1 and v1 >= 195: f["flat"] += .10; f["slice"] -= .05; f["kick"] -= .05
    if v1 and v1 <= 182: f["flat"] -= .15; f["slice"] += .10; f["kick"] += .05
    if lefty: f["slice"] += .15; f["flat"] -= .15
    r = (v2 / v1) if (v1 and v2) else .80
    k = min(.90, max(.30, .75 - (r - .80) * 4))
    sl = .85 if lefty else .70
    s = {"kick": k, "slice": (1 - k) * sl, "flat": (1 - k) * (1 - sl)}
    why = "rule (see mix_for)"
    if pid == "nadal":   # RYAN: kick and slice specialist; TN_SLICE / 538: the lefty slice is his weapon
        f = {"flat": .15, "slice": .55, "kick": .30}; s = {"flat": 0, "slice": .40, "kick": .60}; why = "Ryan's call (RYAN), lefty slice (TN_SLICE)"
    if pid == "kyrgios": # RYAN: barely kicks; TC / TMR: one of the fastest 2nd serves on record (r = .84)
        f = {"flat": .70, "slice": .25, "kick": .05}; s = {"flat": .45, "slice": .45, "kick": .10}; why = "Ryan's call (RYAN), fast 2nd serve (TC, TMR)"
    rnd = lambda d: {k2: round(v, 2) for k2, v in d.items()}
    return rnd(f), rnd(s), why, round(r, 3)

# GAME-DESIGN per-pro spin and bounce factors (Ryan's two calls); everyone else 1.0
SPIN_K = {"nadal": 1.6}            # side break of his slice and kick (Ryan: "drastic" from the receiver's view)
FLAT_LOW = {"kyrgios": 0.8}        # his flat serve's bounce height × this (Ryan: "bounce very low after landing")

# GAME-DESIGN serve capability (Ryan, Dec 6: "the players that do kick serve a lot will have more potential power/capability
# to perform a kick serve"): how much he uses each type (60 % weight on his 1st-serve mix, 40 % on his 2nd), divided by his
# most-used type. 1.0 = his best serve; near 0 = one he almost never hits. index.html turns it into speed, spin and accuracy.
def capability(first, second):
    use = {k: .6 * first[k] + .4 * second[k] for k in ("flat", "slice", "kick")}
    best = max(use.values()) or 1
    return {k: round(v / best, 2) for k, v in use.items()}

def mean(vals): return round(statistics.mean(v for v, _, _ in vals), 1) if vals else None

def speed_block(vals, what):
    if not vals: return {"value": None, "label": None, "reason": NO_SPEED}
    return {"value": mean(vals), "unit": "km/h", "label": "GAME-DESIGN",
            "rule": f"mean of the SOURCED {what} averages below (different events and years, so they differ)",
            "sourced": [{"value": v, "unit": "km/h", "label": "SOURCED", "source": s, "note": n} for v, s, n in vals]}

def main():
    out_js = {}
    for pid, d in P.items():
        v1, v2 = mean(d["v1"]), mean(d["v2"])
        first, second, why, r = mix_for(pid, v1, v2, d["lefty"])
        used = sorted({s for v, s, n in d["v1"] + d["v2"]} | ({d["fast"][1]} if d["fast"] else set()))
        form = FORM.get(pid, {})
        fdesc = lambda key: ({"value": form[key][0], "label": form[key][1], "source": form[key][2]} if key in form
                             else {"value": None, "reason": "no public source describes it; the in-game motion is his own clip (src/serve/motion/)"})
        if pid in ("nadal", "kyrgios"): used += ["RYAN"]
        for key in form: used.append(form[key][2])
        doc = {
            "_about": "Serve types for this pro. Generated by datasets/serves/tools/serve_types.py (edit the table there, not this file).",
            "player": pid, "lefty": d["lefty"], "handednessSource": "src/players/handedness.js (ATP 'Plays:')",
            "speed": {"first": speed_block(d["v1"], "1st-serve"), "second": speed_block(d["v2"], "2nd-serve"),
                      "fastest": ({"value": d["fast"][0], "unit": "km/h", "label": "SOURCED", "source": d["fast"][1], "note": d["fast"][2]}
                                  if d["fast"] else {"value": None, "reason": "not found in the sources searched"}),
                      "ratio2to1": {"value": r, "label": "GAME-DESIGN" if (v1 and v2) else "ESTIMATED",
                                    "rule": "v2 / v1 of the means above" if (v1 and v2) else "tour ratio (TC: 95.8 / 117.2 mph = .82, rounded to .80)"}},
            "mix": {"first": first, "second": second, "label": "GAME-DESIGN", "basis": why,
                    "reason": "no public source counts serve types per player (the Match Charting Project charts direction, not spin)"},
            "capability": dict(capability(first, second), label="GAME-DESIGN",
                               rule="(0.6 x 1st-serve share + 0.4 x 2nd-serve share) / his most-used type; follows the mix above",
                               effect="index.html SERVE_CAP: a weak type is up to 8 % slower, has up to 35 % less break and jump, and up to 40 % more scatter and 60 % more net faults"),
            "spin": {"rpm": ({"second": 4000, "label": "SOURCED", "source": "538", "note": "2nd serve 'roughly 4,000 rpm', low confidence (see source)"}
                             if pid == "nadal" else {"value": None, "reason": "no public per-player serve spin (Hawk-Eye/ATP publish forehand spin only)"}),
                     "sideBreakK": {"value": SPIN_K.get(pid, 1.0), "label": "GAME-DESIGN", "source": "RYAN" if pid in SPIN_K else None},
                     "flatBounceK": {"value": FLAT_LOW.get(pid, 1.0), "label": "GAME-DESIGN", "source": "RYAN" if pid in FLAT_LOW else None}},
            "form": {"stance": fdesc("stance"), "toss": fdesc("toss"), "motion": fdesc("motion"),
                     "tossByType": {"label": "GAME-DESIGN", "source": "CROSS_KICK / TN_SLICE (coaching consensus)",
                                    "flat": "in front, into the court", "slice": "out to the racket side", "kick": "further back, over the head"}},
            "sources": {k: SRC[k] for k in sorted(set(used)) if k in SRC},
        }
        path = os.path.join(ROOT, "datasets", "players", pid, "serve.json")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w") as fh: json.dump(doc, fh, indent=2, ensure_ascii=False); fh.write("\n")
        out_js[pid] = {"v1": v1, "v2": v2, "mix": {"first": first, "second": second}, "cap": capability(first, second), "spinK": SPIN_K.get(pid, 1.0), "flatLow": FLAT_LOW.get(pid, 1.0)}
    js = ("// GENERATED by datasets/serves/tools/serve_types.py from datasets/players/<id>/serve.json. Never edit by hand.\n"
          "// v1 / v2: average 1st / 2nd serve speed, km/h (mean of SOURCED values) or null (no source: the game keeps its body-based speed).\n"
          "// mix: GAME-DESIGN share of flat / slice / kick. cap: GAME-DESIGN capability per type (from the mix). spinK, flatLow: GAME-DESIGN (Ryan, Dec 6). Sources: each player's serve.json.\n"
          "window.SERVE_TYPES = " + json.dumps(out_js, separators=(",", ":")).replace('},"', '},\n  "') + ";\n")
    with open(os.path.join(ROOT, "src", "serve", "serve-types.js"), "w") as fh: fh.write(js)
    print(f"{len(P)} players written")
    for pid, v in out_js.items(): print(f"  {pid:18s} v1={v['v1']} v2={v['v2']} 1st={v['mix']['first']} 2nd={v['mix']['second']} cap={v['cap']}")

if __name__ == "__main__":
    main()

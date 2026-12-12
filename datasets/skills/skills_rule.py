#!/usr/bin/env python3
"""SKILL POINTS FOR EVERY PRO, by a written rule (Ryan, Dec 9: "most of the athlete's skill point sets won't even load").

Writes src/skills/player-skills.js (never edit that file by hand: change the table here and run
    python3 -I datasets/skills/skills_rule.py
).

Inputs, per pro, and nothing else:
  1. SOURCED first-serve speed: datasets/players/<id>/serve.json speed.first.value (the mean of SOURCED averages), km/h.
  2. SOURCED play style: datasets/players/<id>/appearance.json personality.style (written from public media; its sources
     are in that file).
Every rating is GAME-DESIGN (a game number built from those inputs by the rule below), never a measured fact.
Sinner and Alcaraz keep the Skills Coach's hand-set rows in src/skills/skills.js (they win over this file).

THE RULE
  - Every skill starts at BASE 13 (a top-25 pro: above the neutral 10 that skills.js treats as "no change").
  - Serve: with a sourced first-serve mean v: 14 + (v - 188) / 3.5, rounded. Without one: 14, plus the style's serve words.
  - Then each phrase in KEYWORDS found in the style line adds its deltas (each phrase counts once).
  - Every skill is clamped to 8..19 (20 is left for the Skills Coach's hand-set best-in-world).
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKILLS = ["speed", "agility", "endurance", "strength", "serve", "control", "reflexes", "netPlay"]
BASE = 13
HAND_SET = {"sinner", "alcaraz"}            # the Skills Coach's rows in skills.js stay

# phrase (regex, case-insensitive) -> deltas. Ordered; each matches at most once.
KEYWORDS = [
    (r"elite speed",                 {"speed": 4, "agility": 3}),
    (r"fast around the court",       {"speed": 3, "agility": 2}),
    (r"great movement|athletic",     {"speed": 2, "agility": 2}),
    (r"elastic|defender",            {"agility": 3, "endurance": 2, "reflexes": 1}),
    (r"slides into splits",          {"agility": 1}),
    (r"best return|returner",        {"reflexes": 5, "control": 1}),
    (r"anticipation",                {"reflexes": 3}),
    (r"counterpunch",                {"endurance": 2, "control": 1, "reflexes": 1, "strength": -1}),
    (r"wears opponents down|long rallies", {"endurance": 3}),
    (r"far behind the baseline|from far back", {"endurance": 1, "netPlay": -2}),
    (r"relentless pace",             {"strength": 2, "endurance": 1}),
    (r"huge forehand|heavy forehand|explosive forehand|big forehand|forehand power|serve-plus-forehand power", {"strength": 3}),
    (r"\bpower\b|explosive",         {"strength": 1}),
    (r"\bflat\b",                    {"strength": 1}),
    (r"first-strike|aggressive",     {"strength": 1, "endurance": -1}),
    (r"takes the ball early|early",  {"reflexes": 1}),
    (r"rushes the net|comes forward", {"netPlay": 4}),
    (r"comfortable at the net",      {"netPlay": 2}),
    (r"all-court",                   {"netPlay": 2}),
    (r"drop shots?|touch",           {"control": 1, "netPlay": 1}),
    (r"angles|creative|crafty|changes of pace|trick shots", {"control": 2}),
    (r"lobs",                        {"netPlay": -1}),
    (r"clean|solid two-handed backhand|deep two-handed backhand|solid serve|especially the backhand", {"control": 2}),
    (r"elegant attacker",            {"netPlay": 5, "control": 2}),
    (r"one-handed backhand",         {"control": 1}),
    (r"king of clay",                {"endurance": 4, "strength": 2, "speed": 1}),
    (r"big serve|big first serve|huge, hard-to-read first serve|built on the serve", {"serve": 2}),
    (r"unorthodox",                  {}),
]

def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

def roster_ids():
    """The 22 pros in roster order: the two in index.html's ROSTER literal, then the ones src/serve/motion/roster-serves.js adds
    (a player entry there is the line with id + name)."""
    html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    start = html.index("const ROSTER")
    ids = re.findall(r'^\s*\{\s*id:\s*"([a-z-]+)"', html[start: html.index("\n];", start)], re.M)
    rs = open(os.path.join(ROOT, "src/serve/motion/roster-serves.js"), encoding="utf-8").read()
    for pid in re.findall(r'id:\s*"([a-z-]+)",\s*name:', rs):
        if pid not in ids:
            ids.append(pid)
    return ids

def rate(pid):
    style = load(os.path.join(ROOT, "datasets/players", pid, "appearance.json"))["personality"]["style"]
    sp = os.path.join(ROOT, "datasets/players", pid, "serve.json")
    v = load(sp)["speed"]["first"]["value"] if os.path.exists(sp) else None
    r = {k: BASE for k in SKILLS}
    why = []
    if v is not None:
        r["serve"] = round(14 + (v - 188) / 3.5)
        why.append(f"serve from SOURCED 1st-serve mean {v} km/h")
    else:
        r["serve"] = 14
        why.append("no sourced serve speed: serve 14 + style words")
    for pat, d in KEYWORDS:
        if v is not None and "serve" in d and len(d) == 1:
            continue                                   # the measured speed already rates the serve
        if re.search(pat, style, re.I):
            for k, x in d.items():
                r[k] += x
            if d:
                why.append(f"'{re.search(pat, style, re.I).group(0)}' " + " ".join(f"{k}{x:+d}" for k, x in d.items()))
    for k in SKILLS:
        r[k] = max(8, min(19, r[k]))
    return r, style, v, why

def main():
    ids = roster_ids()
    out, notes = {}, {}
    for pid in ids:
        if pid in HAND_SET:
            continue
        r, style, v, why = rate(pid)
        out[pid] = r
        notes[pid] = {"style": style, "serveKmh": v, "why": why}
    lines = [
        "/* GENERATED by datasets/skills/skills_rule.py: do not edit by hand (change the rule there and run it).",
        "   Skill points for every pro the Skills Coach has not hand-set. Every value is GAME-DESIGN, made by a written rule from",
        "   SOURCED inputs: the first-serve speed (datasets/players/<id>/serve.json) and the play-style line",
        "   (datasets/players/<id>/appearance.json personality.style). WHY lists what moved each rating. */",
        "(function (root) {",
        "  const RULE = " + json.dumps(out, indent=None, separators=(", ", ": ")) + ";",
        "  const WHY = " + json.dumps(notes, ensure_ascii=False, separators=(", ", ": ")) + ";",
        "  root.PLAYER_SKILLS_RULE = RULE; root.PLAYER_SKILLS_WHY = WHY;",
        "})(typeof window !== \"undefined\" ? window : globalThis);",
        "",
    ]
    dst = os.path.join(ROOT, "src/skills/player-skills.js")
    open(dst, "w", encoding="utf-8").write("\n".join(lines))
    w = max(len(p) for p in out)
    print("pro".ljust(w), " ".join(k[:5].rjust(5) for k in SKILLS), " serve km/h")
    for pid, r in out.items():
        print(pid.ljust(w), " ".join(str(r[k]).rjust(5) for k in SKILLS), " ", notes[pid]["serveKmh"])
    print(f"wrote {os.path.relpath(dst, ROOT)}: {len(out)} pros (+ {len(HAND_SET)} hand-set in skills.js)")

if __name__ == "__main__":
    sys.exit(main())

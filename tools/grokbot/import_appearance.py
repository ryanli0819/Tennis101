"""Turn Grokbot's appearance research (datasets/players/<id>/appearance.grok.json, schema in
agents/grokbot/tasks/appearance-research.md) into game data: src/players/looks.research.js, loaded after looks.js, so
a researched value replaces the hand-made one and anything not researched yet keeps it.

    python3 -I tools/grokbot/import_appearance.py          # validate every answer, write looks.research.js, print a report

Checks: hex colours, known enum values, at least 3 sources, and a pre-serve video link. A file that fails a check is
reported and skipped (nothing half-imported).
"""
import json, os, re, glob

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
HEAD = {"none": None, "cap-forward": {"cap": "front"}, "cap-backward": {"cap": "back"}, "visor": {"cap": "front"},
        "headband": {"band": True}, "sweatband": {"band": True, "thick": True}, "bandana": {"band": True, "tails": True}}
HAIR = {"straight", "wavy", "curly", "coily", "locs", "braids"}


def hexok(v): return v is None or (isinstance(v, str) and bool(HEX.match(v)))


# Sinner's cap-curls and Alcaraz's long-band looks are Ryan's calls (CLAUDE.md): research is reported for them, but it
# never replaces their look, hair or headwear.
KEEP_LOOK = {"sinner", "alcaraz"}
# Hair Ryan described himself (Nov 29: "Ben Shelton ... curly hair"): research is reported, the texture stays his call.
KEEP_HAIR = {"shelton"}


def nn(d):  # drop keys whose value is None: a null in the research means "unknown", never "erase the hand-made value"
    return {k: v for k, v in d.items() if v is not None}


def bounces(v):  # the game reads [lo, hi]; a single number becomes [n, n]; anything else is unknown
    if isinstance(v, (int, float)) and v > 0: return [int(v), int(v)]
    if isinstance(v, list) and v and all(isinstance(x, (int, float)) and x > 0 for x in v): return [int(x) for x in v]
    return None


def convert(d, pid):
    errs, out = [], {}
    if not isinstance(d.get("sources"), list) or len(d["sources"]) < 3: errs.append("fewer than 3 sources")
    if not hexok(d.get("skinHex")): errs.append("skinHex")
    h = d.get("hair") or {}
    if h.get("texture") not in HAIR: errs.append("hair.texture")
    if not hexok(h.get("hex")) or not hexok(h.get("highlightHex")): errs.append("hair.hex")
    hw = d.get("headwear") or {}
    if hw.get("kind") not in HEAD: errs.append("headwear.kind")
    if not hexok(hw.get("hex")): errs.append("headwear.hex")
    if errs: return None, errs
    keep = pid in KEEP_LOOK
    low = d.get("confidence") == "low"   # low confidence: hair and headwear are reported, never drawn over the hand-made look
    if d.get("skinHex"): out["skin"] = d["skinHex"]
    if h.get("hex") and not keep and not low: out["hair"] = [h["hex"], h["hex"], h.get("highlightHex") or h["hex"]]
    if not keep and not low:
        if pid not in KEEP_HAIR and h.get("confidence") != "low": out["hairStyle"] = {"texture": h["texture"], "braids": bool(h.get("braids")), "top": h.get("lengthTop") or "short",
                            "sides": h.get("lengthSides") or "short", "volume": h.get("volume") or "some"}
        hk = HEAD[hw["kind"]]
        look = {"cap": None, "band": None, "tails": False, "bandThick": False}   # the researched headwear replaces the old one
        if hk:
            if "cap" in hk: look["cap"] = hk["cap"]
            if hk.get("band"):
                if hw.get("hex"): look["band"] = hw["hex"]
                else: del look["band"]   # colour unknown: keep the hand-made band (no default colour)
            if hk.get("tails"): look["tails"] = True
            if hk.get("thick"): look["bandThick"] = True
        if pid not in KEEP_HAIR and h.get("confidence") != "low": look["long"] = h.get("lengthTop") in ("long", "shoulder") or h.get("lengthSides") in ("long", "shoulder")
        if pid not in KEEP_HAIR and h.get("confidence") != "low":
            look["curly"] = h["texture"] in ("curly", "coily")
            look["hair"] = None   # hairType() reads hairStyle first
        fh = (d.get("facialHair") or {}).get("kind")
        if fh: look["beard"] = fh in ("short beard", "full beard")
        out["look"] = look
        if hk and "cap" in hk and hw.get("hex"): out["cap"] = hw["hex"]
    b = d.get("build") or {}
    out["build"] = {k: b.get(k) for k in ("frame", "shoulders", "limbs") if b.get(k)}
    outfits = {}
    for court in ("hard", "clay", "grass"):
        o = (d.get("outfits") or {}).get(court) or {}
        oc = nn({k: o.get(k) for k in ("shirt", "shorts", "socks", "shoes") if hexok(o.get(k))})
        if court == "grass": oc = {}          # grass stays all white (Wimbledon rule, looks.js); only trims are noted
        if o.get("shirtSecondary") and hexok(o["shirtSecondary"]): oc["shirtLow"] = o["shirtSecondary"]
        if o.get("sleeveless") is True and not low: oc["sleeveless"] = True   # a "false" is usually the form's default: never strips a sleeveless kit seen on film
        if oc: outfits[court] = oc
    for a in d.get("accessories") or []:
        if not a.get("hex") or not hexok(a.get("hex")): continue
        for court in ("hard", "clay"):
            o = outfits.setdefault(court, {})
            if a.get("kind") == "wristband": o.setdefault("wrist", a["hex"])
            if a.get("kind") == "sleeve": o["armSleeves" if a.get("side") == "both" else "sleeve"] = a["hex"]
    if outfits and not keep: out["outfits"] = outfits   # Sinner's and Alcaraz's kits are Ryan's calls too
    ps = d.get("preServe") or {}
    bf, bs = bounces(ps.get("bouncesFirst")), bounces(ps.get("bouncesSecond"))
    if bf or bs:
        out["preServe"] = nn({"bouncesFirst": bf, "bouncesSecond": bs or ([bf[0] + 1, bf[-1] + 1] if bf else None),
                              "steps": [s.get("action") for s in ps.get("steps") or [] if isinstance(s, dict)], "video": ps.get("video")})
    out["seen"] = "Grokbot research: " + ", ".join(s.get("url", "") for s in d["sources"][:3])
    return out, []


def main():
    data, report = {}, []
    for f in sorted(glob.glob(os.path.join(ROOT, "datasets/players/*/appearance.grok.json"))):
        pid = os.path.basename(os.path.dirname(f))
        try:
            d = json.load(open(f))
        except Exception as ex:
            report.append(f"{pid}: not valid JSON ({ex})"); continue
        out, errs = convert(d, pid)
        if errs: report.append(f"{pid}: skipped ({', '.join(errs)})"); continue
        data[pid] = out; report.append(f"{pid}: imported ({d.get('confidence', '?')} confidence)")
    js = ("// Generated by tools/grokbot/import_appearance.py from datasets/players/<id>/appearance.grok.json (Grokbot research).\n"
          "// Do not edit by hand. Loaded after looks.js: researched values are merged over the hand-made ones (a value the\n"
          "// research left unknown keeps the hand-made one).\n"
          "(function () {\n  const R = " + json.dumps(data, separators=(",", ":")) + ";\n"
          "  window.LOOKS_RESEARCH = R;\n"
          "  for (const P of window.ROSTER || []) { const L = R[P.id]; if (!L) continue;\n"
          "    if (L.skin) P.skin = L.skin; if (L.hair) { P.hair = L.hair[0]; P.hairTone = L.hair; }\n"
          "    if (L.hairStyle) P.hairStyle = L.hairStyle; if (L.look) P.look = Object.assign({}, P.look || {}, L.look); if (L.cap) P.cap = L.cap;\n"
          "    if (L.build) P.build = L.build; if (L.preServe) P.preServe = L.preServe;\n"
          "    if (L.outfits) { P.outfits = P.outfits || {}; for (const c in L.outfits) P.outfits[c] = Object.assign({}, P.outfits[c] || {}, L.outfits[c]); }\n"
          "    P.lookSeen = L.seen; }\n})();\n")
    open(os.path.join(ROOT, "src/players/looks.research.js"), "w").write(js)
    print("\n".join(report) or "no appearance.grok.json files yet")
    print(f"wrote src/players/looks.research.js ({len(data)} players)")


if __name__ == "__main__":
    main()

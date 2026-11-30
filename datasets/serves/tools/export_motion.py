"""Turn cleaned serve clips into the game motion file each player plays.

    python3 -I datasets/serves/tools/export_motion.py            # every player
    python3 -I datasets/serves/tools/export_motion.py alcaraz    # one player

Writes src/serve/motion/<player>-serve.js for every player in PLAYERS.
Alcaraz (Nov 1, 2026): first = his real serve from "alcaraz serve back view.mov" (slow motion, front-side view,
Indian Wells; the server is picked by pick_server.py, then a light clean: the Sinner-tuned clean_keypoints.py
mistakes his raised toss arm for a misplaced neck in this side-on view). second = the hand-keyed kick serve from
keyframes.json until a real second serve is captured.

Reads the 'clean' joints of each clip in MOTIONS and writes src/serve/motion/sinner-serve.js:
  window.SERVE_MOTIONS.sinner.first   from the front clip   (front view, mirrored)
  window.SERVE_MOTIONS.sinner.second  from the back close-up (back view, no mirror) — his 2nd serve,
                                      found by analyze_serves.py (served again seconds after a fault;
                                      toss over the head instead of out to the right)

Coordinates in the output are in BODY HEIGHTS, so the same motion fits any player's real height:
  x = sideways from the hips, + = the player's right (the game sees the near player from behind)
  y = height above the ground
The camera zoom and the player moving toward the camera are removed with the per-frame body scale.
Slow-motion clips are re-timed so toss release → contact takes the real-speed time (REAL_RELEASE_TO_CONTACT).
Missing joints hold their last known position relative to the hips, so the figure never loses a limb.
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
JOINTS = ["nose", "neck", "leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist",
          "root", "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle"]
REAL_RELEASE_TO_CONTACT = 0.65          # seconds, measured in the real-speed front clip

# Events are frame numbers read off the key frames. The Serve Analyst can refine them.
# leadFrom: first frame of the lead-in (default: 0.3 s before "start"). clean: "light" = raw joints, confidence and spike filter.
PLAYERS = {}
PLAYERS["sinner"] = {
    # Nov 2, 2026: the 1st serve now comes from the slow-motion back-side clip (≈8× more frames per real second than the
    # 30 fps front clip, and seen from behind like the game camera), so it plays fluently. The front clip is kept as "firstFront".
    "first":  {"src": "datasets/serves/sinner/back-side.keypoints.json", "mirror": False, "calm": (0, 40), "clean": "light",
               "events": {"start": 8, "tossRelease": 72, "trophy": 150, "contact": 240, "finish": 312},
               "note": "1st serve, back-side view (slow motion, re-timed)"},
    "firstFront": {"src": "datasets/serves/sinner/front.keypoints.json", "mirror": True, "calm": (0, 46),
               "events": {"start": 46, "tossRelease": 55, "trophy": 66, "contact": 74, "finish": 88},
               "note": "1st serve, front view (real speed, 30 fps)"},
    "second": {"src": "datasets/serves/sinner/back-close.keypoints.json", "mirror": False, "calm": (100, 200),
               "events": {"start": 250, "tossRelease": 266, "trophy": 300, "contact": 343, "finish": 365},
               "note": "2nd serve, back view, served after a fault (slow motion, re-timed)"},
}
PLAYERS["alcaraz"] = {
    "first":  {"src": "datasets/serves/alcaraz/back.keypoints.json", "mirror": True, "calm": (82, 112), "clean": "light", "leadFrom": 112,
               "events": {"set": 130, "start": 202, "tossRelease": 250, "trophy": 344, "contact": 416, "finish": 466},
               "note": "1st serve, front-side view, Indian Wells (slow motion ~4.4x, re-timed). Ball raised to the chest before the toss (his 2026 start)."},
    "second": {"keyframes": True},
}

# Nov 24, 2026 (Ryan's uploads): event frames read off stills by eye (triangulate-serve skill, step 2).
PLAYERS["zverev"] = {   # real-speed back-view compilation (Indian Wells practice), cuts between serves
    "first":  {"src": "datasets/serves/zverev/zverev-serve-backview.keypoints.json", "mirror": False, "calm": (236, 252), "clean": "light",
               "realSpeed": True, "events": {"start": 259, "tossRelease": 282, "trophy": 308, "contact": 329, "finish": 348},
               "note": "1st serve, back view, real speed (zverev serve backview.mov 4.7-6.4 s)"},
    "second": {"src": "datasets/serves/zverev/zverev-serve-backview.keypoints.json", "mirror": False, "calm": (720, 738), "clean": "light",
               "realSpeed": True, "events": {"start": 740, "tossRelease": 770, "trophy": 795, "contact": 819, "finish": 844},
               "note": "another serve, back view, real speed (zverev serve backview.mov 13.5-15.4 s)"},
}
PLAYERS["shelton"] = {  # left-handed; slow motion from behind, very deep crouch, back leg kicked high after contact
    "first":  {"src": "datasets/serves/shelton/shelton-serve-backview.keypoints.json", "mirror": False, "calm": (0, 150), "clean": "light",
               "events": {"start": 395, "tossRelease": 449, "trophy": 499, "contact": 578, "finish": 658},
               "note": "1st serve, back view, slow motion (shelton serve backview.mov 7.2-12.0 s)"},
}
PLAYERS["federer"] = {  # slow motion from behind, deep knee bend and chest opening, full pronation
    "first":  {"src": "datasets/serves/federer/federer-back.keypoints.json", "mirror": False, "calm": (36, 46), "clean": "light",
               "events": {"start": 47, "tossRelease": 83, "trophy": 135, "contact": 177, "finish": 230},
               "note": "1st serve, back-side view, slow motion (Roger Federer Back view.mov 1.6-7.6 s)"},
}

# Nov 27, 2026 (Ryan's labelled drops, triangulate-serve skill): event frames read off stills by eye.
# "known": the events the clip really shows; a clip that starts late (after the bounces, or at the trophy) lists only
# what it shows, and stabilize_serves.py fills the missing start from the pro's roster serve, blended into the clip.
PLAYERS["djokovic"] = {
    "first":  {"src": "datasets/serves/djokovic/Djokovic-First.keypoints.json", "mirror": False, "calm": (75, 92), "clean": "light",
               "realSpeed": True, "events": {"start": 1, "tossRelease": 11, "trophy": 31, "contact": 45, "finish": 64},
               "known": ["tossRelease", "trophy", "contact", "finish"],
               "note": "1st serve, behind-high view, real speed (Djokovic First.mov; starts as the toss goes up)"},
    "second": {"src": "datasets/serves/djokovic/Djokovic-Second.keypoints.json", "mirror": False, "calm": (65, 76), "clean": "light",
               "realSpeed": True, "events": {"start": 0, "tossRelease": 1, "trophy": 9, "contact": 25, "finish": 45},
               "known": ["trophy", "contact", "finish"],
               "note": "2nd serve, behind-high view, real speed (Djokovic Second.mov; starts at the trophy)"},
}
PLAYERS["tiafoe"] = {
    "first":  {"src": "datasets/serves/tiafoe/Tiafoe-First-Wide.keypoints.json", "mirror": False, "calm": (77, 100), "clean": "light",
               "realSpeed": True, "events": {"start": 1, "tossRelease": 11, "trophy": 29, "contact": 49, "finish": 68},
               "known": ["tossRelease", "trophy", "contact", "finish"],
               "note": "1st serve (wide), behind-high view, real speed (Tiafoe First Wide.mov)"},
    "second": {"src": "datasets/serves/tiafoe/Tiafoe-Second-.keypoints.json", "mirror": False, "calm": (76, 100), "clean": "light",
               "realSpeed": True, "events": {"start": 0, "tossRelease": 3, "trophy": 21, "contact": 39, "finish": 56},
               "known": ["tossRelease", "trophy", "contact", "finish"],
               "note": "2nd serve, behind-high view, real speed (Tiafoe Second .mov; starts at the toss)"},
}
PLAYERS["nadal"] = {    # left-handed; the first 0.15 s is a close-up cut, the serve is the broadcast view from behind
    "first":  {"src": "datasets/serves/nadal/Nadal-serve.keypoints.json", "mirror": False, "calm": (110, 127), "clean": "light",
               "realSpeed": True, "leadFrom": 12, "events": {"start": 12, "tossRelease": 21, "trophy": 46, "contact": 65, "finish": 87},
               "note": "1st serve, behind-high view, real speed (Nadal serve.mov 0.2-1.5 s, Madrid clay)"},
}
PLAYERS["cobolli"] = {  # holds ball and racket at the chest ~1 s, deep crouch, big forward jump; desktop shows after 4.6 s
    "first":  {"src": "datasets/serves/cobolli/cobolli-first-serve.keypoints.json", "mirror": False, "calm": (10, 48), "clean": "light",
               "realSpeed": True, "leadFrom": 20, "events": {"start": 64, "tossRelease": 82, "trophy": 103, "contact": 125, "finish": 149},
               "note": "1st serve, behind-high view, real speed (cobolli first serve.mov 0.4-3.1 s)"},
}
PLAYERS["kyrgios"] = {  # close-up during the bounces, then a camera cut: only the wide part (1.74 s on) is one camera
    "first":  {"src": "datasets/serves/kyrgios/kyrgios-Kyrigos-First-T.keypoints.json", "mirror": False, "calm": (88, 102), "clean": "light",
               "realSpeed": True, "leadFrom": 52, "events": {"start": 52, "tossRelease": 54, "trophy": 60, "contact": 66, "finish": 79},
               "known": ["tossRelease", "trophy", "contact", "finish"],
               "note": "1st serve (T), broadcast view from behind, real speed (kyrgios Kyrigos First T.mov 1.74-2.6 s; player small)"},
}
# Nov 28, 2026 (Ryan's second drop): Federer 2nd, Cobolli 2nd, Mensik 1st + 2nd, De Minaur 1st. Events read off stills.
PLAYERS["federer"]["second"] = {  # close-up of a line judge until 0.32 s, then the broadcast view from behind; toss already up
    "src": "datasets/serves/Federer/Federer-second-serve.keypoints.json", "mirror": False, "calm": (19, 30), "clean": "light",
    "realSpeed": True, "leadFrom": 19, "events": {"start": 19, "tossRelease": 19, "trophy": 35, "contact": 50, "finish": 66},
    "known": ["trophy", "contact", "finish"],
    "note": "2nd serve, broadcast view from behind, real speed (Federer second serve.mov 0.34-1.2 s, Cincinnati)"}
PLAYERS["cobolli"]["second"] = {  # Laver Cup, front view (far end); a replay wipe until 0.45 s
    "src": "datasets/serves/cobolli/Cobolli-second-serve.keypoints.json", "mirror": True, "calm": (24, 33), "clean": "light",
    "realSpeed": True, "leadFrom": 23, "events": {"start": 23, "tossRelease": 33, "trophy": 52, "contact": 69, "finish": 77},
    "known": ["tossRelease", "trophy", "contact", "finish"],
    "note": "2nd serve, front view, real speed (Cobolli second serve.mov 0.5-1.65 s; player small, ~210 px)"}
PLAYERS["mensik"] = {
    "first":  {"src": "datasets/serves/mensik/Mensik-First-serve.keypoints.json", "mirror": False, "calm": (84, 98), "clean": "light",
               "realSpeed": True, "leadFrom": 84, "events": {"start": 84, "tossRelease": 84, "trophy": 105, "contact": 122, "finish": 134},
               "known": ["trophy", "contact", "finish"],
               "note": "1st serve, Laver Cup broadcast view from behind, real speed (Mensik First serve.mov 1.62-2.6 s; close-up before the cut)"},
    "second": {"src": "datasets/serves/mensik/Mensik-Second-serve.keypoints.json", "mirror": False, "calm": (57, 70), "clean": "light",
               "realSpeed": True, "leadFrom": 50, "events": {"start": 57, "tossRelease": 72, "trophy": 94, "contact": 114, "finish": 126},
               "note": "2nd serve, high side view from behind, real speed (Mensik Second serve.mov 1.0-2.45 s)"},
}
PLAYERS["de-minaur"] = {  # Laver Cup, front view (far end); a second clip (Minaur First serve2.mov) shows the same motion
    "first":  {"src": "datasets/serves/de-minaur/de-Minuar-First-serve.keypoints.json", "mirror": True, "calm": (0, 15), "clean": "light",
               "realSpeed": True, "leadFrom": 0, "events": {"start": 8, "tossRelease": 23, "trophy": 50, "contact": 69, "finish": 81},
               "note": "1st serve, front view, real speed (de Minuar First serve.mov 0-1.65 s; player small, ~200 px)"},
}

# Nov 29, 2026 (Ryan's third drop, 21 clips): event frames read off stills by eye. Slow-motion clips (no realSpeed)
# are re-timed so toss release -> contact takes the real-speed time.
def _spec(src, events, note, calm, mirror=False, real=True, lead=None, known=None):
    d = {"src": src, "mirror": mirror, "calm": calm, "clean": "light", "events": events, "note": note}
    if real: d["realSpeed"] = True
    if lead is not None: d["leadFrom"] = lead
    if known: d["known"] = known
    return d
LATE = ["trophy", "contact", "finish"]
PLAYERS["medvedev"] = {"first": _spec("datasets/serves/medvedev/Medvedev-AD-side-serve.keypoints.json",
    {"start": 84, "tossRelease": 107, "trophy": 148, "contact": 169, "finish": 189}, "1st serve (ad side), practice court from behind, real speed (Medvedev AD side serve.mov 1.2-3.3 s)", (60, 80))}
PLAYERS["fils"] = {
    "first": _spec("datasets/serves/fils/Fils-First-serve.keypoints.json", {"start": 6, "tossRelease": 19, "trophy": 55, "contact": 75, "finish": 89},
                   "1st serve, clay, from behind, real speed (Fils First serve.mov 0-1.6 s)", (0, 6), lead=0)}
# Fils second serve.mov: an edited slow-motion reel whose speed ramps, so one re-timing cannot fit it (trophy -> contact
# came out 0.12 s); his 2nd serve stays the roster one until a real-speed or evenly slowed clip comes in.
PLAYERS["jodar"] = {
    "first": _spec("datasets/serves/jodar/Jodar-First-serve.keypoints.json", {"start": 10, "tossRelease": 10, "trophy": 25, "contact": 32, "finish": 45},
                   "1st serve, ATP Finals broadcast from behind, real speed (Jodar First serve.mov 0.3-1.35 s; close-up before the cut)", (10, 16), lead=10, known=LATE),
    "second": _spec("datasets/serves/jodar/Jodar-Second-serve.keypoints.json", {"start": 8, "tossRelease": 30, "trophy": 60, "contact": 85, "finish": 101},
                    "2nd serve, ATP Finals broadcast from behind, real speed (Jodar Second serve.mov 0.15-1.85 s; player ~280 px)", (0, 8), lead=0)}
PLAYERS["fritz"] = {"second": _spec("datasets/serves/fritz/Taylor-Fritz-second-serve.keypoints.json",
    {"start": 346, "tossRelease": 418, "trophy": 518, "contact": 607, "finish": 662}, "2nd serve, Indian Wells practice, side view, slow motion (Taylor Fritz second serve.mov 6.0-11.5 s)", (300, 340), real=False)}
PLAYERS["auger-aliassime"] = {"first": _spec("datasets/serves/auger-aliassime/Felix-Auger-Aliassime-Serve.keypoints.json",
    {"start": 119, "tossRelease": 129, "trophy": 151, "contact": 168, "finish": 188}, "1st serve, US Open, from behind, real speed (Felix Auger-Aliassime Serve.mov 2.1-3.8 s)", (95, 115))}
PLAYERS["paul"] = {"first": _spec("datasets/serves/paul/Tommy-Paul-First-serve-back-view.keypoints.json",
    {"start": 4, "tossRelease": 4, "trophy": 15, "contact": 26, "finish": 34}, "1st serve, US Open practice, from behind, real speed (Tommy Paul First serve back view.mov 0.1-1.0 s; starts at the toss)", (4, 9), lead=4, known=LATE)}
PLAYERS["lehecka"] = {
    "first": _spec("datasets/serves/lehecka/Lehecka-First-serve-back.keypoints.json", {"start": 146, "tossRelease": 175, "trophy": 276, "contact": 328, "finish": 359},
                   "1st serve, US Open, from behind, slow motion (Lehecka First serve back.mov 3.5-8.6 s)", (110, 140), real=False),
    "second": _spec("datasets/serves/lehecka/Lehecka-Second-serve-.keypoints.json", {"start": 64, "tossRelease": 90, "trophy": 119, "contact": 139, "finish": 157},
                    "2nd serve, Indian Wells, side-back view, real speed (Lehecka Second serve .mov 0.8-2.7 s)", (40, 60))}
PLAYERS["davidovich-fokina"] = {
    "first": _spec("datasets/serves/davidovich-fokina/Fokina-First-serve.keypoints.json", {"start": 3, "tossRelease": 20, "trophy": 50, "contact": 65, "finish": 84},
                   "1st serve, Australian Open practice, side-back view, real speed (Fokina First serve.mov 0-1.45 s)", (0, 4), lead=0),
    "second": _spec("datasets/serves/davidovich-fokina/Fokina-Second-serve.keypoints.json", {"start": 58, "tossRelease": 79, "trophy": 109, "contact": 126, "finish": 142},
                    "2nd serve, Australian Open practice, side-back view, real speed (Fokina Second serve.mov 0.7-2.45 s)", (30, 55))}
PLAYERS["nakashima"] = {"first": _spec("datasets/serves/nakashima/Nakashima-First.keypoints.json",
    {"start": 198, "tossRelease": 223, "trophy": 245, "contact": 263, "finish": 277}, "1st serve, Indian Wells practice, front-side view, real speed (Nakashima First.mov 4.27-6.2 s, one shot of an edited reel)", (192, 200), mirror=True, lead=192)}
PLAYERS["tien"] = {"first": _spec("datasets/serves/tien/Tien-first-serve-back-view.keypoints.json",
    {"start": 46, "tossRelease": 54, "trophy": 140, "contact": 178, "finish": 197}, "1st serve (left-handed), practice, from behind, slow motion (Tien first serve back view.mov 1.45-6.2 s; the tracker is on the line judge before frame 45)", (46, 54), real=False, lead=46,
    known=["tossRelease", "trophy", "contact", "finish"])}

def light_clean(d):
    """Raw joints with confidence >= 0.3; a joint that jumps away from both neighbours (and they agree) is a spike: dropped."""
    F = d["frames"]
    for k, f in enumerate(F):
        c = {}
        for n, v in f["joints"].items():
            if v[2] < 0.3: continue
            a = F[k - 1]["joints"].get(n) if k else None; b = F[k + 1]["joints"].get(n) if k + 1 < len(F) else None
            if a and b and math.dist(a[:2], b[:2]) < 0.04 and min(math.dist(v[:2], a[:2]), math.dist(v[:2], b[:2])) > 0.08: continue
            c[n] = v
        f["clean"], f["scale"] = c, 1.0

def export(spec, player):
    d = json.load(open(os.path.join(ROOT, spec["src"])))
    if spec.get("clean") == "light": light_clean(d)
    W, H, F = d["width"], d["height"], d["frames"]
    px = lambda v: (v[0] * W, v[1] * H)                   # normalized -> pixels (keeps the aspect right)
    E, (c0, c1) = spec["events"], spec["calm"]
    calm = [f for f in F if c0 <= f["i"] < c1]
    # Body height in pixels from the calm frames: nose-to-ankle ≈ 90% of height, neck-to-ankle ≈ 82% (no nose from behind)
    spans = []
    for f in calm:
        c = f["clean"]
        top, frac = (c["nose"], 0.90) if "nose" in c else (c.get("neck"), 0.82)
        if top and "leftAnkle" in c and "rightAnkle" in c:
            spans.append(((px(c["leftAnkle"])[1] + px(c["rightAnkle"])[1]) / 2 - px(top)[1]) / frac)
    spans.sort(); BODY = spans[len(spans) // 2]
    roots = sorted(px(f["clean"]["root"])[1] for f in calm if "root" in f["clean"])
    root_y0 = roots[len(roots) // 2]
    ankles = sorted(max(px(f["clean"][a])[1] for a in ("leftAnkle", "rightAnkle")) for f in calm
                    if "leftAnkle" in f["clean"] and "rightAnkle" in f["clean"])
    ROOT_UP0 = (ankles[len(ankles) // 2] - root_y0) / BODY
    sx = -1 if spec["mirror"] else 1

    t_of = {f["i"]: f["t"] for f in F}
    k = 1.0 if spec.get("realSpeed") else REAL_RELEASE_TO_CONTACT / (t_of[E["contact"]] - t_of[E["tossRelease"]])
    t0 = t_of[spec["leadFrom"]] if "leadFrom" in spec else t_of[E["start"]] - 0.3   # keep a lead-in before the toss starts
    frames, last_rel = [], {}
    for f in F:
        if not (t0 <= f["t"] <= t_of[E["finish"]] + 0.15): continue
        c, s = f["clean"], f.get("scale", 1.0) or 1.0
        if "root" not in c: continue
        rx, ry = px(c["root"])
        if spec.get("footGround", player != "sinner") and "leftAnkle" in c and "rightAnkle" in c:
            # Nov 29: hips measured up from the lower foot, not from the frame. A broadcast camera tilts up with the toss
            # (Tien, Djokovic, Tiafoe, Nadal, Kyrgios), which read as the body sinking up to 0.6 body heights under the
            # court. The game adds the jump itself (serveJump), so the lower foot stays on the court here.
            root_up = max(0.35, (max(px(c["leftAnkle"])[1], px(c["rightAnkle"])[1]) - ry) / (BODY * s) + 0.04)
        else:
            root_up = max(0.35, ROOT_UP0 + (root_y0 - ry) / (BODY * s) * 0.6)   # hips rise in the jump (approximate)
        rel = {}
        for j in JOINTS:
            if j in c:
                x, y = px(c[j]); rel[j] = (sx * (x - rx) / (BODY * s), (ry - y) / (BODY * s))
            elif j in last_rel:
                rel[j] = last_rel[j]                        # hold the last known pose
        last_rel.update(rel)
        frames.append({"i": f["i"], "t": round((f["t"] - t0) * k, 3),
                       "j": {n: [round(v[0], 3), round(v[1] + root_up, 3)] for n, v in rel.items()}})
    for j in JOINTS:                                       # back-fill joints first seen later in the clip
        first = next((fr["j"][j] for fr in frames if j in fr["j"]), None)
        for fr in frames:
            if j in fr["j"]: break
            if first: fr["j"][j] = first
    # SMOOTHING: the detector jitters a little frame to frame. A gentle Gaussian over time (sigma 35 ms of real
    # time, after re-timing) removes the shake but keeps fast moves like the swing to contact.
    SIG = 0.035
    raw = [{n: tuple(v) for n, v in fr["j"].items()} for fr in frames]
    for a, fr in enumerate(frames):
        for n in fr["j"]:
            wx = wy = ws = 0.0
            for c in range(max(0, a - 12), min(len(frames), a + 13)):
                if n not in raw[c]: continue
                dt = frames[c]["t"] - fr["t"]
                if abs(dt) > 3 * SIG: continue
                wgt = math.exp(-0.5 * (dt / SIG) ** 2)
                wx += raw[c][n][0] * wgt; wy += raw[c][n][1] * wgt; ws += wgt
            fr["j"][n] = [round(wx / ws, 3), round(wy / ws, 3)]
    # HEAD DIRECTION (Ryan, Nov 29: "track the head of the players and which way the head is facing"). Per frame, from
    # the nose and ears (seen from behind, x + = his right):
    #   yaw  (rad, + = face turned to his right): the nose's offset from the head centre (mid-ears, else the neck) over a
    #        head radius of 0.06 body heights, blended with the ear-visibility cue (the ear on the far side of the turn
    #        faces the camera: right ear clearer = turned to his left);
    #   up   (0 level … 1 looking straight up): how far the nose sits above the ear line;
    #   roll (rad, + = head tipped to his right): the slope of the ear line.
    # Gaps are filled by interpolation and the track is smoothed like the joints (35 ms).
    hd = []
    for f in F:
        if not (t0 <= f["t"] <= t_of[E["finish"]] + 0.15): continue
        c, sc = f["clean"], (f.get("scale", 1.0) or 1.0) * BODY
        raw = f.get("joints") or {}
        L, R, Nz = c.get("leftEar"), c.get("rightEar"), c.get("nose")
        cl = raw.get("leftEar", [0, 0, 0])[2] if "leftEar" in raw else 0.0
        cr = raw.get("rightEar", [0, 0, 0])[2] if "rightEar" in raw else 0.0
        # the body's own left→right axis in the picture (the game reads the same labels), so the sign means "toward his
        # labelled right" whatever way the tracker named the sides
        ax = (1.0, 0.0)
        if c.get("leftShoulder") and c.get("rightShoulder"):
            vx, vy = px(c["rightShoulder"])[0] - px(c["leftShoulder"])[0], px(c["rightShoulder"])[1] - px(c["leftShoulder"])[1]
            n_ = math.hypot(vx, vy)
            if n_ > 1e-6: ax = (vx / n_, vy / n_)
        ctr = None
        if L and R: ctr = ((px(L)[0] + px(R)[0]) / 2, (px(L)[1] + px(R)[1]) / 2)
        elif (L or R) and c.get("neck"): ctr = (px(c["neck"])[0], px(L or R)[1])
        elif c.get("neck"): ctr = (px(c["neck"])[0], px(c["neck"])[1] - 0.11 * sc)
        yaw = up = roll = None
        if Nz and ctr and (raw.get("nose", [0, 0, 0])[2] if "nose" in raw else 0) > 0.3:
            dx = ((px(Nz)[0] - ctr[0]) * ax[0] + (px(Nz)[1] - ctr[1]) * ax[1]) / (0.06 * sc)
            yaw = math.asin(max(-1.0, min(1.0, dx)))
            up = max(0.0, min(1.0, (ctr[1] - px(Nz)[1]) / (0.06 * sc) + 0.1))
        ear = -(cr - cl) * 0.9                 # his right ear clearer → turned to his left
        yaw = ear if yaw is None else 0.6 * yaw + 0.4 * ear
        if L and R and min(cl, cr) > 0.3:
            a_ = math.atan2(px(R)[1] - px(L)[1], px(R)[0] - px(L)[0]) - math.atan2(ax[1], ax[0])
            roll = max(-0.6, min(0.6, math.atan2(math.sin(a_), math.cos(a_))))
        hd.append([round((f["t"] - t0) * k, 3), yaw, up, roll])
    for col in (1, 2, 3):                       # fill gaps (None) by interpolation, then 0
        idx = [a for a, r in enumerate(hd) if r[col] is not None]
        for a, r in enumerate(hd):
            if r[col] is None:
                lo = max([b for b in idx if b < a], default=None); hi = min([b for b in idx if b > a], default=None)
                if lo is None and hi is None: r[col] = 0.0
                elif lo is None: r[col] = hd[hi][col]
                elif hi is None: r[col] = hd[lo][col]
                else: u = (a - lo) / (hi - lo); r[col] = hd[lo][col] * (1 - u) + hd[hi][col] * u
    head = []
    for a, r in enumerate(hd):
        acc, ws = [0.0, 0.0, 0.0], 0.0
        for b in range(max(0, a - 12), min(len(hd), a + 13)):
            dt = hd[b][0] - r[0]
            if abs(dt) > 3 * SIG: continue
            w = math.exp(-0.5 * (dt / SIG) ** 2); ws += w
            for c_ in range(3): acc[c_] += hd[b][c_ + 1] * w
        head.append([r[0]] + [round(v / ws, 3) for v in acc])
    extra = {"knownEvents": spec["known"]} if spec.get("known") else {}
    extra["head"] = head
    return {**extra, "player": player, "source": spec["src"] + " (clean)", "note": spec["note"], "timeScale": round(k, 3), "smoothed": f"gaussian {int(SIG*1000)} ms",
            "units": "body heights; x + = player's right, y = above the ground; seen from behind",
            "events": {n: round((t_of[v] - t0) * k, 3) for n, v in E.items()}, "frames": frames}

for player in (sys.argv[1:] or list(PLAYERS)):
    out = {}
    for name, spec in PLAYERS[player].items():
        if spec.get("keyframes"):
            import keyframe_motion
            out.update(keyframe_motion.load(player, (name,))[0])
        else:
            out[name] = export(spec, player)
    OUT = os.path.join(ROOT, f"src/serve/motion/{player}-serve.js")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        f.write(f"// Generated by datasets/serves/tools/export_motion.py from {player}'s real serves (video, cleaned).\n"
                "// Each motion's 'source' says which clip (or keyframes) it came from.\n"
                "// Do not edit by hand: change the data or the script and re-run it. Owner: Serve Analyst.\n"
                "window.SERVE_MOTIONS = window.SERVE_MOTIONS || {};\n"
                + (f"window.SERVE_MOTIONS.{player}" if player.isidentifier() else f'window.SERVE_MOTIONS["{player}"]')
                + f" = {json.dumps(out, separators=(',', ':'))};\n")
    for n, m in out.items():
        print(f"{player} {n:6s}: {len(m['frames'])} frames, x{m['timeScale']} time, events {m['events']}")
    print(f"wrote {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT) // 1024} KB)")

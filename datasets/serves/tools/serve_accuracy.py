"""SERVE ACCURACY: how closely each pro's in-game serve follows the clip it was trained on (Ryan, Nov 29: "evaluate
whether or not the animation trained based off of the clips are at a high accuracy").

    python3 -I datasets/serves/tools/serve_accuracy.py [poses.json]   # table + datasets/serves/ACCURACY.md + .json
    poses.json: the game's drawn poses, recorded in the browser (see ACCURACY.md); without it only the motion data is scored

What is compared: the clip's own 2D body track (src/serve/motion/<id>-serve.js, written by export_motion.py: x across,
height up, in body heights, as seen from behind) and the finished game serve (serves-stable.js, the motion the game
plays), at the same phase of the serve (times mapped through the events the clip shows), from the start of the clip to
the landing. The beginning borrowed from the roster serve (a clip that starts late) is not scored. The game's sideways
facing flip (stabilized.turned) is undone first; depth is not in the clip, so only across + height are compared.
Both bodies are centred on the hips each frame.

Numbers (all in % of body height, so a 1.90 m player's 5 % = 9.5 cm):
  pose   mean distance over 13 joints (nose, shoulders, elbows, wrists, hips, knees, ankles)
  arm    racket arm (shoulder, elbow, wrist) only
  legs   knees and ankles only
  worst  the worst phase (stance, toss, trophy, drive, contact, landing) and its pose error
Grade: A < 6 %, B < 9 %, C < 13 %, D otherwise (GAME-DESIGN thresholds: at 6 % the sprite reads as the clip).
"""
import json, os, re, math, sys
import numpy as np

GAME = None
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
N = ["nose", "leftEar", "rightEar", "leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist", "leftIndex",
     "rightIndex", "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle", "leftHeel", "rightHeel", "leftToe", "rightToe"]
IX = {n: k for k, n in enumerate(N)}
SCORE = ["nose", "leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist", "leftHip", "rightHip",
         "leftKnee", "rightKnee", "leftAnkle", "rightAnkle"]
EV = ["start", "tossRelease", "trophy", "contact", "finish"]
PHASES = [("stance", "start", "tossRelease"), ("toss", "tossRelease", "trophy"), ("drive", "trophy", "contact"), ("landing", "contact", "finish")]


def js_obj(path, key):
    s = open(path).read()
    i = s.find(key); i = s.find("=", i) + 1
    return json.loads(s[i:].strip().split("\n")[0].rstrip(";"))


def stable_all():
    s = open(os.path.join(ROOT, "src/serve/motion/serves-stable.js")).read()
    i = s.index("const S = ") + len("const S = ")
    dec = json.JSONDecoder()
    obj, _ = dec.raw_decode(s[i:])
    return obj


def hips(get):
    return (np.array(get("leftHip")) + np.array(get("rightHip"))) / 2


def score(pid, role, clip, st, hand):
    known = clip.get("knownEvents") or EV
    ce, se = clip["events"], st["events"]
    keys = [e for e in EV if e in known and e in ce and e in se]
    cpts = np.array([ce[e] for e in keys]); spts = np.array([se[e] for e in keys])
    rows = np.array(st["rows"]); S = rows.reshape(len(rows), len(N), 3)
    tS = st["t0"] + np.arange(len(rows)) / st["hz"]
    sx = -1.0 if st.get("turned") in ("turned", "sideways") else 1.0
    hit = "right" if hand == "R" else "left"
    arm = [hit + "Shoulder", hit + "Elbow", hit + "Wrist"]
    legs = ["leftKnee", "rightKnee", "leftAnkle", "rightAnkle"]
    errs, per = [], {p[0]: [] for p in PHASES}
    flip_errs = []
    for f in clip["frames"]:
        t = f["t"]
        if t < ce.get("start", cpts[0]) - 0.35 or t > ce["finish"] + 0.05:
            continue
        ts = float(np.interp(t, cpts, spts, left=spts[0] + (t - cpts[0]), right=spts[-1] + (t - cpts[-1])))
        if ts < tS[0] or ts > tS[-1]:
            continue
        k = ts * st["hz"] - st["t0"] * st["hz"]; k0 = int(max(0, min(len(rows) - 2, math.floor(k)))); u = min(1, max(0, k - k0))
        P = S[k0] * (1 - u) + S[k0 + 1] * u
        vw = st.get("view") or {}
        if vw.get("used"):   # through the clip's camera: (x, up) = camera right/up · (x, up, depth)
            A = cam_axes(vw["yaw"], vw["pitch"]); hc = (P[IX["leftHip"]] + P[IX["rightHip"]]) / 2
            P = np.array([[*(A @ (P[q] - hc)), 0.0] for q in range(len(P))]) + np.array([hc[0], hc[1], 0.0])
        J = f["j"]
        if not all(n in J for n in ("leftHip", "rightHip")):
            continue
        ch = hips(lambda n: J[n]); sh = hips(lambda n: [P[IX[n], 0], P[IX[n], 1]])
        d, dflip = {}, {}
        for n in SCORE:
            if n not in J: continue
            c = np.array(J[n]) - ch
            g = np.array([sx * (P[IX[n], 0] - sh[0]), P[IX[n], 1] - sh[1]])
            gf = np.array([-g[0], g[1]])
            d[n] = float(np.hypot(*(c - g))); dflip[n] = float(np.hypot(*(c - gf)))
        if len(d) < 8: continue
        e = float(np.mean(list(d.values()))) * 100
        errs.append((t, e, np.mean([d[n] for n in arm if n in d]) * 100, np.mean([d[n] for n in legs if n in d]) * 100))
        flip_errs.append(float(np.mean(list(dflip.values()))) * 100)
        for name, a, b in PHASES:
            if ce.get(a, -9) <= t < ce.get(b, 9): per[name].append(e)
    if not errs:
        return None
    E = np.array([e[1:] for e in errs])
    ph = {k: round(float(np.mean(v)), 1) for k, v in per.items() if v}
    worst = max(ph, key=ph.get) if ph else "-"
    pose = float(E[:, 0].mean())
    grade = "A" if pose < 6 else "B" if pose < 9 else "C" if pose < 13 else "D"
    return {"pose": round(pose, 1), "arm": round(float(E[:, 1].mean()), 1), "legs": round(float(E[:, 2].mean()), 1),
            "phases": ph, "worst": worst, "grade": grade, "frames": len(errs),
            "mirroredWouldBe": round(float(np.mean(flip_errs)), 1), "source": clip.get("source", "")}


def cam_axes(yaw, pitch):
    th, ph = math.radians(yaw), math.radians(pitch)
    right = np.array([math.cos(th), 0.0, math.sin(th)])
    fwd = np.array([-math.sin(th) * math.cos(ph), -math.sin(ph), math.cos(th) * math.cos(ph)])
    up = np.cross(fwd, right)
    return np.stack([right, up / np.linalg.norm(up)])


def score_game(clip, g, hand, view=None):
    """Same measure on what the game DRAWS: world joints recorded in the browser (x across, z up, in body heights,
    near court, seen from behind) after every game-side step (side-on depth, jump, profile turn, body scale)."""
    known = clip.get("knownEvents") or EV
    ce, ge = clip["events"], g["events"]
    keys = [e for e in EV if e in known and e in ce and e in ge]
    cpts = np.array([ce[e] for e in keys]); gpts = np.array([ge[e] for e in keys])
    gt = np.array([f["t"] for f in g["frames"]])
    hit = "right" if hand == "R" else "left"; arm = [hit + "Shoulder", hit + "Elbow", hit + "Wrist"]
    legs = ["leftKnee", "rightKnee", "leftAnkle", "rightAnkle"]
    errs, per = [], {p[0]: [] for p in PHASES}
    pairs = []
    for f in clip["frames"]:
        t = f["t"]
        if t < ce.get("start", cpts[0]) - 0.35 or t > ce["finish"] + 0.05: continue
        ts = float(np.interp(t, cpts, gpts, left=gpts[0] + (t - cpts[0]), right=gpts[-1] + (t - cpts[-1])))
        if ts < gt[0] or ts > gt[-1]: continue
        k = int(np.argmin(np.abs(gt - ts))); G = g["frames"][k]["j"]; J = f["j"]
        if not all(n in J and n in G for n in ("leftHip", "rightHip")): continue
        pairs.append((t, J, G))
    A = cam_axes(view["yaw"], view["pitch"]) if view and view.get("used") else None
    if A is not None:
        pairs = [(t, J, {n: list(A @ np.array([v[0], v[1], v[2] if len(v) > 2 else 0.0])) for n, v in G.items()}) for t, J, G in pairs]
    else:
        pairs = [(t, J, {n: v[:2] for n, v in G.items()}) for t, J, G in pairs]
    # SIZE: the game sizes a body from the player's real height (bodyScale), the clip from its own estimate; one scale
    # per serve (least squares, hip-centred) puts them on the same size before the shapes are compared.
    num = den = 0.0
    for _, J, G in pairs:
        ch = hips(lambda n: J[n]); gh = hips(lambda n: G[n])
        for n in SCORE:
            if n in J and n in G:
                c = np.array(J[n]) - ch; q = np.array(G[n]) - gh; num += float(c @ q); den += float(c @ c)
    sc = num / den if den else 1.0
    for t, J, G in pairs:
        ch = hips(lambda n: J[n]); gh = hips(lambda n: G[n])
        d = {n: float(np.hypot(*((np.array(J[n]) - ch) * sc - (np.array(G[n]) - gh)))) for n in SCORE if n in J and n in G}
        if len(d) < 8: continue
        e = float(np.mean(list(d.values()))) * 100
        errs.append((e, np.mean([d[n] for n in arm if n in d]) * 100, np.mean([d[n] for n in legs if n in d]) * 100))
        for name, a, b in PHASES:
            if ce.get(a, -9) <= t < ce.get(b, 9): per[name].append(e)
    if not errs: return None
    E = np.array(errs); pose = float(E[:, 0].mean())
    ph = {k: round(float(np.mean(v)), 1) for k, v in per.items() if v}
    return {"pose": round(pose, 1), "arm": round(float(E[:, 1].mean()), 1), "legs": round(float(E[:, 2].mean()), 1), "phases": ph,
            "worst": max(ph, key=ph.get) if ph else "-", "grade": "A" if pose < 6 else "B" if pose < 9 else "C" if pose < 13 else "D", "frames": len(errs), "sizeFit": round(sc, 2)}


def main():
    global GAME
    gp = sys.argv[1] if len(sys.argv) > 1 else None
    GAME = json.load(open(gp)) if gp else None
    stable = stable_all()
    hands = dict(re.findall(r'id: "([a-z-]+)", name: "[^"]+", hand: "([LR])"', open(os.path.join(ROOT, "src/serve/motion/roster-serves.js")).read()))
    out = {}
    for pid in sorted(stable):
        f = os.path.join(ROOT, f"src/serve/motion/{pid}-serve.js")
        if not os.path.exists(f):
            continue
        try:
            clips = js_obj(f, f"SERVE_MOTIONS.{pid}" if pid.isidentifier() else f'SERVE_MOTIONS["{pid}"]')
        except Exception as ex:
            print(pid, "cannot read", ex); continue
        for role in ("first", "second"):
            clip = clips.get(role) or (clips.get("first") if role == "second" and pid != "fritz" else None)
            st = stable[pid].get(role)
            if not clip or not st or "frames" not in clip:
                continue
            r = score(pid, role, clip, st, hands.get(pid, "R"))
            if r:
                gk = f"{pid}.{role}"
                if GAME and gk in GAME:
                    r["game"] = score_game(clip, GAME[gk], hands.get(pid, "R"), st.get("view"))
                    if st.get("view", {}).get("used"): r["camera"] = [st["view"]["yaw"], st["view"]["pitch"]]
                out[gk] = r
    json.dump(out, open(os.path.join(ROOT, "datasets/serves/ACCURACY.json"), "w"), indent=1)
    lines = ["# Serve accuracy: game serve vs the clip it follows", "",
             "Generated by `datasets/serves/tools/serve_accuracy.py`. Errors in % of body height (5 % of a 1.90 m player = 9.5 cm), "
             "joints centred on the hips, across + height (the clip has no depth). Grade A < 6 %, B < 9 %, C < 13 %, D otherwise.", "",
             "Clips filmed at an angle are compared through their own camera (yaw, pitch in the Camera column: the game's 3D pose "
             "is viewed the way the clip's camera saw it). **Motion data** = serves-stable.js against the clip. **In game** = the pose the game draws (recorded in the browser, "
             "`poses.json` given as the first argument), the number that matters for what you see.", "",
             "| Serve | In game grade | In game pose | Arm | Legs | Stance | Toss | Drive | Landing | Camera (yaw, pitch) | Motion data grade |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    key = lambda kv: -(kv[1].get("game") or kv[1])["pose"]
    for k, r in sorted(out.items(), key=key):
        gm = r.get("game") or {}; p = gm.get("phases", {})
        lines.append(f"| {k} | **{gm.get('grade', '-')}** | {gm.get('pose', '-')} | {gm.get('arm', '-')} | {gm.get('legs', '-')} | {p.get('stance', '-')} | "
                     f"{p.get('toss', '-')} | {p.get('drive', '-')} | {p.get('landing', '-')} | {r.get('camera', 'behind, level')} | {r['grade']} |")
    open(os.path.join(ROOT, "datasets/serves/ACCURACY.md"), "w").write("\n".join(lines) + "\n")
    for k, r in sorted(out.items(), key=key):
        gm = r.get("game") or {}
        print(f"{k:26s} game {gm.get('grade', '-')} {gm.get('pose', '-'):>5}  arm {gm.get('arm', '-'):>5}  legs {gm.get('legs', '-'):>5} "
              f"{gm.get('phases', '')}   | data {r['grade']} {r['pose']}")


if __name__ == "__main__":
    main()

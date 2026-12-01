#!/usr/bin/env python3
"""Scan every roster serve variant for glitch signatures (data-only: numpy + file reads).

Usage : python3 datasets/serves/tools/scan_serves.py --out DIR [--write-qa]
        (runs dump_runtime.js with node itself; data-only: numpy + file reads; never opens a browser or reads video)
Input : JSON dumps from dump_runtime.js (what the browser holds after loading the given scripts):
          viewer_runtime.json = roster-serves.js only (what src/serve/motion/viewer.html loads)
          game_runtime.json   = roster-serves.js + serves-stable.js + alcaraz-poetry.js + alcaraz-tracked.js (index.html order)
Checks (per frame; thresholds are ESTIMATED = mine, not measured; see THRESH):
  bone_short / bone_long : 3D length of a limb bone vs the variant's own robust p90 length of that bone.
                           Bones never change length (skill rule 1), so a 3D ratio far from 1 is a tracking error.
  bone_jump              : bone length change between consecutive frames, as a share of the p90 length.
  lr_swap                : the left->right axis of shoulders / hips / knees / ankles turns by more than a limit between frames
                           (horizontal x,z plane; a real L/R label swap is ~180 deg).
  lr_axis_disagree       : shoulder axis vs hip axis (and knee axis vs hip axis) disagree by more than a limit (horizontal).
  elbow_overflex / knee_overflex : flexion beyond the table maximum (elbow 150, knee 140; skill table).
  knee_reverse           : knee bends toward the back of the foot (hinge goes the wrong way): bend direction vs toe-heel.
  hinge_flip             : hinge-plane normal of elbow / knee reverses between consecutive frames while both are bent.
  angle_jump             : elbow / knee flexion changes faster than a limit between consecutive frames.
  lr_axis_disagree:shoulders_vs_hips : hard (round 2): the SHOULDER joints of that frame are not measured (viewer leaves them out).
  yaw_outlier            : the shoulder axis and the hip axis both point >60 deg away (horizontal plane) from the median of the 6 nearest
                           frames: a whole-body yaw / depth-sign flip for one or two frames (Shelton serve05 frames 5, 6, 13). Whole frame unmeasured.
  spike                  : isolated outlier frame: a joint is far from the mean of its two neighbours while the neighbours agree with each other.
  nan_or_missing         : a joint is not finite.
Low confidence: roster-serves.js rows hold NO per-keypoint confidence (t + xyz only). Where a source 2D file with
confidence exists (datasets/serves/**/*.keypoints.json), --conf adds a separate table (conf_scan.py logic below).
"""
import json, sys, csv, math, argparse, os
import numpy as np

THRESH = {  # all ESTIMATED (mine); change here only
    "bone_short": 0.75,        # length / p90 below this
    "bone_long": 1.15,         # length / p90 above this
    "bone_jump": 0.20,         # |dlen| / p90 between consecutive frames
    "lr_swap_deg": 70.0,       # horizontal axis turn between consecutive frames
    "lr_disagree_deg": 100.0,  # shoulder axis vs hip axis (skill: separation ~20+-11 deg, so 100 is far outside)
    "elbow_max_flex": 150.0,   # skill table: elbow 0-145/150
    "knee_max_flex": 140.0,    # skill table: knee 0-135/140
    "knee_reverse_cos": -0.3,  # cos(bend direction, foot forward) below this, with flexion > 25 deg
    "hinge_min_flex": 30.0,    # only test hinge-plane flips when both frames are bent this much
    "jump_deg_per_s": 1500.0,  # angle change rate, and also at least 25 deg in one step
    "jump_min_deg": 25.0,
    "axis_min_len": 0.06,      # BH; a left->right axis shorter than this (either frame) is edge-on, its direction is not tested
    "disagree_min_len": 0.04,  # BH; shoulder-vs-hip (and knee-vs-hip) disagreement is tested when both axes are at least this long. 0.04 (below axis_min_len)
                               # so Shelton 2nd serve frame 64 (shoulder axis 0.045 BH, 132 deg off the hips) is tested; ESTIMATED, tuned on that frame (RD round 1)
    "yaw_dev_deg": 60.0,       # whole-body yaw outlier: shoulder AND hip axis angle differ from the median of the 6 nearest frames by more than this (60 chosen so Shelton frame 13, hips 66 deg, is caught)
    "spike_dev": 0.25,         # BH; joint farther than this from the mean of its two neighbours ...
    "spike_nb_agree": 0.5,     # ... while those two neighbours agree (their distance < this x the deviation) = isolated outlier frame
}
BONES = {
    "upperArm_L": ("leftShoulder", "leftElbow"), "upperArm_R": ("rightShoulder", "rightElbow"),
    "forearm_L": ("leftElbow", "leftWrist"), "forearm_R": ("rightElbow", "rightWrist"),
    "thigh_L": ("leftHip", "leftKnee"), "thigh_R": ("rightHip", "rightKnee"),
    "shank_L": ("leftKnee", "leftAnkle"), "shank_R": ("rightKnee", "rightAnkle"),
}
HINGES = {"elbow_L": ("leftShoulder", "leftElbow", "leftWrist"), "elbow_R": ("rightShoulder", "rightElbow", "rightWrist"),
          "knee_L": ("leftHip", "leftKnee", "leftAnkle"), "knee_R": ("rightHip", "rightKnee", "rightAnkle")}
AXES = {"shoulders": ("leftShoulder", "rightShoulder"), "hips": ("leftHip", "rightHip"),
        "knees": ("leftKnee", "rightKnee"), "ankles": ("leftAnkle", "rightAnkle")}
FOOT = {"knee_L": ("leftHeel", "leftToe"), "knee_R": ("rightHeel", "rightToe")}


def unit(v):
    n = np.linalg.norm(v, axis=-1, keepdims=True)
    return v / np.where(n < 1e-9, 1, n)


def flex_deg(a, b, c):
    """flexion = 180 - interior angle at b (0 = straight)."""
    u, v = unit(a - b), unit(c - b)
    ang = np.degrees(np.arccos(np.clip((u * v).sum(-1), -1, 1)))
    return 180.0 - ang


def horiz_angle_between(a, b):
    a2, b2 = a[..., [0, 2]], b[..., [0, 2]]
    na, nb = np.linalg.norm(a2, axis=-1), np.linalg.norm(b2, axis=-1)
    cos = (a2 * b2).sum(-1) / np.where(na * nb < 1e-9, np.nan, na * nb)
    return np.degrees(np.arccos(np.clip(cos, -1, 1)))


def scan_variant(names, v, th=THRESH):
    I = {n: i for i, n in enumerate(names)}
    a = np.array(v["frames"], float)
    t = a[:, 0]
    J = a[:, 1:].reshape(len(a), 21, 3)
    P = lambda n: J[:, I[n]]
    hits = []
    add = lambda k, check, val, thr, note="": hits.append({"frame": int(k), "t": round(float(t[k]), 4), "check": check, "value": None if val is None else round(float(val), 3), "threshold": thr, "note": note})
    bad = ~np.isfinite(J).all(axis=(1, 2))
    for k in np.where(bad)[0]:
        add(k, "nan_or_missing", None, "finite", "joint not finite")
    good = ~bad
    # bone lengths
    lens = {}
    for name, (p, q) in BONES.items():
        L = np.linalg.norm(P(p) - P(q), axis=1)
        lens[name] = L
        p90 = np.nanpercentile(L[good], 90)
        for k in range(len(L)):
            if not good[k]:
                continue
            r = L[k] / p90
            if r < th["bone_short"]:
                add(k, "bone_short:" + name, r, f"<{th['bone_short']} x p90 ({p90:.3f} BH)")
            elif r > th["bone_long"]:
                add(k, "bone_long:" + name, r, f">{th['bone_long']} x p90 ({p90:.3f} BH)")
            if k > 0 and good[k - 1]:
                d = abs(L[k] - L[k - 1]) / p90
                if d > th["bone_jump"]:
                    add(k, "bone_jump:" + name, d, f">{th['bone_jump']} x p90 per frame ({p90:.3f} BH)")
    # left/right axes
    ax = {n: P(r) - P(l) for n, (l, r) in AXES.items()}
    for n, A in ax.items():
        turn = horiz_angle_between(A[1:], A[:-1])
        hl = np.linalg.norm(A[:, [0, 2]], axis=1)
        turn = np.where((hl[1:] >= th["axis_min_len"]) & (hl[:-1] >= th["axis_min_len"]), turn, 0)
        for k in np.where(turn > th["lr_swap_deg"])[0]:
            add(k + 1, "lr_swap:" + n, turn[k], f">{th['lr_swap_deg']} deg per frame", f"axis turned {turn[k]:.0f} deg from frame {k}")
    hl_ = np.linalg.norm(ax["hips"][:, [0, 2]], axis=1)
    for n in ("knees",):
        d = horiz_angle_between(ax[n], ax["hips"])
        d = np.where((np.linalg.norm(ax[n][:, [0, 2]], axis=1) >= th["disagree_min_len"]) & (hl_ >= th["disagree_min_len"]), d, 0)
        for k in np.where(d > th["lr_disagree_deg"])[0]:
            add(k, "lr_axis_disagree:" + n + "_vs_hips", d[k], f">{th['lr_disagree_deg']} deg")
    d = horiz_angle_between(ax["shoulders"], ax["hips"])
    d = np.where((np.linalg.norm(ax["shoulders"][:, [0, 2]], axis=1) >= th["disagree_min_len"]) & (hl_ >= th["disagree_min_len"]), d, 0)
    for k in np.where(d > th["lr_disagree_deg"])[0]:
        add(k, "lr_axis_disagree:shoulders_vs_hips", d[k], f">{th['lr_disagree_deg']} deg")
    # whole-body yaw outliers (shoulder and hip axes both flip away from their neighbours)
    def yaw(A):
        return np.degrees(np.arctan2(A[:, 2], A[:, 0])), np.linalg.norm(A[:, [0, 2]], axis=1)
    ys, ysl = yaw(ax["shoulders"]); yh, yhl = yaw(ax["hips"])
    cdiff = lambda a, b: (a - b + 180.0) % 360.0 - 180.0
    for k in range(len(t)):
        nb = [g for g in (k - 3, k - 2, k - 1, k + 1, k + 2, k + 3) if 0 <= g < len(t) and good[g] and ysl[g] >= th["axis_min_len"] and yhl[g] >= th["axis_min_len"]]
        if len(nb) < 4 or not good[k] or ysl[k] < th["axis_min_len"] or yhl[k] < th["axis_min_len"]:
            continue
        ms = ys[nb[0]] + np.median([cdiff(ys[g], ys[nb[0]]) for g in nb]); mh = yh[nb[0]] + np.median([cdiff(yh[g], yh[nb[0]]) for g in nb])
        ds, dh = abs(cdiff(ys[k], ms)), abs(cdiff(yh[k], mh))
        if ds > th["yaw_dev_deg"] and dh > th["yaw_dev_deg"]:
            add(k, "yaw_outlier", min(ds, dh), f">{th['yaw_dev_deg']} deg from the 6 nearest frames (shoulders {ds:.0f}, hips {dh:.0f})", "whole frame x,z unreliable")
    # isolated outlier frames
    for k in range(1, len(t) - 1):
        if not (good[k] and good[k - 1] and good[k + 1]):
            continue
        dev = np.linalg.norm(J[k] - (J[k - 1] + J[k + 1]) / 2, axis=1)
        nb = np.linalg.norm(J[k + 1] - J[k - 1], axis=1)
        for j in np.where((dev > th["spike_dev"]) & (nb < th["spike_nb_agree"] * dev))[0]:
            add(k, "spike:" + names[j], dev[j], f">{th['spike_dev']} BH from neighbours' mean, neighbours agree (<{th['spike_nb_agree']}x)", f"neighbour gap {nb[j]:.2f} BH")
    # hinges
    flex, normal = {}, {}
    for name, (a_, b_, c_) in HINGES.items():
        F = flex_deg(P(a_), P(b_), P(c_))
        flex[name] = F
        normal[name] = unit(np.cross(P(b_) - P(a_), P(c_) - P(b_)))
        mx = th["elbow_max_flex"] if name.startswith("elbow") else th["knee_max_flex"]
        for k in np.where(F > mx)[0]:
            add(k, ("elbow_overflex:" if name.startswith("elbow") else "knee_overflex:") + name, F[k], f">{mx} deg")
        dF = np.abs(np.diff(F)); dt = np.maximum(np.diff(t), 1e-3)
        for k in np.where((dF / dt > th["jump_deg_per_s"]) & (dF > th["jump_min_deg"]))[0]:
            add(k + 1, "angle_jump:" + name, dF[k], f">{th['jump_min_deg']} deg and >{th['jump_deg_per_s']:.0f} deg/s", f"{F[k]:.0f}->{F[k+1]:.0f} deg in {dt[k]*1000:.0f} ms")
        both = (F[1:] > th["hinge_min_flex"]) & (F[:-1] > th["hinge_min_flex"])
        dot = (normal[name][1:] * normal[name][:-1]).sum(-1)
        for k in np.where(both & (dot < 0))[0]:
            add(k + 1, "hinge_flip:" + name, dot[k], "dot(normal) < 0 while both flex > %d deg" % th["hinge_min_flex"])
    for name, (h, tt) in FOOT.items():
        if v.get("stabilized"):
            break  # toe/heel are not measured in the stabilised serves (Vision 2D has no toes; they come from the roster serve), so the foot direction is not evidence
        hip, kn, an = P(HINGES[name][0]), P(HINGES[name][1]), P(HINGES[name][2])
        ln = unit(an - hip)
        off = (kn - hip) - ((kn - hip) * ln).sum(-1, keepdims=True) * ln
        f = P(tt) - P(h); f[:, 1] = 0
        off[:, 1] = 0  # compare in the horizontal plane
        fl = np.linalg.norm(f, axis=1); ol = np.linalg.norm(off, axis=1)
        cos = (unit(off) * unit(f)).sum(-1)
        for k in np.where((flex[name] > 25) & (fl > 0.03) & (ol > 0.02) & (cos < th["knee_reverse_cos"]))[0]:
            add(k, "knee_reverse:" + name, cos[k], f"cos<{th['knee_reverse_cos']} with flex>25")
    return hits, {"frames": len(t), "duration_s": float(t[-1]), "dt_mean_ms": float(np.mean(np.diff(t)) * 1000) if len(t) > 1 else None}



NAMES = ["nose", "leftEar", "rightEar", "leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist", "leftIndex", "rightIndex", "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle", "leftHeel", "rightHeel", "leftToe", "rightToe"]
LOADS = {
    "viewer(roster-serves.js only)": ["roster-serves.js"],
    "game(roster+stable+alcaraz)": ["roster-serves.js", "serves-stable.js", "alcaraz-poetry.js", "alcaraz-tracked.js"],
}
REJECT_SPIKE = "spike"          # joint-level: that joint is not measured in that frame
REJECT_DISTAL = {"elbow_overflex": ("Wrist", "Index"), "knee_overflex": ("Ankle", "Heel", "Toe")}  # distal joints of an impossible hinge


def dump(repo, scripts, out):
    import subprocess
    subprocess.run(["node", os.path.join(repo, "datasets/serves/tools/dump_runtime.js"), repo, out] + scripts, check=True, stdout=subprocess.DEVNULL)


def run(dump_path, label, only=None):
    d = json.load(open(dump_path))
    rows, summ = [], []
    for p in d["players"]:
        for v in p["variants"]:
            if only and only not in v["key"]:
                continue
            hits, meta = scan_variant(d["names"], v)
            for h in hits:
                rows.append({"load": label, "player": p["id"], "variant": v["key"], "kind": v["kind"], "role": v.get("role"), "quality": v.get("quality"), "reused": bool(v.get("reused")), **h})
            summ.append({"load": label, "player": p["id"], "variant": v["key"], "kind": v["kind"], "role": v.get("role"), "quality": v.get("quality"), "reused": bool(v.get("reused")), "hits": len(hits), "frames_with_hits": len({h["frame"] for h in hits}), **meta})
    return rows, summ


def reject_map(rows):
    """{variant_key: {frame: {"joints": [...], "why": "..."}}} from the hard checks only (yaw_outlier, spike, elbow/knee over max flexion)."""
    out = {}
    for r in rows:
        chk = r["check"]
        base, _, arg = chk.partition(":")
        joints = None
        if base == "yaw_outlier":
            joints = list(NAMES)
        elif chk == "lr_axis_disagree:shoulders_vs_hips":
            joints = ["leftShoulder", "rightShoulder"]   # which pair is wrong is not known; the shoulder pair is the one that flips
        elif base == REJECT_SPIKE:
            joints = [arg]
        elif base in REJECT_DISTAL:
            side = "left" if arg.endswith("_L") else "right"
            joints = [side + j for j in REJECT_DISTAL[base]]
        if not joints:
            continue
        e = out.setdefault(r["variant"], {}).setdefault(r["frame"], {"joints": [], "why": []})
        e["joints"] += [j for j in joints if j not in e["joints"]]
        e["why"].append(f"{chk} {r['value']}")
    return {k: {str(f): {"joints": v["joints"], "why": "; ".join(v["why"])} for f, v in sorted(fr.items())} for k, fr in out.items()}


def write_qa_js(path, qa, thresholds):
    hdr = ("/* Generated by datasets/serves/tools/scan_serves.py --write-qa. Do not edit by hand.\n"
           "   Frames the scan could not trust, per variant: {variantKey: {frameIndex: {joints:[...], why}}}.\n"
           "   Only src/serve/motion/viewer.html reads this (the game does not load it). A listed joint is shown as not measured in that frame.\n"
           "   Keys: <player>|slot-first|slot-second = what the game plays; <clipId>|<role> = a raw package clip (listed in the viewer as 'raw package clip').\n"
           "   Rules (thresholds ESTIMATED, mine): " + json.dumps({k: thresholds[k] for k in ("yaw_dev_deg", "spike_dev", "spike_nb_agree", "elbow_max_flex", "knee_max_flex")}) + " */\n")
    open(path, "w").write(hdr + "window.SERVE_QA = " + json.dumps(qa, separators=(",", ":"), sort_keys=True) + ";\n")


def write_outputs(rows, summ, out_prefix, first="shelton"):
    order = lambda r: (r["player"] != first, r["player"], r["load"], r["variant"], r["frame"], r["check"])
    rows = sorted(rows, key=order)
    summ = sorted(summ, key=lambda r: (r["player"] != first, r["player"], r["load"], r["variant"]))
    cols = ["load", "player", "variant", "kind", "role", "quality", "reused", "frame", "t", "check", "value", "threshold", "note"]
    with open(out_prefix + "_hits.csv", "w", newline="") as f:
        w = csv.DictWriter(f, cols); w.writeheader(); [w.writerow({c: r.get(c) for c in cols}) for r in rows]
    with open(out_prefix + "_summary.csv", "w", newline="") as f:
        sc = ["load", "player", "variant", "kind", "role", "quality", "reused", "frames", "duration_s", "dt_mean_ms", "hits", "frames_with_hits"]
        w = csv.DictWriter(f, sc); w.writeheader(); [w.writerow({c: r.get(c) for c in sc}) for r in summ]
    return rows, summ


# ---------------------------------------------------------------- low confidence (2D source clips)
LIMB = ["leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist", "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle"]
CONF_THR = 0.30  # ESTIMATED


def conf_scan(repo, out_csv):
    """Apple Vision 2D clips (datasets/serves/**/*.keypoints.json, not *.yolo.*) store x, y, conf per joint. roster-serves.js rows store no confidence."""
    import glob
    rows, summ = [], []
    for p in sorted(glob.glob(os.path.join(repo, "datasets/serves/**/*.keypoints.json"), recursive=True)):
        if ".yolo." in p:
            continue
        rel = os.path.relpath(p, repo)
        try:
            d = json.load(open(p))
        except Exception as e:
            summ.append((rel, 0, 0, "unreadable: %s" % e)); continue
        n = 0; hit = 0
        for f in d.get("frames") or []:
            j = f.get("joints") or {}
            if not j:
                continue
            n += 1
            low = [(k, None if k not in j else round(j[k][2], 2)) for k in LIMB if k not in j or j[k][2] < CONF_THR]
            if low:
                hit += 1
                rows.append({"file": rel, "frame": f.get("i"), "t": f.get("t"), "n_low": len(low), "low": ";".join(f"{k}={'missing' if c is None else c}" for k, c in low)})
        summ.append((rel, n, hit, ""))
    rows.sort(key=lambda r: ("shelton" not in r["file"].lower(), r["file"], r["frame"] if r["frame"] is not None else -1))
    with open(out_csv, "w", newline="") as f:
        w = csv.DictWriter(f, ["file", "frame", "t", "n_low", "low"]); w.writeheader(); w.writerows(rows)
    with open(out_csv.replace(".csv", "_summary.csv"), "w", newline="") as f:
        w = csv.writer(f); w.writerow(["file", "frames_with_joints", "frames_with_low_conf_limb_joint", "note"]); w.writerows(sorted(summ, key=lambda s: ("shelton" not in s[0].lower(), s[0])))
    return rows, summ


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../..")))
    ap.add_argument("--out", required=True, help="output directory")
    ap.add_argument("--write-qa", action="store_true", help="write src/serve/motion/serve-qa.js from the hard checks")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    allrows, allsumm = [], []
    for label, scripts in LOADS.items():
        dp = os.path.join(a.out, "runtime_%s.json" % ("viewer" if label.startswith("viewer") else "game"))
        dump(a.repo, scripts, dp)
        r, s = run(dp, label)
        allrows += r; allsumm += s
    rows, summ = write_outputs(allrows, allsumm, os.path.join(a.out, "scan"))
    cr, cs = conf_scan(a.repo, os.path.join(a.out, "conf.csv"))
    print(len(rows), "hits;", len(summ), "variants;", len(cr), "low-confidence 2D frames in", len(cs), "files")
    if a.write_qa:
                # (round 2) the viewer lists, per first/second serve, the game's slot AND the raw package clip (except a reused copy), and every extra clip,
        # so every raw catalog variant that is not a reused copy is reachable: nothing here is dead data.
        qa = reject_map([r for r in rows if r["load"].startswith("game") and r["kind"] == "slot"] +
                        [r for r in rows if r["load"].startswith("viewer") and r["kind"] == "catalog" and not r["reused"]])
        path = os.path.join(a.repo, "src/serve/motion/serve-qa.js")
        write_qa_js(path, qa, THRESH)
        print("wrote", path, sum(len(v) for v in qa.values()), "frames in", len(qa), "variants")


if __name__ == "__main__":
    main()

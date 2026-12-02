"""Tests for datasets/serves/tools/scan_serves.py (synthetic controls + the real Shelton frames). Run: python3 -m pytest tests/test_scan_serves.py"""
import copy, json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "datasets", "serves", "tools"))
import scan_serves as S

NAMES = ["nose", "leftEar", "rightEar", "leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist", "leftIndex", "rightIndex", "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle", "leftHeel", "rightHeel", "leftToe", "rightToe"]
I = {n: i for i, n in enumerate(NAMES)}
BASE = {"nose": (0, .93, .03), "leftEar": (-.05, .93, 0), "rightEar": (.05, .93, 0), "leftShoulder": (-.11, .82, 0), "rightShoulder": (.11, .82, 0),
        "leftElbow": (-.12, .62, 0), "rightElbow": (.12, .62, 0), "leftWrist": (-.12, .45, .0), "rightWrist": (.12, .45, 0), "leftIndex": (-.12, .40, 0), "rightIndex": (.12, .40, 0),
        "leftHip": (-.07, .53, 0), "rightHip": (.07, .53, 0), "leftKnee": (-.07, .28, .0), "rightKnee": (.07, .28, 0), "leftAnkle": (-.07, .05, 0), "rightAnkle": (.07, .05, 0),
        "leftHeel": (-.07, .02, -.03), "rightHeel": (.07, .02, -.03), "leftToe": (-.07, .02, .1), "rightToe": (.07, .02, .1)}


def clean_variant(n=30):
    frames = []
    for k in range(n):
        t = k * 0.05
        row = [t]
        for nm in NAMES:
            x, y, z = BASE[nm]
            row += [x + 0.004 * math.sin(3 * t + I[nm]), y + 0.004 * math.sin(2 * t + I[nm]), z + 0.004 * math.sin(4 * t)]
        frames.append(row)
    return {"frames": frames, "stabilized": False}


def checks(v, prefix=None):
    hits, _ = S.scan_variant(NAMES, v)
    return {(h["frame"], h["check"]) for h in hits if prefix is None or h["check"].startswith(prefix)}


def set_joint(v, k, name, xyz):
    v["frames"][k][1 + 3 * I[name]: 4 + 3 * I[name]] = list(xyz)


def test_clean_control_has_no_hits():
    assert checks(clean_variant()) == set()


def test_negative_control_spike_is_flagged():
    v = clean_variant(); set_joint(v, 10, "rightWrist", (0.12, 1.25, 0.1))
    assert (10, "spike:rightWrist") in checks(v)


def test_negative_control_lr_swap_is_flagged():
    v = clean_variant()
    for a, b in (("leftShoulder", "rightShoulder"), ("leftHip", "rightHip")):
        fa, fb = v["frames"][12][1 + 3 * I[a]: 4 + 3 * I[a]], v["frames"][12][1 + 3 * I[b]: 4 + 3 * I[b]]
        set_joint(v, 12, a, fb); set_joint(v, 12, b, fa)
    c = checks(v)
    assert (12, "lr_swap:shoulders") in c and (12, "lr_swap:hips") in c


def test_negative_control_stretched_bone_and_overflex():
    v = clean_variant(); set_joint(v, 8, "leftElbow", (-.12, .82 - 0.5, 0))   # upper arm 3x longer
    assert (8, "bone_long:upperArm_L") in checks(v)
    v = clean_variant(); set_joint(v, 5, "rightWrist", (0.115, 0.83, 0.0))    # forearm folded onto the upper arm: flex ~170 deg
    assert (5, "elbow_overflex:elbow_R") in checks(v)


def test_negative_control_whole_body_yaw_flip_is_flagged():
    v = clean_variant()
    # rotate the whole upper+lower body of frame 12 by 100 degrees about the vertical through the origin
    th = math.radians(100)
    for n in NAMES:
        x, y, z = v["frames"][12][1 + 3 * I[n]: 4 + 3 * I[n]]
        set_joint(v, 12, n, (x * math.cos(th) + z * math.sin(th), y, -x * math.sin(th) + z * math.cos(th)))
    assert (12, "yaw_outlier") in checks(v)
    assert not any(c == "yaw_outlier" for _, c in checks(clean_variant()))


def swap(v, k, a, b):
    fa, fb = list(v["frames"][k][1 + 3 * I[a]: 4 + 3 * I[a]]), list(v["frames"][k][1 + 3 * I[b]: 4 + 3 * I[b]])
    set_joint(v, k, a, fb); set_joint(v, k, b, fa)


def test_planted_shoulder_flip_is_flagged_at_the_planted_frames_and_rejects_the_shoulders():
    # round 2: the shoulder pair flips for frames 20-24 while the hips do not (Shelton 2nd serve, game frames 64-71)
    v = clean_variant(30)
    for k in range(20, 25):
        swap(v, k, "leftShoulder", "rightShoulder")
    c = checks(v, "lr_axis_disagree:shoulders_vs_hips")
    assert {f for f, _ in c} == {20, 21, 22, 23, 24}
    hits, _ = S.scan_variant(NAMES, v)
    rows = [{"variant": "p", **h} for h in hits]
    m = S.reject_map(rows)["p"]
    assert {int(k) for k in m} >= {20, 21, 22, 23, 24}
    assert m["22"]["joints"] == ["leftShoulder", "rightShoulder"] or set(m["22"]["joints"]) >= {"leftShoulder", "rightShoulder"}
    # clean control: no flip, no flag; and a short (edge-on, < 0.04 BH) shoulder axis is not judged
    assert not checks(clean_variant(30), "lr_axis_disagree")
    v2 = clean_variant(30)
    for k in range(10, 14):
        set_joint(v2, k, "leftShoulder", (0.005, 0.82, 0)); set_joint(v2, k, "rightShoulder", (-0.005, 0.82, 0))
    assert not checks(v2, "lr_axis_disagree:shoulders_vs_hips")


def test_nan_frame_is_flagged_not_crashing():
    v = clean_variant(); set_joint(v, 3, "nose", (float("nan"), 0, 0))
    assert (3, "nan_or_missing") in checks(v)


def test_reject_map_blanks_only_the_bad_joint():
    rows = [{"variant": "x", "frame": 4, "check": "spike:rightWrist", "value": 0.8}, {"variant": "x", "frame": 5, "check": "bone_short:upperArm_L", "value": 0.5}]
    m = S.reject_map(rows)
    assert m == {"x": {"4": {"joints": ["rightWrist"], "why": "spike:rightWrist 0.8"}}}


def test_real_shelton_serve05_isolated_wrist_spikes():
    dump = os.path.join(os.path.dirname(__file__), "..", ".scan_tmp_runtime.json")
    S.dump(os.path.join(os.path.dirname(__file__), ".."), ["roster-serves.js"], dump)
    try:
        d = json.load(open(dump))
    finally:
        os.remove(dump)
    sh = next(p for p in d["players"] if p["id"] == "shelton")
    v = next(v for v in sh["variants"] if v["key"].endswith("serve05|first"))
    c = checks(v, "spike:")
    yaw = checks(v, "yaw_outlier")
    assert {5, 6, 13} <= {f for f, _ in yaw} and not any(f in (4, 7, 12, 14) for f, _ in yaw)
    # round 2: Shelton's smoothed 2nd serve (game slot) frames 64-71 are flagged as a shoulder-vs-hip flip
    dg = os.path.join(os.path.dirname(__file__), "..", ".scan_tmp_game.json")
    S.dump(os.path.join(os.path.dirname(__file__), ".."), S.LOADS["game(roster+stable+alcaraz)"], dg)
    try:
        g = json.load(open(dg))
    finally:
        os.remove(dg)
    vs = next(v for p in g["players"] if p["id"] == "shelton" for v in p["variants"] if v["key"] == "shelton|slot-second")
    assert {f for f, _ in checks(vs, "lr_axis_disagree:shoulders_vs_hips")} == set(range(64, 72))
    assert (4, "spike:rightWrist") in c and (12, "spike:rightWrist") in c and (13, "spike:leftAnkle") in c
    # the real toss (frames 17-23) is a smooth rise, not an isolated spike
    assert not any(16 <= f <= 22 and "Wrist" in ch for f, ch in c)

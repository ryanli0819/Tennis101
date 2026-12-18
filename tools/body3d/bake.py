"""Bake the 3D bodies: measure every pro's front and back figure (assets/sprites/<id>/gallery-*.png) row by row and write
src/body/body3d-data.js. Run from the repo root: python3 -I tools/body3d/bake.py   (needs Pillow and numpy; edit this, never the output)
Units: pixels of an 800 px tall figure (1 H = 800). x is measured toward HIS RIGHT from the middle of the figure, y down from the crown.
Each ring = [y, front x0, x1, back x0, x1] with x0 < x1. MEASURED: the outlines. GAME-DESIGN: the joint rows (JY) and the depths (body3d.js)."""
import glob, json, os
import numpy as np
from PIL import Image
JY = dict(shoulder=148, armTop=162, elbow=298, wrist=408, hip=380, knee=572, ankle=764)   # the game's own bone heights (StrokeChain.bodyOf: shoulder 0.818 H, hip 0.53 H, knee 0.285 H, ankle 0.039 H)
def runs(r, m=6):
    d = np.diff(np.concatenate([[0], r.astype(int), [0]])); return [(int(s), int(e)) for s, e in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if e - s > m]
def hexc(c): return "#%02x%02x%02x" % tuple(int(v) for v in c)
def med(px): return hexc(np.median(px, axis=0)) if len(px) else "#888888"
def view(path, back):
    im = np.array(Image.open(path).convert("RGBA")); a = im[:, :, 3] > 128; h, w = a.shape
    rows = [runs(a[y]) for y in range(h)]
    legs = [rows[y] for y in range(520, 700) if len(rows[y]) == 2]
    cx = float(np.median([(r[0][0] + r[1][1]) / 2 for r in legs]))          # the middle between the legs
    toR = (lambda x: x - cx) if back else (lambda x: cx - x)                # image x -> toward his right
    R = lambda s, e: tuple(sorted((toR(s), toR(e))))
    arms = {1: {}, -1: {}}; torso = {}
    ok = [y for y in range(235, 480) if len(rows[y]) >= 3 and rows[y][0][1] < cx < rows[y][-1][0]]
    pit, last = ok[0], ok[-1]
    for y in ok:
        L, Rr = rows[y][0], rows[y][-1]
        for s, e in (L, Rr): r = R(s, e); arms[1 if sum(r) > 0 else -1][y] = r
        if y < 430: torso[y] = R(rows[y][1][0], rows[y][-2][1])
    for sd in (1, -1):                                                        # up to the shoulder: the outline outside, a straight armhole inside
        y0 = min(arms[sd]); o = arms[sd][y0]; inn, out = (o[0], o[1]) if sd > 0 else (o[1], o[0]); wid = abs(out - inn)
        for y in range(148, y0):
            if not rows[y]: continue
            b = R(rows[y][0][0], rows[y][-1][1]); edge = b[1] if sd > 0 else b[0]
            i = inn - sd * 0.10 * (y0 - y); i = sd * min(abs(i), abs(edge) - 0.55 * wid)
            arms[sd][y] = tuple(sorted((i, edge)))
        hb = max(arms[sd])                                                    # fingers below the last 3-run row
        for y in range(hb + 1, min(hb + 14, h)):
            rr = [r for r in rows[y] if (toR((r[0] + r[1]) / 2)) * sd > 60]
            if len(rows[y]) >= 3 and rr: arms[sd][y] = R(*rr[0 if not back else -1])
    inner = lambda y: (arms[-1].get(y, (0, 0))[1], arms[1].get(y, (0, 0))[0])
    for y in range(118, 480):
        if y in torso or not rows[y]: continue
        b = R(rows[y][0][0], rows[y][-1][1])
        if y < pit: lo, hi = inner(y) if y >= 148 else b; torso[y] = (max(b[0], lo - 10), min(b[1], hi + 10))
        else:
            mid = [r for r in rows[y] if abs(toR((r[0] + r[1]) / 2)) < 95]
            if mid: torso[y] = R(mid[0][0], mid[-1][1])
    leg = {1: {}, -1: {}}
    for y in range(400, 775):
        mid = [r for r in rows[y] if abs(toR((r[0] + r[1]) / 2)) < 85 and r[1] - r[0] > 18]
        if len(mid) >= 2 and y > 440 and mid[0][1] <= cx + 4 and mid[-1][0] >= cx - 4:
            for r in (mid[0], mid[-1]): r = R(*r); leg[1 if sum(r) > 0 else -1][y] = r
        elif y in torso: lo, hi = torso[y]; leg[-1][y] = (lo, 0); leg[1][y] = (0, hi)
    head = {y: R(rows[y][0][0], rows[y][-1][1]) for y in range(1, 150) if rows[y]}
    g = lambda y0, y1, x0, x1: im[y0:y1, max(0, int(cx + x0)):int(cx + x1)][a[y0:y1, max(0, int(cx + x0)):int(cx + x1)]][:, :3]
    shoe = im[760:798][a[760:798]][:, :3]; lum = shoe.sum(1)
    col = dict(shirt=med(g(240, 360, -50, 50)), shorts=med(g(425, 455, -60, 60)), shoe=med(shoe[lum > np.percentile(lum, 35)]),
               sole=med(im[790:798][a[790:798]][:, :3]), cap=med(g(8, 38, -25, 25)), skin=med(np.concatenate([g(585, 640, -110, -20), g(585, 640, 20, 110)])))
    c = im[:, int(cx) - 30:int(cx) + 30, :3].astype(float).mean(1); d = [np.abs(c[y + 3] - c[y - 3]).sum() for y in range(370, 440)]
    return dict(w=w, cx=cx, arm=arms, torso=torso, leg=leg, head=head, col=col, hem=370 + int(np.argmax(d)))
def at(m, y):
    k = sorted(m); y = min(max(y, k[0]), k[-1]); return m[min(k, key=lambda v: abs(v - y))]
def ring(f, b, y): p, q = at(f, y), at(b, y); return [y] + [round(v) for v in (*p, *q)]
def smooth(rs):                                                               # knock single-row jags off the outline
    o = [r[:] for r in rs]
    for i in range(1, len(rs) - 1):
        for c in range(1, 5): o[i][c] = round((rs[i - 1][c] + 2 * rs[i][c] + rs[i + 1][c]) / 4)
    return o
out = {}
for d in sorted(glob.glob("assets/sprites/*/")):
    i = os.path.basename(d[:-1]); f, b = view(d + "gallery-front.png", False), view(d + "gallery-back.png", True); P = {}
    P["f"], P["b"] = [f["w"], round(f["cx"], 1)], [b["w"], round(b["cx"], 1)]
    P["head"] = smooth([ring(f["head"], b["head"], y) for y in (1, 4, 9, 16, 25, 36, 48, 60, 72, 84, 94, 103, 112, 122, 134, 148)])
    P["torso"] = smooth([ring(f["torso"], b["torso"], y) for y in (122, 134, 146, 158, 172, 190, 210, 235, 260, 290, 320, 350, 375, 395, 415, 435, 455, 468)])
    for n, sd in (("R", 1), ("L", -1)):
        ys = [150, 160, 172, 188, 206, 226, 246, 268, 284, 300, 316, 334, 354, 374, 388, 398, 408, 420, 434, 448, 460, 468]
        P["arm" + n] = smooth([ring(f["arm"][sd], b["arm"][sd], y) for y in ys])
        P["leg" + n] = smooth([ring(f["leg"][sd], b["leg"][sd], y) for y in (402, 420, 440, 460, 475, 492, 508, 525, 542, 558, 572, 586, 602, 620, 640, 660, 682, 704, 724, 742, 754)])
    P["col"], P["hem"] = f["col"], round((f["hem"] + b["hem"]) / 2)
    out[i] = P
js = "// Generated by tools/body3d/bake.py from assets/sprites/<id>/gallery-front.png and gallery-back.png. Do not edit by hand.\n"
js += "window.BODY3D_DATA = { joints: %s, pros: {\n" % json.dumps(JY)
js += ",\n".join(json.dumps(k) + ":" + json.dumps(v, separators=(",", ":")) for k, v in out.items()) + "\n}};\n"
open("src/body/body3d-data.js", "w").write(js); print(len(js), "bytes", {k: (v["hem"], v["col"]["shirt"], v["col"]["shorts"]) for k, v in out.items() if k in ("nadal", "sinner")})

# Build the walk-on and gallery sprites from the source art.
# Source: /cursor/stores/bot/push/sprites-all/<id>/{portrait,stance,wave,gallery-front,gallery-back}.png
# Output: assets/sprites/<id>/ and assets/sprites/manifest.json
# Art is used as drawn. Tien's lefty carry (bag on his left, wave with the right) is the
# roster record in walkon-data.js, not a flip of this picture.
import json
import os
import re
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.environ.get("SPRITE_SRC", "/cursor/stores/bot/push/sprites-all")
OUT = os.path.join(ROOT, "assets", "sprites")
INDEX = os.path.join(ROOT, "index.html")

# Measured later against the walk-on: the tunnel figure is the tallest full-body draw,
# about 2x below these caps. The portrait cap is the close-up (60% of an 800 px frame).
# Palette keeps the set under 8 MB. Faces get more colours so the skin does not band.
LIMIT = {
    "portrait": (512, 512, 128),
    "stride": (520, 860, 96),
    "wave": (520, 860, 96),
    "gallery-front": (400, 800, 96),
    "gallery-back": (400, 800, 96),
}


def roster():
    found = {}
    for path in (INDEX, os.path.join(ROOT, "src/serve/motion/roster-serves.js")):
        text = open(path, encoding="utf-8").read()
        for m in re.finditer(r'id:\s*"([^"]+)"[\s\S]{0,240}?heightM:\s*([0-9.]+)', text):
            found[m.group(1)] = float(m.group(2))
    return sorted(found.items())


def key_backdrop(im):
    """Portraits are RGB on a flat dark field. Flood that field out from the edges."""
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    bg = px[0, 0][:3]
    if bg[0] + bg[1] + bg[2] > 180:
        return im
    seen = bytearray(w * h)
    stack = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    for x in range(w):
        stack.append((x, 0))
        stack.append((x, h - 1))
    for y in range(h):
        stack.append((0, y))
        stack.append((w - 1, y))
    while stack:
        x, y = stack.pop()
        i = y * w + x
        if seen[i]:
            continue
        r, g, b, a = px[x, y]
        if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) > 42:
            continue
        seen[i] = 1
        px[x, y] = (r, g, b, 0)
        if x > 0:
            stack.append((x - 1, y))
        if x + 1 < w:
            stack.append((x + 1, y))
        if y > 0:
            stack.append((x, y - 1))
        if y + 1 < h:
            stack.append((x, y + 1))
    return im


def shrink(im, max_w, max_h, colors):
    im = im.convert("RGBA")
    scale = min(max_w / im.width, max_h / im.height, 1)
    if scale < 1:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.Resampling.LANCZOS)
    # Colour palette, with index 0 clear. Floyd-Steinberg on the opaque pixels only,
    # so the flat field does not eat a palette entry and the edge stays a hard cut.
    alpha = im.getchannel("A")
    rgb = Image.new("RGB", im.size, (0, 0, 0))
    rgb.paste(im, mask=alpha)
    n = max(2, colors - 1)
    q = rgb.quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
    pal = q.getpalette() or []
    src = np.asarray(q, dtype=np.uint8)
    am = np.asarray(alpha, dtype=np.uint8)
    idx = np.where(am < 16, np.uint8(0), src + np.uint8(1))
    out = Image.fromarray(idx, mode="P")
    out.putpalette([0, 0, 0] + pal[: n * 3])
    out.info["transparency"] = 0
    return out


def mask_bbox(im):
    a = im.convert("RGBA").getchannel("A")
    return a.point(lambda p: 255 if p > 24 else 0).getbbox()


def rig_for(im, height_m):
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    def on(x, y):
        return 0 <= x < w and 0 <= y < h and px[x, y][3] > 24

    row_runs = []
    for y in range(h):
        rs, cur = [], None
        for x in range(w):
            if on(x, y):
                if cur is None:
                    cur = x
                end = x
            elif cur is not None:
                rs.append((cur, end + 1))
                cur = None
        if cur is not None:
            rs.append((cur, end + 1))
        row_runs.append(rs)
    ys = [y for y, rs in enumerate(row_runs) if rs]
    if not ys:
        raise SystemExit("empty sprite")
    T, Bm = ys[0], ys[-1]
    H = Bm - T + 1

    # The cap is centred on the head. The bag does not reach it, so this x is the body centre.
    y_head = T + max(4, int(H * 0.12))
    sx = sn = 0
    for y in range(T, y_head):
        for a, b in row_runs[y]:
            sx += (a + b - 1) * 0.5 * (b - a)
            sn += b - a
    cx = sx / sn if sn else w / 2

    def span(y0, y1):
        left, right = w, 0
        for y in range(y0, y1):
            if not row_runs[y]:
                continue
            left = min(left, row_runs[y][0][0])
            right = max(right, row_runs[y][-1][1])
        return left, right

    sh_l, sh_r = span(T + int(H * 0.18), T + int(H * 0.32))
    bag_l, bag_r = span(T + int(H * 0.38), T + int(H * 0.68))
    # The bag hangs past the shoulder on one side.
    left_extra = (cx - bag_l) - (cx - sh_l)
    right_extra = (bag_r - cx) - (sh_r - cx)
    bag_side = -1 if left_extra > right_extra + 4 else 1
    half = (sh_r - cx) if bag_side < 0 else (cx - sh_l)
    half = max(10, half * 0.92)
    torso_l = int(round(cx - half))
    torso_r = int(round(cx + half))

    # Shoes are the components that reach the bottom of the figure. A white lace can split one shoe.
    y_cut = T + int(H * 0.58)
    seen = bytearray(w * h)
    comps = []
    for y in range(y_cut, Bm + 1):
        for x in range(w):
            i = y * w + x
            if seen[i] or not on(x, y):
                continue
            stack = [(x, y)]
            seen[i] = 1
            minx = maxx = x
            miny = maxy = y
            n = 0
            while stack:
                x0, y0 = stack.pop()
                n += 1
                if x0 < minx:
                    minx = x0
                if x0 > maxx:
                    maxx = x0
                if y0 < miny:
                    miny = y0
                if y0 > maxy:
                    maxy = y0
                for nx, ny in ((x0 - 1, y0), (x0 + 1, y0), (x0, y0 - 1), (x0, y0 + 1)):
                    if ny < y_cut or ny > Bm or nx < 0 or nx >= w:
                        continue
                    j = ny * w + nx
                    if not seen[j] and on(nx, ny):
                        seen[j] = 1
                        stack.append((nx, ny))
            if n > 40 and maxy >= T + int(H * 0.80):
                comps.append([minx, miny, maxx + 1, maxy + 1, n])
    comps.sort(key=lambda c: c[0])
    merged = []
    for c in comps:
        if merged and c[0] <= merged[-1][2] + 6:
            p = merged[-1]
            p[0] = min(p[0], c[0])
            p[1] = min(p[1], c[1])
            p[2] = max(p[2], c[2])
            p[3] = max(p[3], c[3])
            p[4] += c[4]
        else:
            merged.append(c)
    merged.sort(key=lambda c: c[3], reverse=True)
    if not merged:
        raise SystemExit("no shoes")
    shoes = merged[:2]
    if len(shoes) == 1:
        # One blob (feet crossed). Split it at the body centre.
        a = shoes[0]
        mid = int(cx)
        shoes = [[a[0], a[1], mid, a[3], a[4] // 2], [mid, a[1], a[2], a[3], a[4] // 2]]
    foot_h = max(10, int(H * 0.085))

    def shoe_box(c):
        x0, y0, x1, y1 = c[0], c[1], c[2], c[3]
        top = max(y0, y1 - foot_h)
        pad = max(2, (x1 - x0) // 10)
        return (max(0, x0 - pad), top, min(w, x1 + pad), min(h, y1))

    feet = sorted((shoe_box(c) for c in shoes), key=lambda b: b[0])
    footL, footR = feet[0], feet[1]
    hip_y = T + int(H * 0.545)

    def leg(foot, hip_x):
        x0, y0, x1, y1 = foot
        scx = (x0 + x1) // 2
        # The thigh is wider than the shoe and leans from the hip out to the shoe.
        wide = max(x1 - x0, int(half * 0.85))
        knee = hip_y + int((y0 - hip_y) * 0.52)
        thigh = (max(0, min(hip_x, scx) - wide // 2), hip_y, min(w, max(hip_x, scx) + wide // 2), min(h, knee + 8))
        shin_w = max(8, wide // 2)
        shin = (max(0, scx - shin_w), max(0, knee - 6), min(w, scx + shin_w), min(h, y0 + 4))
        return thigh, shin

    hip_lx = int(cx - half * 0.28)
    hip_rx = int(cx + half * 0.28)
    thighL, shinL = leg(footL, hip_lx)
    thighR, shinR = leg(footR, hip_rx)
    # Body keeps the shirt, the head and the bag. The legs are the parts below the hip.
    body_l = min(torso_l, bag_l if bag_side < 0 else torso_l)
    body_r = max(torso_r, bag_r if bag_side > 0 else torso_r)
    body = (max(0, body_l - 2), T, min(w, body_r + 2), min(h, hip_y + int(H * 0.06)))
    sh_y = T + int(H * 0.20)
    elbow_y = T + int(H * 0.36)
    wrist_y = T + int(H * 0.52)
    arm_w = max(8, int(half * 0.62))

    def arm(side):
        if side < 0:
            inner = torso_l
            # On the bag side the strap is the arm; the bag itself stays on the body.
            outer = inner - arm_w
            if bag_side > 0:
                # free arm: take the pixels that actually stick out, up to a hand's width past the sleeve
                far = inner
                for y in range(sh_y, wrist_y):
                    for a, b in row_runs[y]:
                        if b <= inner + 2 and a < far:
                            far = a
                outer = max(inner - arm_w - int(half * 0.35), far)
            x0, x1 = max(0, outer), inner
        else:
            inner = torso_r
            outer = inner + arm_w
            if bag_side < 0:
                far = inner
                for y in range(sh_y, wrist_y):
                    for a, b in row_runs[y]:
                        if a >= inner - 2 and b > far:
                            far = b
                outer = min(inner + arm_w + int(half * 0.35), far)
            x0, x1 = inner, min(w, outer)
        # A carried object (Kyrgios's shoes) hangs below the hand, clear of the legs.
        y_lo = wrist_y
        x_lo, x_hi = x0, x1
        leg_top = hip_y + int(H * 0.22)
        for y in range(wrist_y, min(h, leg_top)):
            hit = False
            for x in range(max(0, x0 - int(half * 0.8)), min(w, x1 + int(half * 0.8))):
                if not on(x, y):
                    continue
                if torso_l + 4 <= x < torso_r - 4:
                    continue
                hit = True
                if x < x_lo:
                    x_lo = x
                if x + 1 > x_hi:
                    x_hi = x + 1
            if hit:
                y_lo = y + 1
        x0, x1 = max(0, x_lo), min(w, x_hi)
        upper = (x0, sh_y, x1, min(h, elbow_y + 6))
        fore = (x0, max(0, elbow_y - 4), x1, min(h, max(wrist_y, y_lo)))
        return upper, fore

    armUL, armFL = arm(-1)
    armUR, armFR = arm(1)

    def part(box):
        x, y, x2, y2 = box
        x2 = max(x + 2, x2)
        y2 = max(y + 2, y2)
        return {"x": int(x), "y": int(y), "w": int(x2 - x), "h": int(y2 - y), "px": int((x + x2) // 2), "py": int(y)}

    # Pivots: hip at the top of the thigh, knee at the top of the shin, ankle at the top of the foot.
    parts = {
        "body": part(body),
        "thighL": part(thighL), "shinL": part(shinL), "footL": part(footL),
        "thighR": part(thighR), "shinR": part(shinR), "footR": part(footR),
        "armUL": part(armUL), "armFL": part(armFL),
        "armUR": part(armUR), "armFR": part(armFR),
    }
    # Pivots are the joints the drawer rotates about: hip, knee, ankle, shoulder, elbow.
    parts["body"]["px"] = int(round(cx))
    parts["body"]["py"] = hip_y
    parts["thighL"]["px"] = hip_lx
    parts["thighL"]["py"] = hip_y
    parts["thighR"]["px"] = hip_rx
    parts["thighR"]["py"] = hip_y
    parts["shinL"]["py"] = parts["shinL"]["y"]
    parts["shinR"]["py"] = parts["shinR"]["y"]
    parts["footL"]["py"] = parts["footL"]["y"]
    parts["footR"]["py"] = parts["footR"]["y"]
    parts["armUL"]["px"] = torso_l
    parts["armUL"]["py"] = sh_y
    parts["armUR"]["px"] = torso_r
    parts["armUR"]["py"] = sh_y
    parts["armFL"]["py"] = elbow_y
    parts["armFR"]["py"] = elbow_y
    return {
        "id": None,
        "heightM": height_m,
        "w": w,
        "h": h,
        "frames": 1,
        "padX": 0,
        "padTop": 0,
        "footY": h - 1,
        "bagSide": "L",
        "note": "Cut from stance.png. L and R are the viewer's left and right. px,py is the pivot.",
        "parts": parts,
    }


def main():
    people = roster()
    if len(people) != 22:
        raise SystemExit("expected 22 pros, got %d" % len(people))
    manifest = {}
    sizes = []
    for pid, hm in people:
        folder = os.path.join(SRC, pid)
        if not os.path.isdir(folder):
            raise SystemExit("missing " + folder)
        dest = os.path.join(OUT, pid)
        os.makedirs(dest, exist_ok=True)
        mapping = {
            "portrait": "portrait.png",
            "stride": "stance.png",
            "wave": "wave.png",
            "gallery-front": "gallery-front.png",
            "gallery-back": "gallery-back.png",
        }
        made = {}
        for key, src_name in mapping.items():
            im = Image.open(os.path.join(folder, src_name))
            if key == "portrait":
                im = key_backdrop(im)
            mw, mh, colors = LIMIT[key]
            q = shrink(im, mw, mh, colors)
            out_name = "stride.png" if key == "stride" else src_name
            path = os.path.join(dest, out_name)
            q.save(path, optimize=True, transparency=0)
            sizes.append((os.path.getsize(path), "assets/sprites/%s/%s" % (pid, out_name)))
            made[key] = path
        stance = Image.open(made["stride"]).convert("RGBA")
        rig = rig_for(stance, hm)
        rig["id"] = pid
        rig_path = os.path.join(dest, "rig.json")
        with open(rig_path, "w", encoding="utf-8") as f:
            json.dump(rig, f, indent=2)
            f.write("\n")
        sizes.append((os.path.getsize(rig_path), "assets/sprites/%s/rig.json" % pid))
        manifest[pid] = {
            "portrait": "assets/sprites/%s/portrait.png" % pid,
            "stride": "assets/sprites/%s/stride.png" % pid,
            "wave": "assets/sprites/%s/wave.png" % pid,
            "rig": "assets/sprites/%s/rig.json" % pid,
            "galleryFront": "assets/sprites/%s/gallery-front.png" % pid,
            "galleryBack": "assets/sprites/%s/gallery-back.png" % pid,
        }
        print(pid, "ok", stance.size)
    man_path = os.path.join(OUT, "manifest.json")
    with open(man_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")
    sizes.append((os.path.getsize(man_path), "assets/sprites/manifest.json"))
    total = 0
    print("--- sizes ---")
    for n, name in sorted(sizes):
        total += n
        print("%8d  %s" % (n, name))
    print("TOTAL %d (%.2f MB)" % (total, total / 1048576))
    if total > 8 * 1048576:
        raise SystemExit("over 8 MB")


if __name__ == "__main__":
    main()

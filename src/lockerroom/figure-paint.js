/* src/lockerroom/figure-paint.js — LOCKER-ROOM FIGURE PAINTER (Ryan, Dec 10: "move to the presentation of the characters in the
   lockerrooms, make them seem like real people with normal body structures"). Owner: player-artist.

   NOT USED BY THE MATCH. index.html's ProPaint.figure calls it for the pick-your-pro gallery (src/lockerroom/gallery.js); the match,
   the walk-on (ProPaint.drawAt) and the serve inset keep drawPlayer. Loading this file only defines window.FigurePaint.

   What it draws: one standing pro, front or back, as pixel art on its own pixel grid (no anti-aliasing: every pixel is set in a
   Uint32Array and put on the canvas once), along the SAME 17 joints GalleryPose produces for him (src/body/gallery-pose.js: his bone
   table, his pose: arms crossed, or hanging for a pro whose pose is arms_relaxed_hang). The joints place the limbs; the flesh round
   them comes from these sources:
     - Levels and widths (fractions of standing height H): Winter 2009 Fig 4.1 p. 83, SOURCED, read from the Anatomy Lab's table
       (datasets/anatomy/segment-ratios.json, carried by src/body/segment-ratios.data.js as window.SegmentRatiosText):
       eye 0.936, chin 0.870, head 0.130, shoulder width 0.259, chest width 0.174 at 0.720, hip width 0.191, foot length 0.152,
       foot breadth 0.055.
     - Limb and neck radii: his own gallery bone table (GalleryPose.skeletonOf(id).radiiM: thigh, shank, upperArm, forearm, neck),
       ESTIMATED per pro (PR #42 BODIES): the heavier pros already have the thicker limbs there.
     - Torso build: the Winter widths x sqrt(BMI / roster median BMI) (weightKg / heightM^2 from ROSTER, the median MEASURED over the
       22 pros by the caller). Square root because at a fixed height a cross-section's area grows with mass, so its width with the
       root (GAME-DESIGN: the law is physics, using it for the outline is a drawing choice). Clamped to 0.9..1.1 (GAME-DESIGN).
     - Everything else (waist 0.156 H, crotch 0.06 H under the hip joint, the muscle profiles along each limb, head breadth 0.085 H,
       the face's spacing, the camera's 0.15 look-down, the light from the upper left, clothes' looseness) is GAME-DESIGN.
   Look: his skin (src/players/looks.js), hair tones and texture (hairType), signature look (lookOf: cap front/back, band, tails,
   long, curly, fringe, beard; the "cap-curls" and "long-band" styles of Sinner and Alcaraz), his kit for the court (shirt, shirtLow
   fade, shorts, capri, socks, shoes, sleeve/armSleeves, sleeveless, wrist), all from the dressed pro D (ProPaint.dress).

   API: FigurePaint.paint(canvas, D, J, view, opt)
     canvas: the figure canvas (its size is the grid); D: dressed pro; J: GalleryPose joints (stage frame, metres, copied by the caller
     is not needed: they are read before anything else calls GalleryPose); view: "front" | "back";
     opt: { pxPerM, groundY, radii (GalleryPose.skeletonOf(id).radiiM), bmiRef, hairType(P), lookOf(P), hairTones: [base, shadow, light] }
   FigurePaint.LEVELS: the Winter numbers it read; FigurePaint.measure(D, J, opt): the drawn proportions (for the log and checks). */
(function (root) {
  "use strict";

  /* ---------- Winter 2009 Fig 4.1 (SOURCED), read once from the Anatomy Lab's table ---------- */
  const FV = (() => {
    const need = ["eye", "chin", "shoulder", "chestLevel", "head", "shoulderWidth", "chestWidth", "hipWidth", "footLength", "footBreadth", "hip", "hand"];
    let J = null;
    try { J = JSON.parse(root.SegmentRatiosText).figureValuesAsPrinted; } catch (e) { J = null; }
    if (!J) throw new Error("FigurePaint: window.SegmentRatiosText (src/body/segment-ratios.data.js) must load first; no fallback numbers");
    const o = {};
    for (const k of need) { if (!J[k] || typeof J[k].value !== "number") throw new Error("FigurePaint: Winter value " + k + " missing"); o[k] = J[k].value; }
    return Object.freeze(o);
  })();
  const GD = Object.freeze({
    waist: 0.156,          // GAME-DESIGN: waist breadth (H) at WAIST_LV, an athletic V from the chest
    waistLv: 0.615,        // GAME-DESIGN: waist level (H)
    crotch: 0.06,          // GAME-DESIGN: crotch this far (H) under the hip joints (Winter hip 0.530 -> legs ~0.47 H to the crotch)
    headBreadth: 0.085,    // GAME-DESIGN: skull breadth (H), with Winter's head height 0.130
    lookDown: 0.15,        // GAME-DESIGN: the gallery camera looks down a little: screen y takes 0.15 x the depth (so the feet show their length)
    light: [-0.5, -0.38, 0.78],   // GAME-DESIGN: light from the viewer's upper left (screen x, screen y, toward the viewer)
    shirtLoose: 0.007,     // GAME-DESIGN: the shirt stands this far (H) off the body
    shortsEnd: 0.56,       // GAME-DESIGN: shorts end this far down the thigh (hip->knee), a hand above the knee
    buildClamp: [0.9, 1.1],// GAME-DESIGN
  });

  /* ---------- colour ---------- */
  function shade(hex, amt) {                               // the game's shade() (index.html): lighten (+) or darken (-) a #rrggbb colour
    const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) : c) * amt)));
    return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, "0")).join("");
  }
  function mix(a, c, t) {
    const A = parseInt(a.slice(1), 16), C = parseInt(c.slice(1), 16), m = sh => Math.round(((A >> sh) & 255) * (1 - t) + ((C >> sh) & 255) * t);
    return "#" + [16, 8, 0].map(sh => m(sh).toString(16).padStart(2, "0")).join("");
  }
  const pack = hex => { const n = parseInt(hex.slice(1), 16); return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | ((n >> 16) & 255)) >>> 0; };
  // a ramp: 0 outline, 1 shadow, 2 half shadow, 3 base, 4 light
  const ramp = (hex, o) => [pack(shade(hex, o ? o : -0.52)), pack(shade(hex, -0.3)), pack(shade(hex, -0.14)), pack(hex), pack(shade(hex, 0.16))];
  const LV = GD.light, LN = Math.hypot(LV[0], LV[1], LV[2]), LX = LV[0] / LN, LY = LV[1] / LN, LZ = LV[2] / LN;
  const TH = [0.34, 0.62, 0.9];                            // lambert thresholds between the tones (GAME-DESIGN)
  let DITHER = 0;                                       // width of the 1-px checker at a tone edge (0 on the big cloth areas)
  function toneOf(lam, x, y) {                             // 1..4, with a 1-px checker dither right at each threshold
    let t = 1; for (let k = 0; k < 3; k++) if (lam > TH[k]) t++;
    for (let k = 0; k < 3; k++) if (Math.abs(lam - TH[k]) < DITHER && ((x + y) & 1)) t = lam > TH[k] ? k + 1 : k + 2;
    return t;
  }

  /* ---------- the pixel grid ---------- */
  let W = 0, Hh = 0, PX = null, MASK = null;
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < Hh) PX[y * W + x] = c; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < W && y < Hh ? PX[y * W + x] : 0);
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); };

  /* LIMB: a tapered segment A->B with a radius profile on each side (rL: the side left of A->B on screen, rR: right), sampled
     evenly from A to B, round caps. Shaded as a cylinder lit from GD.light; outline on its sides and caps (not on a cap marked soft). */
  function limb(ax, ay, bx, by, rL, rR, R, o) {
    o = o || {};
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-6, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, n = rL.length - 1;
    let rmax = 0; for (let k = 0; k <= n; k++) rmax = Math.max(rmax, rL[k], rR[k]);
    const x0 = Math.floor(Math.min(ax, bx) - rmax - 1), x1 = Math.ceil(Math.max(ax, bx) + rmax + 1), y0 = Math.floor(Math.min(ay, by) - rmax - 1), y1 = Math.ceil(Math.max(ay, by) + rmax + 1);
    const t0 = o.from || 0, t1 = o.to == null ? 1 : o.to, keepD = DITHER; DITHER = o.dither ? 0.02 : 0;   // the checker only on skin (cloth stays clean)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5 - ax, Y = y + 0.5 - ay, t = (X * ux + Y * uy) / L, d = X * nx + Y * ny;
      if (t < t0 - 0.6 || t > t1 + 0.6) continue;
      const tc = t < t0 ? t0 : t > t1 ? t1 : t, side = d < 0 ? rL : rR, f = tc * n, i = Math.min(n - 1, Math.floor(f)), r = side[i] + (side[i + 1] - side[i]) * (f - i);
      let edge, u;
      if (t >= t0 && t <= t1) { const ad = Math.abs(d); if (ad > r) continue; u = d / r; edge = ad > r - 1; }
      else {
        const cx = tc * L, ex = X - ux * cx, ey = Y - uy * cx, dist = Math.hypot(ex, ey);
        if (dist > r) continue; u = d / r; edge = dist > r - 1;
        if ((t < t0 && o.softA) || (t > t1 && o.softB)) edge = false;
        if ((t < t0 && o.cutA) || (t > t1 && o.cutB)) continue;
      }
      if (o.only && !o.only(x, y)) continue;
      if (edge && !o.noEdge) { put(x, y, R[0]); continue; }
      const nz = Math.sqrt(Math.max(0, 1 - u * u)), lam = u * nx * LX + u * ny * LY + nz * LZ;
      put(x, y, R[toneOf(lam + (o.bias || 0), x, y)]);
    }
    DITHER = keepD;
  }
  /* ELLIPSE: shaded as a dome. */
  function ell(cx, cy, rx, ry, R, o) {
    o = o || {};
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, q = u * u + v * v;
      if (q > 1) continue;
      if (o.only && !o.only(x, y)) continue;
      const edge = !o.noEdge && (Math.abs(x + 0.5 - cx) > rx - 1 || Math.abs(y + 0.5 - cy) > ry - 1) && q > (1 - 1.6 / Math.min(rx, ry));
      if (edge) { put(x, y, R[0]); continue; }
      const nz = Math.sqrt(1 - q), lam = u * LX + v * LY + nz * LZ;
      put(x, y, R[toneOf(lam + (o.bias || 0), x, y)]);
    }
  }
  /* BODY OF REVOLUTION: rows y0..y1; each row centred at cxAt(y) with half-width hwAt(y) (0 = no pixels); shaded as a cylinder;
     outline on the sides, the top row and the bottom row. paint(x, y, u, v, tone) may recolour a pixel (seams, logos, folds). */
  function revolve(y0, y1, cxAt, hwAt, R, o) {
    o = o || {}; const keepD = DITHER; DITHER = 0;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const hw = hwAt(y + 0.5); if (!(hw > 0.5)) continue;
      const cx = cxAt(y + 0.5), hwU = hwAt(y - 0.5), hwD = hwAt(y + 1.5);
      for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
        const u = (x + 0.5 - cx) / hw; if (Math.abs(u) > 1) continue;
        if (o.only && !o.only(x, y)) continue;
        const ax = Math.abs(x + 0.5 - cx);
        let edge = ax > hw - 1 || (!o.openTop && !(ax < hwU - 0.5)) || (!o.openBottom && !(ax < hwD - 0.5));
        if (o.noEdge) edge = false;
        if (edge) { put(x, y, R[0]); continue; }
        const nz = Math.sqrt(Math.max(0, 1 - u * u)), lam = u * LX + nz * LZ + (o.slope ? o.slope(y) : 0);
        let tone = toneOf(lam + (o.bias || 0), x, y);
        if (o.paint) { const c = o.paint(x, y, u, (y - y0) / Math.max(1, y1 - y0), tone); if (c != null) { put(x, y, c); continue; } }
        put(x, y, R[tone]);
      }
    }
    DITHER = keepD;
  }
  /* POLYGON (convex hull of the points), flat tone + cylinder shading across cx +- hw, outline round it. */
  function hull(P) {
    const p = P.slice().sort((a, c) => a[0] - c[0] || a[1] - c[1]), cr = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    up.pop(); lo.pop(); return lo.concat(up);
  }
  function inPoly(P, x, y) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i], b = P[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function poly(P, R, o) {
    o = o || {};
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of P) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const cx = (x0 + x1) / 2, hw = Math.max(1, (x1 - x0) / 2);
    const X0 = Math.floor(x0) - 1, X1 = Math.ceil(x1) + 1, Y0 = Math.floor(y0) - 1, Y1 = Math.ceil(y1) + 1, w = X1 - X0 + 1;
    const m = MASK; m.fill(0, 0, w * (Y1 - Y0 + 1));
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) if (inPoly(P, x + 0.5, y + 0.5)) m[(y - Y0) * w + (x - X0)] = 1;
    const at = (x, y) => (x < X0 || x > X1 || y < Y0 || y > Y1 ? 0 : m[(y - Y0) * w + (x - X0)]);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      if (!at(x, y)) continue;
      if (o.only && !o.only(x, y)) continue;
      if (!o.noEdge && (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1))) { put(x, y, R[0]); continue; }
      if (o.flat != null) { put(x, y, R[o.flat]); continue; }
      const u = Math.max(-1, Math.min(1, (x + 0.5 - cx) / hw)), lam = u * LX + Math.sqrt(1 - u * u) * LZ;
      put(x, y, R[toneOf(lam + (o.bias || 0), x, y)]);
    }
  }
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  /* =======================================================================================================================
     THE FIGURE
     ======================================================================================================================= */
  function paint(canvas, D, J, view, opt) {
    W = canvas.width; Hh = canvas.height;
    if (!PX || PX.length !== W * Hh) { PX = new Uint32Array(W * Hh); MASK = new Uint8Array(W * Hh); }
    PX.fill(0);
    const front = view === "front", H = D.heightM, s = opt.pxPerM, gy = opt.groundY, rad = opt.radii;
    if (!(H > 1) || !(s > 0) || !rad) throw new Error("FigurePaint: height, scale and the bone table's radii are required (" + D.id + ")");
    const bmi = (D.weightKg || 0) / (H * H);
    if (!(bmi > 10)) throw new Error("FigurePaint: no weight for " + D.id + " (ROSTER weightKg)");
    const bw = Math.max(GD.buildClamp[0], Math.min(GD.buildClamp[1], Math.sqrt(bmi / opt.bmiRef)));
    const hx = (J.leftHip[0] + J.rightHip[0]) / 2, cx0 = W / 2, K = GD.lookDown;
    const P = v => [cx0 - (v[0] - hx) * s, gy - (v[1] - K * v[2]) * s];       // stage frame -> grid (x = his right when facing = screen left)
    const Y = h => gy - h * s;                                                  // a height above the ground (m) -> grid row
    const HS = H * s;                                                           // one H in grid pixels
    const skin = D.skin; if (!skin) throw new Error("FigurePaint: no skin tone for " + D.id + " (src/players/looks.js)");
    const SK = ramp(skin, -0.45), shirtC = D.shirt || "#f4f4f0", SH = ramp(shirtC), SO = ramp(D.shorts || "#f4f4f0");
    const tones = opt.hairTones, HR = [pack(shade(tones[1], -0.35)), pack(tones[1]), pack(mix(tones[1], tones[0], 0.5)), pack(tones[0]), pack(tones[2])];
    const L = opt.lookOf(D); let hType = opt.hairType(D);
    const lefty = !!D.lefty;
    const jp = {}; for (const k in J) jp[k] = P(J[k]);
    const z = k => J[k][2];
    const shM = [(J.leftShoulder[0] + J.rightShoulder[0]) / 2, (J.leftShoulder[1] + J.rightShoulder[1]) / 2, (J.leftShoulder[2] + J.rightShoulder[2]) / 2];
    const hipM = [hx, (J.leftHip[1] + J.rightHip[1]) / 2, (J.leftHip[2] + J.rightHip[2]) / 2];
    const shS = P(shM), hipS = P(hipM), midX = (shS[0] + hipS[0]) / 2;
    // torso centre line (screen): shoulder middle -> hip middle, extended
    const cxAt = y => { const t = (y - shS[1]) / ((hipS[1] - shS[1]) || 1); return shS[0] + (hipS[0] - shS[0]) * t; };
    /* The drawn shoulder line: his joints' level in this pose, but a crossed-arm shrug (GalleryPose's girdle) lifts it at most 0.008 H over Winter's
       shoulder level 0.818 (GAME-DESIGN cap: past that the trapezius swallows the neck). Outer shoulder = his joint half-spacing (his bone table)
       + 1.2 x his upper-arm radius (the deltoid's bulge, GAME-DESIGN): MEASURED for the 22 pros it lands at 0.25-0.27 H (Winter's 0.259 H). */
    const lvShoulder = Math.min(shM[1] / H, FV.shoulder + 0.008);
    const halfSh = Math.abs(J.leftShoulder[0] - J.rightShoulder[0]) / 2 / H, outerSh = halfSh + 1.2 * rad.upperArm / H;
    const lvHip = hipM[1] / H;
    // torso outline half-widths by level (fractions of H, before the build factor): Winter shoulder / chest / hip widths, GAME-DESIGN waist
    // Grokbot's build words (src/players/looks.research.js: shoulders broad / narrow) widen or narrow the shoulders 4 % (GAME-DESIGN size)
    const shK = D.build && D.build.shoulders === "broad" ? 1.04 : D.build && D.build.shoulders === "narrow" ? 0.96 : 1;
    const prof = [
      [lvShoulder + 0.034, 0.0],                                  // neck base (trapezius top), the neck is drawn separately
      [lvShoulder + 0.030, rad.neck / H * 1.05],
      [lvShoulder + 0.025, 0.06],                                         // trapezius: about 25 deg down to the shoulder (GAME-DESIGN)
      [lvShoulder + 0.016, 0.083 * shK],
      [lvShoulder + 0.008, 0.1 * shK],
      // the deltoid: a round arc (radius 0.028 H, GAME-DESIGN) out to outerSh (the build factor is already in the bone table's radii: / bw undoes hwAtLv's)
      ...[60, 30, 0].map(a => [lvShoulder - 0.018 + 0.022 * Math.sin(a * Math.PI / 180), (outerSh * shK - 0.026 + 0.026 * Math.cos(a * Math.PI / 180)) / bw]),
      [lvShoulder - 0.03, (outerSh * shK - 0.006) / bw],                  // the deltoid tucks into the arm (it inserts half way down the humerus)
      [lvShoulder - 0.05, (halfSh + 0.9 * rad.upperArm / H) / bw],
      [lvShoulder - 0.065, FV.chestWidth / 2 + 0.016],                    // armpit: lats
      [FV.chestLevel, FV.chestWidth / 2 + 0.006],
      [GD.waistLv, GD.waist / 2],
      [lvHip + 0.03, FV.hipWidth / 2 - 0.004],
      [lvHip, FV.hipWidth / 2],
      [lvHip - GD.crotch, FV.hipWidth / 2 - 0.004],
    ];
    const hwAtLv = lv => {
      if (lv >= prof[0][0]) return 0;
      for (let k = 1; k < prof.length; k++) if (lv >= prof[k][0]) { const a = prof[k - 1], c = prof[k], t = (a[0] - lv) / (a[0] - c[0]); return (a[1] + (c[1] - a[1]) * t) * bw; }
      return prof[prof.length - 1][1] * bw;
    };
    const lvOf = y => (gy - y) / HS;
    const hwPx = (y, extra) => { const w = hwAtLv(lvOf(y)); return w > 0 ? (w + (extra || 0)) * HS : 0; };

    /* ---- LEGS ---- */
    const legs = [["left", "Hip", "Knee", "Ankle", "Toe"], ["right", "Hip", "Knee", "Ankle", "Toe"]].map(n => ({
      side: n[0], hip: jp[n[0] + "Hip"], knee: jp[n[0] + "Knee"], ankle: jp[n[0] + "Ankle"], toe: jp[n[0] + "Toe"], J: n[0] }));
    legs.sort((a, c) => (front ? z(a.J + "Knee") - z(c.J + "Knee") : z(a.J + "Knee") - z(c.J + "Knee")));
    // the side of a limb that faces the body's middle, as limb() sees it (left of A->B on screen?)
    const innerIsLeft = (A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], nx = -dy, mx = midX - (A[0] + B[0]) / 2; return nx * mx < 0; };
    const both = (inner, outer, A, B) => innerIsLeft(A, B) ? [inner, outer] : [outer, inner];
    const sc = (arr, r) => arr.map(v => v * r * s);
    const socks = D.socks || "#f1f1ee", SOCK = ramp(socks), shoeC = D.shoes || "#f2f2f2";
    const sockTop = 0.095;                                                      // GAME-DESIGN: crew socks to 0.095 H (just over the ankle bone)
    for (const g of legs) {
      // thigh: wide at the hip, the inner quad (vastus medialis) a teardrop just above the knee
      const [tL, tR] = both(sc([0.86, 0.9, 0.84, 0.76, 0.74, 0.6], rad.thigh), sc([1.0, 1.0, 0.94, 0.82, 0.7, 0.6], rad.thigh), g.hip, g.knee);
      limb(g.hip[0], g.hip[1], g.knee[0], g.knee[1], tL, tR, SK, { softA: true, dither: true });
      // shank: the calf bulges in its upper third (more on the inside from the front), slim ankle
      const [cL, cR] = both(sc([0.9, 1.16, 1.1, 0.86, 0.66, 0.56, 0.52], rad.shank), sc([0.9, 1.08, 1.04, 0.84, 0.64, 0.54, 0.5], rad.shank), g.knee, g.ankle);
      limb(g.knee[0], g.knee[1], g.ankle[0], g.ankle[1], cL, cR, SK, { softA: true, dither: true });
      const kx = Math.round(g.knee[0]), ky = Math.round(g.knee[1]), kr = rad.shank * s;
      if (front) {                                                              // kneecap: a lit oval, a shadow under it
        ell(g.knee[0], g.knee[1] - kr * 0.35, kr * 0.62, kr * 0.72, [SK[2], SK[3], SK[3], SK[4], SK[4]], { noEdge: true, bias: 0.15 });
        for (let i = -1; i <= 1; i++) put(kx + i, Math.round(g.knee[1] + kr * 0.5), SK[1]);
      } else {                                                                  // back of the knee: the crease and the two calf heads
        for (let i = -2; i <= 2; i++) put(kx + i, ky + (Math.abs(i) > 1 ? 0 : 1), SK[1]);
        const ca = [g.knee[0] + (g.ankle[0] - g.knee[0]) * 0.18, g.knee[1] + (g.ankle[1] - g.knee[1]) * 0.18], cb = [g.knee[0] + (g.ankle[0] - g.knee[0]) * 0.42, g.knee[1] + (g.ankle[1] - g.knee[1]) * 0.42];
        for (let k = 0; k <= 6; k++) put(Math.round(ca[0] + (cb[0] - ca[0]) * k / 6), Math.round(ca[1] + (cb[1] - ca[1]) * k / 6), SK[2]);
      }
      // sock: from the shoe up to sockTop
      const sy0 = Y(sockTop * H), tS = (sy0 - g.knee[1]) / ((g.ankle[1] - g.knee[1]) || 1);
      limb(g.knee[0], g.knee[1], g.ankle[0], g.ankle[1], cL.map(v => v * 1.06), cR.map(v => v * 1.06), SOCK, { from: Math.max(0, tS), to: 1, cutA: true });
      for (let x = -12; x <= 12; x++) { const X = Math.round(g.knee[0] + (g.ankle[0] - g.knee[0]) * tS) + x, yy = Math.round(sy0); if (get(X, yy) === SOCK[3] || get(X, yy) === SOCK[4] || get(X, yy) === SOCK[2] || get(X, yy) === SOCK[1]) put(X, yy + 1, SOCK[2]); }
      shoe(g, front);
    }
    function shoe(g, front) {
      const A = J[g.J + "Ankle"], T = J[g.J + "Toe"];
      let fx = T[0] - A[0], fz = T[2] - A[2]; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
      const len = FV.footLength * H * 1.06, br = FV.footBreadth * H * 1.12, back = 0.24 * len;   // shoe = foot + a little (GAME-DESIGN), the ankle 24 % from the heel
      const ts = [0, 0.12, 0.3, 0.5, 0.68, 0.86, 1], wv = [0.62, 0.84, 0.92, 1.0, 0.96, 0.78, 0.36], hv = [0.040, 0.044, 0.04, 0.03, 0.025, 0.021, 0.015];
      const sole = 0.013 * H, ring = (h, wk, hk) => { const out = []; for (let k = 0; k < ts.length; k++) {
        const d = -back + ts[k] * len, px = A[0] + fx * d, pz = A[2] + fz * d, hw = wv[k] * br / 2 * wk, yy = hk ? hv[k] * H * hk : h;
        out.push(P([px - fz * hw, yy, pz + fx * hw]), P([px + fz * hw, yy, pz - fx * hw])); } return out; };
      const SC = ramp(shoeC), SOL = ramp(shade(shoeC, shoeC > "#c0c0c0" ? -0.12 : 0.5), -0.45);
      poly(hull(ring(0, 1).concat(ring(sole, 1.02))), SOL, {});
      poly(hull(ring(sole, 1.0).concat(ring(0, 0.8, 1))), SC, {});
      poly(hull(ring(0, 0.8, 1)), SC, { flat: 4, noEdge: true });
      const at = (t, h) => { const d = -back + t * len; return P([A[0] + fx * d, h, A[2] + fz * d]); };
      if (front) {                                                              // laces up the instep
        for (let k = 0; k < 3; k++) { const q = at(0.34 + k * 0.1, (0.034 - k * 0.004) * H); put(Math.round(q[0]) - 1, Math.round(q[1]), pack("#ffffff")); put(Math.round(q[0]), Math.round(q[1]), pack("#ffffff")); put(Math.round(q[0]) + 1, Math.round(q[1]), SC[1]); }
        const q = at(0.62, 0.012 * H); put(Math.round(q[0]) + 2, Math.round(q[1]), pack(D.ui || "#d23a3a")); put(Math.round(q[0]) + 3, Math.round(q[1]) - 1, pack(D.ui || "#d23a3a"));
      } else {                                                                  // heel counter and pull tab
        const q = at(0, 0.03 * H); rect(Math.round(q[0]) - 2, Math.round(q[1]), 4, 3, SC[1]); rect(Math.round(q[0]) - 1, Math.round(q[1]) - 2, 2, 2, pack(D.ui || "#d23a3a"));
      }
    }

    /* ---- SHORTS: the pelvis block from the waist to the crotch, then a leg on each thigh ---- */
    const shortsTop = Y((GD.waistLv - 0.05) * H), crotchY = Y((lvHip - GD.crotch) * H);
    const capri = !!D.capri;
    const sLegs = legs.map(g => {
      const r = rad.thigh * s * 1.1, end = capri ? 1.08 : GD.shortsEnd, A = [g.hip[0], g.hip[1] - r * 0.4];
      const tip = [g.hip[0] + (g.knee[0] - g.hip[0]) * end, g.hip[1] + (g.knee[1] - g.hip[1]) * end], dx = tip[0] - A[0], dy = tip[1] - A[1], L2 = dx * dx + dy * dy;
      return { A, tip, dx, dy, L2, r0: r * 1.0, r1: r * (capri ? 0.8 : 0.94) };
    });
    const legT = (q, x, y) => ((x - q.A[0]) * q.dx + (y - q.A[1]) * q.dy) / q.L2;
    const inLeg = (q, x, y) => { const t = legT(q, x, y); if (t < 0 || t > 1) return false; const px = q.A[0] + q.dx * t - x, py = q.A[1] + q.dy * t - y; return px * px + py * py <= (q.r0 + (q.r1 - q.r0) * t) ** 2; };
    const inPelvis = (x, y) => y >= shortsTop && y <= crotchY && Math.abs(x - cxAt(y)) <= hwPx(y, 0.002);
    // ONE shape (the pelvis and both legs), shaded as one cloth round the body, so the pieces never show as patches
    shapeFill(inPelvis, sLegs, inLeg, SO, (x, y, tone) => {
      if (Math.abs(x + 0.5 - cxAt(y)) < 0.6 && y > crotchY - 0.045 * HS) return SO[1];                     // the split between the legs
      for (const q of sLegs) if (inLeg(q, x + 0.5, y + 0.5) && legT(q, x + 0.5, y + 0.5) > 0.95) return SO[1];   // hems
      if (y === Math.round(shortsTop) + 1) return SO[Math.max(1, tone - 1)];                               // the waistband
      return null;
    });
    function shapeFill(inA, qs, inQ, R, paint) {
      let x0 = 1e9, x1 = -1e9, y0 = Math.floor(shortsTop), y1 = -1e9;
      for (const q of qs) { x0 = Math.min(x0, q.A[0] - q.r0 - 2, q.tip[0] - q.r0 - 2); x1 = Math.max(x1, q.A[0] + q.r0 + 2, q.tip[0] + q.r0 + 2); y1 = Math.max(y1, q.tip[1] + q.r1 + 2); }
      x0 = Math.floor(Math.min(x0, cxAt(shortsTop) - hwPx(crotchY, 0.002) - 2)); x1 = Math.ceil(Math.max(x1, cxAt(shortsTop) + hwPx(crotchY, 0.002) + 2)); y1 = Math.ceil(y1);
      const w = x1 - x0 + 1, m = MASK; m.fill(0, 0, w * (y1 - y0 + 1));
      const at = (x, y) => (x < x0 || x > x1 || y < y0 || y > y1 ? 0 : m[(y - y0) * w + (x - x0)]);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + 0.5, Yp = y + 0.5; if (inA(X, Yp) || qs.some(q => inQ(q, X, Yp))) m[(y - y0) * w + (x - x0)] = 1; }
      for (let y = y0; y <= y1; y++) {
        let a = -1, b = -1; for (let x = x0; x <= x1; x++) if (at(x, y)) { if (a < 0) a = x; b = x; }
        if (a < 0) continue;
        const c = (a + b + 1) / 2, hw = Math.max(1, (b - a + 1) / 2);
        for (let x = a; x <= b; x++) {
          if (!at(x, y)) continue;
          if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) { put(x, y, R[0]); continue; }
          const u = (x + 0.5 - c) / hw, tone = toneOf(u * LX + Math.sqrt(Math.max(0, 1 - u * u)) * LZ, x, y), pc = paint(x, y, tone);
          put(x, y, pc != null ? pc : R[tone]);
        }
      }
    }

    /* ---- ARMS (built now, drawn after the torso) ---- */
    const arms = ["left", "right"].map(sd => ({ sd, S: jp[sd + "Shoulder"], E: jp[sd + "Elbow"], Wr: jp[sd + "Wrist"], I: jp[sd + "Index"],
      zU: (z(sd + "Shoulder") + z(sd + "Elbow")) / 2, zF: (z(sd + "Elbow") + z(sd + "Wrist")) / 2, racket: (sd === "right") !== lefty }));
    const sleeveless = !!D.sleeveless, armSl = D.armSleeves, sleeveC = shirtC, foreSl = D.sleeve || null;   // D.sleeve: a sleeve on the racket forearm (Alcaraz at the US Open), as in drawPlayer

    /* ---- NECK (before the torso: the collar covers its base) ---- */
    /* TRUE STATURE: the crown is at his real height H, standing (the bone tables put the nose joint anywhere from 0.894 to 0.919 H, MEASURED, so
       anchoring the head on it would make some pros 2-3 cm taller or shorter); the face's levels are Winter's below the crown, the nose level
       0.9086 H (MEASURED-2D, segment-ratios.json noseHeightNorm). The nose joint only gives the head's x. */
    const nose = jp.nose, noseY = 0.9086 * H, chinY = Y(noseY - (0.9086 - FV.chin) * H), neckBot = Y(shM[1] + 0.02 * H);
    const headCx = front ? nose[0] : (P([J.nose[0], J.nose[1], J.nose[2] + 0.09])[0]);
    const nr = rad.neck * s;
    limb(headCx, chinY - nr * 0.6, shS[0], neckBot, [nr * 0.92, nr * 0.95, nr * 1.08], [nr * 0.92, nr * 0.95, nr * 1.08], SK, { softA: true, softB: true });
    if (front) {                                                                 // under the jaw in shadow, the throat
      for (let y = Math.round(chinY); y < Math.round(chinY + nr * 0.7); y++) for (let x = Math.round(headCx - nr * 0.85); x <= Math.round(headCx + nr * 0.85); x++) if (get(x, y) && get(x, y) !== SK[0]) put(x, y, SK[1]);
      put(Math.round(headCx), Math.round(chinY + nr * 1.2), SK[2]);
    }

    /* ---- TORSO / SHIRT ---- */
    const topY = Y((lvShoulder + 0.034) * H), hemY = Y((lvHip - 0.025) * H);
    const torso = only => {
    if (sleeveless) revolve(topY, hemY, cxAt, y => hwPx(y), SK, { only });            // the shoulders and the arm-holes show skin
    const tankHW = y => { const lv = lvOf(y), w = hwAtLv(lv); if (!(w > 0)) return 0; if (lv > lvShoulder - 0.075) return Math.min(w, rad.neck / H * 1.7 * bw) * HS + 1; return (w + GD.shirtLoose) * HS; };   // tank top: straps over the shoulders
    const low = D.shirtLow || null, collarC = pack(shade(shirtC, shirtC > "#e0e0e0" ? -0.25 : 0.3));
    const logoC = pack(shade(shirtC, shirtC > "#e0e0e0" ? -0.35 : 0.6));
    const vDepth = 0.03 * HS, logoX = midX + (lefty ? -1 : 1) * 0.045 * HS, logoY = Y(0.75 * H);
    revolve(topY, hemY, cxAt, sleeveless ? tankHW : (y => hwPx(y, GD.shirtLoose)), SH, { only,
      slope: y => (y < Y((lvShoulder - 0.01) * H) ? 0.12 : 0),
      paint: (x, y, u, v, tone) => {
        const c = cxAt(y), dx = x + 0.5 - c, ty = y - topY;
        if (front && Math.abs(dx) < (vDepth - ty) * 0.55 && ty < vDepth) return Math.abs(dx) > (vDepth - ty) * 0.55 - 1.2 ? collarC : SK[ty < 2 ? 1 : 3];   // V-neck: skin, a collar line
        if (!front && ty <= 1 && Math.abs(dx) < nr * 1.3) return collarC;                        // the back of the collar
        if (y >= Math.round(hemY) - 1) return SH[1];                                            // hem
        if (front && Math.abs(x + 0.5 - logoX) < 0.012 * HS && Math.abs(y + 0.5 - logoY) < 0.006 * HS) return logoC;   // chest logo (no brand)
        if (!front && Math.abs(dx) < 0.6 && v > 0.12 && v < 0.85) return SH[Math.max(1, tone - 1)];  // spine seam
        if (Math.abs(u) > 0.86 && v > 0.3 && Math.abs(u) < 0.93) return SH[Math.max(1, tone - 1)];   // side seams
        const fk = Math.round(dx - (y - topY) * 0.5), fold = v > 0.76 && v < 0.94 && Math.abs(u) < 0.7 && (fk % 13 === 0) && hash(Math.floor(dx / 13), 3) > 0.5;   // a few soft diagonal folds where the shirt hangs over the shorts
        if (low) { const t = Math.max(0, Math.min(1, (v - 0.15) / 0.75)); if (t > 0) { const c2 = mix(shirtC, low, t); return ramp(c2)[fold ? Math.max(1, tone - 1) : tone]; } }
        return fold ? SH[Math.max(1, tone - 1)] : null;
      } });
    };
    torso(null);
    const shoulderCut = Y((lvShoulder - 0.045) * H);   // after the upper arms, the shoulders are painted again over their tops: a sleeve is set in under a round deltoid
    if (!front) for (const sd of [-1, 1]) {                                      // shoulder blades: a soft fold each side of the spine
      const bx = Math.round(midX + sd * 0.045 * HS), by = Math.round(Y((lvShoulder - 0.055) * H));
      for (let k = 0; k < 4; k++) { const x = bx + sd * k, y = by + k; if (get(x, y) && get(x, y) !== SH[0]) put(x, y, SH[2]); }
    }

    /* ---- ARMS ---- */
    function upperArm(a) {
      const out = Math.sign(a.S[0] - midX) || 1, ru = rad.upperArm * s;
      const [uL, uR] = both(sc([1.08, 1.12, 1.06, 0.95, 0.84], rad.upperArm), sc([1.22, 1.16, 1.04, 0.92, 0.84], rad.upperArm), a.S, a.E);
      const armC = armSl ? ramp(armSl) : SK;
      limb(a.S[0], a.S[1], a.E[0], a.E[1], uL, uR, armC, { softB: true, cutA: true });   // no ball at the top: the torso's deltoid is the shoulder
      // deltoid cap: its outer edge at Winter's half shoulder width (x build), never inside the arm
      const outer = Math.max(outerSh * shK * HS, Math.abs(a.S[0] - midX) + ru * 1.1), drx = ru * 1.32, dcx = midX + out * (outer - drx), dcy = a.S[1] + ru * 0.25;
      if (sleeveless) ell(dcx, dcy + ru * 0.6, drx * 0.9, ru * 1.15, armC, { noEdge: true, bias: 0.05, only: (x, y) => (x + 0.5 - midX) * out > Math.abs(a.S[0] - midX) - ru * 0.2 });   // the deltoid's round on the outside
      else {
        const end = 0.34, tip = [a.S[0] + (a.E[0] - a.S[0]) * end, a.S[1] + (a.E[1] - a.S[1]) * end];
        const [sL, sR] = both([ru * 1.0, ru * 1.1, ru * 1.2], [ru * 1.1, ru * 1.2, ru * 1.3], a.S, tip);   // a short sleeve opens toward its hem
        limb(a.S[0], a.S[1], tip[0], tip[1], sL, sR, ramp(sleeveC), { softA: true, cutA: true, cutB: true });
        const SLV = ramp(sleeveC), hy = Math.round(tip[1]);
        for (let x = Math.round(tip[0] - ru * 1.5); x <= Math.round(tip[0] + ru * 1.5); x++) { const c = get(x, hy - 1); if (c === SLV[2] || c === SLV[3] || c === SLV[4] || c === SLV[1]) put(x, hy - 1, SLV[1]); }
      }
    }
    function forearm(a) {
      const armC = armSl ? ramp(armSl) : a.racket && foreSl ? ramp(foreSl) : SK, rf = rad.forearm * s;
      const [fL, fR] = both(sc([1.0, 1.16, 1.08, 0.86, 0.7], rad.forearm), sc([1.04, 1.2, 1.04, 0.84, 0.68], rad.forearm), a.E, a.Wr);
      limb(a.E[0], a.E[1], a.Wr[0], a.Wr[1], fL, fR, armC, { softA: true });
      // wristband on the racket arm (both arms if he wears a colour: his kit's wrist colour, else his signature colour)
      if (D.wrist || a.racket) {
        const WB = ramp(D.wrist || D.ui || "#f2f2f2");
        limb(a.E[0], a.E[1], a.Wr[0], a.Wr[1], fL.map(v => v * 1.18), fR.map(v => v * 1.18), WB, { from: 0.8, to: 0.97, cutA: true, cutB: true });
      }
      hand(a);
    }
    function hand(a) {                                                          // the hand: palm, knuckles, fingers, a thumb; skin, his own length
      let dx = a.I[0] - a.Wr[0], dy = a.I[1] - a.Wr[1]; const dl = Math.hypot(dx, dy);
      const len = FV.hand * HS * 0.92;
      if (dl < 1e-3) { dx = 0; dy = 1; } else { dx /= dl; dy /= dl; }
      // foreshortening: the hand points where wrist->index points in 3D
      const d3 = Math.hypot(J[a.sd + "Index"][0] - J[a.sd + "Wrist"][0], J[a.sd + "Index"][1] - J[a.sd + "Wrist"][1], J[a.sd + "Index"][2] - J[a.sd + "Wrist"][2]) * s || 1;
      const f = Math.max(0.45, Math.min(1, dl / d3)), tx = a.Wr[0] + dx * len * f, ty = a.Wr[1] + dy * len * f, hr = 0.021 * HS;
      limb(a.Wr[0], a.Wr[1], tx, ty, [hr * 0.6, hr * 0.92, hr * 0.96, hr * 0.86, hr * 0.62], [hr * 0.6, hr * 0.92, hr * 0.96, hr * 0.86, hr * 0.62], SK, { softA: true });
      for (let k = 0; k < 3; k++) {                                              // finger gaps in the outer half
        const off = (k - 1) * hr * 0.5, nx = -dy, ny = dx;
        for (let t = 0.62; t < 0.95; t += 0.04) if (k !== 1) put(Math.round(a.Wr[0] + dx * len * f * t + nx * off), Math.round(a.Wr[1] + dy * len * f * t + ny * off), SK[1]);
      }
      const th = (Math.sign((a.Wr[0] - midX)) || 1) * (front ? -1 : 1);          // thumb on the side toward the body
      if (front) ell(a.Wr[0] + dx * len * f * 0.35 + -dy * hr * 0.9 * th, a.Wr[1] + dy * len * f * 0.35 + dx * hr * 0.9 * th, hr * 0.42, hr * 0.42, SK, {});
    }
    // arms: upper arms first (beside the torso), forearms and hands by depth (the crossed one in front last)
    const order = arms.slice().sort((a, c) => a.zU - c.zU);
    for (const a of order) upperArm(a);
    torso((x, y) => y <= shoulderCut && Math.abs(x + 0.5 - cxAt(y)) > nr * 1.4);
    const forder = arms.slice().sort((a, c) => (front ? a.zF - c.zF : a.zF - c.zF));
    for (const a of forder) forearm(a);

    /* ---- HEAD ---- */
    head();
    function head() {
      const topH = H;                                                            // the crown at his real height
      const yTop = Y(topH), yChin = Y(topH - FV.head * H), hh = yChin - yTop, cx = headCx;
      const hb = GD.headBreadth / 2 * HS;
      // head outline half-width by v (0 crown .. 1 chin), GAME-DESIGN shape: a skull, cheekbones at the eyes, jaw angle, chin
      const HP = [[0, 0.0], [0.04, 0.5], [0.12, 0.8], [0.25, 0.96], [0.42, 1.0], [0.55, 0.98], [0.7, 0.9], [0.82, 0.76], [0.92, 0.52], [1.0, 0.28]];
      const hwv = v => { if (v <= 0 || v > 1.02) return 0; for (let k = 1; k < HP.length; k++) if (v <= HP[k][0]) { const a = HP[k - 1], c = HP[k], t = (v - a[0]) / (c[0] - a[0]); return (a[1] + (c[1] - a[1]) * t) * hb; } return HP[HP.length - 1][1] * hb; };
      const vOf = y => (y - yTop) / hh, hwY = y => hwv(vOf(y));
      const eyeY = Y((FV.eye - 1) * H + topH), noseTipY = Y(noseY - 0.004 * H), mouthY = Y(noseY - 0.019 * H);
      const ear = v => Y(topH - v * FV.head * H);
      // ears first (the head covers their inner half)
      for (const sd of [-1, 1]) ell(cx + sd * hb * 0.98, (ear(0.5) + ear(0.68)) / 2, Math.max(1.6, 0.0075 * HS), (ear(0.68) - ear(0.5)) / 2 + 1, SK, {});
      revolve(yTop, yChin, () => cx, hwY, SK, { slope: y => (vOf(y) < 0.2 ? 0.1 : vOf(y) > 0.85 ? -0.1 : 0) });
      const brow = tones[0], browC = pack(parseInt(brow.slice(1, 3), 16) > 150 ? shade(brow, -0.35) : shade(brow, 0.08));
      if (front) {
        const ex = Math.max(3, Math.round(0.0168 * HS)), ew = Math.max(2, Math.round(0.0145 * HS)), eh = HS > 240 ? 2 : 1, ey = Math.round(eyeY) - (eh - 1);
        const lit = (sd) => sd < 0;                                              // the light comes from the screen left
        for (const sd of [-1, 1]) {
          const x0 = Math.round(cx + sd * ex - ew / 2);
          for (let i = 0; i < ew; i++) put(x0 + i, ey - 2, SK[1]);              // eye socket shadow under the brow
          for (let i = 0; i < ew; i++) { put(x0 + i, ey, pack("#efeae2")); if (eh > 1 && i > 0 && i < ew - 1) put(x0 + i, ey + 1, pack("#e2dcd2")); }   // the white (2 rows on a big figure)
          for (let i = -1; i <= ew; i++) put(x0 + i, ey - 1, pack(shade(skin, -0.55)));   // upper lid and lashes
          const ix = x0 + Math.floor(ew / 2) - (sd > 0 ? 1 : 0);
          put(ix, ey, pack("#2a1e18")); put(ix + 1, ey, pack("#3b2a20"));        // iris (looking at you)
          if (eh > 1) { put(ix, ey + 1, pack("#3b2a20")); put(ix + 1, ey + 1, pack("#4a3628")); }
          put(x0 - 1, ey + eh, SK[2]); put(x0 + ew, ey + eh - 1, SK[2]);
          for (let i = -1; i <= ew; i++) put(x0 + i, ey - 3 - (i >= 0 && i < ew - 1 ? 1 : 0) + (sd * (i - ew / 2) > ew * 0.3 ? 1 : 0), browC);   // brow: thick near the nose, thinner out
          if (!lit(sd)) put(Math.round(cx + sd * hb * 0.62), ey + 3, SK[2]);   // under the cheekbone on the dark side
        }
        // nose: bridge shade on the dark side, a lit tip, nostrils and its shadow
        for (let y = ey + 1; y < Math.round(noseTipY) - 1; y++) put(Math.round(cx) + 1, y, SK[2]);
        put(Math.round(cx) - 1, Math.round(noseTipY) - 1, SK[4]); put(Math.round(cx), Math.round(noseTipY) - 1, SK[3]);
        put(Math.round(cx) - 1, Math.round(noseTipY), SK[1]); put(Math.round(cx) + 1, Math.round(noseTipY), SK[1]); put(Math.round(cx) + 2, Math.round(noseTipY), SK[1]);
        // mouth: the lip line, a lit lower lip
        const mw = Math.max(3, Math.round(0.022 * HS)), mx0 = Math.round(cx - mw / 2), my = Math.round(mouthY), lip = pack(shade(mix(skin, "#b0574a", 0.45), -0.2));
        for (let i = 0; i < mw; i++) put(mx0 + i, my, lip);
        for (let i = 1; i < mw - 1; i++) put(mx0 + i, my + 1, pack(mix(skin, "#c9776a", 0.3)));
        put(mx0 - 1, my - 1, SK[2]); put(mx0 + mw, my - 1, SK[2]);
        put(Math.round(cx), Math.round((mouthY + yChin) / 2) + 1, SK[4]);         // chin highlight
      } else {
        // back of the head: the nape's hollow
        put(Math.round(cx), Math.round(yChin) - 1, SK[1]);
      }
      hair({ cx, yTop, yChin, hh, hb, hwv, vOf, eyeY });
    }

    /* ---- HAIR AND HEADWEAR ---- */
    function hair(Hd) {
      const { cx, yTop, hh, hb, hwv, vOf } = Hd;
      const style = (D.look || {}).style, capKind = L.cap, capC = D.cap || "#f2f2ef";
      const thick = { buzz: 0.002, short: 0.006, wavy: 0.01, curly: 0.014, coily: 0.012, long: 0.009 }[hType] * HS || 0.006 * HS;
      const longH = !!L.long, curly = !!L.curly || hType === "curly" || hType === "coily";
      const bigVol = style === "long-band" ? 0.008 * HS : 0;
      // hair texture: a tone per pixel by type
      const tex = (x, y, u, lam) => {
        let t = toneOf(lam, x, y);
        if (hType === "curly" || hType === "coily") {
          const c = hType === "coily" ? 2 : 3, cxl = Math.floor(x / c), cyl = Math.floor((y + (cxl & 1) * c / 2) / c);
          const fx = (x - cxl * c) / c, fy = (y + (cxl & 1) * c / 2 - cyl * c) / c;
          t += (fx + fy < 0.7 ? 1 : fx + fy > 1.4 ? -1 : 0) * (hash(cxl, cyl) > 0.3 ? 1 : 0);
        } else if (hType === "wavy") t += Math.sin(y * 0.7 + Math.sin(x * 0.3) * 1.6) > 0.85 && hash(x >> 2, y >> 2) > 0.4 ? 1 : 0;
        else if (hType === "long") t += hash(x, 7) > 0.7 ? 1 : hash(x, 3) < 0.2 ? -1 : 0;
        else if (hash(x, y >> 1) < 0.1) t -= 1;
        return HR[Math.max(1, Math.min(4, t))];
      };
      // a hair mass: rows y0..y1; half-width hwAt(y), optional per-pixel keep(x, y, v); bumpy outline for curls
      const mass = (y0, y1, cxAt2, hwAt2, keep) => {
        for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
          const hw = hwAt2(y + 0.5); if (!(hw > 0.5)) continue;
          const c = cxAt2(y + 0.5);
          for (let x = Math.floor(c - hw); x <= Math.ceil(c + hw); x++) {
            const u = (x + 0.5 - c) / hw; if (Math.abs(u) > 1) continue;
            if (keep && !keep(x, y)) continue;
            const edge = Math.abs(x + 0.5 - c) > hw - 1 || !(hwAt2(y - 0.5) > Math.abs(x + 0.5 - c) + 0.3);
            if (edge && curly && hash(x, y) > 0.55) continue;                     // curls: a bumpy outline
            if (edge) { put(x, y, HR[0]); continue; }
            const v = (y - yTop) / hh, lam = u * LX + Math.sqrt(Math.max(0, 1 - u * u)) * LZ - Math.max(0, v - 0.2) * 0.3;
            put(x, y, tex(x, y, u, lam));
          }
        }
      };
      const capped = !!capKind;
      const ext = (v, k) => hwv(Math.max(0.02, v)) + k;                          // the head outline grown by k pixels
      const outer = (y, t) => hwv((y - (yTop - t)) / (hh + 2 * t)) * (hb + t) / hb;   // the head outline grown by t pixels all round (crown included)
      const sides = (D.hairStyle && D.hairStyle.sides) || null;               // Grokbot's research: medium sides = hair to the jaw, not the shoulders
      if (front) {
        if (!capped) {
          // hairline: high in the middle, down to the temples and sideburns (front of the ear)
          const line = x => { const xn = Math.abs(x + 0.5 - cx) / hb; return 0.15 + 0.45 * Math.max(0, xn - 0.55) / 0.45 + (L.fringe ? 0.0 : 0); };
          const fringe = L.fringe ? (x => 0.3 + 0.06 * hash(x, 2)) : null;
          mass(yTop - thick - bigVol, yTop + hh * 0.62, () => cx, y => outer(y, vOf(y) < 0.3 ? thick + bigVol : thick * 0.8),
            (x, y) => { const v = vOf(y); return v < (fringe && Math.abs(x + 0.5 - cx) < hb * 0.75 ? fringe(x) : line(x)) || Math.abs(x + 0.5 - cx) > hwv(Math.max(0.02, v)) - 0.5; });
          if (longH) for (const sd of [-1, 1])                                    // long hair framing the face down to the jaw
            mass(yTop + hh * 0.2, yTop + hh * (sides === "medium" ? 0.9 : 1.12), y => cx + sd * (hwv(Math.min(0.95, vOf(y))) + thick * 0.35), y => Math.max(0, (thick * 0.7 + 1.5) * (1 - Math.max(0, vOf(y) - 0.85) * 3.2)), null);
        }
      } else {
        // back: the hair covers the back of the head down to the nape (long: to the shoulders)
        const bottom = longH ? (sides === "medium" ? 1.06 : 1.28) : hType === "buzz" ? 0.8 : 0.84;
        mass(yTop - thick - bigVol, yTop + hh * bottom, () => cx, y => { const v = vOf(y); if (v < 0.3) return outer(y, thick + bigVol);
          if (v > 0.84) return longH ? (hb + thick) * (1.02 - (v - 0.84) * 0.25) * (hash(Math.round(y), 1) * 0.06 + 0.97) : Math.max(0, ext(0.84, 0) * (1 - (v - 0.84) * 3));
          return ext(v, thick); }, (x, y) => !(capped && vOf(y) < 0.36) && !(vOf(y) > bottom - 0.12 && hash(x, 9) > 0.75 && longH));
      }
      // SIGNATURE HEADWEAR
      const CAP = ramp(capC), capV = 0.37, over = style === "cap-curls" ? 1.1 : 1.0;     // cap-curls: an oversized cap (Ryan's call for Sinner)
      if (style === "cap-curls") {                                                // ginger curls flaring out under the cap at the sides (and the nape from behind)
        const fl = v => Math.max(0, Math.sin(Math.PI * (v - 0.28) / 0.52));      // the flare: 0 at the cap band, widest at the ear, 0 at the jaw
        const was = hType; hType = "curly";
        for (const sd of [-1, 1]) mass(yTop + hh * 0.28, yTop + hh * 0.8, y => cx + sd * (hwv(vOf(y)) + 0.006 * HS * fl(vOf(y))), y => 0.004 * HS + 0.012 * HS * fl(vOf(y)), null);
        if (!front) mass(yTop + hh * 0.6, yTop + hh * 0.98, () => cx, y => (hwv(Math.min(0.8, vOf(y))) + 0.006 * HS) * (1 - Math.max(0, vOf(y) - 0.8) * 2.2), null);   // a thick curly nape
        hType = was;
      }
      if (capped) {
        // crown: the skull grown by the cap's padding, down to capV; seams from the button
        revolve(yTop - 0.005 * HS, yTop + hh * capV, () => cx, y => { const v = vOf(y + 0.005 * HS); return v <= 0 ? 0 : hwv(v) * (1 + (over - 1) * Math.min(1, v / 0.2)) + 0.004 * HS; }, CAP,
          { slope: () => 0.12, paint: (x, y, u) => (Math.abs(u) < 0.05 ? CAP[2] : null) });
        rect(Math.round(cx) - 1, Math.round(yTop - 0.005 * HS) - 1, 2, 1, CAP[1]);   // button
        const bandY = Math.round(yTop + hh * capV);
        if (front && capKind !== "back") {                                       // the brim, pointing at you: wide, its underside dark, its shadow on the forehead
          const bw2 = (hb + 0.006 * HS) * over * 1.08, bh = Math.max(3, 0.02 * HS);   // the brim's top seen from a little above: a half oval
          for (let x = Math.round(cx - hb * 0.95); x <= Math.round(cx + hb * 0.95); x++) { const yy = Math.round(bandY + bh) - 1, c = get(x, yy); if (c === SK[2] || c === SK[3] || c === SK[4]) put(x, yy, SK[1]); }   // its shadow on the forehead
          for (let y = 0; y <= Math.ceil(bh); y++) { const w = bw2 * Math.sqrt(Math.max(0, 1 - (y / bh) ** 2)); for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) {
            const edge = y >= Math.ceil(bh) - 1 || Math.abs(x + 0.5 - cx) > w - 1.2; put(x, bandY + y - 1, edge ? CAP[0] : y === 0 ? CAP[1] : CAP[x < cx ? 4 : 3]); } }
        } else if (front) {                                                      // backwards cap from the front: the strap opening, a tuft of hair through it
          for (let x = Math.round(cx - hb * 0.42); x <= Math.round(cx + hb * 0.42); x++) put(x, bandY - 1, CAP[0]);
          ell(cx, bandY - 0.012 * HS, hb * 0.32, 0.01 * HS, HR, { only: (x, y) => y < bandY - 1 });
        } else if (capKind === "back") {                                         // backwards cap from behind: the brim at the nape, toward you
          const bw2 = (hb + 0.008 * HS) * 0.95, bh = Math.max(3, Math.round(0.016 * HS));
          for (let y = 0; y < bh; y++) for (let x = Math.round(cx - bw2 * (1 - y / bh * 0.25)); x <= Math.round(cx + bw2 * (1 - y / bh * 0.25)); x++) put(x, bandY + y - 1, y === 0 ? CAP[4] : y === bh - 1 ? CAP[0] : CAP[3]);
        } else {                                                                 // front cap from behind: the strap and its opening with hair
          ell(cx, bandY - 0.006 * HS, hb * 0.24, 0.007 * HS, HR, { only: (x, y) => y <= bandY });
          for (let x = Math.round(cx - hb * 0.5); x <= Math.round(cx + hb * 0.5); x++) put(x, bandY, CAP[1]);
        }
      }
      if (L.band && !capped) {                                                   // headband: round the forehead, hair puffing over it
        const BD = ramp(L.band), v0 = front ? 0.15 : 0.19, v1 = v0 + (L.thick ? 0.15 : 0.1);
        revolve(yTop + hh * v0, yTop + hh * v1, () => cx, y => hwv(vOf(y)) + thick * 0.9 + 0.6, BD, { slope: () => 0.05 });
        if (front) for (let k = 0; k < 4; k++) { const x = Math.round(cx + (k - 1.5) * hb * 0.42); put(x, Math.round(yTop + hh * v0), HR[k % 2 ? 2 : 4]); put(x + 1, Math.round(yTop + hh * v0) + 1, HR[3]); }   // strands flopping over
        if (L.tails && !front) {                                                  // bandana knot and two tails (Nadal)
          const kx = cx + hb * 0.2, ky = yTop + hh * (v0 + v1) / 2;
          ell(kx, ky, 0.009 * HS, 0.008 * HS, BD, {});
          limb(kx, ky, kx + 0.03 * HS, ky + 0.07 * HS, [0.006 * HS, 0.005 * HS, 0.003 * HS], [0.006 * HS, 0.005 * HS, 0.003 * HS], BD, {});
          limb(kx, ky, kx + 0.012 * HS, ky + 0.085 * HS, [0.006 * HS, 0.005 * HS, 0.003 * HS], [0.006 * HS, 0.005 * HS, 0.003 * HS], BD, {});
        }
      }
      if (L.beard && front) {                                                    // beard: jaw, chin and moustache, the lips left clear
        const mY = Hd.yTop + hh * 0.86, BRD = pack(mix(tones[1], skin, 0.25)), BRL = pack(mix(tones[0], skin, 0.3));
        for (let y = Math.round(yTop + hh * 0.6); y <= Math.round(yTop + hh * 1.02); y++) for (let x = Math.round(cx - hb); x <= Math.round(cx + hb); x++) {
          const v = vOf(y), dx = Math.abs(x + 0.5 - cx), hw = hwv(v); if (dx > hw - 0.3 || !get(x, y)) continue;
          const onJaw = dx > hw * 0.62 || v > 0.9, mo = Math.abs(y - (mY - 2)) < 1 && dx < hb * 0.38, lipRow = Math.abs(y - mY) <= 1 && dx < hb * 0.3;
          if (lipRow) continue;
          if (onJaw || mo || (v > 0.78 && dx < hw)) put(x, y, hash(x, y) > 0.8 ? BRL : BRD);
        }
        for (let x = Math.round(cx - hb * 0.25); x <= Math.round(cx + hb * 0.25); x++) put(x, Math.round(mY), pack(shade(mix(skin, "#b0574a", 0.45), -0.2)));
      }
    }

    // put the grid on the canvas: pixels only, no smoothing
    const g = canvas.getContext("2d"), img = g.createImageData(W, Hh);
    new Uint32Array(img.data.buffer).set(PX);
    g.putImageData(img, 0, 0);
    return { bw, bmi };
  }

  /* The drawn proportions of a pro, in fractions of his height (for the log and the checks). */
  function measure(D, J, opt) {
    const H = D.heightM, rad = opt.radii, bmi = D.weightKg / (H * H), bw = Math.max(GD.buildClamp[0], Math.min(GD.buildClamp[1], Math.sqrt(bmi / opt.bmiRef)));
    const hipLv = (J.leftHip[1] + J.rightHip[1]) / 2 / H, shLv = Math.min((J.leftShoulder[1] + J.rightShoulder[1]) / 2 / H, FV.shoulder + 0.008);
    const shK = D.build && D.build.shoulders === "broad" ? 1.04 : D.build && D.build.shoulders === "narrow" ? 0.96 : 1;
    const halfSh = Math.abs(J.leftShoulder[0] - J.rightShoulder[0]) / 2 / H, r3 = v => +v.toFixed(3);
    return {
      id: D.id, heightM: H, weightKg: D.weightKg, bmi: +bmi.toFixed(1), build: r3(bw),
      headsTall: +(1 / FV.head).toFixed(2), crotchLv: r3(hipLv - GD.crotch), shoulderLv: r3(shLv),
      shoulderW: r3(2 * (halfSh + 1.2 * rad.upperArm / H) * shK), chestW: r3((FV.chestWidth + 0.012) * bw), waistW: r3(GD.waist * bw), hipW: r3(FV.hipWidth * bw),
      neckVisible: r3(FV.chin - (shLv + 0.034)), neckW: r3(2 * rad.neck / H),
      thighW: r3(2 * rad.thigh / H), calfW: r3(2 * rad.shank * 1.16 / H), kneeW: r3(2 * rad.shank * 0.9 / H), ankleW: r3(2 * rad.shank * 0.52 / H),
      shoeLen: r3(FV.footLength * 1.06),
    };
  }

  root.FigurePaint = Object.freeze({ paint, measure, LEVELS: FV, GD });
})(typeof window !== "undefined" ? window : globalThis);

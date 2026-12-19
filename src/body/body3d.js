/* BODY 3D (Ryan, Dec 18: "build a 3D model for each one of the players so that it's not like a 2D plain image shifting").
   Every pro is a jointed 3D mesh (17 bones, ~2,300 points) built from the outline of his own pixel figure, front and back
   (body3d-data.js, tools/body3d/bake.py), with that figure's pixels wrapped round it. The game's own joints (SpriteRig, the stroke
   chain, the captured serves, the walking gait) move the bones; nothing here invents a movement. Officials and ball kids are
   the same kind of mesh in a painted costume.
     Body3D.ready(P)                      can this player be drawn? (WebGL2 there, his figure loaded; starts loading it otherwise)
     Body3D.draw(ctx, cam, P, J, opt)     J = { pelvis, chest, headTop, hipR/L, kneeR/L, ankleR/L, toeR/L, shoulderR/L, elbowR/L, wristR/L, handR/L }
                                          in court metres, R/L = HIS right and left. cam = { BW, HZ, F, x, back, h, AS }. opt = { H, look, light, bag }
                                          opt.calm 0..1 = no stroke: elbows hang down by the ribs. opt.key + opt.t (seconds): whose body this is and the game clock. They give him his own momentum: the head
                                          turns on a damped spring and stays level while the trunk leans, each muscle swells and lets go at its own
                                          pace, shirt, shorts and hair trail behind a sudden move, the chest breathes. Without them he is drawn at rest.
     Body3D.person(ctx, cam, x, y, k, pose, kit)   an official or a ball kid (stand, sit, kneel, pick, run, signals)
   MEASURED: outlines and colours. GAME-DESIGN: depths (DEPTH), light steps, the dark rim. Without WebGL2 (or opened as a plain file)
   ready() stays false and the old 2D figure is drawn. */
(function (root) {
  "use strict";
  const U = 1 / 800, BN = ["pelvis", "chest", "head", "uaR", "faR", "haR", "uaL", "faL", "haL", "thR", "shR", "ftR", "thL", "shL", "ftL", "neck", "belly"], BI = {};
  BN.forEach((n, i) => { BI[n] = i; });
  const V = (x, y, z) => ({ x, y, z }), sub = (a, c) => V(a.x - c.x, a.y - c.y, a.z - c.z), add = (a, c, k = 1) => V(a.x + c.x * k, a.y + c.y * k, a.z + c.z * k);
  const dot = (a, c) => a.x * c.x + a.y * c.y + a.z * c.z, cross = (a, c) => V(a.y * c.z - a.z * c.y, a.z * c.x - a.x * c.z, a.x * c.y - a.y * c.x);
  const len = a => Math.hypot(a.x, a.y, a.z), norm = (a, d) => { const l = len(a); return l > 1e-6 ? V(a.x / l, a.y / l, a.z / l) : d || V(0, 0, 1); };
  const lerp = (a, c, t) => V(a.x + (c.x - a.x) * t, a.y + (c.y - a.y) * t, a.z + (c.z - a.z) * t), clamp = (v, a, c) => Math.max(a, Math.min(c, v)), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const pick = (T, y) => { let k = 0; while (k < T.length - 2 && y > T[k + 1][0]) k++; const a = T[k], c = T[k + 1], t = clamp((y - a[0]) / (c[0] - a[0]), 0, 1); return a.map((v, i) => v + (c[i] - v) * t); };
  /* [row, depth ÷ width, shift forward in H]: how deep the body is where the picture only shows how wide it is (GAME-DESIGN, from anatomy plates) */
  const DEPTH = {
    torso: [[118, 0.95, -0.012], [146, 0.66, -0.012], [172, 0.58, -0.008], [215, 0.66, 0.004], [250, 0.68, 0.008], [320, 0.66, 0.004], [375, 0.66, -0.002], [430, 0.72, -0.012], [470, 0.66, -0.010]],
    arm: [[150, 0.95, 0], [226, 1.0, 0], [300, 0.92, 0], [334, 0.95, 0.002], [398, 0.78, 0], [420, 0.55, 0], [470, 0.5, 0.004]],
    leg: [[402, 1.15, -0.004], [470, 1.12, -0.004], [540, 1.12, 0], [572, 1.12, 0.004], [630, 1.14, -0.010], [690, 1.08, -0.006], [754, 1.1, -0.002]],
  };

  /* ---------- the head's own picture ---------- */
  /* FACES: the rows (of 800) of his brow, eyes, nose tip, mouth and chin, MEASURED by eye on gallery-front.png. The skull is sculpted on CANON's rows
     and stretched to his, so a nose is never sculpted where his lips are drawn. */
  const CANON = [61, 70, 86, 100, 119], FACES = { sinner: [62, 69, 86, 99, 119], alcaraz: [57, 64, 84, 97, 123], zverev: [49, 55, 73, 84, 106], shelton: [59, 65, 84, 97, 119], medvedev: [56, 62, 79, 90, 109],
    cobolli: [60, 69, 86, 100, 118], fils: [53, 60, 78, 92, 115], tiafoe: [51, 60, 76, 90, 118], "de-minaur": [61, 68, 87, 101, 123], jodar: [62, 69, 88, 100, 120], djokovic: [61, 67, 88, 99, 121],
    fritz: [56, 64, 80, 94, 114], "auger-aliassime": [58, 68, 88, 101, 122], paul: [58, 65, 84, 98, 118], lehecka: [59, 67, 87, 101, 123], mensik: [57, 65, 82, 95, 115], "davidovich-fokina": [69, 77, 97, 110, 134],
    nakashima: [58, 67, 87, 99, 121], tien: [64, 71, 91, 104, 126], federer: [66, 73, 94, 104, 127], nadal: [66, 73, 92, 106, 128], kyrgios: [57, 67, 85, 98, 122] };
  const bend = (A, C) => { const a = [1, ...A, 150], c = [1, ...C, 150]; return y => { let k = 0; while (k < a.length - 2 && y > a[k + 1]) k++; return c[k] + (c[k + 1] - c[k]) * (y - a[k]) / (a[k + 1] - a[k]); }; };
  const HEADW = 320, picW = D => D.f[0] + D.b[0] + 4, texW = D => picW(D) + 4 + HEADW;                // the canvas: front, back, then the head unrolled (his right ear, face, left ear, back)
  function headRow(D) {                                                                       // his outline at row y; below the jaw it widens into the shoulders, so the neck is kept
    const can = bend(D.face || CANON, CANON), raw = bend(CANON, D.face || CANON); let hw0 = 0; for (const r of D.head) if (r[0] > 30 && r[0] < 90) hw0 = Math.max(hw0, Math.min(r[2] - r[1], r[4] - r[3]) / 2);
    const y0 = raw(101), y1 = raw(126), neckW = Math.min(...[0, 1, 2, 3, 4, 5].map(i => pick(D.head, y0 + (y1 - y0) * i / 5)).map(r => Math.min(r[2] - r[1], r[4] - r[3]))) / 2 + 2, jawW = Math.min(hw0, neckW * 1.12);
    const row = y => { const r = pick(D.head, y), k = can(y); r[0] = y; if (k <= 100) return r; const lim = k < 118 ? hw0 + (jawW * 0.86 - hw0) * sm((k - 96) / 22) : neckW * 0.92;
      const c = q => { const m = (r[q] + r[q + 1]) / 2, h = Math.min(lim, (r[q + 1] - r[q]) / 2); return [m - h, m + h]; }; return [y, ...c(1), ...c(3)]; };
    return { can, raw, row };
  }
  /* UNROLL: the two flat pictures only know his front and his back; stretched round the side they smear into stripes. Here the face keeps the front picture up to
     50 degrees, and from there his own cheek runs on to the hairline, and his own hair (or cap, or band) from the back picture runs forward to it. */
  function unroll(D, a, w) {
    const { can, row } = headRow(D), x0 = picW(D) + 4, E = 50, rad = Math.PI / 180, tri = (v, n) => { v = v % (2 * n); return v < n ? v : 2 * n - v; };
    const px = (back, r, sd, deg, y) => { const c0 = r[back ? 3 : 1], c1 = r[back ? 4 : 2], xr = (c0 + c1) / 2 + sd * Math.sin(deg * rad) * Math.max(0.5, (c1 - c0) / 2 - 3.5); return 4 * (clamp(Math.round(y), 2, 160) * w + Math.round(back ? D.f[0] + 4 + D.b[1] + xr : D.f[1] - xr)); };
    const shift = [1, -1].map(sd => { let best = 0, bs = 1e9; for (let q = -16; q <= 16; q++) { let e = 0, n = 0; for (let y = 18; y < 62; y++) for (const g of [40, 46]) { const A = px(0, row(y), sd, g, y), B = px(1, row(y + q), sd, g, y + q); if (a[A + 3] < 128 || a[B + 3] < 128) continue; for (let k = 0; k < 3; k++) e += Math.abs(a[A + k] - a[B + k]); n++; }
      e = e / (n || 1) + Math.abs(q) * 1.2; if (e < bs) { bs = e; best = q; } } return best; });                                   // where a band or cap edge sits higher in one picture than in the other
    const neck = [null, null];
    for (let y = 151; y >= 0; y--) { const k = can(y), rag = 1.1 * Math.sin(y * 2.1) + 1.6 * Math.sin(y * 0.55),
        line0 = (k < 52 ? 52 : k < 70 ? 52 + (k - 52) * 0.75 : k < 88 ? 65.5 + (k - 70) * 0.35 : k < 92 ? 72 + (k - 88) * 8 : k < 124 ? 104 : 92) + (k > 46 && k < 92 ? rag : 0), fade = 1 - sm((k - 58) / 14), cheek = [1, -1].map(sd => {      // the cheek past 50 degrees is one calm colour, his own (dark where he has a beard), not a copy of the curls beside his face
          const L = [], m = [0, 0, 0]; for (let q = -2; q <= 2; q++) for (let g = 20; g <= 38; g += 2) { const i = px(0, row(clamp(y + q, 1, 150)), sd, g, y + q); if (a[i + 3] > 128) L.push(i); } const lum = i => a[i] + a[i + 1] + a[i + 2];
          if (!L.length) return null; L.sort((p, q) => lum(p) - lum(q)); const n = Math.ceil(L.length / 2), at0 = L.length >> 2; for (let i = at0; i < at0 + n; i++) for (let q = 0; q < 3; q++) m[q] += a[L[Math.min(i, L.length - 1)] + q] / n; return m; }), cap = D.brim && y > 26 && y < 52;   // temple, sideburn, then behind the ear
      for (let i = 0; i < HEADW; i++) { let line = line0; const al = (i + 0.5) / HEADW * 360, sd = Math.cos(al * rad) >= 0 ? 1 : -1, ph = Math.abs(((al - 90 + 540) % 360) - 180), o = 4 * (y * w + x0 + i); let j;     // ph: degrees from his nose
        if (cap && ph > 40) line = 40;                                                         // a cap's side is all cap: no shadow of the peak on it
        const under = k > 119 - 25 * sm((ph - 40) / 55), C = k > 60 && ph < line && ph > 44 ? (under && neck[sd > 0 ? 0 : 1] || cheek[sd > 0 ? 0 : 1]) : null;       // the jaw climbs from the chin to the ear: under it he has his neck, not his beard
        if (ph < line) j = px(0, row(y), sd, ph <= E ? ph : E - tri(ph - E, 11), y);
        else { const ps = 180 - ph, yy = y + shift[sd > 0 ? 0 : 1] * fade * clamp((130 - ph) / 80, 0, 1) * (ph > 130 ? 0 : 1); j = px(1, row(yy), sd, ps <= E ? ps : E - tri(ps - E, 17), yy); }
        const t = C ? sm((ph - 44) / 8) : 0, gr = 1 + 0.035 * Math.sin((i >> 1) * 12.9 + (y >> 1) * 78.2);
        for (let q = 0; q < 3; q++) a[o + q] = C ? a[j + q] * (1 - t) + C[q] * gr * t : a[j + q]; a[o + 3] = 255; }
      if (k > 126 && k < 134) cheek.forEach((c, i) => { if (c) neck[i] = c; }); }
  }

  /* ---------- mesh ---------- */
  function build(D) {
    const pos = [], uv = [], bw = [], col = [], mu = [], idx = [], JY = root.BODY3D_DATA.joints, N = 9, NH = 17;
    const W = texW(D), uF = xr => (D.f[1] - xr) / W, uB = xr => (D.f[0] + 4 + D.b[1] + xr) / W, vv = y => y / 800, uH = al => (picW(D) + 4 + clamp(al / (2 * Math.PI) * HEADW, 0.5, HEADW - 0.5)) / W;
    const near = r => Math.abs(r[1] + r[2]) <= Math.abs(r[3] + r[4]) ? 1 : 3;             // the view with the arm closer to the body gives the shape
    const cen = r => { const k = near(r); return (r[k] + r[k + 1]) / 2 * U; };
    const rows = T => y => pick(T, y), z = y => (800 - y) * U;
    const rest = {}; const J = (n, T, y, dy = 0) => { rest[n] = V(cen(rows(T)(y)), dy, z(y)); };
    rest.pelvis = V(0, 0, z(JY.hip)); rest.chest = V(0, 0, z(JY.shoulder)); rest.belly = V(0, 0, z(300)); rest.neck = V(0, -0.006, z(150)); rest.head = V(0, -0.002, z(106));
    for (const s of ["R", "L"]) { const A = D["arm" + s], L = D["leg" + s]; J("shoulder" + s, A, 196); rest["shoulder" + s].z = z(JY.armTop); J("elbow" + s, A, JY.elbow); J("wrist" + s, A, JY.wrist); J("tip" + s, A, 466);
      J("hip" + s, L, 480); rest["hip" + s].z = z(JY.hip); J("knee" + s, L, JY.knee); J("ankle" + s, L, JY.ankle); }
    const put = (p, u, v, w, c, m) => { mu.push(...(m || [0, 0, 0])); pos.push(p.x, p.y, p.z); uv.push(u, v); bw.push(w[0], w[1], w[2]); col.push(...(c || [0, 0, 0, 0])); return pos.length / 3 - 1; };
    /* a tube of rings: front points take the front picture, back points the back one */
    let v0 = 3, HEAD3 = false; const tube = (T, depth, weight, warp, mus, N = 9) => { let prev = null; const cap = ring => { for (let i = 1; i < N - 1; i++) { idx.push(ring[0], ring[i], ring[i + 1]); idx.push(ring[N], ring[N + i], ring[N + i + 1]); } };
      for (const r of T) { const [y, a0, a1, b0, b1] = r, k = near(r), hw = Math.max(2, Math.min(a1 - a0, b1 - b0)) / 2, cx = (r[k] + r[k + 1]) / 2, [, dk, dy] = depth(y, hw), ring = [], w = weight(y);
        for (const back of [0, 1]) for (let i = 0; i < N; i++) {
          const th = Math.PI * i / (N - 1), cs = back ? -Math.cos(th) : Math.cos(th), sn = Math.sin(th) * (back ? -1 : 1);
          const p = V((cx + cs * hw) * U, sn * hw * dk * U + dy, z(y)); if (warp) warp(p, y, cs, sn, hw); const m = mus ? mus(y, cs, sn) : null; if (m && m[1]) { p.x += cs * m[1] * 0.35; p.y += sn * m[1] * 0.6; }
          const c0 = back ? b0 : a0, c1 = back ? b1 : a1, h2 = Math.max(0.5, (c1 - c0) / 2 - 3.5);                                // 3.5 px in from the drawn black outline
          const xr = (c0 + c1) / 2 + cs * h2; ring.push(put(p, HEAD3 ? uH(th + (back ? Math.PI : 0)) : back ? uB(xr) : uF(xr), vv(clamp(y, v0, 796)), w, null, m)); }
        if (prev) for (let i = 0; i < ring.length; i++) { if (i === N - 1 || i === 2 * N - 1) continue; idx.push(prev[i], prev[i + 1], ring[i], ring[i], prev[i + 1], ring[i + 1]); }
        else cap(ring, true); prev = ring; } cap(prev, false); };
    const mixW = (a, c, y, y0, r) => [BI[a], BI[c], sm((y - y0 + r) / (2 * r))];
    /* MUSCLES: each is a soft hill on the skin with a name (MUS). 60 % of it is always there, the rest comes when it works (pose()).
       Returns [which muscle, height in H, how much the cloth here trails]. Places from anatomy plates; heights GAME-DESIGN (1 cm of muscle reads as 2-3 pixels). */
    const hill = (y, c, w) => { const t = Math.abs(y - c) / w; return t >= 1 ? 0 : (1 + Math.cos(Math.PI * t)) / 2; }, at = (v, c, w) => Math.max(0, 1 - Math.abs(Math.abs(v) - c) / w);
    tube(D.torso, y => pick(DEPTH.torso, y), y => (y < 232 ? [BI.chest, BI.chest, 0] : y < 305 ? [BI.chest, BI.belly, sm((y - 232) / 73)] : [BI.belly, BI.pelvis, sm((y - 305) / 70)]),
      (p, y, cs, sn) => { const tuck = 1 - 0.3 * sm((y - 425) / 43); p.x *= tuck; p.y *= tuck; if (sn < 0 && y > 170 && y < 400) p.y += 0.005 * at(cs, 0, 0.22); },                                           // the groove of the spine
      (y, cs, sn) => { const sd = cs > 0 ? 0 : 1, cl = 0.8 * sm((y - 320) / (D.hem - 320)) * (y <= D.hem + 4 ? 1 : 0.4), c = [
        [MUS.pec + sd, sn > 0 ? 0.008 * hill(y, 196, 44) * at(cs, 0.5, 0.5) : 0], [MUS.lat + sd, sn < 0 ? 0.008 * hill(y, 228, 70) * at(cs, 0.62, 0.45) : 0],
        [MUS.trap + sd, sn < 0 ? 0.006 * hill(y, 158, 26) * at(cs, 0.3, 0.4) : 0], [MUS.glu + sd * 8, sn < 0 ? 0.010 * hill(y, 436, 46) * at(cs, 0.48, 0.46) : 0]].sort((p, q) => q[1] - p[1])[0]; return [c[0], c[1], cl]; });
    /* HEAD: a skull, not an egg. His own outline gives the width; the profile (brow, eye sockets, nose, lips, chin, the back of the skull, the nape)
       comes from these two side curves, H in front of and behind the ear line. */
    const FACE = [[1, 0.014], [5, 0.027], [12, 0.041], [25, 0.053], [40, 0.059], [60, 0.060], [70, 0.055], [80, 0.055], [92, 0.055], [100, 0.055], [108, 0.052], [114, 0.053], [119, 0.046], [124, 0.030], [134, 0.027], [148, 0.030]],
      BACK = [[1, 0.014], [5, 0.028], [12, 0.043], [25, 0.057], [42, 0.066], [60, 0.067], [76, 0.060], [92, 0.048], [106, 0.039], [120, 0.035], [134, 0.037], [148, 0.044]];
    const { can, raw, row } = headRow(D), HD = []; for (let y = 1; y <= 148; y += y < 20 ? 4 : y < 44 ? 6 : y < 136 ? 3 : 6) HD.push(row(y));
    const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
    HEAD3 = true; tube(HD, () => [0, 0, 0], y0 => { const y = can(y0); return y < 104 ? [BI.head, BI.head, 0] : y < 126 ? [BI.head, BI.neck, sm((y - 104) / 20)] : [BI.neck, BI.chest, sm((y - 128) / 20)]; }, (p, y0, cs, sn) => { const y = can(y0);
      const a = Math.abs(cs), f = sn > 0, d = pick(f ? FACE : BACK, y)[1], round = Math.pow(Math.abs(sn), f && y > 52 && y < 122 ? 0.72 : 0.95); p.y = (f ? 1 : -1) * d * round + 0.002;
      if (!f) return;
      if (D.brim && y0 >= 33 && y0 <= 50) { p.y += 0.054 * Math.sqrt(Math.max(0, 1 - cs * cs)) * (y0 >= 39 ? 1 : 0.5); if (y0 >= 39) p.z -= 0.004 * (1 - a); }                      // the peak of a cap
      if (y > 52 && y < 124) p.y += 0.004 * bump(y, 61, 4) * bump(a, 0.35, 0.28) - 0.007 * bump(y, 71, 5) * bump(a, 0.4, 0.17)                // brow, eye sockets
        + 0.0035 * bump(y, 82, 6) * bump(a, 0.6, 0.16) + 0.004 * bump(y, 99, 4) * bump(a, 0, 0.26) - 0.003 * bump(y, 106, 3) * bump(a, 0, 0.3) + 0.006 * bump(y, 114, 5) * bump(a, 0, 0.3)   // cheekbones, lips, the dip under them, chin
        + (y > 62 && y < 92 ? (0.004 + 0.011 * sm((y - 62) / 24)) * (y > 88 ? 0.45 : 1) * bump(cs, 0, 0.13 + 0.03 * sm((y - 74) / 12)) : 0);                                  // the nose: bridge to tip
      if (y > 120) p.y += 0.003 * bump(a, 0.45, 0.2);                                                                                          // the two cords of the neck
    }, (y, cs, sn) => [0, 0, sn < 0.2 && (y = can(y)) > 70 && y < 124 ? 0.75 * sm((y - 70) / 34) * (y < 118 ? 1 : 0.3) : 0], NH); HEAD3 = false;                            // hair at the sides and the nape trails
    /* ears: between the brow and the nose tip, leaning back, a rim, a darker bowl and a lobe; the colour of his own cheek */
    if (!D.noEars) for (const sd of [1, -1]) { const yc = raw(76), rr = pick(D.head, yc), w = Math.min((rr[2] - rr[1]) / 2, (rr[4] - rr[3]) / 2) * U - 0.0015, hh = clamp((raw(90) - raw(62)) * U / 2, 0.013, 0.018), sk = rgb(D.col.face || D.col.skin || "#d9a274"), mul = k => sk.map((v, i) => (i < 3 ? v * k : v)), n = 12;
      const loop = (r, out, c) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, up = Math.sin(t), nar = up < 0 ? 1 + 0.35 * up : 1, fy = -0.006 + r * (0.0105 * Math.cos(t) * nar - 0.0035 * up); return put(V(sd * (w + out * (0.68 - 0.32 * Math.cos(t))), fy, z(yc) + r * hh * up), 0, 0, [BI.head, BI.head, 0], c); });
      const base = loop(0.82, 0, mul(0.8)), rim = loop(1, 0.0085, mul(0.97)), inn = loop(0.62, 0.006, mul(0.72)), mid = put(V(sd * (w + 0.002), -0.006, z(yc)), 0, 0, [BI.head, BI.head, 0], mul(0.6));
      for (let i = 0; i < n; i++) { const k = (i + 1) % n; idx.push(base[i], base[k], rim[i], rim[i], base[k], rim[k], rim[i], rim[k], inn[i], inn[i], rim[k], inn[k], inn[i], inn[k], mid); } }
    for (const s of ["R", "L"]) {
      tube(D["arm" + s], y => pick(DEPTH.arm, y), y => (y < 194 ? [BI.chest, BI["ua" + s], sm((y - 146) / 46)] : y < 350 ? mixW("ua" + s, "fa" + s, y, JY.elbow, 22) : mixW("fa" + s, "ha" + s, y, JY.wrist, 10)), null, (y, cs, sn) => { const o = s === "R" ? cs : -cs, k = s === "R" ? 0 : 8, c = [
        [MUS.del, 0.010 * hill(y, 190, 40) * Math.max(0, 0.6 + 0.4 * o)], [MUS.bic, sn > 0 ? 0.012 * hill(y, 250, 44) * sn : 0], [MUS.tri, sn < 0 ? 0.010 * hill(y, 240, 50) * -sn : 0],
        [MUS.fore, 0.007 * hill(y, 328, 36) * (0.6 + 0.4 * Math.abs(cs))]].sort((p, q) => q[1] - p[1])[0]; return [c[0] + k, c[1], 0]; });
      v0 = D.hem + 10;                                                                     // the top of the shorts never shows the shirt's hem
      tube(D["leg" + s], y => pick(DEPTH.leg, y), y => (y < 660 ? mixW("th" + s, "sh" + s, y, JY.knee, 30) : [BI["sh" + s], BI["sh" + s], 0]), null, (y, cs, sn) => { const k = s === "R" ? 0 : 8, c = [
        [MUS.quad, sn > 0 ? 0.011 * hill(y, 505, 62) * (0.45 + 0.55 * at(cs, 0.45, 0.6)) : 0], [MUS.ham, sn < 0 ? 0.008 * hill(y, 500, 58) * -sn : 0],
        [MUS.calf, sn < 0 ? 0.012 * hill(y, 628, 46) * (0.4 + 0.6 * at(cs, 0.4, 0.6)) : 0]].sort((p, q) => q[1] - p[1])[0]; return [c[0] + k, c[1], y > 440 && y < 512 ? 0.9 * sm((y - 440) / 60) : 0]; });
      v0 = 3; shoe(s);
    }
    function shoe(s) {                                                                    // a real shoe: heel, waist, ball, toe; his own colours
      const A = rest["ankle" + s], up = rgb(D.col.shoe), so = rgb(D.col.sole === D.col.shoe ? shadeHex(D.col.shoe, -0.25) : D.col.sole), dk = up.map((v, i) => (i < 3 ? v * 0.78 : v));
      const S = [[-0.048, 0.016, 0.034], [-0.040, 0.023, 0.052], [-0.015, 0.025, 0.060], [0.020, 0.027, 0.054], [0.055, 0.031, 0.037], [0.085, 0.030, 0.028], [0.106, 0.022, 0.022], [0.114, 0.010, 0.016]];   // [forward, half width, height] in H
      let prev = null; const M = [[-1, 0, so], [-1.04, 0.012, so], [-1, 0.0125, up], [-0.86, 0.6, up], [-0.42, 1, dk], [0.42, 1, dk], [0.86, 0.6, up], [1, 0.0125, up], [1.04, 0.012, so], [1, 0, so]];
      const f0 = V(A.x, 0, 0); for (const [f, w, h] of S) { const ring = M.map(([sx, hh, c]) => put(V(f0.x + sx * w, f, hh <= 0.0125 ? hh : hh * h), 0, 0, [BI["ft" + s], BI["ft" + s], 0], [c[0], c[1], c[2], 1]));
        if (prev) for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length; idx.push(prev[i], prev[j], ring[i], ring[i], prev[j], ring[j]); } else for (let i = 1; i < ring.length - 1; i++) idx.push(ring[0], ring[i], ring[i + 1]);
        prev = ring; } for (let i = 1; i < prev.length - 1; i++) idx.push(prev[0], prev[i], prev[i + 1]);
    }
    // normals from the faces, joined where front and back meet
    const nr = new Float32Array(pos.length), P3 = i => V(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]), key = new Map();
    const weld = Array.from({ length: pos.length / 3 }, (_, i) => { const k = [0, 1, 2].map(c => Math.round(pos[3 * i + c] * 5000)).join() + bw[3 * i] + (col[4 * i + 3] ? "c" + i : ""); if (!key.has(k)) key.set(k, i); return key.get(k); });
    const acc = new Float32Array(pos.length), Cn = new Map();
    for (let t = 0; t < idx.length; t += 3) { const a = P3(idx[t]), n = cross(sub(P3(idx[t + 1]), a), sub(P3(idx[t + 2]), a)); Cn.set(t, n); }
    const mid = i => { const b = BN[bw[3 * i + 2] > 0.5 ? bw[3 * i + 1] : bw[3 * i]], s = b.slice(-1), p = P3(i); const L = b === "head" || b === "neck" || b === "belly" || b === "chest" || b === "pelvis" ? [rest.pelvis, V(0, 0, 1)] : b[0] === "t" ? [rest["hip" + s], rest["knee" + s]] : b[0] === "s" ? [rest["knee" + s], rest["ankle" + s]]
        : b[0] === "f" && b[1] === "t" ? [V(rest["ankle" + s].x, -0.04, 0.02), V(rest["ankle" + s].x, 0.1, 0.012)] : b[0] === "u" ? [rest["shoulder" + s], rest["elbow" + s]] : b[0] === "f" ? [rest["elbow" + s], rest["wrist" + s]] : [rest["wrist" + s], rest["tip" + s]];
      const d = sub(L[1], L[0]), t = clamp(dot(sub(p, L[0]), d) / dot(d, d), 0, 1); return sub(p, add(L[0], d, t)); };
    for (const [t, n0] of Cn) { const o = mid(idx[t]), n = dot(n0, o) < 0 ? V(-n0.x, -n0.y, -n0.z) : n0; for (let k = 0; k < 3; k++) { const w = weld[idx[t + k]] * 3; acc[w] += n.x; acc[w + 1] += n.y; acc[w + 2] += n.z; } }
    for (let i = 0; i < weld.length; i++) { const w = weld[i] * 3, l = Math.hypot(acc[w], acc[w + 1], acc[w + 2]) || 1; nr[3 * i] = acc[w] / l; nr[3 * i + 1] = acc[w + 1] / l; nr[3 * i + 2] = acc[w + 2] / l; }
    return { pos: new Float32Array(pos), nr, uv: new Float32Array(uv), bw: new Float32Array(bw), col: new Float32Array(col), mu: new Float32Array(mu), idx: new Uint16Array(idx), rest };
  }
  const MUS = { del: 0, bic: 1, tri: 2, fore: 3, quad: 4, ham: 5, calf: 6, glu: 7, pec: 16, lat: 18, trap: 20 }, NM = 22, lerpN = (a, c, t) => a + (c - a) * t;   // arms, legs, glutes: + 8 on his left; chest and back: + 1
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; };
  const shadeHex = (h, k) => "#" + rgb(h).slice(0, 3).map(v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (1 - v) * k, 0, 1) * 255).toString(16).padStart(2, "0")).join("");

  /* ---------- WebGL ---------- */
  let gl = null, cv = null, prog = null, loc = null, dead = false, CW = 0, CH = 0;
  const VS = `#version 300 es
  precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec3 w; layout(location=4) in vec4 c; layout(location=5) in vec3 m;
  uniform mat4 B[17]; uniform float A[22]; uniform vec3 W; uniform vec4 C0, C1, C2; out vec3 vn; out vec2 vt; out vec4 vc; out vec3 vw;
  void main(){ mat4 M = B[int(w.x)] * (1.0 - w.z) + B[int(w.y)] * w.z; vec3 q = (M * vec4(p + n * m.y * A[int(m.x)], 1.0)).xyz + W * m.z; q.z = max(q.z, C2.w); vn = mat3(M) * n; vt = t; vc = c; vw = q;
    float d = q.y + C0.y; float sx = C0.w * 0.5 * d + (q.x - C0.x) * C1.x, sy = C1.y * d + (C0.z - q.z) * C1.x;            // proj() in index.html, times d
    gl_Position = vec4((sx - C1.z * d) * 2.0 / C2.x - d, -((sy - C1.w * d) * 2.0 / C2.y - d), clamp((d - C2.z) / 1.6, -1.0, 1.0) * d, d); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vn; in vec2 vt; in vec4 vc; in vec3 vw; uniform sampler2D S; uniform vec4 L; uniform vec3 E; uniform vec4 G; out vec4 o;
  void main(){ vec3 n = normalize(vn), v = normalize(E - vw); if (vc.a > 0.5 && dot(n, v) < 0.0) n = -n; vec3 k = vc.a > 0.5 ? vc.rgb : texture(S, vt).rgb;
    float d = dot(n, normalize(L.xyz)) * 0.5 + 0.5; d = floor(d * 5.0 + 0.5) / 5.0;                                             // light in pixel-art steps
    k *= mix(G.x, G.y, d); if (dot(n, v) < 0.17) k *= 0.42; o = vec4(k, 1.0); }`;                                              // a dark rim, like the drawn figures
  function init() {
    if (gl || dead) return !!gl;
    try {
      cv = root.document.createElement("canvas"); gl = cv.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
      if (!gl) throw new Error("no WebGL2");
      cv.addEventListener("webglcontextlost", e => { e.preventDefault(); gl = null; dead = true; models.clear(); bags.clear(); sprites.clear(); });
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      loc = {}; for (const u of ["B", "C0", "C1", "C2", "S", "L", "E", "G", "A", "W"]) loc[u] = gl.getUniformLocation(prog, u);
      gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); size(512, 512);
    } catch (e) { dead = true; gl = null; console.warn("[body3d] 2D figures instead:", e.message); }
    return !!gl;
  }
  function size(w, h) { if (w <= CW && h <= CH) return; CW = Math.max(CW, Math.ceil(w / 256) * 256); CH = Math.max(CH, Math.ceil(h / 256) * 256); cv.width = CW; cv.height = CH; }
  function upload(mesh, image) {
    const va = gl.createVertexArray(); gl.bindVertexArray(va);
    [[mesh.pos, 3], [mesh.nr, 3], [mesh.uv, 2], [mesh.bw, 3], [mesh.col, 4], [mesh.mu || new Float32Array(mesh.pos.length), 3]].forEach(([a, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
    return { va, tex: texture(image), n: mesh.idx.length, rest: mesh.rest };
  }
  function texture(image) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }

  /* ---------- models: one per pro and outfit, one per costume ---------- */
  const models = new Map(), images = new Map();
  const BRIM = { sinner: 1, nakashima: 1 };                                                   // caps worn peak-forward in the figures
  const img = src => new Promise((ok, no) => { const i = new root.Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
  const keyOf = P => P.id + "|" + (P.outfit3d || "");
  function ready(P) {
    const D = root.BODY3D_DATA && root.BODY3D_DATA.pros[P.id]; if (!D || dead || P.extra) return false;
    const k = keyOf(P), m = models.get(k); if (m) return !!m.va; if (!init()) return false;
    models.set(k, {});
    let im = images.get(P.id); if (!im) images.set(P.id, im = Promise.all(["front", "back"].map(v => img("assets/sprites/" + P.id + "/gallery-" + v + ".png"))));
    const fit = { ...P };
    im.then(([f, b]) => { const M = { ...D, brim: BRIM[P.id], face: FACES[P.id], col: { ...D.col } }, tex = skin(M, f, b, fit); models.set(k, upload(build(M2(M, fit)), tex)); })
      .catch(e => { console.warn("[body3d] " + P.id + ": 2D figure instead:", e.message); });
    return false;
  }
  const M2 = (D, P) => { if (P.outfit3d && P.shoes) { D.col.shoe = P.shoes; D.col.sole = shadeHex(P.shoes, -0.3); } return D; };
  /* His figure, front and back side by side. On a court where he wears another outfit (P.outfit3d), shirt, shorts and cap are re-coloured:
     each pixel keeps how much lighter or darker it was than the cloth, so the folds stay. */
  function skin(D, f, b, P) {
    const c = root.document.createElement("canvas"); c.width = texW(D); c.height = 800; const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(f, 0, 0); g.drawImage(b, D.f[0] + 4, 0);
    const I = g.getImageData(0, 0, c.width, 800), a = I.data, zone = [];
    const rule = (from, to, y0, y1) => { if (to && P.outfit3d) zone.push({ s: rgb(from).map(v => v * 255), t: rgb(to).map(v => v * 255), y0, y1 }); };
    rule(D.col.shirt, P.shirt, 118, D.hem + 4); rule(D.col.shorts, P.shorts, D.hem - 12, 540); if (P.cap) rule(D.col.cap, P.cap, 0, 60); rule(D.col.shoe, P.shoes, 728, 800);
    const sk = rgb(D.col.skin).map(v => v * 255), ch = (r, g2, b2) => { const s = r + g2 + b2 + 30; return [r / s, g2 / s, b2 / s]; }, skc = ch(...sk);
    /* the drawn black outline would smear along his sides: the last pixels of every stretch of body take the colour just inside them */
    const E = 7; for (let y = 0; y < 800; y++) for (let x = 0; x < c.width;) { const at = v => 4 * (y * c.width + v); if (a[at(x) + 3] < 128) { x++; continue; } let e = x; while (e < c.width && a[at(e) + 3] >= 128) e++;
      const n = Math.min(E, (e - x) >> 2); for (let k = 0; k < n; k++) for (const [d, s] of [[x + k, x + n], [e - 1 - k, e - 1 - n]]) { const D1 = at(d), S1 = at(s); a[D1] = a[S1]; a[D1 + 1] = a[S1 + 1]; a[D1 + 2] = a[S1 + 2]; } x = e; }
    /* shaded folds and the armpit's outline on the upper arms: from the side they would read as black patches, so they take that arm's own colour */
    [[D.f[1], 1], [D.f[0] + 4 + D.b[1], 3]].forEach(([cx, v]) => { for (const A of [D.armR, D.armL]) for (let y = 152; y < 300; y++) { const r = pick(A, y), x0 = Math.round(cx + r[v]), x1 = Math.round(cx + r[v + 1]), m = [0, 0, 0]; let n = 0, mx = 0;
      for (let x = x0; x < x1; x++) { const i = 4 * (y * c.width + x); mx = Math.max(mx, a[i] + a[i + 1] + a[i + 2]); } for (let x = x0; x < x1; x++) { const i = 4 * (y * c.width + x), L = a[i] + a[i + 1] + a[i + 2]; if (a[i + 3] > 128 && L > mx * 0.5) { n++; for (let q = 0; q < 3; q++) m[q] += a[i + q]; } }
      if (n) for (let x = x0 - 1; x <= x1; x++) { const i = 4 * (y * c.width + x), L = a[i] + a[i + 1] + a[i + 2]; if (a[i + 3] < 128 || L < mx * 0.5) { for (let q = 0; q < 3; q++) a[i + q] = m[q] / n * 0.94; a[i + 3] = 255; } } } });
    /* beside the hips the drawing has his hand and its outline: on the shirt and the shorts, carry the cloth colour outward over them */
    const cs = [rgb(D.col.shirt).map(v => v * 255), rgb(D.col.shorts).map(v => v * 255)];
    const widest = (rings, y) => { let k = 0; while (k < rings.length - 2 && rings[k + 1][0] < y) k++; const A0 = rings[k], B0 = rings[k + 1] || A0; return [1, 3].map(q => Math.max(Math.abs(A0[q]), Math.abs(A0[q + 1]), Math.abs(B0[q]), Math.abs(B0[q + 1]))); };
    [[D.f[1], 0], [D.f[0] + 4 + D.b[1], 1]].forEach(([cx, v]) => { cx = Math.round(cx);
      for (let y = 196; y < 505; y++) { const C0 = cs[y < D.hem ? 0 : 1], cc = ch(...C0), CL = C0[0] + C0[1] + C0[2], lim = y < D.hem ? widest(D.torso, y)[v] + 2 : 92;
        for (const sd of [-1, 1]) for (let k = 46; k < lim; k++) { const i = 4 * (y * c.width + cx + sd * k), q = i - 4 * sd, gap = a[i + 3] < 128; if (gap && y >= D.hem) break; const L = a[i] + a[i + 1] + a[i + 2], p = ch(a[i], a[i + 1], a[i + 2]);
          const dS = Math.hypot(p[0] - cc[0], p[1] - cc[1], p[2] - cc[2]), dK = Math.hypot(p[0] - skc[0], p[1] - skc[1], p[2] - skc[2]); if (gap || (dK < dS && dS > 0.05) || (CL > 330 && L < CL * 0.45)) { for (let n = 0; n < 4; n++) a[i + n] = a[q + n]; } } }
      for (let y = D.hem + 14; y < 500; y++) for (let k = -34; k <= 34; k++) { const i = 4 * (y * c.width + cx + k), up = i - 4 * c.width, C0 = cs[1], cc = ch(...C0), CL = C0[0] + C0[1] + C0[2], p = ch(a[i], a[i + 1], a[i + 2]), L = a[i] + a[i + 1] + a[i + 2];   // the dark gap between the legs of the shorts
        if (a[i + 3] < 128 || (Math.hypot(p[0] - skc[0], p[1] - skc[1], p[2] - skc[2]) < Math.hypot(p[0] - cc[0], p[1] - cc[1], p[2] - cc[2]) && L > 150) || (CL > 330 && L < CL * 0.5)) for (let n = 0; n < 4; n++) a[i + n] = a[up + n]; }
      /* hair runs down to the ear: skin at the very side of the skull above it would show as stripes */
      for (let y = 26; y < 64; y++) { const w = widest(D.head, y)[v]; for (const sd of [-1, 1]) for (let k = Math.max(20, Math.round(w) - 15); k <= w + 2; k++) { const i = 4 * (y * c.width + cx + sd * k), up = i - 4 * c.width, p = ch(a[i], a[i + 1], a[i + 2]);
        if (a[up + 3] > 128 && (a[i + 3] < 128 || Math.hypot(p[0] - skc[0], p[1] - skc[1], p[2] - skc[2]) < 0.07 && a[i] + a[i + 1] + a[i + 2] > 240)) for (let n = 0; n < 4; n++) a[i + n] = a[up + n]; } } });
    if (P.outfit3d && P.shoes) { const T = rgb(P.shoes).map(v => v * 255);                                                  // a coloured shoe collar in the picture takes this court's shoe colour
      for (let y = 712; y < 800; y++) for (let x = 0; x < c.width; x++) { const i = 4 * (y * c.width + x), hi = Math.max(a[i], a[i + 1], a[i + 2]), p = ch(a[i], a[i + 1], a[i + 2]); if (a[i + 3] < 100 || hi - Math.min(a[i], a[i + 1], a[i + 2]) < 60 || Math.hypot(p[0] - skc[0], p[1] - skc[1], p[2] - skc[2]) < 0.09) continue;
        const r = Math.min(1.15, hi / 235); for (let n = 0; n < 3; n++) a[i + n] = clamp(T[n] * r, 0, 255); } }
    for (const Zn of zone) { const s0 = ch(...Zn.s), L0 = Zn.s[0] + Zn.s[1] + Zn.s[2];
      for (let y = Zn.y0; y < Zn.y1; y++) for (let x = 0; x < c.width; x++) { const i = 4 * (y * c.width + x); if (a[i + 3] < 100) continue;
        const L = a[i] + a[i + 1] + a[i + 2], q2 = ch(a[i], a[i + 1], a[i + 2]), dS = Math.hypot(q2[0] - s0[0], q2[1] - s0[1], q2[2] - s0[2]) + Math.abs(L - L0) / 1800, dK = Math.hypot(q2[0] - skc[0], q2[1] - skc[1], q2[2] - skc[2]) + (L < 150 ? 0.12 : 0);
        if (dS > dK) continue; const dl = (L - L0) / 3 * 0.75; for (let k = 0; k < 3; k++) a[i + k] = clamp(Zn.t[k] + dl, 0, 255); } }
    /* the black outline of the collar and the shoulders would be a smudge from the side: it takes the shirt's colour */
    { const C0 = cs[0], CL = C0[0] + C0[1] + C0[2]; [D.f[1], D.f[0] + 4 + D.b[1]].forEach(cx => { for (let y = 124; y < 176; y++) for (let k = 28; k < 96; k++) for (const sd of [-1, 1]) { const i = 4 * (y * c.width + Math.round(cx) + sd * k), L = a[i] + a[i + 1] + a[i + 2]; if (a[i + 3] < 128 || L < Math.min(CL * 0.42, 130)) { for (let q = 0; q < 3; q++) a[i + q] = C0[q] * 0.82; a[i + 3] = 255; } } }); }
    unroll(D, a, c.width);
    { const m = [0, 0, 0]; let n = 0; const y0 = Math.round((D.face[1] * 2 + D.face[2]) / 3), y1 = D.face[2]; for (let y = y0; y <= y1; y++) for (const k of [-30, -27, -24, 24, 27, 30]) { const i = 4 * (y * c.width + Math.round(D.f[1]) + k); for (let q = 0; q < 3; q++) m[q] += a[i + q]; n++; }
      D.col.face = "#" + m.map(v => Math.round(v / n).toString(16).padStart(2, "0")).join(""); }                                // his cheek: the ears take it
    g.putImageData(I, 0, 0); return c;
  }
  /* COSTUME: the same mesh (one pro's outline) with a painted skin: shirt, shorts or trousers, cap or hair, a plain face. */
  const BASE = "paul";
  function costume(k) {                                                                     // k = { shirt, legs, skin, hair, hat, bare, shoe, id? }
    const id = k.id && root.BODY3D_DATA.pros[k.id] ? k.id : BASE, key = "@" + id + [k.shirt, k.legs, k.skin, k.hair, k.hat, k.bare ? 1 : 0, k.shoe].join(); let m = models.get(key); if (m) return m; if (!init()) return null;
    const D0 = root.BODY3D_DATA.pros[id], D = { ...D0, brim: !!k.hat, face: [56, 65, 83, 96, 118], col: { ...D0.col, skin: k.skin, face: k.skin, shoe: k.shoe || "#e9e9e6", sole: "#f7f7f4" } }, c = root.document.createElement("canvas"), W = texW(D); c.width = W; c.height = 800; const g = c.getContext("2d", { willReadFrequently: true });
    const R = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); };
    for (const v of [0, 1]) { const x0 = v ? D.f[0] + 4 : 0, w = v ? D.b[0] : D.f[0], cx = x0 + (v ? D.b[1] : D.f[1]);
      R(x0, 0, w, 800, k.skin); R(x0, 134, w, 112, k.shirt); R(cx - 82, 240, 164, D.hem - 240, k.shirt); R(cx - 100, D.hem, 200, (k.bare ? 520 : 760) - D.hem, k.legs); if (!k.bare) R(x0, 246, 0, 0, k.shirt);
      R(x0, 238, w, 8, shadeHex(k.shirt, -0.2)); R(cx - 100, D.hem - 4, 200, 8, shadeHex(k.legs, -0.25)); if (k.bare) R(x0, 700, w, 60, "#f1f1ee");
      R(cx - 60, 0, 120, v ? 100 : 40, k.hat || k.hair); if (k.hat && v) R(cx - 60, 52, 120, 48, k.hair); R(cx - 60, 36, 14, 40, k.hair); R(cx + 46, 36, 14, 40, k.hair);
      if (!v) { R(cx - 20, 134, 40, 16, k.skin); for (const s of [-1, 1]) { R(cx + s * 19 - 8, 54, 16, 4, shadeHex(k.hair, 0.05)); R(cx + s * 19 - 7, 62, 14, 7, "#f4f1ea"); R(cx + s * 19 - 3, 62, 6, 7, "#1b1b1f"); } R(cx - 4, 74, 8, 9, shadeHex(k.skin, -0.18)); R(cx - 11, 94, 22, 4, "#a4574a"); } }
    const I = g.getImageData(0, 0, W, 800); unroll(D, I.data, W); g.putImageData(I, 0, 0); m = upload(build(D), c); models.set(key, m); return m;
  }

  /* ---------- posing: rest bone -> world bone ---------- */
  const mats = new Float32Array(17 * 16);
  /* rotation that takes direction a to b by the shortest way, applied to v */
  function swing(a, b, v) { const c = dot(a, b), k = cross(a, b); if (c < -0.9995) return V(-v.x, -v.y, -v.z); const kv = cross(k, v), kk = dot(k, v) / (1 + c); return V(v.x * c + kv.x + k.x * kk, v.y * c + kv.y + k.y * kk, v.z * c + kv.z + k.z * kk); }
  function setM(n, o, r0, u0, f0, O, r1, u1, f1, sr, su, sf) {                                // rest frame (right, up, forward) at o -> world frame at O
    const i = BI[n] * 16, col = e => { const a = dot(e, r0) * sr, c = dot(e, u0) * su, d = dot(e, f0) * sf; return V(r1.x * a + u1.x * c + f1.x * d, r1.y * a + u1.y * c + f1.y * d, r1.z * a + u1.z * c + f1.z * d); };
    const a = col(X), c = col(Y), d = col(Z), t = V(O.x - a.x * o.x - c.x * o.y - d.x * o.z, O.y - a.y * o.x - c.y * o.y - d.y * o.z, O.z - a.z * o.x - c.z * o.y - d.z * o.z);
    mats.set([a.x, a.y, a.z, 0, c.x, c.y, c.z, 0, d.x, d.y, d.z, 0, t.x, t.y, t.z, 1], i);
  }
  const frameOf = (right, up) => { const u = norm(up), r = norm(add(right, u, -dot(right, u)), X); return { r, u, f: cross(u, r) }; };
  function limb(n, a0, b0, A, B, F, ref, k, kl, hinge) {                                            // a limb bone hangs from its parent frame F; ref = its resting side (down for a leg, out for an arm)
    const d0 = norm(sub(b0, a0)), d1 = norm(sub(B, A), d0), L = v => V(F.r.x * v.x + F.f.x * v.y + F.u.x * v.z, F.r.y * v.x + F.f.y * v.y + F.u.y * v.z, F.r.z * v.x + F.f.z * v.y + F.u.z * v.z);
    const f0 = norm(swing(ref, d0, Y)), f2 = norm(swing(norm(L(ref)), d1, F.f), F.f), r0 = cross(d0, f0), hp = hinge && add(hinge, d1, -dot(hinge, d1)), hl = hp ? len(hp) : 0,
      f1 = hl > 0.05 ? norm(add(f2, sub(norm(hp), f2), sm((hl - 0.05) / 0.3) * (dot(norm(hp), f2) > -0.6 ? 1 : 0.999)), f2) : f2, r1 = cross(d1, f1), s = kl || len(sub(B, A)) / len(sub(b0, a0));
    setM(n, a0, r0, d0, f0, A, r1, d1, f1, k, s, k); return { r: r1, d: d1, f: f1 };
  }
  /* MOMENTUM: what each body remembers between frames (his own clock, opt.t). Springs and muscle rates: GAME-DESIGN, set against Sinner's
     slow motion (datasets/players/sinner/style.json): the head settles in ~0.25 s, a muscle fires in ~0.05 s and lets go in ~0.16 s. */
  const live = new Map(), act = new Float32Array(NM), want = new Float32Array(NM), sway = V(0, 0, 0), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const HEAD = { w: 15, yaw: 1.22, up: 0.95, down: -0.85, max: 11 };                                                            // spring (1/s); how far the neck turns from the chest (70°), up 54°, down 49°; never faster than 630°/s
  function memory(key, t) {
    if (key == null || t == null) return { dt: 0, fresh: true }; let m = live.get(key); if (!m) live.set(key, m = { A: new Float32Array(NM), t: -9 });
    m.dt = t - m.t; m.fresh = m.dt < 0 || m.dt > 0.25; m.t = t; return m;
  }
  function pose(R, J, H, look, M, calm) {
    const P = frameOf(sub(J.hipR, J.hipL), sub(J.chest, J.pelvis)), C = frameOf(sub(J.shoulderR, J.shoulderL), sub(J.chest, J.pelvis)), tr = len(sub(J.chest, J.pelvis)) / (R.chest.z - R.pelvis.z), dt = M.dt;
    setM("pelvis", R.pelvis, X, Z, Y, J.pelvis, P.r, P.u, P.f, H, tr, H);
    const breath = M.t != null && !M.fresh ? Math.sin(M.t * 1.9) : 0, cw = clamp(len(sub(J.shoulderR, J.shoulderL)) / Math.abs(R.shoulderR.x - R.shoulderL.x) / H, 0.88, 1.06) * H; setM("chest", R.chest, X, Z, Y, J.chest, C.r, C.u, C.f, cw, tr, H * (1 + 0.02 * breath));
    const bt = (R.belly.z - R.pelvis.z) / (R.chest.z - R.pelvis.z), B = frameOf(add(P.r, C.r), C.u); setM("belly", R.belly, X, Z, Y, lerp(J.pelvis, J.chest, bt), B.r, B.u, B.f, (H + cw) / 2, tr, H);   // the waist takes half the twist
    /* HEAD: the eyes choose a direction, the neck follows on a spring, the skull stays level while the trunk leans (a player keeps his eyes still) */
    const l0 = look && len(look) > 1e-6 ? norm(look) : C.f, cy = Math.atan2(C.f.y, C.f.x), off = l => wrap(Math.atan2(l.y, l.x) - cy); let o = off(l0); if (Math.abs(o) > 2.6) o = 0;
    const ty = cy + clamp(o, -HEAD.yaw, HEAD.yaw), tp = clamp(Math.asin(clamp(l0.z, -1, 1)), HEAD.down, HEAD.up);
    if (M.fresh) { M.yaw = ty; M.pit = tp; M.vy = M.vp = 0; } else if (dt > 0) for (let n = Math.ceil(dt / 0.012), h = dt / n; n > 0; n--) {
      M.vy += (HEAD.w * HEAD.w * wrap(ty - M.yaw) - 1.8 * HEAD.w * M.vy) * h; M.vy = clamp(M.vy, -HEAD.max, HEAD.max); M.yaw += M.vy * h; M.vp += (HEAD.w * HEAD.w * (tp - M.pit) - 1.8 * HEAD.w * M.vp) * h; M.pit += M.vp * h; }
    { const g = wrap(cy + clamp(wrap(M.yaw - cy), -HEAD.yaw - 0.22, HEAD.yaw + 0.22) - M.yaw), lim = M.fresh ? 9 : 13 * dt; M.yaw += clamp(g, -lim, lim); } const cp = Math.cos(M.pit), hf = V(Math.cos(M.yaw) * cp, Math.sin(M.yaw) * cp, Math.sin(M.pit));
    const roll = norm(add(Z, C.u, 0.45)), hu = norm(add(roll, hf, -dot(roll, hf)), C.u), hr = cross(hf, hu);
    const nd = norm(add(add(add(V(0, 0, 0.55), C.u, 0.45), norm(sub(J.headTop, J.chest)), 0.45), V(hf.x, hf.y, 0), 0.10 - 0.22 * Math.sin(M.pit))), nk = add(J.chest, C.u, (R.neck.z - R.chest.z) * H), ho = add(nk, nd, (R.head.z - R.neck.z) * H), nf = norm(add(C.f, hf));
    { const r = norm(add(add(C.r, hr), nd, -dot(add(C.r, hr), nd)), C.r); setM("neck", R.neck, X, Z, Y, nk, r, nd, cross(nd, r), H, H, H); }
    setM("head", R.head, X, Z, Y, ho, hr, hu, hf, H, H, H);
    for (const s of ["R", "L"]) { const out = V(s === "R" ? 1 : -1, 0, 0), sh0 = J["shoulder" + s], el0 = J["elbow" + s], wr0 = J["wrist" + s], hd = J["hand" + s], g = J["grip" + s];
      /* his shoulder is where his own outline has it (the 2D rig's shoulders are as wide as its thick sprite); the hand stays exactly where the game
         put it, the elbow keeps the side the game bent it to, the bones keep the game's lengths */
      const q = sub(R["shoulder" + s], R.chest), rise = clamp((dot(sub(el0, sh0), C.u) / (len(sub(el0, sh0)) || 1) + 0.2) * 0.05, 0, 0.045), sh = add(add(add(J.chest, C.r, q.x * cw), C.f, q.y * H), C.u, (q.z + rise) * H);   // the collarbone lifts with a raised arm
      const l1 = len(sub(el0, sh0)), l2 = len(sub(wr0, el0)) + len(sub(hd, wr0)), hang = !g && hd.z < J.pelvis.z + 0.02 * H, K = ik(sh, hd, l1, l2, hang ? add(V(-C.f.x, -C.f.y, -C.f.z), C.r, out.x * 0.35) : calm ? add(V((el0.x - (sh0.x + hd.x) / 2) * (1 - calm), (el0.y - (sh0.y + hd.y) / 2) * (1 - calm), (el0.z - (sh0.z + hd.z) / 2) * (1 - calm)), add(V(-C.f.x - C.u.x * 0.8, -C.f.y - C.u.y * 0.8, -C.f.z - C.u.z * 0.8), C.r, out.x * 0.3), 0.15 * H * calm) : sub(el0, lerp(sh0, hd, 0.5))), el = K.mid, wr = lerp(el, K.end, len(sub(wr0, el0)) / l2);
      /* the elbow is a hinge: the biceps looks where the forearm folds to, and the forearm and hand follow that frame */
      const up = norm(sub(el, sh)), fo = norm(sub(wr, el)), T0 = limb("ua" + s, R["shoulder" + s], R["elbow" + s], sh, el, C, out, H, 0, fo), dn = V(0, 0, -1), Af = { f: T0.f, u: V(-T0.d.x, -T0.d.y, -T0.d.z) }; Af.r = cross(Af.f, Af.u);
      const T1 = limb("fa" + s, R["elbow" + s], R["wrist" + s], el, wr, Af, dn, H), Ah = { f: T1.f, u: V(-T1.d.x, -T1.d.y, -T1.d.z) }; Ah.r = cross(Ah.f, Ah.u);
      limb("ha" + s, R["wrist" + s], R["tip" + s], wr, add(wr, norm(g ? fo : add(add(fo, T1.f, 0.16), Z, -0.22))), Ah, dn, H * (g ? 1.12 : 1), H * (g ? 0.62 : 0.94));   // round a handle the hand is a fist
      const hp = J["hip" + s], kn = J["knee" + s], an = J["ankle" + s], down = V(0, 0, -1), T = limb("th" + s, R["hip" + s], R["knee" + s], hp, kn, P, down, H, 0, norm(sub(kn, an)));
      const Kf = { r: T.r.x * P.r.x + T.r.y * P.r.y + T.r.z * P.r.z < 0 ? V(-T.r.x, -T.r.y, -T.r.z) : T.r, u: V(-T.d.x, -T.d.y, -T.d.z), f: T.f }; limb("sh" + s, R["knee" + s], R["ankle" + s], kn, an, Kf, down, H);
      /* MUSCLES at work this frame: how far each joint is folded, and how fast it opens */
      const k = s === "R" ? 0 : 8, td0 = norm(sub(kn, hp)), sd0 = norm(sub(an, kn)), eF = (1 - dot(up, fo)) / 2, kF = (1 - dot(td0, sd0)) / 2, rate = (n, v) => { const r = M.fresh || !(dt > 0) ? M[n + "r"] || 0 : (v - M[n]) / dt; M[n] = v; return M.fresh ? 0 : (M[n + "r"] = r); };
      const eR = rate("e" + s, eF), kR = rate("k" + s, kF), raise = (1 + dot(up, C.u)) / 2, load = an.z < 0.12 * H ? 1 : 0.35, heel = clamp((an.z - (J["toe" + s].z || 0)) / (0.06 * H), 0, 1);
      want[MUS.del + k] = raise * 1.3 + (g ? 0.1 : 0); want[MUS.bic + k] = eF * 1.5; want[MUS.tri + k] = clamp(-eR * 0.35, 0, 1) + (1 - eF) * 0.15; want[MUS.fore + k] = g ? 0.75 : 0.15;
      want[MUS.quad + k] = load * (kF * 3 + clamp(-kR * 0.5, 0, 0.7)); want[MUS.ham + k] = kF * 1.6 * (1.2 - load); want[MUS.calf + k] = heel * 0.9 + load * clamp(-kR * 0.5, 0, 0.6); want[MUS.glu + k] = load * clamp(1 + dot(td0, P.u), 0, 1) * 1.6;
      want[MUS.pec + k / 8] = clamp(dot(up, C.f) * 1.1, 0, 1); want[MUS.lat + k / 8] = clamp(-dot(up, C.f), 0, 1) * 0.8 + raise * 0.5; want[MUS.trap + k / 8] = raise;
      const td = norm(sub(J["toe" + s], J["heel" + s] || an), P.f), sd = norm(sub(kn, an)), fr = norm(cross(td, Math.abs(dot(td, sd)) > 0.93 ? Z : lerp(sd, Z, 0.5)), P.r), fu = cross(fr, td), az = J.ankleZ || 0.045 * H;
      setM("ft" + s, V(R["ankle" + s].x, 0, 0), X, Z, Y, add(an, fu, -az), fr, fu, td, H, H, H); }
    for (let i = 0; i < NM; i++) { const w = clamp(want[i], 0, 1); if (M.A) { M.A[i] = M.fresh ? w : M.A[i] + (w - M.A[i]) * (1 - Math.exp(-dt / (w > M.A[i] ? 0.05 : 0.16))); act[i] = M.A[i]; } else act[i] = w; }
    /* CLOTH AND HAIR: one soft spring that trails the trunk when he speeds up, stops or turns, and flutters a little with the air */
    if (M.fresh || !(dt > 0)) { if (M.fresh) { M.q = J.chest; M.x = J.chest; M.qv = V(0, 0, 0); } }
    else { const v = sub(J.chest, M.x), n = Math.ceil(dt / 0.008), h = dt / n, vel = V(v.x / dt, v.y / dt, v.z / dt); for (let i = 1; i <= n; i++) { const x = lerp(M.x, J.chest, i / n); M.qv = add(M.qv, add(V((x.x - M.q.x) * 420, (x.y - M.q.y) * 420, (x.z - M.q.z) * 420), sub(vel, M.qv), 15), h); M.q = add(M.q, M.qv, h); }
      M.x = J.chest; const d = add(sub(M.q, J.chest), vel, -0.0016), l = len(d), c = Math.min(l, 0.02 * H) / (l || 1); sway.x = d.x * c; sway.y = d.y * c; sway.z = d.z * c * 0.6; }
    if (M.fresh) sway.x = sway.y = sway.z = 0;
  }

  /* THE RACKET BAG: a long padded bag across the back from the bag shoulder to the other hip, with its strap over the chest. Rides on the chest bone. */
  function bagMesh(side, frame, trim) {
    const pos = [], col = [], idx = [], fr = rgb(frame), tr = rgb(trim), M = 10, s = side === "R" ? 1 : -1, cz = 0.8175;
    const tubeP = (pts, rad, cols) => { let prev = -1; pts.forEach((p, k) => { const d = norm(sub(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)])), a = norm(cross(d, Y), X), c = cross(d, a), b0 = pos.length / 3, [ra, rb] = rad(k);
        for (let i = 0; i < M; i++) { const t = i / M * Math.PI * 2, v = add(add(p, a, Math.cos(t) * ra), c, Math.sin(t) * rb); pos.push(v.x, v.y, v.z); col.push(...cols(k, i)); }
        if (prev >= 0) for (let i = 0; i < M; i++) { const j = (i + 1) % M; idx.push(prev + i, prev + j, b0 + i, b0 + i, prev + j, b0 + j); } else for (let i = 1; i < M - 1; i++) idx.push(b0, b0 + i, b0 + i + 1);
        prev = b0; }); for (let i = 1; i < M - 1; i++) idx.push(prev, prev + i, prev + i + 1); };
    const a = V(s * 0.17, -0.135, cz + 0.035), b = V(-s * 0.15, -0.15, cz - 0.36), R0 = [0.3, 0.75, 0.95, 1, 1, 1, 0.95, 0.75, 0.3];
    tubeP(R0.map((_, k) => lerp(a, b, k / 8)), k => [0.056 * R0[k], 0.04 * R0[k]], (k, i) => (k === 2 || k === 6 ? tr : fr));
    tubeP([[0.10, -0.10, 0.0], [0.098, -0.05, 0.028], [0.092, 0.015, 0.018], [0.075, 0.062, -0.04], [0.03, 0.084, -0.12], [-0.03, 0.082, -0.2], [-0.085, 0.05, -0.27], [-0.115, -0.02, -0.31], [-0.11, -0.1, -0.33]].map(p => V(s * p[0], p[1], cz + p[2])), () => [0.006, 0.013], () => rgb(shadeHex(frame, 0.18)));
    const n = pos.length / 3, nr = new Float32Array(pos.length); for (let t = 0; t < idx.length; t += 3) { const P = i => V(pos[3 * idx[t + i]], pos[3 * idx[t + i] + 1], pos[3 * idx[t + i] + 2]), N = cross(sub(P(1), P(0)), sub(P(2), P(0))); for (let k = 0; k < 3; k++) { nr[3 * idx[t + k]] += N.x; nr[3 * idx[t + k] + 1] += N.y; nr[3 * idx[t + k] + 2] += N.z; } }
    const bw = new Float32Array(n * 3).map((_, i) => (i % 3 === 2 ? 0 : BI.chest)), blank = root.document.createElement("canvas"); blank.width = blank.height = 1;
    return upload({ pos: new Float32Array(pos), nr, uv: new Float32Array(n * 2), bw, col: new Float32Array(col), idx: new Uint16Array(idx), rest: null }, blank);
  }
  const bags = new Map();
  function bagOf(side, frame, trim) { const k = side + frame + trim; let m = bags.get(k); if (!m) bags.set(k, m = bagMesh(side, frame, trim)); return m; }

  /* ---------- draw ---------- */
  function render(m, J, cam, H, opt) {
    pose(m.rest, J, H, opt.look, memory(opt.key, opt.t), opt.calm || 0);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const pr = p => { const d = Math.max(0.4, p.y + cam.back), s = cam.F / d, x = cam.BW / 2 + (p.x - cam.x) * s, y = cam.HZ + (cam.h - p.z) * s, r = 0.1 * H * s; x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (const n in J) if (J[n] && J[n].x != null) pr(J[n]);
    const A = cam.AS; x0 = Math.floor(Math.max(x0, -2) * A) / A; y0 = Math.floor(Math.max(y0, -2) * A) / A; x1 = Math.min(x1, cam.BW + 2); y1 = Math.min(y1, cam.BH + 2);
    const w = Math.ceil((x1 - x0) * A), h = Math.ceil((y1 - y0) * A); if (!(w > 1 && h > 1) || J.pelvis.y + cam.back < 0.5) return null;
    size(w, h); gl.viewport(0, CH - h, w, h); gl.scissor(0, CH - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(loc.B, false, mats); gl.uniform1fv(loc.A, act); gl.uniform3f(loc.W, sway.x, sway.y, sway.z); gl.uniform4f(loc.C0, cam.x, cam.back, cam.h, cam.BW); gl.uniform4f(loc.C1, cam.F, cam.HZ, x0, y0); gl.uniform4f(loc.C2, w / A, h / A, J.pelvis.y + cam.back, opt.floor == null ? 0 : opt.floor);
    const L = opt.light || { x: -0.6, lo: 0.68, hi: 1.14 }; gl.uniform4f(loc.L, L.x, -0.45, 0.8, 0); gl.uniform3f(loc.E, cam.x, -cam.back, cam.h); gl.uniform4f(loc.G, L.lo, L.hi, 0, 0);
    gl.bindVertexArray(m.va); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    for (const g of opt.bags || []) { const B = bagOf(g.side, g.frame, g.trim); gl.bindVertexArray(B.va); gl.bindTexture(gl.TEXTURE_2D, B.tex); gl.drawElements(gl.TRIANGLES, B.n, gl.UNSIGNED_SHORT, 0); }
    return { x: x0, y: y0, w, h };
  }
  function draw(ctx, cam, P, J, opt) {
    const m = P.costume ? costume(P.costume) : models.get(keyOf(P)); if (!m || !m.va) return false;
    const r = render(m, J, cam, opt.H, opt); if (r) ctx.drawImage(cv, 0, 0, r.w, r.h, r.x, r.y, r.w / cam.AS, r.h / cam.AS); return true;
  }

  /* ---------- officials and ball kids: simple poses on the same skeleton ---------- */
  const ik = (a, t, l1, l2, pole) => { let d = sub(t, a), L = clamp(len(d), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998); const u = norm(d), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), p = norm(add(pole, u, -dot(pole, u)), X); return { mid: add(add(a, u, l1 * c), p, l1 * Math.sqrt(1 - c * c)), end: add(a, u, L) }; };
  /* o: { H, dir (heading, radians, 0 = toward +y), sit, lift, kneel 0..1, pick 0..1 (bent down to the ball), run (stride phase, rad), gait 0..1, arm: -1 | 1 (screen side straight out), safe, back, hold } */
  function joints(x, y, o) {
    const H = o.H, ca = Math.cos(o.dir), sa = Math.sin(o.dir), z0 = o.lift || 0, W = (r, f, z) => V(x + (r * ca - f * sa) * H, y + (-r * -sa + f * ca) * H, z0 + z * H), J = { ankleZ: 0.045 * H };
    const g = o.run != null ? (o.gait == null ? 1 : o.gait) : 0, ph = o.run || 0, kn = o.kneel || 0, pk = o.pick || 0, sit = o.sit ? 1 : 0, idle = Math.sin((o.t || 0) * 1.7 + x) * 0.003;
    const pz = sit ? 0.06 : 0.534 - 0.249 * kn - 0.2 * pk - 0.02 * g + 0.022 * g * Math.abs(Math.sin(ph)) + idle * 0.4, lean = 0.02 + 0.13 * g + 0.62 * pk + 0.05 * kn, yaw = 0.16 * g * Math.sin(ph);
    const pel = W(0, 0, pz), top = (r, f) => { const l = 0.29; return W(r, f + Math.sin(lean) * l, pz + Math.cos(lean) * l); }; J.pelvis = pel; J.chest = top(0, 0); J.headTop = W(0, Math.sin(lean * 0.8) * 0.29 + Math.sin(lean * 0.6) * 0.18, pz + Math.cos(lean * 0.8) * 0.29 + Math.cos(lean * 0.6) * 0.18);
    [["R", 1], ["L", -1]].forEach(([s, sd]) => {
      const p = ph + (sd > 0 ? 0 : Math.PI), sw = Math.sin(p) * g, up = Math.max(0, Math.cos(p)) * g, hip = J["hip" + s] = W(sd * 0.052, -sd * yaw * 0.05, pz), fwd = W(0, 1, 0), F = norm(sub(fwd, W(0, 0, 0)));
      let an; if (sit) an = W(sd * 0.06, 0.25, pz - 0.2); else { an = W(sd * 0.055, (0.23 * sw + 0.10 * pk * sd) - 0.06 * up, 0.045 + 0.17 * up * (0.55 - 0.45 * Math.sin(p))); if (kn > 0.01) an = lerp(an, sd > 0 ? W(0.06, 0.13, 0.045) : W(-0.05, -0.17, 0.05), kn); }
      const K = ik(hip, an, 0.2455 * H, 0.246 * H, add(F, W(0, 0, 0.0001), 0)); J["knee" + s] = K.mid; J["ankle" + s] = K.end; J["toe" + s] = add(K.end, norm(add(F, Z, kn && sd < 0 ? -1.4 * kn : -0.7 * g * Math.max(0, -Math.sin(p)))), 0.1 * H);
      const sh = J["shoulder" + s] = top(sd * 0.112, sd * yaw * 0.12 + (sd > 0 ? -1 : 1) * 0); let hd;
      if (o.armX && (Math.abs(ca) > 0.3 ? o.armX * Math.sign(ca) === sd : sd === 1)) hd = add(sh, V(o.armX, 0, 0.03), 0.35 * H);   // OUT: straight out toward that side of the court
       else if (o.safe) hd = W(sd * 0.05, 0.2, pz + 0.07 + idle);
      else if (o.back) hd = W(sd * 0.03, -0.1, pz + 0.02); else if (pk > 0) hd = lerp(W(sd * 0.13, 0.03, pz - 0.02), W(sd * 0.05, 0.3, 0.05), pk); else if (sit) hd = W(sd * 0.07, 0.17, pz + 0.07); else if (kn > 0.5) hd = sd > 0 ? W(0.07, 0.14, 0.31) : W(-0.06, 0.06, 0.28);
      else if (g > 0.05) hd = add(sh, sub(W(sd * 0.02, -0.17 * Math.sin(p) + 0.1, -0.17 + 0.07 * Math.abs(Math.sin(p))), W(0, 0, 0)), 1); else hd = W(sd * 0.145, 0.02, pz - 0.03 + idle);
      const E = ik(sh, hd, 0.172 * H, 0.185 * H, sub(W(sd * 0.35, -1, -0.3), W(0, 0, 0))); J["elbow" + s] = E.mid; J["wrist" + s] = lerp(E.mid, E.end, 0.82); J["hand" + s] = E.end; });
    return J;
  }
  const sprites = new Map(); let tick = 0;
  function person(ctx, cam, x, y, slot, o, kit, opt) {
    const m = costume(kit); if (!m || !m.va) return false; const q = v => Math.round(v * 60);
    /* people who stand still are drawn once and kept until the camera or their pose moves */
    const key = [cam.x, cam.back, cam.h, cam.F, cam.HZ, cam.BW].map(v => v.toFixed(3)).join() + [x, y, o.dir, o.kneel || 0, o.pick || 0, o.armX || 0, o.gait || 0, o.safe ? 1 : 0, o.back ? 1 : 0, opt.look ? Math.atan2(opt.look.x, opt.look.y) * 0.16 : 0, o.run != null ? o.run * 4 : -1].map(q).join(); let S = sprites.get(slot);
    if (!S || S.key !== key || S.m !== m) { const r = render(m, joints(x, y, o), cam, o.H, { ...opt, floor: o.lift ? -9 : 0 }); if (!S) { const c = root.document.createElement("canvas"); sprites.set(slot, S = { c, g: c.getContext("2d") }); } S.key = key; S.m = m; S.r = r;
      if (r) { if (S.c.width < r.w || S.c.height < r.h) { S.c.width = r.w + 8; S.c.height = r.h + 8; } else S.g.clearRect(0, 0, S.c.width, S.c.height); S.g.drawImage(cv, 0, 0, r.w, r.h, 0, 0, r.w, r.h); } }
    if (S.r) ctx.drawImage(S.c, 0, 0, S.r.w, S.r.h, S.r.x, S.r.y, S.r.w / cam.AS, S.r.h / cam.AS); return true;
  }
  const api = { ready, draw, person, joints, build, costume, get on() { return !dead && !!root.BODY3D_DATA && init(); }, models, live, shadeHex };
  root.Body3D = api; if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

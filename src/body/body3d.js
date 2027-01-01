/* BODY 3D (Ryan, Dec 18: "build a 3D model for each one of the players so that it's not like a 2D plain image shifting").
   Every pro is a jointed 3D mesh (19 bones, ~2,300 points) built from the outline of his own pixel figure, front and back
   (body3d-data.js, tools/body3d/bake.py), with that figure's pixels wrapped round it. The game's own joints (SpriteRig, the stroke
   chain, the captured serves, the walking gait) move the bones; nothing here invents a movement. Officials and ball kids are
   the same kind of mesh in a painted costume.
     Body3D.ready(P)                      can this player be drawn? (WebGL2 there, his figure loaded; starts loading it otherwise)
     Body3D.draw(ctx, cam, P, J, opt)     J = { pelvis, chest, headTop, hipR/L, kneeR/L, ankleR/L, toeR/L, shoulderR/L, elbowR/L, wristR/L, handR/L }
       hands: gripR/L = round a handle; curlR/L = 0 open .. 1 closed; palmR/L = { x, y, z, w } where the palm faces; opt.rk = { g, u, n, hand, at, hand2, at2, palm, pin } the racket held; pin = { hand, p, dn, pm }: thumb and forefinger of that hand meet at the point p (a string), its fingers along dn, its palm toward pm
       opt.racket = his RACKET_LOOK: draw() paints the racket opt.rk too, between the parts of the body that are behind it and the parts in front of it (over()). opt.under: painted just before the racket
     Body3D.fist(ctx, cam, ["R"])         one hand again, right after draw(), over a cloth drawn in front (the towel)
                                          in court metres, R/L = HIS right and left. cam = { BW, HZ, F, x, back, h, AS }. opt = { H, look, light, bag }
                                          opt.calm 0..1 = no stroke: elbows hang down by the ribs. opt.key + opt.t (seconds): whose body this is and the game clock. They give him his own momentum: the head
                                          turns on a damped spring and stays level while the trunk leans, each muscle swells and lets go at its own
                                          pace, shirt, shorts and hair trail behind a sudden move, the chest breathes. Without them he is drawn at rest.
     Body3D.bag(ctx, cam, slot, { side, frame, trim }, { o, l, u, strap }, H, light)   a racket bag alone, off its owner's back
     Body3D.person(ctx, cam, x, y, k, pose, kit)   an official or a ball kid (stand, sit, kneel, pick, run, signals)
   MEASURED: outlines and colours. GAME-DESIGN: depths (DEPTH), light steps, the dark rim. Without WebGL2 (or opened as a plain file)
   ready() stays false and the old 2D figure is drawn. */
(function (root) {
  "use strict";
  const SHUT = 6, GRIP = 0.62;      // steps from an open hand to a fist; the angle of the handle across the palm (rad, ESTIMATED: 35 degrees, a continental or eastern grip)
  const U = 1 / 800, BN = ["pelvis", "chest", "head", "uaR", "faR", "haR", "uaL", "faL", "haL", "thR", "shR", "ftR", "thL", "shL", "ftL", "neck", "belly", "fwR", "fwL", "bagR", "bagL"], BI = {};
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
  const HEADW = 320, picW = D => D.f[0] + D.b[0] + 4, texW = D => picW(D) * 2 + 8 + HEADW, armX = D => picW(D) + 8 + HEADW;                // the canvas: front, back, then the head unrolled (his right ear, face, left ear, back)
  /* The head is parts, not one tube: a face 33 px to each side (MEASURED on the pictures: 31 to 34 for everyone), the neck under a jaw line that climbs from
     the chin to the ear, hair or cap above the brow as wide as his outline, ears on the skull, and for long hair (HAIR: rows) a mane behind the ears. */
  const FW = 33, HAIR = { alcaraz: [60, 142], sinner: [54, 112] };
  const FACE = [[1, 0.014], [5, 0.027], [12, 0.041], [25, 0.053], [40, 0.058], [60, 0.056], [70, 0.050], [80, 0.049], [92, 0.049], [104, 0.048], [114, 0.049], [119, 0.046], [150, 0.044]],     // H in front of the ear line
    BACK = [[1, 0.014], [5, 0.028], [12, 0.043], [25, 0.056], [42, 0.063], [60, 0.062], [76, 0.055], [92, 0.044], [106, 0.037], [120, 0.035], [134, 0.037], [148, 0.044]];                       // and behind it
  function headRow(D) {
    const can = bend(D.face || CANON, CANON), raw = bend(CANON, D.face || CANON), n5 = [0, 1, 2, 3, 4, 5].map(i => pick(D.head, raw(101) + (raw(126) - raw(101)) * i / 5)), m5 = q => n5.reduce((v, r) => v + (r[q] + r[q + 1]) / 2, 0) / 6;
    const NW = clamp(Math.min(...n5.map(r => Math.min(r[2] - r[1], r[4] - r[3]))) / 2 - 1, 25, 29), cF = m5(1), cB = m5(3), out = (y, b) => { const r = pick(D.head, clamp(y, 1, 148)); return (r[b ? 4 : 2] - r[b ? 3 : 1]) / 2; };
    const under = (k, ph) => sm((k - (119 - 25 * sm((ph - 12) / 70)) + 3) / 9);                                                                                        // 0 on the face, 1 on the neck; ph = degrees from the nose
    const half = (y, ph) => { const k = can(y), top = Math.min(out(y, 0), out(y, 1)) - 1, fc = Math.min(top, FW * (1 - 0.08 * sm((k - 84) / 18))), w = top + (fc - top) * sm((k - 54) / 8); return w + (NW - w) * under(k, ph); };
    return { can, raw, half, out, under, cF, cB, NW };
  }
  /* UNROLL: the two flat pictures only know his front and his back; stretched round the side they smear into stripes. Here the face keeps the front picture up to
     50 degrees, and from there his own cheek runs on to the hairline, and his own hair (or cap, or band) from the back picture runs forward to it. */
  function unroll(D, a, w) {
    const { can, raw, half, out, cF, cB } = headRow(D), mane = HAIR[D.id], x0 = picW(D) + 4, E = 58, EB = 50, rad = Math.PI / 180, tri = (v, n) => { v = v % (2 * n); return v < n ? v : 2 * n - v; };
    const px = (back, sd, deg, y) => { y = clamp(y, 2, 150); const w0 = Math.max(0.5, back && mane && y > mane[0] && y < mane[1] ? out(y, 1) - 3.5 : Math.min(half(y, back ? 180 - deg : deg), out(y, back) - 3.5)), xr = (back ? cB : cF) + sd * Math.sin(deg * rad) * w0;
      return 4 * (Math.round(y) * w + Math.round(back ? D.f[0] + 4 + D.b[1] + xr : D.f[1] - xr)); };
    const shift = [1, -1].map(sd => { let best = 0, bs = 1e9; for (let q = -26; q <= 26; q++) { let e = 0, n = 0; for (let y = 12; y < 62; y++) for (const g of [40, 46]) { const A = px(0, sd, g, y), B = px(1, sd, g, y + q); if (a[A + 3] < 128 || a[B + 3] < 128) continue; for (let k = 0; k < 3; k++) e += Math.abs(a[A + k] - a[B + k]); n++; }
      e = e / (n || 1) + Math.abs(q) * 0.7; if (e < bs) { bs = e; best = q; } } return best; });                                   // where a band or cap edge sits higher in one picture than in the other
    const neck = [1, -1].map(sd => { const L = [], m = [0, 0, 0]; for (let k = 121; k <= 125; k++) for (let g = 8; g <= 36; g += 4) { const i = px(0, sd, g, raw(k)); if (a[i + 3] > 128) L.push(i); } if (!L.length) return null;
      L.sort((p, q) => a[p] + a[p + 1] + a[p + 2] - a[q] - a[q + 1] - a[q + 2]); const S = L.slice(L.length >> 1); S.forEach(i => { for (let q = 0; q < 3; q++) m[q] += a[i + q] / S.length; }); return m; });
    for (let y = 151; y >= 0; y--) { const k = can(y), rag = 1.1 * Math.sin(y * 2.1) + 1.6 * Math.sin(y * 0.55),
        line0 = (k < 54 ? 58 : k < 70 ? 58 + (k - 54) * 0.9 : k < 86 ? 72.4 + (k - 70) * 0.4 : k < 91 ? 79 + (k - 86) * 6 : k < 124 ? 109 : 92) + (k > 46 && k < 92 ? rag : 0), fade = 1 - sm((k - 58) / 14), cheek = [1, -1].map(sd => {      // the cheek past 50 degrees is one calm colour, his own (dark where he has a beard), not a copy of the curls beside his face
          const L = [], m = [0, 0, 0]; for (let q = -2; q <= 2; q++) for (let g = 20; g <= 38; g += 2) { const i = px(0, sd, g, y + q); if (a[i + 3] > 128) L.push(i); } const lum = i => a[i] + a[i + 1] + a[i + 2];
          if (!L.length) return null; L.sort((p, q) => lum(p) - lum(q)); const n = Math.ceil(L.length / 2), at0 = L.length >> 2; for (let i = at0; i < at0 + n; i++) for (let q = 0; q < 3; q++) m[q] += a[L[Math.min(i, L.length - 1)] + q] / n; return m; }), cap = D.brim && y > 26 && y < 52;   // temple, sideburn, then behind the ear
      for (let i = 0; i < HEADW; i++) { let line = line0; const al = (i + 0.5) / HEADW * 360, sd = Math.cos(al * rad) >= 0 ? 1 : -1, ph = Math.abs(((al - 90 + 540) % 360) - 180), o = 4 * (y * w + x0 + i); let j;     // ph: degrees from his nose
        if (cap && ph > 40) line = 40;                                                         // a cap's side is all cap: no shadow of the peak on it
        const under = k > 119 - 25 * sm((ph - 40) / 55), low = k > 121, C = k > 60 && ph < line && ph > (low ? 34 : 52) ? (under && neck[sd > 0 ? 0 : 1] || cheek[sd > 0 ? 0 : 1]) : null;       // the jaw climbs from the chin to the ear: under it he has his neck, not his beard
        if (ph < line) j = px(0, sd, ph <= E ? ph : E - tri(ph - E, 11), y);
        else { const ps = 180 - ph, yy = y + shift[sd > 0 ? 0 : 1] * fade * clamp((130 - ph) / 80, 0, 1) * (ph > 130 ? 0 : 1); j = px(1, sd, ps <= EB ? ps : EB - tri(ps - EB, 17), yy); }
        const t = C ? sm((ph - (low ? 34 : 52)) / 8) : 0, gr = 1 + 0.035 * Math.sin((i >> 1) * 12.9 + (y >> 1) * 78.2);
        for (let q = 0; q < 3; q++) a[o + q] = C ? a[j + q] * (1 - t) + C[q] * gr * t : a[j + q]; a[o + 3] = 255; } }
  }

  /* GROOM (Ryan, Dec 19: "there's no hair textures … a little oval"): the sides of the head, which neither picture shows, are painted here instead of mirrored:
     his hair in its own kind (HTYPE), tapering into the skin round the ear and at the nape, a straight headband or cap edge, the shadow under the jaw, one even neck.
     D.hair = { lab: which pixels are hair, pal: his three hair colours (MEASURED on his back picture), type } lets build() grow real locks on them. */
  const HTYPE = { sinner: "curl", shelton: "curl", tiafoe: "coil", fils: "braid", "auger-aliassime": "buzz", alcaraz: "wave", cobolli: "wave", jodar: "wave", zverev: "pull", "davidovich-fokina": "pull" };   // from the hair notes in appearance.grok.json; the rest straight
  const hsh = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return (hsh(i, j) * (1 - u) + hsh(i + 1, j) * u) * (1 - v) + (hsh(i, j + 1) * (1 - u) + hsh(i + 1, j + 1) * u) * v; };
  const phOf = i => Math.abs((((i + 0.5) / HEADW * 360 - 90 + 540) % 360) - 180);
  function groom(D, a, w, P) {
    const { can, raw } = headRow(D), x0 = picW(D) + 4, at = (y, i) => 4 * (y * w + x0 + i), px = (y, i) => { const o = at(y, i); return [a[o], a[o + 1], a[o + 2]]; }, dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), lum = p => p[0] + p[1] + p[2], mixC = (p, q, t) => [0, 1, 2].map(n => p[n] + (q[n] - p[n]) * t);
    const take = (f, g, k0, k1) => { const L = []; for (let y = Math.max(0, Math.round(raw(k0))); y <= Math.min(151, raw(k1)); y++) for (let i = 0; i < HEADW; i++) { const h = phOf(i); if (h >= f && h <= g) L.push(px(y, i)); } return L.sort((p, q) => lum(p) - lum(q)); }, med = (L, q = 0.5) => (L.length ? L[Math.min(L.length - 1, Math.floor(L.length * q))] : null);
    const L = P.look || {}, cap = L.cap || (D.brim ? "front" : null), banded = !cap && !!(L.band || L.style === "long-band"), type = HTYPE[D.id] || "straight", skin = med(take(20, 40, 76, 84), 0.6), bc = L.band && /^#/.test(L.band) ? rgb(L.band).slice(0, 3).map(v => v * 255) : null, far = p => dist(p, skin) > 70 && !(Math.min(...p) > 165) && p[2] - p[0] < 12 && !(banded && bc && dist(p, bc) < 62);   // not skin, not his band, never blue
    const hp = [...(cap ? [] : take(140, 180, 6, 22)), ...take(125, 180, cap ? 66 : 62, 80)].filter(far).sort((p, q) => lum(p) - lum(q)), pal = hp.length > 30 ? [med(hp, 0.12), med(hp, 0.5), med(hp, 0.88)] : [[26, 18, 12], [58, 40, 28], [96, 68, 46]];
    const hairish = p => { const d = Math.min(dist(p, pal[0]), dist(p, pal[1]), dist(p, pal[2])); return d < 62 && d < dist(p, skin) * 0.8; }, other = p => Math.min(dist(p, pal[0]), dist(p, pal[1]), dist(p, pal[2])) > 58 && dist(p, skin) > 72;
    /* the headband: its rows at the temples and behind the ears, MEASURED; between them one straight strap */
    const run = (g0, g1, sd, k0, k1) => { let best = null, st = -1; const y0 = Math.round(raw(k0)), y1 = Math.round(raw(k1)); for (let y = y0; y <= y1 + 1; y++) { let n = 0, m = 0; if (y <= y1) for (let i = 0; i < HEADW; i++) { const h = phOf(i); if (h < g0 || h > g1 || (i < HEADW / 4 || i >= HEADW * 3 / 4 ? 1 : -1) !== sd) continue; m++; if (other(px(y, i))) n++; } const on = m && n / m > 0.55; if (on && st < 0) st = y; if (!on && st >= 0) { if (!best || y - st > best[1] - best[0]) best = [st, y]; st = -1; } } return best && best[1] - best[0] >= 5 ? best : null; };
    const strap = {}, capE = {}, colr = {}; let bandC = null, capC = null; const shirt = med(take(160, 180, 146, 149)), isShirt = p => shirt && dist(p, shirt) < 60 && dist(p, skin) > 50;
    for (const sd of [1, -1]) { const side = i => (i < HEADW / 4 || i >= HEADW * 3 / 4 ? 1 : -1) === sd, row = (g0, g1, k0, k1, test) => { for (let y = Math.round(raw(k0)); y <= Math.min(150, raw(k1)); y++) { let n = 0, m = 0; for (let i = 0; i < HEADW; i++) { const h = phOf(i); if (h >= g0 && h <= g1 && side(i)) { m++; if (test(px(y, i))) n++; } } if (n / m > 0.5) return y; } return null; };
      if (!cap) { const A = banded && run(34, 42, sd, 12, 58), B = banded && run(146, 156, sd, 22, 78); if (A && B) strap[sd] = [A, B]; }
      else { const f = row(36, 44, 40, 74, p => hairish(p) || dist(p, skin) < 60), b = row(146, 156, 44, 84, p => hairish(p) || dist(p, skin) < 60); capE[sd] = [f == null ? raw(50) : f, b == null ? raw(62) : b]; }
      const c0 = row(40, 48, 122, 148, isShirt), c1 = row(140, 150, 112, 148, isShirt); colr[sd] = [c0 == null ? 152 : Math.max(c0, raw(138)), c1 == null ? 152 : Math.max(c1, raw(124))]; }
    if (strap[1] || strap[-1]) { const q = strap[1] || strap[-1]; strap[1] = strap[1] || q; strap[-1] = strap[-1] || q; bandC = med(take(150, 180, can(q[1][0] + 1), can(q[1][1] - 2)), 0.6); }
    if (cap) { capC = med(take(125, 180, 14, 34), 0.6); D.capBack = can((capE[1][1] + capE[-1][1]) / 2); }
    const nap = (() => { for (let k = 84; k < 124; k++) { const R = take(168, 180, k, k + 0.5); if (R.length && R.filter(p => hairish(p)).length / R.length < 0.4) return k; } return HAIR[D.id] ? 118 : 106; })();
    const neckB = med(take(135, 180, nap + 5, 124).filter(p => dist(p, skin) < 130 && !isShirt(p)), 0.5) || skin, lab = new Uint8Array(HEADW * 152);
    const cheek = [1, -1].map(sd => { const R = []; for (let y = 0; y < 152; y++) { const m = [0, 0, 0]; let n = 0; for (let d = -3; d <= 3; d++) for (const g of [44, 47, 50]) { const al = ((90 - sd * g) + 360) % 360, p = px(clamp(y + d, 0, 151), Math.floor(al / 360 * HEADW)); if (isShirt(p) && can(y) > 120) continue; for (let q = 0; q < 3; q++) m[q] += p[q]; n++; } R.push(n ? m.map(v => v / n) : skin); } return R; });
    const calm = [0, 1].map(c0 => [0, 1, 2].map(q => { const R = cheek[c0].slice(Math.round(raw(78)), Math.round(raw(108))).map(v => v[q]).sort((p, r) => p - r); return R[R.length >> 1] == null ? skin[q] : R[R.length >> 1]; }));      // his cheek between the eye and the jaw
    const neckF = (() => { const L = [1, -1].flatMap(sd => cheek[sd > 0 ? 0 : 1].slice(Math.round(raw(123)), Math.round(raw(131)))).sort((p, q) => lum(p) - lum(q)); return med(L, 0.7) || skin; })();
    /* one hair's colour at a place on the head: 0 dark … 1 light */
    const strand = (i, y, k) => { let v; if (type === "curl" || type === "coil") { const c = type === "coil" ? 3.2 : 5.5, u = i / c + vn(i / 9, y / 9), t = y / c, gx = Math.floor(u), gy = Math.floor(t); let d = 9, id = 0; for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) { const e = Math.hypot(gx + m + hsh(gx + m, gy + n) - u, gy + n + hsh(gy + n, gx + m + 7) - t); if (e < d) { d = e; id = hsh(gx + m + 3, gy + n); } } v = 0.78 - d * 0.75 + (id - 0.5) * 0.35; }
      else if (type === "braid") { const r = ((y + 2 * Math.sin(i / 23)) / 7.5) % 1, e = Math.abs(r - 0.5) * 2; v = e > 0.82 ? -1 : 0.62 - e * 0.5 + 0.25 * (Math.sin(i * 1.1 + (r - 0.5) * 5) > 0 ? 1 : 0); }
      else if (type === "buzz") v = 0.35 + 0.4 * (hsh(i, y) - 0.5);
      else { const bendy = type === "wave" ? 3.2 * Math.sin(y * 0.22 + vn(i / 14, y / 20) * 5) : 1.2 * Math.sin(y * 0.1), sl = type === "pull" ? 0 : 0.35, q = type === "pull" ? y * 0.9 + i * 0.22 : i + (y - 40) * sl + bendy, l = type === "pull" ? i : y; v = 0.48 + 0.75 * (vn(q / 1.9, l / 26) - 0.5) + 0.55 * (vn(q / 6, l / 34 + 9) - 0.5); }
      return v + 0.10 * (1 - k / 60); };
    const hairC = v => (v < 0 ? mixC(skin, pal[0], 0.55) : v < 0.5 ? mixC(pal[0], pal[1], v * 2) : mixC(pal[1], pal[2], Math.min(1, v * 2 - 1)));
    for (let y = 0; y < 152; y++) { const k = can(y); for (let i = 0; i < HEADW; i++) { const h = phOf(i), sd = i < HEADW / 4 || i >= HEADW * 3 / 4 ? 1 : -1, o = at(y, i), here = px(y, i), W = sm((h - 46) / 8) * (1 - sm((h - 130) / 16)), t = clamp((h - 38) / 113, 0, 1); let T, hair = false;
        const line = k < 54 ? 46 : k < 72 ? 46 + (k - 54) * 1.25 : k < 88 ? 68.5 + (k - 72) * 0.55 : 109, low = (h < 92 ? 89 : 89 - 7 * sm((h - 92) / 9) + (nap - 82) * sm((h - 103) / 36)) + 3.2 * (vn(i / 2.7, 3) - 0.5), inH = h > line && k < low, e = Math.min((h - line) * (k < 54 ? 3 : 1), (low - k) * (k > 60 ? 0.7 : 9));
        if (cap && y < capE[sd][0] + (capE[sd][1] - capE[sd][0]) * t) { const d = capE[sd][0] + (capE[sd][1] - capE[sd][0]) * t - y, seam = Math.abs(((h - 62 + 360) % 58) - 29) > 28.2; T = capC.map(v => v * (d < 1.6 ? 0.66 : seam ? 0.84 : 0.97 + 0.04 * vn(i / 6, y / 6))); }
        else if (strap[sd] && y >= strap[sd][0][0] + (strap[sd][1][0] - strap[sd][0][0]) * t && y < strap[sd][0][1] + (strap[sd][1][1] - strap[sd][0][1]) * t) { const y0 = strap[sd][0][0] + (strap[sd][1][0] - strap[sd][0][0]) * t, y1 = strap[sd][0][1] + (strap[sd][1][1] - strap[sd][0][1]) * t, r = (y - y0) / (y1 - y0); T = bandC.map(v => v * (r < 0.12 || r > 0.86 ? 0.80 : 1 - 0.05 * (vn(i / 2, y / 5) > 0.6 ? 1 : 0))); }
        else { const jaw = 119 - 25 * sm((h - 12) / 70), sh = h < 118 ? 0.27 * Math.exp(-(((k - jaw - 4) / 5) ** 2)) * (1 - sm((h - 84) / 30)) : 0, sn = mixC(mixC(mixC(cheek[sd > 0 ? 0 : 1][y], calm[sd > 0 ? 0 : 1], sm((h - 48) / 20) * sm((k - 72) / 8)), neckF, k < 121 ? sm((k - jaw + 3) / 8) : 0), neckB, k > 92 ? sm((h - 62) / 66) : sm((h - 80) / 60)).map(v => v * (1 - sh) * (0.985 + 0.03 * hsh(i >> 1, y >> 1)));
          if (y > colr[sd][0] + (colr[sd][1] - colr[sd][0]) * t) T = shirt; else if (inH) { const f = type === "buzz" ? sm(e / 9) * 0.93 : sm((e + 1.5) / 8), v = strand(i, y, k); hair = f > 0.5; T = mixC(sn, hairC(v), clamp(f + (hsh(i, y + 40) - 0.5) * (type === "buzz" ? 0.16 : 0.55) * (f > 0.02 && f < 0.98 ? 1 : 0), 0, 1)); } else T = sn; }
        if (!cap && k < 11 && W < 1 && !hairish(here)) { const c = hairC(Math.max(0, strand(i, y, k))); for (let q = 0; q < 3; q++) a[o + q] = here[q] = c[q]; }      // a stray pixel of the picture's edge on his crown
        if (W > 0) for (let q = 0; q < 3; q++) a[o + q] = here[q] + (T[q] - here[q]) * W;
        lab[y * HEADW + i] = (W > 0.5 ? hair : hairish(here) && k < (h < 50 ? 56 : nap) && !(cap && y < capE[sd][0] + (capE[sd][1] - capE[sd][0]) * t + 2)) ? 1 : 0; } }
    D.hair = { lab, pal: pal.map(p => p.map(v => v / 255)), type }; if (cap === "back") { D.brimBack = true; D.hairCap = [...capC.map(v => v / 255), 1]; }
  }

  /* ---------- mesh ---------- */
  function build(D) {
    const pos = [], uv = [], bw = [], col = [], mu = [], idx = [], ctr = new Map(), range = {}, JY = root.BODY3D_DATA.joints, N = 9;
    const W = texW(D), uF = xr => (AX + D.f[1] - xr) / W, uB = xr => (AX + D.f[0] + 4 + D.b[1] + xr) / W, vv = y => y / 800, uH = al => (picW(D) + 4 + clamp(al / (2 * Math.PI) * HEADW, 0.5, HEADW - 0.5)) / W;
    const near = r => Math.abs(r[1] + r[2]) <= Math.abs(r[3] + r[4]) ? 1 : 3;             // the view with the arm closer to the body gives the shape
    const cen = r => { const k = near(r); return (r[k] + r[k + 1]) / 2 * U; };
    const rows = T => y => pick(T, y), z = y => (800 - y) * U;
    const rest = {}; const J = (n, T, y, dy = 0) => { rest[n] = V(cen(rows(T)(y)), dy, z(y)); };
    rest.pelvis = V(0, 0, z(JY.hip)); rest.chest = V(0, 0, z(JY.shoulder)); rest.belly = V(0, 0, z(300)); rest.neck = V(0, -0.006, z(150)); rest.head = V(0, -0.002, z(106));
    for (const s of ["R", "L"]) { const A = D["arm" + s], L = D["leg" + s]; J("shoulder" + s, A, 196); rest["shoulder" + s].z = z(JY.armTop); J("elbow" + s, A, JY.elbow); J("wrist" + s, A, JY.wrist); J("tip" + s, A, 466);
      J("hip" + s, L, 480); rest["hip" + s].z = z(JY.hip); J("knee" + s, L, JY.knee); J("ankle" + s, L, JY.ankle); }
    const put = (p, u, v, w, c, m) => { mu.push(...(m || [0, 0, 0])); pos.push(p.x, p.y, p.z); uv.push(u, v); bw.push(w[0], w[1], w[2]); col.push(...(c || [0, 0, 0, 0])); return pos.length / 3 - 1; };
    /* a tube of rings: front points take the front picture, back points the back one */
    const SOCK = 716; let v0 = 3, v1 = 796, AX = 0, axis = null, vy = null, box = 1; const tube = D.dress ? () => {} : (T, depth, weight, warp, mus, N = 9, round = null) => { let prev = null; const cap = ring => { for (let i = 1; i < N - 1; i++) { idx.push(ring[0], ring[i], ring[i + 1]); idx.push(ring[N], ring[N + i], ring[N + i + 1]); } };
      for (const r of T) { const [y, a0, a1, b0, b1] = r, k = near(r), hw = Math.max(2, Math.min(a1 - a0, b1 - b0)) / 2, cx = (r[k] + r[k + 1]) / 2, [, dk, dy] = depth(y, hw), ring = [];
        for (const back of [0, 1]) for (let i = 0; i < N; i++) {
          const th = Math.PI * i / (N - 1), cs = back ? -Math.cos(th) : Math.cos(th), sn = Math.sin(th) * (back ? -1 : 1);
          const w = weight(y, cs), rd = round ? round(y) : 1, p = V((cx + cs * hw * rd) * U, (box < 1 ? Math.sign(sn) * Math.pow(Math.abs(sn), box) : sn) * hw * dk * rd * U + dy, z(y)); if (warp) warp(p, y, cs, sn, hw); const m = mus ? mus(y, cs, sn) : null; if (m && m[1]) { p.x += cs * m[1] * 0.35; p.y += sn * m[1] * 0.6; }
          const c0 = back ? b0 : a0, c1 = back ? b1 : a1, h2 = Math.max(0.5, (c1 - c0) / 2 - 3.5);                                // 3.5 px in from the drawn black outline
          const xr = (c0 + c1) / 2 + (0.55 * cs + 0.45 * (1 - 2 * th / Math.PI) * (back ? -1 : 1)) * h2; ring.push(put(p, back ? uB(xr) : uF(xr), vv(clamp(vy ? vy(y) : y, v0, v1)), w, D.soft && D.soft(y, cs) ? [0, 0, 0, 0.25] : null, m)); if (axis && axis(y)) ctr.set(ring[ring.length - 1], V(cx * U, dy, z(y + 12))); }
        if (prev) for (let i = 0; i < ring.length; i++) { if (i === N - 1 || i === 2 * N - 1) continue; idx.push(prev[i], prev[i + 1], ring[i], ring[i], prev[i + 1], ring[i + 1]); }
        else cap(ring, true); prev = ring; } cap(prev, false); };
    const mixW = (a, c, y, y0, r) => [BI[a], BI[c], sm((y - y0 + r) / (2 * r))];
    /* MUSCLES: each is a soft hill on the skin with a name (MUS). 60 % of it is always there, the rest comes when it works (pose()).
       Returns [which muscle, height in H, how much the cloth here trails]. Places from anatomy plates; heights GAME-DESIGN (1 cm of muscle reads as 2-3 pixels). */
    const seam = sn => Math.min(1, Math.abs(sn) * 2.4);                                     // 0 where the front and the back half meet: a muscle on one half only left a crack down the side of the leg
    const hill = (y, c, w) => { const t = Math.abs(y - c) / w; return t >= 1 ? 0 : (1 + Math.cos(Math.PI * t)) / 2; }, at = (v, c, w) => Math.max(0, 1 - Math.abs(Math.abs(v) - c) / w);
    const NK = headRow(D).NW + 3, slope = r => { const l = NK + (76 - NK) * clamp((r[0] - 119) / 27, 0, 1); return r[0] >= 146 ? r : [r[0], Math.max(r[1], -l), Math.min(r[2], l), Math.max(r[3], -l), Math.min(r[4], l)]; };      // the shoulders run up to the neck: no flat ledge round it
    const PROF = [[122, 0, 0], [150, 0, -0.003], [185, 0.004, -0.010], [212, 0.0075, -0.010], [245, 0.003, -0.004], [285, -0.001, 0.005], [325, 0.0015, 0.010], [360, 0.002, 0.006], [400, 0, -0.004], [440, -0.002, -0.009], [470, -0.003, -0.009]];      // [row, front, back] in H, added in the middle of the chest and of the back (ESTIMATED from anatomy plates): chest, waist, shoulder blades, the hollow of the back, the seat
    const hemRows = [...D.torso.filter(r => Math.abs(r[0] - D.hem) > 5), ...[-14, -1, 3, 12].map(o => { const r = pick(D.torso, D.hem + o); r[0] = D.hem + o; return r; })].sort((p, q) => p[0] - q[0]).filter((r, i, l) => !i || r[0] - l[i - 1][0] > 1).map(slope); hemRows.splice(1, 0, slope(Object.assign(pick(D.torso, 128), { 0: 128 })));
    const seatA = D.hem + 26, seatB = hemRows[hemRows.length - 1][0], seat = y => Math.sqrt(Math.max(0, 1 - (0.96 * clamp((y - seatA) / Math.max(1, seatB - seatA), 0, 1)) ** 2));      // the trunk ends round under the shorts: cut off flat it hung between the thighs as a small box when he lunged
    D = { ...D, soft: (y, cs) => y > 136 && y < 236 && Math.abs(cs) > 0.55 }; vy = y => (y <= D.hem ? Math.min(y, D.hem - 5) : Math.max(y, D.hem + 18)); box = 0.8; tube(hemRows, (y, hw) => { const d = pick(DEPTH.torso, y); d[1] = Math.min(d[1], pick([[118, 27], [128, 31], [140, 40], [152, 49], [166, 56], [190, 80]], y)[1] / hw); return d; }, y => (y < 232 ? [BI.chest, BI.chest, 0] : y < 305 ? [BI.chest, BI.belly, sm((y - 232) / 73)] : [BI.belly, BI.pelvis, sm((y - 305) / 70)]),
      (p, y, cs, sn) => { const tuck = y <= D.hem ? 1 + 0.05 * sm((y - D.hem + 60) / 60) : (0.97 - 0.3 * sm((y - D.hem) / 30)) * seat(y); p.x *= tuck; p.y *= sn < 0 ? tuck * (0.80 + 0.20 * sm((y - 134) / 84)) * (1 - 0.17 * sm((y - 330) / Math.max(40, D.hem - 340))) : tuck; if (sn < 0 && y > 170 && y < 400) p.y += 0.005 * at(cs, 0, 0.22); const pf = pick(PROF, y); p.y += (sn > 0 ? pf[1] : pf[2]) * Math.pow(Math.abs(sn), 0.8); },                                           // the groove of the spine
      (y, cs, sn) => { const sd = cs > 0 ? 0 : 1, cl = 0.8 * sm((y - 320) / (D.hem - 320)) * (y <= D.hem + 4 ? 1 : 0.4), c = [
        [MUS.pec + sd, sn > 0 ? 0.008 * hill(y, 196, 44) * at(cs, 0.5, 0.5) : 0], [MUS.lat + sd, sn < 0 ? 0.010 * hill(y, 216, 62) * at(cs, 0.56, 0.44) * seam(sn) : 0],
        [MUS.trap + sd, sn < 0 ? 0.006 * hill(y, 158, 26) * at(cs, 0.3, 0.4) : 0], [MUS.glu + sd * 8, sn < 0 ? 0.010 * hill(y, 436, 46) * at(cs, 0.48, 0.46) : 0]].sort((p, q) => q[1] - p[1])[0]; return [c[0], c[1], cl]; });
    vy = null; box = 1; const trunk = { pos: pos.slice(), idx: idx.slice() }, P3 = i => V(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]); D.maneAt = null;
    const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)), { can, raw, half, out, under, cF, cB } = headRow(D), bone = k => (k < 106 ? [BI.head, BI.head, 0] : k < 126 ? [BI.head, BI.neck, sm((k - 106) / 18)] : [BI.neck, BI.chest, sm((k - 128) / 20)]);
    /* a loft: rings of points joined row by row */
    const loft = (rings, closed) => { for (let r = 1; r < rings.length; r++) { const A = rings[r - 1], B = rings[r], n = A.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; idx.push(A[i], A[j], B[i], B[i], A[j], B[j]); } } };
    { const M = 40, rings = []; for (let y = 1; y <= 148; y += y < 20 ? 4 : y < 44 ? 6 : y < 136 ? 2.5 : 6) { const k = can(y), ring = [];
        for (let i = 0; i <= M; i++) { const al = i / M * Math.PI * 2, cs = Math.cos(al), sn = Math.sin(al), f = sn > 0, a = Math.abs(cs), ph = Math.abs(((al * 180 / Math.PI - 90 + 540) % 360) - 180), u = under(k, ph);
          let d = pick(f ? FACE : BACK, k)[1]; if (f) d += (0.031 - d) * u; const p = V((cF + cs * half(y, ph)) * U, (f ? 1 : -1) * d * Math.pow(Math.abs(sn), f && k > 52 ? 0.74 : 0.95) + 0.002, z(y));
          if (f) { if (k > 52 && k < 124) p.y += (1 - u) * (0.004 * bump(k, 61, 4) * bump(a, 0.38, 0.28) - 0.006 * bump(k, 70, 5) * bump(a, 0.45, 0.17) + 0.0035 * bump(k, 82, 6) * bump(a, 0.66, 0.16)     // brow, eye sockets, cheekbones
              + 0.0035 * bump(k, 99, 4) * bump(a, 0, 0.28) - 0.0025 * bump(k, 107, 3) * bump(a, 0, 0.3) + 0.005 * bump(k, 114, 4) * bump(a, 0, 0.3)                                    // lips, the dip under them, the chin
              + (k > 62 && k < 92 ? (0.004 + 0.011 * sm((k - 62) / 24)) * (k > 88 ? 0.45 : 1) * bump(cs, 0, 0.15 + 0.04 * sm((k - 74) / 12)) : 0));                                   // the nose, bridge to tip
            p.y += 0.003 * u * bump(a, 0.45, 0.2); }                                                                                                                     // the two cords of the neck
          ring.push(put(p, uH(al), vv(clamp(y, 3, 148)), bone(k), null, [0, 0, ph > 100 && k > 70 && k < 118 ? 0.5 * sm((k - 70) / 34) : 0])); }
        rings.push(ring); } loft(rings); const t = put(V(cF * U, 0, z(0)), uH(Math.PI / 2), vv(4), bone(0)); for (let i = 0; i < M; i++) idx.push(t, rings[0][i], rings[0][i + 1]); }
    if (D.brim) { const M = 16, cc = rgb(D.col.cap), lo = cc.map((v, i) => (i < 3 ? v * 0.62 : v)), A = [], B = [], C = []; for (let i = 0; i <= M; i++) { const q = (i / M - 0.5) * 2, ph = q * 62, r = ph * Math.PI / 180, y = 30 + 15 * q * q, x = cF * U + Math.sin(r) * (half(y, Math.abs(ph)) + 0.5) * U, y0 = pick(FACE, can(y))[1] * Math.pow(Math.cos(r), 0.74) + 0.003, e = 0.062 * Math.sqrt(1 - q ** 4 * 0.98), dz = -0.010 * (1 - q * q) - 0.004, hb = [BI.head, BI.head, 0];
        A.push(put(V(x, y0, z(y)), 0, 0, hb, cc)); B.push(put(V(x * 1.04, y0 + e, z(y) + dz), 0, 0, hb, cc)); C.push([put(V(x, y0, z(y) - 0.005), 0, 0, hb, lo), put(V(x * 1.04, y0 + e, z(y) + dz - 0.004), 0, 0, hb, lo)]); }
      const at0 = V(cF * U, 0.05, z(62)); for (const v of [...A, ...B]) ctr.set(v, at0); for (const [p, q] of C) { ctr.set(p, V(0, 0.08, z(0))); ctr.set(q, V(0, 0.08, z(0))); } loft([A, B, C.map(c => c[1]), C.map(c => c[0])]); }      // a cap's peak, light on top and dark under it
    if (D.brimBack) { const M = 16, hm = D.hairCap || rgb(D.col.cap), lo = hm.map((v, i) => (i < 3 ? v * 0.6 : v)), A = [], B = [], C = [], k0 = (D.capBack || 60) - 5; for (let i = 0; i <= M; i++) { const q = (i / M - 0.5) * 2, r = q * 58 * Math.PI / 180, y = raw(k0 - 5 * q * q), x = cF * U - Math.sin(r) * (half(y, 180 - Math.abs(q * 58)) + 0.5) * U, y0 = -pick(BACK, can(y))[1] * Math.pow(Math.cos(r), 0.95) + 0.001, e = -0.054 * Math.sqrt(1 - q ** 4 * 0.98), dz = -0.016 * (1 - q * q) - 0.006, hb = [BI.head, BI.head, 0];
        A.push(put(V(x, y0, z(y)), 0, 0, hb, hm)); B.push(put(V(x * 1.04, y0 + e, z(y) + dz), 0, 0, hb, hm)); C.push([put(V(x, y0, z(y) - 0.005), 0, 0, hb, lo), put(V(x * 1.04, y0 + e, z(y) + dz - 0.004), 0, 0, hb, lo)]); }
      const at0 = V(cF * U, -0.05, z(90)); for (const v of [...A, ...B]) ctr.set(v, at0); for (const [p, q] of C) { ctr.set(p, V(0, -0.08, z(0))); ctr.set(q, V(0, -0.08, z(0))); } loft([A, B, C.map(c => c[1]), C.map(c => c[0])]); }      // a cap worn backwards: its peak over the nape
    /* the mane: long hair hangs behind the ears, as wide as his outline, and trails when he moves */
    if (HAIR[D.id]) { const [m0, m1] = HAIR[D.id], rings = [], M = 18; for (let q = 0; q <= 12; q++) { const y = m0 + (m1 - m0) * q / 12, k = can(y), e = q === 12 ? 0.72 : q === 11 ? 0.92 : 1, g = sm(q / 4.5), w = (half(y, 90) + Math.max(0, out(y, 1) - 1 - half(y, 90)) * g * (1 - 0.3 * (q / 12) ** 2)) * e, ring = [];
        for (let i = 0; i <= M + 2; i++) { const in0 = i === 0 || i === M + 2, ph = in0 ? 92 : 104 + 152 * (i - 1) / M, al = (90 + (in0 ? (i ? 206 : 154) : 124 + 112 * (i - 1) / M)) * Math.PI / 180, r = ph * Math.PI / 180, sd = i <= M / 2 + 1 ? -1 : 1;
          const x = in0 ? sd * half(y, 90) * 0.96 : Math.sin(r) * -w, lump = in0 ? 0 : g * 0.005 * Math.sin(i * 2.4 + Math.sin(q * 0.9) * 1.6), yb = in0 ? -0.010 : Math.cos(r) * (pick(BACK, k)[1] + (0.006 + 0.014 * sm((k - 72) / 40)) * g) * e - 0.006 * g + lump;
          ring.push(put(V((cF + x) * U, yb, z(y)), uH(((al % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)), vv(clamp(y, 3, 148)), k < 100 ? [BI.head, BI.head, 0] : [BI.head, BI.neck, 0.45 * sm((k - 100) / 40)], null, [0, 0, 0.9 * sm(q / 12)])); ctr.set(ring[ring.length - 1], V(cF * U, 0, z(y))); if (!in0 && q > 0 && q < 12) { const v = P3(ring[ring.length - 1]); (D.maneAt = D.maneAt || []).push([v, norm(V(v.x - cF * U, v.y, 0)), q, i]); } }
        rings.push(ring); } loft(rings); }
    /* ears: between the brow and the nose tip, leaning back, a rim, a darker bowl and a lobe; the colour of his own cheek */
    if (!D.noEars) for (const sd of [1, -1]) { const yc = raw(75), w = half(yc, 90) * U, ox = cF * U, hh = clamp((raw(89) - raw(61)) * U / 2, 0.014, 0.018), sk0 = rgb(D.col.face || D.col.skin || "#d9a274"), gy = (sk0[0] + sk0[1] + sk0[2]) / 3, sk = sk0.map((v, i) => (i < 3 ? (v + (gy - v) * 0.14) * 0.96 : v)), mul = k => sk.map((v, i) => (i < 3 ? v * k : v)), n = 12;
      const loop = (r, out, c) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, up = Math.sin(t), nar = up < 0 ? 1 + 0.52 * up : 1, fy = 0.0005 + r * (0.0088 * Math.cos(t) * nar - 0.0044 * up); return put(V(ox + sd * (w - 0.002 + out * (0.62 - 0.38 * Math.cos(t))), fy, z(yc) + r * hh * up), 0, 0, [BI.head, BI.head, 0], c); });
      const base = loop(0.78, 0, mul(0.80)), rim = loop(1, 0.0098, mul(1.0)), fold = loop(0.76, 0.0084, mul(0.82)), inn = loop(0.58, 0.0092, mul(0.95)), bowl = loop(0.34, 0.0058, mul(0.76)), mid = put(V(ox + sd * (w + 0.0005), 0.001, z(yc) - 0.002), 0, 0, [BI.head, BI.head, 0], mul(0.60));      // rim, the groove inside it, the inner fold, the bowl
      const R5 = [base, rim, fold, inn, bowl]; for (let i = 0; i < n; i++) { const k = (i + 1) % n; for (let r = 0; r < 4; r++) idx.push(R5[r][i], R5[r][k], R5[r + 1][i], R5[r + 1][i], R5[r][k], R5[r + 1][k]); idx.push(bowl[i], bowl[k], mid); } }
    /* LOCKS: real hair standing off the skull, each lock a small bent leaf in one of his hair colours, combed from the crown (or back to the knot), so his outline is hair and not an egg */
    if (D.hair) { const { lab, pal, type } = D.hair, HT = { straight: [0.021, 0.0085, 0.0024, 9.5, 6, 0.16], wave: [0.023, 0.0105, 0.0042, 10, 6.5, 0.55], curl: [0.0105, 0.0105, 0.0052, 8.5, 5.6, 2.4], coil: [0.0065, 0.0078, 0.0026, 6.5, 4.6, 3], pull: [0.032, 0.0080, 0.0012, 9, 6, 0.08], braid: [0.0130, 0.0088, 0.0022, 7, 7.5, 0.03] }[type], HK = D.hair.k || [1, 1, 1, 1, 1, 1];      // k: a neater or wilder cut of the same kind (people.js)
      const surf = (al, y) => { const cs = Math.cos(al), sn = Math.sin(al), f = sn > 0, k = can(y), ph = Math.abs(((al * 180 / Math.PI - 90 + 540) % 360) - 180); return V((cF + cs * half(y, ph)) * U, (f ? 1 : -1) * pick(f ? FACE : BACK, k)[1] * Math.pow(Math.abs(sn), f && k > 52 ? 0.74 : 0.95) + 0.002, z(y)); };
      const O = V(cF * U, 0, z(raw(56))), crown = surf(Math.PI * 1.5, raw(10)), knot = surf(Math.PI * 1.5, raw(46)), hairC = v => (v < 0.5 ? pal[0].map((q, n) => q + (pal[1][n] - q) * v * 2) : pal[1].map((q, n) => q + (pal[2][n] - q) * (v * 2 - 1)));
      const lock = (p, n, F, len0, wd, lift, v, bn, mv) => { const S = norm(cross(n, F)), c = [hairC(clamp(v - 0.28, 0, 1)), hairC(clamp(v, 0, 1)), hairC(clamp(v + 0.16, 0, 1))].map(q => [q[0], q[1], q[2], 0.8]), m = [0, 0, mv || 0], q = (l, h, b, k) => { const i = put(add(add(add(p, F, l * len0), n, h * lift), S, b * wd / 2), 0, 0, bn, c[k], m); ctr.set(i, add(p, n, -0.03)); return i; };
        const b0 = q(0, -0.5, 1, 0), b1 = q(0, -0.5, -1, 0), m0 = q(0.5, 0.75, 1, 1), m1 = q(0.5, 0.75, -1, 0), mc = q(0.42, 1.5, 0, 2), tp = q(1, 0.35, 0, 1); idx.push(b0, m0, mc, b1, mc, m1, b0, mc, b1, m0, tp, mc, m1, mc, tp); };
      if (HT) { const [ln, wd, lift, sa, sy, jit] = HT.map((v, i) => v * HK[i]), has = (y, i) => { let n = 0; for (let d = -2; d <= 2; d += 2) for (let e = -2; e <= 2; e += 2) n += lab[clamp(Math.round(y) + d, 0, 151) * HEADW + (Math.round(i) + e + HEADW) % HEADW]; return n >= 8; };
        for (let y = 2, r = 0; y < 130; y += sy, r++) { const k = can(y), n = Math.max(5, Math.round(360 / sa * clamp(half(y, 90) / 46, 0.12, 1))); for (let j = 0; j < n; j++) { const h1 = hsh(r, j), h2 = hsh(j + 31, r), al = ((j + (type === "braid" ? 0 : 0.5 * (r % 2) + 0.5 * (h1 - 0.5))) / n % 1 + 1) % 1 * Math.PI * 2, yy = clamp(y + (type === "braid" ? 0 : (h2 - 0.5) * sy * 0.7), 1, 148), i = al / (Math.PI * 2) * HEADW; if (!has(yy, i)) continue;
          const p = surf(al, yy), nn = norm(sub(p, O)), ph = phOf(i); let d = type === "pull" ? sub(knot, p) : type === "braid" ? V(0, -1, -0.15) : sub(p, crown); if (type !== "pull" && type !== "braid") d = add(norm(d), Z, k < 34 ? (ph < 60 ? 0.15 : -0.1) : -0.8);
          d = add(d, nn, -dot(d, nn)); if (len(d) < 1e-4) continue; let F = norm(d); const tw = (hsh(j, r + 17) - 0.5) * 2 * jit; F = norm(add(V(F.x * Math.cos(tw), F.y * Math.cos(tw), F.z * Math.cos(tw)), cross(nn, F), Math.sin(tw)));
          const tip = add(p, F, ln), ti = (Math.atan2(tip.y, tip.x - O.x) / (Math.PI * 2) * HEADW + HEADW) % HEADW, ty = 800 - tip.z / U, ok = lab[clamp(Math.round(ty), 0, 151) * HEADW + Math.floor(ti) % HEADW], thin = k > 62 && !HAIR[D.id] ? 0.55 : 1, g = (0.8 + 0.45 * h2) * (ok ? 1 : 0.5);
          lock(p, nn, F, ln * g * (k > 62 ? 0.75 : 1), wd * (0.85 + 0.3 * h1), lift * thin * (0.7 + 0.7 * h1) * (ok ? 1 : 0.6), 0.16 + 0.68 * hsh(r + 5, j * 3 + 1) + 0.10 * (1 - k / 50), bone(k), 0); } } }
      if (D.maneAt) for (const [p, n, q, i] of D.maneAt) { const h1 = hsh(q, i), h2 = hsh(i, q + 9), cu = type === "curl"; let F = norm(add(V(0, 0, -1), n, 0.18)); const tw = (h1 - 0.5) * (cu ? 3 : 1.1), S = cross(n, F); F = norm(add(V(F.x * Math.cos(tw), F.y * Math.cos(tw), F.z * Math.cos(tw)), S, Math.sin(tw))); lock(p, n, F, (cu ? 0.015 : 0.034) * (0.8 + 0.5 * h2), cu ? 0.0135 : 0.015, 0.0075 * (0.7 + 0.6 * h2), 0.15 + 0.75 * hsh(q + 3, i * 2), [BI.head, BI.neck, 0.3 * sm(q / 12)], 0.9 * sm(q / 12)); } }
    for (const s of ["R", "L"]) {
      /* the inside of the sleeve holds on to the ribs for longer than the outside (the fold of the armpit): with the arm up it stretches from the shirt to the arm. All on the arm bone it was a stump that touched the shirt in one point. */
      const pit = cs => 46 + 78 * Math.pow(Math.max(0, s === "R" ? -cs : cs), 0.8);
      D.soft = y => y < 226; v0 = 166; AX = armX(D); tube([pick(D["arm" + s], 150), ...D["arm" + s].filter(r => r[0] <= 410 && r[0] > 153)].map((r, i) => (i ? r : [149, ...r.slice(1)])), y => pick(DEPTH.arm, y), (y, cs) => (y < 146 + pit(cs) ? [BI.chest, BI["ua" + s], sm((y - 146) / pit(cs))] : y < JY.elbow + 22 ? mixW("ua" + s, "fa" + s, y, JY.elbow, 22) : y < JY.wrist - 14 ? [BI["fa" + s], BI["fw" + s], clamp((y - JY.elbow - 22) / (JY.wrist - JY.elbow - 36), 0, 1)] : mixW("fw" + s, "ha" + s, y, JY.wrist, 14)), null, (y, cs, sn) => { const o = s === "R" ? cs : -cs, k = s === "R" ? 0 : 8, c = [
        [MUS.del, 0.010 * hill(y, 190, 40) * Math.max(0, 0.6 + 0.4 * o)], [MUS.bic, sn > 0 ? 0.012 * hill(y, 250, 44) * sn : 0], [MUS.tri, sn < 0 ? 0.010 * hill(y, 240, 50) * -sn : 0],
        [MUS.fore, 0.007 * hill(y, 328, 36) * (0.6 + 0.4 * Math.abs(cs))]].sort((p, q) => q[1] - p[1])[0]; return [c[0] + k, c[1], 0]; }, N, y => (y < 186 ? 0.12 + 0.88 * Math.sqrt(Math.max(0, 1 - ((186 - y) / 37.2) ** 2)) : 1));
      D.soft = null; AX = 0; v0 = D.hem + 18;                                                                     // the top of the shorts never shows the shirt's hem
      /* THE HIP: the top of the shorts belongs to the pelvis and passes to the thigh around the hip joint, like a sleeve at the shoulder. All on the thigh, it swung out as a hollow box. */
      const hipTop = D.hem + 2, hipEnd = JY.hip + 100, legRows = [...Array.from({ length: Math.ceil((hipEnd - hipTop) / 8) }, (_, i) => { const r = pick(D["leg" + s], hipTop + 8 * i); r[0] = hipTop + 8 * i; return r; }), ...D["leg" + s].filter(r => r[0] > hipEnd + 3 && r[0] < SOCK), ...[SOCK, 738, 764].map(y => { const r = pick(D["leg" + s], SOCK); r[0] = y; return r; })];      // below SOCK the picture shows a shoe seen from above: the sock goes on down into the 3D shoe instead
      v1 = 701; D.soft = y => y < 505; axis = y => y < hipEnd; tube(legRows, y => pick(DEPTH.leg, y), y => (y < hipEnd ? [BI.pelvis, BI["th" + s], sm((y - hipTop) / (hipEnd - hipTop))] : y < 660 ? mixW("th" + s, "sh" + s, y, JY.knee, 30) : [BI["sh" + s], BI["sh" + s], 0]), null, (y, cs, sn) => { const k = s === "R" ? 0 : 8, c = [
        [MUS.quad, sn > 0 ? 0.011 * hill(y, 505, 62) * (0.45 + 0.55 * at(cs, 0.45, 0.6)) * seam(sn) : 0], [MUS.glu, sn < 0 ? 0.017 * hill(y, 434, 52) * (0.5 + 0.5 * at(cs, 0.15, 0.8)) * seam(sn) : 0], [MUS.ham, sn < 0 ? 0.008 * hill(y, 500, 58) * -sn : 0],
        [MUS.calf, sn < 0 ? 0.012 * hill(y, 628, 46) * (0.4 + 0.6 * at(cs, 0.4, 0.6)) * seam(sn) : 0]].sort((p, q) => q[1] - p[1])[0]; return [c[0] + k, c[1], y > 440 && y < 512 ? 0.9 * sm((y - 440) / 60) : 0]; }, N, y => 0.80 + 0.20 * Math.sqrt(clamp((y - hipTop) / 34, 0, 1))); axis = D.soft = null;
      v0 = 3; v1 = 796; if (!D.dress) shoe(s);
    }
    range.hands = [idx.length, 0]; for (const s of ["R", "L"]) for (let k = 0; k <= SHUT + 2; k++) { const from = idx.length; hand(s, Math.min(1, k / SHUT), k === SHUT + 1, k === SHUT + 2); range[(k > SHUT + 1 ? "p" : k > SHUT ? "g" : "h" + k) + s] = [from, idx.length - from]; } range.hands[1] = idx.length;
    /* a hand: palm, four fingers with three bones each, a thumb. fist = 0 (open) .. 1 (closed), one mesh for each step, so
       fingers close and open in time; grip = round a racket: the handle runs across the palm from the heel of the hand to the first finger (GRIP radians), and
       the fingers wrap round IT, not round the palm; pinch = the tips of thumb and forefinger together (PINCH), the others loosely bent beside them. pose() says which one is drawn. Lengths in H (a hand is 0.108 H, Winter). */
    function hand(s, fist, grip, pinch) {
      const sd = s === "R" ? 1 : -1, w = rest["wrist" + s], dn = norm(sub(rest["tip" + s], w)), tw = 0.6, th0 = V(-sd * Math.sin(tw), Math.cos(tw), 0), th = norm(add(th0, dn, -dot(th0, dn))), pm0 = cross(th, dn), pm = dot(pm0, V(-sd, 0, 0)) > 0 ? pm0 : V(-pm0.x, -pm0.y, -pm0.z);      // along the hand, toward the thumb, out of the palm
      rest["hf" + s] = { th, dn, pm }; const mixA = (a, b) => a.map((v, i) => v + (b[i] - v) * fist), at = (a, b, c) => add(add(add(w, dn, a), th, b), pm, c), base = rgb(D.col.hand || D.col.skin).map((v, i) => (i < 3 ? v * [0.97, 0.88, 0.79][i] : v)), tone = k => base.map((v, i) => (i < 3 ? Math.min(1, v * k) : v)), bw1 = [BI["ha" + s], BI["ha" + s], 0];
      const ringAt = (c, u, v, ru, rv, n, col) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n * Math.PI * 2, i0 = put(add(add(c, u, Math.cos(t) * ru), v, Math.sin(t) * rv), 0, 0, bw1, col); ctr.set(i0, c); return i0; });
      const close = (r, c, col) => { const m = put(c, 0, 0, bw1, col); ctr.set(m, add(c, dn, -0.004)); for (let i = 0; i < r.length; i++) idx.push(r[i], r[(i + 1) % r.length], m); };
      const palm = [[-0.016, 0.0130, 0.0100, 0], [0.004, 0.0172, 0.0112, 0], [0.020, 0.0212, 0.0112, 0.001], [0.040, 0.0225, 0.0098, 0.001], [0.0515, 0.0212, 0.0070, 0.0005], [0.0575, 0.0185, 0.0042, 0.0010]].map(([a, b, c, o]) => ringAt(at(a, 0, o), th, pm, b, c, 12, tone(1))); loft(palm, true); close(palm[5], at(0.059, 0, 0.001), tone(0.9));
      const gq = V(th.x * Math.cos(GRIP) + dn.x * Math.sin(GRIP), th.y * Math.cos(GRIP) + dn.y * Math.sin(GRIP), th.z * Math.cos(GRIP) + dn.z * Math.sin(GRIP)), gp = V(dn.x * Math.cos(GRIP) - th.x * Math.sin(GRIP), dn.y * Math.cos(GRIP) - th.y * Math.sin(GRIP), dn.z * Math.cos(GRIP) - th.z * Math.sin(GRIP));      // along the handle, and across it
      const digit = (p, dir, side, lens, curls, r0, k) => { let a = 0, rings = []; const step = (c, d, r, q) => { const nn = norm(cross(d, side)); rings.push(ringAt(c, side, nn, r, r, 8, tone(q))); }; let c = p, d = dir; const bendBy = g => { const n = norm(add(pm, dir, -dot(pm, dir))); return norm(add(V(dir.x * Math.cos(g), dir.y * Math.cos(g), dir.z * Math.cos(g)), n, Math.sin(g))); };
        step(c, d, r0, 0.95 * k); lens.forEach((l, i) => { a += curls[i]; d = bendBy(a); c = add(c, d, l); step(c, d, r0 * (i === lens.length - 1 ? 0.72 : 0.97 - 0.05 * i), (i === lens.length - 1 ? 1.1 : 1) * k); }); loft(rings, true); close(rings[rings.length - 1], add(c, d, r0 * 0.55), tone(1.1 * k)); { const q = bendBy(a + Math.PI / 2); nail(c, d, V(-q.x, -q.y, -q.z), side, r0); } };
      /* a fingernail: paler, a little pink, bent round the tip; only a close picture shows it */
      const nailC = base.map((v, i) => (i < 3 ? v * 0.72 + [0.98, 0.84, 0.78][i] * 0.26 : v)), nail = (c, d, up, side, r) => { const q = [-1.0, -0.2, 0.30].map((l, i) => [-1, 0, 1].map(w => { const j = put(add(add(add(c, d, l * r), up, r * ((w ? 0.60 : 0.92) - [0, 0.06, 0.26][i])), side, w * r * [0.50, 0.56, 0.42][i]), 0, 0, bw1, nailC); ctr.set(j, c); return j; })); loft(q); };
      [[-0.0165, 0.036, 0.0052], [-0.0055, 0.046, 0.0057], [0.0057, 0.050, 0.0058], [0.0167, 0.045, 0.0056]].forEach(([b, l, r], i) => digit(at(0.050 - 0.004 * Math.abs(i - 2), b, 0), grip ? norm(add(gp, dn, 0.35)) : norm(add(dn, th, (i - 1.6) * 0.05 * (pinch ? 1 : 1 - fist))), grip ? gq : th, [l * 0.44, l * 0.32, l * 0.24],
        grip ? [1.12 - 0.10 * i, 1.30, 0.80] : pinch ? [[0.46, 0.62, 0.30], [0.60, 0.74, 0.34], [0.70, 0.80, 0.36], [0.60, 0.70, 0.30]][i] : mixA([0.12 + 0.06 * (3 - i), 0.20 + 0.05 * (3 - i), 0.14], [1.25, 1.35, 0.75]), r, i % 2 ? 1 : 0.93));
      if (grip || pinch) { const T = (grip ? [[0.008, 0.0150, 0.002], [0.024, 0.0235, 0.0150], [0.040, 0.0175, 0.0285], [0.0500, 0.0060, 0.0325]] : [[0.010, 0.0150, 0.002], [0.032, 0.0265, 0.0150], [0.0485, 0.0255, 0.0285], [0.0580, 0.0200, 0.0370]]).map(q => at(...q)), rr = [0.0078, 0.0070, 0.0062, 0.0050], rings = T.map((c, i) => { const d = norm(sub(T[Math.min(3, i + 1)], T[Math.max(0, i - 1)])), a = norm(cross(d, dn)), n = cross(d, a); return ringAt(c, a, n, rr[i], rr[i], 6, tone(i === 3 ? 1.08 : 0.98)); }); loft(rings, true); close(rings[3], add(T[3], norm(sub(T[3], T[2])), 0.003), tone(1.1)); const d = norm(sub(T[3], T[2])), u0 = grip ? pm : add(V(-dn.x, -dn.y, -dn.z), th, 0.6), up = norm(add(u0, d, -dot(u0, d))); nail(T[3], d, up, cross(d, up), 0.0064); }      // over the handle, down onto the fingers
      else { const d0 = norm(add(add(dn, th, 0.62 - 0.07 * fist), pm, 0.28 + 0.62 * fist)), sv = norm(cross(d0, pm)); digit(at(0.012, 0.0155, 0.003), d0, sv, [0.027, 0.022, 0.016], mixA([0, 0.06, 0.10], [0, 0.5, 0.7]), 0.0068, 0.98); }
    }
    /* a real trainer (Ryan, Dec 19: "fix the shoes"; before it was a smooth block with the picture's shoe smeared round his ankle): outsole, thick pale
       midsole, upper with a toe cap and a heel counter, tongue, laces, and a padded collar open round the sock. Seen on the gallery pictures; sizes in H ESTIMATED.
       Every band has its own points, so its edges stay sharp. f = forward of the ankle, o = toward his own outside. No logos. */
    function shoe(s) {
      const A = rest["ankle" + s], sd = s === "R" ? 1 : -1, w0 = [BI["ft" + s], BI["ft" + s], 0], K = SHOE[D.id] || {}, kit = D.kitShoe, c4 = (h, k = 1) => { const c = rgb(h); return [c[0] * k, c[1] * k, c[2] * k, 1]; }, U0 = kit || K.up || D.col.shoe, lum = rgb(U0).slice(0, 3).reduce((x, y) => x + y) / 3;
      const UP = c4(U0, lum > 0.8 ? 0.97 : 1), PAD = c4(U0, lum > 0.8 ? 0.74 : lum > 0.5 ? 0.82 : 0.72), CAP = c4(shadeHex(U0, lum > 0.8 ? -0.14 : lum > 0.5 ? -0.10 : 0.14)), MID = c4(K.mid || "#f3eee6", lum > 0.8 ? 0.93 : 1), OUTS = c4(K.sole || (lum > 0.5 ? shadeHex(U0, -0.45) : "#b9a58a")), LACE = c4(K.lace || (lum > 0.8 ? "#ffffff" : lum > 0.5 ? "#f7f5ee" : "#d9d6cf")), LINE = c4(U0, lum > 0.5 ? 0.56 : 0.5), IN = c4(U0, 0.38);
      const P = (f, o, h, c) => put(V(A.x + sd * o, f, h), 0, 0, w0, c), quad = (a, b, c, d) => idx.push(a, b, c, c, b, d);
      /* stations: [f, half width, top of the midsole, height of the upper, half width on top, sole lifted off the ground, sideways curve] */
      const S = [[-0.051, 0.0125, 0.019, 0.040, 0.008, 0.0045, 0], [-0.0465, 0.0195, 0.0185, 0.054, 0.014, 0.0015, 0], [-0.034, 0.0235, 0.018, 0.0545, 0.0195, 0, 0], [-0.012, 0.0245, 0.0165, 0.049, 0.0215, 0, 0], [0.008, 0.0245, 0.0155, 0.050, 0.0195, 0, 0], [0.026, 0.0260, 0.0145, 0.0475, 0.0150, 0, 0.0005],
        [0.046, 0.0292, 0.0135, 0.0385, 0.0140, 0, 0.0010], [0.066, 0.0308, 0.0130, 0.0320, 0.0145, 0, 0.0005], [0.084, 0.0290, 0.0130, 0.0275, 0.0145, 0.0008, -0.0010], [0.098, 0.0235, 0.0130, 0.0240, 0.0120, 0.0028, -0.0025], [0.107, 0.0150, 0.0135, 0.0200, 0.0070, 0.0055, -0.0035], [0.110, 0.0060, 0.0140, 0.0165, 0.0030, 0.0075, -0.0040]];
      /* the line across a station, from the ground up: [share of the half width, height] */
      const across = ([f, w, m, h, t, g]) => [[0.90, g], [1.0, g + 0.0050], [1.07, m - 0.002], [1.03, m], [1.0, m + 0.0012], [0.99, m + (h - m) * 0.30], [0.90 + 0.10 * t / w, m + (h - m) * 0.62], [(t / w) * 1.06, h - 0.0016], [t / w, h]];
      const side = (S, f) => (f < -0.030 ? CAP : f > 0.080 ? CAP : UP), band = (i0, i1, colour) => { for (let k = 1; k < S.length; k++) for (const q of [-1, 1]) { const a = S[k - 1], b = S[k], X = across(a), Y2 = across(b), c = colour(S, (a[0] + b[0]) / 2); let p = null;
        for (let i = i0; i <= i1; i++) { const n = [P(a[0], q * X[i][0] * a[1] + a[6], X[i][1], c), P(b[0], q * Y2[i][0] * b[1] + b[6], Y2[i][1], c)]; if (p) quad(p[0], p[1], n[0], n[1]); p = n; } } };
      band(0, 1, () => OUTS); band(1, 3, () => MID); band(3, 4, () => LINE); band(4, 6, side); band(6, 7, () => CAP); band(7, 8, () => PAD);
      for (let k = 1; k < S.length; k++) { const a = S[k - 1], b = S[k], g = S => [P(S[0], -0.9 * S[1] + S[6], S[5], OUTS), P(S[0], 0.9 * S[1] + S[6], S[5], OUTS)]; quad(...g(a), ...g(b)); }                                       // the ground side
      { const e = S[0], X = across(e); for (const [i0, i1, c] of [[0, 1, OUTS], [1, 3, MID], [3, 7, CAP], [7, 8, PAD]]) { let p = null; for (let i = i0; i <= i1; i++) { const n = [P(e[0], -X[i][0] * e[1], X[i][1], c), P(e[0], X[i][0] * e[1], X[i][1], c)]; if (p) quad(p[0], p[1], n[0], n[1]); p = n; } } }          // the back of the heel
      { const e = S[S.length - 1], X = across(e); let p = null; for (let i = 0; i < X.length; i++) { const c = i < 2 ? OUTS : i < 4 ? MID : CAP, n = [P(e[0], -X[i][0] * e[1] + e[6], X[i][1], c), P(e[0], X[i][0] * e[1] + e[6], X[i][1], c)]; if (p) quad(p[0], p[1], n[0], n[1]); p = n; } }                          // the tip
      for (let k = 6; k < S.length; k++) { const a = S[k - 1], b = S[k], c = k > 8 ? CAP : k > 7 ? UP : PAD, row = S => [-1, 0, 1].map(q => P(S[0], q * S[4] + S[6], S[3] + (q ? 0 : 0.0022), c)), p = row(a), n = row(b); quad(p[0], p[1], n[0], n[1]); quad(p[1], p[2], n[1], n[2]); }                          // the top of the foot
      /* tongue, up out of the collar in front of the sock */
      { const T = [[0.030, 0.0485, 0.0125], [0.0265, 0.057, 0.0130], [0.0235, 0.0655, 0.0115]], fr = T.map(([f, h, w]) => [-1, 0, 1].map(q => P(f + (q ? -0.0035 : 0), q * w, h, UP))); for (let i = 1; i < 3; i++) { quad(fr[i - 1][0], fr[i - 1][1], fr[i][0], fr[i][1]); quad(fr[i - 1][1], fr[i - 1][2], fr[i][1], fr[i][2]); } const bk = [-1, 0, 1].map(q => P(0.0185 + (q ? -0.003 : 0), q * 0.0115, 0.064, PAD)); quad(fr[2][0], fr[2][1], bk[0], bk[1]); quad(fr[2][1], fr[2][2], bk[1], bk[2]); }
      /* the padded collar: a soft ring round the sock, higher at the heel and at the tongue */
      { const n = 14, ring = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, ca = Math.cos(t), sa = Math.sin(t), h = 0.0505 + 0.0060 * Math.max(0, -sa) + 0.0030 * Math.max(0, sa), at = (r, dz, c) => { const p = V(A.x + sd * ca * (0.0205 + r), -0.0085 + sa * (0.0305 + r), h + dz), i = put(p, 0, 0, w0, c); ctr.set(i, V(A.x + sd * ca * 0.0205, -0.0085 + sa * 0.0305, h)); return i; }; ring.push([at(0.0040, -0.0045, PAD), at(0.0036, 0.0015, PAD), at(0.0006, 0.0038, PAD), at(-0.0025, 0.0016, IN), at(-0.0035, -0.0050, IN)]); }
        for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; for (let k = 1; k < 5; k++) quad(a[k - 1], b[k - 1], a[k], b[k]); } }
      /* laces: five flat bars over the tongue, each a little crooked */
      const top = f => { const r = pick(S, f); return [r[3], r[4], r[6]]; };
      for (let j = 0; j < 5; j++) { const f = 0.0335 + j * 0.0088, bar = [-1, -0.5, 0, 0.5, 1].map(q => { const f1 = f + q * 0.0022 * (j % 2 ? 1 : -1), [h, t, o] = top(f1), x = q * t * 1.02 + o, z1 = h + 0.0036 - 0.0016 * q * q; return [P(f1 - 0.0019, x, z1 + 0.0007, LACE), P(f1 + 0.0019, x, z1, LACE), P(f1 + 0.0026, x, z1 - 0.0026, LINE)]; }); for (let i = 1; i < 5; i++) { quad(bar[i - 1][0], bar[i][0], bar[i - 1][1], bar[i][1]); quad(bar[i - 1][1], bar[i][1], bar[i - 1][2], bar[i][2]); } }
      for (const q of [-1, 1]) { const a = P(0.0315, q * 0.002, top(0.0315)[0] + 0.0052, LACE), b = P(0.0345, q * 0.0125, top(0.034)[0] + 0.0062, LACE), c = P(0.0395, q * 0.0105, top(0.039)[0] + 0.0046, LACE); idx.push(a, b, c); }                    // the bow
    }
    if (D.dress) D.dress({ put, loft, idx, pos, bw, ctr, rest, BI, shoe, half, FACE, BACK, uH, vv });      // not a pro: people.js cuts his clothes round the same bones
    // normals from the faces, joined where front and back meet
    const nr = new Float32Array(pos.length), key = new Map();
    const weld = Array.from({ length: pos.length / 3 }, (_, i) => { const k = [0, 1, 2].map(c => Math.round(pos[3 * i + c] * 5000)).join() + bw[3 * i] + (col[4 * i + 3] > 0.5 ? "c" + i : ""); if (!key.has(k)) key.set(k, i); return key.get(k); });
    const acc = new Float32Array(pos.length), Cn = new Map();
    for (let t = 0; t < idx.length; t += 3) { const a = P3(idx[t]), n = cross(sub(P3(idx[t + 1]), a), sub(P3(idx[t + 2]), a)); Cn.set(t, n); }
    const mid = i => { const b = BN[bw[3 * i + 2] > 0.5 ? bw[3 * i + 1] : bw[3 * i]], s = b.slice(-1), p = P3(i); if (ctr.has(i)) return sub(p, ctr.get(i)); const L = b === "head" || b === "neck" || b === "belly" || b === "chest" || b === "pelvis" ? [rest.pelvis, V(0, 0, 1)] : b[0] === "t" ? [rest["hip" + s], rest["knee" + s]] : b[0] === "s" ? [rest["knee" + s], rest["ankle" + s]]
        : b[0] === "f" && b[1] === "t" ? [V(rest["ankle" + s].x, -0.04, 0.02), V(rest["ankle" + s].x, 0.1, 0.012)] : b[0] === "u" ? [rest["shoulder" + s], rest["elbow" + s]] : b[0] === "f" ? [rest["elbow" + s], rest["wrist" + s]] : [rest["wrist" + s], rest["tip" + s]];
      const d = sub(L[1], L[0]), t = clamp(dot(sub(p, L[0]), d) / dot(d, d), 0, 1); return sub(p, add(L[0], d, t)); };
    for (const [t, n0] of Cn) { const o = mid(idx[t]), n = dot(n0, o) < 0 ? V(-n0.x, -n0.y, -n0.z) : n0; for (let k = 0; k < 3; k++) { const w = weld[idx[t + k]] * 3; acc[w] += n.x; acc[w + 1] += n.y; acc[w + 2] += n.z; } }
    for (let i = 0; i < weld.length; i++) { const w = weld[i] * 3, l = Math.hypot(acc[w], acc[w + 1], acc[w + 2]) || 1; nr[3 * i] = acc[w] / l; nr[3 * i + 1] = acc[w + 1] / l; nr[3 * i + 2] = acc[w + 2] / l; }
    return { pos: new Float32Array(pos), nr, uv: new Float32Array(uv), bw: new Float32Array(bw), col: new Float32Array(col), mu: new Float32Array(mu), idx: new Uint16Array(idx), rest, range, trunk };
  }
  /* his own shoe where the average colour of the picture is not enough: upper, midsole, outsole, laces. SEEN on gallery-front/back.png, hex by eye (ESTIMATED) */
  const SHOE = { alcaraz: { up: "#26262a", sole: "#d9cfc0" }, fritz: { up: "#202023", sole: "#c9a66e" }, "auger-aliassime": { up: "#222f5e", mid: "#cdb9e0", sole: "#a98cc6", lace: "#c9c6dc" }, kyrgios: { up: "#1f1f22", mid: "#2b2a2c", sole: "#c9824a", lace: "#8a8783" }, nadal: { sole: "#23365f" },
    lehecka: { mid: "#dfe9f3", sole: "#8fb3d6" }, federer: { sole: "#a87b4f" }, medvedev: { sole: "#b08a55" }, shelton: { sole: "#8f9a24" }, "davidovich-fokina": { sole: "#8f9a24" }, tien: { sole: "#b9c244" }, paul: { up: "#efe6d6", sole: "#c9b48c" } };
  const MUS = { del: 0, bic: 1, tri: 2, fore: 3, quad: 4, ham: 5, calf: 6, glu: 7, pec: 16, lat: 18, trap: 20 }, NM = 22, lerpN = (a, c, t) => a + (c - a) * t;   // arms, legs, glutes: + 8 on his left; chest and back: + 1
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; };
  const shadeHex = (h, k) => "#" + rgb(h).slice(0, 3).map(v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (1 - v) * k, 0, 1) * 255).toString(16).padStart(2, "0")).join("");

  /* ---------- WebGL ---------- */
  let gl = null, cv = null, prog = null, loc = null, flat = null, dead = false, CW = 0, CH = 0; const FX = root.SkinFX;                 // skin, sweat and wet cloth (skin-fx.js); without it, plain colours
  const VS = `#version 300 es
  precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec3 w; layout(location=4) in vec4 c; layout(location=5) in vec3 m;
  uniform mat4 B[${BN.length}]; uniform float A[22]; uniform vec3 W; uniform vec4 C0, C1, C2; out vec3 vn; out vec2 vt; out vec4 vc; out vec3 vw; ${FX ? FX.VERT_OUT : ""}
  void main(){ ${FX ? FX.VERT : ""} mat4 M = B[int(w.x)] * (1.0 - w.z) + B[int(w.y)] * w.z; vec3 q = (M * vec4(p + n * m.y * A[int(m.x)], 1.0)).xyz + W * m.z; q.z = max(q.z, C2.w); vn = mat3(M) * n; vt = t; vc = c; vw = q;
    float d = q.y + C0.y; float sx = C0.w * 0.5 * d + (q.x - C0.x) * C1.x, sy = C1.y * d + (C0.z - q.z) * C1.x;            // proj() in index.html, times d
    gl_Position = vec4((sx - C1.z * d) * 2.0 / C2.x - d, -((sy - C1.w * d) * 2.0 / C2.y - d), clamp((d - C2.z) / 1.6, -1.0, 1.0) * d, d); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vn; in vec2 vt; in vec4 vc; in vec3 vw; uniform sampler2D S; uniform vec4 L; uniform vec3 E; uniform vec4 G; out vec4 o; ${FX ? FX.FRAG_IN + FX.FRAG : ""}
  void main(){ vec3 n = normalize(vn), v = normalize(E - vw); if (dot(n, v) < (vc.a > 0.5 ? 0.0 : -0.25)) n = -n; vec3 k = vc.a > 0.5 ? vc.rgb : texture(S, vt).rgb;
    float d = dot(n, normalize(L.xyz)) * 0.5 + 0.5; ${FX ? "if (T.z > 0.5) k = dress(k, d, n, v, normalize(L.xyz), vc.a, G.xy); else" : ""} {
    d = floor(d * 5.0 + 0.5) / 5.0; k *= mix(G.x, G.y, d); }                                                                    // light in pixel-art steps
    float e = dot(n, v); if (e < min(0.17, fwidth(e) * 3.0) && !(vc.a > 0.1 && vc.a < 0.9)) k *= 0.42; o = vec4(k, 1.0); }`;                          // a dark rim, like the drawn figures; from close by it stays a line of about 3 pixels (it was a dark patch at a bent wrist or elbow)
  /* the racket's place in depth, nothing painted: the same projection as VS */
  const VS2 = `#version 300 es
  precision highp float; layout(location=0) in vec3 q; uniform vec4 C0, C1, C2;
  void main(){ float d = q.y + C0.y, sx = C0.w * 0.5 * d + (q.x - C0.x) * C1.x, sy = C1.y * d + (C0.z - q.z) * C1.x; gl_Position = vec4((sx - C1.z * d) * 2.0 / C2.x - d, -((sy - C1.w * d) * 2.0 / C2.y - d), clamp((d - C2.z) / 1.6, -1.0, 1.0) * d, d); }`,
    FS2 = `#version 300 es
  precision mediump float; out vec4 o; void main(){ o = vec4(0.0); }`;
  function init() {
    if (gl || dead) return !!gl;
    try {
      cv = root.document.createElement("canvas"); gl = cv.getContext("webgl2", { alpha: true, stencil: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
      if (!gl) throw new Error("no WebGL2");
      cv.addEventListener("webglcontextlost", e => { e.preventDefault(); gl = null; dead = true; models.clear(); bags.clear(); sprites.clear(); });
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      loc = {}; for (const u of ["B", "C0", "C1", "C2", "S", "L", "E", "G", "A", "W", "K", "NT", "T", "SK"]) loc[u] = gl.getUniformLocation(prog, u);
      gl.useProgram(prog); if (FX) { gl.uniform1i(loc.S, 0); gl.uniform1i(loc.K, 1); gl.uniform1i(loc.NT, 2); gl.activeTexture(gl.TEXTURE2); FX.noise(gl); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.activeTexture(gl.TEXTURE0); } gl.enable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); size(512, 512);
      { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS2)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS2)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); flat = { p, va: gl.createVertexArray(), vb: gl.createBuffer() }; for (const u of ["C0", "C1", "C2"]) flat[u] = gl.getUniformLocation(p, u); gl.bindVertexArray(flat.va); gl.bindBuffer(gl.ARRAY_BUFFER, flat.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
    } catch (e) { dead = true; gl = null; console.warn("[body3d] 2D figures instead:", e.message); }
    return !!gl;
  }
  /* at once as big as a close-up on this screen needs: growing in the middle of one stopped the picture for 0.3 s. The walk-in asks for it before its first frame */
  function room(cam) { if (!init()) return; const h = (cam.BH + 4) * cam.AS; size(Math.min((cam.BW + 4) * cam.AS, h), h); }
  function size(w, h) { if (w <= CW && h <= CH) return; CW = Math.max(CW, Math.ceil(w / 256) * 256); CH = Math.max(CH, Math.ceil(h / 256) * 256); cv.width = CW; cv.height = CH; }
  function upload(mesh, image) {
    const va = gl.createVertexArray(); gl.bindVertexArray(va);
    [[mesh.pos, 3], [mesh.nr, 3], [mesh.uv, 2], [mesh.bw, 3], [mesh.col, 4], [mesh.mu || new Float32Array(mesh.pos.length), 3]].forEach(([a, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
    return { va, tex: texture(image), n: mesh.idx.length, rest: mesh.rest, range: mesh.range, trunk: mesh.trunk, ...(api.keep ? { mesh } : {}), ...(image.fx && FX ? { mask: maskTex(image.fx), sk: image.fx.sk } : {}) };
  }
  function maskTex(m) {                                     // where he is skin, shirt and shorts (skin-fx.js)
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0); return t;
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
    im.then(([f, b]) => { const M = { ...tidy(D), id: P.id, brim: BRIM[P.id], face: FACES[P.id], col: { ...D.col } }, tex = skin(M, f, b, fit); models.set(k, upload(build(M2(M, fit)), tex)); })
      .catch(e => { console.warn("[body3d] " + P.id + ": 2D figure instead:", e.message); });
    return false;
  }
  /* a hand or a ball at his hip can widen one picture's shorts: where front and back disagree by more than 12 px the narrower one counts */
  const tidy = D => { const leg = T => T.map(r => { const o = r.slice(); for (const [p, q] of [[1, 3], [2, 4]]) if (Math.abs(o[p] - o[q]) > 12) o[p] = o[q] = Math.abs(o[p]) < Math.abs(o[q]) ? o[p] : o[q]; return o; }); return { ...D, legR: leg(D.legR), legL: leg(D.legL) }; };
  const M2 = (D, P) => { if (P.outfit3d && P.cap) D.col.cap = P.cap; if (P.outfit3d && P.shoes) { D.kitShoe = P.shoes; } return D; };
  /* His figure, front and back side by side. On a court where he wears another outfit (P.outfit3d), shirt, shorts and cap are re-coloured:
     each pixel keeps how much lighter or darker it was than the cloth, so the folds stay. */
  function skin(D, f, b, P) {
    const c = root.document.createElement("canvas"); c.width = texW(D); c.height = 800; const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(f, 0, 0); g.drawImage(b, D.f[0] + 4, 0);
    const I = g.getImageData(0, 0, c.width, 800), a = I.data, zone = [];
    const rule = (from, to, y0, y1) => { if (to && P.outfit3d) zone.push({ s: rgb(from).map(v => v * 255), t: rgb(to).map(v => v * 255), y0, y1 }); };
    rule(D.col.shirt, P.shirt, 118, D.hem + 30); rule(D.col.shorts, P.shorts, D.hem - 12, 540); if (P.cap) rule(D.col.cap, P.cap, 0, 60); rule(D.col.shoe, P.shoes, 728, 800);
    const sk = rgb(D.col.skin).map(v => v * 255), ch = (r, g2, b2) => { const s = r + g2 + b2 + 30; return [r / s, g2 / s, b2 / s]; }, skc = ch(...sk);
    /* the drawn black outline would smear along his sides: the last pixels of every stretch of body take the colour just inside them */
    const E = 7; for (let y = 0; y < 800; y++) for (let x = 0; x < c.width;) { const at = v => 4 * (y * c.width + v); if (a[at(x) + 3] < 128) { x++; continue; } let e = x; while (e < c.width && a[at(e) + 3] >= 128) e++;
      const n = Math.min(E, (e - x) >> 2); for (let k = 0; k < n; k++) for (const [d, s] of [[x + k, x + n], [e - 1 - k, e - 1 - n]]) { const D1 = at(d), S1 = at(s); a[D1] = a[S1]; a[D1 + 1] = a[S1 + 1]; a[D1 + 2] = a[S1 + 2]; } x = e; }
    /* shaded folds and the armpit's outline on the upper arms: from the side they would read as black patches, so they take that arm's own colour */
    const PW = picW(D), aa = new Uint8ClampedArray(a); const main = a;                         // the arms lie over the shirt in the picture, so they work on a copy of it
    /* a sleeveless shirt: the arm copy has no cloth on the shoulder, or the strap became a dark patch on the arm */
    { const a = aa, C0 = ch(...rgb(D.col.shirt).map(v => v * 255)), L0 = rgb(D.col.shirt).slice(0, 3).reduce((x, y) => x + y) * 255, Ls = sk[0] + sk[1] + sk[2], bare = i => { const L = a[i] + a[i + 1] + a[i + 2], p = ch(a[i], a[i + 1], a[i + 2]); return a[i + 3] > 128 && L > 90 && Math.hypot(p[0] - skc[0], p[1] - skc[1], p[2] - skc[2]) + Math.abs(L - Ls) / 2600 < Math.hypot(p[0] - C0[0], p[1] - C0[1], p[2] - C0[2]) + Math.abs(L - L0) / 2600; };
      [[D.f[1], 1], [D.f[0] + 4 + D.b[1], 3]].forEach(([cx, v]) => { for (const A of [D.armR, D.armL]) { let n = 0, m = 0; for (let y = 186; y < 214; y += 3) { const r = pick(A, y), x = Math.round(cx + (r[v] + r[v + 1]) / 2); for (let g = -9; g <= 9; g += 3) { m++; if (bare(4 * (y * c.width + x + g))) n++; } } if (n < m * 0.8) continue;
        let last = null; for (let y = 214; y >= 148; y--) { const r = pick(A, y), x0 = Math.round(cx + r[v]) - 2, x1 = Math.round(cx + r[v + 1]) + 2, L = []; for (let x = x0; x <= x1; x++) { const i = 4 * (y * c.width + x); if (bare(i)) L.push(i); } if (L.length > 6) last = [0, 1, 2].map(q => L.reduce((t, i) => t + a[i + q], 0) / L.length); if (last) for (let x = x0; x <= x1; x++) { const i = 4 * (y * c.width + x); if (!bare(i)) { for (let q = 0; q < 3; q++) a[i + q] = last[q]; a[i + 3] = 255; } } } } }); }
    { const a = aa; [[D.f[1], 1], [D.f[0] + 4 + D.b[1], 3]].forEach(([cx, v]) => { for (const A of [D.armR, D.armL]) for (let y = 152; y < 300; y++) { const r = pick(A, y), x0 = Math.round(cx + r[v]), x1 = Math.round(cx + r[v + 1]), m = [0, 0, 0]; let n = 0, mx = 0;
      for (let x = x0; x < x1; x++) { const i = 4 * (y * c.width + x); mx = Math.max(mx, a[i] + a[i + 1] + a[i + 2]); } for (let x = x0; x < x1; x++) { const i = 4 * (y * c.width + x), L = a[i] + a[i + 1] + a[i + 2]; if (a[i + 3] > 128 && L > mx * 0.5) { n++; for (let q = 0; q < 3; q++) m[q] += a[i + q]; } }
      if (n) for (let x = x0 - 1; x <= x1; x++) { const i = 4 * (y * c.width + x), L = a[i] + a[i + 1] + a[i + 2]; if (a[i + 3] < 128 || L < mx * 0.5) { for (let q = 0; q < 3; q++) a[i + q] = m[q] / n * 0.94; a[i + 3] = 255; } } } }); }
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
    /* near the face only cloth that hangs together with the shirt below (or the cap above) takes the new colour: a dark beard under the chin and dark brows are not cloth */
    for (const a of [main, aa]) for (const Zn of zone) { const s0 = ch(...Zn.s), L0 = Zn.s[0] + Zn.s[1] + Zn.s[2], W = c.width, cap = Zn.y0 === 0, n = Zn.y1 - Zn.y0; let was = null;
      for (let r = 0; r < n; r++) { const y = cap ? r : Zn.y1 - 1 - r, hit = new Uint8Array(W), joined = was && (cap ? y > 34 : Zn.y0 === 118 && y < 165); for (let x = 0; x < W; x++) { const i = 4 * (y * W + x); if (a[i + 3] < 100) continue;
        if (Zn.y0 === 118 && y >= D.hem + 4) { const d = C => Math.hypot(a[i] - C[0], a[i + 1] - C[1], a[i + 2] - C[2]); if (d(cs[1]) <= d(Zn.s) + 25) continue; }        // a low corner of the shirt hangs over the shorts
        const L = a[i] + a[i + 1] + a[i + 2], q2 = ch(a[i], a[i + 1], a[i + 2]), dS = Math.hypot(q2[0] - s0[0], q2[1] - s0[1], q2[2] - s0[2]) + Math.abs(L - L0) / 1800, dK = Math.hypot(q2[0] - skc[0], q2[1] - skc[1], q2[2] - skc[2]) + (L < 150 ? 0.12 : 0);
        if (dS <= dK) hit[x] = 1; }
        if (joined) { const ok = x => hit[x] === 1 && (was[x - 1] || was[x] || was[x + 1]); for (let x = 0; x < W; x++) if (ok(x)) hit[x] = 2; for (let x = 1; x < W; x++) if (hit[x] === 1 && hit[x - 1] === 2) hit[x] = 2; for (let x = W - 2; x >= 0; x--) if (hit[x] === 1 && hit[x + 1] === 2) hit[x] = 2; for (let x = 0; x < W; x++) hit[x] = hit[x] === 2 ? 1 : 0; }
        was = hit; for (let x = 0; x < W; x++) if (hit[x]) { const i = 4 * (y * W + x), dl = (a[i] + a[i + 1] + a[i + 2] - L0) / 3 * 0.75; for (let k = 0; k < 3; k++) a[i + k] = clamp(Zn.t[k] + dl, 0, 255); } } }
    if (P.outfit3d) [P.shirt, P.shorts].forEach((v, k) => { if (v) cs[k] = rgb(v).map(q => q * 255); });      // from here on the cloth has this court's colours
    /* the black outline of the collar and the shoulders would be a smudge from the side: it takes the shirt's colour */
    { const C0 = cs[0], CL = C0[0] + C0[1] + C0[2]; [D.f[1], D.f[0] + 4 + D.b[1]].forEach(cx => { for (let y = 124; y < 176; y++) for (let k = 28; k < 96; k++) for (const sd of [-1, 1]) { const i = 4 * (y * c.width + Math.round(cx) + sd * k), L = a[i] + a[i + 1] + a[i + 2]; if (a[i + 3] < 128 || L < Math.min(CL * 0.42, 130)) { for (let q = 0; q < 3; q++) a[i + q] = C0[q] * 0.82; a[i + 3] = 255; } } }); }
    /* SIDES: where the front and the back picture meet (torso, arms, legs) both fade to one shared colour, so no seam and no stripes; dark outline pixels don't count */
    for (const a of [main, aa]) for (let y = 0; y < 800; y++) for (let x = 0; x < PW;) { const at = v => 4 * (y * c.width + v); if (a[at(x) + 3] >= 128) { x++; continue; } let e = x; while (e < PW && a[at(e) + 3] < 128) e++;      // nothing is see-through: a gap takes the colour beside it
      for (let v = x; v < e; v++) { const q = v - x < e - v ? (x ? x - 1 : e) : (e < PW ? e : x - 1); if (q < 0 || q >= PW) continue; const D1 = at(v), S1 = at(q); a[D1] = a[S1]; a[D1 + 1] = a[S1 + 1]; a[D1 + 2] = a[S1 + 2]; } x = e; }
    const tint = new Uint8ClampedArray(4), near0 = (M, n) => { for (let w = 0; w < 3; w++) tint[w] = M[w] / n; return skinny(0, tint); }, yoke = (() => { const L = []; for (const c0 of [D.f[1], D.f[0] + 4 + D.b[1]]) for (let y = 172; y < 190; y += 2) for (let k = -42; k <= 42; k += 3) { const i = 4 * (y * c.width + Math.round(c0 + k)); if (a[i + 3] > 128) L.push([a[i], a[i + 1], a[i + 2]]); } L.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); return L[Math.floor(L.length * 0.55)] || cs[0]; })(), sh0 = yoke.map(v => v * 0.95),      // yoke: the shirt's colour across the shoulders (a shirt can fade from light to dark)
      skinny = (i, a = main) => { const p = ch(a[i], a[i + 1], a[i + 2]), c0 = ch(...cs[0]); return Math.hypot(p[0] - skc[0], p[1] - skc[1], p[2] - skc[2]) + Math.abs(a[i] + a[i + 1] + a[i + 2] - sk[0] - sk[1] - sk[2]) / 2600 < Math.hypot(p[0] - c0[0], p[1] - c0[1], p[2] - c0[2]) + Math.abs(a[i] + a[i + 1] + a[i + 2] - cs[0][0] - cs[0][1] - cs[0][2]) / 2600; };
    /* THE COLLAR in front: from the shoulder inward the first real skin is the edge of the shirt. One smooth line with a rib, no stripes where the drawn outline was. */
    { const fx = D.f[1], at = (y, sd, k) => 4 * (y * c.width + Math.round(fx - sd * k)); D.trapSkin = [false, false]; for (const sd of [-1, 1]) { const B = [], R = [], skinE = []; for (let y = 122; y <= 153; y++) { const r = pick(D.torso, y), l = Math.round(sd > 0 ? r[2] - 3 : -r[1] - 3); R.push(l); let b = 0; for (let k = l; k > 3; k--) if ([0, 1, 2, 3].every(g => skinny(at(y, sd, k - g)))) { b = k; break; } B.push(b); skinE.push(b >= l - 3); }
        if (skinE.slice(14, 30).filter(Boolean).length > 8) { D.trapSkin[sd > 0 ? 1 : 0] = true; continue; }                             // a narrow strap: his shoulder is bare up to the neck
        for (let j = 1; j < B.length; j++) B[j] = Math.min(B[j], B[j - 1]); const S = B.map((_, j) => { let v = 0, n = 0; for (let g = -3; g <= 3; g++) if (B[j + g] != null) { v += B[j + g]; n++; } return v / n; });
        for (let j = 0; j < B.length; j++) { const y = 122 + j, b = Math.round(S[j]); for (let k = b + 1; k <= R[j] + 5; k++) { const i = at(y, sd, k), rib = k <= b + 3, L = a[i] + a[i + 1] + a[i + 2]; if (rib || skinny(i) || L < (yoke[0] + yoke[1] + yoke[2]) * 0.62) for (let q = 0; q < 3; q++) a[i + q] = yoke[q] * (rib ? 0.80 : 0.96); }
          if (b > 9) for (let k = b; k > b - 5; k--) { const i = at(y, sd, k), s = at(y, sd, b - 7); if (!skinny(i)) for (let q = 0; q < 3; q++) a[i + q] = a[s + q]; } } } }
    /* THE COLLAR from behind: a shirt closes round the neck there, so skin beside it in the back picture is cloth (not for a sleeveless top, which shows his shoulders) */
    { const cx = D.f[0] + 4 + D.b[1], n0 = headRow(D).NW + 12; let bare = 0, n = 0; for (let y = 148; y < 160; y += 2) for (const sd of [-1, 1]) for (let k = n0; k < n0 + 16; k += 3) { n++; if (skinny(4 * (y * c.width + Math.round(cx + sd * k)))) bare++; } D.bareTop = bare > n * 0.4;
      /* THE HEM of the shirt is not level in the pictures: just above it, shorts beside the shirt would smear along his side, so the shirt runs down over them */
      const dC = (i, C) => Math.abs(a[i] - C[0]) + Math.abs(a[i + 1] - C[1]) + Math.abs(a[i + 2] - C[2]), apart = Math.abs(cs[0][0] - cs[1][0]) + Math.abs(cs[0][1] - cs[1][1]) + Math.abs(cs[0][2] - cs[1][2]) > 90;
      if (apart) for (const c0 of [D.f[1], cx]) for (let k = -100; k <= 100; k++) { const at = y => 4 * (y * c.width + Math.round(c0 + k)); let y0 = D.hem - 40; while (y0 <= D.hem && !(dC(at(y0), cs[1]) < dC(at(y0), cs[0]) * 0.8)) y0++; if (y0 > D.hem) continue; let src = y0 - 6; for (let g = 0; g < 12 && dC(at(src), cs[0]) > 210; g++) src--;
        for (let y = Math.max(src, y0 - 5); y <= D.hem + 1; y++) for (let q = 0; q < 3; q++) a[at(y) + q] = a[at(src - (y - src) % 9) + q]; }
      if (!D.bareTop) for (let y = 124; y < 142; y++) for (let k = -64; k <= 64; k++) { const i = 4 * (y * c.width + Math.round(cx + k)); if (y < 128 || skinny(i) || a[i] + a[i + 1] + a[i + 2] < Math.min(120, (cs[0][0] + cs[0][1] + cs[0][2]) * 0.5)) { const e = y < 127 ? 0.80 : 0.93; for (let q = 0; q < 3; q++) a[i + q] = cs[0][q] * e; } } }
    [[main, D.torso, 124, 235, 26], [main, D.torso, 236, D.hem - 1, 16], [main, D.torso, D.hem, 466, 16], [aa, D.armR, 152, 408, 9], [aa, D.armL, 152, 408, 9], [main, D.legR, D.hem + 4, 752, 12], [main, D.legL, D.hem + 4, 752, 12]].forEach(([a, T, y0, y1, wd]) => { const X0 = [D.f[1], D.f[0] + 4 + D.b[1]], cw = c.width;
      const lim = (y, v, q) => { const r = pick(T, y), c0 = r[v ? 3 : 1], c1 = r[v ? 4 : 2], h = Math.max(1, (c1 - c0) / 2 - 3), m = (c0 + c1) / 2; return [m + (q ? h : -h), q ? -1 : 1, h]; }, at = (y, v, xr) => 4 * (y * cw + Math.round(v ? X0[1] + xr : X0[0] - xr));
      for (const q of [0, 1]) { const E = []; for (let y = y0; y <= y1; y++) { const two = [], mids = []; for (const v of [0, 1]) { const [e, d, h] = lim(y, v, q); const ref = [0, 0, 0], N0 = [-0.3, -0.15, 0, 0.15, 0.3].map(g => at(y, v, e + d * h * (1 + g))).sort((m, n) => a[m] + a[m + 1] + a[m + 2] - a[n] - a[n + 1] - a[n + 2])[3]; for (let w = 0; w < 3; w++) ref[w] = a[N0 + w]; if (!skinny(N0, a)) mids.push(ref.map(v => v * 0.96));
            const L = []; for (let k = 1; k < Math.min(wd + 8, h); k++) { const i = at(y, v, e + d * k); if (a[i + 3] > 128) L.push([Math.hypot(a[i] - ref[0], a[i + 1] - ref[1], a[i + 2] - ref[2]), i]); } L.sort((m, n) => m[0] - n[0]);
            const S = L.slice(0, Math.max(1, L.length >> 1)), m = [0, 0, 0]; if (S.length) { S.forEach(([, i]) => { for (let n = 0; n < 3; n++) m[n] += a[i + n] / S.length; }); two.push(m); } }
          E.push(T === D.torso && y < 152 ? sh0 : T === D.torso && y < 208 ? (mids.length ? mids[0].map((v, w) => (v + mids[mids.length - 1][w]) / 2) : sh0) :      // beside the shoulder the picture shows his arm: there the shirt takes its own colour
             !two.length ? E[E.length - 1] || null : two.length < 2 || Math.hypot(two[0][0] - two[1][0], two[0][1] - two[1][1], two[0][2] - two[1][2]) > 80 ? two[0] : two[0].map((v, w) => (v + two[1][w]) / 2)); }
        for (let y = y0; y <= y1; y++) { const M = [0, 0, 0]; let n = 0; for (let g = -1; g <= 1; g++) { const m = E[y - y0 + g]; if (m) { n++; for (let w = 0; w < 3; w++) M[w] += m[w]; } } if (!n) continue; let skinE = null; const top = v => T === D.torso && y < 208 && (v || y >= 154);                                                            // the edge of a sleeve stays sharp: cloth never fades into skin
          for (const v of [0, 1]) { const [e, d, h] = lim(y, v, q), W = Math.min(wd, h * 0.8); if (top(v)) { let g = Math.round(h * 0.75); while (g > 0 && !skinny(at(y, v, e + d * g))) g--; for (let k = -6; k <= g; k++) { const i = at(y, v, e + d * k); for (let w = 0; w < 3; w++) a[i + w] = M[w] / n; } }
            for (let k = -4; k < W; k++) { const i = at(y, v, e + d * k), t = k < 1 ? 1 : 1 - sm((k - 1) / (W - 1)); if (T === D.torso && y < 154 && !v) continue; if (a === aa && y < 312 && k > 1 && (skinE == null ? skinE = near0(M, n) : skinE) !== skinny(i, aa)) continue; for (let w = 0; w < 3; w++) a[i + w] = a[i + w] * (1 - t) + M[w] / n * t; a[i + 3] = 255; } } } } });
    /* FOLDS: the sides are in neither picture, so they were one flat colour. A side seam, and soft folds that fall from the armpit to the hem and from the hip to the
       hem of the shorts. u = pixels from the seam, + toward his front (GAME-DESIGN, a little different for everyone). */
    { const X0 = [D.f[1], D.f[0] + 4 + D.b[1]], sd0 = [...D.id].reduce((v, q) => (v * 31 + q.charCodeAt(0)) % 997, 7), h1 = n => { const v = Math.sin((sd0 + n) * 12.9898) * 43758.5453; return v - Math.floor(v); };
      const drape = (T, y0, y1, R, q, L, near) => { const F = Array.from({ length: L }, (_, j) => ({ a: (j - (L - 1) / 2) * R * 0.62 / L * 2 + (h1(j + q * 7) - 0.5) * 8, b: (h1(j + 20 + q * 7) - 0.5) * 16, s: 0.5 + h1(j + 40), w: 3.2 + 2.4 * h1(j + 60), t0: 0.05 + 0.35 * h1(j + 80) }));
        for (let y = Math.round(y0); y <= y1; y++) { const t = (y - y0) / (y1 - y0), r = pick(T, y); for (const v of [0, 1]) { const c0 = r[v ? 3 : 1], c1 = r[v ? 4 : 2], e = q ? c1 - 3 : c0 + 3, d = q ? -1 : 1; for (let k = -4; k < R; k++) { const i = 4 * (y * c.width + Math.round(v ? X0[1] + e + d * k : X0[0] - e - d * k)); if (near && Math.abs(a[i] - near[0]) + Math.abs(a[i + 1] - near[1]) + Math.abs(a[i + 2] - near[2]) > 190) continue;
          const u = (v ? -1 : 1) * Math.max(0, k), out = 1 - sm((k - R * 0.45) / (R * 0.55)); let m = Math.abs(u) < 1.2 ? -0.13 : Math.abs(u) < 2.6 ? 0.05 : 0; for (const f of F) { const x = u - (f.a * (0.25 + 0.75 * t) + f.b * Math.sin(t * 2.6)), g = sm((t - f.t0) / 0.2) * f.s; m += g * (0.15 * Math.exp(-(((x + f.w * 0.8) / f.w) ** 2)) - 0.21 * Math.exp(-((x / f.w) ** 2))); }
          m -= 0.10 * Math.exp(-(((y - y0) / 16) ** 2)); const lift = m > 0 ? 26 * m : 0; for (let w = 0; w < 3; w++) a[i + w] = clamp(a[i + w] * (1 + m * out) + lift * out, 0, 255); } } } };
      for (const q of [0, 1]) drape(D.torso, 212, D.hem - 2, 44, q, 4, null); drape(D.legR, D.hem + 18, 505, 30, 1, 3, cs[1]); drape(D.legL, D.hem + 18, 505, 30, 0, 3, cs[1]); }
    unroll(D, a, c.width); groom(D, a, c.width, P);
    { const L = []; for (let y = 418; y < 446; y++) { const r = pick(D.armR, y), hc = D.f[1] - (r[1] + r[2]) / 2; for (let k = -5; k <= 5; k++) { const i = 4 * (y * c.width + Math.round(hc + k)); if (a[i + 3] > 128) L.push([a[i], a[i + 1], a[i + 2]]); } }
      L.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); const m = L.slice(L.length >> 2, (L.length * 3) >> 2); if (m.length) D.col.hand = "#" + [0, 1, 2].map(q => Math.round(m.reduce((v, p) => v + p[q], 0) / m.length).toString(16).padStart(2, "0")).join(""); }   // his hand
    { const m = [0, 0, 0]; let n = 0; const y0 = Math.round((D.face[1] * 2 + D.face[2]) / 3), y1 = D.face[2]; for (let y = y0; y <= y1; y++) for (const k of [-30, -27, -24, 24, 27, 30]) { const i = 4 * (y * c.width + Math.round(D.f[1]) + k); for (let q = 0; q < 3; q++) m[q] += a[i + q]; n++; }
      D.col.face = "#" + m.map(v => Math.round(v / n).toString(16).padStart(2, "0")).join(""); }                                // his cheek: the ears take it
    g.putImageData(I, 0, 0); { const A = new root.ImageData(aa, c.width, 800); g.putImageData(A, armX(D), 0, 0, 0, PW, 800); }
    if (FX) { const to = h => rgb(h).slice(0, 3).map(v => v * 255), fc = to(D.col.face); c.fx = FX.mask({ a, aa, W: c.width, ax: armX(D), pw: PW, hem: D.hem, hx: PW + 4, headW: HEADW, lab: D.hair && D.hair.lab, skin: sk, face: fc, shirt: cs[0], shorts: cs[1], arms: y => [[D.f[1], 1], [D.f[0] + 4 + D.b[1], 3]].flatMap(([cx, v]) => [D.armR, D.armL].map(A => { const r = pick(A, y); return [Math.round(cx + r[v]), Math.round(cx + r[v + 1])]; })) }); c.fx.sk = to(D.col.hand || D.col.skin).map(v => v / 255); }
    return c;
  }
  /* COSTUME: everyone who is not a pro. His body, face and clothes come from people.js (kit.who is one of its CAST); one mesh for each person and kit. */
  function drop(who, keep = []) { const stay = keep.filter(Boolean).map(costKey); for (const [key, m] of models) if (key[0] === "@" && who.includes(key.slice(1).split("|")[0]) && !stay.includes(key)) { if (m.va) { gl.deleteTexture(m.tex); if (m.mask) gl.deleteTexture(m.mask); gl.deleteVertexArray(m.va); } models.delete(key); } }      // people nobody will see again (the walk-in's guests, once the match runs): their memory goes back
  const costKey = k => "@" + (k.key || (k.key = root.People.keyOf(k)));
  function costume(k, made) {                                                                  // made: his model, when People.warm() has it ready
    if (!root.People || !k.who) return null; const key = costKey(k); let m = models.get(key); if (m) return m; if (!init()) return null;
    const q = made || root.People.model(k); m = upload(build(q.D), q.canvas); models.set(key, m); return m;
  }

  /* ---------- posing: rest bone -> world bone ---------- */
  const mats = new Float32Array(BN.length * 16);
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
    setM(n, a0, r0, d0, f0, A, r1, d1, f1, k, s, k); return { r: r1, d: d1, f: f1, r0, d0, f0, s, k, a0, A };
  }
  /* the same bone turned about its own length by a (rad) */
  const twist = (n, T, a) => { const c = Math.cos(a), q = Math.sin(a), r = add(V(T.r.x * c, T.r.y * c, T.r.z * c), T.f, -q), f = add(V(T.f.x * c, T.f.y * c, T.f.z * c), T.r, q); setM(n, T.a0, T.r0, T.d0, T.f0, T.A, r, T.d, f, T.k, T.s, T.k); };
  /* MOMENTUM: what each body remembers between frames (his own clock, opt.t). Springs and muscle rates: GAME-DESIGN, set against Sinner's
     slow motion (datasets/players/sinner/style.json): the head settles in ~0.25 s, a muscle fires in ~0.05 s and lets go in ~0.16 s. */
  const shut = { R: "h2", L: "h2" };
  const live = new Map(), act = new Float32Array(NM), want = new Float32Array(NM), sway = V(0, 0, 0), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const HEAD = { w: 15, yaw: 1.22, up: 0.95, down: -0.85, max: 11 };                                                            // spring (1/s); how far the neck turns from the chest (70°), up 54°, down 49°; never faster than 630°/s
  function memory(key, t) {
    if (key == null || t == null) return { dt: 0, fresh: true }; let m = live.get(key); if (!m) live.set(key, m = { A: new Float32Array(NM), t: -9 });
    m.dt = t - m.t; m.fresh = m.dt < 0 || m.dt > 0.25; m.t = t; return m;
  }
  /* the hand round a handle: its axes for this racket and forearm, and off = from the wrist to the middle of the handle in the palm (x H). was = the last roll, for strokes, dt = since then.
     The roll is always an angle away from a direction that exists, never the direction of something that can shrink to nothing: that flipped the hand over in one frame. */
  function gripOf(s, rk, fo, was, dt) {
    const q = norm(rk.u), right = s === "R" ? 1 : -1, cg = Math.cos(GRIP), sg = Math.sin(GRIP), pm1 = add(V(rk.n.x * 0.7071, rk.n.y * 0.7071, rk.n.z * 0.7071), cross(q, rk.n), -0.7071 * right), pp = cross(pm1, q), pn = V(pp.x * right, pp.y * right, pp.z * right);
    const fp = add(fo, q, -dot(fo, q)), w0 = was && !rk.palm ? add(was, q, -dot(was, q)) : pn, b0 = norm(w0, pn), b1 = cross(q, b0), y = dot(fp, b1), x = dot(fp, b0);
    const a = rk.palm ? 1.25 * Math.tanh(1.3 * y) : was ? clamp(Math.atan2(y, x) * Math.min(1, len(fp) * 1.6) * (1 - Math.exp(-dt / 0.05)), -24 * dt, 24 * dt) : len(fp) > 0.05 ? Math.atan2(y, x) : 0;
    const P = add(V(b0.x * Math.cos(a), b0.y * Math.cos(a), b0.z * Math.cos(a)), b1, Math.sin(a)), pc = cross(q, P);
    const dn = add(V(q.x * sg, q.y * sg, q.z * sg), P, cg), th = add(V(q.x * cg, q.y * cg, q.z * cg), P, -sg), pm = V(pc.x * right, pc.y * right, pc.z * right); return { th, dn, pm, P, off: add(V(dn.x * 0.043, dn.y * 0.043, dn.z * 0.043), pm, 0.0165) };
  }
  /* thumb and forefinger on a string: the hand's axes as asked for, and off = from the wrist to where the two tips meet (PINCH: along the hand, toward the thumb, out of the palm, x H) */
  const PINCH = [0.0622, 0.0190, 0.0385];
  function pinchOf(s, pin) { const k = s === "R" ? 1 : -1, dn = norm(pin.dn), pm = norm(add(pin.pm, dn, -dot(pin.pm, dn))), c = cross(dn, pm), th = V(c.x * k, c.y * k, c.z * k); return { dn, pm, th, off: add(add(V(dn.x * PINCH[0], dn.y * PINCH[0], dn.z * PINCH[0]), th, PINCH[1]), pm, PINCH[2]) }; }
  function pose(R, J, H, look, M, calm, rk) {
    const P = frameOf(sub(J.hipR, J.hipL), sub(J.chest, J.pelvis)), C = frameOf(sub(J.shoulderR, J.shoulderL), sub(J.chest, J.pelvis)), tr = len(sub(J.chest, J.pelvis)) / (R.chest.z - R.pelvis.z), dt = M.dt;
    setM("pelvis", R.pelvis, X, Z, Y, J.pelvis, P.r, P.u, P.f, H, tr, H);
    const breath = M.t != null && !M.fresh ? Math.sin(M.t * 1.9) : 0, cw = clamp(len(sub(J.shoulderR, J.shoulderL)) / Math.abs(R.shoulderR.x - R.shoulderL.x) / H, 0.88, 1.06) * H; setM("chest", R.chest, X, Z, Y, J.chest, C.r, C.u, C.f, cw, tr, H * (1 + 0.02 * breath));
    const bt = (R.belly.z - R.pelvis.z) / (R.chest.z - R.pelvis.z), B = frameOf(add(P.r, C.r), C.u); setM("belly", R.belly, X, Z, Y, lerp(J.pelvis, J.chest, bt), B.r, B.u, B.f, (H + cw) / 2, tr, H);   // the waist takes half the twist
    /* THE BAG hangs from the strap on the shoulder and leans on his shoulder blades and his seat, so it turns half with the chest and half with the hips; it swings after them like something
       heavy on a strap (a soft spring: 1.3 swings a second, GAME-DESIGN), 2 to 4 cm at its lower end when he walks */
    { const tw = Math.atan2(dot(cross(P.r, C.r), C.u), dot(P.r, C.r)), g0 = -0.30 * clamp(tw, -0.6, 0.6), b = M.bag || (M.bag = { a: g0, v: 0 }), F = frameOf(add(P.r, C.r), C.u); if (M.fresh || !(dt > 0)) { if (M.fresh) { b.a = g0; b.v = 0; } } else for (let n = Math.ceil(dt / 0.012), h = dt / n; n > 0; n--) { b.v += (66 * (g0 - b.a) - 5.5 * b.v) * h; b.a += b.v * h; }
      const c = Math.cos(b.a), q = Math.sin(b.a), r = add(V(F.r.x * c, F.r.y * c, F.r.z * c), F.u, q), u = add(V(F.u.x * c, F.u.y * c, F.u.z * c), F.r, -q); for (const [n, sd] of [["bagR", 1], ["bagL", -1]]) setM(n, V(sd * BAG.x, 0, BAG.z), X, Z, Y, add(add(J.chest, C.r, sd * BAG.x * cw), C.u, (BAG.z - R.chest.z) * H * tr), r, u, F.f, H, H, H); }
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
      const q = sub(R["shoulder" + s], R.chest), rise = clamp((dot(sub(el0, sh0), C.u) / (len(sub(el0, sh0)) || 1) + 0.2) * 0.05, 0, 0.045), sh1 = add(add(add(J.chest, C.r, q.x * cw), C.f, q.y * H), C.u, (q.z + rise) * H),   // the collarbone lifts with a raised arm
        fold = len(sub(wr0, sh0)) / H, sh = lerp(sh1, sh0, 0.92 * (1 - sm((fold - 0.11) / 0.10)));      // a hand at his own shoulder: the shoulder goes where the game has it, or the few centimetres between them threw the elbow to the other side in one frame (Kyrgios, Paul)
      /* his own shoulder can sit a few centimetres nearer the hand than the game's: a straight arm then had slack, and the elbow buckled out to whichever side (Dec 21). The arm takes up to 8 % of it in. */
      const fit = clamp(len(sub(hd, sh)) / (len(sub(hd, sh0)) || 1), 0.92, 1.03), l1 = len(sub(el0, sh0)) * fit, lw = len(sub(wr0, el0)) * fit, l2 = lw + len(sub(hd, wr0)) * fit, hang = !g && hd.z < J.pelvis.z + 0.02 * H, pole0 = hang ? add(V(-C.f.x, -C.f.y, -C.f.z), C.r, out.x * 0.35) : calm ? add(V((el0.x - (sh0.x + hd.x) / 2) * (1 - calm), (el0.y - (sh0.y + hd.y) / 2) * (1 - calm), (el0.z - (sh0.z + hd.z) / 2) * (1 - calm)), add(V(-C.f.x - C.u.x * 0.8, -C.f.y - C.u.y * 0.8, -C.f.z - C.u.z * 0.8), C.r, out.x * 0.3), 0.15 * H * calm) : sub(add(el0, sub(sh, sh0), 0.6), sh);      // aim for the game's own elbow, not for a side of the shoulder-to-hand line: folded, that line is 10 cm long and points anywhere
      /* THE ELBOW KEEPS ITS SIDE: where the arm is straight its side means nothing, so it stays where it was; bent, it turns no faster than an elbow moves (7 m/s round the line) */
      const pole = (() => { const n = norm(sub(hd, sh)), v = add(pole0, n, -dot(pole0, n)), l = len(v), was = !M.fresh && M.po && M.po[s]; let o = norm(v, X); if (was) { const b0 = norm(add(was, n, -dot(was, n)), o), b1 = cross(n, b0), a = Math.atan2(dot(o, b1), dot(o, b0)), dd = len(sub(hd, sh)) || 1e-6, xx = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), rad = Math.sqrt(Math.max(0, l1 * l1 - xx * xx)), top = clamp(7 / Math.max(rad, 0.02), 16, 60) * dt,      // a nearly straight arm may turn its elbow quickly: it hardly moves
          k = clamp(a * (1 - Math.exp(-dt / 0.02)) * (hang || calm ? 1 : clamp(l / (0.02 * H), 0, 1)), -top, top); o = add(V(b0.x * Math.cos(k), b0.y * Math.cos(k), b0.z * Math.cos(k)), b1, Math.sin(k)); } (M.po = M.po || {})[s] = o; return o; })();
      let K = ik(sh, hd, l1, l2, pole), el = K.mid, wr = lerp(el, K.end, lw / l2);
      /* A HAND ROUND A HANDLE (Dec 21): the racket is where the game has it, so the hand is built round the handle and the forearm goes to THAT wrist. The hand
         may roll round the handle: it takes the roll that bends the wrist least, and near the line of the forearm the way the strings face decides (rk.palm). */
      const HF = R["hf" + s], on = g && rk && (rk.hand === s ? rk.at : rk.hand2 === s ? rk.at2 : null), pin = !g && rk && rk.pin && rk.pin.hand === s ? rk.pin : null, touch = pin || (on != null && on !== false), kg = M["g" + s] = M.fresh || M["g" + s] == null ? (touch ? 1 : 0) : clamp(M["g" + s] + (touch ? 1 : -1) * dt / 0.12, 0, 1); let G = null;
      if (touch) { const c = pin ? pin.p : add(rk.g, rk.u, on), e = sm(kg);
        for (let it = 0; it < 3; it++) { G = pin ? pinchOf(s, pin) : gripOf(s, rk, norm(sub(wr, el)), M.p && M.p[s], dt); const wt = sub(c, V(G.off.x * H, G.off.y * H, G.off.z * H)); K = ik(sh, lerp(lerp(el0, hd, lw / l2), wt, e), l1, lw, pole); el = K.mid; wr = K.end; }
        (M.p = M.p || {})[s] = G.P || null; } else if (M.p) M.p[s] = null;
      /* the elbow is a hinge: the biceps looks where the forearm folds to, and the forearm and hand follow that frame */
      const up = norm(sub(el, sh)), fo = norm(sub(wr, el)), T0 = limb("ua" + s, R["shoulder" + s], R["elbow" + s], sh, el, C, out, H, 0, fo), dn = V(0, 0, -1), Af = { f: T0.f, u: V(-T0.d.x, -T0.d.y, -T0.d.z) }; Af.r = cross(Af.f, Af.u);
      const T1 = limb("fa" + s, R["elbow" + s], R["wrist" + s], el, wr, Af, dn, H), Ah = { f: T1.f, u: V(-T1.d.x, -T1.d.y, -T1.d.z) }; Ah.r = cross(Ah.f, Ah.u);
      /* the hand's own frame: round the handle, or its rest way on the forearm (a palm the game asks for turns it: the toss, J.palm) */
      const onF = v => { const a = dot(v, T1.r0), b = dot(v, T1.d0), d = dot(v, T1.f0); return V(T1.r.x * a + T1.d.x * b + T1.f.x * d, T1.r.y * a + T1.d.y * b + T1.f.y * d, T1.r.z * a + T1.d.z * b + T1.f.z * d); }, hd1 = norm(J["aim" + s] ? J["aim" + s] : g ? fo : add(add(fo, T1.f, 0.16), Z, -0.22)), th1 = swing(fo, hd1, onF(HF.th)); let hf = { dn: hd1, th: norm(add(th1, hd1, -dot(th1, hd1))) };
      const side = th => { const c = cross(th, hf.dn), k = s === "R" ? 1 : -1; return V(c.x * k, c.y * k, c.z * k); }; hf.pm = side(hf.th);
      { const p = J["palm" + s], w = p ? p.w : 0; if (w > 0) { const a = add(hf.pm, sub(p, hf.pm), w), pm = norm(add(a, hf.dn, -dot(a, hf.dn)), hf.pm), c = cross(hf.dn, pm), k = s === "R" ? 1 : -1; hf = { dn: hf.dn, pm, th: V(c.x * k, c.y * k, c.z * k) }; } }
      if (G) { const e = sm(kg), d = norm(lerp(hf.dn, G.dn, e)), t = lerp(hf.th, G.th, e), th = norm(add(t, d, -dot(t, d)), G.th); hf = { dn: d, th }; hf.pm = side(th); }
      /* a free hand rolls no faster than a forearm can: it keeps the way it faced and turns toward the way it wants to */
      if (!G && M.free && M.free[s] && !M.fresh) { const q = hf.dn, a = M.free[s], b0 = norm(swing(a.dn, q, a.th)), c0 = norm(add(b0, q, -dot(b0, q)), hf.th), b1 = cross(q, c0), z = Math.atan2(dot(hf.th, b1), dot(hf.th, c0)), k = clamp(z * (1 - Math.exp(-dt / 0.06)), -16 * dt, 16 * dt); hf.th = add(V(c0.x * Math.cos(k), c0.y * Math.cos(k), c0.z * Math.cos(k)), b1, Math.sin(k)); hf.pm = side(hf.th); }
      (M.free = M.free || {})[s] = { dn: hf.dn, th: hf.th };
      (M.hf = M.hf || {})[s] = { wr, el, dn: hf.dn, pm: hf.pm, held: !!G };      // read by Bench.handCheck
      setM("ha" + s, R["wrist" + s], HF.th, HF.dn, HF.pm, wr, hf.th, hf.dn, hf.pm, H, H, H);
      /* PRONATION: the radius rolls over the ulna, so the turn of the hand spreads along the forearm: a third at the elbow, nearly all of it at the wrist */
      { const a = onF(HF.th), t = swing(hf.dn, fo, hf.th), n0 = norm(add(a, fo, -dot(a, fo))), n1 = norm(add(t, fo, -dot(t, fo)), n0); let tw = Math.atan2(dot(cross(n0, n1), fo), dot(n0, n1)); const was = M["tw" + s]; if (!M.fresh && was != null) { while (tw - was > Math.PI) tw -= 2 * Math.PI; while (was - tw > Math.PI) tw += 2 * Math.PI; if (Math.abs(tw) > 4) tw = wrap(tw); } M["tw" + s] = tw; M["bend" + s] = Math.acos(clamp(dot(hf.dn, fo), -1, 1));
        const t2 = 2.2 * Math.tanh(tw / 2.2); twist("fa" + s, T1, 0.34 * t2); twist("fw" + s, T1, 0.92 * t2); }
      { const c = J["curl" + s] != null ? J["curl" + s] : g ? 1 : 0.30 + 0.12 * clamp(len(sub(hd, M["h" + s] || hd)) / (dt || 1) / 6, 0, 1), was = M["c" + s]; M["c" + s] = M.fresh || was == null ? c : was + (c - was) * (1 - Math.exp(-dt / 0.035)); if (dt > 0 || M.fresh) M["h" + s] = V(hd.x, hd.y, hd.z); shut[s] = pin ? "p" : G ? "g" : "h" + Math.round(clamp(M["c" + s], 0, 1) * SHUT); }      // a running hand closes a little, a hand at rest hangs half open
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

  /* THE RACKET BAG lies ON his back and its strap follows HIS chest (Dec 30: it floated 10 cm behind him on a stiff bar). A plane is laid from the shoulder to the other hip and his own
     trunk is cut with it: a tight strap is the outline of that cut (hull), front and shoulder and hip, and the flat side of the bag rests on the same outline behind, on the shoulder
     blades and the seat. The strap moves with chest, belly and hips like the shirt; the bag has its own bone ("bagR"/"bagL"), so it swings a little (pose()).
     low = a second bag (Nadal): a small holdall on the hip, its strap the other way. Sizes in H, ESTIMATED: a bag for six rackets is about 65 x 22 x 14 cm. No logos. */
  function bagMesh(trunk, side, frame, trim, low) {
    const pos = [], col = [], bw = [], idx = [], at = new Map(), nrm = [], s = side === "R" ? 1 : -1, bone = BI["bag" + side], put = (p, w, c) => { pos.push(p.x, p.y, p.z); bw.push(...w); col.push(c[0], c[1], c[2], 1); return pos.length / 3 - 1; };
    const face = (a, b, c) => { idx.push(a, b, c); }, quad = (a, b, c, d) => { face(a, b, c); face(c, b, d); }, tone = (h, k) => rgb(shadeHex(h, k));
    const A = V(s * BAG.x, 0, BAG.z), d = norm(sub(V(-s * 0.092, 0, 0.555), A)), N = cross(d, Y), P3 = i => V(trunk.pos[3 * i], trunk.pos[3 * i + 1], trunk.pos[3 * i + 2]);
    /* the outline of his trunk in the plane moved by w sideways: points [a along the plane, b forward] round it, starting at the top and going over the FRONT */
    const cut = w => { const L = []; for (let t = 0; t < trunk.idx.length; t += 3) for (let e = 0; e < 3; e++) { const p = P3(trunk.idx[t + e]), q = P3(trunk.idx[t + (e + 1) % 3]), h0 = dot(sub(p, A), N) - w, h1 = dot(sub(q, A), N) - w; if (h0 * h1 < 0) { const c = sub(lerp(p, q, h0 / (h0 - h1)), A); L.push([dot(c, d), c.y]); } }
      L.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const half = k => { const H = []; for (const p of L) { while (H.length > 1 && ((H[H.length - 1][0] - H[H.length - 2][0]) * (p[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (p[0] - H[H.length - 2][0])) * k >= 0) H.pop(); H.push(p); } return H; }; return { front: half(1), back: half(-1) }; };
    const on = (H, a) => { let k = 0; while (k < H.length - 2 && a > H[k + 1][0]) k++; const p = H[k], q = H[k + 1], f = clamp((a - p[0]) / (q[0] - p[0] || 1), 0, 1); return p[1] + (q[1] - p[1]) * f; };
    const mid = cut(0), a0 = low ? 0.185 : -0.038, a1 = low ? 0.335 : 0.332, W = low ? 0.046 : 0.058, T = low ? 0.034 : 0.040;
    /* the flat side: a line that touches his back at the shoulder blades and, lower, wherever he comes out most (the seat) */
    let ab = 0, yb = 9; for (let a = Math.max(0.03, a0); a < Math.min(0.24, a1); a += 0.01) { const y = on(mid.back, a); if (y < yb) { yb = y; ab = a; } } let q = 9; for (let a = ab + 0.03; a <= a1 + 0.02; a += 0.01) q = Math.min(q, (on(mid.back, a) - yb) / (a - ab)); q = clamp(q, -0.16, 0.10);
    const inner = a => yb + q * (a - ab) - 0.004, spot = (a, b, w) => add(add(add(A, d, a), Y, b), N, w);
    /* the bag: a rounded box. u = 0 (top) .. 1; [u, how wide, how thick]; bands of colour have their own points, so an edge is an edge and not a smear */
    const PR = low ? [[0, 0.55, 0.45], [0.05, 0.82, 0.74], [0.14, 0.96, 0.93], [0.3, 1, 1], [0.7, 1, 1], [0.86, 0.96, 0.93], [0.95, 0.82, 0.74], [1, 0.55, 0.45]] : [[0, 0.34, 0.36], [0.025, 0.58, 0.60], [0.07, 0.76, 0.78], [0.15, 0.86, 0.90], [0.30, 0.94, 0.98], [0.5, 1, 1], [0.78, 1, 1], [0.90, 0.95, 0.92], [0.96, 0.82, 0.76], [1, 0.55, 0.50]], M = 20;
    const ring = (u, c) => { const [, kw, kt] = pick(PR, u), a = a0 + (a1 - a0) * u; return i => { const th = (i / M) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th), k = v => Math.sign(v) * Math.pow(Math.abs(v), 0.58); return put(spot(a, inner(a) - T * kt * (1 - k(sn)), W * kw * k(cs)), [bone, bone, 0], c(i)); }; };
    const F = tone(frame, 0), F2 = tone(frame, 0.10), F3 = tone(frame, -0.35), TR = rgb(trim), bands = low ? [[0, 0.16, 0], [0.16, 0.24, 1], [0.24, 0.76, 0], [0.76, 0.84, 1], [0.84, 1, 0]] : [[0, 0.13, 0], [0.13, 0.17, 1], [0.17, 0.62, 0], [0.62, 0.76, 1], [0.76, 1, 0]];
    for (const [u0, u1, k] of bands) { const us = [u0, ...PR.map(p => p[0]).filter(u => u > u0 + 1e-4 && u < u1 - 1e-4), u1]; for (let j = 1; j < us.length; j++) for (let i = 0; i < M; i++) { const c = () => (k ? TR : i === 10 || i === 19 ? F3 : i > 11 && i < 18 ? F2 : F), r0 = ring(us[j - 1], c), r1 = ring(us[j], c); quad(r0(i), r0(i + 1), r1(i), r1(i + 1)); } }      // the zip along both edges, a lighter panel on the outside
    for (const u of [0, 1]) { const r = ring(u, () => F3), v = Array.from({ length: M }, (_, i) => r(i)); for (let i = 1; i < M - 1; i++) face(v[0], v[i], v[i + 1]); }
    const nBody = idx.length, top = spot(a0, inner(a0) - T, 0), end = spot(a1, inner(a1) - T, 0), l0 = norm(sub(top, end)), u0 = norm(add(Y, l0, -dot(Y, l0))), o0 = lerp(top, end, 0.5);      // the bag alone; its long axis, the side that lies on his back (up when it hangs), its middle
    /* the strap: three lines side by side, each on the outline of its own cut, so it lies flat on a sloping shoulder; from the top of the bag over shoulder, chest and hip back to its lower end */
    const SW = 0.0115, UT = low ? 0.36 : 0.12, UH = low ? 0.86 : 0.84, sides = [-SW, 0, SW].map(cut), way = H => { let n0 = 0; const e0 = low ? 0.02 : 0.035, e1 = low ? a1 - 0.03 : a1 - 0.045, back = H.back, L = [], amin = back[0][0], amax = back[back.length - 1][0]; for (let a = e0; a > amin; a -= 0.008) L.push([a, on(back, a)]); const k0 = L.length; for (let a = amin; a < amax; a += 0.008) L.push([a, on(H.front, a)]); L.push([amax, on(H.front, amax)]); const k1 = L.length; for (let a = amax; a > e1; a -= 0.008) L.push([a, on(back, a)]);
      if (low) { const a = []; for (let v = a0 + 0.03; v > e0; v -= 0.012) a.push([v, on(back, v)]); L.unshift(...a); n0 = a.length; } const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const s0 = S[k0 + n0], s1 = S[k1 + n0 - 1], s2 = S[S.length - 1]; return u => { const x = u < UT ? s0 * u / UT : u < UH ? s0 + (s1 - s0) * (u - UT) / (UH - UT) : s1 + (s2 - s1) * (u - UH) / (1 - UH); let k = 0; while (k < S.length - 2 && x > S[k + 1]) k++; const f = clamp((x - S[k]) / (S[k + 1] - S[k] || 1), 0, 1); return [L[k][0] + (L[k + 1][0] - L[k][0]) * f, L[k][1] + (L[k + 1][1] - L[k][1]) * f]; }; };
    const ways = sides.map(way), n = 46, C0 = tone(frame, 0.05), C1 = tone(frame, 0.22), skin = p => { const y = 800 - p.z / U; return y < 232 ? [BI.chest, BI.chest, 0] : y < 305 ? [BI.chest, BI.belly, sm((y - 232) / 73)] : [BI.belly, BI.pelvis, sm((y - 305) / 70)]; };      // the shirt's own weights
    const row = k => { const u = k / n, p = ways.map(w => w(u)), l = ways.map((w, j) => [w(Math.max(0, u - 0.01)), w(Math.min(1, u + 0.01))]).map(([a, b]) => { const x = b[0] - a[0], y = b[1] - a[1], h = Math.hypot(x, y) || 1; return [y / h, -x / h]; }), out = l[1][0] * (p[1][0] - 0.16) + l[1][1] * p[1][1] < 0 ? -1 : 1, near = Math.exp(-(((p[1][0]) / 0.05) ** 2)), wide = 1 + 0.45 * near, hold = low ? 0 : 1;      // a wider pad on the shoulder
      return [[-1, -0.0015], [-0.9, 0.0042], [-0.45, 0.0050], [0.45, 0.0050], [0.9, 0.0042], [1, -0.0015]].map(([w, h]) => { const j = w < 0 ? [0, 1, 1 + w] : [1, 2, w], a = p[j[0]][0] + (p[j[1]][0] - p[j[0]][0]) * j[2], b = p[j[0]][1] + (p[j[1]][1] - p[j[0]][1]) * j[2], hh = h * (1 + 0.5 * near) + 0.0025 * sm((p[1][0] - 0.16) / 0.1), o = spot(p[1][0], p[1][1], 0), e = sub(spot(a, b, w * SW), o), le = len(e) || 1;      // a strap keeps its width: on the steep side of the hip the cuts lie twice as far apart
        return add(add(add(o, e, Math.abs(w) * SW * wide / le), d, l[1][0] * out * hh), Y, l[1][1] * out * hh); }); };
    let prev = null; for (let k = 0; k <= n; k++) { const r = row(k); if (prev) for (let i = 0; i < 5; i++) { const c = i === 2 ? C1 : C0, g = p => put(p, skin(p), c); quad(g(prev[i]), g(prev[i + 1]), g(r[i]), g(r[i + 1])); } prev = r; }
    const nRing = idx.length, mids = [], half = (a1 - a0) / 2 * 0.98, side0 = cross(l0, u0); let was = null;      // and the same strap hanging free, once it is off his shoulder (Body3D.bag, opt.bags[].at)
    for (let k = 0; k <= 14; k++) { const at = t => add(add(o0, l0, half * t), u0, 0.036 + STRAP * (1 - Math.pow(Math.abs(t), 1.5))), t = k / 7 - 1, o = at(t), e = norm(cross(side0, norm(sub(at(Math.min(1, t + 0.02)), at(Math.max(-1, t - 0.02)))))), r = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => add(add(o, side0, x * SW), e, y * 0.0028));
      if (was) for (let i = 0; i < 4; i++) { const g = (p, m) => { const n = put(p, [bone, bone, 0], i % 2 ? C0 : C1); mids[n] = m; return n; }, j = (i + 1) % 4; quad(g(was.r[i], was.o), g(was.r[j], was.o), g(r[i], o), g(r[j], o)); } was = { r, o }; }
    /* smooth normals over points in the same place (the colours keep them apart), all of them outward */
    const N0 = pos.length / 3, key = i => Math.round(pos[3 * i] * 2e4) + "," + Math.round(pos[3 * i + 1] * 2e4) + "," + Math.round(pos[3 * i + 2] * 2e4), nr = new Float32Array(pos.length), Q = i => V(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);
    for (let t = 0; t < idx.length; t += 3) { const n1 = cross(sub(Q(idx[t + 1]), Q(idx[t])), sub(Q(idx[t + 2]), Q(idx[t]))); for (let e = 0; e < 3; e++) { const k = key(idx[t + e]), v = at.get(k) || V(0, 0, 0); at.set(k, add(v, n1)); } }
    const cb = spot((a0 + a1) / 2, inner((a0 + a1) / 2) - T, 0), ax = add(A, d, 0.16); for (let i = 0; i < N0; i++) { const p = Q(i), c = mids[i] || (bw[3 * i] === bone ? cb : V(ax.x, 0, p.z)), v = norm(at.get(key(i))), o = dot(v, !mids[i] && bw[3 * i] === bone ? add(sub(p, c), d, -0.7 * dot(sub(p, c), d)) : sub(p, c)) < 0 ? -1 : 1; nr[3 * i] = v.x * o; nr[3 * i + 1] = v.y * o; nr[3 * i + 2] = v.z * o; }
    const blank = root.document.createElement("canvas"); blank.width = blank.height = 1;
    return Object.assign(upload({ pos: new Float32Array(pos), nr, uv: new Float32Array(N0 * 2), bw: new Float32Array(bw), col: new Float32Array(col), idx: new Uint16Array(idx), rest: null }, blank), { nBody, nRing, l0, u0, o0, bone: "bag" + side });
  }
  /* A BAG OFF HIS BACK (Dec 30, the walk-in: he sets it down on the bench). T = { o: its middle, l: its long axis, u: the side the strap is on (all in the world), w: 0 on his back .. 1 at o,
     strap: 1 = the strap pulled up straight (its top is STRAP x H above the bag) .. 0 = lying on it }. bagAt puts the mesh there; it rides on the bag's own bone. */
  const STRAP = 0.17, onM = (n, v, k) => { const i = BI[n] * 16; return V(mats[i] * v.x + mats[i + 4] * v.y + mats[i + 8] * v.z + k * mats[i + 12], mats[i + 1] * v.x + mats[i + 5] * v.y + mats[i + 9] * v.z + k * mats[i + 13], mats[i + 2] * v.x + mats[i + 6] * v.y + mats[i + 10] * v.z + k * mats[i + 14]); };
  function bagFrame(B, T, H) { const w = T ? (T.w == null ? 1 : T.w) : 0; let o = T && T.o, l = T && T.l, u = T && T.u; if (w < 1) { const oc = onM(B.bone, B.o0, 1), lc = norm(onM(B.bone, B.l0, 0)), uc = norm(onM(B.bone, B.u0, 0)); o = o ? lerp(oc, o, w) : oc; l = l ? lerp(lc, l, w) : lc; u = u ? lerp(uc, u, w) : uc; } l = norm(l); u = norm(add(u, l, -dot(u, l))); return { o, l, u, w, strap: T && T.strap != null ? T.strap : 1 }; }
  function drawBag(B, f, H, loose = true) {
    const f0 = cross(B.l0, B.u0), f1 = cross(f.l, f.u); gl.bindVertexArray(B.va); gl.bindTexture(gl.TEXTURE_2D, B.tex);
    setM(B.bone, B.o0, B.l0, B.u0, f0, f.o, f.l, f.u, f1, H, H, H); gl.uniformMatrix4fv(loc.B, false, mats); gl.drawElements(gl.TRIANGLES, B.nBody, gl.UNSIGNED_SHORT, 0); if (!loose) return;
    setM(B.bone, B.o0, B.l0, B.u0, f0, add(f.o, f.u, 0.036 * H * (1 - f.strap)), f.l, f.u, f1, H, H * f.strap, H); gl.uniformMatrix4fv(loc.B, false, mats); gl.drawElements(gl.TRIANGLES, B.n - B.nRing, gl.UNSIGNED_SHORT, B.nRing * 2);
  }
  /* the bag alone, standing somewhere: drawn once and kept until the camera or the bag moves */
  function bag(ctx, cam, slot, g, T, H, light) {      // g.model: whose bag (its flat side is cut to his back)
    const m = g.model; if (!init() || !m || !m.trunk) return false; const q = v => Math.round(v * 200), key = [cam.x, cam.back, cam.h, cam.F, cam.HZ, cam.BW].map(v => v.toFixed(3)).join() + [T.o, T.l, T.u].map(v => [v.x, v.y, v.z].map(q)).join() + q(T.strap) + g.side + (g.low ? 1 : 0) + g.frame + g.trim; let S = sprites.get(slot);
    if (!S || S.key !== key) { const B = bagOf(m, g), f = bagFrame(B, { ...T, w: 1 }, H), bb = [1e9, 1e9, -1e9, -1e9];
      for (const p of [add(f.o, f.l, 0.26 * H), add(f.o, f.l, -0.26 * H), add(f.o, f.u, STRAP * H * f.strap)]) { const d = Math.max(0.4, p.y + cam.back), s = cam.F / d, x = cam.BW / 2 + (p.x - cam.x) * s, y = cam.HZ + (cam.h - p.z) * s, r = 0.08 * H * s; bb[0] = Math.min(bb[0], x - r); bb[1] = Math.min(bb[1], y - r); bb[2] = Math.max(bb[2], x + r); bb[3] = Math.max(bb[3], y + r); }
      const A = cam.AS, x0 = Math.floor(Math.max(bb[0], -2) * A) / A, y0 = Math.floor(Math.max(bb[1], -2) * A) / A, w = Math.ceil((Math.min(bb[2], cam.BW + 2) - x0) * A), h = Math.ceil((Math.min(bb[3], cam.BH + 2) - y0) * A);
      if (!S) { const c = root.document.createElement("canvas"); sprites.set(slot, S = { c, g: c.getContext("2d") }); } S.key = key; S.r = null; if (!(w > 1 && h > 1) || T.o.y + cam.back < 0.6) return true;
      last = null; frameGL(cam, w, h, x0, y0, T.o.y + cam.back, -9, light); act.fill(0); gl.uniform1fv(loc.A, act); gl.uniform3f(loc.W, 0, 0, 0); if (FX) gl.uniform4f(loc.T, 0, 0, 0, 0); drawBag(B, f, H); S.r = { x: x0, y: y0, w, h };
      if (S.c.width < w || S.c.height < h) { S.c.width = w + 8; S.c.height = h + 8; } else S.g.clearRect(0, 0, S.c.width, S.c.height); S.g.drawImage(cv, 0, 0, w, h, 0, 0, w, h); }
    if (S.r) ctx.drawImage(S.c, 0, 0, S.r.w, S.r.h, S.r.x, S.r.y, S.r.w / cam.AS, S.r.h / cam.AS); return true;
  }
  const BAG = { x: 0.060, z: 0.832 };                                                          // where the strap crosses the shoulder, H
  function bagOf(m, g) { const k = g.side + g.frame + g.trim + (g.low ? 1 : 0), all = m.bags || (m.bags = new Map()); let B = all.get(k); if (!B) all.set(k, B = bagMesh(m.trunk, g.side, g.frame, g.trim, g.low)); return B; }

  /* ---------- draw ---------- */
  function frameGL(cam, w, h, x0, y0, mid, floor, light) {                                      // this camera, a w x h window of it at (x0, y0), depth measured from `mid` metres away
    if (w > CW || h > CH) { room(cam); size(w, h); }
    gl.viewport(0, CH - h, w, h); gl.scissor(0, CH - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const A = cam.AS, L = light || { x: -0.6, lo: 0.68, hi: 1.14 };
    gl.uniform4f(loc.C0, cam.x, cam.back, cam.h, cam.BW); gl.uniform4f(loc.C1, cam.F, cam.HZ, x0, y0); gl.uniform4f(loc.C2, w / A, h / A, mid, floor); gl.uniform4f(loc.L, L.x, -0.45, 0.8, 0); gl.uniform3f(loc.E, cam.x, -cam.back, cam.h); gl.uniform4f(loc.G, L.lo, L.hi, 0, 0);
  }
  function render(m, J, cam, H, opt) {
    last = null;                                                                               // nobody drawn yet: off the picture, fist() must not draw the hand of the body before
    pose(m.rest, J, H, opt.look, memory(opt.key, opt.t), opt.calm || 0, opt.rk);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const pr = p => { const d = Math.max(0.4, p.y + cam.back), s = cam.F / d, x = cam.BW / 2 + (p.x - cam.x) * s, y = cam.HZ + (cam.h - p.z) * s, r = 0.1 * H * s; x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (const n in J) if (J[n] && J[n].x != null && !/^(aim|palm|grip|curl)/.test(n)) pr(J[n]);
    const own = (opt.bags || []).map(g => { const B = bagOf(m, g), f = bagFrame(B, g.at, H); pr(add(f.o, f.l, 0.22 * H)); pr(add(f.o, f.l, -0.22 * H)); return { B, f, off: !!g.at && (g.at.w == null || g.at.w > 0) }; });      // his bags belong to the picture too: they were cut off at its edge
    const A = cam.AS; x0 = Math.floor(Math.max(x0, -2) * A) / A; y0 = Math.floor(Math.max(y0, -2) * A) / A; x1 = Math.min(x1, cam.BW + 2); y1 = Math.min(y1, cam.BH + 2);
    const w = Math.ceil((x1 - x0) * A), h = Math.ceil((y1 - y0) * A); if (!(w > 1 && h > 1) || J.pelvis.y + cam.back < 0.5) return null;
    frameGL(cam, w, h, x0, y0, J.pelvis.y + cam.back, opt.floor == null ? 0 : opt.floor, opt.light); gl.uniformMatrix4fv(loc.B, false, mats); gl.uniform1fv(loc.A, act); gl.uniform3f(loc.W, sway.x, sway.y, sway.z);
    const T = FX ? [opt.sweat || 0, opt.wet || 0, m.mask ? 1 : 0, (opt.t || 0) % 960] : null;                                  // how sweaty, how wet his shirt
    if (T) { gl.uniform4fv(loc.T, T); if (m.mask) { gl.uniform3fv(loc.SK, m.sk); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, m.mask); gl.activeTexture(gl.TEXTURE0); } }
    last = { m, w, h, x0, y0, T, d0: J.pelvis.y + cam.back, own, H }; body(opt); return { x: x0, y: y0, w, h };
  }
  function body(opt) {                                                                         // his mesh and his bags, with the pose and the light that are set
    const { m, T, own, H } = last; gl.bindVertexArray(m.va); gl.bindTexture(gl.TEXTURE_2D, m.tex); { const r = m.range, n0 = r.hands[0], end = r.hands[1], part = ([a, n]) => gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, a * 2); part([0, n0]); if (m.n > end) part([end, m.n - end]); for (const s of ["R", "L"]) part(r[shut[s] + s]); }
    if (T && T[2] && (opt.bags || []).length) gl.uniform4f(loc.T, 0, 0, 0, 0);
    for (const { B, f, off } of own) { if (off) { const i = 16 * BI[B.bone], keep = mats.slice(i, i + 16); drawBag(B, f, H, f.w >= 0.9); mats.set(keep, i); gl.uniformMatrix4fv(loc.B, false, mats); if (f.w >= 0.9) continue; }      // the strap stays round his chest until his hand has it
      gl.bindVertexArray(B.va); gl.bindTexture(gl.TEXTURE_2D, B.tex); const a = off ? B.nBody : 0; gl.drawElements(gl.TRIANGLES, B.nRing - a, gl.UNSIGNED_SHORT, a * 2); }
    if (T && T[2] && (opt.bags || []).length) gl.uniform4fv(loc.T, T);
  }
  /* HIS RACKET (Dec 30, Ryan: "the player's hand 3D model is penetrating through the racquet, correct the overlay"). The racket is a flat picture, the body a mesh with depth: laid wholly over or
     wholly under him it cut through fingers, forearm and thigh. So: the body, the racket's picture on it, and once more the body, only where the racket was painted (stencil) and only what is
     nearer to the camera than the racket is at that very pixel (its solid shape, RacketPaint.solid, goes into the depth buffer unseen). Right for every pose, with no guess about near or far. */
  function over(ctx, cam, opt) {
    const { w, h, x0, y0, d0 } = last, A = cam.AS, rk = opt.rk, S = root.RacketPaint.solid({ x: cam.x, y: -cam.back, z: cam.h }, cam.F, rk.g, rk.u, rk.n, opt.racket, 1 / A), v = S.v; let a = 1e9, c = 1e9, e = -1e9, f = -1e9;
    for (let i = 0; i < S.n; i++) { const s = cam.F / Math.max(0.4, v[3 * i + 1] + cam.back), x = (cam.BW / 2 + (v[3 * i] - cam.x) * s - x0) * A, y = (cam.HZ + (cam.h - v[3 * i + 2]) * s - y0) * A; if (x < a) a = x; if (x > e) e = x; if (y < c) c = y; if (y > f) f = y; }
    a = Math.max(0, Math.floor(a) - 1); c = Math.max(0, Math.floor(c) - 1); e = Math.min(w, Math.ceil(e) + 1); f = Math.min(h, Math.ceil(f) + 1); if (!(e > a && f > c)) return;      // the racket's box, in pixels of his picture
    gl.scissor(a, CH - f, e - a, f - c); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.REPLACE, gl.REPLACE); gl.colorMask(false, false, false, false);
    gl.useProgram(flat.p); gl.uniform4f(flat.C0, cam.x, cam.back, cam.h, cam.BW); gl.uniform4f(flat.C1, cam.F, cam.HZ, x0, y0); gl.uniform4f(flat.C2, w / A, h / A, d0, 0); gl.bindVertexArray(flat.va); gl.bindBuffer(gl.ARRAY_BUFFER, flat.vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW, 0, S.n * 3); gl.drawArrays(gl.TRIANGLES, 0, S.n);
    gl.useProgram(prog); gl.colorMask(true, true, true, true); gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); body(opt); gl.disable(gl.STENCIL_TEST);
    ctx.drawImage(cv, a, c, e - a, f - c, x0 + a / A, y0 + c / A, (e - a) / A, (f - c) / A);
  }
  function paintRacket(ctx, cam, opt) { const k = opt.rk; if (opt.under) opt.under(); root.RacketPaint.draw(ctx, (x, y, z) => { const s = cam.F / Math.max(0.4, y + cam.back); return { x: cam.BW / 2 + (x - cam.x) * s, y: cam.HZ + (cam.h - z) * s, s }; }, { x: cam.x, y: -cam.back, z: cam.h }, k.g, k.u, k.n, opt.racket, 1 / cam.AS); }
  /* one hand again, over something drawn in front of the body (the towel). Call it right after draw(). */
  let last = null;
  function fist(ctx, cam, sides, any) {                                                        // any: also an open or half-closed hand (over a towel)
    if (!last) return; const { m, w, h, x0, y0 } = last, on = sides.filter(s => any || shut[s] === "g"); if (!on.length) return; gl.viewport(0, CH - h, w, h); gl.scissor(0, CH - h, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(m.va); gl.bindTexture(gl.TEXTURE_2D, m.tex);
    for (const s of on) gl.drawElements(gl.TRIANGLES, m.range[shut[s] + s][1], gl.UNSIGNED_SHORT, m.range[shut[s] + s][0] * 2); ctx.drawImage(cv, 0, 0, w, h, x0, y0, w / cam.AS, h / cam.AS);
  }
  function draw(ctx, cam, P, J, opt) {
    const m = P.costume ? costume(P.costume) : models.get(keyOf(P)); if (!m || !m.va) return false;
    const r = render(m, J, cam, opt.H, opt); if (r) ctx.drawImage(cv, 0, 0, r.w, r.h, r.x, r.y, r.w / cam.AS, r.h / cam.AS);
    if (opt.racket && opt.rk && root.RacketPaint) { paintRacket(ctx, cam, opt); if (r) over(ctx, cam, opt); } return true;
  }

  /* ---------- officials and ball kids: simple poses on the same skeleton ---------- */
  const ik = (a, t, l1, l2, pole) => { let d = sub(t, a), L = clamp(len(d), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998); const u = norm(d), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), p = norm(add(pole, u, -dot(pole, u)), X); return { mid: add(add(a, u, l1 * c), p, l1 * Math.sqrt(1 - c * c)), end: add(a, u, L) }; };
  /* o.J: a pose of the caller's own, instead of the rest (the ball kid of the walk-in). o: { H, dir (heading, radians, 0 = toward +y), sit, lift, kneel 0..1, pick 0..1 (bent down to the ball), run (stride phase, rad), gait 0..1, arm: -1 | 1 (screen side straight out), safe, back, hold } */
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
      else if (g > 0.05) { const s1 = -Math.sin(p), th = g * (0.65 * s1 - 0.25), fa = th + 0.2 + g * (1.2 + 0.25 * s1), O = W(0, 0, 0), el = add(sh, sub(W(sd * 0.03, 0.172 * Math.sin(th), -0.172 * Math.cos(th)), O), 1);      // a runner's arm swings from the shoulder with the elbow bent, the hand between hip and chest
        hd = add(el, sub(W(-sd * 0.035 * g, 0.185 * Math.sin(fa), -0.185 * Math.cos(fa)), O), 1); J["elbow" + s] = el; J["wrist" + s] = lerp(el, hd, 0.82); J["hand" + s] = hd; return; }
      else hd = W(sd * 0.145, 0.02, pz - 0.03 + idle);
      const E = ik(sh, hd, 0.172 * H, 0.185 * H, sub(W(sd * 0.35, -1, -0.3), W(0, 0, 0))); J["elbow" + s] = E.mid; J["wrist" + s] = lerp(E.mid, E.end, 0.82); J["hand" + s] = E.end; });
    return J;
  }
  const sprites = new Map(); let tick = 0;
  const VIEW = { a: 0.03, s: 0.015, n: 3, left: 3, t: -1 };
  function person(ctx, cam, x, y, slot, o, kit, opt) {
    if (root.People && kit && kit.who && !opt.now && api.on && !models.has(costKey(kit))) { root.People.warm([kit]); return false; }      // his clothes are being cut (no walk-in before this match): the flat figure stands in, no picture waits
    const m = costume(kit); if (!m || !m.va) return false; const q = v => Math.round(v * 60); let S = sprites.get(slot);
    if (!S) { const c = root.document.createElement("canvas"); sprites.set(slot, S = { c, g: c.getContext("2d"), t: null, n: sprites.size }); }
    /* nobody is a statue: standing or sitting he breathes, shifts his weight and looks about (People.stand), redrawn 4 times a second, each person at another moment. His head follows what he looks at, it never jumps to it. */
    const t = o.t || 0, busy = Math.max(o.kneel || 0, o.pick || 0, Math.min(1, (o.gait || 0) * 1.6)), live = root.People && kit.who && !o.J && busy < 1, beat = live ? Math.floor(t * 4 + S.n * 0.37) / 4 : 0, dl = S.t == null ? 9 : t - S.t, sig = [o.armX || 0, o.safe ? 1 : 0, o.towel ? 1 : 0, o.back ? 1 : 0].join(); S.t = t;
    if (S.sig !== sig) { S.from = S.sig != null && S.J && dl >= 0 && dl < 0.5 && !o.J ? { J: S.J, x: S.x, y: S.y, t0: t } : null; S.sig = sig; }      // a signal, a towel: his arms go there in 0.28 s
    const go = S.from ? clamp((t - S.from.t0) / 0.28, 0, 1) : 1; if (go >= 1 || o.J) S.from = null;
    if (opt.look) { const to = Math.atan2(-opt.look.x, opt.look.y), d = wrap(to - (S.yaw == null ? to : S.yaw)); S.yaw = S.yaw == null || dl < 0 || dl > 0.5 ? to : S.yaw + d * (1 - Math.exp(-dl / 0.10)); opt = { ...opt, look: V(-Math.sin(S.yaw), Math.cos(S.yaw), opt.look.z || 0) }; }
    const pose = [x, y, o.dir, o.kneel || 0, o.pick || 0, o.armX || 0, o.gait || 0, o.safe ? 1 : 0, o.back ? 1 : 0, opt.look ? Math.atan2(opt.look.x, opt.look.y) * 0.16 : 0, o.run != null ? o.run * 4 : -1, go].map(q).join(), key = pose + "," + beat;
    /* HIS PICTURE is kept. A camera that moves only shifts it, until he is seen from another side (VIEW.a rad), nearer or further away (VIEW.s): then he is drawn again. At most VIEW.n small redraws in one picture of the game, the others wait their turn:
       16 people cost less than they did when all were drawn anew for every step of the camera. GAME-DESIGN: below half a pixel at the size they have in a match. */
    const d = Math.max(0.4, y + cam.back), s = cam.F / d, px = cam.BW / 2 + (x - cam.x) * s, py = cam.HZ + (cam.h - (o.lift || 0)) * s, az = (x - cam.x) / d, el = (cam.h - (o.lift || 0) - o.H * 0.5) / d, view = [cam.x, cam.back, cam.h, cam.F, cam.HZ, cam.BW].map(v => v.toFixed(3)).join();
    if (VIEW.t !== t) { VIEW.t = t; VIEW.left = VIEW.n; } const off = S.m !== m || S.AS !== cam.AS || o.J || (S.cut && S.view !== view) ? 9 : Math.max(Math.abs(az - S.az) / VIEW.a, Math.abs(el - S.el) / VIEW.a, Math.abs(s / S.s - 1) / VIEW.s);
    const stale = S.key !== key || off > 1, wait = stale && t > 0 && S.pose === pose && off < 3 && VIEW.left <= 0;
    if (stale && !wait) { VIEW.left--; let J = o.J; if (!J) { const L = live ? root.People.stand(kit.who, x, y, { ...o, t: beat, look: opt.look }) : null; J = L && !busy ? L.J : joints(x, y, o); if (L) { if (busy) for (const n in J) if (J[n] && J[n].x != null && L.J[n]) J[n] = lerp(L.J[n], J[n], sm(busy)); opt = { ...opt, look: L.look }; }
        if (S.from) { const f = S.from, d = V(x - f.x, y - f.y, 0); for (const n in J) if (J[n] && J[n].x != null && f.J[n]) { const w = J[n].w; J[n] = lerp(/^(aim|palm)/.test(n) ? f.J[n] : add(f.J[n], d), J[n], sm(go)); if (w != null) J[n].w = w; } } }
      S.J = J; S.x = x; S.y = y; const r = render(m, J, cam, o.H, { ...opt, floor: o.lift ? -9 : 0 });
      Object.assign(S, { key: o.J ? "" : key, pose, view, m, r, AS: cam.AS, az, el, s, px, py, cut: !r || r.x <= -1.5 || r.y <= -1.5 || r.x + r.w / cam.AS >= cam.BW || r.y + r.h / cam.AS >= cam.BH });
      if (r) { if (S.c.width < r.w || S.c.height < r.h) { S.c.width = r.w + 8; S.c.height = r.h + 8; } else S.g.clearRect(0, 0, S.c.width, S.c.height); S.g.drawImage(cv, 0, 0, r.w, r.h, 0, 0, r.w, r.h); } }
    if (S.r) { const A = cam.AS, dx = Math.round((px - S.px) * A) / A, dy = Math.round((py - S.py) * A) / A; ctx.drawImage(S.c, 0, 0, S.r.w, S.r.h, S.r.x + dx, S.r.y + dy, S.r.w / A, S.r.h / A); } return true;
  }
  const api = { keep: false, room, mats, shut, bagOf, modelOf: P => (P.costume ? costume(P.costume) : models.get(keyOf(P))), ready, draw, fist, gripOf, person, bag, STRAP, joints, build, costume, headRow, has: k => models.has(costKey(k)), drop, get on() { return !dead && !!root.BODY3D_DATA && init(); }, models, live, shadeHex };
  root.Body3D = api; if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

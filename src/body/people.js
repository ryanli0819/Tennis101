/* PEOPLE WHO ARE NOT PROS (Ryan, Dec 30: "the refs and etc … all do not look like real human"): the chair umpire, line judges, ball kids, coin-toss guests,
   security, guards, cameramen. Before, each was a pro's athletic body with flat paint on it: trousers were painted on bare calves, faces were six rectangles.
   Here every one is a person of his own: a body (CAST), clothes that hang (cut as cloth, not painted on skin), a drawn face, hair that grows, and a way to stand.
   Bones, skull, hands, light and the dark rim are body3d.js's own, so they stand in the same picture as the pros.
     People.of(who)                  one of the CAST: his body, face, hair, clothes and stance
     People.kitOf(who, colours)      what Body3D.person / Body3D.draw needs as a costume: { who, top, legs, shirt, skin, ... }
     People.model(kit)               -> { D, canvas }: body3d.js builds the mesh from D and wraps the canvas round it (once per person and kit)
     People.stand(who, x, y, o)      -> { J, look }: standing or sitting, alive. o = { H, dir, t (s), sit, lift, hands, look, act: { toss | raise: 0..1 } }
     People.warm(kits)               builds them one at a time before they are needed, so no picture waits for a tailor
   Everything about them is GAME-DESIGN: nobody is drawn after a real person. Body proportions: ESTIMATED from ordinary tailoring sizes and growth charts
   (an adult is about 7.5 heads tall, a 12-year-old 6.8, an 8-year-old 6.2). Rows are 800 to a body height, like the pros' pictures: row 0 the crown, 800 the ground. */
(function (root) {
  "use strict";
  const U = 1 / 800, TAU = Math.PI * 2, HEADW = 320, HX = 288, W = 896;                          // the sheet: head at x 288 (body3d.js puts it there), clothes under it
  const V = (x, y, z) => ({ x, y, z }), add = (a, c, k = 1) => V(a.x + c.x * k, a.y + c.y * k, a.z + c.z * k), sub = (a, c) => add(a, c, -1), dot = (a, c) => a.x * c.x + a.y * c.y + a.z * c.z, len = a => Math.hypot(a.x, a.y, a.z),
    norm = a => { const l = len(a) || 1; return V(a.x / l, a.y / l, a.z / l); }, mix = (a, c, k) => V(a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k, a.z + (c.z - a.z) * k), clamp = (v, a, c) => (v < a ? a : v > c ? c : v), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const RND = Float32Array.from({ length: 65536 }, (_, n) => { const v = Math.sin((n & 255) * 127.1 + (n >> 8) * 311.7) * 43758.5453; return v - Math.floor(v); }), hsh = (i, j) => RND[(i & 255) | ((j & 255) << 8)], vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return (hsh(i, j) * (1 - u) + hsh(i + 1, j) * u) * (1 - v) + (hsh(i, j + 1) * (1 - u) + hsh(i + 1, j + 1) * u) * v; };
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hex = c => "#" + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join(""), tone = (h, k) => hex(rgb(h).map(v => (k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  const bump = (v, c, w) => { const t = (v - c) / w; return t > 3 || t < -3 ? 0 : Math.exp(-t * t); }, mix3 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const pick = (T, y) => { let k = 0; while (k < T.length - 2 && y > T[k + 1][0]) k++; const a = T[k], c = T[k + 1], t = clamp((y - a[0]) / (c[0] - a[0]), 0, 1); return a.map((v, i) => v + (c[i] - v) * t); };

  /* ---------- the cast ---------- */
  /* build: half widths in rows (sh = shoulder joint, ch chest, wa waist, hi hips), belly = how far it comes forward (H), arm, leg = thickness (1 = an ordinary man).
     head = size of the head (a child's is bigger for his body), jaw, chin, nose = 1 for an ordinary one. hair: a cut (CUTS) and a colour. stand: hands front | back | side | hip */
  const MAN = { sh: 84, ch: 80, wa: 75, hi: 78, belly: 0, arm: 0.94, leg: 1 }, WOMAN = { sh: 74, ch: 73, wa: 63, hi: 81, belly: -0.006, arm: 0.78, leg: 0.95, bust: 0.012, waistAt: 312 }, TEEN = { sh: 74, ch: 71, wa: 65, hi: 70, belly: -0.006, arm: 0.76, leg: 0.84 }, CHILD = { sh: 75, ch: 74, wa: 71, hi: 74, belly: 0.004, arm: 0.80, leg: 0.88 };
  const SKIN = { fair: "#e0a67c", rosy: "#dc9a74", olive: "#c98f5e", tan: "#b97c4c", brown: "#8d5836", deep: "#64402a" };
  const CAST = {
    umpire: { sex: "m", age: 50, H: 1.80, body: { ...MAN, wa: 80, belly: 0.012 }, skin: SKIN.rosy, hair: { cut: "side", col: "#6b6259", grey: 0.35 }, face: { jaw: 1.02, nose: 1.06, brow: 1.1, eye: "#5b7486" }, stand: "front", stubble: 0.10 },
    judge0: { sex: "f", age: 41, H: 1.70, body: { ...WOMAN }, skin: SKIN.fair, hair: { cut: "pony", col: "#8a5a30" }, face: { eye: "#5d7a58" }, stand: "back" },
    judge1: { sex: "m", age: 58, H: 1.76, body: { ...MAN, wa: 85, belly: 0.022, sh: 83 }, skin: SKIN.deep, hair: { cut: "crop", col: "#4a4744", grey: 0.5 }, face: { jaw: 1.05, nose: 1.12 }, stand: "front", stubble: 0.16, moustache: 0.7 },
    judge2: { sex: "m", age: 34, H: 1.84, body: { ...MAN, wa: 72 }, skin: SKIN.olive, hair: { cut: "short", col: "#2b1d15" }, face: { nose: 1.04, eye: "#4a3323" }, stand: "side", stubble: 0.35 },
    judge3: { sex: "f", age: 55, H: 1.65, body: { ...WOMAN, wa: 69, hi: 84, belly: 0.006 }, skin: SKIN.rosy, hair: { cut: "bob", col: "#b9a58a", grey: 0.4 }, face: { eye: "#6d8797" }, stand: "front", glasses: "#2b2a2e" },
    judge4: { sex: "m", age: 27, H: 1.79, body: { ...MAN, sh: 81, ch: 76, wa: 69, arm: 0.86 }, skin: SKIN.brown, hair: { cut: "short", col: "#17120f" }, face: { jaw: 0.97, eye: "#33231a" }, stand: "back" },
    judge5: { sex: "f", age: 30, H: 1.68, body: { ...WOMAN, hi: 78 }, skin: SKIN.tan, hair: { cut: "bun", col: "#1d1512" }, face: { eye: "#3a2618" }, stand: "back" },
    kid0: { sex: "f", age: 13, body: { ...TEEN, wa: 62, hi: 72 }, skin: SKIN.brown, hair: { cut: "pony", col: "#1a1311" }, face: {}, stand: "back" },
    kid1: { sex: "m", age: 14, body: { ...TEEN, sh: 77 }, skin: SKIN.fair, hair: { cut: "short", col: "#a9793f" }, face: { eye: "#5f8296" }, stand: "back" },
    kid2: { sex: "m", age: 12, body: { ...TEEN, sh: 73, wa: 67 }, skin: SKIN.olive, hair: { cut: "mop", col: "#2a1c14" }, face: {}, stand: "back" },
    kid3: { sex: "f", age: 14, body: { ...TEEN, wa: 62, hi: 73 }, skin: SKIN.fair, hair: { cut: "pony", col: "#c79a55" }, face: { eye: "#6a8a9c" }, stand: "back" },
    kid4: { sex: "f", age: 12, body: { ...TEEN, sh: 72, wa: 63 }, skin: SKIN.tan, hair: { cut: "pony", col: "#3a2417" }, face: {}, stand: "back" },
    kid5: { sex: "m", age: 13, body: { ...TEEN }, skin: SKIN.rosy, hair: { cut: "mop", col: "#7a4a28" }, face: { eye: "#6b7f58" }, stand: "back" },
    guest: { sex: "f", age: 48, H: 1.72, body: { ...WOMAN, wa: 66 }, skin: SKIN.brown, hair: { cut: "bob", col: "#231815" }, face: { eye: "#3b281c" }, stand: "front" },
    child: { sex: "m", age: 8, H: 1.28, body: { ...CHILD }, skin: SKIN.fair, hair: { cut: "mop", col: "#8c5a31" }, face: { eye: "#5c7f93" }, stand: "side" },
    security: { sex: "m", age: 44, H: 1.87, body: { ...MAN, sh: 89, ch: 86, wa: 83, belly: 0.012, arm: 1.1, leg: 1.05 }, skin: SKIN.brown, hair: { cut: "bald", col: "#1c1714" }, face: { jaw: 1.08, nose: 1.1 }, stand: "front", stubble: 0.45, ear: true },
    guard0: { sex: "m", age: 38, H: 1.83, body: { ...MAN, sh: 86, ch: 83 }, skin: SKIN.fair, hair: { cut: "short", col: "#5a3d26" }, face: { jaw: 1.05, eye: "#617a86" }, stand: "back", stubble: 0.25, ear: true },
    guard1: { sex: "f", age: 36, H: 1.73, body: { ...WOMAN, sh: 77 }, skin: SKIN.deep, hair: { cut: "bun", col: "#191312" }, face: {}, stand: "front", ear: true },
    camera0: { sex: "m", age: 39, H: 1.78, body: { ...MAN, wa: 79, belly: 0.010 }, skin: SKIN.rosy, hair: { cut: "short", col: "#4a3322" }, face: {}, stand: "side", stubble: 0.7 },
    camera1: { sex: "m", age: 31, H: 1.75, body: { ...MAN }, skin: SKIN.tan, hair: { cut: "short", col: "#1b1512" }, face: {}, stand: "side", stubble: 0.4 },
  };
  const of = who => { const c = CAST[who]; if (!c) throw new Error("People: nobody called " + who); return c; };
  for (let i = 0; i < 6; i++) CAST["kid" + i].H = 1.495;                                        // one height for all six: their towel, their ball and their places on the court are measured from it (venue.js, index.html)
  const headSize = c => (c.age < 10 ? 1.17 : c.age < 16 ? 1.07 : c.sex === "f" ? 0.97 : 1);
  /* the clothes: top polo | blazer | jersey | shirt, legs trousers | shorts | skort, shoe dress | trainer. k = the venue's colours and what differs from the cast's own */
  function kitOf(who, k) { const c = of(who), kid = c.age < 16; return { who, skin: c.skin, hair: c.hair.col, hat: null, top: kid ? "jersey" : "polo", cut: kid ? "shorts" : "trousers", shoe: kid ? "#f0f0ee" : "#26262c", trim: null, ...k }; }
  /* WHO WEARS WHAT at this venue and session: the colours are the venue's own (v = WalkOnData.VENUES[venue].day | night), the cut is GAME-DESIGN:
     the umpire in a jacket where the film shows one (Melbourne, s9 03:36), at the two old clubs, and in the polo of the film in New York (s1 03:55) */
  const worn = new Map();
  function outfit(who, venue, v) {
    v = v || {}; const u = v.umpire || { shirt: "#1d2a4a", trousers: "#1d2a4a" }, bk = (v.ballKids && v.ballKids.kit) || { shirt: "#1d2a4a", stripe: "#f2f2ef", shorts: "#1d2a4a" }, g = v.guests || {}, tn = v.tunnel || {}, key = [who, venue, u.shirt, bk.shirt, bk.stripe].join(), was = worn.get(key); if (was) return was;
    const n = who.replace(/\d+$/, ""), i = +who.slice(n.length) || 0, dress = { shoe: "#1c1a1c", dressShoe: true }, gc = (tn.guardCol || [])[i] || "#1b1b1f";
    const k = n === "umpire" ? (venue === "us-open" ? { shirt: u.shirt, legs: u.trousers, lanyard: false } : { top: "blazer", shirt: u.shirt, legs: u.trousers, tie: venue === "wimbledon" ? "#4a3a6a" : null, inner: venue === "australian-open" ? "#d9dde4" : "#f1efe9", ...dress })
      : n === "judge" ? { shirt: u.shirt, legs: "#d3ccb8", hat: "#f2f2ef", trim: "#e6e2d6", small: true }                                                           // light trousers and a white cap, so they read against the wall
      : n === "kid" ? { shirt: bk.shirt, legs: bk.shorts, hat: bk.stripe, trim: bk.stripe !== bk.shirt ? bk.stripe : null, stripe: venue === "wimbledon", cut: venue === "wimbledon" && of(who).sex === "f" ? "skort" : "shorts" }      // stripes: s4 03:30
      : n === "guest" ? { top: "blazer", shirt: g.adultCol || "#27212f", legs: venue === "australian-open" ? g.adultCol : "#1b1b22", inner: "#efe9df", ...dress }
      : n === "child" ? { shirt: g.childCol || "#3f5f9a", legs: "#23242c", shoe: "#e9e9e6" }
      : n === "camera" ? { shirt: "#2b2e37", legs: "#23252c", hat: "#15151a", shoe: "#1a1a1e", small: true }
      : n === "security" ? { top: "blazer", shirt: (v.escort && /^#(?!000000)/.test(v.escort.col) && v.escort.col) || "#1b1f2a", legs: (v.escort && /^#(?!000000|f)/.test(v.escort.col) && v.escort.col) || "#1b1f2a", tie: "#4c5668", ...dress }
      : lum(gc) > 230 && i ? { top: "shirt", shirt: gc, legs: tone(gc, -0.18), hat: tone(gc, -0.3), ...dress } : { top: "blazer", shirt: gc, legs: gc, tie: "#3a3f55", ...dress };      // the second guard at Wimbledon: a service uniform in khaki (s4 01:15)
    const q = kitOf(who, k); worn.set(key, q); return q;
  }

  /* ---------- a sheet of cloth: base colours and a buffer of folds, drawn the way the pros' pictures are: a few flat steps of light, a dark line where cloth turns under ---------- */
  function pane(fw, r0, r1, st) {                                                             // st: 1 = the full sheet, 2 = every other point, for people who are only ever small on screen
    const w = fw / st, h = (r1 - r0) / st, P = { w, h, r0, dk: new Float32Array(w * h), lt: new Float32Array(w * h), lay: new Uint8Array(w * h), skin: new Uint8Array(w * h), cols: [] };
    P.each = (f, y0 = r0, y1 = r1) => { for (let y = Math.max(r0, y0); y < Math.min(r1, y1); y += st) for (let i = 0, o = (y - r0) / st * w; i < fw; i += st) f(o++, i, y); };
    P.add = (i, v) => { if (v < 0) P.dk[i] = Math.max(P.dk[i], -v); else P.lt[i] = Math.max(P.lt[i], v); };
    /* one fold: a curve through three points (u round the body, row), w its width: a shadow with a lit ridge on one side, thin at both ends */
    P.fold = (a, m, c, wd, s, side = -1) => { const L = Math.hypot(m[0] - a[0], m[1] - a[1]) + Math.hypot(c[0] - m[0], c[1] - m[1]), n = Math.ceil(L * 1.3 / st), q = [2 * m[0] - (a[0] + c[0]) / 2, 2 * m[1] - (a[1] + c[1]) / 2], R = Math.ceil(wd * 2.6);
      for (let k = 0; k <= n; k++) { const t = k / n, x = (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * q[0] + t * t * c[0], y = (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * q[1] + t * t * c[1]; let tx = 2 * (1 - t) * (q[0] - a[0]) + 2 * t * (c[0] - q[0]), ty = 2 * (1 - t) * (q[1] - a[1]) + 2 * t * (c[1] - q[1]); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const e = Math.sqrt(Math.sin(Math.PI * (0.04 + 0.92 * t))) * s, ww = wd * (0.55 + 0.45 * Math.sin(Math.PI * t));
        for (let d = -R; d <= R; d += 0.7 * st) { const px = Math.round((x - ty * d) / st), py = Math.round((y + tx * d - r0) / st); if (py < 0 || py >= h) continue; const i = py * w + ((px % w) + w) % w; P.add(i, -0.30 * e * bump(d, 0, ww)); P.add(i, 0.17 * e * bump(d, side * ww * 1.7, ww)); } } };
    P.line = (i, s) => P.add(i, -s);
    P.finish = (g, cols) => { const I = g.createImageData(w, h), a = I.data; for (let i = 0; i < w * h; i++) { const c = cols[P.lay[i]], x = i % w, y = (i / w) | 0; let m = P.lt[i] * (1 - Math.min(1, P.dk[i] * 3)) - P.dk[i]; m = Math.round((m + (hsh(x, y) - 0.5) * 0.028) * 26) / 26; const gr = 1 + (hsh(x >> 1, y) - 0.5) * 0.030, lift = m > 0 ? 60 * m : 0;
        for (let q = 0; q < 3; q++) a[4 * i + q] = (c[q] * (1 + m) + lift) * gr; a[4 * i + 3] = 255; } return I; };
    return P;
  }
  const lum = h => { const q = rgb(h); return q[0] + q[1] + q[2]; };
  /* what each layer of a sheet is coloured, for one kit: shirt, shirt under the jacket, tie, skin, trim, trousers, buttons, belt, buckle */
  const inks = k => { const jacket = k.top === "blazer", dim = lum(k.shirt) < 240; return { torso: [k.shirt, k.inner || "#f1efe9", k.tie || "#7a2434", k.skin, k.trim || tone(k.shirt, dim ? 0.10 : -0.10), k.legs, jacket ? "#c8a24c" : tone(k.shirt, dim ? 0.45 : -0.35), k.belt || "#241c18", "#b9b4a6"].map(rgb), leg: [k.legs, k.skin, "#f0efeb", k.trim || tone(k.legs, 0.2)].map(rgb), arm: [k.shirt, k.skin, jacket ? k.inner || "#f1efe9" : k.shirt, k.trim || tone(k.shirt, 0.14)].map(rgb) }; };
  const NT = 448, NL = 256, NA = 160, T0 = 118, T1 = 456, L0 = 380, L1 = 792, A0 = 140, A1 = 470, AT = { torso: [0, 152 - T0], leg: [456, 152 - L0], arm: [724, 152 - A0] };      // widths round the body, rows, places on the sheet
  const sheets = new Map(), rngOf = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* THE TOP. u runs round him: 0 = his right side seam, a quarter = the middle of his front, half = his left side, three quarters = his spine */
  function torsoPane(k, sex, st) {
    const key = [st, "t", k.top, sex, !!k.tie, !!k.stripe, !!k.lanyard].join(); let P = sheets.get(key); if (P) return P; P = pane(NT, T0, T1, st);
    const jacket = k.top === "blazer", tucked = k.top === "polo" || k.top === "shirt", r = rngOf(41 + k.top.length * 7), SH = 0, IN = 1, TIE = 2, SKIN1 = 3, TRIM = 4, LEG = 5, BTN = 6, BELT = 7, METAL = 8;
    const hw = y => pick([[118, 34], [130, 50], [142, 64], [156, 76], [190, 81], [330, 76], [456, 84]], y)[1], xf = (i, y) => Math.cos(i / NT * TAU) * hw(y);
    P.each((o, i, y) => { const al = i / NT * TAU, f = Math.sin(al) > 0, x = xf(i, y), a = Math.abs(x); let lay = SH;
      if (f) {
        if (jacket) { const v = (322 - y) * 0.158 * (y < 150 ? 1 + (150 - y) * 0.004 : 1), lap = y < 322 ? 5 + 15 * sm((322 - y) / 120) * (y < 176 ? 1 - 0.35 * sm((176 - y) / 40) : 1) : 0;
          if (y < 322 && a < v) { lay = IN; if (k.tie && a < (y < 152 ? 6.5 : 3.6 + (y - 152) * 0.030)) lay = TIE; if (!k.tie && y < 172 && a < (172 - y) * 0.36) lay = SKIN1; if (a > v - 3.5) P.line(o, 0.34); if (!k.tie && a < 0.8 && y > 172) P.line(o, 0.22); if (k.tie && lay === TIE) { if (y > 149 && y < 153) P.line(o, 0.35); else if ((x + y * 0.7 + 400) % 11 < 2.4) P.add(o, 0.18); if (a > (y < 152 ? 5.4 : 2.6 + (y - 152) * 0.030)) P.line(o, 0.25); } }
          else if (y < 322 && a < v + lap) { const e = a - v; P.add(o, 0.05); if (e > lap - 1.3) P.line(o, 0.42); if (e < 1) P.add(o, 0.12); if (Math.abs(y - 182 - (a - v) * 0.5) < 1.1 && e > lap * 0.42) P.line(o, 0.45); }      // the lapel, its edge and its notch
          else if (a < 1 && y >= 322) P.line(o, 0.45);
          if (y > 352 && a < (y - 352) * 0.20) lay = LEG;                                                                       // cut away under the button
          else if (y > 352 && a < (y - 352) * 0.20 + 1.4) P.line(o, 0.4);
          for (const by of [326, 350]) if ((x + 5) ** 2 + (y - by) ** 2 < 6.5) { lay = BTN; if (y > by) P.line(o, 0.25); }
          for (const s of [-1, 1]) { const px = x * s; if (px > 34 && px < 64 && Math.abs(y - 374 - (px - 49) * 0.06) < 1.1) P.line(o, 0.42); if (px > 34 && px < 64 && y > 375 && y < 389 && (px < 35.2 || px > 62.8 || y > 387)) P.line(o, 0.20); }      // flap pockets
          if (x < -30 && x > -50 && Math.abs(y - 214 + (x + 40) * 0.10) < 3) { P.line(o, Math.abs(y - 214 + (x + 40) * 0.10) > 1.8 ? 0.36 : 0.02); }          // the breast pocket, on his left
        } else if (k.top === "jersey") { const nk = 146 - a * a * 0.018; if (y < nk) lay = SKIN1; else if (y < nk + 4.5) { lay = TRIM; if (y > nk + 3.2) P.line(o, 0.25); } }
        else { const open = k.top === "shirt" ? 158 : 166, sl = (open - y) * 0.42; if (y < open && a < sl) lay = SKIN1; else if (y < open && a < sl + 2) P.line(o, 0.3);
          const end = k.top === "shirt" ? 400 : 206; if (a < 5.5 && y >= open - 2 && y < end) { if (a > 4.3) P.line(o, 0.24); else if (a < 0.7) P.line(o, 0.10); else P.add(o, 0.03); } if (y >= end && y < end + 1.5 && a < 5.5) P.line(o, 0.3);      // the placket and its buttons
          for (let by = open + 9, n = 0; by < end - 4; by += k.top === "shirt" ? 32 : 18, n++) if (x * x + (y - by) ** 2 < 3.4) { lay = BTN; if (y > by) P.line(o, 0.2); }
          if (x < -28 && x > -56 && k.top === "shirt" && y > 206 && y < 246 && (x > -29.4 || x < -54.6 || y < 211 || y > 244.6)) P.line(o, 0.18); }
        if (k.lanyard && y > 140 && y < 292) { const e = a - 3 - (292 - y) * 0.16; if (y < 262 && Math.abs(e) < 1.3) { lay = TRIM; } if (y >= 262 && a < 9) { lay = y < 268 ? TRIM : IN; if (a > 7.6 || y > 290) P.line(o, 0.35); if (y > 272 && y < 281 && x > -6 && x < 0) lay = SKIN1; if (y > 283 && y < 285.5 && a < 6) P.line(o, 0.4); } }
      } else { if (k.top !== "jersey" && y > 156 && y < 158.2) P.line(o, 0.15); if (jacket) { if (a < 0.9 && y > 150) P.line(o, 0.20); if (a < 1.3 && y > 392) P.line(o, 0.5); } if (y < 126 && !jacket) lay = TRIM; }
      if (k.stripe && k.top === "jersey" && y > 176 && y < 380 && ((y - 176) % 24) < 4.2) lay = TRIM;
      if (tucked && y >= 386) { lay = y < 398 ? BELT : LEG; if (y < 387.2 || (y > 396.6 && y < 399)) P.line(o, 0.4); if (y < 398) { if (f && a < 7.5) { lay = METAL; if (a < 5 && y > 388.6 && y < 395.4) lay = BELT; } else if (((i + 8) % 56) < 5) { lay = LEG; } } }
      P.lay[o] = lay; if (lay === SKIN1) P.skin[o] = 1;
      /* what lies in shade: under the arms, under the chin, over the belt, and the side seam */
      const side = Math.abs(Math.cos(al)); if (lay !== SKIN1) { P.add(o, -0.20 * Math.pow(side, 7) * sm((y - 176) / 30) * (1 - 0.6 * sm((y - 300) / 60))); if (y > 180 && side > 0.9997) P.line(o, 0.22); if (y < 150) P.add(o, -0.16 * (1 - (y - T0) / 32)); if (tucked && y > 372 && y < 386) P.add(o, -0.16 * (y - 372) / 14); if (!f) P.add(o, -0.05); if (f) P.add(o, 0.07 * bump(y, 196, 26) * bump(a, 38, 22)); }
      else P.add(o, -0.20 * (1 - sm((y - 128) / 22)) - 0.03); });
    /* folds: from the armpits across the ribs, a pull at each shoulder, blousing over the belt or a soft hem, the hollow of the back */
    const F = (a, m, c, w, s, side) => { P.fold(a, m, c, w * (0.85 + 0.3 * r()), s * (0.8 + 0.4 * r()) * (k.top === "blazer" ? 0.75 : 1), side); }, u = q => q * NT, low = jacket ? 440 : tucked ? 384 : 418;
    for (const s of [1, -1]) { const m = q => u(0.25 + s * (0.25 - q));                       // q = how far round from his side seam toward the middle of the front (0 .. 0.25), negative = to the back
      F([m(0.015), 214], [m(0.045), 262], [m(0.115), 306], 4.4, 1, s); F([m(0.006), 236], [m(0.03), 300], [m(0.075), 352], 4, 0.9, s); F([m(0.045), 176], [m(0.062), 198], [m(0.055), 226], 3.4, 0.8, s); F([m(0.09), 158], [m(0.08), 176], [m(0.05), 196], 3, 0.6, -s);
      F([m(-0.02), 214], [m(-0.06), 268], [m(-0.13), 322], 4.6, 1, s); F([m(-0.005), 250], [m(-0.03), 312], [m(-0.085), 364], 4, 0.9, s); F([m(-0.05), 172], [m(-0.07), 206], [m(-0.05), 240], 4, 0.8, -s); F([m(-0.11), 188], [m(-0.14), 240], [m(-0.21), 300], 4.4, 0.7, s);
      if (sex === "f") { F([m(0.02), 226], [m(0.07), 222], [m(0.13), 236], 4, 0.8, 1); F([m(0.02), 318], [m(0.05), 330], [m(0.1), 326], 3.4, 0.7, 1); }
      if (jacket) { F([m(0.02), 330], [m(0.09), 322], [m(0.17), 324], 4, 0.9, 1); F([m(0.03), 350], [m(0.10), 338], [m(0.17), 330], 3.6, 0.7, 1); F([m(-0.03), 352], [m(-0.12), 340], [m(-0.22), 344], 4.4, 0.8, 1); } }
    if (!jacket) for (let q = 0; q < 17; q++) { const x = (q + 0.2 + 0.6 * r()) / 17 * NT, h = tucked ? 22 + 34 * r() : 40 + 60 * r(); F([x + 5 * (r() - 0.5), low - h], [x + 7 * (r() - 0.5), low - h * 0.5], [x + 4 * (r() - 0.5), low + 2], tucked ? 3 : 4.2, tucked ? 0.85 : 0.55, r() < 0.5 ? 1 : -1); }
    if (!tucked) P.each((o, i, y) => { const hem = jacket ? 446 : 424; if (P.lay[o] === LEG) return; if (y > hem - 9 && y < hem - 7.6) P.line(o, 0.16); if (y > hem - 2) P.line(o, 0.32); }, 400);
    sheets.set(key, P); return P;
  }
  /* ONE LEG (the other is its mirror): u 0 = the outside seam, a quarter = the crease in front, half = the inside, three quarters = the crease behind */
  function legPane(k, sex, st) {
    const key = [st, "l", k.cut, lum(k.legs) > 470, !!k.trim && k.trim !== k.legs, sex].join(); let P = sheets.get(key); if (P) return P; P = pane(NL, L0, L1, st); const r = rngOf(97), long = k.cut === "trousers", hem = long ? 792 : HEMS[k.cut], u = q => q * NL, light = lum(k.legs) > 470;
    P.each((o, i, y) => { const al = i / NL * TAU, sn = Math.sin(al), cs = Math.cos(al), lay = y < hem ? 0 : y < 706 ? 1 : 2; P.lay[o] = lay; if (lay === 1) P.skin[o] = 1;
      if (lay === 0) { P.add(o, -0.15 * sm((-cs - 0.35) / 0.65) * (1 - 0.35 * sm((y - 560) / 200))); if (i < 1 || i >= NL - 1 || Math.abs(i - NL / 2) < 0.6) P.line(o, 0.20);                                              // the inside of the leg is in the other one's shade; the seams
        if (long) { const c = Math.abs(i - NL / 4), d = Math.abs(i - NL * 3 / 4), g = sm((y - 430) / 60); if (c < 1.1) P.add(o, 0.17 * g); else if (c < 3.2 && i > NL / 4) P.line(o, 0.15 * g); if (d < 1.1) P.add(o, 0.10 * g); else if (d < 3 && i > NL * 3 / 4) P.line(o, 0.13 * g); if (y > 776) P.line(o, 0.10); if (y > 783) P.line(o, 0.34); }      // the ironed crease and the hem
        else { if (y > hem - 9 && y < hem - 7.4) P.line(o, 0.18); if (y > hem - 2) P.line(o, 0.38); if (i > 2 && i < 9 && k.trim && k.trim !== k.legs) P.lay[o] = 3; }
        if (sn > 0) { const p = i - (8 + (y - 392) * 0.62); if (y > 392 && y < 432 && Math.abs(p) < 1.1) P.line(o, 0.36); }                                 // the pocket
        else if (long && y > 424 && y < 426 && i > NL * 0.63 && i < NL * 0.86) P.line(o, 0.30); }
      else if (lay === 1) { P.add(o, -0.15 * sm((-cs - 0.2) / 0.8) - 0.20 * (1 - sm((y - hem) / 22))); if (sn > 0) { P.add(o, -0.15 * bump(y, 590, 5) * bump(cs, 0, 0.45)); P.add(o, 0.11 * bump(y, 574, 9) * bump(cs, 0.05, 0.35)); P.add(o, 0.08 * bump(y, 640, 40) * bump(cs, 0.25, 0.22)); P.add(o, -0.08 * bump(y, 560, 8) * bump(Math.abs(cs), 0.55, 0.2)); } else { P.add(o, -0.16 * bump(y, 574, 5)); P.add(o, 0.09 * bump(y, 624, 24) * bump(cs, -0.3, 0.3)); P.add(o, -0.10 * bump(y, 660, 14) * bump(cs, 0, 0.25)); } }
      else { if (y < 716 && (i % 4) < 1.4) P.line(o, 0.08); if (y < 708) P.line(o, 0.25); P.add(o, -0.12 * sm((-cs - 0.1) / 0.9)); if (y > 712 && ((y + (vn(i / 9, 3) * 8)) % 13) < 1.6) P.line(o, 0.10); } });
    const F = (a, m, c, w, s, side) => P.fold([u(a[0]), a[1]], [u(m[0]), m[1]], [u(c[0]), c[1]], w * (0.85 + 0.3 * r()), s * (light ? 0.9 : 1.05), side);
    F([0.46, 440], [0.36, 434], [0.22, 420], 3.6, 0.9, -1); F([0.48, 456], [0.38, 456], [0.24, 446], 3.4, 0.8, -1); F([0.5, 470], [0.42, 478], [0.31, 474], 3.2, 0.7, -1); F([0.54, 446], [0.63, 456], [0.74, 450], 4, 0.9, -1); F([0.52, 466], [0.62, 482], [0.72, 484], 3.6, 0.8, -1);      // whiskers from the crotch
    if (long) { F([0.10, 440], [0.13, 510], [0.10, 590], 5, 0.55, 1); F([0.38, 500], [0.35, 560], [0.39, 640], 4.6, 0.55, -1); F([0.90, 450], [0.87, 540], [0.91, 640], 5, 0.5, -1); F([0.62, 610], [0.66, 680], [0.62, 740], 4.6, 0.5, 1);
      F([0.42, 566], [0.32, 576], [0.21, 570], 3.4, 0.6, -1); F([0.08, 590], [0.17, 598], [0.27, 590], 3.2, 0.5, -1); F([0.60, 566], [0.70, 574], [0.84, 564], 3.8, 0.85, -1); F([0.62, 582], [0.74, 592], [0.86, 584], 3.4, 0.7, -1);
      F([0.40, 734], [0.28, 746], [0.12, 736], 4, 1.05, -1); F([0.44, 752], [0.30, 764], [0.13, 757], 3.8, 0.95, -1); F([0.58, 742], [0.70, 750], [0.82, 744], 3.4, 0.6, -1); }      // behind the knee, and the break over the shoe
    else for (const q of [0.08, 0.19, 0.33, 0.44, 0.62, 0.74, 0.88]) F([q, 430 + 40 * r()], [q + 0.03 * (r() - 0.5), (450 + hem) / 2], [q + 0.02, hem - 2], 4.2, 0.6, r() < 0.5 ? 1 : -1);
    sheets.set(key, P); return P;
  }
  const HEMS = { shorts: 548, skort: 536 }, SLEEVE = { polo: 262, jersey: 256, shirt: 400, blazer: 404 };
  /* ONE ARM: u 0 = its outside, a quarter = the front, half = the side to his ribs */
  function armPane(k, sex, st) {
    const key = [st, "a", k.top, !!k.trim, !!k.stripe].join(); let P = sheets.get(key); if (P) return P; P = pane(NA, A0, A1, st); const r = rngOf(53), hem = SLEEVE[k.top], u = q => q * NA, long = hem > 300;
    P.each((o, i, y) => { const al = i / NA * TAU, cs = Math.cos(al), sn = Math.sin(al); let lay = y < hem ? 0 : k.top === "blazer" && y < 412 ? 2 : 1; if (k.top === "jersey" && y > hem - 8 && y < hem && k.trim) lay = 3; if (k.stripe && k.top === "jersey" && y > 176 && y < hem - 8 && ((y - 176) % 24) < 4.2) lay = 3; P.lay[o] = lay; if (lay === 1) P.skin[o] = 1;
      if (lay !== 1) { P.add(o, -0.20 * sm((-cs - 0.25) / 0.75)); if (y > hem - 2.2 && lay !== 2) P.line(o, 0.40); if (y > hem - 11 && y < hem - 9.4) P.line(o, 0.16); if (Math.abs(i - NA / 2) < 0.6) P.line(o, 0.16); if (k.top === "blazer" && y > 380 && y < hem - 4 && Math.abs(i - NA * 0.80) < 1.4 && (y % 9) < 4) P.add(o, 0.4); if (k.top === "shirt" && y > 384) { P.lay[o] = 0; if (y < 385.4) P.line(o, 0.3); } }
      else { P.add(o, -0.16 * sm((-cs - 0.2) / 0.8) - 0.22 * (1 - sm((y - hem) / 18))); if (sn > 0) { P.add(o, 0.08 * bump(cs, 0.1, 0.4) * bump(y, 330, 40)); P.add(o, -0.11 * bump(y, 296, 4) * bump(cs, 0, 0.6)); } else P.add(o, -0.10 * bump(y, 300, 7) * bump(cs, 0.1, 0.5)); if (y > 404 && y < 406) P.line(o, 0.07); } });
    const F = (a, m, c, w, s, side) => P.fold([u(a[0]), a[1]], [u(m[0]), m[1]], [u(c[0]), c[1]], w * (0.85 + 0.3 * r()), s, side);
    F([0.44, 206], [0.30, 196], [0.14, 176], 3.4, 0.9, -1); F([0.48, 222], [0.34, 222], [0.18, 208], 3.4, 0.8, -1); F([0.56, 206], [0.70, 198], [0.86, 178], 3.4, 0.9, 1); F([0.54, 224], [0.68, 226], [0.82, 212], 3.2, 0.7, 1); F([0.03, 190], [0.05, 220], [0.02, Math.min(hem, 256)], 3.6, 0.6, 1);
    if (long) { F([0.42, 284], [0.28, 294], [0.12, 286], 3.4, 0.95, -1); F([0.44, 302], [0.30, 312], [0.14, 306], 3.2, 0.8, -1); F([0.60, 290], [0.74, 300], [0.90, 292], 3.2, 0.7, -1); F([0.20, 330], [0.24, 356], [0.18, 386], 3.6, 0.6, 1); F([0.70, 320], [0.66, 352], [0.72, 390], 3.6, 0.6, -1); F([0.02, 250], [0.95, 300], [0.98, 340], 3.4, 0.4, 1); }
    sheets.set(key, P); return P;
  }

  /* ---------- hair: where it ends (degrees from the nose, row), how thick it stands off the skull, and what kind (body3d.js grows the locks) ---------- */
  const NAPE = [[103, 72], [110, 92], [130, 102], [180, 106]];
  const CUTS = {
    short: { edge: [[0, 34], [16, 33], [32, 37], [44, 44], [54, 54], [61, 74], [73, 77], [79, 62], [92, 60], ...NAPE], type: "straight", wide: 45, k: [0.78, 0.9, 0.5, 1, 1, 0.8] },
    side: { edge: [[0, 29], [14, 31], [26, 26], [38, 30], [50, 46], [58, 60], [63, 73], [74, 75], [80, 62], [92, 60], ...NAPE], type: "straight", wide: 44, k: [0.95, 0.8, 0.38, 0.9, 0.9, 0.5] },      // a high forehead, combed over from the side
    crop: { edge: [[0, 32], [20, 31], [36, 36], [48, 46], [57, 58], [62, 74], [74, 76], [80, 62], [92, 60], ...NAPE], type: "buzz", wide: 41 },
    bald: { edge: [[0, 30], [24, 27], [40, 33], [52, 50], [60, 62], [64, 74], [74, 75], [80, 62], [92, 60], ...NAPE], type: "buzz", wide: 41, thin: 0.45 },               // shaved: only its shadow
    mop: { edge: [[0, 48], [10, 46], [20, 50], [34, 48], [46, 56], [58, 70], [70, 76], [80, 66], [94, 66], [104, 80], [112, 98], [130, 108], [180, 112]], type: "wave", wide: 47, k: [0.82, 0.95, 0.6, 1, 1, 0.75] },
    pony: { edge: [[0, 32], [22, 33], [40, 40], [52, 52], [60, 66], [68, 70], [78, 60], [94, 58], [104, 72], [114, 86], [140, 94], [180, 96]], type: "pull", wide: 42, tail: 1, k: [0.42, 0.8, 0.30, 0.8, 0.8, 0.6] },
    bun: { edge: [[0, 31], [22, 32], [40, 40], [52, 52], [60, 64], [68, 68], [78, 60], [94, 58], [104, 72], [114, 86], [140, 94], [180, 96]], type: "pull", wide: 42, bun: 1, k: [0.42, 0.8, 0.26, 0.8, 0.8, 0.5] },
    bob: { edge: [[0, 34], [10, 32], [24, 38], [36, 50], [43, 72], [50, 104], [60, 118], [90, 126], [180, 130]], type: "fall", wide: 45, fall: 134, hide: true },
  };
  const HAIR3 = (h, grey) => { const c = rgb(h), g = [168, 164, 158], q = mix3(c, g, (grey || 0) * 0.5); return [q.map(v => v * 0.50), q, mix3(q, grey ? g : [255, 214, 160], grey ? 0.42 : 0.24)]; };
  function strand(type, i, y, k) { if (type === "buzz") return 0.35 + 0.4 * (hsh(i, y) - 0.5) + 0.25 * (vn(i / 3, y / 3) - 0.5); const b = type === "wave" ? 3.2 * Math.sin(y * 0.22 + vn(i / 14, y / 20) * 5) : 1.2 * Math.sin(y * 0.1), q = type === "pull" ? y * 0.9 + i * 0.22 : i + (y - 40) * 0.35 + b, l = type === "pull" ? i : y; return 0.52 + 0.75 * (vn(q / 1.9, l / 26) - 0.5) + 0.55 * (vn(q / 6, l / 34 + 9) - 0.5) - k / 600; }
  /* THE HEAD, unrolled: every point knows how many degrees it is from the nose and where it lies seen from the front, and gets its skin, feature or hair */
  function headPane(c, k, D, st) {
    const { half } = root.Body3D.headRow(D), pw = HEADW / st, P = { w: pw, h: 152 / st, rgb: new Uint8ClampedArray(pw * 152 / st * 4), skin: new Uint8Array(pw * 152 / st) }, wide = new Float32Array(181), lab = new Uint8Array(HEADW * 152), cut = CUTS[c.hair.cut], pal = HAIR3(k.hair, c.hair.grey), base = rgb(k.skin), fem = c.sex === "f", kid = c.age < 16, old = clamp((c.age - 34) / 26, 0, 1), tiny = c.age < 10 ? 1 : 0, soft = tiny ? 0.55 : kid ? 0.8 : 1, fa = c.face, seed = [...k.who].reduce((v, q) => v + q.charCodeAt(0), 0);
    const deep = base[0] + base[1] + base[2] < 330, lip = mix3(base, deep ? [120, 52, 48] : [186, 74, 66], fem ? 0.62 : kid ? 0.42 : 0.34), blood = mix3(base, [206, 92, 70], 0.55), iris = rgb(fa.eye || "#4a3222"), brow = mix3(pal[0], pal[1], deep ? 0.1 : 0.45), lash = [30, 20, 18], capC = k.hat && rgb(k.hat), smile = fa.smile == null ? 0.5 : fa.smile;
    for (let y = 0; y < 152; y += st) { for (let g = 0; g <= 180; g += 6) wide[g] = half(y, g); for (let i = 0; i < HEADW; i += st) {
      const al = (i + 0.5) / HEADW * TAU, ph = Math.abs(((al * 360 / TAU - 90 + 540) % 360) - 180), g0 = Math.floor(ph / 6) * 6, f = Math.sin(al) > 0, x = Math.cos(al) * (wide[g0] + (wide[Math.min(180, g0 + 6)] - wide[g0]) * (ph - g0) / 6), a = Math.abs(x), y1 = y, o = y / st * pw + i / st, n = hsh(i >> 1, y) - 0.5;
      let m = 1, C = base, hair = 0;
      const jaw = 119 - 25 * sm((ph - 12) / 70), under = sm((y - jaw + 2) / 6);
      if (f && y > 34 && a < 36) {
        const pf = 1 - under;
        m += pf * soft * (0.06 * bump(y, 47, 9) * bump(x, 0, 17) + 0.10 * bump(x, 0, 2.6) * sm((y - 59) / 7) * (1 - sm((y - 83) / 4)) + 0.09 * bump(a, 19, 7) * bump(y, 80, 6) + 0.06 * bump(y, 113.5, 4) * bump(x, 0, 7)
          - 0.13 * sm((a - 21) / 11) - (0.13 + 0.05 * old) * bump(y, 67, 5) * bump(a, 14, 9) - 0.12 * bump(y, 73, 8) * bump(a, 7.2, 2.4) - 0.13 * bump(a, 8.6, 1.8) * bump(y, 84, 4) - (0.07 + 0.06 * old) * bump(a, 25, 6) * bump(y, 97, 9)
          - 0.05 * bump(x, 0, 1.4) * bump(y, 93, 3) - 0.14 * bump(y, 108, 2) * bump(x, 0, 8));
        if (y > 87 && y < 90.5 && a < 7.5) m -= 0.24 * (1 - Math.abs(y - 88.6) / 2.6);                                                         // under the nose
        if (y > 86 && y < 89 && a > 2.2 && a < 5.4) m -= 0.34;                                                                              // nostrils
        C = mix3(C, blood, pf * (0.20 * bump(a, 20, 6) * bump(y, 83, 6) + 0.16 * bump(x, 0, 4) * bump(y, 85, 4)) * (kid || fem ? 1.4 : 1));
        if (old > 0) { m -= old * 0.17 * bump(a - (9.5 + (y - 88) * 0.36), 0, 1.1) * sm((y - 86) / 4) * (1 - sm((y - 103) / 4)); m -= old * 0.12 * (bump(y, 44 + a * 0.05, 0.9) + bump(y, 50 + a * 0.06, 0.9)) * (1 - sm((a - 16) / 5)); m -= old * 0.15 * bump(y, 77 - (a - 15) * 0.06, 1.2) * bump(a, 15, 7); m -= old * 0.13 * (a > 23 && a < 28 && Math.abs((y - 70) - (a - 23) * (y > 70 ? 0.6 : -0.6)) < 0.8 ? 1 : 0); }      // nose to mouth, brow, under and beside the eyes
        /* mouth */
        const mw = fem ? 10.5 : 11.5, q = a / mw, ml = 100.4 - q * q * 1.6 * smile; if (q < 1.05) { const up = 3.1 * (1 - q * q) * (fem ? 1.15 : 0.9) * (1 - 0.22 * bump(x, 0, 1.6)), lo = 4.3 * (1 - q * q) * (fem ? 1.12 : 0.9), d = y - ml; if (d < 0 && d > -up) { C = mix3(C, lip, 0.9); m -= 0.13; } else if (d > 0 && d < lo) { C = mix3(C, lip, 0.8); m += 0.05 * (1 - Math.abs(d - lo * 0.5) / lo); } if (Math.abs(d) < 0.85) { C = mix3(C, [70, 30, 28], 0.62 * (1 - 0.35 * q)); m -= 0.10; } }
        if (q > 0.95 && q < 1.25 && Math.abs(y - ml) < 1.6) m -= 0.14;
        /* eyes: lid line, white, iris, light in the eye */
        const dx = a - 15.6, ew = tiny ? 7.7 : kid ? 7.1 : fem ? 6.6 : 6.3, e = dx / ew, eh = (tiny ? 4.9 : kid ? 4.1 : fem ? 3.5 : 3.0) - 0.5 * old; if (Math.abs(e) < 1.18) { const cv = Math.max(0, 1 - e * e), top = 69.8 - eh * Math.pow(cv, 0.75) - e * 0.35, bot = 70.4 + 2.3 * cv - e * 0.3;
          if (y >= top - 0.4 && y <= bot && cv > 0) { C = [231, 221, 208]; m = 0.95 - 0.20 * sm((top + 2 - y) / 2) - 0.12 * Math.abs(e); const ix = x - Math.sign(x) * 15.4, r2 = Math.hypot(ix, (y - 69.7) * 1.02); if (r2 < 3.15 + 0.6 * tiny) { C = r2 < 1.35 + 0.2 * tiny ? [16, 12, 12] : r2 > 2.5 + 0.6 * tiny ? iris.map(v => v * 0.45) : iris; m = 1; } if (Math.abs(ix + 1.0) < 0.75 && Math.abs(y - 68.4) < 0.7) { C = [250, 248, 244]; m = 1; } }
          if (y >= top - (fem ? 1.9 : 1.5) && y < top) { C = mix3(base, lash, fem ? 0.92 : 0.80); m = 1; } else if (Math.abs(y - top + 3.2) < 0.8) m -= 0.17; else if (y > bot && y < bot + 1.2) { m -= fem ? 0.26 : 0.18; } }
        /* brows */
        { const b = (a - 7) / 19, th = (fem ? 1.35 : 2.2) * (fa.brow || 1) * (tiny ? 0.6 : kid ? 0.8 : 1) * (1 - 0.55 * sm((b - 0.55) / 0.5)), yb = 61.4 - (fem ? 3.4 : 2.4) * Math.sin(Math.PI * clamp(b * 0.78 + 0.05, 0, 1)) + (b > 0.8 ? (b - 0.8) * 6 : 0); if (b > 0 && b < 1.04 && Math.abs(y - yb) < th) { C = mix3(C, brow, (0.86 - 0.16 * old) * (1 - 0.3 * Math.abs(y - yb) / th) * (0.85 + 0.3 * hsh(i, y + 7))); m = 0.98; } }
        /* beard, stubble, moustache */
        const st = c.stubble || 0, mo = c.moustache || 0; if (st || mo) { const chin = sm((y - 101) / 5) * (1 - 0.5 * under), chk = sm((y - (112 - (a - 12) * 1.15)) / 7) * sm((a - 10) / 6), lipz = bump(y, 94.2, 2.7) * (1 - sm((a - 12) / 3)), inLip = q < 0.95 && Math.abs(y - ml - 0.8) < 3.4 ? 0.15 : 1, w = clamp(Math.max(st * Math.max(chin * (a < 24 ? 1 : 0.8), chk), (st * 0.9 + mo) * lipz) * inLip, 0, 0.9) * (y < 126 ? 1 : 1 - sm((y - 126) / 5)); if (w > 0.02) C = mix3(C, pal[0], w * (0.55 + 0.5 * hsh(i, y))); }
        if (c.glasses) { const gx = (a - 15.8) / 10.2, gy = (y - 70.5) / 7.2, g = Math.pow(gx * gx * gx * gx + gy * gy * gy * gy, 0.25); if (Math.abs(g - 1) < 0.10 || (a < 6 && Math.abs(y - 67.5) < 0.9)) { C = rgb(c.glasses); m = 1; } else if (g < 0.9) { m += 0.05; if (Math.abs(a - 15 + (y - 70) * 0.9) < 1) m += 0.10; } }
      }
      if (c.glasses && ph > 50 && ph < 96 && Math.abs(y - 67) < 1.1) { C = rgb(c.glasses); m = 1; }
      m -= under * ((kid ? 0.20 : 0.30) * (1 - sm((y - jaw - 5) / 14)) + 0.09);                                    // the jaw's shadow, and a neck that is never as light as the face
      if (y > 118 && f) m -= 0.05 * bump(a, 11, 2) * sm((y - 122) / 8);
      m -= 0.05 * sm((ph - 60) / 40) * (1 - under);
      /* hair */
      const T = pick(cut.edge, ph)[1] + 2.6 * (vn(i / 3.1, seed) - 0.5) + (ph > 100 ? 2 : 0) * (vn(i / 1.7, 9) - 0.5); hair = clamp((T - y1) / 3.4 + 0.5 + (hsh(i, y + 40) - 0.5) * 0.7, 0, 1); if (cut.thin) hair *= cut.thin * (0.75 + 0.5 * hsh(i, y)) * (y < 16 || ph < 90 ? 0.75 : 1);
      const parted = c.hair.cut === "side" ? bump(x, 17, 1.3) * (f || y < 14 ? 1 : 0) * (y < 36 ? 1 : 0) : 0;
      if (hair > 0) { const v = strand(cut.type, i, y, y); let h3 = v < 0.5 ? mix3(pal[0], pal[1], clamp(v * 2, 0, 1)) : mix3(pal[1], pal[2], clamp(v * 2 - 1, 0, 1)); if (parted > 0.05) h3 = mix3(h3, base, parted * 0.7); if (c.hair.grey) h3 = mix3(h3, [196, 192, 186], c.hair.grey * (cut.type === "buzz" ? 0.7 * hsh(i, y + 90) : 0.75 * sm(vn(i / 1.4, y / 22 + 40) * 2.4 - 1.1)) * (ph > 45 ? 1.25 : 0.8)); C = mix3(C.map(q => q * m), h3, hair); m = 1; } else if (y1 > T && y1 < T + 5) m -= 0.13 * (1 - (y1 - T) / 5);                      // hair throws a little shade on the skin under it
      if (capC) { const line = 41 + 15 * sm((ph - 34) / 110), d = line - y; if (d > 0) { C = capC; const seam = Math.abs(((ph + 360) % 60) - 30) > 29.1; m = d < 1.6 ? 0.62 : d < 6 && ph > 40 ? 0.93 : seam ? 0.84 : 1 + 0.07 * bump(y, 18, 12) * (f ? 1 : 0) - 0.10 * sm((ph - 60) / 60) - 0.05 * (vn(i / 7, y / 6) - 0.5) - (y < 3 ? 0.2 : 0); hair = 0; if (ph > 158 && y > 40 && !fem) { const g = Math.hypot((180 - ph) / 20, (y - 57) / 15); if (g < 1) { C = mix3(pal[0], pal[1], hsh(i, y)); m = 1; hair = 1; } else if (g < 1.12) m = 0.6; } } else if (d > -4 && hair < 0.4) m -= 0.20 * (1 + d / 4); }
      if (hair > 0.5 && !cut.thin) for (let p = 0; p < st; p++) for (let q = 0; q < st; q++) lab[(y + p) * HEADW + i + q] = 1; if (hair < 0.4 && !(capC && y < 41 + 15 * sm((ph - 34) / 110))) P.skin[o] = 1;
      m = Math.round((m + n * 0.02) * 30) / 30; const gr = 1 + n * 0.03, li = m > 1 ? 40 * (m - 1) : 0; for (let q = 0; q < 3; q++) P.rgb[4 * o + q] = (C[q] * m + li) * gr; P.rgb[4 * o + 3] = 255;
    } }
    D.hair = { lab, pal: pal.map(p => p.map(v => clamp(v / 255, 0, 1))), type: cut.type, k: (cut.k || [1, 1, 1, 1, 1, 1]).map((v, i) => v * (st > 1 ? [1.1, 1.3, 1, 1.3, 1.3, 1][i] : 1)) }; return P;
  }

  /* ---------- one person: the numbers body3d.js needs, his sheet, and the tailor ---------- */
  const rowsAt = (x, w) => { const T = [150, 196, 298, 408, 466, 480]; return T.map((y, i) => [y, x[i] - w, x[i] + w, x[i] - w, x[i] + w]); };
  function* steps(k) {                                                                          // one stop after each piece, so warm() can spread the work over many pictures
    const st = k.small ? 2 : 1, c = of(k.who), b = c.body, cut = CUTS[c.hair.cut], fem = c.sex === "f", kid = c.age < 16, h0 = cut.wide, face = fem ? 31.5 : kid ? 32.5 : 34.5, hs = headSize(c);
    const arm = [b.sh, b.sh, b.sh + 14, b.sh + 19, b.sh + 13, b.sh + 12], flip = T => T.map(r => [r[0], -r[2], -r[1], -r[4], -r[3]]), leg = [[380, 42], [480, 43], [572, 45], [764, 49], [796, 49]].map(([y, x]) => [y, x - 20, x + 20, x - 20, x + 20]), aR = rowsAt(arm, 16);
    const head = [[1, 7], [4, 17], [9, 27], [16, h0 * 0.80], [25, h0 * 0.92], [36, h0], [48, h0], [56, h0 * 0.985], [62, face + 5], [72, face + 1.5], [84, face], [94, face - 2], [104, face - 4], [114, 31], [122, 31], [134, 31], [148, 31]].map(([y, w]) => [y, -w, w, -w, w]);
    const D = { id: "person:" + k.who, f: [280, 140], b: [0, 0], head, torso: [[122, 40], [300, 76], [470, 80]].map(([y, w]) => [y, -w, w, -w, w]), armR: aR, armL: flip(aR), legR: leg, legL: flip(leg), hem: 400, brim: !!k.hat, noEars: !!cut.hide,
      col: { shirt: k.shirt, shorts: k.legs, shoe: k.shoe, cap: k.hat || "#ffffff", skin: k.skin, face: hex(rgb(k.skin).map(v => v * 0.93)), hand: hex(rgb(k.skin).map(v => v * 0.99)) }, kitShoe: k.shoe, dress: K => tailor(K, k, c) };
    const HP = headPane(c, k, D, st); yield; const TP = torsoPane(k, c.sex, st); yield; const LP = legPane(k, c.sex, st), AP = armPane(k, c.sex, st); yield;
    const canvas = root.document.createElement("canvas"); canvas.width = W / st; canvas.height = 800 / st; const g = canvas.getContext("2d", { willReadFrequently: true }); g.fillStyle = k.shirt; g.fillRect(0, 0, W / st, 800 / st);
    const mask = new Uint8Array((W >> 1) * 400 * 4), up = 2 / st, bare = (Pn, X, Y) => { for (let y = 0; y * up < Pn.h; y++) for (let x = 0; x * up < Pn.w; x++) if (Pn.skin[y * up * Pn.w + x * up]) mask[4 * (((Y >> 1) + y) * (W >> 1) + (X >> 1) + x)] = 255; };
    for (let n = 3; n < mask.length; n += 4) mask[n] = 255;
    const ink = inks(k); for (const [Pn, [X], cols] of [[TP, AT.torso, ink.torso], [LP, AT.leg, ink.leg], [AP, AT.arm, ink.arm]]) { const I = Pn.finish(g, cols); g.putImageData(I, X / st, 152 / st); g.putImageData(I, X / st + Pn.w, 152 / st, 0, 0, 3, Pn.h); bare(Pn, X, 152); }      // 3 columns more, so nothing shows at the seam
    g.putImageData(new root.ImageData(HP.rgb, HP.w, HP.h), HX / st, 0); bare(HP, HX, 0);
    canvas.fx = { data: mask, w: W >> 1, h: 400, sk: rgb(k.skin).map(v => v / 255) }; return { D, canvas };
  }
  const model = k => { const G = steps(k); let r; do r = G.next(); while (!r.done); return r.value; };
  /* THE TAILOR: called by body3d.js's build() with its own tools, after the skull, the ears, the hair and the hands are there */
  function tailor(K, k, c) {
    const { put, loft, idx, pos, bw, ctr, rest, BI } = K, b = c.body, fem = c.sex === "f", kid = c.age < 16, hs = headSize(c), z = y => (800 - y) * U, col4 = (h, m = 1, a = 1) => [...rgb(h).map(v => Math.min(1, v / 255 * m)), a], jacket = k.top === "blazer", tucked = k.top === "polo" || k.top === "shirt";
    const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
    /* rings round a middle line. r = [row, middle x, half width, front depth, back depth (rows too), squareness]. o.at = its place on the sheet, o.w(row, angle) = its bones, o.m = trails when he moves, o.flip = the left side */
    const tube = (rows, n, o) => { const rings = rows.map(r => { const [y, x, hw, df, db, p = 1, tilt = 0, tv = y] = r, ring = []; for (let i = 0; i <= n; i++) { const al = o.flip ? Math.PI - i / n * TAU : i / n * TAU, cs = Math.cos(al), sn = Math.sin(al), zz = z(y + tilt * sn), q = V((x + hw * spow(cs, p)) * U, (o.y0 || 0) + (sn > 0 ? df : db) * U * spow(sn, p), zz);
        if (o.warp) o.warp(q, y, cs, sn); ring.push(put(q, (o.at[0] + clamp(i / n * o.at[2], 0.5, o.at[2] - 0.2)) / W, (tv + o.at[1] + 0.5) / 800, o.w(y, al), o.col || (o.soft && o.soft(y, cs) ? [0, 0, 0, 0.25] : null), o.m ? [0, 0, o.m(y)] : null)); ctr.set(ring[i], V(x * U, o.y0 || 0, zz - 0.002)); } return ring; }); loft(rings); return rings; };
    const lid = (ring, p, w, v) => { const i0 = put(p, v[0], v[1], w, null); ctr.set(i0, V(p.x, p.y, p.z + 0.05)); for (let i = 0; i < ring.length - 1; i++) idx.push(ring[i], ring[i + 1], i0); };

    /* hair that is more than locks: a bun, a tail */
    { const cut = CUTS[c.hair.cut], pal = HAIR3(k.hair, c.hair.grey), hc = v => [...(v < 0.5 ? mix3(pal[0], pal[1], v * 2) : mix3(pal[1], pal[2], v * 2 - 1)).map(q => q / 255), 0.8];
      const blob = (pts, rad, w) => { const rings = pts.map((p, j) => { const d = norm(sub(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(0, j - 1)])), s = V(1, 0, 0), t = norm(V(d.y * s.z - d.z * s.y, d.z * s.x - d.x * s.z, d.x * s.y - d.y * s.x)); return Array.from({ length: 11 }, (_, i) => { const a = i / 10 * TAU, r = rad[j] * (1 + 0.10 * Math.sin(i * 2.6 + j * 1.3)), q = put(add(add(p, s, Math.cos(a) * r), t, Math.sin(a) * r), 0, 0, w(j), hc(0.18 + 0.62 * hsh(i % 10, j + 3)), [0, 0, 0.9 * j / pts.length]); ctr.set(q, p); return q; }); }); loft(rings); };
      if (cut.bun) blob([V(0, -0.060, z(48)), V(0, -0.074, z(47)), V(0, -0.090, z(46)), V(0, -0.103, z(45)), V(0, -0.108, z(45))], [0.012, 0.025, 0.028, 0.019, 0.002], () => [BI.head, BI.head, 0]);
      if (cut.tail) { const y0 = k.hat ? 58 : 46; blob([V(0, -0.056, z(y0)), V(0, -0.074, z(y0 + 1)), V(0, -0.092, z(y0 + 10)), V(0, -0.098, z(y0 + 32)), V(0, -0.092, z(y0 + 58)), V(0, -0.086, z(y0 + 80)), V(0, -0.084, z(y0 + 92))], [0.010, 0.0115, 0.0175, 0.0185, 0.0160, 0.0105, 0.002], j => [BI.head, BI.neck, clamp((j - 3) * 0.12, 0, 0.4)]); } }
    /* hair that falls: a smooth shell from the parting to the jaw, open round the face, its strands taken from the painted hair */
    if (CUTS[c.hair.cut].fall) { const { half, FACE, BACK, uH, vv } = K, y1 = CUTS[c.hair.cut].fall, n = 46, E = [[0, 0], [22, 0], [31, 9], [38, 24], [50, 35], [72, 41], [104, 45], [134, 54]], rings = [], inn = [], top = k.hat ? 50 : 2;
      for (let q = 0; q <= 18; q++) { const y = top + (y1 - top) * q / 18, e0 = pick(E, y)[1], t = 0.0035 + 0.0085 * sm(y / 60), end = q > 16 ? (q === 18 ? 0.90 : 0.97) : 1, R = [], I = [];
        for (let i = 0; i <= n; i++) { const g = Math.abs(i / n * 2 - 1), sd = i < n / 2 ? -1 : 1, ph = 180 - (180 - e0) * g, r = ph * Math.PI / 180, f = ph < 90, cs = Math.sin(r), sn = Math.cos(r), hw = half(y, ph), d = pick(f ? FACE : BACK, y)[1], hang = sm((y - 46) / 36) * (0.25 + 0.75 * sm((ph - e0) / 30)), sx = cs * hw * U, sy = (f ? 1 : -1) * d * Math.pow(Math.abs(sn), f && y > 52 ? 0.74 : 0.95) + 0.002, hx = cs * 0.0595, hy = sn * (f ? 0.052 : 0.076) - 0.004;
          const lip = sm((ph - e0) / 22), o2 = t * (0.25 + 0.75 * lip) * (1 + 0.22 * Math.sin(i * 2.7 + q * 0.2) + 0.12 * Math.sin(i * 5.3)), l = Math.hypot(sx, sy) || 1, bx = Math.max(sx, sx + (hx - sx) * hang), by = f ? sy + (hy - sy) * hang : Math.min(sy, sy + (hy - sy) * hang), p = V(sd * (bx + sx / l * o2) * end, (by + sy / l * o2) * (f ? 1 : end), z(y) - 0.003 * Math.sin(i * 1.9) * (q === 18 ? 1 : 0)), al = Math.PI / 2 + (66 + (ph - e0) / (180 - e0) * 108) * Math.PI / 180,      // both sides from the same half of the sheet, so no strand crosses its seam
            w = y < 104 ? [BI.head, BI.head, 0] : [BI.head, BI.neck, 0.3 * sm((y - 104) / 30)];
          const uv = [uH(al), vv(clamp(6 + y * 0.74, 3, 112))]; R.push(put(p, uv[0], uv[1], w, null, [0, 0, 0.6 * sm((y - 70) / 60)])); ctr.set(R[i], V(0, 0, z(Math.min(y + 6, 126)))); I.push(put(V(p.x * 0.93, p.y - (f ? 0.004 : -0.004), p.z), uv[0], uv[1], w, [0.05, 0.035, 0.03, 1], [0, 0, 0.6 * sm((y - 70) / 60)])); ctr.set(I[i], V(p.x * 2, p.y * 2, p.z)); }
        rings.push(R); inn.push(I); }
      loft(rings); loft(inn.slice(8)); loft([rings[18], inn[18]]); }
    /* his own skull: a child's is bigger for his body, a woman's jaw and neck are slimmer */
    { const nk = c.age < 10 ? 0.70 : kid ? (fem ? 0.74 : 0.79) : fem ? 0.80 : 1, fj = (c.age < 10 ? 0.84 : fem ? 0.86 : kid ? 0.88 : 0.97) * (c.face.jaw || 1), nose = (c.face.nose || 1) * (kid ? 0.78 : fem ? 0.86 : 1), H0 = V(0, -0.006, z(130)), n = pos.length / 3, low = c.age < 10 ? 0.17 : kid ? 0.08 : 0, morph = p0 => { const y = 800 - p0.z / U, p = V(p0.x, p0.y, p0.z + low * 49 * U * sm((y - 62) / 57) * (1 - sm((y - 119) / 28)));      // a child's face is short below the eyes
      const jaw = sm((y - 82) / 16), nek = sm((y - 112) / 10), wide = 1 + (fj - 1) * jaw * (1 - nek) + (nk - 1) * nek; let x = p.x * wide, f = p.y * (1 + (nk - 1) * nek * 0.8); if (f > 0 && Math.abs(x) < 0.013 && y > 64 && y < 92) f += (nose - 1) * 0.013 * sm((y - 64) / 18) * (1 - sm((y - 89) / 3)) * (1 - Math.abs(x) / 0.013);
        const s = 1 + (hs - 1) * (1 - sm((y - 116) / 22)); return V(H0.x + (x - H0.x) * s, H0.y + (f - H0.y) * s, H0.z + (p.z - H0.z) * s); };
      for (let i = 0; i < n; i++) { const w = bw[3 * i]; if (w !== BI.head && w !== BI.neck) continue; const q = morph(V(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2])); pos[3 * i] = q.x; pos[3 * i + 1] = q.y; pos[3 * i + 2] = q.z; if (ctr.has(i)) ctr.set(i, morph(ctr.get(i))); }
      const hd = fem ? 0.90 : kid ? 0.90 : 1; if (hd !== 1) for (let i = 0; i < n; i++) { const s = bw[3 * i] === BI.haR ? "R" : bw[3 * i] === BI.haL ? "L" : null; if (!s) continue; const w = rest["wrist" + s], q = add(w, sub(V(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]), w), hd); pos[3 * i] = q.x; pos[3 * i + 1] = q.y; pos[3 * i + 2] = q.z; if (ctr.has(i)) ctr.set(i, add(w, sub(ctr.get(i), w), hd)); } }

    /* THE TOP: shoulders that slope from the neck, a chest, a belly if he has one, and cloth that hangs from there */
    const wT = (y, al) => (y > 398 && !tucked ? [BI.pelvis, BI[Math.cos(al) > 0 ? "thR" : "thL"], 0.6 * sm((y - 398) / 84) * sm(Math.abs(Math.cos(al)) / 0.4)] : y < 232 ? [BI.chest, BI.chest, 0] : y < 305 ? [BI.chest, BI.belly, sm((y - 232) / 73)] : [BI.belly, BI.pelvis, sm((y - 305) / 70)]), bl = b.belly * 800, bu = (b.bust || 0) * 800, loose = jacket ? 4 : k.top === "jersey" ? 4 : 1.5, sx = b.sh / 84, top = (y, hw, df, db, p) => [y, 0, hw, df, db, p], nW = fem || kid ? 0.90 : 1;
    const rows = [top(119, 30 * nW, 29, 33), top(125, 41 * nW, 32, 37), top(132, 55 * sx, 35, 42), top(140, 70 * sx, 38, 45), top(147, 82 * sx, 41, 47), top(154, 89 * sx, 45, 49), top(164, b.sh + 4, 50, 52, 0.96), top(178, b.ch + 2, 55 + bu * 0.3, 55, 0.9), top(200, b.ch + loose, 58 + bu, 55, 0.86), top(226, b.ch + loose, 57 + bu * 0.9 + bl * 0.2, 52, 0.84), top(262, (b.ch + b.wa) / 2 + loose, 52 + bu * 0.3 + bl * 0.55, 46, 0.86), top(300, b.wa + 2 + loose, 50 + bl * 0.85, 43, 0.88), top(334, b.wa + 2 + loose, 50 + bl, 44, 0.88)];
    if (tucked) rows.push(top(362, b.wa + 4, 52 + bl, 47, 0.88), top(380, b.wa + 4, 51 + bl * 0.9, 48, 0.88), top(386, b.wa + 1, 48 + bl * 0.8, 46, 0.88), top(392, b.wa + 2.5, 49 + bl * 0.7, 48, 0.88), top(398, b.wa + 2.5, 49 + bl * 0.7, 49, 0.88), top(404, b.wa + 2, 48 + bl * 0.6, 49, 0.88));
    else { const hem = jacket ? 446 : 424; rows.push(top(368, (b.wa + b.hi) / 2 + loose + 1, 54 + bl, 52, 0.84), top(396, b.hi + loose + 1, 58 + bl * 0.8, 61, 0.82)); if (jacket) rows.push(top(424, b.hi + 7, 60 + bl * 0.6, 66, 0.82)); rows.push(top(hem - 4, b.hi + loose + 5, 62 + bl * 0.5, 66, 0.82), top(hem, b.hi + loose + 5, 61 + bl * 0.5, 65, 0.82), [hem - 1, 0, b.hi, 55, 60, 0.82, 0, hem - 0.6]); }      // the last ring turns in: the thickness of the hem
    tube(rows, 28, { at: [AT.torso[0], AT.torso[1], NT], w: wT, m: y => 0.8 * sm((y - 320) / 90) * (tucked ? 0.3 : 1), soft: (y, cs) => y > 130 && y < 236 && Math.abs(cs) > 0.5, warp: (q, y, cs, sn) => { if (sn < 0 && y > 170 && y < 380) q.y += 0.005 * bump(cs, 0, 0.24); } });

    /* THE COLLAR: it stands round the neck and folds over, its points on the chest. A blazer's sits flat behind; a child's jersey has none */
    if (k.top !== "jersey") { const M = 16, gap = jacket ? 0.42 : 0.30, cc = jacket ? k.inner || "#f1efe9" : k.shirt, w = [BI.chest, BI.neck, 0.35], w1 = [BI.chest, BI.chest, 0], lo = col4(cc, 0.66), hi = col4(cc, 1.04), md = col4(cc, 0.90), A = [], B = [], C2 = [], E = []; const n1 = 33 * nW * (jacket ? 0.96 : 1);
      for (let i = 0; i <= M; i++) { const t = i / M * 2 - 1, a = Math.PI / 2 + gap + (i / M) * (TAU - 2 * gap), cs = Math.cos(a), sn = Math.sin(a), fr = sm((sn - 0.1) / 0.9), pt = sm((Math.abs(t) - 0.80) / 0.2), yT = 119 + 13 * fr, yB = 133 + 13 * fr + (jacket ? 10 : 17) * pt, bh = jacket ? 1 - fr : 0, rT = n1 - bh, rB = n1 + 11 + 3 * pt - 9 * bh, y0 = -0.004;
        const P = (r, y, d, c1, ww) => { const q = put(V(r * cs * U * (sn > 0 ? 1 - 0.10 * fr : 1), y0 + sn * r * d * U, z(y)), 0, 0, ww, c1); ctr.set(q, V(0, y0, z(y + 12))); return q; };
        A.push(P(rT - 1.5, yT + 7, 1.06, lo, w)); B.push(P(rT + 1, yT, 1.06, hi, w)); C2.push(P(rT + 5 - 3.4 * bh, yT + 2.5, 1.04, hi, w)); E.push(P(rB, yB, sn > 0 ? 1.04 : 1.02, md, w1)); }
      loft([A, B, C2, E]); const F2 = E.map((_, i) => { const j = E[i], q = put(V(pos[3 * j] * 0.96, pos[3 * j + 1] * 0.955, pos[3 * j + 2] - 0.0012), 0, 0, w1, lo); ctr.set(q, V(pos[3 * j] * 1.2, pos[3 * j + 1] * 1.2, pos[3 * j + 2] + 0.05)); return q; }); loft([E, F2]);
      if (jacket) { const L1 = [], L2 = [], j1 = col4(k.shirt, 1.12), j2 = col4(k.shirt, 0.86); for (let i = 0; i <= 12; i++) { const a = Math.PI + 0.02 + i / 12 * (Math.PI - 0.04), cs = Math.cos(a), sn = Math.sin(a), P = (r, y, c1) => { const q = put(V(r * cs * U, -0.004 + sn * r * 1.04 * U, z(y)), 0, 0, w1, c1); ctr.set(q, V(0, 0, z(y + 14))); return q; }; L1.push(P(n1 + 3.6, 122.5 + 8 * (1 - Math.abs(sn)), j1)); L2.push(P(n1 + 17, 143 + 4 * (1 - Math.abs(sn)), j2)); } loft([L1, L2]); } }
    if (c.ear) { const e = pts => { const rr = pts.map(p => Array.from({ length: 5 }, (_, i) => { const a = i / 4 * TAU, q = put(add(p, V(Math.cos(a) * 0.0016, 0, Math.sin(a) * 0.0016)), 0, 0, [BI.neck, BI.chest, p.z < z(128) ? 0.7 : 0], [0.10, 0.10, 0.11, 1]); ctr.set(q, p); return q; })); loft(rr); }; e([V(0.0425, -0.006, z(78)), V(0.041, -0.016, z(94)), V(0.036, -0.022, z(110)), V(0.036, -0.026, z(126)), V(0.040, -0.034, z(136))]); }      // an earpiece and its coil

    /* SLEEVES and arms */
    const am = b.arm, hemA = SLEEVE[k.top], long = hemA > 300, soA = (y, cs) => y < 226;
    for (const s of ["R", "L"]) { const sd = s === "R" ? 1 : -1, S = rest["shoulder" + s].x / U, E = rest["elbow" + s].x / U, Wr = rest["wrist" + s].x / U, cx = y => (y < 298 ? S + (E - S) * clamp((y - 190) / 108, 0, 1) : E + (Wr - E) * (y - 298) / 110), wA = y => (y < 194 ? [BI.chest, BI["ua" + s], sm((y - 146) / 46)] : y < 320 ? [BI["ua" + s], BI["fa" + s], sm((y - 276) / 44)] : y < 394 ? [BI["fa" + s], BI["fw" + s], clamp((y - 320) / 74, 0, 1)] : [BI["fw" + s], BI["ha" + s], sm((y - 394) / 28)]);
      const o = { at: [AT.arm[0], AT.arm[1], NA], w: wA, soft: soA, flip: s === "L", y0: 0 }, cap = [[148, 2.5], [151, 9], [156, 15], [164, 20], [175, 23], [190, 24]], ease = jacket ? 1.12 : 1, R = [];
      for (const [y, w] of cap) R.push([y, cx(190) - sd * 0.10 * (188 - y) * 0.9, w * am * ease + (y > 160 ? 2 : 0), w * am * ease * 1.02 + (y > 160 ? 1.5 : 0), w * am * ease + (y > 160 ? 1 : 0)]);
      if (!long) { for (const [y, w] of [[212, 24.5], [238, 25.5], [hemA - 1, 26.5]]) R.push([y, cx(y), w * am + 2, w * am + 1.5, w * am + 2]); R.push([hemA, cx(hemA), 24.5 * am + 2, 24.5 * am + 1.5, 24.5 * am + 2, 1, 0, hemA - 0.8], [hemA - 3, cx(hemA), 17 * am, 17 * am, 17 * am, 1, 0, hemA - 0.8]); }
      else { for (const [y, w] of [[214, 23.5], [244, 22.5], [272, 22], [290, 22], [306, 22], [330, 21.5], [360, 20.5], [388, 19.5], [hemA - 1, jacket ? 19.5 : 17.5]]) R.push([y, cx(y), w * am + 1, w * am + 0.5, w * am + 1]); R.push([hemA, cx(hemA), 17.5 * am, 16.5 * am, 17 * am, 1, 0, hemA - 0.8], [hemA - 2, cx(hemA), 13.5 * am, 12.5 * am, 12.5 * am, 1, 0, hemA - 0.8]); }
      const cu = tube(R, 14, { ...o, m: y => (long ? 0.15 : 0.35 * sm((y - 200) / 60)) }); lid(cu[0], V((cx(190) - sd * 4) * U, 0, z(147)), wA(148), [(AT.arm[0] + 20) / W, (150 + AT.arm[1]) / 800]);
      const Ar = long ? (jacket ? [[398, 15], [411, 15.2], [412, 12.6], [420, 12.4]] : [[396, 13], [420, 12.4]]) : [[hemA - 8, 19.5], [276, 18.4], [292, 17.6], [306, 18.4], [322, 18.8], [340, 17.8], [364, 15.6], [388, 13.6], [404, 12.8], [418, 12.8]];
      tube(Ar.map(([y, w]) => { const f = y > 380 ? 0.86 : 0.96; return [y, cx(y), w * (0.25 + 0.75 * am) , w * am * f + 1, w * am * f + 1, 1, 0, long ? (jacket && y < 412 ? 408 : Math.max(y, 414)) : Math.max(y, hemA + 1)]; }), 12, { ...o, soft: null }); }

    /* THE LEGS: cloth from the hip to the shoe, or shorts and bare legs with socks */
    const lg = b.leg, h = b.hi, wP = y => (y < 392 ? [BI.belly, BI.pelvis, sm((y - 305) / 70)] : [BI.pelvis, BI.pelvis, 0]), LT = [AT.leg[0], AT.leg[1], NL], cloth = kid ? 0.94 : 1, sk = k.cut === "skort";
    const seatU = (y, al) => wP(y); const hipW = y => pick([[388, b.wa + 0.5], [398, b.wa + 2], [406, b.wa + 2 + (h - b.wa) * 0.45], [418, h + 1], [500, h + 1]], y)[1];
    tube([[388, 0, hipW(388), 47 + bl * 0.6, 46], [398, 0, hipW(398), 49 + bl * 0.6, 49], [406, 0, hipW(406), 50 + bl * 0.55, 54], [418, 0, h + 1, 50 + bl * 0.35, 58], [434, 0, h - 4, 47, 57], [446, 0, h - 14, 41, 51], [456, 0, h - 32, 30, 38], [462, 0, 14, 12, 16]].map(r => [...r, 0.86, 0, Math.max(r[0], 392)]), 22, { at: [LT[0] + 4, LT[1], NL * 0.40], w: seatU });
    for (const s of ["R", "L"]) { const sd = s === "R" ? 1 : -1, hx = rest["hip" + s].x / U, kx = rest["knee" + s].x / U, ax = rest["ankle" + s].x / U, cx = y => (y < 480 ? sd * (h * 0.5 + 1.5) + (hx - sd * (h * 0.5 + 1.5)) * sm((y - 400) / 90) : y < 572 ? hx + (kx - hx) * (y - 480) / 92 : kx + (ax - kx) * (y - 572) / 192), wL = y => (y < 484 ? [BI.pelvis, BI["th" + s], sm((y - 398) / 84)] : y < 650 ? [BI["th" + s], BI["sh" + s], sm((y - 538) / 68)] : [BI["sh" + s], BI["sh" + s], 0]), o = { at: LT, w: wL, flip: s === "L", soft: y => y < 470 };
      if (k.cut === "trousers") { const w = [[400, 30, 44, 46], [408, h * 0.485, 48, 53], [424, h * 0.51, 50, 57], [444, h * 0.515, 49, 57], [466, h * 0.505, 47, 53], [494, 38.5 * lg, 43, 47], [524, 35.5 * lg, 39, 41], [550, 33 * lg, 36, 36], [572, 31.5 * lg, 34.5, 33.5], [594, 31 * lg, 33.5, 34], [630, 30.5 * lg, 32, 35], [674, 29.5 * lg, 31, 33.5], [716, 29 * lg, 31, 33], [740, 29.2 * lg, 33.5, 32.5], [754, 30.2 * lg, 36.5, 33], [768, 30.4 * lg, 38, 33.5]];
        tube([...w.map(([y, a, f, q]) => [y, cx(y), y < 424 ? Math.min(a, hipW(y) - 1.5 - Math.abs(cx(y))) : a, f * lg, q * lg, y < 480 ? 0.95 : 0.93, y > 730 ? -9 * (y - 730) / 38 : 0]), [774, cx(774), 30.4 * lg, 38.5 * lg, 34 * lg, 0.93, -9, 786], [772, cx(774), 27 * lg, 34 * lg, 30 * lg, 0.93, -9, 789]], 18, { ...o, m: y => 0.16 * sm((y - 600) / 150) }); }
      else { const hm = HEMS[k.cut], q = cloth; if (!sk) tube([[400, 28, 42, 44], [408, h * 0.47, 47, 52], [424, h * 0.525, 49, 57], [446, h * 0.545, 49, 57], [476, h * 0.555, 48, 54], [510, 41 * q, 46, 50], [hm - 4, 42.5 * q, 47, 49], [hm - 1, 42.5 * q, 47, 49], [hm, 40.5 * q, 45, 47], [hm - 6, 31 * q, 34, 34]].map(([y, a, f, d], i, A) => [y, cx(Math.min(y, hm)) + sd * (y > 440 ? 2.5 : 0), a, f, d, 0.93, y > 500 ? -3 : 0, i > A.length - 3 ? hm - 1.2 : Math.min(y, hm - 1.2)]), 18, { ...o, m: y => 0.7 * sm((y - 430) / 90) });
        const lw = lg * 0.98; tube([[hm - 26, 33, 36, 36], [548, 28, 31, 30], [566, 25.5, 29.5, 26], [580, 25, 28.5, 25.5], [598, 23.5, 25.5, 29], [622, 24, 24.5, 33], [646, 22.5, 23.5, 31], [672, 18.6, 21, 25], [698, 15.6, 18.6, 19.5], [705, 15.4, 18.4, 19], [706.5, 17, 20, 20.6], [716, 16.6, 19.6, 20], [740, 16.4, 19.5, 20], [768, 17, 21, 21]].filter((r, i) => !i || r[0] > hm - 18).map(([y, a, f, d]) => [y, cx(y), a * lw, f * lw, d * lw, 1, 0, Math.max(y, hm + 1)]), 14, { ...o, soft: null }); }
      if (kid || !(k.dressShoe || jacket)) K.shoe(s); else dressShoe(s); }
    if (sk) { const hm = HEMS.skort, n = 40, rings = [[392, b.wa + 2, 48, 47], [410, h + 2, 52, 57], [440, h + 9, 57, 63], [480, h + 18, 63, 68], [hm - 3, h + 27, 69, 73], [hm, h + 27, 69, 73], [hm - 5, h + 12, 56, 58]].map(([y, hw, df, db], j, A) => { const R = []; for (let i = 0; i <= n; i++) { const al = i / n * TAU, cs = Math.cos(al), sn = Math.sin(al), pl = (i % 2 ? 1 : -1) * 2.6 * sm((y - 420) / 70), w = hw + pl, q = V(w * cs * U, (sn > 0 ? df + pl : db + pl) * sn * U, z(y)), t = 0.62 * sm((y - 400) / 130) * sm(Math.abs(cs) / 0.35), in0 = j === A.length - 1; R.push(put(q, (LT[0] + 4 + (al / TAU * 2 % 1) * (NL * 0.44)) / W, (Math.min(y, 520) + LT[1]) / 800, [BI.pelvis, BI[cs > 0 ? "thR" : "thL"], t], col4(k.legs, in0 ? 0.5 : j > 3 && j < 5 ? 0.92 : i % 2 ? 1.08 : 0.80), [0, 0, 0.9 * sm((y - 430) / 90)])); ctr.set(R[i], V(0, 0, z(y))); } return R; }); loft(rings); }

    /* a plain leather shoe: thin sole, a low heel, a smooth toe. Forward of the ankle, like body3d.js's trainer */
    function dressShoe(s) { const A = rest["ankle" + s], sd = s === "R" ? 1 : -1, w0 = [BI["ft" + s], BI["ft" + s], 0], c0 = k.shoe, up = col4(c0, 1.25), ht = col4(tone(c0, 0.26)), so = col4(c0, 0.55), P = (f, o, hh, q) => { const i = put(V(A.x + sd * o, f, hh), 0, 0, w0, q); ctr.set(i, V(A.x + sd * o * 0.3, f * 0.9, 0.012)); return i; }, S = [[-0.047, 0.010, 0.040, 0.007], [-0.043, 0.0185, 0.050, 0.013], [-0.028, 0.0225, 0.052, 0.018], [-0.006, 0.0220, 0.050, 0.018], [0.018, 0.0215, 0.049, 0.015], [0.038, 0.0245, 0.040, 0.012], [0.060, 0.0270, 0.030, 0.012], [0.080, 0.0255, 0.0245, 0.012], [0.098, 0.0200, 0.0205, 0.010], [0.110, 0.0115, 0.0165, 0.006], [0.114, 0.004, 0.012, 0.002]];
      const rings = S.map(([f, w, hh, t]) => { const heel = f < -0.004 ? 0 : f < 0.03 ? 0.0035 : 0; return [[-0.92, heel, so], [-1.04, heel + 0.002, so], [-1.04, 0.0085, so], [-1, 0.0095, up], [-0.98, 0.0095 + (hh - 0.0095) * 0.45, up], [-(0.4 + 0.6 * t / w) * 0.9, 0.0095 + (hh - 0.0095) * 0.82, up], [-t / w * 0.5, hh, ht], [t / w * 0.5, hh, ht], [(0.4 + 0.6 * t / w) * 0.9, 0.0095 + (hh - 0.0095) * 0.82, up], [0.98, 0.0095 + (hh - 0.0095) * 0.45, up], [1, 0.0095, up], [1.04, 0.0085, so], [1.04, heel + 0.002, so], [0.92, heel, so]].map(([q, y, cc]) => P(f, q * w, y, cc)); }); loft(rings, true); for (const R of [rings[0], rings[rings.length - 1]]) for (let i = 1; i < R.length - 1; i++) idx.push(R[0], R[i], R[i + 1]); }
  }

  /* ---------- standing, sitting: alive ---------- */
  const ik = (a, t, l1, l2, pole) => { const d = sub(t, a), L = clamp(len(d), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998), u = norm(d), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), p = norm(add(pole, u, -dot(pole, u))); return { mid: add(add(a, u, l1 * c), p, l1 * Math.sqrt(1 - c * c)), end: add(a, u, L) }; };
  /* weight from one leg to the other: a new side every 7 to 11 s, about 1.2 s to get there; -1 his left leg .. 1 his right */
  const settle = (t, s) => { const T = 7 + 4 * hsh(s, 1), q = t / T + hsh(s, 2) * 9, n = Math.floor(q), side = m => ((m + s) % 2 ? 1 : -1) * (0.45 + 0.55 * hsh(m, s)); return side(n - 1) + (side(n) - side(n - 1)) * sm((q - n) * T / 1.3); };
  const glance = (t, s) => { const T = 3.1 + 2 * hsh(s, 5), q = t / T + hsh(s, 6) * 7, n = Math.floor(q), to = m => (hsh(m, s + 3) < 0.55 ? 0 : (hsh(m, s + 4) - 0.5) * 2); return to(n - 1) + (to(n) - to(n - 1)) * sm((q - n) * T / 0.45); };
  const HF = 0.016;                                                                              // standing, the hips are a little in front of the ankles and the chest hangs back over them: the plumb line of ordinary posture (SOURCED: any anatomy text)
  const seedOf = who => [...who].reduce((v, q) => (v * 31 + q.charCodeAt(0)) % 997, 7);
  function stand(who, x, y, o) {
    if (o.at) { x = o.at.x; y = o.at.y; } const c = of(who), H = o.H, s0 = seedOf(who), t = o.t || 0, kid = c.age < 16, fem = c.sex === "f", ca = Math.cos(o.dir), sa = Math.sin(o.dir), lift = o.lift || 0, sit = !!o.sit, act = o.act || {}, br = Math.sin(t * 1.65 + s0), R0 = V(ca, sa, 0), F0 = V(-sa, ca, 0);
    const P = (r, f, z) => V(x + (r * ca - f * sa) * H, y + (r * sa + f * ca) * H, lift + z * H), D = (r, f, z) => V(r * ca - f * sa, r * sa + f * ca, z), J = { ankleZ: 0.045 * H };
    const w = sit ? 0 : o.rest != null ? clamp(o.rest + 0.25 * settle(t, s0), -1, 1) : settle(t, s0) * (c.stand === "back" && !kid ? 0.7 : 1), wide = 0.058 + 0.018 * hsh(s0, 8) + (o.wide || 0), out = (6 + 7 * hsh(s0, 9)) * Math.PI / 180, step = 0.022 * (hsh(s0, 11) - 0.5);
    const sway = sit ? 0 : 0.021 * w, lean = (sit ? 0.10 : c.age > 45 ? 0.02 : 0.0) + (o.lean || 0) + 0.004 * Math.sin(t * 0.41 + s0), tilt = 0.005 * w; let pz = sit ? 0.062 : 0.5345 - 0.005 * Math.abs(w);
    if (o.feet && !sit) { let up = 9; for (const [n, sd] of [["R", 1], ["L", -1]]) { const h = P(sway + sd * 0.052, HF, pz + sd * tilt), a = o.feet[n].an, d = Math.hypot(h.x - a.x, h.y - a.y); up = Math.min(up, Math.sqrt(Math.max(0, (0.4902 * H) ** 2 - d * d)) + a.z - h.z); } pz += clamp(up / H, -0.05, 0.02); }      // hips as high as straight legs allow, wherever the walk left his feet
    const pel = P(sway, sit ? -0.01 : HF, pz), turn = (sit ? 0 : 0.05 * w) + 0.06 * (hsh(s0, 12) - 0.5), cx = sway * 0.42, ch = P(cx, Math.sin(lean) * 0.29 + (sit ? -0.01 : HF - 0.008), pz + Math.cos(lean) * 0.29 + 0.0012 * br); J.pelvis = pel; J.chest = ch; J.headTop = P(cx * 0.7, Math.sin(lean) * 0.29 + Math.sin(lean * 0.8) * 0.10 + (sit ? 0 : HF - 0.002), pz + 0.288 + 0.18);
    for (const [n, sd] of [["R", 1], ["L", -1]]) {
      const hip = J["hip" + n] = P(sway + sd * 0.052, sit ? -0.01 : HF - sd * turn * 0.05, pz + sd * tilt), tu = sit ? 0.09 : out, an = sit ? P(sd * (0.056 + 0.012 * hsh(s0, 14)), 0.262 + (sd > 0 ? 0.03 : -0.012) * hsh(s0, 15), pz - 0.215) : P(sd * wide, sd * step, 0.045), ft = !sit && o.feet && o.feet[n], dir = ft ? ft.dir : D(sd * Math.sin(tu), Math.cos(tu), 0), K = ik(hip, ft ? ft.an : an, 0.2455 * H, 0.246 * H, add(D(sd * 0.10, ft ? 0.7 : 0.2, 0.0001), dir));
      J["knee" + n] = K.mid; J["ankle" + n] = K.end; J["toe" + n] = add(K.end, sit ?  norm(add(dir, V(0, 0, -0.12))) : dir, 0.1 * H); }
    const mode = o.hands || (sit ? "lap" : o.back ? "back" : act.out && c.stand === "front" ? "side" : c.stand), outN = act.out ? (act.out.x * R0.x + act.out.y * R0.y >= 0 ? "R" : "L") : null, sh0 = c.body.sh * U, crossed = hsh(s0, 21) < 0.5 ? 1 : -1;
    for (const [n, sd] of [["R", 1], ["L", -1]]) {
      const sh = J["shoulder" + n] = add(add(ch, V(R0.x, R0.y, 0), sd * 0.112 * H), V(F0.x, F0.y, 0), sd * turn * 0.05 * H); sh.z += (-sd * tilt * 0.9 + 0.0016 * br) * H; const inn = sh0 - 0.112, over = sd === crossed; let hd, pole, aim, palm, curl = 0.35;
      const at = (r, f, z) => add(add(ch, D(r, f, 0), H), V(0, 0, (z - pz - 0.29) * H));
      if (n === outN) { hd = add(sh, D(sd, 0.05, 0.03), 0.352 * H); pole = D(0, -1, -0.6); aim = D(sd, 0.05, 0.03); palm = D(0, 0, -1); curl = 0.04; }                                                          // OUT: straight to the side, palm down
      else if (mode === "camera") { hd = P(sd * 0.095, 0.235, pz + 0.235 + (sd > 0 ? 0.01 : -0.02)); pole = D(sd * 0.5, -0.5, -0.9); aim = D(-sd * 0.15, 1, 0.15); palm = D(-sd, 0, 0.1); curl = 0.6; }                                      // both hands on his camera
      else if (o.safe) { hd = P(sway * 0.5 + sd * 0.075, 0.205, pz + 0.075); pole = D(sd * 0.7, -0.6, -0.4); aim = D(-sd * 0.25, 1, 0.02); palm = V(0, 0, -1); curl = 0.05; }                                     // GOOD: both palms down in front
      else if (o.towel) { hd = P(sd * 0.05, 0.19, pz + 0.085); pole = D(sd * 0.6, -0.8, -0.4); aim = D(-sd * 0.2, 1, 0.1); palm = V(0, 0, 1); curl = 0.25; }
      else if (act.toss != null && n === "L") { const u = act.toss; hd = P(cx - 0.085, 0.205, 0.640 + 0.075 * u); pole = D(-0.35, -0.6, -0.8); aim = D(0.18, 0.86, 0.10 + 0.5 * u); palm = D(0, -0.1, 1); curl = 0.75 - 0.6 * u; }                       // the coin: off the thumb of a hand at his chest
      else if (act.raise && n === (act.raiseHand || "R")) { const u = sm(act.raise), h1 = P(sd * 0.135, 0.02, pz - 0.045), h2 = add(sh, D(sd * 0.02, 0.05, 1), 0.352 * H); hd = mix(mix(h1, P(sd * 0.17, 0.22, pz + 0.26), sm(u * 2)), h2, sm(u * 2 - 1)); pole = D(sd * 0.7, -0.5, -0.5); aim = norm(sub(hd, sh)); palm = D(-sd * 0.2, 1, 0.2); curl = 0.15; }                                    // the ball, arm straight up, open palm
      else if (mode === "front") { const zf = 0.568; hd = P(cx + sd * (over ? 0.006 : 0.016), 0.112 + c.body.belly * 0.55 + (over ? 0.018 : 0), zf - (over ? 0 : 0.010)); pole = D(sd * 1, -0.35, -0.2); aim = D(-sd * 0.72, 0.22, -0.40); palm = D(-sd * 0.10, -1, -0.1); curl = over ? 0.50 : 0.42; }      // one hand over the other
      else if (mode === "back") { hd = P(cx + sd * (over ? 0.012 : 0.030), -(0.073 + (over ? 0.022 : 0)), 0.534 - (over ? 0 : 0.020)); pole = D(sd * 1, -0.35, 0.1); aim = over ? D(-sd * 0.92, 0.10, -0.38) : D(-sd * 0.60, 0.04, -0.80); palm = over ? D(-sd * 0.12, 1, 0.1) : D(0, -1, 0.1); curl = over ? 0.62 : 0.80; }      // one hand holds the other, which is loosely closed
      else if (mode === "hip" && n === "R") { hd = P(sway + 0.112, 0.012, pz + 0.028); pole = D(1, -0.25, 0); aim = D(-0.5, 0.75, -0.35); palm = D(-1, -0.2, 0); curl = 0.35; }
      else if (mode === "lap") { hd = P(sd * (over ? 0.030 : 0.045), 0.158 + (over ? 0.012 : 0), pz + 0.052 + (over ? 0.012 : 0)); pole = D(sd * 1, -0.5, -0.4); aim = D(-sd * 0.55, 0.75, -0.12); palm = V(0, 0, -1); curl = 0.32; }
      else { const g = 0.012 * Math.sin(t * 0.7 + s0 + sd); hd = add(sh, D(sd * (0.030 + inn * 0.5), 0.028 + g, -1), 0.350 * H); pole = D(sd * 0.35, -1, 0); curl = 0.34 + 0.05 * br; }
      const hx = o.hold && o.hold[n], hw = hx ? (hx.w == null ? 1 : clamp(hx.w, 0, 1)) : 0; let pw = 1;                                       // a scene has something for this hand to do: x, y, z, w (how much of it), aim, palm, curl
      if (hw > 0) { hd = mix(hd, hx, hw); pole = mix(pole, D(sd * 0.7, -0.5, -0.7), hw); if (hx.aim) aim = aim ? norm(mix(norm(aim), hx.aim, hw)) : hx.aim; if (hx.palm) { palm = palm ? norm(mix(norm(palm), hx.palm, hw)) : hx.palm; pw = hx.palm && !hx.aim ? hw : 1; } if (hx.curl != null) curl += (hx.curl - curl) * hw; }
      const E = ik(sh, hd, 0.172 * H, 0.185 * H, pole); J["elbow" + n] = E.mid; J["wrist" + n] = mix(E.mid, E.end, 0.82); J["hand" + n] = E.end; if (aim) J["aim" + n] = norm(aim); if (palm) J["palm" + n] = { ...norm(palm), w: pw }; J["curl" + n] = curl; }
    const g = glance(t, s0), lk = o.look ? norm(V(o.look.x, o.look.y, 0)) : F0, a = (o.look ? 0.16 : 0.42) * g + 0.02 * Math.sin(t * 0.9 + s0), l2 = V(lk.x * Math.cos(a) - lk.y * Math.sin(a), lk.x * Math.sin(a) + lk.y * Math.cos(a), (o.look && o.look.z || 0) - 0.02 + 0.02 * Math.sin(t * 0.6 + s0 * 1.3)); let look = l2;
    if (o.eyes && o.eyes.w > 0) look = norm(mix(norm(l2), norm(sub(o.eyes, V(ch.x, ch.y, ch.z + 0.13 * H))), clamp(o.eyes.w, 0, 1))); return { J, look };
  }
  /* THE WALK-IN'S PEOPLE: J, look = the walking body (WalkStyle.pose) in; out, the same body while he walks, and this person's own way of standing once he stops.
     It eases over in 0.6 s and back in 0.4 s; a cut starts fresh. Turning on the spot counts as walking: he settles when both feet are down and point his way. They stay where the walk put them. p = his place()d body, c = what the scene gives him to do. */
  const PT = ["pelvis", "chest", "headTop", ...["shoulder", "elbow", "wrist", "hand", "hip"].flatMap(n => [n + "R", n + "L"])];
  function alive(who, J, look, p, H, yaw, t) {
    const c = p.carry || {}, fw = V(-Math.sin(yaw), Math.cos(yaw), 0), step = n => J["ankle" + n].z > (J.ankleZ || 0.045 * H) + 0.008 * H || norm(sub(J["toe" + n], J["ankle" + n])).x * fw.x + norm(sub(J["toe" + n], J["ankle" + n])).y * fw.y < 0.78, going = p.gait && (p.gait.speedUsed > 0.12 || step("R") || step("L")), M = p._alive || (p._alive = { w: 0, cut: null, t }), dt = clamp(t - M.t, 0, 0.1); M.t = t;
    if (M.cut !== p._cut) { M.cut = p._cut; M.w = going ? 0 : 1; } else M.w = clamp(M.w + dt * (going ? -2.4 : 1.7), 0, 1); if (!(M.w > 0)) return { J, look };
    const e = sm(M.w), feet = {}; for (const n of ["R", "L"]) feet[n] = { an: J["ankle" + n], dir: norm(sub(J["toe" + n], J["ankle" + n])) };
    const S = stand(who, J.pelvis.x, J.pelvis.y, { H, dir: yaw, t, feet, at: mix(J.ankleR, J.ankleL, 0.5), rest: c.rest, hold: c.hands, eyes: c.look, hands: c.other === "behind" ? "back" : c.other || undefined, act: c.raise > 0 ? { raise: c.raise, raiseHand: c.raiseHand === "left" ? "L" : "R" } : null });
    const N = { ...J }; for (const n of PT) N[n] = mix(J[n], S.J[n], e);
    for (const n of ["R", "L"]) { const l1 = 0.2455 * H, K = ik(N["hip" + n], J["ankle" + n], l1, 0.246 * H, mix(sub(J["knee" + n], mix(J["hip" + n], J["ankle" + n], 0.5)), sub(S.J["knee" + n], mix(S.J["hip" + n], J["ankle" + n], 0.5)), e)); N["knee" + n] = K.mid;
      const fo = norm(sub(N["hand" + n], N["elbow" + n])), a = S.J["aim" + n], p1 = S.J["palm" + n]; N["aim" + n] = norm(mix(J["aim" + n] || fo, a || J["aim" + n] || fo, e)); if (p1) N["palm" + n] = { ...p1, w: p1.w * e }; N["curl" + n] = (J["curl" + n] == null ? 0.3 : J["curl" + n]) * (1 - e) + S.J["curl" + n] * e; }
    if (root.HumanLimits && N.toeR && N.toeL) HumanLimits.fit(N, H, M.lim || (M.lim = {}), t);                                  // half walking, half standing: still a body's own joints (human-limits.js)
    return { J: N, look: norm(mix(norm(look), S.look, e)) };
  }

  /* ---------- built before they are needed, one at a time ---------- */
  const line = [], asked = new Set(); let busy = false;
  function warm(kits) {
    for (const k of kits) if (k && !asked.has(keyOf(k))) { asked.add(keyOf(k)); line.push(k); } if (busy || !line.length) return; busy = true; let k = null, G = null;
    const go = () => {
      try { const B = root.Body3D; if (!B || !B.on) { line.length = 0; asked.clear(); } else if (!G) { k = line.shift(); if (k && !B.has(k)) G = steps(k); else asked.delete(keyOf(k)); } else { const r = G.next(); if (r.done) { B.costume(k, r.value); G = null; asked.delete(keyOf(k)); } } }
      catch (e) { G = null; console.warn("[people]", e.message); }
      if (G || line.length) setTimeout(go, 24); else busy = false; };
    setTimeout(go, 24);
  }
  const now = () => { for (const k of line.splice(0)) { asked.delete(keyOf(k)); root.Body3D.costume(k); } };      // all of them at once: for a film (tools/walkon/film.js), where no real time goes by
  const keyOf = k => [k.who, k.top, k.cut, k.shirt, k.legs, k.hat, k.shoe, k.trim, k.inner, k.tie, k.stripe ? 1 : 0, k.lanyard ? 1 : 0, k.small ? 1 : 0].join("|");
  root.People = { steps, alive, outfit, CAST, CUTS, of, kitOf, keyOf, model, stand, warm, now, settle, headSize };
  if (typeof module === "object" && module.exports) module.exports = root.People;
})(typeof window !== "undefined" ? window : globalThis);

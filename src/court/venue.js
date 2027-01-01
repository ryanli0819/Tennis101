/* THE VENUE (Ryan, Dec 11: "add all the features in a tennis court, the benches, the sponsers, the fences and the real audiences").
   Everything round the court that is not a player, an official or the ball, drawn with the match's own proj(). Places, sizes and colours
   are GAME-DESIGN after Ryan's photos (datasets/courts/): sponsor walls, a rail fence over them, a serve-speed board, two player benches
   beside the umpire's chair with bags, towels, umbrella and cooler, ball kids, TV cameramen, flower boxes, and a crowd of single people.
   Every sponsor is invented (no real brands).

     Venue.people(E)     the crowd, into the stadium layer (cached by index.html; repainted when Venue.beat(E) changes)
     Venue.beat(E)       the crowd's animation step: changes a few times a second, more when it is excited
     Venue.react(kind)   "clap" | "roar" | null, with the game time: what the crowd does after a point
     Venue.walls(E)      sponsor boards, fence, speed board, into the board layer (cached the same way)
     Venue.bench(E, x, y, who)   one player's bench (the walk-in uses the same one: he sets his bag down there)
     Venue.items(E)      benches, ball kids, cameramen, flowers: [{ y, draw }] for the depth sort
   E = { b, proj, camX, min (one layer pixel), surface, sc, ring(ang, grow) , shade, now, ... } (see each function). */
(function (root) {
  const rngOf = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* CALM (Ryan, Dec 12: "Dont accentuate the background too much"): everything behind play is mixed toward its own backdrop, so the
     players, the ball and the lines are the brightest things on screen. 0 = full colour, 1 = gone into the backdrop. GAME-DESIGN. */
  const CALM = { crowd: 0.58, ink: 0.6, rail: 0.5 };
  const mix = (a, c, k) => { const m = parseInt(a.slice(1), 16), n = parseInt(c.slice(1), 16), f = s => Math.round((m >> s & 255) * (1 - k) + (n >> s & 255) * k); return "#" + [16, 8, 0].map(s => f(s).toString(16).padStart(2, "0")).join(""); };

  /* ---------- the crowd: one entry per seat, the same people every time ---------- */
  const HAIR = ["#1b1b1f", "#2a1c14", "#5a4232", "#3a2a20", "#8a8a8a", "#c9b48a", "#b08a52", "#7a3a20"], HATS = ["#b9b4ac", "#a89a86", "#23355f", "#b04a4a"];
  const crowds = {};
  const react = { kind: null, at: -9 };
  function crowdOf(E) {
    if (crowds[E.surface]) return crowds[E.surface];
    const S = E.stadium, r = rngOf(4001 + E.surface.length * 131), pick = a => a[r() * a.length | 0], out = [];
    for (let k = 0; k < S.tiers; k++) {
      const a = S.a0 + 0.95 + k * S.step, c = S.b0 + 0.95 + k * S.step, n = Math.round(Math.PI * (3 * (a + c) - Math.sqrt((3 * a + c) * (a + 3 * c))) / 0.66);
      for (let j = 0; j < n; j++) {
        const ang = (j + (k % 2) * 0.5) / n * Math.PI * 2, seg = Math.floor(ang / (Math.PI * 2) * S.segs) % S.segs;
        if (seg % S.aisleEvery === 0 || r() < 0.05) continue;               // the aisles, and a few empty seats
        const y = c * Math.sin(ang); if (y < -14) { r(); continue; }          // the near end is behind the camera
        const dim = -E.sc.shade * k / S.tiers, back = c => mix(c, E.sc.stands, CALM.crowd), shirt = back(pick(E.sc.crowd)), skin = back(pick(E.sc.skin)), hat = r() < (E.sc.lights ? 0.08 : 0.28) ? pick(HATS) : null;
        out.push({ x: a * Math.cos(ang), y, z: S.wallH + k * S.rise, k, shirt: E.shade(shirt, dim), dark: E.shade(shirt, dim - 0.25), skin: E.shade(skin, dim), top: E.shade(back(hat || pick(HAIR)), dim), hat: !!hat,
                   long: r() < 0.3, ph: r(), mood: r(), tall: 0.94 + r() * 0.14, fan: r() < 0.5 ? 0 : 1 });
      }
    }
    out.sort((p, q) => q.y - p.y || q.k - p.k);                              // far to near, upper rows first
    return (crowds[E.surface] = out);
  }
  const excited = E => (react.kind && E.now - react.at < (react.kind === "roar" ? 2.4 : 1.8) && E.now >= react.at ? react.kind : null);
  const beat = E => (E.still ? 0 : excited(E) ? "x" + Math.floor(E.now * 5) : "q" + look(E));
  const look = E => (E.ballX == null ? 0 : E.ballX < -1.6 ? -1 : E.ballX > 1.6 ? 1 : 0);
  function people(E) {
    const { b, proj, W, H, min } = E, ex = E.still ? null : excited(E), step = Math.floor(E.now * 5), lk = E.still ? 0 : look(E);
    const R = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), Math.max(min, Math.round(w)), Math.max(min, Math.round(h))); };
    for (const p of crowdOf(E)) {
      const d = p.y + E.camBack; if (d < 2) continue;
      const g = proj(p.x, p.y, p.z), s = g.s * p.tall; if (g.x < -s || g.x > W + s || g.y < 0 || g.y > H + s) continue;
      const up = ex === "roar" ? p.mood < 0.35 : false;        // on their feet
      const base = g.y - (up ? 0.42 : 0) * s, x = g.x, w = 0.46 * s, body = 0.5 * s, hd = 0.25 * s;
      if (up) R(x - w * 0.36, base, w * 0.72, 0.44 * s, p.dark);
      R(x - w / 2, base - body, w, body, p.shirt);
      if (s > 9 * min) R(x + w * 0.18, base - body, w * 0.32, body, p.dark);
      const hx = x - hd / 2 + (ex ? 0 : lk * 0.035 * s);                                 // between swings every head follows the ball
      R(hx, base - body - hd, hd, hd, p.skin);
      R(hx - (p.hat ? 0.03 * s : 0), base - body - hd - 0.05 * s, hd + (p.hat ? 0.06 * s : 0), 0.12 * s, p.top);
      if (p.long && s > 7 * min) R(hx - 0.04 * s, base - body - hd, 0.07 * s, hd * 1.2, p.top);
      if (ex && s > 5 * min) {
        const beatOn = (step + (p.ph * 5 | 0)) % 2;
        if (up && p.mood < 0.4) { R(x - w * 0.62, base - body - 0.32 * s, 0.1 * s, 0.42 * s, p.skin); R(x + w * 0.42, base - body - (0.32 + 0.06 * beatOn) * s, 0.1 * s, 0.42 * s, p.skin); }   // arms in the air
        else { const gap = beatOn ? 0.03 : 0.16; R(x - (gap + 0.09) * s, base - body * 0.72, 0.09 * s, 0.12 * s, p.skin); R(x + gap * s, base - body * 0.72, 0.09 * s, 0.12 * s, p.skin); }      // clapping
      }
    }
  }

  /* ---------- pixel letters (5 rows), drawn as little quads so they sit on a curved wall or on the ground ---------- */
  const F5 = { A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111",
    J: "001001001101010", K: "101101110101101", L: "100100100100111", N: "110101101101101", O: "010101101101010", P: "110101110100100", Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
    U: "101101101101111", V: "101101101101010", X: "101101010101101", Y: "101101010010010", Z: "111001010100111", 0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001011001111", 4: "101101111001001",
    5: "111100111001111", 6: "111100111101111", 7: "111001010010010", 8: "111101111101111", 9: "111101111001111", "/": "001001010100100", ":": "000010000010000", "-": "000000111000000", " ": "000000000000000" };
  const W5 = { M: "1000111011101011000110001", W: "1000110001101011101110001" };
  const glyph = ch => W5[ch] ? [5, W5[ch]] : [3, F5[ch] || F5[" "]];
  const widthOf = (t, u) => [...t].reduce((n, ch) => n + glyph(ch)[0] + 1, -1) * u;
  /* at(along, up) -> screen point. Vertical runs of a column are one quad. */
  function text(b, t, u, at, col, x0 = 0) {
    b.fillStyle = col; b.beginPath(); let x = x0;
    for (const ch of t) { const [w, bits] = glyph(ch);
      for (let c = 0; c < w; c++) for (let r = 0; r < 5; r++) { if (bits[r * w + c] !== "1") continue; let e = r; while (e < 4 && bits[(e + 1) * w + c] === "1") e++;
        const p = [at(x + c * u, (5 - r) * u), at(x + (c + 1) * u, (5 - r) * u), at(x + (c + 1) * u, (4 - e) * u), at(x + c * u, (4 - e) * u)]; r = e;
        b.moveTo(p[0].x, p[0].y); b.lineTo(p[1].x, p[1].y); b.lineTo(p[2].x, p[2].y); b.lineTo(p[3].x, p[3].y); b.closePath(); }
      x += (w + 1) * u; }
    b.fill();
  }

  /* ---------- sponsor walls, fence, speed board ---------- */
  const SPONSORS = ["TENNIS101", "PIXEL COLA", "DEUCE JUICE", "ACE BANK", "NET CORD COFFEE", "LOVE ALL AIR", "TOPSPIN TYRES"];   // all invented
  const BOARD = {
    grass: { a: "#1b4428", b: "#173a22", ink: "#e9e6d2", rail: "#2e6b3e" },
    clay: { a: "#1f4a35", b: "#8a3b22", ink: "#f6ead6", rail: "#5f8a6c" },
    hard: { a: "#16306e", b: "#1b3f94", ink: "#eef4ff", rail: "#5b78b8" },
  };
  function walls(E) {
    const { b, proj, stadium: S, camBack } = E, C0 = BOARD[E.surface] || BOARD.hard, C = { a: C0.a, b: mix(C0.b, C0.a, 0.7), ink: mix(C0.ink, C0.a, CALM.ink), rail: mix(C0.rail, C0.a, CALM.rail) }, a0 = S.a0 - 0.06, b0 = S.b0 - 0.06;
    const pt = (ang, z, g = 0) => proj((a0 - g) * Math.cos(ang), (b0 - g) * Math.sin(ang), z), seen = ang => b0 * Math.sin(ang) + camBack > 1.6;
    const along = (ang, m) => { for (let k = 0, n = Math.max(1, Math.ceil(Math.abs(m) / 0.5)); k < n; k++) ang -= m / n / Math.hypot(a0 * Math.sin(ang), b0 * Math.cos(ang)); return ang; };   // m metres to the right along the wall
    const quad = (p, c) => { b.fillStyle = c; b.beginPath(); p.forEach((v, k) => (k ? b.lineTo(v.x, v.y) : b.moveTo(v.x, v.y))); b.closePath(); b.fill(); };
    const band = (A, B, z0, z1, c) => { const n = Math.max(1, Math.ceil(Math.abs(A - B) / 0.05)), p = [];
      for (let k = 0; k <= n; k++) p.push(pt(A + (B - A) * k / n, z1)); for (let k = n; k >= 0; k--) p.push(pt(A + (B - A) * k / n, z0)); quad(p, c); };
    const u = 0.12, gap = 0.9, start = Math.PI / 2;                                                // board 0 is centred behind the far baseline
    // the boards run both ways from the middle of the far wall; each is as long as its name
    const board = (A, B, name, k) => {
      const n = 6; for (let i = 0; i <= n; i++) if (!seen(A + (B - A) * i / n)) return false;
      band(A, B, 0.02, 1.2, k % 2 ? C.b : C.a); band(A, B, 1.14, 1.2, C.rail);
      const off = (gap) / 2; text(b, name, u, (m, up) => { const g = along(A, m + off); return pt(g, 0.3 + up); }, C.ink);
      return true;
    };
    const len = i => widthOf(SPONSORS[i % SPONSORS.length], u) + gap;
    let A = along(start, -len(0) / 2), R = A, k = 0;
    for (; k < 14; k++) { const B = along(R, len(k)); if (!board(R, B, SPONSORS[k % SPONSORS.length], k)) break; R = B; }
    let L = A; for (k = 1; k < 14; k++) { const i = SPONSORS.length * 2 - k, B = along(L, -len(i)); if (!board(B, L, SPONSORS[i % SPONSORS.length], k)) break; L = B; }
    // THE FENCE: posts and two rails over the wall, in front of the first row
    const seg = 96; b.strokeStyle = C.rail;
    for (const z of [1.42, 1.72]) { b.lineWidth = Math.max(E.min, 0.035 * pt(start, 0).s); b.beginPath(); let on = false;
      for (let j = 0; j <= seg; j++) { const g = Math.PI * (1.42 - 1.84 * j / seg); if (!seen(g)) { on = false; continue; } const p = pt(g, z); on ? b.lineTo(p.x, p.y) : b.moveTo(p.x, p.y); on = true; } b.stroke(); }
    b.lineWidth = Math.max(E.min, 0.04 * pt(start, 0).s); b.beginPath();
    for (let g = start, j = 0; j < 40; j++, g = along(g, 1.6)) for (const a of [g, Math.PI - g]) if (seen(a)) { const p = pt(a, 1.2), t = pt(a, 1.76); b.moveTo(p.x, p.y); b.lineTo(t.x, t.y); } b.stroke();
  }
  /* The serve-speed and clock boards: free-standing at the far corners, like the real ones. */
  function sign(E, x, y, rows) {
    const { b, proj } = E, w = 2.3, z0 = 0.15, z1 = 0.35 + rows.length * 0.62, at = (m, z) => proj(x - w / 2 + m, y, z);
    const a = at(-0.06, z1 + 0.06), c = at(w + 0.06, z0 - 0.06); b.fillStyle = "#0a0e16"; b.fillRect(a.x, a.y, c.x - a.x, c.y - a.y);
    const i = at(0, z1), j = at(w, z0); b.fillStyle = "#141b28"; b.fillRect(i.x, i.y, j.x - i.x, j.y - i.y);
    rows.forEach(([t, col], k) => text(b, t, 0.085, (m, up) => at((w - widthOf(t, 0.085)) / 2 + m, z1 - 0.58 - k * 0.6 + up), col));
  }

  /* ---------- courtside objects ---------- */
  function box(E, x0, x1, y0, y1, z0, z1, col) {                // a solid box: side, top, front, as this camera sees it
    const { b, proj, shade, camX, camH } = E, q = (p, c) => { b.fillStyle = c; b.beginPath(); p.forEach((v, k) => (k ? b.lineTo(v.x, v.y) : b.moveTo(v.x, v.y))); b.closePath(); b.fill(); };
    const xs = x0 > camX ? x0 : x1 < camX ? x1 : null;
    if (xs != null) q([proj(xs, y0, z0), proj(xs, y1, z0), proj(xs, y1, z1), proj(xs, y0, z1)], shade(col, -0.22));
    if (camH > z1) q([proj(x0, y0, z1), proj(x1, y0, z1), proj(x1, y1, z1), proj(x0, y1, z1)], shade(col, 0.16));
    q([proj(x0, y0, z0), proj(x1, y0, z0), proj(x1, y0, z1), proj(x0, y0, z1)], col);
  }
  const ground = (E, x, y, rx, ry) => { const p = E.proj(x, y); E.b.fillStyle = "rgba(8,12,24,0.25)"; E.b.beginPath(); E.b.ellipse(p.x, p.y, rx * p.s, ry * p.s * 0.35, 0, 0, Math.PI * 2); E.b.fill(); };
  /* a sunny day: the umbrella someone holds over him stands here. Seen from under its rim (the walk-in's cameras) as well as from above (the match). */
  function umbrella(E, x, y) {
    const { b, proj } = E, n = 10, r = 1.15, zr = 2.3, top = proj(x, y, 2.78), f = proj(x, y, 0), under = E.camH < zr, rim = [], c0 = E.board.rail, c1 = "#d9d6c8";
    b.fillStyle = "#d8dce4"; b.fillRect(f.x - 0.022 * f.s, top.y, Math.max(E.min, 0.044 * f.s), f.y - top.y);
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; rim.push({ ...proj(x + r * Math.cos(a), y + r * Math.sin(a), zr), far: Math.sin((k + 0.5) / n * Math.PI * 2) > 0 }); }
    const seg = (k, tip, c) => { const p = rim[k], q = rim[(k + 1) % n]; b.fillStyle = c; b.beginPath(); b.moveTo(tip.x, tip.y); b.lineTo(p.x, p.y); b.lineTo(q.x, q.y); b.closePath(); b.fill(); };
    if (under) { for (let k = 0; k < n; k++) if (rim[k].far) seg(k, top, E.shade(k % 2 ? c1 : c0, -0.42)); for (let k = 0; k < n; k++) if (!rim[k].far) { const m = proj(x, y, zr + 0.02); seg(k, m, E.shade(k % 2 ? c1 : c0, -0.42)); } }
    for (const far of under ? [false] : [true, false]) for (let k = 0; k < n; k++) if (rim[k].far === far) seg(k, top, E.shade(k % 2 ? c1 : c0, far ? -0.16 : 0));
  }
  function bench(E, x, y, who) {                              // who: { bag (null: not there, or drawn by someone else), trim, towel }; he sits looking at the court, the back rest is on the +x side
    const wood = "#b9bec8", iron = "#3a3f4a";
    ground(E, x + 0.1, y, 0.9, 1.6);
    if (!E.sc.lights) umbrella(E, x + 0.42, y + 0.3);
    for (const dy of [0.62, -0.62]) { for (const dx of [0.2, -0.2]) box(E, x + dx - 0.03, x + dx + 0.03, y + dy - 0.03, y + dy + 0.03, 0, 0.44, iron); box(E, x - 0.24, x + 0.24, y + dy - 0.03, y + dy + 0.03, 0.40, 0.45, iron); box(E, x + 0.21, x + 0.26, y + dy - 0.03, y + dy + 0.03, 0.45, 0.96, iron); }
    for (const z of [0.60, 0.80]) box(E, x + 0.19, x + 0.225, y - 0.75, y + 0.75, z, z + 0.15, wood);             // two boards to lean on
    for (const dx of [0.10, -0.07, -0.24]) box(E, x + dx, x + dx + 0.14, y - 0.75, y + 0.75, 0.45, 0.5, wood);      // three to sit on
    const cloth = mix(who.towel, "#f3f1ea", 0.35), hem = mix(who.towel, "#f3f1ea", 0.85), tw = (z0, z1, x0, x1, c) => box(E, x0, x1, y + 0.1, y + 0.62, z0, z1, c);
    tw(0.5, 0.53, x - 0.24, x + 0.17, cloth); tw(0.505, 0.532, x + 0.09, x + 0.12, hem); tw(0.27, 0.53, x - 0.258, x - 0.243, cloth); tw(0.30, 0.33, x - 0.26, x - 0.258, hem);   // his towel, folded over the edge
    if (who.bag) { box(E, x - 0.22, x + 0.18, y - 0.7, y - 0.02, 0.5, 0.82, who.bag); box(E, x - 0.225, x + 0.185, y - 0.705, y - 0.015, 0.62, 0.68, who.trim); }                                    // the racket bag
    for (const [k, c] of [[0, "#58b6e8"], [1, "#f0a43c"]]) { const bx = x - 0.5 + k * 0.12, by = y + 0.4; box(E, bx, bx + 0.07, by, by + 0.07, 0, 0.21, c); box(E, bx + 0.016, bx + 0.054, by + 0.016, by + 0.054, 0.21, 0.255, "#e9edf2"); }     // two bottles, lined up
  }
  function cooler(E, x, y) { ground(E, x, y, 0.5, 0.4); box(E, x - 0.3, x + 0.3, y - 0.22, y + 0.22, 0, 0.42, "#8f4a42"); box(E, x - 0.31, x + 0.31, y - 0.23, y + 0.23, 0.42, 0.5, "#b9bab6"); }
  function flowers(E, x, y) {
    box(E, x - 0.7, x + 0.7, y - 0.18, y + 0.18, 0, 0.3, "#a9a698"); const r = rngOf(17 + Math.round(Math.abs(x * 31 + y * 7)));
    for (let k = 0; k < 22; k++) { const p = E.proj(x - 0.68 + r() * 1.36, y - 0.1, 0.3 + r() * 0.3), w = Math.max(E.min, 0.1 * p.s); E.b.fillStyle = k % 3 ? "#3f7a3a" : ["#bdbdb6", "#a8697a", "#b39a55"][k % 9 / 3 | 0]; E.b.fillRect(p.x, p.y, w, w); }
  }
  function cameraman(E, x, y, k, dir) {
    const { b, proj, min } = E; ground(E, x, y, 0.6, 0.5);
    E.figure(x, y, k, { legs: "#23252c", shirt: "#23252c", hat: "#15151a", safe: true, look: dir, who: dir > 0 ? "camera0" : "camera1" });
    const R = (cx, z, w, h, c) => { const p = proj(x + cx, y - 0.2, z + h); b.fillStyle = c; b.fillRect(p.x - w * p.s / 2, p.y, Math.max(min, w * p.s), Math.max(min, h * p.s)); };
    const dx = dir * 0.42; for (const l of [-0.2, 0, 0.2]) R(dx + l * 0.8, 0, 0.04, 1.15, "#3a3f4a"); R(dx, 1.15, 0.5, 0.32, "#15181f"); R(dx + dir * 0.34, 1.2, 0.22, 0.2, "#2c3340"); R(dx - dir * 0.1, 1.47, 0.16, 0.08, "#d94f3d");
  }
  /* BALL KIDS: one on a knee at each net post, two standing at each end. */
  function kids(E, out) {
    const kit = E.kit;                                       // where they are and what they do: BallKids (src/court/ball-kids.js)
    E.kids.forEach((k, i) => { const busy = k.state !== "home"; out.push({ y: k.y, draw: () => { ground(E, k.x, k.y, 0.28, 0.3);
      E.figure(k.x, k.y, i + 1, { slot: "kid" + i, h: 0.84, legs: kit.shorts, bare: true, shirt: kit.shirt, hat: kit.stripe, look: E.lookFrom(k.x), run: k.gait > 0.04 ? k.run : null, gait: k.gait, pickK: k.pick, kneelK: k.kneel, kneel: k.kneel > 0.5, back: k.job === "back" && !busy, safe: !!k.towel, dir: k.dir, J: k.J, gaze: k.gaze }); if (k.towel && E.towel) E.towel(k); } }); });
  }
  function items(E, bare) {                                    // bare: without the two benches (the walk-in sets its own)
    E.board = BOARD[E.surface] || BOARD.hard; const out = [], bx = 9.7;
    if (!bare) out.push({ y: -2.6, draw: () => bench(E, bx, -2.6, E.bags[0]) }, { y: 3.4, draw: () => bench(E, bx, 3.4, E.bags[1]) }); out.push({ y: -4.5, draw: () => cooler(E, bx + 0.2, -4.5) }, { y: 5.1, draw: () => cooler(E, bx + 0.2, 5.1) });
    for (const [x, y] of [[-8.6, 15.2], [8.6, 15.2], [-10.9, 5.2]]) out.push({ y, draw: () => flowers(E, x, y) });
    out.push({ y: 1.6, draw: () => cameraman(E, -10.6, 1.6, 3, 1) }, { y: 13.6, draw: () => cameraman(E, 8.9, 13.6, 0, -1) });
    out.push({ y: 16.4, draw: () => sign(E, -7.7, 16.4, [[E.speed ? String(E.speed) : "---", "#ffd84a"], ["KM/H", "#9fb0c8"]]) });
    kids(E, out);
    return out.filter(o => E.camBack + o.y > 1.2);
  }
  root.Venue = { SPONSORS, people, beat, walls, items, bench(E, x, y, who) { E.board = E.board || BOARD[E.surface] || BOARD.hard; bench(E, x, y, who); }, react(kind, now) { react.kind = kind; react.at = now; }, excited };
})(typeof window !== "undefined" ? window : globalThis);

/* THE CLOSE-UP (shot P): his picture, cut out of its own dark field, in front of a stadium out of focus, and the name bar.
   The camera pushes in on him a little faster than on the stadium, one band of light passes over him, the bar is drawn in from the left: name, country, then rank,
   height and weight. Every fact is the game's own: ROSTER (names, country, heightM, weightKg) and src/players/profiles.js (rank; careerHigh for the retired).
   S.photo.load() is asked every frame from the start of the walk-in: the cut (one pass over 480 x 480 pixels) is made once per pro and kept.
   Layout, colours of the bar and times: GAME-DESIGN. */
(function (root) {
  const S = root.WalkOnScene, ART = root.TunnelArt; if (!S || !ART) throw new Error("scene-portrait: walkon-scene.js and tunnel-art.js must load first");
  const { canvas, mix, clamp01, halo } = ART, out = u => { u = clamp01(u); return 1 - (1 - u) ** 3; };                       // fast in, soft stop
  const N = 480, cuts = new Map();

  /* the man without his background: from the edges inward, every pixel as dark blue as the field (the pictures share one, #010916 +- 9 a channel) turns clear */
  function cut(id, im) {
    if (cuts.has(id)) return cuts.get(id);
    const c = canvas(N, N), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, N, N); const px = g.getImageData(0, 0, N, N), d = px.data, todo = new Int32Array(N * N); let n = 0;
    const field = i => d[4 * i + 3] && Math.abs(d[4 * i] - 1) < 10 && Math.abs(d[4 * i + 1] - 9) < 10 && Math.abs(d[4 * i + 2] - 22) < 10, take = i => { if (field(i)) { d[4 * i + 3] = 0; todo[n++] = i; } };
    for (let k = 0; k < N; k++) { take(k); if (k < N * 0.86) { take(k * N); take(k * N + N - 1); } }
    while (n) { const i = todo[--n], x = i % N; if (x) take(i - 1); if (x < N - 1) take(i + 1); if (i >= N) take(i - N); if (i < N * (N - 1)) take(i + N); }
    g.putImageData(px, 0, 0);
    /* the picture ends at his shoulders: both sides and the foot fade out, so no straight edge shows */
    g.globalCompositeOperation = "destination-out"; for (const [x0, x1, y0, y1, X, Y, W, H] of [[0, 60, 0, 0, 0, 300, 60, 180], [N, N - 60, 0, 0, N - 60, 300, 60, 180], [0, 0, N, N - 70, 0, N - 70, N, 70]]) { const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, "#000"); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(X, Y, W, H); }
    const o = canvas(2 * N, 2 * N), q = o.getContext("2d"); q.imageSmoothingEnabled = false; q.drawImage(c, 0, 0, 2 * N, 2 * N);     // twice as big in hard squares: the slow zoom stays crisp and does not crawl
    cuts.set(id, o); return o;
  }

  /* the stadium behind him, out of focus */
  let back = null;
  function stadium(v, venue, night, w, h) {
    const key = [venue, night, w, h].join(); if (back && back.key === key) return back;
    const c = canvas(w / 3, h / 3), g = c.getContext("2d"), W = c.width, H = c.height, m = Math.max(W, H), deep = mix(mix(v.tunnel.doorCol === "#e8f4ff" ? v.bowl.wall : v.tunnel.doorCol, "#02060f", 0.74), "#010916", 0.25); let s = 4241; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, mix(deep, "#ffffff", night ? 0.02 : 0.10)); f.addColorStop(0.45, mix(deep, "#ffffff", 0.07)); f.addColorStop(1, "#010610"); g.fillStyle = f; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 230; k++) { const y = 0.16 + 0.52 * r(), q = m * (0.007 + 0.017 * r()), x = r() * W; g.globalAlpha = 0.05 + 0.16 * r() * (1 - Math.abs(y - 0.42)); g.fillStyle = mix(v.bowl.crowd[r() * v.bowl.crowd.length | 0], v.tunnel.light, 0.3); g.beginPath(); g.arc(x, y * H, q, 0, 7); g.fill(); }
    g.globalCompositeOperation = "lighter"; const L = halo(night ? "#cfe2ff" : "#ffe9b8", 96);
    if (night) for (const [bx, by, n] of [[0.13, 0.13, 5], [0.93, 0.11, 5], [0.44, 0.09, 3]]) for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) { const x = bx * W + (k - n / 2) * m * 0.028, y = by * H + j * m * 0.028, q = m * 0.012; g.globalAlpha = 0.55; g.fillStyle = "#e6f0ff"; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.globalAlpha = 0.16; g.drawImage(L, x - q * 7, y - q * 7, q * 14, q * 14); }
    else { g.globalAlpha = 0.75; const q = m * 0.42; g.drawImage(L, 0.1 * W - q, -0.05 * H - q, 2 * q, 2 * q); }
    return back = { key, c, halo: halo(v.tunnel.light) };
  }

  /* ---------- the name bar ---------- */
  const LAND = { ITA: "ITALY", GER: "GERMANY", ESP: "SPAIN", USA: "UNITED STATES", RUS: "RUSSIA", FRA: "FRANCE", AUS: "AUSTRALIA", SRB: "SERBIA", CAN: "CANADA", CZE: "CZECHIA", SUI: "SWITZERLAND" };
  /* flags in 18 x 12 squares; none for RUS (the tour shows none) */
  const FLAG = { ITA: ["|", "#008c45", "#f4f5f0", "#cd212a"], FRA: ["|", "#1f3f94", "#f4f5f0", "#e1000f"], GER: ["-", "#15151a", "#dd0000", "#ffce00"], ESP: ["-", "#aa151b", "#f1bf00", "#f1bf00", "#aa151b"], SRB: ["-", "#c6363c", "#1c4584", "#f4f5f0"],
    CZE: ["-", "#f4f5f0", "#d7141a"], SUI: ["-", "#d52b1e"], USA: ["-", "#b22234", "#f4f5f0", "#b22234", "#f4f5f0", "#b22234", "#f4f5f0"], CAN: ["|", "#d52b1e", "#f4f5f0", "#f4f5f0", "#d52b1e"], AUS: ["-", "#17286e"] };
  function flag(g, code, x, y, u) {
    const f = FLAG[code]; if (!f) return 0; const R = (a, e, w, h, c) => { g.fillStyle = c; g.fillRect(x + a * u, y + e * u, w * u, h * u); }, n = f.length - 1;
    for (let k = 0; k < n; k++) f[0] === "|" ? R(18 * k / n, 0, 18 / n, 12, f[k + 1]) : R(0, 12 * k / n, 18, 12 / n, f[k + 1]);
    if (code === "SUI") { R(7.5, 2.5, 3, 7, "#f4f5f0"); R(5.5, 4.5, 7, 3, "#f4f5f0"); }
    if (code === "CZE") { R(0, 0, 18, 6, "#f4f5f0"); R(0, 6, 18, 6, "#d7141a"); for (let k = 0; k < 12; k++) R(0, k, 1.4 * Math.min(k + 1, 12 - k), 1, "#11457e"); }
    if (code === "USA") { R(0, 0, 8, 6, "#3c3b6e"); for (let k = 0; k < 6; k++) R(1 + (k % 3) * 2.4, 1 + (k / 3 | 0) * 2.6, 1, 1, "#f4f5f0"); } if (code === "CAN") { R(8, 3, 2, 6, "#d52b1e"); R(6.5, 4.5, 5, 2.5, "#d52b1e"); }
    if (code === "AUS") { R(0, 2.2, 8, 1.6, "#f4f5f0"); R(3.2, 0, 1.6, 6, "#f4f5f0"); R(0, 2.6, 8, 0.8, "#d52b1e"); R(3.6, 0, 0.8, 6, "#d52b1e"); for (const q of [[3.4, 8.2], [13, 1.6], [15.4, 4.6], [10.8, 5.2], [13, 9]]) R(q[0], q[1], 1.3, 1.3, "#f4f5f0"); }
    return 18 * u;
  }
  let bar = null;
  function nameBar(P, v, w, h, k) {                                             // w, h: the picture in CSS pixels, k: screen pixels in one
    const tall = h > w, key = [P.id, w, h, k, v.tunnel.doorCol].join(); if (bar && bar.key === key) return bar;
    const prof = (root.PlayerProfiles || {})[P.id] || {}, rank = typeof prof.rank === "number" ? prof.rank : null, facts = [], land = LAND[P.code] || P.code || "", last = P.last || "PLAYER";
    if (rank != null) facts.push(["No. " + rank, "RANKING"]); else if (prof.careerHigh) facts.push(["No. " + prof.careerHigh, "CAREER BEST"]);
    if (P.heightM) facts.push([P.heightM.toFixed(2) + " m", "HEIGHT"]); if (P.weightKg) facts.push([P.weightKg + " kg", "WEIGHT"]);
    const big = tall ? 70 : Math.max(46, Math.min(92, h * 0.125)), max = tall ? w - 32 : w * 0.47, NAME = '"Barlow Condensed", "Arial Narrow", "Helvetica Neue", sans-serif', PIX = 'Silkscreen, "Courier New", monospace';
    const probe = canvas(1, 1).getContext("2d"), width = (font, t) => { probe.font = font; return probe.measureText(t).width; };
    const pad = big * 0.28, edge = Math.round(big * 0.12), room = max - edge - 2 * pad, size = Math.min(big, big * room / width(`700 ${big}px ${NAME}`, last)), small = Math.max(17, big * 0.38), tag = Math.max(11, big * 0.17), val = Math.max(23, big * 0.44), u = Math.max(1, Math.round(small / 13 * k) / k);
    const lf = `600 ${small * 0.86}px ${NAME}`, fw = FLAG[P.code] ? 18 * u + small * 0.4 : 0, lw = width(lf, land), fact = Math.max(...facts.map(([t, l]) => Math.max(width(`700 ${val}px ${NAME}`, t), width(`${tag}px ${PIX}`, l))), 0) + val * 0.9, tw = Math.max(facts.length * fact - pad, width(`700 ${size}px ${NAME}`, last), width(`600 ${small}px ${NAME}`, P.first || "") + small + fw + lw), W = Math.ceil(Math.min(max, Math.max(edge + 2 * pad + tw, tall ? max : w * 0.33)));
    const H1 = Math.ceil(small * 1.5 + size * 0.98), H2 = Math.ceil(val + tag * 1.9), mk = hh => { const c = canvas(W * k, hh * k), g = c.getContext("2d"); g.setTransform(c.width / W, 0, 0, c.height / hh, 0, 0); g.textBaseline = "alphabetic"; return { c, g }; };
    const a = mk(H1), g = a.g, ink = v.tunnel.doorCol === "#e8f4ff" ? v.bowl.wall : v.tunnel.doorCol, q = 3;                                    // a corner is one square off, like everything here is made of squares
    g.fillStyle = "rgba(5, 9, 18, 0.88)"; g.fillRect(edge, 0, W - edge - q, H1); g.fillRect(W - q, q, q, H1 - q); g.fillStyle = "#d8ee4c"; g.fillRect(0, 0, edge, H1);
    g.fillStyle = "#c9d2dc"; g.font = `600 ${small}px ${NAME}`; g.fillText(P.first || "", edge + pad, small * 1.18);
    const x = W - pad * 0.8 - lw; g.font = lf; g.fillText(land, x, small * 1.14); if (fw) flag(g, P.code, x - fw, small * 1.12 - 11.2 * u, u);
    g.fillStyle = "#ffffff"; g.font = `700 ${size}px ${NAME}`; g.fillText(last, edge + pad, H1 - size * 0.17);
    const e = mk(H2), f = e.g, cw = (W - edge) / Math.max(1, facts.length); f.fillStyle = mix(ink, "#05070d", 0.28); f.fillRect(edge, 0, W - edge, H2 - q); f.fillRect(edge, H2 - q, W - edge - q, q); f.fillStyle = "rgba(255,255,255,0.16)"; f.fillRect(edge, 0, W - edge, 1.5); f.fillStyle = "#d8ee4c"; f.fillRect(0, 0, edge, H2);
    facts.forEach(([t, l], i) => { const X = edge + cw * i + pad; if (i) { f.fillStyle = "rgba(255,255,255,0.22)"; f.fillRect(edge + cw * i, H2 * 0.2, 1.5, H2 * 0.6); } f.fillStyle = "#ffffff"; f.font = `700 ${val}px ${NAME}`; f.fillText(t, X, val * 0.98); f.fillStyle = "#d8ee4c"; f.font = `${tag}px ${PIX}`; f.fillText(l, X, H2 - tag * 0.62); });
    return bar = { key, name: a.c, facts: e.c, W, H1, H2, edge, tall };
  }
  function drawBar(ctx, B, t, x, y) {                                           // t: seconds since the close-up began
    const a = out((t - 0.12) / 0.42), c = out((t - 0.42) / 0.40), show = (im, w, h, u, dx, dy) => { if (u <= 0) return; const s = im.width / w, ww = Math.max(1, w * u); ctx.drawImage(im, 0, 0, ww * s, im.height, dx, dy, ww, h); };
    ctx.imageSmoothingEnabled = true; if (c > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x, y + B.H1, B.W, B.H2); ctx.clip(); ctx.drawImage(B.facts, x, y + B.H1 - B.H2 * (1 - c), B.W, B.H2); ctx.restore(); }   // the facts slide out from under the name
    show(B.name, B.W, B.H1, a, x, y);
  }

  let sweep = null;
  const photo = {
    fonts: () => { if (root.document && root.document.fonts && root.document.fonts.load) for (const f of ['700 60px "Barlow Condensed"', '600 30px "Barlow Condensed"', "14px Silkscreen"]) root.document.fonts.load(f).then(() => { bar = null; }, () => {}); },
    load(id, im) { return im ? cut(id, im) : cuts.get(id) || null; },
    /* the whole close-up, in CSS pixels. t: seconds since it began, len: how long it lasts */
    draw(ctx, C, man, t, len) {
      const w = cssW, h = cssH, tall = h > w, v = C.v, night = C.conf.session === "night", u = clamp01(t / len), push = 1 - (1 - u) ** 2, B = stadium(v, C.conf.venue, night, Math.ceil(w * 1.12), Math.ceil(h * 1.12)), P = PLAYERS[0];
      ctx.imageSmoothingEnabled = true; const zb = 1.0 + 0.03 * push, bw = w * 1.12 * zb, bh = h * 1.12 * zb; ctx.drawImage(B.c, (w - bw) / 2 + w * 0.03 * (0.5 - push), (h - bh) / 2, bw, bh);
      const size = (tall ? w * 1.62 : h * 1.26) * (1 + 0.075 * push), cx = tall ? w * 0.5 : w * (0.665 - 0.012 * push), top = tall ? h * 0.075 - (size - w * 1.62) * 0.35 : h * 0.045 - (size - h * 1.26) * 0.3, face = size * 0.3;
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.34; ctx.drawImage(B.halo, cx - size * 0.62, top + face - size * 0.62, size * 1.24, size * 1.24);     // light behind his head: his dark hair stands off the stadium
      for (let k = 0; k < 3; k++) { const f = Math.floor(t * 5 + k * 1.7), p = (t * 5 + k * 1.7) % 1, R = j => { const q = Math.sin(f * 91.7 + k * 47.3 + j * 13.1) * 43758.5453; return q - Math.floor(q); }; if (R(3) > 0.6 || p > 0.4) continue; const r = Math.max(w, h) * 0.055 * (1 - p); ctx.globalAlpha = 0.8 * (1 - p * 2); ctx.drawImage(B.halo, w * R(1) - r, h * (0.2 + 0.4 * R(2)) - r, 2 * r, 2 * r); }   // flashes in the stands
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.drawImage(man, cx - size / 2, top, size, size);
      if (!sweep) { sweep = canvas(128, 1); const g = sweep.getContext("2d"), f = g.createLinearGradient(0, 0, 128, 0); f.addColorStop(0, "rgba(255,255,255,0)"); f.addColorStop(0.5, "rgba(255,255,255,1)"); f.addColorStop(0.62, "rgba(255,255,255,0.35)"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.fillRect(0, 0, 128, 1); }
      const q = (t - 0.15) / 0.95; if (q > 0 && q < 1) { const sw = size * 0.55, x = cx - size * 0.85 + size * 1.7 * q; ctx.save(); ctx.globalCompositeOperation = "soft-light"; ctx.globalAlpha = 0.75 * Math.sin(Math.PI * q); ctx.transform(1, 0, -0.32, 1, h * 0.16, 0); ctx.drawImage(sweep, x - sw / 2, 0, sw, h); ctx.restore(); }
      if (!C.foot) { C.foot = ctx.createLinearGradient(0, h * (tall ? 0.62 : 0.72), 0, h); C.foot.addColorStop(0, "rgba(1,6,16,0)"); C.foot.addColorStop(1, `rgba(1,6,16,${tall ? 0.92 : 0.6})`); } ctx.fillStyle = C.foot; ctx.fillRect(0, h * 0.5, w, h * 0.5);
      photo.bar(ctx, C, t);
    },
    bar(ctx, C, t) { const N = nameBar(PLAYERS[0], C.v, cssW, cssH, dpr), low = N.tall ? cssH * 0.075 : cssH * 0.075; drawBar(ctx, N, t, N.tall ? 16 : cssW * 0.045, cssH - low - N.H1 - N.H2); ctx.imageSmoothingEnabled = false; },
  };
  S.photo = photo;
  S.bakes.push(C => { photo.fonts(); stadium(C.v, C.conf.venue, C.conf.session === "night", Math.ceil(cssW * 1.12), Math.ceil(cssH * 1.12)); });
})(typeof window !== "undefined" ? window : globalThis);

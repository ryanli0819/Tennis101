/* TUNNEL ART: the pictures the players' corridor is papered with, painted once per venue when the walk-in begins (no picture files, no frame costs).
   TunnelArt.of(venue key, WalkOnData venue) -> { left, right, floor, ceil: the four sides as textures [64, 32, 16, 8 pixels a metre], far, arena: what is at the ends, ... }.
   The light is in the paint: a lamp every LAMP metres, over the middle of each picture, makes a pool on the floor and a fan on the wall, and lampAt(y) tells how bright a man is who walks there.
   People in the pictures are plain figures made of a few strokes (FIGS): nobody real, no logo, no letters. Colours: WalkOnData tunnel (its sources); shapes and light: GAME-DESIGN. */
(function (root) {
  const PPM = 64, LAMP = 2.5, LEN = 10, W = 1.7, HC = 2.8, MIRROR = 1.1;      // pixels a metre; metres: lamp to lamp, one length of paper, half the corridor's width, its height, how far down a wall shows in the floor
  const clamp01 = u => u < 0 ? 0 : u > 1 ? 1 : u, mod = (a, n) => ((a % n) + n) % n;
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const hex = c => "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, c, k) => { const A = rgb(a), B = rgb(c); return hex(A.map((v, i) => v + (B[i] - v) * k)); };
  const canvas = (w, h) => { const c = root.document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  /* ---------- the figures: joints in body heights, x to the right, y up from the ground; r = racket: [hand, angle in degrees] ---------- */
  const FIGS = {
    serve:    { hd: [0.05, 0.97], nk: [0.03, 0.87], hp: [-0.04, 0.55], a: [[0.03, 0.84], [0.13, 1.0], [0.16, 1.17]], c: [[0.03, 0.84], [0.1, 0.72], [0.0, 0.66]], l: [[-0.04, 0.55], [0.01, 0.31], [-0.02, 0.08], [0.06, 0.05]], m: [[-0.04, 0.55], [-0.1, 0.33], [-0.27, 0.22], [-0.33, 0.27]], r: ["a", 78], ball: [0.3, 1.5] },
    toss:     { hd: [0.03, 0.90], nk: [0.0, 0.80], hp: [0.02, 0.48], a: [[-0.03, 0.78], [-0.2, 0.77], [-0.2, 0.92]], c: [[0.02, 0.78], [0.14, 0.92], [0.2, 1.08]], l: [[0.02, 0.48], [0.13, 0.28], [0.05, 0.05], [0.14, 0.02]], m: [[0.02, 0.48], [-0.02, 0.26], [-0.15, 0.06], [-0.06, 0.02]], r: ["a", 118], ball: [0.25, 1.42] },
    forehand: { hd: [0.02, 0.90], nk: [0.0, 0.79], hp: [-0.04, 0.48], a: [[0.02, 0.76], [0.18, 0.64], [0.33, 0.68]], c: [[-0.03, 0.77], [-0.2, 0.72], [-0.3, 0.84]], l: [[-0.04, 0.48], [0.13, 0.3], [0.17, 0.05], [0.27, 0.02]], m: [[-0.04, 0.48], [-0.17, 0.3], [-0.33, 0.1], [-0.3, 0.02]], r: ["a", 12], ball: [0.78, 0.8] },
    backhand: { hd: [0.05, 0.88], nk: [0.02, 0.78], hp: [-0.03, 0.47], a: [[0.03, 0.75], [0.22, 0.79], [0.38, 0.88]], c: [[0.0, 0.76], [-0.2, 0.68], [-0.37, 0.62]], l: [[-0.03, 0.47], [0.14, 0.29], [0.12, 0.05], [0.22, 0.02]], m: [[-0.03, 0.47], [-0.14, 0.27], [-0.34, 0.12], [-0.38, 0.03]], r: ["a", 52], ball: [0.85, 1.1] },
    volley:   { hd: [0.1, 0.72], nk: [0.06, 0.62], hp: [-0.08, 0.34], a: [[0.08, 0.6], [0.24, 0.56], [0.4, 0.62]], c: [[0.03, 0.6], [-0.13, 0.64], [-0.28, 0.72]], l: [[-0.08, 0.34], [0.17, 0.3], [0.19, 0.05], [0.29, 0.02]], m: [[-0.08, 0.34], [-0.28, 0.2], [-0.52, 0.1], [-0.55, 0.02]], r: ["a", 28], ball: [0.88, 0.86] },
    slide:    { hd: [0.12, 0.76], nk: [0.07, 0.66], hp: [-0.06, 0.38], a: [[0.08, 0.63], [0.25, 0.5], [0.42, 0.42]], c: [[0.03, 0.64], [-0.14, 0.74], [-0.26, 0.88]], l: [[-0.06, 0.38], [0.2, 0.31], [0.36, 0.07], [0.46, 0.05]], m: [[-0.06, 0.38], [-0.22, 0.2], [-0.5, 0.07], [-0.55, 0.02]], r: ["a", -14], ball: [0.93, 0.34] },
    smash:    { hd: [0.0, 1.05], nk: [-0.01, 0.94], hp: [0.02, 0.62], a: [[-0.03, 0.92], [-0.14, 1.03], [-0.07, 1.17]], c: [[0.02, 0.92], [0.17, 0.98], [0.3, 1.1]], l: [[0.02, 0.62], [0.17, 0.5], [0.08, 0.3], [0.13, 0.22]], m: [[0.02, 0.62], [-0.1, 0.42], [-0.3, 0.42], [-0.36, 0.48]], r: ["a", 100], ball: [0.34, 1.52] },
    fist:     { hd: [0.05, 0.93], nk: [0.02, 0.83], hp: [-0.02, 0.5], a: [[-0.02, 0.8], [-0.16, 0.64], [-0.2, 0.47]], c: [[0.05, 0.8], [0.18, 0.67], [0.16, 0.86]], l: [[-0.02, 0.5], [0.11, 0.29], [0.07, 0.05], [0.17, 0.02]], m: [[-0.02, 0.5], [-0.08, 0.27], [-0.17, 0.05], [-0.08, 0.02]], r: ["a", -112] },
    champion: { hd: [0.0, 0.93], nk: [0.0, 0.83], hp: [0.0, 0.5], a: [[-0.04, 0.8], [-0.17, 0.9], [-0.09, 1.08]], c: [[0.04, 0.8], [0.17, 0.9], [0.09, 1.08]], l: [[0.0, 0.5], [0.07, 0.27], [0.09, 0.05], [0.17, 0.02]], m: [[0.0, 0.5], [-0.07, 0.27], [-0.09, 0.05], [-0.17, 0.02]], cup: [0, 1.08] },
  };
  /* one figure, feet at (x, z0) metres, H metres tall; P(x metre, z metre) -> pixels of g */
  function figure(g, P, name, x, z0, H, col, side, ballCol) {
    const f = FIGS[name], at = p => P(x + side * p[0] * H, z0 + p[1] * H), k = P.k * H; g.fillStyle = col;
    const dot = (p, r) => { const q = at(p); g.beginPath(); g.arc(q[0], q[1], r * k, 0, 7); g.fill(); };
    const limb = (p, q, r0, r1) => { const A = at(p), B = at(q), dx = B[0] - A[0], dy = B[1] - A[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n * k, ny = dx / n * k;
      g.beginPath(); g.moveTo(A[0] + nx * r0, A[1] + ny * r0); g.lineTo(B[0] + nx * r1, B[1] + ny * r1); g.lineTo(B[0] - nx * r1, B[1] - ny * r1); g.lineTo(A[0] - nx * r0, A[1] - ny * r0); g.fill(); dot(p, r0); dot(q, r1); };
    limb(f.nk, f.hp, 0.082, 0.066); limb(f.nk, f.hd, 0.034, 0.05); dot(f.hd, 0.064);
    for (const s of ["l", "m"]) { const [h, n, a, t] = f[s]; limb(h, n, 0.064, 0.038); limb(n, a, 0.038, 0.022); limb(a, t, 0.024, 0.02); }
    for (const s of ["a", "c"]) { const [h, e, w] = f[s]; limb(h, e, 0.038, 0.026); limb(e, w, 0.026, 0.019); dot(w, 0.026); }
    if (f.r) { const h = f[f.r[0]][2], a = f.r[1] * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], to = d => [h[0] + u[0] * d, h[1] + u[1] * d]; limb(to(-0.02), to(0.17), 0.013, 0.013);
      const c = at(to(0.275)); g.save(); g.translate(c[0], c[1]); g.rotate(-a * side + (side < 0 ? Math.PI : 0)); g.lineWidth = Math.max(1, 0.022 * k); g.strokeStyle = col; g.beginPath(); g.ellipse(0, 0, 0.115 * k, 0.084 * k, 0, 0, 7); g.stroke(); g.globalAlpha *= 0.35; g.fill(); g.restore(); }
    if (f.cup) { const c = f.cup; limb([c[0], c[1]], [c[0], c[1] + 0.1], 0.03, 0.02); limb([c[0], c[1] + 0.1], [c[0], c[1] + 0.2], 0.03, 0.08); }
    if (f.ball && ballCol) { const q = at(f.ball), r = Math.max(1, Math.round(0.026 * k)); g.fillStyle = ballCol; g.fillRect(Math.round(q[0]) - r, Math.round(q[1]) - r, 2 * r, 2 * r); }
  }

  /* ---------- the light: how much of it is at a place y metres along ---------- */
  const lampAt = y => { const d = mod(y, LAMP) - LAMP / 2; return Math.exp(-((d / 0.72) ** 2)); };           // 1 under a lamp, near 0 between two
  /* multiply a painted side by its light: fn(u, v) in metres -> 0..1+; light steps like the bodies' (whole steps, a little ordered dither) */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function lit(c, fn, tint, steps) {
    const g = c.getContext("2d", { willReadFrequently: true }), im = g.getImageData(0, 0, c.width, c.height), d = im.data, T = rgb(tint).map(v => 0.55 + 0.45 * v / 255);
    for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
      const l = fn((x + 0.5) / PPM, (y + 0.5) / PPM), q = Math.floor(l * steps + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 * 0.5 + 0.25) / steps, w = Math.max(0, q - 1) * 90;
      d[i] = d[i] * q * T[0] + w; d[i + 1] = d[i + 1] * q * T[1] + w; d[i + 2] = d[i + 2] * q * T[2] + w;
    }
    g.putImageData(im, 0, 0);
  }
  function mips(c) { const out = [c]; for (let k = 1; k < 4; k++) { const p = out[k - 1], m = canvas(p.width / 2, p.height / 2), g = m.getContext("2d"); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(p, 0, 0, m.width, m.height); out.push(m); } return out; }

  /* ---------- one wall: the paper, LEN metres long, ceiling at the top ---------- */
  function wall(tn, deco, side) {
    const c = canvas(LEN * PPM, HC * PPM), g = c.getContext("2d", { willReadFrequently: true }), R = (u, z, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(u * PPM), Math.round((HC - z - h) * PPM), Math.max(1, Math.round(w * PPM)), Math.max(1, Math.round(h * PPM))); };
    const P = (u, z) => [u * PPM, (HC - z) * PPM]; P.k = PPM;
    const inside = (u, z, w, h, f) => { g.save(); g.beginPath(); g.rect(Math.round(u * PPM), Math.round((HC - z - h) * PPM), Math.round(w * PPM), Math.round(h * PPM)); g.clip(); f(); g.restore(); };
    const names = side < 0 ? ["serve", "backhand", "champion", "slide"] : ["forehand", "smash", "fist", "volley"], turn = side < 0 ? [1, 1, 1, -1] : [1, -1, 1, 1];
    R(0, 0, LEN, HC, tn.wall);
    if (deco === "photos") {                                                                 // black and white photographs under strip lights, a blue band below
      for (let u = 0; u < LEN; u += 1.25) R(u, 0.98, 0.02, HC, mix(tn.wall, "#000000", 0.22));
      R(0, 0, LEN, 0.92, tn.doorCol); R(0, 0.92, LEN, 0.05, mix(tn.doorCol, "#ffffff", 0.55)); R(0, 0, LEN, 0.12, tn.frame); R(0, 0.12, LEN, 0.02, mix(tn.doorCol, "#ffffff", 0.2));
      R(0, HC - 0.16, LEN, 0.16, mix(tn.wall, "#000000", 0.35));
      for (let k = 0; k < 4; k++) { const u = k * LAMP + LAMP / 2 - 0.84, z = 1.1, w = 1.68, h = 1.36; R(u + 0.04, z - 0.05, w, h, mix(tn.wall, "#000000", 0.4)); R(u, z, w, h, "#f4f4f2"); R(u + 0.06, z + 0.06, w - 0.12, h - 0.12, "#8f94a0");
        inside(u + 0.06, z + 0.06, w - 0.12, h - 0.12, () => { for (let j = 0; j < 7; j++) R(u, z + 0.62 + j * 0.11, w, 0.055, mix("#8f94a0", "#5b606c", 0.35 + 0.09 * j)); R(u, z, w, 0.24, "#c3c6cc"); R(u, z + 0.24, w, 0.025, "#f4f4f2"); figure(g, P, names[k], u + w / 2 - turn[k] * 0.12, z + 0.13, 0.86, "#14151a", turn[k], "#f8f8f4"); }); }
    } else if (deco === "frames") {                                                          // a clubhouse: oak panels, gold frames, players in white on green
      const oak = tn.frame, hi = mix(oak, "#ffffff", 0.16), lo = mix(oak, "#000000", 0.35);
      R(0, 0, LEN, 0.98, oak); R(0, 0.98, LEN, 0.05, hi); R(0, 0.95, LEN, 0.03, lo); R(0, 0, LEN, 0.14, lo); R(0, HC - 0.1, LEN, 0.1, mix(tn.wall, "#ffffff", 0.35)); R(0, HC - 0.12, LEN, 0.02, mix(tn.wall, "#000000", 0.25));
      for (let u = 0; u < LEN; u += 0.625) { R(u + 0.08, 0.24, 0.465, 0.62, lo); R(u + 0.11, 0.24, 0.435, 0.59, mix(oak, "#ffffff", 0.06)); R(u + 0.11, 0.24, 0.435, 0.02, hi); R(u + 0.53, 0.24, 0.015, 0.6, hi); }
      for (let k = 0; k < 4; k++) { const u = k * LAMP + LAMP / 2 - 0.66, z = 1.22, w = 1.32, h = 1.16; R(u + 0.05, z - 0.06, w, h, mix(tn.wall, "#000000", 0.3)); R(u, z, w, h, "#8c6a2f"); R(u + 0.03, z + 0.03, w - 0.06, h - 0.06, "#d8b45e"); R(u + 0.08, z + 0.08, w - 0.16, h - 0.16, tn.decoA); R(u + 0.11, z + 0.11, w - 0.22, h - 0.22, "#47663f");
        inside(u + 0.11, z + 0.11, w - 0.22, h - 0.22, () => { for (let j = 0; j < 5; j++) R(u, z + 0.5 + j * 0.14, w, 0.07, mix("#47663f", "#22361f", 0.35 + j * 0.12)); for (let j = 0; j < 7; j++) if (j % 2) R(u + j * 0.2, z, 0.2, 0.3, "#567a49"); R(u, z + 0.3, w, 0.018, "#e9e6d2"); figure(g, P, names[k], u + w / 2 - turn[k] * 0.08, z + 0.17, 0.72, "#f6f3e6", turn[k], "#e6f04c"); });
        R(u + w / 2 - 0.24, z + h + 0.05, 0.48, 0.05, "#d8b45e"); R(u + w / 2 - 0.02, z + h, 0.04, 0.06, "#8c6a2f"); }
    } else if (deco === "streaks") {                                                         // beams of light across the wall, tall figures between them, clay at the foot
      const dark = mix(tn.wall, tn.wallDark, 0.75), slant = (u, w, col) => { g.fillStyle = col; g.beginPath(); for (const q of [[u, 0], [u + w, 0], [u + w + 0.95, HC], [u + 0.95, HC]]) { const p = P(q[0], q[1]); g.lineTo(p[0], p[1]); } g.closePath(); g.fill(); };
      for (let k = -1; k < 5; k++) { const u = k * LAMP; slant(u + 0.1, 1.5, mix(tn.wall, tn.wallDark, 0.45)); slant(u + 1.72, 0.2, tn.decoA); slant(u + 2.0, 0.07, tn.decoB); slant(u + 2.14, 0.03, tn.decoB); }
      for (let k = 0; k < 4; k++) { figure(g, P, names[k], k * LAMP + LAMP / 2 - 0.28 + 0.05, 0.3, 1.5, dark, turn[k], null); figure(g, P, names[k], k * LAMP + LAMP / 2 - 0.28, 0.32, 1.5, mix(tn.decoB, "#ffffff", 0.55), turn[k], "#e6f04c"); }
      R(0, 0, LEN, 0.24, tn.doorCol); R(0, 0.24, LEN, 0.035, mix(tn.doorCol, "#ffffff", 0.45)); R(0, HC - 0.12, LEN, 0.12, dark);
    } else {                                                                                  // led: screens from floor to ceiling, one glowing figure on each
      for (let k = 0; k < 4; k++) { const u = k * LAMP; for (let j = 0; j < 14; j++) R(u, j * 0.2, LAMP, 0.2, mix(tn.wall, tn.wallDark, 1 - j / 14)); }
      for (let k = 0; k < 4; k++) { const u = k * LAMP + 0.04; inside(u, 0.14, LAMP - 0.08, HC - 0.24, () => { for (let j = 0; j < 6; j++) { g.fillStyle = mix(tn.wall, tn.decoA, 0.10 + 0.07 * j); g.beginPath(); for (const q of [[u + j * 0.42 - 0.5, 0], [u + j * 0.42 - 0.22, 0], [u + j * 0.42 + 0.9, HC], [u + j * 0.42 + 0.62, HC]]) { const p = P(q[0], q[1]); g.lineTo(p[0], p[1]); } g.fill(); }
          figure(g, P, names[k], u + LAMP / 2 - turn[k] * 0.16, 0.32, 1.5, mix(tn.wall, "#000000", 0.55), turn[k], null); figure(g, P, names[k], u + LAMP / 2 - turn[k] * 0.16 - 0.05, 0.34, 1.5, "#eafaff", turn[k], "#e6f04c"); }); }
      g.fillStyle = "rgba(4,10,36,0.22)"; for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1); for (let x = 0; x < c.width; x += 4) g.fillRect(x, 0, 1, c.height);     // the lamps of the screen
      for (let k = 0; k <= 4; k++) R(k * LAMP - 0.04, 0, 0.08, HC, "#060a1c"); R(0, 0, LEN, 0.14, "#060a1c"); R(0, 0.14, LEN, 0.03, tn.decoA); R(0, HC - 0.1, LEN, 0.1, "#060a1c");
    }
    return c;
  }
  const GLOW = { photos: { amb: 0.34, lamp: 0.86 }, frames: { amb: 0.40, lamp: 0.72 }, streaks: { amb: 0.40, lamp: 0.72 }, led: { amb: 0.74, lamp: 0.34 } };
  const SHINE = { photos: 0.36, frames: 0.16, streaks: 0.30, led: 0.5 };                     // how much the floor mirrors
  /* the wall with its mirror picture under it: the floor is painted first, then this lies over it, half see-through where the wall is only a reflection */
  function withMirror(c, shine) {
    const r = Math.round(MIRROR * PPM), o = canvas(c.width, c.height + r), g = o.getContext("2d"); g.drawImage(c, 0, 0);
    g.save(); g.translate(0, 2 * c.height); g.scale(1, -1); g.drawImage(c, 0, c.height - r, c.width, r, 0, c.height - r, c.width, r); g.restore();
    const f = g.createLinearGradient(0, c.height, 0, o.height); f.addColorStop(0, `rgba(0,0,0,${1 - shine})`); f.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = f; g.fillRect(0, c.height, c.width, r); return o;
  }
  function floorOf(tn, deco) {
    const c = canvas(LEN * PPM, 2 * W * PPM), g = c.getContext("2d", { willReadFrequently: true }), mid = c.height / 2, R = (u, x, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(u * PPM), Math.round(mid + x * PPM), Math.round(w * PPM), Math.max(1, Math.round(h * PPM))); };
    R(0, -W, LEN, 2 * W, tn.floor);
    if (deco === "frames") {                                                                 // boards, and a green runner with a purple edge
      for (let j = 0; j < 17; j++) { R(0, -W + j * 0.2, LEN, 0.02, mix(tn.floor, "#000000", 0.35)); for (let u = (j * 0.7) % 1.6; u < LEN; u += 1.6) R(u, -W + j * 0.2, 0.02, 0.2, mix(tn.floor, "#000000", 0.35)); }
      R(0, -0.78, LEN, 1.56, "#4a2c66"); R(0, -0.68, LEN, 1.36, "#e4dcc0"); R(0, -0.65, LEN, 1.3, "#22492c"); for (let u = 0; u < LEN; u += 0.625) for (const x of [-0.42, 0, 0.42]) { R(u + (x ? 0 : 0.31), x - 0.04, 0.08, 0.08, "#2f5f3a"); }
    } else if (deco === "photos") {                                                          // dark polished tiles, two blue lines to follow
      for (let u = 0; u < LEN; u += 1.25) R(u, -W, 0.015, 2 * W, mix(tn.floor, "#000000", 0.5)); for (const x of [-0.85, 0, 0.85]) R(0, x, LEN, 0.015, mix(tn.floor, "#000000", 0.5));
      for (const x of [-1.2, 1.12]) R(0, x, LEN, 0.08, mix(tn.doorCol, "#ffffff", 0.3));
    } else if (deco === "streaks") {                                                         // a clay-coloured lane
      R(0, -0.7, LEN, 1.4, mix(tn.floor, tn.doorCol, 0.55)); for (const x of [-0.76, 0.7]) R(0, x, LEN, 0.06, tn.decoA); for (let u = 0; u < LEN; u += 0.5) R(u, -0.7, 0.012, 1.4, mix(tn.floor, tn.doorCol, 0.3));
    } else {                                                                                  // led: black glass with two lines of light
      for (let u = 0; u < LEN; u += LAMP / 2) R(u, -W, 0.02, 2 * W, "#050818"); for (const x of [-0.95, 0.89]) { R(0, x - 0.03, LEN, 0.12, mix(tn.floor, tn.decoA, 0.35)); R(0, x, LEN, 0.06, tn.decoA); }
      for (let u = 0; u < LEN; u += LAMP / 2) for (let j = 0; j < 6; j++) { R(u + j * 0.045, -0.30 + j * 0.05, 0.10, 0.05, mix(tn.floor, tn.decoA, 0.6)); R(u + j * 0.045, 0.25 - j * 0.05, 0.10, 0.05, mix(tn.floor, tn.decoA, 0.6)); }   // arrows to the court
    }
    return c;
  }
  function ceilOf(tn, deco) {
    const c = canvas(LEN * PPM, 2 * W * PPM), g = c.getContext("2d", { willReadFrequently: true }), mid = c.height / 2, R = (u, x, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(u * PPM), Math.round(mid + x * PPM), Math.round(w * PPM), Math.max(1, Math.round(h * PPM))); };
    const base = deco === "frames" ? mix(tn.ceil, tn.wallDark, 0.25) : mix(tn.ceil, "#000000", 0.45); R(0, -W, LEN, 2 * W, base);
    for (let u = 0; u < LEN; u += LAMP / 2) R(u, -W, 0.05, 2 * W, mix(base, "#000000", 0.35)); for (const x of [-1.05, 1.0]) R(0, x, LEN, 0.05, mix(base, "#000000", 0.25));
    return c;
  }
  /* the lamps themselves, on top of the light (they are never dark) */
  function lamps(c, tn, deco) {
    const g = c.getContext("2d"), mid = c.height / 2, w = deco === "led" ? 0.12 : deco === "frames" ? 0.44 : 0.3, long = deco === "frames" ? 0.44 : deco === "led" ? 2.2 : 1.3;
    const bars = deco === "led" ? [-0.95, 0.95] : deco === "photos" ? [0] : deco === "streaks" ? [-0.55, 0.55] : [0];
    for (let k = 0; k < 4; k++) for (const x of bars) { const u = (k + 0.5) * LAMP - long / 2, r = (e, col) => { g.fillStyle = col; g.fillRect(Math.round((u - e) * PPM), Math.round(mid + (x - w / 2 - e) * PPM), Math.round((long + 2 * e) * PPM), Math.round((w + 2 * e) * PPM)); };
      g.globalAlpha = 0.3; r(0.14, tn.light); g.globalAlpha = 1; r(0.03, mix(tn.light, "#000000", 0.45)); r(0, mix(tn.light, "#ffffff", 0.6)); }
  }
  /* the arena seen through the way out, ARENA metres wide and high at 10 pixels a metre: stands full of people (two pictures: arms up, arms down), the wall, all a little burnt out */
  const ARENA = { w: 26, h: 13, ppm: 10 };
  function arenaOf(v, night, beat) {
    const w = ARENA.w * 10, h = ARENA.h * 10, c = canvas(w, h), g = c.getContext("2d"), bw = v.bowl, R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }; let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647, up = night ? 0.16 : 0.10;
    R(0, 0, w, h, night ? mix(bw.roof, "#ffffff", 0.06) : bw.sky);
    for (let y = 12, k = 0; y < h - 13; y += 8, k++) { R(0, y, w, 8, mix(bw.roof, "#14141c", 0.6)); for (let x = -3 + (k % 2) * 3; x < w; x += 6) { const p = bw.crowd[r() * bw.crowd.length | 0], sk = mix(["#e1b48b", "#c99a72", "#8a5a3c", "#f0c9a2"][r() * 4 | 0], "#ffffff", up), m = r(); if (r() < 0.05) continue;
      R(x, y + 2, 5, 6, mix(p, "#ffffff", up)); R(x + 1, y - 1, 3, 3, sk); if (m < 0.2) { const a = (m < 0.1) === !!beat ? 4 : 2; R(x - 1, y - a + 1, 1, a + 2, sk); R(x + 5, y - a + 1, 1, a + 2, sk); } } }
    R(0, h - 13, w, 13, mix(bw.wall, "#ffffff", 0.1)); R(0, h - 13, w, 2, mix(bw.wall, "#ffffff", 0.5)); return c;
  }
  /* soft round light, for halos and glare; cheap to add over a picture */
  function halo(col, n = 64) { const c = canvas(n, n), g = c.getContext("2d"), f = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), [r, q, u] = rgb(col); for (const [k, a] of [[0, 1], [0.18, 0.72], [0.4, 0.34], [0.7, 0.09], [1, 0]]) f.addColorStop(k, `rgba(${r},${q},${u},${a})`); g.fillStyle = f; g.fillRect(0, 0, n, n); return c; }

  const turned = c => { const o = canvas(c.height, c.width), g = o.getContext("2d"); g.setTransform(0, 1, 1, 0, 0, 0); g.drawImage(c, 0, 0); return o; };   // along the corridor = down the picture, so one row of the screen is one row of it
  let made = null;                                                                            // the last venue's paper is kept: a second walk-in there paints nothing
  function of(key, v, night) {
    if (made && made.key === key) return made;
    const tn = v.tunnel, deco = tn.deco, G = GLOW[deco], fan = (u, z) => { const d = mod(u, LAMP) - LAMP / 2, w = 0.34 + 0.34 * (HC - z); return Math.exp(-((d / w) ** 2)) * (1.12 - 0.26 * (HC - z)); };
    const side = s => { const c = wall(tn, deco, s); lit(c, (u, y) => Math.min(1.35, G.amb * (s > 0 ? 0.9 : 1) + G.lamp * fan(u, HC - y)), tn.light, 12); return mips(withMirror(c, SHINE[deco])); };
    const fl = floorOf(tn, deco), ce = ceilOf(tn, deco);
    lit(fl, (u, y) => G.amb * 0.8 + (G.lamp + 0.25) * lampAt(u) * Math.exp(-(((y - W) / 1.15) ** 2)), tn.light, 12); lit(ce, u => 0.5 + 0.35 * lampAt(u), tn.light, 8); lamps(ce, tn, deco);
    return made = { key, W, HC, MIRROR, PPM, LEN, LAMP, amb: G.amb, lamp: G.lamp, deco, left: side(-1), right: side(1), floor: mips(turned(fl)), ceil: mips(turned(ce)), arena: [arenaOf(v, night, 0), arenaOf(v, night, 1)], halo: halo(tn.light) };
  }
  root.TunnelArt = { of, ARENA, lampAt, figure, FIGS, halo, mix, canvas, mod, clamp01 };
})(typeof window !== "undefined" ? window : globalThis);

/* REAL SKIN, SWEAT AND WET SHIRTS (Ryan, Dec 26: "real human skin texture", "players get sweaty quickly", "simulate that, and also the wet status
   of the clothes"). Looks only: nothing here changes speed, reach, stamina or the ball. Three parts:
     GLSL     what body3d.js puts into its shader. Skin: blotches a few cm wide, a grain that is always about as fine as the picture can show
              (so it never swims or flickers), redder elbows, knees and knuckles, veins on the forearms, warm shadows. Sweat: a wet shine, and beads
              that slowly run down. Cloth: it gets wet from the collar, the chest, the spine and the armpits outward, the way a shirt does, darker
              (a white one lets the skin through), with an uneven edge.
     mask     where a pro's pictures show skin, shirt and shorts, worked out once per body from his own colours.
     Sweat    how wet he is: { sweat, wet } on the player, 0 to 1. Effort, heat and body weight make sweat, sweat soaks the shirt, a towel dries
              the skin (never the shirt), and at the end of a set he puts on a dry one, as the pros do.
   The order in which a shirt gets wet and what a towel can do are ordinary observation; every number is GAME-DESIGN. Test: jsc tests/sweat.jsc.js */
(function (root) {
  "use strict";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- the shader's part ---------- */
  const VERT_OUT = "out vec3 vp; out vec3 vb;";
  const VERT = `vp = p; { float a = (w.x == 4.0 || w.x == 5.0 || w.x == 7.0 || w.x == 8.0 || w.x > 16.5) ? 1.0 : 0.0, c = (w.y == 4.0 || w.y == 5.0 || w.y == 7.0 || w.y == 8.0 || w.y > 16.5) ? 1.0 : 0.0,
      h = (w.x == 5.0 || w.x == 8.0) ? 1.0 : 0.0, g = (w.y == 5.0 || w.y == 8.0) ? 1.0 : 0.0; vb = vec3(mix(a, c, w.z), (w.x > 2.5 && w.x < 14.5) ? 4.0 * w.z * (1.0 - w.z) : 0.0, mix(h, g, w.z)); }`;      // vb = forearm or hand, a joint, hand
  /* T = how sweaty, how wet the shirt, 1 = a pro (0 = an official, a bag: untouched), seconds. SK = his skin colour. NT = a small block of random numbers:
     one look-up instead of sums over eight corners, four times cheaper on a phone. */
  const FRAG_IN = `in vec3 vp; in vec3 vb; uniform sampler2D K; uniform mediump sampler3D NT; uniform vec4 T; uniform vec3 SK;
  vec4 n3(vec3 x){ vec3 i = floor(x), f = x - i; return texture(NT, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 32.0); }
  float grain(vec3 q, float foot){ float l = log2(foot * 1.15), b = floor(l), c = exp2(-b); return mix(n3(q * c).r, n3(q * c * 0.5).g, l - b) - 0.5; }`;
  /* k = colour before light, d = light 0..1, n = normal, v = to the eye, l = to the light, own = vertex colour's alpha. Returns the lit colour. */
  const FRAG = `
  vec3 dress(vec3 k, float d, vec3 n, vec3 v, vec3 l, float own, vec2 G2){
    float foot = max(length(dFdx(vp)), length(dFdy(vp))) + 1e-5, nh = max(dot(n, normalize(l + v)), 0.0), steps = 5.0;
    vec3 m = own > 0.9 ? vec3(vb.z, 0.0, 0.0) : own > 0.7 ? vec3(0.0) : texture(K, vt).rgb, tint = vec3(1.0), add = vec3(0.0), top = vec3(9.0);
    float sk = smoothstep(0.35, 0.65, m.r), cl = max(m.g, m.b) * (1.0 - sk), fine = 1.0 - smoothstep(0.0042, 0.0085, foot);         // fine: marks smaller than a pixel are left out
    if (sk > 0.0) {
      float g = grain(vp + 3.1, foot); vec4 A = n3(vp * 34.0) - 0.5, B = n3(vp * 11.0 + 7.0) - 0.5; float joint = vb.y * (0.6 + 0.4 * vb.x), face = smoothstep(0.850, 0.872, vp.z);
      float ve = 1.0 - abs(n3(vec3(vp.xy * 42.0, vp.z * 11.0) + 5.0).r * 2.0 - 1.0), vein = smoothstep(0.90, 0.985, ve) * vb.x * (1.0 - 0.5 * vb.z) * fine;
      float red = 0.060 * A.r + 0.050 * B.r + 0.05 * joint + (0.03 + 0.03 * face * (0.5 + B.g)) * T.x;                                // blood under the skin; a hot player goes a little redder, his face most
      vec3 c = k * vec3(1.0 + red, 1.0 - red * 0.75, 1.0 - red * 0.9) * (1.0 + 0.15 * g + 0.05 * B.r); c = mix(c, c * vec3(0.84, 0.93, 1.0), 0.55 * vein);
      c = mix(c, dot(c, vec3(0.36, 0.44, 0.20)) * vec3(1.16, 0.95, 0.82), 0.16); c *= 1.0 - 0.07 * T.x;                                 // the drawings are a little orange: skin is less even and less loud. Wet skin is a touch deeper
      d += (0.10 * g + 0.05 * A.r) * sk; steps = 7.0; tint = mix(tint, mix(vec3(1.05, 0.955, 0.92), vec3(1.0), smoothstep(0.25, 0.7, d)), sk);
      float film = clamp(0.8 + 1.3 * g + 0.7 * A.g + 0.6 * B.b, 0.0, 1.6), wetness = T.x * mix(0.62, 1.0, face), lit = smoothstep(0.30, 0.80, d);      // the film of sweat is uneven; it shines on the forehead, the nose and the cheekbones first
      float sheen = pow(nh, 9.0) * (0.045 + 0.30 * wetness * film) + pow(nh, 36.0) * 0.30 * wetness * film, on = smoothstep(0.35, 0.75, T.x) * fine;
      float q = n3(vec3(vp.xy * 220.0, vp.z * 104.0 + T.w * 0.10)).r, bead = smoothstep(0.79, 0.86, q) * on * lit; c *= 1.0 - 0.13 * on * smoothstep(0.68, 0.76, q) * (1.0 - smoothstep(0.79, 0.84, q));      // beads run down, each with its dark edge
      add = sk * (floor(sheen * 16.0 + 0.5) / 16.0 + 0.26 * bead) * mix(SK * 1.2, vec3(1.0, 0.97, 0.93), 0.5); k = mix(k, c, sk); top = mix(top, max(vec3(0.95, 0.83, 0.72), SK), sk);      // never white paint
    }
    if (cl > 0.3 && T.y > 0.0) {
      float x = abs(vp.x), z = vp.z, up = smoothstep(0.52, 0.80, z), side = smoothstep(-0.012, 0.012, vp.y), f = 0.12 + 0.32 * up, dz = z - 0.70;
      f = max(f, side * exp(-pow(x / (0.030 + 0.075 * up), 2.0)) * (0.34 + 0.62 * up));                                            // front: the collar and a V down the chest
      f = max(f, (1.0 - side) * exp(-pow(x / (0.040 + 0.045 * up), 2.0)) * (0.62 + 0.36 * up));                                    // back: the spine and between the shoulder blades
      f = max(f, exp(-pow((x - 0.118) / 0.045, 2.0) - pow(dz / (dz > 0.0 ? 0.060 : 0.100), 2.0)) * 0.95);                          // the armpits, down the ribs and into the sleeves
      f = max(f, smoothstep(0.78, 0.84, z) * 0.86);                                                                                // over the shoulders
      if (m.b > m.g) f = 0.42 * smoothstep(0.475, 0.535, z) + 0.05;                                                                // the shorts: from the waistband down, late
      vec4 A = n3(vec3(vp.xy * 40.0, z * 26.0)); f += (A.r - 0.5) * 0.22 + (n3(vp * 95.0).r - 0.5) * 0.09 - (1.02 - T.y * 1.08);
      float w = (0.45 * smoothstep(0.0, 0.03, f) + 0.55 * smoothstep(0.07, 0.10, f)) * cl, lum = clamp(dot(k, vec3(0.34)), 0.0, 1.0);        // damp round the edge, then wet: two flat steps, like the light
      vec3 wetc = mix(vec3(lum), k, 1.0 + 0.15 * (1.0 - lum)) * mix(0.50, 0.79, smoothstep(0.04, 0.80, lum)) * mix(vec3(1.0), vec3(0.965, 0.985, 1.0), lum);      // dark when wet, and never brown
      wetc = mix(wetc, wetc * SK / max(dot(SK, vec3(0.34)), 0.1), 0.16 * smoothstep(0.60, 0.95, lum) * up);                        // thin white cloth lets a little skin through where it clings
      k = mix(k, max(wetc, 0.0), w); float dark = 1.0 - smoothstep(0.10, 0.34, lum);
      add += w * dark * floor(pow(nh, 10.0) * smoothstep(0.42, 0.72, A.g + 0.5 * (A.b - 0.5)) * 3.0 + 0.5) * 0.042 * vec3(0.86, 0.94, 1.0);       // black and navy can't get much darker: wet folds catch the light
    }
    if (own > 0.7 && own < 0.9) { k *= 1.0 - 0.24 * T.x; add += pow(nh, 20.0) * 0.16 * T.x; }                                      // wet hair is darker and shines
    d = floor(d * steps + 0.5) / steps; return min(k * tint * mix(G2.x, G2.y, d) + add * mix(0.55, 1.0, d), top);
  }`;
  /* the block of random numbers (32 x 32 x 32, always the same ones), on the texture unit that is active */
  function noise(gl) {
    const N = 32, a = new Uint8Array(N * N * N * 4); let s = 20261226; for (let i = 0; i < a.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; a[i] = (s >>> 13) & 255; }
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, a);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
  }

  /* ---------- where the pictures show skin, shirt and shorts ---------- */
  /* a, aa: the finished pictures (body and head; the arms' copy). Returns { data, w, h }: half size, red = skin, green = shirt, blue = shorts. */
  function mask(o) {
    const { a, aa, W, ax, pw, hem, hx, headW, lab, skin, face, shirt, shorts } = o, H = 800, w = W >> 1, h = H >> 1, data = new Uint8Array(w * h * 4);
    const ch = c => { const s = c[0] + c[1] + c[2] + 24; return [c[0] / s, c[1] / s, c[2] / s, s]; }, S = ch(skin), F = ch(face), C1 = ch(shirt), C2 = ch(shorts);
    const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) + Math.abs(Math.log(p[3] / q[3])) * 0.055;
    const kind = (px, y, arm) => {                                                                  // 1 skin, 2 shirt, 3 shorts, 0 anything else
      const p = ch(px), dS = Math.min(far(p, S), far(p, F));
      const plainC = Math.hypot(p[0] - 1 / 3, p[1] - 1 / 3, p[2] - 1 / 3) + 0.006;                    // how far from grey or white: an arm sleeve or a wristband is not skin
      if (arm) return dS < far(p, C1) && dS < 2 * plainC ? 1 : y < 300 ? 2 : 0;
      if (y < 118) return 0;
      if (y < hem - 6) return dS < 0.055 && dS < far(p, C1) * 0.8 && y < 190 ? 1 : 2;               // a collar shows the neck, nothing else shows skin
      if (y < 470) return y < hem + 6 && far(p, C1) < far(p, C2) + 0.02 ? 2 : 3;
      if (y < 600) return dS < far(p, C2) ? 1 : 3;
      return y < 704 && dS < 0.14 ? 1 : 0; };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const y = j * 2, x = i * 2; let r = 0, g = 0, b = 0;
      for (let q = 0; q < 4; q++) { const X = x + (q & 1), Y = y + (q >> 1); let k = 0;
        if (X >= ax && X < ax + pw) { const n = 4 * (Y * W + X - ax); if (Y > 140 && Y < 480 && aa[n + 3] > 100) k = kind([aa[n], aa[n + 1], aa[n + 2]], Y, true); }
        else { const n = 4 * (Y * W + X); if (X >= hx && X < hx + headW) { if (Y < 152 && !(lab && lab[Y * headW + X - hx])) { const p = ch([a[n], a[n + 1], a[n + 2]]), d = Math.min(far(p, S), far(p, F)); k = d < 0.10 && p[3] > 0.42 * F[3] ? 1 : Y > 128 && far(p, C1) < d ? 2 : 0; } }
          else if (X < pw && a[n + 3] > 100) k = kind([a[n], a[n + 1], a[n + 2]], Y, false); }
        if (k === 1) r++; else if (k === 2) g++; else if (k === 3) b++; }
      const n = 4 * (j * w + i); data[n] = r * 63.75; data[n + 1] = g * 63.75; data[n + 2] = b * 63.75; data[n + 3] = 255; }
    return { data, w, h };
  }

  /* ---------- how wet he is ---------- */
  const R = { rate: 0.0200, rest: 0.0008, dry: 0.0030, soak: 0.0040, air: 0.0003, late: 0.12, towel: 0.72, shirt: 0.06, warm: 0.10, heat: { hard: 0.9, clay: 1.05, grass: 1 } };
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  /* effort 0..1 = how fast he runs against his best speed (a hit, a serve or a jump counts as 1 for a moment). A heavy or tired body sweats more.
     Pace (measured in tests/sweat.jsc.js: 10 s of play and 5 s between points, 6 points a game): beads show after 3 or 4 games, the shirt is clearly
     wet by the end of the first set. In the robot's long rallies (19 s) both come about twice as early. */
  function step(p, o) {
    const dt = num(o.dt, 0), e = clamp(num(o.effort, 0), 0, 1), k = (R.heat[o.surface] || 1) * Math.pow(Math.max(40, num(o.kg, 78)) / 78, 0.8) * (1.25 - 0.25 * clamp(num(o.stam, 100) / 100, 0, 1));
    const s = clamp(num(p.sweat, R.warm), 0, 1), w = clamp(num(p.wet, 0), 0, 1);
    p.sweat = clamp(s + dt * ((R.rate * Math.pow(e, 1.4) + R.rest) * k * (1 - s) - R.dry * s * (1 - e)), 0, 1);
    p.wet = clamp(w + dt * (R.soak * k * Math.max(0, p.sweat - R.late) * (1 - w) - R.air * w), 0, 1);      // the shirt only soaks up what the skin gives off
  }
  const towel = (p, part = 1) => { p.sweat = num(p.sweat, 0) * Math.pow(1 - R.towel, clamp(num(part, 1), 0, 1)); };      // face, neck and arms; the shirt stays wet. Wiping in small parts adds up to the same
  const shirt = p => { p.wet = R.shirt; };                                                        // a dry one, after a set
  const fresh = p => { p.sweat = R.warm; p.wet = 0; };                                            // warmed up, dry shirt
  root.SkinFX = { VERT_OUT, VERT, FRAG_IN, FRAG, noise, mask, R };
  root.Sweat = { step, towel, shirt, fresh, R };
  if (typeof module === "object" && module.exports) module.exports = { SkinFX: root.SkinFX, Sweat: root.Sweat };
})(typeof window !== "undefined" ? window : globalThis);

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
  float grain(vec3 q, float foot){ float l = log2(foot * 1.15), b = floor(l), c = exp2(-b); return mix(n3(q * c).r, n3(q * c * 0.5).r, l - b) - 0.5; }`;
  /* k = colour before light, d = light 0..1, n = normal, v = to the eye, l = to the light, own = vertex colour's alpha. Returns the lit colour. */
  const FRAG = `
  vec3 dress(vec3 k, float d, vec3 n, vec3 v, vec3 l, float own, vec2 G2){
    float foot = max(length(dFdx(vp)), length(dFdy(vp))) + 1e-5, nh = max(dot(n, normalize(l + v)), 0.0), steps = 5.0;
    vec3 m = own > 0.9 ? vec3(vb.z, 0.0, 0.0) : own > 0.7 ? vec3(0.0) : texture(K, vt).rgb, tint = vec3(1.0), add = vec3(0.0), top = vec3(9.0);
    float sk = smoothstep(0.35, 0.65, m.r), cl = max(m.g, m.b) * (1.0 - sk), fine = 1.0 - smoothstep(0.0042, 0.0085, foot);         // fine: marks smaller than a pixel are left out
    if (sk > 0.0) {
      float g = grain(vp + 3.1, foot); vec4 A = n3(vp * 34.0) - 0.5, B = n3(vp * 11.0 + 7.0) - 0.5; float joint = vb.y * (0.6 + 0.4 * vb.x), face = smoothstep(0.850, 0.872, vp.z), brow = smoothstep(0.882, 0.912, vp.z);
      float ve = 1.0 - abs(n3(vec3(vp.xy * 42.0, vp.z * 11.0) + 5.0).r * 2.0 - 1.0), vein = smoothstep(0.90, 0.985, ve) * vb.x * (1.0 - 0.5 * vb.z) * fine;
      float red = 0.060 * A.r + 0.050 * B.r + 0.05 * joint + (0.03 + 0.03 * face * (0.5 + B.g)) * T.x;                                // blood under the skin; a hot player goes a little redder, his face most
      vec3 c = k * vec3(1.0 + red, 1.0 - red * 0.75, 1.0 - red * 0.9) * (1.0 + 0.15 * g + 0.05 * B.r); c = mix(c, c * vec3(0.84, 0.93, 1.0), 0.55 * vein);
      c = mix(c, dot(c, vec3(0.36, 0.44, 0.20)) * vec3(1.16, 0.95, 0.82), 0.24 + clamp((k.r - k.b) / max(k.r, 0.05) - 0.62, 0.0, 0.2)); c *= 1.0 - 0.07 * T.x;                                 // the drawings are a little orange: skin is less even and less loud. Wet skin is a touch deeper
      d += (0.10 * g + 0.05 * A.r) * sk; steps = 7.0; tint = mix(tint, mix(vec3(1.05, 0.955, 0.92), vec3(1.0), smoothstep(0.25, 0.7, d)), sk);
      float film = clamp(0.8 + 1.3 * g + 0.7 * A.g + 0.6 * B.b, 0.0, 1.6), wetness = T.x * mix(0.62 - 0.17 * face, 1.35, brow), lit = smoothstep(0.30, 0.80, d);      // the film of sweat is uneven; it shines on the forehead, the nose and the cheekbones first
      float sheen = pow(nh, 9.0) * (0.045 + 0.38 * wetness * film) + pow(nh, 36.0) * 0.30 * wetness * film, on = smoothstep(0.26, 0.60, T.x) * fine;
      float q = n3(vec3(vp.xy * 220.0, vp.z * 104.0 + T.w * 0.30)).r, bead = smoothstep(0.79, 0.86, q) * on * lit; c *= 1.0 - 0.13 * on * smoothstep(0.68, 0.76, q) * (1.0 - smoothstep(0.79, 0.84, q));      // beads run down, each with its dark edge
      add = sk * (floor(sheen * 16.0 + 0.5) / 16.0 + 0.36 * bead) * mix(SK * 1.2, vec3(1.0, 0.97, 0.93), 0.5); k = mix(k, c, sk); top = mix(top, max(vec3(0.90, 0.77, 0.65), SK), sk);      // never white paint, and never brighter than the ball
    }
    if (cl > 0.3 && T.y > 0.0) {
      float x = abs(vp.x), z = vp.z, up = smoothstep(0.52, 0.80, z), side = smoothstep(-0.012, 0.012, vp.y), f = 0.12 + 0.32 * up, dz = z - 0.70;
      f = max(f, side * exp(-pow(x / (0.030 + 0.075 * up), 2.0)) * (0.34 + 0.62 * up));                                            // front: the collar and a V down the chest
      f = max(f, (1.0 - side) * exp(-pow(x / (0.040 + 0.045 * up), 2.0)) * (0.62 + 0.36 * up));                                    // back: the spine and between the shoulder blades
      f = max(f, exp(-pow((x - 0.118) / 0.045, 2.0) - pow(dz / (dz > 0.0 ? 0.060 : 0.100), 2.0)) * 0.95);                          // the armpits, down the ribs and into the sleeves
      f = max(f, smoothstep(0.78, 0.84, z) * 0.86);                                                                                // over the shoulders
      if (m.b > m.g) f = 0.42 * smoothstep(0.475, 0.535, z) + 0.05;                                                                // the shorts: from the waistband down, late
      vec4 A = n3(vec3(vp.xy * 40.0, z * 26.0) + SK * 57.0); f += (A.r - 0.5) * 0.24 + (n3(vp * 95.0).r - 0.5) * 0.09 - (1.02 - T.y * 1.08);
      float lum = clamp(dot(k, vec3(0.34)), 0.0, 1.0), pale = smoothstep(0.60, 0.92, lum), w = mix(0.45 * smoothstep(0.0, 0.03, f) + 0.55 * smoothstep(0.07, 0.10, f), smoothstep(-0.03, 0.26, f), pale) * cl;        // damp round the edge, then wet: two flat steps, like the light. Every pro's edge runs his own way (SK)
      vec3 wetc = mix(vec3(lum), k, 1.0 + 0.15 * (1.0 - lum)) * mix(0.50, 0.73 + 0.10 * pale, smoothstep(0.04, 0.80, lum)) * mix(vec3(1.0), vec3(0.945, 0.980, 1.0), lum);      // dark when wet, and never brown
      wetc = mix(wetc, wetc * SK / max(dot(SK, vec3(0.34)), 0.1), 0.11 * pale * up);                        // thin white cloth lets a little skin through where it clings
      k = mix(k, max(wetc, 0.0), w); float dark = w * (1.0 - smoothstep(0.10, 0.34, lum));
      if (dark > 0.0) { float fold = 1.0 - abs(n3(vec3(vp.xy * 46.0, z * 13.0) + SK * 31.0).b * 2.0 - 1.0); add += dark * floor(pow(nh, 7.0) * smoothstep(0.72, 0.94, fold) * 2.0 + 0.5) * 0.045 * vec3(0.86, 0.94, 1.0); }      // black and navy can't get much darker: the wet folds catch the light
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
  /* a, aa: the finished pictures (body and head; the arms' copy); arms(y) = his four drawn arms in a row, [x0, x1] each. Returns { data, w, h }: half size (one pixel of four: the chip blends between them),
     red = skin, green = shirt, blue = shorts. */
  function mask(o) {
    const { a, aa, W, ax, pw, hem, hx, headW, lab, skin, face, shirt, shorts, arms } = o, w = W >> 1, h = 400, data = new Uint8Array(w * h * 4), LN = Float32Array.from({ length: 800 }, (_, i) => Math.log(i + 24) * 0.055);
    const ref = c => { const s = c[0] + c[1] + c[2] + 24; return [c[0] / s, c[1] / s, c[2] / s, Math.log(s) * 0.055, s]; }, S = ref(skin), F = ref(face), C1 = ref(shirt), C2 = ref(shorts);
    let r = 0, g = 0, b = 0, ln = 0, sum = 0; const see = (A, n) => { sum = A[n] + A[n + 1] + A[n + 2] + 24; r = A[n] / sum; g = A[n + 1] / sum; b = A[n + 2] / sum; ln = LN[sum - 24]; };      // one pixel as shares of red, green and blue, and how light
    const far = q => Math.sqrt((r - q[0]) * (r - q[0]) + (g - q[1]) * (g - q[1]) + (b - q[2]) * (b - q[2])) + Math.abs(ln - q[3]), bare = () => Math.min(far(S), far(F));
    /* 1 skin, 2 shirt, 3 shorts, 0 anything else. end = where his shirt's sleeve ends. Grey or white on an arm is a sleeve or a wristband, not skin */
    const onArm = (y, end) => { const d = bare(); return d < far(C1) && d < 2 * Math.hypot(r - 1 / 3, g - 1 / 3, b - 1 / 3) + 0.012 ? 1 : y < end ? 2 : 0; };
    const onBody = y => { const d = bare();
      if (y < hem - 6) return d < 0.055 && d < far(C1) * 0.8 && y < 190 ? 1 : 2;                      // a collar shows the neck, nothing else shows skin
      if (y < 470) return y < hem + 6 && far(C1) < far(C2) + 0.02 ? 2 : 3;
      if (y < 600) return d < far(C2) ? 1 : 3;
      return d < 0.14 ? 1 : 0; };
    /* cloth further down an arm than his own skin is an arm sleeve or a wristband, never the shirt */
    const ends = [0, 1, 2, 3].map(q => { if (!arms) return 300; let run = 0; for (let y = 152; y < 300; y++) { const [x0, x1] = arms(y)[q]; let s = 0, t = 0; for (let x = x0 + 3; x < x1 - 3; x += 2) { const n = 4 * (y * W + x); if (aa[n + 3] > 100) { t++; see(aa, n); if (onArm(y, 300) === 1) s++; } } run = t && s > t * 0.7 ? run + 1 : 0; if (run > 3) return y - 3; } return 300; });
    const put = (x, y, k) => { if (k) data[4 * ((y >> 1) * w + (x >> 1)) + k - 1] = 255; };
    for (let n = 3; n < data.length; n += 4) data[n] = 255;
    for (let y = 118; y < 704; y += 2) for (let x = 0; x < pw; x += 2) { const n = 4 * (y * W + x); if (a[n + 3] <= 100) continue; if (y >= 190 && y < hem - 6) data[4 * ((y >> 1) * w + (x >> 1)) + 1] = 255; else { see(a, n); put(x, y, onBody(y)); } }
    for (let y = 0; y < 152; y += 2) for (let x = hx + (hx & 1); x < hx + headW; x += 2) { if (lab && lab[y * headW + x - hx]) continue; see(a, 4 * (y * W + x)); const d = bare(); put(x, y, d < 0.10 && sum > 0.42 * F[4] ? 1 : y > 128 && far(C1) < d ? 2 : 0); }
    for (let y = 142; y < 480; y += 2) { const row = arms ? arms(Math.max(152, y)) : null; for (let x = ax + (ax & 1); x < ax + pw; x += 2) { const X = x - ax, n = 4 * (y * W + X); if (aa[n + 3] <= 100) continue;
      let end = 300; if (row) { let d = 1e9; for (let q = 0; q < 4; q++) { const v = Math.max(row[q][0] - X, X - row[q][1], 0); if (v < d) { d = v; end = ends[q]; } } if (d > 8) continue; } see(aa, n); put(x, y, onArm(y, end)); } }      // only the arms themselves are used
    return { data, w, h };
  }

  /* ---------- how wet he is ---------- */
  const R = { rate: 0.0280, rest: 0.0008, dry: 0.0030, soak: 0.0057, air: 0.0003, late: 0.10, towel: 0.42, shirt: 0.06, warm: 0.10, heat: { hard: 0.9, clay: 1.05, grass: 1 } };
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  /* effort 0..1 = how fast he runs against his best speed (a hit, a serve or a jump counts as 1 for a moment). A heavy or tired body sweats more.
     Pace (tests/sweat.jsc.js: 10 s of play, 5 s between points, 6 points a game, with the real towel breaks): his skin shines from the first games, beads
     show clearly in the third or fourth, and the shirt is wet by the end of the first set. Without towels (online) both come about a third sooner.
     A towel takes only part of it: with a break at every change of ends more would keep him dry all match. */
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

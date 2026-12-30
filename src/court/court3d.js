/* COURT 3D (Ryan, Dec 26: "a procedural geometry where you build the actual courts. And then have the PBR textures").
   The floor and the net as real geometry in court metres, lit on the graphics chip (WebGL2). Nothing is downloaded: every shape and
   every texture is made by the code below.

     Court3D.on()               false without WebGL2 (or after the chip dropped it): index.html then draws the old flat court and net
     Court3D.floor(b, E)        the floor, kerb and net shadow, into the current 2D context at the size of the court's buffer
     Court3D.net(b, E)          posts, cable, mesh, tape and strap, at the actor layer's finer size
     Court3D.stamp(kind, o)     a mark the surface keeps: "ball" | "skid" | "foot"  (clay keeps most, a hard court almost nothing)
     Court3D.sweep(k)           the court is swept: k of every mark stays (0 = a new court)
     Court3D.ripple(x, z, a)    the ball hit the net at x, height z, with strength a (0..1)
     Court3D.version()          changes when a mark or a ripple needs a repaint: index.html keeps both pictures until then
   E = { BW, BH, AS, px (CSS px per buffer px), F, HZ, x, back, h, surface, su, sun: {x, y}, night, sky, now, stadium } (courtEnv in index.html)

   MATERIALS are physically based: base colour, normal, roughness and ambient occlusion per surface, made once as two 1024 px tiles of
   4 x 4 m, plus wear that knows where people run. Light: GGX specular, Schlick Fresnel, one sun (or one main floodlight bank: a player
   casts one shadow, Ryan). Everything is scaled so that flat ground has exactly the colour in SURFACES: the ball keeps its contrast.
   Looks only: z = 0 stays flat, so nothing here changes a bounce, a call or a step. Numbers are GAME-DESIGN unless a line says SOURCED. */
(function (root) {
  const TILE = 4, TEX = 1024, FINE = !(typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches), MARK_W = FINE ? 2048 : 1024, MARK_H = 2 * MARK_W, MX = 8.5, MY = 17;      // the marks picture covers +-8.5 x +-17 m (0.8 cm a pixel, 1.7 cm on a phone)
  const NET = { post: 6.4, hp: 1.07, hc: 0.914 };                                    // m: 0.914 m outside the doubles line, 1.07 m at the posts, 0.914 m at the strap (SOURCED: ITF Rules of Tennis, rule 1)
  const KIND = { hard: 0, clay: 1, grass: 2 };
  let cv = null, gl = null, dead = false, P = {}, tiles = {}, marks = null, floorVA = null, netVA = null, quadVA = null, W = 0, H = 0, ver = 0, rip = null;
  const listeners = [];

  const VIEW = `uniform vec4 C0, C1; vec4 view(vec3 p){ float d = p.y + C0.y;
    return vec4((p.x - C0.x) * C0.w * 2.0 / C1.x, d * (1.0 - 2.0 * C1.z / C1.y) - 2.0 * (C0.z - p.z) * C0.w / C1.y, 1.0067 * d - 0.602, d); }`;   // the same camera as proj()
  const NOISE = `
    float hs(ivec2 i, int s){ uvec2 q = uvec2(i + ivec2(s * 57 + 7, s * 131 + 3)) * uvec2(1597334673U, 3812015801U); uint n = (q.x ^ q.y) * 1597334673U; n ^= n >> 15; n *= 2654435769U; n ^= n >> 13; return float(n >> 8) / 16777216.0; }
    float vn(vec2 p, ivec2 per, int s){ ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); ivec2 a = i % per, c = (i + 1) % per;
      return mix(mix(hs(a, s), hs(ivec2(c.x, a.y), s), f.x), mix(hs(ivec2(a.x, c.y), s), hs(c, s), f.x), f.y); }
    float fbm(vec2 uv, int f, int oct, int s){ float v = 0.0, a = 0.5, w = 0.0; for (int k = 0; k < oct; k++) { v += a * vn(uv * float(f), ivec2(f), s + k); w += a; a *= 0.5; f *= 2; } return v / w; }`;
  const LIGHT = `
    uniform vec3 SUN; uniform vec4 LIT; uniform vec3 SKY, SUNC; uniform float NIGHT;      // LIT: sun share, ambient share, specular, sky reflection
    float ggx(vec3 n, vec3 v, vec3 l, float r){ vec3 h = normalize(v + l); float a = r * r, nh = max(dot(n, h), 0.0), nv = max(dot(n, v), 0.02), nl = max(dot(n, l), 0.0), a2 = a * a;
      float d = a2 / (3.1416 * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0)), k = (r + 1.0) * (r + 1.0) / 8.0; float g = (nv / (nv * (1.0 - k) + k)) * (nl / (nl * (1.0 - k) + k));
      float f = 0.04 + 0.96 * pow(1.0 - max(dot(h, v), 0.0), 5.0); return d * g * f / (4.0 * nv); }
    vec3 lit(vec3 alb, vec3 n, float r, float ao, float sh, vec3 p, vec3 eye){ vec3 v = normalize(eye - p);
      vec3 c = alb * (LIT.x * max(dot(n, SUN), 0.0) / SUN.z * sh + LIT.y * ao * (0.7 + 0.3 * n.z));
      c += SUNC * LIT.z * ggx(n, v, SUN, r) * sh;
      if (NIGHT > 0.5) for (int k = 0; k < 4; k++) { vec3 q = vec3(k % 2 == 0 ? -17.0 : 17.0, k < 2 ? 25.0 : -25.0, 21.0) - p; c += SUNC * LIT.z * 1.1 * ggx(n, v, normalize(q), r) * ao; }   // the four banks only add a sheen: one shadow each
      float f = pow(1.0 - max(dot(n, v), 0.0), 5.0); return c + SKY * f * (1.0 - r) * LIT.w * ao; }
    vec3 srgb(vec3 c){ return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }`;

  /* ---------- the tiles: one pass per surface, base colour + height and normal + roughness + occlusion ---------- */
  const QUAD = `#version 300 es
    layout(location=0) in vec2 a; out vec2 uv; void main(){ uv = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }`;
  const GEN = `#version 300 es
    precision highp float; precision highp int; in vec2 uv; layout(location=0) out vec4 A; layout(location=1) out vec4 N; uniform int K;
    ${NOISE}
    float cell(vec2 q, int n, int s){ vec2 p = q * float(n); ivec2 i = ivec2(floor(p)); vec2 f = fract(p); float d = 9.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec2 c = (i + ivec2(x, y) + n) % n; vec2 o = vec2(x, y) + vec2(hs(c, s), hs(c, s + 9)) - f; d = min(d, dot(o, o)); } return sqrt(d); }
    float blades(vec2 q){ float a = vn(vec2(q.x * 340.0, q.y * 85.0), ivec2(340, 85), 3), b = vn(vec2((q.x + q.y) * 300.0, q.y * 75.0), ivec2(300, 75), 5), c = vn(vec2((q.x - q.y + 1.0) * 320.0, q.y * 80.0), ivec2(320, 80), 8); return max(a, max(b, c)); }
    float ht(vec2 q){ q = fract(q);
      if (K == 0) return 0.6 * fbm(q, 90, 3, 1) + 0.4 * (1.0 - min(1.0, cell(q, 230, 4)));                                              // acrylic paint with sand in it
      if (K == 1) return 0.40 * fbm(q, 24, 6, 2) + 0.18 * (1.0 - smoothstep(0.0, 0.7, cell(q, 97, 6))) + 0.22 * (1.0 - smoothstep(0.0, 0.6, cell(q, 211, 16))) + 0.2 * fbm(q, 256, 2, 7);        // crushed brick
      return 0.75 * blades(q) + 0.25 * fbm(q, 30, 3, 6); }                                                                                 // blades that lie over each other
    void main(){ float e = 1.0 / ${TEX}.0, h = ht(uv), s = K == 0 ? 1.1 : K == 1 ? 1.5 : 2.2;
      vec2 g = vec2(ht(uv + vec2(e, 0.0)) - ht(uv - vec2(e, 0.0)), ht(uv + vec2(0.0, e)) - ht(uv - vec2(0.0, e))) * s;
      float big = fbm(uv, 6, 4, 11) - 0.5, mid = fbm(uv, 40, 3, 13) - 0.5, d = h - 0.5; vec3 m;
      if (K == 0) m = vec3(1.0) + vec3(0.9, 1.0, 1.0) * (big * 0.10 + mid * 0.09 + d * 0.10);
      else if (K == 1) m = vec3(1.0) + vec3(1.0, 1.15, 1.2) * (big * 0.20 + mid * 0.22 + d * 0.34);
      else m = vec3(1.0) + vec3(1.25, 1.0, 0.9) * (big * 0.20 + mid * 0.16) + vec3(1.0) * (d - 0.18) * 0.55;
      A = vec4(m * 0.5, h); N = vec4(clamp(-g, -1.0, 1.0) * 0.5 + 0.5, K == 0 ? 0.50 + 0.22 * h : K == 1 ? 0.88 + 0.1 * h : 0.62 + 0.2 * h, mix(K == 0 ? 0.9 : 0.72, 1.0, smoothstep(0.15, 0.6, h))); }`;

  /* ---------- the floor ---------- */
  const FLOOR_V = `#version 300 es
    layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float m; out vec3 w; out vec3 vn0; out float mt; ${VIEW}
    void main(){ w = p; vn0 = n; mt = m; gl_Position = view(p); }`;
  const FLOOR_F = `#version 300 es
    precision highp float; precision highp int; in vec3 w; in vec3 vn0; in float mt; out vec4 o; uniform int K; uniform sampler2D TA, TN, TM; uniform vec3 RUN, CRT, STR, WRN, KERB, EYE; uniform vec2 SH, OV; uniform float FAR;
    ${NOISE} ${LIGHT}
    float big(vec2 q, float f, int s){ return vn((q + 64.0) * f, ivec2(8192), s); }
    float net(vec2 q, out float tape){ tape = 0.0; if (abs(SH.y) < 0.01) return 0.0; float z = q.y / SH.y; if (z < 0.0 || z > 1.3) return 0.0;      // the net's own shadow: follow the light back to the net
      float x = q.x - SH.x * z, ax = abs(x), top = ${NET.hp} - ${(NET.hp - NET.hc).toFixed(3)} * max(0.0, 1.0 - ax / ${NET.post}), s = fwidth(z) + 0.02 + 0.03 * z;
      float inX = 1.0 - smoothstep(${NET.post} - s, ${NET.post} + s, ax), under = 1.0 - smoothstep(top - s, top + s, z); tape = inX * under * smoothstep(top - 0.07 - s, top - 0.07 + s, z);
      return max(inX * under * 0.42, max(tape * 0.85, under * 0.9 * (1.0 - smoothstep(0.03, 0.05 + s, abs(ax - ${NET.post}))))); }
    void main(){ vec3 n; float r, ao, sh = 1.0; vec3 alb;
      if (mt > 0.5) { alb = KERB; n = normalize(vn0); r = 0.7; ao = 0.8; }
      else { vec2 q = w.xy, uv = q / ${TILE}.0; vec4 a = texture(TA, uv), b = texture(TN, uv); float dist = length(EYE - w);
        vec2 e = fwidth(q) * 0.6 + 0.004; float inC = (1.0 - smoothstep(5.485 - e.x, 5.485 + e.x, abs(q.x))) * (1.0 - smoothstep(11.885 - e.y, 11.885 + e.y, abs(q.y)));
        alb = mix(RUN, CRT, inC); vec3 mod_ = a.rgb * 2.0; n = vec3((b.xy * 2.0 - 1.0), 1.0); r = b.z; ao = b.w;
        float m1 = big(q, 0.35, 21) - 0.5, m2 = big(q, 1.3, 22) - 0.5, m3 = big(q, 5.0, 23) - 0.5;
        float base = exp(-pow((abs(q.y) - 12.35) / 0.95, 2.0)) * exp(-pow(q.x / 2.7, 2.0)), tee = 0.45 * exp(-pow((abs(q.y) - 6.6) / 1.1, 2.0)) * exp(-pow(q.x / 1.3, 2.0));   // where people stand and run
        float wear = clamp(base + tee, 0.0, 1.0); vec4 mk = abs(q.x) < ${MX} && abs(q.y) < ${MY}.0 ? texture(TM, vec2(q.x / ${2 * MX}.0 + 0.5, q.y / ${2 * MY}.0 + 0.5)) : vec4(0.0);
        if (K == 0) { mod_ *= 1.0 + m1 * 0.10 + m2 * 0.06 + m3 * 0.03; mod_ *= 1.0 + 0.10 * wear * (0.5 + m3 + m2); r = mix(r, 0.82, wear * 0.7); alb = mix(alb, alb * vec3(0.72, 0.74, 0.78), mk.r * 0.62); alb = mix(alb, vec3(0.5, 0.55, 0.6), mk.g * 0.05); }
        else if (K == 1) { float churn = wear * (0.55 + 0.9 * m3 + 0.5 * m2); mod_ *= 1.0 + m1 * 0.12 + m2 * 0.07; mod_ *= 1.0 - 0.13 * clamp(churn, 0.0, 1.0);
          vec2 t = vec2(1.0 / 1024.0, 1.0 / 2048.0), mu = vec2(q.x / ${2 * MX}.0 + 0.5, q.y / ${2 * MY}.0 + 0.5);
          vec2 E1 = texture(TM, mu + vec2(t.x, 0.0)).rg, W1 = texture(TM, mu - vec2(t.x, 0.0)).rg, N1 = texture(TM, mu + vec2(0.0, t.y)).rg, S1 = texture(TM, mu - vec2(0.0, t.y)).rg, G = vec2(1.0, -1.5);
          n.xy += vec2(dot(E1 - W1, G), dot(N1 - S1, G)) * 0.42;   // a slide pushes a groove (r) and piles clay up at its edges and its end (g)
          alb *= mix(vec3(1.0), vec3(0.62, 0.55, 0.52), mk.r * 0.95); alb = mix(alb, CRT * 1.55 + 0.05, mk.g * 0.38); n.xy *= 1.0 + 0.5 * wear; }
        else { float band = mod(floor((q.y + 19.5) / 1.5), 2.0), f0 = fract((q.y + 19.5) / 1.5), eb = fwidth(q.y) / 1.5 * 0.6 + 0.02; band = mix(band, 1.0 - band, 0.5 * (smoothstep(1.0 - eb, 1.0, f0) + 1.0 - smoothstep(0.0, eb, f0)));
          float mow = step(abs(q.x), 11.0) * step(abs(q.y), 19.5) * band; alb = mix(alb, STR, mow); n.y += mix(-0.10, 0.10, band);                                      // mown up, mown down: the blades lean
          float bare = smoothstep(0.42, 0.72, wear * (0.98 + 0.9 * m3 + 0.7 * m2) + (a.w - 0.5) * 0.35 + mk.r * 0.26); mod_ = mix(mod_ * (1.0 + m1 * 0.10 + m2 * 0.08), vec3(1.0) + (mod_ - 1.0) * 0.45, bare);
          alb = mix(alb, WRN, bare * 0.85); r = mix(r, 0.93, bare); alb *= mix(vec3(1.0), vec3(0.70, 0.74, 0.66), mk.r); alb = mix(alb, vec3(0.62), mk.g * 0.18); }
        float calm = clamp(1.0 - dist / 60.0, 0.35, 1.0); alb *= mix(vec3(1.0), mod_, calm); n.xy *= calm; n = normalize(n);
        float tape, d = net(q, tape); sh = 1.0 - d * 0.62;
        ao *= 1.0 - 0.34 * exp(-pow(length(vec2(abs(q.x) - ${NET.post}, q.y)) / 0.16, 2.0));                                                                                  // the posts stand on the ground
        ao *= mix(0.62, 1.0, smoothstep(1.0, 0.93, length(q / OV))); }                                                                                                       // darker under the wall
      o = vec4(srgb(lit(alb, n, r, ao, sh, w, EYE)), 1.0); }`;

  /* ---------- the marks: small stamps added into one picture of the court ---------- */
  const MARK_V = `#version 300 es
    layout(location=0) in vec2 a; uniform vec4 M, D; out vec2 q; out vec2 w; void main(){ q = a; vec2 d = D.xy, s = vec2(-d.y, d.x); w = M.xy + d * a.x * M.z + s * a.y * M.w; gl_Position = vec4(w / vec2(${MX}, ${MY}.0), 0.0, 1.0); }`;
  const MARK_F = `#version 300 es
    precision highp float; precision highp int; in vec2 q; in vec2 w; out vec4 o; uniform vec4 M, D; ${NOISE}
    void main(){ float g = vn((w + 64.0) * 34.0, ivec2(8192), 31), l; int k = int(D.w + 0.5); float al = dot(w + 64.0, D.xy);
      if (k == 0) { l = 1.0 - smoothstep(0.72, 1.0, length(q)); float rim = smoothstep(0.55, 0.8, length(q)) * l; o = vec4(l * (0.75 + 0.25 * g), rim * 0.8, 0.0, 1.0) * D.z; }                              // the ball's print, dust pushed to its edge
      else if (k == 1) { float c = q.y * abs(M.w) + 64.0, sd = q.y > 0.0 ? 3.0 : 7.0, ay = abs(q.y) + 0.20 * (vn(vec2(al * 5.0, sd), ivec2(8192), 36) - 0.35) + 0.10 * (g - 0.5); l = 1.0 - smoothstep(0.62, 0.90, ay);                         // ONE SHOE'S DRAG: a flat groove as wide as the shoe, combed by the sole, clay thrown up along both edges
        float st = vn(vec2(c * 95.0, al * 2.2), ivec2(8192), 33), fi = vn(vec2(c * 210.0, al * 7.0), ivec2(8192), 34), rim = exp(-pow((ay - 0.94) / 0.10, 2.0)) * smoothstep(0.35, 0.95, vn(vec2(al * 9.0, sd), ivec2(8192), 35) * 0.7 + g * 0.5) * (1.0 - smoothstep(0.94, 1.0, abs(q.y)));
        o = vec4(l * clamp(0.52 + 0.50 * st + 0.30 * (fi - 0.4), 0.0, 1.0), clamp(rim, 0.0, 1.0), 0.0, 1.0) * D.z; }
      else if (k == 2) { vec2 a = vec2((q.x - 0.40) / 0.58, (q.y + 0.10 * (q.x - 0.4)) / 0.98), b = vec2((q.x + 0.68) / 0.31, q.y / 0.74);     // A SHOE PRINT: the ball of the foot, the heel, a faint arch between them on the outside, and the zigzag of the sole
        float s = max(1.0 - smoothstep(0.80, 1.0, length(a)), 1.0 - smoothstep(0.76, 1.0, length(b))), arch = 0.45 * (1.0 - smoothstep(0.22, 0.42, abs(q.y - 0.30))) * (1.0 - smoothstep(0.45, 0.62, abs(q.x + 0.18)));
        l = max(s, arch); float zig = abs(fract(q.y * abs(M.w) / 0.026) - 0.5) * 0.016, tr = smoothstep(0.25, 0.6, abs(fract((q.x * M.z + zig) / 0.019) - 0.5) * 2.0);
        o = vec4(l * (0.45 + 0.40 * tr + 0.25 * g), (1.0 - l) * smoothstep(1.25, 0.95, length(a)) * 0.30 * g, 0.0, 1.0) * D.z; }
      else { float c = 0.35 - 0.75 * q.y * q.y; l = (1.0 - smoothstep(0.78, 1.0, abs(q.y))) * exp(-pow((q.x - c) / 0.26, 2.0)); o = vec4(0.0, clamp(l * (0.55 + 0.75 * g), 0.0, 1.0), 0.0, 1.0) * D.z; } }`;                                // THE PILE in front of the shoe where it stopped

  /* ---------- the net ---------- */
  const NET_V = `#version 300 es
    layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 u; out vec3 w; out vec3 vn0; out vec3 vu; uniform vec4 R; uniform float RT, LOW; ${VIEW}
    float wave(vec3 q){ float top = ${NET.hp}, dx = q.x - R.x, f = exp(-dx * dx / (0.5 + 2.2 * RT)) * sin(3.1416 * clamp(q.z / top, 0.0, 1.0) * 0.85 + 0.25); return R.w * f * exp(-3.4 * RT) * cos(15.0 * RT - abs(dx) * 3.2); }
    void main(){ vec3 q = p; vn0 = n; if (u.z > 0.5 && u.z < 1.5 && u.y < -0.5) q.z -= LOW;                      // far away the band is drawn a little deeper, so it still reads
      if (u.z < 2.5) { float e = 0.05, c = wave(p); q.y += c; if (u.z < 0.5) vn0 = normalize(vec3(-(wave(p + vec3(e, 0.0, 0.0)) - c) / e, n.y, -(wave(p + vec3(0.0, 0.0, e)) - c) / e)); }
      w = q; vu = u; gl_Position = view(q); }`;
  const NET_F = `#version 300 es
    precision highp float; precision highp int; in vec3 w; in vec3 vn0; in vec3 vu; out vec4 o; uniform vec3 EYE, POST; ${NOISE} ${LIGHT}
    float cord(float c, float f, float t){ f *= 1.4; float d = abs(fract(c) - 0.5), w = max(t, f); return mix(clamp((w * 0.5 + f * 0.5 - d) / max(f, 1e-4), 0.0, 1.0) * t / w, t, smoothstep(0.4, 0.75, f)); }
    float cords(vec2 c, vec2 f, float k){ c /= k; f /= k; return 1.0 - (1.0 - cord(c.x, f.x, 0.24)) * (1.0 - cord(c.y, f.y, 0.24)); }
    void main(){ vec3 n = normalize(vn0), v = normalize(EYE - w); if (dot(n, v) < 0.0) n = -n; vec3 alb; float a = 1.0, r = 0.6, ao = 1.0;
      if (vu.z < 0.5) { vec2 c = vu.xy / 0.0445, f = fwidth(c); a = mix(cords(c, f, 1.0), cords(c, f, 2.0), smoothstep(0.15, 0.2, max(f.x, f.y)));      // far away: every second cord, twice as wide, or the squares beat against the pixels
        a = max(a, 0.92 * (1.0 - smoothstep(0.015, 0.03, vu.y))); alb = vec3(0.012, 0.016, 0.022); r = 0.8; }     // 4.5 cm squares of black cord
      else if (vu.z < 1.5) { alb = vec3(0.86, 0.88, 0.90) * (0.94 + 0.06 * vn(vec2(vu.x * 60.0 + 900.0, vu.y * 200.0), ivec2(8192), 2)); ao = 1.0; alb *= 1.0 - 0.18 * smoothstep(0.8, 1.0, abs(vu.y)); n = normalize(n + vec3(0.0, 0.0, 2.2)); }                                              // the white band
      else if (vu.z < 2.5) { alb = vec3(0.84, 0.86, 0.88); n = normalize(n + vec3(0.0, 0.0, 1.6)); }
      else if (vu.z < 3.5) { alb = POST; r = 0.35; } else { alb = vec3(0.45, 0.47, 0.5); r = 0.3; }
      o = vec4(srgb(lit(alb, n, r, ao, 1.0, w, EYE)), 1.0) * a; }`;

  function program(vs, fs) {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  }
  function vao(data, sizes, index) {
    const v = gl.createVertexArray(), b = gl.createBuffer(), st = sizes.reduce((a, c) => a + c, 0); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    let o = 0; sizes.forEach((s, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, s, gl.FLOAT, false, st * 4, o * 4); o += s; });
    if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW); }
    gl.bindVertexArray(null); return { v, n: index ? index.length : data.length / st };
  }
  function texture(w, h, data = null, two = false) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, two ? gl.RG8 : gl.RGBA8, w, h, 0, two ? gl.RG : gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t;
  }

  /* ---------- geometry, in court metres ---------- */
  function buildFloor(S) {                                   // an oval floor to the foot of the back wall, and the kerb that runs round it
    const V = [], I = [], seg = 96, rings = [0, 0.25, 0.5, 0.75, 0.93, 1.004], a = S.a0, b = S.b0;
    rings.forEach((r, k) => { for (let j = 0; j < seg; j++) { const t = j / seg * Math.PI * 2; V.push(a * r * Math.cos(t), b * r * Math.sin(t), 0, 0, 0, 1, 0);
      if (k) { const p = (k - 1) * seg, q = k * seg, j1 = (j + 1) % seg; I.push(p + j, q + j, q + j1, p + j, q + j1, p + j1); } } });
    const at = V.length / 7, prof = [[0.21, 0, -1, 0], [0.21, 0.05, -1, 0], [0.21, 0.05, 0, 1], [0.05, 0.05, 0, 1]];                        // 16 cm wide, 5 cm high
    prof.forEach(([inset, z, out, up], k) => { for (let j = 0; j < seg; j++) { const t = j / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); V.push((a - inset) * c, (b - inset) * s, z, out * c, out * s, up, 1);
      if (k % 2) { const p = at + (k - 1) * seg, q = at + k * seg, j1 = (j + 1) % seg; I.push(p + j, q + j, q + j1, p + j, q + j1, p + j1); } } });
    return vao(V, [3, 3, 1], I);
  }
  const topAt = x => NET.hp - (NET.hp - NET.hc) * Math.max(0, 1 - Math.abs(x) / NET.post);
  function buildNet() {                                      // [x y z, normal, u v material]; 0 mesh, 1 band, 2 strap, 3 post, 4 steel
    const V = [], I = [], push = (...v) => { V.push(...v); return V.length / 9 - 1; }, face = (a, b, c, d) => I.push(a, b, c, a, c, d);
    const box = (x0, x1, y0, y1, z0, z1, m) => [[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
      [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]]].forEach(f => face(...[0, 1, 2, 3].map(k => push(...f[k], ...f[4], 0, 0, m))));
    for (const s of [-1, 1]) {                               // the posts: round, capped, on a plate, a winder on one of them
      const cx = s * (NET.post + 0.04), r = 0.042, h = NET.hp + 0.03, n = 14;
      for (let j = 0; j < n; j++) { const t0 = j / n * Math.PI * 2, t1 = (j + 1) / n * Math.PI * 2, q = (t, z) => push(cx + r * Math.cos(t), r * Math.sin(t), z, Math.cos(t), Math.sin(t), 0, 0, 0, 3);
        face(q(t0, 0), q(t1, 0), q(t1, h), q(t0, h)); const c = push(cx, 0, h + 0.015, 0, 0, 1, 0, 0, 3), a = push(cx + r * Math.cos(t0), r * Math.sin(t0), h, 0, 0, 1, 0, 0, 3), b = push(cx + r * Math.cos(t1), r * Math.sin(t1), h, 0, 0, 1, 0, 0, 3); I.push(c, a, b); }
      box(cx - 0.09, cx + 0.09, -0.09, 0.09, 0, 0.012, 4);
    }
    box(NET.post + 0.08, NET.post + 0.15, -0.045, 0.045, 0.72, 0.9, 4); box(NET.post + 0.15, NET.post + 0.17, -0.012, 0.012, 0.6, 0.82, 4);
    const N = 96, y = 0.013, band = 0.055;                   // the white band: 5 cm each side (SOURCED: 5 to 6.35 cm, ITF rule 1), over the cable
    for (const sd of [-1, 1]) for (let j = 0; j < N; j++) { const x0 = -NET.post + 2 * NET.post * j / N, x1 = -NET.post + 2 * NET.post * (j + 1) / N, q = (x, dz, v) => push(x, sd * y, topAt(x) + dz, 0, sd, 0.25, x, v, 1); face(q(x0, -band, -1), q(x1, -band, -1), q(x1, 0.004, 1), q(x0, 0.004, 1)); }
    for (let j = 0; j < N; j++) { const x0 = -NET.post + 2 * NET.post * j / N, x1 = -NET.post + 2 * NET.post * (j + 1) / N, q = (x, yy) => push(x, yy, topAt(x) + 0.004, 0, 0, 1, x, 0, 1); face(q(x0, -y), q(x1, -y), q(x1, y), q(x0, y)); }
    for (const sd of [-1, 1]) { const q = (x, z) => push(x, sd * 0.017, z, 0, sd, 0, x, z, 2); for (let k = 0; k < 6; k++) { const z0 = NET.hc * k / 6, z1 = NET.hc * (k + 1) / 6; face(q(-0.025, z0), q(0.025, z0), q(0.025, z1), q(-0.025, z1)); } }
    const solid = I.length, NX = 120, NZ = 9, at = V.length / 9;
    for (let k = 0; k <= NZ; k++) for (let j = 0; j <= NX; j++) { const x = -NET.post + 2 * NET.post * j / NX, z = 0.01 + (topAt(x) - band * 0.6 - 0.01) * k / NZ; push(x, 0, z, 0, -1, 0, x + 64, z, 0); }
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NX; j++) { const p = at + k * (NX + 1) + j; I.push(p, p + 1, p + NX + 2, p, p + NX + 2, p + NX + 1); }
    return { ...vao(V, [3, 3, 3], I), solid };
  }

  function init(S) {
    if (gl || dead) return !!gl;
    try {
      cv = root.document.createElement("canvas"); cv.width = cv.height = 4;
      gl = cv.getContext("webgl2", { alpha: true, antialias: false, depth: true, premultipliedAlpha: true, powerPreference: "high-performance" });
      if (!gl) throw new Error("no WebGL2");
      cv.addEventListener("webglcontextlost", e => { e.preventDefault(); gl = null; dead = true; ver++; });
      P = { gen: program(QUAD, GEN), floor: program(FLOOR_V, FLOOR_F), mark: program(MARK_V, MARK_F), net: program(NET_V, NET_F) };
      quadVA = vao([-1, -1, 1, -1, -1, 1, 1, 1], [2]); floorVA = buildFloor(S); netVA = buildNet();
      const t = texture(MARK_W, MARK_H, null, true), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); marks = { t, f };
      W = H = 0;
    } catch (e) { dead = true; gl = null; console.warn("[court3d] flat court instead:", e.message); }
    return !!gl;
  }
  function tile(surface) {                                   // made the first time a surface is played on
    if (tiles[surface]) return tiles[surface];
    const f = gl.createFramebuffer(), t = [texture(TEX, TEX), texture(TEX, TEX)], an = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, x, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, TEX, TEX); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(P.gen.p); gl.uniform1i(P.gen.u.K, KIND[surface]); gl.bindVertexArray(quadVA.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
    t.forEach(x => { gl.bindTexture(gl.TEXTURE_2D, x); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); });
    return (tiles[surface] = t);
  }

  const lin = hex => { const m = parseInt(hex.slice(1), 16); return [16, 8, 0].map(s => Math.pow((m >> s & 255) / 255, 2.2)); };
  function size(E) { const w = E.BW * E.AS, h = E.BH * E.AS; if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; } }
  function common(p, E) {
    const u = p.u, d = E.sun, L = Math.hypot(d.x, d.y, 1); gl.useProgram(p.p); gl.uniform4f(u.C0, E.x, E.back, E.h, E.F); gl.uniform4f(u.C1, E.BW, E.BH, E.HZ, 0); gl.uniform3f(u.EYE, E.x, -E.back, E.h);
    gl.uniform3f(u.SUN, -d.x / L, -d.y / L, 1 / L); gl.uniform1f(u.NIGHT, E.night ? 1 : 0); gl.uniform3fv(u.SKY, lin(E.sky)); gl.uniform3fv(u.SUNC, E.night ? [0.86, 0.94, 1.1] : E.surface === "clay" ? [1.15, 0.92, 0.66] : [1.06, 1.0, 0.86]);
    gl.uniform4f(u.LIT, E.night ? 0.62 : 0.72, E.night ? 0.38 : 0.28, E.night ? 0.55 : 0.5, E.night ? 0.8 : 0.35);
  }
  const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };
  /* The part of the canvas just painted (w x h, bottom left in GL) into a 2D context that covers BW x BH. */
  const give = (b, E, w, h) => b.drawImage(cv, 0, H - h, w, h, 0, 0, E.BW, E.BH);

  function floor(b, E) {
    if (!init(E.stadium)) return false;
    const T = tile(E.surface); if (!gl) return false; size(E);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, E.BW, E.BH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    const p = P.floor, u = p.u, su = E.su; common(p, E); gl.uniform1i(u.K, KIND[E.surface]); bind(0, T[0], u.TA); bind(1, T[1], u.TN); bind(2, marks.t, u.TM);
    gl.uniform3fv(u.RUN, lin(su.runoff)); gl.uniform3fv(u.CRT, lin(su.court)); gl.uniform3fv(u.STR, lin(su.stripe || su.court)); gl.uniform3fv(u.WRN, lin(su.worn || su.court)); gl.uniform3fv(u.KERB, lin(E.kerb));
    gl.uniform2f(u.SH, E.sun.x, E.sun.y); gl.uniform2f(u.OV, E.stadium.a0, E.stadium.b0);
    gl.bindVertexArray(floorVA.v); gl.drawElements(gl.TRIANGLES, floorVA.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
    give(b, E, E.BW, E.BH); return true;
  }
  function net(b, E) {
    if (!gl) return false; size(E);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const p = P.net, u = p.u; common(p, E); gl.uniform3fv(u.POST, lin(E.post)); const age = rip ? E.now - rip.t : 9, live = rip && age >= 0 && age < 1.4; gl.uniform4f(u.R, live ? rip.x : 0, live ? rip.z : 0, 0, live ? rip.a * 0.16 : 0); gl.uniform1f(u.RT, live ? age : 0); gl.uniform1f(u.LOW, Math.max(0, 2.8 / (E.F / Math.max(1, E.back) * E.px) - 0.055));   // at least 2.8 CSS px
    gl.bindVertexArray(netVA.v); gl.disable(gl.BLEND); gl.drawElements(gl.TRIANGLES, netVA.solid, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, netVA.n - netVA.solid, gl.UNSIGNED_SHORT, netVA.solid * 2); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    give(b, E, W, H); return true;
  }

  function onMarks(fn) { if (!gl || !marks) return; gl.bindFramebuffer(gl.FRAMEBUFFER, marks.f); gl.viewport(0, 0, MARK_W, MARK_H); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.bindVertexArray(quadVA.v); fn(); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); ver++; }
  const KINDS = { ball: 0, skid: 1, foot: 2, pile: 3 };
  function stamp(kind, o) {                                  // o: { x, y, dx, dy (unit), len, wid (half sizes, m; wid < 0 = a left shoe), a (0..1) }. Shoes take the deeper of two marks, so a drag made of many short pieces stays even
    onMarks(() => { const u = P.mark.u, k = KINDS[kind] || 0; gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(k ? gl.MAX : gl.FUNC_ADD); gl.useProgram(P.mark.p); gl.uniform4f(u.M, o.x, o.y, o.len, o.wid); gl.uniform4f(u.D, o.dx, o.dy, o.a, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendEquation(gl.FUNC_ADD); });
  }
  function sweep(k = 0) {
    if (!gl || !marks) return; gl.bindFramebuffer(gl.FRAMEBUFFER, marks.f);
    if (k <= 0) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); ver++; return; }
    onMarks(() => { gl.blendColor(k, k, k, k); gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR); gl.useProgram(P.mark.p); gl.uniform4f(P.mark.u.M, 0, 0, MX, MY); gl.uniform4f(P.mark.u.D, 1, 0, 0, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
  }

  root.Court3D = { on: () => !dead, ready: () => !!gl, floor, net, stamp, sweep, NET, topAt,
    ripple(x, z, a, t) { rip = { x, z, a, t }; }, rippling: now => !!rip && now - rip.t >= 0 && now - rip.t < 1.4, version: () => ver,
    /* For src/court/particles.js and src/court/post.js: they share this chip context. */
    chip: () => (gl ? { gl, cv, W, H, quad: quadVA.v, program, texture, VIEW, NOISE, size } : null) };
})(typeof window !== "undefined" ? window : globalThis);

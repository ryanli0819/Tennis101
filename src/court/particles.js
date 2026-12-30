/* PARTICLES (Ryan, Dec 26: "I really want GPU particles ... to emphasize the characteristics of the game").
   What a shoe, a ball or a racket throws up: clay dust and crumbs, blades of grass, chalk off a line, ball felt, plus a little air in the
   light (pollen, dust, night flies). The graphics chip works out every particle on every frame from where and when it was born (drag,
   gravity, wind, landing on the court), so 4000 of them cost the processor nothing: only new ones are sent over.

     Particles.watch(w)            once per physics step: looks at the ball, the shot and both bodies and sets things off. It reads the match,
                                   it never writes to it. w = { t, dt, surface, su, shot, ball, pos, kg: [2], calm }
     Particles.burst(kind, o)      o: { x, y, z, n, dir: [x, y] (unit), v (m/s along dir), up (m/s), spread (m/s), size (m), life (s), col, a }
     Particles.draw(chip, E, side) side 1 = beyond the net, 0 = your half and the air; into the picture src/court/post.js is putting together
     Particles.clear()             a new match

   A heavier body and a harder push throw more: weight is something you see here, too. All amounts are GAME-DESIGN. The ball itself is
   never touched: no halo, no outline (Ryan). */
(function (root) {
  const N = 4096, F = 16, KIND = { dust: 0, crumb: 1, fuzz: 2, blade: 3, chalk: 4 };
  const buf = new Float32Array(N * F), until = [-1, -1];
  let head = 0, sent = 0, G = null, was = null;
  const rnd = (a = 1, b = -1) => b + (a - b) * Math.random(), rgb = h => { const m = parseInt(h.slice(1), 16); return [16, 8, 0].map(s => (m >> s & 255) / 255); };
  const mix = (a, c, k) => a.map((v, i) => v * (1 - k) + c[i] * k);

  const VS = chip => `#version 300 es
    layout(location=0) in vec2 c; layout(location=1) in vec4 A; layout(location=2) in vec4 B; layout(location=3) in vec4 D; layout(location=4) in vec4 K;
    uniform float T, SIDE; uniform vec2 WIND; out vec2 q; out vec4 col; flat out int kd; ${chip.VIEW}
    vec3 at(float t, int k, vec3 v, float dr){ float g = k == 0 ? -0.12 : k == 4 ? 0.25 : k == 2 ? 1.1 : k == 3 ? 5.0 : 9.81; vec3 vt = vec3(WIND * (k == 1 ? 0.0 : 1.0), -g / dr); float e = (1.0 - exp(-dr * t)) / dr; return A.xyz + vt * t + (v - vt) * e; }   // falling with drag, solved exactly
    void main(){ float t = T - A.w, life = B.w, dr = D.w; kd = int(D.x + 0.5); q = c;
      if (t < 0.0 || t > life || (A.y > 0.0 ? 1.0 : 0.0) != SIDE) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 p = at(t, kd, B.xyz, dr), p0 = at(max(0.0, t - 0.016), kd, B.xyz, dr); bool down = false;
      if (p.z < 0.004) { float lo = 0.0, hi = t; for (int i = 0; i < 8; i++) { float m = 0.5 * (lo + hi); if (at(m, kd, B.xyz, dr).z > 0.004) lo = m; else hi = m; } p = at(lo, kd, B.xyz, dr); p.z = 0.004; p0 = p; down = true; }   // it lands and stays where it fell
      if (kd == 0 || kd == 4) p.xy += 0.05 * t * vec2(sin(5.0 * t + D.z * 40.0), cos(4.0 * t + D.z * 70.0));
      vec4 h = view(p), h0 = view(p0); float s = C0.w / max(h.w, 0.4), grow = kd == 0 || kd == 4 ? 1.0 + 2.4 * (1.0 - exp(-2.6 * t)) : 1.0;                      // pixels per metre here; a puff opens out
      float r = max(D.y * grow * s, 0.5 * C1.w), u = t / life; vec2 o = c * r;
      if (kd == 1 || kd == 2 || kd == 3) { vec2 m = (h.xy / h.w - h0.xy / h0.w) * 0.5 * C1.xy; float l = length(m); vec2 d = l > 0.01 ? m / l : vec2(1.0, 0.0);
        if (kd == 3) { float a = D.z * 6.28 + (down ? 0.0 : t * (8.0 + 9.0 * D.z)); d = vec2(cos(a), sin(a) * (down ? 0.35 : 1.0)); l = 3.0 * r; }
        o = d * c.x * (r + min(l, 14.0 * C1.w) * 0.5) + vec2(-d.y, d.x) * c.y * r; }                                                                                  // drawn out along its flight: its own motion blur
      if (h.w < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      gl_Position = vec4(h.xy / h.w + o * 2.0 / C1.xy, 0.0, 1.0); float fade = kd == 0 || kd == 4 ? pow(1.0 - u, 1.6) * smoothstep(0.0, 0.05, t) : 1.0 - smoothstep(0.65, 1.0, u); col = vec4(K.rgb, K.a * fade); }`;
  const FS = `#version 300 es
    precision highp float; in vec2 q; in vec4 col; flat in int kd; out vec4 o;
    void main(){ float a = col.a; if (kd == 0 || kd == 4) { float d = 1.0 - length(q); if (d <= 0.0) discard; a *= d > 0.62 ? 1.0 : d > 0.32 ? 0.66 : 0.30; }                             // three flat steps, like the rest of the pixel art
      else if (kd == 2 && length(q) > 1.0) discard; o = vec4(col.rgb * a, a); }`;
  /* AIR: a few specks that drift in the light. No births: each one's place follows from its number and the time. */
  const AIR_V = chip => `#version 300 es
    layout(location=0) in vec2 c; uniform float T; uniform vec4 BOX, AIR; uniform vec2 WIND; out vec2 q; out float a; ${chip.VIEW}
    float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
    void main(){ float i = float(gl_InstanceID), z0 = h1(i + 3.0); vec3 b = vec3(18.0, 24.0, AIR.x); vec3 p = vec3(h1(i), h1(i + 17.0), z0) * b;
      p.xy += WIND * T * (0.5 + h1(i + 5.0)); p.z += AIR.y * T * (0.5 + h1(i + 9.0)); p.xy += 0.35 * vec2(sin(T * 0.6 + i), cos(T * 0.45 + i * 1.7)); p.z += 0.2 * sin(T * 0.7 + i * 2.3);
      p = mod(p, b) + vec3(BOX.x - 9.0, BOX.y, AIR.z); vec4 h = view(p); float s = C0.w / max(h.w, 0.4), r = clamp(AIR.w * s, 0.5 * C1.w, 0.9 * C1.w); q = c;                                          // never bigger than two fine pixels: nothing in the air may look like a ball
      a = h.w < 5.0 ? 0.0 : (0.45 + 0.55 * sin(T * 1.3 + i * 4.1)) * smoothstep(0.0, 0.25, min(p.z - AIR.z, AIR.z + AIR.x - p.z)) * smoothstep(30.0, 12.0, h.w);
      gl_Position = vec4(h.xy / h.w + c * r * 2.0 / C1.xy, 0.0, 1.0); }`;
  const AIR_F = `#version 300 es
    precision highp float; in vec2 q; in float a; out vec4 o; uniform vec4 COL; void main(){ if (length(q) > 1.0 || a <= 0.0) discard; float k = COL.a * a; o = vec4(COL.rgb * k, k); }`;
  const AIR = {                                              // height of the box, rise m/s, its floor, size m, how many, colour, strength (GAME-DESIGN: hardly there; the background stays quiet)
    grass: { a: [4.0, -0.03, 0.3, 0.013], n: 46, col: [1.0, 0.98, 0.84], k: 0.5 },     // pollen
    clay: { a: [1.6, 0.02, 0.0, 0.016], n: 40, col: [0.98, 0.76, 0.58], k: 0.34 },     // dust that hangs over the court
    hard: { a: [5.0, 0.0, 1.8, 0.013], n: 30, col: [0.86, 0.92, 1.0], k: 0.34 },       // night flies in the floodlight
  };
  const WIND = { grass: [0.35, 0.12], clay: [-0.5, 0.1], hard: [0.18, -0.06] };

  function emit(kind, x, y, z, vx, vy, vz, life, size, col, a, t) {
    const o = head * F; head = (head + 1) % N; sent++;
    buf.set([x, y, z, t, vx, vy, vz, life, KIND[kind], size, Math.random(), kind === "dust" || kind === "chalk" ? 3.2 : kind === "fuzz" ? 4.2 : kind === "blade" ? 2.6 : 0.6, col[0], col[1], col[2], a], o);
    const s = y > 0 ? 1 : 0; until[s] = Math.max(until[s], t + life);
  }
  function burst(kind, o) {
    const n = Math.min(260, Math.round(o.n)), d = o.dir || [0, 0], sp = o.spread ?? 0.6, t = o.t;
    for (let i = 0; i < n; i++) { const k = 0.35 + 0.65 * Math.random(), sh = o.shade ?? 0.16, c = o.col.map(v => Math.min(1, Math.max(0, v * (1 + rnd(sh, -sh)))));
      emit(kind, o.x + rnd(0.06, -0.06), o.y + rnd(0.05, -0.05), Math.max(0.01, (o.z || 0) + rnd(0.03, 0)), d[0] * (o.v || 0) * k + rnd(sp, -sp), d[1] * (o.v || 0) * k + rnd(sp, -sp), (o.up || 0) * k + rnd(0.2, 0), o.life * (0.6 + 0.4 * Math.random()), o.size * (0.6 + 0.8 * Math.random()), c, (o.a ?? 0.6), t - Math.random() * 0.02); }
  }

  /* What each surface throws up. dust, crumb and blade are shares of what a push or a slide moves. */
  function look(surface, su) {
    const c = rgb(su.court);
    if (surface === "clay") return { dust: 1, crumb: 1, blade: 0, keep: 1, dustC: mix(c, [1, 0.80, 0.64], 0.5), crumbC: mix(c, [0.34, 0.16, 0.10], 0.55), a: 0.34 };
    if (surface === "grass") return { dust: 0.22, crumb: 0.12, blade: 1, keep: 0.6, dustC: mix(c, [0.80, 0.72, 0.52], 0.6), crumbC: rgb(su.worn), a: 0.26, bladeC: mix(c, [0.62, 0.82, 0.30], 0.45) };
    return { dust: 0.30, crumb: 0, blade: 0, keep: 0.35, dustC: mix(c, [0.86, 0.90, 0.95], 0.6), crumbC: c, a: 0.20 };
  }
  function kick(L, x, y, dir, power, t, small = false) {      // a shoe pushes the ground: power = kg / 80 x how hard
    const p = Math.max(0, power), s = small ? 0.4 : 1;
    if (L.dust) burst("dust", { x, y, z: 0.02, n: 16 * L.dust * p * s, dir, v: 1.1, up: 0.7, spread: 0.55, size: 0.075, life: 0.85, col: L.dustC, a: L.a, t });
    if (L.crumb) burst("crumb", { x, y, z: 0.02, n: 14 * L.crumb * p * s, dir, v: 2.4, up: 2.1, spread: 0.7, size: 0.011, life: 1.6, col: L.crumbC, a: 0.9, t });
    if (L.blade) burst("blade", { x, y, z: 0.02, n: 13 * L.blade * p * s, dir, v: 2.0, up: 2.5, spread: 0.8, size: 0.007, life: 1.7, col: L.bladeC, a: 0.9, shade: 0.3, t });
  }
  const LINES = [[5.485, 11.885], [4.115, 11.885]];
  function onLine(x, y) {                                     // did the ball touch paint? (looks only: the call is LineCalls')
    const e = 0.075, ax = Math.abs(x), ay = Math.abs(y);
    return (ay < 11.95 && LINES.some(l => Math.abs(ax - l[0]) < e)) || (ax < 5.55 && Math.abs(ay - 11.885) < e) || (ax < 4.2 && Math.abs(ay - 6.4) < e) || (ay < 6.4 && ax < e);
  }
  const foot = [0, 0], side = [1, 1];

  /* where his two shoes are, left and right: the drawn body's own ankles and toes (w.feet), or, if they are not known, a step apart under him. lead = how far ahead of
     him along his way, tx / ty = the toe. across: half the width a shoe drags, which depends on how far it is turned across the slide. */
  function shoes(r, p, u, n) {
    if (r && r.ankle && r.toe) return [0, 1].map(k => { const a = r.ankle[k], b = r.toe[k], dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1e-6; return { x: a.x + dx * 0.35, y: a.y + dy * 0.35, dx: dx / m, dy: dy / m, tx: b.x, ty: b.y, lead: (a.x - p.x) * u[0] + (a.y - p.y) * u[1] }; });
    return [-1, 1].map(s => { const x = p.x + n[0] * 0.13 * s + u[0] * 0.3 * s, y = p.y + n[1] * 0.13 * s + u[1] * 0.3 * s; return { x, y, dx: u[0] || 0, dy: u[1] || (u[0] ? 0 : 1), tx: x + u[0] * 0.12, ty: y + u[1] * 0.12, lead: 0.3 * s }; });
  }
  const across = (F, x, y) => { const c = Math.abs(F.dx * x + F.dy * y), s = Math.sqrt(Math.max(0, 1 - c * c)); return 0.055 * c + 0.125 * s + 0.006; };

  function watch(w) {
    const C = root.Court3D, { t, pos, shot } = w, L = look(w.surface, w.su);
    if (!C || !C.on()) return;
    if (!was || t < was.t) was = { t, shot: null, hit: null, land: null, p: pos.map(() => ({})) };
    if (shot && shot !== was.shot) {                          // a new shot: felt off the ball where the racket met it, more for a harder hit
      was.shot = shot; was.landed = false; const f = shot.from, sp = shot.speed || 25, go = [shot.bounce.x - f.x, shot.bounce.y - f.y], m = Math.hypot(...go) || 1, hard = Math.min(1.6, Math.max(0.25, (sp - 14) / 20));
      if (!w.calm) burst("fuzz", { x: f.x, y: f.y, z: f.z, n: 4 + 11 * hard, dir: [go[0] / m, go[1] / m], v: 0.8 + sp * 0.04, up: 0.6, spread: 0.7 + 0.5 * hard, size: 0.005, life: 0.4, col: [0.93, 0.93, 0.78], a: 0.55, t });   // paler than the ball and left behind by it: it must never hide the ball
      const h = w.pos[shot.hitter]; if (h && hard > 0.7 && !w.calm) kick(L, h.x, h.y, [-go[0] / m, -go[1] / m], w.kg[shot.hitter] / 80 * hard * 0.7, t);                          // the legs drive a big ball
    }
    const sh = was.shot;
    if (sh && !was.landed && sh.t >= sh.t1) {                // it lands
      was.landed = true; const p = sh.bounce, d = [p.x - sh.from.x, p.y - sh.from.y], m = Math.hypot(...d) || 1, u = [d[0] / m, d[1] / m], sp = sh.speed || 25, hard = Math.min(1.7, sp / 26);
      if (sh.netZ) { C.ripple(p.x, sh.netZ, Math.min(1, sp / 32), t); if (!w.calm) burst("fuzz", { x: p.x, y: p.y, z: sh.netZ, n: 10, dir: u, v: 0.6, up: 0.4, spread: 0.9, size: 0.005, life: 0.5, col: [0.93, 0.93, 0.78], a: 0.5, t }); }
      else {
        const mk = root.LineCalls ? root.LineCalls.mark(u[0], u[1], null, Math.min(1, (sh.from.z + (sh.arc || 0)) / m)) : { len: 0.09, wid: 0.05 };
        C.stamp("ball", { x: p.x, y: p.y, dx: u[0], dy: u[1], len: mk.len, wid: mk.wid, a: w.surface === "clay" ? 1 : w.surface === "hard" ? 0.35 : 0.25 });
        if (!w.calm) {
          if (L.dust) burst("dust", { x: p.x, y: p.y, z: 0.02, n: (w.surface === "clay" ? 12 : 4) * hard, dir: u, v: 1.7, up: 0.9, spread: 0.45, size: 0.05, life: 0.6, col: L.dustC, a: L.a * 1.1, t });
          if (L.crumb > 0.5) burst("crumb", { x: p.x, y: p.y, z: 0.02, n: 12 * hard, dir: u, v: 3, up: 2.2, spread: 0.8, size: 0.009, life: 1.2, col: L.crumbC, a: 0.9, t });
          if (L.blade) burst("blade", { x: p.x, y: p.y, z: 0.02, n: 6 * hard, dir: u, v: 2.4, up: 2, spread: 0.8, size: 0.006, life: 1.3, col: L.bladeC, a: 0.9, shade: 0.3, t });
          if (w.surface !== "hard" && onLine(p.x, p.y)) burst("chalk", { x: p.x, y: p.y, z: 0.02, n: 22, dir: u, v: 1.5, up: 1.5, spread: 0.5, size: 0.055, life: 0.9, col: [0.96, 0.96, 0.94], a: 0.42, shade: 0.03, t });   // "chalk flew up!"
        }
      }
    }
    pos.forEach((p, i) => {                                   // the feet
      const o = was.p[i], sp = Math.hypot(p.vx || 0, p.vy || 0), kg = w.kg[i] / 80, u = sp > 0.05 ? [p.vx / sp, p.vy / sp] : [0, 0], back = [-u[0], -u[1]], n = [-u[1], u[0]], f = shoes(w.feet && w.feet[i], p, u, n);
      if (o.x != null && Math.hypot(p.x - o.x, p.y - o.y) < 1.5) {
        if (p.slide > 0 && sp > 0.4) {                        // A SLIDE: each shoe drags its own line (the front one flat, the back one on its toe) and the front one ploughs dust ahead of it
          if (!(o.slide > 0) || !o.down) { o.f = null; o.run = 0; o.down = [null, null]; o.wide = 0.07; }
          const a = f[0].lead > f[1].lead ? 0 : 1, F = f[a], k = Math.min(1.5, sp / 7) * kg; if (o.run > 0.6) { if (o.down[0] == null && F.lead > 0.45) o.down[0] = o.run; if (o.down[1] == null && f[1 - a].lead < -0.4) o.down[1] = o.run; } if (!w.calm) kick(L, F.x + u[0] * 0.12, F.y + u[1] * 0.12, u, k * w.dt * 26, t);
          o.run += Math.hypot(p.x - o.x, p.y - o.y); const bite = j => Math.min(1, (o.down[j === a ? 0 : 1] == null ? 0 : o.run - o.down[j === a ? 0 : 1] + 0.04) / 0.4), full = L.keep * Math.min(1.1, 0.8 + 0.25 * kg);     // the shoe bites in: each line starts thin and shallow, where that shoe has come down in the split
          if (o.f) for (const j of [0, 1]) { const B = bite(j); if (B <= 0) continue; const A = o.f[j], b = f[j], toe = j !== a, x0 = toe ? A.tx : A.x, y0 = toe ? A.ty : A.y, x1 = toe ? b.tx : b.x, y1 = toe ? b.ty : b.y, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy); if (!toe && d > 0.004) o.wide += (across(b, dx / d, dy / d) - o.wide) * 0.2;                        // the shoe turns across the slide bit by bit
            if (d > 0.004 && d < 1) C.stamp("skid", { x: (x0 + x1) / 2, y: (y0 + y1) / 2, dx: dx / d, dy: dy / d, len: d / 2 + 0.012, wid: (toe ? 0.036 : o.wide) * (0.45 + 0.55 * B), a: full * B * (toe ? 0.72 : 1) }); }
          o.u = u; o.lead = a;
        }
        if (o.slide > 0 && !(p.slide > 0) && o.u && o.run > 0.4) { const F = f[o.lead], v = o.u, c = Math.abs(F.dx * v[0] + F.dy * v[1]), T = f[1 - o.lead];     // he stops: the clay it pushed lies in front of the shoe
          C.stamp("pile", { x: F.x + v[0] * (0.05 + 0.10 * c), y: F.y + v[1] * (0.05 + 0.10 * c), dx: v[0], dy: v[1], len: 0.085, wid: across(F, v[0], v[1]) * 1.12, a: L.keep }); C.stamp("pile", { x: T.tx + v[0] * 0.03, y: T.ty + v[1] * 0.03, dx: v[0], dy: v[1], len: 0.045, wid: 0.045, a: L.keep * 0.7 }); }
        if ((p.plant || 0) > 0 && !(o.plant > 0)) {           // a hard change of direction: the outside shoe skids a hand's width
          const F = f[f[0].lead > f[1].lead ? 0 : 1]; if (!w.calm) kick(L, F.x, F.y, u, kg * 1.1, t);
          C.stamp("skid", { x: F.x - u[0] * 0.06, y: F.y - u[1] * 0.06, dx: u[0], dy: u[1], len: 0.17, wid: across(F, u[0], u[1]), a: L.keep * 0.75 }); C.stamp("pile", { x: F.x + u[0] * 0.13, y: F.y + u[1] * 0.13, dx: u[0], dy: u[1], len: 0.06, wid: across(F, u[0], u[1]), a: L.keep * 0.6 }); }
        const land = (o.air > 0 && !(p.air > 0)) || (o.leap > 0 && !(p.leap > 0)), print = (F, j, a) => { if (w.surface !== "hard") C.stamp("foot", { x: F.x, y: F.y, dx: F.dx, dy: F.dy, len: 0.152, wid: j ? 0.056 : -0.056, a: L.keep * a * Math.min(1.2, kg) }); };
        if (land) for (const j of [0, 1]) { if (!w.calm) kick(L, f[j].x, f[j].y, [j ? 1 : -1, 0], kg * (o.leap > 0 ? 1.2 : 0.45), t, !(o.leap > 0)); print(f[j], j, o.leap > 0 ? 0.6 : 0.42); }      // a split step or a jump lands
        foot[i] += Math.hypot(p.x - o.x, p.y - o.y);
        if (foot[i] > 1.05 && sp > 1.4 && !(p.slide > 0) && !(p.air > 0)) {                                                                                                              // every step leaves a print; a sprint throws some up
          foot[i] = 0; side[i] = -side[i]; const j = side[i] > 0 ? 1 : 0, tw = (j ? -1 : 1) * 0.12, F = { x: p.x + n[0] * 0.1 * (j ? -1 : 1), y: p.y + n[1] * 0.1 * (j ? -1 : 1), dx: u[0] - u[1] * tw, dy: u[1] + u[0] * tw };    // the print lies along the run, toes a little out
          print(F, j, 0.24 + 0.06 * Math.min(6, sp)); if (sp > 3.4 && w.surface !== "hard") C.stamp("pile", { x: F.x - u[0] * 0.15, y: F.y - u[1] * 0.15, dx: -u[0], dy: -u[1], len: 0.04, wid: 0.05, a: L.keep * 0.35 });      // a sprinter pushes a little clay back
          if (sp > 3.4 && !w.calm) kick(L, F.x, F.y, back, kg * (sp - 2.6) * 0.16, t, true);
        }
      }
      o.x = p.x; o.y = p.y; o.plant = p.plant || 0; o.air = p.air || 0; o.leap = p.leap || 0; o.slide = p.slide || 0; o.f = f;
    });
    was.t = t;
  }

  function init(chip) {
    const gl = chip.gl, p = chip.program(VS(chip), FS), air = chip.program(AIR_V(chip), AIR_F), v = gl.createVertexArray(), b = gl.createBuffer(), q = gl.createBuffer(), va = gl.createVertexArray();
    gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW); for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(k + 1); gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, F * 4, k * 16); gl.vertexAttribDivisor(k + 1, 1); }
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    sent = 0; return { gl, p, air, v, va, b };
  }
  function send(gl) {                                        // only the ones born since the last frame
    if (!sent) return; gl.bindBuffer(gl.ARRAY_BUFFER, G.b); const n = Math.min(N, sent), from = (head - n + N) % N; sent = 0;
    if (from + n <= N) gl.bufferSubData(gl.ARRAY_BUFFER, from * F * 4, buf, from * F, n * F);
    else { gl.bufferSubData(gl.ARRAY_BUFFER, from * F * 4, buf, from * F, (N - from) * F); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, head * F); }
  }
  const alive = (side, t) => until[side] > t;
  function draw(chip, E, side, calm) {
    const gl = chip.gl; if (!G || G.gl !== gl) G = init(chip); send(gl);
    const cam = u => { gl.uniform4f(u.C0, E.x, E.back, E.h, E.F); gl.uniform4f(u.C1, E.BW, E.BH, E.HZ, 1 / E.AS); }, wd = WIND[E.surface] || WIND.hard;
    if (alive(side, E.now)) { gl.useProgram(G.p.p); cam(G.p.u); gl.uniform1f(G.p.u.T, E.now); gl.uniform1f(G.p.u.SIDE, side); gl.uniform2f(G.p.u.WIND, wd[0], wd[1]); gl.bindVertexArray(G.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
    if (!side && !calm) { const a = AIR[E.surface] || AIR.hard, u = G.air.u; gl.useProgram(G.air.p); cam(u); gl.uniform1f(u.T, E.now + 100); gl.uniform4f(u.BOX, E.x, -E.back + 2.5, 0, 0); gl.uniform4f(u.AIR, ...a.a); gl.uniform2f(u.WIND, wd[0], wd[1]); gl.uniform4f(u.COL, ...a.col, a.k);
      gl.bindVertexArray(G.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, a.n); }
    gl.bindVertexArray(null);
  }
  function clear() { buf.fill(0); until[0] = until[1] = -1; was = null; head = 0; sent = N; foot[0] = foot[1] = 0; }

  root.Particles = { watch, burst, draw, alive, clear, onLine, N, get born() { return head; } };
})(typeof window !== "undefined" ? window : globalThis);

/* BODY 3D (Ryan, Dec 18: "build a 3D model for each one of the players so that it's not like a 2D plain image shifting").
   Every pro is a jointed 3D mesh (15 bones, ~1,600 points) built from the outline of his own pixel figure, front and back
   (body3d-data.js, tools/body3d/bake.py), with that figure's pixels wrapped round it. The game's own joints (SpriteRig, the stroke
   chain, the captured serves, the walking gait) move the bones; nothing here invents a movement. Officials and ball kids are
   the same kind of mesh in a painted costume.
     Body3D.ready(P)                      can this player be drawn? (WebGL2 there, his figure loaded; starts loading it otherwise)
     Body3D.draw(ctx, cam, P, J, opt)     J = { pelvis, chest, headTop, hipR/L, kneeR/L, ankleR/L, toeR/L, shoulderR/L, elbowR/L, wristR/L, handR/L }
                                          in court metres, R/L = HIS right and left. cam = { BW, HZ, F, x, back, h, AS }. opt = { H, look, light, bag }
     Body3D.person(ctx, cam, x, y, k, pose, kit)   an official or a ball kid (stand, sit, kneel, pick, run, signals)
   MEASURED: outlines and colours. GAME-DESIGN: depths (DEPTH), light steps, the dark rim. Without WebGL2 (or opened as a plain file)
   ready() stays false and the old 2D figure is drawn. */
(function (root) {
  "use strict";
  const U = 1 / 800, BN = ["pelvis", "chest", "head", "uaR", "faR", "haR", "uaL", "faL", "haL", "thR", "shR", "ftR", "thL", "shL", "ftL"], BI = {};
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

  /* ---------- mesh ---------- */
  function build(D) {
    const pos = [], uv = [], bw = [], col = [], idx = [], JY = root.BODY3D_DATA.joints, N = 9;
    const W = D.f[0] + D.b[0] + 4, uF = xr => (D.f[1] - xr) / W, uB = xr => (D.f[0] + 4 + D.b[1] + xr) / W, vv = y => y / 800;
    const near = r => Math.abs(r[1] + r[2]) <= Math.abs(r[3] + r[4]) ? 1 : 3;             // the view with the arm closer to the body gives the shape
    const cen = r => { const k = near(r); return (r[k] + r[k + 1]) / 2 * U; };
    const rows = T => y => pick(T, y), z = y => (800 - y) * U;
    const rest = {}; const J = (n, T, y, dy = 0) => { rest[n] = V(cen(rows(T)(y)), dy, z(y)); };
    rest.pelvis = V(0, 0, z(JY.hip)); rest.chest = V(0, 0, z(JY.shoulder));
    for (const s of ["R", "L"]) { const A = D["arm" + s], L = D["leg" + s]; J("shoulder" + s, A, 196); rest["shoulder" + s].z = z(JY.armTop); J("elbow" + s, A, JY.elbow); J("wrist" + s, A, JY.wrist); J("tip" + s, A, 466);
      J("hip" + s, L, 480); rest["hip" + s].z = z(JY.hip); J("knee" + s, L, JY.knee); J("ankle" + s, L, JY.ankle); }
    const put = (p, u, v, w, c) => { pos.push(p.x, p.y, p.z); uv.push(u, v); bw.push(w[0], w[1], w[2]); col.push(...(c || [0, 0, 0, 0])); return pos.length / 3 - 1; };
    /* a tube of rings: front points take the front picture, back points the back one */
    const tube = (T, depth, weight, warp) => { let prev = null;
      for (const r of T) { const [y, a0, a1, b0, b1] = r, k = near(r), hw = Math.max(2, Math.min(a1 - a0, b1 - b0)) / 2, cx = (r[k] + r[k + 1]) / 2, [, dk, dy] = depth(y, hw), ring = [], w = weight(y);
        for (const back of [0, 1]) for (let i = 0; i < N; i++) {
          const th = Math.PI * i / (N - 1), cs = back ? -Math.cos(th) : Math.cos(th), sn = Math.sin(th) * (back ? -1 : 1);
          const p = V((cx + cs * hw) * U, sn * hw * dk * U + dy, z(y)); if (warp) warp(p, y, cs, sn, hw);
          const c0 = back ? b0 : a0, c1 = back ? b1 : a1, h2 = Math.max(0.5, (c1 - c0) / 2 - 3.5);                                // 3.5 px in from the drawn black outline
          const xr = (c0 + c1) / 2 + cs * h2; ring.push(put(p, back ? uB(xr) : uF(xr), vv(clamp(y, 3, 796)), w)); }
        if (prev) for (let i = 0; i < ring.length; i++) { if (i === N - 1 || i === 2 * N - 1) continue; idx.push(prev[i], prev[i + 1], ring[i], ring[i], prev[i + 1], ring[i + 1]); }
        else cap(ring, true); prev = ring; } cap(prev, false); };
    const cap = ring => { for (let i = 1; i < N - 1; i++) { idx.push(ring[0], ring[i], ring[i + 1]); idx.push(ring[N], ring[N + i], ring[N + i + 1]); } };
    const mixW = (a, c, y, y0, r) => [BI[a], BI[c], sm((y - y0 + r) / (2 * r))];
    tube(D.torso.map(r => (r[0] < 150 ? r : r)), (y) => pick(DEPTH.torso, y), y => (y < 280 ? [BI.chest, BI.chest, 0] : mixW("chest", "pelvis", y, 345, 60)));
    // HEAD: an egg as deep as it is tall-wise round, the neck narrower; brim and nose come forward
    let hw0 = 0; for (const r of D.head) if (r[0] > 30 && r[0] < 90) hw0 = Math.max(hw0, Math.min(r[2] - r[1], r[4] - r[3]) / 2);
    const neckW = Math.min(...D.head.filter(r => r[0] > 100 && r[0] < 126).map(r => Math.min(r[2] - r[1], r[4] - r[3]))) / 2 + 2;   // below the jaw the outline widens into the shoulders: keep the neck
    const HD = D.head.map(r => { if (r[0] < 104) return r; const lim = r[0] < 115 ? neckW + (115 - r[0]) * 1.2 : neckW; const c = k => { const m = (r[k] + r[k + 1]) / 2, h = Math.min(lim, (r[k + 1] - r[k]) / 2); return [m - h, m + h]; }; return [r[0], ...c(1), ...c(3)]; });
    tube(HD, (y, hw) => (y > 104 ? [0, 1.0, y > 120 ? -0.012 : -0.004] : [0, 1.12, 0.004]), y => (y > 140 ? [BI.head, BI.chest, 0.6] : [BI.head, BI.head, 0]), (p, y, cs, sn, hw) => {
      if (sn <= 0) return; const a = Math.abs(cs);
      if (D.brim && y >= 33 && y <= 50) p.y += 0.052 * Math.sqrt(Math.max(0, 1 - cs * cs)) * (y >= 40 ? 1 : 0.55);                     // the peak of a cap
      if (y > 58 && y < 90) p.y += 0.016 * Math.max(0, 1 - a * 5) * Math.sin(Math.PI * (y - 58) / 32);                                  // the nose
      if (y > 96 && y < 118) p.y += 0.016 * sn;                                                                                        // the chin over the neck
    });
    for (const s of ["R", "L"]) {
      tube(D["arm" + s], y => pick(DEPTH.arm, y), y => (y < 350 ? mixW("ua" + s, "fa" + s, y, JY.elbow, 22) : mixW("fa" + s, "ha" + s, y, JY.wrist, 10)));
      tube(D["leg" + s], y => pick(DEPTH.leg, y), y => (y < 660 ? mixW("th" + s, "sh" + s, y, JY.knee, 30) : [BI["sh" + s], BI["sh" + s], 0]));
      shoe(s);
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
    const mid = i => { const b = BN[bw[3 * i + 2] > 0.5 ? bw[3 * i + 1] : bw[3 * i]], s = b.slice(-1), p = P3(i); const L = b === "head" || b === "chest" || b === "pelvis" ? [rest.pelvis, V(0, 0, 1)] : b[0] === "t" ? [rest["hip" + s], rest["knee" + s]] : b[0] === "s" ? [rest["knee" + s], rest["ankle" + s]]
        : b[0] === "f" && b[1] === "t" ? [V(rest["ankle" + s].x, -0.04, 0.02), V(rest["ankle" + s].x, 0.1, 0.012)] : b[0] === "u" ? [rest["shoulder" + s], rest["elbow" + s]] : b[0] === "f" ? [rest["elbow" + s], rest["wrist" + s]] : [rest["wrist" + s], rest["tip" + s]];
      const d = sub(L[1], L[0]), t = clamp(dot(sub(p, L[0]), d) / dot(d, d), 0, 1); return sub(p, add(L[0], d, t)); };
    for (const [t, n0] of Cn) { const o = mid(idx[t]), n = dot(n0, o) < 0 ? V(-n0.x, -n0.y, -n0.z) : n0; for (let k = 0; k < 3; k++) { const w = weld[idx[t + k]] * 3; acc[w] += n.x; acc[w + 1] += n.y; acc[w + 2] += n.z; } }
    for (let i = 0; i < weld.length; i++) { const w = weld[i] * 3, l = Math.hypot(acc[w], acc[w + 1], acc[w + 2]) || 1; nr[3 * i] = acc[w] / l; nr[3 * i + 1] = acc[w + 1] / l; nr[3 * i + 2] = acc[w + 2] / l; }
    return { pos: new Float32Array(pos), nr, uv: new Float32Array(uv), bw: new Float32Array(bw), col: new Float32Array(col), idx: new Uint16Array(idx), rest };
  }
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; };
  const shadeHex = (h, k) => "#" + rgb(h).slice(0, 3).map(v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (1 - v) * k, 0, 1) * 255).toString(16).padStart(2, "0")).join("");

  /* ---------- WebGL ---------- */
  let gl = null, cv = null, prog = null, loc = null, dead = false, CW = 0, CH = 0;
  const VS = `#version 300 es
  precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec3 w; layout(location=4) in vec4 c;
  uniform mat4 B[15]; uniform vec4 C0, C1, C2; out vec3 vn; out vec2 vt; out vec4 vc; out vec3 vw;
  void main(){ mat4 M = B[int(w.x)] * (1.0 - w.z) + B[int(w.y)] * w.z; vec3 q = (M * vec4(p, 1.0)).xyz; q.z = max(q.z, C2.w); vn = mat3(M) * n; vt = t; vc = c; vw = q;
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
      loc = {}; for (const u of ["B", "C0", "C1", "C2", "S", "L", "E", "G"]) loc[u] = gl.getUniformLocation(prog, u);
      gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); size(512, 512);
    } catch (e) { dead = true; gl = null; console.warn("[body3d] 2D figures instead:", e.message); }
    return !!gl;
  }
  function size(w, h) { if (w <= CW && h <= CH) return; CW = Math.max(CW, Math.ceil(w / 256) * 256); CH = Math.max(CH, Math.ceil(h / 256) * 256); cv.width = CW; cv.height = CH; }
  function upload(mesh, image) {
    const va = gl.createVertexArray(); gl.bindVertexArray(va);
    [[mesh.pos, 3], [mesh.nr, 3], [mesh.uv, 2], [mesh.bw, 3], [mesh.col, 4]].forEach(([a, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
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
    im.then(([f, b]) => { const M = { ...D, brim: BRIM[P.id], col: { ...D.col } }; models.set(k, upload(build(M2(M, fit)), skin(M, f, b, fit))); })
      .catch(e => { console.warn("[body3d] " + P.id + ": 2D figure instead:", e.message); });
    return false;
  }
  const M2 = (D, P) => { if (P.outfit3d && P.shoes) { D.col.shoe = P.shoes; D.col.sole = shadeHex(P.shoes, -0.3); } return D; };
  /* His figure, front and back side by side. On a court where he wears another outfit (P.outfit3d), shirt, shorts and cap are re-coloured:
     each pixel keeps how much lighter or darker it was than the cloth, so the folds stay. */
  function skin(D, f, b, P) {
    const c = root.document.createElement("canvas"); c.width = D.f[0] + D.b[0] + 4; c.height = 800; const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(f, 0, 0); g.drawImage(b, D.f[0] + 4, 0);
    const I = g.getImageData(0, 0, c.width, 800), a = I.data, zone = [];
    const rule = (from, to, y0, y1) => { if (to && P.outfit3d) zone.push({ s: rgb(from).map(v => v * 255), t: rgb(to).map(v => v * 255), y0, y1 }); };
    rule(D.col.shirt, P.shirt, 118, D.hem + 4); rule(D.col.shorts, P.shorts, D.hem - 12, 540); if (P.cap) rule(D.col.cap, P.cap, 0, 60); rule(D.col.shoe, P.shoes, 728, 800);
    const sk = rgb(D.col.skin).map(v => v * 255), ch = (r, g2, b2) => { const s = r + g2 + b2 + 30; return [r / s, g2 / s, b2 / s]; }, skc = ch(...sk);
    /* the drawn black outline would smear along his sides: the last pixels of every stretch of body take the colour just inside them */
    const E = 7; for (let y = 0; y < 800; y++) for (let x = 0; x < c.width;) { const at = v => 4 * (y * c.width + v); if (a[at(x) + 3] < 128) { x++; continue; } let e = x; while (e < c.width && a[at(e) + 3] >= 128) e++;
      const n = Math.min(E, (e - x) >> 2); for (let k = 0; k < n; k++) for (const [d, s] of [[x + k, x + n], [e - 1 - k, e - 1 - n]]) { const D1 = at(d), S1 = at(s); a[D1] = a[S1]; a[D1 + 1] = a[S1 + 1]; a[D1 + 2] = a[S1 + 2]; } x = e; }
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
    g.putImageData(I, 0, 0); return c;
  }
  /* COSTUME: the same mesh (one pro's outline) with a painted skin: shirt, shorts or trousers, cap or hair, a plain face. */
  const BASE = "paul";
  function costume(k) {                                                                     // k = { shirt, legs, skin, hair, hat, bare, shoe, id? }
    const id = k.id && root.BODY3D_DATA.pros[k.id] ? k.id : BASE, key = "@" + id + [k.shirt, k.legs, k.skin, k.hair, k.hat, k.bare ? 1 : 0, k.shoe].join(); let m = models.get(key); if (m) return m; if (!init()) return null;
    const D0 = root.BODY3D_DATA.pros[id], D = { ...D0, brim: !!k.hat, col: { ...D0.col, shoe: k.shoe || "#e9e9e6", sole: "#f7f7f4" } }, c = root.document.createElement("canvas"), W = D.f[0] + D.b[0] + 4; c.width = W; c.height = 800; const g = c.getContext("2d");
    const R = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); };
    for (const v of [0, 1]) { const x0 = v ? D.f[0] + 4 : 0, w = v ? D.b[0] : D.f[0], cx = x0 + (v ? D.b[1] : D.f[1]);
      R(x0, 0, w, 800, k.skin); R(x0, 134, w, 112, k.shirt); R(cx - 82, 240, 164, D.hem - 240, k.shirt); R(cx - 100, D.hem, 200, (k.bare ? 520 : 760) - D.hem, k.legs); if (!k.bare) R(x0, 246, 0, 0, k.shirt);
      R(x0, 238, w, 8, shadeHex(k.shirt, -0.2)); R(cx - 100, D.hem - 4, 200, 8, shadeHex(k.legs, -0.25)); if (k.bare) R(x0, 700, w, 60, "#f1f1ee");
      R(cx - 60, 0, 120, v ? 100 : 40, k.hat || k.hair); if (k.hat && v) R(cx - 60, 52, 120, 48, k.hair); R(cx - 60, 36, 14, 40, k.hair); R(cx + 46, 36, 14, 40, k.hair);
      if (!v) { R(cx - 20, 134, 40, 16, k.skin); for (const s of [-1, 1]) { R(cx + s * 19 - 8, 54, 16, 4, shadeHex(k.hair, 0.05)); R(cx + s * 19 - 7, 62, 14, 7, "#f4f1ea"); R(cx + s * 19 - 3, 62, 6, 7, "#1b1b1f"); } R(cx - 4, 74, 8, 9, shadeHex(k.skin, -0.18)); R(cx - 11, 94, 22, 4, "#a4574a"); } }
    m = upload(build(D), c); models.set(key, m); return m;
  }

  /* ---------- posing: rest bone -> world bone ---------- */
  const mats = new Float32Array(15 * 16);
  /* rotation that takes direction a to b by the shortest way, applied to v */
  function swing(a, b, v) { const c = dot(a, b), k = cross(a, b); if (c < -0.9995) return V(-v.x, -v.y, -v.z); const kv = cross(k, v), kk = dot(k, v) / (1 + c); return V(v.x * c + kv.x + k.x * kk, v.y * c + kv.y + k.y * kk, v.z * c + kv.z + k.z * kk); }
  function setM(n, o, r0, u0, f0, O, r1, u1, f1, sr, su, sf) {                                // rest frame (right, up, forward) at o -> world frame at O
    const i = BI[n] * 16, col = e => { const a = dot(e, r0) * sr, c = dot(e, u0) * su, d = dot(e, f0) * sf; return V(r1.x * a + u1.x * c + f1.x * d, r1.y * a + u1.y * c + f1.y * d, r1.z * a + u1.z * c + f1.z * d); };
    const a = col(X), c = col(Y), d = col(Z), t = V(O.x - a.x * o.x - c.x * o.y - d.x * o.z, O.y - a.y * o.x - c.y * o.y - d.y * o.z, O.z - a.z * o.x - c.z * o.y - d.z * o.z);
    mats.set([a.x, a.y, a.z, 0, c.x, c.y, c.z, 0, d.x, d.y, d.z, 0, t.x, t.y, t.z, 1], i);
  }
  const frameOf = (right, up) => { const u = norm(up), r = norm(add(right, u, -dot(right, u)), X); return { r, u, f: cross(u, r) }; };
  function limb(n, a0, b0, A, B, F, ref, k, kl) {                                            // a limb bone hangs from its parent frame F; ref = its resting side (down for a leg, out for an arm)
    const d0 = norm(sub(b0, a0)), d1 = norm(sub(B, A), d0), L = v => V(F.r.x * v.x + F.f.x * v.y + F.u.x * v.z, F.r.y * v.x + F.f.y * v.y + F.u.y * v.z, F.r.z * v.x + F.f.z * v.y + F.u.z * v.z);
    const f0 = norm(swing(ref, d0, Y)), f1 = norm(swing(norm(L(ref)), d1, F.f), F.f), r0 = cross(d0, f0), r1 = cross(d1, f1), s = kl || len(sub(B, A)) / len(sub(b0, a0));
    setM(n, a0, r0, d0, f0, A, r1, d1, f1, k, s, k); return { r: r1, d: d1, f: f1 };
  }
  function pose(R, J, H, look) {
    const P = frameOf(sub(J.hipR, J.hipL), sub(J.chest, J.pelvis)), C = frameOf(sub(J.shoulderR, J.shoulderL), sub(J.chest, J.pelvis)), tr = len(sub(J.chest, J.pelvis)) / (R.chest.z - R.pelvis.z);
    setM("pelvis", R.pelvis, X, Z, Y, J.pelvis, P.r, P.u, P.f, H, tr, H);
    const cw = clamp(len(sub(J.shoulderR, J.shoulderL)) / Math.abs(R.shoulderR.x - R.shoulderL.x) / H, 0.88, 1.06) * H; setM("chest", R.chest, X, Z, Y, J.chest, C.r, C.u, C.f, cw, tr, H);
    // HEAD: on the neck, facing `look` but never past 75° from the chest; the crown where the game says
    const up = norm(lerp(norm(sub(J.headTop, J.chest)), Z, 0.35)); let f = look ? norm(look, C.f) : C.f; const a = clamp(Math.atan2(dot(cross(C.f, f), C.u), dot(C.f, f)), -1.3, 1.3), tl = clamp(f.z, -0.7, 0.6);
    f = norm(add(add(V(C.f.x * Math.cos(a), C.f.y * Math.cos(a), C.f.z * Math.cos(a)), cross(C.u, C.f), Math.sin(a)), Z, tl * 0.8)); const hu = norm(add(up, f, -dot(up, f) * 0.6)), hf = norm(add(f, hu, -dot(f, hu))), hr = cross(hf, hu);
    setM("head", V(0, 0, 0.85), X, Z, Y, add(J.headTop, up, -0.15 * H), hr, hu, hf, H, H, H);
    for (const s of ["R", "L"]) { const out = V(s === "R" ? 1 : -1, 0, 0), sh0 = J["shoulder" + s], el0 = J["elbow" + s], wr0 = J["wrist" + s], hd = J["hand" + s], g = J["grip" + s];
      /* his shoulder is where his own outline has it (the 2D rig's shoulders are as wide as its thick sprite); the hand stays exactly where the game
         put it, the elbow keeps the side the game bent it to, the bones keep the game's lengths */
      const q = sub(R["shoulder" + s], R.chest), rise = clamp((dot(sub(el0, sh0), C.u) / (len(sub(el0, sh0)) || 1) + 0.2) * 0.05, 0, 0.045), sh = add(add(add(J.chest, C.r, q.x * cw), C.f, q.y * H), C.u, (q.z + rise) * H);   // the collarbone lifts with a raised arm
      const l1 = len(sub(el0, sh0)), l2 = len(sub(wr0, el0)) + len(sub(hd, wr0)), hang = !g && hd.z < J.pelvis.z + 0.02 * H, K = ik(sh, hd, l1, l2, hang ? add(V(-C.f.x, -C.f.y, -C.f.z), C.r, out.x * 0.35) : sub(el0, lerp(sh0, hd, 0.5))), el = K.mid, wr = lerp(el, K.end, len(sub(wr0, el0)) / l2);
      limb("ua" + s, R["shoulder" + s], R["elbow" + s], sh, el, C, out, H); limb("fa" + s, R["elbow" + s], R["wrist" + s], el, wr, C, out, H);
      limb("ha" + s, R["wrist" + s], R["tip" + s], wr, add(wr, sub(wr, el)), C, out, H * (g ? 1.12 : 1), H * (g ? 0.62 : 0.94));   // round a handle the hand is a fist
      const hp = J["hip" + s], kn = J["knee" + s], an = J["ankle" + s], down = V(0, 0, -1), T = limb("th" + s, R["hip" + s], R["knee" + s], hp, kn, P, down, H);
      const Kf = { r: T.r.x * P.r.x + T.r.y * P.r.y + T.r.z * P.r.z < 0 ? V(-T.r.x, -T.r.y, -T.r.z) : T.r, u: V(-T.d.x, -T.d.y, -T.d.z), f: T.f }; limb("sh" + s, R["knee" + s], R["ankle" + s], kn, an, Kf, down, H);
      const td = norm(sub(J["toe" + s], J["heel" + s] || an), P.f), sd = norm(sub(kn, an)), fr = norm(cross(td, Math.abs(dot(td, sd)) > 0.93 ? Z : lerp(sd, Z, 0.5)), P.r), fu = cross(fr, td), az = J.ankleZ || 0.045 * H;
      setM("ft" + s, V(R["ankle" + s].x, 0, 0), X, Z, Y, add(an, fu, -az), fr, fu, td, H, H, H); }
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
    pose(m.rest, J, H, opt.look);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const pr = p => { const d = Math.max(0.4, p.y + cam.back), s = cam.F / d, x = cam.BW / 2 + (p.x - cam.x) * s, y = cam.HZ + (cam.h - p.z) * s, r = 0.1 * H * s; x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (const n in J) if (J[n] && J[n].x != null) pr(J[n]);
    const A = cam.AS; x0 = Math.floor(Math.max(x0, -2) * A) / A; y0 = Math.floor(Math.max(y0, -2) * A) / A; x1 = Math.min(x1, cam.BW + 2); y1 = Math.min(y1, cam.BH + 2);
    const w = Math.ceil((x1 - x0) * A), h = Math.ceil((y1 - y0) * A); if (!(w > 1 && h > 1) || J.pelvis.y + cam.back < 0.5) return null;
    size(w, h); gl.viewport(0, CH - h, w, h); gl.scissor(0, CH - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(loc.B, false, mats); gl.uniform4f(loc.C0, cam.x, cam.back, cam.h, cam.BW); gl.uniform4f(loc.C1, cam.F, cam.HZ, x0, y0); gl.uniform4f(loc.C2, w / A, h / A, J.pelvis.y + cam.back, opt.floor == null ? 0 : opt.floor);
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
    const pz = sit ? 0.06 : 0.52 - 0.235 * kn - 0.2 * pk - 0.02 * g + 0.022 * g * Math.abs(Math.sin(ph)) + idle * 0.4, lean = 0.02 + 0.13 * g + 0.62 * pk + 0.05 * kn, yaw = 0.16 * g * Math.sin(ph);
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
  const api = { ready, draw, person, joints, build, costume, get on() { return !dead && !!root.BODY3D_DATA && init(); }, models, shadeHex };
  root.Body3D = api; if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

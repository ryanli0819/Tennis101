/* Developer check (not loaded by the game): does any part of a drawn body go through its racket? Measured on the drawn mesh itself, right after Body3D.draw():
     RacketCheck.on()                      once, before the players load (the meshes are kept for it)
     RacketCheck.now(P, H, rk, bags)       { handR: 1.4, thR: 3.0, ground: 0.5 ... } = how many cm each part is INSIDE the racket; parts that are clear are left out
     await RacketCheck.match(["sinner"], 20)   (with bench.js) 20 s of rally and both serves: { id: { "serve handL": { n, cm, t } ... } }, everything deeper than 0.3 cm, near player as drawn
   A part is cut by the racket's plane along a closed line. A point of that line on the strings, the hoop, the throat or the handle is a hit; its depth is the smaller of how far it lies
   inside the racket's outline and how far the part reaches past the strings on its shorter side. The hand round the handle (or the throat) may touch the handle. */
(() => {
  const C = window.RacketCheck = {}, BN = ["pelvis", "chest", "head", "uaR", "faR", "haR", "uaL", "faL", "haL", "thR", "shR", "ftR", "thL", "shL", "ftL", "neck", "belly", "fwR", "fwL", "bagR", "bagL"], NAME = { faR: "foreR", fwR: "foreR", faL: "foreL", fwL: "foreL", haR: "handR", haL: "handL", chest: "trunk", belly: "trunk", neck: "head" };
  C.on = () => { if (!Body3D.keep) { Body3D.keep = true; Body3D.models.clear(); } };
  const TC = RacketPaint.LEN - RacketPaint.HL / 2, A = RacketPaint.HL / 2 + 0.008, B = RacketPaint.HW / 2 + 0.008;
  /* cm inside the racket's outline, in its own plane (a along the handle, w across); below 0 = beside it */
  const inside = (a, w) => { w = Math.abs(w); const r = Math.hypot((a - TC) / A, w / B); let d = (1 - r) * B; if (a > -0.03 && a < 0.21) d = Math.max(d, Math.min(0.0165 - w, a + 0.03)); if (a >= 0.2 && a < 0.4) d = Math.max(d, 0.0165 + (a - 0.2) * 0.37 - w); return d * 100; };
  C.now = (P, H, rk, bags) => {
    const out = {}, u = rk.u, g = rk.g; let v = { x: u.y * rk.n.z - u.z * rk.n.y, y: u.z * rk.n.x - u.x * rk.n.z, z: u.x * rk.n.y - u.y * rk.n.x }; const l = Math.hypot(v.x, v.y, v.z); v = { x: v.x / l, y: v.y / l, z: v.z / l }; const n = { x: v.y * u.z - v.z * u.y, y: v.z * u.x - v.x * u.z, z: v.x * u.y - v.y * u.x };
    const m = Body3D.modelOf(P); if (!m || !m.mesh) return null; const M = Body3D.mats, parts = new Map();
    const run = (mesh, ranges, name) => { const { pos, bw, idx } = mesh, N = pos.length / 3, q = new Float32Array(3 * N), got = new Uint8Array(N);
      const at = i => { if (got[i]) return; got[i] = 1; const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2], a = 16 * bw[3 * i], b = 16 * bw[3 * i + 1], t = bw[3 * i + 2], c = r => (M[a + r] * x + M[a + 4 + r] * y + M[a + 8 + r] * z + M[a + 12 + r]) * (1 - t) + (M[b + r] * x + M[b + 4 + r] * y + M[b + 8 + r] * z + M[b + 12 + r]) * t, X = c(0) - g.x, Y = c(1) - g.y, Z = c(2) - g.z; q[3 * i] = X * u.x + Y * u.y + Z * u.z; q[3 * i + 1] = X * v.x + Y * v.y + Z * v.z; q[3 * i + 2] = X * n.x + Y * n.y + Z * n.z; };
      for (const [from, count] of ranges) for (let k = from; k < from + count; k += 3) { const i = idx[k], b = BN[bw[3 * i + 2] > 0.5 ? bw[3 * i + 1] : bw[3 * i]], nm = name || NAME[b] || b; let p = parts.get(nm); if (!p) parts.set(nm, p = { up: 0, dn: 0, d: 0 }); const mine = (nm === "hand" + rk.hand || nm === "hand" + (rk.hand2 || "")), reach = nm === "hand" + rk.hand ? rk.at : rk.at2;
        for (let e = 0; e < 3; e++) at(idx[k + e]);
        for (let e = 0; e < 3; e++) { const s = 3 * idx[k + e], t = 3 * idx[k + (e + 1) % 3], h0 = q[s + 2], h1 = q[t + 2]; if (inside(q[s], q[s + 1]) > 0 && !(mine && q[s] < reach + 0.09)) { p.up = Math.max(p.up, h0 * 100); p.dn = Math.max(p.dn, -h0 * 100); }
          if (h0 * h1 >= 0) continue; const f = h0 / (h0 - h1), a = q[s] + (q[t] - q[s]) * f, w = q[s + 1] + (q[t + 1] - q[s + 1]) * f; if (mine && a < reach + 0.09) continue; p.d = Math.max(p.d, inside(a, w)); } } };
    const r = m.range, S = Body3D.shut; run(m.mesh, [[0, r.hands[0]], [r.hands[1], m.n - r.hands[1]], r[S.R + "R"], r[S.L + "L"]]);
    for (const b of bags || []) { const Bg = Body3D.bagOf(m, b); if (Bg.mesh) run(Bg.mesh, [[0, Bg.n]], "bag"); }
    for (const [k, p] of parts) { const d = Math.min(p.d, p.up, p.dn); if (d > 0) out[k] = +d.toFixed(1); }
    let low = 9; for (let i = 0; i < 24; i++) { const t = i / 12 * Math.PI, a = TC + A * Math.cos(t), w = B * Math.sin(t); low = Math.min(low, g.z + u.z * a + v.z * w); } if (low < 0) out.ground = +(-low * 100).toFixed(1); return out; };
  C.match = async (ids = ROSTER.map(r => r.id), secs = 20, keep = null) => { C.on(); const all = {}, d0 = Body3D.draw, note = (o, tag, cut, t) => { o.frames[tag] = (o.frames[tag] || 0) + 1; for (const k in cut || {}) if (cut[k] > 0.3) { const e = o[tag + " " + k] || (o[tag + " " + k] = { n: 0, cm: 0, t: 0 }); e.n++; if (cut[k] > e.cm) { e.cm = cut[k]; e.t = +t.toFixed(3); if (keep) keep(o, tag + " " + k, e); } } };
    for (const id of ids) { const o = all[id] = { frames: {} }, P = ROSTER.find(r => r.id === id); let tag = "";
      Body3D.draw = function (g, cam, Q, J, op) { const ok = d0.apply(this, arguments); if (Q.id === id && op.rk && op.racket && op.key === 0) { C.at = { J, P: Q, o: op }; note(o, tag, C.now(Q, op.H, op.rk, op.bags), gameT); } return ok; };
      try { await Bench.start(id, id === "sinner" ? "alcaraz" : "sinner", 1); let side = 1, seen = pos[0].hitT; for (let t = 0; t < secs; t += 1 / 60) { if (pos[0].hitT !== seen) { seen = pos[0].hitT; side = -side; } Bench.toBall(side); const h = pos[0].hitT > 0 ? clock - pos[0].hitT : 9; tag = !rally ? "ready" : rally.serve ? "return" : h < 0.7 ? "stroke" : "rally"; Bench.step(1 / 60); Bench.paint(); }
        Body3D.draw = d0; for (const role of ["first", "second"]) { const fr = await Bench.serveRun(id, role, 0, role === "first" ? "flat" : "kick", 1 / 60), cv = document.createElement("canvas"); cv.width = cv.height = 200; const g = cv.getContext("2d");
          for (const f of fr) { const cam = { x: f.J.pelvis.x, back: 9 - f.J.pelvis.y, h: 1.2, F: 900, HZ: 100, BW: 200, BH: 200, AS: 1 }; d0(g, cam, f.P, f.J, { ...f.op, key: "rc" + id, t: 1000 + f.t + (role === "first" ? 0 : 50), racket: f.op.racket || RACKET_LOOK[id] }); C.at = { J: f.J, P: f.P, o: f.op }; note(o, "serve", C.now(f.P, f.H, f.op.rk), f.t); } }
      } finally { Body3D.draw = d0; } await new Promise(r => setTimeout(r, 0)); }
    return all; };
})();

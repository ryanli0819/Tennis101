/* SERVE SMOOTH (Ryan, Dec 21: "make the serves of all characters more smooth"). The last step of every serve's pose.
   The pose of a serve depends only on its clock, so it is worked out about 0.3 s ahead of the picture, and every bone then follows a local curve through
   the moments before AND after it. That takes out what the steps before it add frame by frame (pushes out of the body, joint limits, arms read off a flat
   clip) without the lag a running average would have. Close to contact the curve is so short that the hit, the reach and the toss do not move.
   Bones keep their own lengths: directions are smoothed, never joint positions, and the knees are solved again between hip and ankle.

   const T = ServeSmooth.make(t0, t1, contact, busy, hit)   a new track; times are the motion's own seconds; busy = until then his hands bounce the ball (short curves); hit = "left" | "right", the racket arm; high = his height
   T.need(t) -> the next time to work out before the picture of t can be drawn, or null
   T.add(pose)  the pose of that time: { joint: {x,y,z} } from where he stands (court metres)      T.at(t) -> the smooth pose
   T.redo(t)    what comes after t has changed (another serve type was picked): forget it and work it out again */
(function (root) {
  const DT = 0.0125, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /* width of the curve in seconds: [away from the hit, at the hit]. Feet get little, so a planted foot stays planted and a landing stays a landing. */
  const WIDE = { arm: [0.105, 0.020], free: [0.045, 0.045], trunk: [0.09, 0.026], hips: [0.045, 0.016], foot: [0.03, 0.016], knee: [0.06, 0.03] };
  const HEAD = ["nose", "head", "neck", "chest", "leftEar", "rightEar", "leftEye", "rightEye"];
  const BUSY = 0.055, TURN = 11, SPREAD = 12, GIVE = 10;
  function make(t0, t1, contact, busy = -1e9, hit = "", high = 1.88) {
    const n0 = Math.ceil((contact - t0) / DT), N = Math.max(8, n0 + Math.ceil((t1 - contact) / DT) + 1), T = k => contact + (k - n0) * DT, raw = [], B = [], S = [], wipe = a => { a.length = 0; };      // one moment is exactly the contact
    const width = (k, [far, hit]) => { const d = T(k) - contact, f = far <= BUSY ? far : BUSY + (far - BUSY) * sm((T(k) - busy) / 0.25); return Math.max(0.01, hit + (f - hit) * (d < 0 ? sm((-d - 0.13) / 0.25) : sm((d - 0.07) / 0.22))) / DT; };
    const reach = k => Math.min(N - 1, k + Math.ceil(width(k, WIDE.arm) * 2.8) + SPREAD);
    /* what is smoothed, worked out once per moment */
    function parts(k) { if (B[k]) return B[k]; const g = raw[k], o = {}, H = mid(g.leftHip, g.rightHip), C = mid(g.leftShoulder, g.rightShoulder), put = (n, w, v) => { o[n] = [w, v]; };
      put("hip", WIDE.hips, H); put("hd", WIDE.trunk, sub(g.rightHip, g.leftHip)); put("tr", WIDE.trunk, sub(C, H)); put("sh", WIDE.trunk, sub(g.rightShoulder, g.leftShoulder)); for (const n of HEAD) if (g[n]) put(n, WIDE.trunk, sub(g[n], C));
      for (const s of ["left", "right"]) { const J = n => g[s + n], arm = s === hit ? WIDE.arm : WIDE.free; put(s + "Elbow", arm, unit(sub(J("Elbow"), J("Shoulder")))); put(s + "Wrist", arm, unit(sub(J("Wrist"), J("Elbow")))); for (const n of ["Hand", "Index"]) if (J(n)) put(s + n, arm, unit(sub(J(n), J("Wrist"))));
        put(s + "Ankle", WIDE.foot, J("Ankle")); { const n = unit(sub(J("Ankle"), J("Hip"))), v = sub(J("Knee"), J("Hip")); put(s + "Knee", WIDE.knee, unit(add(v, n, -dot(v, n)))); } for (const n of ["Toe", "Heel"]) if (J(n)) put(s + n, WIDE.foot, sub(J(n), J("Ankle"))); }
      return (B[k] = o); }
    /* FLIPS: a flat clip cannot tell an arm toward the net from one toward the fence, so the raw arm may point the other way from one moment to the next.
       Such a jump is spread over the time a real arm needs (TURN rad/s): the arm swings from where it was before to where it is after. */
    function calm(k, n) { const t = T(k) - contact; if (t > -0.26 && t < 0.16 && n.startsWith(hit) && !n.endsWith("Knee")) return parts(k)[n][1];      // the racket arm really is this fast in the swing
      let best = 0, at = 0;
      for (let j = Math.max(0, k - SPREAD); j < Math.min(raw.length - 1, k + SPREAD); j++) { const p = parts(j)[n], q = parts(j + 1)[n]; if (!p || !q) continue; const A = Math.acos(Math.max(-1, Math.min(1, dot(p[1], q[1])))); if (A < 1.6 * TURN * DT) continue; const h = Math.min(SPREAD, Math.ceil(A / (2 * TURN * DT))); if (k > j - h && k <= j + h && h > best) { best = h; at = j; } }
      if (!best) return parts(k)[n][1]; const i0 = Math.max(0, at - best), i1 = Math.min(raw.length - 1, at + 1 + best), a = parts(i0)[n][1], b = parts(i1)[n][1], A = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))), u = sm((k - i0) / (i1 - i0)); if (A < 1e-3 || A > 3.1) return u < 0.5 ? a : b; return add(add([0, 0, 0], a, Math.sin(A * (1 - u)) / Math.sin(A)), b, Math.sin(A * u) / Math.sin(A)); }
    const still = [], of = (q, n, w0) => { if (w0 !== WIDE.arm && w0 !== WIDE.free && w0 !== WIDE.knee) return parts(q)[n] && parts(q)[n][1]; if (!parts(q)[n]) return null; const c = still[q] || (still[q] = {}); return q + SPREAD < raw.length || raw.length === N ? c[n] || (c[n] = calm(q, n)) : calm(q, n); };
    /* weighted local quadratic through the moments round k */
    function curve(k, n) { const [w0, own] = parts(k)[n], s = width(k, w0), R = Math.ceil(s * 2.8); let S0 = 0, S1 = 0, S2 = 0, S3 = 0, S4 = 0; const Y = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let q = Math.max(0, k - R); q <= Math.min(raw.length - 1, k + R); q++) { const v = of(q, n, w0); if (!v) continue; const x = (q - k) / s, w = Math.exp(-x * x / 2), x2 = x * x; S0 += w; S1 += w * x; S2 += w * x2; S3 += w * x2 * x; S4 += w * x2 * x2; for (let c = 0; c < 3; c++) { const y = w * v[c]; Y[c] += y; Y[c + 3] += y * x; Y[c + 6] += y * x2; } }
      const A = S2 * S4 - S3 * S3, D = S1 * S4 - S2 * S3, E = S1 * S3 - S2 * S2, det = S0 * A - S1 * D + S2 * E; return Math.abs(det) < 1e-9 ? own : [0, 1, 2].map(c => (Y[c] * A - Y[c + 3] * D + Y[c + 6] * E) / det); }
    function smooth(k) { if (S[k]) return S[k]; const g = raw[k], P = parts(k), o = {}, hip = curve(k, "hip"), H2 = add([0, 0, 0], unit(curve(k, "hd")), len(P.hd[1])), CH = add(hip, unit(curve(k, "tr")), len(P.tr[1])), S2 = add([0, 0, 0], unit(curve(k, "sh")), len(P.sh[1]));
      for (const n of HEAD) if (P[n]) o[n] = add(CH, curve(k, n));
      for (const [s, q] of [["left", -0.5], ["right", 0.5]]) { const J = n => g[s + n], bone = (a, b) => { if (P[s + b]) o[s + b] = add(o[s + a], unit(curve(k, s + b)), len(sub(J(b), J(a)))); };
        o[s + "Hip"] = add(hip, H2, q); o[s + "Shoulder"] = add(CH, S2, q); bone("Shoulder", "Elbow"); bone("Elbow", "Wrist"); bone("Wrist", "Hand"); bone("Wrist", "Index");
        const a = o[s + "Hip"], l1 = len(sub(J("Knee"), J("Hip"))), l2 = len(sub(J("Ankle"), J("Knee"))), an = curve(k, s + "Ankle"), kn = curve(k, s + "Knee"); an[2] = Math.max(an[2], Math.min(J("Ankle")[2], raw[0][s + "Ankle"][2]));
        const d = sub(an, a), n = unit(d), L = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min((l1 + l2) * 0.999, len(d))), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), p = add(kn, n, -dot(kn, n)); o[s + "Ankle"] = add(a, n, L); o[s + "Knee"] = add(add(a, n, x), unit(p), Math.sqrt(Math.max(0, l1 * l1 - x * x)));
        for (const m of ["Toe", "Heel"]) if (P[s + m]) { const v = add(o[s + "Ankle"], curve(k, s + m)); v[2] = Math.max(v[2], Math.min(0.02, J(m)[2])); o[s + m] = v; } }
      return (S[k] = o); }
    /* CLEAR OF THE BODY, softly: where a hand or an elbow would graze the trunk, the arm starts to give way a few moments before and comes back after.
       The toss arm never folds past 145 degrees (its hand went through its own shoulder: De Minaur) */
    const G = Array.from({ length: 2 * GIVE + 1 }, (_, j) => Math.exp(-0.5 * ((j - GIVE) / (GIVE / 2.6)) ** 2)), gs = G.reduce((a, b) => a + b), out = [], done = [];
    function inside(k, s) { const c = out[k] || (out[k] = {}); if (c[s]) return c[s]; const o = smooth(k), H = high, C = mid(o.leftShoulder, o.rightShoulder), P = mid(o.leftHip, o.rightHip), U = unit(sub(C, P)), r = sub(o.rightShoulder, o.leftShoulder), R = unit(add(r, U, -dot(r, U))), F = [U[1] * R[2] - U[2] * R[1], U[2] * R[0] - U[0] * R[2], U[0] * R[1] - U[1] * R[0]];
      const push = (p, room) => { const d = sub(p, C), z = dot(d, U) / H, x = dot(d, R) / H / 0.108, y = dot(d, F) / H / 0.078, q = Math.hypot(x, y); if (z > 0 || z < -0.38 || q >= room) return [0, 0, 0]; const f = (room - q) * sm(Math.min(-z, z + 0.38) / 0.05) * H / (q || 1); return add(add([0, 0, 0], R, x * f * 0.108), F, y * f * 0.078); };
      const w = push(o[s + "Wrist"], 1.1), h = o[s + "Hand"] ? push(o[s + "Hand"], 1.1) : w; return (c[s] = [len(h) > len(w) ? h : w, push(o[s + "Elbow"], 1.0)]); }
    function clear(k) { if (done[k]) return done[k]; const o = { ...smooth(k) };
      for (const s of ["left", "right"]) { const W = [0, 0, 0], E = [0, 0, 0]; let any = false; for (let j = -GIVE; j <= GIVE; j++) { const q = k + j; if (q < 0 || q >= Math.min(N, raw.length)) continue; const t = T(q) - contact; if (t > -0.45 && t < 0.2 && s === hit) continue; const [w, e] = inside(q, s), g = 4 * G[j + GIVE] / gs; for (let c = 0; c < 3; c++) { W[c] += w[c] * g; E[c] += e[c] * g; if (w[c] || e[c]) any = true; } }
        const S0 = o[s + "Shoulder"], e0 = o[s + "Elbow"], w0 = o[s + "Wrist"], l1 = len(sub(e0, S0)), l2 = len(sub(w0, e0)), v = sub(add(w0, W), S0), over = s === hit ? 0 : Math.max(0, 0.30 * (l1 + l2) + 0.05 - len(v)); if (!any && !over) continue; const n = unit(v), L = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min((l1 + l2) * 0.999, len(v) + (over < 0.10 ? over * over / 0.20 : over - 0.05))), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), p = sub(add(e0, E), S0), pp = add(p, n, -dot(p, n)), w1 = add(S0, n, L), mv = sub(w1, w0);
        o[s + "Elbow"] = add(add(S0, n, x), unit(pp), Math.sqrt(Math.max(0, l1 * l1 - x * x))); o[s + "Wrist"] = w1; for (const m of ["Hand", "Index"]) if (o[s + m]) o[s + m] = add(o[s + m], mv); }
      return (done[k] = o); }
    /* the toss arm once more, lightly: where its hand passes close by the shoulder the fold above turns it quickly */
    const last = [], LITE = 7, GL = Array.from({ length: 2 * LITE + 1 }, (_, j) => Math.exp(-0.5 * ((j - LITE) / 2.8) ** 2));
    function final(k) { if (last[k] || !hit) return last[k] || clear(k); const s = hit === "left" ? "right" : "left", o = { ...clear(k) }, W = [0, 0, 0], E = [0, 0, 0]; let g = 0, f = 0; for (let j = -LITE; j <= LITE; j++) { const q = k + j; if (q < 0 || q >= Math.min(N, raw.length) || k - j < 0 || k - j >= Math.min(N, raw.length)) continue; const c = clear(q), w = GL[j + LITE], a = sub(c[s + "Wrist"], c[s + "Shoulder"]), m = len(sub(c[s + "Elbow"], c[s + "Shoulder"])) + len(sub(c[s + "Wrist"], c[s + "Elbow"])); g += w; f += w * sm((0.62 - len(a) / m) / 0.2); for (let i = 0; i < 3; i++) { W[i] += w * (c[s + "Wrist"][i] - c[s + "Shoulder"][i]); E[i] += w * (c[s + "Elbow"][i] - c[s + "Shoulder"][i]); } }
      if (f < 1e-6) return (last[k] = o); f /= g;      // only a folded arm
      const S0 = o[s + "Shoulder"], e0 = o[s + "Elbow"], w0 = o[s + "Wrist"], l1 = len(sub(e0, S0)), l2 = len(sub(w0, e0)), mixed = (A, b) => A.map((a, i) => (a / g) * f + (b[i] - S0[i]) * (1 - f)), v = mixed(W, w0), ev = mixed(E, e0), n = unit(v), L = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min((l1 + l2) * 0.999, len(v))), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); let p = add(ev, n, -dot(ev, n)); if (len(p) < 1e-4) { p = sub(e0, S0); p = add(p, n, -dot(p, n)); }
      const w1 = add(S0, n, L), mv = sub(w1, w0); o[s + "Elbow"] = add(add(S0, n, x), unit(p), Math.sqrt(Math.max(0, l1 * l1 - x * x))); o[s + "Wrist"] = w1; for (const m of ["Hand", "Index"]) if (o[s + m]) o[s + m] = add(o[s + m], mv); return (last[k] = o); }
    const spot = t => { const f = Math.max(0, Math.min(N - 1, n0 + (t - contact) / DT)), k = Math.min(N - 2, Math.floor(f)); return [k, f - k]; };
    return { need(t) { const k = spot(t)[0];      /* the look ahead grows over the first moments (he stands still): no slow first frame */ let far = 0; for (let q = k; q <= Math.min(N - 1, k + 2 + GIVE + LITE); q++) far = Math.max(far, reach(q)); far = Math.min(far, Math.max(k + 3, 6 + 3 * k)); return raw.length <= far ? T(raw.length) : null; },
      add(p) { const o = {}; for (const n in p) if (p[n] && typeof p[n].x === "number" && typeof p[n].z === "number") o[n] = [p[n].x, p[n].y, p[n].z]; raw.push(o); },
      redo(t) { raw.length = Math.min(raw.length, spot(t)[0] + 3); [B, S, still, out, done, last].forEach(wipe); },
      at(t) { const [k, u] = spot(t), A = final(Math.max(0, k - 1)), B = final(k), C = final(k + 1), D = final(Math.min(N - 1, k + 2)), o = {};
        for (const n in B) { if (!A[n] || !C[n] || !D[n]) continue; const v = c => 0.5 * (2 * B[n][c] + (C[n][c] - A[n][c]) * u + (2 * A[n][c] - 5 * B[n][c] + 4 * C[n][c] - D[n][c]) * u * u + (3 * B[n][c] - A[n][c] - 3 * C[n][c] + D[n][c]) * u * u * u); o[n] = { x: v(0), y: v(1), z: v(2) }; } return o; } };
  }
  root.ServeSmooth = { make, WIDE, DT };
})(typeof window !== "undefined" ? window : globalThis);

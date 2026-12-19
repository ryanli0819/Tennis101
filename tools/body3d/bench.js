/* Developer bench for the 3D bodies (not loaded by the game). In the console of a running match:
     load this file with a script tag, then   await Bench.start("sinner", "alcaraz", 0);  f = Bench.record("sinner", 9)
     Bench.sheet(Bench.every(f, 9), [0, 90, 180])  -> a contact sheet over the page;  Bench.check()  -> numbers for all 22 pros in Bench.res
   A frame is { t, J, look, H, P, rk }: the joints the game handed to Body3D, so every view shows exactly the drawn pose. */
(() => {
  const B = window.Bench = {}; let rec = null, want = null;
  const draw0 = Body3D.draw, cp = o => JSON.parse(JSON.stringify(o));
  Body3D.draw = (ctx, cam, P, J, o) => { if (rec && P.id === want) rec.push({ t: +gameT.toFixed(3), c: clock, J: cp(J), look: o.look && cp(o.look), H: o.H, P, o: { ...o }, tag: B.tag }); return draw0(ctx, cam, P, J, o); };
  const rk0 = drawRacket; window.drawRacket = function (g, u, n, l) { if (rec && rec.length) rec[rec.length - 1].rk = { g: cp(g), u: cp(u) }; return rk0.apply(this, arguments); };
  B.step = dt => { gameT += dt; runTimers(); if (rally) { clock += dt; stepRally(dt); trackBall(dt); } else readyStep(dt); updateCamera(dt); ballKids().step(dt); };
  B.paint = () => { lastDraw = 0; frame(performance.now()); };
  B.start = async (me, opp, server = 0, surface = "hard") => {
    window.requestAnimationFrame = () => 0; startMatch({ bestOf: 3, tbTo: 7, surface, venue: LockerVenues.VENUES.find(v => (v.surface || "") === surface)?.id, playerId: me, opponentId: opp, firstServer: server }); StartFlow.close();
    if (walkOn && walkOn.skip) walkOn.skip(); for (let k = 0; k < 200 && !PLAYERS.every(P => body3dOn(P)); k++) await new Promise(r => setTimeout(r, 40)); paused = false; };
  B.record = (who, secs, dt = 1 / 30, until) => { rec = []; want = who; for (let t = 0; t < secs; t += dt) { B.step(dt); B.paint(); if (until && until()) break; } const r = rec; rec = null; return r; };
  /* each row one view (degrees round him, 0 = from behind at the near end), each column one moment */
  B.sheet = (fr, views = [0, 90, 180], S = 190, lift = 0) => {
    let c = document.getElementById("bench"); if (!c) { c = document.createElement("canvas"); c.id = "bench"; c.style.cssText = "position:fixed;left:0;top:0;z-index:99999;background:#3d74a8;image-rendering:auto"; document.body.append(c); }
    c.width = fr.length * S; c.height = views.length * S * 1.45; c.style.width = Math.min(innerWidth, c.width) + "px"; const g = c.getContext("2d"); g.fillStyle = "#3d74a8"; g.fillRect(0, 0, c.width, c.height);
    fr.forEach((f, i) => views.forEach((v, r) => { const a = v * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), o = f.J.pelvis, rot = p => ({ x: (p.x - o.x) * ca - (p.y - o.y) * sa, y: (p.x - o.x) * sa + (p.y - o.y) * ca, z: p.z });
      const J = {}; for (const k in f.J) J[k] = f.J[k] && f.J[k].x != null ? rot(f.J[k]) : f.J[k]; const lk = f.look && { x: f.look.x * ca - f.look.y * sa, y: f.look.x * sa + f.look.y * ca, z: f.look.z };
      const cam = { x: 0, back: 9, h: 1.5, F: 9 * S / 2.15, HZ: S * 0.72, BW: S, BH: S * 1.45, AS: 1 }; g.save(); g.translate(i * S, r * S * 1.45); g.beginPath(); g.rect(0, 0, S, S * 1.45); g.clip();
      const pj = p => { const d = p.y + 9, s = cam.F / d; return [S / 2 + p.x * s, cam.HZ + (1.5 - p.z) * s]; }; const rk = f.rk && (() => { const G = rot(f.rk.g), u = { x: f.rk.u.x * ca - f.rk.u.y * sa, y: f.rk.u.x * sa + f.rk.u.y * ca, z: f.rk.u.z }; return [pj(G), pj({ x: G.x + u.x * 0.6, y: G.y + u.y * 0.6, z: G.z + u.z * 0.6 })]; })();
      draw0(g, cam, f.P, J, { H: f.H, look: lk, light: f.o.light }); if (rk) { g.strokeStyle = "#111"; g.lineWidth = 3; g.beginPath(); g.moveTo(...rk[0]); g.lineTo(...rk[1]); g.stroke(); }
      if (!r) { g.fillStyle = "#fff"; g.font = "11px monospace"; g.fillText((f.tag || "") + " " + f.t, 4, 12); } g.restore(); })); return [c.width, c.height]; };
  B.every = (fr, n) => Array.from({ length: n }, (_, i) => fr[Math.round(i * (fr.length - 1) / (n - 1))]);
})();
/* Bench.check(ids, secs): plays each pro and measures what looks inhuman. ins: frames with a hand, wrist or elbow inside the trunk; jump: fastest joint
   against the hips (m/s); flip: chest turned round in one frame; head: fastest head turn (deg/s). Results grow in Bench.res; Bench.done at the end. */
Bench.check = async (ids = ROSTER.map(r => r.id), secs = 20, dt = 1 / 60) => { Bench.res = {}; Bench.done = false; Bench.err = []; addEventListener("error", e => Bench.err.push(e.message));
  const L = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), D = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, N = V3.norm, X = (a, c) => ({ x: a.y * c.z - a.z * c.y, y: a.z * c.x - a.x * c.z, z: a.x * c.y - a.y * c.x });
  for (const id of ids) try { await Bench.start(id, id === "sinner" ? "alcaraz" : "sinner", 0); const o = Bench.res[id] = { fr: 0, ins: 0, jump: 0, worst: "", fast: 0, flip: 0, head: 0, nan: 0 }; let pf = null, pr = null, py = null;
    for (let t = 0; t < secs; t += dt) { const f = Bench.record(id, 0.001, dt)[0]; if (!f) continue; const J = f.J; o.fr++; for (const k in J) if (J[k] && J[k].x != null && !isFinite(J[k].x + J[k].y + J[k].z)) o.nan++;
      const U = N(L(J.chest, J.pelvis)), r = L(J.shoulderR, J.shoulderL), k = D(r, U), R = N({ x: r.x - U.x * k, y: r.y - U.y * k, z: r.z - U.z * k }), F = X(U, R);
      if (["handR", "wristR", "elbowR", "handL", "wristL", "elbowL"].some(n => { const d = L(J[n], J.chest), z = D(d, U) / f.H; return z < -0.02 && z > -0.34 && (D(d, R) / f.H / 0.085) ** 2 + (D(d, F) / f.H / 0.05) ** 2 < 1; })) o.ins++;
      const m = Body3D.live.get(0); if (pf && f.t - pf.t < 2 * dt && f.t > pf.t) { const h = f.t - pf.t; if (D(F, pr) < 0.3) o.flip++; let fast = false;
        for (const n in J) if (J[n] && J[n].x != null && pf.J[n]) { const v = L(L(J[n], J.pelvis), L(pf.J[n], pf.J.pelvis)), s = Math.hypot(v.x, v.y, v.z) / h; if (s > 24) fast = true; if (s > o.jump) { o.jump = Math.round(s * 10) / 10; o.worst = n + (pos[0].motion ? " serve " + (pos[0].motion.t - pos[0].motion.m.events.contact).toFixed(2) : rally ? " rally" : " idle"); } }
        if (fast) o.fast++; if (m && py != null) o.head = Math.max(o.head, Math.round(Math.abs(Math.atan2(Math.sin(m.yaw - py), Math.cos(m.yaw - py))) / h * 57.3)); } if (m) py = m.yaw; pf = f; pr = F; }
    await new Promise(r => setTimeout(r, 0)); } catch (e) { Bench.err.push(id + ": " + e.message); }
  Bench.done = true; };
/* Bench.look(ids, dirs, view): the start page's crossed-arms pose, large. dirs: radians, Math.PI = facing you. view: "head", "bust" or "body"; rest: arms down. */
Bench.look = async (ids, dirs, view = "bust", cols = 6, rest = 0, court = "") => { let c = document.getElementById("BL"); if (!c) { c = document.createElement("canvas"); c.id = "BL"; document.body.append(c); c.style.cssText = "position:fixed;inset:0;width:100%;z-index:999999"; } c.width = 1800; c.height = 1350;
  const g = c.getContext("2d"), s = c.width / cols, [z, mid, asp] = { head: [4.7, 0.915, 1.12], bust: [2.0, 0.76, 1.2], body: [1.55, 0.5, 1.75] }[view]; g.fillStyle = "#3a5c8c"; g.fillRect(0, 0, 1800, 1350); let n = 0;
  for (const id of ids) { const P0 = ROSTER.find(r => r.id === id), h = P0.heightM, P = court && P0.outfits[court] ? { ...P0, ...P0.outfits[court], outfit3d: court } : P0; for (let k = 0; k < 200 && !Body3D.ready(P); k++) await new Promise(r => setTimeout(r, 30));
    for (const d of dirs) { const o = document.createElement("canvas"); o.width = s; o.height = s * asp; const M = z * s / h; Body3D.draw(o.getContext("2d"), { BW: s, BH: s * asp, HZ: s * asp / 2 + (h * mid - 1.25) * M, F: M * 9, x: 0, back: 9, h: 1.25, AS: 1 }, P, Hero3D.pose(P, h, d, 2, rest ? 0 : 1), { H: h, look: null, light: { x: -0.6, lo: 0.6, hi: 1.18 } }); g.drawImage(o, (n % cols) * s, Math.floor(n / cols) * s * asp); n++; } } return n; };
/* every pro's own stroke, one row each: Bench.forms(ids, "fh", [-0.45, -0.1, 0, 0.17], 0.5) (dir 0 = from behind, Math.PI = facing you) */
Bench.forms = async (ids, kind, times, dir = 0.5, cols = 12) => { let c = document.getElementById("BL"); if (!c) { c = document.createElement("canvas"); c.id = "BL"; document.body.append(c); c.style.cssText = "position:fixed;inset:0;width:100%;z-index:999999"; } c.width = 1800; c.height = 1350;
  const g = c.getContext("2d"), s = c.width / cols, asp = 1.25, SC = StrokeChain; g.fillStyle = "#3a5c8c"; g.fillRect(0, 0, 1800, 1350); let n = 0;
  for (const id of ids) { const P = ROSTER.find(r => r.id === id), H = P.heightM, hand = handSign(P), one = ONE_HANDED_BH.has(id), k2 = kind === "bh" ? (one ? "bh1" : "bh2") : kind, K = SC.keysFor(k2, { form: id, oneHanded: one }); for (let k = 0; k < 200 && !Body3D.ready(P); k++) await new Promise(r => setTimeout(r, 30));
    for (const t of times) { const F = SC.pose(SC.sample(K, t, { id, zc: 1, s: H / 1.85 }), { id, H, zc: 1, hand }), J = {}, C = Math.cos(dir), S = Math.sin(dir), W = a => ({ x: a.x * C - a.y * S, y: a.x * S + a.y * C, z: a.z }); for (const q in F.J) J[q] = W(F.J[q]); { const N = J.neck, h = J.head, l = Math.hypot(h.x - N.x, h.y - N.y, h.z - N.z) || 1, r = 0.115 * H / l; J.chest = J.chest || J.shoulderMid; J.headTop = { x: N.x + (h.x - N.x) * r * 1.35, y: N.y + (h.y - N.y) * r * 1.35, z: N.z + (h.z - N.z) * r * 1.35 }; } const u = W(F.racket.u); J.gripR = hand > 0 ? u : null; J.gripL = hand < 0 || F.J.two ? u : null; if (!J.gripR) delete J.gripR; if (!J.gripL) delete J.gripL;
      const o = document.createElement("canvas"); o.width = s; o.height = s * asp; const b = o.getContext("2d"), M = s * asp / 2.7, cam = { BW: s, BH: s * asp, HZ: s * asp * 0.93 - 1.25 * M, F: M * 9, x: 0, back: 9, h: 1.25, AS: 1 }; let no = "";
      try { Body3D.draw(b, cam, P, J, { H, look: null, light: { x: -0.6, lo: 0.6, hi: 1.18 } }); } catch (e) { no = String(e); if (!n) return no + Object.keys(J); }
      const G = W(F.racket.g), pr = a => { const m = cam.F / (cam.back + a.y); return [s / 2 + a.x * m, cam.HZ + (cam.h - a.z) * m]; }, A = pr(G), B = pr({ x: G.x + u.x * 0.6, y: G.y + u.y * 0.6, z: G.z + u.z * 0.6 }); b.strokeStyle = "#111"; b.lineWidth = 2; b.beginPath(); b.moveTo(...A); b.lineTo(...B); b.stroke(); b.beginPath(); b.arc(...B, s * 0.045, 0, 7); b.stroke();
      const X = (n % cols) * s, Y = Math.floor(n / cols) * s * asp; g.drawImage(o, X, Y); if (t === times[0]) { g.fillStyle = "#ff0"; g.font = "15px sans-serif"; g.fillText(id, X + 4, Y + 16); } n++; } } return n; };
/* the start page's line-up picture (tools/body3d/lineup.py saves it): 22 cells of 104 x 240 px in ROSTER order, 1.98 m = 226 px */
Bench.lineup = async (CW = 104, CH = 240, px = 226 / 1.98) => { const c = document.createElement("canvas"); c.width = CW * ROSTER.length; c.height = CH; const g = c.getContext("2d");
  for (let n = 0; n < ROSTER.length; n++) { const P = ROSTER[n], h = P.heightM; for (let k = 0; k < 300 && !Body3D.ready(P); k++) await new Promise(r => setTimeout(r, 30));
    const o = document.createElement("canvas"); o.width = CW; o.height = CH; Body3D.draw(o.getContext("2d"), { BW: CW, BH: CH, HZ: CH - 6 - 1.0 * px, F: px * 9, x: 0, back: 9, h: 1.0, AS: 1 }, P, Hero3D.pose(P, h, Math.PI * (n % 2 ? 0.9 : 1.1), 2 + n, 0), { H: h, look: null, light: { x: -0.5, lo: 0.7, hi: 1.2 } }); g.drawImage(o, n * CW, 0); }
  const b = await new Promise(r => c.toBlob(r, "image/png")); return (await fetch("/lineup", { method: "POST", headers: { "X-Ids": ROSTER.map(r => r.id).join() }, body: b })).text(); };

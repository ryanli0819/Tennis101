/* The walk (src/animation/walk-gait.js, walk-style.js): all 22 pros, a kid and a tall guard walk, start, stop, turn round, stand about, walk a bend.
   Run: jsc tests/walk.jsc.js   (with -- table: the numbers of everybody) */
var window = globalThis; load("src/animation/walk-gait.js"); load("src/animation/walk-style.js"); load("src/body/human-limits.js");
const G = WalkGait, W = WalkStyle, TALK = typeof arguments !== "undefined" && arguments[0] === "table", D = 180 / Math.PI, DT = 1 / 60;
let n = 0, bad = 0; const ok = (c, w) => { n++; if (!c) { bad++; print("FAIL " + w); } };
const len = v => Math.hypot(v.x, v.y, v.z || 0), sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/* his height as the game draws him (visHeight), and who holds the racket in the left hand */
const TALL = { sinner: 1.94, alcaraz: 1.78, zverev: 2.08, shelton: 1.98, medvedev: 2.08, "de-minaur": 1.78, djokovic: 1.88, fritz: 2.04, "auger-aliassime": 1.98, tien: 1.72, nadal: 1.82, kyrgios: 1.98 }, LEFT = { shelton: 1, tien: 1, nadal: 1 };
const who = Object.keys(W.STYLE).map(id => ({ id, name: id, H: TALL[id] || 1.88, hand: LEFT[id] ? "L" : "R", racket: true })).concat({ id: "official", name: "a kid of 1.45 m", H: 1.45, hand: "R", racket: false }, { id: "official", name: "a man of 1.85 m", H: 1.85, hand: "R", racket: false });
ok(who.length === 24, "22 pros and two others, found " + who.length);
const angle = (a, b, c) => { const u = sub(a, b), v = sub(c, b); return 180 - Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y + u.z * v.z) / (len(u) * len(v))))) * D; };

/* one scene in frames. script(t) -> { gx, gy, face, bag, wave }; start: { walk: heading } or { stand: heading } */
function play(P, sec, start, script, R) {
  const st = G.make(), slot = {}, S = W.of(P.id), H = P.H, o = { hand: P.hand, racket: P.racket, face: 0 }, log = []; st.style = P.racket ? S : null; st.id = P.seed || 7;
  if (R) { G.route(R, H, "normal", st.style); G.seed(st, 0, 0, 0, 1, H, "normal", 0.2, R, 0); } else if (start.walk != null) G.seed(st, 0, 0, -Math.sin(start.walk), Math.cos(start.walk), H, "normal", 0.2); else G.stand(st, 0, 0, H, start.stand);
  for (let i = 0; i * DT < sec; i++) { const t = i * DT, q = script(t); if (i) G.advance(st, DT, H, q.gx, q.gy, "normal", R); o.face = q.face || 0; o.bag = q.bag; o.wave = q.wave || 0; const p = W.pose(slot, P.id, H, st, o), J = p.J, an = HumanLimits.of(J, H);
    log.push({ t, J, an, look: p.look, gap: p.gap, x: st.x, y: st.y, v: st.speedUsed, yaw: st.yaw, f: st.f, L: { ...st.L }, R: { ...st.R } }); }
  return { log, st, H };
}
/* what every scene must keep. The worst of each goes into `top` */
const top = {}; function worst(k, v, w) { const q = top[k]; if (!q || v > q.v) top[k] = { v, w }; }
const LIM = HumanLimits.LIM, B = G.BODY;
function keep(name, { log, H }) {
  let slip = 0, jump = 0, jerk = 0, over = 0, gap = 0, inn = 0, ws = "", wj = "", wk = "", wo = "", wi = "", was = {}, fast = 0, wf = "", foot = {}, low = 9;
  for (let i = 0; i < log.length; i++) { const q = log[i], J = q.J, p = i && log[i - 1], at = " at " + q.t.toFixed(2); gap = Math.max(gap, q.gap);
    for (const s of ["R", "L"]) { const F = q[s], F0 = p && p[s], a = J["ankle" + s], k = J["knee" + s], h = J["hip" + s], b = angle(h, k, a);
      /* the part of the foot that is on the ground does not move: the heel, the whole sole, or the ball */
      if (!F.out && !(F.tip > 0)) { const c = Math.cos(F.pitch), z = Math.sin(F.pitch), r = (F.pitch < 0 ? B.BALL : -B.HEEL) * H, up = B.AZ * H, on = { x: a.x - Math.sin(F.yaw) * (r * c + up * z), y: a.y + Math.cos(F.yaw) * (r * c + up * z), z: a.z + r * z - up * c }; const w = foot[s], kind = F.pitch < 0 ? 1 : F.pitch > 0 ? 2 : 0;
        if (Math.abs(on.z) > 0.004) { slip = Math.max(slip, 9); ws = s + " foot not on the ground: " + on.z.toFixed(3) + at; } if (w && w.kind === kind && w.t0 === F.t0) { const d = Math.hypot(on.x - w.x, on.y - w.y); if (d > slip) { slip = d; ws = s + at; } } else foot[s] = { ...on, kind, t0: F.t0 }; }
      else if (!F.out) { foot[s] = null; }      // from the ball onto the toe tips, just before it leaves
      else { foot[s] = null; const c = Math.cos(F.pitch), z = Math.sin(F.pitch), u = (q.t - F.tl) / (F.td - F.tl), sole = Math.min(a.z - B.AZ * H * c + B.BALL * H * z, a.z - B.AZ * H * c - B.HEEL * H * z); if (u > 0.1 && u < 0.9) low = Math.min(low, sole); }      // how close the shoe comes to the ground on its way
      /* a bent knee points where the foot points */
      if (b > 14) { const u = sub(a, h), l = len(u), e = sub(k, h), m = (e.x * u.x + e.y * u.y + e.z * u.z) / (l * l), dx = e.x - u.x * m, dy = e.y - u.y * m, off = Math.abs(wrap(Math.atan2(-dx, dy) - F.yaw)) * D; if (off > inn) { inn = off; wi = s + at; } } }
    for (const j in q.an) { const l = LIM[j.replace(/[RL]$/, "")]; if (!l || !isFinite(q.an[j])) continue; const by = q.an[j] < l[0] ? l[0] - q.an[j] : q.an[j] > l[1] ? q.an[j] - l[1] : 0, tol = /^hip/.test(j) ? 0.02 : 1; if (by > tol && by > over) { over = by; wo = j + " " + q.an[j].toFixed(1) + at; } }
    if (p) for (const j in J) if (J[j] && J[j].x != null && !/^(aim|palm|grip|curl)/.test(j)) { const v = sub(sub(J[j], p.J[j]), sub(J.pelvis, p.J.pelvis)); for (const c in v) v[c] /= DT; const sp = len(v); if (sp > fast) { fast = sp; wf = j + at; } if (was[j]) { const a = len(sub(v, was[j])); if (a > jerk) { jerk = a; wk = j + at; } } was[j] = v; }
    for (const j in J) if (J[j] && J[j].x != null && !isFinite(J[j].x + J[j].y + J[j].z)) ok(false, name + ": " + j + " is no number" + at); }
  worst("slip", slip, name + " " + ws); worst("knee", inn, name + " " + wi); worst("over", over, name + " " + wo); worst("jerk", jerk, name + " " + wk); worst("fast", fast, name + " " + wf); worst("gap", gap, name); worst("low", -low, name);
  ok(slip < 0.004, `${name}: a standing foot moves ${(slip * 100).toFixed(1)} cm (${ws})`); ok(over === 0, `${name}: past a limit by ${over.toFixed(1)} (${wo})`); ok(inn < 42, `${name}: a knee points ${inn.toFixed(0)} deg away from its foot (${wi})`);
  ok(gap < 0.006, `${name}: a leg is ${(gap * 100).toFixed(1)} cm too short`); ok(jerk < 2.6, `${name}: ${wk}: ${jerk.toFixed(1)} m/s more in one frame`); ok(fast < 6, `${name}: ${wf}: ${fast.toFixed(1)} m/s`); ok(low > -0.012, `${name}: a shoe in the ground on its way: ${(low * 100).toFixed(1)} cm`);
  return { slip, over, inn, jerk, wk, fast, wf, gap, low };
}
for (const P of who) {
  /* 1. straight on, with and without his bag */
  for (const bag of [null, "R", "L"]) { const r = play(P, 5, { walk: 0.6 }, () => ({ gx: -Math.sin(0.6) * 1e4, gy: Math.cos(0.6) * 1e4, bag })), log = r.log.slice(60); keep(P.name + ", straight on", r); if (bag) continue;
    const T = 1 / r.st.cadence, mid = [], hit = [], off = [], air = []; for (const q of log) { const g = q.f, k = angle(q.J.hipL, q.J.kneeL, q.J.ankleL); if (g > 0.30 && g < 0.42) mid.push(k); if (g < 0.03) hit.push(k); if (g > 0.58 && g < 0.62) off.push(k); if (g > 0.62) air.push(k); }
    const z = log.slice(0, Math.round(2 * T / DT)).map(q => q.J.pelvis.z), up = (Math.max(...z) - Math.min(...z)) * 100, m = Math.min(...mid), h = Math.max(...hit), o = off.reduce((a, b) => a + b, 0) / off.length, a = Math.max(...air);
    if (TALK) print(`${P.name.padEnd(18)} ${(r.st.speed).toFixed(2)} m/s, step ${(r.st.stride / 2).toFixed(2)} m, ${(r.st.cadence * 120).toFixed(0)} a minute   knee: strike ${h.toFixed(0)}, middle ${m.toFixed(0)}, toe-off ${o.toFixed(0)}, air ${a.toFixed(0)}   hips up and down ${up.toFixed(1)} cm`);
    ok(m < 15, `${P.name}: the standing knee is bent ${m.toFixed(0)} deg in the middle of the step: he sneaks`); ok(h < 20, `${P.name}: the knee at the heel strike: ${h.toFixed(0)}`); ok(o > 28 && o < 48, `${P.name}: the knee at toe-off: ${o.toFixed(0)}`); ok(a > 52 && a < 72, `${P.name}: the swinging knee: ${a.toFixed(0)}`); ok(up > 1.6 && up < 5.6, `${P.name}: the hips go up and down ${up.toFixed(1)} cm`); }
  /* 2. he stands, walks off to the side, stops, turns round to the crowd, stands about, walks back */
  { const go = t => (t < 1 ? { gx: 0, gy: 0, face: 0 } : t < 7 ? { gx: 4.2, gy: 0.8, face: 0.4 } : t < 18 ? { gx: 4.2, gy: 0.8, face: 0.4 + Math.PI } : { gx: 0, gy: 3, face: 1 }), r = play(P, 23, { stand: 0 }, go), log = r.log, k = keep(P.name + ", start, stop, turn", r), end = log[Math.round(6.95 / DT)], rest = log[Math.round(17 / DT)];
    ok(Math.hypot(end.x - 4.2, end.y - 0.8) < 0.01, `${P.name} is not there after 6 s`); ok(end.v === 0 && !end.L.out && !end.R.out, P.name + " still steps when he has arrived"); ok(Math.abs(wrap(rest.yaw - 0.4 - Math.PI)) < 0.02, P.name + " did not turn round");
    for (const s of ["L", "R"]) ok(Math.abs(wrap(rest[s].a - rest.yaw)) * D < 24, `${P.name}: after the turn the ${s} foot points ${(wrap(rest[s].a - rest.yaw) * D).toFixed(0)} deg away from him`); let steps = 0; for (let i = 1; i < log.length; i++) if (log[i].t > 7 && log[i].t < 10) for (const s of ["L", "R"]) if (log[i][s].out && !log[i - 1][s].out) steps++; ok(steps >= 3 && steps <= 6, `${P.name} turns round in ${steps} steps`);
    let still = 0; for (let i = 0; i < log.length; i++) if (log[i].t > 11 && log[i].t < 18 && (log[i].L.out || log[i].R.out)) still++; ok(still === 0, P.name + " fidgets with his feet while he stands"); }
  /* 3. a bend: up the court, round and back to his place */
  { const pts = []; for (let y = 0; y < 3; y += 0.05) pts.push({ x: 0, y }); for (let a = 0; a < Math.PI; a += 0.08) pts.push({ x: 0.6 - 0.6 * Math.cos(a), y: 3 + 0.6 * Math.sin(a) }); for (let y = 3; y > 1.5; y -= 0.05) pts.push({ x: 1.2, y }); const r = play(P, 9, {}, () => ({ face: Math.PI, bag: "R" }), { pts }); keep(P.name + ", a bend", r); const e = r.log[r.log.length - 1]; ok(Math.hypot(e.x - 1.2, e.y - 1.55) < 0.06, P.name + " does not come to the end of the bend"); }
}
/* the goal moves a little while he walks: the same walk, no new start */
{ const P = who[0], r = play(P, 6, { walk: 0 }, t => ({ gx: 0.3 * Math.sin(t), gy: 7 + 0.2 * t, face: 0 })); keep("a goal that moves", r); const v = r.log.slice(30, 150).map(q => q.v); ok(Math.min(...v) > 0.95 * r.st.speed, "he slows down because his goal moved"); }
if (TALK) for (const k in top) print(k.padEnd(6), top[k].v.toFixed(3), top[k].w);
print(bad ? bad + " FAILED of " + n : "ALL PASS (" + n + " checks)");

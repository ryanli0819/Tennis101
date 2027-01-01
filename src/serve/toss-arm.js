/* TOSS ARM (Ryan, Dec 22: "fix the hand placement ... when it's tossed ... more of like a normal movement"). The hand that tosses the ball, from the last
   bounce until it is tucked at the stomach, for every pro. Before this the arm came from flat clips: measured on all 44 serves, the ball left from a point
   7-38 cm away from the hand, with the hand anywhere between knee and overhead, and there was no moment in which he simply held the ball.
   The order and the times are SEEN on youtube WsQ0ghZg5FE (Federer, side view, about 8x slow: ESTIMATED from the ball's own fall; release 12.35, contact 19.42):
     3-8 s      the ball hand rests on the racket's throat, racket low and toward the net
     8.5-10.6   the hands part; the ball hand drops to the front thigh, the racket falls back (-0.48 .. -0.22 s from release)
     11-12.35   a straight arm swings up: hip -0.13, belly -0.09, chest -0.056, chin -0.02; palm up, ball on the fingers, hand bent back a little; let go at eye level
     12.6-14.2  the fingers open and the hand goes on up beside its ear, straight up 0.2 s after the release
     18-18.9    still up 0.18 s before contact, level at -0.13, at the chest at -0.09, then at the stomach
   Amounts (angles, bends) ESTIMATED by eye. The rest on the racket is 0.25 s long here (GAME-DESIGN: real ones last longer). Looks only: the contact spot is untouched.
   Local axes: s toward his hitting side, f toward the net, z up. Times: tau = seconds from the release.
     TossArm.plan({ sh, hit, H, L, own }) -> { T, v, al, rate }      sh = toss shoulder at the release, hit = where racket meets ball, L = arm length, own = his clip's own release-to-contact time
     TossArm.arms(W, c)       both arms of this moment, in place     TossArm.hand(fore, c) -> { dn, pm, curl, w }      TossArm.seat(wrist, hand, H) -> where the ball lies
   c = { tau, tb, tc, al, rate, H, h, f, lefty, L1, L2, off, low, late, beat }   tb = end of the bounces, tc = contact (both from the release); h, f = the court directions of s and f; off = the tucked arm of serve-form.js;
   late = a quick server's racket hand hangs until here, and the shared trophy arm (serveArm) lifts it (Kyrgios: his clip starts with both hands at the chest) */
(function (root) {
  const V = (s, f, z) => ({ s, f, z }), add = (a, b, k = 1) => V(a.s + b.s * k, a.f + b.f * k, a.z + b.z * k), sub = (a, b) => add(a, b, -1), dot = (a, b) => a.s * b.s + a.f * b.f + a.z * b.z, len = a => Math.hypot(a.s, a.f, a.z), unit = a => { const l = len(a) || 1e-9; return V(a.s / l, a.f / l, a.z / l); }, mix = (a, b, k) => add(a, sub(b, a), k), cross = (a, b) => V(a.f * b.z - a.z * b.f, a.z * b.s - a.s * b.z, a.s * b.f - a.f * b.s);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, D = Math.PI / 180, G = 9.81;
  const REST = 1.15, PART = -0.58, THIGH = -0.28, UP = 0.22, LEAVE = 112 * D, TOP = 168 * D, LOW = 8 * D, IN = 0.28;      // how long before the release the bounces end; the hands part; the hand is at the thigh; the arm is up; arm angles from hanging down
  const SEAT = 0.058, PALM = 0.0115, BALL = 0.033, OVER = 0.45, LONGEST = 1.06;      // where the ball lies: along the hand, over the palm (x H) and its radius (m); least height of the toss over the contact point (GAME-DESIGN, Ryan: "higher tosses")
  const bend = (a, b, l1, l2, pole) => { let d = sub(b, a), l = len(d) || 1e-6; const n = unit(d), L = cl(l, Math.abs(l1 - l2) * 1.002 + 1e-4, (l1 + l2) * 0.998), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), r = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = add(pole, n, -dot(pole, n)); if (len(p) < 1e-4) p = cross(n, V(1, 0, 0)); const k = add(add(a, n, x), unit(p), r), e = add(a, n, L); return { u: unit(sub(k, a)), f: unit(sub(e, k)) }; };
  const plane = (al, th) => ({ a: V(Math.sin(al) * Math.sin(th), Math.cos(al) * Math.sin(th), -Math.cos(th)), n: V(Math.sin(al) * Math.cos(th), Math.cos(al) * Math.cos(th), Math.sin(th)) });      // the straight arm, and the way it moves (the palm's way)
  const herm = (a, b, ma, mb, h, u) => { const w = 1 - u; return a * (1 + 2 * u) * w * w + b * (3 - 2 * u) * u * u + ma * h * u * w * w - mb * h * u * u * w; };
  const angle = (tau, rate) => (tau <= THIGH ? LOW : tau <= 0 ? herm(LOW, LEAVE, 0, rate, -THIGH, 1 + tau / -THIGH) : tau < UP ? herm(LEAVE, TOP, rate, 0, UP, tau / UP) : TOP);
  /* the hand bent back at the wrist: a little at rest, a plate under the ball, flung back as it lets go, straight again */
  const back = tau => (tau < 0 ? 8 + 14 * sm((tau + 0.22) / 0.2) : 22 + 14 * sm(tau / 0.07) - 30 * sm((tau - 0.09) / 0.28)) * D;
  const lay = (a, n, e) => ({ dn: add(V(a.s * Math.cos(e), a.f * Math.cos(e), a.z * Math.cos(e)), n, -Math.sin(e)), pm: add(V(n.s * Math.cos(e), n.f * Math.cos(e), n.z * Math.cos(e)), a, Math.sin(e)) });
  const seat = (w, h, H) => add(add(w, h.dn, SEAT * H), h.pm, PALM * H + BALL);
  const AT = { hi: V(0.16, 0.90, -0.40), lo: V(0.24, 0.76, -0.60) };      // the racket while the ball rests on it: toward the net and a little down; low = Federer (SEEN)

  function plan(c) {
    const d = sub(c.hit, c.sh); let al = Math.atan2(d.s, Math.max(0.05, d.f)); al = d.s < -0.2 ? -12 * D : cl(al, (c.al || 30) * D, 65 * D);      // the arm lifts between the net and the side he faces; Shelton's toss goes the other way (Ryan)
    const p = plane(al, LEAVE), z0 = seat(add(c.sh, p.a, c.L * 0.985), lay(p.a, p.n, back(0)), c.H).z, up = Math.max(0.3, c.hit.z - z0), v1 = Math.sqrt(2 * G * (up + OVER)), T = cl(c.own || 0, (v1 + Math.sqrt(v1 * v1 - 2 * G * up)) / G, LONGEST), v = up / T + G * T / 2;
    return { T, v, al, rate: cl(v / ((c.L * 0.985 + SEAT * c.H) * Math.sin(LEAVE)), 5, 11) };      // at the release the hand rises as fast as the ball
  }
  /* weights of this moment: in = from the bounces into the rest, part = from the rest to the thigh, out = tucked away before contact */
  const share = c => ({ in: sm((c.tau - c.tb) / IN), part: sm((c.tau - PART) / (THIGH - PART)), out: sm((c.tau - c.tc + 0.20) / 0.13) });
  const meet = k => sm((k - 0.45) / 0.55);      // the racket swings in to the ball hand when that hand is already on its own side of the strings, so they meet and never cross
  const edge = z => sm((0.62 - z) / 0.10);      // 1 = the racket hand hangs by the legs (its height in H)
  const restU = c => unit(c.low ? AT.lo : AT.hi);
  function arms(W, c) {
    const hit = c.lefty ? "left" : "right", toss = c.lefty ? "right" : "left", H = c.H, L = p => V(p.x * c.h, p.y * c.f, p.z), put = (n, v) => { W[n] = Object.assign(W[n] || {}, { x: v.s * c.h, y: v.f * c.f, z: v.z }); }, J = n => L(W[n]);
    if (!W[toss + "Shoulder"] || !W[hit + "Shoulder"] || !W[toss + "Wrist"] || !W[hit + "Wrist"] || c.tau < c.tb) return W;
    const k = share(c), P = mix(J(hit + "Hip"), J(toss + "Hip"), 0.5), set = (n, u, f, l1, l2) => { const e = add(J(n + "Shoulder"), u, l1), w = add(e, f, l2); put(n + "Elbow", e); put(n + "Wrist", w); put(n + "Hand", add(w, f, 0.05 * H)); if (W[n + "Index"]) put(n + "Index", add(w, f, 0.05 * H)); }, was = n => ({ u: unit(sub(J(n + "Elbow"), J(n + "Shoulder"))), f: unit(sub(J(n + "Wrist"), J(n + "Elbow"))) });
    /* THE RACKET HAND: in front of the belly, then it falls and joins his own swing */
    const sr = J(hit + "Shoulder"), r0 = was(hit), g = V(P.s + 0.13 * H, P.f + 0.03 * H, (c.low ? 0.50 : 0.55) * H), A = bend(sr, g, c.L1, c.L2, V(-0.25, -0.8, -0.5)), rw = add(add(sr, A.u, c.L1), A.f, c.L2);
    const late = c.late || 0; if (c.tau < late) { const fall = sm((c.tau - PART) / 0.24), own = late ? sm((c.tau - late + 0.2) / 0.2) : sm((c.tau + 0.36) / 0.34), round = (a, b, x) => add(mix(a, b, x), V(0.55, -0.8, 0), 2.4 * x * (1 - x) * cl(-dot(unit(a), unit(b)), 0, 1)), go = (a, hang, o) => unit(mix(o, round(mix(a, hang, fall), o, own), k.in)); /* round: from hanging to raised goes out and back, never through the middle */ set(hit, go(A.u, V(0.12, -0.10, -0.98), r0.u), go(A.f, V(0.16, 0.10, -0.97), r0.f), c.L1, c.L2); }
    /* the low racket hand hangs outside his knees, never between them (Dec 31: Nakashima's and Shelton's rackets went through a leg) */
    if (W[hit + "Knee"] && W[toss + "Knee"]) { const w = J(hit + "Wrist"), m = Math.max(...[hit, toss].map(n => J(n + "Knee").s)) + 0.055 * H - w.s, k1 = edge(w.z / H) * k.in * (1 - sm((c.tau - 0.05) / 0.3)); if (m > 0 && k1 > 0) { const q = bend(sr, add(w, V(1, 0, 0), m * k1), c.L1, c.L2, sub(J(hit + "Elbow"), sr)); set(hit, q.u, q.f, c.L1, c.L2); } }
    /* THE BALL HAND */
    const st = J(toss + "Shoulder"), t0 = was(toss), U = restU(c), q = add(add(rw, A.f, 0.045 * H), U, 0.30), ball = add(q, V(-(BALL + 0.012), 0, 0)), dn = unit(sub(ball, st)), pm = unit(add(V(0.75, 0, 0.65), dn, -dot(V(0.75, 0, 0.65), dn)));
    const B = bend(st, add(add(ball, dn, -SEAT * H), pm, -(PALM * H + BALL)), c.L1, c.L2, V(-0.35, 0.45, -0.8)), th = angle(c.tau, c.rate), p = plane(c.al, th), R = bend(st, add(st, p.a, (c.L1 + c.L2) * (0.965 + 0.022 * sm((c.tau - THIGH) / 0.2))), c.L1, c.L2, V(-p.n.s, -p.n.f, -p.n.z));
    let u = unit(mix(B.u, R.u, k.part)), f = unit(mix(B.f, R.f, k.part)); if (k.in < 1) { u = unit(mix(t0.u, u, k.in)); f = unit(add(mix(t0.f, f, k.in), V(-0.45, 0, 0.25), 2.4 * k.in * (1 - k.in))); }
    if (k.out > 0) { if (c.tau > c.tc - 0.02) return W;      // serve-form.js has the tucked arm from here
      const S = sub(sr, st), T = sub(mix(sr, st, 0.5), P), up = unit(T), o = unit(add(S, up, -dot(S, up))), fr = cross(up, o), out = v => add(add(V(-o.s * v.s, -o.f * v.s, -o.z * v.s), fr, v.f), up, v.z), [ou, of] = c.off; u = unit(mix(u, out(ou), k.out)); f = unit(mix(f, out(of), k.out)); }
    set(toss, u, f, c.L1, c.L2); return W;
  }
  /* the bouncing hand: out toward the net and down, cocked up a little to meet the ball, then a flick of the wrist that pushes it down. c.beat = { u: bounces done so far (a share of the next one counts), n: how many, w } (GAME-DESIGN) */
  const flick = (fore, b) => { let a = 0.25; for (let k = 0; k < b.n; k++) a += Math.exp(-((b.u - k - 0.05) ** 2) / 0.0098) - 0.35 * Math.exp(-((b.u - k - 0.93) ** 2) / 0.0072); return unit(mix(fore, unit(mix(V(0.2 * Math.cos(a), 0.98 * Math.cos(a), -Math.sin(a)), fore, 0.4)), b.w)); };
  /* THE HAND: which way it points (dn), where the palm looks (pm), how far the fingers are closed, and how much of it is asked for (w). fore = his forearm */
  function hand(fore, c) {
    const k = share(c), d = V(Math.sin(c.al), Math.cos(c.al), 0), n0 = add(V(-fore.z * d.s, -fore.z * d.f, 0), V(0, 0, 1), dot(fore, d)), n = unit(add(n0, fore, -dot(n0, fore))), lift = lay(fore, n, back(c.tau)), rest = V(0.75, 0, 0.65), busy = 1 - k.in, a = c.beat ? flick(fore, c.beat) : fore;
    const dn = unit(mix(lift.dn, a, busy)), flat = v => unit(add(v, dn, -dot(v, dn))), p1 = flat(mix(rest, lift.pm, k.part)), p0 = flat(V(0, -1, -1)), turn = sm((c.tau - c.tb + 0.04) / 0.46), by = cross(dn, p0), a0 = Math.atan2(dot(p1, by), dot(p0, p1)), ang = (a0 > 1.6 ? a0 - 2 * Math.PI : a0) * turn, pm = add(V(p0.s * Math.cos(ang), p0.f * Math.cos(ang), p0.z * Math.cos(ang)), by, Math.sin(ang));      // he turns the caught ball over, round the line of the hand, thumb outward; the bouncing palm looks back when the hand hangs and down when it points at the net, so it is never undefined
    const curl = c.tau < c.tb ? 0.30 : c.tau < 0 ? 0.30 + 0.20 * k.in - 0.12 * sm((c.tau + 0.03) / 0.03) : 0.38 - 0.34 * sm(c.tau / 0.06) + 0.22 * sm((c.tau - 0.14) / 0.35) + 0.20 * k.out;
    return { dn, pm, curl, w: 1 - k.out };
  }
  root.TossArm = { plan, arms, hand, seat, share, restU, meet, edge, REST, PART, angle };
})(typeof window !== "undefined" ? window : globalThis);

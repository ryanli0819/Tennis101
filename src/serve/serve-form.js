/* SERVE FORM (Ryan, Dec 19: "the feet point the opposite way ... everyone's serve like the videos, joints clear, no twists").
   The serve clips are flat: filmed from behind, with no depth. So the toes pointed exactly left or right, whichever side the tracking noise
   chose (Federer's feet stood 170 degrees from where his hips faced), hips swung past human turns, and nobody leaned into the court or
   followed through. This puts the missing depth back. What stays his own: the timing, the sideways shape, the knee bend, the toss arm, the
   racket arm up to contact, and the contact point itself (never moved: the toss and the ball are solved for it).
   Looks only: no speed, reach or aim.

   Local frame: s = toward his hitting side, f = toward the net, z = up. A yaw of 0 faces the net, + faces his hitting side.
   Directions: front foot toward the net post on the hitting side, back foot along the baseline: SOURCED (redbull.com/int-en/how-to-serve-in-tennis).
   Toss arm up until the racket drops, hand still at head height 0.05 s after contact, landing on the front foot with the back leg
   kicking up behind: SEEN on film (nadal, shelton, sinner, ruud style.json). Amounts in degrees and fractions of height: ESTIMATED / GAME-DESIGN.

   ServeForm.apply(W, { id, lefty, H, ankleZ, t, trophy, air, kind, h, f, kick, profile })   changes the joints of W in place
     t = seconds from contact; trophy = the same for the trophy (< 0); air = flight time after contact; h, f = signs of his hitting side (x) and the net (y);
     body = StrokeChain.bodyOf(id) (his bones, fractions of height); mem = an object kept for this serve */
(function (root) {
  const D = Math.PI / 180, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const V = (s, f, z) => ({ s, f, z }), add = (a, b, k = 1) => V(a.s + b.s * k, a.f + b.f * k, a.z + b.z * k), sub = (a, b) => add(a, b, -1), dot = (a, b) => a.s * b.s + a.f * b.f + a.z * b.z;
  const len = a => Math.hypot(a.s, a.f, a.z), unit = a => { const l = len(a) || 1e-9; return V(a.s / l, a.f / l, a.z / l); }, mix = (a, b, u) => V(a.s + (b.s - a.s) * u, a.f + (b.f - a.f) * u, a.z + (b.z - a.z) * u);
  const cross = (a, b) => V(a.f * b.z - a.z * b.f, a.z * b.s - a.s * b.z, a.s * b.f - a.f * b.s);
  /*            routine release trophy  drop contact  +0.10  +0.22  +0.40  +0.80 */
  const KEY = {
    hip:       [   85,    85,    85,    52,    16,     2,    -8,   -16,   -16 ],      // where the hips face
    hipTol:    [   16,    16,    16,    16,    10,    10,    12,    12,    12 ],      // his own clip moves inside this
    chest:     [   90,    98,   104,    62,     8,   -18,   -36,   -42,   -38 ],
    chestTol:  [   14,    14,    14,    14,     8,    10,    12,    12,    12 ],
    lean:      [    3,     0,   -14,    -5,    13,    26,    36,    32,    22 ],      // trunk toward the net
    push:      [    0,  0.01, 0.045, 0.055, 0.060, 0.055,  0.04,  0.02,     0 ],      // hips ahead of the feet (x H): the bow at the trophy
    front:     [   45,    45,    45,    32,    15,     8,     5,     5,     5 ],      // foot yaw
    back:      [   92,    92,    88,    62,    35,    18,    12,    10,    10 ],
    frontF:    [ 0.14,  0.14,  0.14,  0.13,  0.09,  0.12,  0.15,  0.14,  0.12 ],      // ankle along the court from the hips' rest place (x H)
    backF:     [-0.12, -0.12, -0.12, -0.12, -0.15, -0.18, -0.16, -0.14, -0.12 ],
  };
  /* arms after contact, in the chest's frame [out to its own side, forward, up]: [seconds, upper arm, forearm] */
  /* the racket arm: SEEN from behind on youtube mfUsemACgsk 17.2-26 s (Zverev, 0.020 s of play for each second): the hand stays above the shoulder until +0.11 s,
     goes OUT to his side with the elbow high while the racket turns over, and only then falls (Dec 22: it was level after 0.065 s and went straight ahead). Angles ESTIMATED. */
  const HIT = [[0.0, [0.30, 0.25, 0.92], [0.05, 0.25, 0.97]], [0.036, [0.45, 0.42, 0.79], [0.28, 0.50, 0.82]], [0.076, [0.64, 0.56, 0.52], [0.50, 0.70, 0.50]], [0.106, [0.70, 0.64, 0.30], [0.52, 0.84, 0.10]], [0.138, [0.68, 0.72, 0.06], [0.32, 0.76, -0.56]], [0.180, [0.52, 0.80, -0.30], [0.00, 0.68, -0.74]], [0.250, [0.10, 0.82, -0.56], [-0.50, 0.58, -0.64]], [0.360, [-0.22, 0.68, -0.70], [-0.82, 0.32, -0.47]], [0.72, [-0.05, 0.42, -0.90], [-0.66, 0.66, -0.36]]];
  const OFF = [[-0.16, [0.30, 0.40, 0.40], [-0.20, 0.50, 0.70]], [-0.02, [0.34, 0.28, -0.88], [-0.58, 0.74, 0.22]], [0.20, [0.50, -0.10, -0.86], [-0.20, 0.72, -0.30]], [0.70, [0.34, 0.00, -0.94], [0.05, 0.55, -0.80]]];
  /* One flowing line through the keys (Ryan, Dec 21: "make the serves more smooth"). Every key used to be eased in AND out, so hips, chest, lean and arms
     slowed to a stop at each one and started again. Now a key is passed at speed; it only stops where the motion really turns round. */
  const flow = (v, T, n, t) => { if (t <= T(0)) return v(0); if (t >= T(n)) return v(n); let k = 0; while (t > T(k + 1)) k++; const h = T(k + 1) - T(k), u = (t - T(k)) / h, w = 1 - u;
    const m = j => { if (j <= 0 || j >= n) return 0; const h0 = T(j) - T(j - 1), h1 = T(j + 1) - T(j), a = (v(j) - v(j - 1)) / h0, b = (v(j + 1) - v(j)) / h1; return (a * h1 + b * h0) / (h0 + h1); };
    let m0 = m(k), m1 = m(k + 1); const d = (v(k + 1) - v(k)) / h, lim = 3 * Math.abs(d); if (m0 * d <= 0) m0 = 0; if (m1 * d <= 0) m1 = 0; m0 = cl(m0, -lim, lim); m1 = cl(m1, -lim, lim);      // no overshoot past a key
    return v(k) * (1 + 2 * u) * w * w + v(k + 1) * (3 - 2 * u) * u * u + m0 * h * u * w * w - m1 * h * u * u * w; };
  const at = (A, K, t) => flow(k => A[k], k => K[k], K.length - 1, t);
  const arm = (A, t) => { const m = j => unit(V(...[0, 1, 2].map(q => flow(k => A[k][j][q], k => A[k][0], A.length - 1, t)))); return [m(1), m(2)]; };
  const near = (v, c, tol) => { let d = Math.atan2(Math.sin(v - c), Math.cos(v - c)) / (tol || 1e-6); return c + tol * Math.tanh(d); };      // his own angle, eased into the human range
  /* orthonormal frame of the chest: o = toward the hitting shoulder, u = up the trunk, f = front */
  const frame = (line, trunk) => { const u = unit(trunk), o = unit(add(line, u, -dot(line, u))), f = cross(u, o); return { o, u, f }; };
  const into = (F, v) => V(dot(v, F.o), dot(v, F.f), dot(v, F.u)), out = (F, c) => add(add(V(F.o.s * c.s, F.o.f * c.s, F.o.z * c.s), F.f, c.f), F.u, c.z);
  /* two bones from a to b: moved closer if out of reach, and never closer than the folded arm (Dec 20: Paul's arm stretched 26 % for a frame) */
  const bend = (a, b, l1, l2, pole) => { let d = sub(b, a), L = len(d) || 1e-6; const M = (l1 + l2) * 0.998, m0 = Math.abs(l1 - l2) * 1.002 + 1e-4, n = unit(d); if (L > M) { L = M; b = add(a, n, M); } else if (L < m0) { L = m0; b = add(a, n, m0); } const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), r = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = add(pole, n, -dot(pole, n)); if (len(p) < 1e-4) p = cross(n, V(1, 0, 0)); return { k: add(add(a, n, x), unit(p), r), e: b }; };

  /* FROM FILM (Ryan, Dec 19: "refine roger's second serve, augsslime's first and second, djokovic's first and second, and alcaraz's").
     Times are SEEN frame by frame, then put on real time from each video's slow-motion factor (factor ESTIMATED except Federer's 240 fps):
       federer 2nd  youtube v-trNvBmFyE 15-26 s (240 fps, side view): feet apart all the way, off the court 0.08 s before contact, down 0.26 s after
       auger-aliassime  TXLUoG7qVeo 5.2-8.6 s and 36.2-39.6 s (both serves, side view): feet together from the toss, deep squat, back leg level then straight up
       djokovic  k5L2ZpzCNjo 32.2-35.6 s and 43.8-49.8 s (front and back view): back foot drawn half way up, long bow, back leg level behind him
       alcaraz  R2Ukue3bLGE 12.2-13.9 s (side view): wide stance, back foot drawn up to the front foot, deep squat, back heel above his hips on landing
     Ryan, Dec 20 ("fix these first according to the film"), all side or back views in slow motion (factor ESTIMATED 4-6x):
       alcaraz  yeKa6zTxh_c 10.5-15.1 s and 24-30 s: a long, low trophy with the feet together, a high jump, lands on the left foot, right leg flung up behind
       zverev   pg_dxIvJRZo 84-96 s: feet together (pinpoint), deep knee bend, a big jump, back leg level behind him, folds far over the front leg
       cobolli  XewX3v0Ku6o 17-27.5 s: feet close along the court from the start, deep knees, long in the air, back leg kicked level behind, folds forward
       shelton  6SqAvIqny3I 4.5-10.2 s (left-handed): deep knees, a high toss, a big jump, lands on the right foot, left leg level behind him;
                toss to his right and behind, and he jumps toward it (Ryan's words; the side view only shows the ball above and behind his head)
     medvedev (Ryan, Dec 21) his recording of the 2022 Cincinnati match, r136.0-137.9 s (contact 137.24) and r129.0-130.6, real speed, from behind; the same
              in 8 more from the net side: pinpoint, back foot up 0.8-0.5 s before contact, knees at their lowest 0.35 s before, up at -0.11, down on the left foot
              at +0.26, trunk folded nearly level, right shoe up at hip height 0.35-0.47 s after (times SEEN, heights ESTIMATED)
     aim = [lat, fwd] of the hitting arm at contact (lat + = racket side), drift = hips toward lat in the air (x H): Shelton only, GAME-DESIGN from Ryan.
     off / land = seconds from contact; back = [start, gathered] back ankle along the court, gather = when; squat = lowest hips; kick = back ankle level
     behind him, fold = its highest point. Fractions of height, by eye: ESTIMATED. In the air the hips follow gravity. */
  /* load = the hitting arm before the drop, in the chest's frame like HIT. LOW: the racket hangs, then stays level at his waist until 0.6 s before
     contact and only stands up beside the head at -0.32 (medvedev r136.45-136.92, SEEN; the racket carries on the line of the forearm) */
  const LOW = [[-0.95, [0.22, -0.05, -0.97], [0.10, 0.72, -0.68]], [-0.65, [0.34, -0.25, -0.90], [0.05, 0.98, 0.10]], [-0.47, [0.55, -0.45, -0.70], [-0.05, 0.80, 0.60]], [-0.30, [0.82, -0.35, -0.25], [0.10, 0.30, 0.94]]];
  const FED = { off: -0.085, land: 0.25, side: [0.18, 0.18], back: [-0.11, -0.11], gather: [-0.6, -0.4], squat: 0.46, kick: 0.47, fold: 0.50 }, FAA = { side: [0.30, 0.05], off: -0.14, land: 0.16, back: [-0.06, 0.08], gather: [-1.15, -0.80], squat: 0.42, kick: 0.53, fold: 0.70 },
    NOV = { side: [0.16, 0.13], off: -0.12, land: 0.17, back: [-0.12, -0.01], gather: [-0.55, -0.30], squat: 0.435, kick: 0.46, fold: 0.52 }, CAR = { side: [0.235, 0.01], off: -0.15, land: 0.24, back: [-0.05, 0.065], gather: [-0.95, -0.62], squat: 0.40, kick: 0.56, fold: 0.66 },
    ZV = { side: [0.22, -0.05], off: -0.15, land: 0.24, back: [-0.19, 0.075], gather: [-1.0, -0.72], squat: 0.40, kick: 0.53, fold: 0.70 }, COB = { side: [0.20, 0.20], off: -0.14, land: 0.23, back: [0.05, 0.05], gather: [-0.9, -0.62], squat: 0.41, kick: 0.52, fold: 0.68 },
    MED = { side: [0.19, -0.065], off: -0.11, land: 0.26, back: [-0.12, 0.09], gather: [-0.80, -0.50], squat: 0.44, kick: 0.48, fold: 0.53, load: LOW },
    SHE = { side: [0.235, -0.05], off: -0.16, land: 0.25, back: [-0.145, 0.06], gather: [-0.8, -0.55], squat: 0.41, kick: 0.52, fold: 0.60, aim: [-0.10, -0.03], drift: -0.05 };
  /* THE DISTANCE BETWEEN THE FEET (Ryan, Dec 21), front ankle to back ankle, for the pros who had no row. back + side = where the back ankle stands, start and
     gathered (x H); platform = the back foot never moves, pinpoint = it is drawn up. Which of the two, and when: SEEN in slow motion on youtube; the amounts are
     read off the pictures and corrected for the camera's angle by eye: ESTIMATED. side: 16-26 cm across the court in 14 juniors (PMC8297898, abstract only).
       federer 1st  WsQ0ghZg5FE 5-21.9 s, side: platform, 0.31 H apart to the end | jodar jNnhYeRfyYo 24-39 s, side: platform, 0.27-0.32 H
       paul 8nrSUyzFFEc 22-42.6 s, front quarter: platform, narrower, 0.2 H | nakashima QCgumTftWp0 2.6-6.5 s, front quarter: platform, 0.21-0.24 H
       sinner ZU0tVNMI1qo 37-46.8 s, from the net: platform, wide across | tien w_C7WCf0Q2Y 289-299 s, from the net (left-handed): platform
       tiafoe DnjZqPocLeM 14-32 s, from behind: platform, close, back heel rises early | nadal 4ulUCZqvvV8 156-173.5 s, side: pinpoint, 0.30 H, then 0.09 H from 166.5
       lehecka Nd8hqaYvcQc 47.5-61.9 s: pinpoint, shoes touch from 54 | mensik mahQKAR-uAY 8-21 s: pinpoint, together by 14.7
       de minaur 2TUIxZtAWnM 9-29 s, from behind: pinpoint, drawn up at 17-18.5 | fritz y03GdaSvz_w 5-24.6 s: close from the start, touching from 13
       davidovich fokina VGGNcvuFjJo 10-30 s, from behind: pinpoint, 20.5-22 | fils khSXwL4Rg7U 197.2-198.9 s (real speed): pinpoint
       kyrgios HrNRY1sMCmU 0-1.8 s (real speed), from behind: pinpoint
     Ryan, Dec 21 ("spread wide, like a reverse V"), seen again: cobolli XewX3v0Ku6o 10-20.5 s: platform, 0.2 H apart ACROSS the court, neither foot moves;
       djokovic k5L2ZpzCNjo 32.2-34.6 and 43.8-47.4 s: 0.16 H across, still apart after the back foot is drawn up. 
     MEASURED on the court lines (Ryan, Dec 22: "check the film for Federer and the other five too"): views from behind, the known court turned into metres through
       the picture (a ground map), two serves each, +-0.03 H. Gap across / along the court when set -> gathered (minus = the back foot ends on the racket side):
       auger-aliassime Bdmb1ZOSQa8 41, 44.7, 50.5, 53 s: 0.30 / 0.20 -> 0.05 / 0.06 | medvedev IRZzrTfUfwA 5, 9, 24, 28.5 s: 0.19 / 0.26 -> -0.065 / 0.03
       alcaraz fhn2ANDE4kA 66, 69, 92.5, 97 s: 0.235 / 0.19 -> 0.01 / 0.075 | zverev 182, 185, 203, 206 s: 0.22 / 0.33 -> -0.05 / 0.065
       shelton 300, 302.4, 319, 321.6 s: 0.235 / 0.285 -> -0.05 / 0.08 | federer rm6vICEi1t0 10-17 and 50-58.5 s, from the side at his back: platform, 0.18 / 0.22,
       scaled by his height and the tramlines (rougher, +-0.05); 0.25 along is used, between this and the 0.31 above. */
  const row = (kind, back, side, off, land, squat, kick, fold, gather) => ({ kind, back, side, off, land, squat, kick, fold, gather: gather || [-0.6, -0.4] });
  const FE1 = row("platform", [-0.11, -0.11], [0.18, 0.18], -0.09, 0.23, 0.46, 0.47, 0.50), JOD = row("platform", [-0.13, -0.15], [0.07, 0.07], -0.11, 0.22, 0.42, 0.45, 0.50), PAU = row("platform", [-0.10, -0.10], [0.08, 0.08], -0.13, 0.22, 0.43, 0.42, 0.48),
    NAK = row("platform", [-0.10, -0.11], [0.08, 0.08], -0.10, 0.18, 0.45, 0.48, 0.50), SIN = row("platform", [-0.12, -0.11], [0.13, 0.13], -0.12, 0.22, 0.43, 0.50, 0.62), TIE = row("platform", [-0.08, -0.08], [0.11, 0.10], -0.10, 0.20, 0.43, 0.53, 0.68),
    TIA = row("platform", [-0.06, -0.05], [0.10, 0.10], -0.11, 0.22, 0.42, 0.38, 0.42), NAD = row("pinpoint", [-0.16, 0.05], [0.08, 0.05], -0.13, 0.19, 0.42, 0.30, 0.36, [-0.94, -0.66]), LEH = row("pinpoint", [-0.07, 0.07], [0.09, 0.05], -0.14, 0.20, 0.42, 0.42, 0.48, [-1.10, -0.80]),
    MEN = row("pinpoint", [-0.14, 0.04], [0.09, 0.05], -0.13, 0.18, 0.40, 0.48, 0.50, [-0.68, -0.42]), DEM = row("pinpoint", [-0.14, 0.06], [0.12, 0.05], -0.12, 0.22, 0.45, 0.46, 0.50, [-0.72, -0.50]), FRI = row("pinpoint", [0.0, 0.06], [0.07, 0.05], -0.15, 0.18, 0.42, 0.50, 0.55, [-1.0, -0.75]),
    DAV = row("pinpoint", [-0.13, 0.06], [0.10, 0.05], -0.16, 0.23, 0.43, 0.36, 0.40, [-0.85, -0.60]), FIL = row("pinpoint", [-0.14, 0.05], [0.09, 0.05], -0.11, 0.20, 0.42, 0.48, 0.52, [-0.68, -0.40]), KYR = row("pinpoint", [-0.14, 0.04], [0.10, 0.05], -0.12, 0.22, 0.44, 0.52, 0.64, [-0.65, -0.38]); KYR.up = [-0.66, -0.36];      // up = his toss arm rises then and stays straight up (SEEN at 1.0 s; the clips read it as never above the shoulder)
  const both = q => ({ first: q, second: q });
  const FILM = { federer: { first: FE1, second: FED }, jodar: both(JOD), paul: both(PAU), nakashima: both(NAK), sinner: both(SIN), tien: both(TIE), tiafoe: both(TIA), nadal: both(NAD), lehecka: both(LEH), mensik: both(MEN), "de-minaur": both(DEM), fritz: both(FRI), "davidovich-fokina": both(DAV), fils: both(FIL), kyrgios: both(KYR), "auger-aliassime": { first: FAA, second: FAA }, djokovic: { first: NOV, second: NOV }, alcaraz: { first: CAR, second: CAR },
    zverev: { first: ZV, second: ZV }, cobolli: { first: COB, second: COB }, shelton: { first: SHE, second: SHE }, medvedev: { first: MED, second: MED } };
  const FRONT = 0.14, LEAP = 0.20, GO = FRONT + LEAP + 0.06, END = 0.66;      // front ankle at the start, how far in he lands, where his hips end up (x H), when he is back on two feet (s)
  const SIDE = [0.05, 0.05], wideOf = (Q, t) => { const w = Q.side || SIDE; return w[0] + (w[1] - w[0]) * sm((t - Q.gather[0]) / (Q.gather[1] - Q.gather[0])); };      // front ankle to back ankle across the court; the front foot never moves
  const film = (id, role) => (FILM[id] && FILM[id][role]) || null;
  /* a smooth line through [time, value, slope?]: no overshoot where the slope is not given */
  const path = (K, t) => { const n = K.length - 1; if (t <= K[0][0]) return K[0][1]; if (t >= K[n][0]) return K[n][1]; let k = 0; while (t > K[k + 1][0]) k++;
    const sl = j => (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]), m = j => { if (K[j][2] != null) return K[j][2]; if (!j || j === n) return 0; const a = sl(j - 1), b = sl(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    const h = K[k + 1][0] - K[k][0], u = (t - K[k][0]) / h, v = 1 - u; return K[k][1] * (1 + 2 * u) * v * v + K[k + 1][1] * (3 - 2 * u) * u * u + m(k) * h * u * v * v - m(k + 1) * h * u * u * v; };
  /* hips (f, z) and ankles of this moment, along the court from where he stood (x H) */
  function legsOf(Q, t, H, az) { if (!Q.k || Q.H !== H) { const F = Q.land - Q.off, g = 9.81 / H, z0 = 0.565, z1 = 0.50, v0 = (z1 - z0) / F + g * F / 2, L = FRONT + LEAP, mid = (FRONT + Q.back[1]) / 2, o = Q.off, l = Q.land; Q.H = H;
      Q.k = { hz: [[-0.95, 0.52], [-0.70, 0.51], [-0.36, Q.squat], [o, z0, v0]], fly: [z0, v0, g], dn: [[l, z1, v0 - g * F], [l + 0.12, 0.465], [END, 0.505]],
        hf: [[Q.gather[0], 0], [-0.36, mid + 0.05], [o, FRONT + 0.035], [0, FRONT + 0.035 + (LEAP - 0.105) * -o / F], [l, L - 0.07], [END, GO]],
        ff: [[o, FRONT], [l, L]], fz: [[o - 0.12, 0], [o, 0.05], [0, Math.max(0.10, 0.05 + v0 * -o - g * o * o / 2)], [l, 0]],
        bf: [[Q.gather[0], Q.back[0]], [Q.gather[1], Q.back[1]], [o, Q.back[1] + 0.02], [0, FRONT - 0.07], [l, L - 0.40], [l + 0.09, L - 0.46], [l + 0.20, L - 0.36 + (Q.fold > 0.6 ? 0.08 : 0)], [l + 0.31, L - 0.18], [END, GO - 0.04]],
        bz: [[Q.gather[0], 0], [(Q.gather[0] + Q.gather[1]) / 2, Math.min(0.02, 0.1 * (Q.back[1] - Q.back[0]))], [Q.gather[1], 0], [-0.34, 0.01], [o, 0.06], [0, 0.13], [l, Q.kick - 0.12], [l + 0.09, Q.kick], [l + 0.20, Q.fold - az], [l + 0.33, 0.20], [END, 0.01]] }; }
    const K = Q.k, u = t - Q.off; return { hf: path(K.hf, t), hz: t < Q.off ? path(K.hz, t) : t < Q.land ? K.fly[0] + K.fly[1] * u - K.fly[2] * u * u / 2 : path(K.dn, t), ff: path(K.ff, t), fz: path(K.fz, t), bf: path(K.bf, t), bz: path(K.bz, t) }; }

  function apply(W, c) {
    const hit = c.lefty ? "left" : "right", off = c.lefty ? "right" : "left", H = c.H, t = c.t; if (!W[hit + "Hip"] || !W[off + "Hip"] || !W[hit + "Shoulder"] || !W[off + "Shoulder"]) return W;
    const cx = (W[hit + "Hip"].x + W[off + "Hip"].x) / 2, cy = (W[hit + "Hip"].y + W[off + "Hip"].y) / 2, L = p => V((p.x - cx) * c.h, (p.y - cy) * c.f, p.z), set = (n, v) => { const p = W[n]; if (p) { p.x = cx + v.s * c.h; p.y = cy + v.f * c.f; p.z = v.z; } else W[n] = { x: cx + v.s * c.h, y: cy + v.f * c.f, z: v.z }; };
    const J = {}; for (const n in W) if (W[n] && typeof W[n].x === "number" && typeof W[n].z === "number" && n[0] !== "_") J[n] = L(W[n]);
    const Q = film(c.id, c.role), G = Q && legsOf(Q, t, H, c.ankleZ / H), tr = Math.min(c.trophy, -0.24), K = [tr - 1.1, tr - 0.35, tr, Math.max(-0.13, tr * 0.5), 0, 0.10, 0.22, 0.40, 0.80], g = n => at(KEY[n], K, t), mid = (a, b) => mix(J[a], J[b], 0.5);
    const hy = (a, b) => { const d = sub(J[a], J[b]); return Math.atan2(-d.f, d.s); }, pro = c.profile ? 1 : 0, hipY = near(hy(hit + "Hip", off + "Hip"), (pro ? 88 : g("hip")) * D, g("hipTol") * D), chY = near(hy(hit + "Shoulder", off + "Shoulder"), (pro ? 92 : g("chest")) * D, g("chestTol") * D);
    /* ON THE COURT until he pushes off: some clips read a whole body too high long before the jump */
    { const fly = Math.max(0, Math.min(J[hit + "Ankle"].z, J[off + "Ankle"].z) - c.ankleZ) * (1 - sm((t + 0.30) / 0.14)); if (fly > 0 && t < 0) for (const n in J) J[n] = V(J[n].s, J[n].f, J[n].z - fly); }
    /* TRUNK: its sideways lean is his own, the lean toward the net comes from the keys */
    const P0 = mid(hit + "Hip", off + "Hip"), C0 = mid(hit + "Shoulder", off + "Shoulder"), T0 = sub(C0, P0), Lt = c.body.trunk * H, sd = cl(T0.s / len(T0), -0.5, 0.5), kick = c.kind === "kick" ? 1 - sm((t - 0.02) / 0.1) : 0, ln = (g("lean") * (Q && t > 0.05 ? 1 + 0.28 * sm((t - 0.05) / 0.15) : 1) - 7 * kick * sm((t - tr + 0.3) / 0.3)) * D;
    /* bending over the ball: a trunk the flat clip shows too short is really leaning toward the camera's blind axis, the way he faces */
    const early = 1 - sm((t - tr + 0.75) / 0.4), bow = Math.acos(cl(len(T0) / Lt, 0.78, 1)) * 0.85 * early, uz = Math.sqrt(1 - sd * sd), air = Q && Q.drift ? Q.drift * H * sm((t - Q.off) / 0.2) * (1 - sm((t - Q.land) / 0.3)) : 0, P = Q ? V(air - 0.45 * (wideOf(Q, t) - (Q.side || SIDE)[1]) * H, G.hf * H - c.fwd, P0.z + (G.hz * H - P0.z) * sm((t + 1.0) / 0.35)) : add(P0, V(0, g("push") * H, 0)), T1 = V(sd * Lt, Math.sin(ln) * uz * Lt, Math.cos(ln) * uz * Lt), T = add(V(T1.s * Math.cos(bow), T1.f * Math.cos(bow), T1.z * Math.cos(bow)), V(Math.sin(chY), Math.cos(chY), 0), Math.sin(bow) * Lt);
    const S0 = sub(J[hit + "Shoulder"], J[off + "Shoulder"]), Ls = len(S0), tz = cl(S0.z / Ls, -0.55, 0.55), cz = Math.sqrt(1 - tz * tz), S = V(Math.cos(chY) * cz * Ls, -Math.sin(chY) * cz * Ls, tz * Ls), hold = t < 0 ? sm((t + 0.16) / 0.13) : 1 - sm((t - 0.01) / 0.06), AL = [c.body.upperArm * H, c.body.forearm * H];
    /* REACH: where the new lean would leave his hand short of the contact point, the whole body goes with it (he is in the air) */
    if (!Q && J[hit + "Wrist"] && t > -0.2) { const w0 = J[hit + "Wrist"], sh = add(add(P, T), S, 0.5), d = V(w0.s - sh.s, 0.10 * H, w0.z - sh.z), over = len(d) - (AL[0] + AL[1]) * 0.985, k = t < 0 ? sm((t + 0.2) / 0.2) : 1 - sm(t / 0.14); if (over > 0) { const u = unit(V(d.s, 0, d.z)); P.s += u.s * over * 1.08 * k; P.z += u.z * over * 1.08 * k; } }
    /* LEGS first: the hips may have to sink so both feet reach */
    const hw = len(sub(J[hit + "Hip"], J[off + "Hip"])) / 2, hd = V(Math.cos(hipY), -Math.sin(hipY), 0), leg = [c.body.thigh * H, c.body.shank * H], LG = { [hit]: leg, [off]: leg }, A = {};
    /* a planted foot stays put: the tracker's drift is taken out until he pushes off; only a real step (more than the leash) moves it */
    { const M = c.mem, free = sm((t + 0.34) / 0.14); if (M.t == null || t < M.t || t - M.t > 0.3) { M[hit] = null; M[off] = null; } M.t = t; for (const [n, lash] of [[off, 0.11], [hit, 0.06]]) { const a = J[n + "Ankle"], x = cx * c.h + a.s; if (M[n] == null) M[n] = x; M[n] = cl(M[n], x - lash * H, x + lash * H); a.s += (M[n] - x) * (1 - free); if (free >= 1) M[n] = x; } }
    const land = sm((t - 0.35 * c.air) / Math.max(0.05, 0.65 * c.air)); A[off] = V(J[off + "Ankle"].s, g("frontF") * H, Math.max(c.ankleZ, J[off + "Ankle"].z + (c.ankleZ - J[off + "Ankle"].z) * land)); A[hit] = V(J[hit + "Ankle"].s, g("backF") * H, Math.max(c.ankleZ, J[hit + "Ankle"].z));
    if (Q) { const lf = 0.4 * (Q.side || SIDE)[1], lb = lf - wideOf(Q, t), up = sm((t - Q.off) / 0.25); A[off] = V((lf + (-0.04 - lf) * up) * H + air, G.ff * H - c.fwd, c.ankleZ + G.fz * H); A[hit] = V((lb + (0.06 - lb) * sm((t - Q.off) / 0.3)) * H + air, G.bf * H - c.fwd, c.ankleZ + G.bz * H); }
    const kw = sm((t - 0.05) / 0.18), dn = sm((t - 0.30) / 0.22), back = Q ? 0 : kw * (1 - dn);
    if (!Q) { const Q = c.kick; const hp = add(P, hd, hw), k = V(hp.s + Q.out * (1 - 0.4 * dn) * H, P.f - Q.back * (1 - 0.45 * dn) * H, (Q.up + (c.ankleZ / H + 0.015 - Q.up) * dn) * H); A[hit] = mix(A[hit], k, kw); }
    let sink = 0; for (const [n, q] of [[hit, 1], [off, -1]]) { if (n === hit && t > 0 || Q && t > Q.off) continue; const hp = add(P, hd, q * hw), M = (LG[n][0] + LG[n][1]) * 0.995, dx = Math.hypot(A[n].s - hp.s, A[n].f - hp.f), z = Math.sqrt(Math.max(0, M * M - dx * dx)); if (A[n].z < c.ankleZ + 0.03 * H) sink = Math.max(sink, hp.z - A[n].z - z); }
    P.z -= Math.min(sink, 0.12 * H); const Ch = add(P, T);
    const fy = { [off]: (pro ? 45 : g("front")) * D, [hit]: (pro ? 88 : g("back")) * D };
    for (const [n, q] of [[hit, 1], [off, -1]]) { const hp = add(P, hd, q * hw), yaw = (fy[n] + hipY) / 2, lg = unit(sub(A[n], hp)), air = Q ? sm((t - Q.off) / 0.12) : 0, fc = unit(mix(V(Math.sin(yaw), Math.cos(yaw), 0), V(0, 1, 0), n === hit ? air : 0)), dl = lg.s * fc.s + lg.f * fc.f,      // the kicking leg bends toward the net: side-on Shelton's knee rose above his hip
        px = V(-fc.s * lg.z, -fc.f * lg.z, dl), pole = Q ? unit(mix(fc, px, air)) : n === hit && back > 0 ? unit(mix(V(Math.sin(yaw), Math.cos(yaw), 0), V(0.1, 0.9, -0.5), back)) : V(Math.sin(yaw), Math.cos(yaw), 0), R = bend(hp, A[n], LG[n][0], LG[n][1], pole);
      set(n + "Hip", hp); set(n + "Knee", R.k); set(n + "Ankle", R.e);
      /* FOOT: where the knee goes, flat on the court; as the heel rises the toes stay down, in the air they hang; on the kick the sole turns up */
      const up = Math.max(0, R.e.z - c.ankleZ), tp = -0.26 - Math.min(0.95, Math.asin(cl(up / (0.15 * H), 0, 1))), fl = V(Math.sin(fy[n]) * Math.cos(tp), Math.cos(fy[n]) * Math.cos(tp), Math.sin(tp)), sh = unit(sub(R.e, R.k)), ax = sh.s * Math.sin(fy[n]) + sh.f * Math.cos(fy[n]), d = Q && n === hit ? unit(mix(fl, unit(add(V(-Math.sin(fy[n]) * sh.z, -Math.cos(fy[n]) * sh.z, ax), sh, 0.75)), sm((t - Q.off - 0.05) / 0.12) * (1 - sm((t - 0.50) / 0.14)))) : n === hit ? unit(mix(fl, V(0, -0.45, -0.89), back)) : fl, Lf = 0.11 * H, toe = add(R.e, d, Lf); toe.z = Math.max(0.012 * H, toe.z);
      set(n + "Toe", toe); set(n + "Heel", add(R.e, V(d.s, d.f, 0), -0.04 * H)); }
    /* CHEST, then everything that hangs from it, carried in the chest's own frame */
    const F0 = frame(S0, T0), F1 = frame(S, T);
    for (const n of ["nose", "head", "neck", "chest", "leftEar", "rightEar", "leftEye", "rightEye"]) if (J[n]) set(n, add(Ch, out(F1, into(F0, sub(J[n], C0)))));
    for (const [n, q] of [[hit, 1], [off, -1]]) { const sh = add(Ch, S, q / 2), e0 = J[n + "Elbow"], w0 = J[n + "Wrist"], s0 = J[n + "Shoulder"]; set(n + "Shoulder", sh); if (!e0 || !w0) continue;
      const [l1, l2] = AL, side = v => V(v.s * q, v.f, v.z), [ku, kf] = arm(q > 0 ? HIT : OFF, t), w = q > 0 ? sm(t / 0.07) : sm((t + 0.17) / 0.15);
      const u = unit(mix(unit(into(F0, sub(e0, s0))), side(ku), w)), f = unit(mix(unit(into(F0, sub(w0, e0))), side(kf), w)); if (q > 0 && Q && Q.load && t < -0.12) { const [lu, lf] = arm(Q.load, t), k = sm((t + 1.15) / 0.25) * (1 - sm((t + 0.32) / 0.14)); Object.assign(u, unit(mix(u, side(lu), k))); Object.assign(f, unit(mix(f, side(lf), k))); }
      if (q < 0 && Q && Q.up) { const k = sm((t - Q.up[0]) / (Q.up[1] - Q.up[0])) * (1 - sm((t + 0.17) / 0.15)); Object.assign(u, unit(mix(u, side(unit(V(0.12, 0.42, 0.90))), k))); Object.assign(f, unit(mix(f, side(unit(V(-0.04, 0.30, 0.95))), k))); }
      let e = add(sh, out(F1, u), l1), wr = add(e, out(F1, f), l2);
      if (q > 0) { const k = hold; if (k > 0) { const goal = Q ? add(sh, unit(Q.aim ? V(Q.aim[0], Q.aim[1], 0.34) : V(cl((w0.s - sh.s) / H, -0.10, 0.14), c.kind === "kick" ? 0.04 : 0.09, 0.34)), (l1 + l2) * 0.985) : V(w0.s, wr.f, w0.z), R = bend(sh, mix(wr, goal, k), l1, l2, sub(e, sh)); e = R.k; wr = R.e; } }      // CONTACT: the hand is exactly where the clip and the toss have it
      /* CLEAR OF THE BODY: a hand the flat clip put inside the trunk goes round to its front, and the elbow follows by its own bones, out to its side */
      /* the push grows over the last 6 % of his height behind the back: all at once it threw Nakashima's hand 0.4 m in one frame (Dec 21) */
      { const a = 0.135 * H, b = 0.112 * H, inT = v => { const z = v.z / H; return z > 0.02 || z < -0.40 ? 0 : sm((0.02 - z) / 0.06) * sm((z + 0.40) / 0.06); }, q0 = into(F1, sub(wr, Ch)), fdir = unit(sub(wr, e)), hq = add(q0, into(F1, fdir), 0.05 * H);
        const behind = q > 0 && t > tr - 0.05 && t < 0; const push = v => { if (behind && v.f < 0) return 0;      // the racket drop: his hand belongs behind his back
           const k = inT(v), r = (v.s / a) ** 2; return k && r < 1 ? Math.max(0, Math.sqrt(1 - r) * b - v.f) * k * sm((v.f + b * Math.sqrt(1 - r)) / (0.06 * H) + 1) : 0; }, m = Math.max(push(q0), push(hq)) * (q > 0 ? 1 - hold : 1); if (m > 0) wr = add(wr, F1.f, m);
        const el = into(F1, sub(e, Ch)), ins = inT(el) * sm(1.6 - ((el.s / a) ** 2 + (el.f / b) ** 2)) * (q > 0 ? 1 - hold : 1); if (m > 0 || ins > 0) { const R = bend(sh, wr, l1, l2, unit(add(sub(e, sh), add(V(F1.o.s * q, F1.o.f * q, F1.o.z * q), F1.f, -0.35), l1 * (0.15 + 1.2 * ins)))); e = R.k; wr = R.e; } }
      set(n + "Elbow", e); set(n + "Wrist", wr); const h0 = J[n + "Hand"], fd = unit(sub(wr, e)); if (W[n + "Hand"] && h0) set(n + "Hand", t < -0.2 ? add(wr, out(F1, into(F0, sub(h0, w0)))) : add(wr, fd, 0.05 * H)); if (J[n + "Index"]) set(n + "Index", add(wr, fd, 0.05 * H)); }
    if (W._pelvis) { W._pelvis.x = cx + P.s * c.h; W._pelvis.y = cy + P.f * c.f; W._pelvis.z = P.z; W._pelvis.dx = (c.lefty ? -1 : 1) * hd.s * c.h; W._pelvis.dy = (c.lefty ? -1 : 1) * hd.f * c.f; }
    return W;
  }
  root.ServeForm = { apply, KEY, film, GO, END, flow, off: t => arm(OFF, t) };      // off = the tucked toss arm in the chest's frame, for toss-arm.js
})(typeof window !== "undefined" ? window : globalThis);

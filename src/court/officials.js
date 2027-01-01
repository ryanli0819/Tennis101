/* OFFICIALS (Ryan, Dec 11: "Have refs by the side of the courts"): a chair umpire at the net post and line judges who watch their
   line and signal. GAME-DESIGN: places and pixel figures; kit colours come from the venue's umpire (WalkOnData), no logos.
   Signals: an arm straight out to the side = OUT / FAULT; both palms down = the ball was good (a close one). The umpire's
   head follows the ball.

     Officials.items(env) -> [{ y, draw }] for the match's depth sort. env = { b, proj, q, AS, kit: { shirt, trousers, wall }, ballX, ballY, now, signal }
     Officials.signalFor(rec) -> { id, kind: "out" | "safe" } : which judge owns that line. */
(function (root) {
  /* x beyond the players' 8 m limit, so nobody runs through them; the far pair stands in front of the back wall. */
  const CHAIR = { x: 8.9, y: 0.35, seat: 1.45 };
  const JUDGES = [
    { id: "far-left", x: -4.115, y: 18.3, lines: ["sideline"], sx: -1 }, { id: "far-right", x: 4.115, y: 18.3, lines: ["sideline", "centre line"], sx: 1 },
    { id: "base-far", x: -9.4, y: 11.885, lines: ["baseline"], sy: 1 }, { id: "serve-far", x: 9.6, y: 6.4, lines: ["service line"], sy: 1 },
    { id: "serve-near", x: -9.4, y: -6.4, lines: ["service line"], sy: -1 }, { id: "base-near", x: 9.0, y: -11.885, lines: ["baseline"], sy: -1 },
  ];
  const SKIN = ["#e1b48b", "#8a5a3c", "#f0c9a2", "#c99a72", "#5a3a2a", "#e8c09a"], HAIR = ["#3a2a20", "#1b1b1f", "#8a8a8a", "#5a4232", "#1b1b1f", "#b08a52"];
  const dark = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * (1 + k)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };

  /* index.html's own clock (the walk-in's and the match's run on without a jump; with reduced motion nobody fidgets) and the venue's day or night */
  const clock = () => (REDUCED() ? 0 : gameT + walkOn.time()), today = () => { const v = root.WalkOnData && WalkOnData.VENUES[cfg.venue]; return v ? (SCENE().lights && v.night) || v.day || v.night : null; };
  function figure(E, x, y, k, pose) {                       // pose: { lift, sit, arm: -1 | 0 | 1 (screen side), safe, look: -1..1; h size, legs / shirt / hat colours, bare legs, kneel, run (stride phase), back (hands behind) }
    const { b, proj, q, AS, kit } = E, p = proj(x, y, pose.lift || 0), s = p.s * (pose.h || 1); if (p.s < 0.5) return;
    if (E.cam && root.Body3D && Body3D.on) {                  // a real 3D person (src/body/body3d.js); below: the flat figure, without WebGL
      /* who he is: one of People.CAST (src/body/people.js), the same person as in the walk-in, in this venue's clothes */
      const who = pose.who || (/^kid\d$/.test(pose.slot || "") ? pose.slot : pose.sit ? "umpire" : "judge" + k), kit3 = root.People && People.outfit(who, cfg.venue, today()), bx = E.ballX || 0, by = E.ballY || 0;
      const dir = pose.dir != null ? pose.dir : pose.sit ? Math.PI / 2 + 0.25 : Math.atan2(-(x * 0.35 - x), Math.abs(y) < 13 && Math.abs(x) > 6.5 ? y * 0.9 - y : -y);
      const o = { H: root.People ? People.of(who).H : 1.78 * (pose.h || 1), dir, sit: !!pose.sit, lift: pose.lift || 0, kneel: pose.kneelK || 0, pick: pose.pickK || 0, run: pose.run, gait: pose.gait, armX: pose.arm || 0, act: pose.out ? { out: pose.out } : null, towel: !!pose.safe && !!pose.bare, hands: who.startsWith("camera") ? "camera" : null, safe: !!pose.safe && !pose.bare, back: !!pose.back, t: clock(), J: pose.J };
      if (Body3D.person(b, E.cam(), x, y, pose.slot || "o" + k + "|" + x + "|" + y, o, kit3,
        { look: pose.gaze || { x: bx - x, y: by - y, z: 0 }, light: E.light && E.light() })) return;
    }
    const R = (cx, z, w, h, c) => { b.fillStyle = c; b.fillRect(q(p.x + (cx - w / 2) * s), q(p.y - (z + h) * s), Math.max(1 / AS, q(w * s)), Math.max(1 / AS, q(h * s))); };
    const skin = SKIN[k % SKIN.length], hair = HAIR[k % HAIR.length], dz = pose.sit ? -0.42 : pose.kneel ? -0.4 : 0, legs = pose.legs || (pose.sit ? kit.trousers : "#d3ccb8"), shirt = pose.shirt || kit.shirt;   // line judges: light trousers and a white cap, so they read against the wall
    if (pose.kneel) { R(-0.12, 0.05, 0.16, 0.42, skin); R(0.16, 0, 0.36, 0.12, skin); R(0.02, 0.34, 0.4, 0.16, legs); R(-0.12, 0, 0.2, 0.07, "#f0f0ee"); }
    else if (pose.run != null || pose.bare) { const st = pose.run != null ? Math.sin(pose.run) * 0.16 : 0;
      for (const sd of [-1, 1]) { R(sd * 0.1 + st * sd, 0.05 + Math.max(0, st * sd) * 0.6, 0.12, 0.5, skin); R(sd * 0.1 + st * sd, Math.max(0, st * sd) * 0.6, 0.17, 0.07, "#f0f0ee"); R(sd * 0.1 + st * sd * 0.5, 0.5, 0.18, 0.38, legs); } }
    else if (!pose.sit) { R(-0.1, 0.05, 0.15, 0.82, legs); R(0.1, 0.05, 0.15, 0.82, dark(legs, -0.2)); R(-0.11, 0, 0.18, 0.07, "#15151a"); R(0.11, 0, 0.18, 0.07, "#15151a"); }
    R(0, 0.84 + dz, 0.42, 0.6, shirt); R(0.14, 0.84 + dz, 0.14, 0.6, dark(shirt, -0.22)); R(0, 1.38 + dz, 0.14, 0.1, skin);
    const arm = pose.arm || 0;
    for (const sd of [-1, 1]) {
      if (arm === sd) { R(sd * 0.36, 1.3 + dz, 0.34, 0.11, shirt); R(sd * 0.66, 1.31 + dz, 0.28, 0.09, skin); }
      else if (pose.back) R(sd * 0.25, 1.0 + dz, 0.1, 0.4, shirt);
      else if (pose.safe) { R(sd * 0.25, 1.02 + dz, 0.11, 0.38, shirt); R(sd * 0.16, 0.96 + dz, 0.24, 0.08, skin); }
      else { R(sd * 0.25, 0.94 + dz, 0.11, 0.46, shirt); R(sd * 0.25, 0.84 + dz, 0.1, 0.11, skin); }
    }
    const lk = (pose.look || 0) * 0.05;
    R(0, 1.48 + dz, 0.23, 0.28, skin); R(0, 1.68 + dz, 0.26, 0.1, pose.hat || (pose.sit ? hair : "#f2f2ef")); R(-0.12 - lk, 1.56 + dz, 0.05, 0.16, hair); R(0.12 - lk, 1.56 + dz, 0.05, 0.16, hair);
    if (y > -2 && s > 14) { R(-0.05 + lk, 1.6 + dz, 0.03, 0.03, "#1a1410"); R(0.06 + lk, 1.6 + dz, 0.03, 0.03, "#1a1410"); }
  }
  function shadow(E, x, y, r) { const p = E.proj(x, y); E.b.fillStyle = "rgba(8,12,24,0.28)"; E.b.beginPath(); E.b.ellipse(p.x, p.y, r * p.s, r * p.s * 0.3, 0, 0, Math.PI * 2); E.b.fill(); }
  /* THE UMPIRE'S CHAIR: he sits high over the net post, looking along the net; a ladder up the side, a board under his feet, a low panel in the venue's colour
     that hides his hips and not his body. person: who draws the umpire (the walk-in puts its own man in the same chair); without it, the match's. */
  function chair(E, person) {
    const { b, proj, kit } = E, { x, y, seat } = CHAIR, col = "#2a3040", cm = E.cam ? E.cam() : { x: 0, h: 5 };
    const hex = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return "#" + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, "0")).join(""); };
    const quad = (p, c) => { b.fillStyle = c; b.beginPath(); p.forEach((v, k) => (k ? b.lineTo(v.x, v.y) : b.moveTo(v.x, v.y))); b.closePath(); b.fill(); };
    const box = (x0, x1, y0, y1, z0, z1, c) => { x0 += x; x1 += x; y0 += y; y1 += y; const xs = x0 > cm.x ? x0 : x1 < cm.x ? x1 : null;           // a solid box as this camera sees it: side, top or underside, front
      if (xs != null) quad([proj(xs, y0, z0), proj(xs, y1, z0), proj(xs, y1, z1), proj(xs, y0, z1)], hex(c, -0.24));
      if (cm.h > z1) quad([proj(x0, y0, z1), proj(x1, y0, z1), proj(x1, y1, z1), proj(x0, y1, z1)], hex(c, 0.16)); else if (cm.h < z0) quad([proj(x0, y0, z0), proj(x1, y0, z0), proj(x1, y1, z0), proj(x0, y1, z0)], hex(c, -0.45));
      quad([proj(x0, y0, z0), proj(x1, y0, z0), proj(x1, y0, z1), proj(x0, y0, z1)], c); };
    shadow(E, x, y, 0.75);
    for (const dx of [-0.42, 0.42]) box(dx - 0.03, dx + 0.03, 0.31, 0.37, 0, seat, col);                         // the far legs
    box(-0.42, 0.42, 0.31, 0.35, 0.62, 0.66, col); box(-0.46, 0.44, 0.33, 0.36, seat - 0.30, seat + 0.14, hex(kit.wall, -0.3));
    box(0.32, 0.38, -0.32, 0.32, seat, seat + 0.78, hex(col, 0.12));                                             // back rest
    box(-0.36, 0.38, -0.33, 0.33, seat - 0.05, seat + 0.03, col);                                                 // seat
    box(-0.80, -0.40, -0.30, 0.30, seat - 0.37, seat - 0.32, col); box(-0.80, -0.76, -0.30, -0.26, seat - 0.37, seat + 0.05, col);       // the board under his feet, on a bracket
    if (person) person(); else figure(E, x, y, 5, { lift: seat, sit: true, look: Math.max(-1, Math.min(1, ((E.ballX || 0) - x) / 6)) });
    for (const dx of [-0.42, 0.42]) box(dx - 0.035, dx + 0.035, -0.37, -0.31, 0, seat + 0.1, col);
    for (let k = 1; k < 5; k++) box(-0.39, 0.39, -0.36, -0.32, k * 0.25 - 0.02, k * 0.25 + 0.02, col);             // the ladder
    box(-0.46, 0.46, -0.40, -0.36, seat - 0.34, seat + 0.13, kit.wall); box(-0.47, 0.47, -0.41, -0.35, seat + 0.13, seat + 0.18, hex(kit.wall, 0.25));   // the panel, and the arm rest on it
  }
  function items(E, bare) {                                  // bare: without the umpire's chair
    const inFront = y => { const p = E.proj(0, y); return p.s > 0 && p.s < 400; }, sg = E.signal;
    const out = bare ? [] : [{ y: CHAIR.y, draw: () => chair(E) }];
    JUDGES.forEach((j, k) => { if (!inFront(j.y)) return;
      const on = sg && sg.id === j.id, side = j.x < 0 ? -1 : 1;
      out.push({ y: j.y, draw: () => { shadow(E, j.x, j.y, 0.3); figure(E, j.x, j.y, k, { arm: on && sg.kind === "out" ? side : 0, out: on && sg.kind === "out" ? (j.sx ? { x: j.sx, y: 0 } : { x: 0, y: j.sy }) : null, safe: on && sg.kind === "safe", look: Math.max(-1, Math.min(1, ((E.ballX || 0) - j.x) / 5)) }); } }); });
    return out;
  }
  function signalFor(rec) {
    const own = JUDGES.filter(j => j.lines.includes(rec.line)), x = rec.bounce.x, y = rec.bounce.y;
    const j = own.find(o => (o.sx == null || rec.line === "centre line" || o.sx === (Math.sign(x) || 1)) && (o.sy == null || o.sy === (Math.sign(y) || 1)));
    return j ? { id: j.id, kind: rec.calledIn ? "safe" : "out" } : null;
  }
  root.Officials = { figure, chair, CHAIR, JUDGES, items, signalFor };
})(typeof window !== "undefined" ? window : globalThis);

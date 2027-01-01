/* WALK-ON SCENE (Claude, Dec 9; Ryan: Grokbot's demo is "way too inaccurate"; plan docs/plans/LOCKER-WALKON-PLAN.md).
   The walk-on as TV shows it, drawn with the MATCH'S OWN renderer: proj() and its camera globals, drawCourt (the stadium bowl,
   the court, the sky of the venue's session), drawCourtLines, drawNet and drawPlayer (the same faces, kits, heights and gait
   the match uses, so the hand-off to the first point changes nothing on screen). Grokbot's facts stay in charge: the beat
   order and every venue value come from src/walkon/walkon-data.js (WalkOnData; each value names its clip and time).
   Shots (hard cuts where the picture really changes, as on TV; the
   portrait burns out into the light he walks out of. Times in seconds, beats from WalkOnData.BEATS):
     T 0.0-1.15  tunnel      from behind: a dark figure on the way to the bright way out (scene-tunnel.js, tunnel-art.js)
     A 1.15-2.5  tunnel      from the front: he walks up to the lens through the light pools (s18), venue walls and deco, escort
     P 2.5-4.6   portrait    the pro's photo, cut out, slow push-in, his name and his real numbers (scene-portrait.js)
     B 4.6-7.0   entrance    out of the mouth into the bowl and up to the lens; the free hand (CARRY.wave; Nadal's right hand
                             is sourced) goes up to the stands (Ryan, Dec 27: "emphasize their hands") (scene-entrance.js)
     V 7.0-8.4   stadium     on the same wave the camera pulls back and rises: the whole bowl round him
     C 8.4-10.7  bench       the last steps to your bench beside the umpire's chair (s1 02:31, s4 03:50); the bag comes off the shoulder and onto it
     H 10.7-11.9 hands       close on his hands at the bench: he straightens the strings (GAME-DESIGN)
     D 11.9-14.6 coin toss   you beyond the net, the other pro on this side, the umpire between you; guest and child beside (where the film has them)
     E 14.6-16.4 photo       side by side in front of the net, seen from the photographers, then each to his end
     F 16.4-21.0 first ball  you walk to your baseline with the racket, the ball kid raises one ball in an open palm (s14)
                             and feeds it with one bounce (s13); the camera cranes up into the broadcast camera, exactly.
   MIRRORED SHOTS (B-V, D): proj() always looks along +y, so to see your face the world is turned round (x, y -> -x, -y), the
   way the online view turns the other device's world. In them your real end is the far end: your door is at -x, +y.
   C, H and E stand in the real world, at the match's own bench, chair and net. F is the real world again and ends on the match's own start (pos[], the ball beside the server, CAMS.broadcast).
   F draws the match's own umpire, judges, benches and ball kids (officialsItems), so nothing pops at the hand-off.
   Places, walking speeds, the chair and camera positions are GAME-DESIGN; the film gives the order, the kits, the bag and
   wave hands, the escort, the ball kids' hands, the guests. Extras (umpire, ball kids, guests, guards, security) are drawn by
   drawPlayer too, at their own height (GAME-DESIGN: ball kid 1.45 m, child 1.25 m, adults 1.78-1.85 m).
   Uses index.html's globals at call time only; it has no state of its own between walk-ons. */
(function (root) {
  const D = root.WalkOnData;
  if (!D) throw new Error("WalkOnScene: src/walkon/walkon-data.js must load first");
  const WalkGait = root.WalkGait;
  if (!WalkGait) throw new Error("WalkOnScene: src/animation/walk-gait.js must load first");
  const SHOTS = [
    { id: "T", t0: 0.0 },   // the tunnel from behind: a dark figure and the bright way out
    { id: "A", t0: 1.15 },  // the tunnel from the front: he walks up to the lens
    { id: "P", t0: 2.5 },   // head-and-shoulders close-up, name caption (still inside the tunnel beat)
    { id: "B", t0: 4.6 },   // out of the mouth onto the court and up to the lens, the hand goes up
    { id: "V", t0: 7.0 },   // still waving: the camera pulls back and rises, the whole bowl
    { id: "C", t0: 8.4 }, { id: "H", t0: 10.7 },   // H: close on his hands at the bench, straightening the strings
    { id: "D", t0: 11.9 }, { id: "E", t0: 14.6 }, { id: "F", t0: 16.4 },
  ];
  const T_END = D.T_END, P0 = SHOTS.find(s => s.id === "P").t0, P1 = SHOTS.find(s => s.id === "B").t0;
  const shotAt = t => { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.t0) s = x; return s; };
  const clamp01 = u => u < 0 ? 0 : u > 1 ? 1 : u;
  const ease = u => { u = clamp01(u); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  /* A walking path: keys [t, x, y]. Constant speed (the walk is already under way at a cut), then a smooth stop over the last
     quarter of the final segment, with no jump in speed (the gait reads the velocity worked out from this same path, so the
     feet never skate). Stop profile: p(u) = v·u up to u = a, then v·a + v·(u − a) − v·(u − a)² / (2(1 − a)), v = 2 / (1 + a). */
  const STOP_A = 0.75, STOP_V = 2 / (1 + STOP_A);
  const stopP = u => u < STOP_A ? STOP_V * u : STOP_V * STOP_A + STOP_V * (u - STOP_A) - STOP_V * (u - STOP_A) ** 2 / (2 * (1 - STOP_A));
  function walk(keys, t) {
    if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
      const a = keys[i - 1], c = keys[i], u = (t - a[0]) / (c[0] - a[0]), w = i === keys.length - 1 ? stopP(u) : u;
      return { x: lerp(a[1], c[1], w), y: lerp(a[2], c[2], w) };
    }
    const z = keys[keys.length - 1]; return { x: z[1], y: z[2] };
  }

  /* ---------- the people ---------- */
  let C = null;                                   // this walk-on: config, dressed copies, bodies
  /* 3-frame dip through black, centered on the cut (one dark frame, one half-dark each side).
     Close-up, the wave picture, the mid push, the wide, and the return from the wave. */
  const DIPS = [];                                                      // hard cuts everywhere, as on TV: 3 black frames read as a flicker
  function cutDip(t) {
    let a = 0;
    for (let i = 0; i < DIPS.length; i++) {
      const n = Math.round((t - DIPS[i]) * 60);
      const k = n === 0 ? 1 : (n === 1 || n === -1) ? 0.5 : 0;
      if (k > a) a = k;
    }
    return a;
  }
  const FP = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
  function fp(i, x, y) {
    const d = Math.max(0.4, y + CAM_BACK), p = FP[i];
    p.x = BW / 2 + (x - CAM_X) * F / d;
    p.y = HZ + CAM_H * F / d;
    return p;
  }
  function fquad(col) {
    b.fillStyle = col; b.beginPath();
    b.moveTo(FP[0].x, FP[0].y); b.lineTo(FP[1].x, FP[1].y); b.lineTo(FP[2].x, FP[2].y); b.lineTo(FP[3].x, FP[3].y);
    b.closePath(); b.fill();
  }
  function ground(x0, y0, x1, y1, col) {
    if (y1 + CAM_BACK < 0.45) return;
    const a = y0 + CAM_BACK < 0.45 ? -CAM_BACK + 0.45 : y0;
    fp(0, x0, a); fp(1, x1, a); fp(2, x1, y1); fp(3, x0, y1); fquad(col);
  }
  const HEIGHT_FIX = h => 1.88 + (h - 1.88) / HEIGHT_CONTRAST;   // an extra's heightM so visHeight() draws him at his true height h
  /* who: one of People.CAST (src/body/people.js): the same person here and in the match, in this venue's clothes */
  function extra(base, who, kg, v) {
    const c = People.of(who), h = c.H, kit = People.outfit(who, cfg.venue, v), shirt = kit.shirt, shorts = kit.legs, hair = c.hair.col;
    return { ...base, who, kit, look: null, outfits: {}, cap: undefined, sleeve: undefined, shirtLow: undefined, socks: undefined, sleeveless: false,
             heightM: HEIGHT_FIX(h), weightKg: kg, shirt, shorts, ui: shirt, shoes: "#f2f2ef", skin: c.skin, hair,
             extra: true, hairTone: [hair, shade(hair, -0.35), shade(hair, 0.25)], hairStyle: { texture: "straight", top: "short" } };
  }
  const photo = () => (root.SpriteWalk && SpriteWalk.portrait && SpriteWalk.portrait(PLAYERS[0].id)) || null;
  function begin(conf) {
    photo();                                                       // asked for now, needed 2.5 s from now
    if (root.Body3D) Body3D.room(body3dCam());                      // the bodies' canvas gets its full size now, before anything moves
    if (root.SpriteWalk && SpriteWalk.start && !(root.Body3D && Body3D.on)) { SpriteWalk.start(PLAYERS[0].id); SpriteWalk.start(PLAYERS[1].id); }
    const v = conf.v, you = PLAYERS[0], opp = PLAYERS[1];
    const base = ROSTER.find(p => !HANDEDNESS.lefty(p.id));                        // proportions for the extras: a right-handed pro's segment table
    const side = (P, s) => ({ ...P, side: s });
    C = {
      conf, v, last: -1,
      P0: { x: pos[0].x, y: pos[0].y }, P1: { x: pos[1].x, y: pos[1].y }, server: S.server,
      you: { front: side(you, "far"), back: side(you, "near") }, opp: { front: side(opp, "far"), back: side(opp, "near") },
      bag: D.carry(you.id), bagOpp: D.carry(opp.id),
      ex: {
        umpire: extra(base, "umpire", 80, v),
        kid: extra(base, S.server === 0 ? "kid5" : "kid2", 45, v), kid2: extra(base, S.server === 0 ? "kid4" : "kid3", 45, v),      // two of the match's six; kid is the one who feeds the server his first ball (ball-kids.js HOMES)
        guest: v.guests.adult ? extra(base, "guest", 70, v) : null, child: v.guests.child ? extra(base, "child", 28, v) : null,
        security: extra(base, "security", 90, v), guard0: extra(base, "guard0", 86, v), guard1: extra(base, "guard1", 68, v),
      },
      bodies: {}, bodyStats: {},
    };
    for (const k in C.ex) if (C.ex[k]) C.bodyStats[k] = bodyFor(C.ex[k]);
    for (const f of root.WalkOnScene.bakes) f(C);                  // the scenes paint what they need once, now
    /* everyone's clothes are cut before he is needed, a little in every picture: first who stands in the tunnel, then the match's own people */
    { const E = C.ex, n = v.tunnel.guards; const all = [v.escort.who === "security" && E.security, n > 0 && E.guard0, n > 1 && E.guard1, v.ballKids.walkOn !== "wall" && E.kid, v.ballKids.walkOn === "behind" && E.kid2, E.umpire, E.guest, E.child].filter(Boolean).map(P => P.kit).concat([0, 1, 2, 3, 4, 5].flatMap(i => ["kid" + i, "judge" + i]).concat("camera0", "camera1").map(w => People.outfit(w, cfg.venue, v)));
      if (root.Body3D) Body3D.drop(Object.keys(People.CAST), all); People.warm(all); }      // the last venue's people go
  }
  function body(name) { return C.bodies[name] || (C.bodies[name] = Object.assign(newBody(0), { x: 0, y: 0 })); }
  const HOP_M = 0.045;   // GAME-DESIGN metres: the sourced coin-toss jump has no measured height (WalkOnData entrance, nadal)
  /* Move a body along the path at HIS OWN walking speed (his step and pace, walk-style.js), not the path's: the path says where from, where to and when. Its last point is the goal.
     A new scene puts him where the path is then, already walking (TV cuts); if the path has not begun to move yet he stands there and waits for it. by: seconds he has to get there; a slow
     walker then starts closer, nobody is late. path.route (WalkGait.route): a way with bends, walked from its point `from` on. */
  const number = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; }, there = (a, c) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y) < 0.004;
  const waits = (path, t) => { const a = path(t); return there(a, path(t + 0.05)) && !there(a, path(t + 8)); };
  function place(name, path, t, dt, carry, by) {
    const p = body(name), who = name === "you" ? PLAYERS[0] : name === "opp" ? PLAYERS[1] : C.ex[name], H = visHeight(who), id = who.id, st = p._wg || (p._wg = WalkGait.make());
    const ent = id && D.CARRY[id] ? D.entrance(id) : D.COMMON, mode = ent.paceShot && ent.paceShot.indexOf(C.shot) >= 0 ? "fast" : "normal";
    st.hopAmp = ent.hopShot && ent.hopShot.indexOf(C.shot) >= 0 ? HOP_M : 0; st.style = who.extra ? p.style || null : WalkStyle.of(id);
    if (p._cut !== shots[C.shot]) {                                                      // another scene. The same scene through another lens (B, V) goes on without a break
      p._cut = shots[C.shot]; st.id = number(name + "|" + id); st.face = null; st.t = 0;                      // everybody has his own moment to shift his weight, and his own foot in front
      const at = path(t), end = path(1e9), hx = end.x - at.x, hy = end.y - at.y, d = Math.hypot(hx, hy), lead = C.bodies.you && C.bodies.you._wg;
      if (who.extra) { p.style = st.style = null; WalkGait.bind(st, H, mode); if (d > 3 && lead && lead !== st && lead.k > 0.5) { const q = Math.sqrt(lead.speed / st.speed); p.style = st.style = { step: st.stride / 2 / H * q, cadence: st.cadence * 120 * q }; } }      // who walks with him keeps up: a child with longer and quicker steps
      if (path.route) WalkGait.seed(st, at.x, at.y, 0, 1, H, mode, st.id % 97 / 97, path.route, path.route.from);
      else if (d < 0.02 || waits(path, t)) WalkGait.stand(st, at.x, at.y, H, carry && carry.face != null ? carry.face : 0);
      else { WalkGait.bind(st, H, mode); const can = by ? Math.min(d, Math.max(0.5, st.speed * by - st.stride / 2)) : d; WalkGait.seed(st, end.x - hx / d * can, end.y - hy / d * can, hx / d, hy / d, H, mode, st.id % 97 / 97); WalkGait.advance(st, 0, H, end.x, end.y, mode); }
    } else if (path.route) WalkGait.advance(st, dt, H, 0, 0, mode, path.route);
    else { const w = st.speedUsed === 0 && waits(path, t), end = w ? st.p : path(1e9); WalkGait.advance(st, dt, H, w ? end.gx : end.x, w ? end.gy : end.y, mode); }
    p.x = st.x; p.y = st.y;
    p.vx = st.hx * st.speedUsed; p.vy = st.hy * st.speedUsed;
    p.moving = st.speedUsed > 0.2;
    p._phase = st.frac; p.gait = st;
    p.carry = carry || null; p.act = null;
    if (p.carry) {
      if (ent.shoesShots && ent.shoesShots.indexOf(C.shot) >= 0) p.carry.shoes = 1;
      if (ent.bags === 2) p.carry.bags = 2;
    }
    return p;
  }
  function stand(name, x, y, dt, carry) { return place(name, () => ({ x, y }), 0, dt, carry); }
  /* Draw through seat k (0 = you, 1 = the other pro or an extra): the same borrow drawServeInset and ProPaint make. */
  function drawIn(k, Pd, Bd, p, lift) {
    const keepP = PLAYERS[k], keepB = BODY[k], keepA = RP_A[k], keepH = CAM_H;
    PLAYERS[k] = Pd; BODY[k] = Bd; if (lift) CAM_H -= lift;        // lifting a figure by L = lowering the camera by L for him
    try { drawPlayer(k, p, 0); } finally { PLAYERS[k] = keepP; BODY[k] = keepB; RP_A[k] = keepA; CAM_H = keepH; }
  }
  const actor = (y, draw) => ({ y, draw });
  function shadowAt(x, y, r) {
    const p = proj(x, y), w = r * p.s, h = w * 0.3; if (p.s > 900 || w < 0.3) return;
    b.fillStyle = "rgba(8,12,24,0.3)"; b.beginPath(); b.ellipse(p.x, p.y, w, h, 0, 0, Math.PI * 2); b.fill();
  }
  const near = p => p.y + CAM_BACK > 0.9;                         // closer than 0.9 m (or behind the camera): not drawn
  function pro(items, who, view, p) {
    if (!near(p)) return;
    const k = who === "you" ? 0 : 1, Pd = C[who][view];
    items.push(actor(p.y, () => {
      let sx = p.x, sy = p.y;
      if (p.gait && !Pd.extra && window.SpriteWalk && SpriteWalk.has(Pd.id)) {
        const f = SpriteWalk.anchor(p.gait); sx = f.x; sy = f.y;
      }
      if (!p.cast) shadowAt(sx, sy, 0.34); drawIn(k, Pd, BODY[k], p);
    }));
  }
  function ext(items, key, view, p, lift) {
    const Pd0 = C.ex[key]; if (!Pd0 || !near(p)) return;
    if (!p.carry) p.carry = {};                                     // extras never hold a racket
    const Pd = Pd0[view] || (Pd0[view] = { ...Pd0, side: view === "front" ? "far" : "near" });
    items.push(actor(p.y, () => { if (!lift) shadowAt(p.x, p.y, 0.3); drawIn(1, Pd, C.bodyStats[key], p, lift); }));
  }

  /* an extra sitting down (the umpire in his chair): the match's own seated official, at seat height `lift`, turned to `dir` (0 = +y, PI = to the camera) */
  function sit(items, key, x, y, lift, dir, look) {
    const P = C.ex[key]; if (!P || !near({ x, y })) return;
    items.push(actor(y, () => Body3D.person(b, body3dCam(), x, y, "walkon-" + key, { H: visHeight(P), dir, sit: true, lift, t: walkOn.time() }, P.kit, { look: look || { x: 0, y: -1, z: 0 }, light: body3dLight(), now: true })));
  }

  /* ---------- camera ---------- */
  const baseF = () => Math.min(BW * 0.63, BH * 0.95);              // resize()'s focal length (the match's)
  function cam(x, y, h, zoom, hz) { CAM_X = x; CAM_BACK = -y; CAM_H = h; F = baseF() * zoom; HZ = hz != null ? hz : BH * 0.45; }
  function broadcast() {                                         // the match's camera; its horizon worked out with the match's own lens
    const t = CAMS.broadcast(), keep = F; F = baseF();
    try { return { x: t.x, y: -t.back, h: t.h, zoom: 1, hz: horizonFor(t) }; } finally { F = keep; }
  }

  /* ---------- props ---------- */
  function box(x0, x1, y, z0, z1, col) { poly([proj(x0, y, z0), proj(x1, y, z0), proj(x1, y, z1), proj(x0, y, z1)], col); }
  function pole(x, y, z0, z1, wM, col) { const a = proj(x, y, z0), c = proj(x, y, z1), w = Math.max(1 / AS, wM * a.s); b.fillStyle = col; b.fillRect(a.x - w / 2, c.y, w, a.y - c.y); }
  /* A slow push of the camera must not redraw every small person in 3D every frame (that was two thirds of the frame at the bench). o is drawn with the camera
     it was last drawn with, and that picture is moved and scaled to where today's camera sees its depth (exact there, under a pixel off in front of it and behind
     it); only when the camera has really moved is it drawn afresh, each one at its own moment. key: one name per thing. */
  function keep(o, key, n = 0) {
    return actor(o.y, () => {
      const d = o.y + CAM_BACK, all = C.kept || (C.kept = {}), lim = 0.012 * (0.6 + 0.4 * ((n * 0.618) % 1)); let k = all[key];
      const r = k && d > 2.5 && k.shot === C.shot && k.y === o.y && k.w === BW && k.bh === BH ? F / d / (k.F / (o.y + k.back)) : 0;
      if (!r || Math.abs(r - 1) > lim || Math.abs(CAM_X - k.x) > lim * 0.7 * d || Math.abs(CAM_H - k.h) > lim * 0.7 * d) { all[key] = { shot: C.shot, y: o.y, w: BW, bh: BH, x: CAM_X, back: CAM_BACK, h: CAM_H, F, HZ }; return o.draw(); }
      const s = F / d, x = CAM_X, back = CAM_BACK, h = CAM_H, f = F, hz = HZ; b.save(); b.transform(r, 0, 0, r, BW / 2 * (1 - r) + (k.x - x) * s, hz - r * k.HZ + (h - k.h) * s);
      CAM_X = k.x; CAM_BACK = k.back; CAM_H = k.h; F = k.F; HZ = k.HZ; try { o.draw(); } finally { CAM_X = x; CAM_BACK = back; CAM_H = h; F = f; HZ = hz; b.restore(); }
    });
  }
  /* THE BENCH SIDE, in the real world (the match's own places and furniture, so the bench he sets his bag down on is the bench of the match):
     the umpire in his chair, looking at `look`; a player's bench (k: 0 yours, 1 the other's), empty: the bag is put there by the scene. */
  function umpChair(items, look) {
    const U = Officials.CHAIR, v = C.v.umpire, man = []; if (Body3D.on) sit(man, "umpire", U.x, U.y, U.seat, Math.PI / 2 + 0.25, look && { x: look.x - U.x, y: look.y - U.y, z: 0 });
    items.push(keep(actor(U.y, () => Officials.chair({ b, proj, q, AS, cam: body3dCam, light: body3dLight, kit: { shirt: v.shirt, trousers: v.trousers, wall: SCENE().wall }, ballX: look ? look.x : 0, ballY: look ? look.y : 0 }, man[0] && man[0].draw)), "chair"));
  }
  const BENCH = { x: 9.7, y: [-2.6, 3.4] };                        // Venue.items (src/court/venue.js)
  function playerChair(items, k) { items.push(actor(BENCH.y[k] + 0.9, () => { const E = venueEnv(1 / AS); Venue.bench(E, BENCH.x, BENCH.y[k], { ...E.bags[k], bag: null }); })); }   // behind whoever stands at it
  const bagLook = k => { const l = RACKET_LOOK[PLAYERS[k].id] || RACKET_LOOK.sinner; return { frame: l.bag || l.frame || "#1b1b1f", trim: l.accent || "#e8e8e6" }; };
  /* where a bag lies on bench k: T of Body3D.bag. way: 1 or -1, which end points at the net; n: a second bag lies on the first */
  function bagOnBench(k, way = 1, n = 0) { const H = visHeight(PLAYERS[k]); return { o: { x: BENCH.x - 0.03 + 0.02 * n, y: BENCH.y[k] - 0.34 - 0.05 * n, z: 0.5 + 0.041 * H + n * 0.078 * H }, l: { x: 0.04 * way, y: way, z: 0 }, u: { x: 0, y: 0, z: 1 }, strap: 0.10 }; }
  function restingBag(items, k, way, bags) {
    for (let n = 0; n < bags; n++) items.push(keep(actor(BENCH.y[k] - 0.4 - 0.01 * n, () => Body3D.bag(b, body3dCam(), "walkon-bag" + k + n, { side: ((k ? C.bagOpp : C.bag).bag === "right") === !n ? "R" : "L", low: !!n, model: Body3D.modelOf(P3D(PLAYERS[k])), ...bagLook(k) }, bagOnBench(k, way, n), visHeight(PLAYERS[k]), body3dLight())), "bag" + k + n, k + n));
  }
  /* the rest of the match's courtside: ball kids, line judges, cameramen, flowers (all but the benches and the chair, which the scene puts there itself) */
  function courtside(items) { const v = C.v.umpire; items.push(...[...Venue.items(venueEnv(1 / AS), true), ...Officials.items({ b, proj, q, AS, cam: body3dCam, light: body3dLight, ballX: 0, ballY: 0, kit: { shirt: v.shirt, trousers: v.trousers, wall: SCENE().wall } }, true)].map((o, n) => keep(o, "side" + n, n))); }

  /* ---------- small acting ---------- */
  /* a point given from a body's own middle: r to his right, f in front of him (m), z up; a = the way he faces (0 = +y) */
  const from = (p, a, r, f, z) => ({ x: p.x + r * Math.cos(a) - f * Math.sin(a), y: p.y + r * Math.sin(a) + f * Math.cos(a), z });
  const facing = (p, to) => Math.atan2(-(to.x - p.x), to.y - p.y);     // the heading from p to a point
  const ramp = (t, a, d) => ease((t - a) / d);                         // 0 before a, 1 from a + d on, soft at both ends
  const mixP = (p, r, u) => ({ x: lerp(p.x, r.x, u), y: lerp(p.y, r.y, u), z: lerp(p.z, r.z, u) });
  /* the players' mouth in the bowl's back wall (your end, mirrored to +y): an opening down to the ground with a lit corridor behind it, framed in the venue's
     colour (WalkOnData tunnel.door). C.gap = its outline on the screen: the scene cuts it out of the sponsor boards, which are painted on the layer above. */
  function mouth(x0, x1) {
    const tn = C.v.tunnel, S0 = STADIUM, yAt = x => S0.b0 * Math.sqrt(Math.max(0, 1 - (x / S0.a0) ** 2)) - 0.05, xm = (x0 + x1) / 2, w2 = (x1 - x0) / 2, H = 2.55, DEEP = 11;
    const y0 = yAt(x0), y1 = yAt(x1), at = (x, z, d = 0) => proj(x, lerp(y0, y1, (x - x0) / (x1 - x0)) + d, z), q4 = (xa, xb, za, zb, col, d = 0) => poly([at(xa, za, d), at(xb, za, d), at(xb, zb, d), at(xa, zb, d)], col);
    const ring = tn.door === "ring", top = tn.door === "blue-mouth" ? 4.05 : tn.door === "green-doors" ? 3.35 : ring ? 3.3 : 3.05, e = ring ? 0.98 : tn.door === "green-doors" ? 0.55 : 0.4;
    q4(x0 - e, x1 + e, 0, top, ring ? shade(C.v.bowl.wall, -0.35) : tn.doorCol); q4(x0 - e, x1 + e, top - 0.09, top, shade(tn.doorCol, 0.35)); q4(x0 - e, x0 - e + 0.08, 0, top, shade(tn.doorCol, 0.22));     // the surround
    // the corridor: floor, two walls and ceiling running back, a lamp every 2.5 m, more and more light toward the far end
    const [hb, cb] = { photos: [0.92, tn.doorCol], frames: [0.98, tn.frame], streaks: [0.24, tn.doorCol], led: [0.14, "#060a1c"] }[tn.deco];
    b.save(); b.beginPath(); for (const p of [at(x0, 0), at(x1, 0), at(x1, H), at(x0, H)]) b.lineTo(p.x, p.y); b.clip();      // only what the opening shows, also from a camera above it
    poly([at(x0, 0), at(x1, 0), at(x1, 0, DEEP), at(x0, 0, DEEP)], shade(tn.floor, 0.12)); poly([at(x0, H), at(x1, H), at(x1, H, DEEP), at(x0, H, DEEP)], shade(tn.ceil, -0.35));
    for (const x of [x0, x1]) { poly([at(x, 0), at(x, 0, DEEP), at(x, H, DEEP), at(x, H)], shade(tn.wall, -0.18)); poly([at(x, 0), at(x, 0, DEEP), at(x, hb, DEEP), at(x, hb)], shade(cb, 0.05)); }
    for (let k = 0; k < 4; k++) { const y = 0.7 + k * 2.5, w = 0.5; for (const x of [x0, x1]) poly([at(x, 0.9, y), at(x, 0.9, y + 1.3), at(x, H, y + 1), at(x, H, y + 0.3)], shade(tn.wall, 0.4)); poly([at(xm - 0.8, 0, y - 0.2), at(xm + 0.8, 0, y - 0.2), at(xm + 0.8, 0, y + 1.5), at(xm - 0.8, 0, y + 1.5)], shade(tn.floor, 0.35)); poly([at(xm - w, H, y), at(xm + w, H, y), at(xm + w, H, y + 1.3), at(xm - w, H, y + 1.3)], "#ffffff"); }
    q4(x0, x1, 0, H, tn.light, DEEP); b.globalAlpha = 0.15; for (const d of [8, 6, 4.4, 3, 1.8, 0.8]) q4(x0, x1, 0, H, tn.light, d); b.restore();
    q4(x0 - 0.07, x0, 0, H + 0.07, shade(tn.doorCol, 0.5)); q4(x1, x1 + 0.07, 0, H + 0.07, shade(tn.doorCol, 0.5)); q4(x0 - 0.07, x1 + 0.07, H, H + 0.08, shade(tn.doorCol, 0.5));                              // a lit edge round the opening
    if (tn.door === "green-doors") {                                             // two open door leaves with panels, a clock over them
      for (const [a, c] of [[x0 - 0.02, x0 + 0.42], [x1 - 0.42, x1 + 0.02]]) { q4(a, c, 0, H, shade(tn.doorCol, 0.10)); for (const z of [0.2, 1.4]) q4(a + 0.07, c - 0.07, z, z + 0.95, shade(tn.doorCol, -0.25)); q4(a, a + 0.03, 0, H, shade(tn.doorCol, 0.4)); }
      const p = at(xm, 2.97), r = 0.27 * p.s; b.fillStyle = "#d8b45e"; b.beginPath(); b.arc(p.x, p.y, r, 0, 7); b.fill(); b.fillStyle = "#f4f1e4"; b.beginPath(); b.arc(p.x, p.y, r * 0.82, 0, 7); b.fill(); b.fillStyle = "#1b1b1f"; b.fillRect(p.x - r * 0.07, p.y - r * 0.6, r * 0.14, r * 0.62); b.fillRect(p.x - r * 0.04, p.y - r * 0.05, r * 0.48, r * 0.12); }
    if (tn.door === "blue-mouth") { q4(x0 - e, x1 + e, 2.95, 3.95, "#070b1e"); for (let k = 0; k < 8; k++) { const a = x0 - e + 0.12 + k * 0.38, on = (k + Math.floor(C.last * 9)) % 4 < 2; poly([at(a, 3.05), at(a + 0.17, 3.05), at(a + 0.33, 3.45), at(a + 0.17, 3.85), at(a, 3.85), at(a + 0.16, 3.45)], on ? "#ffd84a" : shade(tn.doorCol, 0.15)); } }   // the LED board over the mouth: arrows that run (no letters, KYL-21)
    if (ring) { const p = at(xm, 1.3), r = 1.84 * p.s, a = Math.asin(1.3 / 1.84); for (const [w, c] of [[0.24, shade(tn.decoA, 0.1)], [0.1, "#ffffff"]]) { b.lineWidth = w * p.s; b.strokeStyle = c; b.beginPath(); b.arc(p.x, p.y, r, a, Math.PI - a, true); b.stroke(); } }   // the round portal of light (s10 01:33), standing on the ground
    // its light on the court
    const a = at(xm, 0), z = at(xm, 0, -4.2), f = b.createLinearGradient(0, a.y, 0, Math.max(a.y + 1, z.y)); f.addColorStop(0, C.shine[1]); f.addColorStop(1, C.shine[2]);
    b.globalCompositeOperation = "lighter"; b.globalAlpha = C.conf.session === "night" ? 0.9 : 0.5; for (const o of [0, 0.5]) poly([at(x0 - o * 0.2, 0), at(x1 + o * 0.2, 0), at(x1 + 0.5 + o, 0, -4.2), at(x0 - 0.5 - o, 0, -4.2)], f); b.globalAlpha = 1; b.globalCompositeOperation = "source-over";
    const g = C.gap || (C.gap = [{}, {}, {}, {}]), P = [at(x0 - e, -0.02), at(x1 + e, -0.02), at(x1 + e, top), at(x0 - e, top)]; for (let k = 0; k < 4; k++) { g[k].x = P[k].x; g[k].y = P[k].y; }
  }

  /* camera flashes: n places at once, each lit for 1/12 s, never two pictures running at the same spot. at(i, h) -> buffer { x, y, r }, h(k) = steady random numbers of that flash */
  function flashes(t, n, at) {
    const f = Math.floor(t * 24); b.fillStyle = "#ffffff";
    for (let i = 0; i < n; i++) { const k = Math.floor((f + i * 7) / 5), a = (f + i * 7) % 5; if (a > 1) continue; const h = j => { const v = Math.sin(k * 127.1 + i * 311.7 + j * 74.7) * 43758.5453; return v - Math.floor(v); }, p = at(i, h); if (!p) continue;
      const r = Math.max(PX, p.r * (a ? 0.6 : 1)), x = Math.round(p.x), y = Math.round(p.y); b.globalAlpha = 0.9; b.fillRect(x - r / 4, y - r, r / 2, 2 * r); b.fillRect(x - r, y - r / 4, 2 * r, r / 2); b.globalAlpha = 0.3; b.fillRect(x - r * 0.7, y - r * 0.7, 1.4 * r, 1.4 * r); }
    b.globalAlpha = 1;
  }
  function startActors() {
    actx.setTransform(1, 0, 0, 1, 0, 0); actx.clearRect(0, 0, abuf.width, abuf.height); actx.setTransform(AS, 0, 0, AS, 0, 0); actx.imageSmoothingEnabled = false;
    b = actx; drawWalls(); drawCourtLines();
  }

  /* ---------- one frame ---------- */
  function render(t, conf, ctx) {
    if (!C || C.conf !== conf) begin(conf);
    const dt = C.last < 0 ? 0 : Math.max(0, Math.min(0.1, t - C.last)); C.last = t;
    const shot = shotAt(t).id, items = [];
    if (shots[C.shot] !== shots[shot] && root.Body3D && Body3D.live) for (const k of [0, 1]) Body3D.live.delete(k);     // a cut: his head, muscles and cloth start fresh in the new picture, not where the last one (or the match before) left them
    C.shot = shot;
    const cut = root.WalkOnScene.photo.load(PLAYERS[0].id, C.portrait === undefined ? photo() : null);   // his picture without its background: made once, as soon as it is there
    if (shot === "P" && C.portrait === undefined) C.portrait = cut;              // decided on the close-up's first picture, so a slow photo never pops in halfway
    const portrait = shot === "P" && C.portrait;
    b = bMain; bMain.setTransform(1, 0, 0, 1, 0, 0); bMain.imageSmoothingEnabled = false;
    if (!portrait) {
      K.C = C; shots[shot](items, t, dt, K, shot);
      items.sort((a, c) => c.y - a.y).forEach(it => it.draw());
    }
    b = bMain;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    const indoors = "TAP".indexOf(shot) >= 0;
    if (!indoors) presentScene(true);                                        // the match's own last step (grade, dust in the light): no jump at the hand-off
    else if (!portrait) { ctx.drawImage(buf, 0, 0, canvas.width, canvas.height); ctx.drawImage(abuf, 0, 0, canvas.width, canvas.height); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!indoors) drawSunlight();
    if (portrait) root.WalkOnScene.photo.draw(ctx, C, portrait, t - P0, P1 - P0); else if (shot === "P") root.WalkOnScene.photo.bar(ctx, C, t - P0);   // scene-portrait.js; without the photo: the camera on his face in the tunnel, and the bar
    // out of the light: the close-up ends in the glare of the door (5 pictures), and the bowl comes up out of it
    const wash = shot === "P" ? clamp01((t - P1 + 0.085) / 0.085) * 0.75 : shot === "B" ? (1 - ease((t - P1) / 0.42)) * 0.95 : 0;
    if (wash > 0) { ctx.fillStyle = C.v.tunnel.light; ctx.globalAlpha = wash; ctx.fillRect(0, 0, cssW, cssH); ctx.globalAlpha = 1; }
    const dip = cutDip(t);
    if (dip > 0) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = dip; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, cssW, cssH);
      ctx.restore();
    }
  }
  /* Leave the match's camera exactly where the match wants it (end or skip). A skip is a cut: nobody's last pose, hair or cloth goes on from the walk-in. */
  function finish() {
    if (C && C.end) C.end();                                       // what a scene moved in the match's own world goes back to its place
    if (C && C.last < T_END - 0.12) { for (const k of [0, 1]) { JOIN_ST[k].at = -9; if (root.Body3D && Body3D.live) Body3D.live.delete(k); } }
    if (root.Body3D && Body3D.drop) Body3D.drop(["guest", "child", "security", "guard0", "guard1"]);      // nobody the match needs
    F = baseF(); const B = broadcast(); camMode = "broadcast"; CAM_X = B.x; CAM_BACK = -B.y; CAM_H = B.h; HZ = B.hz; b = bMain; C = null;
  }
  const shots = {};                                 // the scenes, one file each: scene-tunnel, -entrance, -bench, -net, -serve
  const K = { C: null, D, cam, place, stand, body, pro, ext, sit, actor, walk, clamp01, ease, lerp, near, shadowAt, box, pole, umpChair, playerChair, restingBag, bagOnBench, BENCH, courtside, from, facing, ramp, mixP, mouth, ground, flashes, broadcast, baseF, startActors, T_END };
  root.WalkOnScene = { shots, bakes: [], render, finish, begin, SHOTS, shotAt: t => shotAt(t).id, state: () => C };
})(typeof window !== "undefined" ? window : globalThis);

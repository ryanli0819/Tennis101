// =====================================================================
// GALLERY — the rotating-cylinder pick-your-pro scene (HQ-20261201-002.B). Owner: Front-end Menus Builder.
// Spec: ORDERS.md 2.1; interfaces and sign-off: src/lockerroom/GALLERY-INTERFACES.md (matches INTERFACE.md and Kyle's ruling).
// Loading this file only DEFINES things: window.Gallery and window.GalleryLogic, no listener, no rAF, no DOM, no style.
//
//   Gallery.open({ venue: "wimbledon"|"roland-garros"|"us-open"|"australian-open", seats: 1|2, selected?: id, mount?: Element,
//                  extra?: Element, onPick?(picks), onBack?(), onExit?() })      picks = { "0": playerId[, "1": playerId] }
//   Gallery.close()           Gallery.setVenue(venue)  (re-dresses the pros and repaints the room live)      Gallery.isOpen()
// The venue decides the court surface (LockerVenues, src/lockerroom/venues.js), so the kit every pro wears and the room behind him.
//
// A pro WITH a bone table (GalleryPose.pose does not throw NO_BONE_TABLE) is a real figure painted from the 17 turned joints;
// a pro WITHOUT one is a card (name, stats, kit, "NO POSE DATA YET"): no figure, no stand-in, no default pose, no fallback.
// Camera: critically damped spring (GAME-DESIGN, INTERFACE.md), turn starts at 60 % of the snap.
// One canvas, its own rAF loop (started in open(), cancelled in close()), every listener removed on close. The per-frame code is
// whole-number maths on typed arrays (V8's baseline tiers box every double); what is still allocated per frame is measured and
// named in SELF-REVIEW. Panel numbers come only from ROSTER, bodyFor (the game's own skill-adjusted body: applySkills(bodyStats(P), getSkills(P.id))), getSkills, PLAYER_SKILLS and HANDEDNESS, and the PROFILE block from PlayerProfiles (src/players/profiles.js); missing = "—" + GAP.
// =====================================================================
(function (root) {
  "use strict";
  const TAU = Math.PI * 2, PI = Math.PI;

  /* ---------------------------------------------------------------------------------------------------------
     GAME-DESIGN numbers. Every one is a proposal for the Camera Director (his order, step 2) to tune; Ryan approves.
     --------------------------------------------------------------------------------------------------------- */
  const GD = Object.freeze({
    R_FRAC: 0.85,           // GAME-DESIGN: cylinder radius R as a fraction of the stage width (x = cx + R·sin φ). 0.5 → 0.85 on Dec 9: the match-painter figures (arms, racket) are wider than the old capsules and overlapped like a wall
    C: 1.1,                 // GAME-DESIGN: perspective constant, depth scale = (cos φ + C) / (1 + C)
    CULL_DEG: 70,           // SOURCED: ORDERS 2.1 "cull to ±70°"
    FADE_FROM_DEG: 50,      // GAME-DESIGN: cards fade out between this angle and the cull angle, so none pops in or out
    DIM_MIN: 0.45,          // GAME-DESIGN: brightness (alpha on the night backdrop) of a card at 90° off the front
    SNAP_S: 0.40,           // GAME-DESIGN: one-step snap time (the spring has 2 % of the distance left here), within ORDERS 2.1's 0.35–0.5 s
    SNAP_EXTRA_S: 0.03,     // GAME-DESIGN: extra nominal time per additional step of a flick (≤ 3 extra); only places the turn start (the spring has no duration)
    SNAP_MAX_S: 0.5,        // SOURCED: ORDERS 2.1 upper bound of the snap time; the spring is cut here and the carousel snaps to the integer
    SPRING_ZETA: 1,         // GAME-DESIGN (Camera Director, INTERFACE.md): critically damped. springStepQ() is the closed form of ζ = 1 only
    SPRING_OMEGA: 14.583,   // GAME-DESIGN (Camera Director): rad/s; a 1-card step from rest has (1 + ωt)·e^(−ωt) = 2 % of the distance left at t = 0.40 s
    SPRING_REST_POS: 0.01,  // GAME-DESIGN: cards (0.5 px at 400 px wide); at rest below this distance ... (whole-number maths cannot get closer than 0.008)
    SPRING_REST_VEL: 0.08,  // GAME-DESIGN: ... and this speed (cards/s); the 0.5 s cap ends every 1-card snap about as soon (it is at 0.010 cards and 0.07 cards/s there)
    TURN_START_FRAC: 0.6,   // GAME-DESIGN (Camera Director): the turn starts at this fraction of the snap time, so it overlaps the end of the snap
    TURN_S: 0.9,            // GAME-DESIGN: back-to-front turn, within ORDERS 2.1's 0.8–1.0 s (same value as GalleryPose.TURN_S; the curve is Body Motion's)
    ROW_GAP_MS: 70,         // GAME-DESIGN: stat rows roll in this far apart, within ORDERS 2.1's 60–80 ms
    YAW_K: 0.55,            // GAME-DESIGN (Camera's table, ORDERS 2.1 item 2): a neighbour turns toward the axis by YAW_K × its angle off the front. Its card is |cos(YAW_K·φ)| as WIDE FOR ITS HEIGHT (the yaw-only factor); the painted width is that times the depth scale, which also shrinks the height
    MAX_PAINTS: 8,          // SOURCED: ORDERS 2.1 item 10, at most 8 figure paints per frame
    FLOOR_RISE: 0.10,       // GAME-DESIGN: how far up the screen a back card stands, as a fraction of figure height at scale 0
    FIG_H_FRAC: 0.72,       // GAME-DESIGN: front figure height as a fraction of the stage height
    DRAG_STEP_FRAC: 0.2,    // GAME-DESIGN: horizontal drag that moves the carousel one pro, as a fraction of stage width
    INERTIA_S: 0.18,        // GAME-DESIGN: a flick coasts this many seconds' worth of release speed before it snaps
    MAX_FLICK_STEPS: 4,     // GAME-DESIGN: most pros one flick may pass
    WHEEL_THRESHOLD: 50,    // GAME-DESIGN: wheel delta that makes one step
    WHEEL_COOLDOWN_MS: 140, // GAME-DESIGN: minimum time between wheel steps (trackpads send hundreds of events)
    TAP_PX: 8, TAP_MS: 350, // GAME-DESIGN: a press shorter and smaller than this is a tap, not a drag
  });
  const CULL_RAD = GD.CULL_DEG * PI / 180, FADE_RAD = GD.FADE_FROM_DEG * PI / 180;
  const SPR_W = 48, SPR_H = 112, SPR_ASPECT = SPR_W / SPR_H;    // figure / card sprite grid (pixels), painted once or per turn step
  const PANEL = "#0e1729", INK = "#eef3fb", MUTED = "#8b9cbc";   // SOURCED: index.html :root --panel, --ink, --muted
  /* The three decisions Ryan made on Dec 2, 2026, in ONE frozen block. They are RECORDS: each value is the only behaviour in this file, so no code reads them
     (the other values' code paths are deleted). DUPLICATE_PICK "allow" supersedes the provisional rule; ACCENT replaces the old "auto" tint policy;
     RESELECT "stay" supersedes the Camera Director's "hold" ruling and ORDERS 2.1 item 3 (resetTimeline() replays the turn). */
  const OPEN_DECISIONS = Object.freeze({
    DUPLICATE_PICK: "allow",                          // Ryan, Dec 2, 2026: both players may pick the same pro
    ACCENT: "white text, colour on fills",            // Ryan, Dec 2, 2026: names and numbers are always white (#eef3fb); the pro's accent colour only fills the bars and the name underline
    RESELECT: "stay",                                 // Ryan, Dec 2, 2026: a pro who has turned around stays turned around; scrolling back to him does not replay, hold or restart the turn
  });

  /* ---------------------------------------------------------------------------------------------------------
     PURE LOGIC (no DOM; tested by tests/gallery/gallery-logic.test.mjs under node)
     --------------------------------------------------------------------------------------------------------- */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mod = (a, n) => ((a % n) + n) % n;

  /* Signed distance, in cards, of card i from the carousel position pos, wrapped into [-n/2, n/2). */
  const cardDelta = (i, pos, n) => mod(i - pos + n / 2, n) - n / 2;
  /* phi_i = i·2π/N − θ (θ = pos·2π/N), wrapped so the front card is at 0. */
  const cardPhi = (d, n) => d * TAU / n;
  const depthScale = (phi, c) => (Math.cos(phi) + c) / (1 + c);
  const cardX = (phi, cx, R) => cx + R * Math.sin(phi);
  /* 1 inside FADE_FROM, 0 at the cull angle and beyond; smoothstep between. */
  function fadeFor(phi) {
    const a = Math.abs(phi);
    if (a >= CULL_RAD) return 0;
    if (a <= FADE_RAD) return 1;
    const u = (CULL_RAD - a) / (CULL_RAD - FADE_RAD);
    return u * u * (3 - 2 * u);
  }
  const dimFor = phi => GD.DIM_MIN + (1 - GD.DIM_MIN) * Math.max(0, Math.cos(phi));
  const nearest = pos => Math.floor(pos + 0.5);
  const selectedIndex = (pos, n) => mod(nearest(pos), n);
  /* Critically damped spring (ζ = 1), exact closed form, in WHOLE NUMBERS: position and velocity are in 1/1024 card (and per second),
     time is whole milliseconds (dt < 64), e^(−ω·dt) and dt in 1/65536 s come from tables. Every product stays below 2^30 (a small integer in
     V8) while |pos − target| ≤ 8 cards and |velocity| ≤ 100 cards/s (startAnim clamps the velocity). Reason (MEASURED, SELF-REVIEW): V8's baseline tiers allocate a heap number for
     every double a function produces, so the per-frame maths is written so that every value stays a small integer.
     e = pos − to, B = v + ωe:  e' = (e + B·dt)·e^(−ω·dt),  v' = (v − ω·B·dt)·e^(−ω·dt).  A retarget keeps the velocity: no jump.
     a = Int32Array; ip, iv, it = indices of position, velocity and target; dt = ms (0..63). */
  function springStepQ(a, ip, iv, it, dt) {
    const T = TB, e = a[ip] - a[it], b = a[iv] + ((T.omega * e + 128) >> 8), x = T.expw[dt], d = T.dtu[dt];
    a[ip] = a[it] + (((e + ((b * d + 32768) >> 16)) * x + 8192) >> 14);
    a[iv] = ((a[iv] - ((((T.omega * b + 2048) >> 12) * d + 2048) >> 12)) * x + 8192) >> 14;
  }
  /* The release speed a drag may hand to the spring: only toward the target, and no more than ω·distance (above that a critically damped
     spring overshoots once). */
  function releaseVelocity(pos, to, vel) {
    const d = to - pos, lim = GD.SPRING_OMEGA * Math.abs(d);
    if (d * vel <= 0) return 0;
    return vel > 0 ? Math.min(vel, lim) : -Math.min(-vel, lim);
  }
  /* Where a release at pos with velocity vel (cards/s) comes to rest: the nearest pro after a capped coast. */
  const snapTarget = (pos, vel) => Math.floor(pos + clamp(vel * GD.INERTIA_S, -GD.MAX_FLICK_STEPS, GD.MAX_FLICK_STEPS) + 0.5);
  function snapDuration(dist) {
    const extra = Math.min(Math.max(Math.ceil(dist) - 1, 0), 3);
    return Math.min(GD.SNAP_MAX_S, GD.SNAP_S + extra * GD.SNAP_EXTRA_S);
  }
  /* ---- the tables the per-frame code reads (built on first use, not at load: loading this file computes nothing) ----
     A circle is 16384 units; sin and the depth scale / brightness of a card come from tables indexed by its angle off the front. */
  const CIRC = 16384, CULL_U = Math.round(GD.CULL_DEG / 360 * CIRC), YAW_MIN = 0.06;   // YAW_MIN: ENGINEERING, a card is never narrower than 6% (as before)
  let TB = null;
  function tables(n) {
    if (!TB) {
      const sin = new Int16Array(CIRC), yw = new Int16Array(CULL_U + 1), sc = new Int16Array(CULL_U + 1), al = new Uint8Array(CULL_U + 1), expw = new Int32Array(64), dtu = new Int32Array(64);
      for (let i = 0; i < CIRC; i++) sin[i] = Math.round(Math.sin(i * TAU / CIRC) * 4096);
      for (let a = 0; a <= CULL_U; a++) { const phi = a * TAU / CIRC; sc[a] = Math.round(depthScale(phi, GD.C) * 4096); yw[a] = Math.round(Math.max(YAW_MIN, Math.abs(Math.cos(GD.YAW_K * phi))) * 4096); al[a] = Math.round(fadeFor(phi) * dimFor(phi) * 32); }
      for (let ms = 0; ms < 64; ms++) { expw[ms] = Math.round(Math.exp(-GD.SPRING_OMEGA * ms / 1000) * 16384); dtu[ms] = Math.round(ms * 65536 / 1000); }
      TB = { sin, sc, yw, al, expw, dtu, ci: null, n: 0, omega: Math.round(GD.SPRING_OMEGA * 256) };      // omega in 1/256 rad/s
    }
    if (TB.n !== n) { const ci = new Int32Array(n + 1); for (let i = 0; i <= n; i++) ci[i] = Math.round(i * CIRC / n); TB.ci = ci; TB.n = n; }
    return TB;
  }
  /* Neighbour yaw toward the axis as a width-for-its-height factor in 1/4096 for a card d circle units off the front: |cos(YAW_K·φ)|, never below YAW_MIN.
     This is the yaw-only factor (0.988 / 0.951 / 0.891 at 16.4 / 32.7 / 49.1°, 0.782 at the 70° cull). The painted width also carries the depth scale
     (0.981 / 0.925 / 0.835, 0.687 at the cull), so painted width ÷ front width = 0.969 / 0.88 / 0.74 (MEASURED in the browser: 0.963 / 0.87 / 0.74). */
  function yawQ(d) { return TB.yw[d < 0 ? -d : d]; }
  function makeBufsQ(n) {
    return { d: new Int16Array(n), x: new Int32Array(n), sc: new Int16Array(n), al: new Uint8Array(n), order: new Int16Array(n), count: 0 };
  }
  /* Fills the pooled buffers with the visible cards, back to front in b.order[0..count), in whole numbers: pos in 1/1024 card (any
     integer, wrapped here), cx and R in device pixels. Culls at ±CULL_DEG, then keeps at most MAX_PAINTS by dropping the card(s)
     furthest off the front (the faded ones); a tie (within 1 unit) drops both, so the wall stays symmetric. b.d = signed angle off the
     front in circle units, b.x = pixel x of the card centre, b.sc = depth scale in 1/4096, b.al = brightness in 1/32. Returns the count. */
  function layoutQ(pos, n, cx, R, b) {
    const T = TB, ci = T.ci, sin = T.sin, SC = T.sc, AL = T.al, span = n << 10;
    let pm = pos % span; if (pm < 0) pm += span;
    const k0 = pm >> 10, th = ci[k0] + (((pm & 1023) * (ci[k0 + 1] - ci[k0])) >> 10);
    let m = 0;
    for (let i = 0; i < n; i++) {
      let d = (ci[i] - th) & 16383; if (d > 8192) d -= 16384;
      b.d[i] = d;
      if ((d < 0 ? -d : d) <= CULL_U) b.order[m++] = i;
    }
    while (m > GD.MAX_PAINTS) {
      let far = 0;
      for (let k = 0; k < m; k++) { let a = b.d[b.order[k]]; if (a < 0) a = -a; if (a > far) far = a; }
      for (let k = 0; k < m;) { let a = b.d[b.order[k]]; if (a < 0) a = -a; if (a >= far - 1) b.order[k] = b.order[--m]; else k++; }
    }
    for (let k = 0; k < m; k++) {
      const i = b.order[k], d = b.d[i], a = d < 0 ? -d : d;
      b.sc[i] = SC[a]; b.al[i] = AL[a]; b.x[i] = cx + ((R * sin[d & 16383]) >> 12);
    }
    for (let k = 1; k < m; k++) {                       // insertion sort, smallest scale (furthest back) first
      const i = b.order[k]; let j = k - 1;
      while (j >= 0 && b.sc[b.order[j]] > b.sc[i]) { b.order[j + 1] = b.order[j]; j--; }
      b.order[j + 1] = i;
    }
    b.count = m;
    return m;
  }

  /* ---- colour: the accent rule (ORDERS 2.4, Ryan's policy of Dec 2, 2026) ---- */
  function hexToRgb(h) {
    const m = /^#([0-9a-f]{6})$/i.exec(String(h)); if (!m) return null;
    const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255];
  }
  /* acc = the "accent" object of datasets/players/<id>/gallery.json (ORDERS 2.2) or null. Ryan's policy (Dec 2, 2026): text is ALWAYS white, the accent only FILLS
     (stat bars, name underline). No accent → gap: true and a neutral fill, no invented tint. */
  function accentStyle(acc) {
    if (!acc || typeof acc.hex !== "string" || hexToRgb(acc.hex) == null) return { gap: true, hex: null, fill: MUTED };
    return { gap: false, hex: acc.hex, fill: acc.hex };
  }

  /* ---- handedness, names, seats ---- */
  function handLabel(id, H) {
    if (!H || typeof H.lefty !== "function") return null;
    try { return H.lefty(id) ? "LEFT" : "RIGHT"; } catch (e) { return null; }
  }
  function titleName(P) {
    const t = s => String(s).toLowerCase().replace(/(^|[ \-'])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
    return (P.first ? String(P.first) + " " : "") + (P.last ? t(P.last) : "");
  }

  /* ---- panel rows: EVERY number comes from a source object; a missing value is "—" and is listed in gaps ---- */
  const DASH = "—";
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v.toFixed(d) : null);
  /* src = { bodyFor(P), getSkills(id), SKILLS: [{id,name}], HANDEDNESS, PLAYER_SKILLS } (all injected: tests pass doubles).
     bodyFor(P) is the match's own BODY entry (index.html: applySkills(bodyStats(P), getSkills(P.id))), so TOP / ACCEL / REACH are what the pro runs with in the game.
     There is no body-only fallback: a missing bodyFor or value is a dash and a gap (G2). */
  function statRows(P, src) {
    const gaps = [];
    let body = null;
    try { body = src.bodyFor ? src.bodyFor(P) : null; } catch (e) { body = null; }
    if (!body) gaps.push("bodyFor(" + P.id + ")");
    const hand = handLabel(P.id, src.HANDEDNESS);
    const tiles = [
      { key: "height", label: "HEIGHT", unit: "M",    t: num(P.heightM, 2) },
      { key: "weight", label: "WEIGHT", unit: "KG",   t: num(P.weightKg, 0) },
      { key: "reach",  label: "REACH",  unit: "M",    t: body ? num(body.reach, 2) : null },
      { key: "hand",   label: "HAND",   unit: "",     t: hand },
      { key: "top",    label: "TOP", unit: "M/S", t: body ? num(body.top, 1) : null },
      { key: "accel",  label: "ACCEL",  unit: "M/S²", t: body ? num(body.accel, 1) : null },
    ];
    for (const r of tiles) { r.gap = r.t == null; if (r.gap) { gaps.push(r.key + "(" + P.id + ")"); r.t = DASH; } }
    /* A pro without a PLAYER_SKILLS row has no rated skills: getSkills() would answer a neutral 10 for every skill, which is a default
       for a missing datum (G2), so every bar shows "—" and the gap is listed. */
    let sk = null;
    const rated = !!(src.PLAYER_SKILLS && src.PLAYER_SKILLS[P.id]);
    if (rated) { try { sk = src.getSkills ? src.getSkills(P.id) : null; } catch (e) { sk = null; } }
    const list = Array.isArray(src.SKILLS) ? src.SKILLS : [];
    if (!rated) gaps.push("PLAYER_SKILLS(" + P.id + ")"); else if (!sk) gaps.push("getSkills(" + P.id + ")");
    const skills = list.map(s => {
      const v = sk ? sk[s.id] : null, ok = typeof v === "number" && isFinite(v);
      if (!ok && rated) gaps.push("skill " + s.id + "(" + P.id + ")");
      return { id: s.id, name: s.name, value: ok ? v : null, t: ok ? String(v) : DASH, frac: ok ? clamp(v / 20, 0, 1) : 0, gap: !ok };
    });
    return { tiles, skills, gaps };
  }

  /* ---- PROFILE block (Body Scout, Ryan Dec 10: "fill in all the stats"): the real player card, from window.PlayerProfiles
     (src/players/profiles.js, generated from datasets/players/<id>/profile.json; every value SOURCED, a null has its reason there).
     prof = PlayerProfiles[P.id] or undefined; now = a Date (today: AGE is computed from the birth date at this date).
     Same gap rule as statRows: a missing value is "—" and is listed in gaps. Returns { items: [{ key, label, t, gap }], aria, gaps }. */
  function ageOn(born, now) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(born || "")); if (!m || !now || !isFinite(now.getTime())) return null;
    const y = +m[1], mo = +m[2], d = +m[3], ny = now.getFullYear(), nm = now.getMonth() + 1, nd = now.getDate();
    const a = ny - y - (nm < mo || (nm === mo && nd < d) ? 1 : 0);
    return a >= 0 && a < 120 ? a : null;
  }
  const isInt = v => typeof v === "number" && isFinite(v) && Math.floor(v) === v;
  function profileRows(P, prof, now) {
    const p = prof && typeof prof === "object" ? prof : null, gaps = [];
    if (!p) gaps.push("PlayerProfiles(" + P.id + ")");
    const g = k => (p ? p[k] : null);
    const age = p ? ageOn(p.born, now) : null;
    const retired = g("status") === "retired";
    const rank = retired ? "RETIRED" : isInt(g("rank")) ? "#" + g("rank") : null;
    const hand = g("hand") === "right" ? "RH" : g("hand") === "left" ? "LH" : null;
    const bh = g("backhand") === "two-handed" ? "2HBH" : g("backhand") === "one-handed" ? "1HBH" : null;
    const won = g("won"), lost = g("lost");
    const items = [
      { key: "age",    label: "AGE",         t: age == null ? null : String(age) },
      { key: "rank",   label: "RANK",        t: rank },
      { key: "high",   label: "CAREER HIGH", t: isInt(g("careerHigh")) ? "#" + g("careerHigh") : null },
      { key: "titles", label: "TITLES",      t: isInt(g("titles")) ? String(g("titles")) : null },
      { key: "slams",  label: "SLAMS",       t: isInt(g("slams")) ? String(g("slams")) : null },
      { key: "wl",     label: "W–L",         t: isInt(won) && isInt(lost) ? won + "–" + lost : null },
      { key: "plays",  label: "PLAYS",       t: hand && bh ? hand + " · " + bh : null },
      { key: "pro",    label: "TURNED PRO",  t: isInt(g("turnedPro")) ? String(g("turnedPro")) : null },
    ];
    for (const r of items) { r.gap = r.t == null; if (r.gap) { if (p) gaps.push("profile " + r.key + "(" + P.id + ")"); r.t = DASH; } }
    const by = Object.fromEntries(items.map(r => [r.key, r]));
    const list = p && Array.isArray(p.slamList) ? p.slamList : [];
    const slams = by.slams.gap ? "Grand Slam titles unknown" : by.slams.t + " Grand Slam title" + (by.slams.t === "1" ? "" : "s") + (list.length ? " (" + list.join(", ") + ")" : "");
    const aria = !p ? "No profile yet." :
      "Age " + by.age.t + ", " + (retired ? "retired" : by.rank.gap ? "ranking unknown" : "ranked " + by.rank.t.slice(1) + (p.rankAsOf ? " as of " + p.rankAsOf : "")) +
      ", career high " + (by.high.gap ? "unknown" : by.high.t.slice(1)) + ", " + by.titles.t + " titles, " + slams + ", win–loss " + by.wl.t +
      ", turned pro " + by.pro.t + ".";
    return { items, aria, gaps };
  }

  /* ---- colours of a pro's kit for the court ---- */
  function shade(hex, amt) {
    const c = hexToRgb(hex); if (!c) return hex;
    const f = u => Math.max(0, Math.min(255, Math.round(u + (amt > 0 ? 255 - u : u) * amt)));
    return "#" + [f(c[0]), f(c[1]), f(c[2])].map(v => v.toString(16).padStart(2, "0")).join("");
  }
  /* G2: no default for a missing datum. A pro without an outfit for the court, or without a skin tone, is a named error. */
  function outfitFor(P, surface) {
    const o = P.outfits && P.outfits[surface];
    if (!o || !o.shirt || !o.shorts) throw new Error("GALLERY: no outfit for player " + P.id + " on " + JSON.stringify(surface) + " (needs shirt and shorts in ROSTER/looks)");
    if (!P.skin) throw new Error("GALLERY: no skin tone for player " + P.id + " (src/players/looks.js)");
    return o;
  }

  /* ---------------------------------------------------------------------------------------------------------
     SEAMS (documented in GALLERY-INTERFACES.md). The scene calls four modules, each REQUIRED (no stub, no fallback): a missing one makes
     open() throw a named error. HeadPaint + Portrait: index.html (the same look data as the match's sprite and aim head);
     GalleryData: src/lockerroom/gallery-data.js (accent per pro and court); GalleryPose: src/body/gallery-pose.js (Body Motion).
     --------------------------------------------------------------------------------------------------------- */
  /* The pose each pro shows after his turn. GAME-DESIGN (two poses exist, both GalleryPose's): the default is arms_crossed_shrug;
     Fils shows arms_relaxed_hang because his crossed pose breaks the 30 deg shoulder adduction limit at the 0.87 anchor
     (96 of 601 frames, peak 33.57 deg, MEASURED by the Body Motion Engineer and re-run here in tests/gallery-skeletons.test.mjs),
     while arms_relaxed_hang has 0 frames over any limit for all 22. */
  const POSE_DEFAULT = "arms_crossed_shrug";
  const POSE_BY_PRO = Object.freeze({ fils: "arms_relaxed_hang" });
  const poseFor = id => POSE_BY_PRO[id] || POSE_DEFAULT;
  const SEAMS = ["HeadPaint", "Portrait", "GalleryData", "GalleryPose", "LockerVenues"];
  function seam(name) {
    const m = root[name];
    if (!m || typeof m !== "object") throw new Error("GALLERY: window." + name + " is not loaded (no stub, no fallback)");
    return m;
  }

  const logic = Object.freeze({ GD, OPEN_DECISIONS, cardDelta, cardPhi, depthScale, cardX, fadeFor, dimFor, nearest, selectedIndex, springStepQ, releaseVelocity, snapTarget, snapDuration,
    tables, makeBufsQ, layoutQ, yawQ, CIRC, CULL_U, hexToRgb, accentStyle, handLabel, titleName, statRows, profileRows, ageOn, shade, outfitFor, mod, clamp, DASH, SPR_W, SPR_H, POSE_DEFAULT, POSE_BY_PRO, poseFor, SEAMS });

  if (typeof document === "undefined") {                     // node: logic only
    if (typeof module !== "undefined" && module.exports) module.exports = { GalleryLogic: logic };
    return;
  }

  /* ---------------------------------------------------------------------------------------------------------
     SCENE
     --------------------------------------------------------------------------------------------------------- */
  const CSS = `
  .gx { position: fixed; inset: 0; z-index: 70; display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto; background: #070d1a; color: var(--ink, ${INK});
        font-family: var(--f-name, "Barlow Condensed", "Arial Narrow", sans-serif); user-select: none; -webkit-user-select: none; overflow: hidden; }
  .gx.gx-inline { position: absolute; }
  .gx-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 2px 10px; padding: 8px 14px 6px; min-height: 44px; }
  .gx-name { font: 700 clamp(24px, 6vw, 40px)/1.05 var(--f-name, sans-serif); letter-spacing: .01em; border-bottom: 3px solid var(--gx-fill, ${MUTED}); padding-bottom: 2px; color: ${INK}; grid-column: 1; grid-row: 1; line-height: 1.05; white-space: normal; overflow-wrap: anywhere; }   /* the FULL name, on its own row beside EXIT, wrapping to a second line on a narrow screen; never an ellipsis */
  .gx-head:not(.gx-hasexit) .gx-name { grid-column: 1 / -1; }
  .gx-sub { grid-column: 1; grid-row: 2; font: 11px var(--f-pix, "Courier New", monospace); letter-spacing: .08em; color: var(--muted, ${MUTED}); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gx-seat { grid-column: 2; grid-row: 2; margin-left: auto; font: 11px var(--f-pix, monospace); letter-spacing: .08em; padding: 6px 8px; border-radius: 3px; background: var(--ball, #d8ee4c); color: var(--chip-ink, #0a1120); white-space: nowrap; }
  .gx-stage { position: relative; min-height: 0; overflow: hidden; }
  .gx-cv { display: block; width: 100%; height: 100%; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; outline: none; }
  .gx-cv:active { cursor: grabbing; }
  .gx-cv:focus-visible { outline: 3px solid var(--ball, #d8ee4c); outline-offset: -3px; }
  .gx-panel { background: var(--panel, ${PANEL}); border-top: 3px solid var(--gx-venue, #2a3b5e); padding: 10px 14px; display: grid; gap: 8px; overflow: auto; min-height: 0; }
  .gx-top { display: grid; grid-template-columns: 96px 1fr; gap: 10px; align-items: stretch; }
  .gx-portrait { width: 96px; height: 96px; image-rendering: pixelated; border: 1px solid var(--line, #2a3b5e); border-radius: 4px; background: #16233c; }
  .gx-tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
  .gx-tile { background: #16233c; border-radius: 4px; padding: 4px 6px; min-width: 0; }
  .gx-tile b { display: block; font: 600 15px var(--f-num, ui-monospace, monospace); color: ${INK}; }
  .gx-tile b.gap { color: var(--muted, ${MUTED}); }
  .gx-tile span { display: block; white-space: pre-line; font: 11px/1.25 var(--f-pix, monospace); letter-spacing: .03em; color: var(--muted, ${MUTED}); }
  .gx-skills { display: grid; gap: 3px 14px; }
  .gx-skill { display: grid; grid-template-columns: 74px 1fr 24px; gap: 8px; align-items: center; }
  .gx-skill .lbl { font: 500 14px var(--f-name, sans-serif); color: var(--muted, ${MUTED}); letter-spacing: .03em; }
  .gx-skill .bar { height: 7px; background: #16233c; border-radius: 2px; position: relative; overflow: hidden; }
  .gx-skill .bar i { position: absolute; inset: 0 auto 0 0; background: var(--gx-fill, ${MUTED}); border-radius: 2px; }
  .gx-skill .n { font: 600 13px var(--f-num, monospace); text-align: right; color: ${INK}; }
  .gx-skill .n.gap { color: var(--muted, ${MUTED}); }
  .gx-prof { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; border-top: 1px solid var(--line, #2a3b5e); padding-top: 6px; }   /* PROFILE: the real player card (src/players/profiles.js) */
  .gx-prof .gx-tile { padding: 3px 5px; }
  .gx-prof .gx-tile b { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: clip; }
  .gx-prof .gx-tile span { font-size: 10px; line-height: 1.15; }
  .gx-r { opacity: 0; transform: translateY(5px); }
  .gx-r.on { opacity: 1; transform: none; transition: opacity .14s, transform .14s; }
  .gx-exit { grid-column: 2; grid-row: 1; align-self: start; min-width: 44px; padding: 0 10px; font-size: 14px; }
  @media (max-width: 339px) { .gx-sub { grid-column: 1 / -1; } .gx-seat { grid-column: 1 / -1; grid-row: 3; margin-left: 0; justify-self: start; } }   /* a narrow phone: the banner gets its own line under the sub line */
  .gx-extra { flex: 1 0 100%; }
  .gx-extra button { min-height: 44px; }
  .gx-foot { flex-wrap: wrap; display: flex; gap: 8px; padding: 8px 14px calc(8px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--line, #2a3b5e); background: var(--panel, ${PANEL}); }
  .gx-btn { min-width: 44px; min-height: 44px; padding: 0 14px; font: 700 18px var(--f-name, sans-serif); letter-spacing: .04em; color: var(--ink, ${INK}); background: #16233c; border: 1px solid var(--line, #2a3b5e); border-radius: 6px; cursor: pointer; user-select: none; -webkit-user-select: none; }
  .gx-btn:hover { border-color: #3c5180; }
  .gx-btn:focus-visible { outline: 3px solid var(--ball, #d8ee4c); outline-offset: 2px; }
  .gx-pick { flex: 1; background: var(--ball, #d8ee4c); color: var(--chip-ink, #0a1120); border-color: var(--ball, #d8ee4c); }
  .gx-nopose { position: absolute; transform: translateY(-50%); text-align: center; pointer-events: none; opacity: 0; transition: opacity .2s; padding: 8px 6px; font: 700 13px/1.15 var(--f-name, sans-serif); letter-spacing: .06em; color: var(--ink, ${INK}); background: rgba(14,23,41,.92); border: 1px dashed #3c5180; border-radius: 4px; }
  .gx-nopose.on { opacity: 1; }
  .gx-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  @media (min-width: 700px) {
    .gx { grid-template-columns: minmax(0, 1fr) 360px; grid-template-rows: auto minmax(0, 1fr) auto; }
    .gx-head, .gx-foot { grid-column: 1 / 3; }
    .gx-head { grid-template-columns: minmax(0, 1fr) auto auto; }                       /* wide: name, banner and EXIT on one row again (the sub line below) */
    .gx-seat { grid-column: 2; grid-row: 1; margin-left: 0; } .gx-exit { grid-column: 3; } .gx-sub { grid-column: 1 / -1; } .gx-head:not(.gx-hasexit) .gx-name { grid-column: 1; }
    .gx-panel { border-top: 0; border-left: 1px solid var(--line, #2a3b5e); grid-column: 2; grid-row: 2; align-content: start; }
    .gx-stage { grid-column: 1; grid-row: 2; }
  }
  @media (max-height: 520px) { .gx-skills { grid-template-columns: 1fr 1fr; } .gx-head { padding-top: 4px; padding-bottom: 2px; } .gx-panel { padding: 6px 10px; gap: 6px; } .gx-skill { grid-template-columns: 58px 1fr 22px; gap: 6px; } }
  @media (max-width: 699px) { .gx-panel { max-height: 48vh; max-height: 48dvh; } }   /* portrait: the panel scrolls instead of squeezing the figure */
  @media (prefers-reduced-motion: reduce) { .gx-r.on, .gx-nopose { transition: none; } }`;

  /* ---- scene state ----
     Everything the per-frame code reads or writes is a WHOLE NUMBER in a preallocated typed array (K, O, S.u ...): positions in 1/1024
     card, angles in 1/16384 circle, times in whole milliseconds, pixels in device pixels, alpha in 1/32. Reason (MEASURED, see SELF-REVIEW):
     V8's baseline tiers allocate a heap number for every double a function produces and keep once-per-frame code in those tiers for
     ~1000+ frames, while whole numbers stay small integers and allocate nothing. The few places that must use doubles are named in
     SELF-REVIEW (the GalleryPose call and the figure repaint of a pro with a bone table while he turns). */
  const S = { open: false };                 // everything else lives here; reset on close
  const dbg = { frames: 0, paints: 0, figures: 0, maxFigures: 0, timing: false, frameMsSum: 0, frameMsMax: 0, stubNoted: false, figurePaints: 0 };
  const K = new Int32Array(48);
  const K_ANIM = 0, K_SEL = 1, K_TARGET = 2, K_DRAG = 3, K_TURN_ON = 4, K_REVEAL_ON = 5, K_REDUCED = 6, K_DIRTY = 7, K_WANT = 8, K_COUNT = 9, K_RESIZE = 10, K_N = 11, K_ROWS = 12,
        K_SPX = 13, K_SPY = 14, K_SPW = 15, K_SPH = 16, K_POSED = 17, K_POS = 18, K_VEL = 19, K_TO = 20, K_T0 = 21, K_TURNAT = 22, K_TURN0 = 23, K_SEL0 = 24, K_REVEAL = 25,
        K_LAST = 26, K_CX = 27, K_R = 28, K_FIGW = 29, K_FIGH = 30, K_FLOOR = 31, K_NOPOSE_ON = 32, K_P1 = 33, K_BW = 34, K_BH = 35, K_UBASE = 36;
  const MAXP = GD.MAX_PAINTS;
  const O = { id: new Int32Array(MAXP), dx: new Int32Array(MAXP), dy: new Int32Array(MAXP), dw: new Int32Array(MAXP), dh: new Int32Array(MAXP),
              ex: new Int32Array(MAXP), ey: new Int32Array(MAXP), ew: new Int32Array(MAXP), eh: new Int32Array(MAXP), al: new Uint8Array(MAXP), sa: new Uint8Array(MAXP),
              hx0: new Int32Array(MAXP), hx1: new Int32Array(MAXP), hy0: new Int32Array(MAXP), hy1: new Int32Array(MAXP) };
  // alpha as 33 ready-made number objects. MEASURED (micro test, 17 sets/frame): a plain array that ends with a non-number keeps its numbers as
  // objects, so reading one allocates nothing (0.2 B/frame); a double array or Float64Array boxes every read (70 B), a string is parsed every set (70 B).
  const ALPHA = []; for (let i = 0; i <= 32; i++) ALPHA.push(i / 32); ALPHA.push("end: keeps the array of objects, not of raw doubles");
  /* constants derived from GD, as whole numbers (a test checks each against its GD value) */
  const TURN_Q = Math.ceil(1024 * 1024 / (GD.TURN_S * 1000));         // turn progress u (0..1024) = (ms since the turn started × TURN_Q) >> 10: 1166 → 1024 at 900 ms
  const ROW_Q = Math.round(1048576 / GD.ROW_GAP_MS);                  // rows shown = 1 + ((ms since the reveal × ROW_Q) >> 20)
  const CAP_MS = Math.round(GD.SNAP_MAX_S * 1000), REST_POS_Q = Math.round(GD.SPRING_REST_POS * 1024), REST_VEL_Q = Math.round(GD.SPRING_REST_VEL * 1024), FLOOR_RISE_Q = Math.round(GD.FLOOR_RISE * 256);

  function reduced() { return !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches); }

  /* ---- the card of a pro WITHOUT a bone table: his kit and a "no pose data" frame; no body, no stand-in figure, no default pose ---- */
  function paintCard(i) {
    const g = S.sg[i], o = S.outfits[i];
    g.clearRect(0, 0, SPR_W, SPR_H);
    g.fillStyle = "#101b31"; g.fillRect(1, 1, SPR_W - 2, SPR_H - 2);
    g.strokeStyle = "#2f4470"; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(2, 2, SPR_W - 4, SPR_H - 4); g.setLineDash([]);
    g.fillStyle = o.shirt; g.fillRect(9, 38, 30, 18); g.fillStyle = o.shorts; g.fillRect(9, 58, 30, 14);          // the kit as two swatches, not a body
    g.strokeStyle = "rgba(238,243,251,.45)"; g.lineWidth = 1; g.strokeRect(8.5, 37.5, 31, 35);
  }

  /* ---- the figure of a pro WITH a bone table: the joints GalleryPose returns, as capsules in the pro's kit ----
     Joints are in the stage frame (INTERFACE.md): y up, camera at +z, x = the player's right when he faces the camera, so a front-facing
     player's right is on the viewer's LEFT: screen x = −x. Joints arrive already turned; they are never rotated again here. Radii are the
     skeleton's own (BodySkeleton.skeletonFor(id).radiiM). Colours come from ROSTER[i].outfits[surface] and skin. This is a plain capsule
     painter, not the match painter (the Artist's extraction replaces it on Dec 3 with the real one). */
  const SEGMAX = 24, FIG_M = 2.02;
  /* Allocation (MEASURED, perf.mjs): a double passed to a canvas call, or read out of a Float64Array, is boxed on the heap in the baseline tiers, so the
     capsules go to the canvas as whole sprite pixels (Int32Array → small integers, nothing boxed), the order key is whole millimetres, and the two
     arguments of the pose call (t, u) come from tables of ready-made number objects (as ALPHA). The sprite is 48×112 px: half a pixel of rounding. */
  const PF = { hm: new Float64Array(3), sm: new Float64Array(3), a: new Float64Array(3), b: new Float64Array(3), z: new Int32Array(SEGMAX), w: new Int32Array(SEGMAX),
               p: new Int32Array(SEGMAX * 4), ord: new Int8Array(SEGMAX), col: new Array(SEGMAX).fill("#000"), n: 0, s: SPR_H / FIG_M, hx: 0 };
  const HEAD_W = Math.round(0.19 * SPR_H / FIG_M), HEAD_H = Math.round(0.25 * SPR_H / FIG_M);          // the head rect in sprite pixels
  const UQ = []; for (let i = 0; i <= 1024; i++) UQ.push(i / 1024); UQ.push("end");                  // pose u for each of the 1025 turn steps
  const TQ = []; for (let ms = 0; ms <= 4000; ms++) TQ.push(ms / 1000); TQ.push("end");              // pose t for each whole ms since the selection, up to 4 s
  function pfAdd(A, B, r, col) {                        // one capsule from joint A to joint B, radius r (m)
    const k = PF.n++, s = PF.s, p = PF.p, q = k * 4;
    p[q] = Math.round(SPR_W / 2 - (A[0] - PF.hx) * s); p[q + 1] = Math.round(SPR_H - 4 - A[1] * s); p[q + 2] = Math.round(SPR_W / 2 - (B[0] - PF.hx) * s); p[q + 3] = Math.round(SPR_H - 4 - B[1] * s);
    PF.z[k] = Math.round((A[2] + B[2]) * 500); const w = Math.round(2 * r * s); PF.w[k] = w < 1 ? 1 : w; PF.col[k] = col;
  }
  const SIDE = ["left", "right"].map(n => ({ sh: n + "Shoulder", el: n + "Elbow", wr: n + "Wrist", ix: n + "Index", hip: n + "Hip", kn: n + "Knee", an: n + "Ankle", toe: n + "Toe" }));   // joint names built once, not per call
  function pfPart(out, A, B, f) { out[0] = A[0] + (B[0] - A[0]) * f; out[1] = A[1] + (B[1] - A[1]) * f; out[2] = A[2] + (B[2] - A[2]) * f; }
  /* THE MATCH PAINTER (Ryan, Dec 9: the capsule figures "look like a worm without human features"). With window.ProPaint (index.html)
     every pro is the match's own drawPlayer at his real height in his kit for the court: face, hair, collar, hands, shoes. Both views
     are painted once per dress (S.fig[i]); the back-to-front turn is a flip: the back view narrows to its edge, then the front view
     opens out (|cos| of the turn), on the same 0.9 s timeline. */
  function paintFigureFP(i) {
    const g = S.sg[i], f = S.fig[i], u = S.u[i], front = u >= 512, k = Math.abs(Math.cos(Math.PI * u / 1024));
    const W = g.canvas.width, H = g.canvas.height, w = Math.max(Math.round(W * 0.14), Math.round(W * k));   // never thinner than his side view
    S.pu[i] = u; dbg.figurePaints++;
    g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
    g.drawImage(front ? f.front : f.back, Math.round((W - w) / 2), 0, w, H);
  }
  function paintFigure(i) {
    if (S.fp) return paintFigureFP(i);
    const P = S.roster[i], o = S.outfits[i], g = S.sg[i], rad = S.skel[i].radiiM, shoulderM = S.skel[i].L.shoulder, uq = S.u[i];
    const tms = i === K[K_SEL] ? K[K_LAST] - K[K_SEL0] : 0;
    const J = S.pose.pose(S.poseId[i], tms >= 0 && tms < TQ.length - 1 ? TQ[tms] : tms * 0.001, P.id, UQ[uq]);                     // already-turned joints; read now, before the next call for this id
    S.pu[i] = uq; dbg.figurePaints++;
    const skin = P.skin, shirt = o.shirt, upper = o.sleeveless ? skin : shirt, fore = o.armSleeves || skin, foreR = o.sleeve || fore, shorts = o.shorts, hm = PF.hm, sm = PF.sm, A = PF.a, B = PF.b;
    for (let a = 0; a < 3; a++) { hm[a] = (J.leftHip[a] + J.rightHip[a]) / 2; sm[a] = (J.leftShoulder[a] + J.rightShoulder[a]) / 2; }
    PF.n = 0; PF.hx = hm[0];
    pfAdd(hm, sm, shoulderM * 0.36, shirt);                                         // trunk
    pfAdd(J.leftHip, J.rightHip, rad.thigh * 0.8, shorts);                           // pelvis
    for (let q = 0; q < 2; q++) {
      const N = SIDE[q], f = q === 0 ? fore : foreR;
      pfAdd(J[N.sh], J[N.el], rad.upperArm, upper); pfAdd(J[N.el], J[N.wr], rad.forearm, f); pfAdd(J[N.wr], J[N.ix], rad.hand, skin);
      pfAdd(J[N.hip], J[N.kn], rad.thigh, o.capri ? shorts : skin);
      if (!o.capri) { pfPart(A, J[N.hip], J[N.kn], 0.55); pfAdd(J[N.hip], A, rad.thigh * 1.04, shorts); }
      pfAdd(J[N.kn], J[N.an], rad.shank, skin);
      if (o.socks) { pfPart(B, J[N.kn], J[N.an], 0.6); pfAdd(B, J[N.an], rad.shank * 1.05, o.socks); }
      pfAdd(J[N.an], J[N.toe], rad.foot * 1.3, o.shoes || skin);
    }
    A[0] = J.nose[0]; A[1] = J.nose[1] + 0.03; A[2] = J.nose[2]; pfAdd(sm, A, rad.neck, skin);                    // neck
    const m = PF.n, ord = PF.ord;
    for (let k = 0; k < m; k++) ord[k] = k;
    for (let k = 1; k < m; k++) { const c = ord[k]; let j = k - 1; while (j >= 0 && PF.z[ord[j]] > PF.z[c]) { ord[j + 1] = ord[j]; j--; } ord[j + 1] = c; }   // far first
    g.clearRect(0, 0, SPR_W, SPR_H); g.lineCap = "round";
    for (let k = 0; k < m; k++) {
      const c = ord[k], x = c * 4; g.strokeStyle = PF.col[c]; g.lineWidth = PF.w[c];
      g.beginPath(); g.moveTo(PF.p[x], PF.p[x + 1]); g.lineTo(PF.p[x + 2], PF.p[x + 3]); g.stroke();
    }
    const s = PF.s, hw = HEAD_W, hh = HEAD_H, front = J.nose[2] - sm[2] > 0;
    g.imageSmoothingEnabled = false;
    g.drawImage(front ? S.heads[i].front : S.heads[i].back, Math.round(SPR_W / 2 - (J.nose[0] - PF.hx) * s - hw / 2), Math.round(SPR_H - 4 - (J.nose[1] + 0.13) * s), hw, hh);
  }

  const mk = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };

  /* PHOTOS NEAR THE CHOSEN PRO (Dec 30): about five pros are in view, so only he and NEAR on each side are fetched (all 44 photos were 2.6 MB).
     The front view is for him and his neighbours, the rest have their backs turned. Stepping along fetches the next one ahead of time. */
  const NEAR = 4;
  function figures() {
    const n = S.roster.length, sel = K[K_SEL]; if (!S.fp || sel < 0) return;
    let missing = false;
    for (let i = 0; i < n; i++) {
      const d = Math.min((i - sel + n) % n, (sel - i + n) % n); if (d > NEAR) continue;
      for (const view of d > 1 ? ["back"] : ["back", "front"]) {
        if (!S.fig[i][view].blank) continue;
        const c = S.fp.figure(S.roster[i], S.surface, view, SPR_W, SPR_H, FIG_M);
        if (c.blank) missing = true; else { S.fig[i][view] = c; paintFigure(i); K[K_DIRTY] = 1; }
      }
    }
    const W = root.SpriteWalk;
    if (missing && !S.waiting && W && W.loading && W.loading()) { S.waiting = true; W.onIdle(() => { S.waiting = false; if (S.open) figures(); }); }
  }
  function dress() {                       // paint every pro's card or figure for the current court (open, setSurface)
    const n = S.roster.length, none = S.fp && S.fp.figure({ id: "" }, S.surface, "back", SPR_W, SPR_H, FIG_M);
    for (let i = 0; i < n; i++) {
      const P = S.roster[i]; S.outfits[i] = outfitFor(P, S.surface); S.heads[i] = seam("HeadPaint").prepare(P, S.outfits[i]);
      if (S.fp) S.fig[i] = { back: none, front: none };          // figures() fills them in
      const c = S.spr[i] || (S.spr[i] = mk("canvas")); c.width = S.fp ? S.fig[i].back.width : SPR_W; c.height = S.fp ? S.fig[i].back.height : SPR_H; S.sg[i] = c.getContext("2d");
      if (S.has[i] === 1) paintFigure(i); else paintCard(i);
    }
    K[K_DIRTY] = 1;
    if (K[K_SEL] >= 0) { paintPortrait(); figures(); }
  }
  function paintPortrait() {
    const P = S.roster[K[K_SEL]], g = S.el.portrait.getContext("2d");
    g.imageSmoothingEnabled = false; seam("Portrait").draw(g, P, outfitFor(P, S.surface), "front", 96);
  }
  function paintBadge(w, h, label) {     // "P1" marker on the card P1 picked (two-seat mode)
    const c = S.badge || (S.badge = mk("canvas")); c.width = w; c.height = h; const g = c.getContext("2d");
    g.fillStyle = "#d8ee4c"; g.fillRect(0, 0, w, h); g.fillStyle = "#0a1120"; g.font = "700 " + Math.max(11, Math.round(h * 0.72)) + "px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, w / 2, h / 2 + 1);
  }

  function resize() {                      // runs on open and on window resize, never inside a normal frame
    const st = S.el.stage, r = st.getBoundingClientRect(), W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    S.W = W; S.H = H; S.dpr = dpr;
    S.cv.width = Math.round(W * dpr); S.cv.height = Math.round(H * dpr);          // (resets the context state)
    const figH = Math.min(H * GD.FIG_H_FRAC, W * 0.42 / SPR_ASPECT), figW = figH * SPR_ASPECT, floorY = H * 0.9, cx = W / 2, R = GD.R_FRAC * W;
    K[K_FIGH] = Math.round(figH * dpr); K[K_FIGW] = Math.round(figW * dpr); K[K_FLOOR] = Math.round(floorY * dpr); K[K_CX] = Math.round(cx * dpr); K[K_R] = Math.round(R * dpr);
    S.pxStep = clamp(W * GD.DRAG_STEP_FRAC, 48, 160);
    const bg = S.bg || (S.bg = mk("canvas")); bg.width = S.cv.width; bg.height = S.cv.height;
    const g = bg.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); seam("LockerVenues").draw(g, W, H, cx, floorY, R, S.venue);
    const sp = S.spot || (S.spot = mk("canvas")); sp.width = Math.round(figW * 2.2 * dpr); sp.height = Math.round(figH * 0.5 * dpr); seam("LockerVenues").paintSpot(sp.getContext("2d"), sp.width, sp.height, S.venue);
    K[K_SPW] = sp.width; K[K_SPH] = sp.height; K[K_SPX] = Math.round((cx - figW * 1.1) * dpr); K[K_SPY] = Math.round((floorY - figH * 0.25) * dpr);
    const sh = S.shad || (S.shad = mk("canvas")); sh.width = 128; sh.height = 32; const sg = sh.getContext("2d"); sg.fillStyle = "#000"; sg.beginPath(); sg.ellipse(64, 16, 64, 16, 0, 0, TAU); sg.fill();
    K[K_BW] = Math.round(30 * dpr); K[K_BH] = Math.round(18 * dpr); paintBadge(K[K_BW], K[K_BH], "P1");
    S.el.nopose.style.left = (cx - figW / 2 + figW * 0.04) + "px"; S.el.nopose.style.top = (floorY - figH * 0.78) + "px"; S.el.nopose.style.width = (figW * 0.92) + "px";
    S.g.setTransform(1, 0, 0, 1, 0, 0); S.g.imageSmoothingEnabled = false;        // the scene draws in device pixels with whole numbers
    K[K_RESIZE] = 0; K[K_DIRTY] = 1;
  }

  /* ---- selection: banner, panel text and the turn/reveal timeline restart; the old content hides first ---- */
  function hideRows() { for (let i = 0; i < S.rows.length; i++) S.rows[i].classList.remove("on"); S.shown = 0; if (S.el && S.el.prof) S.el.prof.classList.remove("on"); }
  function resetTimeline() { K[K_TURN_ON] = 0; K[K_REVEAL_ON] = 0; K[K_REVEAL] = 0; K[K_NOPOSE_ON] = 0; if (S.el) S.el.nopose.classList.remove("on"); }
  /* Does this pro have a bone table? Asked of GalleryPose itself, once per pro at open, with the contract's first call (t01 = 0): a pro whose
     call throws NO_BONE_TABLE has no table; any other error is a bug and goes up. No list of names lives in this file, so a pro stops being a
     "no pose data yet" card the moment his table lands. */
  function hasTable(id) {
    try { S.pose.pose(poseFor(id), 0, id, 0); return 1; }
    catch (err) { if (err && err.code === "NO_BONE_TABLE") return 0; throw err; }
  }
  function fillRows(rows) {                                  // tiles and skills: again after points are spent on him (refresh)
    const el = S.el;
    for (let i = 0; i < 6; i++) { const t = rows.tiles[i], e = el.tiles[i]; e.val.textContent = t.t; e.val.className = t.gap ? "gap" : ""; e.lab.textContent = t.label + (t.unit ? "\n" + t.unit : ""); }
    for (let i = 0; i < rows.skills.length; i++) {
      const k = rows.skills[i], e = el.skills[i]; e.lbl.textContent = k.name; e.num.textContent = k.t; e.num.className = "n" + (k.gap ? " gap" : ""); e.bar.style.width = (k.frac * 100) + "%";
    }
  }
  function onSelect(idx) {
    K[K_SEL] = idx; resetTimeline(); hideRows(); figures();
    const P = S.roster[idx], el = S.el, src = S.src, rows = statRows(P, src);
    K[K_POSED] = S.has[idx];
    const acc = seam("GalleryData").get(P.id, S.surface), st = accentStyle(acc && acc.accent);
    el.root.style.setProperty("--gx-fill", st.fill);
    el.name.textContent = titleName(P);
    const hand = rows.tiles[3].gap ? DASH : rows.tiles[3].t === "LEFT" ? "LEFT-HANDED" : "RIGHT-HANDED", nopose = S.has[idx] === 0;
    el.sub.textContent = (P.code || DASH) + " · " + hand;
    fillRows(rows);
    const pr = profileRows(P, S.src.PlayerProfiles ? S.src.PlayerProfiles[P.id] : null, new Date());
    for (let i = 0; i < pr.items.length; i++) { const t = pr.items[i], e = el.ptiles[i]; e.val.textContent = t.t; e.val.className = t.gap ? "gap" : ""; e.lab.textContent = t.label; }
    const gaps = rows.gaps.concat(pr.gaps);
    if (gaps.length && S.gapsSeen.indexOf(P.id) < 0) { S.gapsSeen.push(P.id); if (root.console) console.warn("[Gallery] GAP (shown as —): " + gaps.join(", ")); }
    paintPortrait();
    el.live.textContent = titleName(P) + ", " + (idx + 1) + " of " + S.roster.length + ", " + hand.toLowerCase() + (nopose ? ", no pose data yet" : "") + ". " + pr.aria.replace(/\.$/, "") + (S.seats === 2 ? ", player " + (S.seat + 1) + " picks" : "") + ". Enter to pick.";
    K[K_DIRTY] = 1;
  }
  /* velocity (cards/s) is the spring's starting speed: NaN keeps the current one (a retarget mid-snap carries it over, so there is no jump);
     a number replaces it (a drag release hands over its own speed, already limited by releaseVelocity). to = whole cards (unwrapped). */
  function startAnim(to, nowMs, velocity) {
    const now = nowMs | 0, toQ = to << 10, d = Math.abs(toQ - K[K_POS]);
    K[K_TARGET] = to; K[K_ANIM] = 0; K[K_REDUCED] = reduced() ? 1 : 0;
    if (velocity === velocity) K[K_VEL] = Math.round(clamp(velocity * 1024, -100000, 100000));
    let turnAt = now;
    if (K[K_REDUCED] || d < 1) { K[K_POS] = toQ; K[K_VEL] = 0; }
    else { K[K_TO] = toQ; K[K_T0] = now; K[K_ANIM] = 1; turnAt = now + Math.round(GD.TURN_START_FRAC * snapDuration(d / 1024) * 1000); }
    const idx = selectedIndex(to, S.roster.length);
    if (idx !== K[K_SEL]) { onSelect(idx); K[K_SEL0] = now; }
    if (K[K_TURN_ON] === 0) K[K_TURNAT] = turnAt;                 // the turn of a pro already turning is not restarted by a tap on him
    K[K_DIRTY] = 1;
  }
  function step(dir) { if (!S.open || S.done) return; startAnim(K[K_TARGET] + dir, performance.now(), NaN); }
  function pick() {
    if (!S.open || S.done) return false;
    const id = S.roster[K[K_SEL]].id;
    S.picks[S.seat] = id;
    if (S.seats === 2 && S.seat === 0) {          // P1 has picked: his card keeps a "P1" marker and the cursor is P2's
      S.seat = 1; K[K_P1] = K[K_SEL]; K[K_DIRTY] = 1; S.el.seat.textContent = "P2 PICK";
      S.el.live.textContent = "Player 1 picked " + titleName(S.roster[K[K_P1]]) + ". Player 2 picks. " + S.el.live.textContent; return true;
    }
    S.done = true;
    const out = {}; for (const k in S.picks) out[k] = S.picks[k];
    if (typeof S.opts.onPick === "function") S.opts.onPick(out);
    return true;
  }
  function leave() { if (!S.open) return; const cb = S.opts.onBack; if (typeof cb === "function") cb(); }
  function exit() { if (!S.open) return; const cb = S.opts.onExit; if (typeof cb === "function") cb(); else leave(); }   // Esc and the EXIT button: the welcome page when the flow gives onExit, otherwise the same as BACK

  /* ---- input ---- */
  function onKey(e) {
    if (!S.open || e.ctrlKey || e.metaKey || e.altKey || (root.ProfileUI && root.ProfileUI.isOpen())) return;
    const k = e.key, onBtn = e.target && e.target.tagName === "BUTTON" && S.el.root.contains(e.target);
    let handled = true;
    if (k === "Tab") {                                           // modal: Tab and Shift+Tab wrap inside the scene (canvas, Back, ◀, PICK, ▶)
      const first = S.el.exit || S.el.cv, last = S.el.btnNext, act = document.activeElement;
      if (!e.shiftKey && (act === last || !S.el.root.contains(act))) { first.focus(); e.preventDefault(); e.stopPropagation(); }
      else if (e.shiftKey && (act === first || !S.el.root.contains(act))) { last.focus(); e.preventDefault(); e.stopPropagation(); }
      return;
    }
    if (k === "ArrowLeft" || k === "a" || k === "A") { if (!e.repeat) step(-1); }
    else if (k === "ArrowRight" || k === "d" || k === "D") { if (!e.repeat) step(1); }
    else if (k === "Enter") { if (onBtn) return; if (!e.repeat) pick(); }
    else if (k === "Escape") { if (!e.repeat) exit(); }
    else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }
  function onWheel(e) {
    if (!S.open) return; e.preventDefault();
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX, now = performance.now();
    if (now - S.wheelAt < GD.WHEEL_COOLDOWN_MS) return;           // the rest of a burst (trackpads send hundreds of events) is ignored
    if (now - S.wheelLast > 250) S.wheelAcc = 0;                 // a pause forgets the leftover delta
    S.wheelLast = now; S.wheelAcc += d;
    if (Math.abs(S.wheelAcc) >= GD.WHEEL_THRESHOLD) { step(S.wheelAcc > 0 ? 1 : -1); S.wheelAcc = 0; S.wheelAt = now; }
  }
  function localX(e) { const r = S.cv.getBoundingClientRect(); S.lx = e.clientX - r.left; S.ly = e.clientY - r.top; }
  function onDown(e) {
    if (!S.open || K[K_DRAG] || (e.pointerType === "mouse" && e.button !== 0)) return;
    localX(e); S.cv.focus({ preventScroll: true });
    try { S.cv.setPointerCapture(e.pointerId); } catch (x) { }
    K[K_DRAG] = 1; S.dragId = e.pointerId; S.dragX0 = S.lx; S.dragPos0 = K[K_POS] / 1024; S.dragT0 = e.timeStamp; S.dragMoved = 0;
    S.lastPos = S.dragPos0; S.lastT = e.timeStamp; S.vel = 0; K[K_ANIM] = 0; K[K_VEL] = 0; resetTimeline();
    if (S.shown) hideRows();
    K[K_DIRTY] = 1;
  }
  function onMove(e) {
    if (!K[K_DRAG] || e.pointerId !== S.dragId) return;
    localX(e); const dx = S.lx - S.dragX0; S.dragMoved = Math.max(S.dragMoved, Math.abs(dx));
    const pos = S.dragPos0 - dx / S.pxStep; K[K_POS] = Math.round(pos * 1024);
    const dt = e.timeStamp - S.lastT;
    if (dt > 0) { const v = (pos - S.lastPos) / (dt / 1000); S.vel = S.vel * 0.5 + v * 0.5; S.lastPos = pos; S.lastT = e.timeStamp; }
    K[K_DIRTY] = 1;
  }
  function endDrag(e, cancelled) {
    if (!K[K_DRAG] || e.pointerId !== S.dragId) return;
    K[K_DRAG] = 0; try { S.cv.releasePointerCapture(e.pointerId); } catch (x) { }
    const now = performance.now(), tap = !cancelled && S.dragMoved < GD.TAP_PX && (e.timeStamp - S.dragT0) < GD.TAP_MS;
    if (tap) {
      localX(e); K[K_POS] = Math.round(S.dragPos0 * 1024);
      const dpr = S.dpr, lx = S.lx * dpr, ly = S.ly * dpr; let hit = -1;
      for (let k = K[K_COUNT] - 1; k >= 0 && hit < 0; k--) if (lx >= O.hx0[k] && lx <= O.hx1[k] && ly >= O.hy0[k] && ly <= O.hy1[k]) hit = O.id[k];
      const base = Math.round(K[K_POS] / 1024);
      if (hit >= 0 && hit === K[K_SEL]) { startAnim(base, now, 0); pick(); return; }
      if (hit >= 0) { startAnim(base + Math.round(cardDelta(hit, base, S.roster.length)), now, 0); return; }
      startAnim(base, now, 0); return;
    }
    const idle = e.timeStamp - S.lastT > 90;             // finger stopped before lifting: no coast
    const posF = K[K_POS] / 1024, to = snapTarget(posF, cancelled || idle ? 0 : S.vel);
    startAnim(to, now, cancelled || idle ? 0 : releaseVelocity(posF, to, S.vel));
  }
  const onUp = e => endDrag(e, false), onCancel = e => endDrag(e, true);
  const onResize = () => { if (S.open) K[K_RESIZE] = 1; };

  /* ---- the frame ----
     Whole numbers only (see "scene state"). advance() moves the clock: snap (spring), turn start, turn progress of the pros who have a
     bone table, roll-in count; project() turns the layout into device pixels in the pooled arrays O; frame() repaints a figure whose
     turn progress changed; paint() draws. now = rAF time in whole ms. */
  function advance(now) {                                        // returns 1 while anything moves
    const sel = K[K_SEL], drag = K[K_DRAG], has = S.has, U = S.u;
    let dt = K[K_LAST] < 0 ? 0 : now - K[K_LAST]; if (dt > 50) dt = 50; else if (dt < 0) dt = 0; K[K_LAST] = now;
    let busy = drag;
    if (K[K_ANIM] === 1) {                                       // snap: critically damped spring, cut at SNAP_MAX_S, then the integer
      springStepQ(K, K_POS, K_VEL, K_TO, dt);
      const e = K[K_POS] - K[K_TO], v = K[K_VEL];
      if (now - K[K_T0] >= CAP_MS || ((e < 0 ? -e : e) < REST_POS_Q && (v < 0 ? -v : v) < REST_VEL_Q)) { K[K_POS] = K[K_TO]; K[K_VEL] = 0; K[K_ANIM] = 0; }
      else busy = 1;
    }
    if (drag === 0 && sel >= 0 && K[K_TURN_ON] === 0 && now >= K[K_TURNAT]) {   // TURN_START_FRAC of the snap has passed
      K[K_TURN_ON] = 1; K[K_TURN0] = K[K_TURNAT]; K[K_UBASE] = U[sel];     // RESELECT "stay": a first turn starts from 0 (his back view); a pro who already turned (or half did) keeps his angle, so there is nothing to replay
      if (K[K_POSED] === 0 || K[K_REDUCED] === 1) {              // no pose to wait for (no bone table), or reduced motion: no turn, the rows start now
        if (K[K_POSED] === 1) U[sel] = 1024;
        K[K_REVEAL_ON] = 1; K[K_REVEAL] = now;
      }
    }
    if (K[K_TURN_ON] === 1 && drag === 0 && has[sel] === 1 && K[K_REVEAL_ON] === 0) {   // only the selected pro moves; nobody eases back (RESELECT "stay")
      let u = K[K_UBASE] + (((now - K[K_TURN0]) * TURN_Q) >> 10);
      if (u >= 1024) { u = 1024; K[K_REVEAL_ON] = 1; K[K_REVEAL] = now; } else busy = 1;
      U[sel] = u;
    }
    let want = 0;
    if (K[K_REVEAL_ON] === 1) {                                  // stats roll in ROW_GAP_MS apart, after the pose
      const rows = K[K_ROWS]; want = K[K_REDUCED] === 1 ? rows : 1 + (((now - K[K_REVEAL]) * ROW_Q) >> 20); if (want > rows) want = rows;
    }
    K[K_WANT] = want;
    return busy;
  }
  function project() {                                           // layout → whole device pixels in the pooled arrays O (back to front)
    const b = S.bufs, m = layoutQ(K[K_POS], K[K_N], K[K_CX], K[K_R], b), figW = K[K_FIGW], figH = K[K_FIGH], floorY = K[K_FLOOR];
    for (let k = 0; k < m; k++) {
      const i = b.order[k], sc = b.sc[i], wf = (figW * sc) >> 12, d0 = b.d[i], w = (wf * TB.yw[d0 < 0 ? -d0 : d0]) >> 12, h = (figH * sc) >> 12, x = b.x[i], yF = floorY - (((4096 - sc) * figH * FLOOR_RISE_Q) >> 20);
      const dx = x - (w >> 1), dy = yF - h, ew = (wf * 215) >> 8, eh = (h * 20) >> 8, al = b.al[i];
      O.id[k] = i; O.dw[k] = w; O.dh[k] = h; O.dx[k] = dx; O.dy[k] = dy;
      O.ex[k] = x - (ew >> 1); O.ew[k] = ew; O.eh[k] = eh < 2 ? 2 : eh; O.ey[k] = yF - (O.eh[k] >> 1);
      O.al[k] = al; O.sa[k] = (al * 17) >> 5;
      O.hx0[k] = dx; O.hx1[k] = dx + w; O.hy0[k] = dy; O.hy1[k] = dy + h;
    }
    K[K_COUNT] = m;
  }
  function frame(ts) {
    if (!S.open) return;
    S.raf = root.requestAnimationFrame(frame);
    if (K[K_RESIZE] === 1) resize();
    const now = ts | 0, busy = advance(now), want = K[K_WANT], n = K[K_N], has = S.has, U = S.u;
    while (S.shown < want) S.rows[S.shown++].classList.add("on");     // at most 14 rows per selection
    if (S.shown === S.rows.length && S.shown > 0 && !S.el.prof.classList.contains("on")) S.el.prof.classList.add("on");   // the PROFILE block follows the last stat row
    if (K[K_NOPOSE_ON] === 0 && K[K_REVEAL_ON] === 1 && K[K_POSED] === 0) { K[K_NOPOSE_ON] = 1; S.el.nopose.classList.add("on"); }
    for (let i = 0; i < n; i++) if (has[i] === 1 && U[i] !== S.pu[i]) { paintFigure(i); K[K_DIRTY] = 1; }
    if (busy === 1 || K[K_DIRTY] === 1) { project(); K[K_DIRTY] = busy; paint(); }
    dbg.frames++;
  }
  function paint() {
    const g = S.g, n = K[K_COUNT], sprs = S.spr, p1 = K[K_P1], bw = K[K_BW], bh = K[K_BH];
    g.globalAlpha = ALPHA[32]; g.drawImage(S.bg, 0, 0);
    g.drawImage(S.spot, K[K_SPX], K[K_SPY], K[K_SPW], K[K_SPH]);
    for (let k = 0; k < n; k++) {
      g.globalAlpha = ALPHA[O.sa[k]]; g.drawImage(S.shad, O.ex[k], O.ey[k], O.ew[k], O.eh[k]);
      g.globalAlpha = ALPHA[O.al[k]]; g.drawImage(sprs[O.id[k]], O.dx[k], O.dy[k], O.dw[k], O.dh[k]);
      if (O.id[k] === p1) { g.globalAlpha = ALPHA[O.al[k]]; g.drawImage(S.badge, O.dx[k] + ((O.dw[k] - bw) >> 1), O.dy[k] - bh - 2, bw, bh); }
    }
    g.globalAlpha = ALPHA[32];
    dbg.paints++; dbg.figures = n; if (n > dbg.maxFigures) dbg.maxFigures = n;
  }

  /* ---- open / close ---- */
  function listen(t, type, fn, opts) { t.addEventListener(type, fn, opts); S.ls.push(t, type, fn, opts); }
  function build(mount) {
    const el = {}, root_ = el.root = mk("div", "gx" + (mount ? " gx-inline" : ""));
    root_.setAttribute("role", "dialog"); root_.setAttribute("aria-modal", "true"); root_.setAttribute("aria-label", "Choose your pro");
    const head = mk("div", "gx-head"); el.seat = mk("span", "gx-seat"); el.name = mk("div", "gx-name"); el.sub = mk("div", "gx-sub");
    head.append(el.name, el.sub, el.seat);
    if (typeof S.opts.onExit === "function") {                  // EXIT on a side screen (Ryan's rule): back to the welcome page; at least 44 px
      head.classList.add("gx-hasexit"); el.exit = mk("button", "gx-btn gx-exit"); el.exit.type = "button"; el.exit.textContent = "✕ EXIT"; el.exit.setAttribute("aria-label", "Exit to the welcome page"); head.append(el.exit);
    }
    const stage = el.stage = mk("div", "gx-stage"), cv = el.cv = mk("canvas", "gx-cv");
    cv.tabIndex = 0; cv.setAttribute("role", "application"); cv.setAttribute("aria-label", "Pro carousel: left and right arrows or A and D to turn, Enter to pick, Escape to exit");
    el.live = mk("div", "gx-sr"); el.live.setAttribute("aria-live", "polite");
    el.nopose = mk("div", "gx-nopose"); el.nopose.textContent = "NO POSE DATA YET";
    stage.append(cv, el.nopose, el.live);
    const panel = mk("div", "gx-panel"), top = mk("div", "gx-top"), tiles = mk("div", "gx-tiles"), skills = mk("div", "gx-skills");
    el.portrait = mk("canvas", "gx-portrait"); el.portrait.width = el.portrait.height = 96; el.portrait.setAttribute("aria-hidden", "true");
    el.tiles = []; S.rows = [];
    for (let i = 0; i < 6; i++) {
      const t = mk("div", "gx-tile gx-r"), v = mk("b"), l = mk("span"); t.append(v, l); tiles.append(t); el.tiles.push({ val: v, lab: l }); S.rows.push(t);
    }
    el.skills = [];
    const list = S.src.SKILLS || [];
    for (let i = 0; i < list.length; i++) {
      const r = mk("div", "gx-skill gx-r"), lbl = mk("span", "lbl"), bar = mk("span", "bar"), fill = mk("i"), nn = mk("span", "n"); bar.append(fill); r.append(lbl, bar, nn); skills.append(r);
      el.skills.push({ lbl, bar: fill, num: nn }); S.rows.push(r);
    }
    const prof = el.prof = mk("div", "gx-prof gx-r"); prof.setAttribute("aria-label", "Profile"); el.ptiles = [];
    for (let i = 0; i < 8; i++) { const t = mk("div", "gx-tile"), v = mk("b"), l = mk("span"); t.append(v, l); prof.append(t); el.ptiles.push({ val: v, lab: l }); }
    top.append(el.portrait, tiles); panel.append(top, skills, prof);
    const foot = mk("div", "gx-foot");
    el.btnBack = mk("button", "gx-btn"); el.btnBack.type = "button"; el.btnBack.textContent = "BACK"; el.btnBack.setAttribute("aria-label", "Back to the court choice");
    el.btnPrev = mk("button", "gx-btn"); el.btnPrev.type = "button"; el.btnPrev.textContent = "◀"; el.btnPrev.setAttribute("aria-label", "Previous pro");
    el.btnPick = mk("button", "gx-btn gx-pick"); el.btnPick.type = "button"; el.btnPick.textContent = typeof S.opts.pickLabel === "string" ? S.opts.pickLabel : "PICK";
    el.btnNext = mk("button", "gx-btn"); el.btnNext.type = "button"; el.btnNext.textContent = "▶"; el.btnNext.setAttribute("aria-label", "Next pro");
    if (S.opts.extra) { el.extra = mk("div", "gx-extra"); el.extra.appendChild(S.opts.extra); foot.append(el.extra); }   // the flow's own row (first serve), above the buttons
    foot.append(el.btnBack, el.btnPrev, el.btnPick, el.btnNext);
    root_.append(head, stage, panel, foot);
    return el;
  }

  function open(opts) {
    if (S.open) close();
    opts = opts || {};
    const roster = root.ROSTER;
    if (!Array.isArray(roster) || !roster.length) throw new Error("GALLERY: window.ROSTER is empty or missing");
    for (const k of SEAMS) seam(k);                              // every module is required: a missing one is a named error, never a stub
    const venue = seam("LockerVenues").get(opts.venue);           // throws for an unknown venue (no default)
    if (opts.surface != null) throw new Error("GALLERY: pass venue, not surface (the venue decides the surface)");
    if (opts.seats !== 1 && opts.seats !== 2) throw new Error("GALLERY: seats must be 1 or 2, got " + JSON.stringify(opts.seats));
    if (typeof root.bodyFor !== "function" || typeof root.getSkills !== "function" || !Array.isArray(root.SKILLS)) throw new Error("GALLERY: bodyFor, getSkills and SKILLS must be loaded");
    let start = 0;
    if (opts.selected != null) { start = roster.findIndex(p => p.id === opts.selected); if (start < 0) throw new Error("GALLERY: selected pro " + JSON.stringify(opts.selected) + " is not in ROSTER"); }
    const n = roster.length, gd = seam("GalleryData");
    for (let i = 0; i < n; i++) if (!gd.get(roster[i].id, venue.surface)) throw new Error("GALLERY: GalleryData has no entry for player " + roster[i].id + " (no default accent)");
    if (n > 64) throw new Error("GALLERY: more than 64 pros is not supported by the pooled arrays");
    Object.assign(S, { open: true, opts, roster, venue: venue.id, surface: venue.surface, poseId: roster.map(P => poseFor(P.id)), seats: opts.seats, seat: 0, picks: {}, done: false, ls: [], spr: new Array(n),
      src: { bodyFor: root.bodyFor, getSkills: root.getSkills, SKILLS: root.SKILLS, HANDEDNESS: root.HANDEDNESS, PLAYER_SKILLS: root.PLAYER_SKILLS, PlayerProfiles: root.PlayerProfiles },
      pose: seam("GalleryPose"), bufs: makeBufsQ(n), has: new Uint8Array(n), u: new Int16Array(n), pu: new Int16Array(n).fill(-1), skel: new Array(n), outfits: new Array(n), heads: new Array(n), sg: new Array(n), gapsSeen: [], rows: null, shown: 0,
      fp: root.ProPaint && typeof root.ProPaint.figure === "function" ? root.ProPaint : null, fig: new Array(n),
      dragId: -1, wheelAcc: 0, wheelAt: -1e9, wheelLast: -1e9, bg: null, spot: null, prevFocus: document.activeElement });
    tables(n);
    K.fill(0); K[K_LAST] = -1; K[K_POS] = K[K_TO] = start << 10; K[K_TURNAT] = K[K_SEL0] = performance.now() | 0; K[K_P1] = -1; K[K_TARGET] = start; K[K_SEL] = -1; K[K_N] = n; K[K_RESIZE] = 1; K[K_DIRTY] = 1; K[K_REDUCED] = reduced() ? 1 : 0;
    try {
      for (let i = 0; i < n; i++) {                              // who has a bone table is asked of GalleryPose, not listed here
        if (S.fp) { S.has[i] = 1; continue; }                    // the match painter needs no bone table: every pro is a figure
        S.has[i] = hasTable(roster[i].id);
        if (S.has[i] === 1) {
          const sk = S.pose.skeletonOf(roster[i].id);           // main's table, or the gallery-only registered one (src/body/gallery-skeletons.js)
          if (!sk || !sk.radiiM || !sk.L) throw new Error("GALLERY: GalleryPose has a bone table for " + roster[i].id + " but skeletonOf(\"" + roster[i].id + "\") has no radiiM / L");
          S.skel[i] = sk;
        }
      }
      const style = S.style = mk("style"); style.id = "gx-style"; style.textContent = CSS; document.head.appendChild(style);
      const el = S.el = build(opts.mount); S.cv = el.cv; S.g = el.cv.getContext("2d"); K[K_ROWS] = S.rows.length;
      el.seat.textContent = opts.seats === 2 ? "P1 PICK" : "PICK YOUR PRO";
      venueStyle(venue);
      (opts.mount || document.body).appendChild(el.root);
      dress();                                                   // needs S.el for the portrait
      onSelect(start);
      resize();
      listen(root, "keydown", onKey, true); listen(root, "resize", onResize); listen(root, "orientationchange", onResize);
      listen(el.cv, "wheel", onWheel, { passive: false });
      listen(el.cv, "pointerdown", onDown); listen(el.cv, "pointermove", onMove); listen(el.cv, "pointerup", onUp); listen(el.cv, "pointercancel", onCancel);
      listen(el.btnBack, "click", leave); if (el.exit) listen(el.exit, "click", exit); listen(el.btnPrev, "click", () => step(-1)); listen(el.btnNext, "click", () => step(1)); listen(el.btnPick, "click", () => pick());
      el.cv.focus({ preventScroll: true });
    } catch (err) { close(); throw err; }                      // a failed open leaves nothing behind: no DOM, no listener, no rAF
    S.raf = root.requestAnimationFrame(frame);
    return true;
  }
  function close() {
    if (!S.open) return;
    S.open = false;
    if (S.raf) root.cancelAnimationFrame(S.raf);
    if (S.ls) for (let i = 0; i < S.ls.length; i += 4) S.ls[i].removeEventListener(S.ls[i + 1], S.ls[i + 2], S.ls[i + 3]);
    if (S.el && S.el.root.parentNode) S.el.root.parentNode.removeChild(S.el.root);
    if (S.style && S.style.parentNode) S.style.parentNode.removeChild(S.style);
    const pf = S.prevFocus;
    for (const k of Object.keys(S)) if (k !== "open") S[k] = undefined;     // drop every reference: canvases, sprites, buffers
    if (pf && typeof pf.focus === "function" && document.contains(pf)) pf.focus({ preventScroll: true });
  }
  function setVenue(id) {
    if (!S.open) throw new Error("GALLERY: setVenue() needs the gallery to be open");
    const v = seam("LockerVenues").get(id);                     // throws for an unknown venue
    S.venue = v.id; S.surface = v.surface; dress(); onSelect(K[K_SEL]); K[K_RESIZE] = 1;   // new kit, new accent, new room (repainted once by resize)
    venueStyle(v);
  }
  function venueStyle(v) {                 // the venue's colours on the scene chrome (the panel itself stays #0e1729: the contrast gate is measured on it)
    const r = S.el.root; r.dataset.venue = v.id; r.style.setProperty("--gx-venue", v.trim); r.style.background = v.wall1;
    r.setAttribute("aria-label", "Choose your pro, " + v.name + " locker room");
  }
  dbg.resetTurns = () => { if (S.open) { S.u.fill(0); S.pu.fill(-1); K[K_DIRTY] = 1; } };   // TEST SEAM (perf.mjs): put every pro back on his back, so a step can measure a FIRST turn each time
  const state = () => S.open ? { pos: K[K_POS] / 1024, posQ: K[K_POS], target: K[K_TARGET], sel: K[K_SEL], selId: S.roster[K[K_SEL]].id, seat: S.seat, picks: Object.assign({}, S.picks), shown: S.shown,
    rows: S.rows.length, turnOn: K[K_TURN_ON] === 1, posed: K[K_POSED] === 1, vel: K[K_VEL] / 1024, turnAt: K[K_TURNAT], turnStart0: K[K_TURN0], sel0: K[K_SEL0], t0: K[K_T0], revealAt: K[K_REVEAL_ON] === 1 ? K[K_REVEAL] : -1, uSel: S.u[K[K_SEL]], u: Array.prototype.slice.call(S.u), hasTable: Array.prototype.slice.call(S.has), nopose: K[K_NOPOSE_ON] === 1, p1: K[K_P1], anim: K[K_ANIM] === 1, count: K[K_COUNT], boxes: Array.from({ length: K[K_COUNT] }, (_, k) => ({ id: O.id[k], d: S.bufs.d[O.id[k]], dw: O.dw[k], dh: O.dh[k], al: O.al[k] })), ubase: K[K_UBASE], surface: S.surface, venue: S.venue, done: S.done,
    visible: Array.prototype.slice.call(O.id, 0, K[K_COUNT]) } : null;

  root.Gallery = Object.freeze({ open, close, setVenue, isOpen: () => S.open, selected: () => (S.open ? S.roster[K[K_SEL]].id : ""), refresh: () => { if (S.open) fillRows(statRows(S.roster[K[K_SEL]], S.src)); }, GD, OPEN_DECISIONS, _debug: dbg, _state: state, _step: step });
  root.GalleryLogic = logic;
})(typeof window !== "undefined" ? window : globalThis);

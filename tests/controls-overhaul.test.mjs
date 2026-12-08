// Controls overhaul (HQ-20261207-002.GP.1, Ryan t222u): one test per key and one per timer, on the REAL game page.
// tests/game-page-rig.mjs runs every script of index.html in a node vm (DOM / canvas stub, seeded Math.random, the
// page's own frame() at 60 Hz). Keys go through the page's real keydown / keyup listeners.
//   WASD = move (8-way, same physics) · ← → = aim / shot direction · Space = slide · Shift = split step · E = slice
//   (held for the shot; also the slice serve while you pick, C still works).
//   Timers: split window + GP.2 first-push bonus / cost, GP.3 receiver hold (arm, BRAKE, clear), the AI seat's split
//   land / push, the online arm in netHit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadPage, html } from "./game-page-rig.mjs";
import { readdirSync, readFileSync, statSync } from "node:fs";

const MATCH = (srv, opp = "alcaraz", you = "sinner") => `startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "${you}", firstServer: "${srv}", opponentId: "${opp}" })`;
// d59648c: a match opens with the walk-on (any key skips it). Start one and skip it with a real key press (Escape).
function start(pg, srv, opp, you) { pg.run(MATCH(srv, opp, you)); assert.equal(pg.run("walking()"), true, "walk-on first"); pg.down("Escape"); assert.equal(pg.run("walking()"), false); }
const near = (a, b, e, msg) => assert.ok(Math.abs(a - b) <= e, `${msg || ""} ${a} vs ${b} (±${e})`);
// You receive: the computer (Alcaraz) serves first. Returns the page at the frame of the serve contact.
function atServeContact(seed = 1, srv = 1) {
  const pg = loadPage({ seed });
  start(pg, srv);
  pg.until("!!(rally && rally.shot && rally.shot.isServe)");
  return pg;
}

/* ---------------------------------- KEYS ---------------------------------- */

test("key W/A/S/D: 8 ways through moveBody, a diagonal is exactly as fast as a straight run, keyup lets go", () => {
  const pg = loadPage();
  start(pg, 1);
  const dirs = [["w"], ["s"], ["a"], ["d"], ["w", "a"], ["w", "d"], ["s", "a"], ["s", "d"]];
  const speeds = [];
  for (const ks of dirs) {
    pg.run(`Object.assign(pos[0], { x: 0, y: -8, vx: 0, vy: 0, stam: 100, air: 0, slide: 0, slideRec: 0, boost: 0, precise: 1 }); resetSplitBonus();`);
    for (const k of ks) assert.equal(pg.down(k), true, `${k} is a game key (preventDefault)`);
    const u = pg.run("userInput()");
    const want = [(ks.includes("d") ? 1 : 0) - (ks.includes("a") ? 1 : 0), (ks.includes("w") ? 1 : 0) - (ks.includes("s") ? 1 : 0)];
    assert.deepEqual([...u], want, `userInput for ${ks.join("+")}`);
    pg.run(`for (let k = 0; k < 30; k++) { const u = userInput(); moveBody(0, u[0], u[1], 1 / 60); }`);   // 0.5 s, the real body physics
    const v = pg.run("[pos[0].vx, pos[0].vy]");
    speeds.push(Math.hypot(v[0], v[1]));
    const ang = Math.atan2(v[1], v[0]), wantAng = Math.atan2(want[1], want[0]);
    near(ang, wantAng, 1e-9, `direction ${ks.join("+")}`);
    for (const k of ks) pg.up(k);
    assert.deepEqual([...pg.run("userInput()")], [0, 0], "all keys up: no input");
  }
  for (const s of speeds) near(s, speeds[0], 1e-9, "same speed every way");
  assert.ok(speeds[0] > 3, "it really runs");
  assert.equal(pg.run("MOVE_PACE"), 0.85, "movement-physics constant untouched");
});

test("key ← →: steer your serve aim sideways (held); in the route window they pick left / right (one press, not held)", () => {
  const pg = loadPage();
  start(pg, 0);                                                             // you serve
  pg.until("!!(nextServe && nextServe.ready)");
  const x0 = pg.run("aim.x");
  pg.down("ArrowRight"); pg.frames(15); pg.up("ArrowRight");
  const x1 = pg.run("aim.x");
  assert.ok(x1 > x0 + 0.3, `→ moves the aim right: ${x0} → ${x1}`);
  pg.down("ArrowLeft"); pg.frames(15); pg.up("ArrowLeft");
  assert.ok(pg.run("aim.x") < x1 - 0.3, "← moves it back left");
  // route window: open it with three routes, as openRoutes does at the opponent's contact
  pg.run(`routePick.open([{ id: "left-deep", dir: "left", risk: 1 }, { id: "center-deep", dir: "center", risk: 0 }, { id: "right-deep", dir: "right", risk: 1 }])`);
  pg.down("ArrowLeft");
  assert.equal(pg.run("routePick.state().selId"), "left-deep");
  assert.equal(pg.run(`input.keys.has("ArrowLeft")`), false, "a route pick is a press, not a held aim key");
  pg.up("ArrowLeft"); pg.down("ArrowRight");
  assert.equal(pg.run("routePick.state().selId"), "right-deep");
  pg.down("ArrowRight", { repeat: true });
  assert.equal(pg.run("routePick.state().selId"), "right-deep", "auto-repeat picks nothing");
});

test("key Space: slide (existing slide()), once per press, not on auto-repeat, not during the receiver hold", () => {
  const pg = atServeContact();
  assert.equal(pg.run("ReceiverHold.mayMove(recvHold, 0, clock)"), false, "at contact you are held");
  pg.run("Object.assign(pos[0], { vx: 3, vy: 0 })");
  pg.down(" ");
  assert.equal(pg.run("pos[0].slide"), 0, "Space during the hold: no slide (it would translate)");
  pg.until("ReceiverHold.mayMove(recvHold, 0, clock)");
  pg.down("d");
  pg.frames(6);
  assert.equal(pg.down(" "), true, "Space is a game key");
  near(pg.run("pos[0].slide"), pg.run("SLIDE.dur"), 1e-12, "the slide starts");
  const cd = pg.run("pos[0].slideCD");
  near(cd, pg.run("SLIDE.cooldown"), 1e-12);
  pg.frames(1);
  pg.down(" ", { repeat: true });
  assert.ok(pg.run("pos[0].slideCD") < cd, "auto-repeat does not restart it");
});

test("key Shift: the existing hop (splitStep → p.air = SPLIT_AIR), left or right Shift, not on auto-repeat", () => {
  for (const code of ["ShiftLeft", "ShiftRight"]) {
    const pg = atServeContact();
    pg.down("Shift", { code });
    near(pg.run("pos[0].air"), pg.run("SPLIT_AIR"), 1e-12, code);
    pg.frames(3);
    const a = pg.run("pos[0].air");
    pg.down("Shift", { code, repeat: true });
    assert.equal(pg.run("pos[0].air"), a, "auto-repeat does nothing");
  }
});

test("key E held: your next shot is a slice (the existing slice path); without E it is not", () => {
  for (const held of [true, false]) {
    const pg = atServeContact();
    pg.until("ReceiverHold.mayMove(recvHold, 0, clock)");
    if (held) pg.down("e");
    assert.equal(pg.run(`input.keys.has("e")`), held);
    pg.run("hitBall(0, false)");
    assert.equal(pg.run("pos[0].strokeType"), held ? "slice" : "drive");
  }
});

test("key E in the serve pick: the slice serve (the only key for it); E is still held for the slice shot; repeat picks nothing", () => {
  const pg = loadPage();
  start(pg, 0);
  pg.until("servePickOpen()");
  pg.down("f"); assert.equal(pg.run("servePick.kind"), "flat");
  assert.equal(pg.down("e"), true);
  assert.equal(pg.run("servePick.kind"), "slice", "E picks the slice serve");
  assert.equal(pg.run("servePick.picked"), true);
  assert.equal(pg.run(`input.keys.has("e")`), true, "E is still stored as held");
  pg.down("f"); assert.equal(pg.run("servePick.kind"), "flat");
  pg.down("e", { repeat: true });
  assert.equal(pg.run("servePick.kind"), "flat", "a held E's auto-repeat does not re-pick");
  pg.up("e");
  assert.equal(pg.run(`input.keys.has("e")`), false);
  // outside the pick window E never touches the serve type
  pg.run("servePick.kind = 'kick'");
  pg.until("!servePickOpen()");
  pg.down("e"); assert.equal(pg.run("servePick.kind"), "kick");
});

test("key C does nothing in the serve pick (Kyle r2: only E picks the slice serve); F and R still pick flat / kick", () => {
  const pg = loadPage();
  start(pg, 0);
  pg.until("servePickOpen()");
  pg.down("r"); assert.equal(pg.run("servePick.kind"), "kick", "R = kick");
  assert.equal(pg.down("c"), false, "C is not a game key (no preventDefault)");
  assert.equal(pg.run("servePick.kind"), "kick", "C picked nothing");
  pg.down("f"); assert.equal(pg.run("servePick.kind"), "flat", "F = flat");
  pg.down("c"); assert.equal(pg.run("servePick.kind"), "flat", "C still nothing");
  assert.equal(pg.run(`input.keys.has("c")`), false, "C is not stored as a held key either");
  assert.equal(pg.run("SERVE_KEYS.c"), undefined);
  pg.down("e"); assert.equal(pg.run("servePick.kind"), "slice", "E picks the slice serve");
  pg.up("e");
});

test("no player-visible text names C for the slice serve: no 'F · C · R' / 'C (slice)' in index.html or src/; the note says F · E · R", () => {
  const files = ["index.html"];
  const walk = d => { for (const f of readdirSync(d)) { const q = `${d}/${f}`; if (statSync(q).isDirectory()) walk(q); else if (/\.(js|html|css)$/.test(f)) files.push(q); } };
  walk("src");
  const bad = [/F · C · R/, /C \(slice\)/, /F \/ C \/ R/, /F · C or E/];
  for (const f of files) { const t = readFileSync(f, "utf8"); for (const re of bad) assert.doesNotMatch(t, re, `${f} still names C: ${re}`); }
  assert.match(html, /Keys F · E · R\./, "the serve-menu note (desktop text) names E");
  assert.ok(files.length > 20, `scanned ${files.length} files`);
});

test("walk-on gate (d59648c): Space, Shift and E while walking on only skip it — no slide, no hop, no serve pick, nothing held; match keys work after", () => {
  for (const k of [" ", "Shift", "e"]) {
    const pg = loadPage();
    pg.run(MATCH(0));
    assert.equal(pg.run("walking()"), true);
    const kind = pg.run("servePick.kind");
    assert.equal(pg.down(k), true, `${JSON.stringify(k)} is swallowed by the walk-on (preventDefault)`);
    assert.equal(pg.run("walking()"), false, "the first press skipped the walk-on");
    assert.equal(pg.run("pos[0].slide"), 0); assert.equal(pg.run("pos[0].air"), 0);
    assert.equal(pg.run("servePick.kind"), kind); assert.equal(pg.run("input.keys.size"), 0);
    pg.down(k, { repeat: true });                                             // the held key auto-repeats after the skip
    assert.equal(pg.run("pos[0].air"), 0, "a repeat never hops"); assert.equal(pg.run("pos[0].slide"), 0, "or slides");
    pg.up(k);
  }
  const pg = loadPage(); pg.run(MATCH(0)); pg.down("Escape");                 // after the walk-on the match keys run
  pg.until("servePickOpen()");
  pg.down("e"); assert.equal(pg.run("servePick.kind"), "slice");
  assert.equal(pg.run(`input.keys.has("e")`), true);
});

/* --------------------------------- TIMERS --------------------------------- */

test("timer: split window — a Shift timed to land on the contact arms +5 Agility for the first push-off (0.30 s), then it is consumed", () => {
  // find the serve contact time in one run, then replay the same seed and press Shift 0.20 s before it
  const ref = atServeContact(7), Tc = ref.run("clock");
  const pg = loadPage({ seed: 7 });
  start(pg, 1);
  pg.until(`!!(rally && rally.serve) && clock >= ${Tc} - 0.2`);
  pg.down("Shift");
  pg.until("pos[0].air <= 0 && !!rally.shot");
  const st = pg.json("SS[0]"), delta = st.delta;
  assert.equal(st.mode, 1, "ARMED at the graded landing");
  near(st.mod, delta, 1e-12, "on time: + the bonus");
  near(delta, 5 * pg.run("SplitStep.STEP") * pg.run("BODY[0].accel") / (1 + pg.run("SplitStep.STEP") * (pg.run("getSkills('sinner').agility") - 10)), 1e-9, "+5 Agility points of this body");
  const d = pg.run("pos[0].landT - pos[0].contactT");
  assert.ok(Math.abs(d) <= pg.run("BODY[0].splitGood"), `landed inside the GOOD window: ${d}`);
  pg.down("d");
  pg.until("SS[0].mode === 2");                                                // the first push-off starts the bonus
  const t0 = pg.run("clock");
  assert.ok(t0 - pg.run("SS[0].landT") <= pg.run("SplitStep.WINDOW"), "push-off inside the window");
  assert.ok(t0 >= pg.run("recvHold.until"), "not before the receiver hold ends");
  near(pg.run("SplitStep.push(SS[0], clock, BODY[0].accel) - BODY[0].accel"), delta, 1e-9, "the accel moveBody uses is + delta");
  pg.until(`clock - ${t0} >= SplitStep.PUSH + 0.02`);
  assert.equal(pg.run("SS[0].mode"), 0, "consumed after PUSH");
});

test("timer: split mistimed (lands 0.28 s after the contact, outside Sinner's GOOD 0.268 s) costs −5 on the first push-off", () => {
  const ref = atServeContact(7), Tc = ref.run("clock");
  const pg = loadPage({ seed: 7 });
  start(pg, 1);
  pg.until(`!!(rally && rally.shot) && clock >= ${Tc} + 0.04`);              // hop ~0.04 s after contact → lands ≈ +0.28 s
  pg.down("Shift");
  pg.until("pos[0].air <= 0");
  const d = pg.run("pos[0].landT - pos[0].contactT");
  assert.ok(d > pg.run("BODY[0].splitGood") && d <= 0.3, `late: ${d}`);
  near(pg.run("SS[0].mod"), -pg.run("SS[0].delta"), 1e-12);
});

test("timer: no split carries into the next points — one real split in point 1, then points with no Shift give no callout, no armed split, no boost, base accel (stale landT, GP.1 r4)", () => {
  // Zverev serves every point (firstServer 1 + a 2-game-per-serve rotation is not needed: the same seat serves the first game's points).
  // The rally clock restarts at 0 each point and Zverev's serve contact is at the same clock every time, so a landT left over from point 1 used to be
  // graded against every later serve contact: a free PERFECT SPLIT, boost ×1.8 / ×1.45 and (r3) the +5 push-off.
  const pg = loadPage({ seed: 3 });
  start(pg, 1, "zverev");
  pg.run(`globalThis.__msgs = []; { const el = document.getElementById("hudMsg"); let v = ""; Object.defineProperty(el, "textContent", { get() { return v; }, set(x) { v = x; if (x) __msgs.push([clock, x]); } }); }`);
  const splitMsgs = () => JSON.parse(pg.run("JSON.stringify(__msgs.filter(m => /SPLIT/.test(m[1])).map(m => m[1]))"));
  // point 1: ONE real Shift, pressed so the hop lands at Zverev's serve contact
  pg.until("!!(rally && rally.serve && pos[1].motion && pos[1].motion.m && pos[1].motion.m.events && (pos[1].motion.m.events.contact - pos[1].motion.t) <= 0.22)", 60 * 60);
  pg.down("Shift"); pg.up("Shift");
  const firstId = pg.run("pos[0].contactId");
  pg.until(`pos[0].contactId !== ${firstId}`, 60 * 60); pg.frames(2);
  assert.deepEqual(splitMsgs(), ["PERFECT SPLIT"], "the real split is graded once");
  assert.equal(pg.run("SS[0].mode"), 1, "armed by the earned split");
  assert.equal(pg.run("pos[0].boostMul"), 1.8, "the earned boost");
  // points 2..4: no Shift. Wait for each point to end and the next serve contact; nothing may be graded or armed.
  const seen = [];
  let lastId = pg.run("pos[0].contactId"), points = 0, lastRally = true;
  for (let f = 0; f < 60 * 240 && points < 4; f++) {
    pg.frames(1);
    const r = pg.run("!!rally"); if (lastRally && !r) points++; lastRally = r;
    const id = pg.run("pos[0].contactId");
    if (id !== lastId && points >= 1) {
      lastId = id; pg.frames(2);
      seen.push({ serve: pg.run("!!(rally && rally.shot && rally.shot.isServe)"), mode: pg.run("SS[0].mode"), boost: pg.run("pos[0].boost"), landT: pg.run("pos[0].landT"),
        accel: pg.run("SplitStep.push(SS[0], clock, BODY[0].accel)"), base: pg.run("BODY[0].accel") });
    } else if (id !== lastId) lastId = id;
  }
  assert.ok(points >= 4 && seen.length >= 3, `played ${points} points, ${seen.length} later contacts`);
  assert.deepEqual(splitMsgs(), ["PERFECT SPLIT"], "no callout after point 1 (r3 bug: PERFECT / GOOD SPLIT on every later serve)");
  for (const c of seen) {
    assert.equal(c.mode, 0, "SS idle: no armed split");
    assert.equal(c.boost, 0, "no ×1.8 / ×1.45 boost");
    assert.equal(c.accel, c.base, "accel stays at base");
    assert.ok(c.landT < 0, "landT reset (-9)");
  }
});

test("timer: receiver hold — armed at serve contact for RECEIVER_REACT_S, BRAKE (input zeroed), released, cleared in startRally", () => {
  const pg = atServeContact(3);
  const Tc = pg.run("clock");
  assert.equal(pg.run("RECEIVER_REACT_S"), 0.18);
  assert.deepEqual(pg.json("recvHold"), { armed: true, recv: 0, until: Tc + 0.18 });
  pg.run("Object.assign(pos[0], { vx: 4, vy: 0 })");                          // running at contact
  pg.down("d");                                                                 // and still pushing
  const v = [];
  for (;;) { pg.frames(1); if (pg.run("ReceiverHold.mayMove(recvHold, 0, clock)")) break; v.push(pg.run("pos[0].vx")); }   // frames that ran held
  near(pg.run("clock"), Tc + 0.18, 1 / 60 + 1e-9, "released at contact + 0.18 s (first frame on or after it)");
  assert.ok(v.length >= 9, `held for ${v.length} frames at 60 Hz`);
  for (let k = 1; k < v.length; k++) assert.ok(v[k] < v[k - 1] || Math.abs(v[k]) < 1e-9, `brakes every frame of the hold (BRAKE): ${v[k - 1]} → ${v[k]}`);
  assert.ok(v[v.length - 1] < 4, "slower than at contact");
  pg.frames(4);
  assert.ok(pg.run("pos[0].vx") > v[v.length - 1], "after the hold, D pushes again");
  assert.equal(pg.run("dash(0)"), true, "dash allowed after the hold");
  pg.up("d");
  pg.until("!!(rally && rally.serve)", 60 * 40);                               // the next serve attempt
  assert.equal(pg.run("recvHold.armed"), false, "startRally cleared it");
  assert.equal(pg.run("SS[0].mode"), 0, "and the split bonus state");
});

test("timer: receiver hold gates dash and the split hop stays allowed", () => {
  const pg = atServeContact(3);
  assert.equal(pg.run("dash(0)"), false, "dash refused while held");
  pg.down("Shift");
  near(pg.run("pos[0].air"), pg.run("SPLIT_AIR"), 1e-12, "the split hop is allowed during the hold");
});

test("timer: AI receiver — first move = later of the hold and its read; its split lands the GP.2 bonus and pushes it", () => {
  let landed = 0, pushed = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const pg = atServeContact(seed, 0);                                         // you serve, the computer receives
    const Tc = pg.run("clock");
    const off = pg.run("ai.at") - Tc, cut = pg.run("BODY[1].reactionCut");
    assert.ok(off >= 0.18 - 1e-12 && off <= 0.18 + Math.max(0, 0.12 - cut) + 1e-12, `AI starts at hold end + max(0, read − cut): ${off}`);
    assert.deepEqual(pg.json("({ armed: recvHold.armed, recv: recvHold.recv })"), { armed: true, recv: 1 });
    if (pg.run("pos[1].boost > 0")) {                                         // the AI split this serve (60 % normal AI)
      landed++;
      assert.equal(pg.run("SS[1].mode"), 1); near(pg.run("SS[1].mod"), pg.run("SS[1].delta"), 1e-12);
      assert.equal(pg.run("SS[1].gradedFor"), pg.run("pos[1].contactId"));
      const x = pg.run("pos[1].x");
      pg.until("SS[1].mode !== 1");
      assert.ok(pg.run("clock") >= Tc + 0.18 - 1e-9, "no push-off inside the hold");
      if (pg.run("SS[1].mode") === 2) pushed++;
      assert.notEqual(pg.run("pos[1].x"), x, "AI was free to move");
    } else assert.equal(pg.run("SS[1].mode"), 0, "no split: no bonus");
  }
  assert.ok(landed >= 1 && pushed >= 1, `some AI splits landed (${landed}) and pushed (${pushed})`);
});

test("timer: HARD AI (the real Sinner) splits every serve → always lands the bonus", () => {
  const pg = loadPage({ seed: 11 });
  pg.run(`startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "alcaraz", firstServer: "0", mode: "pro" })`); pg.down("Escape");
  pg.until("!!(rally && rally.shot && rally.shot.isServe)");
  assert.equal(pg.run("HARD()"), true);
  assert.equal(pg.run("SS[1].mode"), 1);
  const off = pg.run("ai.at") - pg.run("clock"), cut = pg.run("BODY[1].reactionCut");   // HARD serve read 0.03–0.07 s
  assert.ok(off >= 0.18 - 1e-12 && off <= 0.18 + Math.max(0, 0.07 - cut) + 1e-12, `hold end + max(0, read − cut): ${off}`);
});

// You serve; from the serve motion on every Math.random() = u, so the AI's serve read is a + u (b − a) (index.html rand()).
function aiReturnOffset(opp, u, seed = 1) {
  const pg = loadPage({ seed });
  start(pg, 0, opp, "alcaraz");
  pg.until("!!(rally && rally.serve)");
  pg.run(`Math.random = () => ${u}`);
  pg.until("!!(rally && rally.shot && rally.shot.isServe)");
  return { off: pg.run("ai.at - clock"), cut: pg.run("BODY[1].reactionCut"), reflexes: pg.run("getSkills(PLAYERS[1].id).reflexes"),
           holdEnd: pg.run("recvHold.until - clock") };
}

test("timer: Reflexes moves the AI's serve-return start — ai.at = hold end + max(0, read − reactionCut), no 0.03 floor (Kyle r2)", () => {
  for (const u of [0, 0.5, 1]) {
    const read = 0.05 + u * (0.12 - 0.05);                                    // normal AI serve read (index.html, GAME-DESIGN)
    const lo = aiReturnOffset("zverev", u), hi = aiReturnOffset("sinner", u);
    assert.equal(lo.reflexes, 10); assert.equal(hi.reflexes, 18);
    near(lo.cut, 0, 1e-12, "Reflexes 10 → cut 0"); near(hi.cut, 0.048, 1e-12, "Reflexes 18 → cut 0.006 × 8");
    near(lo.holdEnd, 0.18, 1e-12); near(hi.holdEnd, 0.18, 1e-12);
    near(lo.off, 0.18 + Math.max(0, read - lo.cut), 1e-9, `low Reflexes, u ${u}`);
    near(hi.off, 0.18 + Math.max(0, read - hi.cut), 1e-9, `high Reflexes, u ${u}`);
    assert.ok(hi.off < lo.off, "higher Reflexes starts sooner");
  }
});

test("split +5 is uncapped on the first push-off: Alcaraz (Agility 19) pushes off at Agility 24", () => {
  const pg = loadPage();
  start(pg, 1, "sinner", "alcaraz");
  const STEP = pg.run("SplitStep.STEP"), acc = pg.run("BODY[0].accel"), ag = pg.run("getSkills('alcaraz').agility");
  assert.equal(ag, 19);
  const acc0 = acc / (1 + STEP * (ag - 10));                                  // his body at Agility 10
  pg.run("SplitStep.land(SS[0], 1, 1, 999, BODY[0].splitGood)");              // an on-time landing
  near(pg.run("SplitStep.push(SS[0], 1.01, BODY[0].accel)"), acc0 * (1 + STEP * (24 - 10)), 1e-9, "accel of Agility 24, above the 20 skill cap");
});

test("timer: online — netHit of a serve arms the hold on your own device at contact − one-way delay; AI and seat 1 untouched", () => {
  const src = atServeContact(5, 0);                                             // a real serve shot from your racket
  const msg = JSON.parse(src.run(`JSON.stringify({ t: "hit", shot: mirrorShot(rally.shot), serve: true, type: "drive", side: 1 })`));
  const pg = loadPage({ seed: 5 });
  pg.run(`globalThis.__sent = []; startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "sinner", firstServer: "1", opponentId: "alcaraz", mode: "net", net: { conn: { send(m) { __sent.push(m); }, close() {}, rtt: 0.1 } } })`);
  assert.equal(pg.run("NETPLAY.on"), true);
  pg.run(`startRally(1, "flat")`);                                              // his device said "serve"
  pg.frames(5);
  const c = pg.run("clock");
  pg.run(`netMessage(${JSON.stringify(msg)})`);
  const h = pg.json("recvHold");
  assert.equal(h.armed, true); assert.equal(h.recv, 0);
  near(h.until, c - 0.05 + 0.18, 1e-12, "until = clock − min(0.2, rtt / 2) + RECEIVER_REACT_S");
  assert.equal(pg.run("ReceiverHold.mayMove(recvHold, 0, clock)"), false);
  pg.run("Object.assign(pos[0], { vx: 0, vy: 0 })");
  pg.down("a"); pg.frames(3);
  assert.equal(pg.run("Math.hypot(pos[0].vx, pos[0].vy)"), 0, "held: A does not move you online either");
  assert.equal(pg.run("SS[1].mode"), 0, "no AI split online");
  pg.until("ReceiverHold.mayMove(recvHold, 0, clock)");
  pg.frames(3);
  assert.ok(pg.run("pos[0].vx") < 0, "after the hold, A moves you");
});

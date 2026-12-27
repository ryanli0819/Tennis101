/* THE ONLINE REFEREE: honest messages pass, every cheat we could think of is caught. Run: jsc tests/net-guard.jsc.js */
load("src/net/guard.js");
let n = 0, bad = 0; const ok = (c, w) => { n++; if (!c) { bad++; print("FAIL " + w); } }, G = NetGuard;
const shot = o => ({ hitter: 1, recv: 0, from: { x: 1, y: 11, z: 1 }, bounce: { x: -2, y: -9 }, end: { x: -3, y: -12, z: 1 }, t1: 0.9, t2: 0.4, arc: 3, curve: 0.2, kick: { up: 1, side: 0 }, out: false, isServe: false, serve: null, ...o });
const toHim = o => ({ hitter: 0, recv: 1, out: false, serve: null, ...o });
const g = o => ({ rally: true, server: 0, shot: toHim(), serveNo: 1, body: { x: 1, y: 11.5 }, inM: () => 1, ...o });
const hit = (o, go) => G.check({ t: "hit", shot: shot(o), serve: !!(o && o.serve) }, g(go));
ok(hit() === "", "an honest shot");
ok(hit({}, { shot: { hitter: 1, recv: 0 } }), "hitting a ball that comes to you"); ok(hit({ t1: 0.05 }), "a 400 m/s drive"); ok(hit({ from: { x: 9, y: 4, z: 1 } }), "a ball 10 m from his body");
ok(hit({}, { inM: () => -1 }), "an out ball called in"); ok(hit({}, { inM: () => -0.2 }) === "", "a line judge's small mistake"); ok(hit({ out: true }, { inM: () => -1 }) === "", "an out ball called out");
ok(hit({ from: { x: 1, y: -8, z: 1 } }), "a shot from your side"); ok(hit({ curve: 30 }), "a banana"); ok(hit({ bounce: { x: null, y: 1 } }), "a hole in the shot");
const sv = { isServe: true, serve: { fault: false } }; ok(hit(sv, { server: 1, shot: null }) === "", "his serve"); ok(hit(sv, { server: 0, shot: null }), "serving on your serve");
const end = (w, go) => G.check({ t: "end", w, call: "OUT" }, g(go));
ok(end(0) === "", "he concedes"); ok(end(1), "he claims a point for a good ball"); ok(end(1, { shot: toHim({ out: true }) }) === "", "your ball was out"); ok(end(1, { shot: { hitter: 1, recv: 0, out: false } }), "he claims his own winner"); ok(end(7), "a point for nobody"); ok(end(1, { shot: null }), "a point before the serve");
ok(end(1, { shot: toHim({ serve: { fault: true } }), serveNo: 2 }) === "", "a real double fault"); ok(end(1, { shot: toHim({ serve: { fault: true } }), serveNo: 1 }), "a double fault on a first serve");
const re = (no, s, serveNo = 1) => G.check({ t: "retake", no }, g({ shot: toHim({ serve: s }), serveNo }));
ok(re(2, { fault: true }) === "", "a first-serve fault"); ok(re(1, { let: true }) === "", "a let"); ok(re(2, { fault: false }), "a good serve called a fault"); ok(re(1, { fault: true }, 2), "a free third serve");
ok(G.check({ t: "serve", no: 1 }, g({ rally: false, server: 0 })), "starting a point on your serve"); ok(G.check({ t: "serve", no: 1 }, g({ rally: false, server: 1 })) === "", "starting his own");
ok(!G.clean({ t: "toast", x: 1 }), "an unknown message"); ok(!G.clean({ t: "end", w: 1, call: "<img src=x onerror=alert(1)>" }), "markup in a call"); ok(!G.clean({ t: "b", x: NaN }), "not a number"); ok(!G.clean(JSON.parse('{"t":"b","__proto__":{"x":1}}')), "a prototype attack"); ok(!G.clean({ t: "hit", constructor: 1 }), "a constructor"); ok(!G.clean("b") && !G.clean(null) && !G.clean([1]), "not an object");
let deep = { t: "b" }, d = deep; for (let i = 0; i < 12; i++) d = d.a = {}; ok(!G.clean(deep), "too deep"); ok(G.clean({ t: "end", w: 0, call: "WINNER — AUGER-ALIASSIME" }), "a real call"); ok(G.clean({ t: "end", w: 0, call: "NET · FAULT" }), "a real fault");
/* a ball into the net (Dec 27): the honest ones, made by the game's own settleFlight and netMiss, must all pass; an "in" one never */
const nm = o => ({ t1: 0.02, netZ: 0.6, out: true, bounce: { x: 0.4, y: 0.1 }, from: { x: 0.5, y: 1.5, z: 1 }, end: { x: -2, y: -13, z: 1 }, t2: 0.12, ...o }), near = { body: { x: 0.5, y: 1.8 }, inM: () => 9 };
ok(hit(nm(), near) === "", "a volley into the net"); ok(hit(nm({ out: false }), near), "a ball in the net called in"); ok(hit(nm({ bounce: { x: 0, y: -9 } }), near), "a net height on a ball that is over"); ok(hit(nm({ netZ: "x" }), near), "a net height that is no number"); ok(hit({ t1: 0.02, from: { x: 1, y: 11, z: 1 } }), "no net, no short flight");
const nsv = f => ({ isServe: true, serve: { net: true, fault: f }, netZ: 0.62, bounce: { x: 0, y: 0.3 }, end: { x: 0, y: -13, z: 1 }, t2: 0.1 }); ok(hit(nsv(true), { server: 1, shot: null, inM: () => 9 }) === "", "a serve into the net"); ok(hit(nsv(false), { server: 1, shot: null, inM: () => 9 }), "a serve in the net called good");
{ load("src/ball/volley.js"); load("src/ball/bounce.js"); load("src/court/ball-kids.js");
  const page = read("index.html"), fn = w => { const i = page.indexOf("\nfunction " + w + "("); return page.slice(i, page.indexOf("\n}", i) + 2); }, ln = r => page.match(r)[0], R = (a, b) => a + Math.random() * (b - a);
  const E = new Function("clamp", "rand", `const COURT = { L: 11.885 }, SURF = () => ({ bounce: 1, pace: 1 }), cfg = { surface: "hard" }, sideSign = i => i ? 1 : -1;\n${ln(/const SLICE = [^\n]*/).replace(/NET_MISS = [\d.]+/, "NET_MISS = 1")}\n${fn("settleFlight")}\n${fn("netMiss")}\nreturn { settleFlight, netMiss };`)((v, a, b) => Math.min(b, Math.max(a, v)), R);
  let made = 0, refused = 0; for (let k = 0; k < 4000; k++) { const vol = k % 2 === 0, x = R(-3, 3), y = vol ? R(1.2, 7) : R(9, 13.5), to = { x: R(-4.9, 4.9), y: -R(12.2, 13.4) }, d = Math.hypot(to.x - x, to.y - y);
    const sh = E.settleFlight(shot({ from: { x, y, z: R(0.6, 1.9) }, bounce: to, end: { x: to.x * 1.05, y: -13.6, z: 0.8 }, t1: d / R(17, 38), t2: R(0.06, 0.4), arc: 1, volley: vol, type: "drive", out: true })); E.netMiss(sh); if (sh.netZ == null) continue; made++;
    if (G.check({ t: "hit", shot: JSON.parse(JSON.stringify(sh)), serve: false }, g({ body: { x, y }, inM: () => 9 }))) refused++; }
  ok(made > 3900 && refused === 0, `honest net misses: ${refused} of ${made} refused`); }
const b = G.body({ x: 8, y: 3, vx: 90, vy: 0, stam: 900 }, { x: 0, y: 3 }, 0.033); ok(b.x < 1.5 && b.vx <= G.LIM.run + 1e-9 && b.stam === 100, "a teleport is walked"); ok(!G.body({ x: 1 }), "half a body");
const res = r => r.truthIn === r.calledIn ? { ok: false } : { ok: true, award: 1 };
ok(G.challenge({ rec: {}, res: { ok: true } }, { who: 1, truthIn: true, calledIn: false }, 2, res), "a right challenge"); ok(!G.challenge({ rec: {}, res: { ok: true } }, { who: 1, truthIn: true, calledIn: true }, 2, res), "a challenge with a made-up result"); ok(!G.challenge({ rec: {}, res: { ok: true } }, { who: 1, truthIn: true, calledIn: false }, 0, res), "a fourth challenge"); ok(!G.challenge({ rec: {}, res: { ok: true } }, null, 3, res), "a challenge on nothing");
const known = { pros: ["sinner"], venues: [{ id: "wimbledon", surface: "grass" }] }, st = { bestOf: 3, tbTo: 7, firstServer: 0, hostPro: "sinner", venue: "wimbledon", surface: "grass" };
ok(G.start(st, known), "a real start"); ok(!G.start({ ...st, bestOf: 99 }, known), "best of 99"); ok(!G.start({ ...st, surface: "ice" }, known), "ice"); ok(!G.start({ ...st, hostPro: "me" }, known), "a made-up pro");
const r = G.rate(); let last = true; for (let i = 0; i < 500; i++) last = r(10); ok(!last, "a flood"); ok(r(2000), "calm again");
print(bad ? bad + " FAILED of " + n : "ALL PASS (" + n + ")");

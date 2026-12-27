/* THE ONLINE REFEREE (Ryan, Dec 18: "no way to manipulate the user interface so that it can cheat"). Pure rules, no drawing, no network.
   Anyone can change the code on his OWN device, so your device never takes the other device's word: every message is checked against what
   your device already knows before it counts. A message that could not come from an honest game stops the online match (index.html, netFoul).
     NetGuard.clean(m)            the message rebuilt from plain numbers, booleans and short plain text, or null
     NetGuard.check(m, g)         "" = fine, else the reason. g = what this device knows:
       { rally, server, shot, serveNo, body, inM(sh), serveNoDue }   shot = the ball now in play as this device has it (recv 1 = it goes to him)
     NetGuard.body(m, was, dt)    his position, never faster than a body can run
     NetGuard.start(m, known)     the match set-up message: only pros, courts and lengths this game has
   Limits: GAME-DESIGN, each well outside what the game itself can produce (fastest serve here ~65 m/s, fastest runner ~9 m/s with a dash). */
(function (root) {
  const LIM = { speed: 80, reach: 4.6, run: 13, x: 24, y: 34, z: 14, close: 0.45, depth: 5, keys: 400, rate: 200 };
  const TYPES = ["b", "serve", "var", "kind", "hit", "end", "retake", "pause", "bye", "hello", "court", "start"], TEXT = /^[\p{L}\p{N} .,·—–'’+-]{0,48}$/u, KEY = /^[A-Za-z][A-Za-z0-9]{0,15}$/;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), num = v => typeof v === "number" && Number.isFinite(v);
  function clean(m) {
    let n = 0;
    const walk = (v, d) => {
      if (v === null || typeof v === "boolean") return v;
      if (typeof v === "number") { if (!Number.isFinite(v) || Math.abs(v) > 1e7) throw 0; return v; }
      if (typeof v === "string") { if (!TEXT.test(v)) throw 0; return v; }
      if (typeof v !== "object" || d > LIM.depth || Array.isArray(v)) throw 0;
      const o = {}; for (const k of Object.keys(v)) { if (++n > LIM.keys || !KEY.test(k) || k === "constructor" || k === "prototype") throw 0; o[k] = walk(v[k], d + 1); } return o; };
    try { const o = walk(m, 0); return o && TYPES.includes(o.t) ? o : null; } catch (e) { return null; }
  }
  const spot = (p, z) => !!p && num(p.x) && num(p.y) && Math.abs(p.x) <= LIM.x && Math.abs(p.y) <= LIM.y && (!z || (num(p.z) && p.z > -0.2 && p.z <= LIM.z));
  function hit(m, g) {
    const sh = m.shot, was = g.shot;
    if (!sh || sh.hitter !== 1 || sh.recv !== 0 || !spot(sh.from, true) || !spot(sh.bounce) || !spot(sh.end, true) || !num(sh.t1) || !num(sh.t2) || !num(sh.arc) || !num(sh.curve) || !sh.kick || !num(sh.kick.up) || !num(sh.kick.side)) return "a shot that is not a shot";
    if (m.serve) { if (g.server !== 1 || (was && was.hitter === 0)) return "a serve out of turn"; if (!sh.isServe || !sh.serve) return "a serve without a serve"; }
    else if (!was || was.recv !== 1 || was.hitter !== 0) return "a ball that was not his to hit";
    if (sh.from.y < -0.6 || sh.from.z > 4.2) return "a shot from the wrong side";
    /* a ball into the net (netMiss, planServe) drops at the net early: its first part is short, and the rest of its plan (end, t2) is never flown */
    const inNet = sh.netZ != null; if (inNet && (!num(sh.netZ) || !(m.serve ? sh.serve.net && sh.serve.fault : sh.out) || Math.abs(sh.bounce.y) > 0.5)) return "a ball in the net that was called in";
    if (sh.t1 < (inNet ? 0.001 : 0.05) || sh.t2 < 0.05 || sh.t1 > 6 || sh.t2 > 6 || Math.abs(sh.curve) > 4 || Math.abs(sh.arc) > 60 || Math.abs(sh.kick.side) > 6 || Math.abs(sh.kick.up) > 6) return "an impossible flight";
    if (Math.hypot(sh.bounce.x - sh.from.x, sh.bounce.y - sh.from.y) / sh.t1 > LIM.speed || (!inNet && Math.hypot(sh.end.x - sh.bounce.x, sh.end.y - sh.bounce.y) / sh.t2 > LIM.speed)) return "an impossible speed";
    if (g.body && Math.hypot(sh.from.x - g.body.x, sh.from.y - g.body.y) > LIM.reach) return "a ball out of his reach";
    const miss = g.inM(sh), calledIn = m.serve ? !sh.serve.fault : !sh.out;                     // a line judge may be wrong within 0.25 m, never more
    if (calledIn && miss < -LIM.close) return "a ball called in that was out";
    return "";
  }
  function check(m, g) {
    const sh = g.shot, mine = !!sh && sh.hitter === 0 && sh.recv === 1;                           // only a ball on its way to him is his to call
    if (m.t === "hit") return g.rally ? hit(m, g) : "";
    if (m.t === "serve") return g.server !== 1 || (m.no !== 1 && m.no !== 2) ? "a serve out of turn" : "";
    if (m.t === "end") {
      if (!g.rally) return ""; if (m.w !== 0 && m.w !== 1) return "a point for nobody"; if (!mine) return "a call that was not his to make";
      if (m.w === 0) return "";                                                                 // he gives you the point: always believed
      return (sh.serve ? sh.serve.fault && g.serveNo === 2 : sh.out) ? "" : "a point he did not win"; }
    if (m.t === "retake") {
      if (!g.rally) return ""; if (!mine || !sh.serve) return "a call that was not his to make";
      return (sh.serve.fault && g.serveNo === 1 && m.no === 2) || (!sh.serve.fault && sh.serve.let && m.no === g.serveNo) ? "" : "a serve he may not call back"; }
    return "";
  }
  function body(m, was, dt) {
    if (!spot(m) || !num(m.vx) || !num(m.vy)) return null;
    const s = Math.hypot(m.vx, m.vy); if (s > LIM.run) { m.vx *= LIM.run / s; m.vy *= LIM.run / s; }
    for (const k of ["stam", "cap"]) if (m[k] != null) { if (!num(m[k])) return null; m[k] = Math.max(0, Math.min(100, m[k])); }
    if (was) { const dx = m.x - was.x, dy = m.y - was.y, d = Math.hypot(dx, dy), max = 0.8 + LIM.run * Math.min(1, Math.max(0, dt)); if (d > max) { m.x = was.x + dx * max / d; m.y = was.y + dy * max / d; } }
    return m;
  }
  /* the challenge: settled from THIS device's own record of the ball. Only "could you still have reached it" (clean) is his to say. */
  function challenge(m, rec, left, resolve) {
    if (!rec || rec.who !== 1 || !(left > 0) || !m.rec || !m.res) return null;
    const r = { ...rec, clean: !!m.rec.clean }, res = resolve(r); return !!m.res.ok === !!res.ok ? { rec: r, res } : null;
  }
  function start(m, known) {
    return [3, 5].includes(m.bestOf) && [7, 10].includes(m.tbTo) && [0, 1].includes(m.firstServer) && known.pros.includes(m.hostPro) && known.venues.some(v => v.id === m.venue && v.surface === m.surface);
  }
  /* no flood: more than LIM.rate messages in a second is not a tennis match */
  function rate() { let t0 = -1, n = 0; return now => { if (now - t0 > 1000) { t0 = now; n = 0; } return ++n <= LIM.rate; }; }
  const api = { LIM, clean, check, body, challenge, start, rate, own };
  root.NetGuard = api; if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

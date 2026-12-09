// HQ-20261207-001.PM.17b-r1 (player-artist) — suite locks for the two PM.17b mutants that survived the node suite:
//   br: borrowBounce's donor mirror forced off (`mir = false`)        — moves a lefty's borrowed bounce arms (0.354 m drawn, MEASURED)
//   mf: motionFacing's toss wrist forced to the left ("leftWrist")     — flips the bounce hand of Shelton and Tien (0.328 m, MEASURED)
// Both expectations are built INDEPENDENTLY of the code under test: the donor routine is read from src/serve/motion/bounce-routine.js in its own
// vm realm, the clip frames from the clip as loaded, the L/R partner from the helper's PARTNER table, the hand from HANDEDNESS (SOURCED).
// The live game chain runs in tests/game-page-rig.mjs (every <script> of index.html in a node vm).
// Run: node --test tests/capture-draw-locks.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { loadPage, ROOT } from "./game-page-rig.mjs";
const TOL = 1e-9;   // GAME-DESIGN (the order's parity bound, metres)
const LEFTIES = ["shelton", "tien", "nadal"], RIGHTY_CONTROLS = ["zverev", "alcaraz", "sinner"];

function page() {
  const pg = loadPage({ seed: 3 });
  pg.run(`BodyJoints.use(${readFileSync(ROOT + "datasets/anatomy/joints.json", "utf8")})`);
  return pg;
}
const seeded = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function serve(pg, id, side, no) {
  pg.ctx.Math.random = seeded(1234);   // the same serve type for every compared serve
  const o = id === "sinner" ? "alcaraz" : "sinner", you = side === 0 ? id : o, opp = side === 0 ? o : id;
  pg.run(`startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "${you}", firstServer: ${side}, opponentId: "${opp}" })`); pg.down("Escape");
  pg.run(`cancelServe(); rally = null; for (const p of pos) { p.motion = null; p.hitServe = false; } S.server = ${side};
    globalThis.__orig = globalThis.__orig || {}; for (const k in __orig) SERVE_MOTIONS[k] = __orig[k]; startRally(${no});`);
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const xyz = v => Array.isArray(v) ? v : [v.x, v.y, v.z];

// the donor routine, from its file, in its own realm (not the page's copy)
const donorRealm = { window: {} }; vm.createContext(donorRealm);
vm.runInContext(readFileSync(ROOT + "src/serve/motion/bounce-routine.js", "utf8"), donorRealm);
const BR = donorRealm.window.BOUNCE_ROUTINE;

test("r1 lock: borrowBounce mirrors the donor for a lefty — his borrowed bounce arms equal the donor's arms read with the helper's L/R partner and x negated (independent of borrowBounce), 3 lefties + 3 right-hander controls, both ends, both serves", t => {
  const pg = page();
  assert.equal(BR.hand, "R", "the donor (Medvedev) is right-handed: " + BR.donor);
  // record borrowBounce's input (before) and output (after) on every bounce frame
  pg.run(`globalThis.__bb = []; globalThis.__bb0 = borrowBounce;
    borrowBounce = function (i, W, m, mo, b0, bEnd, toss) { const names = ["leftShoulder","rightShoulder","leftElbow","rightElbow","leftWrist","rightWrist"];
      const snap = o => { for (const n of names) o[n] = W[n] ? { x: W[n].x, y: W[n].y, z: W[n].z } : null; return o; };
      const before = snap({}); const w = __bb0.apply(this, arguments); const after = snap({});
      __bb.push({ id: PLAYERS[i].id, t: mo.t, b0, bEnd, toss, H: visHeight(PLAYERS[i]), cs: sideSign(i), before, after }); return w; };`);
  const partner = pg.run(`(n => CaptureCourt.JOINT_NAMES[CaptureCourt.PARTNER[CaptureCourt.INDEX[n]]])`);
  const expected = (e, lefty) => {
    const mir = lefty !== (BR.hand === "L");   // the donor is mirrored exactly when his hand is not the player's SOURCED hand
    const w = clamp((e.t - e.b0) / 0.3, 0, 1) * clamp((e.bEnd - e.t) / 0.4, 0, 1); if (w <= 0) return null;
    const fr = BR.frames, cyc = BR.cycle, u = ((e.t - e.b0) % cyc + cyc) % cyc;
    let k = 1; while (k < fr.length - 1 && fr[k].t < u) k++;
    const a = fr[k - 1], c = fr[k], v = clamp((u - a.t) / ((c.t - a.t) || 1), 0, 1);
    const J = n => { n = mir ? partner(n) : n; const p0 = a.j[n], p1 = c.j[n] || p0; return p0 && [p0[0] + (p1[0] - p0[0]) * v, p0[1] + (p1[1] - p0[1]) * v]; };
    const B = e.before, H = e.H, fwdY = -e.cs;
    let Rx = B.rightShoulder.x - B.leftShoulder.x, Ry = B.rightShoulder.y - B.leftShoulder.y; const rl = Math.hypot(Rx, Ry) || 1; Rx /= rl; Ry /= rl;
    let Fx = -Ry, Fy = Rx; if (Fy * fwdY < 0) { Fx = -Fx; Fy = -Fy; }
    const res = {};
    for (const side of ["left", "right"]) {
      const Sd = J(side + "Shoulder"); if (!Sd) continue;
      const S0 = B[side + "Shoulder"], isToss = side === e.toss, xs = mir ? -1 : 1;
      for (const part of ["Elbow", "Wrist"]) {
        const Pd = J(side + part), Wp = B[side + part]; if (!Pd || !Wp) continue;
        const rx = (Pd[0] - Sd[0]) * xs, ry = Pd[1] - Sd[1], dep = isToss ? (part === "Wrist" ? 0.17 : 0.09) : (part === "Wrist" ? 0.05 : 0.02);
        const T = { x: S0.x + (Rx * rx + Fx * dep) * H, y: S0.y + (Ry * rx + Fy * dep) * H, z: S0.z + ry * H };
        res[side + part] = { x: Wp.x + (T.x - Wp.x) * w, y: Wp.y + (T.y - Wp.y) * w, z: Wp.z + (T.z - Wp.z) * w };
      }
    }
    return res;
  };
  let leftyCompared = 0, leftyCells = 0;
  for (const id of [...LEFTIES, ...RIGHTY_CONTROLS]) for (const side of [0, 1]) for (const no of [1, 2]) {
    serve(pg, id, side, no); pg.run("__bb.length = 0");
    for (let k = 0; k < 1500 && pg.run(`!!pos[${side}].motion`); k++) pg.run(`stepMotion(${side}, 1 / 60)`);
    const calls = pg.json("__bb").filter(e => e.id === id), lefty = pg.run(`HANDEDNESS.lefty("${id}")`);
    assert.equal(lefty, LEFTIES.includes(id), id + ": HANDEDNESS");
    let mx = 0, n = 0;
    for (const e of calls) {
      const ex = expected(e, lefty); if (!ex) continue;
      for (const nm in ex) { const A = e.after[nm]; n++; mx = Math.max(mx, Math.hypot(A.x - ex[nm].x, A.y - ex[nm].y, A.z - ex[nm].z)); }
    }
    assert.ok(n > 0, `${id} side ${side} serve ${no}: borrowBounce ran on bounce frames`);
    assert.ok(mx <= TOL, `${id} side ${side} serve ${no}: borrowed bounce arms differ from the ${lefty ? "MIRRORED " : ""}donor by ${mx} m`);
    if (lefty) { leftyCompared += n; leftyCells++; }
    t.diagnostic(`borrow lock MEASURED ${id} side ${side} serve ${no}: ${calls.length} bounce frames, ${n} arm joints, max diff ${mx} m`);
  }
  assert.equal(leftyCells, 12, "3 lefties x 2 ends x 2 serves");
  assert.ok(leftyCompared > 1000, "lefty arm joints compared: " + leftyCompared);
});

test("r1 lock: motionFacing reads HIS tossing wrist (HANDEDNESS) — the bounce hand points out on the side his tossing wrist is on in the clip, 3 lefties + 4 right-handers, both ends, both serves", t => {
  const pg = page();
  for (const id of [...LEFTIES, ...RIGHTY_CONTROLS, "federer"]) for (const side of [0, 1]) for (const no of [1, 2]) {
    serve(pg, id, side, no);
    const clip = pg.json(`(() => { const m = pos[${side}].motion.m; return { id: m.id, hand: m.hand, events: m.events, frames: m.frames.map(f => ({ t: f.t, j: frameJoints(f) })) }; })()`);
    const lefty = pg.run(`HANDEDNESS.lefty("${id}")`), mir = lefty !== (clip.hand === "L");
    const tossW = lefty ? "rightWrist" : "leftWrist", toss = lefty ? "right" : "left";   // lefties toss with the right hand
    const E = clip.events, a = E.routine ?? (E.start ?? 0) - 0.3, z = E.tossRelease;
    let sum = 0, nf = 0;
    for (const f of clip.frames) if (f.t >= a && f.t <= z) { const w = f.j[tossW], r = f.j.root; if (!w || !r) continue; sum += (mir ? -1 : 1) * (xyz(w)[0] - xyz(r)[0]); nf++; }
    assert.ok(nf > 0, `${id}: clip frames in the routine window`);
    const expect = sum < 0 ? -1 : 1;
    assert.equal(pg.run(`motionFacing(${side}, pos[${side}].motion.m)`), expect, `${id} side ${side} serve ${no} (${clip.id}): motionFacing vs his tossing wrist in the clip`);
    // the drawn bounce hand: sign of (tossHand - tossWrist) along court x, turned to his view (near +1), = the facing
    const signs = new Set();
    for (let k = 0; k < 1500 && pg.run(`!!pos[${side}].motion`); k++) {
      pg.run(`stepMotion(${side}, 1 / 60)`);
      const h = pg.json(`(() => { const mo = pos[${side}].motion, W = mo && mo.world; if (!W) return null; const m = mo.m, b0 = mo.b0 ?? mo.t0, be = m.events.set ?? m.events.start;
        if (!(rally && rally.serve) || !(mo.t >= b0 && mo.t < be)) return null; const tw = W["${toss}Wrist"], th = W["${toss}Hand"]; if (!tw || !th) return null;
        return { dx: th.x - tw.x, near: PLAYERS[${side}].side === "near" ? 1 : -1 }; })()`);
      if (h && Math.abs(h.dx) > 1e-6) signs.add(Math.sign(h.dx) * h.near);
    }
    assert.ok(signs.size > 0, `${id} side ${side} serve ${no}: bounce frames with a drawn tossing hand`);
    assert.deepEqual([...signs], [expect], `${id} side ${side} serve ${no}: the drawn bounce hand points ${[...signs]} but his tossing wrist in the clip says ${expect}`);
    t.diagnostic(`facing lock MEASURED ${id} side ${side} serve ${no}: expect ${expect}, drawn ${[...signs]}`);
  }
});

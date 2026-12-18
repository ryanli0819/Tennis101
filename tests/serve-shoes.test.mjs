// Shoes stay pointing the way the foot points on every captured serve, and the rebuilt Kyrgios / Shelton
// serves keep the rhythm and the joint limits the pipeline was asked for.
// Run: node --test tests/serve-shoes.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { loadPage } from "./game-page-rig.mjs";

const ROOT = new URL("../", import.meta.url);

function motions() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL("../src/serve/motion/roster-serves.js", import.meta.url), "utf8"), ctx);
  vm.runInContext(readFileSync(new URL("../src/serve/motion/serves-stable.js", import.meta.url), "utf8"), ctx);
  return ctx.window.SERVE_MOTIONS;
}

const ang = (a, b, c) => {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z], v = [c.x - b.x, c.y - b.y, c.z - b.z];
  const d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
  return Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI;
};
const yawSep = J => {
  let d = (Math.atan2(J.rightShoulder.z - J.leftShoulder.z, J.rightShoulder.x - J.leftShoulder.x)
    - Math.atan2(J.rightHip.z - J.leftHip.z, J.rightHip.x - J.leftHip.x)) * 180 / Math.PI;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
};

test("no pro's serve shoe points backward after sideOn, at either end", () => {
  const pg = loadPage({ seed: 3 });
  const r = pg.json(`(() => {
    const bad = [], save = PLAYERS.map(P => ({ id: P.id, side: P.side, heightM: P.heightM }));
    let n = 0;
    for (const id of ROSTER.map(r => r.id)) for (const side of ["near", "far"]) for (const role of ["first", "second"]) {
      const m = SERVE_MOTIONS[id][role];
      const row = ROSTER.find(r => r.id === id);
      Object.assign(PLAYERS[0], { id, side, heightM: row.heightM });
      const p = pos[0]; p.x = 0.25; p.y = side === "near" ? -11.9 : 11.9;
      const fwd = -sideSign(0), tg = capTarget();
      for (let k = 0; k < m.frames.length; k++) {
        const t = m.frames[k].t, W = captureWorld(0, p, m, t, tg);
        sideOn(0, W, m, t); n++;
        for (const s of ["left", "right"]) {
          const a = W[s + "Ankle"], toe = W[s + "Toe"], heel = W[s + "Heel"];
          if (!a || !toe) { bad.push(id + " " + side + " " + role + " missing " + s); continue; }
          const along = (toe.y - a.y) * fwd;
          if (along < -0.021) bad.push(id + " " + side + " " + role + " t" + t.toFixed(2) + " " + s + " " + along.toFixed(3));
          if (!m.measuredDepth && heel && (Math.abs(toe.y - a.y) > 1e-6 || Math.abs(heel.y - a.y) > 1e-6))
            bad.push(id + " " + side + " " + role + " split " + s);
        }
      }
    }
    save.forEach((s, k) => Object.assign(PLAYERS[k], s));
    return { n, bad: bad.slice(0, 8), nBad: bad.length };
  })()`);
  assert.ok(r.n > 4000, "frames checked " + r.n);
  assert.equal(r.nBad, 0, JSON.stringify(r.bad));
});

test("Kyrgios and Shelton serves: rhythm, bones, elbows, trail, jump, distinct 2nd", () => {
  const SM = motions();
  const flex = (J, s) => 180 - ang(J[s + "Shoulder"], J[s + "Elbow"], J[s + "Wrist"]);
  for (const [id, hand] of [["kyrgios", "R"], ["shelton", "L"]]) for (const role of ["first", "second"]) {
    const m = SM[id][role], E = m.events, B = m.stabilized.bonesBodyHeights;
    assert.equal(m.hand, hand, id + " " + role);
    const len = +B.thigh + +B.shank + +B.spine;
    const scale = Math.abs(1 - 0.872 / len) > 0.06 ? 0.872 / len : 1;
    if (id === "kyrgios") {
      assert.ok(Math.abs(len - 0.872) < 0.004, id + " " + role + " bones " + len);
      assert.equal(scale, 1);
      const dt = E.contact - E.tossRelease;
      assert.ok(dt > 0.38 && dt < 0.50, "rhythm " + dt);
    }
    let minFlexRoom = 999, minTrail = 999, maxToe = 0, maxYaw = 0, minFoot = 9;
    for (const f of m.frames) {
      const J = f.joints;
      for (const s of ["left", "right"]) {
        minFlexRoom = Math.min(minFlexRoom, 144.6 - flex(J, s));
        minFoot = Math.min(minFoot, J[s + "Ankle"].y, J[s + "Toe"].y);
      }
      if (f.t >= E.contact - 0.02) {
        minTrail = Math.min(minTrail, ang(J.rightHip, J.rightKnee, J.rightAnkle));
        maxToe = Math.max(maxToe, J.rightToe.y);
      }
      maxYaw = Math.max(maxYaw, Math.abs(yawSep(J)));
    }
    assert.ok(minFlexRoom >= -0.15, id + " " + role + " elbow past CDC by " + (-minFlexRoom));
    assert.ok(minFoot >= -1e-6, id + " " + role + " foot under court " + minFoot);
    if (id === "kyrgios") {
      assert.ok(minTrail >= 115, role + " trailing knee " + minTrail);
      assert.ok(maxToe < 0.2, role + " toe height " + maxToe);
    }
    if (id === "shelton") assert.ok(maxYaw <= 45, role + " shoulder yaw " + maxYaw);
  }
  const ky = SM.kyrgios, sh = SM.shelton;
  const at = (m, ev) => m.frames.reduce((a, b) => Math.abs(b.t - m.events[ev]) < Math.abs(a.t - m.events[ev]) ? b : a);
  const y0 = m => at(m, "start").joints.pelvis.y;
  // shallow 1st, a deeper but still compact kick 2nd, toss clearly higher
  const k1 = at(ky.first, "trophy"), k2 = at(ky.second, "trophy");
  const knee = (f, s) => ang(f.joints[s + "Hip"], f.joints[s + "Knee"], f.joints[s + "Ankle"]);
  assert.ok(Math.min(knee(k1, "left"), knee(k1, "right")) >= 145, "kyrgios 1st trophy knee");
  assert.ok(Math.min(knee(k2, "left"), knee(k2, "right")) >= 125, "kyrgios 2nd trophy knee");
  assert.ok(k2.joints.leftWrist.y > k1.joints.leftWrist.y + 0.25, "kyrgios 2nd toss higher");
  for (const role of ["first", "second"]) {
    const m = sh[role], tr = at(m, "trophy"), ct = at(m, "contact"), fn = at(m, "finish"), base = y0(m);
    assert.ok(tr.joints.pelvis.y > base + 0.04, role + " pelvis at trophy");
    assert.ok(ct.joints.pelvis.y > base + 0.08, role + " pelvis at contact");
    assert.ok(tr.joints.leftAnkle.y > 0.12 && tr.joints.rightAnkle.y > 0.12, role + " feet up at trophy");
    assert.ok(ct.joints.leftAnkle.y > 0.12 && ct.joints.rightAnkle.y > 0.12, role + " feet up at contact");
    assert.ok(fn.joints.leftAnkle.y < 0.09 && fn.joints.rightAnkle.y < 0.09, role + " landed");
    assert.ok(Math.min(knee(tr, "left"), knee(tr, "right")) <= 120, role + " deep knee");
  }
  const s1 = at(sh.first, "contact"), s2 = at(sh.second, "contact");
  assert.ok(s2.joints.pelvis.y - y0(sh.second) > s1.joints.pelvis.y - y0(sh.first) + 0.05, "shelton 2nd contact higher than 1st");
});

test("Alcaraz's drawn serve is side-on, with a straight high toss and a normal racket arm", () => {
  const pg = loadPage({ seed: 1 });
  const r = pg.json(`(() => {
    const ang = (W, s) => {
      const A = W[s + "Shoulder"], B = W[s + "Elbow"], C = W[s + "Wrist"];
      const u = { x: A.x - B.x, y: A.y - B.y, z: A.z - B.z }, v = { x: C.x - B.x, y: C.y - B.y, z: C.z - B.z };
      const d = (u.x * v.x + u.y * v.y + u.z * v.z) / (Math.hypot(u.x, u.y, u.z) * Math.hypot(v.x, v.y, v.z) || 1);
      return Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI;
    };
    const dist = (A, B) => Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z);
    const out = [];
    for (const no of [1, 2]) {
      startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "alcaraz", firstServer: 0, opponentId: "sinner" });
      if (walkOn.active()) walkOn.skip();
      cancelServe(); rally = null; for (const p of pos) p.motion = null;
      S.server = 0; S.over = false; startRally(no);
      const m = pos[0].motion.m, E = m.events, H = visHeight(PLAYERS[0]), fwd = -sideSign(0);
      const shot = { depth: !!m.measuredDepth, hand: m.hand };
      for (const [name, t] of [["toss", E.tossRelease], ["trophy", E.trophy], ["contact", E.contact], ["finish", E.finish]]) {
        const W = captureWorld(0, pos[0], m, t, capSlot(0).W);
        applyTravel(0, W, m, t); sideOn(0, W, m, t); anatomize(0, W); serveKindReach(0, W, m, t, no === 2 ? "kick" : "flat");
        shot[name] = {
          toss: ang(W, "left"), hit: ang(W, "right"),
          fore: dist(W.rightElbow, W.rightWrist) / H,
          z: W.leftWrist.z, rz: W.rightWrist.z,
          coil: (W.leftShoulder.y - W.rightShoulder.y) * fwd,
          rx: W.rightWrist.x - (W.leftHip.x + W.rightHip.x) / 2,
          feet: [W.leftAnkle.z, W.rightAnkle.z], pel: W.pelvis.z,
        };
      }
      out.push(shot);
    }
    return out;
  })()`);
  const [a, b] = r;
  assert.equal(a.hand, "R");
  assert.equal(a.depth, false);
  assert.equal(b.depth, false);
  for (const s of [a, b]) {
    assert.ok(s.toss.toss >= 165, "toss arm " + s.toss.toss);
    assert.ok(s.toss.z >= 2.0, "toss height " + s.toss.z);
    assert.ok(s.toss.coil >= 0.2, "side-on coil " + s.toss.coil);
    assert.ok(s.toss.rx > 0.15, "racket to his right " + s.toss.rx);
    assert.ok(s.toss.fore >= 0.14 && s.toss.fore <= 0.17, "forearm " + s.toss.fore);
    assert.ok(s.trophy.toss >= 160, "trophy toss arm " + s.trophy.toss);
    assert.ok(s.trophy.hit >= 55 && s.trophy.hit <= 130, "trophy elbow " + s.trophy.hit);
    assert.ok(s.trophy.rx > 0.10, "trophy racket to his right " + s.trophy.rx);
    assert.ok(s.trophy.rz < s.trophy.z - 0.35, "racket dropped under the toss hand " + s.trophy.rz + " vs " + s.trophy.z);
    assert.ok(s.contact.hit >= 165, "contact arm " + s.contact.hit);
    assert.ok(s.contact.feet[0] > 0.3 && s.contact.feet[1] > 0.3, "both feet up " + s.contact.feet);
    assert.ok(s.contact.pel > s.toss.pel + 0.3, "jump " + s.contact.pel);
    assert.ok(s.finish.feet[0] < 0.16 && s.finish.feet[1] < 0.16, "landed " + s.finish.feet);
    assert.ok(s.finish.rz < s.contact.rz - 0.45, "follow-through " + s.finish.rz + " vs " + s.contact.rz);
    for (const phase of ["toss", "trophy", "contact", "finish"]) {
      assert.ok(180 - s[phase].toss <= 145, phase + " toss flexion");
      assert.ok(180 - s[phase].hit <= 145, phase + " hit flexion");
    }
  }
  assert.ok(b.contact.z > a.contact.z + 0.12, "2nd serve toss higher " + b.contact.z + " vs " + a.contact.z);
});

test("the neck stays on the shoulders when he looks down, and a standing head top is his height", () => {
  const pg = loadPage({ seed: 4 });
  const r = pg.json(`(() => {
    const horiz = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const stand = [];
    for (const P of ROSTER) {
      const H = visHeight(P), Bh = StrokeChain.bodyOf(P.id), Hm = H * buildWidth(P);
      const R = 0.074 * Hm, topK = (1 - Bh.shoulderZ) * H;
      const sMid = { x: 0.2, y: -1, z: Bh.shoulderZ * H };
      const up = neckUp(sMid, { x: sMid.x, y: sMid.y, z: sMid.z + 0.25 });
      const c = skullCenter(sMid, up, topK, R, 0, 1, Hm);
      const nod = neckUp(sMid, { x: sMid.x, y: sMid.y + 0.45, z: sMid.z - 0.05 });
      const cn = skullCenter(sMid, nod, topK, R, 0, 1, Hm);
      const base = { x: cn.x - nod.x * R, y: cn.y - nod.y * R, z: cn.z - nod.z * R };
      const end = neckEnd(cn, nod, R, 0, 1, Hm);
      stand.push({
        id: P.id, dz: (c.z + R) - H, upz: up.z,
        tilt: Math.atan2(Math.hypot(nod.x, nod.y), nod.z) * 180 / Math.PI,
        base: horiz(base, sMid), center: horiz(cn, sMid), neck: dist(end, sMid),
      });
    }
    const live = { n: 0, maxTilt: 0, maxBase: 0, maxCenter: 0, maxNeck: 0, worst: "" };
    for (const P of ROSTER) {
      startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: P.id, firstServer: 0, opponentId: P.id === "sinner" ? "alcaraz" : "sinner" });
      if (walkOn.active()) walkOn.skip();
      cancelServe(); rally = null; for (const p of pos) p.motion = null;
      S.server = 0; S.over = false; startRally(1);
      const mo = pos[0].motion; if (!mo) continue;
      const E = mo.m.events, bEnd = (E.set ?? E.start) + 0.02, H = visHeight(P), Bh = StrokeChain.bodyOf(P.id), Hm = H * buildWidth(P);
      const R = 0.074 * Hm, topK = (1 - Bh.shoulderZ) * H;
      let g = 0;
      while (mo.t < E.contact && g++ < 4000) {
        stepMotion(0, 1 / 30);
        const W = mo.world;
        if (!W || !W.nose || !W.leftShoulder || !W.rightShoulder) continue;
        if (mo.t > bEnd && g % 3 !== 0) continue;
        const sMid = { x: (W.leftShoulder.x + W.rightShoulder.x) / 2, y: (W.leftShoulder.y + W.rightShoulder.y) / 2, z: (W.leftShoulder.z + W.rightShoulder.z) / 2 };
        let ax = W.rightShoulder.x - W.leftShoulder.x, ay = W.rightShoulder.y - W.leftShoulder.y;
        const al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al;
        let fx = -ay, fy = ax; if (fy * -sideSign(0) < 0) { fx = -fx; fy = -fy; }
        const n = neckUp(sMid, W.nose), c = skullCenter(sMid, n, topK, R, fx, fy, Hm), end = neckEnd(c, n, R, fx, fy, Hm);
        const base = { x: c.x - n.x * R, y: c.y - n.y * R, z: c.z - n.z * R };
        const tilt = Math.atan2(Math.hypot(n.x, n.y), n.z) * 180 / Math.PI;
        const baseH = horiz(base, sMid), centerH = horiz(c, sMid), neck = dist(end, sMid);
        live.n++;
        if (tilt > live.maxTilt) live.maxTilt = tilt;
        if (baseH > live.maxBase) live.maxBase = baseH;
        if (centerH > live.maxCenter) live.maxCenter = centerH;
        if (neck > live.maxNeck) { live.maxNeck = neck; live.worst = P.id + " t=" + mo.t.toFixed(2); }
      }
    }
    return { stand, live };
  })()`);
  for (const s of r.stand) {
    assert.ok(Math.abs(s.dz) <= 0.01, s.id + " standing head top off by " + s.dz);
    assert.ok(s.upz > 0.999, s.id + " upright axis " + s.upz);
    assert.ok(s.tilt <= 45.05, s.id + " nod " + s.tilt);
    assert.ok(s.base <= 0.12, s.id + " skull base " + s.base);
    assert.ok(s.center <= 0.21, s.id + " skull center " + s.center);
    assert.ok(s.neck <= 0.155, s.id + " neck length " + s.neck);
  }
  assert.ok(r.live.n > 200, "frames " + r.live.n);
  assert.ok(r.live.maxTilt <= 45.05, "live tilt " + r.live.maxTilt);
  assert.ok(r.live.maxBase <= 0.12, "live skull base " + r.live.maxBase + " " + r.live.worst);
  assert.ok(r.live.maxCenter <= 0.21, "live skull center " + r.live.maxCenter + " " + r.live.worst);
  assert.ok(r.live.maxNeck <= 0.155, "live neck " + r.live.maxNeck + " " + r.live.worst);
});

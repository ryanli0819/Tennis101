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
  vm.runInContext(readFileSync(new URL("../src/serve/motion/alcaraz-tracked.js", import.meta.url), "utf8"), ctx);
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

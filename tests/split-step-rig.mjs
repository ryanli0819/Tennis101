// Headless rig for the split-step bonus (HQ-20261207-002.GP.2): extracts the REAL bodyStats / withPower /
// moveBody from index.html and the REAL skills.js + split-step.js into a vm. No browser.
// Integrated (HQ-20261207-002.GP.1): moveBody in index.html now calls `SplitStep.push(SS[i], clock, B.accel) * da *`
// itself (the one-expression edit), so the rig runs moveBody exactly as shipped. If that expression is missing the rig throws.
import { readFileSync } from "node:fs";
import vm from "node:vm";

export const ROOT = new URL("../", import.meta.url).pathname;
export const html = readFileSync(ROOT + "index.html", "utf8");
const grab = (start) => {
  const i = html.indexOf(start);
  if (i < 0) throw new Error("missing " + start);
  let d = 0;
  for (let k = html.indexOf("{", i); k < html.length; k++) {
    if (html[k] === "{") d++;
    if (html[k] === "}" && !--d) return html.slice(i, k + 1);
  }
  throw new Error("unterminated " + start);
};
const must = (re) => { const m = html.match(re); if (!m) throw new Error("missing " + re); return m[0]; };

export function makeRig() {
  const ctx = { window: {}, localStorage: { getItem: () => null }, console, Math };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(ROOT + "src/skills/skills.js", "utf8"), ctx);
  vm.runInContext(readFileSync(ROOT + "src/skills/split-step.js", "utf8"), ctx);
  ctx.applySkills = ctx.window.applySkills; ctx.getSkills = ctx.window.getSkills; ctx.SplitStep = ctx.window.SplitStep;
  const mb = grab("function moveBody");
  if (!mb.includes("SplitStep.push(SS[i], clock, B.accel) * da *")) throw new Error("moveBody: the integrated SplitStep.push expression is missing");
  const src = must(/const MOVE_PACE = [0-9.]+;/) + "\n" + must(/const POWER = [^\n]*/) + "\n" + grab("function bodyStats") + "\n" + grab("function withPower") + "\n" + mb + `
const pos=[0,1].map(()=>({x:0,y:-12,vx:0,vy:0,stam:100,slide:0,slideCD:0,slideRec:0,plant:0,air:0,boost:0,boostMul:1,precise:1,run:0,moving:false,cap:100}));
const BODY=[null,null]; const SS=[SplitStep.makeState(),SplitStep.makeState()]; let clock=0;
const sideSign=i=>(i===0?-1:1); function gradeSplit(){}
const SLIDE={dur:.32,recover:.25,cooldown:.8,stamina:3,dist:{clay:2.4,hard:1.6,grass:1.3}};
const DASH={dur:.35,top:1.18,accel:1.7,stamina:4,cooldown:1.1};
this.api = { pos, BODY, SS, setClock(t){clock=t;}, getClock(){return clock;}, moveBody, bodyStats, withPower, MOVE_PACE };
`;
  vm.runInContext(src, ctx);
  return { ctx, ...ctx.api };
}

// Sprint from rest straight down the court for one seat. mode: "normal" | "split" (on-time landing at t0,
// push at once) | "mistime" (late landing) | "none" (no landing, SplitStep armed never). deltaOverride: replace the bonus size (used to show what a clip at 20 would give; never used by the game).
export function sprint(rig, seat, P, skills, mode, deltaOverride = null) {
  const { pos, BODY, SS, ctx } = rig, p = pos[seat], dt = 1 / 1000, sgn = seat === 0 ? 1 : -1;
  const B = rig.withPower(ctx.applySkills(rig.bodyStats(P), skills));
  BODY[seat] = B;
  Object.assign(p, { x: 0, y: seat === 0 ? -15.9 : 15.9, vx: 0, vy: 0, stam: 100, slide: 0, slideCD: 0, slideRec: 0, air: 0, boost: 0, boostMul: 1, precise: 1, plant: 0, run: 0 });
  ctx.SplitStep.bind(SS[seat], B.accel, skills.agility); ctx.SplitStep.reset(SS[seat]);
  if (deltaOverride != null) SS[seat].delta = deltaOverride;
  let t = 100; rig.setClock(t);
  if (mode === "split") ctx.SplitStep.land(SS[seat], t, t - 0.02, 1, B.splitGood);     // 20 ms before contact: inside GOOD
  if (mode === "mistime") ctx.SplitStep.land(SS[seat], t, t - 0.28, 1, B.splitGood);   // 280 ms after contact: outside the GOOD window of every roster pro (Sinner 0.268 s): LATE
  const y0 = p.y; let tm = 0, t1 = null, t2 = null, t90 = null, v025 = null, vmax = 0;
  while (tm < 3) {
    rig.moveBody(seat, 0, sgn, dt); tm += dt; t += dt; rig.setClock(t);
    const sp = Math.hypot(p.vx, p.vy), d = Math.abs(p.y - y0);
    vmax = Math.max(vmax, sp);
    if (t1 == null && d >= 1) t1 = tm;
    if (t2 == null && d >= 2) t2 = tm;
    if (t90 == null && sp >= 0.9 * B.top) t90 = tm;
    if (v025 == null && tm >= 0.25 - 1e-9) v025 = sp;
  }
  return { accel: B.accel, top: B.top, t1m: t1, t2m: t2, t90, v025, vmax };
}

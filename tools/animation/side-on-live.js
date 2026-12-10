/* Live-game side-on sampler (Animator, Dec 10 2026). Run in the game page (welcome screen) with the browser tool:
   starts an offline match Sinner vs Alcaraz (computer), drives YOUR player with a simple bot (to the hitting spot of
   every ball coming to you, back to the centre otherwise), and steps the REAL main loop frame(now) with a fake clock
   (works in a hidden tab, where requestAnimationFrame does not run). Every Anim.frame call of both players is logged
   and cut into runs (one run = one p._rp object). Returns per-player numbers. SECONDS = game time to play. */
window.__sol = null;   // the result lands here (the run takes minutes: poll it)
(async function sideOnLive(SECONDS = window.__SOL_SECONDS || 240) {
  const realNow = performance.now.bind(performance); let fake = realNow();
  performance.now = () => fake;
  const log = [[], []], orig = Anim.frame;
  Anim.frame = function (p, B, near, id, goal, c) {
    const A = orig.call(this, p, B, near, id, goal, c), i = p === pos[0] ? 0 : 1;
    log[i].push({ rp: p._rp, kind: A.kind, turn: A.turn, goal: !!goal, gt: goal ? Math.round(goal.t * 100) / 100 : null, left: p._rp ? Math.round(p._rp.left * 100) / 100 : null, sp: Math.hypot(p.vx, p.vy), x: p.x, y: p.y });
    return A;
  };
  const origUser = userInput;
  userInput = function () {
    const sh = rally && !rally.serve && rally.shot, p = pos[0], reach = BODY[0].reach;
    let tx = 0, ty = -12;
    if (sh && sh.recv === 0 && sh.end) { tx = sh.end.x - 0.75 * reach; ty = sh.end.y; }   // the ball on his forehand (right-handed, near court: to his right)
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), k = Math.min(1, d / 0.8);
    return d > 0.08 ? [dx / d * k, dy / d * k] : [0, 0];
  };
  try {
    startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", firstServer: 1, playerId: "sinner", opponentId: "alcaraz", mode: "bot" });
    for (let s = 0; s < SECONDS * 60; s++) {
      fake += 1000 / 60;
      if (walking()) window.dispatchEvent(new KeyboardEvent("keydown", { key: "x" }));
      frame(fake);
      if (s % 600 === 599) { performance.now = realNow; await new Promise(r => setTimeout(r, 0)); performance.now = () => fake; }
    }
  } catch (e) { window.__solErr = String(e && e.stack || e); throw e; } finally { Anim.frame = orig; userInput = origUser; performance.now = realNow; }
  const MOV = /^(run|backpedal|droprun|siderun|shuffle)$/;
  const out = {};
  for (const i of [0, 1]) {
    const runs = new Map();
    for (const f of log[i]) { if (!f.rp || !MOV.test(f.kind)) continue; if (!runs.has(f.rp)) runs.set(f.rp, []); runs.get(f.rp).push(f); }
    let cr = 0, crSide = 0, n = 0, long = 0, lsMov = 0, lsSide = 0, short = 0, shortSide = 0, shortMov = 0, maxCh = 0, over2 = 0, chSum = 0, deepLong = 0, deepDrop = 0;
    for (const [rp, fs] of runs) {
      if (fs.length < 6) continue;                      // under 0.1 s: a twitch, not a run
      n++;
      let ch = 0; for (let j = 1; j < fs.length; j++) if (fs[j].kind !== fs[j - 1].kind) ch++;
      chSum += ch; maxCh = Math.max(maxCh, ch); if (ch > 2) over2++;
      const dist = rp.lat ? Math.abs(fs[fs.length - 1].x - fs[0].x) : Math.abs(fs[fs.length - 1].y - fs[0].y);
      if (rp.lat && dist >= 2.5 && fs.some(f => f.goal)) { long++; if (window.__SOL_DETAIL && i === 0 && (window.__solRuns || []).length < 8) (window.__solRuns = window.__solRuns || []).push(fs.filter((f, j) => j % 4 === 0).map(f => [f.kind[0] + f.kind[1], Math.round(f.turn * 10) / 10, f.goal ? f.gt : '-', f.left, Math.round(f.sp * 10) / 10])); for (const f of fs) { lsMov++; if (Math.abs(f.turn) > 0.6) lsSide++; if (f.goal && f.left > 0.55 && f.sp > 2) { cr++; if (Math.abs(f.turn) > 0.6) crSide++; } } }
      if (rp.lat && dist < 1.5) { short++; for (const f of fs) { shortMov++; if (f.kind === "siderun") shortSide++; } }
      if (!rp.lat && rp.back && dist >= 2.5) { deepLong++; if (fs.some(f => f.kind === "droprun")) deepDrop++; }
    }
    const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : null;
    out[PLAYERS[i].id] = { frames: log[i].length, runs: n, kindChangesMean: n ? Math.round(100 * chSum / n) / 100 : null, kindChangesMax: maxCh, runsOver2Changes: over2,
      lateralLongRuns: long, sideOnShareLong: pct(lsSide, lsMov), sideOnShareLongCruise: pct(crSide, cr), lateralShortRuns: short, siderunShareShort: pct(shortSide, shortMov), deepLongRuns: deepLong, deepLongWithDrop: deepDrop };
  }
  out.score = document.querySelector("[aria-live]") && document.querySelector("[aria-live]").getAttribute("aria-label");
  window.__sol = out; return out;
})();
"started";

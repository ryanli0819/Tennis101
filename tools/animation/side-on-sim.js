/* Side-on running sim (Animator, Dec 10 2026). Paste into the game page's console (or run with the browser tool) after
   index.html has loaded; it drives pos[0] through the REAL moveBody and asks the REAL Anim.frame for each frame
   (60 Hz, a fake clock). Restores pos[0] afterwards. Returns the numbers reported in agents/animator/LOG.md.
   Runs: lateral (the hitting spot 0.4–9 m away, to the left or right) and deep (straight back 0.8–5 m).
   Input: steer toward the spot, proportional inside 0.8 m (so the body brakes into it), time to contact = an honest
   estimate that falls to 0 at arrival. */
(function sideOnSim(N = 300, seed = 7) {
  let r = seed; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const i = 0, p = pos[i], B = BODY[i], id = PLAYERS[i].id, saved = Object.assign({}, p), dt = 1 / 60;
  const reach = B.reach, top = B.top;
  const runs = [];
  for (let n = 0; n < N; n++) {
    const deep = rnd() < 0.3, d = deep ? 0.8 + rnd() * 4.2 : 0.4 + rnd() * 8.6, dir = rnd() < 0.5 ? -1 : 1;
    Object.assign(p, { x: deep ? (rnd() - 0.5) * 6 : -dir * (rnd() * 1.5), y: deep ? -11 : -12, vx: 0, vy: 0, air: 0, slide: 0, plant: 0,
                       dash: 0, boost: 0, stam: 100, precise: 1, _rp: null, _animSmooth: null, _still: true, _phase: 0, _animRun: null });
    const spot = deep ? { x: p.x, y: p.y - d } : { x: p.x + dir * d, y: p.y };
    const ball = deep ? { x: spot.x + 0.6, y: spot.y - 0.3 * reach } : { x: spot.x + dir * 0.75 * reach, y: spot.y };
    const T = d / (0.8 * top) + 0.45;
    let clockS = 1000 + n * 10, t = 0;
    const fr = [];
    for (; t < T + 0.8; t += dt) {
      const ex = spot.x - p.x, ey = spot.y - p.y, el = Math.hypot(ex, ey), k = Math.min(1, el / 0.8);
      const ix = el > 0.05 ? ex / el * k : 0, iy = el > 0.05 ? ey / el * k : 0;
      moveBody(i, ix, iy, dt);
      clockS += dt;
      const goal = t < T ? { x: ball.x, y: ball.y, t: T - t } : null;     // after contact: no ball coming
      const A = Anim.frame(p, B, true, id, goal, clockS);
      fr.push({ t, kind: A.kind, turn: A.turn, sp: Math.hypot(p.vx, p.vy), left: p._rp ? p._rp.left : 0, contact: t < T });
    }
    runs.push({ deep, d, frames: fr });
  }
  Object.assign(p, saved);
  const MOV = /^(run|backpedal|droprun|siderun|shuffle)$/;
  const stats = (sel) => {
    const rs = runs.filter(sel); let side = 0, mov = 0, cruiseSide = 0, cruise = 0, maxCh = 0, chSum = 0, over2 = 0;
    const kinds = {};
    for (const R of rs) {
      const m = R.frames.filter(f => f.contact && MOV.test(f.kind));
      let ch = 0; for (let j = 1; j < m.length; j++) if (m[j].kind !== m[j - 1].kind) ch++;
      chSum += ch; maxCh = Math.max(maxCh, ch); if (ch > 2) over2++;
      for (const f of m) { mov++; kinds[f.kind] = (kinds[f.kind] || 0) + 1; if (Math.abs(f.turn) > 0.6) side++;
        if (f.t > 0.25 && f.left > 0.55) { cruise++; if (Math.abs(f.turn) > 0.6) cruiseSide++; } }
    }
    const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : null;
    return { runs: rs.length, sideOnShareAll: pct(side, mov), sideOnShareCruise: pct(cruiseSide, cruise), kindChangesMean: rs.length ? Math.round(100 * chSum / rs.length) / 100 : null,
             kindChangesMax: maxCh, runsOver2Changes: over2, kindShare: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, pct(v, mov)])) };
  };
  return {
    player: id, top: Math.round(top * 100) / 100, reach: Math.round(reach * 100) / 100,
    lateralLong:  stats(R => !R.deep && R.d >= 2.5),
    lateralMid:   stats(R => !R.deep && R.d >= 1.5 && R.d < 2.5),
    lateralShort: stats(R => !R.deep && R.d < 1.5),
    deepLong:     stats(R => R.deep && R.d >= 2.5),
    deepShort:    stats(R => R.deep && R.d < 2.5),
  };
})();

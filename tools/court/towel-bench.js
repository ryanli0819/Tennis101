/* Review of the towel break (not loaded by the game). After tools/court/bench.js, in a match on localhost:
     await TowelBench.sheet("djokovic", "shelton", "clay", [0.2, 0.6, 1, 1.4, 1.9, 2.4, 2.8])   both players at those seconds: near on top, far below */
window.TowelBench = (() => {
  async function sheet(me, opp, surface = "hard", times = [0, 0.4, 0.7, 1.0, 1.35, 1.6, 1.95, 2.2, 2.45, 2.9], wet = [0.8, 0.6], s = 250, who = [0, 1], zoom = 1.5) {
    CourtBench.go(surface, me, opp); paused = true; for (let k = 0; k < 300 && !(body3dOn(PLAYERS[0]) && body3dOn(PLAYERS[1])); k++) await new Promise(r => setTimeout(r, 30)); const real = Towel.want, W = s, Hh = Math.round(s * 1.35); Towel.want = () => true;
    pos.forEach(p => { p.sweat = wet[0]; p.wet = wet[1]; }); cancelServe(); rally = null; S.points = [1, 0]; const extra = planTowels(5, false); Towel.want = real;
    for (const p of pos) if (p.towel) p.towel.t0 = gameT + 0.9;
    let c = document.getElementById("TB"); if (!c) { c = document.createElement("canvas"); c.id = "TB"; document.body.append(c); c.style.cssText = "position:fixed;left:0;top:0;z-index:999999;max-width:100vw"; }
    const cols = Math.min(5, times.length), rows = Math.ceil(times.length / cols); c.width = W * cols; c.height = Hh * who.length * rows; const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    const t0 = gameT; resetPositions(); let n = 0, clockT = 0; const DT = 1 / 60;
    for (const t of times) { while (clockT < 0.9 + t) { gameT += DT; clockT += DT; ballKids().step(DT); stepTowels(DT); } updateCamera(DT); CourtBench.paint();
      who.forEach((i, r) => { const p = pos[i], q0 = proj(p.x, p.y, 0), hS = visHeight(PLAYERS[i]) * q0.s, w = hS * zoom, h = w * 1.35, k = canvas.width / BW; g.drawImage(canvas, (q0.x - w * 0.5) * k, (q0.y - h * 0.86) * k, w * k, h * k, (n % cols) * W, (Math.floor(n / cols) * who.length + r) * Hh, W, Hh); });
      g.fillStyle = "#ff0"; g.font = "14px sans-serif"; g.fillText(t.toFixed(2), (n % cols) * W + 4, Math.floor(n / cols) * who.length * Hh + 15); n++; }
    return [extra, pos.map(p => !!p.towel), ballKids().kids.map(k => k.state)].join(" | "); }
  return { sheet };
})();

/* DEV HELPERS for reviewing the walk-on and the locker-room figures frame by frame (Dec 9). Load into the game page:
     const s = document.createElement("script"); s.src = "/tests/walkon/sheet.js?" + Date.now(); document.head.appendChild(s);
   Then:
     WalkSheet.walk({ venue, surface, you, opp, times: [..], cols: 3 })  → a contact sheet of the walk-on at those times (shown full screen)
     WalkSheet.figs(cases)                                              → a strip of single figures, cases = [[proId, view, body], ...]
     WalkSheet.hide()
   Nothing here is used by the game. */
(function (root) {
  function show(canvas) {
    let im = document.getElementById("sheetImg");
    if (!im) { im = document.createElement("img"); im.id = "sheetImg"; document.body.appendChild(im); }
    im.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:999;background:#000";
    im.src = canvas.toDataURL(); im.hidden = false; return canvas.width + "x" + canvas.height;
  }
  function figAt(P, surface, view, body, W = 60, H = 120) {
    const c = document.createElement("canvas"); c.width = W * AS; c.height = H * AS; const g = c.getContext("2d");
    const keep = { BW, BH, F, HZ, CAM_X, CAM_H, CAM_BACK, b, PX }, d = 7, metres = 2.3;
    try {
      PX = 1; BW = W; BH = H; CAM_BACK = d - body.y; CAM_X = body.x; CAM_H = 1.1; F = (H - 2) * d / metres; HZ = H - 2 - CAM_H * F / d;
      b = g; g.setTransform(AS, 0, 0, AS, 0, 0); g.imageSmoothingEnabled = false; ProPaint.drawAt(P, surface, view, body);
    } finally { BW = keep.BW; BH = keep.BH; F = keep.F; HZ = keep.HZ; CAM_X = keep.CAM_X; CAM_H = keep.CAM_H; CAM_BACK = keep.CAM_BACK; b = keep.b; PX = keep.PX; }
    return c;
  }
  function figs(cases, surface = "hard") {
    const out = document.createElement("canvas"); out.width = 150 * cases.length; out.height = 320;
    const g = out.getContext("2d"); g.fillStyle = "#334"; g.fillRect(0, 0, out.width, out.height); g.imageSmoothingEnabled = false;
    const errs = [];
    cases.forEach(([id, view, body], k) => {
      try { const P = ROSTER.find(r => r.id === id); g.drawImage(figAt(P, surface, view, body), k * 150, 10, 150, 300); }
      catch (e) { errs.push(String(e).slice(0, 240)); }
    });
    show(out); return errs;
  }
  /* The real walk-on, stepped by hand (the hidden preview pane throttles rAF), drawn through the game's own frame path into a
     hidden canvas at w × h, one cell per time. */
  function walk({ venue = "us-open", surface = "hard", you = "sinner", opp = "alcaraz", times, cols = 3, w = 480, h = 270, server = "0" }) {
    const errs = [];
    startMatch({ bestOf: 3, tbTo: 7, surface, venue, playerId: you, opponentId: opp, firstServer: server, mode: "bot" });
    const rows = Math.ceil(times.length / cols), out = document.createElement("canvas"); out.width = w * cols; out.height = h * rows;
    const g = out.getContext("2d");
    times.forEach((T, k) => {
      try {                                            // walkOn.time(), not a local clock: the live game loop also steps the walk-on
        while (walkOn.time() < T - 1e-6 && walking()) { walkOn.step(Math.min(1 / 30, T - walkOn.time())); if (walking()) walkOn.draw(ctx, canvas.width, canvas.height); }   // every frame is drawn: the walkers move when they are drawn
        walkOn.draw(ctx, canvas.width, canvas.height);  // paints the canvas the way frame() does while walking
        g.drawImage(canvas, (k % cols) * w, Math.floor(k / cols) * h, w, h);
      } catch (e) { errs.push(T + ": " + String(e).slice(0, 240)); }
      g.fillStyle = "#ff0"; g.font = "bold 15px sans-serif"; g.fillText(T.toFixed(1) + "s " + (walkOn.beat ? walkOn.beat() : ""), (k % cols) * w + 6, Math.floor(k / cols) * h + 17);
    });
    show(out); return errs;
  }
  root.WalkSheet = { figs, walk, figAt, show, hide() { const im = document.getElementById("sheetImg"); if (im) im.hidden = true; } };
})(window);

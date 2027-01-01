/* HOW TO PLAY (Ryan, Dec 19: "when a new player plays the game ... they get an instruction ... condensed ... one or two sentences ... big in
   terms of their screen ... walk them through what keys"). One move per card: its keys (or the thumb gesture on a touch screen) and at most two
   short sentences. All sizes come from --hu, a share of the player's own window (index.html CSS), so it reads the same on a phone and a monitor.
   You go on by doing it: press the key it shows (or Enter); on touch, try the gesture or just tap. Esc or Skip leaves.
   HowTo.first(onDone) shows it once per browser; HowTo.open(onDone) any time. The game's clock stands still while HowTo.isOpen(). */
(function (root) {
  const SEEN = "tennis101.howto.seen";
  const CARDS = [
    { title: "Move", keys: [["W"], ["A", "S", "D"]], say: "Run to the ball. Get close and you hit it.", how: "Drag your thumb to run. Get close and you hit it.", g: "drag" },
    { title: "Aim", keys: [["←", "↑", "→"]], say: "Pick a side before you hit. Or click Left or Right.", how: "Tap Left or Right before you hit.", pad: ["LEFT", "RIGHT"] },
    { title: "Slice", keys: [["E"]], say: "Hold it as you hit, or click Slice. The ball stays slow and low.", how: "Tap Slice. Your next ball is slow and low.", pad: ["SLICE"] },
    { title: "Slide", keys: [["SPACE"]], say: "Running for a wide ball? Slide to reach it.", how: "Running wide? Flick down to reach the ball.", g: "down" },
    { title: "Hop", keys: [["SHIFT"]], say: "Press just as your rival hits. Your next step is faster.", how: "Tap with your other thumb just as your rival hits. Your next step is faster.", g: "tap" },
    { title: "Dash", keys: [["Q"]], say: "A short burst of speed. It costs energy.", how: "Throw your moving thumb far and hold it there. It costs energy.", g: "fling" },
    { title: "Tweener", keys: [["T"]], say: "A lob goes over you? Press T, run back, and press T again as the ring closes.", how: "A lob goes over you? Flick down, run back, and flick down again as the ring closes.", g: "down" },
    { title: "Serve", keys: [["F", "E", "R"]], say: "F is fast, E curves, R jumps high. Arrow keys aim.", how: "Touch the racket and slide to flat, slice or kick. Tap the box to aim.", g: "serve" },
    { title: "Pause", keys: [["ESC"]], say: "Stops the match. How to play is there too.", how: "Tap with two fingers. How to play is there too.", g: "two" },
  ];
  const NAME = { " ": "SPACE", ArrowLeft: "←", ArrowUp: "↑", ArrowRight: "→", Shift: "SHIFT", Escape: "ESC" };
  const name = e => NAME[e.key] || (e.key.length === 1 ? e.key.toUpperCase() : "");
  let cur = null;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const touch = () => matchMedia("(pointer: coarse)").matches;
  const remember = () => { try { localStorage.setItem(SEEN, "1"); } catch (_) {} };
  const seen = () => { try { return !!localStorage.getItem(SEEN); } catch (_) { return false; } };

  function draw() {
    const c = CARDS[cur.i], T = cur.touch, box = cur.box; box.replaceChildren(); cur.at = performance.now();
    const pic = el("div", "howto-pic"); pic.setAttribute("aria-hidden", "true");
    if (T && c.pad) { const hp = el("div", "howto-hp"); for (const k of ["SLICE", "LEFT", "RIGHT"]) hp.append(el("span", c.pad.includes(k) ? "on" : "", k)); pic.append(hp); }
    else if (T) { const pad = el("div", "howto-pad g-" + c.g); pad.append(el("i"), el("i"), el("i")); pic.append(pad); }
    else for (const row of c.keys) { const r = el("div", "howto-keys"); for (const k of row) { const b = el("kbd", k.length > 1 ? "wide" : "", k); b.dataset.k = k; r.append(b); } pic.append(r); }
    const h = el("h2", "", c.title), p = el("p", "", T ? c.how : c.say);
    const dots = el("div", "howto-dots"); dots.setAttribute("aria-label", `${cur.i + 1} of ${CARDS.length}`); CARDS.forEach((_, k) => dots.append(el("i", k === cur.i ? "on" : "")));
    const foot = el("div", "howto-foot"), skip = el("button", "btn", "Skip"), next = el("button", "btn primary", cur.i === CARDS.length - 1 ? "Play" : "Next");
    skip.type = next.type = "button"; skip.onclick = close; next.onclick = step; foot.append(skip, dots, next);
    box.append(pic, h, p, foot); next.focus({ preventScroll: true });
  }
  function step() { if (!cur) return; if (++cur.i >= CARDS.length) close(); else draw(); }
  function close() {
    if (!cur) return; const c = cur; cur = null; clearTimeout(c.wait); remember(); c.layer.remove();
    removeEventListener("keydown", c.key, true); if (c.onDone) c.onDone();
  }
  function open(onDone = null) {
    if (cur) return false;
    const layer = el("div", "howto"), box = el("div", "howto-card"); layer.setAttribute("role", "dialog"); layer.setAttribute("aria-modal", "true"); layer.setAttribute("aria-label", "How to play"); box.setAttribute("aria-live", "polite");
    layer.append(box); document.body.append(layer);
    const key = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === "Tab") return;
      e.stopImmediatePropagation();
      if (e.key === "Enter" && e.target.closest && e.target.closest(".howto button")) return;       // the focused button does its own job
      e.preventDefault(); if (e.repeat || cur.wait) return;
      const k = name(e), hit = !cur.touch && CARDS[cur.i].keys.flat().includes(k);
      if (hit) { const b = [...box.querySelectorAll("kbd")].find(x => x.dataset.k === k); if (b) b.classList.add("down"); cur.wait = setTimeout(() => { if (cur) { cur.wait = 0; step(); } }, 220); }
      else if (k === "ESC") close(); else if (e.key === "Enter") step();
    };
    cur = { i: 0, layer, box, key, onDone, touch: touch(), wait: 0, at: 0 }; addEventListener("keydown", key, true);
    layer.addEventListener("pointerup", e => { if (cur && cur.touch && !e.target.closest("button") && performance.now() - cur.at > 450) step(); });   // any gesture counts as trying it
    draw(); return true;
  }
  root.HowTo = { open, close, seen, first: d => !seen() && open(d), isOpen: () => !!cur, reset() { try { localStorage.removeItem(SEEN); } catch (_) {} }, CARDS };
})(window);

// STICKY NOTES (Ryan, Dec 6: "permanently remove the line of sentence at the top of the screen, and whatever note you need to
// give, pause the screen and put out a sticky note that points to the certain parts of the interface that need clarification").
// Sticky.show(id, { title, text, at }) pauses nothing by itself: the game checks Sticky.isOpen() and stops its clock while a
// note is up (index.html, frame). Each note shows once per browser (localStorage "tennis101.notes.seen"); a tap, click or any
// key closes it and the game goes on. `at` = { x, y } in CSS px: the point the arrow touches. Sticky.reset() shows them all again.
(function (root) {
  const KEY = "tennis101.notes.seen";
  const load = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch (_) { return new Set(); } };
  let seen = load(), cur = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (_) {} };

  function close() {
    if (!cur) return;
    const c = cur; cur = null;
    c.layer.remove(); document.body.classList.remove("noting");
    removeEventListener("keydown", c.onKey, true);
    if (c.onDone) c.onDone();
  }
  function show(id, { title = "", text = "", at = null, onDone = null } = {}) {
    if (cur || seen.has(id)) return false;
    seen.add(id); save();
    const W = innerWidth, H = innerHeight;
    const layer = document.createElement("div");
    layer.className = "sticky-layer"; layer.setAttribute("role", "dialog"); layer.setAttribute("aria-label", title || "Note");
    const note = document.createElement("div");
    note.className = "sticky";
    note.innerHTML = (title ? `<b></b>` : "") + `<p></p><small>Tap or press any key</small>`;
    if (title) note.querySelector("b").textContent = title;
    note.querySelector("p").textContent = text;
    layer.appendChild(note);
    document.body.appendChild(layer);
    // place the note away from the point, toward the middle of the screen, inside the screen
    const nw = note.offsetWidth, nh = note.offsetHeight, m = 12;
    const tx = at ? at.x : W / 2, ty = at ? at.y : H / 2;
    let x = W / 2 - nw / 2, y = H / 2 - nh / 2;
    if (at) {
      const dx = W / 2 - tx, dy = H / 2 - ty, d = Math.hypot(dx, dy) || 1, gap = Math.min(150, Math.max(70, Math.min(W, H) * 0.22));
      x = tx + dx / d * gap - nw / 2 + (dx / d) * nw * 0.35; y = ty + dy / d * gap - nh / 2 + (dy / d) * nh * 0.35;
    }
    x = Math.max(m, Math.min(W - nw - m, x)); y = Math.max(m, Math.min(H - nh - m, y));
    const k = at && at.keep;                               // the thing itself (its screen box) stays in sight: left of it, or above it on a narrow screen
    if (k && x + nw > k.left - 30 && y + nh > k.top - 30) { if (k.left - 40 - nw >= m) x = k.left - 40 - nw; else y = Math.max(m, k.top - 40 - nh); }
    note.style.left = x + "px"; note.style.top = y + "px";
    if (at) {                                              // the arrow: from the note's nearest edge point to the target
      const cx = Math.max(x, Math.min(x + nw, tx)), cy = Math.max(y, Math.min(y + nh, ty));
      const ex = Math.abs(cx - tx) + Math.abs(cy - ty) < 4 ? x + nw / 2 : cx, ey = Math.abs(cx - tx) + Math.abs(cy - ty) < 4 ? y + nh : cy;
      const ang = Math.atan2(ty - ey, tx - ex), L = 12, a1 = ang + 2.6, a2 = ang - 2.6;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "sticky-arrow"); svg.setAttribute("width", W); svg.setAttribute("height", H);
      svg.innerHTML = `<line x1="${ex}" y1="${ey}" x2="${tx}" y2="${ty}"/><polyline points="${tx + L * Math.cos(a1)},${ty + L * Math.sin(a1)} ${tx},${ty} ${tx + L * Math.cos(a2)},${ty + L * Math.sin(a2)}"/><circle cx="${tx}" cy="${ty}" r="17"/>`;
      layer.insertBefore(svg, note);
    }
    const onKey = e => { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close(); };
    addEventListener("keydown", onKey, true);
    layer.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); close(); });
    cur = { id, layer, onKey, onDone }; document.body.classList.add("noting");
    return true;
  }
  const api = { show, close, isOpen: () => !!cur, current: () => cur && cur.id, seen: id => seen.has(id),
                reset() { seen = new Set(); save(); } };
  root.Sticky = api;
})(window);

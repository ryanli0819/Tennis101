/* HOW TO PLAY (Ryan, Dec 7: "a detailed explanation of the process of playing including the keys ... less words and bigger
   letters"). One screen, step by step, in the order a match happens: start → move → serve → rally → net → smash → pause,
   plus online. Big keycaps, 1–4 words each. Two views: Keys and Touch (touch screens open on Touch).
   Opened from the welcome page ("How to play") and the pause overlay. Esc or ✕ closes it.
   Keep this in step with the key handler in index.html (MOVE_KEYS, SERVE_KEYS, ROUTE_KEYS) and src/controls/gestures.js.
   API: HowToPlay.open({ onClose }), HowToPlay.isOpen(). */
(function (root) {
  const css = `
  .htp { position: fixed; inset: 0; z-index: 60; overflow-y: auto; background: #070c18; color: #eef3fb;
    padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-user-select: none; user-select: none; }
  .htp[hidden] { display: none; }
  .htp-in { max-width: 980px; margin: 0 auto; display: grid; gap: 14px; }
  .htp-top { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; position: sticky; top: calc(-1 * max(14px, env(safe-area-inset-top)));
    padding: 8px 0; background: rgb(6 10 20 / .96); z-index: 1; }
  .htp h1 { margin: 0; font-size: clamp(30px, 6vw, 48px); line-height: 1; font-weight: 800; letter-spacing: .01em; flex: 1; }
  .htp-tabs { display: flex; gap: 6px; }
  .htp button { font-family: inherit; font-weight: 700; font-size: clamp(17px, 2.4vw, 20px); line-height: 1; color: #eef3fb; background: #16223a; border: 2px solid #2c3f66;
    border-radius: 10px; padding: 10px 16px; cursor: pointer; min-height: 44px; }
  .htp button[aria-pressed="true"] { background: #d8ee4c; color: #0b1220; border-color: #d8ee4c; }
  .htp button:focus-visible { outline: 3px solid #d8ee4c; outline-offset: 2px; }
  .htp-x { min-width: 48px; font-size: 24px !important; }
  .htp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 12px; }
  .htp-card { background: #101a2e; border: 2px solid #22345a; border-radius: 14px; padding: 14px 16px 16px; display: grid; gap: 12px; align-content: start; }
  .htp-card h2 { margin: 0; display: flex; align-items: center; gap: 12px; font-size: clamp(24px, 3.6vw, 32px); line-height: 1.05; font-weight: 800; }
  .htp-n { flex: none; width: 1.5em; height: 1.5em; display: grid; place-items: center; border-radius: 50%; background: #d8ee4c; color: #0b1220; font-size: .8em; }
  .htp-note { margin: 0; font-size: clamp(18px, 2.4vw, 21px); line-height: 1.25; color: #b9c8e2; }
  .htp-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .htp-keys { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }
  .htp kbd { display: inline-grid; place-items: center; min-width: 1.9em; height: 1.9em; padding: 0 .4em; border-radius: 8px; font-family: inherit;
    font-weight: 800; font-size: clamp(20px, 2.8vw, 26px); line-height: 1; color: #0b1220; background: #eef3fb; box-shadow: inset 0 -4px 0 #9aa9c4; }
  .htp kbd.wide { padding: 0 .7em; }
  .htp-g { display: inline-flex; align-items: center; gap: 6px; font-family: inherit; font-weight: 800; font-size: clamp(18px, 2.5vw, 22px); line-height: 1.1; color: #0b1220;
    background: #8fd3ff; border-radius: 999px; padding: 8px 14px; box-shadow: inset 0 -3px 0 #4f93c2; }
  .htp-what { font-size: clamp(20px, 2.8vw, 24px); font-weight: 700; }
  .htp-flow { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: clamp(18px, 2.5vw, 22px); font-weight: 700; }
  .htp-flow span { background: #1c2b4a; border-radius: 8px; padding: 6px 10px; }
  .htp-flow i { font-style: normal; color: #d8ee4c; }
  .htp-auto { color: #d8ee4c; font-weight: 800; }
  @media (prefers-reduced-motion: no-preference) { .htp:not([hidden]) .htp-in { animation: htpIn .18s ease-out; } }
  @keyframes htpIn { from { transform: translateY(8px); } }`;

  const k = (...keys) => `<span class="htp-keys">${keys.map(x => `<kbd${x.length > 2 ? ' class="wide"' : ""}>${x}</kbd>`).join("")}</span>`;
  const g = t => `<span class="htp-g">${t}</span>`;
  const row = (input, what) => `<div class="htp-row">${input}<span class="htp-what">${what}</span></div>`;
  const note = t => `<p class="htp-note">${t}</p>`;
  const card = (n, title, body) => `<section class="htp-card"><h2><span class="htp-n">${n}</span>${title}</h2>${body}</section>`;

  const START = card(1, "Start", `<div class="htp-flow"><span>Play now</span><i>›</i><span>Match</span><i>›</i><span>Court</span><i>›</i><span>Opponent</span><i>›</i><span>Your pro</span></div>`);
  const VIEWS = {
    keys: [
      START,
      card(2, "Move", row(k("W", "A", "S", "D"), "Run") + row(k("Q"), "Dash") + row(k("Space"), "Slide")),
      card(3, "Serve", note(`<span class="htp-auto">Starts by itself.</span>`) + row(k("←", "↑", "→", "↓"), "Aim") +
        row(k("F", "C", "R"), "Flat · Slice · Kick") + row(k("V"), "Camera")),
      card(4, "Rally", note(`<span class="htp-auto">You hit by yourself</span> when the ball is in reach.`) +
        row(k("Shift"), "Split step as he hits") + row(k("←", "↑", "→"), "Pick your shot") + row(k("E"), "Hold: slice / drop")),
      card(5, "Net", row(k("W"), "Run in") + note("Past the service line: you volley.")),
      card(6, "Smash", note("A lob: you see from your eyes.") + row(k("←", "↑", "→"), "Aim the smash")),
      card(7, "Pause", row(k("Esc"), "Pause / resume")),
    ],
    touch: [
      START,
      card(2, "Move", row(g("Drag"), "Run") + row(g("Fling thumb"), "Dash") + row(g("Flick ↓"), "Slide")),
      card(3, "Serve", note(`<span class="htp-auto">Starts by itself.</span>`) + row(g("Tap the box"), "Aim") +
        row(g("Tap racket"), "Flat · Slice · Kick")),
      card(4, "Rally", note(`<span class="htp-auto">You hit by yourself</span> when the ball is in reach.`) +
        row(g("Tap 2nd thumb"), "Split step as he hits") + row(g("Flick ↖ ↑ ↗"), "Pick your shot") + row(g("Flick ↔"), "Slice / drop")),
      card(5, "Net", row(g("Drag ↑"), "Run in") + note("Past the service line: you volley.")),
      card(6, "Smash", note("A lob: you see from your eyes.") + row(g("Tap court"), "Aim the smash")),
      card(7, "Pause", row(g("2-finger tap"), "Pause / resume")),
    ],
  };
  const ONLINE = card("★", "Play a friend", `<div class="htp-flow"><span>Opponent</span><i>›</i><span>A player online</span></div>` +
    note("You: <b>Create</b>. Tell your friend the 4 digits.") + note("Friend: <b>Join</b>. Type the 4 digits."));

  let el = null, view = null, onClose = null, back = null;
  const touchFirst = () => (root.matchMedia && matchMedia("(pointer: coarse)").matches) || innerWidth <= 760;
  function build() {
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    el = document.createElement("div");
    el.className = "htp"; el.hidden = true;
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "htpTitle");
    el.innerHTML = `<div class="htp-in"><div class="htp-top"><h1 id="htpTitle">How to play</h1>
      <div class="htp-tabs" role="group" aria-label="Show controls for"><button type="button" data-v="keys">Keys</button><button type="button" data-v="touch">Touch</button></div>
      <button type="button" class="htp-x" aria-label="Close">✕</button></div><div class="htp-grid"></div></div>`;
    el.querySelectorAll("[data-v]").forEach(b => (b.onclick = () => render(b.dataset.v)));
    el.querySelector(".htp-x").onclick = close;
    addEventListener("keydown", e => {                               // (capture: before the game's own keys)
      if (el.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "Tab") {                                    // keep focus inside
        const f = [...el.querySelectorAll("button")], i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
      e.stopPropagation();                                           // no game keys while it is open (buttons still click)
    }, true);
    document.body.appendChild(el);
  }
  function render(v) {
    view = v;
    el.querySelector(".htp-grid").innerHTML = VIEWS[v].join("") + ONLINE;
    el.querySelectorAll("[data-v]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
  }
  function open(opts = {}) {
    if (!el) build();
    onClose = opts.onClose || null; back = document.activeElement;
    render(view || (touchFirst() ? "touch" : "keys"));
    el.hidden = false; el.scrollTop = 0;
    el.querySelector(".htp-x").focus();
  }
  function close() {
    if (!el || el.hidden) return;
    el.hidden = true;
    if (back && back.focus && document.contains(back)) back.focus();
    const f = onClose; onClose = null; f && f();
  }
  root.HowToPlay = { open, close, isOpen: () => !!el && !el.hidden };
})(window);

// =====================================================================
// START FLOW — what you see when the game opens. Owner: Start Page Builder (agents/start-page-builder/).
//   1. Welcome      → Play
//   2. Match        → best of 3 or 5, tiebreak to 7 or 10
//   3. Court        → the venue: Wimbledon (grass), Roland-Garros (red clay), US Open or Australian Open (hard)
//   4. Locker room  → the pick-your-pro gallery (src/lockerroom/gallery.js) in that venue's locker room: scroll the cylinder of 22 pros,
//                     the one in front turns round into his pose, his panel shows body, speed and skills; pick → the match
//                     (opponent and first serve sit on the same screen)
//   (Dec 3) after Welcome: Opponent → the computer (any pro, the same one too), THE REAL SINNER (hard AI), or a player
//   online (create a room and share its code, or join one). Online, the host's match, court and first serve are used.
//   (Dec 26, Ryan: "straight to the start page") this file is the FIRST script of the page: the welcome page opens before
//   the game has loaded and covers the court. ready() (the page's last line) then puts the players in and frees the buttons.
// Ends by calling window.startMatch({ bestOf, tbTo, surface, venue, playerId, firstServer, opponentId, mode, net }).
// =====================================================================
(function () {
  const css = `
  .sf { position: fixed; inset: 0; z-index: 12; overflow-y: auto; background: radial-gradient(ellipse at 50% 120%, #14254a 0%, var(--night) 60%);
        padding: 24px max(16px, env(safe-area-inset-right, 0px)) 32px max(16px, env(safe-area-inset-left, 0px)); }
  .sf-in { max-width: 760px; margin: 0 auto; display: grid; gap: 20px; }
  .sf-steps { display: flex; gap: 6px; font: 8px var(--f-pix); letter-spacing: .08em; color: var(--muted); }
  .sf-steps span { flex: 1; border-top: 3px solid var(--line); padding-top: 6px; }
  .sf-steps span.on { border-color: var(--ball); color: var(--ink); }
  .sf h2 { margin: 0; font: 700 clamp(30px, 6vw, 46px)/1 var(--f-name); }
  .sf p.sub { margin: 6px 0 0; color: var(--muted); font-size: 17px; }
  .sf-opts { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; }
  .sf-opt { text-align: left; font: inherit; color: var(--ink); background: var(--panel-2); border: 1px solid var(--line); border-radius: 8px;
            padding: 16px; cursor: pointer; display: grid; gap: 6px; }
  .sf-opt:hover { border-color: #3c5180; }
  .sf-opt[aria-checked="true"] { border-color: var(--ball); box-shadow: inset 0 0 0 1px var(--ball); }
  .sf-opt:focus-visible, .sf .btn:focus-visible { outline: 2px solid var(--ball); outline-offset: 2px; }
  .sf-opt b { font: 700 26px/1 var(--f-name); }
  .sf-opt span { color: var(--muted); font-size: 15px; }
  .sf-swatch { height: 46px; border-radius: 5px; image-rendering: pixelated; }
  .sf-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }
  .sf-mini { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; color: var(--muted); font-size: 14px; }
  .sf-mini button { font: 600 15px var(--f-name); color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: 5px; padding: 6px 12px; cursor: pointer; }
  .sf-mini button[aria-pressed="true"] { border-color: var(--ball); color: var(--ball); }
  .sf .btn.big { font-size: 20px; padding: 12px 22px; }
  /* WELCOME (Ryan, Dec 3: "a hell of a design for the welcoming page to attract the audience to play"): a night stadium
     under floodlights, the pixel title with a live ball bouncing across it, and the hook of the game drawn as one
     picture: all 22 pros standing side by side at their real heights, in their own kits. Touch or hover one to see him. */
  .sf.welcome { padding: 0; background: #050a16; overflow: hidden; }
  .sf.welcome .sf-in { max-width: none; height: 100%; }
  .sf-welcome { position: relative; height: 100%; min-height: 100svh; display: grid; grid-template-rows: 1fr auto; overflow: hidden; isolation: isolate; }
  .sf-sky { position: absolute; inset: 0; z-index: -3; background:
      radial-gradient(ellipse 70% 45% at 50% 108%, #1c4f8a 0%, #12305c 38%, transparent 72%),
      radial-gradient(ellipse 120% 70% at 50% -10%, #0b1830 0%, #050a16 70%); }
  .sf-beam { position: absolute; top: -10%; width: 34vmax; height: 120%; z-index: -2; pointer-events: none; opacity: .5; mix-blend-mode: screen;
      background: linear-gradient(180deg, rgb(236 246 255 / .55), rgb(236 246 255 / 0) 78%);
      clip-path: polygon(46% 0, 54% 0, 100% 100%, 0 100%); filter: blur(2px); transform-origin: 50% 0; animation: sfBeam 7s ease-in-out infinite alternate; }
  .sf-beam.l { left: -6vmax; transform: rotate(-24deg); }
  .sf-beam.r { right: -6vmax; transform: rotate(24deg); animation-delay: -3.5s; }
  .sf-lamp { position: absolute; top: 3%; width: 46px; height: 14px; z-index: -1; background: repeating-linear-gradient(90deg, #fff 0 6px, #c9d8ef 6px 8px);
      box-shadow: 0 0 22px 8px rgb(236 246 255 / .55), 0 0 90px 30px rgb(160 200 255 / .25); image-rendering: pixelated; }
  .sf-lamp.l { left: 8%; } .sf-lamp.r { right: 8%; }
  @keyframes sfBeam { from { opacity: .32; } to { opacity: .6; } }
  .sf-scan { position: absolute; inset: 0; z-index: 5; pointer-events: none; opacity: .14;
      background: repeating-linear-gradient(0deg, rgb(0 0 0 / .9) 0 1px, transparent 1px 3px); }
  .sf-hero { align-self: center; display: grid; justify-items: center; text-align: center; gap: clamp(10px, 2.2vh, 20px); padding: max(28px, env(safe-area-inset-top, 0px)) 18px 8px; }
  .sf-kicker { font: 400 clamp(9px, 1.4vw, 12px)/1 var(--f-pix); letter-spacing: .32em; color: var(--ball); margin: 0;
      padding: 6px 10px; border: 1px solid rgb(216 238 76 / .35); background: rgb(216 238 76 / .06); }
  .sf-titlewrap { position: relative; padding: 0 .1em; }
  .sf-title { font: 400 clamp(50px, 13.5vw, 150px)/.92 var(--f-pix); letter-spacing: .01em; margin: 0; color: var(--ink);
      text-shadow: 0 .06em 0 #1b3768, 0 .12em 0 #0c1a36, 0 0 40px rgb(120 170 255 / .25); }
  .sf-title em { font-style: normal; color: var(--ball); text-shadow: 0 .06em 0 #6a7a12, 0 .12em 0 #2e3606, 0 0 46px rgb(216 238 76 / .45); }
  .sf-ballx { position: absolute; left: -4%; top: 0; width: 108%; height: 100%; pointer-events: none; animation: sfX 2.6s linear infinite; }
  .sf-ball { position: absolute; left: 0; top: -14%; width: clamp(10px, 1.6vw, 18px); aspect-ratio: 1; background: var(--ball);
      box-shadow: inset -3px -3px 0 rgb(0 0 0 / .25), 0 0 14px rgb(216 238 76 / .8); animation: sfY .65s cubic-bezier(.33, 0, .67, 0) infinite alternate; }
  @keyframes sfX { from { transform: translateX(0); } to { transform: translateX(100%); } }
  @keyframes sfY { from { transform: translateY(0); } to { transform: translateY(clamp(48px, 8vw, 118px)); } }
  .sf-tag { font: 700 clamp(22px, 3.6vw, 38px)/1.05 var(--f-name); letter-spacing: .01em; color: var(--ink); margin: 0; text-transform: uppercase; }
  .sf-tag b { color: var(--ball); font-weight: 700; }
  .sf-pitch { max-width: 560px; margin: 0; color: #b6c4de; font-size: clamp(15px, 1.8vw, 19px); line-height: 1.35; }
  .sf-cta { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-top: 4px; }
  .sf-cta .btn.big { font-size: clamp(20px, 2.6vw, 26px); padding: 14px 34px; letter-spacing: .1em; }
  .sf-cta .btn.primary { box-shadow: 0 0 0 0 rgb(216 238 76 / .6), 0 6px 0 #6a7a12; animation: sfPulse 2.2s ease-out infinite; }
  .sf-cta .btn.primary:active { transform: translateY(3px); box-shadow: 0 3px 0 #6a7a12; }
  @keyframes sfPulse { 0% { box-shadow: 0 0 0 0 rgb(216 238 76 / .55), 0 6px 0 #6a7a12; } 70%, 100% { box-shadow: 0 0 0 18px rgb(216 238 76 / 0), 0 6px 0 #6a7a12; } }
  .sf-feats { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 2px 0 0; padding: 0; list-style: none; }
  .sf-feats li { font: 400 clamp(8px, 1.1vw, 10px)/1 var(--f-pix); letter-spacing: .12em; color: #cfe0ff; padding: 7px 9px; background: rgb(14 23 41 / .75); border: 1px solid #22345a; }
  .sf-stage { position: relative; padding: 0 0 max(10px, env(safe-area-inset-bottom, 0px)); }
  .sf-line { position: relative; height: clamp(120px, 24vh, 230px); margin: 0 auto; max-width: 1180px; }
  .sf-line canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; cursor: pointer; touch-action: pan-y; }
  .sf-who { position: absolute; top: 0; transform: translate(-50%, -110%); pointer-events: none; white-space: nowrap; font: 600 15px/1.1 var(--f-name);
      color: var(--ink); background: #0e1729; border: 1px solid var(--ball); padding: 5px 9px; text-align: center; letter-spacing: .03em; }
  .sf-who small { display: block; font: 400 9px var(--f-pix); color: var(--ball); letter-spacing: .1em; margin-top: 3px; }
  .sf-court { height: clamp(26px, 5vh, 46px); background: linear-gradient(180deg, #2b5c90, #1d4572); border-top: 3px solid #eef3fb; }
  .sf-links { position: absolute; left: 0; right: 0; bottom: max(6px, env(safe-area-inset-bottom, 0px)); text-align: center; margin: 0; font-size: 13px; color: #b9cbe8; }
  @media (max-width: 639px) { .sf-line { height: clamp(150px, 30vh, 260px); } }
  @media (max-height: 560px) { .sf-pitch, .sf-feats { display: none; } }
  @media (prefers-reduced-motion: reduce) { .sf-beam, .sf-ballx, .sf-ball, .sf-cta .btn.primary { animation: none; } .sf-ball { display: none; } }
  .sf-links a { color: #b9cbe8; }
  /* THE COVER (Ryan, Dec 18): words on the left, a real pro in 3D on the right, the line-up below picks who stands there (src/start/hero3d.js) */
  .sf-cover { display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); align-items: stretch; min-height: 0; max-width: 1320px; width: 100%; margin: 0 auto; }
  .sf-cover .sf-hero { justify-items: start; text-align: left; padding-left: clamp(18px, 4vw, 56px); min-width: 0; }
  .sf-cover .sf-title { font-size: clamp(44px, 8.2vw, 112px); }
  .sf-cover .sf-feats { justify-content: flex-start; }
  .sf-3d { position: relative; min-height: 0; min-width: 0; }
  .sf-3d canvas { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; cursor: grab; touch-action: pan-y; }
  .sf-3d canvas:active { cursor: grabbing; }
  .sf-back { position: absolute; left: 50%; top: 14%; transform: translateX(-50%); z-index: -1; font: 400 clamp(40px, 8.5vw, 124px)/1 var(--f-pix); color: transparent; -webkit-text-stroke: 1px rgb(190 215 255 / .28); white-space: nowrap; pointer-events: none; user-select: none; }
  .sf-plate { position: absolute; left: 0; right: 0; bottom: 8px; display: flex; align-items: center; justify-content: center; gap: 10px; pointer-events: none; }
  .sf-plate p { margin: 0; min-width: 190px; text-align: center; font: 700 clamp(17px, 2vw, 24px)/1.05 var(--f-name); color: var(--ink); text-transform: uppercase; text-shadow: 0 2px 8px #050a16; }
  .sf-plate small { display: block; margin-top: 4px; font: 400 10px/1.2 var(--f-pix); letter-spacing: .1em; color: var(--ball); }
  .sf-plate button { pointer-events: auto; width: 44px; height: 44px; font: 400 18px/1 var(--f-pix); color: var(--ink); background: rgb(14 23 41 / .8); border: 1px solid #2c4474; cursor: pointer; }
  .sf-plate button:hover { border-color: var(--ball); color: var(--ball); }
  .sf-get { display: flex; align-items: center; gap: 8px; max-width: 100%; margin: 0; font-size: 13px; color: #b9cbe8; }
  .sf-get span { white-space: nowrap; }
  .sf-get code { font: 11px/1.3 ui-monospace, Menlo, Consolas, monospace; color: #dfe9fb; background: rgb(5 10 22 / .75); border: 1px solid #22345a; padding: 7px 9px; overflow-x: auto; white-space: nowrap; min-width: 0; user-select: all; }
  .sf-get button { flex: none; min-height: 30px; padding: 0 12px; font: 600 14px var(--f-name); color: var(--ink); background: #16233f; border: 1px solid #2c4474; cursor: pointer; }
  .sf-get button:hover { border-color: var(--ball); }
  @media (max-width: 760px) and (orientation: portrait) {
    .sf-cover { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) auto; }
    .sf-cover .sf-3d { grid-row: 1; } .sf-cover .sf-hero { grid-row: 2; justify-items: center; text-align: center; padding: 4px 16px 34px; gap: 9px; }
    .sf-cover .sf-title { font-size: clamp(44px, 15vw, 76px); } .sf-back { top: 7%; font-size: 19vw; }
    .sf-welcome .sf-kicker, .sf-welcome .sf-pitch, .sf-welcome .sf-feats, .sf-welcome .sf-line { display: none; } }
  @media (max-height: 560px) { .sf-welcome .sf-line, .sf-welcome .sf-kicker, .sf-welcome .sf-get { display: none; } .sf-cover .sf-title { font-size: clamp(36px, 15vh, 70px); } .sf-cover .sf-hero { gap: 8px; padding-top: 6px; } .sf-plate { bottom: 22px; } }
  @media (pointer: coarse) { .sf-get { display: none; } }
  .sf-exit { position: fixed; top: calc(12px + env(safe-area-inset-top, 0px)); right: max(16px, env(safe-area-inset-right, 0px)); z-index: 11;
             font: 600 15px var(--f-name); letter-spacing: .05em; text-transform: uppercase; color: var(--ink); background: var(--panel);
             border: 1px solid var(--line); border-radius: 5px; padding: 7px 12px; cursor: pointer; }
  .sf-me { min-height: 44px; } .sf-me.has { color: var(--ball); border-color: var(--ball); }
  .sf-exit:focus-visible { outline: 2px solid var(--ball); outline-offset: 2px; }
  /* room codes: 4 digits in a plain bold font (in the pixel font 1/7, 5/6, 0/8 blur together, Ryan Dec 5) */
  .sf-code { font: 800 clamp(44px, 12vw, 76px)/1 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-variant-numeric: tabular-nums; letter-spacing: .28em; color: var(--ball); margin: 0; user-select: all; }
  .sf-room { display: grid; gap: 14px; padding: 24px 18px; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; justify-items: start; }
  .sf-room input { font: 800 40px/1 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-variant-numeric: tabular-nums; letter-spacing: .3em; width: 6.2ch; padding: 10px 12px; color: var(--ink);
      background: var(--panel-2); border: 1px solid var(--line); border-radius: 6px; }
  .sf-room input:focus-visible { outline: 2px solid var(--ball); outline-offset: 2px; }
  .sf-room .err { color: #ff8a7a; margin: 0; min-height: 1.2em; }
  .sf-room .wait { color: var(--muted); margin: 0; }
  .sf-opp select { font: 600 15px var(--f-name); color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: 5px; padding: 6px 10px; }
  .sf-err { color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 16px; font-size: 16px; }
  .gx-extra .sf-mini { color: var(--muted); font-size: 14px; }
  .gx-extra .sf-mini button, .gx-extra .sf-opp select { min-height: 44px; }`;
  const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);

  const SURFACES = [
    { id: "grass", name: "Grass", say: "Fast and low. The ball skids; first-strike tennis.", colors: ["#5f9443", "#4f7d3a"] },
    { id: "clay",  name: "Red clay", say: "Slow and high. Long rallies; you can slide.", colors: ["#c2603d", "#b5583a"] },
    { id: "hard",  name: "Hard", say: "Medium pace, true bounce. The all-rounder.", colors: ["#2b5c90", "#3f74a8"] },
  ];
  const venues = () => { const V = window.LockerVenues; if (!V) throw new Error("START FLOW: src/lockerroom/venues.js is not loaded"); return V; };
  const choice = { bestOf: 3, tbTo: 7, venue: "us-open", surface: "hard", playerId: "sinner", firstServer: "0", opponentId: "", mode: "bot", net: "host" };
  /* ONLINE ROOM: link = Net.host/join handle, conn = the open connection, state = what the room screen shows. */
  const room = { link: null, conn: null, code: "", state: "", err: "", guestPro: null };
  const guest = () => choice.mode === "net" && choice.net === "join";
  function leaveRoom() {
    if (room.link) room.link.cancel();
    if (room.conn) { room.conn.onclose = null; room.conn.close(); }
    Object.assign(room, { link: null, conn: null, code: "", state: "", err: "", guestPro: null });
  }
  let root, step = 0, onResume = null;                   // onResume: set when a match is under way ("Back to match")
  const STEPS = ["OPPONENT", "MATCH", "COURT", "LOCKER ROOM"];

  function radio(group, opts, key, onPick) {
    group.setAttribute("role", "radiogroup");
    group.innerHTML = "";
    for (const o of opts) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sf-opt"; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(choice[key] === o.value));
      b.innerHTML = o.html;
      b.onclick = () => { choice[key] = o.value; group.querySelectorAll(".sf-opt").forEach(x => x.setAttribute("aria-checked", String(x === b))); onPick && onPick(); };
      group.appendChild(b);
    }
  }
  const steps = n => `<div class="sf-steps" aria-hidden="true">${STEPS.map((s, i) => `<span class="${i <= n ? "on" : ""}">${i + 1} · ${s}</span>`).join("")}</div>`;
  const nav = (backLabel, nextLabel) => `<div class="sf-row"><button class="btn" type="button" data-go="back">← ${backLabel}</button><button class="btn primary big" type="button" data-go="next">${nextLabel} →</button></div>`;

  const cap = s => s.charAt(0) + s.slice(1).toLowerCase();
  /* LINEUP: every pro as a small pixel figure, height to scale (real heightM; 1 px = 1 cm / PX_CM), in his hard-court kit
     (src/players/looks.js + research) with his racket's paint (rackets.js). A slow idle bob; touch or hover = name + height. */
  let lineupOff = null;
  /* What the welcome page says before ROSTER has loaded; tests/start-first.jsc.js holds it equal to ROSTER. */
  const PROS = { n: 22, tallest: "Alexander Zverev", m: 1.98, shortest: "Learner Tien", gap: 18 };
  let loaded = false, waiting = null;                    // waiting: the button pressed before the game was there
  function whenReady(b, fn) {
    if (loaded) return fn();
    if (waiting) waiting.b.textContent = waiting.text;
    waiting = { b, fn, text: b.textContent }; b.textContent = "Loading…";
  }
  function ready() {
    loaded = true; if (window.Profile.best()) choice.playerId = window.Profile.best();      // your best pro is already picked
    if (!isOpen() || step !== 0) return;
    fillWelcome();
    if (waiting) { const w = waiting; waiting = null; w.b.textContent = w.text; w.fn(); }
  }
  let hero = null;
  /* PLAY OFFLINE: the one-line installers (install.sh, install.ps1), the one for the visitor's system */
  const GET = /Win/.test(navigator.platform || "") ? "irm https://imryanli.com/Tennis101/install.ps1 | iex" : "curl -fsSL https://imryanli.com/Tennis101/install.sh | bash";
  function stopLineup() { if (hero) { hero.stop(); hero = null; } if (lineupOff) { lineupOff(); lineupOff = null; } }
  /* Drawn height: the real 18 cm between the tallest and shortest pro would be ~9 % on screen, too little to read, so the
     lineup stretches the difference (like the game's HEIGHT_CONTRAST): shortest pro = SHORT_SHARE of the tallest. Order and
     the numbers in the label are the real ones. */
  const SHORT_SHARE = 0.7;
  function lineup(box, pros, onPick) {
    const cv = box.querySelector("canvas"), who = box.querySelector(".sf-who"), g = cv.getContext("2d");
    if (!pros.length) return;
    let W = 0, H = 0, S = 1, slot = 0, hot = -1, rows = 1, per = pros.length;
    const hiM = pros[0].heightM, loM = pros[pros.length - 1].heightM;
    const share = P => hiM === loM ? 1 : SHORT_SHARE + (1 - SHORT_SHARE) * (P.heightM - loM) / (hiM - loM);
    const tallPx = () => Math.min(rows > 1 ? H * 0.66 : H - 12, slot * 2.8);   // a body is about a third as wide as it is tall: it must fit its slot
    const place = k => { const row = Math.floor(k / per), i = k % per;                  // row 0 = back (tallest), drawn first
      const back = rows > 1 && row === 0;
      return { cx: Math.round(slot * (i + 0.5)), base: back ? H - 1 - Math.round(H * 0.3) : H - 1 }; };
    const fit = () => {
      const r = box.getBoundingClientRect();
      H = Math.max(1, Math.min(236, Math.round(r.height * (window.devicePixelRatio || 1)))); S = r.height / H;      // never finer than the baked bodies: the pixel look stays
      W = Math.max(1, Math.round(r.width / S));
      rows = r.width < 640 ? 2 : 1;                                  // narrow screens: a team photo, tallest row at the back
      per = Math.ceil(pros.length / rows);
      cv.width = W; cv.height = H; slot = W / per;
    };
    /* the pros' own 3D bodies, baked into one picture (src/start/lineup-data.js, tools/body3d/lineup.py); nothing moves here, so it is drawn only when something changes */
    const LU = window.LINEUP, pic = new Image(), CELL = LU ? LU.h : 240, TALL = 226 / 1.98;          // px per metre in the picture; his soles stand 6 px above its edge
    function figure(P, cx, base, lift) {
      const n = LU ? LU.ids.indexOf(P.id) : -1, h = tallPx() * share(P); if (n < 0 || !pic.naturalWidth) return;
      const q = h / (P.heightM * TALL); g.drawImage(pic, n * LU.w, 0, LU.w, CELL, Math.round(cx - LU.w * q / 2), Math.round(base - (CELL - 6) * q - lift), Math.round(LU.w * q), Math.round(CELL * q));
    }
    function draw() {
      g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      for (let k = 0; k < pros.length; k++) {
        const { cx, base } = place(k), on = k === hot, top = Math.round(tallPx() * share(pros[k]));
        g.fillStyle = "rgb(0 0 0 / .4)"; g.beginPath(); g.ellipse(cx, base - 2, slot * 0.34, Math.max(2, H * 0.014), 0, 0, 7); g.fill();   // shadow
        g.filter = hot >= 0 && !on ? "brightness(.62)" : "none"; figure(pros[k], cx, base - 2, on ? H * 0.012 : 0); g.filter = "none";
        if (on) { const r = Math.max(2, Math.round(H / 70)); g.fillStyle = "#d8ee4c"; g.fillRect(cx - r, base - top - 6 * r, 2 * r, 2 * r); }
      }
    }
    pic.onload = draw; if (LU) pic.src = LU.src;
    function pick(clientX, clientY) {
      const r = cv.getBoundingClientRect(), fx = (clientX - r.left) / r.width * W, fy = (clientY - r.top) / r.height * H;
      let k = -1, best = 1e9;                                       // the figure whose body is nearest the finger
      for (let j = 0; j < pros.length; j++) { const p = place(j), top = p.base - tallPx() * share(pros[j]);
        const dy = fy < top ? top - fy : fy > p.base ? fy - p.base : 0, d = Math.abs(fx - p.cx) + dy * 0.6 + (j < per && rows > 1 ? 0.5 : 0);
        if (d < best) { best = d; k = j; } }
      hot = k; const P = pros[k];
      who.hidden = false; who.style.left = ((k + 0.5) / pros.length * 100) + "%";
      who.style.top = ((place(k).base - tallPx() * share(P)) / H * 100) + "%";
      who.innerHTML = `${P.first} ${cap(P.last)}<small>${P.heightM.toFixed(2)} M · ${P.weightKg} KG${P.lefty ? " · LEFTY" : ""}</small>`;
      const bw = box.clientWidth, lw = who.offsetWidth, x = place(k).cx / W * bw;            // keep the label on screen
      who.style.left = Math.max(lw / 2 + 4, Math.min(bw - lw / 2 - 4, x)) + "px";
      draw();
    }
    const mv = e => pick(e.clientX, e.clientY), lv = () => { hot = -1; who.hidden = true; draw(); };
    cv.addEventListener("pointermove", mv); cv.addEventListener("pointerdown", e => { mv(e); if (hot >= 0 && onPick) onPick(pros[hot]); }); cv.addEventListener("pointerleave", lv);
    const ro = new ResizeObserver(() => { fit(); draw(); }); ro.observe(box);
    fit(); draw();
    lineupOff = () => { ro.disconnect(); };
  }
  /* the parts of the welcome page that need the game: the line-up and the pro in 3D */
  function fillWelcome() {
    const v = root.querySelector(".sf-in"), me = document.createElement("button");       // MY POINTS (src/profile/profile-ui.js)
    const mine = () => { me.textContent = window.ProfileUI.label(); me.classList.toggle("has", window.Profile.free() > 0); };
    me.type = "button"; me.className = "sf-exit sf-me"; mine(); v.querySelector(".sf-welcome").appendChild(me);
    me.onclick = () => window.ProfileUI.open(choice.playerId, () => { mine(); if (window.Profile.best()) hero && hero.pick(window.Profile.best()); });
    const tall = [...(window.ROSTER || [])].sort((a, b) => b.heightM - a.heightM);
    lineup(v.querySelector(".sf-line"), tall, P => hero && hero.pick(P.id));
    const plate = v.querySelector(".sf-plate p"), behind = v.querySelector(".sf-back");
    if (window.Hero3D && tall.length) hero = window.Hero3D.mount(v.querySelector(".sf-3d"), window.ROSTER, choice.playerId, (P, byHand) => {
      behind.textContent = P.last; plate.textContent = `${P.first} ${P.last}`; const sm = document.createElement("small"); sm.textContent = `${P.heightM.toFixed(2)} M · ${P.weightKg} KG${P.lefty ? " · LEFTY" : ""}`; plate.appendChild(sm);
      if (byHand) choice.playerId = P.id; });                    // the pro you picked here is already selected in the locker room
    v.querySelectorAll("[data-hero]").forEach(b => { b.onclick = () => hero && hero.step(+b.dataset.hero); });
  }
  function show(n) {
    if (window.Gallery && window.Gallery.isOpen()) window.Gallery.close();      // leaving the locker room by any route closes the scene
    step = n;
    stopLineup();
    root.classList.toggle("welcome", n === 0);
    const v = root.querySelector(".sf-in");
    if (n === 0) {
      v.innerHTML = `<div class="sf-welcome">
        <div class="sf-sky"></div><div class="sf-beam l"></div><div class="sf-beam r"></div><i class="sf-lamp l"></i><i class="sf-lamp r"></i>
        <div class="sf-cover"><div class="sf-hero">
          <p class="sf-kicker">PIXEL TENNIS · ${PROS.n} REAL PROS</p>
          <div class="sf-titlewrap"><h1 class="sf-title">Tennis<em>101</em></h1><div class="sf-ballx" aria-hidden="true"><i class="sf-ball"></i></div></div>
          <p class="sf-tag">Play inside a <b>real pro's body.</b></p>
          <p class="sf-pitch">${PROS.tallest} is ${PROS.m.toFixed(2)} m. ${PROS.shortest} is ${PROS.gap} cm shorter. You feel every centimetre: the reach, the stride, the serve, the legs that tire. Nothing moves you for you.</p>
          <div class="sf-cta">${onResume ? `<button class="btn primary big" type="button" id="sfResume">Back to match →</button>` : ""}<button class="btn ${onResume ? "" : "primary "}big" type="button" data-go="next">${onResume ? "New match" : "Play now →"}</button><button class="btn big" type="button" id="sfHow">How to play</button></div>
          <ul class="sf-feats"><li>REAL HEIGHT &amp; WEIGHT</li><li>SERVES FROM MATCH FOOTAGE</li><li>NO AUTOPILOT</li><li>STAMINA NEVER RESETS</li></ul>
          <p class="sf-get"><span>Play offline:</span><code>${GET}</code><button type="button" id="sfCopy">Copy</button></p>
        </div><div class="sf-3d"><div class="sf-back" aria-hidden="true"></div><canvas role="img" aria-label="A pro in 3D. Drag to turn him round."></canvas>
          <div class="sf-plate"><button type="button" data-hero="-1" aria-label="Previous pro">‹</button><p aria-live="polite"></p><button type="button" data-hero="1" aria-label="Next pro">›</button></div></div></div>
        <div class="sf-stage"><div class="sf-line"><canvas aria-label="The ${PROS.n} pros side by side at their real heights, tallest on the left" role="img"></canvas><div class="sf-who" hidden></div></div><div class="sf-court"></div>
          <p class="sf-links"><a href="presentation/">How it was built</a> · <a href="src/serve/motion/viewer.html">Serve viewer</a> · <a href="agents/dashboard.html">Agent Control Room</a></p></div>
        <div class="sf-scan" aria-hidden="true"></div></div>`;
      { const how = v.querySelector("#sfHow"); how.onclick = () => whenReady(how, () => window.HowTo.open()); }
      if (loaded) fillWelcome();
      const copy = v.querySelector("#sfCopy"); copy.onclick = async () => { try { await navigator.clipboard.writeText(GET); copy.textContent = "Copied"; } catch (e) { getSelection().selectAllChildren(v.querySelector(".sf-get code")); copy.textContent = "Press ⌘/Ctrl C"; } };
    } else if (n === 1) {
      v.innerHTML = `${steps(1)}<div><h2>Choose your match</h2><p class="sub">How long do you want to play?</p></div>
        <div class="sf-opts" id="sfLen"></div>
        <div class="sf-mini">Tiebreak at 6–6, first to <button type="button" data-tb="7">7</button><button type="button" data-tb="10">10</button> points (win by 2)</div>
        ${nav("Opponent", "Choose court")}`;
      radio(v.querySelector("#sfLen"), [
        { value: 3, html: "<b>Best of 3 sets</b><span>First to win 2 sets. A standard match.</span>" },
        { value: 5, html: "<b>Best of 5 sets</b><span>First to win 3 sets. Grand Slam length; stamina matters.</span>" }], "bestOf");
      v.querySelectorAll("[data-tb]").forEach(b => {
        b.setAttribute("aria-pressed", String(+b.dataset.tb === choice.tbTo));
        b.onclick = () => { choice.tbTo = +b.dataset.tb; v.querySelectorAll("[data-tb]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); };
      });
    } else if (n === 2) {
      v.innerHTML = `${steps(2)}<div><h2>Choose your court</h2><p class="sub">The surface changes how fast and how high the ball bounces. The venue is the locker room you walk into.</p></div>
        <div class="sf-opts" id="sfCourt"></div>${nav("Match", "Locker room")}`;
      radio(v.querySelector("#sfCourt"), venues().VENUES.map(ven => { const s = SURFACES.find(x => x.id === ven.surface); return { value: ven.id,
        html: `<div class="sf-swatch" style="background:linear-gradient(90deg,${ven.bannerFill} 0 30%,transparent 30%),repeating-linear-gradient(90deg,${s.colors[0]} 0 14px,${s.colors[1]} 14px 28px)"></div><b>${ven.name}</b><span>${s.name}. ${s.say}</span>` }; }), "venue",
        () => (choice.surface = venues().get(choice.venue).surface));
    } else if (n === 4) {
      /* LOCKER ROOM: the gallery is a full-screen scene over this flow. Its BACK → the court step; ✕ EXIT / Esc → the welcome page.
         The opponent (computer mode) and first serve rows ride in the gallery's foot (its `extra`), on the screen where the pro is picked. */
      const R = window.ROSTER || [], name = r => `${r.first} ${cap(r.last)}`;
      v.innerHTML = `${steps(3)}`;
      window.getSkills.official = choice.mode === "net";       // online the room shows, and the match uses, the official skills
      const extra = document.createElement("div");
      extra.innerHTML = (choice.mode === "pro" ? `<div class="sf-mini sf-opp">Opponent: <b>The real Sinner</b> · hard computer</div>`
        : choice.mode === "net" ? `<div class="sf-mini sf-opp">${guest() ? "Pick your pro, then wait for your friend to start." : "Your friend picks his own pro (the same one is fine)."}</div>`
        : `<div class="sf-mini sf-opp"><label>Opponent: <select id="sfOpp"><option value="">Any other pro</option>${R.map(r => `<option value="${r.id}">${name(r)}</option>`).join("")}</select></label></div>`)
        + (guest() ? "" : `<div class="sf-mini">First serve: <button type="button" data-fs="0">You</button><button type="button" data-fs="1">Opponent</button><button type="button" data-fs="r">Coin toss</button></div>`);
      if (choice.mode !== "net") {                            // MY POINTS: spend them on the pro in front of you
        const up = document.createElement("button"); up.type = "button"; up.id = "sfPts"; extra.querySelector(".sf-opp").append(" ", up); const say = () => { const n = window.Profile.free(); up.textContent = n ? `Upgrade · ${n}` : "My points"; }; say(); up.onclick = () => window.ProfileUI.open(window.Gallery.selected(), () => { say(); window.Gallery.refresh(); }); }
      const sel = extra.querySelector("#sfOpp");
      if (sel) { sel.value = choice.opponentId || ""; sel.onchange = () => (choice.opponentId = sel.value); }
      extra.querySelectorAll("[data-fs]").forEach(b => {
        b.setAttribute("aria-pressed", String(b.dataset.fs === choice.firstServer));
        b.onclick = () => { choice.firstServer = b.dataset.fs; extra.querySelectorAll("[data-fs]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); };
      });
      try {
        if (!window.Gallery) throw new Error("START FLOW: window.Gallery is not loaded (src/lockerroom/gallery.js)");
        window.Gallery.open({ venue: choice.venue, seats: 1, selected: choice.playerId, extra,
          pickLabel: choice.mode !== "net" ? "PICK · START" : guest() ? "PICK · READY" : "PICK · ROOM",
          onPick: picks => { choice.playerId = picks[0]; go("next"); },
          onBack: () => go("back"), onExit: () => { leaveRoom(); show(0); } });
      } catch (e) {                                         // a named error is shown, never papered over with a default screen
        console.error(e);
        v.innerHTML = `${steps(3)}<div class="sf-err" role="alert">The locker room could not open: ${String(e.message).replace(/[<>&]/g, "")}</div><div class="sf-row"><button class="btn" type="button" data-go="back">← Court</button></div>`;
      }
    }
    else if (n === 10) {
      v.innerHTML = `${steps(0)}<div><h2>Who do you play?</h2><p class="sub">Every opponent has a real body under the same physics as yours.</p></div>
        <div class="sf-opts" id="sfMode"></div>
        <div class="sf-mini" id="sfNetRole" hidden>Online: <button type="button" data-net="host">Create a room</button><button type="button" data-net="join">Join with a code</button></div>
        ${nav("Back", "Next")}`;
      const role = v.querySelector("#sfNetRole");
      const syncRole = () => { role.hidden = choice.mode !== "net"; role.querySelectorAll("[data-net]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.net === choice.net))); };
      radio(v.querySelector("#sfMode"), [
        { value: "bot", html: "<b>The computer</b><span>Pick any pro to face, even the same one as you.</span>" },
        { value: "pro", html: "<b>The real Sinner</b><span>Hard. He reads you fast, splits on time, pulls you wide into the open court and serves at the lines.</span>" },
        { value: "net", html: "<b>A player online</b><span>A friend on another phone or computer. Both of you control your own pro.</span>" }], "mode", syncRole);
      role.querySelectorAll("[data-net]").forEach(b => (b.onclick = () => { choice.net = b.dataset.net; syncRole(); }));
      syncRole();
    } else if (n === 11) {
      const host = !guest();
      v.innerHTML = `${steps(3)}<div><h2>${host ? "Your room" : "Join a room"}</h2><p class="sub">${host
          ? "Tell your friend this code. On their device: Play now → A player online → Join with a code."
          : "Type the 4-digit code your friend sees on their screen."}</p></div>
        <div class="sf-room" id="sfRoom"></div>
        <div class="sf-row"><button class="btn" type="button" data-go="back">← ${host ? "Locker room" : "Opponent"}</button></div>`;
      roomView(v.querySelector("#sfRoom"));
    }
    // EXIT only on side screens (Ryan's rule): the locker room has ✕ Exit back to the welcome page.
    // The welcome page, the match setup steps (they have ← Back) and the match itself have no exit button.
    if (n >= 3 && n !== 10) {
      const x = document.createElement("button");
      x.type = "button"; x.className = "sf-exit"; x.textContent = "✕ Exit";
      x.setAttribute("aria-label", "Leave the locker room, back to the welcome page");
      x.onclick = () => { leaveRoom(); show(0); };
      v.appendChild(x);
    }
    const r = v.querySelector("#sfResume"); if (r) r.onclick = resume;
    v.querySelectorAll("[data-go]").forEach(b => (b.onclick = () => whenReady(b, () => go(b.dataset.go))));
    const first = n === 4 && window.Gallery && window.Gallery.isOpen() ? null : v.querySelector(n === 0 ? "#sfResume, [data-go=next]" : n === 11 ? "#sfCodeIn, [data-go=back]" : ".sf-opt");
    first && first.focus({ preventScroll: true });
    root.scrollTop = 0;
  }
  function go(dir) {
    if (dir === "back") {
      if (step === 11 || (step === 4 && guest())) leaveRoom();
      return show({ 10: 0, 1: 10, 4: guest() ? 10 : 2, 11: guest() ? 10 : 4 }[step] ?? step - 1);
    }
    if (step === 0) return show(10);
    if (step === 10) return show(guest() ? 11 : 1);
    if (step === 2) return show(4);                       // court → the locker room (no door screen in between)
    if (step === 4) {
      if (choice.mode !== "net") { close(); window.startMatch({ ...choice, net: null }); return; }
      if (guest()) { room.state = "ready"; room.conn && room.conn.send({ t: "hello", pro: choice.playerId }); return show(11); }
      return show(11);                                   // host: open the room
    }
    show(step + 1);
  }
  /* The room screen. Host: create the room, show the code, start as soon as the guest is ready. Guest: type the code,
     connect, pick a pro in the locker room, then wait for the host. */
  function roomView(box) {
    if (window.HowTo) window.HowTo.first();               // online the clock can't wait: learn the moves in the waiting room
    const host = !guest(), err = room.err ? `<p class="err" role="alert">${room.err}</p>` : `<p class="err"></p>`;
    if (host) {
      if (!room.link && !room.conn) {
        room.err = ""; room.state = "opening"; room.link = { cancel() {} };   // (set before Net.host can call back)
        room.link = window.Net.host({
          onCode: c => { room.code = c; room.state = "waiting"; if (step === 11) roomView(box); },
          onConnect: conn => {
            room.conn = conn; room.state = "linked"; if (step === 11) roomView(box);
            conn.onclose = () => { room.conn = null; room.link = null; room.state = ""; room.err = "Your friend left the room."; if (step === 11) roomView(box); };
            conn.onmessage = raw => { const m = window.NetGuard.clean(raw); if (m && m.t === "hello" && (window.ROSTER || []).some(p => p.id === m.pro)) startOnline(m.pro); };
            conn.send({ t: "court", venue: choice.venue, surface: choice.surface });   // the guest's locker room is the host's venue
          },
          onError: e => { room.err = e; room.state = ""; room.link = null; if (step === 11) roomView(box); },
        });
      }
      box.innerHTML = room.code ? `<p class="sf-code" aria-label="Room code ${room.code.split("").join(" ")}">${room.code}</p>
          <p class="wait" aria-live="polite">${room.state === "linked" ? "Your friend is in. Waiting for them to pick a pro…" : "Waiting for your friend to join…"}</p>${err}`
        : `<p class="wait" aria-live="polite">${room.err ? "" : "Opening a room…"}</p>${err}${room.err ? `<button class="btn primary" type="button" id="sfRetry">Try again</button>` : ""}`;
      const r = box.querySelector("#sfRetry"); if (r) r.onclick = () => { room.err = ""; roomView(box); };
      return;
    }
    if (room.state === "ready") {
      box.innerHTML = `<p class="wait" aria-live="polite">You are ready. Waiting for your friend to start the match…</p>${err}`;
      return;
    }
    box.innerHTML = `<label for="sfCodeIn">Room code</label><input id="sfCodeIn" autocomplete="off" spellcheck="false" maxlength="4" inputmode="numeric" pattern="[0-9]*" enterkeyhint="go" value="${room.code}">
      ${err}<button class="btn primary big" type="button" id="sfJoin">${room.state === "joining" ? "Joining…" : "Join"}</button>`;
    const inp = box.querySelector("#sfCodeIn"), btn = box.querySelector("#sfJoin");
    inp.oninput = () => { inp.value = window.Net.cleanCode(inp.value); room.code = inp.value; if (inp.value.length === window.Net.CODE_LEN && room.state !== "joining") btn.click(); };   // 4 digits in: join at once
    inp.onkeydown = e => { if (e.key === "Enter") btn.click(); };
    btn.onclick = () => {
      if (room.state === "joining") return;
      room.err = ""; room.state = "joining"; roomView(box);
      room.link = window.Net.join(room.code, {
        onConnect: conn => {
          room.conn = conn; room.state = "linked"; room.err = "";
          conn.onclose = () => { leaveRoom(); room.err = "The room closed."; if (step === 11 || step === 4) show(11); };
          conn.onmessage = raw => {
            const m = window.NetGuard.clean(raw), V = venues().VENUES;                       // only what this game knows (src/net/guard.js)
            if (m && m.t === "start" && window.NetGuard.start(m, { pros: (window.ROSTER || []).map(p => p.id), venues: V })) joinOnline(m);
            else if (m && m.t === "court" && V.some(x => x.id === m.venue)) {                   // the host's venue: dress the locker room for it (an unknown venue throws in get)
              const ven = venues().get(m.venue); choice.venue = ven.id; choice.surface = ven.surface;
              if (window.Gallery && window.Gallery.isOpen()) window.Gallery.setVenue(ven.id);
            }
          };
          show(4);                                       // pick your pro
        },
        onError: e => { room.link = null; room.state = ""; room.err = e; if (step === 11) roomView(box); },
      });
    };
  }
  function startOnline(guestPro) {                       // host: both ready → the match
    const conn = room.conn; if (!conn) return;
    const fs = choice.firstServer === "r" ? (Math.random() < 0.5 ? 0 : 1) : +choice.firstServer;   // 0 = host serves
    conn.send({ t: "start", bestOf: choice.bestOf, tbTo: choice.tbTo, surface: choice.surface, venue: choice.venue, hostPro: choice.playerId, firstServer: fs });
    room.link = null; room.conn = null; room.state = ""; room.code = "";
    close();
    window.startMatch({ bestOf: choice.bestOf, tbTo: choice.tbTo, surface: choice.surface, venue: choice.venue, playerId: choice.playerId, opponentId: guestPro,
                        firstServer: String(fs), mode: "net", net: { conn } });
  }
  function joinOnline(m) {                               // guest: the host started
    const conn = room.conn; if (!conn) return;
    room.link = null; room.conn = null; room.state = ""; room.code = "";
    close();
    window.startMatch({ bestOf: m.bestOf, tbTo: m.tbTo, surface: m.surface, venue: m.venue, playerId: choice.playerId, opponentId: m.hostPro,
                        firstServer: String(1 - m.firstServer), mode: "net", net: { conn } });
  }
  function resume() { const fn = onResume; close(); fn && fn(); }
  // open(step, resumeFn): step 0 = welcome, 1 = match length. resumeFn is given when a match is under way.
  function open(n = 0, resumeFn = null) {
    if (!root) {
      root = document.createElement("div"); root.className = "sf"; root.id = "startFlow";
      root.innerHTML = `<div class="sf-in"></div>`;
      document.body.appendChild(root);
      root.addEventListener("keydown", e => { if (e.key === "Escape" && step >= 3) { e.preventDefault(); show(0); } });   // Esc = the locker room's exit
    }
    onResume = resumeFn;
    root.hidden = false; show(n);
  }
  function close() { if (window.Gallery && window.Gallery.isOpen()) window.Gallery.close(); root.hidden = true; stopLineup(); }
  const isOpen = () => !!root && !root.hidden;

  window.StartFlow = { open, ready, close, isOpen, SURFACES, PROS };
})();

// =====================================================================
// START FLOW — what you see when the game opens. Owner: Start Page Builder (agents/start-page-builder/).
//   1. Welcome      → Play
//   2. Match        → best of 3 or 5, tiebreak to 7 or 10
//   3. Court        → grass, red clay or hard
//   4. Locker room  → pick your pro (Locker Room Designer's module), who serves first → Walk on court
// Ends by calling window.startMatch({ bestOf, tbTo, surface, playerId, firstServer }).
// =====================================================================
(function () {
  const css = `
  .sf { position: fixed; inset: 0; z-index: 10; overflow-y: auto; background: radial-gradient(ellipse at 50% 120%, #14254a 0%, var(--night) 60%);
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
  .sf-exit { position: fixed; top: calc(12px + env(safe-area-inset-top, 0px)); right: max(16px, env(safe-area-inset-right, 0px)); z-index: 11;
             font: 600 15px var(--f-name); letter-spacing: .05em; text-transform: uppercase; color: var(--ink); background: var(--panel);
             border: 1px solid var(--line); border-radius: 5px; padding: 7px 12px; cursor: pointer; }
  .sf-exit:focus-visible { outline: 2px solid var(--ball); outline-offset: 2px; }
  .sf-lockerdoor { display: grid; place-items: center; gap: 14px; padding: 34px 16px; background: var(--panel); border: 1px dashed var(--line); border-radius: 10px; text-align: center; }`;
  const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);

  const SURFACES = [
    { id: "grass", name: "Grass", say: "Fast and low. The ball skids; first-strike tennis.", colors: ["#5f9443", "#4f7d3a"] },
    { id: "clay",  name: "Red clay", say: "Slow and high. Long rallies; you can slide.", colors: ["#c2603d", "#b5583a"] },
    { id: "hard",  name: "Hard", say: "Medium pace, true bounce. The all-rounder.", colors: ["#2b5c90", "#3f74a8"] },
  ];
  const choice = { bestOf: 3, tbTo: 7, surface: "hard", playerId: "sinner", firstServer: "0" };
  let root, step = 0, onResume = null;                   // onResume: set when a match is under way ("Back to match")
  const STEPS = ["MATCH", "COURT", "LOCKER ROOM"];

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
  let lineupRaf = 0, lineupOff = null;
  function stopLineup() { cancelAnimationFrame(lineupRaf); lineupRaf = 0; if (lineupOff) { lineupOff(); lineupOff = null; } }
  /* Drawn height: the real 18 cm between the tallest and shortest pro would be ~9 % on screen, too little to read, so the
     lineup stretches the difference (like the game's HEIGHT_CONTRAST): shortest pro = SHORT_SHARE of the tallest. Order and
     the numbers in the label are the real ones. */
  const SHORT_SHARE = 0.7;
  function lineup(box, pros) {
    const cv = box.querySelector("canvas"), who = box.querySelector(".sf-who"), g = cv.getContext("2d");
    if (!pros.length) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, S = 1, slot = 0, hot = -1, rows = 1, per = pros.length;
    const hiM = pros[0].heightM, loM = pros[pros.length - 1].heightM;
    const share = P => hiM === loM ? 1 : SHORT_SHARE + (1 - SHORT_SHARE) * (P.heightM - loM) / (hiM - loM);
    const tallPx = () => Math.min(rows > 1 ? H * 0.66 : H - 12, slot / 7.4 * 21.4);   // a figure (≈7 units wide) must fit its slot
    const place = k => { const row = Math.floor(k / per), i = k % per;                  // row 0 = back (tallest), drawn first
      const back = rows > 1 && row === 0;
      return { cx: Math.round(slot * (i + 0.5)), base: back ? H - 1 - Math.round(H * 0.3) : H - 1 }; };
    const fit = () => {
      const r = box.getBoundingClientRect();
      S = Math.max(2, Math.round(r.height / 70));                  // logical pixel size: the figure stays chunky
      W = Math.max(1, Math.floor(r.width / S)); H = Math.max(1, Math.floor(r.height / S));
      rows = r.width < 640 ? 2 : 1;                                  // narrow screens: a team photo, tallest row at the back
      per = Math.ceil(pros.length / rows);
      cv.width = W; cv.height = H; slot = W / per;
    };
    const kit = P => (P.outfits && (P.outfits.hard || P.outfits.clay)) || {};
    function figure(P, cx, base, t, k) {
      const o = kit(P), h = Math.round(tallPx() * share(P)), u = h / 21.4;         // 21.4 body units: shoes to hair
      const bob = still ? 0 : Math.round(Math.sin(t * 2.2 + k * 0.9) * 0.6);
      const R = (x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(cx + x * u), Math.round(base - y * u + bob), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(hh * u))); };
      const skin = P.skin || "#e1b48b", hair = P.hair || "#2a1c14", shirt = o.shirt || P.shirt || "#3a5a9a", shorts = o.shorts || "#f1f1ec", shoes = o.shoes || "#f4f4f0";
      const lefty = !!P.lefty, side = lefty ? -1 : 1, L = P.look || {};
      R(-1.6, 1, 1.4, 1, shoes); R(0.3, 1, 1.4, 1, shoes);                          // shoes
      R(-1.3, 6, 1.1, 5, skin); R(0.3, 6, 1.1, 5, skin);                            // legs
      R(-1.8, 9, 3.6, 3, shorts);                                                    // shorts
      R(-2.2, 14.5, 4.4, 5.6, shirt);                                                // shirt
      if (!o.sleeveless) { R(-3.1, 14.4, 1, 2, shirt); R(2.1, 14.4, 1, 2, shirt); }
      R(-3.1, 12.4, 0.9, 3.6, skin); R(2.2, 12.4, 0.9, 3.6, skin);                  // arms
      const rk = (window.RACKET_LOOK && RACKET_LOOK[P.id]) || { frame: "#1d1d22", accent: "#f2f2ef" };
      const hx = side > 0 ? 2.6 : -3.6;                                              // racket in the playing hand
      R(hx + 0.2, 10.2, 0.5, 2.6, rk.frame); R(hx - 0.5, 12.6, 1.9, 3, rk.frame); R(hx - 0.2, 12.2, 1.3, 2.2, rk.accent || "#eee");
      R(-1.5, 18, 3, 3.4, skin);                                                     // head
      R(-1.6, 18.2, 3.2, 1.2, hair);                                                 // hair
      if (L.long || (P.hairStyle && /long|shoulder/.test(P.hairStyle.top || ""))) R(-1.7, 17.4, 0.6, 2.6, hair), R(1.1, 17.4, 0.6, 2.6, hair);
      if (L.band) R(-1.6, 17.2, 3.2, 0.6, L.band);
      if (L.cap) { R(-1.7, 18.4, 3.4, 1.1, o.cap || P.cap || "#f4f4f0"); R(L.cap === "back" ? -2.6 : 1.2, 17.5, 1.4, 0.45, o.cap || P.cap || "#f4f4f0"); }
      return h;
    }
    function draw(ts) {
      const t = (ts || 0) / 1000;
      g.clearRect(0, 0, W, H);
      for (let k = 0; k < pros.length; k++) {
        const { cx, base } = place(k);
        g.fillStyle = "rgb(0 0 0 / .35)"; g.fillRect(cx - Math.round(slot * 0.32), base, Math.round(slot * 0.64), 1);   // shadow
        figure(pros[k], cx, base, t, k);
        if (k === hot) { g.fillStyle = "#d8ee4c"; g.fillRect(cx - 1, base - Math.round(tallPx() * share(pros[k])) - 5, 2, 2); }
      }
      if (!still) lineupRaf = requestAnimationFrame(draw);
    }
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
      if (still) draw(0);
    }
    const mv = e => pick(e.clientX, e.clientY), lv = () => { hot = -1; who.hidden = true; if (still) draw(0); };
    cv.addEventListener("pointermove", mv); cv.addEventListener("pointerdown", mv); cv.addEventListener("pointerleave", lv);
    const ro = new ResizeObserver(() => { fit(); if (still) draw(0); }); ro.observe(box);
    fit(); draw(0);
    lineupOff = () => { ro.disconnect(); };
  }
  function show(n) {
    step = n;
    stopLineup();
    root.classList.toggle("welcome", n === 0);
    const v = root.querySelector(".sf-in");
    if (n === 0) {
      const tall = [...(window.ROSTER || [])].sort((a, b) => b.heightM - a.heightM);
      const gap = tall.length ? Math.round((tall[0].heightM - tall[tall.length - 1].heightM) * 100) : 0;
      v.innerHTML = `<div class="sf-welcome">
        <div class="sf-sky"></div><div class="sf-beam l"></div><div class="sf-beam r"></div><i class="sf-lamp l"></i><i class="sf-lamp r"></i>
        <div class="sf-hero">
          <p class="sf-kicker">PIXEL TENNIS · ${tall.length} REAL PROS</p>
          <div class="sf-titlewrap"><h1 class="sf-title">Tennis<em>101</em></h1><div class="sf-ballx" aria-hidden="true"><i class="sf-ball"></i></div></div>
          <p class="sf-tag">Play inside a <b>real pro's body.</b></p>
          <p class="sf-pitch">${tall.length ? `${tall[0].first} ${cap(tall[0].last)} is ${tall[0].heightM.toFixed(2)} m. ${tall[tall.length - 1].first} ${cap(tall[tall.length - 1].last)} is ${gap} cm shorter. ` : ""}You feel every centimetre: the reach, the stride, the serve, the legs that tire. Nothing moves you for you.</p>
          <div class="sf-cta">${onResume ? `<button class="btn primary big" type="button" id="sfResume">Back to match →</button>` : ""}<button class="btn ${onResume ? "" : "primary "}big" type="button" data-go="next">${onResume ? "New match" : "Play now →"}</button></div>
          <ul class="sf-feats"><li>REAL HEIGHT &amp; WEIGHT</li><li>SERVES FROM MATCH FOOTAGE</li><li>NO AUTOPILOT</li><li>STAMINA NEVER RESETS</li></ul>
        </div>
        <div class="sf-stage"><div class="sf-line"><canvas aria-label="The ${tall.length} pros side by side at their real heights, tallest on the left" role="img"></canvas><div class="sf-who" hidden></div></div><div class="sf-court"></div>
          <p class="sf-links"><a href="presentation/">How it was built</a> · <a href="src/serve/motion/viewer.html">Serve viewer</a> · <a href="agents/dashboard.html">Agent Control Room</a></p></div>
        <div class="sf-scan" aria-hidden="true"></div></div>`;
      lineup(v.querySelector(".sf-line"), tall);
    } else if (n === 1) {
      v.innerHTML = `${steps(0)}<div><h2>Choose your match</h2><p class="sub">How long do you want to play?</p></div>
        <div class="sf-opts" id="sfLen"></div>
        <div class="sf-mini">Tiebreak at 6–6, first to <button type="button" data-tb="7">7</button><button type="button" data-tb="10">10</button> points (win by 2)</div>
        ${nav("Back", "Choose court")}`;
      radio(v.querySelector("#sfLen"), [
        { value: 3, html: "<b>Best of 3 sets</b><span>First to win 2 sets. A standard match.</span>" },
        { value: 5, html: "<b>Best of 5 sets</b><span>First to win 3 sets. Grand Slam length; stamina matters.</span>" }], "bestOf");
      v.querySelectorAll("[data-tb]").forEach(b => {
        b.setAttribute("aria-pressed", String(+b.dataset.tb === choice.tbTo));
        b.onclick = () => { choice.tbTo = +b.dataset.tb; v.querySelectorAll("[data-tb]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); };
      });
    } else if (n === 2) {
      v.innerHTML = `${steps(1)}<div><h2>Choose your court</h2><p class="sub">The surface changes how fast and how high the ball bounces.</p></div>
        <div class="sf-opts" id="sfCourt"></div>${nav("Match", "Locker room")}`;
      radio(v.querySelector("#sfCourt"), SURFACES.map(s => ({ value: s.id,
        html: `<div class="sf-swatch" style="background:repeating-linear-gradient(90deg,${s.colors[0]} 0 14px,${s.colors[1]} 14px 28px)"></div><b>${s.name}</b><span>${s.say}</span>` })), "surface");
    } else if (n === 3) {
      v.innerHTML = `${steps(2)}<div><h2>Locker room</h2><p class="sub">Your pro is waiting. Pick who you'll play as.</p></div>
        <div class="sf-lockerdoor"><span class="sf-tag">Two pros are getting ready.</span><button class="btn primary big" type="button" id="sfEnter">Enter the locker room</button></div>
        <div class="sf-row"><button class="btn" type="button" data-go="back">← Court</button></div>`;
      v.querySelector("#sfEnter").onclick = () => show(4);
    } else if (n === 4) {
      v.innerHTML = `${steps(2)}<div><h2>Locker room</h2><p class="sub">Body and skill points decide how each pro moves and hits. 10 is average; every point above it adds the same step.</p></div>
        <div id="sfLocker"></div>
        <div class="sf-mini">First serve: <button type="button" data-fs="0">You</button><button type="button" data-fs="1">Opponent</button><button type="button" data-fs="r">Coin toss</button></div>
        ${nav("Court", "Walk on court")}`;
      window.Lockerroom.render(v.querySelector("#sfLocker"), { roster: window.ROSTER, bodyStats: window.bodyStats, selected: choice.playerId, onSelect: id => (choice.playerId = id) });
      v.querySelectorAll("[data-fs]").forEach(b => {
        b.setAttribute("aria-pressed", String(b.dataset.fs === choice.firstServer));
        b.onclick = () => { choice.firstServer = b.dataset.fs; v.querySelectorAll("[data-fs]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); };
      });
    }
    // EXIT only on side screens (Ryan's rule): the locker room has ✕ Exit back to the welcome page.
    // The welcome page, the match setup steps (they have ← Back) and the match itself have no exit button.
    if (n >= 3) {
      const x = document.createElement("button");
      x.type = "button"; x.className = "sf-exit"; x.textContent = "✕ Exit";
      x.setAttribute("aria-label", "Leave the locker room, back to the welcome page");
      x.onclick = () => show(0);
      v.appendChild(x);
    }
    const r = v.querySelector("#sfResume"); if (r) r.onclick = resume;
    v.querySelectorAll("[data-go]").forEach(b => (b.onclick = () => go(b.dataset.go)));
    const first = v.querySelector(n === 0 ? "#sfResume, [data-go=next]" : ".sf-opt, #sfEnter, .lr-card");
    first && first.focus({ preventScroll: true });
    root.scrollTop = 0;
  }
  function go(dir) {
    if (dir === "back") return show(step === 4 ? 2 : step - 1);
    if (step === 4) { close(); window.startMatch({ ...choice }); return; }
    show(step + 1);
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
  function close() { root.hidden = true; stopLineup(); }
  const isOpen = () => !!root && !root.hidden;

  window.StartFlow = { open, close, isOpen, SURFACES };
})();

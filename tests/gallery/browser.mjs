// Browser tests for the gallery prototype (headless Chrome, one browser, closed at the end).
// Run: node tests/gallery/browser.mjs [out.json]      Checks lifecycle (50 open/close), input, a11y, panel sources, G4, reduced motion.
import { serve, launch, openHarness, sleep, gate } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const results = []; const t = (name, ok, evidence) => { results.push({ name, ok: !!ok, evidence }); console.log((ok ? "PASS " : "FAIL ") + name + (evidence !== undefined ? "  " + JSON.stringify(evidence) : "")); };
const m0 = gate(), s = await serve(), browser = await launch();
const settle = async page => { await page.waitForFunction("(()=>{const s=Gallery._state();return s&&!s.anim&&s.shown===s.rows&&s.revealAt>=0})()", { timeout: 8000 }); };
const POSE = true;   // the real GalleryPose ships in index.html now   // the real GalleryPose (Body Motion's branch) is served by lib.mjs when the file exists; without it the posed-figure checks are skipped and said so
if (!POSE) console.log("NOTE: no GalleryPose file (see tests/gallery/lib.mjs POSE_JS): the checks marked [pose] are skipped");
try {
  /* ---------- 0. loading the file defines things only ---------- */
  {
    const { page } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1 });
    const r = await page.evaluate(async () => {
      let adds = 0, raf = 0, timers = 0; const A = EventTarget.prototype.addEventListener, R = window.requestAnimationFrame, T = window.setTimeout;
      EventTarget.prototype.addEventListener = function (...a) { adds++; return A.apply(this, a); }; window.requestAnimationFrame = function (f) { if (/gallery\.js/.test(new Error().stack)) raf++; return R.call(window, f); };  /* only calls gallery.js itself makes: the page's own loop also asks for frames */ window.setTimeout = function (...a) { timers++; return T.apply(window, a); };
      const before = { nodes: document.querySelectorAll("*").length, sheets: document.styleSheets.length, keys: Object.keys(window).length };
      await new Promise((res, rej) => { const el = document.createElement("script"); el.src = "../../src/lockerroom/gallery.js?again=1"; el.onload = res; el.onerror = rej; document.head.appendChild(el); });
      const after = { nodes: document.querySelectorAll("*").length, sheets: document.styleSheets.length, keys: Object.keys(window).length };
      EventTarget.prototype.addEventListener = A; window.requestAnimationFrame = R; window.setTimeout = T;
      return { adds, raf, timers, nodesAdded: after.nodes - before.nodes - 1 /* the script element itself */, sheets: after.sheets - before.sheets, keys: after.keys - before.keys, isOpen: Gallery.isOpen() };
    });
    t("loading gallery.js only defines things (0 listeners, 0 rAF, 0 timers, 0 nodes, 0 style sheets, not open)", r.adds === 0 && r.raf === 0 && r.timers === 0 && r.nodesAdded === 0 && r.sheets === 0 && !r.isOpen, r);
    await page.close();
  }

  /* ---------- 1. 50 open/close cycles: listeners, rAF, DOM, heap (stub seams, then with the real GalleryPose) ---------- */
  for (const lifeQ of POSE ? ["", "pose=1"] : [""]) {
    const tag = lifeQ ? " [pose]" : "";
    const { page, errors } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1, q: lifeQ });
    await page.evaluate(() => {
      window.__live = new Map(); window.__rafOut = new Set(); window.__rafCalls = 0;
      const A = EventTarget.prototype.addEventListener, Rm = EventTarget.prototype.removeEventListener, RAF = window.requestAnimationFrame, CAF = window.cancelAnimationFrame;
      const key = (tg, type, fn, cap) => { if (!tg.__id) Object.defineProperty(tg, "__id", { value: ++window.__nid || (window.__nid = 1), enumerable: false }); if (!fn.__id) Object.defineProperty(fn, "__id", { value: ++window.__nfn || (window.__nfn = 1), enumerable: false }); return tg.__id + "|" + type + "|" + fn.__id + "|" + !!(cap && (cap === true || cap.capture)); };
      EventTarget.prototype.addEventListener = function (type, fn, o) { if (fn) window.__live.set(key(this, type, fn, o), type); return A.call(this, type, fn, o); };
      EventTarget.prototype.removeEventListener = function (type, fn, o) { if (fn) window.__live.delete(key(this, type, fn, o)); return Rm.call(this, type, fn, o); };
      window.requestAnimationFrame = function (f) { const id = RAF.call(window, ts => { window.__rafOut.delete(id); f(ts); }); window.__rafOut.add(id); window.__rafCalls++; return id; };
      window.cancelAnimationFrame = function (id) { window.__rafOut.delete(id); return CAF.call(window, id); };
    });
    const snap = () => page.evaluate(() => ({ listeners: window.__live.size, rafOutstanding: window.__rafOut.size, nodes: document.querySelectorAll("*").length, gx: document.querySelectorAll(".gx, #gx-style").length, heap: (gc(), gc(), gc(), performance.memory.usedJSHeapSize), frames: Gallery._debug.frames }));
    const cycle = async i => {
      await page.evaluate(() => __openGallery({ surface: ["hard", "clay", "grass"][(window.__c = (window.__c || 0) + 1) % 3], seats: 1 + (window.__c % 2) }));
      await page.keyboard.press("ArrowRight"); await sleep(30); await page.keyboard.press("d");
      if (i % 5 === 0) { await page.mouse.move(200, 300); await page.mouse.down(); await page.mouse.move(120, 300, { steps: 3 }); await page.mouse.up(); }
      await sleep(25);
      await page.evaluate(() => Gallery.close());
    };
    await sleep(100);                                                  // one frame: the match's own rAF loop re-arms through the wrapper, so it is in the base
    const base = await snap();
    for (let i = 0; i < 10; i++) await cycle(i);                       // warm-up cycles (JIT, caches)
    const warm = await snap(); const heaps = [warm.heap];
    for (let i = 0; i < 50; i++) { await cycle(i); if ((i + 1) % 10 === 0) heaps.push((await snap()).heap); }
    const end = await snap(); const f0 = end.frames; await sleep(500); const f1 = (await snap()).frames;
    const slope = (heaps[heaps.length - 1] - heaps[0]) / 50;
    t("50 open/close cycles leave no listener behind" + tag, end.listeners === base.listeners && end.listeners === warm.listeners, { base: base.listeners, afterWarm: warm.listeners, after50: end.listeners });
    await page.evaluate(() => __openGallery({ surface: "hard", seats: 1 }));
    const open = await page.evaluate(() => ({ l: window.__live.size, r: window.__rafOut.size })); await page.evaluate(() => Gallery.close());
    t("sanity: an open gallery holds listeners and exactly one rAF (so the counts above can see them)" + tag, open.l - base.listeners >= 12 && open.r - base.rafOutstanding === 1, { listenersOpen: open.l - base.listeners, rafOpen: open.r - base.rafOutstanding });
    t("no rAF callback outstanding after close; no frame runs after close" + tag, end.rafOutstanding === base.rafOutstanding && f1 === f0, { outstanding: end.rafOutstanding, framesBefore: f0, framesAfter500ms: f1 });
    t("DOM is clean after 50 cycles (no .gx, no #gx-style, same node count)" + tag, end.gx === 0 && end.nodes === base.nodes, { nodesBase: base.nodes, nodesEnd: end.nodes, gx: end.gx });
    t("heap is flat over 50 cycles (after GC; ≤ 64 KiB/cycle slope and ≤ 1.5 MiB total)" + tag, Math.abs(slope) <= 65536 && Math.abs(heaps[heaps.length - 1] - heaps[0]) <= 1.5 * 1048576, { heapBytesAtCheckpoints: heaps, slopeBytesPerCycle: Math.round(slope) });
    t("no page error during the cycles" + tag, errors.length === 0, errors);
    writeFileSync("/workspace/out/locker-build/lifecycle" + (lifeQ ? "-pose" : "") + ".json", JSON.stringify({ base, warm, end, heaps, slope }, null, 1));
    await page.close();
  }

  /* ---------- 2. input, selection, seats ---------- */
  {
    const { page, errors } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1, q: "selected=sinner" });
    const st = () => page.evaluate("Gallery._state()");
    await page.evaluate(() => __openGallery({ surface: "hard", seats: 1, selected: "sinner" }));
    let a = await st(); t("opens on the requested pro, one canvas, focused for the keyboard", a.selId === "sinner" && (await page.evaluate(() => document.querySelectorAll(".gx canvas.gx-cv").length === 1 && document.activeElement.classList.contains("gx-cv"))), { sel: a.selId });
    await page.keyboard.press("ArrowRight"); a = await st(); const id1 = a.selId;
    await page.keyboard.press("d"); a = await st(); const id2 = a.selId;
    await page.keyboard.press("A"); a = await st(); const id3 = a.selId;
    await page.keyboard.press("ArrowLeft"); a = await st();
    t("ArrowRight/D step +1, A/ArrowLeft step −1, one step per press", [id1, id2, id3, a.selId].join() === ["alcaraz", "zverev", "alcaraz", "sinner"].join(), [id1, id2, id3, a.selId]);
    await page.keyboard.down("ArrowRight"); await page.keyboard.down("ArrowRight"); await page.keyboard.up("ArrowRight"); a = await st();
    t("holding a key (auto-repeat) does not run away: repeats are ignored", a.target === 1 || a.target === 2, a.target);
    await page.keyboard.press("ArrowLeft"); await settle(page);
    for (let i = 0; i < 22; i++) await page.keyboard.press("ArrowRight"); a = await st();
    const afterFull = a.selId; await page.keyboard.press("ArrowLeft"); const back1 = (await st()).selId;
    t("wrap-around: 22 steps right returns to the same pro; left of the first is the last", afterFull === "sinner" && back1 !== "alcaraz", { afterFull, left: back1 });
    await page.keyboard.press("ArrowRight"); await settle(page);
    // wheel
    const w0 = (await st()).target; await page.mouse.move(200, 300); await page.mouse.wheel({ deltaY: 120 }); await page.mouse.wheel({ deltaY: 120 }); const w1 = (await st()).target;
    await sleep(200); await page.mouse.wheel({ deltaY: -120 }); const w2 = (await st()).target;
    t("wheel: one step per notch, a burst inside the cooldown is one step, reverse goes back", w1 - w0 === 1 && w2 - w1 === -1, { w0, w1, w2 });
    await settle(page);
    // drag: slow drag of one step width then release; flick
    const startTarget = (await st()).target, W = 400, px = Math.max(48, Math.min(160, W * 0.2));
    await page.mouse.move(250, 300); await page.mouse.down(); await page.mouse.move(250 - px * 1.2, 300, { steps: 8 }); await sleep(150); await page.mouse.up();
    const d1 = (await st()).target - startTarget; await settle(page);
    t("drag left by 1.2 steps and pause: snaps to the nearest pro (+1), no coast", d1 === 1, d1);
    const s2 = (await st()).target; await page.mouse.move(300, 300); await page.mouse.down(); await page.mouse.move(120, 300, { steps: 4 }); await page.mouse.up();
    const d2 = (await st()).target - s2; await settle(page);
    t("a fast flick coasts further than the drag distance and still lands on a pro", d2 >= 2 && Number.isInteger(d2), d2);
    // tap a neighbour and tap the centre
    const s3 = await st(); const nb = await page.evaluate(() => { const c = document.querySelector(".gx-cv").getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height * 0.55, w: c.width }; });
    await page.mouse.click(nb.x + 100, nb.y); const s4 = await st();
    t("tapping the figure to the right steps to him", s4.target === s3.target + 1, { from: s3.target, to: s4.target }); await settle(page);
    // Enter / Esc / button
    await page.evaluate(() => { window.__picks.length = 0; window.__backs = 0; }); await page.keyboard.press("Enter");
    const pk = await page.evaluate(() => ({ picks: window.__picks, sel: Gallery._state().selId }));
    t("Enter picks: onPick({0: id}) with the selected pro", pk.picks.length === 1 && pk.picks[0]["0"] === pk.sel && Object.keys(pk.picks[0]).length === 1, pk);
    await page.keyboard.press("Escape"); t("Esc leaves: onBack called", (await page.evaluate("window.__backs")) === 1, undefined);
    await page.evaluate(() => Gallery.close());
    // seats = 2
    await page.evaluate(() => { window.__picks.length = 0; __openGallery({ surface: "grass", seats: 2, selected: "sinner" }); });
    const seat0 = await page.evaluate(() => document.querySelector(".gx-seat").textContent); await page.keyboard.press("Enter");
    const mid = await page.evaluate(() => ({ seat: document.querySelector(".gx-seat").textContent, picks: window.__picks.length }));
    await page.keyboard.press("ArrowRight"); await page.keyboard.press("Enter"); const fin = await page.evaluate(() => ({ picks: window.__picks }));
    t("seats=2: P1 PICK → P2 PICK banner → output {0: id, 1: id}", seat0 === "P1 PICK" && mid.seat === "P2 PICK" && mid.picks === 0 && fin.picks.length === 1 && fin.picks[0]["0"] === "sinner" && fin.picks[0]["1"] === "alcaraz", { seat0, mid, fin: fin.picks });
    await page.keyboard.press("Enter"); t("after the last pick a further Enter does not pick again", (await page.evaluate("window.__picks.length")) === 1, undefined);
    // DUPLICATE_PICK = allow (Ryan, Dec 2, 2026): both players may pick the same pro
    await page.evaluate(() => { window.__picks.length = 0; Gallery.close(); __openGallery({ surface: "grass", seats: 2, selected: "sinner" }); });
    await page.keyboard.press("Enter"); const dup1 = await page.evaluate(() => ({ seat: document.querySelector(".gx-seat").textContent, live: document.querySelector(".gx-sr").textContent, sel: Gallery._state().selId }));
    await page.keyboard.press("Enter"); const dup2 = await page.evaluate(() => ({ picks: window.__picks }));
    t("duplicate pick is allowed: P1 picks Sinner, P2 picks Sinner too → output {0: sinner, 1: sinner}, no \"taken\" message", dup1.seat === "P2 PICK" && dup1.sel === "sinner" && !/taken/i.test(dup1.live) && dup2.picks.length === 1 && dup2.picks[0]["0"] === "sinner" && dup2.picks[0]["1"] === "sinner", { dup1, picks: dup2.picks });
    await page.evaluate(() => Gallery.close());
    // ACCENT = white text, colour on fills (Ryan, Dec 2, 2026): same for a light, a mid and a dark accent
    const acc = await page.evaluate(async () => {
      const out = [], G = window.GalleryData;
      for (const hex of ["#e9ff5a", "#2f6fd0", "#233a6e"]) {
        window.GalleryData = { get: () => ({ accent: { hex } }) }; __openGallery({ surface: "hard", seats: 1, selected: "sinner" }); await new Promise(r => setTimeout(r, 120));
        const cs = (sel, p) => getComputedStyle(document.querySelector(sel))[p];
        out.push({ hex, name: cs(".gx-name", "color"), underline: cs(".gx-name", "borderBottomColor"), tile: cs(".gx-tile b", "color"), skillNum: cs(".gx-skill .n", "color"), bar: cs(".gx-skill .bar i", "backgroundColor") });
        Gallery.close();
      }
      window.GalleryData = G; return out;
    });
    const rgb = h => { const v = parseInt(h.slice(1), 16); return `rgb(${v >> 16}, ${(v >> 8) & 255}, ${v & 255})`; }, white = "rgb(238, 243, 251)";
    t("accent policy: name, stat numbers and skill numbers are white (#eef3fb) for a light, a mid and a dark accent; the accent colours the name underline and the bars", acc.every(a => a.name === white && a.tile === white && a.skillNum === white && a.underline === rgb(a.hex) && a.bar === rgb(a.hex)), acc);
    await page.evaluate(() => Gallery.close());
    t("no page error during input tests", errors.length === 0, errors);
    await page.close();
  }

  /* ---------- 3. panel numbers come from the sources; G4; every court dresses all 22 ---------- */
  {
    const { page } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1 });
    const r = await page.evaluate(async () => {
      const out = { rows: [], bad: [], lefts: [], errors: [], warns: [] }; const ids = ROSTER.map(p => p.id); const W = console.warn; console.warn = (...a) => { out.warns.push(a.join(" ")); };
      __openGallery({ surface: "hard", seats: 1, selected: ids[0] });
      for (let i = 0; i < ids.length; i++) {
        const P = ROSTER[i], b = bodyFor(P), sk = getSkills(P.id), g = Gallery._state();
        const tiles = [...document.querySelectorAll(".gx-tile b")].map(e => e.textContent), skills = [...document.querySelectorAll(".gx-skill .n")].map(e => e.textContent), sub = document.querySelector(".gx-sub").textContent;
        const want = [P.heightM.toFixed(2), String(P.weightKg), b.reach.toFixed(2), HANDEDNESS.lefty(P.id) ? "LEFT" : "RIGHT", b.top.toFixed(1), b.accel.toFixed(1)];
        const wantSk = SKILLS.map(s => PLAYER_SKILLS[P.id] ? String(sk[s.id]) : "—");   // no PLAYER_SKILLS row: a dash, not the neutral 10 getSkills would answer
        if (g.selId !== P.id) out.bad.push("selection " + g.selId + " ≠ " + P.id);
        if (tiles.join() !== want.join()) out.bad.push(P.id + " tiles " + tiles + " ≠ " + want);
        if (skills.join() !== wantSk.join()) out.bad.push(P.id + " skills " + skills + " ≠ " + wantSk);
        if (HANDEDNESS.lefty(P.id) !== /LEFT-HANDED/.test(sub)) out.bad.push(P.id + " sub " + sub);
        if (/LEFT-HANDED/.test(sub)) out.lefts.push(P.id);
        out.rows.push([P.id, ...tiles]);
        Gallery._step(1); await new Promise(r => setTimeout(r, 30));
      }
      Gallery.close(); console.warn = W; out.unrated = ids.filter(id => !PLAYER_SKILLS[id]).length;
      for (const surf of ["hard", "clay", "grass"]) { try { __openGallery({ surface: surf, seats: 1 }); Gallery.setVenue("us-open"); Gallery.setVenue({ hard: "us-open", clay: "roland-garros", grass: "wimbledon" }[surf]); Gallery.close(); } catch (e) { out.errors.push(surf + ": " + e.message); } }
      // a missing source shows a dash
      const bs = window.bodyFor, gs = window.getSkills; window.bodyFor = () => ({}); window.getSkills = () => ({});
      __openGallery({ surface: "hard", seats: 1 });
      out.dash = { tiles: [...document.querySelectorAll(".gx-tile b")].map(e => e.textContent), skills: [...document.querySelectorAll(".gx-skill .n")].map(e => e.textContent) };
      Gallery.close(); window.bodyFor = bs; window.getSkills = gs;
      // unknown court / selected pro / missing outfit are named errors, not defaults
      for (const bad of [{ surface: "carpet", seats: 1 }, { surface: "hard", seats: 3 }, { surface: "hard", seats: 1, selected: "nobody" }]) { try { __openGallery(bad); out.errors.push("no throw for " + JSON.stringify(bad)); Gallery.close(); } catch (e) { out.thrown = (out.thrown || []).concat(e.message); } }
      const keep = ROSTER[3].outfits.clay; delete ROSTER[3].outfits.clay; try { __openGallery({ surface: "clay", seats: 1 }); out.errors.push("no throw for a missing clay outfit"); Gallery.close(); } catch (e) { out.thrown.push(e.message); } ROSTER[3].outfits.clay = keep;
      out.open = Gallery.isOpen(); out.count = ids.length; return out;
    });
    t("panel: all 22 pros, every tile and all 8 skill numbers equal bodyFor (skill-adjusted) / getSkills / ROSTER / HANDEDNESS; pros without a PLAYER_SKILLS row show 8 dashes", r.count === 22 && r.bad.length === 0, r.bad.slice(0, 5));
    t("pros without PLAYER_SKILLS (20 of 22 today) are listed as a GAP in the console, one line each", r.unrated >= 1 && r.warns.filter(w => /PLAYER_SKILLS\(/.test(w)).length === r.unrated, { unrated: r.unrated, warnLines: r.warns.length });
    t("G4: 'LEFT-HANDED' appears for exactly Shelton, Tien, Nadal", r.lefts.slice().sort().join() === "nadal,shelton,tien", r.lefts);
    t("a missing source shows \"—\" (bodyFor {} → reach/top/accel; getSkills {} → all 8 skills)", r.dash.tiles[2] === "—" && r.dash.tiles[4] === "—" && r.dash.tiles[5] === "—" && r.dash.skills.every(x => x === "—") && r.dash.skills.length === 8, r.dash);
    t("all 22 pros dress for hard, clay and grass without error", r.errors.length === 0, r.errors);
    t("bad surface / seats / selected pro / missing outfit are named errors (no default)", r.thrown && r.thrown.length === 4 && r.thrown.every(m => /^(GALLERY|LOCKER VENUES): /.test(m)) && !r.open, r.thrown);
    writeFileSync("/workspace/out/locker-build/panel-rows.json", JSON.stringify(r.rows));
    await page.close();
  }

  /* ---------- 4. motion timeline: spring, turn start at 60 %, turn, roll-in spacing, culling ---------- */
  const motion = async (q, ids) => {
    const { page } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1, q });
    const r = await page.evaluate(async ([first, second]) => {
      __openGallery({ surface: "hard", seats: 1, selected: first });
      const log = [], t0 = performance.now(); let stop = false, maxVis = 0, rowT = [];
      const probe = ts => { const st = Gallery._state(); if (!st) return; maxVis = Math.max(maxVis, st.count); log.push({ t: ts, sel: st.sel, u: st.uSel, pos: st.posQ / 1024, vel: st.vel, anim: st.anim, shown: st.shown }); for (let k = rowT.length; k < st.shown; k++) rowT.push(ts); if (!stop) requestAnimationFrame(probe); };
      requestAnimationFrame(probe);
      await new Promise(r => setTimeout(r, 2800)); const first_ = { rowT: rowT.slice(), maxVis }; const u0 = Gallery._state().uSel;
      // one step: the spring trajectory, the cap, the turn start at 60 % of the snap, the turn length
      log.length = 0; rowT = []; const tStep = performance.now(); Gallery._step(1); const afterKey = Gallery._state();
      await new Promise(r => setTimeout(r, 60)); const afterKey60 = Gallery._state();
      await new Promise(r => setTimeout(r, 2600));
      const one = log.slice(); const snapEnd = one.find(x => !x.anim);
      // a retarget mid-snap keeps the velocity
      log.length = 0; Gallery._step(1); await new Promise(r => setTimeout(r, 120)); const vBefore = Gallery._state().vel; const posBefore = Gallery._state().posQ; Gallery._step(1); const vAfter = Gallery._state().vel; const posAfter = Gallery._state().posQ;
      await new Promise(r => setTimeout(r, 2800)); stop = true;
      Gallery.close();
      return { first: first_, u0, afterKey, afterKey60, one, snapEndT: snapEnd && snapEnd.t, tStep, vBefore, vAfter, posBefore, posAfter, maxVis };
    }, ids);
    await page.close(); return r;
  };
  {
    const r = await motion("", ["sinner", "alcaraz"]);
    const rt = r.first.rowT, d0 = rt[0], devs = rt.map((x, k) => Math.abs((x - d0) - k * 70));
    t("stub seams (no bone table for anyone): stats roll in 70 ms apart (14 rows, each within one frame of 70·k ms)", rt.length === 14 && Math.max(...devs) <= 34, { rowTimesMs: rt.map(x => Math.round(x - d0)), maxDevMs: Math.round(Math.max(...devs)) });
    t("a new selection hides his rows and keeps pos on the spring: nothing is shown 60 ms after a key", r.afterKey60.shown === 0 && r.afterKey.anim === true, { shown: r.afterKey60.shown });
    t("at most 8 cards painted in any frame", r.maxVis <= 8 && r.maxVis >= 5, { maxVisible: r.maxVis });
    // spring trajectory of one step against the closed form, and the 0.5 s cap
    const w = 14.583, pos0 = r.one[0].pos; const t0 = r.afterKey.t0; let worst = 0, n = 0;
    const base = r.one.find(x => x.pos !== pos0 || x.anim);
    for (const x of r.one) { const dtS = (x.t - t0) / 1000; if (!x.anim || dtS < 0 || dtS > 0.6) continue; const ideal = pos0 + 1 - (1 + w * dtS) * Math.exp(-w * dtS); worst = Math.max(worst, Math.abs(x.pos - ideal)); n++; }
    t("the snap follows the critically damped spring (ζ 1, ω 14.583): within 0.1 card of the closed form at every frame (the peak speed 5.4 card/s × one 17 ms frame of timing slack = 0.09)", n >= 20 && worst < 0.1, { frames: n, worstCards: +worst.toFixed(4) });
    const endMs = r.snapEndT - t0;
    t("the snap ends by the 0.5 s cap (+1 frame) on the integer position", endMs <= 500 + 34 && endMs >= 380 && Number.isInteger(r.one[r.one.length - 1].pos), { snapEndMs: Math.round(endMs), finalPos: r.one[r.one.length - 1].pos });
    t("a retarget mid-snap keeps the spring's velocity (no jump) and moves the target one card on", r.vBefore === r.vAfter && Math.abs(r.vBefore) > 0.3 && r.posAfter === r.posBefore, { vBefore: +r.vBefore.toFixed(3), vAfter: +r.vAfter.toFixed(3) });
    t("turn start is scheduled at 60 % of the snap: 240 ms after the key (snap 0.40 s)", Math.abs((r.afterKey.turnAt - r.afterKey.t0) - 240) <= 1, { turnAtMinusSnapStart: r.afterKey.turnAt - r.afterKey.t0 });
  }
  if (POSE) {
    const r = await motion("pose=1", ["sinner", "alcaraz"]);
    const one = r.one, t0 = r.afterKey.t0;
    const tTurn0 = (one.find(x => x.u > 0) || {}).t, tFull = (one.find(x => x.u >= 1024) || {}).t, tRow0 = (one.find(x => x.shown > 0) || {}).t;
    t("[pose] a new posed pro starts from his back (u = 0), rows hidden", r.afterKey60.uSel <= 60 && r.afterKey60.shown === 0, { u60ms: r.afterKey60.uSel });
    t("[pose] the turn starts at 60 % of the snap (240 ms after the key, ±1 frame)", tTurn0 !== undefined && tTurn0 - t0 >= 240 - 17 && tTurn0 - t0 <= 240 + 50, { turnStartMs: Math.round(tTurn0 - t0) });
    t("[pose] the turn takes TURN_S = 0.9 s (u 0 → 1024), the rows start after the pose, 70 ms apart", tFull !== undefined && Math.abs((tFull - tTurn0) - 900) <= 60 && tRow0 >= tFull - 2, { turnMs: Math.round(tFull - tTurn0), firstRowAfterPoseMs: Math.round(tRow0 - tFull) });
    let maxDu = 0; for (let i = 1; i < one.length; i++) if (one[i].sel === one[i - 1].sel) maxDu = Math.max(maxDu, Math.abs(one[i].u - one[i - 1].u));
    t("[pose] within one selection the turn progress moves smoothly (≤ 80/1024 per frame)", maxDu <= 80, { maxDuPerFrame: maxDu });
    const rt = r.first.rowT, d0 = rt[0], devs = rt.map((x, k) => Math.abs((x - d0) - k * 70));
    t("[pose] stats roll in 70 ms apart after the pose settles", rt.length === 14 && Math.max(...devs) <= 34, { maxDevMs: Math.round(Math.max(...devs)) });
  }
  if (POSE) {   // RESELECT = "stay" (Ryan, Dec 2, 2026): a pro who has turned around stays turned around; scrolling back to him replays nothing
    const { page } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1, q: "pose=1" });
    const r = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), frames = async (n, f) => { for (let i = 0; i < n; i++) { await new Promise(r => requestAnimationFrame(r)); f(i); } };
      const out = {}, id = i => Gallery._state().selId;
      __openGallery({ surface: "hard", seats: 1, selected: "sinner" }); await wait(2500);
      out.firstTurn = { id: id(), u: Gallery._state().uSel, ubase: Gallery._state().ubase };           // sinner has turned around (his first turn: started from 0)
      Gallery._step(1); await wait(300); const mid = Gallery._state(); out.leftSinner = { sel: mid.selId, uSinner: mid.u[mid.hasTable.length ? 0 : 0], uSel: mid.uSel };   // 300 ms after leaving
      await wait(2200); const alc = Gallery.isOpen() && Gallery._state(); out.alcaraz = { sel: alc.selId, uAlcaraz: alc.uSel, uSinnerStill: alc.u[0], ubase: alc.ubase };
      // two pros turned: both stay at 1024 for 2 more seconds while neither is selected?  (alcaraz is selected; sinner is not)
      await wait(1000); out.sinnerAfter3s = Gallery._state().u[0];
      const v0 = Gallery._state().vel; Gallery._step(-1);            // back to sinner: already turned around
      const st = Gallery._state(), seq = [], shown = [], t0 = performance.now(); out.dv = st.vel - v0; out.v0 = v0;
      out.atReselect = { sel: st.selId, uSel: st.uSel, uAlcaraz: st.u[1] };
      await frames(120, () => { const q = Gallery._state(); seq.push(q.u[0]); shown.push(q.shown); });
      out.seq = seq; out.minSeq = Math.min(...seq); out.maxSeq = Math.max(...seq); out.shownEnd = shown[shown.length - 1]; out.ubaseAfter = Gallery._state().ubase; out.uAlcarazAfter = Gallery._state().u[1];
      await wait(1500); out.rowsAfter = Gallery._state().shown; out.rowsTotal = Gallery._state().rows;
      Gallery.close();
      // a pro left HALF-turned keeps that angle (no easing back) and resumes from it, never backwards
      __openGallery({ surface: "hard", seats: 1, selected: "sinner" }); await wait(240 + 300);
      const half = Gallery._state().uSel; Gallery._step(1); await wait(50); const h1 = Gallery._state().u[0]; await wait(900); const h2 = Gallery._state().u[0];
      Gallery._step(-1); const s2 = [], base = Gallery._state().u[0]; await frames(120, () => s2.push(Gallery._state().u[0])); await wait(1200);
      out.half = { half, h1, h2, base, backwards: s2.slice(1).filter((x, i) => x < s2[i]).length, end: Gallery._state().uSel, first: s2[0], ubase: Gallery._state().ubase };
      // nobody is eased back: every pro who has a bone table, turned one after another, is still at 1024 at the end
      Gallery.close(); __openGallery({ surface: "hard", seats: 1, selected: "sinner" }); const tab = Gallery._state().hasTable, posedIdx = tab.map((h, i) => h ? i : -1).filter(i => i >= 0);
      await wait(2300); for (let k = 1; k < posedIdx.length; k++) { Gallery._step(posedIdx[k] - posedIdx[k - 1]); await wait(2300); }
      const q3 = Gallery._state(); out.three = { posedIdx, sel: q3.selId, u: posedIdx.map(i => q3.u[i]) };
      // a posed pro never selected before starts from 0 (ubase 0) and his own back
      Gallery.close(); __openGallery({ surface: "hard", seats: 1, selected: "alcaraz" }); await wait(500); const f = Gallery._state(); out.fresh = { sel: f.selId, ubase: f.ubase, uSel: f.uSel };
      Gallery.close(); return out;
    });
    const mono = r.seq.slice(1).every((x, i) => x >= r.seq[i]);
    console.log("MEASURED RESELECT = stay: sinner u after his first turn", r.firstTurn.u, "(ubase", r.firstTurn.ubase + "); 300 ms after leaving him", r.leftSinner.uSinner, "; while alcaraz is selected (3.5 s later) sinner is still", r.sinnerAfter3s, "; at the re-select u =", r.atReselect.uSel, ", over the next 120 frames min", r.minSeq, "max", r.maxSeq, "; rows shown", r.shownEnd, "after 120 frames,", r.rowsAfter + "/" + r.rowsTotal, "after 1.5 s more; half-turned pro:", JSON.stringify(r.half), "; three pros turned:", JSON.stringify(r.three));
    t("[pose] RESELECT = stay: a pro who has turned around is still at u = 1024 when he is not selected (300 ms and 3.5 s after leaving), nobody eases back", r.firstTurn.u === 1024 && r.firstTurn.ubase === 0 && r.leftSinner.uSinner === 1024 && r.sinnerAfter3s === 1024 && r.alcaraz.uAlcaraz === 1024, { firstTurn: r.firstTurn, left: r.leftSinner, alcaraz: r.alcaraz, after3s: r.sinnerAfter3s });
    t("[pose] RESELECT = stay: scrolling back to a turned pro leaves him turned around: u = 1024 at the re-select and on every one of the next 120 frames (no replay, no hold, no restart, no dip), the other pro stays at 1024 too, and his stats roll in again", r.atReselect.uSel === 1024 && r.minSeq === 1024 && r.maxSeq === 1024 && r.ubaseAfter === 1024 && r.uAlcarazAfter === 1024 && r.rowsAfter === r.rowsTotal && r.rowsTotal > 0, { atReselect: r.atReselect, min: r.minSeq, max: r.maxSeq, ubase: r.ubaseAfter, rows: r.rowsAfter + "/" + r.rowsTotal });
    t("[pose] a re-press during the snap retargets the spring with Δv = 0 (the pose rule does not touch the spring)", r.dv === 0, { v0: r.v0, dv: r.dv });
    t("[pose] a pro left half-turned keeps his angle while he is not selected, and when he is selected again he continues from it to 1024 without going backwards (first turn unchanged otherwise)", r.half.half > 0 && r.half.half < 1024 && r.half.h2 === r.half.h1 && r.half.h1 >= r.half.half && r.half.backwards === 0 && r.half.end === 1024 && r.half.ubase === r.half.base, r.half);
    t("[pose] every pro with a bone table, turned one after another, is at u = 1024 at the end (none eased back)", r.three.posedIdx.length >= 2 && r.three.u.every(x => x === 1024), r.three);
    t("[pose] a posed pro not turned before (fresh open) starts his first turn from u = 0 (his back view): ubase 0, mid-turn at 500 ms", r.fresh.ubase === 0 && r.fresh.uSel > 0 && r.fresh.uSel < 1024, r.fresh);
    await page.close();
  }

  /* ---------- 4a. neighbour yaw toward the axis (YAW_K 0.55) and the exit (✕ button, Esc) ---------- */
  {
    const { page } = await openHarness(browser, s.url, { w: 800, h: 700, dpr: 1 });
    const r = await page.evaluate(async () => {
      __openGallery({ surface: "hard", seats: 1, selected: "nadal" }); await new Promise(r => setTimeout(r, 1200));
      const st = Gallery._state(), front = st.boxes.find(b => b.d === 0), out = [];
      for (const b of st.boxes) if (b.d !== 0) out.push({ d: b.d, deg: Math.abs(b.d) * 360 / 16384, yawOnly: (b.dw / b.dh) / (front.dw / front.dh), painted: b.dw / front.dw, height: b.dh / front.dh });
      Gallery.close(); return { front, out, yawK: Gallery.GD.YAW_K };
    });
    const bad = r.out.filter(x => Math.abs(x.yawOnly - Math.cos(r.yawK * x.deg * Math.PI / 180)) > 0.06 || Math.abs(x.painted - x.yawOnly * x.height) > 0.03);
    t("neighbour yaw: width ÷ height against the front card (the yaw-only factor) = |cos(0.55·φ)| (±0.06 for pixel rounding), and painted width ÷ front width = that × the height ratio (the depth scale, ±0.03); the front card is not narrowed; farther is narrower", r.front && r.out.length >= 2 && bad.length === 0 && r.out.every(x => x.yawOnly < 0.995) && r.out.filter(x => x.deg > 40).every(x => x.yawOnly < 0.9), { yawK: r.yawK, bad, seen: r.out.map(x => ({ deg: Math.round(x.deg), yawOnly: +x.yawOnly.toFixed(3), paintedWidth: +x.painted.toFixed(3), height: +x.height.toFixed(3) })) });
    const ex = await page.evaluate(async () => {
      const out = {}; window.__exits = 0; window.__backs = 0;
      __openGallery({ surface: "hard", seats: 1, selected: "nadal", onExit: () => { window.__exits++; } }); await new Promise(r => setTimeout(r, 400));
      const b = document.querySelector(".gx .gx-exit"), q = b && b.getBoundingClientRect(), seat = document.querySelector(".gx-seat").getBoundingClientRect();
      out.btn = b ? { w: q.width, h: q.height, text: b.textContent, label: b.getAttribute("aria-label"), inView: q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight, font: parseFloat(getComputedStyle(b).fontSize), overSeat: !(q.right <= seat.left || q.left >= seat.right) && !(q.bottom <= seat.top || q.top >= seat.bottom) } : null;
      document.activeElement.blur(); window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 50));
      out.afterEsc = { exits: window.__exits, backs: window.__backs };
      b.click(); await new Promise(r => setTimeout(r, 50)); out.afterClick = { exits: window.__exits, backs: window.__backs };
      Gallery.close();
      __openGallery({ surface: "hard", seats: 1, selected: "nadal" }); await new Promise(r => setTimeout(r, 300));   // no onExit: no button, Esc = BACK
      out.noBtn = document.querySelectorAll(".gx-exit").length;
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 50));
      out.noExitEsc = { exits: window.__exits, backs: window.__backs };
      Gallery.close();
      __openGallery({ surface: "hard", seats: 1, selected: "nadal", onExit: () => {} }); await new Promise(r => setTimeout(r, 300));
      const first = [], last = []; document.querySelector(".gx-exit").focus(); window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
      out.shiftTabFromExit = document.activeElement.textContent.trim();
      Gallery.close(); return out;
    });
    t("✕ EXIT (when the flow gives onExit): ≥ 44 × 44 px, ≥ 11 px text, labelled, inside the viewport, not over the seat banner", !!ex.btn && ex.btn.w >= 44 && ex.btn.h >= 44 && ex.btn.font >= 11 && ex.btn.inView && !ex.btn.overSeat && /EXIT/.test(ex.btn.text) && !!ex.btn.label, ex.btn);
    t("Esc and a click on ✕ EXIT each call onExit once, never onBack", ex.afterEsc.exits === 1 && ex.afterEsc.backs === 0 && ex.afterClick.exits === 2 && ex.afterClick.backs === 0, { afterEsc: ex.afterEsc, afterClick: ex.afterClick });
    t("without onExit there is no ✕ EXIT button and Esc is BACK (the gallery works stand-alone)", ex.noBtn === 0 && ex.noExitEsc.backs === 1 && ex.noExitEsc.exits === 2, { noBtn: ex.noBtn, noExitEsc: ex.noExitEsc });
    t("the Tab trap includes ✕ EXIT: Shift+Tab from it wraps to ▶", ex.shiftTabFromExit === "▶", ex.shiftTabFromExit);
    await page.close();
  }

  /* ---------- 4a2. the pick screen's head: every pro's FULL name, never truncated (320, 360, 400 px; with the real flow's ✕ EXIT) ---------- */
  for (const [label, q] of [["no pose", ""], ...(POSE ? [["pose injected", "pose=1"]] : [])]) {
    const rows = [];
    for (const w of [320, 360, 400]) {
      const { page } = await openHarness(browser, s.url, { w, h: w === 400 ? 800 : w === 360 ? 740 : 640, dpr: 1, q });
      const r = await page.evaluate(async () => {
        const out = [], R = e => e.getBoundingClientRect(), hit = (a, b) => !(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5);
        for (const P of ROSTER) {
          Gallery.close(); __openGallery({ surface: "hard", seats: 1, selected: P.id, onExit: () => {} }); await new Promise(r => setTimeout(r, 60));
          const n = document.querySelector(".gx-name"), sub = document.querySelector(".gx-sub"), ex = document.querySelector(".gx-exit"), seat = document.querySelector(".gx-seat"), head = document.querySelector(".gx-head");
          const cs = getComputedStyle(n), lh = parseFloat(cs.lineHeight), nr = R(n);
          out.push({ id: P.id, text: n.textContent, want: GalleryLogic.titleName(P), fitsW: n.scrollWidth <= n.clientWidth, fitsH: n.scrollHeight <= n.clientHeight + 1, ellipsis: cs.textOverflow === "ellipsis" && cs.overflow !== "visible", lines: Math.round((nr.height - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth)) / lh),
            overExit: hit(nr, R(ex)), overSeat: hit(nr, R(seat)), overSub: hit(nr, R(sub)), subFits: sub.scrollWidth <= sub.clientWidth, seatFits: R(seat).right <= innerWidth && R(seat).left >= 0, exitIn: R(ex).right <= innerWidth && R(ex).height >= 44 && R(ex).width >= 44, headIn: R(head).right <= innerWidth + 0.5, nameFont: parseFloat(cs.fontSize), subFont: parseFloat(getComputedStyle(sub).fontSize), headH: Math.round(R(head).height), stageH: Math.round(R(document.querySelector(".gx-cv")).height) });
        }
        Gallery.close(); return out;
      });
      rows.push([w, r]); await page.close();
    }
    for (const [w, r] of rows) {
      const bad = r.filter(x => !(x.text === x.want && x.fitsW && x.fitsH && !x.ellipsis && x.lines <= 2 && !x.overExit && !x.overSeat && !x.overSub && x.subFits && x.seatFits && x.exitIn && x.headIn && x.nameFont >= 11 && x.subFont >= 11));
      t(`pick-screen head @${w} px (${label}): all ${r.length} pros show their FULL name (text = titleName, scrollWidth ≤ clientWidth, no ellipsis, ≤ 2 lines, not under ✕ EXIT, the banner or the sub line; sub line untruncated; ✕ EXIT ≥ 44 px)`, r.length === 22 && bad.length === 0, { widths: w, pros: r.length, bad: bad.map(x => ({ id: x.id, text: x.text, fitsW: x.fitsW, fitsH: x.fitsH, lines: x.lines, overExit: x.overExit, overSeat: x.overSeat, overSub: x.overSub, subFits: x.subFits })), twoLineNames: r.filter(x => x.lines === 2).map(x => x.id).length, headHeightPx: [Math.min(...r.map(x => x.headH)), Math.max(...r.map(x => x.headH))], stageHeightPx: [Math.min(...r.map(x => x.stageH)), Math.max(...r.map(x => x.stageH))] });
    }
  }

  /* ---------- 4b. who has a table is asked of GalleryPose; no stand-in; the card; GalleryData null throws ---------- */
  {
    const { page } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1 });
    const r = await page.evaluate(async () => {
      // TEST SEAM: GalleryPose answers NO_BONE_TABLE for Shelton only (all 22 have a table in the shipped page), so the card path is exercised
      const realPose = window.GalleryPose.pose;
      window.GalleryPose.pose = function (poseId, t, id, t01) { if (id === "shelton") { const e = new Error("test: no table"); e.code = "NO_BONE_TABLE"; throw e; } return realPose.call(this, poseId, t, id, t01); };
      __openGallery({ surface: "hard", seats: 1, selected: "shelton" }); await new Promise(r => setTimeout(r, 900));
      const st = Gallery._state(), np = document.querySelector(".gx-nopose"), cs = getComputedStyle(np);
      const out = { has: st.hasTable.reduce((a, b) => a + b, 0), posed: st.posed, nopose: st.nopose, text: np.textContent, op: cs.opacity, fs: cs.fontSize, rows: st.shown, live: document.querySelector(".gx-sr").textContent, figPaints: Gallery._debug.figurePaints };
      Gallery._step(1); await new Promise(r => setTimeout(r, 40)); out.afterStepOp = getComputedStyle(document.querySelector(".gx-nopose")).opacity;   // fading out as the next card takes over
      Gallery.close(); window.GalleryPose.pose = realPose;
      // a null GalleryData entry throws in open() and leaves nothing behind
      const realGD = window.GalleryData; window.GalleryData = { get: id => (id === "nadal" ? null : { accent: null }) };
      try { __openGallery({ surface: "hard", seats: 1 }); out.nullThrow = "no throw"; } catch (e) { out.nullThrow = e.message; }
      out.afterThrow = { open: Gallery.isOpen(), gx: document.querySelectorAll(".gx, #gx-style").length }; window.GalleryData = realGD;
      return out;
    });
    t("a pro without a bone table (test seam: Shelton) is a card — not posed, no stand-in figure; the other 21 keep theirs", r.has === 21 && r.posed === false, { tables: r.has, figurePaints: r.figPaints });
    t("the card says NO POSE DATA YET (visible, ≥ 11 px), rows still roll in, the live region says it too", r.nopose && r.text === "NO POSE DATA YET" && r.op === "1" && parseFloat(r.fs) >= 11 && r.rows > 0 && /no pose data yet/.test(r.live), { text: r.text, opacity: r.op, fontSize: r.fs, rows: r.rows, live: r.live });
    t("a null GalleryData entry throws a named error in open() and leaves no DOM behind", /^GALLERY: GalleryData has no entry for player nadal/.test(r.nullThrow) && !r.afterThrow.open && r.afterThrow.gx === 0, { thrown: r.nullThrow, after: r.afterThrow });
    await page.close();
  }
  if (POSE) {
    const { page } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1, q: "pose=1" });
    const r = await page.evaluate(async () => {
      const out = {}; __openGallery({ surface: "hard", seats: 1, selected: "sinner" });
      const st0 = Gallery._state(); out.tables = ROSTER.map((p, i) => st0.hasTable[i] ? p.id : null).filter(Boolean);
      await new Promise(r => setTimeout(r, 2500)); const st = Gallery._state(); out.sinner = { posed: st.posed, nopose: st.nopose, u: st.uSel, op: getComputedStyle(document.querySelector(".gx-nopose")).opacity };
      out.figPaints1 = Gallery._debug.figurePaints;
      Gallery._step(1); await new Promise(r => setTimeout(r, 2500)); const s2 = Gallery._state(); out.second = { id: s2.selId, posed: s2.posed, u: s2.uSel };
      Gallery._step(1); await new Promise(r => setTimeout(r, 1200)); const s3 = Gallery._state(); out.third = { id: s3.selId, posed: s3.posed, nopose: s3.nopose, op: getComputedStyle(document.querySelector(".gx-nopose")).opacity };
      out.figPaints3 = Gallery._debug.figurePaints;
      // the table lookup is the only source: make GalleryPose answer "has a table" for one more pro and the card goes away for him
      const real = window.GalleryPose.skeletonOf; window.GalleryPose.skeletonOf = function (id) { return id === "zverev" ? null : real.call(this, id); };
      Gallery.close(); try { __openGallery({ surface: "hard", seats: 1, selected: "zverev" }); out.zverev = "no throw"; Gallery.close(); } catch (e) { out.zverev = e.message; } out.zOpen = Gallery.isOpen(); window.GalleryPose.skeletonOf = real;
      return out;
    });
    t("[pose] all 22 pros have a table (asked of GalleryPose: main's Sinner and Alcaraz + the 20 gallery-only tables)", r.tables.length === 22, r.tables);
    t("[pose] Sinner: figure from the joints (posed, no card, turn finished u = 1024); a figure was painted while he turned", r.sinner.posed && !r.sinner.nopose && r.sinner.u === 1024 && r.sinner.op === "0" && r.figPaints1 > 10, { sinner: r.sinner, figurePaints: r.figPaints1 });
    t("[pose] the next pro (Alcaraz) is posed too and turns to u = 1024; the one after (Zverev, gallery-only table) is posed too, no card", r.second.posed && r.second.u === 1024 && r.third.posed && !r.third.nopose && r.third.op === "0", { second: r.second, third: r.third });
    t("[pose] the card is keyed on the lookup, not a list: when GalleryPose answers for a pro with no skeleton, open() names the missing BodySkeleton data and stays closed (no fallback figure)", /GalleryPose has a bone table for zverev but skeletonOf\("zverev"\) has no radiiM/.test(r.zverev) && !r.zOpen, r.zverev);
  }

  /* ---------- 5. accessibility at 400 px ---------- */
  {
    const { page } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1 });
    await page.evaluate(() => __openGallery({ surface: "hard", seats: 1, selected: "nadal" }));
    const a = await page.evaluate(() => {
      const bt = [...document.querySelectorAll(".gx button")].map(b => { const r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.width), Math.round(r.height)]; });
      const cs = e => getComputedStyle(e);
      return { bt, canvasSelect: cs(document.querySelector(".gx-cv")).userSelect, rootSelect: cs(document.querySelector(".gx")).userSelect, touch: cs(document.querySelector(".gx-cv")).touchAction,
        canvasRole: document.querySelector(".gx-cv").getAttribute("role"), label: document.querySelector(".gx-cv").getAttribute("aria-label"), live: document.querySelector(".gx-sr").textContent, tab: document.querySelector(".gx-cv").tabIndex, dialog: document.querySelector(".gx").getAttribute("role"),
        scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
    });
    t("touch targets ≥ 44×44 px at 400 px (Back, ◀, PICK, ▶)", a.bt.length === 4 && a.bt.every(b => b[1] >= 44 && b[2] >= 44), a.bt);
    t("user-select: none on the canvas and the scene; touch-action none on the canvas", a.canvasSelect === "none" && a.rootSelect === "none" && a.touch === "none", { canvas: a.canvasSelect, root: a.rootSelect, touch: a.touch });
    t("announces the pick in an aria-live region; canvas is focusable with a label", /Rafael Nadal, \d+ of 22, left-handed/.test(a.live) && a.tab === 0 && /arrows/.test(a.label) && a.dialog === "dialog", { live: a.live });
    t("no horizontal overflow at 400 px", a.scrollW <= a.innerW, { scrollW: a.scrollW, innerW: a.innerW });
    // type sizes: every element with text in the DOM, and every canvas font the scene sets
    const ty = await page.evaluate(async () => {
      const fonts = []; const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "font");
      Object.defineProperty(CanvasRenderingContext2D.prototype, "font", { configurable: true, get() { return d.get.call(this); }, set(v) { fonts.push(String(v)); d.set.call(this, v); } });
      Gallery.close(); __openGallery({ surface: "hard", seats: 2, selected: "sinner" }); await new Promise(r => setTimeout(r, 600)); document.querySelector(".gx-pickbtn, .gx-pick").click(); await new Promise(r => setTimeout(r, 300));
      const small = [], seen = []; for (const e of document.querySelectorAll(".gx *")) { const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!own) continue; const px = parseFloat(getComputedStyle(e).fontSize); seen.push(px); if (px < 11) small.push([e.className || e.tagName, px]); }
      const pr = document.querySelector(".gx-portrait").getBoundingClientRect();
      const right = [...document.querySelectorAll(".gx-head > *, .gx-tile, .gx-skill, .gx-btn")].map(e => Math.round(e.getBoundingClientRect().right));
      Object.defineProperty(CanvasRenderingContext2D.prototype, "font", d);
      return { small, minPx: Math.min(...seen), n: seen.length, fonts, portrait: [Math.round(pr.width), Math.round(pr.height)], maxRight: Math.max(...right), innerW: innerWidth };
    });
    const canvasPx = ty.fonts.map(f => parseFloat((f.match(/(\d+(?:\.\d+)?)px/) || [0, 0])[1]));
    t("nothing under 11 px at 400 px wide: every DOM text element and every canvas font (the P1 badge)", ty.small.length === 0 && ty.minPx >= 11 && canvasPx.length > 0 && canvasPx.every(x => x >= 11), { minDomPx: ty.minPx, textElements: ty.n, small: ty.small, canvasFonts: ty.fonts });
    t("the portrait is larger than 72 CSS px (96×96) and nothing is cut off at the right edge at 400 px", ty.portrait[0] > 72 && ty.portrait[1] > 72 && ty.maxRight <= ty.innerW, { portrait: ty.portrait, maxRight: ty.maxRight });
    await page.evaluate(() => { Gallery.close(); __openGallery({ surface: "hard", seats: 1, selected: "nadal" }); });
    const order = []; for (let i = 0; i < 6; i++) { order.push(await page.evaluate(() => { const e = document.activeElement; return (e.classList.contains("gx-cv") ? "canvas" : e.textContent.trim()); })); await page.keyboard.press("Tab"); }
    const rev = []; for (let i = 0; i < 2; i++) { await page.keyboard.down("Shift"); await page.keyboard.press("Tab"); await page.keyboard.up("Shift"); rev.push(await page.evaluate(() => { const e = document.activeElement; return e.classList.contains("gx-cv") ? "canvas" : e.textContent.trim(); })); }
    t("keyboard-only: Tab order canvas → BACK → ◀ → PICK → ▶ → canvas (wraps inside the modal scene); Shift+Tab goes back round", order.join("|") === "canvas|BACK|◀|PICK|▶|canvas" && rev.join("|") === "canvas|▶", { forward: order, reverse: rev });
    await page.evaluate(() => document.querySelector(".gx-cv").focus()); await page.keyboard.press("Tab");   // keyboard focus → :focus-visible
    const ring = await page.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e); return { on: e.textContent.trim(), w: c.outlineWidth, style: c.outlineStyle }; });
    await page.evaluate(() => document.querySelector(".gx-cv").focus()); await page.keyboard.press("ArrowRight");
    const cring = await page.evaluate(() => { const c = getComputedStyle(document.querySelector(".gx-cv")); return { w: c.outlineWidth, style: c.outlineStyle, matches: document.querySelector(".gx-cv").matches(":focus-visible") }; });
    t("visible focus ring: 3 px outline on a keyboard-focused button and on the canvas", ring.style === "solid" && ring.w === "3px" && cring.style === "solid" && cring.w === "3px", { button: ring, canvas: cring });
    // Enter on a focused button activates the button, not a pick of the carousel
    await page.evaluate(() => { window.__backs = 0; window.__picks.length = 0; document.querySelector(".gx-btn").focus(); });
    await page.keyboard.press("Enter"); const ent = await page.evaluate(() => ({ backs: window.__backs || 0, picks: window.__picks.length }));
    t("Enter on the focused BACK button leaves (button wins over carousel pick)", ent.backs === 1 && ent.picks === 0, ent);
    await page.evaluate(() => Gallery.close()); await page.close();
  }

  /* ---------- 6. reduced motion: no turn, no snap travel, rows at once ---------- */
  {
    const { page } = await openHarness(browser, s.url, { w: 400, h: 800, dpr: 1, reduce: true });
    await page.evaluate(() => __openGallery({ surface: "hard", seats: 1, selected: "sinner" })); await sleep(120);
    await page.keyboard.press("ArrowRight"); const a = await page.evaluate("Gallery._state()"); await sleep(120); const b = await page.evaluate("Gallery._state()");
    t("prefers-reduced-motion: the snap is instant (no spring), no turn, every stat row is shown at once", a.anim === false && a.pos === a.target && b.shown === b.rows && (!b.posed || b.uSel === 1024), { anim: a.anim, posed: b.posed, u: b.uSel, shown: b.shown, rows: b.rows });
    await page.evaluate(() => Gallery.close()); await page.close();
  }

  /* ---------- 7. the REAL game page: the panel's TOP / ACCEL / REACH are the game's own BODY values (skill-adjusted), not bodyStats ---------- */
  {
    const page = await browser.newPage(), errors = []; page.on("pageerror", e => { if (!/StartFlow is not defined/.test(String(e))) errors.push(String(e)); });
    await page.setViewport({ width: 400, height: 800, deviceScaleFactor: 1 });
    await page.goto(s.url + "/index.html", { waitUntil: "load" });
    await page.waitForFunction("window.StartFlow && StartFlow.isOpen()", { timeout: 30000 });
    const r = await page.evaluate(async () => {
      const out = { rows: [], bad: [], fns: typeof window.bodyFor, same: null };
      const tiles = () => [...document.querySelectorAll(".gx-tile b")].map(e => e.textContent);
      const panel = id => { Gallery.close(); Gallery.open({ venue: "us-open", seats: 1, selected: id, onPick() {}, onBack() {} }); const t = tiles(); Gallery.close(); return { reach: t[2], top: t[4], accel: t[5] }; };
      const f = (v, d) => (typeof v === "number" && isFinite(v) ? v.toFixed(d) : "—");
      for (const P of ROSTER) {
        const other = ROSTER.find(r => r.id !== P.id).id;
        choosePlayers(P.id, "hard", other);   // the game's own path: BODY = PLAYERS.map(bodyFor)
        const g = BODY[0], bo = bodyStats(P), pn = panel(P.id);
        const row = { id: P.id, rated: !!PLAYER_SKILLS[P.id], game: { top: f(g.top, 1), accel: f(g.accel, 1), reach: f(g.reach, 2), topRaw: g.top, accelRaw: g.accel }, panel: pn, bodyOnly: { top: f(bo.top, 1), accel: f(bo.accel, 1) } };
        out.rows.push(row);
        if (pn.top !== row.game.top || pn.accel !== row.game.accel || pn.reach !== row.game.reach) out.bad.push(P.id + " panel " + JSON.stringify(pn) + " ≠ game " + JSON.stringify(row.game));
      }
      // the same function: the game's BODY entry is bodyFor's answer, and bodyFor is applySkills(bodyStats, getSkills)
      const S0 = ROSTER[0]; choosePlayers(S0.id, "hard", ROSTER[1].id);
      out.same = JSON.stringify(BODY[0]) === JSON.stringify(withPower(applySkills(bodyStats(S0), getSkills(S0.id)))) && JSON.stringify(bodyFor(S0)) === JSON.stringify(BODY[0]);
      // (a) a skill-adjusted input changes the panel: Sinner's saved Speed skill 20 (real profile storage, read by getSkills) → TOP follows in the panel AND in BODY
      const before = panel("sinner"), prof = localStorage.getItem("tennis101.profile");
      localStorage.setItem("tennis101.profile", JSON.stringify({ players: { sinner: { skills: { speed: 20 } } } }));
      const viaSkill = panel("sinner"); choosePlayers("sinner", "hard", "alcaraz"); const gameSkill = f(BODY[0].top, 1);
      if (prof == null) localStorage.removeItem("tennis101.profile"); else localStorage.setItem("tennis101.profile", prof);
      // (b) a patched applySkills (the place MOVE_PACE will land) changes the panel
      const real = window.applySkills; window.applySkills = (b, sk) => { const o = real(b, sk); return { ...o, top: o.top * 2, accel: o.accel * 3 }; };
      const patched = panel("sinner"); window.applySkills = real;
      const after = panel("sinner");
      out.change = { before, viaSkill, gameSkill, patched, after };
      // (c) no applySkills / bodyFor result → dashes, not bodyStats
      const bf = window.bodyFor; window.bodyFor = () => { throw new Error("no skill-adjusted body"); }; const none = panel("sinner"); window.bodyFor = bf; out.none = none;
      out.names = { sinner: out.rows.find(x => x.id === "sinner"), alcaraz: out.rows.find(x => x.id === "alcaraz") };
      return out;
    });
    t("REAL game page: bodyFor is the one function (BODY entry = applySkills(bodyStats, getSkills))", r.fns === "function" && r.same === true, { fn: r.fns, same: r.same });
    t("REAL game page: all 22 pros, panel TOP / ACCEL / REACH (as displayed) equal the in-game BODY values formatted the same way", r.rows.length === 22 && r.bad.length === 0, r.bad.slice(0, 5));
    const sn = r.names.sinner, al = r.names.alcaraz;
    t("named cases: Sinner and Alcaraz show their in-game TOP / ACCEL (displayed 1 decimal), and Alcaraz ranks above Sinner on TOP as in the game (the old panel had it the other way)", sn && al && sn.panel.top === sn.game.top && al.panel.top === al.game.top && sn.game.top !== sn.bodyOnly.top && parseFloat(al.panel.top) > parseFloat(sn.panel.top) && parseFloat(al.game.topRaw) > parseFloat(sn.game.topRaw), { sinner: sn, alcaraz: al });
    t("the panel is not a body-only copy: Sinner's Speed skill → 20 moves panel TOP and BODY alike; a patched applySkills moves the panel; then both restore", r.change.viaSkill.top !== r.change.before.top && r.change.viaSkill.top === r.change.gameSkill && r.change.patched.top !== r.change.before.top && r.change.patched.accel !== r.change.before.accel && r.change.after.top === r.change.before.top, r.change);
    t("no skill-adjusted body for a pro (bodyFor throws) → REACH / TOP / ACCEL show \"—\", never the bodyStats numbers", r.none.reach === "—" && r.none.top === "—" && r.none.accel === "—", r.none);
    t("no page error in the real-page panel checks", errors.length === 0, errors);
    writeFileSync("/workspace/out/locker-build/panel-vs-game.json", JSON.stringify({ rows: r.rows, change: r.change }, null, 1));
    await page.close();
  }
} finally { await browser.close(); await s.close(); }
const pass = results.filter(r => r.ok).length; console.log(`\nBROWSER TESTS: ${pass}/${results.length} passed`);
writeFileSync(process.argv[2] || "/workspace/out/locker-build/browser-results.json", JSON.stringify({ machine: m0, pass, total: results.length, results }, null, 1));
process.exit(pass === results.length ? 0 : 1);

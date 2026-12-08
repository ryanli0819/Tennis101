// Gallery scene perf: fps, figure paints and per-frame allocations (heap sampling), headless Chrome, machine as it is (load recorded).
// Run: node tests/gallery/perf.mjs [outDir]       (one browser at a time, closed at the end; G5 gate first)
import { serve, launch, openHarness, sleep, gate, machine } from "./lib.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
const MODE = process.env.PERF_MODE || "cards";   // cards: stub GalleryPose, every pro is a card; posed: the real GalleryPose, stepping Sinner <-> Alcaraz so a posed pro turns on every step (worst case; RESELECT = stay keeps a turned pro turned, so resetTurns() puts everyone back on his back before each step)
const Q = MODE === "posed" ? "pose=1" : "";
const OUT = process.argv[2] || "/workspace/out/locker-build/perf"; mkdirSync(OUT, { recursive: true });
const CONFIGS = [{ name: "400x800@dpr2", w: 400, h: 800, dpr: 2 }, { name: "1280x720@dpr1", w: 1280, h: 720, dpr: 1 }];
const WARM = 30, WARM_LATE = Number(process.env.WARM_LATE ?? 1800), KEPT = 600, REPEATS = Number(process.env.FPS_RUNS ?? 3), ALLOC_RUNS = Number(process.env.ALLOC_RUNS ?? 2), LATE_RUNS = Number(process.env.LATE_RUNS ?? 1), STEP_MS = 650;   // WARM = 30 per ORDERS 2.1 item 10; the LATE runs sample after V8 has tiered the per-frame code up
const pct = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.max(0, Math.ceil(p * b.length) - 1))]; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
async function waitGate() { for (let i = 0; i < 90; i++) { try { return gate(); } catch (e) { await sleep(5000); } } return gate(); }   // G5: wait (up to 7.5 min) for load <= 8 before each page, never run through it
const g0 = await waitGate(), s = await serve(), browser = await launch(), result = { mode: MODE, when: new Date().toISOString(), chrome: await browser.version(), gate: g0, runs: [] };

// in page: start the gallery, auto-step every STEP_MS so it is always animating (snap 0.4 s + turn 0.9 s restart on each step), wrap rAF to time every callback.
const SETUP = `(STEP_MS, wrap) => {   // wrap = time every rAF callback (fps runs); the allocation runs use NO wrapper, so what is measured is the scene alone
  window.__work = []; window.__ts = [];
  const RAF = window.requestAnimationFrame;
  if (wrap) window.requestAnimationFrame = function (cb) { return RAF.call(window, now => { const t0 = performance.now(); cb(now); window.__work.push(performance.now() - t0); window.__ts.push(now); }); };
  __openGallery({ venue: "us-open", seats: 1, selected: "sinner" });
  Gallery._debug.maxFigures = 0;
  window.__dir = -1; window.__timer = setInterval(() => { ${MODE === "posed" ? "Gallery._debug.resetTurns(); " : ""}Gallery._step(${MODE === "posed" ? "window.__dir = -window.__dir" : 1}); }, STEP_MS);
}`;
const frames = page => page.evaluate("Gallery._debug.frames");
async function waitFrames(page, n) { const t = Date.now() + 60000; while (Date.now() < t) { if (await frames(page) >= n) return; await sleep(40); } throw new Error("timeout waiting for frames"); }

try {
  for (const cfg of CONFIGS) {
    const rec = { cfg, fps: [], alloc: [] };
    for (let rep = 0; rep < REPEATS; rep++) {                         // --- fps / frame time, no profiler attached
      await waitGate(); const { page, errors } = await openHarness(browser, s.url, { w: cfg.w, h: cfg.h, dpr: cfg.dpr, q: Q });
      await page.evaluate(`(${SETUP})(${STEP_MS}, true)`); await waitFrames(page, WARM + KEPT + 5);
      const d = await page.evaluate(() => ({ work: window.__work.slice(), ts: window.__ts.slice(), figs: Gallery._debug.maxFigures, paints: Gallery._debug.paints, frames: Gallery._debug.frames, dpr: devicePixelRatio, cv: [document.querySelector(".gx-cv").width, document.querySelector(".gx-cv").height] }));
      await page.evaluate(() => { clearInterval(window.__timer); Gallery.close(); }); await page.close();
      const work = d.work.slice(WARM, WARM + KEPT), iv = []; for (let i = WARM + 1; i < WARM + KEPT; i++) iv.push(d.ts[i] - d.ts[i - 1]);
      rec.fps.push({ fpsAvg: 1000 / mean(iv), intervalP95ms: pct(iv, 0.95), intervalMaxMs: Math.max(...iv), jsMeanMs: mean(work), jsP95Ms: pct(work, 0.95), jsMaxMs: Math.max(...work), maxFigurePaintsPerFrame: d.figs, canvasPx: d.cv, errors: errors.filter(e => !/404/.test(e)) });
    }
    console.log(cfg.name, "FPS", JSON.stringify(rec.fps.map(f => ({ fps: +f.fpsAvg.toFixed(1), p95: +f.intervalP95ms.toFixed(2), js: +f.jsMeanMs.toFixed(2), figs: f.maxFigurePaintsPerFrame }))));
    for (let rep = 0; rep < ALLOC_RUNS + LATE_RUNS; rep++) {                      // --- allocations: heap sampling over KEPT frames after the warm-up frames, attributed by function
      const late = rep >= ALLOC_RUNS, warm = late ? WARM_LATE : WARM;
      await waitGate(); const { page } = await openHarness(browser, s.url, { w: cfg.w, h: cfg.h, dpr: cfg.dpr, q: Q });
      await page.evaluate(`(${SETUP})(${STEP_MS}, false)`); await waitFrames(page, warm);
      const cdp = await page.createCDPSession(); await cdp.send("HeapProfiler.enable");
      await cdp.send("HeapProfiler.collectGarbage"); const f0 = await frames(page), sel0 = await page.evaluate("Gallery._state().target");
      await cdp.send("HeapProfiler.startSampling", { samplingInterval: 256, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
      await waitFrames(page, f0 + KEPT);
      const { profile } = await cdp.send("HeapProfiler.stopSampling"); const f1 = await frames(page), sel1 = await page.evaluate("Gallery._state().target");
      await page.evaluate(() => { clearInterval(window.__timer); Gallery.close(); }); await page.close();
      const byFn = {}, byLine = {}; let inFrame = 0, gal = 0, total = 0;
      (function walk(n, inF) {
        const cf = n.callFrame, isG = /gallery\.js/.test(cf.url), nowIn = inF || (isG && cf.functionName === "frame");
        total += n.selfSize; if (isG) { gal += n.selfSize; byFn[cf.functionName || "(anon)"] = (byFn[cf.functionName || "(anon)"] || 0) + n.selfSize; if (nowIn) inFrame += n.selfSize; }
        if (nowIn && n.selfSize) { const k = (cf.functionName || "(anon)") + " @" + (cf.url.split("/").pop() || "native") + ":" + (cf.lineNumber + 1); byLine[k] = (byLine[k] || 0) + n.selfSize; }
        for (const c of n.children) walk(c, nowIn);
      })(profile.head, false);
      rec.alloc.push({ afterFrames: warm, framesSampled: f1 - f0, selectionChanges: sel1 - sel0, samplingIntervalBytes: 256, bytesInFrameSubtree: inFrame, bytesInGalleryJsTotal: gal, bytesByFunction: byFn, bytesInFrameSubtreeByFunctionAndLine: byLine, mode: MODE, bytesAllPageJs: total });
      console.log(cfg.name, "ALLOC after", warm, "frames:", rec.alloc.at(-1).bytesInFrameSubtree, "B in frame() over", rec.alloc.at(-1).framesSampled, "frames", JSON.stringify(rec.alloc.at(-1).bytesInFrameSubtreeByFunctionAndLine));
    }
    result.runs.push(rec);
  }
} finally { await browser.close(); await s.close(); }
result.machineEnd = machine();
writeFileSync(OUT + "/perf.json", JSON.stringify(result, null, 1));
for (const r of result.runs) {
  console.log("== " + r.cfg.name);
  r.fps.forEach((x, i) => console.log(`  fps run ${i + 1}: avg ${x.fpsAvg.toFixed(1)} fps, interval p95 ${x.intervalP95ms.toFixed(1)} ms, max ${x.intervalMaxMs.toFixed(1)} ms | frame JS mean ${x.jsMeanMs.toFixed(3)} ms p95 ${x.jsP95Ms.toFixed(3)} max ${x.jsMaxMs.toFixed(2)} | max figure paints/frame ${x.maxFigurePaintsPerFrame} | canvas ${x.canvasPx}`));
  r.alloc.forEach((x, i) => console.log(`  alloc run ${i + 1} (after ${x.afterFrames} frames): ${x.framesSampled} frames, ${x.selectionChanges} selection changes; bytes in frame() subtree ${x.bytesInFrameSubtree}; gallery.js total ${x.bytesInGalleryJsTotal} ${JSON.stringify(x.bytesByFunction)}`));
}
console.log("machine start", JSON.stringify(g0), "end", JSON.stringify(result.machineEnd));

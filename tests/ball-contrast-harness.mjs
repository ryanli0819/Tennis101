#!/usr/bin/env node
// Ball-vs-court contrast harness (HQ-20261129-006, Court & Venue Designer).
// Contrast is the WCAG 2.1 ratio from relative luminance (SOURCED: WCAG 2.1
// SC 1.4.11, 3:1 for non-text graphics). Ratio = (Llighter+0.05)/(Ldarker+0.05).
//
// Does not change the grass palette or the ball draw (GP owns the ball).
// Runnable against any tip: serves that tip with python3 http.server and
// drives headless Chrome through playwright-core.
//
// Usage:
//   node tests/ball-contrast-harness.mjs --root <tip-dir> --out <evidence-dir> --label <commit>
//   node tests/ball-contrast-harness.mjs --url http://127.0.0.1:PORT/index.html --out <dir> --label <id>
//   Optional: --port 18701  --headed  --hold 20  --only grass:broadcast:400x800:near
//   Playwright / pngjs: set PLAYWRIGHT_CORE / PNGJS, or install next to the
//   script, or (on this box) leave the defaults pointing at /workspace/cvd-tools.
//
// Pose is GAME-DESIGN and deterministic: see POSE below. Sizes and cameras
// follow the task brief. Annulus and radius are in the final canvas (device)
// pixels, which is what is on screen at DPR 1; design-px radius from
// ballRadiusPx is also recorded so item 4 (radius equals main) can be asserted.

import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { createWriteStream } from "node:fs";

const args = parseArgs(process.argv.slice(2));
const OUT = args.out;
if (!OUT) fail("need --out <dir>");
fs.mkdirSync(path.join(OUT, "crops"), { recursive: true });
fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });

const POSE = {
  x: 2.0,                 // metres, inside the singles, off the centre mark and sidelines
  insetFromBaselineM: 1.5,  // 1.2 m put the near shadow on the worn baseline patch
  z: 0.80,                // metres: high enough that the shadow is not under the ball
  opponentX: -3.2,
  label: "GAME-DESIGN test pose",
};
// Worn-tan cells (GAME-DESIGN). The official 12 grass cells stay on mown court
// (POSE above). Worn fill is the baseline trapezoid |y| 10.9–13.2 m, x ±2.2–2.6.
// A 0.4 m inset with z = 0.80 still projects the airborne ball onto mown grass
// (WF review MEASURED). A low z at the same 0.4 m inset keeps the disc and the
// 2–6 device-px annulus on tan (100% of annulus pixels at 1280×800). z = 0.12
// leaves a small shadow offset so the shadow is not under the ball.
const WORN_POSE = {
  x: 2.0,
  insetFromBaselineM: 0.4,
  z: 0.12,
  opponentX: -3.2,
  label: "GAME-DESIGN worn-patch pose",
};
const SIZES = [[400, 800], [667, 375], [1280, 800]];
const SURFACES = ["grass", "clay", "hard"];
const CAMS = ["broadcast", "serve"];
const PLACES = ["near", "far"];
const CORE_FRAC = 0.65;   // skip the antialiased rim / fuzz halo when the disc is large enough
const TINY_R_DEV = 3;     // below this, take the whole disc as core
const ANN_IN = 2, ANN_OUT = 6;
const LINE_T = 225;       // line-white: R,G,B > 225 (same idea as the 003 line masks)
const CROP_SCALE = 8;
const WCAG = "WCAG 2.1 relative luminance and contrast ratio (L1+0.05)/(L2+0.05); SC 1.4.11 3:1 for non-text graphics";

const { chromium } = loadModule("playwright-core", process.env.PLAYWRIGHT_CORE, "/workspace/cvd-tools/node_modules/playwright-core");
const { PNG } = loadModule("pngjs", process.env.PNGJS, "/workspace/cvd-tools/node_modules/pngjs");

const cells = planCells(args.only);
if (!cells.length) fail("no cells match --only " + args.only);

const { url, stopServer } = await startOrUseServer(args);
const log = makeLog(args.log);
log(`harness start label=${args.label || ""} cells=${cells.length} url=${url} headed=${!!args.headed}`);

const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/google-chrome",
  headless: args.headed ? false : true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-crash-restore-bubble"],
});

const results = [];
try {
  for (const cell of cells) {
    const r = await withRetry(() => captureCell(browser, url, cell, args.headed), 3, log, cell);
    writePng(path.join(OUT, "frames", r.id + ".png"), r.png);
    writePng(path.join(OUT, "crops", r.id + "@8x.png"), r.crop);
    const rec = {
      id: r.id,
      surface: cell.surface, cam: cell.cam, W: cell.W, H: cell.H, dpr: 1, place: cell.place,
      radiusPx: r.radiusPx,
      ball: r.ball,
      shadow: r.shadow,
      pose: r.pose,
      buf: r.buf,
      crop: "crops/" + r.id + "@8x.png",
      frame: "frames/" + r.id + ".png",
      pageErrors: r.pageErrors,
    };
    results.push(rec);
    const b = r.ball.ratioMedian, s = r.shadow.ratioMedian;
    log(`${r.id}  ballMedian=${fmt(b)}  shadowMedian=${fmt(s)}  rDes=${fmt(r.radiusPx.design, 3)}  rDev=${fmt(r.radiusPx.device, 3)}  coreN=${r.ball.core.n}  annN=${r.ball.annulus.n}  lineEx=${r.ball.annulus.nExcludedLine}  shEx=${r.ball.annulus.nExcludedShadow}  errs=${r.pageErrors.length}`);
  }
} finally {
  if (!args.hold) await browser.close();
  else {
    log(`holding browser ${args.hold}s`);
    await sleep(Number(args.hold) * 1000);
    await browser.close();
  }
  if (stopServer) await stopServer();
}

const table = {
  task: "HQ-20261129-006",
  kind: "before",
  label: args.label || "",
  url,
  measuredAtET: nowET(),
  sourced: { contrast: WCAG, ballR: "ITF Rules of Tennis 2026 Appendix I, 6.54–6.86 cm diameter; game BALL_R = 0.0335 m" },
  pose: POSE,
  wornPose: WORN_POSE,
  primaryRatio: "medianLuminance (core vs 2–6 px court annulus). Also mean, and worst core-pixel vs annulus median.",
  units: "Annulus and on-screen radius are device (canvas) pixels at DPR 1. design radius is ballRadiusPx in buffer pixels.",
  core: "Pixels inside 0.65 of the projected disc, or the whole disc when device radius < 3 px (tiny far balls).",
  cells: results,
  summary: summarise(results),
};
fs.writeFileSync(path.join(OUT, "table.json"), JSON.stringify(table, null, 2));
writeSummaryText(path.join(OUT, "summary.txt"), table);
log(`wrote ${path.join(OUT, "table.json")}  grass below 3:1: ${table.summary.grassBelow3.join(",") || "(none)"}`);
log("harness done");

async function withRetry(fn, tries, log, cell) {
  let last;
  for (let i = 1; i <= tries; i++) {
    try { return await fn(); }
    catch (e) {
      last = e;
      log(`retry ${i}/${tries} ${cell.surface}-${cell.cam}-${cell.W}x${cell.H}-${cell.place}: ${e && e.message || e}`);
      await sleep(1500);
    }
  }
  throw last;
}

// ---------- capture ----------
async function captureCell(browser, url, cell, headed) {
  const context = await browser.newContext({
    viewport: { width: cell.W, height: cell.H },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errs = [];
  page.on("pageerror", e => errs.push(String(e.message || e)));
  await page.goto(url, { waitUntil: "load", timeout: 90000 });
  await page.waitForFunction(() => typeof startMatch === "function" && window.StartFlow, { timeout: 20000 });
  const meta = await page.evaluate(async ({ cell, POSE, WORN_POSE }) => {
    if (window.StartFlow && window.StartFlow.close) window.StartFlow.close();
    window.adaptFps = function () {};
    fpsTier = 60;
    startMatch({ bestOf: 3, tbTo: 7, surface: cell.surface, venue: WalkOnData.venueFor(cell.surface)[0], playerId: "alcaraz", firstServer: "1" });
    walkOn.skip();                                       // the walk-on plays first since Dec 7; this harness measures the match court
    if (typeof cancelServe === "function") cancelServe();
    rally = null;
    paused = true;
    if (typeof pauseEl !== "undefined" && pauseEl) pauseEl.hidden = true;
    for (const id of ["toast", "ready", "scorebug", "camTag", "stick", "result"]) {
      const el = document.getElementById(id); if (el) el.hidden = true;
    }
    pos[0].x = 0; pos[0].y = -COURT.L; pos[0].moving = false;
    pos[1].x = POSE.opponentX; pos[1].y = COURT.L; pos[1].moving = false;
    const worn = String(cell.place).startsWith("worn");
    const P = worn ? WORN_POSE : POSE;
    const end = cell.place.endsWith("far") || cell.place === "far";
    const y = end ? COURT.L - P.insetFromBaselineM : -COURT.L + P.insetFromBaselineM;
    ball = { x: P.x, y, z: P.z, vx: 0, vy: 0, vz: 0, _trail: [] };
    clock = 0; gameT = 0;
    camMode = cell.cam;
    const t = CAMS[cell.cam]();
    CAM_BACK = t.back; CAM_H = t.h; CAM_X = t.x; HZ = horizonFor(t);
    resize();
    lastDraw = 0;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    const p = proj(ball.x, ball.y, ball.z), r = ballRadiusPx(p, ball.y);
    const d = LIGHT().shadows[0];
    const sx = ball.x + d.x * ball.z, sy = ball.y + d.y * ball.z;
    const g = proj(sx, sy), sr = ballRadiusPx(g, ball.y);
    const c = document.querySelector("canvas");
    const withLines = c.toDataURL("image/png");
    if (!window.__origLine) window.__origLine = line;
    window.line = function () {};
    lastDraw = 0;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    const noLines = c.toDataURL("image/png");
    window.line = window.__origLine;
    lastDraw = 0;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return {
      url: withLines,
      noLines,
      cw: c.width, ch: c.height, BW, BH, PX, AS, dpr, fpsTier, camMode,
      surface: cfg.surface,
      ball: {
        x: ball.x, y: ball.y, z: ball.z,
        proj: { x: p.x, y: p.y, s: p.s },
        cx: q(p.x), cy: q(p.y), r,
        rUnboosted: ballRadiusPx(p),
        boost: ballBoost(ball.y),
      },
      shadow: {
        sx, sy,
        light: { x: d.x, y: d.y, a: d.a },
        proj: { x: g.x, y: g.y, s: g.s },
        cx: q(g.x), cy: q(g.y), r: sr, ry: sr * 0.42,
      },
      court: { L: COURT.L, SGL: COURT.SGL, DBL: COURT.DBL },
      stand: LIGHT().stand || null,
    };
  }, { cell, POSE, WORN_POSE });
  await context.close();
  const png = PNG.sync.read(Buffer.from(meta.url.split(",")[1], "base64"));
  const noLines = PNG.sync.read(Buffer.from(meta.noLines.split(",")[1], "base64"));
  if (png.width !== meta.cw || png.height !== meta.ch)
    log(`warn: png size ${png.width}x${png.height} != canvas ${meta.cw}x${meta.ch}`);
  const lineMask = diffMask(png, noLines, 12);
  const sx = meta.cw / meta.BW, sy = meta.ch / meta.BH;
  const ballDev = { cx: meta.ball.cx * sx, cy: meta.ball.cy * sy, rx: meta.ball.r * sx, ry: meta.ball.r * sy };
  const shDev = { cx: meta.shadow.cx * sx, cy: meta.shadow.cy * sy, rx: meta.shadow.r * sx, ry: meta.shadow.ry * sy };
  const ballM = measure(png, ballDev, shDev, "ball", lineMask);
  const shM = measure(png, shDev, ballDev, "shadow", lineMask);
  const crop = makeCrop(png, ballDev, shDev);
  const id = `${cell.surface}-${cell.cam}-${cell.W}x${cell.H}-dpr1-${cell.place}`;
  return {
    id, png, crop, pageErrors: errs,
    radiusPx: {
      design: meta.ball.r,
      designUnboosted: meta.ball.rUnboosted,
      boost: meta.ball.boost,
      device: (ballDev.rx + ballDev.ry) / 2,
      deviceX: ballDev.rx,
      deviceY: ballDev.ry,
    },
    ball: ballM,
    shadow: shM,
    pose: { ball: meta.ball, shadow: meta.shadow, stand: meta.stand, court: meta.court, camMode: meta.camMode },
    buf: { BW: meta.BW, BH: meta.BH, PX: meta.PX, AS: meta.AS, cw: meta.cw, ch: meta.ch, fpsTier: meta.fpsTier, scaleX: sx, scaleY: sy },
  };
}

// ---------- photometry ----------
function srgbToLin(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function lum(r, g, b) { return 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b); }
function contrast(L1, L2) {
  const a = Math.max(L1, L2), b = Math.min(L1, L2);
  return (a + 0.05) / (b + 0.05);
}
function median(arr) {
  if (!arr.length) return NaN;
  const s = arr.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : 0.5 * (s[m - 1] + s[m]);
}
function mean(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN; }
function meanRGB(pixels) {
  if (!pixels.length) return [NaN, NaN, NaN];
  const s = [0, 0, 0];
  for (const p of pixels) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }
  return s.map(v => +((v / pixels.length).toFixed(2)));
}

function ellNorm(x, y, e) {
  return Math.hypot((x + 0.5 - e.cx) / e.rx, (y + 0.5 - e.cy) / e.ry);
}
function outsidePx(x, y, e) {
  const n = ellNorm(x, y, e);
  const rMean = (e.rx + e.ry) / 2;
  return (n - 1) * rMean;
}

function diffMask(a, b, tol) {
  const n = a.width * a.height, mask = new Uint8Array(n);
  const A = a.data, B = b.data;
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    if (Math.abs(A[p] - B[p]) > tol || Math.abs(A[p + 1] - B[p + 1]) > tol || Math.abs(A[p + 2] - B[p + 2]) > tol)
      mask[i] = 1;
  }
  return mask;
}

function measure(png, self, other, kind, lineMask) {
  const rMean = (self.rx + self.ry) / 2;
  const tiny = rMean < TINY_R_DEV;
  const coreLim = tiny ? 1.0 : CORE_FRAC;
  const core = [], ann = [];
  let nExcludedLine = 0, nExcludedOther = 0, nAnnRaw = 0, nCoreRaw = 0;
  const W = png.width, H = png.height, data = png.data;
  const x0 = Math.max(0, Math.floor(Math.min(self.cx - self.rx - ANN_OUT - 1, other.cx - other.rx - 1)));
  const y0 = Math.max(0, Math.floor(Math.min(self.cy - self.ry - ANN_OUT - 1, other.cy - other.ry - 1)));
  const x1 = Math.min(W - 1, Math.ceil(Math.max(self.cx + self.rx + ANN_OUT + 1, other.cx + other.rx + 1)));
  const y1 = Math.min(H - 1, Math.ceil(Math.max(self.cy + self.ry + ANN_OUT + 1, other.cy + other.ry + 1)));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = (y * W + x) << 2;
    const rgb = [data[i], data[i + 1], data[i + 2]];
    const n = ellNorm(x, y, self);
    if (n <= coreLim) {
      nCoreRaw++;
      core.push({ rgb, L: lum(...rgb) });
      continue;
    }
    const out = outsidePx(x, y, self);
    if (out >= ANN_IN && out <= ANN_OUT) {
      nAnnRaw++;
      const line = (lineMask && lineMask[y * W + x]) || (rgb[0] > LINE_T && rgb[1] > LINE_T && rgb[2] > LINE_T);
      const hitOther = ellNorm(x, y, other) <= 1.05;
      if (line) { nExcludedLine++; continue; }
      if (hitOther) { nExcludedOther++; continue; }
      ann.push({ rgb, L: lum(...rgb) });
    }
  }
  const coreL = core.map(p => p.L), annL = ann.map(p => p.L);
  const medC = median(coreL), medA = median(annL);
  const meanC = mean(coreL), meanA = mean(annL);
  const worst = coreL.length && !Number.isNaN(medA)
    ? Math.min(...coreL.map(L => contrast(L, medA)))
    : NaN;
  return {
    ratioMedian: num(contrast(medC, medA)),
    ratioMean: num(contrast(meanC, meanA)),
    ratioWorstVsAnnulusMedian: num(worst),
    tiny,
    core: {
      n: core.length, nRaw: nCoreRaw, frac: coreLim,
      medianL: num(medC), meanL: num(meanC),
      Lmin: num(coreL.length ? Math.min(...coreL) : NaN),
      Lmax: num(coreL.length ? Math.max(...coreL) : NaN),
      meanRGB: meanRGB(core.map(p => p.rgb)),
    },
    annulus: {
      n: ann.length, nRaw: nAnnRaw,
      nExcludedLine, nExcludedOther,
      nExcludedShadow: kind === "ball" ? nExcludedOther : 0,
      nExcludedBall: kind === "shadow" ? nExcludedOther : 0,
      medianL: num(medA), meanL: num(meanA),
      Lmin: num(annL.length ? Math.min(...annL) : NaN),
      Lmax: num(annL.length ? Math.max(...annL) : NaN),
      meanRGB: meanRGB(ann.map(p => p.rgb)),
    },
    deviceEllipse: { cx: num(self.cx), cy: num(self.cy), rx: num(self.rx), ry: num(self.ry) },
  };
}

function makeCrop(png, ball, shadow) {
  const pad = Math.max(ball.rx, ball.ry, shadow.rx, shadow.ry) + ANN_OUT + 8;
  const cx = (ball.cx + shadow.cx) / 2, cy = (ball.cy + shadow.cy) / 2;
  let x0 = Math.floor(Math.min(ball.cx, shadow.cx) - pad);
  let y0 = Math.floor(Math.min(ball.cy, shadow.cy) - pad);
  let x1 = Math.ceil(Math.max(ball.cx, shadow.cx) + pad);
  let y1 = Math.ceil(Math.max(ball.cy, shadow.cy) + pad);
  // keep a usable window even if the pad is tiny
  if (x1 - x0 < 24) { const m = 12 - (x1 - x0) / 2; x0 = Math.floor(x0 - m); x1 = Math.ceil(x1 + m); }
  if (y1 - y0 < 24) { const m = 12 - (y1 - y0) / 2; y0 = Math.floor(y0 - m); y1 = Math.ceil(y1 + m); }
  x0 = Math.max(0, x0); y0 = Math.max(0, y0);
  x1 = Math.min(png.width - 1, x1); y1 = Math.min(png.height - 1, y1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const src = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const si = ((y0 + y) * png.width + (x0 + x)) << 2;
    const di = (y * w + x) << 2;
    src.data[di] = png.data[si]; src.data[di + 1] = png.data[si + 1];
    src.data[di + 2] = png.data[si + 2]; src.data[di + 3] = png.data[si + 3];
  }
  const dw = w * CROP_SCALE, dh = h * CROP_SCALE;
  const out = new PNG({ width: dw, height: dh });
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const sx = Math.floor(x / CROP_SCALE), sy = Math.floor(y / CROP_SCALE);
    const si = (sy * w + sx) << 2, di = (y * dw + x) << 2;
    out.data[di] = src.data[si]; out.data[di + 1] = src.data[si + 1];
    out.data[di + 2] = src.data[si + 2]; out.data[di + 3] = src.data[si + 3];
  }
  return out;
}

function writePng(file, png) { fs.writeFileSync(file, PNG.sync.write(png)); }

function summarise(cells) {
  const of = (surf, key) => cells.filter(c => c.surface === surf).map(c => c[key].ratioMedian).filter(Number.isFinite);
  const grassBall = cells.filter(c => c.surface === "grass").map(c => ({
    id: c.id, ball: c.ball.ratioMedian, shadow: c.shadow.ratioMedian, below3: c.ball.ratioMedian < 3,
  }));
  const minOf = arr => arr.length ? Math.min(...arr) : NaN;
  return {
    n: cells.length,
    grassBallMin: num(minOf(of("grass", "ball"))),
    grassShadowMin: num(minOf(of("grass", "shadow"))),
    clayBallMin: num(minOf(of("clay", "ball"))),
    clayShadowMin: num(minOf(of("clay", "shadow"))),
    hardBallMin: num(minOf(of("hard", "ball"))),
    hardShadowMin: num(minOf(of("hard", "shadow"))),
    grassBelow3: grassBall.filter(c => c.below3).map(c => c.id),
    grass: grassBall,
    radii: cells.map(c => ({ id: c.id, design: c.radiusPx.design, device: c.radiusPx.device, boost: c.radiusPx.boost })),
  };
}

function writeSummaryText(file, table) {
  const s = table.summary;
  const lines = [];
  lines.push(`HQ-20261129-006 BEFORE  label=${table.label}  at ${table.measuredAtET}`);
  lines.push(`primary ratio: ${table.primaryRatio}`);
  lines.push(`grass ball min ${fmt(s.grassBallMin)}  shadow min ${fmt(s.grassShadowMin)}  below 3:1: ${s.grassBelow3.length}/${s.grass.length}`);
  for (const g of s.grass) lines.push(`  ${g.id}  ball=${fmt(g.ball)}  shadow=${fmt(g.shadow)}${g.below3 ? "  <3:1" : ""}`);
  lines.push(`clay ball min ${fmt(s.clayBallMin)}  shadow min ${fmt(s.clayShadowMin)}`);
  lines.push(`hard ball min ${fmt(s.hardBallMin)}  shadow min ${fmt(s.hardShadowMin)}`);
  lines.push("radii (design px / device px):");
  for (const r of s.radii) lines.push(`  ${r.id}  des=${fmt(r.design, 3)}  dev=${fmt(r.device, 3)}  boost=${fmt(r.boost, 3)}`);
  fs.writeFileSync(file, lines.join("\n") + "\n");
}

// ---------- plumbing ----------
function parseArgs(argv) {
  const o = { hold: 0 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--root") o.root = argv[++i];
    else if (a === "--url") o.url = argv[++i];
    else if (a === "--out") o.out = argv[++i];
    else if (a === "--label") o.label = argv[++i];
    else if (a === "--port") o.port = Number(argv[++i]);
    else if (a === "--only") o.only = argv[++i];
    else if (a === "--headed") o.headed = true;
    else if (a === "--hold") o.hold = Number(argv[++i]);
    else if (a === "--log") o.log = argv[++i];
    else if (a === "--chrome") process.env.CHROME = argv[++i];
    else fail("unknown arg " + a);
  }
  return o;
}
function planCells(only) {
  const all = [];
  for (const surface of SURFACES) for (const cam of CAMS) for (const [W, H] of SIZES) for (const place of PLACES)
    all.push({ surface, cam, W, H, place });
  // Worn-tan cells: grass only. Both ends have a worn trapezoid behind/on the baseline.
  for (const cam of CAMS) for (const [W, H] of SIZES) for (const place of ["worn-near", "worn-far"])
    all.push({ surface: "grass", cam, W, H, place });
  if (!only) return all;
  const want = only.split(",").map(s => s.trim()).filter(Boolean);
  return all.filter(c => {
    const id = `${c.surface}-${c.cam}-${c.W}x${c.H}-dpr1-${c.place}`;
    return want.some(w => id.includes(w) || `${c.surface}:${c.cam}:${c.W}x${c.H}:${c.place}` === w);
  });
}
async function startOrUseServer(args) {
  if (args.url) return { url: args.url, stopServer: null };
  if (!args.root) fail("need --root <tip-dir> or --url");
  const port = args.port || await freePort();
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: args.root, stdio: ["ignore", "pipe", "pipe"],
  });
  let started = false;
  const ready = new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("http.server start timeout")), 10000);
    const on = buf => {
      const s = buf.toString();
      if (/Serving HTTP/.test(s) || started) { started = true; clearTimeout(t); resolve(); }
    };
    child.stdout.on("data", on); child.stderr.on("data", on);
    child.on("error", reject);
    child.on("exit", code => { if (!started) reject(new Error("http.server exited " + code)); });
  });
  // python http.server prints after bind; also probe
  for (let i = 0; i < 50 && !started; i++) {
    await sleep(50);
    if (await portOpen(port)) { started = true; break; }
  }
  await Promise.race([ready.catch(() => {}), sleep(200)]);
  if (!(await portOpen(port))) throw new Error("http.server did not listen on " + port);
  const url = `http://127.0.0.1:${port}/index.html`;
  const stopServer = () => new Promise(r => { try { child.kill("SIGTERM"); } catch {} setTimeout(r, 50); });
  return { url, stopServer };
}
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); });
    s.on("error", reject);
  });
}
function portOpen(port) {
  return new Promise(resolve => {
    const s = new net.Socket();
    s.setTimeout(200);
    s.once("connect", () => { s.destroy(); resolve(true); });
    s.once("error", () => resolve(false));
    s.once("timeout", () => { s.destroy(); resolve(false); });
    s.connect(port, "127.0.0.1");
  });
}

function loadModule(name, envPath, boxPath) {
  // CJS-style resolve so a package directory (pngjs, playwright-core) loads via package.json "main".
  const require = createRequire(import.meta.url);
  const tries = [];
  if (envPath) tries.push(envPath);
  tries.push(path.resolve(path.dirname(new URL(import.meta.url).pathname), "../node_modules", name));
  tries.push(path.resolve(process.cwd(), "node_modules", name));
  if (boxPath) tries.push(boxPath);
  tries.push(name);
  let last;
  for (const p of tries) {
    try { return require(p); }
    catch (e) { last = e; }
  }
  throw new Error(`cannot load ${name}: ${last && last.message}`);
}
function makeLog(file) {
  const lines = [];
  const stream = file ? createWriteStream(file, { flags: "a" }) : null;
  return function log(msg) {
    const line = `[${nowET()}] ${msg}`;
    console.log(line);
    lines.push(line);
    if (stream) stream.write(line + "\n");
  };
}
function nowET() {
  return new Date().toLocaleString("en-US", { timeZone: "America/Indiana/Indianapolis", hour12: false })
    + " ET (America/Indianapolis)";
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function num(v) { return Number.isFinite(v) ? +v.toFixed(4) : null; }
function fmt(v, n = 2) { return Number.isFinite(v) ? v.toFixed(n) : "NA"; }
function fail(msg) { console.error(msg); process.exit(2); }

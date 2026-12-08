// Shared helpers for the gallery browser tests: a tiny static server over the repo root and one headless Chrome (puppeteer-core in /workspace/fmb-tools).
import { createRequire } from "node:module";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { readFileSync, existsSync } from "node:fs";
import { loadavg } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const puppeteer = createRequire("/workspace/fmb-tools/package.json")("puppeteer-core");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png" };

export function serve(root = ROOT) {
  const srv = http.createServer(async (req, res) => {
    try {
      let u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (u === "/favicon.ico") { res.writeHead(204).end(); return; }
      if (u.startsWith("/tests/gallery/datasets/")) u = u.slice("/tests/gallery".length);          // joints.js fetches "datasets/..." relative to the page
      const f = path.join(root, u); if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
      const b = await readFile(f); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }).end(b);
    } catch { res.writeHead(404).end("not found"); }
  });
  return new Promise(r => srv.listen(0, "127.0.0.1", () => r({ srv, url: "http://127.0.0.1:" + srv.address().port, close: () => new Promise(c => srv.close(c)) })));
}
export async function launch() {
  return puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", timeout: 120000, protocolTimeout: 900000,
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--enable-precise-memory-info", "--js-flags=--expose-gc"] });
}
export function machine() {
  const t = readFileSync("/proc/meminfo", "utf8"), get = k => Number(t.match(new RegExp(k + ":\\s+(\\d+)"))[1]);
  return { load1: loadavg()[0], memAvailableGiB: +(get("MemAvailable") / 1048576).toFixed(2) };
}
export function gate() {   // G5: load <= 8 and MemAvailable >= 3 GiB before heavy work
  const m = machine(); if (m.load1 > 8 || m.memAvailableGiB < 3) throw new Error("G5 gate: box too busy " + JSON.stringify(m)); return m;
}
/* The harness is the REAL game page (index.html: ROSTER, looks, skills, bone tables, venues, head painter all loaded as shipped).
   The start flow is closed; __openGallery(o) opens the gallery directly, mapping the old { surface } option to that court's venue
   (hard → US Open, clay → Roland-Garros, grass → Wimbledon) so the scene tests keep their wording. */
export const VENUE_OF = { hard: "us-open", clay: "roland-garros", grass: "wimbledon" };
export async function openHarness(browser, base, { w, h, dpr = 1, q = "", reduce = false } = {}) {
  const page = await browser.newPage(); const errors = [];
  page.on("pageerror", e => { const m = String(e); if (!/StartFlow is not defined/.test(m)) errors.push(m); });   // main's own first-frame race (guideCheck before flow.js), not the gallery
  page.on("console", m => { if (m.type() === "error") errors.push("console.error: " + m.text()); });
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
  if (reduce) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.goto(base + "/index.html?" + q, { waitUntil: "load" });
  await page.waitForFunction("window.StartFlow && StartFlow.isOpen() && window.Gallery && window.LOOKS", { timeout: 60000 });
  await page.evaluate(VO => {
    StartFlow.close(); window.__picks = []; window.__backs = 0;
    window.__openGallery = o => {
      const x = Object.assign({ seats: 1, onPick: p => window.__picks.push(p), onBack: () => { window.__backs++; } }, o || {});
      if (x.surface !== undefined) { if (!(x.surface in VO)) { x.venue = "court:" + x.surface; } else x.venue = VO[x.surface]; delete x.surface; }
      return Gallery.open(x);
    };
    window.__ready = true;
  }, VENUE_OF);
  return { page, errors };
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));

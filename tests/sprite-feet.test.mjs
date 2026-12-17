// Sinner's planted sole against the floor, on the walk-on, stepped at 1/60.
// The camera tracks him in the tunnel and the emerge, so a foot planted in the world
// moves on screen. The gate is the sole's screen pixel against the projection of the
// floor point where that foot struck, every frame of the stance. A sole held still
// on screen fails that, because the projection moves. The wide shot's camera is a
// fixed lens: there the same gate keeps the sole on the court point while the body
// walks off it.
// puppeteer-core is optional. Without it, or without Chrome, the test skips.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

function loadPuppeteer() {
  const roots = [];
  if (process.env.PUPPETEER_CORE) roots.push(process.env.PUPPETEER_CORE);
  roots.push(
    new URL("../node_modules/puppeteer-core/package.json", import.meta.url),
    "/tmp/pptr/package.json",
    "/tmp/pptr/node_modules/puppeteer-core/package.json",
    "/workspace/fmb-tools/package.json",
  );
  for (const root of roots) {
    const file = root instanceof URL ? root : pathToFileURL(root);
    try {
      if (!existsSync(file)) continue;
      return createRequire(file)("puppeteer-core");
    } catch { /* try the next place */ }
  }
  try { return createRequire(import.meta.url)("puppeteer-core"); }
  catch { return null; }
}

const puppeteer = loadPuppeteer();
const chrome = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find(p => p && existsSync(p)) || "";

const ROOT = path.resolve(".");

function server() {
  return new Promise(resolve => {
    const srv = http.createServer(async (req, res) => {
      try {
        let u = decodeURIComponent(new URL(req.url, "http://x").pathname);
        if (u === "/") u = "/index.html";
        const f = path.join(ROOT, u);
        if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
        const b = await readFile(f);
        const ext = path.extname(u);
        const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css" };
        res.writeHead(200, { "content-type": types[ext] || "application/octet-stream", "cache-control": "no-store" }).end(b);
      } catch { res.writeHead(404).end(); }
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

test("planted sole matches the floor point it struck, and the tracking camera moves", async (t) => {
  if (!puppeteer) return t.skip("puppeteer-core is not installed. Set PUPPETEER_CORE to its package.json, or install it where Node can resolve it.");
  if (!chrome) return t.skip("Chrome is not installed. Set CHROME_PATH to the browser binary.");
  const srv = await server();
  const browser = await puppeteer.launch({
    executablePath: chrome, headless: "new",
    args: ["--no-sandbox", "--disable-gpu"],
  });
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
    await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html", { waitUntil: "load", timeout: 60000 });
    await page.waitForFunction(() => window.SpriteWalk && SpriteWalk.ready("sinner"), { timeout: 15000 });
    const m = await page.evaluate(() => {
      paused = true;
      startMatch({ bestOf: 3, tbTo: 7, surface: "hard", venue: "us-open", playerId: "sinner", firstServer: 0, opponentId: "alcaraz", mode: "bot" });
      paused = true;
      const windows = [{ id: "A", t0: 1.0, t1: 2.0, court: false }, { id: "B", t0: 5.0, t1: 6.0, court: true }, { id: "V", t0: 7.7, t1: 8.3, court: true }];
      const acc = { A: [], B: [], V: [] };
      const cam0 = {}, pel0 = {}, floor0 = { A: {}, B: {}, V: {} };
      const strike = { L: null, R: null }, was = { L: false, R: false };
      const DT = 1 / 60;
      let t = 0;
      // Single support: this foot is the only one on the ground, which is the planted stance.
      const down = (g, side) => side === "L" ? (g.frac >= 0.10 && g.frac < 0.50) : g.frac >= 0.60;
      const off = document.createElement("canvas");
      while (t < 8.35 && walkOn.active()) {
        walkOn.draw(ctx, canvas.width, canvas.height);
        const shot = WalkOnScene.shotAt(t);
        const win = windows.find(w => w.id === shot && t >= w.t0 && t <= w.t1);
        const g = WalkOnScene.state().bodies.you.gait;
        if (!win || !g) {
          was.L = false; was.R = false;
        } else {
          if (!cam0[shot]) cam0[shot] = { x: CAM_X, y: -CAM_BACK };
          const pel = proj(g.x, g.y, 0);
          if (!pel0[shot]) pel0[shot] = { x: pel.x, y: pel.y };
          const gl = proj(g.lx, g.ly, g.lz), gr = proj(g.rx, g.ry, g.rz), gg = proj(g.x, g.y, 0);
          const hh = Math.max(6, visHeight(PLAYERS[0]) * gg.s);
          for (const side of ["L", "R"]) {
            const on = down(g, side);
            if (on && !was[side]) strike[side] = { x: side === "L" ? g.lx : g.rx, y: side === "L" ? g.ly : g.ry };
            was[side] = on;
            if (!on || !strike[side]) continue;
            const exp = proj(strike[side].x, strike[side].y, 0);
            if (!floor0[shot][side]) floor0[shot][side] = { x: exp.x, y: exp.y };
            if (off.width !== 800 || off.height !== 800) { off.width = 800; off.height = 800; }
            const ax = 400, ay = 400;
            const oc = off.getContext("2d");
            oc.imageSmoothingEnabled = false;
            oc.setTransform(1, 0, 0, 1, 0, 0);
            oc.clearRect(0, 0, off.width, off.height);
            // Shift by this frame's projection, so a sole pinned to the screen drifts off ax,ay as the camera moves.
            oc.setTransform(AS, 0, 0, AS, 0, 0);
            oc.translate(ax / AS - exp.x, ay / AS - exp.y);
            oc.imageSmoothingEnabled = false;
            SpriteWalk.draw(oc, "sinner", gl.x, gl.y, gr.x, gr.y, gg.x, gg.y, hh, -g.bob * gg.s, g.armL, g.armR, 0, side);
            const img = oc.getImageData(0, 0, off.width, off.height);
            const d = img.data, W = off.width;
            let low = -1;
            for (let y = 0; y < off.height; y++) if (d[(y * W + ax) * 4 + 3] > 20) low = y;
            let gap = null;
            if (low >= 0 && win.court) {
              oc.setTransform(1, 0, 0, 1, 0, 0);
              oc.clearRect(0, 0, off.width, off.height);
              oc.setTransform(AS, 0, 0, AS, 0, 0);
              oc.translate(ax / AS - exp.x, ay / AS - exp.y);
              const rad = 0.34 * exp.s;
              oc.fillStyle = "rgba(8,12,24,0.3)";
              oc.beginPath(); oc.ellipse(exp.x, exp.y, rad, rad * 0.3, 0, 0, Math.PI * 2); oc.fill();
              const sh = oc.getImageData(0, 0, off.width, off.height).data;
              let wsum = 0, ysum = 0;
              for (let y = ay - 40; y <= ay + 40; y++) {
                for (let x = ax - 20; x <= ax + 20; x++) {
                  const a = sh[(y * W + x) * 4 + 3];
                  if (a > 8) { wsum += a; ysum += a * y; }
                }
              }
              if (wsum > 0) gap = Math.abs(low - ysum / wsum);
            }
            const slide = Math.hypot((side === "L" ? g.lx : g.rx) - strike[side].x, (side === "L" ? g.ly : g.ry) - strike[side].y);
            acc[shot].push({
              err: low < 0 ? 99 : Math.abs(low - ay),
              gap, slide,
              floor: Math.hypot(exp.x - floor0[shot][side].x, exp.y - floor0[shot][side].y),
              cam: Math.hypot(CAM_X - cam0[shot].x, -CAM_BACK - cam0[shot].y),
              pel: Math.hypot(pel.x - pel0[shot].x, pel.y - pel0[shot].y),
            });
          }
        }
        if (!walkOn.step(DT)) break;
        t += DT;
      }
      const sum = {};
      for (const id of ["A", "B", "V"]) {
        const rows = acc[id];
        let err = 0, gap = 0, slide = 0, floor = 0, cam = 0, pel = 0;
        for (const r of rows) {
          if (r.err > err) err = r.err;
          if (r.gap != null && r.gap > gap) gap = r.gap;
          if (r.slide > slide) slide = r.slide;
          if (r.floor > floor) floor = r.floor;
          if (r.cam > cam) cam = r.cam;
          if (r.pel > pel) pel = r.pel;
        }
        sum[id] = {
          n: rows.length,
          err: Math.round(err * 10) / 10,
          gap: Math.round(gap * 10) / 10,
          slide: Math.round(slide * 1000) / 1000,
          floorTravel: Math.round(floor * 10) / 10,
          camTravel: Math.round(cam * 1000) / 1000,
          pelTravel: Math.round(pel * 10) / 10,
        };
      }
      return sum;
    });
    console.log("SOLE", JSON.stringify(m));
    for (const id of ["A", "B", "V"]) {
      assert.ok(m[id].n > 20, id + " sampled " + m[id].n);
      assert.ok(m[id].err <= 1, id + " sole vs floor " + m[id].err + " px (gate 1)");
      assert.ok(m[id].slide === 0, id + " world foot moved " + m[id].slide + " m");
    }
    assert.ok(m.A.camTravel > 0.3, "tunnel camera moved " + m.A.camTravel + " m");
    assert.ok(m.A.floorTravel > 8, "tunnel floor point moved " + m.A.floorTravel + " px");
    assert.ok(m.B.camTravel > 0.3, "emerge camera moved " + m.B.camTravel + " m");
    assert.ok(m.B.floorTravel > 3, "emerge floor point moved " + m.B.floorTravel + " px");
    assert.ok(m.V.camTravel < 0.05, "wide camera is a fixed lens, travel " + m.V.camTravel + " m");
    assert.ok(m.V.floorTravel < 1, "wide floor point stays put, travel " + m.V.floorTravel + " px");
    assert.ok(m.V.pelTravel > 2, "wide pelvis walks off the planted foot, " + m.V.pelTravel + " px");
    for (const id of ["B", "V"]) assert.ok(m[id].gap <= 1, id + " sole-to-shadow " + m[id].gap + " px (gate 1)");
  } finally {
    await browser.close();
    srv.close();
  }
});

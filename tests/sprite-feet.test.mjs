// Sinner's planted sole, measured on the walk-on the way it is drawn.
// Stepped at 1/60. The sole is read back from the actor buffer (the pixels on screen),
// in that buffer's pixels, and compared with the projected point of the foot that
// struck at the start of the stance. The camera may move; the court point does not.
// Drift is the largest miss, in pixels, across the whole stance. Gate: 1.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire("/tmp/pptr/package.json");
const puppeteer = require("puppeteer-core");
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

test("planted sole stays on its strike point, and on the shadow, through tunnel, emerge and wide", async () => {
  const srv = await server();
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome", headless: "new",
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
      const DT = 1 / 60;
      let t = 0, strike = null, side = "";
      const planted = g => {
        if (g.frac >= 0.15 && g.frac < 0.48) return { side: "L", x: g.lx, y: g.ly };
        if (g.frac >= 0.65 && g.frac < 0.95) return { side: "R", x: g.rx, y: g.ry };
        return null;
      };
      while (t < 8.35 && walkOn.active()) {
        walkOn.draw(ctx, canvas.width, canvas.height);
        const shot = WalkOnScene.shotAt(t);
        const win = windows.find(w => w.id === shot && t >= w.t0 && t <= w.t1);
        const g = WalkOnScene.state().bodies.you.gait;
        const foot = planted(g);
        if (win && foot && g) {
          if (foot.side !== side) { side = foot.side; strike = { x: foot.x, y: foot.y }; }
          const exp = proj(strike.x, strike.y, 0);
          const gl = proj(g.lx, g.ly, g.lz), gr = proj(g.rx, g.ry, g.rz), gg = proj(g.x, g.y, 0);
          const hh = Math.max(6, visHeight(PLAYERS[0]) * gg.s);
          const off = document.createElement("canvas");
          off.width = 500; off.height = 500;
          const oc = off.getContext("2d");
          oc.setTransform(AS, 0, 0, AS, 0, 0);
          oc.translate(250 / AS - exp.x, 250 / AS - exp.y);
          const onlyL = foot.side === "L";
          SpriteWalk.draw(oc, "sinner", onlyL ? gl.x : -400, onlyL ? gl.y : -400, onlyL ? -400 : gr.x, onlyL ? -400 : gr.y, gg.x, gg.y, hh, -g.bob * gg.s, g.armL, g.armR, 0);
          const img = oc.getImageData(0, 0, 500, 500);
          const d = img.data;
          let low = -1, lowX = 250;
          for (let y = 0; y < 500; y++) {
            for (let x = 250; x <= 250; x++) {
              const i = (y * 500 + x) * 4;
              if (d[i + 3] > 20 && y >= low) { low = y; lowX = x; }
            }
          }
          if (low >= 0) {
            const soleX = lowX, soleY = low;
            const ax = 250, ay = 250;
            let gap = null;
            if (win.court) {
              oc.setTransform(1, 0, 0, 1, 0, 0);
              oc.clearRect(0, 0, 500, 500);
              oc.setTransform(AS, 0, 0, AS, 0, 0);
              oc.translate(250 / AS - exp.x, 250 / AS - exp.y);
              const rad = 0.34 * exp.s;
              oc.fillStyle = "rgba(8,12,24,0.3)";
              oc.beginPath(); oc.ellipse(exp.x, exp.y, rad, rad * 0.3, 0, 0, Math.PI * 2); oc.fill();
              const sh = oc.getImageData(0, 0, 500, 500);
              let wsum = 0, ysum = 0;
              for (let y = 0; y < 500; y++) {
                for (let x = 230; x <= 270; x++) {
                  const a = sh.data[(y * 500 + x) * 4 + 3];
                  if (a > 8) { wsum += a; ysum += a * y; }
                }
              }
              if (wsum > 0) gap = Math.abs(soleY - ysum / wsum);
            }
            acc[shot].push({ dx: soleX - ax, dy: soleY - ay, gap, slide: Math.hypot(foot.x - strike.x, foot.y - strike.y), cdy: soleY - ay, z: foot.side === "L" ? g.lz : g.rz, frac: Math.round(g.frac * 1000) / 1000 });
          }
        } else side = "";
        if (!walkOn.step(DT)) break;
        t += DT;
      }
      const sum = {};
      for (const id of ["A", "B", "V"]) {
        const rows = acc[id];
        let drift = 0, gap = 0, slide = 0, cdy = 0, z = 0, minDy = 0, maxDy = 0;
        for (const r of rows) {
          const e = Math.hypot(r.dx, r.dy);
          if (e > drift) drift = e;
          if (r.gap != null && r.gap > gap) gap = r.gap;
          if (r.slide > slide) slide = r.slide;
          if (Math.abs(r.cdy) > cdy) cdy = Math.abs(r.cdy);
          if (r.dy < minDy) minDy = r.dy;
          if (r.dy > maxDy) maxDy = r.dy;
          if (r.z > z) z = r.z;
        }
        const bad = rows.filter(r => Math.abs(r.dy) > 2).map(r => r.frac + ":" + Math.round(r.dy));
        sum[id] = { n: rows.length, drift: Math.round(drift * 10) / 10, gap: Math.round(gap * 10) / 10, slide: Math.round(slide * 1000) / 1000, cdy: Math.round(cdy * 10) / 10, z, bad, minDy, maxDy };
      }
      return sum;
    });
    console.log("SOLE", JSON.stringify(m));
    for (const id of ["A", "B", "V"]) {
      assert.ok(m[id].n > 20, id + " sampled " + m[id].n);
      assert.ok(m[id].drift <= 1, id + " sole drift " + m[id].drift + " px (gate 1)");
    }
    for (const id of ["B", "V"]) {
      assert.ok(m[id].gap <= 1, id + " sole-to-shadow " + m[id].gap + " px (gate 1)");
    }
  } finally {
    await browser.close();
    srv.close();
  }
});

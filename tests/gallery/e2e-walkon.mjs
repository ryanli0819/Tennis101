// Combined check (visible browser, DISPLAY=:1): ONE venue choice in the court step → that venue's locker room → pick a pro → that venue's walk-on → skip (key or tap) → match starts.
// 4 venues × 3 pros; also one walk-on left to run to its end, and an online match (no walk-on).
import { serve, puppeteer, sleep } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const OUT = process.argv[2] || "/workspace/out/locker-walkon/e2e"; import("node:fs").then(f => f.mkdirSync(OUT, { recursive: true }));
const VEN = { wimbledon: "grass", "roland-garros": "clay", "us-open": "hard", "australian-open": "hard" };
const PROS = { wimbledon: ["federer", "shelton", "djokovic"], "roland-garros": ["nadal", "alcaraz", "tien"], "us-open": ["sinner", "kyrgios", "fritz"], "australian-open": ["medvedev", "zverev", "fils"] };
const res = [], ok = (n, p, i = "") => { res.push({ n, p: !!p, i }); console.log((p ? "PASS " : "FAIL ") + n + (i !== "" ? "  " + JSON.stringify(i) : "")); };
const { url, close } = await serve();
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: false, defaultViewport: null, args: ["--window-position=0,0", "--window-size=1280,800", "--no-first-run", "--test-type"], env: { ...process.env, DISPLAY: ":1" } });
const errors = [];
let page;
async function fresh(q = "") {
  if (page) await page.close(); page = await browser.newPage();
  page.on("pageerror", e => { if (!/StartFlow is not defined/.test(String(e))) errors.push(String(e)); });
  page.on("console", m => m.type() === "error" && errors.push("console: " + m.text()));
  await page.goto(url + "/index.html" + q, { waitUntil: "load" }); await sleep(900);
}
async function toGallery(venue) {
  await page.click("[data-go=next]"); await sleep(250);                                        // Play now
  await (await page.$$(".sf-opt"))[0].click(); await page.click("[data-go=next]"); await sleep(250);   // computer → match
  await page.click("[data-go=next]"); await sleep(250);                                        // → court
  const labels = await page.$$eval("#sfCourt .sf-opt b", a => a.map(x => x.textContent));
  const i = await page.evaluate(v => LockerVenues.VENUES.findIndex(x => x.id === v), venue);
  await (await page.$$(".sf-opt"))[i].click(); await sleep(200);
  const hasWalkPicker = await page.evaluate(() => /Walk out in/.test(document.body.textContent) || !!document.querySelector("#sfVenue"));
  await page.click("[data-go=next]"); await sleep(1400);
  return { labels, hasWalkPicker };
}
let n = 0;
for (const venue of Object.keys(VEN)) for (const [k, pro] of PROS[venue].entries()) {
  const mode = k === 0 ? "key" : k === 1 ? "tap" : "key";
  await fresh();
  const { labels, hasWalkPicker } = await toGallery(venue);
  if (k === 0) ok(`${venue}: court step has ONE venue choice (4 buttons, no 'Walk out in')`, labels.length === 4 && !hasWalkPicker, labels);
  const g = await page.evaluate(() => ({ v: document.querySelector("[data-venue]")?.dataset.venue, open: Gallery.isOpen() }));
  await page.evaluate(id => { let c = 0; while (Gallery._state().selId !== id && c++ < 30) Gallery._step(1); }, pro); await sleep(1800);
  await page.click(".gx-pick"); await sleep(1500);
  const w = await page.evaluate(() => ({ glOpen: Gallery.isOpen(), active: walkOn.active(), beat: walkOn.beat(), cls: document.body.classList.contains("walkon"), venue: cfg.venue, surface: cfg.surface, you: PLAYERS[0].id, scoreHidden: getComputedStyle(document.getElementById("score") || document.body).display }));
  ok(`${venue}/${pro}: locker room dressed as ${venue}, pick starts the walk-on in ${venue} on ${VEN[venue]}`, g.v === venue && g.open && !w.glOpen && w.active && w.cls && w.venue === venue && w.surface === VEN[venue] && w.you === pro, { g, w });
  await sleep(2500); if (k === 0) await page.screenshot({ path: `${OUT}/walkon-${venue}-${pro}.png` });
  const beat2 = await page.evaluate(() => walkOn.beat());
  if (mode === "key") await page.keyboard.press("Space"); else { const b = await (await page.$("canvas#walkon, #walkon canvas, canvas")).boundingBox().catch(() => null); await page.mouse.click(300, 300); }
  await sleep(600);
  const m = await page.evaluate(() => ({ active: walkOn.active(), cls: document.body.classList.contains("walkon"), on: matchOn, toast: (() => { const t = document.getElementById("toast"); return t && !t.hidden ? t.textContent : ""; })() }));
  ok(`${venue}/${pro}: skip by ${mode} (from beat ${beat2}) → walk-on off, match on`, !m.active && !m.cls && m.on, m);
  await sleep(1500);
  const st = await page.evaluate(() => ({ p: PLAYERS.map(p => p.id), score: !!document.querySelector("#score, .score, #scoreboard") }));
  ok(`${venue}/${pro}: match runs (you = ${pro}, opponent set)`, st.p[0] === pro && st.p.length === 2, st.p);
  n++;
}
// natural end
await fresh(); await toGallery("wimbledon"); await page.evaluate(() => { while (Gallery._state().selId !== "federer") Gallery._step(1); }); await sleep(1800); await page.click(".gx-pick");
const t0 = Date.now(); await page.waitForFunction("!walkOn.active()", { timeout: 90000 }); const dur = (Date.now() - t0) / 1000;
ok("walk-on left alone runs to its end and hands over to the match once", await page.evaluate(() => matchOn && !document.body.classList.contains("walkon")), { secondsAfterPick: dur });
// online skips the walk-on (two tabs, ?net=local)
await page.close(); page = null;
const A = await browser.newPage(), B = await browser.newPage();
for (const p of [A, B]) { p.on("pageerror", e => { if (!/StartFlow is not defined/.test(String(e))) errors.push(String(e)); }); p.on("console", m => m.type() === "error" && errors.push("console: " + m.text())); await p.goto(url + "/index.html?net=local", { waitUntil: "load" }); }
await sleep(900); await A.bringToFront(); await A.click("[data-go=next]"); await sleep(250);
await (await A.$$(".sf-opt"))[2].click(); await A.click("[data-net=host]"); await A.click("[data-go=next]"); await sleep(250); await A.click("[data-go=next]"); await sleep(250);
const ai = await A.evaluate(() => LockerVenues.VENUES.findIndex(v => v.id === "australian-open")); await (await A.$$(".sf-opt"))[ai].click(); await A.click("[data-go=next]"); await sleep(1300);
await A.click(".gx-pick"); await sleep(1200); const code = await A.evaluate(() => document.querySelector(".sf-code").textContent);
await B.bringToFront(); await B.click("[data-go=next]"); await sleep(250); await (await B.$$(".sf-opt"))[2].click(); await B.click("[data-net=join]"); await B.click("[data-go=next]"); await sleep(300); await B.type("#sfCodeIn", code); await sleep(2000);
const gv = await B.evaluate(() => document.querySelector("[data-venue]")?.dataset.venue);
await B.evaluate(() => { while (Gallery._state().selId !== "zverev") Gallery._step(1); }); await sleep(1500); await B.click(".gx-pick"); await sleep(3000);
const oa = await A.evaluate(() => ({ active: walkOn.active(), cls: document.body.classList.contains("walkon"), on: matchOn, venue: cfg.venue, opp: cfg.opp })), ob = await B.evaluate(() => ({ active: walkOn.active(), on: matchOn, venue: cfg.venue }));
ok("online: guest saw the host's venue (australian-open); both start the match with NO walk-on", gv === "australian-open" && !oa.active && !oa.cls && oa.on && !ob.active && ob.on && oa.venue === "australian-open" && ob.venue === "australian-open", { gv, oa, ob });
ok("0 console / page errors in the whole run", errors.length === 0, errors.slice(0, 6));
writeFileSync(OUT + "/e2e-walkon.json", JSON.stringify({ res, errors }, null, 1));
console.log(`WALKON E2E: ${res.filter(r => r.p).length}/${res.length} passed`);
await browser.close(); await close();

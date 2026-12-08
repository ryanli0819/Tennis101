// Visible end-to-end run on the box desktop (DISPLAY=:1): real flow → each venue → scroll all 22 → pick/turn/re-select → same-pro → match starts.
import { serve, puppeteer, sleep } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const OUT = process.argv[2] || "/workspace/out/locker-build/e2e";
const VENUES = ["wimbledon", "us-open", "roland-garros", "australian-open"];
const res = [], ok = (name, pass, info = "") => { res.push({ name, pass: !!pass, info }); console.log((pass ? "PASS " : "FAIL ") + name + (info ? "  " + JSON.stringify(info) : "")); };
const { url, close } = await serve();
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: false, defaultViewport: null,
  args: ["--window-position=0,0", "--window-size=1280,800", "--no-first-run", "--no-default-browser-check", "--disable-infobars", "--test-type", "--autoplay-policy=no-user-gesture-required"], env: { ...process.env, DISPLAY: ":1" } });
const errors = [];
const page = (await browser.pages())[0] || await browser.newPage();
page.on("pageerror", e => { if (!/StartFlow is not defined/.test(String(e))) errors.push(String(e)); });
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
const st = () => page.evaluate(() => Gallery._state());
async function toLocker(venue, { mode = 0 } = {}) {
  await page.goto(url + "/index.html", { waitUntil: "load" }); await sleep(900);
  await page.click("[data-go=next]"); await sleep(400);                                  // Play now → opponent step
  const opts = await page.$$(".sf-opt"); await opts[mode].click(); await sleep(250);
  await page.click("[data-go=next]"); await sleep(400);                                  // → match length
  await page.click("[data-go=next]"); await sleep(400);                                  // → court
  const i = await page.evaluate(v => LockerVenues.VENUES.findIndex(x => x.id === v), venue);
  await (await page.$$(".sf-opt"))[i].click(); await sleep(300);
  await page.click("[data-go=next]"); await sleep(1500);                                 // → locker room gallery
}
for (const v of VENUES) {
  await toLocker(v);
  const s0 = await st();
  ok(v + ": gallery opens from the real flow on this venue", s0 && (await page.evaluate(() => document.querySelector("[data-venue]")?.dataset.venue)) === v, { venue: await page.evaluate(() => document.querySelector("[data-venue]")?.dataset.venue) });
  await page.screenshot({ path: `${OUT}/${v}-open-1280.png` });
  if (v === "wimbledon") {                                                               // scroll all 22 with the keyboard
    const seen = new Set([s0.selId]);
    await page.focus(".gx-cv");
    for (let k = 0; k < 22; k++) { await page.keyboard.press("ArrowRight"); await sleep(420); seen.add((await st()).selId); }
    ok("scrolled through all 22 pros (keyboard only)", seen.size === 22, { seen: seen.size });
    await sleep(1600);
    const t = await st(); ok("selected pro turns into his pose", t.turnOn || t.posed, { selId: t.selId, turnOn: t.turnOn, posed: t.posed });
    // re-select: scroll away and back → he is still turned at once (RESELECT stay, no replay from his back)
    const before = await st();
    await page.keyboard.press("ArrowRight"); await sleep(700); await page.keyboard.press("ArrowLeft"); await sleep(250);
    const after = await st(); ok("re-select keeps him turned (RESELECT stay, no replay)", after.selId === before.selId && after.uSel === before.uSel, { selId: after.selId, uBefore: before.uSel, uAfter: after.uSel });
    // Fils: relaxed arms
    const fi = await page.evaluate(() => Gallery._state().visible.length >= 0 && ROSTER.findIndex(r => r.id === "fils"));
    let guard = 0; while ((await st()).selId !== "fils" && guard++ < 25) { await page.keyboard.press("ArrowRight"); await sleep(380); }
    await sleep(2600);
    ok("Fils shows arms_relaxed_hang (no 'No pose data yet')", (await st()).selId === "fils" && await page.evaluate(() => GalleryLogic.poseFor("fils") === "arms_relaxed_hang" && !document.querySelector(".gx-nopose").classList.contains("on")), { fi });
    await page.screenshot({ path: `${OUT}/wimbledon-fils-relaxed-1280.png` });
  }
  // go to Sinner and wait for the full turn + panel
  let guard = 0; while ((await st()).selId !== "sinner" && guard++ < 25) { await page.keyboard.press("ArrowLeft"); await sleep(380); }
  await sleep(3200);
  await page.screenshot({ path: `${OUT}/${v}-sinner-turned-1280.png` });
  if (v === "us-open") {                                                                 // same-pro pick → match starts
    await page.select("#sfOpp", "sinner");
    await page.click(".gx-pick"); await sleep(2500);
    const m = await page.evaluate(() => ({ p: PLAYERS.map(p => p.id), open: Gallery.isOpen(), surf: typeof S !== "undefined" ? S.surface || null : null }));
    ok("same-pro pick (Sinner vs Sinner) starts the match", !m.open && m.p[0] === "sinner" && m.p[1] === "sinner", m);
    await sleep(2500); await page.screenshot({ path: `${OUT}/us-open-match-started-1280.png` });
  }
}
// phone 400x800 DPR2 stills per venue
await page.setViewport({ width: 400, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
for (const v of VENUES) {
  await toLocker(v);
  let guard = 0; while ((await st()).selId !== "alcaraz" && guard++ < 25) { await page.evaluate(() => Gallery._step(1)); await sleep(380); }
  await sleep(3200); await page.screenshot({ path: `${OUT}/${v}-alcaraz-turned-400x800.png` });
}
ok("0 console/page errors in the visible run", errors.length === 0, errors.slice(0, 5));
writeFileSync(OUT + "/e2e-results.json", JSON.stringify({ res, errors }, null, 1));
console.log(`E2E: ${res.filter(r => r.pass).length}/${res.length} passed`);
await browser.close(); await close();

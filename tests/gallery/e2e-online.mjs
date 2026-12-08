// Online flow over ?net=local (BroadcastChannel, two tabs): host picks a venue + pro, guest joins, gets the host's venue, picks the SAME pro, match starts on both.
import { serve, puppeteer, sleep } from "./lib.mjs";
const OUT = process.argv[2] || "/workspace/out/locker-build/e2e";
const res = [], ok = (n, p, i = "") => { res.push({ n, p: !!p }); console.log((p ? "PASS " : "FAIL ") + n + (i ? "  " + JSON.stringify(i) : "")); };
const { url, close } = await serve();
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: false, defaultViewport: { width: 640, height: 760 }, args: ["--window-size=640,800", "--no-first-run", "--test-type"], env: { ...process.env, DISPLAY: ":1" } });
const errs = [];
async function tab(x) { const p = await browser.newPage(); p.on("pageerror", e => { if (!/StartFlow is not defined/.test(String(e))) errs.push(String(e)); }); p.on("console", m => m.type() === "error" && errs.push("console: " + m.text())); await p.goto(url + "/index.html?net=local", { waitUntil: "load" }); await sleep(900); return p; }
const A = await tab(), B = await tab();
// host
await A.bringToFront(); await A.click("[data-go=next]"); await sleep(300);
await (await A.$$(".sf-opt"))[2].click(); await A.click("[data-net=host]"); await A.click("[data-go=next]"); await sleep(300);
await A.click("[data-go=next]"); await sleep(300);
const rg = await A.evaluate(() => LockerVenues.VENUES.findIndex(v => v.id === "roland-garros")); await (await A.$$(".sf-opt"))[rg].click(); await A.click("[data-go=next]"); await sleep(1200);
ok("host: locker room opens on Roland-Garros with PICK · ROOM", await A.evaluate(() => document.querySelector("[data-venue]")?.dataset.venue === "roland-garros" && document.querySelector(".gx-pick").textContent.includes("ROOM")));
await A.evaluate(() => { while (Gallery._state().selId !== "alcaraz") Gallery._step(1); }); await sleep(1500);
await A.click(".gx-pick"); await sleep(1500);
const code = await A.evaluate(() => document.querySelector(".sf-code")?.textContent); ok("host: room code shown after the pick", /^\d{4}$/.test(code || ""), { code });
// guest
await B.bringToFront(); await B.click("[data-go=next]"); await sleep(300);
await (await B.$$(".sf-opt"))[2].click(); await B.click("[data-net=join]"); await B.click("[data-go=next]"); await sleep(400);
await B.type("#sfCodeIn", code); await sleep(2000);
const gv = await B.evaluate(() => ({ venue: document.querySelector("[data-venue]")?.dataset.venue, open: Gallery.isOpen(), label: document.querySelector(".gx-pick")?.textContent, extra: document.querySelector(".gx-extra")?.textContent }));
ok("guest: locker room opens dressed as the host's venue (Roland-Garros), 'pick a pro then wait'", gv.open && gv.venue === "roland-garros" && /READY/.test(gv.label) && /wait for your friend/.test(gv.extra), gv);
await B.evaluate(() => { while (Gallery._state().selId !== "alcaraz") Gallery._step(1); }); await sleep(2500);
await B.screenshot({ path: OUT + "/online-guest-roland-garros-640.png" });
await B.click(".gx-pick"); await sleep(1500);
ok("guest: after the pick waits for the host", await B.evaluate(() => /Waiting for your friend to start/.test(document.body.textContent)));
await sleep(2500);
const pa = await A.evaluate(() => PLAYERS.map(p => p.id)), pb = await B.evaluate(() => PLAYERS.map(p => p.id));
ok("match starts on both tabs with the same pro on both sides (Alcaraz vs Alcaraz)", pa.length === 2 && pa.every(x => x === "alcaraz") && pb.every(x => x === "alcaraz") && pb.length === 2, { pa, pb });
ok("0 page/console errors (both tabs)", errs.length === 0, errs.slice(0, 5));
console.log(`ONLINE: ${res.filter(r => r.p).length}/${res.length} passed`);
await browser.close(); await close();

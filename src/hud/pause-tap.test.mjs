// node src/hud/pause-tap.test.mjs — pure logic of the two-finger pause tap (src/hud/pause-tap.js).
import { createRequire } from "node:module";
const { create, P } = createRequire(import.meta.url)("./pause-tap.js");
let pass = 0, fail = 0; const t = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "ok  " : "FAIL"} ${name}`); };
{ const g = create(); g.down(1, 100, 100, 0); const s = g.down(2, 160, 100, 80); g.up(2, 150); t("two fingers 80 ms apart, lifted at 200 ms → pause", !!s && s.first === 1 && g.up(1, 200) === "pause"); }
{ const g = create(); g.down(1, 100, 100, 0); t("second finger after WITHIN_MS → no tap", g.down(2, 160, 100, P.WITHIN_MS + 1) === null); g.up(2, 400); t("…and no pause", g.up(1, 420) === null); }
{ const g = create(); g.down(1, 100, 100, 0); g.move(1, 100 + P.SLOP_PX + 1, 100); t("first finger moved past slop → no tap", g.down(2, 160, 100, 50) === null); }
{ const g = create(); g.down(1, 100, 100, 0); g.down(2, 160, 100, 50); g.move(2, 160, 100 + P.SLOP_PX + 2); g.up(2, 120); t("a tap finger moves past slop → no pause", g.up(1, 150) === null); }
{ const g = create(); g.down(1, 100, 100, 0); g.down(2, 160, 100, 50); g.up(2, 300); t("held longer than MAX_MS → no pause", g.up(1, P.MAX_MS + 1) === null); }
{ const g = create(); g.down(1, 100, 100, 0); g.down(2, 160, 100, 50); g.down(3, 200, 100, 60); g.up(3, 90); g.up(2, 100); t("three fingers → no pause", g.up(1, 120) === null); }
{ const g = create(); g.down(1, 100, 100, 0); t("one finger is young for WITHIN_MS, then not", g.young(1, 100) && !g.young(1, P.WITHIN_MS + 1)); t("one-finger tap → nothing", g.up(1, 100) === null); }
{ const g = create(); g.down(1, 100, 100, 0); g.down(2, 160, 100, 50); g.cancel(2); t("cancel ends the tap", !g.live() && g.up(1, 100) === null); }
console.log(`${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0);

// The start page is the first thing on screen (Ryan, Dec 26: "it goes straight to the" start page; the court used to show first).
// Run from the repo root: jsc tests/start-first.jsc.js
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
const html = readFile("index.html"), body = html.slice(html.indexOf("\n<body>\n"));
ok(html.indexOf("\n<body>\n") > 0, "index.html has its own <body> tag (without it the first script runs in the head)");
const tags = [...body.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<([a-z]+)([^>]*)>([^<]*)/g)].map(m => ({ tag: m[1], at: m[2], text: m[3].trim() }));
ok(tags[1].tag === "script" && /src="src\/start\/flow\.js/.test(tags[1].at), "the start flow is the first script of the page, before the court");
ok(tags[2].tag === "script" && tags[2].text === "StartFlow.open();", "it opens before anything else is on the page");
ok(!/<script/.test(html.slice(html.indexOf("</title>"), html.indexOf("\n<body>\n"))), "nothing loads ahead of it");
ok(tags[tags.length - 1].text === "StartFlow.ready();", "the page's last line fills the start page in");
ok((html.match(/<script src="src\/start\/flow\.js/g) || []).length === 1, "the start flow loads once");

// what the page says before the players have loaded = the real roster
globalThis.window = globalThis; globalThis.navigator = { platform: "" };
globalThis.document = { createElement: () => ({}), head: { appendChild() {} } };
globalThis.Profile = { best: () => "nadal" };        // ready() asks for your best pro
load("src/start/flow.js");
const P = StartFlow.PROS, seen = new Map();            // the match pair is in index.html, the other 20 in roster-serves.js
for (const src of [html.slice(html.indexOf("const ROSTER = [")).split("\n];")[0], readFile("src/serve/motion/roster-serves.js")])
  for (const m of src.matchAll(/heightM: *([\d.]+)/g)) { const near = src.slice(Math.max(0, m.index - 160), m.index + 160), one = re => [...near.matchAll(re)].sort((x, y) => Math.abs(x.index - 160) - Math.abs(y.index - 160))[0]?.[1];
    const last = one(/\blast: *"([^"]+)"/g), first = one(/\bfirst: *"([^"]+)"/g); if (last && first) seen.set(last.toUpperCase(), { name: first + " " + last[0] + last.slice(1).toLowerCase(), h: +m[1] }); }
const rows = [...seen.values()];
const top = Math.max(...rows.map(r => r.h)), low = Math.min(...rows.map(r => r.h));
ok(rows.length === P.n, "number of pros " + rows.length);
ok(P.m === top && rows.find(r => r.h === top).name === P.tallest, "tallest " + rows.find(r => r.h === top)?.name + " " + top);
ok(rows.some(r => r.h === low && r.name === P.shortest), "shortest " + low);
ok(Math.round((top - low) * 100) === P.gap, "gap");
ok(!StartFlow.isOpen(), "closed until opened"); StartFlow.ready(); ok(!StartFlow.isOpen(), "ready() alone opens nothing");
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");

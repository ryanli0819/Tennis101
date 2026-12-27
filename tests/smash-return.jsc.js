// A smash can't be smashed or driven flat back (Ryan, Dec 18), and the court floor has no grid.
// Run from the repo root: jsc tests/smash-return.jsc.js
const html = readFile("index.html"); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
const can = new Function(html.match(/const canSmash = [^\n]*/)[0] + "; return canSmash;")();
ok(!can({ type: "smash" }), "a smash can't be smashed back"); ok(!can({ type: "drive", isServe: true }), "nor a serve");
for (const type of ["lob", "drive", "slice"]) ok(can({ type }), "a high " + type + " can be smashed");
const triggers = html.match(/^.*ball\.z >= SMASH\.zMin.*$/gm);
ok(triggers.length === 2 && triggers.every(l => l.includes("canSmash(sh)")), "both smash triggers ask canSmash");
const flat = new Function("FLAT", "clamp", html.match(/let offSmash = false;[^\n]*\n[^\n]*/)[0] + "\n; return (o, z) => { offSmash = o; return flatAt(z); };")({ zLo: 1.1, zHi: 1.8 }, (v, a, b) => Math.min(b, Math.max(a, v)));
for (let z = 0; z < 3; z += 0.1) ok(flat(true, z) === 0, "no flat drive off a smash"); ok(flat(false, 2) === 1, "other high balls still flatten");
ok(html.split("\n").filter(l => l.includes("- FLAT.zLo)")).length === 1, "one flat rule");
const dv = html.split("\n").filter(l => /if \(volley && type === "drive"/.test(l)); ok(dv.length === 1 && dv[0].includes("!offSmash"), "a smash taken out of the air is blocked, never a deep volley");
ok(/hitVolley: [^\n]*was \|\| !!sh\.volley/.test(html), "online, his volley looks like one even when it arrives late");
ok(!/CourtSeams|courtFloorLayer/.test(html), "no grid on the court floor");
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");

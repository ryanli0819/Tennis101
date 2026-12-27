/* THE COMPUTER'S SHOT MIX (src/ball/shot-mix.js). Run: jsc tests/shot-mix.jsc.js */
load("src/ball/shot-mix.js"); const S = ShotMix; let n = 0, bad = []; const ok = (c, m) => { n++; if (!c && bad.length < 12) bad.push(m); };
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const all = {}, first = {}, len = 8; let withSlice = 0, same = 0, pairs = new Set(), tri = 0; const R = 4000;
for (let r = 0; r < R; r++) { const m = S.mood(rnd), seq = [];
  for (let k = 0; k < len; k++) { const c = { you: 10.8 + rnd() * 3, wide: rnd() * 4, ret: k === 0, noLob: false }, p = S.pick(m, c, rnd); seq.push(p.kind); all[p.kind] = (all[p.kind] || 0) + 1;
    ok(p.slice === !!S.K[p.kind].slice && p.lob === !!S.K[p.kind].lob, "flags"); if (k === 0) ok(!["drop", "lob"].includes(p.kind), "no drop shot or lob off a serve"); }
  for (let k = 1; k < len; k++) ok(!(S.K[seq[k]].slice && S.K[seq[k - 1]].slice), "two slices in a row: " + seq); for (let k = 2; k < len; k++) if (seq[k] === seq[k - 1] && seq[k] === seq[k - 2]) tri++;
  if (seq.some(x => S.K[x].slice)) withSlice++; pairs.add(seq.join()); first[seq[1]] = (first[seq[1]] || 0) + 1; }
ok(withSlice / R < 0.55, "too many rallies with a slice " + withSlice / R); const T = R * len, sl = (all.slice + all.drop) / T; ok(sl > 0.04 && sl < 0.14, "share of slices " + sl); ok(all.lob / T < 0.03, "few lobs from the back " + all.lob / T); for (const k of S.NAMES) ok(all[k] > 0, "never plays " + k);
for (const k of S.NAMES) ok(all[k] / T < 0.32, "one shot too common: " + k); ok(pairs.size > R * 0.97, "rallies repeat: " + pairs.size); ok(tri / (R * 6) < 0.03, "three the same in a row " + tri / (R * 6));
// you at the net: he lobs or passes, never lifts a soft one up; and the hard opponent never lobs
{ const c = {}, h = {}; for (let r = 0; r < 4000; r++) { const m = S.mood(rnd), p = S.pick(m, { you: 4, wide: 2 }, rnd), q = S.pick(S.mood(rnd), { you: 4, wide: 2, noLob: true }, rnd); c[p.kind] = (c[p.kind] || 0) + 1; h[q.kind] = 1; } ok(c.lob / 4000 > 0.08 && c.lob / 4000 < 0.3, "lobs over the net player " + c.lob / 4000); ok(!c.drop, "no drop shot to a net player"); ok(!h.lob, "noLob"); }
// the target: always in the court, on the receiver's half, down the line is his own side, cross the other
for (let r = 0; r < 20000; r++) { const from = { x: (rnd() - 0.5) * 9, y: 12 }, you = { x: (rnd() - 0.5) * 8, y: -12 }, k = S.NAMES[r % S.NAMES.length], t = S.target(k, { from, you, sign: -1, wideX: 3.9 }, rnd);
  ok(Math.abs(t.x) <= 4.0 && t.y < 0 && t.y >= -11.4, "outside: " + k + JSON.stringify(t)); if (Math.abs(from.x) > 0.1 && k === "line") ok(t.x * from.x > 0, "line"); if (Math.abs(from.x) > 0.1 && (k === "cross" || k === "angle")) ok(t.x * from.x < 0, "cross"); }
print(bad.length ? "FAIL\n" + bad.join("\n") : `ALL PASS (${n}) slices ${(100 * sl).toFixed(1)}% of shots, in ${(100 * withSlice / R).toFixed(0)}% of 8-shot rallies; ` + S.NAMES.map(k => k + " " + (100 * all[k] / T).toFixed(0)).join(", "));

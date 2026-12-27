// Sweat and wet shirts (Ryan, Dec 26): 0 to 1, effort makes sweat, the shirt lags behind, a towel dries the skin only, a dry shirt after a set.  jsc tests/sweat.jsc.js
load("src/body/skin-fx.js"); load("src/court/towel.js"); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
const R = Sweat.R, two = v => v.toFixed(2), fin = p => Number.isFinite(p.sweat) && Number.isFinite(p.wet) && p.sweat >= 0 && p.sweat <= 1 && p.wet >= 0 && p.wet <= 1, man = (s, w) => ({ sweat: s, wet: w });
const go = (p, secs, o, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) Sweat.step(p, { dt, ...o }); return p; }, body = { kg: 77, stam: 80, surface: "hard" };

// always 0..1 and never NaN, whatever is missing
for (let i = 0; i < 400; i++) { const p = Math.random() < 0.3 ? {} : man(Math.random(), Math.random()), o = { dt: Math.random() * 3, effort: Math.random() * 3 - 1, kg: 50 + Math.random() * 70, stam: Math.random() * 140 - 20, surface: ["hard", "clay", "grass", "ice"][i % 4] }; for (let k = 0; k < 300; k++) Sweat.step(p, o); ok(fin(p), "stays in 0-1 " + JSON.stringify(p)); }
for (const o of [{}, { dt: 0.1 }, { dt: 0.1, effort: NaN, kg: NaN, stam: undefined, surface: null }, { dt: NaN, effort: 1 }]) for (const p of [{}, { sweat: NaN, wet: undefined }, man(0.5, 0.5)]) { Sweat.step(p, o); ok(fin(p), "missing fields " + JSON.stringify(o)); }
for (const f of [Sweat.towel, Sweat.shirt, Sweat.fresh]) { const p = {}; f(p); Sweat.step(p, { dt: 0.1, effort: 1 }); ok(fin(p), "from an empty player"); }

// running makes sweat, standing dries the skin slowly
{ const p = man(0.1, 0), a = []; for (let k = 0; k < 6; k++) { go(p, 20, { ...body, effort: 0.8 }); a.push(p.sweat); } ok(a.every((v, i) => !i || v > a[i - 1]), "running: more and more"); ok(a[5] > 0.5, "two hard minutes show " + two(a[5]));
  const top = p.sweat; go(p, 25, { ...body, effort: 0 }); ok(p.sweat < top, "standing dries"); ok(p.sweat > top * 0.85, "but slowly " + two(top) + " > " + two(p.sweat)); }
{ const f = e => go(man(0.1, 0), 60, { ...body, effort: e }).sweat; ok(f(0.3) < f(0.6) && f(0.6) < f(1), "harder running, more sweat"); }
// the same in 60 or 120 steps a second
{ const a = go(man(0.1, 0), 120, { ...body, effort: 0.6 }, 1 / 60), b = go(man(0.1, 0), 120, { ...body, effort: 0.6 }, 1 / 120); ok(Math.abs(a.sweat - b.sweat) < 0.004 && Math.abs(a.wet - b.wet) < 0.004, "frame rate changes nothing"); }
// the shirt lags behind the skin
{ const p = man(0.1, 0); let ts = 0, tw = 0; for (let t = 1; t < 3000; t++) { go(p, 1, { ...body, effort: 0.6 }); if (!ts && p.sweat > 0.5) ts = t; if (!tw && p.wet > 0.5) tw = t; } ok(ts && tw > ts * 1.5, `shirt after the skin: ${ts} s, ${tw} s`); print(`steady running: skin half wet after ${ts} s, shirt after ${tw} s`); }
// a heavier pro, clay and a tired body sweat more
{ const f = o => go(man(0.1, 0), 120, { ...body, effort: 0.6, ...o }); ok(f({ kg: 91 }).sweat > f({ kg: 69 }).sweat && f({ kg: 91 }).wet > f({ kg: 69 }).wet, "heavier"); ok(f({ surface: "clay" }).sweat > f({ surface: "grass" }).sweat && f({ surface: "grass" }).sweat > f({ surface: "hard" }).sweat, "clay (hot afternoon) over grass over hard (night)"); ok(f({ stam: 20 }).sweat > f({ stam: 100 }).sweat, "tired"); }
// towel, dry shirt, new match
{ const p = man(0.9, 0.7); Sweat.towel(p); ok(p.sweat < 0.6 && p.sweat > 0.3 && p.wet === 0.7, "a towel dries the skin, not the shirt"); const q = man(0.9, 0.7); for (let k = 0; k < 90; k++) Sweat.towel(q, 1 / 90); ok(Math.abs(q.sweat - p.sweat) < 1e-9, "wiped bit by bit: the same");
  Sweat.shirt(p); ok(p.wet <= 0.1 && p.sweat > 0, "a dry shirt, the same skin"); const f = man(1, 1); Sweat.fresh(f); ok(f.wet === 0 && f.sweat === R.warm, "a new match starts warm and dry"); }

// the pace of a real match: 10 s of play, 5 s between points, 6 points a game, and the game's own towel breaks (src/court/towel.js), mean of 40 sets. Effort as measured in the game
// (mean of effort^1.4 in play: 0.37 for a robot that never stops running, 0.31 for the computer; 0.07 between points)
const e = (m, t) => Math.pow(m * (1 + 0.5 * Math.sin(t * 2.1)), 1 / 1.4), rows = {}, N = 40;
const set = (surface, kg, rally, towels) => { const out = Array.from({ length: 10 }, () => ({ sweat: 0, wet: 0 })); for (let m = 0; m < N; m++) { let seed = m * 7919 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, p = {}; Sweat.fresh(p); let st = 100, t = 0, since = 1;
  for (let g = 1; g <= 10; g++) for (let q = 0; q < 6; q++) { for (let s = 0; s < rally; s += 0.05, t += 0.05) { st = Math.max(20, st - 0.02); Sweat.step(p, { dt: 0.05, effort: e(0.33, t), kg, stam: st, surface }); }
    if (q === 5) { out[g - 1].sweat += p.sweat / N; out[g - 1].wet += p.wet / N; } since++; let rest = 5; if (towels && Towel.want({ sweat: p.sweat, since, long: rally, games: q === 5 && g % 2 === 1, serving: g % 2 === 0 }, rnd())) { Sweat.towel(p); since = 0; rest += 2.7; }
    for (let s = 0; s < rest; s += 0.05) Sweat.step(p, { dt: 0.05, effort: e(0.07, s), kg, stam: st, surface }); st = Math.min(100, st + 5); } } return out; };
for (const [name, a] of [["hard, 77 kg", ["hard", 77, 10, 1]], ["grass, 77 kg", ["grass", 77, 10, 1]], ["clay, 91 kg", ["clay", 91, 10, 1]], ["hard, 69 kg", ["hard", 69, 10, 1]], ["hard, 77 kg, no towel (online)", ["hard", 77, 10, 0]], ["hard, 77 kg, 5 s rallies", ["hard", 77, 5, 1]]]) { const o = rows[name] = set(...a); print(name.padEnd(31) + "game 1-10  sweat " + o.map(p => two(p.sweat)).join(" ") + "\n" + " ".repeat(42) + "shirt " + o.map(p => two(p.wet)).join(" ")); }
for (const k in rows) if (!/5 s/.test(k)) { const o = rows[k]; ok(o[0].sweat < 0.55, k + ": not soaked after one game"); ok(o[2].sweat >= 0.48 && o[3].sweat >= 0.45, k + ": visibly sweaty after 3 or 4 games " + two(o[3].sweat)); ok(o[0].wet < o[0].sweat && o[1].wet < o[1].sweat && o[1].wet < 0.4, k + ": the shirt comes later"); ok(o[8].wet >= 0.6, k + ": shirt clearly wet by the end of the set " + two(o[8].wet)); ok(o[8].wet < 0.95, k + ": and still has dry cloth to show it"); }

// mask(): a tiny made-up picture, 200 px wide: the body on the left, the head's picture, then the arms' copy
{ const pw = 60, hx = 64, headW = 40, ax = 110, W = 170, a = new Uint8ClampedArray(W * 800 * 4), aa = new Uint8ClampedArray(W * 800 * 4), C = { skin: [214, 150, 104], shirt: [30, 50, 110], shorts: [240, 240, 240], hair: [50, 32, 20], sock: [246, 246, 246], sleeve: [236, 236, 240], out: [20, 14, 12] };
  const box = (A, x0, x1, y0, y1, c, sh = 0) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = 4 * (y * W + x), k = 1 + sh * Math.sin(x * 0.9 + y * 0.3); for (let q = 0; q < 3; q++) A[i + q] = c[q] * k; A[i + 3] = 255; } };
  box(a, 0, pw, 118, 190, C.shirt, 0.1); box(a, 24, 36, 118, 150, C.skin, 0.06); box(a, 0, pw, 190, 380, C.shirt, 0.12); box(a, 0, pw, 380, 500, C.shorts, 0.03); box(a, 5, 25, 500, 640, C.skin, 0.1); box(a, 35, 55, 500, 640, C.skin, 0.1); box(a, 5, 25, 640, 800, C.sock); box(a, 35, 55, 640, 800, C.sock);
  box(a, hx, hx + headW, 0, 50, C.hair); box(a, hx, hx + headW, 50, 140, C.skin, 0.08); box(a, hx, hx + headW, 140, 152, C.shirt); box(aa, 5, 25, 150, 250, C.shirt, 0.1); box(aa, 5, 25, 250, 470, C.skin, 0.1); box(aa, 35, 55, 150, 250, C.shirt, 0.1); box(aa, 35, 55, 250, 420, C.sleeve); box(aa, 35, 55, 420, 470, C.skin);
  const m = SkinFX.mask({ a, aa, W, ax, pw, hem: 380, hx, headW, lab: null, skin: C.skin, face: C.skin, shirt: C.shirt, shorts: C.shorts }), at = (x, y) => { const i = 4 * ((y >> 1) * m.w + (x >> 1)); return ["skin", "shirt", "shorts"].filter((_, q) => m.data[i + q] > 200).join() || "none"; };
  const want = [[30, 130, "skin", "neck in the collar"], [10, 140, "shirt", "shoulder"], [30, 280, "shirt", "chest"], [30, 372, "shirt", "just above the hem"], [30, 420, "shorts", "shorts"], [15, 560, "skin", "leg"], [45, 620, "skin", "other leg"], [15, 680, "none", "sock"], [45, 760, "none", "shoe"], [hx + 20, 90, "skin", "face"], [hx + 20, 20, "none", "hair"], [ax + 15, 200, "shirt", "sleeve"], [ax + 15, 320, "skin", "forearm"], [ax + 15, 450, "skin", "hand"], [ax + 45, 340, "none", "white arm sleeve"], [2, 700, "none", "beside him"]];
  const arms = () => [[5, 25], [35, 55], [5, 25], [35, 55]], m2 = (box(aa, 5, 25, 270, 290, C.shirt), SkinFX.mask({ a, aa, W, ax, pw, hem: 380, hx, headW, lab: null, skin: C.skin, face: C.skin, shirt: C.shirt, shorts: C.shorts, arms })), px2 = (x, y, q) => m2.data[4 * ((y >> 1) * m2.w + (x >> 1)) + q];
  ok(px2(ax + 15, 200, 1) > 200, "his sleeve is shirt"); ok(px2(ax + 15, 280, 1) === 0 && px2(ax + 15, 280, 0) === 0, "a band below his own skin is not, whatever its colour");
  ok(m.w === W >> 1 && m.h === 400 && m.data.length === m.w * m.h * 4, "half size"); for (const [x, y, k, name] of want) ok(at(x, y) === k, `mask ${name}: ${at(x, y)}, not ${k}`); }

// the shader's text is whole, and nothing here writes to the game
ok(["VERT_OUT", "VERT", "FRAG_IN", "FRAG"].every(k => typeof SkinFX[k] === "string" && (SkinFX[k].match(/\{/g) || []).length === (SkinFX[k].match(/\}/g) || []).length && (SkinFX[k].match(/\(/g) || []).length === (SkinFX[k].match(/\)/g) || []).length), "brackets in the shader");
{ const src = readFile("src/body/skin-fx.js"); ok(!/\b(pos|rally|BODY|PLAYERS|stam\s*=)\b\s*[\[.=]/.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "")), "looks only: it never writes speed, reach, stamina or the ball"); }
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");

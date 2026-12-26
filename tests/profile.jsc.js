// Points earned by playing, spent on your pros (src/profile/profile.js). Run from the repo root: jsc tests/profile.jsc.js
globalThis.window = globalThis; const box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { delete box[k]; } };
load("src/skills/player-skills.js"); load("src/skills/skills.js"); load("src/profile/profile.js");
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c && bad++ < 20) print("FAIL " + m); };
const P = Profile, S = JSON.stringify;
ok(Object.keys(PLAYER_SKILLS).length === 22, "22 pros");
ok(P.xp() === 0 && P.free() === 0 && P.why("sinner", "speed") === "points", "a new player has nothing to spend");
// earning
P.start("tien", "bot"); P.point({ won: true, active: true }); ok(P.xp() === 0, "a point waits for a challenge"); P.undo(); P.settle(); ok(P.xp() === 0, "a point taken back gives nothing");
P.point({ won: true, active: false }); P.settle(); ok(P.xp() === 0, "sitting out gives nothing");
P.point({ won: false, active: true }); P.settle(); ok(P.xp() === 10, "a lost point counts too");
P.point({ won: true, game: true, active: true }); P.settle(); ok(P.xp() === 50, "a won game: 10 + 10 + 20");
let r = P.finish(true); ok(r.xp === 250 && P.stats("tien").won === 1 && P.stats("tien").played === 1, "a won match " + S(r)); ok(S(P.finish(true)) === S(r) && P.xp() === 250, "the result can show twice, the bonus comes once");
P.point({ won: true, active: true }); P.settle(); ok(P.xp() === 250, "nothing after the match");
P.start("tien", "pro"); P.point({ won: true, active: true }); P.settle(); ok(P.xp() === 280, "the real Sinner x1.5"); P.start("tien", "bot"); P.finish(true); ok(P.stats("tien").played === 2 && P.stats("tien").won === 1, "a match you never played is not a match");
// spending
const give = xp => P.set({ ...P.get(), xp }); give(500 * 40);
ok(P.free() === 40, "500 XP a point"); const s0 = getSkills("sinner").speed; ok(P.add("sinner", "speed") && P.free() === 39 - (s0 + 1 > 18 ? 2 : s0 + 1 > 15 ? 1 : 0), "one step");
ok(getSkills("sinner").speed === s0 + 1 && getSkills("sinner", "near").speed === s0 + 1, "you play with it"); ok(getSkills("sinner", "far").speed === s0, "the opponent never does");
getSkills.official = true; ok(getSkills("sinner").speed === s0, "never online"); getSkills.official = false;
ok(P.take("sinner", "speed") && P.free() === 40 && !P.take("sinner", "speed") && getSkills("sinner").speed === s0, "a step can be taken back, once");
give(5e6); let c = 0; for (const s of SKILLS) while (P.add("alcaraz", s.id)) c++; ok(c === P.MAX_PLUS && P.why("alcaraz", "control") === "full", "at most " + P.MAX_PLUS + " steps a pro: " + c);
for (const id in PLAYER_SKILLS) for (const s of SKILLS) ok(getSkills(id)[s.id] <= 20, "never over 20");
ok(!P.add("nobody", "speed") && !P.add("sinner", "luck") && !P.add("__proto__", "speed"), "unknown names change nothing");
// storage and the internet are never trusted
for (const raw of [null, 5, "x", [], {}, { v: 2 }, { v: 2, xp: "1e9", pros: 7 }, { v: 2, xp: NaN, pros: { sinner: null } }, { v: 2, xp: -5, name: {}, best: "__proto__", pros: { __proto__: { plus: { speed: 9 } } } }]) { const q = P.clean(raw); ok(q.xp === 0 && q.name === "" && q.best === "" && !Object.keys(q.pros).length, "junk is empty: " + S(raw)); }
let q = P.clean({ v: 2, xp: 1e99, name: "<img src=x onerror=1>  Ace\u202e", best: "nadal", pros: { nadal: { played: 2.7, won: 99, plus: { speed: 99, luck: 4, serve: 99 } }, hacker: { played: 1 } }, extra: 1 });
ok(q.xp === 5e6 && !/[<>=\u202e]/.test(q.name) && q.name.length <= 14 && q.pros.nadal.played === 2 && q.pros.nadal.won === 2 && Object.values(q.pros.nadal.plus).reduce((a, b) => a + b) <= 10 && !q.pros.hacker && !q.extra && !q.pros.nadal.plus.luck, "out of range is cut " + S(q));
q = P.clean({ v: 2, xp: 1000, pros: { sinner: { plus: { netPlay: 10 } }, nadal: { plus: { speed: 10 } } } }); P.set(q); ok(P.free() >= 0 && Object.keys(q.pros).length >= 1, "never more spent than earned " + P.free());
ok(P.setName("  Ryan   the Ace player!! ") === "Ryan the Ace p", "name " + P.name());
// two copies
const mk = (xp, plus, played = 0, name = "") => P.clean({ v: 2, xp, name, pros: { sinner: { played, won: 0, plus } } });
const was = mk(5000, { netPlay: 1 }, 3), mine = mk(5600, { netPlay: 2 }, 4), theirs = mk(6000, { netPlay: 1 }, 5);
q = P.merge(was, mine, theirs); ok(q.xp === 6600 && q.pros.sinner.played === 6 && q.pros.sinner.plus.netPlay === 2, "both devices' points add up " + S(q));
ok(S(P.merge(q, q, q)) === S(q), "nothing new changes nothing");
q = P.merge(P.fresh(), mk(700, { netPlay: 1 }, 1, "Guest"), mk(6000, { serve: 1 }, 5, "Ryan"), true); ok(q.xp === 6700 && q.name === "Ryan" && q.pros.sinner.plus.serve === 1 && !q.pros.sinner.plus.netPlay && q.pros.sinner.played === 6, "signing in adds your points and keeps the account's choices " + S(q));
q = P.merge(P.fresh(), mk(700, { netPlay: 1 }, 1, "Guest"), null, true); ok(q.xp === 700 && q.name === "Guest" && q.pros.sinner.plus.netPlay === 1, "a new account starts with what you have");
ok(P.merge(mk(5000, { netPlay: 2 }), mk(5000, {}), mk(5000, { netPlay: 2 })).pros.sinner === undefined, "a step taken back is taken back everywhere");
ok(P.keeps() && !("tennis101.profile.try" in box), "this browser keeps data"); const realSet = localStorage.setItem; localStorage.setItem = () => { throw new Error("blocked"); }; ok(!P.keeps() && P.setName("Still here") === "Still here", "blocked storage: said so, and the game goes on"); localStorage.setItem = realSet;
print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");

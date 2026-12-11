// PROFILE block logic (src/lockerroom/gallery.js profileRows / ageOn) + the generated src/players/profiles.js.
// Runs without node (macOS JavaScriptCore), from the repo root:
//   /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tests/gallery/profile-rows.jsc.js
// (the gallery file only DEFINES things when there is no document, so it loads here as logic only)
var window = globalThis, module = { exports: {} };   // gallery.js exports its logic through module.exports when there is no document
load("src/players/profiles.js");
load("src/lockerroom/gallery.js");
var L = module.exports.GalleryLogic, PP = globalThis.PlayerProfiles, fails = 0, n = 0;
function t(name, ok, info) { n++; if (!ok) fails++; print((ok ? "PASS " : "FAIL ") + name + (ok || info === undefined ? "" : "  " + JSON.stringify(info))); }
var today = new Date(2026, 11, 10);

t("ageOn: before / on / after the birthday", L.ageOn("2001-08-16", today) === 25 && L.ageOn("2005-12-10", today) === 21 && L.ageOn("2005-12-11", today) === 20 && L.ageOn("x", today) === null);
var ids = Object.keys(PP);
t("PlayerProfiles has the 22 roster pros", ids.length === 22, ids.length);
var dashes = [];
ids.forEach(function (id) {
  var r = L.profileRows({ id: id }, PP[id], today);
  r.items.forEach(function (it) { if (it.gap) dashes.push(id + "." + it.key); });
  if (r.items.length !== 8) dashes.push(id + ": " + r.items.length + " items");
});
t("no '—' in any profile tile for the 22 pros (every value is in profiles.js)", dashes.length === 0, dashes);
var s = L.profileRows({ id: "sinner" }, PP.sinner, today), by = {};
s.items.forEach(function (it) { by[it.key] = it.t; });
t("Sinner: AGE 25, RANK #2, CAREER HIGH #1, TITLES 30, SLAMS 5, W–L 365–89, RH · 2HBH, 2018",
  by.age === "25" && by.rank === "#2" && by.high === "#1" && by.titles === "30" && by.slams === "5" && by.wl === "365–89" && by.plays === "RH · 2HBH" && by.pro === "2018", by);
t("Sinner aria lists the slams", /5 Grand Slam titles \(AO 2024, USO 2024, AO 2025, WIM 2025, WIM 2026\)/.test(s.aria), s.aria);
var f = L.profileRows({ id: "federer" }, PP.federer, today), fb = {};
f.items.forEach(function (it) { fb[it.key] = it.t; });
t("Federer: RETIRED, RH · 1HBH, 20 slams", fb.rank === "RETIRED" && fb.plays === "RH · 1HBH" && fb.slams === "20" && /retired/.test(f.aria), fb);
var nb = {}; L.profileRows({ id: "nadal" }, PP.nadal, today).items.forEach(function (it) { nb[it.key] = it.t; });
t("Nadal: RETIRED, LH · 2HBH", nb.rank === "RETIRED" && nb.plays === "LH · 2HBH", nb);
var none = L.profileRows({ id: "zz" }, undefined, today);
t("no profile: every tile is '—' and the gap is named", none.items.every(function (it) { return it.gap && it.t === L.DASH; }) && none.gaps[0] === "PlayerProfiles(zz)", none.gaps);
var part = L.profileRows({ id: "q" }, { born: "2000-01-01", status: "active", rank: null, hand: "left", backhand: "two-handed", won: 3 }, today), pb = {};
part.items.forEach(function (it) { pb[it.key] = it; });
t("partial profile: missing rank / W–L are '—' and listed as gaps", pb.rank.t === L.DASH && pb.wl.t === L.DASH && pb.age.t === "26" && part.gaps.indexOf("profile rank(q)") >= 0, part.gaps);
print(fails ? fails + " of " + n + " FAILED" : "ALL PASS (" + n + ")");

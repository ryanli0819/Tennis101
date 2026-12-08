// Walk-on from film (Grokbot, datasets/walkon/walkon.grok.json): the beat data matches the researched order, every
// source it cites exists, every pro has a bag/wave hand, missing data throws, and skip / the end hand over exactly once.
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const D = require("../src/walkon/walkon-data.js");
const W = require("../src/walkon/walkon.js");
const H = require("../src/players/handedness.js");
const film = JSON.parse(readFileSync(new URL("../datasets/walkon/walkon.grok.json", import.meta.url), "utf8"));
const srcIds = new Set(film.sources.map(s => s.id));

test("beats: same order as the film research, start times rising, inside the walk-on", () => {
  assert.deepEqual(D.BEATS.map(b => b.name), film.beats.map(b => b.name));
  assert.deepEqual(D.BEATS.map(b => b.name), ["tunnel", "emerge", "wave", "bench", "coin_toss", "photo", "first_ball"]);
  for (let i = 1; i < D.BEATS.length; i++) assert.ok(D.BEATS[i].t0 > D.BEATS[i - 1].t0, D.BEATS[i].name);
  assert.equal(D.BEATS[0].t0, 0);
  assert.ok(D.BEATS.at(-1).t0 < D.T_END);
  for (const b of D.BEATS) assert.equal(W.beatAt(b.t0 + 0.01), b.name);
});

test("every source id the data cites exists in walkon.grok.json", () => {
  const text = readFileSync(new URL("../src/walkon/walkon-data.js", import.meta.url), "utf8")
    + readFileSync(new URL("../src/walkon/walkon.js", import.meta.url), "utf8") + JSON.stringify(film.beats) + JSON.stringify(film.ball_kids) + JSON.stringify(film.photo) + JSON.stringify(film.eye_view);
  const cited = new Set(text.match(/\bs\d{1,2}\b/g));
  assert.ok(cited.size >= 10);
  for (const id of cited) assert.ok(srcIds.has(id), `cited ${id} is not in sources[]`);
  for (const s of film.sources) assert.match(s.url, /^https:\/\//, s.id);
});

test("carry: every pro in the handedness table, lefties are exactly Shelton, Tien and Nadal", () => {
  assert.deepEqual(Object.keys(D.CARRY).sort(), [...H.ids].sort());
  assert.deepEqual(H.ids.filter(H.lefty).sort(), ["nadal", "shelton", "tien"]);
  for (const id of H.ids) {
    const c = D.carry(id);
    assert.ok(["left", "right"].includes(c.bag) && ["left", "right"].includes(c.wave), id);
    assert.ok(["MEASURED", "GAME-DESIGN"].includes(c.label), id);
  }
  assert.equal(D.carry("nadal").label, "MEASURED");
  for (const id of ["shelton", "tien"]) assert.equal(D.carry(id).bag, "left", id);
});

test("venues: each court maps to its slams, every slam and session exists, unknown keys throw", () => {
  assert.deepEqual(D.venueFor("grass"), ["wimbledon"]);
  assert.deepEqual(D.venueFor("clay"), ["roland-garros"]);
  assert.deepEqual(D.venueFor("hard"), ["us-open", "australian-open"]);
  for (const [id, s] of [["wimbledon", "day"], ["roland-garros", "day"], ["roland-garros", "night"], ["us-open", "night"], ["australian-open", "night"]]) assert.ok(D.venue(id, s).tunnel, id + s);
  assert.throws(() => D.venueFor("carpet"));
  assert.throws(() => D.venue("queens", "day"));
  assert.throws(() => D.venue("wimbledon", "dusk"));
  assert.throws(() => D.carry("nobody"));
});

const look = () => ({ skin: "#e1b48b", hair: ["#2a2a2a", "#111111", "#444444"], L: {}, racket: { frame: "#111111", accent: "#cc0000", strings: "#eeeeee" } });
const pro = id => ({ id, lefty: H.lefty(id), heightM: 1.9, shirt: "#ffffff", shorts: "#ffffff" });
const cfg = (over = {}) => ({ you: pro("sinner"), opp: pro("alcaraz"), venue: "wimbledon", session: "day", look, ...over });

test("prepare throws on any missing key (no defaults)", () => {
  for (const k of ["you", "opp", "venue", "session", "look"]) { const c = cfg(); delete c[k]; assert.throws(() => W.prepare(c), new RegExp(k)); }
  assert.throws(() => W.prepare(cfg({ you: { ...pro("sinner"), shirt: undefined } })), /shirt/);
  assert.throws(() => W.prepare(cfg({ look: () => ({ ...look(), racket: undefined }) })), /racket/);
  assert.throws(() => W.prepare(cfg({ venue: "queens" })));
  assert.equal(W.prepare(cfg({ you: pro("nadal"), venue: "roland-garros" })).you.lefty, true);
});

test("skip hands over once; stepping to the end hands over once", () => {
  const w = W.create(); let n = 0;
  assert.throws(() => w.start(null, cfg()));
  w.start(() => n++, cfg());
  assert.equal(w.active(), true); assert.equal(w.beat(), "tunnel");
  w.skip(); w.skip(); assert.equal(n, 1); assert.equal(w.active(), false);
  assert.equal(w.step(1), false); assert.equal(n, 1);
  const w2 = W.create(); let m = 0; const seen = [];
  w2.start(() => m++, cfg({ you: pro("shelton"), venue: "us-open", session: "night" }));
  while (w2.step(0.1)) if (seen.at(-1) !== w2.beat()) seen.push(w2.beat());
  assert.equal(m, 1); assert.equal(w2.active(), false);
  assert.deepEqual(seen, D.BEATS.map(b => b.name));
});

// ONE venue choice drives the locker room, the walk-on and the surface (start flow court step; locker room + walk-on commit).
test("one shared venue list: the locker-room venues and the walk-on stadiums are the same four ids, with the same surface", () => {
  const LV = require("../src/lockerroom/venues.js").LockerVenues || globalThis.LockerVenues;
  assert.deepEqual(LV.VENUES.map(v => v.id).sort(), Object.keys(D.VENUES).sort());
  for (const v of LV.VENUES) {
    assert.ok(D.venueFor(v.surface).includes(v.id), v.id + " is a walk-on venue of its surface " + v.surface);
    assert.equal(D.VENUES[v.id].surface, v.surface, v.id);
  }
});

test("the start flow has ONE venue choice: no second 'Walk out in' picker, no hard-coded city list", () => {
  const f = readFileSync(new URL("../src/start/flow.js", import.meta.url), "utf8");
  assert.ok(!/Walk out in|VENUE_NAME|WalkOnData/.test(f));
  assert.ok(/radio\(v\.querySelector\("#sfCourt"\), venues\(\)\.VENUES/.test(f));
});

/* The scoring rules in CLAUDE.md, against the real functions in index.html. Run: jsc tests/scoring.jsc.js */
const page = read("index.html"), from = page.indexOf('const cfg = { bestOf'), to = page.indexOf("SCOREBOARD RENDER"), src = page.slice(from, page.lastIndexOf("/*", to));
let n = 0, bad = 0; const ok = (c, w) => { n++; if (!c && bad++ < 12) print("FAIL " + w); }, eq = (a, b, w) => ok(JSON.stringify(a) === JSON.stringify(b), w + ": " + JSON.stringify(a) + ", expected " + JSON.stringify(b));
ok(from > 0 && to > from && /function umpireCall/.test(src), "the scoring part of index.html was not found");
const E = new Function(src + "\nreturn { cfg, point: awardPoint, call: umpireCall, labels: pointLabels, start(o) { Object.assign(cfg, { bestOf: 3, tbTo: 7, firstServer: 0 }, o); S = freshState(); history = []; }, get s() { return S; } };")();
const pts = (...w) => w.forEach(p => E.point(p)), game = p => pts(p, p, p, p), games = (...w) => w.forEach(game);
/* a game, the server's score first */
E.start(); eq(E.call(), "LOVE ALL", "0-0"); pts(0); eq([E.call(), E.labels()], ["15–LOVE", ["15", "0"]], "15-0"); pts(1); eq(E.call(), "15 ALL", "15-15"); pts(1, 1); eq([E.call(), E.labels()], ["15–40", ["15", "40"]], "15-40");
pts(1); eq([E.s.games, E.s.server, E.s.points], [[0, 1], 1, [0, 0]], "a break to 15, then the other one serves"); pts(0); eq(E.call(), "LOVE–15", "the new server's score comes first");
/* deuce and advantage */
E.start(); pts(0, 0, 0, 1, 1, 1); eq([E.call(), E.labels()], ["DEUCE", ["40", "40"]], "40-40");
for (let k = 0; k < 5; k++) { pts(0); eq([E.call(), E.labels()], ["AD IN", ["AD", ""]], "advantage server"); pts(1); eq(E.call(), "DEUCE", "back to deuce"); pts(1); eq([E.call(), E.labels()], ["AD OUT", ["", "AD"]], "advantage receiver"); pts(0); eq(E.call(), "DEUCE", "back to deuce again"); }
eq(E.s.games, [0, 0], "nobody wins a game from deuce with one point"); pts(1, 1); eq(E.s.games, [0, 1], "two points from deuce win it");
/* sets: 6-0 to 6-4, 7-5, never 6-5 */
for (let lost = 0; lost <= 4; lost++) { E.start(); for (let k = 0; k < lost; k++) games(0, 1); for (let k = lost; k < 6; k++) { eq(E.s.sets.length, 0, "no set before six games"); game(0); } eq([E.s.sets[0].g, E.s.sets[0].tb, E.s.setsWon], [[6, lost], null, [1, 0]], "6-" + lost); }
E.start(); for (let k = 0; k < 5; k++) games(0, 1); game(0); eq([E.s.games, E.s.sets.length, E.s.tb], [[6, 5], 0, false], "6-5 goes on"); game(0); eq(E.s.sets[0].g, [7, 5], "7-5");
/* tiebreaks to 7 and 10, by two, with the serve order */
for (const tbTo of [7, 10]) for (const first of [0, 1]) for (const win of [0, 1]) for (const lose of [0, 3, tbTo - 2, tbTo - 1, tbTo + 4]) {
  E.start({ tbTo, firstServer: first }); for (let k = 0; k < 6; k++) games(0, 1); eq([E.s.tb, E.s.games], [true, [6, 6]], "6-6 is a tiebreak"); const starter = E.s.server; eq(starter, first, "after twelve games the first server is due again");
  const top = Math.max(tbTo, lose + 2), order = []; for (let k = 0; k < lose; k++) order.push(k % 2 ? 1 - win : win, k % 2 ? win : 1 - win); while (order.filter(p => p === win).length < top) order.push(win);
  order.forEach((p, k) => { eq([E.s.sets.length, E.s.server], [0, Math.floor((k + 1) / 2) % 2 ? 1 - starter : starter], `tiebreak to ${tbTo}, point ${k + 1}: who serves`); if (k === 3) { const [a, b] = [E.s.points[E.s.server], E.s.points[1 - E.s.server]]; eq(E.call(), a === b ? `${a} ALL` : `${a}–${b}`, "a tiebreak is called in plain numbers"); } pts(p); });
  const tb = win ? [lose, top] : [top, lose], g = win ? [6, 7] : [7, 6]; eq(E.s.sets, [{ g, tb, winner: win }], `7-6 (${lose})`); eq([E.s.server, E.s.tb, E.s.points, E.s.games], [1 - starter, false, [0, 0], [0, 0]], "the receiver of the first tiebreak point serves the next set"); }
/* the serve order runs on over sets of any length */
E.start(); games(0, 0, 0, 1, 0, 0, 0); eq([E.s.sets[0].g, E.s.server], [[6, 1], 1], "after seven games the other one serves");
/* best of 3 and of 5 */
for (const [bestOf, need] of [[3, 2], [5, 3]]) for (const loser of Array.from({ length: need }, (_, k) => k)) { E.start({ bestOf }); for (let k = 0; k < loser; k++) for (let j = 0; j < 6; j++) game(1); for (let k = 0; k < need; k++) { ok(!E.s.over, "over too soon"); for (let j = 0; j < 6; j++) game(0); }
  eq([E.s.over, E.s.winner, E.s.setsWon, E.call()], [true, 0, [need, loser], "GAME, SET AND MATCH"], `best of ${bestOf}, ${need}-${loser}`); const was = JSON.stringify(E.s); pts(1, 1, 1, 1); eq(JSON.stringify(E.s), was, "a point after the match"); }
print(bad ? bad + " FAILED of " + n : "ALL PASS (" + n + ")");

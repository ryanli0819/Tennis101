// Dump what the browser would hold after loading the given scripts (data-only; node vm, no browser).
// usage: node dump_runtime.js <repo> <out.json> <script1> [script2 ...]   (scripts relative to src/serve/motion)
const fs = require("fs"), vm = require("vm"), path = require("path");
const [repo, out, ...files] = process.argv.slice(2);
const win = { ROSTER: undefined }; win.window = win; win.performance = { now: () => 0 };
const ctx = vm.createContext(win);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(repo, "src/serve/motion", f), "utf8"), ctx, { filename: f });
const cat = win.SERVE_CATALOG || [];
const SM = win.SERVE_MOTIONS || {};
const res = { loaded: files, players: [] };
for (const p of cat) {
  const entry = { id: p.id, name: p.name, hand: p.hand, variants: [] };
  const seen = new Set();
  // viewer variants = catalog serves; runtime slot = SERVE_MOTIONS[id].first/second (what the game plays)
  for (const m of p.serves) { seen.add(m); entry.variants.push({ kind: "catalog", key: m.id + "|" + m.role, m }); }
  const slot = SM[p.id] || {};
  for (const role of ["first", "second"]) {
    const m = slot[role]; if (!m) continue;
    entry.variants.push({ kind: "slot", key: p.id + "|slot-" + role, m });
  }
  res.players.push(entry);
}
const slim = (m) => ({ id: m.id, role: m.role, quality: m.quality, view: m.view, reused: !!m.reused, hand: m.hand, source: m.source, lowConfidence: !!m.lowConfidence, events: m.events, stabilized: !!m.stabilized, frames: m.frames.map(f => [f.t, ...Object.keys(f.joints).slice(0,21).flatMap(n => [f.joints[n].x, f.joints[n].y, f.joints[n].z])]) });
for (const e of res.players) e.variants = e.variants.map(v => ({ kind: v.kind, key: v.key, ...slim(v.m) }));
res.names = ["nose","leftEar","rightEar","leftShoulder","rightShoulder","leftElbow","rightElbow","leftWrist","rightWrist","leftIndex","rightIndex","leftHip","rightHip","leftKnee","rightKnee","leftAnkle","rightAnkle","leftHeel","rightHeel","leftToe","rightToe"];
fs.writeFileSync(out, JSON.stringify(res));
console.log(out, res.players.length, "players", res.players.reduce((a, e) => a + e.variants.length, 0), "variants");

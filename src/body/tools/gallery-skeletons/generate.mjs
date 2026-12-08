// GENERATOR for src/body/gallery-skeletons.js (HQ-20261201-002.PM.C; Kyle's ruling Dec 2 12:56 AM ET). Node only; never run by the match.
//   node src/body/tools/gallery-skeletons/generate.mjs            -> (re)writes src/body/gallery-skeletons.js
//   node src/body/tools/gallery-skeletons/generate.mjs --check    -> exits 1 if the committed file differs from a fresh generation
//   --rd-dir <dir>  also checks that <dir>/stageA_skeletons.json and stageB_skeletons.json are byte-identical to the pinned fixture copies.
// INPUTS (read-only, pinned by sha256; this script throws if either differs; they are never edited):
//   stage A  tests/fixtures-002c/stageA_skeletons.json  d251c0ff3022c3ab66503b6b6744a4993bfc14b1629e22516d84788ac8588381  (Shelton, Tien, Nadal; RD delivery HQ-20261201-002.RD.2)
//   stage B  tests/fixtures-002c/stageB_skeletons.json  1976fdd51623372b77b4c27a388fcceaa2fd94a85f7bf822f3b4a903467845fc  (17 pros; RD delivery HQ-20261201-002.RD.2)
// OVERRIDES (separate file, one swap per line, JSONL): src/body/tools/gallery-skeletons/overrides.jsonl, applied on top of stage B ONLY, each key labelled ESTIMATED.
//   Each line carries the delivered value ("from"); the generator throws if the delivered value differs (so a line can never silently apply to other data).
//   Delete one line = that swap is gone (then re-pin the overrides sha256 in tests/gallery-skeletons.test.mjs and regenerate).
// The output carries no timestamp: the same inputs give the same bytes.
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../../../..");
const require = createRequire(import.meta.url);
export const PINS = { stageA: "d251c0ff3022c3ab66503b6b6744a4993bfc14b1629e22516d84788ac8588381", stageB: "1976fdd51623372b77b4c27a388fcceaa2fd94a85f7bf822f3b4a903467845fc" };
export const PATHS = { stageA: "tests/fixtures-002c/stageA_skeletons.json", stageB: "tests/fixtures-002c/stageB_skeletons.json", overrides: "src/body/tools/gallery-skeletons/overrides.jsonl", out: "src/body/gallery-skeletons.js" };
const sha = buf => createHash("sha256").update(buf).digest("hex");
const clone = o => JSON.parse(JSON.stringify(o));
// Notes that come with the deliveries, quoted (source named), not invented:
const NOTES = {
  shelton: "RD stage A: shoulder n=10 (low n); hands weak; pelvis width not measured (pelvisM ESTIMATED) [manager UPDATE 2, Dec 2 12:18 AM ET]",
  nadal: "RD stage A: shoulder n=17 (low n); hands weak; pelvis width not measured; no front-on or side still, two serve clips from two videos [manager UPDATE 2; RD README_A]",
  tien: "RD stage A: his still disagrees with his serve table by 4-11 %; pelvis width not measured [manager UPDATE 2]",
  fils: "Low overall, one clip (RD README_B gaps: 'one clip, weak depth'; manager ruling Dec 2 12:56 AM ET)",
  nakashima: "RD README_B: ankle angle suspect (replaced by the five-pro mean through the overrides layer); neck 55.8 deg kept (MEASURED, Low confidence)",
  tiafoe: "RD README_B: no second witness (no still); neck 19.7 deg kept (MEASURED, Low confidence)",
  "davidovich-fokina": "neck 21.3 deg kept (MEASURED, Low confidence); height 180 cm kept (live ATP profile, RD height question open)",
  cobolli: "height 183 cm kept (live ATP profile; at 173 cm he would shrink 5.5 %: open question, NOT a change)",
  jodar: "height 191 cm kept (live ATP profile; RD height question open)",
  "auger-aliassime": "RD README_B: no second witness (no still)",
  lehecka: "RD README_B: no second witness (no still)",
};
export function generate({ root = ROOT, rdDir = null, overridesText = null } = {}) {   // overridesText: TEST ONLY (a variant of overrides.jsonl, e.g. one line deleted)
  const read = rel => fs.readFileSync(path.join(root, rel));
  const bufA = read(PATHS.stageA), bufB = read(PATHS.stageB), bufO = overridesText == null ? read(PATHS.overrides) : Buffer.from(overridesText);
  if (sha(bufA) !== PINS.stageA) throw new Error("stage A input sha256 " + sha(bufA) + " != pinned " + PINS.stageA + " (inputs are never edited)");
  if (sha(bufB) !== PINS.stageB) throw new Error("stage B input sha256 " + sha(bufB) + " != pinned " + PINS.stageB + " (inputs are never edited)");
  if (rdDir) for (const [k, f] of [["stageA", "stageA_skeletons.json"], ["stageB", "stageB_skeletons.json"]]) if (sha(fs.readFileSync(path.join(rdDir, f))) !== PINS[k]) throw new Error("RD original " + f + " differs from the pinned sha256");
  const A = JSON.parse(bufA), B = JSON.parse(bufB), BS = require(path.join(root, "src/body/skeleton.js"));
  const order = [...Object.keys(A.skeletons), ...Object.keys(B.skeletons)];       // stage A first (Shelton, Tien, Nadal), then stage B in RD's order
  const entries = {}, meta = {}, stageOf = {};
  for (const [stage, D] of [["A", A], ["B", B]]) for (const id of Object.keys(D.skeletons)) {
    if (entries[id]) throw new Error("duplicate id across stages: " + id);
    entries[id] = clone(D.skeletons[id]); stageOf[id] = stage;
    const L = D.labels[id], keys = {};
    for (const k of Object.keys(L.ratioKeys)) keys["ratio." + k] = { label: L.ratioKeys[k].label, n: L.ratioKeys[k].n, confidence: L.ratioKeys[k].confidence, flag: L.ratioKeys[k].flag || null };
    meta[id] = { stage, rosterHand: L.hand, handednessSource: L.handednessG4 ? L.handednessG4.source : null, handednessVerdict: L.handednessG4 ? L.handednessG4.verdict : null, weightKg: L.weightKg, ratioLabel: L.ratioLabel,
      heightLabel: "see entries[id].heightLabel (SOURCED)", neckNeutralLabel: L.neckNeutralLabel, ankleNeutralLabel: L.ankleNeutralLabel, radiiLabel: L.radiiLabel, pelvisLabel: "see entries[id].pelvisLabel (ESTIMATED)",
      scaleKLabel: "ESTIMATED (" + BS.NOSE_TO_ANKLE_H + " H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)", deliveredScaleKLabel: D.derived[id].kLabel, deliveredScaleK: D.derived[id].scaleK, stageEstimatedKeys: (L.estimatedKeys || []).map(k => "ratio." + k), keyLabels: keys,
      lowN: [], notes: NOTES[id] || null, overrides: [] };
  }
  // overrides, applied on top of STAGE B only
  const lines = bufO.toString("utf8").split("\n").filter(l => l.trim()), applied = [];
  for (const [i, line] of lines.entries()) {
    const o = JSON.parse(line); for (const k of ["id", "path", "from", "to", "label", "basis"]) if (!(k in o)) throw new Error("overrides line " + (i + 1) + " lacks " + k);
    if (o.label !== "ESTIMATED") throw new Error("overrides line " + (i + 1) + ": every overridden key must be labelled ESTIMATED");
    if (stageOf[o.id] !== "B") throw new Error("overrides line " + (i + 1) + ": " + o.id + " is not a stage B pro (overrides apply on top of stage B only)");
    const parts = o.path.split("."), E = entries[o.id]; let host = E; for (const p of parts.slice(0, -1)) host = host[p]; const last = parts[parts.length - 1];
    if (host[last] !== o.from) throw new Error("overrides line " + (i + 1) + ": delivered " + o.id + "." + o.path + " is " + host[last] + ", the line says " + o.from);
    host[last] = o.to; applied.push(o); meta[o.id].overrides.push({ path: o.path, from: o.from, to: o.to, label: o.label, basis: o.basis });
    if (meta[o.id].keyLabels[o.path]) meta[o.id].keyLabels[o.path] = { label: "ESTIMATED (override)", n: null, confidence: "estimate: five-pro mean, not a measurement", flag: "OVERRIDE (delivered " + o.from + ")" };
    else if (o.path === "ankleNeutralDeg") meta[o.id].ankleNeutralLabel = "ESTIMATED (override of the delivered " + o.from + " deg): five-pro mean, not a measurement";
  }
  for (const id of order) { meta[id].lowN = Object.entries(meta[id].keyLabels).filter(([, v]) => typeof v.n === "number" && v.n < 20).map(([k, v]) => k + " n=" + v.n);   // after the overrides: an overridden key is no longer a measurement
    meta[id].scaleK = BS.scaleK(entries[id]); meta[id].scaleKRounded4 = +meta[id].scaleK.toFixed(4); }
  const data = {
    schema: "gallery-skeletons/1",
    label: "GALLERY-ONLY bone tables for the 20 pros that have none in skeleton.js SKELETONS (alcaraz and sinner stay on main). Registered only by a gallery page or a test through GalleryPose.registerSkeletons; never loaded by the match. Every table is ESTIMATED / low n: not the real body.",
    source: "RD stage A (sha256 " + PINS.stageA.slice(0, 8) + ") + RD stage B (sha256 " + PINS.stageB.slice(0, 8) + ") + overrides (sha256 " + sha(bufO).slice(0, 8) + "), gallery-only, ESTIMATED, low n",
    inputs: { stageA: { path: PATHS.stageA, sha256: PINS.stageA, rdDelivery: "HQ-20261201-002.RD.2 anatomy-lab/bone_tables/stageA_skeletons.json" }, stageB: { path: PATHS.stageB, sha256: PINS.stageB, rdDelivery: "HQ-20261201-002.RD.2 anatomy-lab/bone_tables/stageB_skeletons.json" },
      overrides: { path: PATHS.overrides, sha256: sha(bufO), lines: applied.length } },
    handedness: "Right-handed for stage B per the roster flag recorded by RD (rosterHand); left only for Shelton, Tien, Nadal. At run time the racket side is HANDEDNESS.lefty(id) only (src/players/handedness.js); rosterHand here is a record, a test asserts they agree. bublik and cerundolo are not in the 22-pro roster and have no handedness row and no table: they are not here, pose() throws NO_BONE_TABLE for them (and HANDEDNESS.lefty throws for an unknown id: never a guessed hand).",
    order, entries, meta,
  };
  const body = JSON.stringify(data, null, 1);
  const text = "/* GENERATED FILE, DO NOT EDIT. Generator: src/body/tools/gallery-skeletons/generate.mjs (reproducible, no timestamp).\n" +
    "   GALLERY-ONLY data for GalleryPose.registerSkeletons; not loaded by the match; skeleton.js SKELETONS is untouched.\n" +
    "   Inputs (pinned): stage A " + PINS.stageA + "\n                    stage B " + PINS.stageB + "\n                    overrides " + sha(bufO) + " (" + applied.length + " swaps, each ESTIMATED).\n" +
    "   Use: GalleryPose.registerSkeletons(GallerySkeletons.source, GallerySkeletons.entries)   (browser: <script src=\"src/body/gallery-skeletons.js\"> after gallery-pose.js; node: require). */\n" +
    "(function (root) {\n  const DATA = " + body.replace(/\n/g, "\n  ") + ";\n  if (typeof module === \"object\" && module.exports) module.exports = DATA;\n  root.GallerySkeletons = DATA;\n})(typeof window !== \"undefined\" ? window : globalThis);\n";
  return { text, data };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const ri = process.argv.indexOf("--rd-dir"), rdDir = ri > 0 ? process.argv[ri + 1] : null, { text } = generate({ rdDir }), out = path.join(ROOT, PATHS.out);
  if (process.argv.includes("--check")) { const have = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : ""; if (have !== text) { console.error("gallery-skeletons.js differs from a fresh generation"); process.exit(1); } console.log("gallery-skeletons.js is up to date (sha256 " + sha(Buffer.from(text)) + ")"); }
  else { fs.writeFileSync(out, text); console.log("wrote " + PATHS.out + " sha256 " + sha(Buffer.from(text)) + " (" + text.length + " bytes)"); }
}

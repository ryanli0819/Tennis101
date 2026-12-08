// GENERATOR for src/body/segment-ratios.data.js (HQ-20261207-001.PM.3 Phase B). Node only; never run by the page.
//   node src/body/tools/segment-ratios-data.mjs           -> (re)writes src/body/segment-ratios.data.js from datasets/anatomy/segment-ratios.json
//   node src/body/tools/segment-ratios-data.mjs --check   -> exits 1 if the committed file differs from a fresh generation
// The data file carries the JSON TEXT byte for byte (ASCII), so src/body/segment-table.js can hash it in the browser (no fetch, no async)
// and throw if it is not RD's table r4 (sha256 aed9d570...d7a5). The page never parses the JSON from anywhere else.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const src = path.join(root, "datasets/anatomy/segment-ratios.json"), out = path.join(root, "src/body/segment-ratios.data.js");
const text = fs.readFileSync(src, "latin1");
if (/[^\x00-\x7f]/.test(text)) throw new Error("segment-ratios.json must be ASCII so the browser hash equals the file hash");
const gen = "/* GENERATED FILE, DO NOT EDIT. Generator: src/body/tools/segment-ratios-data.mjs (reproducible, no timestamp).\n" +
  "   The exact text of datasets/anatomy/segment-ratios.json (Anatomy Lab, HQ-20261207-001.RD.1 table r4), for src/body/segment-table.js,\n" +
  "   which hashes it at load and throws unless sha256 matches. Numbers only; no book pages or figures. */\n" +
  "(function (root) {\n  const TEXT = " + JSON.stringify(text) + ";\n" +
  "  if (typeof module === \"object\" && module.exports) module.exports = TEXT;\n  root.SegmentRatiosText = TEXT;\n" +
  "})(typeof window !== \"undefined\" ? window : globalThis);\n";
if (process.argv.includes("--check")) { const have = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : ""; if (have !== gen) { console.error("segment-ratios.data.js differs from a fresh generation"); process.exit(1); } console.log("segment-ratios.data.js OK"); }
else { fs.writeFileSync(out, gen); console.log("wrote", path.relative(root, out), gen.length, "bytes"); }

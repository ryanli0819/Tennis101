/* src/body/segment-table.js — THE ONE SEGMENT OVERRIDES STEP (HQ-20261207-001.PM.3 Phase B, option B). Owner: body-motion-engineer.
   Source: datasets/anatomy/segment-ratios.json, Anatomy Lab HQ-20261207-001.RD.1 table r3, carried byte for byte by
   src/body/segment-ratios.data.js (browser) or read from the dataset file (node). It is hashed at load: any sha256 other than
   TABLE_SHA256 THROWS. Nothing here is fetched, defaulted or guessed.

   What it does, ONCE at load, for every pro in the table (22):
     fractions of standing height H for the keys in OVERRIDE_KEYS (one list; add a row to extend it, e.g. shoulderWidth later):
       headNeck 0.0906 H  ESTIMATED (MEASURED-2D nose 0.9086 H minus SOURCED shoulder level 0.818 H) -> engine bone neck, VERTICAL part
       upperArm 0.186 H   SOURCED Winter 2009 Fig 4.1 p.83                                              -> engine bone upperArm
       trunk    0.288 H   SOURCED (0.818 - 0.530)                                                       -> engine bone trunk
       thigh    0.245 H   SOURCED (0.530 - 0.285)                                                       -> engine bone thigh
       shank    0.246 H   SOURCED (0.285 - 0.039)                                                       -> engine bone shank
     The nose->ankle chain headNeck + trunk + thigh + shank = 0.8696 H is "3 SOURCED segments + 1 ESTIMATED" (headNeck is the
     ESTIMATED one): never call it fully SOURCED. It must be CHAIN_H +- CHAIN_TOL_H for every pro or the load throws.
     shoulderWidth (0.259 H) is NOT in the list: Kyle's ruling, shoulder width stays as on main (arm span 1.139 H fails RD's check).
   Views precomputed in the same loop (frozen; reading them allocates nothing): fractionsOf(id), heightOf(id), walkOf(id), STROKE.
   Throws: wrong sha256, wrong schema, a pro or key missing, a value that is not a fraction in (0,1), a label that is not
   MEASURED/SOURCED/ESTIMATED/GAME-DESIGN, a chain outside the band, an unknown id at lookup. No fallbacks, no defaults.
   Works in the browser (window.BodySegments) and in node (module.exports). */
(function (root) {
  const TABLE_SHA256 = "0187dbf9aab258c597ba568fe52f56bfb57ad3152546756cf60b83510b36eeba";
  const OVERRIDE_KEYS = Object.freeze([          // key in the table -> bone in skeleton.js L; vertical: the table gives the vertical part of the bone
    Object.freeze({ key: "headNeck", bone: "neck", vertical: true }),
    Object.freeze({ key: "upperArm", bone: "upperArm" }),
    Object.freeze({ key: "trunk", bone: "trunk" }),
    Object.freeze({ key: "thigh", bone: "thigh" }),
    Object.freeze({ key: "shank", bone: "shank" }),
    // { key: "shoulderWidth", bone: "shoulder" }   <- ON HOLD (Kyle, Dec 8 2026): add this one row when RD's amended span table lands
  ]);
  const CHAIN_KEYS = Object.freeze(["headNeck", "trunk", "thigh", "shank"]);
  const CHAIN_H = 0.8696, CHAIN_TOL_H = 0.001;   // 3 SOURCED segments + 1 ESTIMATED (RD sumChecks.noseToAnkle); tolerance from the order (GAME-DESIGN)
  const CHAIN_LABEL = "nose->ankle chain = headNeck + trunk + thigh + shank: 3 SOURCED segments (Winter 2009 Fig 4.1) + 1 ESTIMATED (headNeck, 2D nose)";
  const LABEL_RE = /^(MEASURED(-2D|-3D)?|SOURCED|ESTIMATED|GAME-DESIGN)( |$)/;

  class SegmentTableError extends Error { constructor(code, msg) { super(msg); this.name = "SegmentTableError"; this.code = code; } }
  const fail = (code, msg) => { throw new SegmentTableError(code, "BodySegments: " + msg); };

  /* SHA-256 of an ASCII string (FIPS 180-4), synchronous, so the browser can check the table without fetch/async. Runs once at load. */
  function sha256Ascii(s) {
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
      0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
      0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
      0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const n = s.length, words = ((n + 9 + 63) >> 6) << 4, M = new Uint32Array(words);
    for (let i = 0; i < n; i++) { const c = s.charCodeAt(i); if (c > 127) fail("NOT_ASCII", "table text is not ASCII at " + i); M[i >> 2] |= c << (24 - 8 * (i & 3)); }
    M[n >> 2] |= 0x80 << (24 - 8 * (n & 3)); M[words - 1] = n * 8; M[words - 2] = Math.floor(n / 0x20000000);
    const Hh = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], Wd = new Uint32Array(64);
    const r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let b = 0; b < words; b += 16) {
      for (let t = 0; t < 16; t++) Wd[t] = M[b + t];
      for (let t = 16; t < 64; t++) { const a = Wd[t - 15], c = Wd[t - 2]; Wd[t] = (Wd[t - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + Wd[t - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10))) | 0; }
      let [a, bb, c, d, e, f, g, h] = Hh;
      for (let t = 0; t < 64; t++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + Wd[t]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      Hh[0] = (Hh[0] + a) | 0; Hh[1] = (Hh[1] + bb) | 0; Hh[2] = (Hh[2] + c) | 0; Hh[3] = (Hh[3] + d) | 0; Hh[4] = (Hh[4] + e) | 0; Hh[5] = (Hh[5] + f) | 0; Hh[6] = (Hh[6] + g) | 0; Hh[7] = (Hh[7] + h) | 0;
    }
    return Hh.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }

  /* build(text): the step. Pure; returns the frozen API. Exposed for tests (a mutated text must throw). */
  function build(text) {
    if (typeof text !== "string" || !text) fail("NO_TABLE", "no table text (load src/body/segment-ratios.data.js first)");
    const sha = sha256Ascii(text);
    if (sha !== TABLE_SHA256) fail("SHA_MISMATCH", "segment-ratios.json sha256 " + sha + " is not the pinned table r3 " + TABLE_SHA256);
    let J; try { J = JSON.parse(text); } catch (e) { fail("BAD_JSON", e.message); }
    return fromParsed(J, sha);
  }
  /* fromParsed(J, sha): every check after the hash (exposed as _internal for tests, which cannot forge a sha). */
  function fromParsed(J, sha) {
    if (J.schema !== "segment-ratios/1") fail("BAD_SCHEMA", "schema must be segment-ratios/1, got " + J.schema);
    if (!J.perPro || typeof J.perPro !== "object") fail("BAD_SCHEMA", "no perPro");
    const bracket = J.sumChecks && J.sumChecks.noseToAnkle && J.sumChecks.noseToAnkle.winterOnlyBracket;
    if (!bracket || !(bracket.eyeToAnkle > 0 && bracket.eyeToAnkle < 1) || !/^SOURCED/.test(bracket.label)) fail("BAD_SCHEMA", "sumChecks.noseToAnkle.winterOnlyBracket.eyeToAnkle (SOURCED) missing");
    const FR = Object.create(null), HT = Object.create(null), WALK = Object.create(null), LAB = Object.create(null);
    for (const id of Object.keys(J.perPro)) {
      const P = J.perPro[id];
      if (!(typeof P.heightM === "number" && P.heightM > 1 && P.heightM < 2.5)) fail("BAD_ROW", id + ": heightM missing");
      if (!P.segments) fail("BAD_ROW", id + ": segments missing");
      const f = {}, lab = {};
      for (const o of OVERRIDE_KEYS) {
        const c = P.segments[o.key];
        if (!c) fail("MISSING_KEY", id + ": segment " + o.key + " missing");
        if (!(typeof c.value === "number" && c.value > 0 && c.value < 1)) fail("BAD_VALUE", id + "." + o.key + " must be a fraction of H in (0,1), got " + JSON.stringify(c.value));
        if (typeof c.label !== "string" || !LABEL_RE.test(c.label)) fail("BAD_LABEL", id + "." + o.key + " label " + JSON.stringify(c.label));
        f[o.key] = c.value; lab[o.key] = c.label;
      }
      const chain = CHAIN_KEYS.reduce((s, k) => s + f[k], 0);
      if (!(Math.abs(chain - CHAIN_H) <= CHAIN_TOL_H)) fail("CHAIN", id + ": " + CHAIN_LABEL + " = " + chain + " H, not " + CHAIN_H + " +- " + CHAIN_TOL_H);
      f.chain = chain;
      FR[id] = Object.freeze(f); LAB[id] = Object.freeze(lab); HT[id] = P.heightM;
      // walk-on figure levels above the court, fractions of H (the ankle level is the stroke chain's SOURCED 0.039; eye = SOURCED Winter eye level)
      const ankle = STROKE_ANKLE_Z, knee = ankle + f.shank, hip = knee + f.thigh, shoulder = hip + f.trunk, nose = shoulder + f.headNeck;
      WALK[id] = Object.freeze({ ankle, knee, hip, shoulder, nose, eye: bracket.eyeToAnkle + ankle, upperArm: f.upperArm, top: 1 });
    }
    // the stroke chain is one figure for every pro (H scales it); its levels come from the same table, and must be the same for all pros
    const s0 = FR[Object.keys(FR)[0]];
    for (const id in FR) for (const o of OVERRIDE_KEYS) if (FR[id][o.key] !== s0[o.key]) fail("STROKE_NOT_UNIFORM", id + "." + o.key + " differs between pros; the stroke chain needs a per-pro table first");
    const r9 = x => Math.round(x * 1e9) / 1e9;   // the sums are printed table levels (0.285, 0.530, 0.818): strip float noise
    const STROKE = Object.freeze({ ankleZ: STROKE_ANKLE_Z, kneeZ: r9(STROKE_ANKLE_Z + s0.shank), hipZ: r9(STROKE_ANKLE_Z + s0.shank + s0.thigh), shoulderZ: r9(STROKE_ANKLE_Z + s0.shank + s0.thigh + s0.trunk), upperArm: s0.upperArm });
    const has = id => Object.prototype.hasOwnProperty.call(FR, id);
    const need = id => { if (!has(id)) fail("MISSING_PRO", "no row for pro " + JSON.stringify(id) + " in segment-ratios.json (no fallback)"); };
    return Object.freeze({
      TABLE_SHA256, sha256: sha, OVERRIDE_KEYS, CHAIN_KEYS, CHAIN_H, CHAIN_TOL_H, CHAIN_LABEL, STROKE, SegmentTableError, sha256Ascii, build, _internal: { fromParsed },
      ids: () => Object.keys(FR),
      has,
      fractionsOf(id) { need(id); return FR[id]; },
      labelsOf(id) { need(id); return LAB[id]; },
      heightOf(id) { need(id); return HT[id]; },
      walkOf(id) { need(id); return WALK[id]; },
    });
  }
  const STROKE_ANKLE_Z = 0.039;   // SOURCED, Winter 2009 Fig 4.1 ankle level (stroke-chain.js W.ankleZ; not overridden here)

  let text = root.SegmentRatiosText;
  if (typeof text !== "string" && typeof require === "function") {
    try { text = require("fs").readFileSync(require("path").join(__dirname, "../../datasets/anatomy/segment-ratios.json"), "latin1"); }
    catch (e) { fail("NO_TABLE", "cannot read datasets/anatomy/segment-ratios.json: " + e.message); }
  }
  const API = build(text);
  if (typeof module === "object" && module.exports) module.exports = API;
  root.BodySegments = API;
})(typeof window !== "undefined" ? window : globalThis);

/* WALK-ON BUILD (Dec 16). Girths for the broadcast walk-on, from each pro's roster height and weight.
   Bone lengths stay in the segment table. This file only answers how wide the body is.

   SOURCED skeletal and soft breadths, British men 19–65, 50th percentile, minimal clothing, no shoes
   (Pheasant S, Haslegrave CM. Bodyspace. 2nd ed. Taylor & Francis; 2003, as tabulated by RoyMech
   from that book, https://www.roymech.co.uk/Useful_Tables/Ergonomics/Human_sizes.html):
     stature 1745 mm, biacromial breadth 405 mm, bideltoid breadth 485 mm,
     hip breadth 390 mm, abdominal depth 275 mm, thigh thickness 155 mm.
   Biacromial breadth is bone, so it scales with stature only.
   Bideltoid, hip, abdomen and thigh include soft tissue.

   GAME-DESIGN: soft-tissue breadths (bideltoid, hip, waist, thigh, arm) at stature s are the
   Pheasant 50th times (1 + 0.9 × ((BMI / 25)^1.5 − 1)). At BMI 25 the factor is 1, so the
   breadth is the sourced 50th percentile. The exponent was 0.5; that left a 4-point BMI gap
   (Sinner 21, Nadal 25) as only a few percent of width, which did not read in a close crop.
   1.5 is the tuning that makes that gap visible. 25 is the WHO overweight threshold, not a
   measured mean of Pheasant's sample (that table has no weight). The shoulder never goes
   under the biacromial bone. Waist breadth is 0.80 × the hip breadth (men's waists sit in
   from the hips). Calf is 0.62 × thigh, upper arm 0.55 × thigh, forearm 0.78 × upper arm,
   neck 0.42 × biacromial. Those ratios are GAME-DESIGN.

   A neutral face is used only when a pro has no skin, hair colour, or hair style on the roster. */
(function (root) {
  const H0 = 1.745;
  const BMI0 = 25;
  const BIAC = 0.405;          // SOURCED Pheasant 50th, metres at H0
  const BIDEL = 0.485;         // SOURCED bideltoid
  const HIP = 0.390;           // SOURCED hip breadth
  const ABD = 0.275;           // SOURCED abdominal depth (front-to-back; used as a depth, not the waist width)
  const THIGH = 0.155;         // SOURCED thigh thickness
  const WAIST_OF_HIP = 0.80;   // GAME-DESIGN
  const SOFT_EXP = 1.5, SOFT_GAIN = 0.9;   // GAME-DESIGN, see the header
  const CALF_OF_THIGH = 0.62, UARM_OF_THIGH = 0.55, FARM_OF_UARM = 0.78, NECK_OF_BIAC = 0.42; // GAME-DESIGN
  const NEUTRAL = Object.freeze({ skin: "#e1b48b", hair: "#3a2a20", hairStyle: "short" });

  const cache = Object.create(null);
  const toneCache = Object.create(null);

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) : c) * amt)));
    return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, "0")).join("");
  }

  function measures(heightM, weightKg) {
    if (!(heightM > 0) || !(weightKg > 0)) throw new Error("WalkBuild: height and weight must be positive");
    const key = heightM + "x" + weightKg;
    const hit = cache[key];
    if (hit) return hit;
    const s = heightM / H0;
    const bmi = weightKg / (heightM * heightM);
    const soft = Math.pow(bmi / BMI0, SOFT_EXP);        // GAME-DESIGN, see the header
    const factor = 1 + SOFT_GAIN * (soft - 1);
    const biac = BIAC * s;
    const shoulder = Math.max(biac, BIDEL * s * factor);
    const hip = HIP * s * factor;
    const waist = hip * WAIST_OF_HIP;
    const thigh = THIGH * s * factor;
    const o = {
      bmi, factor, shoulder, biacromial: biac, hip, waist,
      abdomen: ABD * s * factor,
      thigh, knee: thigh * 0.72, calf: thigh * CALF_OF_THIGH,
      upperArm: thigh * UARM_OF_THIGH, forearm: thigh * UARM_OF_THIGH * FARM_OF_UARM,
      neck: biac * NECK_OF_BIAC, wrist: thigh * UARM_OF_THIGH * FARM_OF_UARM * 0.72,
    };
    cache[key] = o;
    return o;
  }

  /* Three tones, light from above: [highlight, body, shadow]. Built once per colour. */
  function tones(hex) {
    const h = hex || "#888888";
    const hit = toneCache[h];
    if (hit) return hit;
    const t = [shade(h, 0.28), h, shade(h, -0.34)];
    toneCache[h] = t;
    return t;
  }

  function lookGaps(p) {
    const g = [];
    if (!p || typeof p.skin !== "string" || p.skin.charAt(0) !== "#") g.push("skin");
    const hair = (p && (p.hair || (p.hairTone && p.hairTone[0]))) || "";
    if (typeof hair !== "string" || hair.charAt(0) !== "#") g.push("hair");
    const L = (p && p.look) || {};
    if (!L.style && !L.hair) g.push("hairStyle");
    return g;
  }

  const api = {
    measures, tones, lookGaps, shade, NEUTRAL, H0, BMI0,
    cacheSize: () => Object.keys(cache).length,
    toneSize: () => Object.keys(toneCache).length,
  };
  root.WalkBuild = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

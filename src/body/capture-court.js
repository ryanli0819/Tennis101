/* src/body/capture-court.js — CAPTURE SPACE <-> COURT SPACE, pure and allocation-free (HQ-20261207-001.PM.16). Owner: body-motion-engineer.
   Not wired: nothing in index.html or src/body/segment-paint loads this file yet. It is the one place that turns a captured body (or a solved skeleton)
   into court metres for a player at a court position, and back, so no caller has to re-derive the far-end turn or the hand mirror again.

   SPACES
   - capture (local) space, as in skeleton.js frameToLocal(): x = the player's own right, y = up, z = forward (the way he faces), METRES
     (a clip's body-heights x heightM; the caller scales).
   - court space, as in index.html W / poseToWorld(): x across the court, y along it (near end at y < 0, far end at y > 0), z up, METRES.
   LAYOUT: a joint set is ONE flat array (Float64Array or any array of numbers) of 3 x N numbers in JOINT_NAMES order, joint j at [3j, 3j+1, 3j+2].
   r1: packFrame THROWS (code MISSING_JOINT, with the joint name and the frame index) for a joint the frame does not have or a coordinate that is
   missing or not finite (x, y or z): nothing is written as 0 or NaN, there is no fallback. toCourt/toCapture copy whatever numbers they are given.
   TRANSFORM T (made once by makeTransform(), written in place by setTransform/transformFor): court position x, y (m), z (m, lift), yaw (rad),
   scale (court metres per capture metre, > 0), mirror (boolean).
   - yaw: the direction he faces in the court, forward = (sin yaw, cos yaw): 0 = toward +y (the NEAR end's server), PI = toward -y (the FAR end).
     The far end's turn is a ROTATION by PI about the vertical, exactly what poseToWorld does with `right = side` and `fwd = side` together
     (x and the depth both change sign). It never changes which hand is which: determinant +1.
   - mirror: a TRUE mirror image of the body (determinant -1): x -> -x in the player's frame AND every left joint swapped with its right partner
     (the recipe of mirrorClip in src/body/test/lefty-backleg.test.mjs). mirrorFor(id, clipHand) derives it from HANDEDNESS.lefty(id) ONLY: a clip is
     mirrored when its racket hand differs from the player's SOURCED hand (the rule of serveFlip in index.html); a pro's own clip never is.
     No player name or list of left-handers appears in this file.
   RELATION TO THE GAME'S flipAt: the game's mirror (mo.flip = -1) negates x only and KEEPS the clip's joint names (fitWorld undoes it before solving).
   This file's mirror is the same positions with the L/R names swapped to the player's own anatomy: mine[partner(n)] === game[n].
   Kyle's ruling (PM.16 deviation 3): this helper is the SINGLE flip for capture-driven draws, L/R name swap included; a double flip (this mirror on
   joints poseToWorld has already flipped) must throw, with no fallback. PM.17a: that guard is guardFlip() below, on joint objects tagged by
   courtJoints(); BodySkeleton.fitWorld accepts only such a W (index.html is re-keyed to it separately).
   ZERO ALLOCATION: toCourt and toCapture read and write numbers and typed arrays only (no literals, closures, spread or calls that return objects);
   the caller supplies `out`, and the transform is a preallocated object (pass it, never fresh doubles through a call in a hot loop: V8 boxes those).
   `cap` and `out` must be different arrays (the mirror reads partners). Errors throw; there is no fallback.
   Works in the browser (window.CaptureCourt) and in node (module.exports). */
(function (root) {
  const API = 1, VERSION = "0.1.0";
  const HAND = root.HANDEDNESS || (typeof require === "function" ? require("../players/handedness.js") : null);
  // SOURCED: the 26 joints of window.SERVE_JOINTS (src/serve/motion/roster-serves.js: the 21 captured points, then head, neck, chest, pelvis, root)
  const JOINT_NAMES = Object.freeze(["nose", "leftEar", "rightEar", "leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist", "leftIndex", "rightIndex",
    "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle", "leftHeel", "rightHeel", "leftToe", "rightToe", "head", "neck", "chest", "pelvis", "root"]);
  const N = JOINT_NAMES.length, LEN = 3 * N;
  const SNAP = 1e-12;   // GAME-DESIGN: |sin|, |cos| below this are set to exactly 0, so a yaw of k x PI/2 is exact (Math.sin(Math.PI) = 1.22e-16 otherwise)
  const swapName = n => n.startsWith("left") ? "right" + n.slice(4) : n.startsWith("right") ? "left" + n.slice(5) : n;
  const PARTNER = Int32Array.from(JOINT_NAMES, n => { const j = JOINT_NAMES.indexOf(swapName(n)); if (j < 0) throw new Error("capture-court.js: no partner joint for " + n); return j; });
  const INDEX = Object.freeze(Object.fromEntries(JOINT_NAMES.map((n, j) => [n, j])));
  class CaptureCourtError extends Error { constructor(code, msg) { super(msg); this.name = "CaptureCourtError"; this.code = code; } }

  /* ---- setup (allocates; call once, not per frame) ---- */
  function makeTransform() { return { x: 0, y: 0, z: 0, yaw: 0, scale: 1, mirror: false, c: 1, s: 0, k: 1, ik: 1, identity: true }; }
  function setTransform(T, x, y, yaw, scale, mirror, z = 0, id) {   // id (r3, optional label): the player, named in a BAD_TRANSFORM message
    if (![x, y, z, yaw].every(Number.isFinite)) throw new CaptureCourtError("BAD_TRANSFORM", "capture-court.js: position and yaw must be finite numbers" + (id === undefined ? "" : " (player " + id + ")"));
    if (!(scale > 0) || !Number.isFinite(scale)) throw new CaptureCourtError("BAD_SCALE", "capture-court.js: scale must be a finite number > 0, got " + scale);
    if (typeof mirror !== "boolean") throw new CaptureCourtError("BAD_MIRROR", "capture-court.js: mirror must be true or false (see mirrorFor), got " + mirror);
    let c = Math.cos(yaw), s = Math.sin(yaw);
    if (Math.abs(s) < SNAP) { s = 0; c = c < 0 ? -1 : 1; } else if (Math.abs(c) < SNAP) { c = 0; s = s < 0 ? -1 : 1; }
    T.x = x; T.y = y; T.z = z; T.yaw = yaw; T.scale = scale; T.mirror = mirror; T.c = c; T.s = s; T.k = scale; T.ik = 1 / scale;
    T.identity = x === 0 && y === 0 && z === 0 && s === 0 && c === 1 && scale === 1 && !mirror;
    return T;
  }
  /* yaw of a court end: PLAYERS[i].side "near" = 0, "far" = PI (a rotation) */
  function yawForSide(side) { if (side === "near") return 0; if (side === "far") return Math.PI; throw new CaptureCourtError("BAD_SIDE", "capture-court.js: side must be \"near\" or \"far\", got " + side); }
  /* the mirror flag: a clip whose racket hand differs from the player's SOURCED hand (HANDEDNESS.lefty(id), which throws for an unknown id) is mirrored */
  function mirrorFor(id, clipHand) {
    if (!HAND || typeof HAND.lefty !== "function") throw new CaptureCourtError("NO_HANDEDNESS", "capture-court.js: src/players/handedness.js (HANDEDNESS.lefty) must load first");
    if (clipHand !== "L" && clipHand !== "R") throw new CaptureCourtError("BAD_HAND", "capture-court.js: the clip's hand tag must be \"L\" or \"R\", got " + clipHand);
    return (clipHand === "L") !== HAND.lefty(id);
  }
  /* the whole transform of one player: his id, court end, the clip's hand tag, court position (m), scale */
  function transformFor(T, id, side, clipHand, x, y, scale = 1, z = 0) { return setTransform(T, x, y, yawForSide(side), scale, mirrorFor(id, clipHand), z, id); }
  /* a capture frame's joints ({name: [x,y,z] | {x,y,z}}, as in roster clips / skeleton.js frameToLocal, in body heights or metres) times H into the flat layout.
     frameIndex is the frame's index in its clip (for the error message). Every one of the 26 joints with finite x, y and z, or it throws: no 0, no NaN, no fallback. */
  function packFrame(joints, H, out, frameIndex) {
    if (!Number.isInteger(frameIndex) || frameIndex < 0) throw new CaptureCourtError("BAD_FRAME_INDEX", "capture-court.js: packFrame needs the frame index (an integer >= 0), got " + frameIndex);
    if (!(H > 0) || !Number.isFinite(H)) throw new CaptureCourtError("BAD_SCALE", "capture-court.js: packFrame H must be a finite number > 0, got " + H + " (frame " + frameIndex + ")");
    if (!out || out.length < LEN) throw new CaptureCourtError("BAD_OUT", "capture-court.js: out must hold " + LEN + " numbers");
    if (!joints || typeof joints !== "object") throw new CaptureCourtError("MISSING_JOINT", "capture-court.js: frame " + frameIndex + " has no joints");
    for (let j = 0; j < N; j++) { const name = JOINT_NAMES[j], v = joints[name], o = 3 * j;
      const x = v == null ? undefined : Array.isArray(v) ? v[0] : v.x, y = v == null ? undefined : Array.isArray(v) ? v[1] : v.y, z = v == null ? undefined : Array.isArray(v) ? v[2] : v.z;
      if (typeof x !== "number" || typeof y !== "number" || typeof z !== "number" || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
        throw new CaptureCourtError("MISSING_JOINT", "capture-court.js: frame " + frameIndex + " is missing joint " + name + (v == null ? "" : " (x, y, z must all be finite numbers)"));
      out[o] = x * H; out[o + 1] = y * H; out[o + 2] = z * H; }
    return out;
  }

  /* ---- per call: allocation-free ---- */
  function toCourt(cap, T, out) {
    if (cap === out) throw new CaptureCourtError("ALIASED", "capture-court.js: cap and out must be different arrays");
    if (cap.length < LEN || out.length < LEN) throw new CaptureCourtError("BAD_LENGTH", "capture-court.js: a joint set is 3 x " + N + " numbers");
    const ident = T.identity, mir = T.mirror, c = T.c, s = T.s, k = T.k, px = T.x, py = T.y, pz = T.z;
    for (let j = 0, o = 0; j < N; j++, o += 3) {
      const a = mir ? 3 * PARTNER[j] : o;
      let lx = cap[a]; const ly = cap[a + 1], lz = cap[a + 2];
      if (ident) { out[o] = lx; out[o + 1] = lz; out[o + 2] = ly; continue; }   // identity: the same numbers, axes relabelled (capture y up, z forward -> court y along, z up)
      if (mir) lx = -lx;
      out[o] = px + k * (lx * c + lz * s);
      out[o + 1] = py + k * (lz * c - lx * s);
      out[o + 2] = pz + k * ly;
    }
    return out;
  }
  function toCapture(court, T, out) {
    if (court === out) throw new CaptureCourtError("ALIASED", "capture-court.js: court and out must be different arrays");
    if (court.length < LEN || out.length < LEN) throw new CaptureCourtError("BAD_LENGTH", "capture-court.js: a joint set is 3 x " + N + " numbers");
    const ident = T.identity, mir = T.mirror, c = T.c, s = T.s, ik = T.ik, px = T.x, py = T.y, pz = T.z;
    for (let j = 0, o = 0; j < N; j++, o += 3) {
      const a = mir ? 3 * PARTNER[j] : o;
      if (ident) { out[a] = court[o]; out[a + 1] = court[o + 2]; out[a + 2] = court[o + 1]; continue; }
      const dx = (court[o] - px) * ik, dy = (court[o + 1] - py) * ik;
      const lx = dx * c - dy * s, lz = dx * s + dy * c;
      out[a] = mir ? -lx : lx; out[a + 1] = (court[o + 2] - pz) * ik; out[a + 2] = lz;
    }
    return out;
  }

  /* ---- HQ-20261207-001.PM.17a: helper-space joint OBJECTS (the game's W shape: {name: {x, y, z}}) and the double-flip guard ----
     courtJoints(court, W, frameIndex, id): writes a toCourt result into W (one {x, y, z} per joint, created only the first time W is
     filled; afterwards the same objects are overwritten, so a reused W allocates nothing per frame) and TAGS W as helper space
     (a WeakSet: no property on W, no per-frame allocation; the frame index lives in a WeakMap under the same key).
     isCourtJoints(W): true only for a W written by courtJoints. A W from the game's poseToWorld (flipAt, clip names) is not.
     guardFlip(W, id): the double-flip guard (Kyle's ruling, PM.16 deviation 3). Helper-space W has had its ONE flip already (toCourt:
     the court end's turn and, for a mirrored clip, x -> -x with the L/R names swapped), so the game's flipAt must never run on it:
     guardFlip THROWS CaptureCourtError DOUBLE_FLIP with the player id and the frame index for such a W. No fallback. */
  const COURT_W = new WeakSet(), COURT_FRAME = new WeakMap();
  function courtJoints(court, W, frameIndex, id) {
    if (!Number.isInteger(frameIndex) || frameIndex < 0) throw new CaptureCourtError("BAD_FRAME_INDEX", "capture-court.js: courtJoints needs the frame index (an integer >= 0), got " + frameIndex);
    if (!W || typeof W !== "object") throw new CaptureCourtError("BAD_OUT", "capture-court.js: courtJoints needs a joint object W to write into");
    if (!court || court.length < LEN) throw new CaptureCourtError("BAD_LENGTH", "capture-court.js: a joint set is 3 x " + N + " numbers");
    /* PM.17a r2: the player id is REQUIRED (a non-empty string), checked before anything is written or tagged: it names the player in every error message.
       typeof on a string allocates nothing. */
    if (typeof id !== "string" || id.length === 0) throw new CaptureCourtError("BAD_ID", "capture-court.js: courtJoints needs the player id (a non-empty string) as its 4th argument, got " + (typeof id === "string" ? '""' : typeof id) + " (frame " + frameIndex + ")");
    /* PM.17a r1: every one of the 78 numbers must be finite BEFORE anything is written or tagged. A NaN or +-Infinity throws NON_FINITE with the player id
       (required, r2), the frame index and the joint name and axis. W is left exactly as it was (not written, not newly tagged).
       The string is built only on the throw path: the loop allocates nothing. */
    for (let i = 0; i < LEN; i++) if (!Number.isFinite(court[i]))
      throw new CaptureCourtError("NON_FINITE", "capture-court.js: courtJoints got a non-finite number (" + court[i] + ") for player " + id + ", frame " + frameIndex + ", joint " + JOINT_NAMES[(i / 3) | 0] + " " + "xyz"[i % 3]);
    for (let j = 0, o = 0; j < N; j++, o += 3) { const name = JOINT_NAMES[j]; let v = W[name];
      if (!v || typeof v !== "object") v = W[name] = { x: 0, y: 0, z: 0 };
      v.x = court[o]; v.y = court[o + 1]; v.z = court[o + 2]; }
    COURT_W.add(W); COURT_FRAME.set(W, frameIndex);
    return W;
  }
  function isCourtJoints(W) { return !!W && typeof W === "object" && COURT_W.has(W); }
  function frameOf(W) { return isCourtJoints(W) ? COURT_FRAME.get(W) : undefined; }
  function guardFlip(W, id) {
    if (isCourtJoints(W)) throw new CaptureCourtError("DOUBLE_FLIP", "capture-court.js: flipAt must not run on helper-space joints (they are already flipped once by toCourt): player " + id + ", frame " + COURT_FRAME.get(W));
    return W;
  }

  const CC = Object.freeze({ API, VERSION, JOINT_NAMES, N, LEN, INDEX, PARTNER, makeTransform, setTransform, yawForSide, mirrorFor, transformFor, packFrame, toCourt, toCapture, courtJoints, isCourtJoints, frameOf, guardFlip, CaptureCourtError });
  if (typeof module === "object" && module.exports) module.exports = CC;
  root.CaptureCourt = CC;
})(typeof window !== "undefined" ? window : globalThis);

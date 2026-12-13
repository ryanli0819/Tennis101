/* SHOES (Ryan, Dec 13: "Fix the feets of everyone"). One 3D shoe for every player on court: the match sprite and the captured serves
   (the locker room has its own, same shape). Before, the sprite wore a flat box that faced the screen whichever way the foot pointed.
   The shoe is built in court metres on the foot's own direction, then projected, so it turns with the foot, gets short when it points at
   you, lifts its heel and shows its sole when he kicks up behind.

     const s = Shoe.make({ b, proj, shade, cam: {x,y,z}, ankle, dir, H, col, ui, px });   dir = unit vector heel -> toe (pitch included)
     s.under(); ...draw the sock and shin...; s.over();      // over = the half of the shoe on the camera's side of the ankle
     Shoe.levelDir(ankle, toe, H)                            // dir for an ankle -> toe-tip landmark (that line slopes down on a flat foot)

   Sizes are fractions of the drawn height H. Foot length 0.152 H and ankle level 0.039 H: SOURCED (Winter 2009, Fig 4.1); the shoe is
   a bit longer and wider than the foot, like the sprite's thick limbs (GAME-DESIGN). */
(function (root) {
  const LEN = 0.176, BR = 0.086, BACK = 0.27, ANKLE = 0.039, SOLE = 0.014;   // BACK: share of the shoe behind the ankle
  const TS = [0, 0.1, 0.28, 0.45, 0.62, 0.78, 0.9, 1], WV = [0.56, 0.78, 0.86, 0.88, 0.98, 0.96, 0.76, 0.4], HV = [0.05, 0.055, 0.053, 0.043, 0.034, 0.029, 0.025, 0.018];
  const DEG = Math.PI / 180;
  function hull(P) {
    const p = P.slice().sort((a, c) => a.x - c.x || a.y - c.y), cr = (o, a, c) => (a.x - o.x) * (c.y - o.y) - (a.y - o.y) * (c.x - o.x), half = L => {
      const r = []; for (const q of L) { while (r.length >= 2 && cr(r[r.length - 2], r[r.length - 1], q) <= 0) r.pop(); r.push(q); } r.pop(); return r; };
    return half(p).concat(half(p.reverse()));
  }
  /* The foot's frame: f forward, s sideways (always level), u up out of the shoe; base = the ground point under the ankle in that frame.
     A shoe that would go into the court is lifted onto it. */
  function frame(ankle, dir, H) {
    const hz = Math.hypot(dir.x, dir.y), l = Math.hypot(hz, dir.z) || 1, f = { x: dir.x / l, y: dir.y / l, z: dir.z / l };
    const s = hz > 1e-4 ? { x: f.y * l / hz, y: -f.x * l / hz, z: 0 } : { x: 1, y: 0, z: 0 };
    const u = { x: s.y * f.z, y: -s.x * f.z, z: s.x * f.y - s.y * f.x };
    const base = { x: ankle.x - u.x * ANKLE * H, y: ankle.y - u.y * ANKLE * H, z: ankle.z - u.z * ANKLE * H };
    const at = (t, h, w) => { const d = (t - BACK) * LEN * H; return { x: base.x + f.x * d + u.x * h * H + s.x * w * H, y: base.y + f.y * d + u.y * h * H + s.y * w * H, z: base.z + f.z * d + u.z * h * H }; };
    const low = Math.min(at(0, 0, 0).z, at(1, 0, 0).z); if (low < 0) base.z -= low;
    return { f, s, u, base, at };
  }
  function levelDir(ankle, toe, H) {
    const dx = toe.x - ankle.x, dy = toe.y - ankle.y, dz = toe.z - ankle.z, hz = Math.hypot(dx, dy) || 1e-6, flat = Math.asin(Math.min(0.9, ANKLE / 0.152));
    let p = Math.atan2(dz, hz) + flat; const still = 12 * DEG;       // tracking noise on a planted foot: up to 12 deg counts as flat
    p = Math.abs(p) < still ? 0 : p - Math.sign(p) * still; p = Math.max(-75 * DEG, Math.min(35 * DEG, p));
    return { x: dx / hz * Math.cos(p), y: dy / hz * Math.cos(p), z: Math.sin(p) };
  }
  function make(o) {
    const { b, proj, shade, cam, H, col, ui, px } = o, K = frame(o.ankle, o.dir, H), { f, s, u, base, at } = K;
    const v = { x: cam.x - base.x, y: cam.y - base.y, z: cam.z - base.z }, dot = a => a.x * v.x + a.y * v.y + a.z * v.z;
    const P = (t, h, w) => { const q = at(t, h, w); return proj(q.x, q.y, Math.max(0, q.z)); };
    const fill = (pts, c) => { const p = hull(pts); b.fillStyle = c; b.beginPath(); p.forEach((q, k) => (k ? b.lineTo(q.x, q.y) : b.moveTo(q.x, q.y))); b.closePath(); b.fill(); };
    const line = (p, q, c, w) => { b.strokeStyle = c; b.lineWidth = Math.max(px, w); b.lineCap = "butt"; b.beginPath(); b.moveTo(p.x, p.y); b.lineTo(q.x, q.y); b.stroke(); };
    const ring = (i0, i1, h, wk) => { const out = []; for (let k = i0; k <= i1; k++) { const w = WV[k] * BR / 2 * wk, hh = h == null ? HV[k] : h; out.push(P(TS[k], hh, w), P(TS[k], hh, -w)); } return out; };
    const n = TS.length - 1, sc = base.y != null ? proj(base.x, base.y, Math.max(0, base.z)).s : 1, M = H * sc;   // M: pixels per body height
    const lum = parseInt(col.slice(1, 3), 16) * 0.3 + parseInt(col.slice(3, 5), 16) * 0.59 + parseInt(col.slice(5, 7), 16) * 0.11;
    const soleC = lum > 90 ? shade(col, -0.45) : shade(col, 0.62), side = shade(col, -0.17), heelOn = dot(f) < 0;   // heelOn: the heel is the near end
    const upper = (i0, i1) => { fill(ring(i0, i1, SOLE, 1).concat(ring(i0, i1, null, 0.74)), side); fill(ring(i0, i1, null, 0.74), col); };
    const sees = dot(u) < 0;                                        // the sole faces the camera
    const sole = () => {
      if (!sees) { fill(ring(0, n, 0, 1.02).concat(ring(0, n, SOLE, 1.04)), soleC); return; }
      const c = shade(col, -0.5); fill(ring(0, n, 0, 1.02), c);
      for (const t of [0.12, 0.26, 0.58, 0.72, 0.86]) line(P(t, 0, BR * 0.3), P(t, 0, -BR * 0.3), shade(col, -0.22), M * 0.008);   // tread
    };
    const sd = dot(s) > 0 ? 1 : -1, sideOn = Math.abs(dot(s)) / (Math.hypot(v.x, v.y, v.z) || 1);
    const trim = () => {
      if (sideOn > 0.35) for (const t of [0.42, 0.54]) line(P(t, 0.016, sd * BR * 0.45), P(t + 0.07, 0.036, sd * BR * 0.36), ui, M * 0.009);   // two stripes on the side you see
      if (heelOn) { const w = BR * 0.08; fill([P(0, 0.03, w), P(0, 0.03, -w), P(0.02, 0.056, w), P(0.02, 0.056, -w)], ui); }             // pull tab
      else for (const [t, h] of [[0.42, 0.046], [0.51, 0.041], [0.6, 0.036]]) line(P(t, h, BR * 0.2), P(t, h, -BR * 0.2), lum > 150 ? shade(col, -0.4) : "#f4f4f0", M * 0.006);   // laces
    };
    return {
      under() { if (sees) { upper(0, n); sole(); } else { sole(); upper(0, 3); upper(2, n); } },
      over() { if (sees) return; if (heelOn) upper(0, 2); else upper(3, n); trim(); },
    };
  }
  root.Shoe = { make, frame, levelDir, LEN, BR, BACK, ANKLE, SOLE };
})(typeof window !== "undefined" ? window : globalThis);

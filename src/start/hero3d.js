/* THE COVER ATHLETE (Ryan, Dec 18: a start page like a basketball game's, "a real figure turning around and crossing their arms", with lighting).
   One real pro as his 3D body (src/body/body3d.js) on a lit floor: the lights come on behind him, he turns round to you, crosses his arms and waits.
   Drag to spin him, ‹ › or a tap on the line-up for another pro. Only runs while the welcome page is open; with reduced motion he just stands there.
     const h = Hero3D.mount(box, pros, startId, onChange)   h.pick(id), h.step(±1), h.stop()                                                     */
(function (root) {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
  const V = (x, y, z) => ({ x, y, z }), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), sub = (a, b) => add(a, b, -1), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z,
    len = a => Math.hypot(a.x, a.y, a.z), norm = a => add(V(0, 0, 0), a, 1 / (len(a) || 1)), mix = (a, b, k) => add(a, sub(b, a), k);
  function bend(sh, hd, l1, l2, pole) {                                            // two bones from the shoulder to the hand, elbow on the pole's side
    let d = sub(hd, sh), L = clamp(len(d), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998); const u = norm(d), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), p = norm(add(pole, u, -dot(pole, u)));
    return { el: add(add(sh, u, l1 * c), p, l1 * Math.sqrt(1 - c * c)), end: add(sh, u, L) }; }
  const T = { turn: 0.5, turnLen: 1.9, fold: 2.0, foldLen: 0.95, next: 13 };        // seconds after the lights come on
  const cap = s => s.charAt(0) + s.slice(1).toLowerCase();

  /* his pose at time t: weight on one leg, breathing, arms folding on f = 0..1 */
  function pose(P, H, dir, t, f) {
    const ca = Math.cos(dir), sa = Math.sin(dir), br = Math.sin(t * 1.5), W = (r, fw, z) => V((r * ca - fw * sa) * H, (r * sa + fw * ca) * H, z * H);
    const J = root.Body3D.joints(0, 0, { H, dir, t }), sway = 0.006 * Math.sin(t * 0.7);
    for (const k of ["pelvis", "hipR", "hipL"]) J[k] = add(J[k], W(0.008 + sway, 0, 0)); for (const k of ["chest", "shoulderR", "shoulderL", "headTop"]) J[k] = add(J[k], W(sway * 1.4, 0.004 * br, 0.0022 * br));
    [["R", 1], ["L", -1]].forEach(([s, sd]) => {
      const z0 = J["ankle" + s].z, foot = W(sd * 0.078, sd > 0 ? 0.02 : -0.015, 0); J["ankle" + s] = V(foot.x, foot.y, z0); J["toe" + s] = add(J["ankle" + s], W(sd * 0.032, 0.095, -0.02)); J["knee" + s] = add(mix(J["hip" + s], J["ankle" + s], 0.5), W(sd * 0.004, 0.016, 0));
      const sh = J["shoulder" + s], hang = W(sd * 0.142, 0.02, 0.485), fold = add(sd > 0 ? W(-0.062, 0.128, 0.722) : W(0.050, 0.092, 0.684), W(0, 0.004 * br, 0.0024 * br));
      const k = ease(sd > 0 ? f * 1.25 - 0.25 : f * 1.25), hd = add(mix(hang, fold, k), W(0, 0.10 * Math.sin(PI * k), 0.02 * Math.sin(PI * k)));
      const pole = add(W(sd * 0.35, -1, -0.3), sub(W(sd * 0.75, 0.25, -1), W(sd * 0.35, -1, -0.3)), k), K = bend(sh, hd, 0.172 * H, 0.185 * H, pole);
      J["elbow" + s] = K.el; J["wrist" + s] = mix(K.el, K.end, 0.82); J["hand" + s] = K.end;
      if (k > 0.02) J["aim" + s] = norm(mix(norm(sub(K.end, K.el)), norm(sd > 0 ? W(-0.80, -0.50, 0.10) : W(0.85, -0.52, 0.02)), k)); });   // folded, the hands lie round the other arm
    return J;
  }

  /* his own racket: hanging from his hand at first, then held upright in front of the shoulder once his arms are folded. Returns where it is in the world. */
  function racketOf(P, H, dir, J, f) {
    const L = root.RACKET_LOOK_OF && root.RACKET_LOOK_OF(P.id); if (!L || !root.RacketPaint) return null;
    const left = root.HANDEDNESS && root.HANDEDNESS.lefty(P.id), n = left ? "L" : "R", sd = left ? -1 : 1, ca = Math.cos(dir), sa = Math.sin(dir), D = (r, w, z) => norm(V(r * ca - w * sa, r * sa + w * ca, z)), k = ease(left ? f * 1.25 : f * 1.25 - 0.25);
    const u = norm(mix(D(sd * 0.12, 0.8, -0.62), D(-sd * 0.50, 0.24, 0.86), k)), a = norm(mix(D(1, 0, 0), D(0.25, 1, 0), k)), g = add(J["hand" + n], D(0, 1, 0), 0.012 * H * k); J["grip" + n] = 1;
    return { g, u, n: a, L, hand: n, at: 0.035, near: g.y + u.y * 0.4 < J.pelvis.y };
  }

  function mount(box, pros, startId, onChange) {
    const cv = box.querySelector("canvas"), g = cv.getContext("2d"), off = document.createElement("canvas"), og = off.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let k = Math.max(0, pros.findIndex(P => P.id === startId)), at = 0, t = 0, last = 0, raf = 0, W = 1, H = 1, spin = 0, spinV = 0, drag = null, touched = false, mx = 0, my = 0, from = PI * 0.06, dead = false;
    const photo = new Map();
    const fit = () => { const r = box.getBoundingClientRect(), q = Math.min(2, root.devicePixelRatio || 1) * 0.75; W = Math.max(2, Math.round(r.width * q)); H = Math.max(2, Math.round(r.height * q)); cv.width = off.width = W; cv.height = off.height = H; };
    const pro = () => pros[k], warm = i => root.Body3D && root.Body3D.on && root.Body3D.ready(pros[(i + pros.length) % pros.length]);
    function set(i, byHand) { k = (i + pros.length) % pros.length; at = t; spin = spinV = 0; if (byHand) touched = true; warm(k); warm(k + 1); onChange && onChange(pro(), byHand); if (still) paint(); }
    function paint() {
      const P = pro(), S = t - at, on = still ? 1 : S < 0.08 ? 0.25 : S < 0.14 ? 0.9 : S < 0.2 ? 0.35 : clamp(0.6 + (S - 0.2) * 1.2, 0, 1), col = P.ui || P.shirt || "#3a5a9a";   // the lamps stutter, then burn
      const f = still ? 1 : ease((S - T.fold) / T.foldLen), turn = still ? 1 : ease((S - T.turn) / T.turnLen), dir = from + (PI * 0.94 - from) * turn + spin, floor = H * 0.85;
      g.clearRect(0, 0, W, H);
      const cx = W / 2, halo = g.createRadialGradient(cx, H * 0.42, 0, cx, H * 0.42, H * 0.56); halo.addColorStop(0, "rgba(190,215,255," + 0.34 * on + ")"); halo.addColorStop(0.45, "rgba(70,120,210," + 0.18 * on + ")"); halo.addColorStop(1, "rgba(5,10,22,0)"); g.fillStyle = halo; g.fillRect(0, 0, W, H);
      const pool = g.createRadialGradient(0, 0, 0, 0, 0, H * 0.4); pool.addColorStop(0, "rgba(220,235,255," + 0.5 * on + ")"); pool.addColorStop(0.6, "rgba(90,140,220," + 0.2 * on + ")"); pool.addColorStop(1, "rgba(5,10,22,0)"); g.save(); g.translate(cx, floor); g.scale(1, 0.2); g.fillStyle = pool; g.fillRect(-W, -H, W * 2, H * 2); g.restore();
      const M = H * 0.8 / 2.02, dist = 9, F = M * dist, cam = { BW: W, BH: H, HZ: floor - 1.25 * M, F, x: 0, back: dist, h: 1.25, AS: 1 }, h = P.heightM, B3 = root.Body3D;
      og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, W, H); let ok = false;
      if (B3 && B3.ready(P)) { const J = pose(P, h, dir, still ? 0 : t, f), sweep = still ? -0.8 : Math.cos(t * 0.45) * 0.9;
        const facing = -Math.cos(dir), look = facing > 0.35 ? V(mx * 1.4 - Math.sin(dir) * 0.4, -2.2, -my * 0.35) : null;
        const rk = racketOf(P, h, dir, J, f), rkDraw = () => { RacketPaint.draw(og, (x, y, z) => { const s = F / (dist + y); return { x: W / 2 + x * s, y: cam.HZ + (cam.h - z) * s, s }; }, { x: 0, y: -dist, z: cam.h }, rk.g, rk.u, rk.n, rk.L, 1); if (on < 0.95) { og.globalCompositeOperation = "source-atop"; og.fillStyle = "rgba(5,10,22," + 0.35 * (1 - on) + ")"; og.fillRect(0, 0, W, H); og.globalCompositeOperation = "source-over"; } };
        if (rk && !rk.near) rkDraw(); ok = B3.draw(og, cam, P, J, { H: h, look, rk, key: still ? null : "hero", t: still ? null : t, light: { x: sweep || 0.01, lo: 0.34 + 0.22 * on, hi: 0.5 + 0.72 * on } }); if (rk && rk.near && ok) { rkDraw(); B3.fist(og, cam, [rk.hand]); } }
      else if (!(B3 && B3.on)) { let im = photo.get(P.id); if (!im) { im = new Image(); im.onload = () => still && paint(); im.src = "assets/sprites/" + P.id + "/gallery-front.png"; photo.set(P.id, im); } if (im.complete && im.naturalWidth) { const hh = h * M, ww = im.naturalWidth * hh / im.naturalHeight; og.drawImage(im, cx - ww / 2, floor - hh, ww, hh); ok = true; } }   // no WebGL: his picture
      if (ok) { g.save(); g.globalAlpha = 0.2 * on; g.translate(0, 2 * floor); g.scale(1, -1); g.drawImage(off, 0, 0); g.restore();                                  // the polished floor mirrors him
        const fade = g.createLinearGradient(0, floor, 0, H); fade.addColorStop(0, "rgba(5,10,22,0)"); fade.addColorStop(1, "rgba(5,10,22,.9)"); g.fillStyle = fade; g.fillRect(0, floor, W, H - floor);
        g.fillStyle = "rgba(2,5,12,.55)"; g.beginPath(); g.ellipse(cx, floor + H * 0.004, H * 0.1, H * 0.014, 0, 0, PI * 2); g.fill(); g.drawImage(off, 0, 0); }
      if (!still) for (let i = 0; i < 26; i++) { const a = i * 2.399, r = (i * 0.618) % 1, y = (1 - ((t * (0.012 + 0.02 * r) + r * 7.3) % 1)) * floor, x = cx + Math.sin(a + t * 0.12) * H * 0.42 * (0.3 + r); g.fillStyle = "rgba(225,238,255," + (0.10 + 0.22 * Math.abs(Math.sin(t * 0.8 + a))) * on + ")"; const s = r > 0.7 ? 2 : 1; g.fillRect(x | 0, y | 0, s, s); }   // dust in the light
      box.style.setProperty("--hero", col); return ok;
    }
    function loop(now) { if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.05, last ? (now - last) / 1000 : 0); last = now; t += dt;
      if (!drag) { spin += spinV * dt; spinV *= Math.exp(-dt * 2.2); if (Math.abs(spinV) < 0.25) { const home = Math.round(spin / (2 * PI)) * 2 * PI; spin += (home - spin) * Math.min(1, dt * 1.6); } }
      if (!paint() && t - at < 3) at = t;                                          // his picture is still loading: the lights wait for him
      if (!touched && t - at > T.next) set(k + 1, false); }
    const down = e => { drag = { x: e.clientX, v: 0, moved: 0 }; touched = true; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); },
      move = e => { const r = box.getBoundingClientRect(); mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); my = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); if (drag) { const d = (e.clientX - drag.x) / r.height * 5; drag.x = e.clientX; spin += d; spinV = clamp(d * 60, -9, 9); } },
      up = () => { drag = null; };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    const ro = new ResizeObserver(() => { fit(); paint(); }); ro.observe(box); fit(); set(k, false);
    if (still) { let n = 0; const wait = () => { if (!dead && !paint() && n++ < 80) setTimeout(wait, 100); }; wait(); } else raf = requestAnimationFrame(loop);
    return { pick: id => { const i = pros.findIndex(P => P.id === id); if (i >= 0 && i !== k) set(i, true); }, step: d => set(k + d, true), stop: () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); }, get id() { return pro().id; }, cap, seek: s => { at = t - s; paint(); } };
  }
  root.Hero3D = { mount, pose, racketOf };
})(window);

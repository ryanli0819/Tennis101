/* SPRITE WALK (Sinner pilot). A photo sprite, cut into a paper doll once, then a walk cycle
   baked into one sheet. Pros without a manifest entry keep the code-drawn figure.
   Once a pro is listed, this is his only walk-on body: there is no code fallback.

   The cycle is the foot-locked gait (WalkGait: Öberg 1993 step and cadence, Hof 1996
   height scaling, Perry pelvis). The cut pose is that gait's phase 0, so frame 0 is the
   sprite itself and later frames are the change in the same signals:
     leg lift and foreshortening — vertical scale and offset from the foot's along-track
       and its swing height (toward the camera, a forward foot sits lower and a little taller)
     knee bend — the shin shortens while the foot is up
     pelvis bob — WalkGait's 1.2 cm, two bobs a stride
     arm swing — a small rotation, opposite the same-side leg; the bag arm swings less
   GAME-DESIGN: the scale, the offset and the two arm gains. The gait numbers are not.

   draw() is the hot path: one drawImage of a cached frame, and the wave image on top
   when the wave is up. It allocates nothing. */
(function (root) {
  const G = root.WalkGait;
  if (!G) throw new Error("SpriteWalk: src/animation/walk-gait.js must load first");

  /* Kept equal to assets/sprites/manifest.json. The file is what install copies;
     this copy is what gates the draw before that fetch returns. */
  const EMBED = {
    sinner: {
      portrait: "assets/sprites/sinner/portrait.png",
      stride: "assets/sprites/sinner/stride.png",
      wave: "assets/sprites/sinner/wave.png",
      rig: "assets/sprites/sinner/rig.json",
    },
  };
  const ARM_FREE = 0.55;   // GAME-DESIGN radians per (arm / stride), the free arm
  const ARM_BAG = 0.16;    // GAME-DESIGN the bag arm, a smaller swing
  const LEG_SCALE = 0.20;  // GAME-DESIGN foreshortening per (along / stride)
  const LEG_DROP = 0.045;  // GAME-DESIGN forward foot, fraction of sprite height
  const SHIN_BEND = 0.32;  // GAME-DESIGN how much a lifted shin shortens

  let manifest = EMBED;
  const sheets = new Map();
  const inflight = Object.create(null);

  function has(id) { return !!manifest[id]; }
  function portrait(id) { const s = sheets.get(id); return s ? s.portrait : null; }
  function ready(id) { return sheets.has(id); }

  function cut(doc, image, p) {
    const c = doc.createElement("canvas");
    c.width = p.w; c.height = p.h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(image, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h);
    return c;
  }

  function cutBody(doc, image, body, holes) {
    const c = cut(doc, image, body);
    const g = c.getContext("2d");
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < holes.length; i++) {
      const h = holes[i];
      const x = h.x - body.x + 2, y = h.y - body.y + 2, w = h.w - 4, hh = h.h - 4;
      if (w > 0 && hh > 0) g.fillRect(x, y, w, hh);
    }
    g.globalCompositeOperation = "source-over";
    return c;
  }

  /* One toward-camera pose from the gait's change since phase 0. */
  function legPose(along, z, baseAlong, baseZ, stride, liftH, bob, SH, baseH) {
    const da = along - baseAlong, dz = z - baseZ;
    const lift = dz > 0 ? dz / liftH : 0;
    const u = lift < 0 ? 0 : lift > 1 ? 1 : lift;
    return {
      y: bob + da / stride * SH * LEG_DROP - dz * (SH / baseH) * 1.6,
      scale: 1 + da / stride * LEG_SCALE,
      shin: 1 - SHIN_BEND * u,
    };
  }

  function paint(g, ox, rig, parts, st, base) {
    const P = rig.parts, SH = rig.h, stride = st.stride || base.stride, liftH = st.liftH || base.liftH || 0.06;
    const bob = -(st.bob - base.bob) * (SH / rig.heightM);
    const x0 = ox + rig.padX, y0 = rig.padTop;
    const L = legPose(st.alongR, st.rz, base.alongR, base.rz, stride, liftH, bob, SH, rig.heightM);
    const R = legPose(st.alongL, st.lz, base.alongL, base.lz, stride, liftH, bob, SH, rig.heightM);
    const farL = st.alongR <= st.alongL;
    const leg = (side, pose) => {
      const hip = P[side === "L" ? "thighL" : "thighR"];
      const shin = P[side === "L" ? "shinL" : "shinR"];
      const foot = P[side === "L" ? "footL" : "footR"];
      g.save();
      g.translate(x0 + hip.px, y0 + hip.py + pose.y);
      g.scale(1, pose.scale);
      g.drawImage(parts[side === "L" ? "thighL" : "thighR"], hip.x - hip.px, hip.y - hip.py);
      g.translate(shin.px - hip.px, shin.py - hip.py);
      g.scale(1, pose.shin);
      g.drawImage(parts[side === "L" ? "shinL" : "shinR"], shin.x - shin.px, shin.y - shin.py);
      g.drawImage(parts[side === "L" ? "footL" : "footR"], foot.x - shin.px, foot.y - shin.py);
      g.restore();
    };
    const arm = (upper, fore, ang) => {
      const u = P[upper];
      g.save();
      g.translate(x0 + u.px, y0 + u.py + bob);
      g.rotate(ang);
      g.drawImage(parts[upper], u.x - u.px, u.y - u.py);
      g.drawImage(parts[fore], P[fore].x - u.px, P[fore].y - u.py);
      g.restore();
    };
    if (farL) leg("L", L);
    else leg("R", R);
    g.save();
    g.translate(x0, y0 + bob);
    g.drawImage(parts.body, P.body.x, P.body.y);
    g.restore();
    arm("armUL", "armFL", (st.armR - base.armR) / stride * ARM_BAG);
    arm("armUR", "armFR", (st.armL - base.armL) / stride * ARM_FREE);
    if (farL) leg("R", R);
    else leg("L", L);
  }

  function snap(st) {
    return {
      alongL: st.alongL, alongR: st.alongR, lz: st.lz, rz: st.rz,
      armL: st.armL, armR: st.armR, bob: st.bob, stride: st.stride, liftH: st.liftH,
    };
  }

  /* Build the cycle sheet once. doc is document in the page, a stand-in in tests. */
  function bake(doc, image, wave, portraitImg, rig) {
    const P = rig.parts;
    const holes = [P.armUL, P.armFL, P.armUR, P.armFR];
    const parts = {
      body: cutBody(doc, image, P.body, holes),
      thighL: cut(doc, image, P.thighL), shinL: cut(doc, image, P.shinL), footL: cut(doc, image, P.footL),
      thighR: cut(doc, image, P.thighR), shinR: cut(doc, image, P.shinR), footR: cut(doc, image, P.footR),
      armUL: cut(doc, image, P.armUL), armFL: cut(doc, image, P.armFL),
      armUR: cut(doc, image, P.armUR), armFR: cut(doc, image, P.armFR),
    };
    const n = rig.frames || 16;
    const st = G.make();
    G.seed(st, 0, 0, 0, 1, rig.heightM, "normal");
    const dt = 1 / (st.cadence * n);
    const base = snap(st);
    const fw = rig.w + rig.padX * 2, fh = rig.h + rig.padTop;
    const sheet = doc.createElement("canvas");
    sheet.width = fw * n; sheet.height = fh;
    const g = sheet.getContext("2d");
    g.imageSmoothingEnabled = false;
    for (let i = 0; i < n; i++) {
      paint(g, i * fw, rig, parts, st, base);
      G.advance(st, dt, rig.heightM, 0, 1000, "normal");
    }
    return {
      sheet, n, fw, fh, srcH: rig.h,
      ax: rig.padX + rig.w / 2, ay: rig.padTop + (rig.footY || rig.h),
      wave: wave || null, waveW: wave ? wave.width : 0, waveH: wave ? wave.height : 1,
      portrait: portraitImg || null,
    };
  }

  /* Remember the first sheet for this id. A second call does not build again. */
  function store(id, doc, image, wave, portraitImg, rig) {
    const hit = sheets.get(id);
    if (hit) return hit;
    const made = bake(doc, image, wave, portraitImg, rig);
    sheets.set(id, made);
    return made;
  }

  function loadImage(src) {
    return new Promise((res, rej) => {
      const im = new root.Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("SpriteWalk: " + src));
      im.src = src;
    });
  }

  function start(id) {
    if (sheets.has(id) || inflight[id] || !manifest[id] || !root.document) return;
    inflight[id] = 1;
    const e = manifest[id];
    Promise.all([
      loadImage(e.stride), loadImage(e.wave), loadImage(e.portrait),
      fetch(e.rig).then(r => r.json()),
    ]).then(([stride, wave, portraitImg, rig]) => {
      store(id, root.document, stride, wave, portraitImg, rig);
    }).catch(() => { inflight[id] = 0; });
  }

  function boot() {
    if (!root.document || !root.fetch) return;
    fetch("assets/sprites/manifest.json").then(r => r.json()).then(m => {
      manifest = m;
      for (const id in m) start(id);
    }).catch(() => { for (const id in manifest) start(id); });
  }

  /* Hot path. No objects, arrays, closures or constructors. */
  function draw(ctx, id, frac, footX, footY, hh, wave) {
    const s = sheets.get(id);
    if (!s) return;
    let i = frac * s.n;
    if (i < 0) i = 0;
    else if (i >= s.n) i = s.n - 1;
    else i = i | 0;
    const sc = hh / s.srcH;
    const cover = wave > 0.92 && s.wave;
    if (!cover) ctx.drawImage(s.sheet, i * s.fw, 0, s.fw, s.fh, footX - s.ax * sc, footY - s.ay * sc, s.fw * sc, s.fh * sc);
    if (!(wave > 0) || !s.wave) return;
    const prev = ctx.globalAlpha;
    const ws = hh / s.waveH;
    ctx.globalAlpha = prev * (wave > 1 ? 1 : wave);
    ctx.drawImage(s.wave, footX - s.waveW * ws * 0.5, footY - hh, s.waveW * ws, hh);
    ctx.globalAlpha = prev;
  }

  const api = {
    has, ready, portrait, draw, manifest: () => manifest, sheet: id => sheets.get(id) || null,
    store, bake, boot, _clear() { sheets.clear(); },
  };
  root.SpriteWalk = api;
  if (typeof module === "object" && module.exports) module.exports = api;
  boot();
})(typeof window !== "undefined" ? window : globalThis);

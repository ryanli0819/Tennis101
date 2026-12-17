/* SPRITE WALK (Sinner pilot). A photo sprite, cut into a paper doll once, then a walk cycle
   baked into one sheet. Pros without a manifest entry keep the code-drawn figure.
   Once a pro is listed, this is his only walk-on body: there is no code fallback.
   An extra who copies his id (ball kids, guards) is not him: drawPlayer checks .extra.

   The cycle is the foot-locked gait (WalkGait: Öberg 1993 step and cadence, Hof 1996
   height scaling, Perry pelvis). Frames are equally spaced in stride fraction
   (distance / stride), so the rate is the gait's stride, not a fixed frame rate.

   The planted foot stays on the court. Each frame records both soles. draw() places
   the sole of the stance foot on that foot's projected ground point, and blends the
   two during double support (Perry: both feet down for the first and last tenth of
   stance overlap, frac 0–0.1 and 0.5–0.6). The in-sprite sole moves by the
   toward-camera perspective of the tunnel lens (camera height / distance), so the
   body advances over a foot that does not skate. GAME-DESIGN: that lens, the shin
   bend, the arm gains. The gait numbers are not.

   Thighs are cut tall so the shorts, drawn after them, cover the hip. Shins and the
   arm roots are cut long and the top edge is feathered, so no frame has a gap or a
   hard notch.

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
  /* Tunnel lens, the long toward-camera walk (walkon-scene corridor: 1.55 m high, 3.3 m ahead).
     A foot `along` metres closer drops by this fraction of a body-height on the sprite. */
  const PERSP = 1.55 / 3.3;
  const ARM_FREE = 0.50;
  const ARM_BAG = 0.14;
  const SHIN_BEND = 0.28;
  const FEATHER = 16;

  let manifest = EMBED;
  const sheets = new Map();
  const inflight = Object.create(null);
  const scratch = { x: 0, y: 0 };

  function has(id) { return !!manifest[id]; }
  function portrait(id) { const s = sheets.get(id); return s ? s.portrait : null; }
  function ready(id) { return sheets.has(id); }

  /* 1 on the anatomical left foot, 0 on the right. Double support blends. */
  function weight(frac) {
    let w = 0;
    if (frac < 0.1) w = frac * 10;
    else if (frac < 0.5) w = 1;
    else if (frac < 0.6) w = 1 - (frac - 0.5) * 10;
    return w;
  }

  function anchor(gait) {
    const w = weight(gait.frac);
    scratch.x = gait.lx * w + gait.rx * (1 - w);
    scratch.y = gait.ly * w + gait.ry * (1 - w);
    return scratch;
  }

  function cut(doc, image, p) {
    const c = doc.createElement("canvas");
    c.width = p.w; c.height = p.h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(image, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h);
    return c;
  }

  function pixels(canvas) {
    const g = canvas.getContext("2d");
    if (!g.getImageData) return null;
    return g.getImageData(0, 0, canvas.width, canvas.height);
  }

  /* Drop the outer columns so a shin cannot peek out beside the thigh. */
  function insetSides(canvas, n) {
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, n, canvas.height);
    g.clearRect(canvas.width - n, 0, n, canvas.height);
  }

  /* Soft rounded top so a part can tuck under the one drawn above it. */
  function featherTop(canvas, rows) {
    const img = pixels(canvas);
    if (!img) return;
    const d = img.data, w = canvas.width, n = Math.min(rows, canvas.height);
    for (let y = 0; y < n; y++) {
      const t = (y + 0.5) / n;
      const fade = t * t * (3 - 2 * t);
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w * 2 - 1;
        const cap = Math.sqrt(Math.max(0, 1 - u * u * (1 - t) * (1 - t)));
        const i = (y * w + x) * 4 + 3;
        d[i] = (d[i] * fade * cap) | 0;
      }
    }
    canvas.getContext("2d").putImageData(img, 0, 0);
  }

  /* Take the arm boxes out of the torso with a faded edge, not a hard rectangle. */
  function punch(canvas, body, holes) {
    const img = pixels(canvas);
    const g = canvas.getContext("2d");
    if (!img) {
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < holes.length; i++) {
        const h = holes[i];
        g.fillRect(h.x - body.x, h.y - body.y, h.w, h.h);
      }
      g.globalCompositeOperation = "source-over";
      return;
    }
    const d = img.data, W = canvas.width, H = canvas.height;
    for (let k = 0; k < holes.length; k++) {
      const h = holes[k];
      const x = h.x - body.x, y = h.y - body.y;
      const x0 = Math.max(0, x), y0 = Math.max(0, y);
      const x1 = Math.min(W, x + h.w), y1 = Math.min(H, y + h.h);
      for (let yy = y0; yy < y1; yy++) {
        const ey = Math.min(yy - y, y + h.h - 1 - yy);
        for (let xx = x0; xx < x1; xx++) {
          const edge = Math.min(Math.min(xx - x, x + h.w - 1 - xx), ey);
          let keep = 0;
          if (edge < FEATHER) keep = edge / FEATHER;
          const i = (yy * W + xx) * 4 + 3;
          d[i] = (d[i] * keep) | 0;
        }
      }
    }
    g.putImageData(img, 0, 0);
  }

  function soleRow(canvas) {
    const img = pixels(canvas);
    if (!img) return canvas.height - 1;
    const d = img.data, w = canvas.width;
    for (let y = canvas.height - 1; y >= 0; y--) {
      for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) return y;
    }
    return canvas.height - 1;
  }

  /* Hip stays on the shorts. The sole is moved to the perspective target by scaling
     the leg from the hip, and the shin shortens while the foot is off the ground. */
  function placeLeg(hip, shin, foot, soleLy, bob, shift, shinS) {
    const A = shin.py - hip.py;
    const B = foot.y + soleLy - shin.py;
    const denom = A + shinS * B;
    let legS = denom !== 0 ? (A + B + shift) / denom : 1;
    if (legS < 0.62) legS = 0.62;
    if (legS > 1.28) legS = 1.28;
    return {
      legS: legS,
      x: hip.px + (foot.x + foot.w * 0.5 - hip.px),
      y: hip.py + bob + legS * denom,
    };
  }

  function paint(g, ox, rig, parts, soles, st, base, i) {
    const P = rig.parts, SH = rig.h, H = rig.heightM;
    const stride = st.stride || base.stride || 1;
    const bob = -(st.bob - base.bob) * (SH / H);
    const x0 = ox + rig.padX, y0 = rig.padTop;
    const ppm = SH / H;
    const legOf = (along, z, baseAlong, baseZ) => {
      const da = along - baseAlong;
      const lift = z - baseZ;
      const up = lift > 0 ? lift * ppm : 0;
      const bend = lift > 0.004 ? Math.min(1, lift / (base.liftH || 0.06)) : 0;
      return { shift: da * PERSP * ppm - up, shin: 1 - SHIN_BEND * bend };
    };
    const L = legOf(st.alongR, st.rz, base.alongR, base.rz);
    const R = legOf(st.alongL, st.lz, base.alongL, base.lz);
    const drawLeg = (side, pose) => {
      const hip = P[side === "L" ? "thighL" : "thighR"];
      const shin = P[side === "L" ? "shinL" : "shinR"];
      const foot = P[side === "L" ? "footL" : "footR"];
      const soleLy = side === "L" ? soles.l : soles.r;
      const at = placeLeg(hip, shin, foot, soleLy, bob, pose.shift, pose.shin);
      const thigh = parts[side === "L" ? "thighL" : "thighR"];
      const shinC = parts[side === "L" ? "shinL" : "shinR"];
      const footC = parts[side === "L" ? "footL" : "footR"];
      g.save();
      g.translate(x0 + hip.px, y0 + hip.py + bob);
      g.scale(1, at.legS);
      g.translate(shin.px - hip.px, shin.py - hip.py);
      g.scale(1, pose.shin);
      g.drawImage(shinC, shin.x - shin.px, shin.y - shin.py);
      g.drawImage(footC, foot.x - shin.px, foot.y - shin.py);
      g.restore();
      g.save();
      g.translate(x0 + hip.px, y0 + hip.py + bob);
      g.scale(1, at.legS);
      g.drawImage(thigh, hip.x - hip.px, hip.y - hip.py);
      g.restore();
      return at;
    };
    const arm = (upper, fore, ang) => {
      const u = P[upper];
      g.save();
      g.translate(x0 + u.px, y0 + u.py + bob);
      g.rotate(ang);
      g.drawImage(parts[fore], P[fore].x - u.px, P[fore].y - u.py);
      g.drawImage(parts[upper], u.x - u.px, u.y - u.py);
      g.restore();
    };
    const farL = st.alongR <= st.alongL;
    const atL = farL ? drawLeg("L", L) : null;
    const atR = farL ? null : drawLeg("R", R);
    const atL2 = farL ? null : drawLeg("L", L);
    const atR2 = farL ? drawLeg("R", R) : null;
    const left = atL || atL2, right = atR || atR2;
    g.save();
    g.translate(x0, y0 + bob);
    g.drawImage(parts.body, P.body.x, P.body.y);
    g.restore();
    arm("armUL", "armFL", (st.armR - base.armR) / stride * ARM_BAG);
    arm("armUR", "armFR", (st.armL - base.armL) / stride * ARM_FREE);
    /* Soles in frame-local pixels. Screen-right (R) is his anatomical left, the stride leg. */
    return {
      xl: rig.padX + right.x, yl: right.y + rig.padTop,
      xr: rig.padX + left.x, yr: left.y + rig.padTop,
    };
  }

  function snap(st) {
    return {
      alongL: st.alongL, alongR: st.alongR, lz: st.lz, rz: st.rz,
      armL: st.armL, armR: st.armR, bob: st.bob, stride: st.stride, liftH: st.liftH,
    };
  }

  function waveSoleOf(doc, wave) {
    if (!wave) return 1;
    if (!doc || !wave.width) return wave.height || 1;
    const c = doc.createElement("canvas");
    c.width = wave.width; c.height = wave.height;
    const g = c.getContext("2d");
    if (!g.drawImage || !g.getImageData) return wave.height - 1;
    g.drawImage(wave, 0, 0);
    return soleRow(c);
  }

  /* Build the cycle sheet once. doc is document in the page, a stand-in in tests. */
  function bake(doc, image, wave, portraitImg, rig) {
    const P = rig.parts;
    const parts = {
      body: cut(doc, image, P.body),
      thighL: cut(doc, image, P.thighL), shinL: cut(doc, image, P.shinL), footL: cut(doc, image, P.footL),
      thighR: cut(doc, image, P.thighR), shinR: cut(doc, image, P.shinR), footR: cut(doc, image, P.footR),
      armUL: cut(doc, image, P.armUL), armFL: cut(doc, image, P.armFL),
      armUR: cut(doc, image, P.armUR), armFR: cut(doc, image, P.armFR),
    };
    punch(parts.body, P.body, [P.armUL, P.armFL, P.armUR, P.armFR]);
    insetSides(parts.shinL, 5); insetSides(parts.shinR, 5);
    featherTop(parts.shinL, FEATHER); featherTop(parts.shinR, FEATHER);
    featherTop(parts.armUL, FEATHER); featherTop(parts.armUR, FEATHER);
    featherTop(parts.armFL, 10); featherTop(parts.armFR, 10);
    const soles = { l: soleRow(parts.footL), r: soleRow(parts.footR) };
    const n = rig.frames || 24;
    const st = G.make();
    G.seed(st, 0, 0, 0, 1, rig.heightM, "normal");
    const dt = 1 / (st.cadence * n);
    const base = snap(st);
    const fw = rig.w + rig.padX * 2, fh = rig.h + rig.padTop + 24;
    const sheet = doc.createElement("canvas");
    sheet.width = fw * n; sheet.height = fh;
    const g = sheet.getContext("2d");
    g.imageSmoothingEnabled = false;
    const cxl = new Float64Array(n), cyl = new Float64Array(n);
    const cxr = new Float64Array(n), cyr = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const c = paint(g, i * fw, rig, parts, soles, st, base, i);
      cxl[i] = c.xl; cyl[i] = c.yl; cxr[i] = c.xr; cyr[i] = c.yr;
      G.advance(st, dt, rig.heightM, 0, 1000, "normal");
    }
    return {
      sheet, n, fw, fh, srcH: rig.h, heightM: rig.heightM,
      cxl, cyl, cxr, cyr,
      wave: wave || null, waveW: wave ? wave.width : 0, waveH: wave ? wave.height : 1,
      waveSole: waveSoleOf(doc, wave),
      portrait: portraitImg || null,
    };
  }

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

  /* Hot path. sx, sy is the stance foot's projected ground point; hh is the body
     height in pixels (visHeight × the same projection's scale). No allocations. */
  function draw(ctx, id, frac, sx, sy, hh, wave) {
    const s = sheets.get(id);
    if (!s) return;
    let f = frac;
    if (f < 0) f = 0;
    else if (f >= 1) f = 0;
    let i = f * s.n;
    if (i < 0) i = 0;
    else if (i >= s.n) i = s.n - 1;
    else i = i | 0;
    let w = 0;
    if (f < 0.1) w = f * 10;
    else if (f < 0.5) w = 1;
    else if (f < 0.6) w = 1 - (f - 0.5) * 10;
    const px = s.cxl[i] * w + s.cxr[i] * (1 - w);
    const py = s.cyl[i] * w + s.cyr[i] * (1 - w);
    const sc = hh / s.srcH;
    const cover = wave > 0.92 && s.wave;
    if (!cover) ctx.drawImage(s.sheet, i * s.fw, 0, s.fw, s.fh, sx - px * sc, sy - py * sc, s.fw * sc, s.fh * sc);
    if (!(wave > 0) || !s.wave) return;
    const prev = ctx.globalAlpha;
    const ws = hh / s.srcH;
    ctx.globalAlpha = prev * (wave > 1 ? 1 : wave);
    ctx.drawImage(s.wave, sx - s.waveW * ws * 0.5, sy - s.waveSole * ws, s.waveW * ws, s.waveH * ws);
    ctx.globalAlpha = prev;
  }

  const api = {
    has, ready, portrait, draw, anchor, weight,
    manifest: () => manifest, sheet: id => sheets.get(id) || null,
    store, bake, boot, _clear() { sheets.clear(); },
  };
  root.SpriteWalk = api;
  if (typeof module === "object" && module.exports) module.exports = api;
  boot();
})(typeof window !== "undefined" ? window : globalThis);

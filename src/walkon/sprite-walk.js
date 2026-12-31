/* SPRITE WALK. A photo sprite, cut into a paper doll once, for every pro in the manifest.
   A listed pro has no code-drawn walk-on body. An extra who copies his id (ball kids, guards)
   is not him: drawPlayer checks .extra.

   The cycle is the foot-locked gait (WalkGait: Öberg 1993 step and cadence, Hof 1996
   height scaling, Perry pelvis). The pose advances with distance / stride, so the
   rate is the gait's stride, not a fixed frame rate.

   Each sole is drawn on its own projected point (camera and perspective included).
   The leg is one piece: thigh, shin and shoe stay in their photo places, rotated
   about the hip and stretched only along the hip-to-sole line so the sole lands
   on that point. A sideways shift of the shin alone opens the knee, so it is not
   used. GAME-DESIGN: the arm gains and the wave fade. The gait numbers are not.

   Thighs are cut tall so the shorts, drawn after them, cover the hip. Shins and the
   arm roots are cut long and the top edge is feathered, so no frame has a gap or a
   hard notch.

   draw() is the hot path. It allocates nothing. */
(function (root) {
  const G = root.WalkGait;
  if (!G) throw new Error("SpriteWalk: src/animation/walk-gait.js must load first");

  /* Kept equal to assets/sprites/manifest.json (tests/sprite-walk.test.mjs). That file is what install copies; the page only needs this. */
  const IDS = ["alcaraz","auger-aliassime","cobolli","davidovich-fokina","de-minaur","djokovic","federer","fils","fritz","jodar","kyrgios","lehecka","medvedev","mensik","nadal","nakashima","paul","shelton","sinner","tiafoe","tien","zverev"];
  const EMBED = {};
  for (let i = 0; i < IDS.length; i++) {
    const id = IDS[i], base = "assets/sprites/" + id + "/";
    EMBED[id] = {
      portrait: base + "portrait.png", stride: base + "stride.png", wave: base + "wave.png", rig: base + "rig.json",
      galleryFront: base + "gallery-front.png", galleryBack: base + "gallery-back.png",
    };
  }
  const ARM_FREE = 0.55;   // shoulder swing, radians per (arm metres / stride)
  const ARM_BAG = 0.16;
  const ELBOW = 0.85;      // extra forearm rotation on top of the shoulder, so the elbow bends
  const FEATHER = 16;

  let manifest = EMBED;
  const sheets = new Map();
  const inflight = Object.create(null);
  const scratch = { x: 0, y: 0 };

  /* PICTURES LOAD WHEN THEY ARE FIRST NEEDED (Dec 30). Loading all 22 pros with the page was 7.6 MB of a 9.2 MB first visit, and the 3D bodies
     use one of them: the portrait in the walk-in. A picture that failed is asked for again after RETRY, so a lost connection is not a storm. */
  const RETRY = 5000, pics = new Map(), idle = [];
  let pending = 0;
  function settle() { if (--pending === 0) idle.splice(0).forEach(cb => cb()); }
  function pic(src, then) {                                       // the picture, or null while it is on its way
    if (!src || !root.document) return null;
    let p = pics.get(src);
    if (!p || (p.failed && Date.now() - p.failed > RETRY)) {
      p = { im: null, failed: 0 }; pics.set(src, p); pending++;
      loadImage(src).then(im => { if (then) then(im); p.im = im; }, () => { p.failed = Date.now(); }).then(settle);
    }
    return p.im;
  }
  function onIdle(cb) { if (pending) idle.push(cb); else cb(); }  // once, when nothing is on its way any more
  const loading = () => pending > 0;
  function onReady(cb) {                                          // every pro cut and stored: asks for all of them (test pages)
    for (const id in manifest) start(id);
    onIdle(cb);
  }

  function has(id) { return !!manifest[id]; }
  function portrait(id) {
    const s = sheets.get(id), e = manifest[id];
    return (s && s.portrait) || (e ? pic(e.portrait, im => pinNavy(root.document, im)) : null);
  }
  function gallery(id, view) {
    const s = sheets.get(id), e = manifest[id], back = view === "back";
    return (s && (back ? s.galleryBack : s.galleryFront)) || (e ? pic(back ? e.galleryBack : e.galleryFront) : null);
  }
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

  /* The sole is the bottom of the shoe, not a skin pixel under it. Rows below the
     shoe are cleared so a stretched shin cannot show past the leather. */
  function solePoint(canvas) {
    const mid = (canvas.width / 2) | 0, bot = canvas.height - 1;
    const img = pixels(canvas);
    if (!img) return { x: mid, y: bot };
    const d = img.data, w = canvas.width, h = canvas.height;
    let maxN = 0;
    const yFrom = Math.max(0, h - Math.max(8, (h * 0.45) | 0));
    for (let y = h - 1; y >= yFrom; y--) {
      let n = 0;
      for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) n++;
      if (n > maxN) maxN = n;
    }
    const need = Math.max(4, (maxN * 0.35) | 0);
    let shoe = -1;
    for (let y = h - 1; y >= 0 && shoe < 0; y--) {
      let n = 0;
      for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) n++;
      if (n >= need) shoe = y;
    }
    if (shoe < 0) return { x: mid, y: bot };
    let sx = 0, n = 0;
    for (let x = 0; x < w; x++) if (d[(shoe * w + x) * 4 + 3] > 24) { sx += x; n++; }
    for (let y = shoe + 1; y < h; y++) {
      for (let x = 0; x < w; x++) d[(y * w + x) * 4 + 3] = 0;
    }
    canvas.getContext("2d").putImageData(img, 0, 0);
    return { x: n ? Math.round(sx / n) : mid, y: shoe };
  }

  function snap(st) {
    return { stride: st.stride };
  }

  function waveSoleOf(doc, wave) {
    if (!wave) return 1;
    if (!doc || !wave.width) return wave.height || 1;
    const c = doc.createElement("canvas");
    c.width = wave.width; c.height = wave.height;
    const g = c.getContext("2d");
    if (!g.drawImage || !g.getImageData) return wave.height - 1;
    g.drawImage(wave, 0, 0);
    return solePoint(c).y;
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
    const pL = solePoint(parts.footL), pR = solePoint(parts.footR);
    const st = G.make();
    G.seed(st, 0, 0, 0, 1, rig.heightM, "normal");
    const base = snap(st);
    /* One canvas, built once, so a second store() does not cut the sprite again.
       The walk itself is drawn from the parts, each sole on its own projected point. */
    const sheet = doc.createElement("canvas");
    sheet.width = 1; sheet.height = 1;
    return {
      sheet, n: 1, fw: 1, fh: 1, srcH: rig.h, heightM: rig.heightM,
      parts, rig, soleLX: pL.x, soleLY: pL.y, soleRX: pR.x, soleRY: pR.y, stride: base.stride,
      wave: wave || null, waveW: wave ? wave.width : 0, waveH: wave ? wave.height : 1,
      waveSole: waveSoleOf(doc, wave),
      portrait: portraitImg || null,
    };
  }

  function store(id, doc, image, wave, portraitImg, rig, galleryFront, galleryBack) {
    const hit = sheets.get(id);
    if (hit) return hit;
    const made = bake(doc, image, wave, portraitImg, rig);
    made.galleryFront = galleryFront || null;
    made.galleryBack = galleryBack || null;
    pinNavy(doc, made.portrait);
    sheets.set(id, made);
    return made;
  }

  /* The close-up keeps this colour and fills the frame with it. Sampled once. */
  function pinNavy(doc, img) {
    if (!img || img._navy || !doc || !img.width) return;
    const c = doc.createElement("canvas");
    c.width = 1; c.height = 1;
    const g = c.getContext("2d");
    if (!g || !g.drawImage || !g.getImageData) return;
    g.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
    const p = g.getImageData(0, 0, 1, 1).data;
    let hex = "#";
    for (let i = 0; i < 3; i++) {
      const s = p[i].toString(16);
      hex += s.length < 2 ? "0" + s : s;
    }
    img._navy = hex;
  }

  function loadImage(src) {
    return new Promise((res, rej) => {
      const im = new root.Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("SpriteWalk: " + src));
      im.src = src;
    });
  }

  function start(id) {                                            // the walker himself, for a device without the 3D bodies
    if (sheets.has(id) || !manifest[id] || !root.document || !root.fetch || Date.now() < (inflight[id] || 0)) return;
    inflight[id] = Infinity; pending++;
    const e = manifest[id];
    Promise.all([loadImage(e.stride), loadImage(e.wave), fetch(e.rig).then(r => r.json())])
      .then(([stride, wave, rig]) => { store(id, root.document, stride, wave, null, rig); })
      .catch(() => { inflight[id] = Date.now() + RETRY; }).then(settle);
  }

  /* One leg, one piece. The photo's hip-to-sole direction is turned onto the line
     from the hip to (soleX, soleY) and stretched only along that line, so the sole
     pixel lands on the projected floor point. Width stays sc. As the camera
     tracks, that point moves on screen and the sole moves with it.
     Screen-left parts are the anatomical right leg. No allocations. */
  function drawLeg(ctx, hip, shin, foot, thighC, shinC, footC, soleXIn, soleRow, hipX, hipY, soleX, soleY, sc) {
    const ox = foot.x + soleXIn - hip.px;
    const oy = foot.y + soleRow + 1 - hip.py;
    const tx = soleX - hipX;
    const ty = soleY - hipY;
    const srcLen = Math.hypot(ox, oy) || 1;
    const dstLen = Math.hypot(tx, ty);
    const ux = ox / srcLen;
    const uy = oy / srcLen;
    const vx = dstLen > 0.001 ? tx / dstLen : ux;
    const vy = dstLen > 0.001 ? ty / dstLen : uy;
    const along = dstLen / srcLen;
    const ax = vx * along;
    const ay = vy * along;
    const bx = -vy * sc;
    const by = vx * sc;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-10000, -10000, 20000, soleY + 10000);
    ctx.clip();
    ctx.translate(hipX, hipY);
    ctx.transform(
      ux * ax - uy * bx, ux * ay - uy * by,
      uy * ax + ux * bx, uy * ay + ux * by,
      0, 0);
    ctx.drawImage(thighC, hip.x - hip.px, hip.y - hip.py);
    ctx.drawImage(shinC, shin.x - hip.px, shin.y - hip.py);
    ctx.drawImage(footC, foot.x - hip.px, foot.y - hip.py);
    ctx.restore();
  }

  function drawArm(ctx, upper, fore, upC, foC, shX, shY, ang, sc) {
    ctx.save();
    ctx.translate(shX, shY);
    ctx.rotate(ang);
    ctx.scale(sc, sc);
    ctx.drawImage(upC, upper.x - upper.px, upper.y - upper.py);
    ctx.translate(fore.px - upper.px, fore.py - upper.py);
    ctx.rotate(ang * ELBOW);
    ctx.drawImage(foC, fore.x - fore.px, fore.y - fore.py);
    ctx.restore();
  }

  /* lx,ly and rx,ry are the projected soles of the anatomical feet (z included, so a
     swing foot is already in the air). gx,gy is the ground under the pelvis. hh is
     visHeight × the pelvis scale. bob is a screen-pixel lift (negative is up).
     The wave picture replaces the walker once wave is past halfway. The scene dips
     through black on that frame, so the two figures are never on screen together.
     No allocations. */
  function draw(ctx, id, lx, ly, rx, ry, gx, gy, hh, bob, armL, armR, wave, only) {
    const s = sheets.get(id);
    if (!s) { start(id); return; }
    const sc = hh / s.srcH;
    if (wave >= 0.5 && s.wave) {
      let ax = lx, ay = ly;
      if (ry > ly) { ax = rx; ay = ry; }
      ctx.drawImage(s.wave, ax - s.waveW * sc * 0.5, ay - s.waveSole * sc, s.waveW * sc, s.waveH * sc);
      return;
    }
    const P = s.rig.parts, Q = s.parts;
    const drop = P.footL.y + s.soleLY + 1 - P.thighL.py;
    let hipY = gy + bob - drop * sc;
    if (ly < hipY + 8) hipY = ly - 8;
    if (ry < hipY + 8) hipY = ry - 8;
    const hipLX = gx + (P.thighL.px - P.body.px) * sc;
    const hipRX = gx + (P.thighR.px - P.body.px) * sc;
    if (ly <= ry) {
      if (only !== "R") drawLeg(ctx, P.thighR, P.shinR, P.footR, Q.thighR, Q.shinR, Q.footR, s.soleRX, s.soleRY, hipRX, hipY, lx, ly, sc);
      if (only !== "L") drawLeg(ctx, P.thighL, P.shinL, P.footL, Q.thighL, Q.shinL, Q.footL, s.soleLX, s.soleLY, hipLX, hipY, rx, ry, sc);
    } else {
      if (only !== "L") drawLeg(ctx, P.thighL, P.shinL, P.footL, Q.thighL, Q.shinL, Q.footL, s.soleLX, s.soleLY, hipLX, hipY, rx, ry, sc);
      if (only !== "R") drawLeg(ctx, P.thighR, P.shinR, P.footR, Q.thighR, Q.shinR, Q.footR, s.soleRX, s.soleRY, hipRX, hipY, lx, ly, sc);
    }
    ctx.save();
    ctx.translate(gx, hipY);
    ctx.scale(sc, sc);
    ctx.drawImage(Q.body, P.body.x - P.body.px, P.body.y - P.body.py);
    ctx.restore();
    const shLX = gx + (P.armUL.px - P.body.px) * sc;
    const shRX = gx + (P.armUR.px - P.body.px) * sc;
    const shY = hipY + (P.armUL.py - P.body.py) * sc;
    const stride = s.stride || 1;
    drawArm(ctx, P.armUL, P.armFL, Q.armUL, Q.armFL, shLX, shY, armR / stride * ARM_BAG, sc);
    drawArm(ctx, P.armUR, P.armFR, Q.armUR, Q.armFR, shRX, shY, armL / stride * ARM_FREE, sc);
  }

  const api = {
    has, ready, start, onReady, onIdle, loading, portrait, gallery, draw, anchor, weight,
    manifest: () => manifest, sheet: id => sheets.get(id) || null,
    store, bake, _clear() { sheets.clear(); },
  };
  root.SpriteWalk = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

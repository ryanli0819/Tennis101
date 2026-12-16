/* WALK-ON FIGURE. Shaped pixel bodies for the broadcast walk-on, and one cached head-and-shoulders
   card per pro. limb/joint/torso allocate nothing: colours come from WalkBuild.tones (built once)
   and the one scratch object below. The card canvas is built once per id + kit + look. */
(function (root) {
  const B = root.WalkBuild;
  if (!B) throw new Error("WalkFigure: src/walkon/walk-build.js must load first");
  const TAU = Math.PI * 2;
  const scratch = { tx: 0, shY: 0, hipY: 0, h: 0, sh: 0, wa: 0, hp: 0, near: 0, shirt: null, shorts: null, skin: null };
  const cards = Object.create(null);

  /* One tapered capsule. bulge (0..0.6) widens the muscle belly and is not a joint disc.
     The ends stay open so the next segment overlaps them; no circle is drawn at the elbow or the knee. */
  function limb(ctx, x1, y1, x2, y2, r1, r2, tones, bulge) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, px = -dy / L, py = dx / L;
    const k = bulge == null ? 0.22 : bulge;
    const mx = x1 + dx * 0.4, my = y1 + dy * 0.4, rm = (r1 * 0.55 + r2 * 0.45) * (1 + k);
    ctx.beginPath();
    ctx.moveTo(x1 + px * r1, y1 + py * r1);
    ctx.quadraticCurveTo(mx + px * rm, my + py * rm, x2 + px * r2, y2 + py * r2);
    ctx.lineTo(x2 - px * r2, y2 - py * r2);
    ctx.quadraticCurveTo(mx - px * rm, my - py * rm, x1 - px * r1, y1 - py * r1);
    ctx.closePath();
    ctx.fillStyle = tones[1]; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x1 + px * r1, y1 + py * r1);
    ctx.quadraticCurveTo(mx + px * rm, my + py * rm, x2 + px * r2, y2 + py * r2);
    ctx.lineTo(x2 + px * r2 * 0.25, y2 + py * r2 * 0.25);
    ctx.quadraticCurveTo(mx + px * rm * 0.28, my + py * rm * 0.28, x1 + px * r1 * 0.25, y1 + py * r1 * 0.25);
    ctx.closePath();
    ctx.fillStyle = tones[0]; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x1 - px * r1, y1 - py * r1);
    ctx.quadraticCurveTo(mx - px * rm, my - py * rm, x2 - px * r2, y2 - py * r2);
    ctx.lineTo(x2 - px * r2 * 0.35, y2 - py * r2 * 0.35);
    ctx.quadraticCurveTo(mx - px * rm * 0.3, my - py * rm * 0.3, x1 - px * r1 * 0.35, y1 - py * r1 * 0.35);
    ctx.closePath();
    ctx.fillStyle = tones[2]; ctx.fill();
  }
  function joint(ctx, x, y, r, tones) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = tones[1]; ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * 0.15, y - r * 0.2, r * 0.55, 0, TAU); ctx.fillStyle = tones[0]; ctx.fill();
  }

  /* Rounded, tapered trunk: shoulders wider than the waist, hips a little wider again. Three tones,
     light from above. Collar, sleeve-hem notches and a shorts hem. No logo. */
  function torso(ctx, s) {
    const tx = s.tx, shY = s.shY, hipY = s.hipY, h = s.h;
    const sh = s.sh, wa = s.wa, hp = s.hp;
    const shirt = s.shirt, shorts = s.shorts, skin = s.skin;
    const top = shY - h * 0.02, bot = hipY + h * 0.11, mid = hipY - h * 0.02;
    ctx.beginPath();
    ctx.moveTo(tx - sh, top + h * 0.03);
    ctx.quadraticCurveTo(tx - sh * 1.08, top, tx, top - h * 0.012);
    ctx.quadraticCurveTo(tx + sh * 1.08, top, tx + sh, top + h * 0.03);
    ctx.quadraticCurveTo(tx + sh * 0.92, (top + mid) * 0.5, tx + wa, mid);
    ctx.lineTo(tx + wa * 0.96, mid + h * 0.02);
    ctx.lineTo(tx - wa * 0.96, mid + h * 0.02);
    ctx.lineTo(tx - wa, mid);
    ctx.quadraticCurveTo(tx - sh * 0.92, (top + mid) * 0.5, tx - sh, top + h * 0.03);
    ctx.closePath();
    ctx.fillStyle = shirt[1]; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tx - sh * 0.7, top + h * 0.02);
    ctx.quadraticCurveTo(tx, top - h * 0.02, tx + sh * 0.7, top + h * 0.02);
    ctx.lineTo(tx + sh * 0.45, top + h * 0.08);
    ctx.quadraticCurveTo(tx, top + h * 0.05, tx - sh * 0.45, top + h * 0.08);
    ctx.closePath();
    ctx.fillStyle = shirt[0]; ctx.fill();
    // pecs, an abdomen fold and the sleeve openings, so the shirt is not one flat colour
    ctx.fillStyle = shirt[0];
    ctx.beginPath(); ctx.ellipse(tx - sh * 0.28, top + h * 0.16, sh * 0.26, h * 0.055, -0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(tx + sh * 0.22, top + h * 0.18, sh * 0.22, h * 0.05, 0.25, 0, TAU); ctx.fill();
    ctx.fillStyle = shirt[2];
    ctx.beginPath(); ctx.ellipse(tx, (top + mid) * 0.55, wa * 0.55, h * 0.035, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = shirt[2]; ctx.lineWidth = Math.max(1, h * 0.012);
    ctx.beginPath();
    ctx.moveTo(tx - wa * 0.65, mid - h * 0.05);
    ctx.quadraticCurveTo(tx, mid - h * 0.015, tx + wa * 0.5, mid - h * 0.055);
    ctx.moveTo(tx - sh, top + h * 0.04);
    ctx.quadraticCurveTo(tx - sh * 0.7, top + h * 0.1, tx - sh * 0.55, top + h * 0.16);
    ctx.moveTo(tx + sh, top + h * 0.04);
    ctx.quadraticCurveTo(tx + sh * 0.7, top + h * 0.1, tx + sh * 0.55, top + h * 0.16);
    ctx.stroke();
    // shorts: two separate leg openings. The gap is wide enough to read at this scale.
    const sy = hipY - h * 0.045, gap = Math.max(hp * 0.36, h * 0.02), hem = h * 0.02;
    const leg = (sign) => {
      ctx.beginPath();
      ctx.moveTo(tx + sign * wa * 0.15, sy);
      ctx.lineTo(tx + sign * wa * 1.05, sy);
      ctx.quadraticCurveTo(tx + sign * hp * 1.05, (sy + bot) * 0.5, tx + sign * hp * 0.95, bot);
      ctx.lineTo(tx + sign * gap, bot - h * 0.01);
      ctx.quadraticCurveTo(tx + sign * gap * 0.4, sy + h * 0.02, tx + sign * wa * 0.15, sy);
      ctx.closePath();
      ctx.fillStyle = shorts[1]; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx + sign * gap, bot - hem);
      ctx.lineTo(tx + sign * hp * 0.95, bot - hem * 0.3);
      ctx.lineTo(tx + sign * hp * 0.95, bot);
      ctx.lineTo(tx + sign * gap, bot - h * 0.008);
      ctx.closePath();
      ctx.fillStyle = shorts[2]; ctx.fill();
    };
    leg(-1); leg(1);
    ctx.beginPath();
    ctx.moveTo(tx - gap * 0.55, sy);
    ctx.lineTo(tx, sy + h * 0.035);
    ctx.lineTo(tx + gap * 0.55, sy);
    ctx.closePath();
    ctx.fillStyle = shorts[2]; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tx - sh * 0.78, top + h * 0.1);
    ctx.quadraticCurveTo(tx - wa * 0.9, (top + mid) * 0.5, tx - wa * 0.95, mid);
    ctx.moveTo(tx + sh * 0.78, top + h * 0.1);
    ctx.quadraticCurveTo(tx + wa * 0.9, (top + mid) * 0.5, tx + wa * 0.95, mid);
    ctx.strokeStyle = shirt[2]; ctx.lineWidth = Math.max(1, h * 0.012); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - sh * 0.15, top + h * 0.14);
    ctx.quadraticCurveTo(tx - sh * 0.02, top + h * 0.28, tx - wa * 0.2, mid);
    ctx.moveTo(tx + sh * 0.22, top + h * 0.16);
    ctx.quadraticCurveTo(tx + sh * 0.08, top + h * 0.3, tx + wa * 0.12, mid);
    ctx.strokeStyle = shirt[2]; ctx.lineWidth = Math.max(1, h * 0.008); ctx.stroke();
    // collar: a small skin V, then a dark shirt edge. No badge.
    if (!s.near) {
      ctx.beginPath();
      ctx.moveTo(tx - wa * 0.28, top + h * 0.01);
      ctx.lineTo(tx, top + h * 0.055);
      ctx.lineTo(tx + wa * 0.28, top + h * 0.01);
      ctx.quadraticCurveTo(tx, top + h * 0.03, tx - wa * 0.28, top + h * 0.01);
      ctx.fillStyle = skin[1]; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx - wa * 0.32, top);
      ctx.lineTo(tx, top + h * 0.06);
      ctx.lineTo(tx + wa * 0.32, top);
      ctx.lineTo(tx + wa * 0.22, top + h * 0.012);
      ctx.lineTo(tx, top + h * 0.045);
      ctx.lineTo(tx - wa * 0.22, top + h * 0.012);
      ctx.closePath();
      ctx.fillStyle = shirt[2]; ctx.fill();
    }
  }

  function headEllipse(ctx, cx, cy, rx, ry, tones) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fillStyle = tones[1]; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.clip();
    ctx.beginPath(); ctx.ellipse(cx - rx * 0.22, cy - ry * 0.28, rx * 0.62, ry * 0.42, 0, 0, TAU); ctx.fillStyle = tones[0]; ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + rx * 0.72, cy + ry * 0.05, rx * 0.28, ry * 0.7, 0, 0, TAU); ctx.fillStyle = tones[2]; ctx.fill();
    ctx.restore();
  }

  function card(P) {
    const id = (P && P.id) || "x";
    const shirt = (P && P.shirt) || "#234";
    const skin = (P && P.skin) || B.NEUTRAL.skin;
    const hair = (P && (P.hair || (P.hairTone && P.hairTone[0]))) || B.NEUTRAL.hair;
    const style = (P && P.look && (P.look.style || P.look.hair)) || B.NEUTRAL.hairStyle;
    const key = id + "|" + shirt + "|" + skin + "|" + hair + "|" + style + "|" + ((P && P.look && P.look.band) || "") + "|" + ((P && P.cap) || "");
    const hit = cards[key];
    if (hit) return hit;
    const doc = root.document;
    if (!doc || !doc.createElement) return null;
    const c = doc.createElement("canvas");
    c.width = 540; c.height = 860;
    const g = c.getContext("2d");
    paintCard(g, c.width, c.height, P, skin, hair, style);
    cards[key] = c;
    return c;
  }

  /* Short curls in rows. Each arc is one lock; they stay inside the box so they cannot fall over the eyes. */
  function curlBed(g, x, y, w, h, tones, cols, rows) {
    g.lineCap = "round";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const px = x + w * (c + 0.5) / cols, py = y + h * (r + 0.45) / rows;
      const rw = w / cols * 0.42;
      g.strokeStyle = (c + r) % 4 === 0 ? tones[0] : (c + r) % 4 === 3 ? tones[2] : tones[1];
      g.lineWidth = Math.max(1.8, w * 0.018);
      g.beginPath();
      g.arc(px, py, rw, Math.PI * (0.1 + (c % 2) * 0.15), Math.PI * (0.9 - (r % 2) * 0.1));
      g.stroke();
    }
  }

  /* Clustered strands, not blobs. curly draws short overlapping arcs; straight draws long locks. */
  function hairStrands(g, x, y, w, h, tones, n, curly) {
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0.5 : i / (n - 1);
      const x0 = x + w * u, sway = ((i % 5) - 2) * w * 0.04;
      g.strokeStyle = i % 4 === 0 ? tones[0] : i % 4 === 3 ? tones[2] : tones[1];
      g.lineWidth = curly ? Math.max(2.2, w * 0.035) : Math.max(1.4, w * 0.018);
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x0, y);
      if (curly) {
        const amp = w * 0.045;
        g.bezierCurveTo(x0 + amp, y + h * 0.28, x0 - amp, y + h * 0.55, x0 + sway, y + h);
      } else {
        g.quadraticCurveTo(x0 + sway * 2, y + h * 0.45, x0 + sway, y + h);
      }
      g.stroke();
    }
  }

  function paintCard(g, W, H, P, skin, hair, style) {
    const hi = B.shade(skin, 0.42), mid = skin, sh = B.shade(skin, -0.2), deep = B.shade(skin, -0.46);
    const hairT = B.tones(hair), shirtT = B.tones((P && P.shirt) || "#1f2f4a");
    const L = (P && P.look) || {};
    const curly = style === "curly" || style === "coily" || style === "cap-curls" || !!L.curly;
    const cx = W * 0.5;
    // soft stadium light behind the bust, then a rim on the lit shoulder
    const bg = g.createRadialGradient(cx, H * 0.38, W * 0.05, cx, H * 0.42, W * 0.72);
    bg.addColorStop(0, "#4a5870"); bg.addColorStop(0.42, "#243044"); bg.addColorStop(1, "#10151f");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const headTop = H * 0.05, headH = H * 0.42, cheek = W * 0.175, jaw = cheek * 0.70;
    const jawY = headTop + headH * 0.80, neckTop = jawY - H * 0.006, shoulderY = jawY + headH * 0.22;
    const neckW = jaw * 0.85;
    // trapezius and shoulders: the neck flares into them, it does not sit on a block
    g.fillStyle = shirtT[2];
    g.beginPath();
    g.moveTo(cx - neckW, neckTop + H * 0.04);
    g.quadraticCurveTo(cx - W * 0.22, shoulderY - H * 0.02, cx - W * 0.46, shoulderY + H * 0.04);
    g.lineTo(cx - W * 0.34, H * 0.92);
    g.lineTo(cx + W * 0.34, H * 0.92);
    g.lineTo(cx + W * 0.46, shoulderY + H * 0.04);
    g.quadraticCurveTo(cx + W * 0.22, shoulderY - H * 0.02, cx + neckW, neckTop + H * 0.04);
    g.closePath(); g.fill();
    g.fillStyle = shirtT[1];
    g.beginPath();
    g.moveTo(cx - neckW * 0.7, neckTop + H * 0.06);
    g.quadraticCurveTo(cx - W * 0.16, shoulderY, cx - W * 0.40, shoulderY + H * 0.05);
    g.lineTo(cx - W * 0.30, H * 0.90);
    g.lineTo(cx + W * 0.30, H * 0.90);
    g.lineTo(cx + W * 0.40, shoulderY + H * 0.05);
    g.quadraticCurveTo(cx + W * 0.16, shoulderY, cx + neckW * 0.7, neckTop + H * 0.06);
    g.closePath(); g.fill();
    g.fillStyle = shirtT[0];
    g.beginPath(); g.ellipse(cx - W * 0.06, shoulderY + H * 0.02, W * 0.16, H * 0.03, -0.4, 0, TAU); g.fill();
    // neck, as wide as the jaw, blending down into the trapezius. Collar is drawn over it.
    const trap = W * 0.24;
    g.fillStyle = deep;
    g.beginPath();
    g.moveTo(cx - neckW, neckTop);
    g.lineTo(cx + neckW, neckTop);
    g.quadraticCurveTo(cx + neckW * 1.4, (neckTop + shoulderY) * 0.5, cx + trap, shoulderY);
    g.lineTo(cx - trap, shoulderY);
    g.quadraticCurveTo(cx - neckW * 1.4, (neckTop + shoulderY) * 0.5, cx - neckW, neckTop);
    g.closePath(); g.fill();
    g.fillStyle = mid;
    g.beginPath();
    g.moveTo(cx - neckW * 0.96, neckTop);
    g.lineTo(cx + neckW * 0.88, neckTop);
    g.quadraticCurveTo(cx + neckW * 1.15, (neckTop + shoulderY) * 0.55, cx + trap * 0.85, shoulderY - H * 0.008);
    g.lineTo(cx - trap * 0.95, shoulderY - H * 0.008);
    g.quadraticCurveTo(cx - neckW * 1.2, (neckTop + shoulderY) * 0.55, cx - neckW * 0.96, neckTop);
    g.closePath(); g.fill();
    g.fillStyle = hi;
    g.beginPath();
    g.moveTo(cx - neckW * 0.35, neckTop + H * 0.01);
    g.lineTo(cx + neckW * 0.05, neckTop + H * 0.01);
    g.lineTo(cx - neckW * 0.05, shoulderY - H * 0.05);
    g.lineTo(cx - neckW * 0.45, shoulderY - H * 0.05);
    g.closePath(); g.fill();
    // collar: a band at the base of the neck, two short wings, a placket. Not a tie up to the chin.
    const collarY = shoulderY - H * 0.03;
    g.fillStyle = shirtT[2];
    g.beginPath();
    g.moveTo(cx - neckW * 1.2, collarY - H * 0.012);
    g.lineTo(cx + neckW * 1.2, collarY - H * 0.012);
    g.lineTo(cx + neckW * 1.05, collarY + H * 0.028);
    g.lineTo(cx - neckW * 1.05, collarY + H * 0.028);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(cx - neckW * 0.2, collarY);
    g.lineTo(cx - neckW * 0.85, collarY + H * 0.04);
    g.lineTo(cx - neckW * 0.15, collarY + H * 0.018);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(cx + neckW * 0.2, collarY);
    g.lineTo(cx + neckW * 0.85, collarY + H * 0.04);
    g.lineTo(cx + neckW * 0.15, collarY + H * 0.018);
    g.closePath(); g.fill();
    g.fillRect(cx - W * 0.007, collarY + H * 0.02, W * 0.014, H * 0.11);
    g.fillStyle = "#f4f4ef";
    g.beginPath(); g.arc(cx, collarY + H * 0.045, W * 0.011, 0, TAU); g.fill();
    g.beginPath(); g.arc(cx, collarY + H * 0.08, W * 0.011, 0, TAU); g.fill();
    g.strokeStyle = shirtT[2]; g.lineWidth = 3; g.beginPath();
    g.moveTo(cx - W * 0.30, shoulderY + H * 0.06); g.lineTo(cx - W * 0.24, H * 0.90);
    g.moveTo(cx + W * 0.30, shoulderY + H * 0.06); g.lineTo(cx + W * 0.24, H * 0.90);
    g.moveTo(cx - W * 0.08, shoulderY + H * 0.08); g.quadraticCurveTo(cx - W * 0.02, H * 0.78, cx - W * 0.06, H * 0.90);
    // collarbones and the sleeve seams
    g.moveTo(cx - neckW * 0.4, collarY + H * 0.03);
    g.quadraticCurveTo(cx - W * 0.12, collarY + H * 0.055, cx - W * 0.28, shoulderY + H * 0.02);
    g.moveTo(cx + neckW * 0.35, collarY + H * 0.03);
    g.quadraticCurveTo(cx + W * 0.1, collarY + H * 0.05, cx + W * 0.26, shoulderY + H * 0.025);
    g.moveTo(cx - W * 0.38, shoulderY + H * 0.01);
    g.quadraticCurveTo(cx - W * 0.3, shoulderY + H * 0.06, cx - W * 0.34, shoulderY + H * 0.12);
    g.moveTo(cx + W * 0.38, shoulderY + H * 0.01);
    g.quadraticCurveTo(cx + W * 0.3, shoulderY + H * 0.06, cx + W * 0.34, shoulderY + H * 0.12);
    g.stroke();
    g.fillStyle = shirtT[0];
    g.beginPath(); g.ellipse(cx - W * 0.1, shoulderY + H * 0.08, W * 0.1, H * 0.035, -0.4, 0, TAU); g.fill();
    g.fillStyle = shirtT[2];
    g.beginPath(); g.ellipse(cx + W * 0.06, shoulderY + H * 0.16, W * 0.12, H * 0.03, 0.2, 0, TAU); g.fill();
    // head: cheekbones wider than the jaw. Shading stays inside the silhouette.
    const headPath = (inset) => {
      const k = inset || 0;
      g.beginPath();
      g.moveTo(cx, headTop + headH * k);
      g.bezierCurveTo(cx + cheek * (1.15 - k), headTop + headH * (0.02 + k), cx + cheek * (1.05 - k), headTop + headH * 0.38, cx + jaw * (1 - k * 0.3), jawY);
      g.quadraticCurveTo(cx, jawY + headH * (0.16 - k * 0.04), cx - jaw, jawY);
      g.bezierCurveTo(cx - cheek * (1.05 - k * 0.2), headTop + headH * 0.38, cx - cheek * (1.15 - k), headTop + headH * (0.02 + k), cx, headTop + headH * k);
      g.closePath();
    };
    // key light from the upper left: a gradient, then a soft jaw and far-cheek shadow. Not a hard half.
    g.save(); headPath(0); g.clip();
    const lit = g.createLinearGradient(cx - cheek * 1.2, headTop, cx + cheek * 0.85, jawY);
    lit.addColorStop(0, hi); lit.addColorStop(0.48, mid); lit.addColorStop(1, sh);
    g.fillStyle = lit; g.fillRect(0, 0, W, H);
    g.fillStyle = sh;
    g.beginPath(); g.ellipse(cx + cheek * 0.42, headTop + headH * 0.52, cheek * 0.22, headH * 0.16, 0.15, 0, TAU); g.fill();
    g.restore();
    // ears, from the brow line to the base of the nose
    g.fillStyle = sh;
    g.beginPath(); g.ellipse(cx - cheek * 1.02, headTop + headH * 0.48, cheek * 0.16, headH * 0.11, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(cx + cheek * 1.02, headTop + headH * 0.48, cheek * 0.16, headH * 0.11, 0, 0, TAU); g.fill();
    g.fillStyle = mid;
    g.beginPath(); g.ellipse(cx - cheek * 1.0, headTop + headH * 0.48, cheek * 0.09, headH * 0.06, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(cx + cheek * 1.0, headTop + headH * 0.48, cheek * 0.09, headH * 0.06, 0, 0, TAU); g.fill();
    // hair as strands, from the roster style
    const browY = headTop + headH * 0.40;
    const hairCap = (y0, y1, rx) => {
      g.save();
      g.beginPath(); g.rect(cx - cheek * 1.4, y0, cheek * 2.8, Math.max(1, y1 - y0)); g.clip();
      g.fillStyle = hairT[2];
      g.beginPath(); g.ellipse(cx, y0 + (y1 - y0) * 0.35, rx, (y1 - y0) * 0.85, 0, 0, TAU); g.fill();
      g.fillStyle = hairT[1];
      g.beginPath(); g.ellipse(cx - rx * 0.15, y0 + (y1 - y0) * 0.25, rx * 0.55, (y1 - y0) * 0.4, 0, 0, TAU); g.fill();
      g.restore();
    };
    if (style === "cap-curls" || (P && P.cap) || L.cap) {
      const cap = (P && P.cap) || "#f4f4f0";
      const capDark = B.shade(cap, -0.28), capHi = B.shade(cap, 0.4);
      // baseball cap: a crown, a centre seam, a button, and a brim over the forehead
      g.fillStyle = capDark;
      g.beginPath(); g.ellipse(cx, headTop + headH * 0.16, cheek * 0.98, headH * 0.15, 0, 0, TAU); g.fill();
      g.fillStyle = cap;
      g.beginPath(); g.ellipse(cx, headTop + headH * 0.14, cheek * 0.9, headH * 0.12, 0, Math.PI, TAU); g.fill();
      g.fillStyle = capHi;
      g.beginPath(); g.ellipse(cx - cheek * 0.2, headTop + headH * 0.08, cheek * 0.28, headH * 0.035, -0.5, 0, TAU); g.fill();
      g.strokeStyle = capDark; g.lineWidth = 2;
      g.beginPath(); g.moveTo(cx, headTop + headH * 0.02); g.lineTo(cx, headTop + headH * 0.2); g.stroke();
      g.fillStyle = capDark;
      g.beginPath(); g.arc(cx, headTop + headH * 0.03, cheek * 0.06, 0, TAU); g.fill();
      g.fillStyle = capDark;
      g.beginPath(); g.ellipse(cx, headTop + headH * 0.30, cheek * 1.15, headH * 0.045, 0, 0, TAU); g.fill();
      g.fillStyle = cap;
      g.beginPath(); g.ellipse(cx, headTop + headH * 0.278, cheek * 1.02, headH * 0.022, 0, 0, TAU); g.fill();
      hairCap(headTop + headH * 0.22, headTop + headH * 0.36, cheek * 0.9);
      curlBed(g, cx - cheek * 0.95, headTop + headH * 0.24, cheek * 1.9, headH * 0.1, hairT, 11, 2);
    } else if (L.band || style === "long-band" || L.long || style === "long") {
      // scalp above the forehead, then locks only beside the cheeks, never across the eyes
      hairCap(headTop, browY - headH * 0.08, cheek * 0.95);
      curlBed(g, cx - cheek * 0.9, headTop, cheek * 1.8, headH * 0.16, hairT, 8, 2);
      hairStrands(g, cx - cheek * 1.25, headTop + headH * 0.28, cheek * 0.28, headH * 0.55, hairT, 5, false);
      hairStrands(g, cx + cheek * 0.98, headTop + headH * 0.28, cheek * 0.28, headH * 0.55, hairT, 5, false);
      if (L.band || style === "long-band") {
        const band = L.band || "#f6f6f2";
        g.fillStyle = band;
        g.fillRect(cx - cheek * 1.05, browY - headH * 0.06, cheek * 2.1, headH * 0.055);
        g.fillStyle = B.shade(band, 0.35);
        g.fillRect(cx - cheek * 0.4, browY - headH * 0.05, cheek * 0.5, headH * 0.012);
      }
    } else if (curly) {
      hairCap(headTop, browY - headH * 0.02, cheek * 1.05);
      curlBed(g, cx - cheek * 1.05, headTop, cheek * 2.1, headH * 0.22, hairT, 10, 3);
      curlBed(g, cx - cheek * 1.15, headTop + headH * 0.16, cheek * 0.35, headH * 0.16, hairT, 3, 2);
      curlBed(g, cx + cheek * 0.8, headTop + headH * 0.16, cheek * 0.35, headH * 0.16, hairT, 3, 2);
    } else {
      hairStrands(g, cx - cheek * 0.9, headTop, cheek * 1.8, headH * 0.22, hairT, 16, false);
    }
    if (L.beard) {
      hairStrands(g, cx - jaw * 0.7, jawY - headH * 0.08, jaw * 1.4, headH * 0.22, hairT, 10, true);
    }
    // eyes with a socket shadow, white, iris and a lid; brows; a shaded nose; lips
    const eyeY = headTop + headH * 0.46, ew = cheek * 0.28, eh = headH * 0.045;
    const eye = (ex) => {
      g.fillStyle = sh;
      g.beginPath(); g.ellipse(ex, eyeY, ew * 1.35, eh * 1.3, 0, 0, TAU); g.fill();
      g.fillStyle = "#f6f3ec";
      g.beginPath(); g.ellipse(ex, eyeY + eh * 0.15, ew, eh * 0.72, 0, 0, TAU); g.fill();
      g.fillStyle = "#4a3b2a";
      g.beginPath(); g.arc(ex + ew * 0.08, eyeY + eh * 0.15, ew * 0.42, 0, TAU); g.fill();
      g.fillStyle = "#161410";
      g.beginPath(); g.arc(ex + ew * 0.12, eyeY + eh * 0.15, ew * 0.2, 0, TAU); g.fill();
      g.fillStyle = "#fff";
      g.beginPath(); g.arc(ex - ew * 0.05, eyeY, ew * 0.08, 0, TAU); g.fill();
      g.strokeStyle = deep; g.lineWidth = Math.max(2, eh * 0.7);
      g.beginPath(); g.ellipse(ex, eyeY - eh * 0.15, ew * 1.05, eh * 0.45, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    };
    eye(cx - cheek * 0.38); eye(cx + cheek * 0.38);
    g.strokeStyle = hairT[2]; g.lineWidth = Math.max(2.5, headH * 0.012); g.lineCap = "round";
    g.beginPath();
    g.moveTo(cx - cheek * 0.62, eyeY - headH * 0.07);
    g.quadraticCurveTo(cx - cheek * 0.38, eyeY - headH * 0.1, cx - cheek * 0.16, eyeY - headH * 0.055);
    g.moveTo(cx + cheek * 0.16, eyeY - headH * 0.055);
    g.quadraticCurveTo(cx + cheek * 0.4, eyeY - headH * 0.105, cx + cheek * 0.62, eyeY - headH * 0.06);
    g.stroke();
    g.fillStyle = hi;
    g.beginPath();
    g.moveTo(cx, eyeY + headH * 0.02);
    g.quadraticCurveTo(cx + cheek * 0.06, eyeY + headH * 0.1, cx, eyeY + headH * 0.16);
    g.quadraticCurveTo(cx - cheek * 0.04, eyeY + headH * 0.1, cx, eyeY + headH * 0.02);
    g.fill();
    g.fillStyle = sh;
    g.beginPath();
    g.moveTo(cx + cheek * 0.02, eyeY + headH * 0.04);
    g.quadraticCurveTo(cx + cheek * 0.14, eyeY + headH * 0.1, cx + cheek * 0.05, eyeY + headH * 0.16);
    g.quadraticCurveTo(cx + cheek * 0.02, eyeY + headH * 0.1, cx + cheek * 0.02, eyeY + headH * 0.04);
    g.fill();
    g.fillStyle = deep;
    g.beginPath(); g.ellipse(cx - cheek * 0.07, eyeY + headH * 0.155, cheek * 0.05, headH * 0.012, 0.4, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(cx + cheek * 0.07, eyeY + headH * 0.155, cheek * 0.05, headH * 0.012, -0.4, 0, TAU); g.fill();
    g.fillStyle = B.shade("#a4574a", -0.15);
    g.beginPath(); g.ellipse(cx, jawY - headH * 0.08, cheek * 0.28, headH * 0.018, 0, 0, TAU); g.fill();
    g.fillStyle = B.shade("#c47a6c", 0.25);
    g.beginPath(); g.ellipse(cx, jawY - headH * 0.055, cheek * 0.26, headH * 0.02, 0, 0, TAU); g.fill();
    // rim light follows the lit edge of the head and the shoulder, clipped so it cannot float
    g.save(); headPath(0); g.clip();
    g.strokeStyle = "rgba(255, 236, 210, 0.5)"; g.lineWidth = 7; g.lineCap = "round";
    g.beginPath();
    g.moveTo(cx - cheek * 0.2, headTop + headH * 0.08);
    g.bezierCurveTo(cx - cheek * 1.05, headTop + headH * 0.2, cx - cheek * 1.02, headTop + headH * 0.55, cx - jaw * 0.7, jawY);
    g.stroke();
    g.restore();
    g.strokeStyle = "rgba(255, 236, 210, 0.35)"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx - W * 0.42, shoulderY + H * 0.02); g.lineTo(cx - W * 0.32, H * 0.78); g.stroke();
  }

  const bars = Object.create(null);
  /* A broadcast lower third. Country code comes from the roster. Rank comes from PlayerProfiles
     when that file has a number for this id. Nothing is invented: no code and no rank means the name only. */
  function lowerThird(P) {
    const id = (P && P.id) || "x";
    const name = ((P && P.first) ? P.first + " " : "") + ((P && P.last) || "PLAYER");
    const code = P && typeof P.code === "string" ? P.code : "";
    const prof = root.PlayerProfiles && P && root.PlayerProfiles[id];
    const rank = prof && typeof prof.rank === "number" ? prof.rank : (P && typeof P.rank === "number" ? P.rank : null);
    const sub = [code, rank == null ? "" : String(rank)].filter(Boolean).join("   ·   ");
    const key = id + "|" + name + "|" + sub;
    const hit = bars[key];
    if (hit) return hit;
    const doc = root.document;
    if (!doc || !doc.createElement) return null;
    const c = doc.createElement("canvas");
    c.width = 760; c.height = sub ? 118 : 78;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(8, 12, 20, 0.82)";
    g.fillRect(14, 0, c.width - 14, c.height);
    g.fillStyle = "#d8ee4c";
    g.fillRect(0, 0, 10, c.height);
    g.fillStyle = "#f4f6f2";
    g.font = "700 46px sans-serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(name, 32, sub ? 42 : c.height / 2);
    if (sub) {
      g.fillStyle = "#d8ee4c";
      g.font = "600 26px sans-serif";
      g.fillText(sub, 32, 88);
    }
    bars[key] = c;
    return c;
  }

  const api = { limb, joint, torso, headEllipse, card, lowerThird, scratch, cards, cardCount: () => Object.keys(cards).length };
  root.WalkFigure = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

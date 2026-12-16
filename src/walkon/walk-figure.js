/* WALK-ON FIGURE. Shaped pixel bodies for the broadcast walk-on, and one cached head-and-shoulders
   card per pro. limb/joint/torso allocate nothing: colours come from WalkBuild.tones (built once)
   and the one scratch object below. The card canvas is built once per id + kit + look. */
(function (root) {
  const B = root.WalkBuild;
  if (!B) throw new Error("WalkFigure: src/walkon/walk-build.js must load first");
  const TAU = Math.PI * 2;
  const scratch = { tx: 0, shY: 0, hipY: 0, h: 0, sh: 0, wa: 0, hp: 0, near: 0, shirt: null, shorts: null, skin: null };
  const cards = Object.create(null);

  function limb(ctx, x1, y1, x2, y2, r1, r2, tones) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, px = -dy / L, py = dx / L;
    ctx.beginPath();
    ctx.moveTo(x1 + px * r1, y1 + py * r1);
    ctx.lineTo(x2 + px * r2, y2 + py * r2);
    ctx.lineTo(x2 - px * r2, y2 - py * r2);
    ctx.lineTo(x1 - px * r1, y1 - py * r1);
    ctx.closePath();
    ctx.fillStyle = tones[1]; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x1 + px * r1, y1 + py * r1);
    ctx.lineTo(x2 + px * r2, y2 + py * r2);
    ctx.lineTo(x2 + px * r2 * 0.15, y2 + py * r2 * 0.15);
    ctx.lineTo(x1 + px * r1 * 0.15, y1 + py * r1 * 0.15);
    ctx.closePath();
    ctx.fillStyle = tones[0]; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x1 - px * r1, y1 - py * r1);
    ctx.lineTo(x2 - px * r2, y2 - py * r2);
    ctx.lineTo(x2 - px * r2 * 0.2, y2 - py * r2 * 0.2);
    ctx.lineTo(x1 - px * r1 * 0.2, y1 - py * r1 * 0.2);
    ctx.closePath();
    ctx.fillStyle = tones[2]; ctx.fill();
    ctx.beginPath(); ctx.arc(x1, y1, r1, 0, TAU); ctx.fillStyle = tones[1]; ctx.fill();
    ctx.beginPath(); ctx.arc(x1, y1, r1 * 0.55, 0, TAU); ctx.fillStyle = tones[0]; ctx.fill();
    ctx.beginPath(); ctx.arc(x2, y2, r2, 0, TAU); ctx.fillStyle = tones[1]; ctx.fill();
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
    ctx.lineTo(tx + hp * 0.92, bot);
    ctx.quadraticCurveTo(tx, bot + h * 0.02, tx - hp * 0.92, bot);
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
    ctx.beginPath();
    ctx.moveTo(tx - wa, mid - h * 0.01);
    ctx.lineTo(tx + wa, mid - h * 0.01);
    ctx.lineTo(tx + hp * 0.9, bot);
    ctx.quadraticCurveTo(tx, bot + h * 0.015, tx - hp * 0.9, bot);
    ctx.closePath();
    ctx.fillStyle = shirt[2]; ctx.fill();
    // shorts over the hip, hem one tone darker
    const sy = hipY - h * 0.045;
    ctx.beginPath();
    ctx.moveTo(tx - wa * 1.02, sy);
    ctx.lineTo(tx + wa * 1.02, sy);
    ctx.lineTo(tx + hp, bot);
    ctx.quadraticCurveTo(tx, bot + h * 0.018, tx - hp, bot);
    ctx.closePath();
    ctx.fillStyle = shorts[1]; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tx - hp * 0.98, bot - h * 0.012);
    ctx.quadraticCurveTo(tx, bot + h * 0.01, tx + hp * 0.98, bot - h * 0.012);
    ctx.lineTo(tx + hp, bot);
    ctx.quadraticCurveTo(tx, bot + h * 0.016, tx - hp, bot);
    ctx.closePath();
    ctx.fillStyle = shorts[2]; ctx.fill();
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
    c.width = 420; c.height = 560;
    const g = c.getContext("2d");
    paintCard(g, c.width, c.height, P, skin, hair, style);
    cards[key] = c;
    return c;
  }

  function paintCard(g, W, H, P, skin, hair, style) {
    const skinT = B.tones(skin), hairT = B.tones(hair), shirtT = B.tones((P && P.shirt) || "#1f2f4a");
    const L = (P && P.look) || {};
    g.fillStyle = "#0c1220"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#162033"; g.beginPath(); g.ellipse(W / 2, H * 0.46, W * 0.42, H * 0.4, 0, 0, TAU); g.fill();
    // shoulders and chest: wider at the shoulder, in at the waist
    g.fillStyle = shirtT[2];
    g.beginPath();
    g.moveTo(W * 0.12, H * 0.70); g.lineTo(W * 0.88, H * 0.70);
    g.lineTo(W * 0.72, H * 0.98); g.lineTo(W * 0.28, H * 0.98); g.closePath(); g.fill();
    g.fillStyle = shirtT[1];
    g.beginPath();
    g.moveTo(W * 0.18, H * 0.68); g.lineTo(W * 0.82, H * 0.68);
    g.lineTo(W * 0.70, H * 0.96); g.lineTo(W * 0.30, H * 0.96); g.closePath(); g.fill();
    g.fillStyle = shirtT[0];
    g.beginPath(); g.ellipse(W / 2, H * 0.70, W * 0.22, H * 0.035, 0, 0, TAU); g.fill();
    // neck
    limb(g, W / 2, H * 0.50, W / 2, H * 0.66, W * 0.045, W * 0.055, skinT);
    // head
    headEllipse(g, W / 2, H * 0.36, W * 0.20, H * 0.18, skinT);
    // hair
    g.fillStyle = hairT[1];
    if (style === "cap-curls" || (P && P.cap) || L.cap) {
      g.beginPath(); g.ellipse(W / 2, H * 0.24, W * 0.24, H * 0.10, 0, 0, TAU); g.fill();
      g.fillStyle = (P && P.cap) || "#f2f2ef";
      g.beginPath(); g.ellipse(W / 2, H * 0.22, W * 0.26, H * 0.09, 0, 0, TAU); g.fill();
      g.fillStyle = B.shade((P && P.cap) || "#f2f2ef", -0.25);
      g.fillRect(W * 0.28, H * 0.27, W * 0.44, H * 0.018);
      g.fillStyle = hairT[0];
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(W * (0.30 + i * 0.1), H * 0.30, W * 0.035, 0, TAU); g.fill(); }
    } else if (L.band || style === "long-band") {
      g.beginPath(); g.ellipse(W / 2, H * 0.22, W * 0.23, H * 0.11, 0, 0, TAU); g.fill();
      g.fillStyle = L.band || "#f6f6f2";
      g.fillRect(W * 0.28, H * 0.30, W * 0.44, H * 0.028);
      if (L.long || style === "long" || style === "long-band") {
        g.fillStyle = hairT[2];
        g.fillRect(W * 0.30, H * 0.33, W * 0.08, H * 0.16);
        g.fillRect(W * 0.62, H * 0.33, W * 0.08, H * 0.16);
      }
    } else {
      g.beginPath(); g.ellipse(W / 2, H * 0.24, W * 0.22, H * 0.11, 0, 0, TAU); g.fill();
      if (style === "curly" || style === "coily" || L.curly) {
        g.fillStyle = hairT[0];
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W * (0.30 + (i % 3) * 0.14), H * (0.20 + (i > 2 ? 0.06 : 0)), W * 0.045, 0, TAU); g.fill(); }
      }
    }
    if (L.beard) {
      g.fillStyle = hairT[2];
      g.beginPath(); g.ellipse(W / 2, H * 0.46, W * 0.14, H * 0.07, 0, 0, TAU); g.fill();
    }
    // face: brows, eyes, nose, mouth. Readable at this size.
    const eyeY = H * 0.36;
    g.fillStyle = hairT[2];
    g.fillRect(W * 0.38, eyeY - H * 0.025, W * 0.08, H * 0.008);
    g.fillRect(W * 0.54, eyeY - H * 0.025, W * 0.08, H * 0.008);
    g.fillStyle = "#f4f1ea";
    g.beginPath(); g.ellipse(W * 0.42, eyeY, W * 0.035, H * 0.012, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(W * 0.58, eyeY, W * 0.035, H * 0.012, 0, 0, TAU); g.fill();
    g.fillStyle = "#1b1b1f";
    g.beginPath(); g.arc(W * 0.43, eyeY, W * 0.012, 0, TAU); g.fill();
    g.beginPath(); g.arc(W * 0.59, eyeY, W * 0.012, 0, TAU); g.fill();
    g.fillStyle = skinT[2];
    g.beginPath(); g.moveTo(W * 0.50, eyeY + H * 0.02); g.lineTo(W * 0.53, eyeY + H * 0.055); g.lineTo(W * 0.47, eyeY + H * 0.055); g.closePath(); g.fill();
    g.fillStyle = "#a4574a";
    g.fillRect(W * 0.44, H * 0.44, W * 0.12, H * 0.008);
    // caption
    const name = ((P && P.first) ? P.first + " " : "") + ((P && P.last) || "PLAYER");
    g.fillStyle = "#d8ee4c";
    g.fillRect(W * 0.08, H * 0.86, W * 0.84, H * 0.09);
    g.fillStyle = "#10160c";
    g.font = "700 36px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(name, W / 2, H * 0.905);
  }

  const api = { limb, joint, torso, headEllipse, card, scratch, cards, cardCount: () => Object.keys(cards).length };
  root.WalkFigure = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

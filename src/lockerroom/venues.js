// =====================================================================
// LOCKER-ROOM VENUES — the four locker rooms behind the pick-your-pro gallery (Ryan, Dec 1-2: "the locker room should look
// different per court/venue"). Owner: Court & Venue Designer (agents/court-designer). Drawn in code (rectangles and gradients,
// no images, no asset over 100 KB); painted ONCE into the gallery's backdrop canvas on open / resize / venue change, never per frame.
//
//   LockerVenues.VENUES            frozen list of { id, name, surface, ... } in court-step order
//   LockerVenues.get(id)           the venue, or throws (no default venue)
//   LockerVenues.forSurface(s)     the venue ids that play on surface s
//   LockerVenues.draw(g, W, H, cx, floorY, R, id)   paint the room into g (CSS pixels; the caller sets the DPR transform)
//   LockerVenues.paintSpot(g, w, h, id)            the light pool where the selected pro stands
//
// Every colour and shape here is GAME-DESIGN: a pixel-art impression of each tournament's colours and light, not a survey of
// the real rooms. Where a choice leans on something public it says so (e.g. Wimbledon's dark wood and purple/green, Roland-Garros
// terracotta and green, US Open navy and the night session, Australian Open blue and summer daylight); none of it is MEASURED.
// =====================================================================
(function (root) {
  "use strict";
  const TAU = Math.PI * 2, PI = Math.PI;
  const V = (o) => Object.freeze(o);
  /* GAME-DESIGN palettes. wall0/wall1 = wall gradient top/bottom; locker = door; lockerHi/lockerLo = door edges; plate = name plate;
     trim = accent stripe; floor0/floor1 = floor gradient; light = colour of the ceiling light (r,g,b); spot = light-pool alpha; banner = title. */
  const VENUES = Object.freeze([
    V({ id: "wimbledon", name: "Wimbledon", banner: "THE CHAMPIONSHIPS · WIMBLEDON", surface: "grass", mood: "dark oak lockers, purple and green, warm lamp light",
        wall0: "#1d1430", wall1: "#120c1e", locker: "#5a3a22", lockerHi: "#7a5232", lockerLo: "#3a2414", plate: "#d9c27a", trim: "#2f6b3a", trim2: "#5b2a86",
        floor0: "#2a1d14", floor1: "#140d08", floorKind: "wood", light: [255, 214, 150], spot: 0.26, bannerInk: "#e9dcae", bannerFill: "#3f1f63" }),
    V({ id: "roland-garros", name: "Roland-Garros", banner: "ROLAND-GARROS · PARIS", surface: "clay", mood: "terracotta walls, green lockers, low warm afternoon light",
        wall0: "#5e2a1a", wall1: "#331509", locker: "#1f4d36", lockerHi: "#2f6b4c", lockerLo: "#123222", plate: "#f2ead8", trim: "#c2603d", trim2: "#f2ead8",
        floor0: "#8a4a30", floor1: "#3e1e12", floorKind: "clay", light: [255, 190, 130], spot: 0.24, bannerInk: "#f7efe0", bannerFill: "#1f4d36" }),
    V({ id: "us-open", name: "US Open", banner: "US OPEN · NEW YORK · NIGHT SESSION", surface: "hard", mood: "navy steel lockers, city lights in the window, cool white light",
        wall0: "#0b1630", wall1: "#060b1a", locker: "#1c2f5c", lockerHi: "#2d4a86", lockerLo: "#101c3a", plate: "#e8eef8", trim: "#f5b81c", trim2: "#3f74a8",
        floor0: "#141c2c", floor1: "#070b14", floorKind: "tile", light: [200, 220, 255], spot: 0.24, bannerInk: "#ffffff", bannerFill: "#13285a", skyline: true }),
    V({ id: "australian-open", name: "Australian Open", banner: "AUSTRALIAN OPEN · MELBOURNE", surface: "hard", mood: "bright blue lockers, white walls, summer daylight",
        wall0: "#2a4d73", wall1: "#16304f", locker: "#0a7fc0", lockerHi: "#2ea3e0", lockerLo: "#06598a", plate: "#ffffff", trim: "#1ec8f0", trim2: "#ffffff",
        floor0: "#2b3f58", floor1: "#13202f", floorKind: "tile", light: [255, 248, 228], spot: 0.30, bannerInk: "#ffffff", bannerFill: "#0a5d93", window: true }),
  ]);
  const BY_ID = Object.create(null); for (const v of VENUES) BY_ID[v.id] = v;
  function get(id) {
    const v = BY_ID[id];
    if (!v) throw new Error("LOCKER VENUES: unknown venue " + JSON.stringify(id) + " (known: " + VENUES.map(x => x.id).join(", ") + "); no default venue");
    return v;
  }
  const forSurface = s => VENUES.filter(v => v.surface === s).map(v => v.id);
  const rgba = (c, a) => "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";

  /* The room. A curved bank of lockers on a cylinder behind the carousel (doors bunch toward the edges like the pros do), a bench,
     the floor, a title board and the venue's own detail. All in CSS pixels. Called once per open / resize / venue change. */
  function draw(g, W, H, cx, floorY, R, id) {
    const v = get(id), wallBot = floorY - H * 0.02;
    let gr = g.createLinearGradient(0, 0, 0, wallBot); gr.addColorStop(0, v.wall0); gr.addColorStop(1, v.wall1);
    g.fillStyle = gr; g.fillRect(0, 0, W, wallBot);
    const top = H * 0.16, lockH = wallBot - top - H * 0.10, Rw = R * 1.3;
    // detail behind the lockers: a window (city at night / summer sky)
    if (v.skyline || v.window) {
      const wx = cx - W * 0.16, ww = W * 0.32, wy = top * 0.35, wh = top * 0.55;
      if (v.skyline) {
        g.fillStyle = "#050914"; g.fillRect(wx, wy, ww, wh);
        let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);   // fixed seed: the same skyline every time
        for (let x = wx; x < wx + ww;) { const bw = 4 + rnd() * 10, bh = wh * (0.3 + rnd() * 0.6); g.fillStyle = "#0e1830"; g.fillRect(x, wy + wh - bh, bw, bh);
          g.fillStyle = "rgba(255,214,120,.7)"; for (let k = 0; k < bh / 5; k++) if (rnd() < 0.35) g.fillRect(x + 1 + Math.floor(rnd() * (bw - 2)), wy + wh - bh + 2 + k * 5, 1, 1); x += bw + 1; }
      } else {
        gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, "#7cc6f2"); gr.addColorStop(1, "#d4f0ff");
        g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = "rgba(255,255,240,.85)"; g.beginPath(); g.arc(wx + ww * 0.8, wy + wh * 0.35, wh * 0.18, 0, TAU); g.fill();
      }
      g.strokeStyle = v.lockerLo; g.lineWidth = 3; g.strokeRect(wx, wy, ww, wh);
      g.fillStyle = v.lockerLo; g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
    }
    // the title board
    const bh = Math.max(16, top * 0.34), bw = Math.min(W * 0.86, 520);
    g.fillStyle = v.bannerFill; g.fillRect(cx - bw / 2, top - bh - 4, bw, bh);
    g.fillStyle = v.trim; g.fillRect(cx - bw / 2, top - 6, bw, 2);
    g.fillStyle = v.bannerInk; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "700 " + Math.max(12, Math.round(bh * 0.52)) + "px 'Barlow Condensed', 'Arial Narrow', sans-serif";
    g.fillText(v.banner, cx, top - bh / 2 - 4, bw - 12);
    // the lockers: doors at fixed angles on a cylinder, narrower toward the edges
    const step = 9;
    for (let a = -81; a < 81; a += step) {
      const x0 = cx + Rw * Math.sin(a * PI / 180), x1 = cx + Rw * Math.sin((a + step) * PI / 180), w = x1 - x0;
      if (x1 < -2 || x0 > W + 2) continue;
      const shade = 0.55 + 0.45 * Math.cos((a + step / 2) * PI / 180);
      g.fillStyle = v.locker; g.fillRect(x0 + 1, top, w - 2, lockH);
      g.fillStyle = "rgba(0,0,0," + (0.62 * (1 - shade)).toFixed(3) + ")"; g.fillRect(x0 + 1, top, w - 2, lockH);
      g.fillStyle = v.lockerHi; g.fillRect(x0 + 1, top, Math.max(1, w * 0.06), lockH);
      g.fillStyle = v.lockerLo; g.fillRect(x1 - 1 - Math.max(1, w * 0.05), top, Math.max(1, w * 0.05), lockH);
      g.fillRect(x0 + 1, top + lockH * 0.5, w - 2, 1);                                   // two doors per bay
      g.fillStyle = v.plate; g.globalAlpha = 0.85 * shade; g.fillRect(x0 + w * 0.28, top + lockH * 0.08, w * 0.44, Math.max(2, lockH * 0.035)); g.globalAlpha = 1;   // name plate
      g.fillStyle = "rgba(0,0,0,.35)"; for (let k = 0; k < 3; k++) g.fillRect(x0 + w * 0.3, top + lockH * (0.18 + k * 0.03), w * 0.4, 1);   // vents
      g.fillStyle = v.plate; g.globalAlpha = 0.6 * shade; g.fillRect(x1 - w * 0.22, top + lockH * 0.3, Math.max(1, w * 0.06), Math.max(2, lockH * 0.05)); g.globalAlpha = 1;   // handle
    }
    g.fillStyle = v.trim; g.fillRect(0, top + lockH, W, 3);                               // accent stripe under the lockers
    g.fillStyle = v.trim2; g.fillRect(0, top + lockH + 3, W, 2);
    // bench
    const benchY = top + lockH + H * 0.035;
    g.fillStyle = v.lockerLo; g.fillRect(0, benchY, W, Math.max(4, H * 0.018));
    g.fillStyle = v.lockerHi; g.fillRect(0, benchY, W, 1);
    // floor
    gr = g.createLinearGradient(0, wallBot, 0, H); gr.addColorStop(0, v.floor0); gr.addColorStop(1, v.floor1);
    g.fillStyle = gr; g.fillRect(0, wallBot, W, H - wallBot);
    if (v.floorKind === "wood") { g.fillStyle = "rgba(0,0,0,.22)"; for (let y = wallBot + 4, k = 0; y < H; y += 6 + k++ * 1.5) g.fillRect(0, y, W, 1); }
    else if (v.floorKind === "tile") { g.strokeStyle = "rgba(255,255,255,.06)"; g.lineWidth = 1; for (let a = -80; a <= 80; a += 10) { g.beginPath(); g.moveTo(cx + (W * 0.3) * Math.sin(a * PI / 180), wallBot); g.lineTo(cx + W * 1.4 * Math.sin(a * PI / 180), H); g.stroke(); } }
    else { g.fillStyle = "rgba(255,230,200,.07)"; let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 220; k++) g.fillRect(rnd() * W, wallBot + rnd() * (H - wallBot), 1, 1); }   // clay dust
    // ceiling light: a cone of the venue's light over the centre
    gr = g.createRadialGradient(cx, 0, 0, cx, 0, H * 0.95); gr.addColorStop(0, rgba(v.light, 0.20)); gr.addColorStop(1, rgba(v.light, 0));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = rgba(v.light, 0.9); g.fillRect(cx - 22, 0, 44, 3);                       // the lamp
    // the carousel's footprint
    g.strokeStyle = rgba(v.light, 0.16); g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, floorY, R, R * 0.10, 0, 0, TAU); g.stroke();
  }
  function paintSpot(g, w, h, id) {
    const v = get(id), gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, rgba(v.light, v.spot)); gr.addColorStop(1, rgba(v.light, 0));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  const api = Object.freeze({ VENUES, get, forSurface, draw, paintSpot });
  root.LockerVenues = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

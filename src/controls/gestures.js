/* Touch gestures for the moves that had only on-screen buttons (Controls Designer, HQ-20261118-002.GP.1).
   GAME-DESIGN: no buttons and no text during play, so the free finger does the moves:
     double-tap            → Split step   (splitStep(0), same as Shift)
     single tap of a FREE finger while another finger holds the stick → Split step at once (Ryan, Dec 2: phone controls
       "the best they could be"; a double-tap costs ~300 ms and made the ±0.07 s split window a guess)
     Both report downTime(): when the deciding finger touched the glass, so the game can time the hop from the touch,
     not from the lift (a tap's lift comes 60–150 ms later and varies).
     short flick DOWN      → Slide        (slide(0), same as Space; slides the way you are moving, not the flick's way)
     short flick SIDEWAYS  → Slice        (toggles the armed slice, same as the Slice button; disarms after one shot)
     short flick UP-LEFT / UP / UP-RIGHT → "pickL" / "pickC" / "pickR": choose a shot route (HQ-20261129-003.GP.1).
       index.html only uses these while a ball is coming to you; at any other time they do nothing, as before.
       Sectors (θ: 0° = right, 90° = up): slice within 33.69° of horizontal (FLICK_RATIO, unchanged); a guard band up to
       DIAG_MIN_DEG (38°) does nothing; up-right 38–67.5°, up 67.5–112.5° (±UP_HALF_DEG), up-left 112.5–142°.
   Reserved, so they do nothing here: a two-finger tap
   (pause, Front-end Menus Builder), a long press (nothing; selection/callouts are suppressed there), any other hold.
   A one-finger drag is still the move stick; this file never reads or changes the stick.
   Pure logic, no DOM: index.html feeds it pointer events and calls the move it returns.
   Works in the browser (window.TouchGestures) and in node (module.exports). */
(function (root) {
  const G = {
    TAP_MS: 250,        // a tap is shorter than this …
    TAP_PX: 12,         // … and moves less than this
    DOUBLE_GAP_MS: 300, // second tap must start within this of the first one ending …
    DOUBLE_PX: 80,      // … and land this close to it
    FLICK_MS: 250,      // a flick is a quick throw: down to up within this …
    FLICK_PX: 40,       // … travelling at least this far …
    FLICK_RATIO: 1.5,   // … clearly along one axis (diagonals do nothing)
    UP_HALF_DEG: 22.5,  // a route-pick flick UP is within this of straight up …
    DIAG_MIN_DEG: 38,   // … and an up-diagonal is between this and 90 − UP_HALF_DEG above horizontal (below it: guard band, nothing)
    TOGETHER_MS: 300,
    HOLD_MS: 450,       // a finger down longer than this is holding the stick (a pause tap lifts sooner: src/hud/pause-tap.js)   // two fingers that land within this of each other, while both are down, are a multi-finger gesture (pause etc.)
  };
  /* SCREEN SCALE (Ryan, Dec 2: "parameters due to pixels and difference in the length and width in screen").
     Every distance above is for the reference phone, short side REF_SHORT CSS px (iPhone 12-15: 390). CSS px are
     already about the same physical size on every phone, so the scale only grows on bigger glass (tablets, where hands
     travel further) and shrinks a little on small phones: k = clamp(short / REF_SHORT, K_MIN, K_MAX). */
  const REF_SHORT = 390, K_MIN = 0.85, K_MAX = 1.6;
  const scaleFor = (w, h) => Math.max(K_MIN, Math.min(K_MAX, Math.min(w, h) / REF_SHORT));
  function create() {
    let k = 1;                        // screen scale (setScreen); 1 = the reference phone, so the tests read the raw numbers
    let downT = null;                 // touch-down time of the finger that decided the last gesture
    const live = new Map();           // pointerId → { x0, y0, t0, x, y, dirty }
    let lastTap = null;               // { x, y, t } of the last clean tap (not yet part of a double)
    function down(id, x, y, t) {
      const g = { x0: x, y0: y, t0: t, x, y, dirty: false };
      for (const [, o] of live) {     // another finger landed with this one: a multi-finger gesture, not ours
        if (Math.abs(o.t0 - t) <= G.TOGETHER_MS) { o.dirty = true; g.dirty = true; }
      }
      if (live.size >= 2) { g.dirty = g.three = true; for (const [, o] of live) o.dirty = o.three = true; }   // three fingers: never ours
      live.set(id, g);
    }
    function move(id, x, y) { const g = live.get(id); if (g) { g.x = x; g.y = y; } }
    function cancel(id) { live.delete(id); }
    function consume(id) { const g = live.get(id); if (g) g.used = true; }   // the game used this finger (a dash): its lift is no gesture, but it still holds the stick
    /* Returns "split" | "slide" | "slice" | "pickL" | "pickC" | "pickR" | null. */
    function up(id, x, y, t) {
      const g = live.get(id); if (!g) return null;
      live.delete(id);
      downT = g.t0;
      // held: exactly one other finger, down before this one and for longer than any pause tap: it is holding the stick
      const others = [...live.values()];
      const held = !g.three && others.length === 1 && others[0].t0 < g.t0 && t - others[0].t0 > G.HOLD_MS;
      if (x != null) { g.x = x; g.y = y; }
      if (g.used || (g.dirty && !held)) { lastTap = null; return null; }
      const dt = t - g.t0, dx = g.x - g.x0, dy = g.y - g.y0, d = Math.hypot(dx, dy);
      if (dt <= G.TAP_MS && d < G.TAP_PX * k) {                  // a tap
        if (held) { lastTap = null; return "split"; }            // a free finger's tap while the stick is held
        if (lastTap && g.t0 - lastTap.t <= G.DOUBLE_GAP_MS && Math.hypot(g.x - lastTap.x, g.y - lastTap.y) <= G.DOUBLE_PX * k) {
          lastTap = null; return "split";
        }
        lastTap = { x: g.x, y: g.y, t };
        return null;
      }
      lastTap = null;
      if (dt <= G.FLICK_MS && d >= G.FLICK_PX * k) {                 // a flick (screen y grows downward)
        if (dy > 0 && dy >= G.FLICK_RATIO * Math.abs(dx)) return "slide";
        if (Math.abs(dx) >= G.FLICK_RATIO * Math.abs(dy)) return "slice";
        if (dy < 0) {                                            // upper half, outside the slice sector: a route pick or the guard band
          const a = Math.round(Math.atan2(-dy, dx) * 180 / Math.PI * 1e6) / 1e6;   // 0..180, 90 = straight up (rounded: exact boundaries are stable)
          if (Math.abs(a - 90) <= G.UP_HALF_DEG) return "pickC";
          if (a >= G.DIAG_MIN_DEG && a < 90) return "pickR";
          if (a <= 180 - G.DIAG_MIN_DEG && a > 90) return "pickL";
        }
      }
      return null;                                               // guard band, down-diagonal, hold, long press, slow drag: nothing
    }
    return { down, move, up, cancel, consume, reset() { live.clear(); lastTap = null; },
             setScreen(w, h) { k = scaleFor(w, h); return k; }, scale: () => k, downTime: () => downT };
  }
  const api = { G, create, scaleFor, REF_SHORT };
  root.TouchGestures = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
